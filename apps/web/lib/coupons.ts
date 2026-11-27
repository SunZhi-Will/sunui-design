// 優惠碼（2026-11-27 起）：只折新台幣、只給一次付清的方案，在後台 /admin/coupons 建立。
//
// coupon:{CODE}  hash：code、kind（percent / amount）、value（percent：1 到 90；amount：折抵的新台幣金額）、
//                plans（逗號分隔的方案，空字串 = 所有一次付清的方案）、maxUses（0 = 不限）、used（已付款使用次數）、
//                expiresAt（ISO，空字串 = 不過期）、active（1 / 0）、createdAt、note（後台備註）
// coupons        zset：createdAt → CODE（後台列表）
//
// 結帳頁套用只是預覽；建立訂單時伺服器再檢查一次，折後金額寫進訂單（amountTwd），付款通知用它對帳。
// used 在入帳時加一（fulfillOrder 的入帳鎖保證一筆訂單只加一次），沒付款的訂單不佔次數。

import { hashToStrings, pipeline, type RedisCommand } from "./redis";
import { isSubscription, pricesTwd, type Plan } from "./site";

export type Coupon = {
  code: string;
  kind: "percent" | "amount";
  value: number;
  plans: Plan[];
  maxUses: number;
  used: number;
  expiresAt?: string;
  active: boolean;
  createdAt: string;
  note?: string;
};

export type CouponError = "invalid" | "expired" | "used" | "plan" | "currency";
export type CouponQuote = { ok: true; coupon: Coupon; discountTwd: number; totalTwd: number } | { ok: false; error: CouponError };

/** 結帳最低金額：折完至少要付這麼多，避免設錯變成 0 元或負數 */
export const MIN_TOTAL_TWD = 30;
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,31}$/;

export function normalizeCode(value: unknown) {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  return CODE_PATTERN.test(code) ? code : null;
}

/** 優惠碼可以用在哪些方案：一次付清的（買斷、創始、更新續購），訂閱不行 */
export function couponEligiblePlan(plan: Plan) {
  return !isSubscription(plan);
}

async function run(commands: RedisCommand[]) {
  const replies = await pipeline(commands);
  if (!replies) throw new Error("Redis is not configured");
  const failed = replies.find((r) => r.error);
  if (failed) throw new Error(`Redis error: ${failed.error}`);
  return replies;
}

function toCoupon(raw: Record<string, string>): Coupon | null {
  if (!raw.code) return null;
  return {
    code: raw.code,
    kind: raw.kind === "amount" ? "amount" : "percent",
    value: Number(raw.value) || 0,
    plans: (raw.plans ?? "").split(",").filter((p): p is Plan => p in pricesTwd),
    maxUses: Number(raw.maxUses) || 0,
    used: Number(raw.used) || 0,
    expiresAt: raw.expiresAt || undefined,
    active: raw.active !== "0",
    createdAt: raw.createdAt ?? "",
    note: raw.note || undefined,
  };
}

export async function getCoupon(code: string) {
  const normalized = normalizeCode(code);
  if (!normalized) return null;
  const [reply] = await run([["HGETALL", `coupon:${normalized}`]]);
  return toCoupon(hashToStrings(reply.result));
}

/** 折扣金額（新台幣整數元），折完不低於 MIN_TOTAL_TWD */
export function discountFor(coupon: Pick<Coupon, "kind" | "value">, priceTwd: number) {
  const raw = coupon.kind === "percent" ? Math.round((priceTwd * coupon.value) / 100) : coupon.value;
  return Math.max(0, Math.min(raw, priceTwd - MIN_TOTAL_TWD));
}

/** 檢查優惠碼能不能用在這個方案與幣別，回傳折扣與折後金額 */
export async function quoteCoupon(code: string, plan: Plan, currency: "twd" | "usd", now = new Date()): Promise<CouponQuote> {
  const coupon = await getCoupon(code).catch(() => null);
  if (!coupon || !coupon.active) return { ok: false, error: "invalid" };
  if (coupon.expiresAt && Date.parse(coupon.expiresAt) <= now.getTime()) return { ok: false, error: "expired" };
  if (coupon.maxUses > 0 && coupon.used >= coupon.maxUses) return { ok: false, error: "used" };
  if (!couponEligiblePlan(plan) || (coupon.plans.length > 0 && !coupon.plans.includes(plan))) return { ok: false, error: "plan" };
  if (currency !== "twd") return { ok: false, error: "currency" };
  const priceTwd = pricesTwd[plan];
  const discountTwd = discountFor(coupon, priceTwd);
  if (discountTwd <= 0) return { ok: false, error: "invalid" };
  return { ok: true, coupon, discountTwd, totalTwd: priceTwd - discountTwd };
}

export async function listCoupons() {
  const [ids] = await run([["ZRANGE", "coupons", 0, -1, "REV"]]);
  const codes = Array.isArray(ids.result) ? (ids.result as string[]) : [];
  if (codes.length === 0) return [];
  const replies = await run(codes.map((code): RedisCommand => ["HGETALL", `coupon:${code}`]));
  return replies.map((r) => toCoupon(hashToStrings(r.result))).filter((c): c is Coupon => c !== null);
}

export type NewCoupon = Pick<Coupon, "code" | "kind" | "value" | "plans" | "maxUses" | "expiresAt" | "note">;

/** 建立優惠碼；同一個碼已存在時回 false，不覆寫已使用次數 */
export async function createCoupon(input: NewCoupon) {
  const createdAt = new Date().toISOString();
  const [created] = await run([["HSETNX", `coupon:${input.code}`, "code", input.code]]);
  if (Number(created.result) !== 1) return false;
  await run([
    [
      "HSET",
      `coupon:${input.code}`,
      "kind",
      input.kind,
      "value",
      input.value,
      "plans",
      input.plans.join(","),
      "maxUses",
      input.maxUses,
      "used",
      0,
      "expiresAt",
      input.expiresAt ?? "",
      "active",
      "1",
      "createdAt",
      createdAt,
      "note",
      input.note ?? "",
    ],
    ["ZADD", "coupons", Date.now(), input.code],
  ]);
  return true;
}

export async function setCouponActive(code: string, active: boolean) {
  const normalized = normalizeCode(code);
  if (!normalized) return;
  await run([["HSET", `coupon:${normalized}`, "active", active ? "1" : "0"]]);
}
