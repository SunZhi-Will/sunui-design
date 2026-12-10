// 短網址活動清單（content/campaigns.json）。後台與 /go/<campaign> 共用。

import data from "@/content/campaigns.json";

import { CAMPAIGN_PATTERN, isSource } from "./attribution";
import { matchCampaign, type Campaign } from "./campaign-match";

export type { Campaign };

export const campaigns: Campaign[] = Object.entries(data.campaigns as Record<string, { to: string; source: string; note?: string }>).flatMap(
  ([code, c]) =>
    // 只收站內路徑，避免短網址被改成轉去別的網站
    CAMPAIGN_PATTERN.test(code) && isSource(c.source) && c.to.startsWith("/") && !c.to.startsWith("//")
      ? [{ code, to: c.to, source: c.source, note: c.note ?? "" }]
      : [],
);

/** 清單代號，或「清單代號-後綴」的單則貼文代號（lib/campaign-match.ts）。 */
export function findCampaign(code: string) {
  return matchCampaign(campaigns, code);
}
