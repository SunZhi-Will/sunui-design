import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { hashToStrings, pipeline, sha256, type RedisCommand } from "@/lib/redis";

// 使用者資料：只存登入後真的用得到的東西（名字、頭像、候補名單、收藏）。
//
// user:{emailHash}        hash：email、name、picture、signupVia、lastVia（google / email，2026-12-05 起）、createdAt、lastLoginAt、waitlistAt、waitlistSyncedAt、saved（JSON 陣列）
// waitlist:founding       zset：emailHash → 加入時間（毫秒）。名次 = ZRANK + 1
// users:all               zset：emailHash → 建立時間（毫秒）。後台列使用者用（2026-11-27 以前建立的靠 SCAN 補）
//
// 正式環境用 Upstash Redis。本機沒設定 Redis 時寫到 .data/users.json，只給開發用。

export type UserProfile = {
  email: string;
  name: string;
  picture: string;
  /** 第一次登入用的方式；2026-12-05 以前建立的帳號沒有 */
  signupVia: LoginVia | null;
  /** 最近一次登入用的方式 */
  lastVia: LoginVia | null;
  createdAt: string;
  waitlistAt: string | null;
  /** 這個人已經寫進 Resend 的寄信名單 */
  waitlistSynced: boolean;
  saved: string[];
};

export type LoginVia = "google" | "email";
const asVia = (raw: string | undefined): LoginVia | null => (raw === "google" || raw === "email" ? raw : null);

const WAITLIST = "waitlist:founding";
const USERS = "users:all";
const MAX_SAVED = 300;

async function userKey(email: string) {
  return `user:${(await sha256(`user:${email}`)).slice(0, 32)}`;
}

function parseSaved(raw: string | undefined) {
  try {
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((v): v is string => typeof v === "string" && /^[a-z0-9-]{1,80}$/.test(v)).slice(0, MAX_SAVED) : [];
  } catch {
    return [];
  }
}

function toProfile(email: string, raw: Record<string, string>): UserProfile {
  return {
    email,
    name: raw.name ?? "",
    picture: raw.picture ?? "",
    signupVia: asVia(raw.signupVia),
    lastVia: asVia(raw.lastVia),
    createdAt: raw.createdAt ?? new Date().toISOString(),
    waitlistAt: raw.waitlistAt || null,
    waitlistSynced: Boolean(raw.waitlistSyncedAt),
    saved: parseSaved(raw.saved),
  };
}

// ---- 本機檔案版（沒有 Redis 時） ----

type DevStore = { users: Record<string, Record<string, string>>; waitlist: [string, number][] };
const devFile = () => path.join(process.cwd(), ".data", "users.json");

async function readDev(): Promise<DevStore> {
  try {
    return JSON.parse(await readFile(devFile(), "utf8")) as DevStore;
  } catch {
    return { users: {}, waitlist: [] };
  }
}

async function writeDev(store: DevStore) {
  await mkdir(path.dirname(devFile()), { recursive: true });
  await writeFile(devFile(), JSON.stringify(store, null, 2));
}

function devAllowed() {
  if (process.env.NODE_ENV === "production") throw new Error("Redis is not configured");
}

async function redis(commands: RedisCommand[]) {
  const replies = await pipeline(commands);
  if (!replies) return null;
  const failed = replies.find((r) => r.error);
  if (failed) throw new Error(`Redis error: ${failed.error}`);
  return replies;
}

// ---- 對外 ----

/** 登入成功時呼叫：第一次登入就建立資料，之後更新名字、頭像與最後登入時間。 */
export async function upsertUser(email: string, profile: { name?: string; picture?: string; via?: LoginVia } = {}) {
  const key = await userKey(email);
  const now = new Date().toISOString();
  const fields: string[] = ["email", email, "lastLoginAt", now];
  if (profile.name) fields.push("name", profile.name.slice(0, 80));
  if (profile.picture?.startsWith("https://")) fields.push("picture", profile.picture.slice(0, 500));
  if (profile.via) fields.push("lastVia", profile.via);
  const replies = await redis([
    ["HSETNX", key, "createdAt", now],
    ...(profile.via ? ([["HSETNX", key, "signupVia", profile.via]] as RedisCommand[]) : []),
    ["HSET", key, ...fields],
    ["ZADD", USERS, "NX", Date.now(), key],
  ]);
  if (replies) return;
  devAllowed();
  const store = await readDev();
  const current = store.users[key] ?? { createdAt: now };
  for (let i = 0; i < fields.length; i += 2) current[fields[i]] = fields[i + 1];
  store.users[key] = current;
  await writeDev(store);
}

export async function getUser(email: string): Promise<UserProfile> {
  const key = await userKey(email);
  const replies = await redis([["HGETALL", key]]);
  if (replies) return toProfile(email, hashToStrings(replies[0]?.result));
  devAllowed();
  return toProfile(email, (await readDev()).users[key] ?? {});
}

/** 候補名單的名次（1 起算）與總人數；沒加入回 null。 */
export async function waitlistPosition(email: string) {
  const key = await userKey(email);
  const replies = await redis([["ZRANK", WAITLIST, key], ["ZCARD", WAITLIST]]);
  if (replies) {
    const rank = replies[0]?.result;
    return typeof rank === "number" ? { position: rank + 1, total: Number(replies[1]?.result) || rank + 1 } : null;
  }
  devAllowed();
  const list = (await readDev()).waitlist;
  const index = list.findIndex(([k]) => k === key);
  return index >= 0 ? { position: index + 1, total: list.length } : null;
}

/** 加入候補名單。已經在名單上就不動（名次不會因為重按而往後）。回傳是不是這次才加入。 */
export async function joinWaitlist(email: string) {
  const key = await userKey(email);
  const at = Date.now();
  const iso = new Date(at).toISOString();
  const replies = await redis([
    ["ZADD", WAITLIST, "NX", at, key],
    ["HSETNX", key, "waitlistAt", iso],
    ["HSET", key, "email", email],
  ]);
  if (replies) return Number(replies[0]?.result) === 1;
  devAllowed();
  const store = await readDev();
  if (store.waitlist.some(([k]) => k === key)) return false;
  store.waitlist.push([key, at]);
  store.users[key] = { createdAt: iso, ...store.users[key], email, waitlistAt: iso };
  await writeDev(store);
  return true;
}

export async function markWaitlistSynced(email: string) {
  const key = await userKey(email);
  const at = new Date().toISOString();
  const replies = await redis([["HSET", key, "waitlistSyncedAt", at]]);
  if (replies) return;
  devAllowed();
  const store = await readDev();
  store.users[key] = { createdAt: at, ...store.users[key], email, waitlistSyncedAt: at };
  await writeDev(store);
}

export async function setSaved(email: string, saved: string[]) {
  const key = await userKey(email);
  const value = JSON.stringify(parseSaved(JSON.stringify(saved)));
  const replies = await redis([["HSET", key, "email", email, "saved", value]]);
  if (replies) return;
  devAllowed();
  const store = await readDev();
  store.users[key] = { createdAt: new Date().toISOString(), ...store.users[key], email, saved: value };
  await writeDev(store);
}

// ---- 後台 ----

export type AdminUser = UserProfile & { lastLoginAt: string | null; waitlistPosition: number | null };

/** 所有使用者（新的在前），後台用。Redis 和其他產品共用，所以用 users:all 索引，加上 SCAN user:* 補舊資料。 */
export async function listUsers(limit = 2000): Promise<AdminUser[]> {
  const index = await redis([["ZRANGE", USERS, 0, -1]]);
  if (!index) {
    devAllowed();
    const store = await readDev();
    const order = store.waitlist.map(([k]) => k);
    return Object.entries(store.users)
      .filter(([, raw]) => raw.email)
      .map(([key, raw]) => ({
        ...toProfile(raw.email, raw),
        lastLoginAt: raw.lastLoginAt ?? null,
        waitlistPosition: order.indexOf(key) + 1 || null,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const keys = new Set((index[0]?.result as string[] | undefined) ?? []);
  let cursor = "0";
  for (let round = 0; round < 50; round++) {
    const page = await redis([["SCAN", cursor, "MATCH", "user:*", "COUNT", 500]]);
    const [next, found] = (page?.[0]?.result as [string, string[]] | undefined) ?? ["0", []];
    for (const key of found) if (/^user:[0-9a-f]{32}$/.test(key)) keys.add(key);
    cursor = next;
    if (cursor === "0") break;
  }
  const list = [...keys].slice(0, limit);
  if (list.length === 0) return [];
  const replies = await redis(list.flatMap((key): RedisCommand[] => [["HGETALL", key], ["ZRANK", WAITLIST, key]]));
  const users: AdminUser[] = [];
  list.forEach((_, i) => {
    const raw = hashToStrings(replies?.[i * 2]?.result);
    if (!raw.email) return;
    const rank = replies?.[i * 2 + 1]?.result;
    users.push({ ...toProfile(raw.email, raw), lastLoginAt: raw.lastLoginAt ?? null, waitlistPosition: typeof rank === "number" ? rank + 1 : null });
  });
  return users.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
