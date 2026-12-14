import { after } from "next/server";

import { isInternalRequest } from "@/lib/admin-session";
import { isBrowser, recordFunnel } from "@/lib/events";
import { anyCheckoutReady } from "@/lib/payments";
import { isPlan, planOnSale, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// 定價頁的結帳按鈕先經過這裡計數，再轉到 SunUI 的結帳頁。
// 用瀏覽器 UA 的爬蟲擋不掉，所以 /admin 漏斗改看結帳頁的 beacon（lib/usage-core.ts 的 checkoutEntries），這裡只留原始次數。
export async function GET(request: Request, { params }: { params: Promise<{ plan: string }> }) {
  const { plan } = await params;
  // 不在販售中的方案（Founding 開賣期間以外）：舊連結回定價頁
  if (isPlan(plan) && !planOnSale(plan)) return Response.redirect(`${siteUrl()}/pricing`, 302);
  const open = isPlan(plan) && anyCheckoutReady();
  if (!open) return Response.redirect(`${siteUrl()}/pricing#waitlist`, 302);

  // 站長自己的瀏覽器（登入過 /admin）不計
  if (isBrowser(request.headers.get("user-agent")) && !isInternalRequest(request)) after(() => recordFunnel(`checkout_click:${plan}`));
  return Response.redirect(`${siteUrl()}/checkout/${plan}`, 302);
}
