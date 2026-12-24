// 入帳後的信：買家的授權碼信與給站長的通知，或 orphan 訂單的退款通知。
// 和入帳分開：寄失敗只記在訂單上（mail = pending），不影響入帳，也不會讓付款通知回失敗。

import { notifyOwner, notifyOwnerOrphan, sendLicenseEmail } from "./mailer";
import { claimOrderMail, markOrderMailed } from "./orders";

/** 寄這筆訂單還沒寄的信。重複呼叫是安全的：寄過的、正在寄的都會略過。不拋出錯誤。 */
export async function deliverOrderMail(orderId: string, secret: string) {
  try {
    const claimed = await claimOrderMail(orderId, secret);
    if (!claimed) return;
    const { order, issued } = claimed;
    if (order.orphan || !issued) {
      if (await notifyOwnerOrphan(order)) await markOrderMailed(order.id);
      return;
    }
    if (await sendLicenseEmail(order, issued)) await markOrderMailed(order.id);
    await notifyOwner(order, issued);
  } catch (error) {
    console.error(`[mail] order ${orderId}`, error);
  }
}
