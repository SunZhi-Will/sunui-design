import {
  sendPaymentFailed,
  sendRenewalReminder,
  sendSubscriptionEnded,
  sendSubscriptionEnding,
  sendUpcomingCharge,
  sendUpdatesEnding,
  sendUpdatesRenewalStopped,
  sendUpdatesRenewing,
} from "@/lib/mailer";
import { deliverOrderMail } from "@/lib/order-mail";
import {
  chargeDue,
  clearShoplineCard,
  createOrder,
  endSubscription,
  fulfillOrder,
  getOrder,
  licenseExpired,
  licensesToRemind,
  listLicenses,
  lockCharge,
  markChargePending,
  markOrderFailed,
  markReminded,
  recordChargeAttempt,
  renewalGaveUp,
  setAutoRenew,
  type License,
} from "@/lib/orders";
import { chargeRecurring, unbindCard } from "@/lib/shopline";
import { isBuyoutWithUpdates, renewalPlan } from "@/lib/site";

export const dynamic = "force-dynamic";
// Vercel Hobby 方案上限 60 秒（超過會讓整個部署失敗）。訂閱量大到一次跑不完時，升級方案再調高，或把扣款拆成多次
export const maxDuration = 60;

// 訂閱排程：每天跑一次（vercel.json 的 crons）。Vercel Cron 會帶 Authorization: Bearer ${CRON_SECRET}；沒設定 CRON_SECRET 時拒絕執行。
// 1. 新台幣（SHOPLINE）續扣：SHOPLINE 只提供「用存的卡扣一次」，排程與重試在這裡做。到期前 12 小時內扣款，
//    失敗後在到期後第 1、3、5 天重試（lib/orders.ts 的 RETRY_GAPS_MS），都在 7 天寬限期內。重試用完就結束訂閱、解除綁卡。
//    美金（Polar）的扣款與重試由 Polar 自己做，這裡不碰。
// 2. 已取消的新台幣訂閱過期後解除綁卡。
// 3. 到期前 7 天的信：自動續扣中寄「將於某日扣款」，已取消寄「將於某日結束」，舊的預付制授權寄續訂提醒。

const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const adminSecret = process.env.SUNUI_ADMIN_TOKEN;
  if (!adminSecret) return Response.json({ error: "not_configured" }, { status: 503 });

  const now = new Date();
  let all: License[];
  try {
    all = (await listLicenses(5000)).filter((l) => l.expiresAt && l.status === "active");
  } catch {
    return Response.json({ error: "store_failed" }, { status: 500 });
  }

  const result = { charged: 0, failed: 0, processing: 0, ended: 0, unbound: 0, notices: 0 };

  for (const license of all) {
    try {
      if (license.renewVia === "shopline") {
        // 重試用完或寬限期過了：結束訂閱、解除綁卡
        if (renewalGaveUp(license, now)) {
          await endSubscription(license.id, now);
          if (license.slpCustomer && license.slpInstrument) {
            await unbindCard(license.slpCustomer, license.slpInstrument);
            await clearShoplineCard(license.id);
          }
          await (isBuyoutWithUpdates(license.plan) ? sendUpdatesRenewalStopped(license) : sendSubscriptionEnded(license));
          result.ended += 1;
          continue;
        }
        // 已取消而且過期了：卡不需要再留
        if (license.autoRenew === false && license.slpInstrument && licenseExpired(license, now)) {
          await unbindCard(license.slpCustomer ?? "", license.slpInstrument);
          await clearShoplineCard(license.id);
          result.unbound += 1;
          continue;
        }
        if (chargeDue(license, now)) {
          const outcome = await chargeShopline(license, adminSecret);
          result[outcome] += 1;
        }
      }
    } catch (error) {
      console.error(`[cron] renewal ${license.id}`, error);
    }
  }

  // 到期前 7 天的信（續扣過的授權到期日已經往後延，不會落在窗口內）
  let due: License[] = [];
  try {
    due = await licensesToRemind(WINDOW_MS, now);
  } catch {
    // 寄信失敗不影響扣款結果
  }
  for (const license of due) {
    // 買斷附的更新期快結束：通知「已下載的照常可用，想要新區塊可以再買一年」，不扣款
    // 刷卡買斷：自動續購中寄「7 天後續購」，關掉了或沒綁卡寄「更新期快結束，可以自己續購」
    const send = isBuyoutWithUpdates(license.plan)
      ? license.autoRenew === true
        ? sendUpdatesRenewing
        : sendUpdatesEnding
      : license.autoRenew === true
        ? sendUpcomingCharge
        : license.autoRenew === false
          ? sendSubscriptionEnding
          : sendRenewalReminder;
    // 寄信失敗就不標記，明天再試
    if (await send(license)) {
      await markReminded(license).catch(() => {});
      result.notices += 1;
    }
  }

  return Response.json({ ok: true, ...result });
}

/** 扣一期：建一筆續扣訂單，用存的卡扣款。成功就延長授權；失敗記一次、第一次失敗寄信請客戶換卡。 */
async function chargeShopline(license: License, secret: string): Promise<"charged" | "failed" | "processing"> {
  // 訂閱扣同一期；刷卡買斷扣一年更新續購（fulfillOrder 會延長這把買斷，Team 五席一起）
  const plan = renewalPlan(license.plan);
  if (!plan) return "processing";
  // 上一次扣款還在「處理中」（逾時或 SHOPLINE 還沒給結果）：等付款通知，不再扣第二次。
  // 一直沒有通知的話，寬限期過了就停止續扣（renewalGaveUp），由站長到 SHOPLINE 後台確認
  if (license.pendingOrder) {
    const pending = await getOrder(license.pendingOrder).catch(() => null);
    if (!pending || pending.status === "pending") return "processing";
  }
  if (!(await lockCharge(license))) return "processing";
  // 扣的是哪一把記在訂單上：入帳只延長這一把，不會因為同一人有別的授權而延長錯
  const order = await createOrder(plan, license.email, { provider: "shopline", recurring: true, target: license.id });
  const outcome = await chargeRecurring(order, plan, { customerId: license.slpCustomer ?? "", instrumentId: license.slpInstrument ?? "" });

  if (outcome.outcome === "succeeded") {
    try {
      const credited = await fulfillOrder(order, outcome.tradeOrderId, secret);
      if (credited.outcome === "busy" || credited.outcome === "stuck") throw new Error(`fulfilment ${credited.outcome}`);
      // 扣到錢卻沒有延長（授權在這段時間被撤銷）：關掉續扣避免再扣，信是通知站長退款
      if (credited.outcome === "orphan") await setAutoRenew(license.id, false);
      await deliverOrderMail(order.id, secret);
    } catch (error) {
      // 錢已經扣到，只是還沒入帳：由 SHOPLINE 的付款通知補完。先記成處理中，入帳前不會再扣同一期
      console.error(`[cron] charged but not credited ${order.id}`, error);
      await markChargePending(license.id, order.id);
      return "processing";
    }
    return "charged";
  }
  if (outcome.outcome === "processing") {
    // 結果由付款通知決定（trade.succeeded 入帳、trade.failed 記失敗）；記下這筆處理中的訂單，結果出來前不會再扣
    await markChargePending(license.id, order.id);
    return "processing";
  }
  // 付款通知已經先入帳了：以入帳為準，不記失敗
  if (!(await markOrderFailed(order, outcome.tradeOrderId))) return "processing";
  const firstFailure = !license.pastDueSince;
  const updated = await recordChargeAttempt(license.id, true);
  if (firstFailure && updated) await sendPaymentFailed(updated);
  return "failed";
}
