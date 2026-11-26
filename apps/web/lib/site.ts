export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100").replace(/\/$/, "");
}

export const githubUrl = "https://github.com/SunZhi-Will/sunui-design";

/** Founding member 只在這段期間販售（台北時間）。 */
export const foundingWindow = {
  opensAt: new Date("2026-11-27T00:00:00+08:00"),
  closesAt: new Date("2027-01-12T00:00:00+08:00"),
  seats: 150,
};

export type FoundingState = "upcoming" | "open" | "closed";

export function foundingState(now = new Date()): FoundingState {
  if (now < foundingWindow.opensAt) return "upcoming";
  if (now >= foundingWindow.closesAt) return "closed";
  return "open";
}

/**
 * 定價（美元）。pricing 頁、401 訊息與 agent 說明都從這裡取。
 * founding / pro / team 是買斷；monthly / yearly / teamYearly 是自動續扣的訂閱（2026-11-20 起）：
 * 美金走 Polar 的訂閱商品，新台幣走 SHOPLINE 內嵌式綁卡 + SunUI 的 cron 定期扣款。
 * 扣款前 7 天寄信通知，隨時可以在 /account 取消，取消後用到這期結束。授權碼一直是同一把。
 * 買斷只賣到 Founding 結束（2027-01-12），之後只賣訂閱（reports/限量買斷轉訂閱商業模式深度分析-2026-11-27.md）。
 */
export const prices = { pro: 129, team: 349, founding: 79, monthly: 19, yearly: 99, teamYearly: 299, teamSeats: 5 };

/** 買斷（Pro、Team）還在賣嗎。已經買斷的授權照常永久有效，這裡只管還能不能結帳。 */
export function buyoutOnSale(now = new Date()) {
  return foundingState(now) !== "closed";
}

/** 這個方案現在能不能結帳（金流設定與 Founding 席數由結帳頁另外檢查）。 */
export function planOnSale(plan: Plan, now = new Date()) {
  if (plan === "founding") return foundingState(now) === "open";
  if (plan === "pro" || plan === "team") return buyoutOnSale(now);
  return true;
}

/** 給終端機與 agent 看的一句話方案說明（英文）。 */
export function licenseSummary(now = new Date()) {
  const subs = `Pro is $${prices.monthly}/month or $${prices.yearly}/year (Team: $${prices.teamYearly}/year for ${prices.teamSeats} people), renews automatically, cancel anytime, and covers unlimited personal and client projects. Blocks installed while subscribed stay licensed after you cancel.`;
  if (!buyoutOnSale(now)) return subs;
  const buyout = ` One-time licenses ($${prices.pro}, Team $${prices.team}) are sold until Jan 12, 2027.`;
  return foundingState(now) === "open"
    ? `${subs}${buyout} Founding members pay $${prices.founding} once for lifetime Pro until the seats run out.`
    : `${subs}${buyout}`;
}

/** 實際結帳金額（新台幣，SHOPLINE Payments 只收台幣）。約等於上面的美金價，網站仍以美金標價並註明以台幣結帳。 */
export const pricesTwd = { founding: 2490, pro: 4090, team: 10990, monthly: 590, yearly: 3190, teamYearly: 9490 } as const;

export type Plan = keyof typeof pricesTwd;
export type SubscriptionPlan = "monthly" | "yearly" | "teamYearly";

export function isSubscription(plan: Plan): plan is SubscriptionPlan {
  return plan === "monthly" || plan === "yearly" || plan === "teamYearly";
}

/** 多席位方案（每席一把授權碼）：Team 買斷與 Team 年訂。 */
export function isTeamPlan(plan: Plan) {
  return plan === "team" || plan === "teamYearly";
}

/** 續扣的週期，揭露文字與信件用。 */
export function termOf(plan: SubscriptionPlan): "month" | "year" {
  return plan === "monthly" ? "month" : "year";
}

/** 從 from 往後加一期（月或年）。月底遇到短月份時落在下個月初，和多數帳單一致。 */
export function addTerm(plan: SubscriptionPlan, from: Date, periods = 1) {
  const next = new Date(from);
  if (plan === "monthly") next.setUTCMonth(next.getUTCMonth() + periods);
  else next.setUTCFullYear(next.getUTCFullYear() + periods);
  return next;
}

export function planUsd(plan: Plan) {
  return prices[plan];
}

/**
 * 方案價格的兩種幣別。實際以新台幣收款，美金是參考價。
 * 繁中介面以台幣為主、美金為輔，其他語系反過來。
 */
export function planPrice(plan: Plan, locale: string) {
  const usd = `US$${planUsd(plan)}`;
  const twd = `NT$${pricesTwd[plan].toLocaleString("en-US")}`;
  return locale === "zh-TW" ? { primary: twd, secondary: usd, usd, twd } : { primary: usd, secondary: twd, usd, twd };
}

export function isPlan(value: string): value is Plan {
  return Object.prototype.hasOwnProperty.call(pricesTwd, value);
}

function devShopline() {
  return process.env.SHOPLINE_ENV === "dev" && process.env.NODE_ENV !== "production";
}

/** SHOPLINE 金鑰都設定好了（付款通知、後台的測試連線靠這個）。 */
export function shoplineConfigured() {
  if (devShopline()) return true;
  return Boolean(process.env.SHOPLINE_MERCHANT_ID && process.env.SHOPLINE_API_KEY && process.env.SHOPLINE_SIGN_KEY);
}

/** 開賣開關：SUNUI_SALES_OPEN=1 才開放公開結帳。接上金鑰不會自動開賣，未開賣時定價頁顯示 waitlist。 */
export function salesOpen() {
  return devShopline() || process.env.SUNUI_SALES_OPEN === "1";
}

/** 公開結帳可用：金鑰齊全，而且已經開賣。 */
export function checkoutReady() {
  return shoplineConfigured() && salesOpen();
}
