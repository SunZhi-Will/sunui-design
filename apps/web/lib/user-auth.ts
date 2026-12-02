import { cookies, headers } from "next/headers";

import { clientIpFrom } from "@/lib/client-ip";
import { pipeline, sha256 } from "@/lib/redis";
import { USER_COOKIE, USER_HINT_COOKIE, USER_SESSION_TTL_SECONDS, createUserSession, userSecret, verifyUserSession } from "@/lib/user-session";

/** 目前登入的 email（server component、server action 用）。沒登入回 null。 */
export async function currentUserEmail() {
  const secret = userSecret();
  if (!secret) return null;
  return verifyUserSession((await cookies()).get(USER_COOKIE)?.value, secret);
}

const cookieBase = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };

export async function startUserSession(email: string) {
  const secret = userSecret();
  if (!secret) throw new Error("SUNUI_ADMIN_TOKEN is not set");
  const jar = await cookies();
  jar.set(USER_COOKIE, await createUserSession(email, secret), { ...cookieBase, maxAge: USER_SESSION_TTL_SECONDS });
  jar.set(USER_HINT_COOKIE, userInitial(email), { ...cookieBase, httpOnly: false, maxAge: USER_SESSION_TTL_SECONDS });
}

export async function endUserSession() {
  const jar = await cookies();
  jar.delete({ name: USER_COOKIE, path: "/" });
  jar.delete({ name: USER_HINT_COOKIE, path: "/" });
}

/** 頁首帳號鈕顯示的字：信箱首字，非英數字時用 "•"。 */
export function userInitial(email: string) {
  const c = email.trim().slice(0, 1).toLowerCase();
  return /^[a-z0-9]$/.test(c) ? c : "•";
}

export { cookieBase as userCookieBase };

export async function requestIp() {
  return clientIpFrom(await headers());
}

const memoryHits = new Map<string, number[]>();

/**
 * 次數上限：同一個 key（IP 或 email）在 windowSeconds 內最多 limit 次。
 * Redis 可用時跨 instance 計算，否則退回這個 instance 的記憶體。
 */
export async function tooMany(kind: string, id: string, limit: number, windowSeconds: number) {
  const now = Date.now();
  try {
    const key = `rl:user:${kind}:${(await sha256(`${kind}:${id}`)).slice(0, 24)}:${Math.floor(now / 1000 / windowSeconds)}`;
    const replies = await pipeline([["INCR", key], ["EXPIRE", key, windowSeconds]]);
    // 單一指令出錯時 result 不是數字，不能當成「沒超過」，要退回記憶體版
    if (replies && typeof replies[0]?.result === "number") return replies[0].result > limit;
  } catch {
    // 退回記憶體版
  }
  const mem = `${kind}:${id}`;
  const recent = (memoryHits.get(mem) ?? []).filter((t) => now - t < windowSeconds * 1000);
  recent.push(now);
  memoryHits.set(mem, recent);
  return recent.length > limit;
}
