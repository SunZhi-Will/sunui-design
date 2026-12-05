// 區塊與搜尋統計的白名單與字串過濾。不 import 任何東西，測試可以直接載入。

/** 區塊頁的使用行為（/admin/blocks）。view：完整說明頁；sheet：型錄裡打開的預覽面板；其餘是複製。 */
export const BLOCK_ACTIONS = ["view", "sheet", "copy", "prompt", "port", "builder"] as const;
export type BlockAction = (typeof BLOCK_ACTIONS)[number];

export function isBlockAction(value: unknown): value is BlockAction {
  return typeof value === "string" && (BLOCK_ACTIONS as readonly string[]).includes(value);
}

/**
 * 搜尋字串正規化後才存：小寫、空白收成一格、最多 40 字。
 * 看起來像 email、網址或一長串數字的不存（使用者可能貼錯東西進來）。
 */
export function normalizeQuery(raw: unknown) {
  if (typeof raw !== "string") return null;
  const q = raw.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 40).trim();
  if (q.length < 2 || /@|https?:|www\.|\d{6,}/.test(q)) return null;
  return q;
}

/** 同一個請求者一天抓超過這麼多個不同區塊，視為整批抓取（爬蟲、目錄索引、自動測試），不算安裝。 */
export const SWEEP_BLOCKS = 15;

/** 不是瀏覽器、也明顯不是 CLI 的爬蟲 UA（沒有 UA 的不算：Node 的 fetch 可能不帶）。 */
const CRAWLER = /bot|crawl|spider|slurp|scrap|python|curl|wget|go-http|java\/|okhttp|libwww|httpclient|headless|lighthouse|monitor/i;

export function installKind(userAgent: string | null): "browser" | "crawler" | "tool" {
  if (userAgent && CRAWLER.test(userAgent)) return "crawler";
  return userAgent && /mozilla/i.test(userAgent) ? "browser" : "tool";
}

export type InstallSplit = {
  /** 扣掉整批抓取後，每個區塊的安裝次數 */
  blocks: Record<string, number>;
  /** 扣掉整批抓取後的不重複請求者 */
  installers: number;
  /** 整批抓取的請求者數與請求次數 */
  sweepSources: number;
  sweepRequests: number;
};

/** `instby:{day}` 的欄位是 `<請求者>:<區塊>`；依請求者分組，抓太多種區塊的整組剔除。 */
export function splitSweeps(fields: Record<string, number>, threshold = SWEEP_BLOCKS): InstallSplit {
  const byRequester = new Map<string, Record<string, number>>();
  for (const [field, n] of Object.entries(fields)) {
    const at = field.indexOf(":");
    if (at <= 0) continue;
    const who = field.slice(0, at);
    const row = byRequester.get(who) ?? {};
    row[field.slice(at + 1)] = n;
    byRequester.set(who, row);
  }
  const out: InstallSplit = { blocks: {}, installers: 0, sweepSources: 0, sweepRequests: 0 };
  for (const row of byRequester.values()) {
    const entries = Object.entries(row);
    if (entries.length > threshold) {
      out.sweepSources += 1;
      out.sweepRequests += entries.reduce((s, [, n]) => s + n, 0);
      continue;
    }
    out.installers += 1;
    for (const [block, n] of entries) out.blocks[block] = (out.blocks[block] ?? 0) + n;
  }
  return out;
}
