// 找出 2026-12-24 以前的入帳流程留下的問題訂單。預設只列出，不寫任何資料，也不印 email 或授權碼。
//
//   node scripts/stuck-orders.mjs
//
// 需要環境變數 UPSTASH_REDIS_REST_URL、UPSTASH_REDIS_REST_TOKEN（KV_REST_API_* 也可以）。
//
// 補入帳（一次一筆，只給 SHOPLINE 訂單）。先到 SHOPLINE 後台確認這筆訂單真的收到款、金額相符、沒有退款，並抄下交易編號：
//
//   node scripts/stuck-orders.mjs --fulfill SU... --trade <SHOPLINE 交易編號> --confirm
//
// 補入帳另外需要 SUNUI_ADMIN_TOKEN，而且要和正式環境相同，不然完成頁解不開授權碼。有設定 RESEND_API_KEY 時會寄授權碼信。
// Polar 訂單只列出：需要訂閱 id 與帳期，逐筆看過再處理。
import { fileURLToPath } from "node:url";

import "./ts-resolve.mjs";

const orders = await import("../lib/orders.ts");
const { pipeline, redisEnabled } = await import("../lib/redis.ts");
const { isSubscription } = await import("../lib/site.ts");

async function getMany(keys) {
  const values = [];
  for (let i = 0; i < keys.length; i += 200) {
    const replies = await pipeline(keys.slice(i, i + 200).map((key) => ["GET", key]));
    if (!replies || replies.some((r) => r.error)) throw new Error("Redis read failed");
    values.push(...replies.map((r) => r.result));
  }
  return values;
}

/** 只讀。stuck：有舊版永久鎖卻沒入帳；unlinked：綁卡付款入帳了但授權沒接到卡；unmailed：入帳了但信沒寄成功 */
export async function inspectOrders() {
  const all = (await orders.listAllOrders()).filter((o) => !o.test);
  const licenses = await orders.listLicenses(1_000_000);
  const byId = new Map(licenses.map((l) => [l.id, l]));

  const open = all.filter((o) => !orders.orderSettled(o));
  const locks = await getMany(open.map((o) => `order:${o.id}:fulfill`));
  const stuck = open
    .filter((_, i) => String(locks[i]) === "1")
    .map((order) => ({ order, issued: licenses.filter((l) => l.orderId === order.id).map((l) => l.id), target: order.target ? byId.get(order.target) : undefined }));

  const paid = all.filter((o) => o.status === "paid");
  const unlinked = paid.filter((o) => {
    const license = byId.get(o.licenseId ?? "");
    return o.provider === "shopline" && !o.recurring && (isSubscription(o.plan) || o.bindCard) && license?.status === "active" && license.autoRenew === undefined;
  });
  return { total: all.length, stuck, unlinked, unmailed: paid.filter((o) => o.mailPending) };
}

/** 補一筆的入帳。條件不符時丟出說明，不寫資料 */
export async function fulfillStuck(orderId, tradeId, secret) {
  const item = (await inspectOrders()).stuck.find((s) => s.order.id === orderId);
  if (!item) throw new Error(`${orderId} 不在卡住的清單裡`);
  if (item.order.provider !== "shopline") throw new Error("Polar 訂單不能用這支腳本補入帳");
  if (item.order.status === "amount_mismatch") throw new Error("這筆訂單標記為金額不符，請先查明實收金額");
  if (item.issued.length) throw new Error(`這筆訂單已經有授權（${item.issued.join("、")}），請人工核對`);
  const { shoplineCustomerRef } = await import("../lib/shopline.ts");
  const { deliverOrderMail } = await import("../lib/order-mail.ts");
  const result = await orders.fulfillOrder(item.order, tradeId, secret, {
    recoverLegacyLock: true,
    link: { customerRef: await shoplineCustomerRef(item.order.email) },
  });
  await deliverOrderMail(orderId, secret);
  return result.outcome;
}

function print({ total, stuck, unlinked, unmailed }) {
  const line = (o) => `${o.id}  ${o.provider}  ${o.plan}  ${orders.orderAmountLabel(o)}  ${o.status}  ${o.createdAt}${o.recurring ? "  自動續扣" : ""}`;
  console.log(`共檢查 ${total} 筆訂單。`);
  console.log(`\n有舊鎖但沒有入帳：${stuck.length} 筆（到金流後台確認是否真的收到款）`);
  for (const { order, issued, target } of stuck) {
    console.log(`  ${line(order)}`);
    if (issued.length) console.log(`    已有授權：${issued.join("、")}`);
    if (order.target) console.log(`    要延長：${order.target}，${target ? `${target.status}，到期 ${target.expiresAt ?? "無"}` : "找不到"}`);
  }
  console.log(`\n已入帳但沒有接到卡，到期不會自動續扣：${unlinked.length} 筆`);
  for (const o of unlinked) console.log(`  ${line(o)}${o.slpInstrument ? "  訂單上有卡，可補接" : "  訂單上沒有卡"}`);
  console.log(`\n已入帳但信還沒寄成功：${unmailed.length} 筆`);
  for (const o of unmailed) console.log(`  ${line(o)}${o.orphan ? "  需要退款" : ""}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const value = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  try {
    if (!redisEnabled()) throw new Error("沒有設定 Redis 環境變數");
    const id = value("--fulfill");
    if (!args.includes("--fulfill")) {
      print(await inspectOrders());
    } else {
      const trade = value("--trade");
      const secret = process.env.SUNUI_ADMIN_TOKEN;
      if (!id || !trade || trade.startsWith("--") || !args.includes("--confirm")) throw new Error("補入帳要同時給 --fulfill <訂單編號> --trade <交易編號> --confirm");
      if (!secret) throw new Error("沒有設定 SUNUI_ADMIN_TOKEN");
      console.log(`${id}：${await fulfillStuck(id, trade, secret)}`);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
