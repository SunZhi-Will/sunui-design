"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { checkoutCopy } from "@/lib/checkout-copy";
import { parseSourceCookie, SOURCE_COOKIE } from "@/lib/attribution";
import { normalizeCode, quoteCoupon } from "@/lib/coupons";
import { googleClientId, verifyGoogleCredential } from "@/lib/google-auth";
import { startUserSession } from "@/lib/user-auth";
import { userSecret } from "@/lib/user-session";
import { upsertUser } from "@/lib/users";
import { getLocale } from "@/lib/i18n-server";
import { clientIp } from "@/lib/license";
import { notifyOwner, sendLicenseEmail } from "@/lib/mailer";
import {
  attachSession,
  buyoutLicenseFor,
  createOrder,
  foundingSold,
  fulfillOrder,
  getOrder,
  hasActiveAutoRenew,
  hasFoundingLicense,
  linkPolarSubscription,
  linkShoplineCustomer,
  ORDER_COOKIE,
  rememberOrderCard,
  subscriptionLicenseFor,
} from "@/lib/orders";
import { paymentOptions, providerFor } from "@/lib/payments";
import { createPolarCheckout, devPolar } from "@/lib/polar";
import { pipeline, sha256 } from "@/lib/redis";
import {
  createCardBindPayment,
  createCheckoutSession,
  devCheckout,
  shoplineCustomerRef,
  shoplineRecurringReady,
} from "@/lib/shopline";
import { foundingWindow, isBuyoutWithUpdates, isPlan, isSubscription, isTeamPlan, isUpdatePlan, planOnSale } from "@/lib/site";

export type CheckoutState = { error?: string };

/** 同一個 IP 10 分鐘最多 10 次：建訂單（checkout）與 Google 驗證（google）各算各的。 */
async function rateLimited(ip: string, kind: "checkout" | "google" | "coupon" = "checkout") {
  try {
    const key = `rl:${kind}:${(await sha256(`${kind}:${ip}`)).slice(0, 24)}:${Math.floor(Date.now() / 600_000)}`;
    const replies = await pipeline([["INCR", key], ["EXPIRE", key, 600]]);
    return replies ? Number(replies[0]?.result) > 10 : false;
  } catch {
    return false;
  }
}

type OpenInput = { plan: string; email: string; currency: "twd" | "usd"; wantsCard: boolean; coupon: string; name?: string };
type Opened = { error: string } | { order: Awaited<ReturnType<typeof createOrder>>; ip: string; locale: Awaited<ReturnType<typeof getLocale>> };

/**
 * 結帳的共用檢查與建單：幣別、email、限流、Founding 名額、更新續購與訂閱的授權對象、優惠碼，最後建立訂單並寫 cookie。
 * startCheckout（導轉式與兩步式）和 subscribeWithCard（訂閱一頁完成）都走這裡，檢查只寫一次。
 */
async function openOrder(input: OpenInput): Promise<Opened> {
  const locale = await getLocale();
  const t = checkoutCopy(locale).errors;
  const { plan, email, currency, wantsCard } = input;
  // 選的幣別要真的可以用（SHOPLINE 收新台幣、Polar 收美金）
  // Founding 只在開賣期間（planOnSale）；Pro、Team 買斷一直在賣
  if (!isPlan(plan) || !planOnSale(plan) || !paymentOptions(plan)[currency]) return { error: t.closed };
  const provider = providerFor(currency);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: t.email };
  // 限流放在查 email 狀態之前：不然可以無限次用「沒有買斷」「已經在訂閱」的錯誤訊息列舉別人的 email
  const ip = clientIp(new Request("http://x", { headers: await headers() }));
  if (await rateLimited(ip)) return { error: t.rate };
  if (plan === "founding" && (await foundingSold()) >= foundingWindow.seats) return { error: t.soldOut };
  // Founding 每個 email 限一席：名額少，不讓一個人囤好幾把轉賣（放在限流之後，不能拿來列舉 email）
  if (plan === "founding" && (await hasFoundingLicense(email).catch(() => false))) return { error: t.foundingOwned };
  // 要延長哪一把授權在這裡就決定，記在訂單上（target）；入帳時只延長這一把，不再用 email 找
  let target: string | undefined;
  // 更新續購：這個 email 要有附更新期的 Pro / Team 買斷授權，不然付了錢也沒有東西可以延長
  if (isUpdatePlan(plan)) {
    const buyout = await buyoutLicenseFor(email, plan).catch(() => null);
    if (!buyout) return { error: t.noBuyout };
    target = buyout.id;
  }
  // 月訂、年訂會自動續扣：新台幣要能綁卡（內嵌式 SDK），而且同一個 email 不能同時有兩份自動扣款
  if (isSubscription(plan)) {
    if (provider === "shopline" && !shoplineRecurringReady()) return { error: t.closed };
    if (await hasActiveAutoRenew(email).catch(() => false)) return { error: t.alreadySubscribed };
    // 已取消或到期的同類訂閱：再訂一次延長那一把（授權碼不變）；個人和 Team 不互相延長
    const existing = await subscriptionLicenseFor(email).catch(() => null);
    if (existing && isTeamPlan(existing.plan) === isTeamPlan(plan)) target = existing.id;
  }

  // 優惠碼：結帳頁的套用只是預覽，這裡再檢查一次，折後金額寫進訂單
  let coupon: { code: string; discountTwd: number } | undefined;
  const rawCoupon = input.coupon.trim();
  if (rawCoupon) {
    const quote = await quoteCoupon(rawCoupon, plan, currency);
    if (!quote.ok) return { error: checkoutCopy(locale).coupon.errors[quote.error] };
    coupon = { code: quote.coupon.code, discountTwd: quote.discountTwd };
  }

  const bindCard = provider === "shopline" && isBuyoutWithUpdates(plan) && wantsCard && shoplineRecurringReady();
  let order;
  try {
    // 第一次來源（components/source-beacon.tsx 寫的 cookie），給後台算各管道營收
    const firstTouch = parseSourceCookie((await cookies()).get(SOURCE_COOKIE)?.value);
    order = await createOrder(plan, email, { provider, bindCard, target, coupon, firstTouch, name: input.name });
  } catch {
    return { error: t.upstream };
  }
  (await cookies()).set(ORDER_COOKIE, `${order.id}.${order.viewToken}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  return { order, ip, locale };
}

export async function startCheckout(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const plan = String(formData.get("plan") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const currency = formData.get("currency") === "usd" ? "usd" : "twd";
  // 新台幣買斷選刷卡：綁卡付款，更新到期自動續購。內嵌式 SDK 沒設定好時改走導轉式（不續購）
  const wantsCard = formData.get("method") !== "other";
  const opened = await openOrder({ plan, email, currency, wantsCard, coupon: String(formData.get("coupon") ?? ""), name: String(formData.get("name") ?? "") });
  if ("error" in opened) return { error: opened.error };
  const { order, ip, locale } = opened;
  const t = checkoutCopy(locale).errors;
  const provider = order.provider;
  const bindCard = Boolean(order.bindCard);
  if (!isPlan(plan)) return { error: t.closed };

  // 本機開發模式：不經過 SHOPLINE / Polar，直接入帳，方便測完整流程
  if (provider === "shopline" ? devCheckout() : devPolar()) {
    const issued = await fulfillOrder(order, "", process.env.SUNUI_ADMIN_TOKEN ?? "dev-secret");
    // 訂閱：假裝綁好卡 / 建好 Polar 訂閱，續扣流程（cron、/account）在本機也能走一遍
    if (issued && (isSubscription(plan) || bindCard)) {
      if (provider === "shopline") {
        await linkShoplineCustomer(issued.licenseId, await shoplineCustomerRef(email), { customerId: "dev", instrumentId: `dev_${order.id}` });
      } else {
        await linkPolarSubscription(issued.licenseId, `dev_${order.id}`, "dev");
      }
    }
    if (issued) {
      await sendLicenseEmail(order, issued);
      await notifyOwner(order, issued);
    }
    redirect(`/checkout/done?o=${order.id}`);
  }

  if (provider === "polar") {
    const polar = await createPolarCheckout(order);
    if (!polar.ok) return { error: t.upstream };
    if (polar.checkoutId) await attachSession(order.id, polar.checkoutId).catch(() => {});
    redirect(polar.url);
  }

  // 新台幣訂閱、刷卡買斷：導轉式不能綁卡，改到內嵌式刷卡頁
  if (isSubscription(plan) || bindCard) redirect(`/checkout/card?o=${order.id}`);

  const session = await createCheckoutSession(order, ip, locale === "zh-TW" || locale === "zh-CN" ? "zh-TW" : "en");
  if (!session.ok) return { error: t.upstream };
  if (session.sessionId) await attachSession(order.id, session.sessionId).catch(() => {});
  redirect(session.url);
}

export type CardPayResult = { nextAction?: unknown; done?: boolean; error?: string; doneUrl?: string };

/**
 * 內嵌式刷卡頁按下付款：前端 SDK 給的 paySession 轉給 SHOPLINE（綁卡並付款），回 nextAction 讓 SDK 完成付款與 3D 驗證。
 * 只有發起結帳的瀏覽器（cookie 對得上）可以付這筆訂單。
 */
export async function payWithCard(orderId: string, paySession: string): Promise<CardPayResult> {
  const locale = await getLocale();
  const t = checkoutCopy(locale).errors;
  const [cookieId, viewToken] = ((await cookies()).get(ORDER_COOKIE)?.value ?? "").split(".");
  const order = await getOrder(orderId).catch(() => null);
  if (!order || cookieId !== order.id || !viewToken || viewToken !== order.viewToken) return { error: t.closed };
  if (order.status !== "pending" || order.provider !== "shopline" || !(isSubscription(order.plan) || order.bindCard)) return { done: order.status === "paid" };
  if (typeof paySession !== "string" || paySession.length === 0 || paySession.length > 16_000) return { error: t.card };

  const ip = clientIp(new Request("http://x", { headers: await headers() }));
  if (await rateLimited(ip)) return { error: t.rate };
  return chargeCard(order, paySession, ip, locale);
}

/** 綁卡並付款：建立 SHOPLINE 付款、記下綁好的卡，回 nextAction 給前端 SDK 完成付款與 3D 驗證 */
async function chargeCard(
  order: NonNullable<Awaited<ReturnType<typeof getOrder>>>,
  paySession: string,
  ip: string,
  locale: Awaited<ReturnType<typeof getLocale>>,
): Promise<CardPayResult> {
  const t = checkoutCopy(locale).errors;
  const result = await createCardBindPayment(order, paySession, ip, locale === "zh-TW" || locale === "zh-CN" ? "zh-TW" : "en");
  if (!result.ok) return { error: t.card };
  await attachSession(order.id, result.tradeOrderId).catch(() => {});
  // 回應就帶了綁好的卡：記在這筆訂單上，入帳（trade.succeeded）時才接到這筆訂單的授權。
  // 3D 驗證沒完成、付款沒成功，就不會動到任何授權
  if (result.customerId && result.instrumentId) {
    await rememberOrderCard(order.id, result.customerId, result.instrumentId).catch(() => {});
  }
  return { nextAction: result.nextAction ?? undefined, done: !result.nextAction && result.status === "SUCCEEDED" };
}

/**
 * 新台幣訂閱一頁完成（2026-11-28，reports/結帳兩次付款按鈕深度分析-2026-11-28.md）：
 * 結帳頁直接放刷卡欄位，按下唯一的付款按鈕時，前端先拿到 paySession，這裡做完 startCheckout 的所有檢查、建立訂單、綁卡付款。
 * 訂單要真的付款才建立，不再留下只按了第一顆按鈕的空訂單。
 */
export async function subscribeWithCard(plan: string, rawEmail: string, paySession: string): Promise<CardPayResult & { field?: "email" }> {
  const email = String(rawEmail ?? "").trim().toLowerCase();
  if (!isPlan(plan) || !isSubscription(plan)) return { error: checkoutCopy(await getLocale()).errors.closed };
  if (typeof paySession !== "string" || paySession.length === 0 || paySession.length > 16_000) {
    return { error: checkoutCopy(await getLocale()).errors.card };
  }
  const opened = await openOrder({ plan, email, currency: "twd", wantsCard: true, coupon: "" });
  // email 相關的錯誤（格式、已經在訂閱）標在 email 欄位旁，卡號不用重填
  if ("error" in opened) {
    const errors = checkoutCopy(await getLocale()).errors;
    return { error: opened.error, field: opened.error === errors.email || opened.error === errors.alreadySubscribed ? "email" : undefined };
  }
  const { order, ip, locale } = opened;
  if (order.provider !== "shopline") return { error: checkoutCopy(locale).errors.closed };
  return { ...(await chargeCard(order, paySession, ip, locale)), doneUrl: `/checkout/done?o=${order.id}` };
}

export type GoogleEmailResult = { email?: string; name?: string; error?: string };

/**
 * 結帳頁「用 Google 繼續」：驗證 Google 的 ID token，回傳 Google 已驗證過的 email 填進表單。
 * 這也是登入（2026-11-28）：和 /login 的 Google 登入一樣建立 session 與使用者資料，付完款就能直接看 /account。
 * email 送出時一樣走 startCheckout 的檢查。手打的 email 沒驗證過，不算登入。
 */
export async function googleCheckoutEmail(credential: string): Promise<GoogleEmailResult> {
  const t = checkoutCopy(await getLocale()).google;
  const clientId = googleClientId();
  if (!clientId) return { error: t.failed };
  const ip = clientIp(new Request("http://x", { headers: await headers() }));
  if (await rateLimited(ip, "google")) return { error: checkoutCopy(await getLocale()).errors.rate };
  const profile = await verifyGoogleCredential(credential, clientId);
  if (!profile || profile.email.length > 254) return { error: t.failed };
  // 登入沒成功（例如沒設定 session 密鑰）不擋結帳，email 照樣填進表單
  if (userSecret()) {
    await startUserSession(profile.email).catch((error) => console.error("[checkout] google session", error));
    await upsertUser(profile.email, { name: profile.name, picture: profile.picture }).catch((error) => console.error("[checkout] upsertUser", error));
  }
  return { email: profile.email, name: profile.name || undefined };
}

export type CouponPreview = { code?: string; discountTwd?: number; totalTwd?: number; error?: string };

/** 結帳頁「套用優惠碼」：只回折扣預覽，不建立訂單、不佔使用次數。限流避免拿來猜碼。 */
export async function previewCoupon(plan: string, code: string): Promise<CouponPreview> {
  const t = checkoutCopy(await getLocale());
  if (!isPlan(plan)) return { error: t.coupon.errors.invalid };
  if (!normalizeCode(code)) return { error: t.coupon.errors.invalid };
  const ip = clientIp(new Request("http://x", { headers: await headers() }));
  if (await rateLimited(ip, "coupon")) return { error: t.errors.rate };
  const quote = await quoteCoupon(code, plan, "twd");
  if (!quote.ok) return { error: t.coupon.errors[quote.error] };
  return { code: quote.coupon.code, discountTwd: quote.discountTwd, totalTwd: quote.totalTwd };
}
