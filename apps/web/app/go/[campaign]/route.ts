import { after } from "next/server";

import { isInternalRequest } from "@/lib/admin-session";
import { findCampaign } from "@/lib/campaigns";
import { isBot, recordCampaignClick } from "@/lib/events";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// 宣傳用短網址：/go/threads、/go/ph……計數後轉到目標頁，並帶上 utm 參數，
// 讓 SourceBeacon 記下來源與活動、結帳時寫進訂單。清單在 content/campaigns.json。
export async function GET(request: Request, { params }: { params: Promise<{ campaign: string }> }) {
  const { campaign: code } = await params;
  const campaign = findCampaign(code.toLowerCase());
  if (!campaign) return Response.redirect(`${siteUrl()}/`, 302);

  if (!isBot(request.headers.get("user-agent")) && !isInternalRequest(request)) after(() => recordCampaignClick(campaign.code));
  const target = new URL(campaign.to, siteUrl());
  target.searchParams.set("utm_source", campaign.source);
  target.searchParams.set("utm_campaign", campaign.code);
  return new Response(null, { status: 302, headers: { Location: target.toString(), "Cache-Control": "no-store" } });
}
