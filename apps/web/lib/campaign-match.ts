// 短網址代號比對，不依賴路徑別名，測試可以直接載入。lib/campaigns.ts 用它。

import { CAMPAIGN_PATTERN, type Source } from "./attribution.ts";

export type Campaign = { code: string; to: string; source: Source; note: string };

/**
 * 找短網址。清單裡沒有、但寫成「清單代號-後綴」的（`threads-1211-glass`、`x-launch`）沿用該代號的目的地與來源，
 * 給每一則貼文自己的代號，不用每次改 campaigns.json 再部署（2026-12-10）。後綴同樣只能是小寫英數與連字號，
 * 整個代號最多 40 字（CAMPAIGN_PATTERN），所以寫得進 cookie 與訂單。
 */
export function matchCampaign(list: Campaign[], code: string): Campaign | undefined {
  const exact = list.find((c) => c.code === code);
  if (exact || !CAMPAIGN_PATTERN.test(code)) return exact;
  // 取最長的相符前綴，清單代號本身含連字號時才不會配錯
  const base = list
    .filter((c) => code.startsWith(`${c.code}-`) && code.length > c.code.length + 1)
    .sort((a, b) => b.code.length - a.code.length)[0];
  return base ? { code, to: base.to, source: base.source, note: `${base.note}・單則貼文` } : undefined;
}
