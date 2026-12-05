// /admin 多個頁面共用的資料組合：SunUI 自己的授權（Redis）× 安裝使用紀錄（Redis）。

import { daysBetween } from "./admin";
import { licenseUsage, type LicenseUsage } from "./events";
import { licenseExpired, listAllOrders, listLicenses, type License, type Order } from "./orders";
import { redisEnabled } from "./redis";
import { isSubscription } from "./site";
import { listUsers } from "./users";

/** 買超過這麼多天仍然 0 安裝，列入沉睡名單。 */
export const DORMANT_DAYS = 3;

export type LicenseRow = License & { usage: LicenseUsage };

export async function licenseOverview(now = new Date()) {
  if (!redisEnabled()) return { ok: false as const, error: "尚未設定 Upstash Redis" };
  let licenses: License[];
  try {
    licenses = await listLicenses();
  } catch {
    return { ok: false as const, error: "讀不到 Redis" };
  }
  const usage = licenses.length ? await licenseUsage(licenses.map((l) => l.id)).catch(() => null) : null;
  const rows: LicenseRow[] = licenses.map((l) => ({ ...l, usage: usage?.get(l.id) ?? { count: 0, blocks: [] } }));
  const iso = now.toISOString();
  const granted = rows.filter((r) => r.status === "active" && !licenseExpired(r));
  const activated = granted.filter((r) => r.usage.count > 0);
  const dormant = granted.filter((r) => r.usage.count === 0 && daysBetween(r.createdAt, iso) >= DORMANT_DAYS);
  const firstInstallDays = activated.flatMap((r) => (r.usage.first ? [daysBetween(r.createdAt, r.usage.first)] : []));
  return { ok: true as const, rows, granted, activated, dormant, medianFirstInstall: median(firstInstallDays) };
}

function median(values: number[]) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export type RenewalKind = "auto" | "cancelled" | "updates";
export const RENEWAL_KIND_LABEL: Record<RenewalKind, string> = {
  auto: "訂閱・會自動續扣",
  cancelled: "訂閱・已取消自動續扣",
  updates: "買斷・一年更新期結束",
};
export const RENEWAL_WINDOWS = [30, 60, 90] as const;

/**
 * 續約管線：有效授權依「到期日落在幾天內」分組。Team 只算第 1 席（扣款、續期都記在第 1 席）。
 * 只看還沒到期的；已過期的不在管線裡。
 */
export function renewalPipeline(licenses: License[], now = new Date()) {
  const t = now.getTime();
  const rows: Record<RenewalKind, number[]> = { auto: [0, 0, 0], cancelled: [0, 0, 0], updates: [0, 0, 0] };
  const pastDue: License[] = [];
  for (const l of licenses) {
    if (l.status !== "active" || !l.expiresAt || (l.seat && l.seat > 1)) continue;
    if (l.pastDueSince || (l.chargeFails ?? 0) > 0) pastDue.push(l);
    const left = (Date.parse(l.expiresAt) - t) / 86_400_000;
    if (left < 0) continue;
    const bucket = RENEWAL_WINDOWS.findIndex((w) => left <= w);
    if (bucket < 0) continue;
    const kind: RenewalKind = isSubscription(l.plan) ? (l.autoRenew ? "auto" : "cancelled") : "updates";
    rows[kind][bucket] += 1;
  }
  return { rows, pastDue };
}

/** SUNUI_ADMIN_EMAILS 裡的信箱（小寫）。 */
export function ownerEmails() {
  return new Set((process.env.SUNUI_ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean));
}

/**
 * 不算進統計的訂單：後台「測試 SHOPLINE 連線」建立的，以及站長自己的信箱下的單（開賣前後的結帳測試）。
 * 只影響數字；訂單明細照樣列出，並標「測試」或「站長」。
 */
export function isTestOrder(order: Pick<Order, "test" | "email">, owners = ownerEmails()) {
  return Boolean(order.test) || owners.has(order.email.trim().toLowerCase());
}

/**
 * email → 名字，後台列客戶用。來源：帳號上的名字（Google 登入），以及結帳頁選填的名字（較新的訂單優先）。
 * 都沒有就不在表裡，畫面上只顯示 email。
 */
export async function customerNames(orders?: Order[]) {
  const [users, all] = await Promise.all([listUsers().catch(() => []), orders ? Promise.resolve(orders) : listAllOrders().catch(() => [] as Order[])]);
  const names = new Map<string, string>();
  for (const u of users) if (u.name) names.set(u.email.toLowerCase(), u.name);
  // listAllOrders 是新的在前：從舊到新覆寫，最後留下最新一筆的名字
  for (const o of [...all].reverse()) if (o.name) names.set(o.email.toLowerCase(), o.name);
  return names;
}
