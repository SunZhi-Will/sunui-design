// 免費 registry 的匿名安裝計數。只記 block 名稱、日期、來源類型與當天的匿名請求者代號，不存 IP 或 user agent 原文。
// 存在 Upstash Redis（REST，無套件依賴，可在 middleware 的 edge runtime 執行）；未設定時什麼都不做。
//
// installs:{day}        hash  區塊 → 工具請求次數（原始數字，含整批抓取）
// installs:{day}:kind   hash  browser / crawler / tool → 次數
// instby:{day}          hash  `<請求者>:<區塊>` → 次數（2026-12-03 起）。讀取時同一請求者抓超過 SWEEP_BLOCKS 個區塊就整組剔除；
//                             2026-12-10 起請求者是 `<UA 家族>~<代號>`，同一家族一天抓超過 INDEXER_BLOCKS 種也整組剔除

import { dayKey, hashToRecord, lastDays, pipeline, redisEnabled, requesterId, RETENTION_SECONDS } from "./redis";
import { installKind, splitSweeps, uaFamily, type FamilyStat } from "./usage-core";

export function installsEnabled() {
  return redisEnabled();
}

/** 瀏覽器（型錄預覽、有人直接開 JSON）與爬蟲不算安裝；其餘視為 shadcn CLI 或 agent。 */
export const sourceKind = installKind;

export async function recordInstall(name: string, userAgent: string | null, ip: string, now = new Date()) {
  const day = dayKey(now);
  const kind = installKind(userAgent);
  const commands: (string | number)[][] = [
    ["HINCRBY", `installs:${day}:kind`, kind, 1],
    ["EXPIRE", `installs:${day}:kind`, RETENTION_SECONDS],
  ];
  if (kind === "tool") {
    commands.push(["HINCRBY", `installs:${day}`, name, 1], ["EXPIRE", `installs:${day}`, RETENTION_SECONDS]);
    const who = await requesterId(day, ip, userAgent ?? "");
    if (who) commands.push(["HINCRBY", `instby:${day}`, `${uaFamily(userAgent)}~${who}:${name}`, 1], ["EXPIRE", `instby:${day}`, RETENTION_SECONDS]);
  }
  await pipeline(commands);
}

/**
 * 最近 N 天（含今天，UTC）的安裝排行與來源比例。
 * 有 instby 資料的日子用「扣掉整批抓取」的數字；更早的日子只有原始請求數，`cleanSince` 標出分界。
 */
export async function installStats(days: number, now = new Date()) {
  const keys = lastDays(days, now);
  const results = await pipeline(
    keys.flatMap((day) => [["HGETALL", `installs:${day}`], ["HGETALL", `installs:${day}:kind`], ["HGETALL", `instby:${day}`]]),
  );
  if (!results) return null;

  const blocks: Record<string, number> = {};
  const kinds: Record<string, number> = {};
  const perDay: { day: string; installs: number; raw: number; clean: boolean }[] = [];
  let raw = 0;
  let installers = 0;
  let sweepSources = 0;
  let sweepRequests = 0;
  let cleanSince: string | null = null;
  const families: Record<string, FamilyStat & { indexerDays: number }> = {};
  keys.forEach((day, i) => {
    const dayRaw = hashToRecord(results[i * 3]?.result);
    const by = hashToRecord(results[i * 3 + 2]?.result);
    const clean = Object.keys(by).length > 0;
    const split = clean ? splitSweeps(by) : null;
    const dayBlocks = split ? split.blocks : dayRaw;
    let total = 0;
    for (const [name, count] of Object.entries(dayBlocks)) {
      blocks[name] = (blocks[name] ?? 0) + count;
      total += count;
    }
    const dayRawTotal = Object.values(dayRaw).reduce((s, n) => s + n, 0);
    raw += dayRawTotal;
    if (split) {
      installers += split.installers;
      sweepSources += split.sweepSources;
      sweepRequests += split.sweepRequests;
      cleanSince = day; // keys 新的在前，最後寫入的是最早的一天
      for (const [fam, f] of Object.entries(split.families)) {
        const acc = (families[fam] ??= { requests: 0, blocks: 0, requesters: 0, indexer: false, indexerDays: 0 });
        acc.requests += f.requests;
        acc.requesters += f.requesters;
        acc.blocks = Math.max(acc.blocks, f.blocks);
        if (f.indexer) {
          acc.indexer = true;
          acc.indexerDays += 1;
        }
      }
    }
    perDay.push({ day, installs: total, raw: dayRawTotal, clean });
    for (const [kind, count] of Object.entries(hashToRecord(results[i * 3 + 1]?.result))) {
      kinds[kind] = (kinds[kind] ?? 0) + count;
    }
  });

  const top = Object.entries(blocks)
    .sort((a, b) => b[1] - a[1])
    .map(([name, installs]) => ({ name, installs }));
  return {
    days,
    from: keys[keys.length - 1],
    to: keys[0],
    /** 扣掉整批抓取後的安裝數（cleanSince 以前的日子是原始數字） */
    total: top.reduce((s, b) => s + b.installs, 0),
    /** 原始工具請求數，含整批抓取 */
    raw,
    /** cleanSince 以後：不重複請求者（每日加總）、整批抓取的來源數與請求數 */
    installers,
    sweepSources,
    sweepRequests,
    cleanSince: cleanSince as string | null,
    /** UA 家族（只有工具類請求）：請求數、單日最多涵蓋幾種區塊、請求者（每日加總）、有幾天被判成索引器 */
    families,
    kinds,
    perDay,
    top,
  };
}
