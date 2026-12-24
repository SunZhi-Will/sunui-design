// 付款後入帳：從兩條付款通知的路由打進去，Redis 是記憶體替身。Runs with `npm test -w @sunui-design/web`.
//
// 主要保證：不管哪一次 Redis 請求失敗（沒送到，或寫進去但回應遺失），重送之後結果都和一次成功完全相同。

import "./support/resolve.mjs";

import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";

import { FakeUpstash, type Fault } from "./support/fake-upstash.ts";
import { dropAfter, flushAfter } from "./support/next-server.ts";

const SLP_KEY = "slp-sign-key";
const POLAR_KEY = "polar-sign-key";
process.env.SHOPLINE_SIGN_KEY = SLP_KEY;
process.env.POLAR_WEBHOOK_SECRET = POLAR_KEY;
process.env.SUNUI_ADMIN_TOKEN = "test-admin-token-long-enough";
process.env.SUNUI_ADMIN_EMAILS = "owner@example.com";
process.env.CRON_SECRET = "cron";

const orders = await import("../lib/orders.ts");
const { signShopline } = await import("../lib/shopline-core.ts");
const { signPolar } = await import("../lib/polar-core.ts");
const { pricesTwd, prices } = await import("../lib/site.ts");
const { shoplineCustomerRef } = await import("../lib/shopline.ts");
const shoplineRoute = await import("../app/api/shopline/webhook/route.ts");
const polarRoute = await import("../app/api/polar/webhook/route.ts");

type Order = Awaited<ReturnType<typeof orders.createOrder>>;
type Send = () => Promise<number>;

type StuckScript = {
  inspectOrders: () => Promise<{ stuck: { order: Order }[]; unlinked: Order[]; unmailed: Order[] }>;
  fulfillStuck: (orderId: string, tradeId: string, secret: string) => Promise<string>;
};
const STUCK_SCRIPT: string = "../scripts/stuck-orders.mjs";

const EMAIL = "buyer@example.com";
const CARD = { customerId: "cus_1", instrumentId: "card_1" };
let db: FakeUpstash;

// 注入失敗會觸發上千次錯誤紀錄，測試時不印
console.error = () => {};

beforeEach(() => {
  dropAfter();
  db = new FakeUpstash();
  db.install();
});

async function postShopline(type: string, order: Order, extra: Record<string, unknown> = {}, paidTwd = order.amountTwd) {
  const raw = JSON.stringify({
    type,
    data: { referenceOrderId: order.id, tradeOrderId: `T-${order.id}`, payment: { paidAmount: { value: paidTwd * 100 } }, ...extra },
  });
  const timestamp = String(Date.now());
  const res = await shoplineRoute.POST(
    new Request("https://sunui.test/api/shopline/webhook", { method: "POST", body: raw, headers: { timestamp, sign: await signShopline(raw, timestamp, SLP_KEY) } }),
  );
  return res.status;
}

async function postPolar(type: string, data: Record<string, unknown>) {
  const raw = JSON.stringify({ type, data });
  const id = "msg_1";
  const timestamp = String(Math.floor(Date.now() / 1000));
  const res = await polarRoute.POST(
    new Request("https://sunui.test/api/polar/webhook", {
      method: "POST",
      body: raw,
      headers: { "webhook-id": id, "webhook-timestamp": timestamp, "webhook-signature": await signPolar(raw, id, timestamp, POLAR_KEY) },
    }),
  );
  return res.status;
}

const licenses = () => db.keys("license:").map((k) => db.obj(k));
const activeLicenses = () => licenses().filter((l) => l.status === "active");
const buyerMails = () => db.mails.filter((m) => m.to[0] === EMAIL);

/** 可以比較的結果：拿掉每次都不同的編號、亂數與時間（到期日只留到日） */
function outcome(orderId: string) {
  const day = (v?: string) => v?.slice(0, 10);
  const o = db.obj(`order:${orderId}`);
  return {
    order: { status: o.status, trade: Boolean(o.tradeId), renewal: o.renewal, orphan: o.orphan, periodEnd: day(o.periodEnd), key: Boolean(o.keyEnc), seats: o.licenseIds?.split(",").length },
    licenses: licenses()
      .map((l) => ({ plan: l.plan, seat: l.seat, status: l.status, expiresAt: day(l.expiresAt), autoRenew: l.autoRenew, renewVia: l.renewVia, card: l.slpInstrument, slp: l.slpCustomer, polar: l.polarSubscription, pastDue: l.pastDueSince, pending: l.pendingOrder }))
      .sort((a, b) => Number(a.seat ?? 0) - Number(b.seat ?? 0)),
    coupon: db.obj("coupon:SAVE").used,
    founding: db.str("seats:founding"),
    orders: db.keys("order:").filter((k) => /^order:SU[0-9a-f]{22}$/.test(k)).length,
    polarsub: db.keys("polarsub:").length,
    mails: db.mails.map((m) => m.to[0]).sort(),
  };
}

type Scenario = { order: string; send: Send };
type Setup = () => Promise<Scenario>;

async function paidBuyout(plan: "pro" | "team") {
  const first = await orders.createOrder(plan, EMAIL, {});
  assert.equal(await postShopline("trade.succeeded", first), 200);
  await flushAfter();
  db.mails = [];
  return (await orders.getOrder(first.id))!;
}

async function paidShoplineSub(plan: "monthly" | "teamYearly") {
  const first = await orders.createOrder(plan, EMAIL, {});
  assert.equal(await postShopline("trade.succeeded", first, cardOf()), 200);
  await flushAfter();
  db.mails = [];
  return (await orders.getOrder(first.id))!;
}

const cardOf = (card = CARD) => ({
  payment: { paidAmount: undefined, paymentCustomerId: card.customerId, paymentInstrument: { paymentInstrumentId: card.instrumentId } },
});

const shopline = (order: Order, extra: Record<string, unknown> = {}): Scenario => ({ order: order.id, send: () => postShopline("trade.succeeded", order, extra) });

const polarOrder = (order: Order, extra: Record<string, unknown> = {}) => ({
  id: `po_${order.id}`,
  metadata: { sunui_order: order.id },
  paid: true,
  net_amount: order.amountUsd! * 100,
  currency: "usd",
  billing_reason: "purchase",
  ...extra,
});

async function paidPolarSub(plan: "monthly" | "teamYearly") {
  const first = await orders.createOrder(plan, EMAIL, { provider: "polar" });
  assert.equal(await postPolar("order.paid", polarOrder(first, { subscription_id: "sub_1", customer_id: "pc_1", billing_reason: "subscription_create" })), 202);
  await flushAfter();
  db.mails = [];
  return (await orders.getOrder(first.id))!;
}

const cycle = (plan: "monthly" | "teamYearly") => ({ id: "po_cycle_2", paid: true, net_amount: prices[plan] * 100, currency: "usd", billing_reason: "subscription_cycle", subscription_id: "sub_1" });

const SCENARIOS: Record<string, Setup> = {
  "buyout with coupon": async () => {
    db.exec(["HSET", "coupon:SAVE", "code", "SAVE", "used", "4"]);
    return shopline(await orders.createOrder("pro", EMAIL, { coupon: { code: "SAVE", discountTwd: 100 } }));
  },
  founding: async () => shopline(await orders.createOrder("founding", EMAIL, {})),
  "buyout paid by card (auto-renewing updates)": async () => shopline(await orders.createOrder("pro", EMAIL, { bindCard: true }), cardOf()),
  "Team buyout, five seats, card remembered on the order": async () => {
    const order = await orders.createOrder("team", EMAIL, { bindCard: true });
    await orders.rememberOrderCard(order.id, CARD.customerId, CARD.instrumentId);
    return shopline(order);
  },
  "first subscription, card notification came first": async () => {
    await orders.rememberPendingCard(await shoplineCustomerRef(EMAIL), CARD.customerId, CARD.instrumentId);
    return shopline(await orders.createOrder("monthly", EMAIL, {}));
  },
  "Team yearly first payment": async () => shopline(await orders.createOrder("teamYearly", EMAIL, {}), cardOf()),
  "subscription recurring charge, SHOPLINE": async () => {
    const first = await paidShoplineSub("monthly");
    return shopline(await orders.createOrder("monthly", EMAIL, { recurring: true, target: first.licenseId }));
  },
  "Team yearly recurring charge, SHOPLINE": async () => {
    const first = await paidShoplineSub("teamYearly");
    return shopline(await orders.createOrder("teamYearly", EMAIL, { recurring: true, target: first.licenseId }));
  },
  "resubscribe by checkout, new card": async () => {
    const first = await paidShoplineSub("monthly");
    await orders.setAutoRenew(first.licenseId!, false);
    return shopline(await orders.createOrder("monthly", EMAIL, { target: first.licenseId }), cardOf({ customerId: "cus_1", instrumentId: "card_2" }));
  },
  "update renewal, Pro": async () => {
    const first = await paidBuyout("pro");
    return shopline(await orders.createOrder("proUpdate", EMAIL, { target: first.licenseId }));
  },
  "update renewal, Team": async () => {
    const first = await paidBuyout("team");
    return shopline(await orders.createOrder("teamUpdate", EMAIL, { target: first.licenseId }));
  },
  "orphan update renewal": async () => shopline(await orders.createOrder("proUpdate", EMAIL, { target: "lic_gone" })),
  "orphan recurring charge": async () => shopline(await orders.createOrder("monthly", EMAIL, { recurring: true, target: "lic_gone" })),
  "Polar buyout": async () => {
    const order = await orders.createOrder("pro", EMAIL, { provider: "polar" });
    return { order: order.id, send: () => postPolar("order.paid", polarOrder(order)) };
  },
  "Polar first subscription, Team": async () => {
    const order = await orders.createOrder("teamYearly", EMAIL, { provider: "polar" });
    return { order: order.id, send: () => postPolar("order.paid", polarOrder(order, { subscription_id: "sub_1", customer_id: "pc_1", billing_reason: "subscription_create" })) };
  },
  "Polar orphan update renewal": async () => {
    const order = await orders.createOrder("proUpdate", EMAIL, { provider: "polar", target: "lic_gone" });
    return { order: order.id, send: () => postPolar("order.paid", polarOrder(order)) };
  },
  "Polar subscription cycle": async () => {
    await paidPolarSub("monthly");
    return { order: "", send: () => postPolar("order.paid", cycle("monthly")) };
  },
  "Polar subscription cycle, Team": async () => {
    await paidPolarSub("teamYearly");
    return { order: "", send: () => postPolar("order.paid", cycle("teamYearly")) };
  },
};

/** Polar 續扣的訂單編號是入帳時才產生的：用 Polar 的交易編號找回來 */
const orderIdOf = (s: Scenario) => s.order || db.str("ordertrade:po_cycle_2") || "";

/** 像金流一樣重送，直到收到 2xx；處理鎖會過期，所以每次重送都往後推兩分鐘 */
async function resendUntilOk(send: Send, max = 6) {
  for (let i = 0; i < max; i++) {
    db.now += 120_000;
    const status = await send();
    await flushAfter();
    if (status < 300) return i + 1;
    assert.ok(status >= 500, `expected a retryable status, got ${status}`);
  }
  throw new Error("never completed");
}

async function baseline(setup: Setup) {
  db = new FakeUpstash();
  db.install();
  const s = await setup();
  db.resetCalls();
  assert.ok((await s.send()) < 300);
  const during = db.calls.length;
  await flushAfter();
  const id = orderIdOf(s);
  assert.notEqual(id, "");
  return { during, result: outcome(id) };
}

for (const [name, setup] of Object.entries(SCENARIOS)) {
  test(`${name}: any single Redis failure, then a resend, gives the same result as one clean delivery`, async () => {
    const clean = await baseline(setup);
    assert.equal(clean.result.order.status, "paid");
    for (const kind of ["before", "after"] as Fault[]) {
      for (let index = 0; index < clean.during; index++) {
        db = new FakeUpstash();
        db.install();
        const s = await setup();
        db.resetCalls();
        db.faultAt = { index, kind };
        const status = await s.send();
        await flushAfter();
        const where = `${kind} #${index} ${JSON.stringify(db.calls[index]?.commands[0]?.slice(0, 2))}`;
        // 沒收到成功就一定會重送；就算回了 2xx，也再送一次確認重複的通知不改變任何東西
        assert.ok(status < 300 || status >= 500, where);
        await resendUntilOk(s.send);
        await resendUntilOk(s.send);
        assert.deepEqual(outcome(orderIdOf(s)), clean.result, where);
      }
    }
  });

  test(`${name}: two notifications at once credit the order once, and the loser is told to resend`, async () => {
    const clean = await baseline(setup);
    // 第一個通知每走一步，就插進一個完整的第二個通知
    for (let index = 0; index < clean.during; index++) {
      db = new FakeUpstash();
      db.install();
      const s = await setup();
      db.resetCalls();
      let second: number | null = null;
      let paidWhenSecondReturned = false;
      db.gate = async (_call, i) => {
        if (i !== index || second !== null) return;
        second = 0;
        second = await s.send();
        const id = orderIdOf(s);
        paidWhenSecondReturned = Boolean(id) && db.obj(`order:${id}`).status === "paid";
      };
      const first = await s.send();
      db.gate = null;
      assert.ok(second! < 300 || second! >= 500);
      // 回 2xx 就代表訂單真的已經入帳，不可以把處理中當成完成
      if (second! < 300) assert.equal(paidWhenSecondReturned, true, `step ${index}`);
      assert.ok(first < 300 || first >= 500);
      await flushAfter();
      await resendUntilOk(s.send);
      assert.deepEqual(outcome(orderIdOf(s)), clean.result, `step ${index}`);
    }
  });
}

test("truly parallel notifications issue one license", async () => {
  const { send } = await SCENARIOS["buyout with coupon"]();
  const statuses = await Promise.all([send(), send(), send(), send()]);
  assert.ok(statuses.some((s) => s === 200));
  await flushAfter();
  assert.equal(licenses().length, 1);
  assert.equal(db.obj("coupon:SAVE").used, "5");
  assert.equal(buyerMails().length, 1);
});

test("a worker whose lock expired cannot write after another worker finished", async () => {
  const order = await orders.createOrder("founding", EMAIL, {});
  db.resetCalls();
  let raced = false;
  db.gate = async (call) => {
    // 第一個在最後寫入前停很久：鎖過期，重送的通知接手完成
    if (raced || call.commands[0][0] !== "EVAL") return;
    raced = true;
    db.now += 10 * 60_000;
    assert.equal(await postShopline("trade.succeeded", order), 200);
  };
  assert.ok((await postShopline("trade.succeeded", order)) >= 500);
  assert.equal(raced, true);
  assert.equal(licenses().length, 1);
  assert.equal(db.str("seats:founding"), "1");
});

test("two different paid orders for one license both count", async () => {
  const first = await paidBuyout("pro");
  const before = licenses()[0].expiresAt;
  const a = await orders.createOrder("proUpdate", EMAIL, { target: first.licenseId });
  const b = await orders.createOrder("proUpdate", EMAIL, { target: first.licenseId });
  let raced = false;
  db.gate = async (call) => {
    if (raced || call.commands[0][0] !== "EVAL") return;
    raced = true;
    assert.equal(await postShopline("trade.succeeded", b), 200);
  };
  await postShopline("trade.succeeded", a);
  db.gate = null;
  await resendUntilOk(() => postShopline("trade.succeeded", a));
  assert.equal(new Date(licenses()[0].expiresAt).getUTCFullYear(), new Date(before).getUTCFullYear() + 2);
});

test("an order marked failed is credited when the success notification arrives", async () => {
  const first = await paidShoplineSub("monthly");
  const order = await orders.createOrder("monthly", EMAIL, { recurring: true, target: first.licenseId });
  assert.equal(await postShopline("trade.failed", order), 200);
  assert.equal(db.obj(`order:${order.id}`).status, "failed");
  assert.equal(licenses()[0].chargeFails, "1");
  assert.equal(await postShopline("trade.succeeded", order), 200);
  assert.equal(db.obj(`order:${order.id}`).status, "paid");
  assert.equal(licenses()[0].chargeFails, "0");
  assert.equal(licenses()[0].pastDueSince, undefined);
  // 遲到的失敗通知不可以蓋掉已付款
  assert.equal(await postShopline("trade.failed", order), 200);
  await orders.markOrderFailed(order, "late");
  assert.equal(db.obj(`order:${order.id}`).status, "paid");
});

test("an amount mismatch does not block the correct payment later", async () => {
  const order = await orders.createOrder("pro", EMAIL, {});
  assert.equal(await postShopline("trade.succeeded", order, {}, 1), 200);
  assert.equal(db.obj(`order:${order.id}`).status, "amount_mismatch");
  assert.equal(licenses().length, 0);
  assert.equal(await postShopline("trade.succeeded", order), 200);
  assert.equal(licenses().length, 1);
});

test("refunded and disputed orders are not issued again by a resend", async () => {
  for (const event of ["trade.refund.succeeded", "dispute.chargeback.created"]) {
    db = new FakeUpstash();
    db.install();
    const order = await orders.createOrder("pro", EMAIL, {});
    await postShopline("trade.succeeded", order);
    await postShopline(event, order, { refund: { amount: { value: pricesTwd.pro * 100 } } });
    assert.equal(activeLicenses().length, 0);
    assert.equal(await postShopline("trade.succeeded", order), 200);
    assert.equal(licenses().length, 1);
    assert.equal(activeLicenses().length, 0);
  }
});

test("mail failure does not affect the credit, and a resend does not credit twice", async () => {
  const order = await orders.createOrder("pro", EMAIL, {});
  db.mailFails = true;
  assert.equal(await postShopline("trade.succeeded", order), 200);
  await flushAfter();
  assert.equal(db.obj(`order:${order.id}`).status, "paid");
  assert.equal(db.obj(`order:${order.id}`).mail, "pending");
  db.mailFails = false;
  await resendUntilOk(() => postShopline("trade.succeeded", order));
  await resendUntilOk(() => postShopline("trade.succeeded", order));
  // 寄信佔用十分鐘內不重寄，過了才補
  db.now += 600_000;
  await resendUntilOk(() => postShopline("trade.succeeded", order));
  await resendUntilOk(() => postShopline("trade.succeeded", order));
  assert.equal(buyerMails().length, 1);
  assert.equal(licenses().length, 1);
});

test("the mailed key is the key that was stored", async () => {
  const order = await orders.createOrder("team", EMAIL, {});
  await postShopline("trade.succeeded", order);
  await flushAfter();
  const keys = buyerMails()[0].text.match(/sunui_[a-z2-9]{4}(?:-[a-z2-9]{4}){5}/g) ?? [];
  assert.equal(new Set(keys).size, 5);
  for (const key of keys) assert.equal((await orders.lookupLicense(key))?.orderId, order.id);
});

test("a resend links the card of an order the old code credited without it, but never re-enables a cancelled one", async () => {
  const order = await orders.createOrder("monthly", EMAIL, {});
  await postShopline("trade.succeeded", order);
  assert.equal(licenses()[0].slpInstrument, undefined);
  assert.equal(await postShopline("trade.succeeded", order, cardOf()), 200);
  assert.equal(licenses()[0].slpInstrument, "card_1");
  assert.equal(licenses()[0].autoRenew, "1");
  await orders.setAutoRenew(licenses()[0].id, false);
  assert.equal(await postShopline("trade.succeeded", order, cardOf()), 200);
  assert.equal(licenses()[0].autoRenew, "0");
});

test("an unpaid order holding the old permanent lock is reported, not silently acknowledged", async () => {
  db.exec(["HSET", "coupon:SAVE", "code", "SAVE", "used", "1"]);
  const order = await orders.createOrder("pro", EMAIL, { coupon: { code: "SAVE", discountTwd: 100 } });
  db.exec(["SET", `order:${order.id}:fulfill`, "1"]);
  assert.equal(await postShopline("trade.succeeded", order), 503);
  assert.equal(licenses().length, 0);
  // 人工確認後補入帳：優惠碼在舊流程上鎖後就加過了，不再加
  const secret = process.env.SUNUI_ADMIN_TOKEN!;
  assert.equal((await orders.fulfillOrder(order, "T1", secret, { recoverLegacyLock: true })).outcome, "issued");
  assert.notEqual((await orders.fulfillOrder(order, "T1", secret, { recoverLegacyLock: true })).outcome, "issued");
  assert.equal(licenses().length, 1);
  assert.equal(db.obj("coupon:SAVE").used, "1");
  assert.equal(await postShopline("trade.succeeded", order), 200);
});

test("an order fully refunded before it was ever credited is not issued by a late success", async () => {
  const order = await orders.createOrder("pro", EMAIL, {});
  await postShopline("trade.refund.succeeded", order, { refund: { amount: { value: pricesTwd.pro * 100 } } });
  assert.equal(await postShopline("trade.succeeded", order), 200);
  assert.equal(licenses().length, 0);
});

test("cron: a charge whose credit failed is not charged again, and the notification completes it", async () => {
  const cron = await import("../app/api/cron/renewals/route.ts");
  const run = () => cron.GET(new Request("https://sunui.test/api/cron/renewals", { headers: { authorization: "Bearer cron" } })).then((r) => r.json());
  await paidShoplineSub("monthly");
  const key = db.keys("license:")[0];
  const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
  db.exec(["HSET", key, "expiresAt", expiresAt]);

  // 扣款成功後的入帳寫入失敗
  db.gate = (call) => {
    if (db.charges.length && call.commands[0][0] === "EVAL") throw new Error("injected: request lost");
  };
  assert.equal((await run()).processing, 1);
  db.gate = null;
  assert.equal(db.charges.length, 1);
  assert.equal(db.obj(key).expiresAt, expiresAt);

  // 續扣鎖兩天後過期，排程再跑也不可以重複扣款
  db.now += 3 * 86_400_000;
  await run();
  assert.equal(db.charges.length, 1);

  const charged = (await orders.getOrder(db.charges[0]))!;
  assert.equal(await postShopline("trade.succeeded", charged), 200);
  assert.ok(db.obj(key).expiresAt > expiresAt);
  assert.equal(db.obj(key).pendingOrder, undefined);
});

test("stuck-orders script: lists without writing, then credits one confirmed order once", async () => {
  const { inspectOrders, fulfillStuck } = (await import(STUCK_SCRIPT)) as StuckScript;
  const secret = process.env.SUNUI_ADMIN_TOKEN!;
  const paid = await orders.createOrder("pro", EMAIL, {});
  await postShopline("trade.succeeded", paid);
  await flushAfter();
  await orders.createOrder("pro", EMAIL, {}); // 放棄付款的：沒有鎖，不該列出
  const noCard = await orders.createOrder("monthly", EMAIL, {});
  await postShopline("trade.succeeded", noCard);
  const stuck = await orders.createOrder("team", EMAIL, { bindCard: true });
  await orders.rememberOrderCard(stuck.id, CARD.customerId, CARD.instrumentId);
  const polar = await orders.createOrder("pro", EMAIL, { provider: "polar" });
  for (const o of [stuck, polar]) db.exec(["SET", `order:${o.id}:fulfill`, "1"]);

  db.resetCalls();
  const report = await inspectOrders();
  assert.equal(db.calls.some((c) => c.write), false);
  assert.deepEqual(report.stuck.map((s) => s.order.id).sort(), [stuck.id, polar.id].sort());
  assert.deepEqual(report.unlinked.map((o) => o.id), [noCard.id]);
  assert.deepEqual(report.unmailed.map((o) => o.id), [noCard.id]);

  await assert.rejects(fulfillStuck(polar.id, "T", secret));
  await assert.rejects(fulfillStuck(paid.id, "T", secret));
  assert.equal(await fulfillStuck(stuck.id, "T-old", secret), "issued");
  await assert.rejects(fulfillStuck(stuck.id, "T-old", secret));
  const team = licenses().filter((l) => l.orderId === stuck.id);
  assert.equal(team.length, 5);
  assert.equal(team.filter((l) => l.slpInstrument === "card_1").length, 1);
});
