import { after } from "next/server";

import { isInternalRequest } from "@/lib/admin-session";
import { isBot, recordFunnel } from "@/lib/events";
import { anyCheckoutReady } from "@/lib/payments";
import { isPlan, planOnSale, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// 定價頁的結帳按鈕先經過這裡計數（/admin 漏斗的「點結帳」），再轉到 SunUI 的結帳頁。
// 伺服器端計數，不需要在頁面放追蹤腳本。
export async function GET(request: Request, { params }: { params: Promise<{ plan: string }> }) {
  const { plan } = await params;
  // 不在販售中的方案（Founding 開賣期間以外）：舊連結回定價頁
  if (isPlan(plan) && !planOnSale(plan)) return Response.redirect(`${siteUrl()}/pricing`, 302);
  const open = isPlan(plan) && anyCheckoutReady();
  if (!open) return Response.redirect(`${siteUrl()}/pricing#waitlist`, 302);

  // 站長自己的瀏覽器（登入過 /admin）不計
  if (!isBot(request.headers.get("user-agent")) && !isInternalRequest(request)) after(() => recordFunnel(`checkout_click:${plan}`));
  return Response.redirect(`${siteUrl()}/checkout/${plan}`, 302);
}
