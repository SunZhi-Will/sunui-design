// Pro 授權使用與購買漏斗的匿名計數，給 /admin 看。
// 不存 license key 本身（只存 SunUI 的授權 id）、不存 IP 或 user agent 原文。
// 寫入一律不等待、失敗不拋出：統計壞掉不能影響安裝或結帳。

import type { Landing, Source } from "./attribution";
import { isBlockAction, normalizeQuery, type BlockAction } from "./usage-core";
import { dayKey, hashToRecord, lastDays, pipeline, randomHex, RETENTION_SECONDS, sha256, sumRecords, type RedisCommand } from "./redis";

export type FunnelField = "pricing_view" | `checkout_click:${string}`;

const BOT = /bot|crawl|spider|slurp|preview|fetch|monitor|headless|lighthouse/i;

export function isBot(userAgent: string | null) {
  return !userAgent || BOT.test(userAgent);
}

function hincr(key: string, field: string): RedisCommand[] {
  return [["HINCRBY", key, field, 1], ["EXPIRE", key, RETENTION_SECONDS]];
}

async function run(commands: RedisCommand[]) {
  try {
    await pipeline(commands);
  } catch {
    // 統計失敗不影響主流程
  }
}

/** 授權成功、回傳 Pro 原始碼時呼叫。 */
export function recordProInstall(block: string, licenseId: string, now = new Date()) {
  const day = dayKey(now);
  const iso = now.toISOString();
  const lic = `lic:${licenseId}`;
  return run([
    ...hincr(`pro:${day}`, block),
    ["HSETNX", lic, "first", iso],
    ["HSET", lic, "last", iso],
    ["HINCRBY", lic, "count", 1],
    ["SADD", `${lic}:blocks`, block],
    ["SADD", "lic:all", licenseId],
  ]);
}

/**
 * 移植指南被取用時呼叫（/r/port）。欄位是 `<platform>:<tier>:<block>`，和 Pro 安裝數分開算，
 * 才看得出哪個平台有人要。Pro 的另外更新該授權的使用紀錄，但不算進安裝次數。
 */
export function recordPort(block: string, platform: string, tier: "free" | "pro", licenseId?: string, now = new Date()) {
  const iso = now.toISOString();
  const lic = `lic:${licenseId}`;
  return run([
    ...hincr(`port:${dayKey(now)}`, `${platform}:${tier}:${block}`),
    ...(licenseId ? ([["HSETNX", lic, "first", iso], ["HSET", lic, "last", iso], ["SADD", "lic:all", licenseId]] as RedisCommand[]) : []),
  ]);
}

/** 沒帶 key（401）或授權失敗（403 / 429 / 503）時呼叫。401 依 block 記，是最直接的購買意圖。 */
export function recordProDenied(block: string, status: number, now = new Date()) {
  const day = dayKey(now);
  return run([...(status === 401 ? hincr(`pro401:${day}`, block) : []), ...hincr(`prodeny:${day}`, String(status))]);
}

export function recordFunnel(field: FunnelField, now = new Date()) {
  return run(hincr(`funnel:${dayKey(now)}`, field));
}

/** 每個工作階段一次的造訪（components/source-beacon.tsx）。欄位 `<source>:<landing>`；有活動代號另記一份。 */
export function recordVisit(source: Source, landing: Landing, campaign?: string, now = new Date()) {
  const day = dayKey(now);
  return run([...hincr(`visit:${day}`, `${source}:${landing}`), ...(campaign ? hincr(`visitcmp:${day}`, campaign) : [])]);
}

/** 短網址 /go/<campaign> 被點的次數（伺服器端計數，不受廣告攔截影響）。 */
export function recordCampaignClick(campaign: string, now = new Date()) {
  return run(hincr(`campaign:${dayKey(now)}`, campaign));
}

export async function trafficStats(days: number, now = new Date()) {
  const data = await readDaily(["visit", "visitcmp", "campaign"], days, now);
  if (!data) return null;
  return {
    days,
    /** 每日 `<source>:<landing>` 造訪數，新的在前 */
    visits: data.visit.daily,
    /** 帶 utm_campaign 的造訪，每日、新的在前 */
    campaignVisits: data.visitcmp.daily,
    /** 短網址點擊，每日、新的在前 */
    campaignClicks: data.campaign.daily,
  };
}

/** 寫進 `blk:{day}`，欄位 `<action>:<block>`，和 `installs:{day}` 同一天比對。 */
export function recordBlock(action: BlockAction, block: string, now = new Date()) {
  return run(hincr(`blk:${dayKey(now)}`, `${action}:${block}`));
}

/** 站內型錄搜尋找不到東西時（components/catalog.tsx）。 */
export function recordSearchZero(query: string, now = new Date()) {
  return run(hincr(`searchzero:${dayKey(now)}`, query));
}

export type McpSearch = { kind: "blocks" | "icons"; query?: string; zero: boolean };

/** MCP 工具呼叫（app/mcp/route.ts）。搜尋類另記查詢字串，找不到的再記一份零結果。 */
export function recordMcp(tool: string, search?: McpSearch, now = new Date()) {
  const day = dayKey(now);
  const commands = hincr(`mcp:${day}`, tool);
  const query = search ? normalizeQuery(search.query) : null;
  if (search && query) {
    const field = `${search.kind === "icons" ? "i" : "b"}:${query}`;
    commands.push(...hincr(`mcpq:${day}`, field));
    if (search.zero) commands.push(...hincr(`mcpzero:${day}`, field));
  }
  return run(commands);
}

// 不重複訪客：每日一組隨機 salt（存在 Redis，兩天後過期），元素是 sha256(salt + IP + UA) 的前 16 字。
// salt 每天換，所以跨日串不起同一個人；Redis 裡也沒有 IP 或 UA 原文。
let saltCache: { day: string; salt: string } | null = null;

async function dailySalt(day: string) {
  if (saltCache?.day === day) return saltCache.salt;
  const replies = await pipeline([
    ["SET", `uvsalt:${day}`, randomHex(16), "NX", "EX", 2 * 86_400],
    ["GET", `uvsalt:${day}`],
  ]);
  const salt = replies?.[1]?.result;
  if (typeof salt !== "string") return null;
  saltCache = { day, salt };
  return salt;
}

/** 造訪時呼叫，算每日不重複訪客（HyperLogLog，每個 key 最多 12 KB）。 */
export async function recordUniqueVisitor(ip: string, userAgent: string, now = new Date()) {
  try {
    const day = dayKey(now);
    const salt = await dailySalt(day);
    if (!salt) return;
    const id = (await sha256(`${salt}|${ip}|${userAgent}`)).slice(0, 16);
    await run([["PFADD", `uv:${day}`, id], ["EXPIRE", `uv:${day}`, RETENTION_SECONDS]]);
  } catch {
    // 統計失敗不影響主流程
  }
}

/** 每日不重複訪客，新的在前。 */
export async function uniqueVisitors(days: number, now = new Date()) {
  const keys = lastDays(days, now);
  const replies = await pipeline(keys.map((day) => ["PFCOUNT", `uv:${day}`]));
  if (!replies) return null;
  return keys.map((day, i) => ({ day, value: Number(replies[i]?.result) || 0 }));
}

/** 區塊表現、站內零結果搜尋、MCP 使用。 */
export async function usageStats(days: number, now = new Date()) {
  const data = await readDaily(["blk", "searchzero", "mcp", "mcpq", "mcpzero"], days, now);
  if (!data) return null;
  const blocks: Record<string, Partial<Record<BlockAction, number>>> = {};
  for (const [field, n] of Object.entries(data.blk.total)) {
    const at = field.indexOf(":");
    const action = field.slice(0, at);
    const block = field.slice(at + 1);
    if (!isBlockAction(action) || !block) continue;
    const row = (blocks[block] ??= {});
    row[action] = (row[action] ?? 0) + n;
  }
  return {
    days,
    blocks,
    searchZero: data.searchzero.total,
    mcpTools: data.mcp.total,
    mcpToolsByDay: data.mcp.daily,
    mcpQueries: data.mcpq.total,
    mcpZero: data.mcpzero.total,
  };
}

export { BLOCK_ACTIONS, isBlockAction, normalizeQuery, type BlockAction } from "./usage-core";

export function recordWebhook(type: string, now = new Date()) {
  return run([["HSET", "webhook:last", type, now.toISOString()]]);
}

export type DailyHash = { day: string; values: Record<string, number> };

/** 一次讀多個 `<prefix>:<day>` hash，回傳每日資料與加總。 */
async function readDaily(prefixes: string[], days: number, now = new Date()) {
  const keys = lastDays(days, now);
  const replies = await pipeline(prefixes.flatMap((prefix) => keys.map((day) => ["HGETALL", `${prefix}:${day}`])));
  if (!replies) return null;
  return Object.fromEntries(
    prefixes.map((prefix, p) => {
      const daily: DailyHash[] = keys.map((day, i) => ({ day, values: hashToRecord(replies[p * keys.length + i]?.result) }));
      return [prefix, { daily, total: sumRecords(daily.map((d) => d.values)) }];
    }),
  ) as Record<string, { daily: DailyHash[]; total: Record<string, number> }>;
}

export async function eventStats(days: number, now = new Date()) {
  const data = await readDaily(["pro", "pro401", "prodeny", "funnel", "port"], days, now);
  if (!data) return null;
  const sum = (record: Record<string, number>) => Object.values(record).reduce((s, n) => s + n, 0);
  const funnel = data.funnel.total;
  const checkoutClicks = Object.entries(funnel)
    .filter(([key]) => key.startsWith("checkout_click:"))
    .reduce((s, [, n]) => s + n, 0);
  return {
    days,
    pro: { total: sum(data.pro.total), byBlock: data.pro.total, perDay: data.pro.daily.map((d) => ({ day: d.day, value: sum(d.values) })) },
    intent: { total: sum(data.pro401.total), byBlock: data.pro401.total, perDay: data.pro401.daily.map((d) => ({ day: d.day, value: sum(d.values) })) },
    // 移植指南取用次數，鍵是 `<platform>:<tier>:<block>`
    port: { total: sum(data.port.total), byKey: data.port.total },
    denied: data.prodeny.total,
    deniedByDay: data.prodeny.daily,
    funnel: { pricingViews: funnel.pricing_view ?? 0, checkoutClicks, byField: funnel, byDay: data.funnel.daily },
  };
}

export type LicenseUsage = { first?: string; last?: string; count: number; blocks: string[] };

/** 讀多把 license 的使用紀錄（以授權 id 為鍵）。 */
export async function licenseUsage(licenseIds: string[]) {
  const usage = new Map<string, LicenseUsage>();
  if (licenseIds.length === 0) return usage;
  const replies = await pipeline(licenseIds.flatMap((id) => [["HGETALL", `lic:${id}`], ["SMEMBERS", `lic:${id}:blocks`]]));
  if (!replies) return null;
  licenseIds.forEach((id, i) => {
    const raw = replies[i * 2]?.result;
    const fields: Record<string, string> = {};
    if (Array.isArray(raw)) for (let j = 0; j + 1 < raw.length; j += 2) fields[String(raw[j])] = String(raw[j + 1]);
    const blocks = replies[i * 2 + 1]?.result;
    usage.set(id, {
      first: fields.first,
      last: fields.last,
      count: Number(fields.count) || 0,
      blocks: Array.isArray(blocks) ? blocks.map(String).sort() : [],
    });
  });
  return usage;
}

export async function webhookLast() {
  const replies = await pipeline([["HGETALL", "webhook:last"]]);
  if (!replies) return null;
  const raw = replies[0]?.result;
  const out: Record<string, string> = {};
  if (Array.isArray(raw)) for (let i = 0; i + 1 < raw.length; i += 2) out[String(raw[i])] = String(raw[i + 1]);
  return out;
}
