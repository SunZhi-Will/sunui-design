import { after } from "next/server";

import { isInternalRequest } from "@/lib/admin-session";
import { findCampaign } from "@/lib/campaigns";
import { isBrowser, recordCampaignClick } from "@/lib/events";
import { isLocale, LOCALE_COOKIE, negotiateLocale } from "@/lib/i18n";
import { localizeHref } from "@/lib/locale-path";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// 宣傳用短網址：/go/threads、/go/ph……計數後轉到目標頁，並帶上 utm 參數，
// 讓 SourceBeacon 記下來源與活動、結帳時寫進訂單。清單在 content/campaigns.json。
export async function GET(request: Request, { params }: { params: Promise<{ campaign: string }> }) {
  const { campaign: code } = await params;
  const campaign = findCampaign(code.toLowerCase());
  if (!campaign) return Response.redirect(`${siteUrl()}/`, 302);

  if (isBrowser(request.headers.get("user-agent")) && !isInternalRequest(request)) after(() => recordCampaignClick(campaign.code));
  // 直接轉到訪客語言的網址（/zh-TW/...）：英文頁再用腳本跳轉要多下載一整頁，手機上慢 1 秒以上（2026-12-05 量測）
  const cookieLocale = request.headers.get("cookie")?.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`))?.[1];
  const locale = isLocale(cookieLocale) ? cookieLocale : negotiateLocale(request.headers.get("accept-language"));
  const target = new URL(localizeHref(locale, campaign.to), siteUrl());
  target.searchParams.set("utm_source", campaign.source);
  target.searchParams.set("utm_campaign", campaign.code);
  return new Response(null, { status: 302, headers: { Location: target.toString(), "Cache-Control": "no-store" } });
}
