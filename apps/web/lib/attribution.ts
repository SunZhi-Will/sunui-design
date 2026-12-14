// 流量來源（宣傳成效）的共用規則：瀏覽器端的 SourceBeacon、/api/track、/go/<campaign>、結帳都用這一份。
// 只記「來源代號」，不記 referrer 原文、IP 或任何識別資料。沒有 Node 依賴，瀏覽器與伺服器都能 import。

export const SOURCES = [
  "threads",
  "x",
  "facebook",
  "instagram",
  "youtube",
  "ph",
  "reddit",
  "hn",
  "github",
  "dev",
  "newsletter",
  "line",
  "discord",
  "google",
  "bing",
  "chatgpt",
  "claude",
  "perplexity",
  "gemini",
  "shadcn",
  "direct",
  "other",
] as const;
export type Source = (typeof SOURCES)[number];

export const SOURCE_LABEL: Record<Source, string> = {
  threads: "Threads",
  x: "X",
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  ph: "Product Hunt",
  reddit: "Reddit",
  hn: "Hacker News",
  github: "GitHub",
  dev: "開發者社群",
  newsletter: "電子報",
  line: "LINE",
  discord: "Discord",
  google: "Google",
  bing: "Bing",
  chatgpt: "ChatGPT",
  claude: "Claude",
  perplexity: "Perplexity",
  gemini: "Gemini",
  shadcn: "shadcn",
  direct: "直接造訪",
  other: "其他網站",
};

/** AI 助理帶來的流量，後台另外加總（SunUI 是給 agent 用的 registry，這是最想看的管道）。 */
export const AI_SOURCES: Source[] = ["chatgpt", "claude", "perplexity", "gemini"];

export const LANDINGS = ["home", "blocks", "block", "pricing", "docs", "icons", "other"] as const;
export type Landing = (typeof LANDINGS)[number];

export const LANDING_LABEL: Record<Landing, string> = {
  home: "首頁",
  blocks: "型錄",
  block: "區塊頁",
  pricing: "定價",
  docs: "文件",
  icons: "圖示",
  other: "其他頁",
};

export function isSource(value: unknown): value is Source {
  return typeof value === "string" && (SOURCES as readonly string[]).includes(value);
}

export function isLanding(value: unknown): value is Landing {
  return typeof value === "string" && (LANDINGS as readonly string[]).includes(value);
}

/** 短網址的活動代號，也會寫進 cookie 與訂單，所以只允許小寫英數與連字號。 */
export const CAMPAIGN_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;

// utm_source / ?ref= 的寫法很亂（"twitter"、"t.co"、"producthunt"），先對應到固定代號
const ALIASES: Record<string, Source> = {
  threads: "threads",
  "threads.net": "threads",
  "threads.com": "threads",
  x: "x",
  twitter: "x",
  "t.co": "x",
  facebook: "facebook",
  fb: "facebook",
  instagram: "instagram",
  ig: "instagram",
  youtube: "youtube",
  yt: "youtube",
  ph: "ph",
  producthunt: "ph",
  "product-hunt": "ph",
  reddit: "reddit",
  hn: "hn",
  hackernews: "hn",
  github: "github",
  devto: "dev",
  dev: "dev",
  newsletter: "newsletter",
  email: "newsletter",
  line: "line",
  discord: "discord",
  google: "google",
  bing: "bing",
  chatgpt: "chatgpt",
  "chatgpt.com": "chatgpt",
  openai: "chatgpt",
  claude: "claude",
  "claude.ai": "claude",
  perplexity: "perplexity",
  gemini: "gemini",
  shadcn: "shadcn",
};

// referrer 網域 → 代號。比對時去掉 www. 與 m.，再看是否以這些網域結尾
const HOSTS: [string, Source][] = [
  ["threads.net", "threads"],
  ["threads.com", "threads"],
  ["x.com", "x"],
  ["twitter.com", "x"],
  ["t.co", "x"],
  ["facebook.com", "facebook"],
  ["fb.com", "facebook"],
  ["l.facebook.com", "facebook"],
  ["instagram.com", "instagram"],
  ["youtube.com", "youtube"],
  ["youtu.be", "youtube"],
  ["producthunt.com", "ph"],
  ["reddit.com", "reddit"],
  ["news.ycombinator.com", "hn"],
  ["github.com", "github"],
  ["dev.to", "dev"],
  ["medium.com", "dev"],
  ["ithome.com.tw", "dev"],
  ["qiita.com", "dev"],
  ["zenn.dev", "dev"],
  ["chatgpt.com", "chatgpt"],
  ["chat.openai.com", "chatgpt"],
  ["claude.ai", "claude"],
  ["perplexity.ai", "perplexity"],
  ["gemini.google.com", "gemini"],
  ["ui.shadcn.com", "shadcn"],
  ["shadcn.com", "shadcn"],
  ["bing.com", "bing"],
  ["line.me", "line"],
  ["discord.com", "discord"],
  ["discordapp.com", "discord"],
];

function fromHost(host: string): Source {
  const h = host.toLowerCase().replace(/^(www|m)\./, "");
  for (const [domain, source] of HOSTS) if (h === domain || h.endsWith(`.${domain}`)) return source;
  // google.com、google.com.tw、google.co.jp 都算 Google 搜尋（gemini 已在上面先比對）
  if (/(^|\.)google\.[a-z.]+$/.test(h)) return "google";
  return "other";
}

/** 從網址參數與 referrer 判斷這次造訪的來源。siteHost 是本站網域，站內轉跳不算來源。 */
export function detectSource({
  utmSource,
  ref,
  referrer,
  siteHost,
}: {
  utmSource?: string | null;
  ref?: string | null;
  referrer?: string | null;
  siteHost: string;
}): Source {
  const tagged = (utmSource || ref || "").trim().toLowerCase();
  // utm_source 有時直接寫網域（shadcn 目錄是 ui.shadcn.com），照 referrer 網域的規則對應
  if (tagged) return ALIASES[tagged] ?? (isSource(tagged) ? tagged : tagged.includes(".") ? fromHost(tagged) : "other");
  if (!referrer) return "direct";
  let host: string;
  try {
    host = new URL(referrer).hostname;
  } catch {
    return "direct";
  }
  if (!host || host === siteHost || host === "localhost") return "direct";
  return fromHost(host);
}

export function landingOf(pathname: string): Landing {
  // 有語系前綴的網址（全站快取規劃）先去掉前綴
  const path = pathname.replace(/^\/(en|zh-TW|zh-CN|ja)(?=\/|$)/, "") || "/";
  if (path === "/") return "home";
  if (path === "/blocks") return "blocks";
  if (path.startsWith("/blocks/")) return "block";
  if (path.startsWith("/pricing")) return "pricing";
  if (path.startsWith("/docs")) return "docs";
  if (path.startsWith("/icons")) return "icons";
  return "other";
}

// ---- 第一次來源 cookie ----
// 值：`<source>.<campaign 或 ->.<YYYY-MM-DD>`。90 天，第一次寫入後不覆蓋（first touch）。
// 只存來源代號與日期，不是識別碼：同一個來源的所有人值都一樣。

export const SOURCE_COOKIE = "sunui_src";
export const SOURCE_COOKIE_DAYS = 90;

export type FirstTouch = { source: Source; campaign?: string; day: string };

export function formatSourceCookie(touch: FirstTouch) {
  return `${touch.source}.${touch.campaign ?? "-"}.${touch.day}`;
}

export function parseSourceCookie(value: string | undefined | null): FirstTouch | null {
  if (!value) return null;
  const [source, campaign, day] = value.split(".");
  if (!isSource(source) || !day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  return { source, day, ...(campaign && campaign !== "-" && CAMPAIGN_PATTERN.test(campaign) ? { campaign } : {}) };
}

// ---- 受眾維度（2026-12-10 起）：語系、裝置、國家、時段 ----

export const SITE_LOCALES = ["en", "zh-TW", "zh-CN", "ja"] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];

export const LOCALE_LABEL: Record<SiteLocale, string> = { en: "English", "zh-TW": "繁體中文", "zh-CN": "简体中文", ja: "日本語" };

export function isSiteLocale(value: unknown): value is SiteLocale {
  return typeof value === "string" && (SITE_LOCALES as readonly string[]).includes(value);
}

/** 網址前綴決定語系；英文沒有前綴。 */
export function localeOf(pathname: string): SiteLocale {
  const match = /^\/(zh-TW|zh-CN|ja)(?=\/|$)/.exec(pathname);
  return (match?.[1] as SiteLocale | undefined) ?? "en";
}
