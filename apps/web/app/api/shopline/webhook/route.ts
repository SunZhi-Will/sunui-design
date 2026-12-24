import { after } from "next/server";

import { sendPaymentFailed } from "@/lib/mailer";
import { deliverOrderMail } from "@/lib/order-mail";
import {
  clearChargePending,
  disputeOrder,
  finishCardChange,
  findOrder,
  fulfillOrder,
  getLicense,
  logWebhook,
  markAmountMismatch,
  markOrderFailed,
  orderSettled,
  recordChargeAttempt,
  refundOrder,
  rememberPendingCard,
  repairRenewalLink,
  subscriptionLicenseFor,
} from "@/lib/orders";
import { shoplineCustomerRef, unbindCard } from "@/lib/shopline";
import { isForeignReference, ORDER_PATTERN, parseWebhook, verifyShoplineSignature } from "@/lib/shopline-core";

export const dynamic = "force-dynamic";

// SHOPLINE Payments 付款通知。在 SHOPLINE 後台「設定 → 開發者管理 → Webhook 管理」新增
// <site>/api/shopline/webhook，勾選 trade.succeeded、trade.failed、trade.expired、trade.refund.succeeded、dispute.*
// 與 customer.instrument.binded（訂閱綁卡、換卡），
// 這一列專屬的 Sign Key 填進 SHOPLINE_SIGN_KEY。
// 流程照作者 VideoAligner 的 webhook：別家產品的訂單回 200、找不到訂單回 404 讓對方重送、入帳冪等。
// 回應碼：驗簽失敗 401；儲存失敗 500、另一個通知還在處理 503（SHOPLINE 會照排程重送，最多 16 次）。
// 只有訂單真的處理完才回 200。

const ok = (extra: Record<string, unknown> = {}) => Response.json({ ok: true, ...extra });

export async function POST(request: Request) {
  const signKey = process.env.SHOPLINE_SIGN_KEY;
  const secret = process.env.SUNUI_ADMIN_TOKEN;
  if (!signKey || !secret) return Response.json({ error: "not_configured" }, { status: 503 });

  const raw = await request.text();
  if (raw.length > 64 * 1024) return Response.json({ error: "too_large" }, { status: 413 });
  const valid = await verifyShoplineSignature(raw, request.headers.get("timestamp") ?? "", request.headers.get("sign") ?? "", signKey);
  if (!valid) {
    after(() => logWebhook({ type: "", order: null, result: "bad_signature" }));
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let event: unknown;
  try {
    event = JSON.parse(raw);
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const { type, ids, paid, refunded, foreignProduct, card, customerRef } = parseWebhook(event);
  const record = (order: string | null, result: string) => after(() => logWebhook({ type, order, result }));

  if (foreignProduct) {
    record(null, "foreign");
    return ok({ ignored: true });
  }

  try {
    // 綁卡成功：帳戶頁正在換卡就換那一把（解除舊卡）；不是換卡就是綁卡付款，先暫存，
    // 只在那筆綁卡付款的訂單入帳時接到它的授權。絕不用 email 去找舊授權
    if (type === "customer.instrument.binded" || type === "customer.instrument.updated") {
      if (card.status && card.status !== "SUCCESSED" && card.status !== "ENABLED") {
        record(null, "ignored");
        return ok({ ignored: true });
      }
      const changed = await finishCardChange(customerRef, card.customerId, card.instrumentId);
      if (changed?.previous) {
        const old = changed.previous;
        after(() => unbindCard(old.customerId, old.instrumentId).then(() => undefined));
      }
      if (!changed) await rememberPendingCard(customerRef, card.customerId, card.instrumentId);
      record(changed?.license.orderId ?? null, changed ? "card_changed" : "card_pending");
      return ok();
    }

    if (type.startsWith("dispute.")) {
      const order = await findOrder(ids);
      // 拒付成立代表錢會被拿回去，授權先撤銷；其他爭議事件只記下來，到 SHOPLINE 後台回覆
      if (order && type === "dispute.chargeback.created") await disputeOrder(order);
      record(order?.id ?? null, "dispute");
      return ok();
    }

    if (type === "trade.refund.succeeded") {
      const order = await findOrder(ids);
      if (!order) {
        record(null, isForeignReference(ids) ? "foreign" : "order_not_found");
        return ok({ ignored: true });
      }
      record(order.id, await refundOrder(order, refunded));
      return ok();
    }

    // 續扣失敗（cron 送出時還在處理中，之後才失敗）：記一次失敗，cron 照重試排程再扣
    if (type === "trade.failed" || type === "trade.expired" || type === "trade.cancelled") {
      const order = await findOrder(ids);
      if (order?.recurring && order.status === "pending" && (await markOrderFailed(order, ids.tradeOrderId))) {
        // 扣的是哪一把記在訂單上（訂閱或刷卡買斷都一樣）；沒有 target 的舊訂單才用 email 找訂閱
        const charged = order.target ? await getLicense(order.target) : await subscriptionLicenseFor(order.email);
        if (charged && charged.status === "active") {
          await clearChargePending(charged.id);
          const firstFailure = !charged.pastDueSince;
          const updated = await recordChargeAttempt(charged.id, true);
          if (firstFailure && updated) after(() => sendPaymentFailed(updated).then(() => undefined));
        }
        record(order.id, "renewal_failed");
        return ok();
      }
    }

    // 其他事件（失敗、過期、取消）回 200 讓對方不要重送
    if (type !== "trade.succeeded") {
      record(null, "ignored");
      return ok({ ignored: true });
    }

    const order = await findOrder(ids);
    if (!order && isForeignReference(ids)) {
      record(null, "foreign");
      return ok({ ignored: true });
    }
    // 找不到訂單回 404：SHOPLINE 會重送，修好之後還收得到，不會掉單
    if (!order) {
      record(null, "order_not_found");
      return Response.json({ error: "not_found" }, { status: 404 });
    }
    // 新台幣訂閱、刷卡買斷的第一筆是綁卡付款：卡和授權在同一次寫入，之後由 cron 續扣（買斷是一年後續購更新）
    const link = { card: card.instrumentId ? card : undefined, customerRef: customerRef || (await shoplineCustomerRef(order.email)) };
    // 重送的通知：上一次可能入帳了但沒接到卡、沒寄出信，補完才算重複
    const alreadyDone = async (orderId: string) => {
      await repairRenewalLink(orderId, link);
      after(() => deliverOrderMail(orderId, secret));
      record(orderId, "duplicate");
      return ok({ duplicate: true });
    };
    if (orderSettled(order)) return await alreadyDone(order.id);
    if (paid !== null && paid !== order.amountTwd * 100) {
      await markAmountMismatch(order, ids.tradeOrderId);
      record(order.id, "amount_mismatch");
      return ok({ mismatch: true });
    }

    const { outcome } = await fulfillOrder(order, ids.tradeOrderId, secret, { link });
    if (outcome === "settled") return await alreadyDone(order.id);
    if (outcome === "busy" || outcome === "stuck") {
      // 還沒入帳就不能回 200，不然 SHOPLINE 不會再送。busy：另一個通知處理中；stuck：舊版留下的鎖，要人工確認
      record(order.id, outcome === "busy" ? "busy" : "stuck_lock");
      return Response.json({ error: outcome }, { status: 503, headers: { "Retry-After": "60" } });
    }
    // orphan：付了錢但目標授權已不能延長，通知站長退款（後台訂單會標 orphan）
    record(order.id, outcome === "orphan" ? "orphan" : "paid");
    after(() => deliverOrderMail(order.id, secret));
    return ok(outcome === "orphan" ? { orphan: true } : {});
  } catch (error) {
    // Redis 出問題時 webhook:log 也可能寫不進去，所以另外留在伺服器紀錄
    const orderId = ORDER_PATTERN.test(ids.referenceOrderId) ? ids.referenceOrderId : null;
    console.error(`[shopline webhook] store_failed ${type} ${orderId ?? "unknown order"}`, error);
    record(orderId, "store_failed");
    return Response.json({ error: "server_error" }, { status: 500 });
  }
}

