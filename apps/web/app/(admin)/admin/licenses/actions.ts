"use server";

import { revalidatePath } from "next/cache";

import { isAdmin } from "@/lib/admin";
import { sendReissuedKey } from "@/lib/mailer";
import { getLicense, reissueLicense, restoreLicense, suspendLicense } from "@/lib/orders";
import { setPolarCancelAtPeriodEnd } from "@/lib/polar";

export type ReissueState = { key?: string; emailed?: boolean; error?: string };

/**
 * 後台「重發」：撤銷這把授權碼、發一把新的取代它（同訂單、同方案、同到期日、同 Team 席位）。
 * 用在 Team 成員離職，或發現授權碼外流。新的授權碼寄給購買人，也只在這裡顯示一次。
 * 不重新整理列表：列表一刷新，舊的那一列就變成「已撤銷」，按鈕連同新的授權碼一起消失。
 */
export async function reissue(_prev: ReissueState, formData: FormData): Promise<ReissueState> {
  if (!(await isAdmin())) return { error: "請先登入。" };
  const secret = process.env.SUNUI_ADMIN_TOKEN;
  if (!secret) return { error: "SUNUI_ADMIN_TOKEN 沒有設定。" };
  const licenseId = String(formData.get("licenseId") ?? "");
  if (!/^lic_[0-9a-f]{16}$/.test(licenseId)) return { error: "授權 id 不正確。" };
  try {
    const result = await reissueLicense(licenseId, secret);
    if (!result) return { error: "找不到這把授權，或它已經撤銷。" };
    const emailed = await sendReissuedKey(result.old, result.key);
    return { key: result.key, emailed };
  } catch {
    return { error: "讀寫 Redis 失敗。" };
  }
}

export type SuspendState = { error?: string; warning?: string };

/**
 * 後台「停權 / 恢復」：買家違反授權條款時用。和「重發」不同，不會產生新的授權碼，也不會寄信給買家。
 * Polar 訂閱要先到 Polar 取消續扣；取消失敗仍然停權（先止血），並提醒站長手動取消。
 */
export async function setSuspended(_prev: SuspendState, formData: FormData): Promise<SuspendState> {
  if (!(await isAdmin())) return { error: "請先登入。" };
  const licenseId = String(formData.get("licenseId") ?? "");
  if (!/^lic_[0-9a-f]{16}$/.test(licenseId)) return { error: "授權 id 不正確。" };
  try {
    if (formData.get("intent") === "restore") {
      if (!(await restoreLicense(licenseId))) return { error: "這把授權不在停權中。" };
      revalidatePath("/admin/licenses");
      return {};
    }
    const reason = String(formData.get("reason") ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
    if (!reason) return { error: "請填原因。" };
    const license = await getLicense(licenseId);
    if (!license || license.status !== "active") return { error: "找不到這把授權，或它已經不是有效狀態。" };
    if (!(await suspendLicense(licenseId, reason))) return { error: "找不到這把授權，或它已經不是有效狀態。" };
    const polar = license.autoRenew && license.renewVia === "polar" ? license.polarSubscription : undefined;
    const cancelled = polar ? await setPolarCancelAtPeriodEnd(polar, true) : true;
    revalidatePath("/admin/licenses");
    return cancelled ? {} : { warning: "已停權，但 Polar 續扣沒有取消成功，請到 Polar 後台手動取消。" };
  } catch {
    return { error: "讀寫 Redis 失敗。" };
  }
}
