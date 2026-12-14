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

const BOT = /bot|crawl|spider|slurp|preview|fetch|monitor|headless|lighthouse|externalhit|externalagent/i;

/** 名字看得出是機器人（含沒有 UA 的）。agent 用 curl 或 node 讀指南不算機器人，所以這裡不擋。 */
export function isBot(userAgent: string | null) {
  return !userAgent || BOT.test(userAgent);
}

/**
 * 頁面行為（造訪、短網址、點結帳）只算瀏覽器。真的瀏覽器 UA 一定以 Mozilla/5.0 開頭並帶括號的平台資訊；
 * curl、node、WhatsApp 預覽與光禿禿的 "Mozilla/5.0" 都不算。
 */
export function isBrowser(userAgent: string | null) {
  return !isBot(userAgent) && /^mozilla\/5\.0 \(/i.test(userAgent ?? "");
}

/**
 * 結帳頁分步（瀏覽器回報的 checkout_view）從這天起才有。這天起「進到結帳頁」用它算，
 * 更早的日子只有 /go/checkout 的伺服器端點擊，裡面混了爬蟲與開賣測試（2026-12-14 核對 Cloud Run 紀錄）。
 */
export const CHECKOUT_VIEW_SINCE = "2026-12-10";

/** 某一天各方案「進到結帳頁」的次數。 */
export function checkoutEntries(day: string, values: Record<string, number>) {
  const prefix = day >= CHECKOUT_VIEW_SINCE ? "checkout_view:" : "checkout_click:";
  const out: Record<string, number> = {};
  for (const [field, n] of Object.entries(values)) if (field.startsWith(prefix)) out[field.slice(prefix.length)] = n;
  return out;
}

/** 同一個請求者一天抓超過這麼多個不同區塊，視為整批抓取（爬蟲、目錄索引、自動測試），不算安裝。 */
export const SWEEP_BLOCKS = 15;

/**
 * 不是瀏覽器、也明顯不是 CLI 的爬蟲 UA（沒有 UA 的不算：Node 的 fetch 可能不帶）。
 * 2026-12-10 加上 registry 索引器常用的字（Cloud Run 紀錄裡的 ui-indexador、shadcn-registry-health、
 * 21st-discovery、registry-sweep、templates-dataset-fetch、helm-ingest……），它們以前被算成安裝。
 */
const CRAWLER =
  /bot|crawl|spider|slurp|scrap|python|curl|wget|go-http|java\/|okhttp|libwww|httpclient|headless|lighthouse|monitor|index|survey|dataset|discovery|sweep|health|ingest|catalog|research|probe|sonde|decant|deploy-check/i;

export function installKind(userAgent: string | null): "browser" | "crawler" | "tool" {
  if (userAgent && CRAWLER.test(userAgent)) return "crawler";
  return userAgent && /mozilla/i.test(userAgent) ? "browser" : "tool";
}

/**
 * UA 家族：第一個產品名稱（`node`、`Bun/1.4` → `bun`、`shadcn`），小寫、只留英數與 .-_，最多 32 字。
 * 只存家族名稱，不存 UA 原文；沒有 UA 記成 `none`。
 */
export function uaFamily(userAgent: string | null) {
  const token = (userAgent ?? "").trim().split(/[\s/(;]/)[0]?.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 32);
  return token || "none";
}

/**
 * 同一個 UA 家族一天抓超過這麼多種不同區塊，就算分散在很多 IP，也當成索引器整組剔除。
 * 真人安裝會集中在少數熱門區塊；2026-12 的 `node` 家族兩天半平均抓了 131 種，每種一兩次。
 */
export const INDEXER_BLOCKS = 40;

export type FamilyStat = { requests: number; blocks: number; requesters: number; indexer: boolean };

export type InstallSplit = {
  /** 扣掉整批抓取後，每個區塊的安裝次數 */
  blocks: Record<string, number>;
  /** 扣掉整批抓取後的不重複請求者 */
  installers: number;
  /** 整批抓取的請求者數與請求次數 */
  sweepSources: number;
  sweepRequests: number;
  /** 依 UA 家族（2026-12-10 起才有；更早的欄位沒有家族，歸在 `unknown`） */
  families: Record<string, FamilyStat>;
};

/**
 * `instby:{day}` 的欄位是 `<請求者>:<區塊>`，2026-12-10 起請求者寫成 `<UA 家族>~<代號>`。
 * 先依請求者分組，抓太多種區塊的整組剔除；再依 UA 家族看，一天抓超過 indexerBlocks 種的整個家族剔除。
 */
export function splitSweeps(fields: Record<string, number>, threshold = SWEEP_BLOCKS, indexerBlocks = INDEXER_BLOCKS): InstallSplit {
  const byRequester = new Map<string, Record<string, number>>();
  for (const [field, n] of Object.entries(fields)) {
    const at = field.indexOf(":");
    if (at <= 0) continue;
    const who = field.slice(0, at);
    const row = byRequester.get(who) ?? {};
    row[field.slice(at + 1)] = n;
    byRequester.set(who, row);
  }
  const familyOf = (who: string) => (who.includes("~") ? who.slice(0, who.indexOf("~")) : "unknown");

  // 家族涵蓋了幾種區塊（所有請求者合計）
  const familyBlocks = new Map<string, Set<string>>();
  const families: Record<string, FamilyStat> = {};
  for (const [who, row] of byRequester) {
    const fam = familyOf(who);
    const set = familyBlocks.get(fam) ?? new Set<string>();
    Object.keys(row).forEach((b) => set.add(b));
    familyBlocks.set(fam, set);
    const stat = (families[fam] ??= { requests: 0, blocks: 0, requesters: 0, indexer: false });
    stat.requests += Object.values(row).reduce((s, n) => s + n, 0);
    stat.requesters += 1;
  }
  for (const [fam, set] of familyBlocks) {
    families[fam].blocks = set.size;
    // 舊資料沒有家族，不能用這條規則
    families[fam].indexer = fam !== "unknown" && set.size > indexerBlocks;
  }

  const out: InstallSplit = { blocks: {}, installers: 0, sweepSources: 0, sweepRequests: 0, families };
  for (const [who, row] of byRequester) {
    const entries = Object.entries(row);
    if (entries.length > threshold || families[familyOf(who)]?.indexer) {
      out.sweepSources += 1;
      out.sweepRequests += entries.reduce((s, [, n]) => s + n, 0);
      continue;
    }
    out.installers += 1;
    for (const [block, n] of entries) out.blocks[block] = (out.blocks[block] ?? 0) + n;
  }
  return out;
}
