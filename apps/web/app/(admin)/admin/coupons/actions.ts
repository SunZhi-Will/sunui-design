"use server";

import { revalidatePath } from "next/cache";

import { isAdmin } from "@/lib/admin";
import { createCoupon, normalizeCode, setCouponActive } from "@/lib/coupons";
import { pricesTwd, type Plan } from "@/lib/site";

export type CouponFormState = { error?: string; created?: string };

export async function addCoupon(_prev: CouponFormState, formData: FormData): Promise<CouponFormState> {
  if (!(await isAdmin())) return { error: "請重新登入後台" };
  const code = normalizeCode(formData.get("code"));
  if (!code) return { error: "優惠碼要 3 到 32 個字，只能用英文字母、數字、- 和 _" };
  const kind = formData.get("kind") === "amount" ? "amount" : "percent";
  const value = Math.round(Number(formData.get("value")));
  if (kind === "percent" && !(value >= 1 && value <= 90)) return { error: "百分比折扣要在 1 到 90 之間" };
  if (kind === "amount" && !(value >= 1 && value <= 100_000)) return { error: "折抵金額要大於 0" };
  const plans = formData.getAll("plans").map(String).filter((p): p is Plan => p in pricesTwd);
  const maxUses = Math.max(0, Math.round(Number(formData.get("maxUses")) || 0));
  const expiresRaw = String(formData.get("expiresAt") ?? "").trim();
  // 日期欄位是台北時間的那一天，到那天 23:59:59 為止
  const expiresAt = expiresRaw ? new Date(`${expiresRaw}T23:59:59+08:00`) : undefined;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) return { error: "到期日格式不對" };
  const note = String(formData.get("note") ?? "").trim().slice(0, 200);

  const ok = await createCoupon({ code, kind, value, plans, maxUses, expiresAt: expiresAt?.toISOString(), note }).catch(() => null);
  if (ok === null) return { error: "寫入 Redis 失敗，稍後再試" };
  if (!ok) return { error: `${code} 已經存在` };
  revalidatePath("/admin/coupons");
  return { created: code };
}

export async function toggleCoupon(formData: FormData) {
  if (!(await isAdmin())) return;
  await setCouponActive(String(formData.get("code") ?? ""), formData.get("active") === "1");
  revalidatePath("/admin/coupons");
}
