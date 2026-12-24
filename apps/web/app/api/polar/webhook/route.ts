import { after } from "next/server";

import { sendPaymentFailed } from "@/lib/mailer";
import { deliverOrderMail } from "@/lib/order-mail";
import {
  endSubscription,
  expectedMinor,
  fulfillOrder,
  getOrder,
  licenseForPolarSubscription,
  logWebhook,
  markAmountMismatch,
  markPastDue,
  orderSettled,
  polarRenewalOrder,
  refundOrder,
  repairRenewalLink,
  setAutoRenew,
  syncSubscriptionPlan,
  type Order,
} from "@/lib/orders";
import { planForPolarProduct } from "@/lib/polar";
import { parsePolarEvent, verifyPolarSignature, type ParsedPolarEvent } from "@/lib/polar-core";
import { pipeline } from "@/lib/redis";
import { isSubscription } from "@/lib/site";

export const dynamic = "force-dynamic";

// Polar 付款與訂閱通知（美金訂單）。Polar 後台 Settings → Webhooks 新增 <site>/api/polar/webhook，
// 格式選 Raw，勾 order.paid、order.refunded 與 subscription.active / canceled / uncanceled / past_due / revoked / updated，
// 拿到的 whsec_… 填進 POLAR_WEBHOOK_SECRET。
// 月訂、年訂是 Polar 的訂閱商品：第一期 order.paid（billing_reason = subscription_create）照一般訂單入帳並記下訂閱 id；
// 之後每一期 order.paid（subscription_cycle）沒有我們的訂單編號，用訂閱 id 找到授權，新建一筆續扣訂單後延長到期日。
// 回應碼：驗簽失敗 403；找不到訂單 404、儲存失敗 500、另一個通知還在處理 503，Polar 會重送（最多 10 次，連續失敗 10 次會停用這個 webhook）。
// 其他事件回 202，Polar 不會重送。

const accepted = (extra: Record<string, unknown> = {}) => Response.json({ ok: true, ...extra }, { status: 202 });

export async function POST(request: Request) {
  const signKey = process.env.POLAR_WEBHOOK_SECRET;
  const secret = process.env.SUNUI_ADMIN_TOKEN;
  if (!signKey || !secret) return Response.json({ error: "not_configured" }, { status: 503 });

  const raw = await request.text();
  if (raw.length > 256 * 1024) return Response.json({ error: "too_large" }, { status: 413 });
  const valid = await verifyPolarSignature(
    raw,
    {
      id: request.headers.get("webhook-id") ?? "",
      timestamp: request.headers.get("webhook-timestamp") ?? "",
      signature: request.headers.get("webhook-signature") ?? "",
    },
    signKey,
  );
  if (!valid) {
    after(() => logWebhook({ type: "polar", order: null, result: "bad_signature" }));
    return Response.json({ error: "unauthorized" }, { status: 403 });
  }

  let event: unknown;
  try {
    event = JSON.parse(raw);
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const parsed = parsePolarEvent(event);
  const type = `polar:${parsed.type}`;
  const record = (order: string | null, result: string) => after(() => logWebhook({ type, order, result }));

  try {
    if (parsed.type.startsWith("subscription.")) return await handleSubscriptionEvent(parsed, record);
    if (parsed.type !== "order.paid" && parsed.type !== "order.refunded") {
      record(null, "ignored");
      return accepted({ ignored: true });
    }

    // 續扣的那一期：沒有我們的訂單編號，用訂閱 id 找授權
    if (parsed.type === "order.paid" && parsed.billingReason === "subscription_cycle") {
      return await handleRenewal(parsed, secret, record);
    }

    // 先用 metadata 裡的訂單編號，沒有就用 checkout id，最後用 Polar order id（續扣訂單退款時）
    let order = parsed.orderId ? await getOrder(parsed.orderId) : null;
    if (!order && parsed.checkoutId) order = await orderByIndex(`ordersession:${parsed.checkoutId}`);
    if (!order && parsed.polarOrderId) order = await orderByIndex(`ordertrade:${parsed.polarOrderId}`);
    if (!order || order.provider !== "polar") {
      record(null, "order_not_found");
      return Response.json({ error: "not_found" }, { status: 404 });
    }

    if (parsed.type === "order.refunded") {
      record(order.id, await refundOrder(order, parsed.refundedAmount));
      return accepted();
    }

    if (orderSettled(order)) return await alreadyDone(order.id, parsed, secret, record);
    if (!parsed.paid || parsed.currency !== "usd" || parsed.netAmount !== expectedMinor(order)) {
      await markAmountMismatch(order, parsed.polarOrderId);
      record(order.id, "amount_mismatch");
      return accepted({ mismatch: true });
    }

    return await credit(order, parsed, secret, record, "paid");
  } catch (error) {
    // Redis 出問題時 webhook:log 也可能寫不進去，所以另外留在伺服器紀錄
    const reference = parsed.orderId || parsed.polarOrderId || null;
    console.error(`[polar webhook] store_failed ${parsed.type} ${reference ?? "unknown order"}`, error);
    record(reference, "store_failed");
    return Response.json({ error: "server_error" }, { status: 500 });
  }
}

async function orderByIndex(key: string): Promise<Order | null> {
  const replies = await pipeline([["GET", key]]);
  const id = replies?.[0]?.result;
  return typeof id === "string" ? getOrder(id) : null;
}

type Recorder = (order: string | null, result: string) => void;

/** 續扣成功：新建一筆續扣訂單（帳務與退款才對得上），授權到期日延到 Polar 這一期的結束時間。 */
async function handleRenewal(parsed: ParsedPolarEvent, secret: string, record: Recorder) {
  const license = await licenseForPolarSubscription(parsed.subscriptionId);
  if (!license) {
    // 第一期的通知可能還在路上：回 404 讓 Polar 稍後重送
    record(null, "subscription_not_found");
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  if (!parsed.paid || !parsed.polarOrderId) {
    record(license.orderId, "ignored");
    return accepted({ ignored: true });
  }
  const fromProduct = planForPolarProduct(parsed.productId);
  const plan = fromProduct && isSubscription(fromProduct) ? fromProduct : license.plan;
  if (!isSubscription(plan)) {
    record(license.orderId, "not_subscription");
    return accepted({ ignored: true });
  }
  // 同一個 Polar 交易編號永遠對到同一筆訂單：重送時接著處理那一筆，不會再延長一期
  const order = await polarRenewalOrder(plan, license, parsed.polarOrderId);
  if (!order) return retryLater(license.orderId, "stuck", record);
  if (orderSettled(order)) return await alreadyDone(order.id, parsed, secret, record);
  if (parsed.currency !== "usd" || parsed.netAmount !== expectedMinor(order)) {
    await markAmountMismatch(order, parsed.polarOrderId);
    record(order.id, "amount_mismatch");
    return accepted({ mismatch: true });
  }
  return await credit(order, parsed, secret, record, "renewed");
}

/** 入帳一筆 Polar 訂單。訂閱 id 和授權在同一次寫入，之後的續扣才找得到授權。 */
async function credit(order: Order, parsed: ParsedPolarEvent, secret: string, record: Recorder, label: "paid" | "renewed") {
  const { outcome } = await fulfillOrder(order, parsed.polarOrderId, secret, { periodEnd: parsed.periodEnd, link: linkOf(parsed) });
  if (outcome === "settled") return await alreadyDone(order.id, parsed, secret, record);
  if (outcome === "busy" || outcome === "stuck") return retryLater(order.id, outcome, record);
  // orphan：付了錢但目標授權已不能延長，信是通知站長退款
  record(order.id, outcome === "orphan" ? "orphan" : label);
  after(() => deliverOrderMail(order.id, secret));
  return accepted(outcome === "orphan" ? { orphan: true } : {});
}

const linkOf = (parsed: ParsedPolarEvent) => ({ polarSubscription: parsed.subscriptionId || undefined, polarCustomer: parsed.customerId || undefined });

/** 重送的通知：上一次可能入帳了但沒記到訂閱 id、沒寄出信，補完才算重複。 */
async function alreadyDone(orderId: string, parsed: ParsedPolarEvent, secret: string, record: Recorder) {
  await repairRenewalLink(orderId, linkOf(parsed));
  after(() => deliverOrderMail(orderId, secret));
  record(orderId, "duplicate");
  return accepted({ duplicate: true });
}

/** 還沒入帳就不能回 2xx，不然 Polar 不會再送。busy：另一個通知處理中；stuck：舊版留下的鎖，要人工確認。 */
function retryLater(orderId: string, reason: "busy" | "stuck", record: Recorder) {
  record(orderId, reason === "busy" ? "busy" : "stuck_lock");
  return Response.json({ error: reason }, { status: 503, headers: { "Retry-After": "60" } });
}

/** 訂閱狀態：取消（用到這期結束）、恢復、扣款失敗（寬限期）、真正結束。 */
async function handleSubscriptionEvent(parsed: ParsedPolarEvent, record: Recorder) {
  const license = await licenseForPolarSubscription(parsed.subscriptionId);
  if (!license) {
    // 第一期入帳時才記訂閱 id；在那之前的 subscription.created / active 不需要處理
    record(null, "subscription_not_found");
    return accepted({ ignored: true });
  }
  switch (parsed.type) {
    case "subscription.canceled":
      await setAutoRenew(license.id, false);
      record(license.orderId, "canceled");
      break;
    case "subscription.uncanceled":
      await setAutoRenew(license.id, true);
      record(license.orderId, "uncanceled");
      break;
    case "subscription.past_due": {
      const before = license.pastDueSince;
      const updated = await markPastDue(license.id);
      // 每次失敗 Polar 都可能再送一次，信只寄第一次
      if (!before && updated) after(() => sendPaymentFailed(updated).then(() => undefined));
      record(license.orderId, "past_due");
      break;
    }
    case "subscription.revoked":
      await endSubscription(license.id);
      record(license.orderId, "revoked");
      break;
    case "subscription.updated":
      await syncSubscriptionPlan(license.id, planForPolarProduct(parsed.productId));
      record(license.orderId, "updated");
      break;
    default:
      record(license.orderId, "ignored");
  }
  return accepted();
}
