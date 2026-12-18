export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100").replace(/\/$/, "");
}

/** 免費區塊的安裝指令。lib/registry.ts 的 installCommand 與型錄卡片的複製鈕共用（卡片在瀏覽器端，不能載 registry）。 */
export function freeInstallCommand(name: string) {
  return `npx shadcn@latest add ${siteUrl()}/r/${name}.json`;
}

export const githubUrl = "https://github.com/SunZhi-Will/sunui-design";

/** Founding member 只在這段期間販售（台北時間）。 */
export const foundingWindow = {
  opensAt: new Date("2026-11-27T00:00:00+08:00"),
  // 2026-12-19 從 01-12 延到 01-21 00:00（賣到 01-20 23:59）：涵蓋 Product Hunt（01-16）與 Show HN（01-18）那一週。
  // 只延這一次，新日期是最終日。依據：reports/元件庫競品與商業決策研究.md
  closesAt: new Date("2027-01-21T00:00:00+08:00"),
  // 2026-11-28 從 150 降到 100：終身更新是長期成本，名額少一點稀缺感也比較真實。
  // 檢查與計數都在 orders.ts（seats:founding），每個 email 限一席
  seats: 100,
};

export type FoundingState = "upcoming" | "open" | "closed";

export function foundingState(now = new Date()): FoundingState {
  if (now < foundingWindow.opensAt) return "upcoming";
  if (now >= foundingWindow.closesAt) return "closed";
  return "open";
}

/**
 * 定價（美元）。pricing 頁、401 訊息與 agent 說明都從這裡取。
 * 2026-11-27 定案（reports/限量買斷轉訂閱商業模式深度分析-2026-11-27.md 第 8 節）：
 * - founding：真正的終身，含之後所有更新。限 100 席（每個 email 一席）、不可轉讓、只賣到 2027-01-20，是唯一終身更新的方案。
 * - pro / team：買斷，永久擁有，含一年內的新區塊與更新（授權的 expiresAt = 購買後一年，不自動續扣）。
 *   一年後已經下載的照常可用，想拿新東西再買 proUpdate / teamUpdate（再一年，一樣不自動扣款）。
 *   2026-11-27 以前買的 pro / team 沒有 expiresAt，照當時的承諾永久更新。
 * - monthly / yearly / teamYearly：自動續扣的訂閱。美金走 Polar 的訂閱商品，新台幣走 SHOPLINE 內嵌式綁卡 + cron 扣款。
 *   扣款前 7 天寄信通知，隨時可以在 /account 取消，取消後用到這期結束。授權碼一直是同一把。
 */
export const prices = {
  pro: 129,
  team: 349,
  founding: 79,
  monthly: 19,
  yearly: 99,
  teamYearly: 299,
  proUpdate: 79,
  teamUpdate: 219,
  teamSeats: 5,
};

/** 這個方案現在能不能結帳（金流設定、Founding 席數、續購資格由結帳頁另外檢查）。 */
export function planOnSale(plan: Plan, now = new Date()) {
  if (plan === "founding") return foundingState(now) === "open";
  return true;
}

/** 給終端機與 agent 看的一句話方案說明（英文）。 */
export function licenseSummary(now = new Date()) {
  const base = `Pro is a one-time $${prices.pro} (Team: $${prices.team} for ${prices.teamSeats} people) that you own forever, with a year of new blocks and updates included; another year of updates is $${prices.proUpdate} (Team $${prices.teamUpdate}); paid by card in NT$ it renews automatically until turned off; paid in US$, or in NT$ another way (ATM, LINE Pay and more; no installments), it is renewed by hand. Or subscribe for $${prices.monthly}/month or $${prices.yearly}/year (Team $${prices.teamYearly}/year), cancel anytime. Every plan covers unlimited personal and client projects, and installed blocks stay licensed forever.`;
  return foundingState(now) === "open"
    ? `${base} Founding members pay $${prices.founding} once for Pro with every future update, one per person and not transferable, until the seats run out.`
    : base;
}

/** 實際結帳金額（新台幣，SHOPLINE Payments 只收台幣）。約等於上面的美金價，網站仍以美金標價並註明以台幣結帳。 */
export const pricesTwd = {
  founding: 2490,
  pro: 4090,
  team: 10990,
  monthly: 590,
  yearly: 3190,
  teamYearly: 9490,
  proUpdate: 2490,
  teamUpdate: 6890,
} as const;

export type Plan = keyof typeof pricesTwd;
export type SubscriptionPlan = "monthly" | "yearly" | "teamYearly";
export type UpdatePlan = "proUpdate" | "teamUpdate";

export function isSubscription(plan: Plan): plan is SubscriptionPlan {
  return plan === "monthly" || plan === "yearly" || plan === "teamYearly";
}

/** 買斷授權的更新續購（再一年更新，不自動扣款）。 */
export function isUpdatePlan(plan: Plan): plan is UpdatePlan {
  return plan === "proUpdate" || plan === "teamUpdate";
}

/** 附一年更新的買斷（Founding 不在內：它是終身更新）。 */
export function isBuyoutWithUpdates(plan: Plan) {
  return plan === "pro" || plan === "team";
}

/** 這個買斷方案對應的更新續購方案。 */
export function updatePlanFor(plan: Plan): UpdatePlan | null {
  if (plan === "pro") return "proUpdate";
  if (plan === "team") return "teamUpdate";
  return null;
}

/** 這把授權自動續扣時要扣哪個方案：訂閱扣同一個方案，刷卡買斷扣更新續購，其他（Founding）沒有。 */
export function renewalPlan(plan: Plan): SubscriptionPlan | UpdatePlan | null {
  return isSubscription(plan) ? plan : updatePlanFor(plan);
}

/** 多席位方案（每席一把授權碼）：Team 買斷與 Team 年訂。 */
export function isTeamPlan(plan: Plan) {
  return plan === "team" || plan === "teamYearly";
}

/** 續扣的週期，揭露文字與信件用。 */
export function termOf(plan: SubscriptionPlan): "month" | "year" {
  return plan === "monthly" ? "month" : "year";
}

/** 從 from 往後加一期：月訂一個月，其他（年訂、買斷附的更新、更新續購）一年。月底遇到短月份時落在下個月初。 */
export function addTerm(plan: Plan, from: Date, periods = 1) {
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
