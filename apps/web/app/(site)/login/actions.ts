"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { googleClientId, verifyGoogleCredential } from "@/lib/google-auth";
import { getI18n } from "@/lib/i18n-server";
import { sendLoginCode } from "@/lib/mailer";
import { currentUserEmail, endUserSession, requestIp, startUserSession, tooMany, userCookieBase } from "@/lib/user-auth";
import {
  CODE_COOKIE,
  CODE_TTL_SECONDS,
  createCodeTicket,
  normalizeEmail,
  randomCode,
  safeNext,
  userSecret,
  verifyCodeTicket,
} from "@/lib/user-session";
import { getUser, joinWaitlist, markWaitlistSynced, setSaved, upsertUser, waitlistPosition } from "@/lib/users";
import { addWaitlistContact } from "@/lib/waitlist";

const VERIFY_PER_TICKET = 5;

export type CodeState = { step: "email" | "code"; email?: string; error?: string; devCode?: string; sentAt?: number };

/** 登入完成後：建立使用者資料，帶 join=1 時順便加入候補名單，再回到原本的頁面。 */
async function finishLogin(email: string, next: string, join: boolean, profile: { name?: string; picture?: string; via: "google" | "email" }) {
  await startUserSession(email);
  await upsertUser(email, profile).catch((error) => console.error("[login] upsertUser", error));
  // 沒帶 join 也試一次同步：之前寄信名單沒寫成功的人，下次登入時補上
  await (join ? addToWaitlist(email) : syncWaitlistContact(email)).catch((error) => console.error("[login] waitlist", error));
  redirect(safeNext(next));
}

async function addToWaitlist(email: string) {
  await joinWaitlist(email);
  // 名單以 Redis 為準，寄信名單沒同步成功不算加入失敗
  await syncWaitlistContact(email).catch((error) => console.error("[waitlist] sync", error));
}

/** 把候補名單上的人同步到 Resend（開賣時從那裡寄信）。成功才做記號，沒成功下次登入或加入時再試。 */
async function syncWaitlistContact(email: string) {
  const user = await getUser(email);
  // 成功過就不再送：重送可能把已經退訂的人改回訂閱
  if (!user.waitlistAt || user.waitlistSynced) return;
  const result = await addWaitlistContact(email, "account");
  if (result === "ok") await markWaitlistSynced(email);
  else console.error(`[waitlist] Resend sync ${result}`);
}

/** 第一步：寄 6 位數驗證碼。驗證碼不存在伺服器，只把簽章放進這個瀏覽器的 cookie。 */
export async function sendCode(_prev: CodeState, formData: FormData): Promise<CodeState> {
  const { m } = await getI18n();
  const t = m.login;
  const email = normalizeEmail(formData.get("email"));
  if (!email) return { step: "email", error: t.errors.email };
  const secret = userSecret();
  if (!secret) return { step: "email", email, error: t.errors.setup };
  // 每個 IP 10 分鐘 6 封、每個信箱 10 分鐘 4 封、一天 20 封。避免被拿來轟炸別人的信箱，
  // 也限制能針對一個信箱猜幾次碼：能猜的次數 = 拿得到的驗證碼張數 × VERIFY_PER_TICKET
  if (
    (await tooMany("code-ip", await requestIp(), 6, 600)) ||
    (await tooMany("code-email", email, 4, 600)) ||
    (await tooMany("code-email-day", email, 20, 24 * 60 * 60))
  ) {
    return { step: "email", email, error: t.errors.tooMany };
  }

  const code = randomCode();
  (await cookies()).set(CODE_COOKIE, await createCodeTicket(email, code, secret), { ...userCookieBase, maxAge: CODE_TTL_SECONDS });

  if (!process.env.RESEND_API_KEY) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[login] 驗證碼（本機）${email}: ${code}`);
      return { step: "code", email, devCode: code, sentAt: Date.now() };
    }
    return { step: "email", email, error: t.errors.setup };
  }
  if (!(await sendLoginCode(email, code, t.mail))) return { step: "email", email, error: t.errors.send };
  return { step: "code", email, sentAt: Date.now() };
}

/**
 * 第二步：核對驗證碼。每個 IP 10 分鐘最多試 10 次；另外每一張驗證碼最多試 VERIFY_PER_TICKET 次，
 * 換 IP 也一樣（上限用固定時段計算，一張碼跨兩個時段時最多兩倍）。
 */
export async function verifyCode(_prev: CodeState, formData: FormData): Promise<CodeState> {
  const { m } = await getI18n();
  const t = m.login;
  const email = normalizeEmail(formData.get("email")) ?? undefined;
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (await tooMany("verify-ip", await requestIp(), 10, 600)) return { step: "code", email, error: t.errors.tooMany };

  const jar = await cookies();
  const ticket = jar.get(CODE_COOKIE)?.value;
  // 用簽章那一段當 key：改動 ticket 其他部分會讓簽章對不上，在後面多接字串也還是同一個 key
  const signature = ticket?.split(".")[2];
  if (signature && (await tooMany("verify-ticket", signature, VERIFY_PER_TICKET, CODE_TTL_SECONDS))) {
    return { step: "code", email, error: t.errors.tooMany };
  }
  const verified = await verifyCodeTicket(ticket, code, userSecret());
  if (!verified) return { step: "code", email, error: t.errors.code };
  jar.delete({ name: CODE_COOKIE, path: "/" });
  await finishLogin(verified, String(formData.get("next") ?? ""), formData.get("join") === "1", { via: "email" });
  return { step: "code", email };
}

/** Google 登入：驗證 Google 按鈕給的 ID token。回傳字串代表錯誤訊息（GoogleButton 會顯示）。 */
export async function loginWithGoogle(credential: string, next: string, join: boolean): Promise<string | undefined> {
  const { m } = await getI18n();
  const t = m.login.errors;
  const clientId = googleClientId();
  if (!clientId || !userSecret()) return t.setup;
  if (await tooMany("google-ip", await requestIp(), 20, 600)) return t.tooMany;
  const profile = await verifyGoogleCredential(credential, clientId);
  if (!profile) return t.google;
  await finishLogin(profile.email, next, join, { name: profile.name, picture: profile.picture, via: "google" });
}

export async function signOut() {
  await endUserSession();
  redirect("/");
}

export type JoinResult = { ok: true; position: number; total: number } | { ok: false; error: string; signIn?: boolean };

/** 已登入的人一鍵加入候補名單（候補表單與 /account 用）。沒登入就回 signIn，讓畫面導到 /login。 */
export async function joinWaitlistNow(): Promise<JoinResult> {
  const { m } = await getI18n();
  const email = await currentUserEmail();
  if (!email) return { ok: false, error: "", signIn: true };
  try {
    await addToWaitlist(email);
    const place = await waitlistPosition(email);
    return place ? { ok: true, ...place } : { ok: false, error: m.login.me.joinFailed };
  } catch (error) {
    console.error("[waitlist] join", error);
    return { ok: false, error: m.login.me.joinFailed };
  }
}

/** 收藏同步：把這個瀏覽器的收藏和帳號上的合併後存回帳號，回傳合併結果。 */
export async function syncSaved(local: string[]): Promise<string[] | null> {
  const email = await currentUserEmail();
  if (!email || !Array.isArray(local)) return null;
  try {
    const remote = (await getUser(email)).saved;
    const merged = [...remote, ...local.filter((name) => typeof name === "string" && !remote.includes(name))];
    if (merged.length !== remote.length) await setSaved(email, merged);
    return merged;
  } catch (error) {
    console.error("[saved] sync", error);
    return null;
  }
}

/** 收藏變動後整份存回帳號（刪除也要同步，所以不是合併）。 */
export async function pushSaved(list: string[]): Promise<void> {
  const email = await currentUserEmail();
  if (!email || !Array.isArray(list)) return;
  await setSaved(email, list).catch((error) => console.error("[saved] push", error));
}
