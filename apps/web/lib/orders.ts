// 訂單與授權碼，存在 Upstash Redis（SHOPLINE 只負責收款，沒有訂單後台與授權碼）。
//
// order:{id}          hash：plan、amountTwd、email、status、createdAt、paidAt、sessionId、tradeId、licenseId、keyEnc、viewToken、refundedTwd、
//                     renewal（1 = 延長既有訂閱）、periodEnd（訂閱：這筆付款後授權的到期時間）、recurring（1 = 自動續扣的那一期）、
//                     licenseIds、seatKeysEnc（Team：5 個席位各一把授權碼，逗號分隔的 id 與加密的 JSON 陣列）、
//                     provider（shopline / polar，沒有這欄的舊訂單是 shopline）、amountUsd（polar 訂單的美金金額，此時 amountTwd 為 0）、
//                     target（續購、續訂、自動續扣：建立訂單時就決定要延長的授權 id，入帳只延長這一把）、
//                     slpCustomer、slpInstrument（這筆綁卡付款綁好的卡，入帳時接到這筆訂單的授權上）、orphan（付了錢但目標授權已不能延長，要人工退款）、
//                     coupon、discountTwd（用了優惠碼：碼與折抵的新台幣，amountTwd 已是折後金額）、
//                     source、campaign、firstSeen（第一次來源 cookie sunui_src：來源代號、短網址活動、第一次造訪日，2026-11-28 起）
// orders              zset：createdAt → 訂單編號（後台列表）
// ordersession:{sid}  string：SHOPLINE sessionId 或 Polar checkout id → 訂單編號
// ordertrade:{tid}    string：SHOPLINE tradeOrderId → 訂單編號（退款、爭議的通知只帶這個）
//                     mail（pending / sent：授權碼信，或 orphan 的退款通知，寄出了沒；2026-12-24 起才有）
// order:{id}:fulfill  string：入帳鎖。處理中是「p:亂數」（60 秒過期），入帳完成後是 done（不過期）。
//                     舊版（2026-12-24 以前）是永久的 1：訂單沒有入帳卻有 1，就是當時中斷卡住的，見 scripts/stuck-orders.mjs
// order:{id}:mail     string：寄信佔用（SET NX，10 分鐘），兩個通知不會寄兩封
// tradeclaim:polar:{tid} string：Polar 續扣的交易編號 → 我們替它建的訂單編號，重送時用同一筆（舊版是 1）
// license:{hash}      hash：id、orderId、plan、status（active / suspended / revoked）、email、createdAt、display、
//                     suspendedAt、suspendReason（後台停權：違反授權條款，可恢復；revoked 是退款、拒付或重發，不可恢復）、
//                     expiresAt（只有訂閱有）、remindedFor（已寄過到期提醒的 expiresAt）、seat（Team 的席位編號）、
//                     autoRenew（1 = 到期自動扣款，0 = 已取消）、renewVia（polar / shopline）、polarSubscription、polarCustomer、
//                     slpCustomer、slpInstrument（SHOPLINE 會員 id 與綁定的卡）、chargeFails、lastChargeAt、pastDueSince、
//                     pendingOrder（SHOPLINE 續扣回「處理中」的訂單：結果出來前不再扣這一期）
// licid:{id}          string：授權 id → 授權碼雜湊
// licenses            zset：createdAt → 授權 id
// licsub:{emailHash}  string：email → 這個人的訂閱授權 id。再買一期就延長這把，授權碼不變
// polarsub:{subId}    string：Polar 訂閱 id → 授權 id（續扣的 order 用這個找授權）
// charge:{lic}:{exp}:{n} string：SHOPLINE 續扣鎖（SET NX），同一期同一次重試不會扣兩次
// seats:founding      counter：已付款的 Founding 筆數（退款會扣回）
// licfound:{emailHash} string：email → 這個人的 Founding 授權 id。每個 email 限一席（2026-11-28 起；之前賣出的沒有這筆索引）
// webhook:log         list：最近 200 則付款通知的處理結果（不含個資）
//
// 訂單與授權不設過期：這是帳務資料。訂閱的「到期」是授權上的 expiresAt，不是 Redis TTL。

import { isSource, type FirstTouch, type Source } from "./attribution";
import { decryptLicenseKey, displayKey, encryptLicenseKey, generateLicenseKey, hashLicenseKey } from "./license-key";
import { getUser } from "./users";
import { atomic, getCached, hashToStrings, pipeline, randomHex, sha256, type Guard, type RedisCommand } from "./redis";
import type { WebhookIds } from "./shopline-core";
import { ORDER_PATTERN } from "./shopline-core";
import {
  addTerm,
  isBuyoutWithUpdates,
  isSubscription,
  isTeamPlan,
  isUpdatePlan,
  prices,
  pricesTwd,
  updatePlanFor,
  type Plan,
  type UpdatePlan,
} from "./site";
import { licenseExpired } from "./subscription-core";

/** 完成頁只對「發起結帳的那個瀏覽器」顯示授權碼：cookie 存訂單編號與 viewToken。 */
export const ORDER_COOKIE = "sunui_order";

export type OrderStatus = "pending" | "paid" | "refunded" | "amount_mismatch" | "disputed" | "failed";

export type Order = {
  id: string;
  plan: Plan;
  amountTwd: number;
  email: string;
  /** 買家名字（結帳頁選填，登入過 Google 時預先填好）。2026-12-05 起才有 */
  name?: string;
  status: OrderStatus;
  createdAt: string;
  paidAt?: string;
  sessionId?: string;
  tradeId?: string;
  licenseId?: string;
  keyEnc?: string;
  viewToken: string;
  refundedTwd?: number;
  /** 後台「測試 SHOPLINE 連線」建立的訂單，不算進統計 */
  test?: boolean;
  /** 訂閱續約：延長了既有授權，沒有發新的授權碼 */
  renewal?: boolean;
  /** 訂閱：這筆付款之後授權的到期時間 */
  periodEnd?: string;
  /** 自動續扣產生的訂單（不是客戶自己結帳的） */
  recurring?: boolean;
  /** 新台幣買斷選了刷卡：內嵌式綁卡付款，更新到期自動續購 */
  bindCard?: boolean;
  /** Team：每個席位一把授權碼，依席位順序（licenseId / keyEnc 是第 1 席，向下相容） */
  licenseIds?: string[];
  /** Team：所有席位授權碼的加密 JSON 陣列 */
  seatKeysEnc?: string;
  /** 收款方：SHOPLINE（新台幣）或 Polar（美金） */
  provider: Provider;
  /** Polar 訂單的美金金額（整數美元）；SHOPLINE 訂單沒有 */
  amountUsd?: number;
  /** 續購、續訂、自動續扣：要延長的授權 id（建立訂單時決定，不在入帳時用 email 找） */
  target?: string;
  /** 綁卡付款回應帶回的卡：入帳時只接到這筆訂單的授權上 */
  slpCustomer?: string;
  slpInstrument?: string;
  /** 付了錢但目標授權已撤銷或不見了：沒有延長任何授權，要人工退款 */
  orphan?: boolean;
  /** 用了優惠碼：碼與折抵的新台幣（amountTwd 已是折後金額） */
  coupon?: string;
  discountTwd?: number;
  /** 第一次造訪的來源代號（lib/attribution.ts），2026-11-28 之前的訂單沒有 */
  source?: Source;
  /** 第一次造訪時的短網址活動代號 */
  campaign?: string;
  /** 第一次造訪的日期（YYYY-MM-DD，UTC） */
  firstSeen?: string;
  /** 已入帳，但授權碼信（orphan 是給站長的退款通知）還沒寄成功 */
  mailPending?: boolean;
};

export type Provider = "shopline" | "polar";

/** 訂單應收金額，用該幣別的最小單位（新台幣 × 100、美分），付款與退款通知都用這個比對。 */
export function expectedMinor(order: Pick<Order, "provider" | "amountTwd" | "amountUsd">) {
  return order.provider === "polar" ? (order.amountUsd ?? 0) * 100 : order.amountTwd * 100;
}

/** 後台與信件顯示用：NT$4,090 或 US$129。 */
export function orderAmountLabel(order: Pick<Order, "provider" | "amountTwd" | "amountUsd">) {
  return order.provider === "polar" ? `US$${(order.amountUsd ?? 0).toLocaleString("en-US")}` : `NT$${order.amountTwd.toLocaleString("en-US")}`;
}

/** 分幣別加總（後台銷售額）。 */
export function sumByCurrency(orders: Pick<Order, "provider" | "amountTwd" | "amountUsd">[]) {
  return orders.reduce(
    (sum, o) => (o.provider === "polar" ? { ...sum, usd: sum.usd + (o.amountUsd ?? 0) } : { ...sum, twd: sum.twd + o.amountTwd }),
    { twd: 0, usd: 0 },
  );
}

export type License = {
  id: string;
  orderId: string;
  plan: Plan;
  status: "active" | "suspended" | "revoked";
  /** 後台停權的時間與原因（只給後台看） */
  suspendedAt?: string;
  suspendReason?: string;
  email: string;
  createdAt: string;
  display: string;
  /** 訂閱的到期時間；買斷沒有 */
  expiresAt?: string;
  remindedFor?: string;
  /** Team 的席位編號（1 起算） */
  seat?: number;
  /** 疑似分享：最近一次一天內超過 10 個 IP 的日期與 IP 數 */
  shareAlertDay?: string;
  shareIps?: number;
  /** 訂閱：true = 到期自動扣款；false = 客戶已取消，用到這期結束；沒有這欄 = 舊的預付制授權 */
  autoRenew?: boolean;
  renewVia?: Provider;
  polarSubscription?: string;
  polarCustomer?: string;
  /** SHOPLINE 會員 id（paymentCustomerId）與綁定的卡（paymentInstrumentId） */
  slpCustomer?: string;
  slpInstrument?: string;
  /** SHOPLINE 續扣：這一期已經失敗幾次、最近一次嘗試的時間 */
  chargeFails?: number;
  lastChargeAt?: string;
  /** 扣款失敗、還在寬限期內 */
  pastDueSince?: string;
  /** SHOPLINE 續扣回「處理中」的訂單編號：付款通知出結果前不再扣這一期 */
  pendingOrder?: string;
};

// 自動續扣的純判斷放在 subscription-core.ts（沒有 I/O，單元測試直接引用）
export { chargeDue, GRACE_MS, licenseExpired, MAX_CHARGE_ATTEMPTS, renewalGaveUp, RETRY_GAPS_MS } from "./subscription-core";

/** 一筆訂單發出的所有授權 id（Team 有多把）。 */
export function orderLicenseIds(order: Pick<Order, "licenseId" | "licenseIds">) {
  if (order.licenseIds?.length) return order.licenseIds;
  return order.licenseId ? [order.licenseId] : [];
}


async function subscriptionKey(email: string) {
  return `licsub:${(await sha256(`licsub:${email.trim().toLowerCase()}`)).slice(0, 32)}`;
}

/** email → 這個人最新一筆附更新期的買斷（Pro / Team）授權 id。更新續購延長這一把。 */
async function buyoutKey(email: string) {
  return `licbuy:${(await sha256(`licbuy:${email.trim().toLowerCase()}`)).slice(0, 32)}`;
}

/** email → 這個人的 Founding 授權 id。Founding 每個 email 限一席，防止囤貨轉賣。 */
async function foundingKey(email: string) {
  return `licfound:${(await sha256(`licfound:${email.trim().toLowerCase()}`)).slice(0, 32)}`;
}

/** 這個 email 是否已經有一把 Founding 授權（退款撤銷的不算，可以再買；停權中的算，不能用再買一席繞過）。 */
export async function hasFoundingLicense(email: string) {
  const [r] = await run([["GET", await foundingKey(email)]]);
  if (typeof r.result !== "string") return false;
  const license = await getLicense(r.result);
  return license?.status === "active" || license?.status === "suspended";
}

/**
 * 這個 email 可以續購更新的買斷授權：Pro 續購找 Pro、Team 續購找 Team 的第 1 席。
 * 沒有、已撤銷、或是沒有更新期的終身授權（Founding、2026-11-27 以前的買斷）回 null。
 */
export async function buyoutLicenseFor(email: string, plan: UpdatePlan) {
  const license = await buyoutLicenseOf(email);
  return license && updatePlanFor(license.plan) === plan ? license : null;
}

/** 這個 email 最新一筆附更新期的買斷授權（不論 Pro 或 Team）。/account 的登入連結也用它。 */
export async function buyoutLicenseOf(email: string) {
  const [r] = await run([["GET", await buyoutKey(email)]]);
  if (typeof r.result !== "string") return null;
  const license = await getLicense(r.result);
  return license && license.status === "active" && license.expiresAt ? license : null;
}

async function run(commands: RedisCommand[]) {
  const replies = await pipeline(commands);
  if (!replies) throw new Error("Redis is not configured");
  const failed = replies.find((r) => r.error);
  if (failed) throw new Error(`Redis error: ${failed.error}`);
  return replies;
}

function toOrder(raw: Record<string, string>): Order | null {
  if (!raw.id) return null;
  return {
    id: raw.id,
    plan: raw.plan as Plan,
    amountTwd: Number(raw.amountTwd),
    email: raw.email ?? "",
    name: raw.name || undefined,
    status: raw.status as OrderStatus,
    createdAt: raw.createdAt,
    paidAt: raw.paidAt || undefined,
    sessionId: raw.sessionId || undefined,
    tradeId: raw.tradeId || undefined,
    licenseId: raw.licenseId || undefined,
    keyEnc: raw.keyEnc || undefined,
    viewToken: raw.viewToken ?? "",
    refundedTwd: raw.refundedTwd ? Number(raw.refundedTwd) : undefined,
    test: raw.test === "1",
    renewal: raw.renewal === "1",
    periodEnd: raw.periodEnd || undefined,
    licenseIds: raw.licenseIds ? raw.licenseIds.split(",").filter(Boolean) : undefined,
    seatKeysEnc: raw.seatKeysEnc || undefined,
    provider: raw.provider === "polar" ? "polar" : "shopline",
    amountUsd: raw.amountUsd ? Number(raw.amountUsd) : undefined,
    recurring: raw.recurring === "1",
    bindCard: raw.bindCard === "1",
    target: raw.target || undefined,
    slpCustomer: raw.slpCustomer || undefined,
    slpInstrument: raw.slpInstrument || undefined,
    orphan: raw.orphan === "1",
    coupon: raw.coupon || undefined,
    discountTwd: raw.discountTwd ? Number(raw.discountTwd) : undefined,
    source: isSource(raw.source) ? raw.source : undefined,
    campaign: raw.campaign || undefined,
    firstSeen: raw.firstSeen || undefined,
    mailPending: raw.mail === "pending",
  };
}

function toLicense(raw: Record<string, string>): License | null {
  if (!raw.id) return null;
  return {
    id: raw.id,
    orderId: raw.orderId,
    plan: raw.plan as Plan,
    status: raw.status as License["status"],
    suspendedAt: raw.suspendedAt || undefined,
    suspendReason: raw.suspendReason || undefined,
    email: raw.email ?? "",
    createdAt: raw.createdAt,
    display: raw.display,
    expiresAt: raw.expiresAt || undefined,
    remindedFor: raw.remindedFor || undefined,
    seat: raw.seat ? Number(raw.seat) : undefined,
    shareAlertDay: raw.shareAlertDay || undefined,
    shareIps: raw.shareIps ? Number(raw.shareIps) : undefined,
    autoRenew: raw.autoRenew === "1" ? true : raw.autoRenew === "0" ? false : undefined,
    renewVia: raw.renewVia === "polar" || raw.renewVia === "shopline" ? raw.renewVia : undefined,
    polarSubscription: raw.polarSubscription || undefined,
    polarCustomer: raw.polarCustomer || undefined,
    slpCustomer: raw.slpCustomer || undefined,
    slpInstrument: raw.slpInstrument || undefined,
    chargeFails: raw.chargeFails ? Number(raw.chargeFails) : undefined,
    lastChargeAt: raw.lastChargeAt || undefined,
    pastDueSince: raw.pastDueSince || undefined,
    pendingOrder: raw.pendingOrder || undefined,
  };
}

/** 名字：去掉控制字元與多餘空白，最多 80 字；空的回 undefined。 */
export function cleanName(raw: string | null | undefined) {
  // eslint-disable-next-line no-control-regex
  const name = String(raw ?? "").replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
  return name || undefined;
}

type CreateOptions = {
  test?: boolean;
  provider?: Provider;
  recurring?: boolean;
  bindCard?: boolean;
  target?: string;
  /** 結帳時伺服器檢查過的優惠碼（只有新台幣） */
  coupon?: { code: string; discountTwd: number };
  /** 結帳時讀到的第一次來源 cookie */
  firstTouch?: FirstTouch | null;
  /** 買家名字（選填） */
  name?: string;
};

const newOrderId = () => `SU${randomHex(11)}`;

/** 組出新訂單與寫入它的指令（還沒執行）。 */
async function prepareOrder(id: string, plan: Plan, email: string, options: CreateOptions) {
  const provider = options.provider ?? "shopline";
  // 沒填名字：自動用這個 email 帳號上的名字（Google 登入時存的）。讀不到就算了，不擋結帳
  const name = cleanName(options.name) ?? (options.test ? undefined : cleanName(await getUser(email.trim().toLowerCase()).then((u) => u.name).catch(() => "")));
  const order: Order = {
    id,
    plan,
    provider,
    // Polar 收美金：台幣金額記 0，銷售額才不會重複計算
    amountTwd: provider === "polar" ? 0 : pricesTwd[plan] - (options.coupon?.discountTwd ?? 0),
    ...(provider === "polar" ? { amountUsd: prices[plan] } : {}),
    email: email.trim().toLowerCase(),
    ...(name ? { name } : {}),
    status: "pending",
    createdAt: new Date().toISOString(),
    viewToken: randomHex(16),
    ...(options.test ? { test: true } : {}),
    ...(options.recurring ? { recurring: true } : {}),
    ...(options.bindCard ? { bindCard: true } : {}),
    ...(options.target ? { target: options.target } : {}),
    ...(options.coupon && provider !== "polar" ? { coupon: options.coupon.code, discountTwd: options.coupon.discountTwd } : {}),
    ...(options.firstTouch
      ? { source: options.firstTouch.source, firstSeen: options.firstTouch.day, ...(options.firstTouch.campaign ? { campaign: options.firstTouch.campaign } : {}) }
      : {}),
  };
  const flags = new Set(["test", "recurring", "bindCard"]);
  const fields = Object.entries(order).flatMap(([k, v]) => [k, flags.has(k) ? "1" : String(v)]);
  const commands: RedisCommand[] = [
    ["HSET", `order:${order.id}`, ...fields],
    ["ZADD", "orders", Date.now(), order.id],
  ];
  return { order, commands };
}

export async function createOrder(plan: Plan, email: string, options: CreateOptions = {}) {
  const { order, commands } = await prepareOrder(newOrderId(), plan, email, options);
  await run(commands);
  return order;
}

/**
 * Polar 續扣的那一期沒有我們的訂單編號：替這個交易編號建一筆，重送時拿回同一筆，不會每次重送都新建一筆再延長一期。
 * 回 null：舊版留下的佔用（值是 1），看不出屬於哪一筆訂單，要人工確認。
 */
export async function polarRenewalOrder(plan: Plan, license: Pick<License, "id" | "email">, tradeId: string) {
  const claimKey = `tradeclaim:polar:${tradeId}`;
  const [indexed, , claimed] = await run([
    ["GET", `ordertrade:${tradeId}`],
    ["SET", claimKey, newOrderId(), "NX"],
    ["GET", claimKey],
  ]);
  const id = typeof indexed.result === "string" ? indexed.result : String(claimed.result ?? "");
  if (!ORDER_PATTERN.test(id)) return null;
  const existing = await getOrder(id);
  if (existing) return existing;
  const { commands } = await prepareOrder(id, plan, license.email, { provider: "polar", recurring: true, target: license.id });
  // 同時到的另一個通知可能已經建好、甚至入帳了：只有還不存在時才寫，不可以把它蓋回未付款
  await atomic([{ read: ["HGET", `order:${id}`, "id"], expected: "" }], commands);
  return getOrder(id);
}

export async function attachSession(orderId: string, sessionId: string) {
  await run([
    ["HSET", `order:${orderId}`, "sessionId", sessionId],
    ["SET", `ordersession:${sessionId}`, orderId],
  ]);
}

export async function getOrder(id: string) {
  if (!ORDER_PATTERN.test(id)) return null;
  const [reply] = await run([["HGETALL", `order:${id}`]]);
  return toOrder(hashToStrings(reply.result));
}

/** 付款通知找訂單：先用 sessionId，再用我們的訂單編號，最後用 SHOPLINE 交易編號。 */
export async function findOrder(ids: WebhookIds) {
  if (ids.sessionId) {
    const [r] = await run([["GET", `ordersession:${ids.sessionId}`]]);
    if (typeof r.result === "string") return getOrder(r.result);
  }
  if (ORDER_PATTERN.test(ids.referenceOrderId)) {
    const order = await getOrder(ids.referenceOrderId);
    if (order) return order;
  }
  if (ids.tradeOrderId) {
    const [r] = await run([["GET", `ordertrade:${ids.tradeOrderId}`]]);
    if (typeof r.result === "string") return getOrder(r.result);
  }
  return null;
}

export type Fulfilled = {
  /** 授權碼原文。續約時從原訂單解密取得，解不開（換過 SUNUI_ADMIN_TOKEN）時是 null */
  key: string | null;
  licenseId: string;
  renewal: boolean;
  expiresAt?: string;
  /** Team：所有席位的授權碼（第 1 把同 key） */
  seatKeys?: string[];
};

/** 解開 Team 訂單的所有席位授權碼；不是 Team 或解不開時回 null。 */
export async function decryptSeatKeys(order: Pick<Order, "seatKeysEnc">, secret: string) {
  if (!order.seatKeysEnc) return null;
  const plain = await decryptLicenseKey(order.seatKeysEnc, secret);
  try {
    const keys = plain ? (JSON.parse(plain) as unknown) : null;
    return Array.isArray(keys) && keys.every((k) => typeof k === "string") ? (keys as string[]) : null;
  } catch {
    return null;
  }
}

/** 產生一把授權並回傳寫入 Redis 的指令（還沒執行）。 */
async function newLicense(fields: Omit<License, "id" | "display" | "status" | "createdAt">, now: string) {
  const key = generateLicenseKey();
  const hash = await hashLicenseKey(key);
  const license: License = { id: `lic_${randomHex(8)}`, status: "active", createdAt: now, display: displayKey(key), ...fields };
  const commands: RedisCommand[] = [
    ["HSET", `license:${hash}`, ...Object.entries(license).flatMap(([k, v]) => (v === undefined ? [] : [k, String(v)]))],
    ["SET", `licid:${license.id}`, hash],
    ["ZADD", "licenses", Date.now(), license.id],
  ];
  return { key, hash, license, commands };
}

/** 依授權 id 取授權（連同雜湊，續約要寫回去）。 */
async function licenseById(licenseId: string) {
  const [h] = await run([["GET", `licid:${licenseId}`]]);
  if (typeof h.result !== "string") return null;
  const [r] = await run([["HGETALL", `license:${h.result}`]]);
  const license = toLicense(hashToStrings(r.result));
  return license ? { license, hash: h.result } : null;
}

/**
 * Team（年訂或附更新期的買斷）第 1 席以外的席位雜湊：續期、取消、扣款失敗、更新續購都記在第 1 席，再同步過去。
 * 不是 Team、或不是第 1 席時回空陣列。
 */
async function siblingSeatHashes(license: Pick<License, "id" | "plan" | "seat" | "orderId">) {
  if (!isTeamPlan(license.plan) || (license.seat ?? 1) !== 1) return [];
  const order = await getOrder(license.orderId);
  const others = order ? orderLicenseIds(order).filter((id) => id !== license.id) : [];
  if (others.length === 0) return [];
  const replies = await run(others.map((id) => ["GET", `licid:${id}`]));
  return replies.map((r) => (typeof r.result === "string" ? r.result : "")).filter(Boolean);
}

/** 同步到其他席位的欄位：到期日、是否續扣、方案、扣款失敗的時間。卡片與 Polar 訂閱只留在第 1 席。 */
const SEAT_SYNCED = new Set(["expiresAt", "autoRenew", "plan", "pastDueSince"]);

/** 入帳處理鎖的秒數。只是減少白做工：真正擋住重複入帳的是最後寫入時的條件，鎖過期也不會寫兩次。 */
const FULFILL_LOCK_SECONDS = 60;

/**
 * 已經入帳過，或錢已經退回、被爭議：不可以再發授權。有 paidAt 就是入帳過，不管狀態後來變成什麼。
 * 還沒入帳就全額退款的也算（入帳一直失敗、站長先退了款，之後才收到重送的成功通知）；金額不符的除外，客戶可能退款後重付。
 */
export function orderSettled(order: Pick<Order, "status" | "paidAt" | "refundedTwd" | "provider" | "amountTwd" | "amountUsd">) {
  if (order.paidAt || order.status === "paid" || order.status === "refunded" || order.status === "disputed") return true;
  return order.status !== "amount_mismatch" && order.refundedTwd !== undefined && order.refundedTwd * 100 >= expectedMinor(order);
}

/** 付款通知帶來的續扣資料：和授權在同一次寫入，不會有「入帳了但沒有卡」的中間狀態。 */
export type RenewalLink = {
  /** SHOPLINE：通知帶的卡 */
  card?: { customerId: string; instrumentId: string };
  /** SHOPLINE：顧客編號，用來找比付款通知先到的綁卡結果 */
  customerRef?: string;
  /** Polar：訂閱 id 與顧客 id */
  polarSubscription?: string;
  polarCustomer?: string;
};

export type FulfillResult =
  /** 這次入帳了 */
  | { outcome: "issued"; issued: Fulfilled }
  /** 這次入帳了，但目標授權已不能延長，要人工退款 */
  | { outcome: "orphan" }
  /** 之前就處理完了，可以回成功 */
  | { outcome: "settled" }
  /** 另一個通知正在處理，或資料剛被改動：還不能算完成，要請對方重送 */
  | { outcome: "busy" }
  /** 舊版的永久鎖還在而訂單沒有入帳：要人工確認（scripts/stuck-orders.mjs） */
  | { outcome: "stuck" };

type Plans = { guards: Guard[]; commands: RedisCommand[]; result: FulfillResult };

/**
 * 入帳：訂單標成已付款，並發授權（或延長既有授權）、接上續扣的卡或訂閱、計優惠碼與 Founding 名額。
 *
 * 所有寫入都在最後一次 atomic() 裡，條件是「鎖還是我的、訂單還沒入帳」：
 * - 在那之前失敗：什麼都沒寫，重送會從頭做完。
 * - 寫入成功但回應遺失：訂單已經是 paid，重送會得到 settled。
 * - 鎖過期、被別人接手：條件不成立，什麼都不寫。
 *
 * 訂閱方案：同一個 email 已經有沒被撤銷的訂閱授權時，延長那一把（從目前到期日或現在，取較晚的往後加一期），
 * 授權碼不變，客戶不用改 .env.local。
 * secret 用來加密一份授權碼存在訂單裡，讓完成頁可以再顯示。
 */
export async function fulfillOrder(
  order: Pick<Order, "id">,
  tradeId: string,
  secret: string,
  options: {
    periodEnd?: string;
    link?: RenewalLink;
    /** 只給 scripts/stuck-orders.mjs：人工確認過，接手舊版留下的永久鎖 */
    recoverLegacyLock?: boolean;
  } = {},
): Promise<FulfillResult> {
  const lockKey = `order:${order.id}:fulfill`;
  const token = `p:${randomHex(12)}`;
  if (options.recoverLegacyLock) {
    const denied = await atomic([{ read: ["GET", lockKey], expected: "1" }], [["SET", lockKey, token, "EX", FULFILL_LOCK_SECONDS]]);
    if (denied) return { outcome: "busy" };
  } else {
    const [lock, held] = await run([
      ["SET", lockKey, token, "NX", "EX", FULFILL_LOCK_SECONDS],
      ["GET", lockKey],
    ]);
    if (lock.result !== "OK") {
      if (held.result === "done") return { outcome: "settled" };
      const current = await getOrder(order.id);
      if (current && orderSettled(current)) return { outcome: "settled" };
      return { outcome: held.result === "1" ? "stuck" : "busy" };
    }
  }

  // 沒寫成時的收尾。接手舊鎖的放回 1，免得還沒確認完的訂單被自動入帳；其餘直接放掉，重送不用等鎖過期。
  // 只動自己的鎖：寫入其實成功時值已經是 done，這裡不會碰到它
  const release = () => atomic([{ read: ["GET", lockKey], expected: token }], [options.recoverLegacyLock ? ["SET", lockKey, "1"] : ["DEL", lockKey]]);

  let failedGuard: number;
  let plans: Plans;
  try {
    // 上鎖後重讀：呼叫端手上的可能是舊的（例如這中間記下了綁好的卡，或別的通知已經入帳）
    const fresh = await getOrder(order.id);
    if (!fresh) throw new Error("order disappeared");
    if (orderSettled(fresh)) {
      await release();
      return { outcome: "settled" };
    }
    plans = await planFulfillment(fresh, tradeId, secret, options);
    failedGuard = await atomic(
      [
        { read: ["GET", lockKey], expected: token },
        { read: ["HGET", `order:${fresh.id}`, "status"], expected: fresh.status },
        { read: ["HGET", `order:${fresh.id}`, "paidAt"], expected: "" },
        ...plans.guards,
      ],
      [
        // 計數放最前面：萬一資料型別壞掉而出錯，後面的都還沒寫。舊版上鎖後就加過優惠碼，接手時不再加
        ...(fresh.coupon && !options.recoverLegacyLock ? [["HINCRBY", `coupon:${fresh.coupon}`, "used", 1] as RedisCommand] : []),
        ...plans.commands,
        ["SET", lockKey, "done"],
      ],
    );
  } catch (error) {
    await release().catch(() => {});
    throw error;
  }
  if (failedGuard === 0) return plans.result;
  await release().catch(() => {});
  return { outcome: "busy" };
}

/** 決定這筆訂單要寫什麼。只讀不寫；讀到的授權狀態放進 guards，寫入時若已經變了就不寫。 */
async function planFulfillment(order: Order, tradeId: string, secret: string, options: { periodEnd?: string; link?: RenewalLink }): Promise<Plans> {
  const nowDate = new Date();
  const now = nowDate.toISOString();
  const paidFields = ["status", "paid", "paidAt", now, "mail", "pending", ...(tradeId ? ["tradeId", tradeId] : [])];
  const tradeIndex: RedisCommand[] = tradeId ? [["SET", `ordertrade:${tradeId}`, order.id]] : [];
  const orphan = (): Plans => ({
    guards: [],
    commands: [["HSET", `order:${order.id}`, ...paidFields, "renewal", "1", "orphan", "1"], ...tradeIndex],
    result: { outcome: "orphan" },
  });

  /** 延長一把既有授權（Team 的其他席位一起），授權碼不變。 */
  const extend = async (found: { license: License; hash: string }, expiresAt: string, fields: string[], remove: string[]): Promise<Plans> => {
    const { license, hash } = found;
    const original = await getOrder(license.orderId);
    const keyEnc = original?.keyEnc ?? "";
    const seats = await siblingSeatHashes(license);
    return {
      // 到期日是讀出來再加的：這中間被另一筆付款延長、被退款扣回或撤銷，就不能照舊的數字寫
      guards: [
        { read: ["HGET", `license:${hash}`, "status"], expected: "active" },
        { read: ["HGET", `license:${hash}`, "expiresAt"], expected: license.expiresAt ?? "" },
      ],
      commands: [
        // 重試次數歸零、扣款失敗標記清掉
        ["HSET", `license:${hash}`, "expiresAt", expiresAt, "chargeFails", 0, ...fields],
        ["HDEL", `license:${hash}`, "pastDueSince", "lastChargeAt", "pendingOrder", ...remove],
        ...seats.flatMap((seat): RedisCommand[] => [
          ["HSET", `license:${seat}`, "expiresAt", expiresAt],
          ["HDEL", `license:${seat}`, "pastDueSince"],
        ]),
        ["HSET", `order:${order.id}`, ...paidFields, "licenseId", license.id, "renewal", "1", "periodEnd", expiresAt, ...(keyEnc ? ["keyEnc", keyEnc] : [])],
        ...tradeIndex,
        ...(await linkCommands(order, license.id, hash, seats, options.link)),
      ],
      result: { outcome: "issued", issued: { key: keyEnc ? await decryptLicenseKey(keyEnc, secret) : null, licenseId: license.id, renewal: true, expiresAt } },
    };
  };

  // 更新續購：延長這個人買斷授權的更新期一年（從到期日或現在，取較晚的往後加），授權碼不變。
  // 結帳頁已經檢查過有可以續購的授權；萬一找不到（例如付款期間被撤銷），訂單照樣記成已付款並標記，留給人處理退款
  if (isUpdatePlan(order.plan)) {
    // 目標授權在建立訂單時就決定（order.target）；沒有這欄的舊訂單才用 email 找
    const found = order.target ? await licenseById(order.target) : await buyoutLicenseFor(order.email, order.plan).then((l) => (l ? licenseById(l.id) : null));
    if (!found || found.license.status !== "active" || !found.license.expiresAt || updatePlanFor(found.license.plan) !== order.plan) return orphan();
    const current = new Date(found.license.expiresAt);
    return extend(found, addTerm(order.plan, current > nowDate ? current : nowDate).toISOString(), [], ["remindedFor"]);
  }

  const guards: Guard[] = [];
  if (isSubscription(order.plan)) {
    // 要延長哪一把在建立訂單時就決定（order.target）：同一人買了新的一把之後，舊的那一把的續扣不會延長到新的
    let existing: Awaited<ReturnType<typeof licenseById>> = null;
    if (order.target) {
      existing = await licenseById(order.target);
      // 目標不能延長了（撤銷、換成別種方案）：自動續扣的錢不可以變成一把新授權，記成 orphan 留給人退款
      if (order.recurring && !(existing && existing.license.status === "active" && isTeamPlan(existing.license.plan) === isTeamPlan(order.plan))) return orphan();
    } else {
      const ownerKey = await subscriptionKey(order.email);
      const [existingId] = await run([["GET", ownerKey]]);
      const id = typeof existingId.result === "string" ? existingId.result : "";
      existing = id ? await licenseById(id) : null;
      // 同一個 email 的另一筆訂單剛好先發了授權：重來一次，改成延長那一把
      guards.push({ read: ["GET", ownerKey], expected: id });
    }
    // 個人訂閱和 Team 年訂不互相延長（席位數不同）：換方案時發新的授權，訂閱指向新的那一把
    if (existing && existing.license.status === "active" && isTeamPlan(existing.license.plan) === isTeamPlan(order.plan)) {
      const current = existing.license.expiresAt ? new Date(existing.license.expiresAt) : nowDate;
      // 自動續扣：從原本的到期日往後加一期（寬限期內晚幾天扣到，帳期也不會漂移）；
      // 客戶自己結帳：從到期日或現在，取較晚的往後加。Polar 給了這期的結束時間就用它，和 Polar 的帳期一致
      const base = order.recurring || current > nowDate ? current : nowDate;
      const computed = addTerm(order.plan, base);
      const given = options.periodEnd ? new Date(options.periodEnd) : null;
      const expiresAt = (given && !Number.isNaN(given.getTime()) && given > current ? given : computed).toISOString();
      // 方案跟著最新一期走（月訂改年訂時後台顯示年訂）
      return extend(existing, expiresAt, ["plan", order.plan], []);
    }
  }

  // 到期日：訂閱是這一期結束；Pro / Team 買斷是附的一年更新期結束（之後已下載的照常可用）；Founding 沒有
  const given = options.periodEnd ? new Date(options.periodEnd) : null;
  const expiresAt = isSubscription(order.plan)
    ? (given && !Number.isNaN(given.getTime()) && given > nowDate ? given : addTerm(order.plan, nowDate)).toISOString()
    : isBuyoutWithUpdates(order.plan)
      ? addTerm(order.plan, nowDate).toISOString()
      : undefined;
  // 訂閱記在 licsub（續訂延長同一把），買斷記在 licbuy（更新續購延長同一把）
  const ownerKey = isSubscription(order.plan) ? await subscriptionKey(order.email) : isBuyoutWithUpdates(order.plan) ? await buyoutKey(order.email) : null;

  // Team：每個席位一把授權碼，各自計算用量、可以單獨撤銷重發。
  // Team 年訂：每席都有同一個到期日；扣款、取消、續期都記在第 1 席，再同步到其他席位
  const team = isTeamPlan(order.plan);
  const seats = await Promise.all(
    Array.from({ length: team ? prices.teamSeats : 1 }, (_, i) =>
      newLicense({ orderId: order.id, plan: order.plan, email: order.email, ...(team ? { seat: i + 1 } : {}), expiresAt }, now),
    ),
  );
  const keys = seats.map((s) => s.key);
  const ids = seats.map((s) => s.license.id);
  const commands: RedisCommand[] = [
    // 結帳時檢查過名額，但從建單到付款之間可能有人先付：已經付款的照樣發，最多超賣幾席，不退別人的錢
    ...(order.plan === "founding" ? [["INCR", "seats:founding"] as RedisCommand, ["SET", await foundingKey(order.email), ids[0]] as RedisCommand] : []),
    ...seats.flatMap((s) => s.commands),
    [
      "HSET",
      `order:${order.id}`,
      ...paidFields,
      "licenseId", ids[0],
      "keyEnc", await encryptLicenseKey(keys[0], secret),
      ...(team ? ["licenseIds", ids.join(","), "seatKeysEnc", await encryptLicenseKey(JSON.stringify(keys), secret)] : []),
      ...(expiresAt ? ["periodEnd", expiresAt] : []),
    ],
    ...tradeIndex,
    ...(ownerKey ? [["SET", ownerKey, ids[0]] as RedisCommand] : []),
    ...(await linkCommands(order, ids[0], seats[0].hash, seats.slice(1).map((s) => s.hash), options.link)),
  ];
  return { guards, commands, result: { outcome: "issued", issued: { key: keys[0], licenseId: ids[0], renewal: false, expiresAt, ...(team ? { seatKeys: keys } : {}) } } };
}

/** 已入帳的訂單重組出寄信要的內容（寄信在入帳之後另外做，可能是重送的通知來補寄）。 */
async function issuedFromOrder(order: Order, secret: string): Promise<Fulfilled | null> {
  if (!order.licenseId) return null;
  const seatKeys = await decryptSeatKeys(order, secret);
  return {
    key: order.keyEnc ? await decryptLicenseKey(order.keyEnc, secret) : null,
    licenseId: order.licenseId,
    renewal: Boolean(order.renewal),
    expiresAt: order.periodEnd,
    ...(seatKeys ? { seatKeys } : {}),
  };
}

/** 佔用一筆訂單的寄信工作：已經寄過、別人正在寄、訂單不是已付款都回 null。 */
export async function claimOrderMail(orderId: string, secret: string) {
  const order = await getOrder(orderId);
  if (!order?.mailPending || order.status !== "paid") return null;
  const [r] = await run([["SET", `order:${orderId}:mail`, "1", "NX", "EX", 10 * 60]]);
  return r.result === "OK" ? { order, issued: await issuedFromOrder(order, secret) } : null;
}

export async function markOrderMailed(orderId: string) {
  await run([["HSET", `order:${orderId}`, "mail", "sent"]]);
}

/**
 * 撤銷一把授權並發一把新的取代它（同訂單、同方案、同到期日、同席位）。
 * 用在 Team 成員離職，或發現授權碼外流。訂單裡的加密授權碼一起換掉，完成頁會顯示新的。
 */
export async function reissueLicense(licenseId: string, secret: string) {
  const found = await licenseById(licenseId);
  if (!found || found.license.status !== "active") return null;
  const old = found.license;
  const order = await getOrder(old.orderId);
  if (!order) return null;

  const now = new Date().toISOString();
  // 訂閱的續扣設定（Polar 訂閱、SHOPLINE 綁卡、是否續扣）跟著新的那一把，換碼後照常續扣
  const { key, license, commands } = await newLicense(
    {
      orderId: old.orderId,
      plan: old.plan,
      email: old.email,
      expiresAt: old.expiresAt,
      seat: old.seat,
      autoRenew: old.autoRenew,
      renewVia: old.renewVia,
      polarSubscription: old.polarSubscription,
      polarCustomer: old.polarCustomer,
      slpCustomer: old.slpCustomer,
      slpInstrument: old.slpInstrument,
      pastDueSince: old.pastDueSince,
    },
    now,
  );
  // newLicense 會把 autoRenew 寫成 "true"/"false"，改回 1 / 0（toLicense 讀的格式）
  if (old.autoRenew !== undefined) commands.push(["HSET", `license:${await hashLicenseKey(key)}`, "autoRenew", old.autoRenew ? "1" : "0"]);
  if (old.polarSubscription) commands.push(["SET", `polarsub:${old.polarSubscription}`, license.id]);
  commands.push(["HSET", `license:${found.hash}`, "status", "revoked"]);

  const orderFields: (string | number)[] = [];
  const ids = orderLicenseIds(order);
  const index = ids.indexOf(old.id);
  if (order.licenseIds?.length && index >= 0) {
    const nextIds = [...ids];
    nextIds[index] = license.id;
    orderFields.push("licenseIds", nextIds.join(","));
    const keys = await decryptSeatKeys(order, secret);
    if (keys && keys.length === ids.length) {
      keys[index] = key;
      orderFields.push("seatKeysEnc", await encryptLicenseKey(JSON.stringify(keys), secret));
    }
  }
  if (order.licenseId === old.id) orderFields.push("licenseId", license.id, "keyEnc", await encryptLicenseKey(key, secret));
  if (orderFields.length) commands.push(["HSET", `order:${order.id}`, ...orderFields]);
  // 訂閱：續約要找到新的這一把
  // 訂閱續約、買斷的更新續購都要找到新的這一把
  // Founding：一 email 一席的索引要指到新的這一把，不然舊的撤銷後同一個 email 又能再買一席
  if (old.plan === "founding") {
    const fKey = await foundingKey(old.email);
    const [current] = await run([["GET", fKey]]);
    if (current.result === old.id) commands.push(["SET", fKey, license.id]);
  }
  if (old.expiresAt) {
    for (const ownerKey of [await subscriptionKey(old.email), await buyoutKey(old.email)]) {
      const [current] = await run([["GET", ownerKey]]);
      if (current.result === old.id) commands.push(["SET", ownerKey, license.id]);
    }
  }
  await run(commands);
  return { key, license, old, order };
}

/**
 * 停權：違反授權條款（例如公開 Pro 原始碼）時，讓這一把立刻不能安裝，不發新碼。
 * 自動續扣一併關掉（Polar 那邊由呼叫端先取消），不能一邊停權一邊扣款。只處理有效的授權。
 */
export async function suspendLicense(licenseId: string, reason: string, now = new Date()) {
  const found = await licenseById(licenseId);
  if (!found || found.license.status !== "active") return null;
  await run([["HSET", `license:${found.hash}`, "status", "suspended", "suspendedAt", now.toISOString(), "suspendReason", reason]]);
  if (found.license.autoRenew) await setAutoRenew(licenseId, false);
  return found.license;
}

/** 恢復停權中的授權。退款、拒付、重發而撤銷的不能恢復。自動續扣維持關閉，由客戶自己在帳戶頁打開。 */
export async function restoreLicense(licenseId: string) {
  const found = await licenseById(licenseId);
  if (!found || found.license.status !== "suspended") return null;
  await run([
    ["HSET", `license:${found.hash}`, "status", "active"],
    ["HDEL", `license:${found.hash}`, "suspendedAt", "suspendReason"],
  ]);
  return found.license;
}

async function setLicenseStatus(licenseId: string | undefined, status: License["status"]) {
  if (!licenseId) return;
  const [r] = await run([["GET", `licid:${licenseId}`]]);
  if (typeof r.result === "string") await run([["HSET", `license:${r.result}`, "status", status]]);
}

/**
 * 全額退款：訂單標成已退款、Founding 名額扣回。部分退款或金額不明時只記下來，留給人看。
 * 買斷：授權撤銷。訂閱：到期日往回扣一期（退的是續約那一期時，前面已付的期間照常有效；
 * 退的是唯一一期時，扣完就等於已到期）。
 */
export async function refundOrder(order: Order, refunded: number | null) {
  if (order.status === "refunded") return "duplicate";
  if (refunded !== null) await run([["HSET", `order:${order.id}`, "refundedTwd", Math.round(refunded / 100)]]);
  if (order.status !== "paid" || refunded === null || refunded < expectedMinor(order)) return "refund_review";
  await run([
    ["HSET", `order:${order.id}`, "status", "refunded"],
    ...(order.plan === "founding" ? [["DECR", "seats:founding"] as RedisCommand] : []),
  ]);
  // 訂閱、更新續購：退的是一期（一年更新），到期日往回扣；買斷本身退款才撤銷授權
  if ((isSubscription(order.plan) || isUpdatePlan(order.plan)) && order.licenseId) {
    const found = await licenseById(order.licenseId);
    if (found?.license.expiresAt) {
      const shortened = addTerm(order.plan, new Date(found.license.expiresAt), -1).toISOString();
      await setLicenseFields(found.license.id, { expiresAt: shortened });
    }
    return "refunded";
  }
  for (const id of orderLicenseIds(order)) await setLicenseStatus(id, "revoked");
  return "refunded";
}

/**
 * 到期前通知：expiresAt 落在 [now, now + withinMs) 而且這個到期日還沒通知過的訂閱授權。
 * 寄哪一種信由呼叫端依 autoRenew 決定（將自動扣款 / 將結束 / 舊的預付制提醒）。
 */
export async function licensesToRemind(withinMs: number, now = new Date()) {
  const all = await listLicenses(5000);
  return all.filter((l) => {
    if (l.status !== "active" || !l.expiresAt || l.remindedFor === l.expiresAt) return false;
    // Team 年訂只寄給第 1 席（買的人），不然同一封信會寄五次
    if (isTeamPlan(l.plan) && (l.seat ?? 1) !== 1) return false;
    const left = new Date(l.expiresAt).getTime() - now.getTime();
    return left > 0 && left < withinMs;
  });
}

export async function markReminded(license: License) {
  const found = await licenseById(license.id);
  if (found && license.expiresAt) await run([["HSET", `license:${found.hash}`, "remindedFor", license.expiresAt]]);
}

/** 拒付（chargeback）：持卡人已經在要回這筆錢，授權先撤銷，訂單標成爭議中。 */
export async function disputeOrder(order: Order) {
  await run([["HSET", `order:${order.id}`, "status", "disputed"]]);
  // 續購、續訂的拒付只拿回那一期：到期日往回扣，不撤銷授權（付這筆錢的人不一定是授權的主人）
  if (order.renewal) {
    if (order.status !== "paid" || !order.licenseId) return;
    const found = await licenseById(order.licenseId);
    if (found?.license.expiresAt) {
      await setLicenseFields(found.license.id, { expiresAt: addTerm(order.plan, new Date(found.license.expiresAt), -1).toISOString() });
    }
    return;
  }
  for (const id of orderLicenseIds(order)) await setLicenseStatus(id, "revoked");
}

/** 標成沒收到款。已經入帳的不動（遲到或同時到的失敗通知不可以蓋掉已付款），回 false。 */
async function markUnpaid(order: Pick<Order, "id">, status: "amount_mismatch" | "failed", tradeId: string) {
  const denied = await atomic(
    [{ read: ["HGET", `order:${order.id}`, "paidAt"], expected: "" }],
    [["HSET", `order:${order.id}`, "status", status, ...(tradeId ? ["tradeId", tradeId] : [])]],
  );
  return denied === 0;
}

export function markAmountMismatch(order: Order, tradeId: string) {
  return markUnpaid(order, "amount_mismatch", tradeId);
}

/**
 * 標記疑似分享：同一把授權碼今天的 IP 數過了通知門檻。每把每天只標記一次（SET NX），
 * 第一次標記時回傳授權（給呼叫端寄通知），重複的回 null。
 */
export async function flagSharing(key: string, ips: number, day: string) {
  const hash = await hashLicenseKey(key);
  const [lock] = await run([["SET", `sharealert:${hash.slice(0, 32)}:${day}`, "1", "NX", "EX", 2 * 24 * 60 * 60]]);
  if (lock.result !== "OK") return null;
  const [, r] = await run([
    ["HSET", `license:${hash}`, "shareAlertDay", day, "shareIps", ips],
    ["HGETALL", `license:${hash}`],
  ]);
  return toLicense(hashToStrings(r.result));
}

export async function lookupLicense(key: string) {
  const [r] = await run([["HGETALL", `license:${await hashLicenseKey(key)}`]]);
  return toLicense(hashToStrings(r.result));
}

export async function foundingSold() {
  const [r] = await run([["GET", "seats:founding"]]);
  return Math.max(0, Number(r.result) || 0);
}

/** 同上，但可快取 5 分鐘。給靜態的定價頁用；結帳與後台要即時數字，用 foundingSold。 */
export async function foundingSoldCached() {
  return Math.max(0, Number(await getCached("seats:founding", 300)) || 0);
}

/** 訂單總數（含未付款與測試）。 */
export async function countOrders() {
  const [r] = await run([["ZCARD", "orders"]]);
  return Number(r.result) || 0;
}

/**
 * 全部訂單（新的在前），每批 500 筆分次讀。後台的累計數字用這個：
 * 每次結帳頁送出 email 都會建立一筆訂單（含放棄付款的），只看最近 500 筆會讓舊的已付款訂單掉出統計。
 */
export async function listAllOrders(batch = 500) {
  const all: Order[] = [];
  for (let start = 0; ; start += batch) {
    const [ids] = await run([["ZREVRANGE", "orders", start, start + batch - 1]]);
    const list = Array.isArray(ids.result) ? ids.result.map(String) : [];
    if (list.length === 0) break;
    const replies = await run(list.map((id) => ["HGETALL", `order:${id}`]));
    for (const r of replies) {
      const order = toOrder(hashToStrings(r.result));
      if (order) all.push(order);
    }
    if (list.length < batch) break;
  }
  return all;
}

/** 最新的訂單（新的在前）。 */
export async function listOrders(limit = 500) {
  const [ids] = await run([["ZREVRANGE", "orders", 0, limit - 1]]);
  const list = Array.isArray(ids.result) ? ids.result.map(String) : [];
  if (list.length === 0) return [];
  const replies = await run(list.map((id) => ["HGETALL", `order:${id}`]));
  return replies.map((r) => toOrder(hashToStrings(r.result))).filter((o): o is Order => o !== null);
}

/** 最新的授權（新的在前）。 */
export async function listLicenses(limit = 1000) {
  const [ids] = await run([["ZREVRANGE", "licenses", 0, limit - 1]]);
  const list = Array.isArray(ids.result) ? ids.result.map(String) : [];
  if (list.length === 0) return [];
  const hashes = await run(list.map((id) => ["GET", `licid:${id}`]));
  const keys = hashes.map((h) => (typeof h.result === "string" ? h.result : "")).filter(Boolean);
  if (keys.length === 0) return [];
  const replies = await run(keys.map((hash) => ["HGETALL", `license:${hash}`]));
  return replies.map((r) => toLicense(hashToStrings(r.result))).filter((l): l is License => l !== null);
}

export type WebhookLogEntry = { at: string; type: string; order: string | null; result: string };

export async function logWebhook(entry: Omit<WebhookLogEntry, "at">) {
  try {
    await run([
      ["LPUSH", "webhook:log", JSON.stringify({ at: new Date().toISOString(), ...entry })],
      ["LTRIM", "webhook:log", 0, 199],
      ["HSET", "webhook:last", entry.type || "unknown", new Date().toISOString()],
    ]);
  } catch {
    // 記錄失敗不影響處理結果
  }
}

export async function webhookLog(limit = 50) {
  const [r] = await run([["LRANGE", "webhook:log", 0, limit - 1]]);
  return (Array.isArray(r.result) ? r.result : []).flatMap((line) => {
    try {
      return [JSON.parse(String(line)) as WebhookLogEntry];
    } catch {
      return [];
    }
  });
}

/* ---------- 自動續扣 ---------- */

export async function getLicense(licenseId: string) {
  return (await licenseById(licenseId))?.license ?? null;
}

async function setLicenseFields(licenseId: string, fields: Record<string, string | number>, remove: string[] = []) {
  const found = await licenseById(licenseId);
  if (!found) return null;
  const commands: RedisCommand[] = [];
  const entries = Object.entries(fields).flat();
  if (entries.length) commands.push(["HSET", `license:${found.hash}`, ...entries]);
  if (remove.length) commands.push(["HDEL", `license:${found.hash}`, ...remove]);
  // Team 年訂：到期日、續扣狀態同步到其他席位，五把一起有效、一起結束
  const synced = Object.entries(fields).filter(([k]) => SEAT_SYNCED.has(k));
  const syncedRemove = remove.filter((k) => SEAT_SYNCED.has(k));
  if (synced.length || syncedRemove.length) {
    for (const hash of await siblingSeatHashes(found.license)) {
      if (synced.length) commands.push(["HSET", `license:${hash}`, ...synced.flat()]);
      if (syncedRemove.length) commands.push(["HDEL", `license:${hash}`, ...syncedRemove]);
    }
  }
  if (commands.length) await run(commands);
  return found.license;
}

/** 這個 email 目前的訂閱授權（沒有或已撤銷回 null）。 */
export async function subscriptionLicenseFor(email: string) {
  const [r] = await run([["GET", await subscriptionKey(email)]]);
  if (typeof r.result !== "string") return null;
  const license = await getLicense(r.result);
  return license && license.status === "active" ? license : null;
}

/** 這個 email 已經有自動續扣中、還沒過期的訂閱：再結帳一次會變成兩份扣款，結帳頁要擋下來。 */
export async function hasActiveAutoRenew(email: string, now = new Date()) {
  const license = await subscriptionLicenseFor(email);
  return Boolean(license?.autoRenew && !licenseExpired(license, now));
}

export async function licenseForPolarSubscription(subscriptionId: string) {
  if (!subscriptionId) return null;
  const [r] = await run([["GET", `polarsub:${subscriptionId}`]]);
  return typeof r.result === "string" ? getLicense(r.result) : null;
}

/** SHOPLINE 第一期綁卡付款成功（或換卡成功）：記下會員 id 與卡片 id，到期由 cron 扣款。 */
export async function enableShoplineRenewal(licenseId: string, customerId: string, instrumentId: string) {
  await setLicenseFields(licenseId, { autoRenew: "1", renewVia: "shopline", slpCustomer: customerId, slpInstrument: instrumentId });
}

/** 取消自動續扣：到期日不動，用到這期結束。 */
export async function setAutoRenew(licenseId: string, on: boolean) {
  return setLicenseFields(licenseId, { autoRenew: on ? "1" : "0" });
}

/** 扣款失敗：記下第一次失敗的時間（寬限期從到期日算，這個只給信件與後台看）。 */
export async function markPastDue(licenseId: string, now = new Date()) {
  const license = await getLicense(licenseId);
  if (!license || license.pastDueSince) return license;
  return setLicenseFields(licenseId, { pastDueSince: now.toISOString() });
}

/** 訂閱結束（取消到期、重試全部失敗、Polar revoked）：不再續扣，寬限期立刻結束。 */
export async function endSubscription(licenseId: string, now = new Date()) {
  const license = await getLicense(licenseId);
  if (!license) return null;
  const fields: Record<string, string> = { autoRenew: "0" };
  if (license.expiresAt && new Date(license.expiresAt) > now) fields.expiresAt = now.toISOString();
  return setLicenseFields(licenseId, fields, ["pastDueSince"]);
}

export async function recordChargeAttempt(licenseId: string, failed: boolean, now = new Date()) {
  const license = await getLicense(licenseId);
  if (!license) return null;
  return setLicenseFields(licenseId, {
    lastChargeAt: now.toISOString(),
    ...(failed ? { chargeFails: (license.chargeFails ?? 0) + 1, ...(license.pastDueSince ? {} : { pastDueSince: now.toISOString() }) } : {}),
  });
}

/** SHOPLINE 續扣鎖：同一期的第 n 次嘗試只會跑一次（兩個 cron 同時跑也不會扣兩次）。 */
export async function lockCharge(license: License) {
  const [r] = await run([["SET", `charge:${license.id}:${license.expiresAt}:${license.chargeFails ?? 0}`, "1", "NX", "EX", 2 * 24 * 60 * 60]]);
  return r.result === "OK";
}

export function markOrderFailed(order: Order, tradeId: string) {
  return markUnpaid(order, "failed", tradeId);
}

/**
 * Polar 訂閱在入口改了方案：授權的方案跟著換。到期日不在這裡動：Polar 換帳期時還沒扣到錢，
 * 到期日只跟著扣款成功的 order.paid 走。
 */
export async function syncSubscriptionPlan(licenseId: string, plan: Plan | null) {
  const license = await getLicense(licenseId);
  if (!license || !plan || !isSubscription(plan) || plan === license.plan) return license;
  return setLicenseFields(licenseId, { plan });
}

/* ---------- SHOPLINE 綁卡對回授權 ---------- */
// 卡片一律綁到「這筆訂單發出或延長的授權」或「帳戶頁指定的授權」，不再用 email 找：
// 同一人第二次刷卡不會把卡掛到舊授權，也不會替已取消的授權重新打開續扣。
// slppending:{customerRef}  string：入帳前先到的綁卡結果（JSON：customerId、instrumentId），1 小時後過期；只在綁卡付款的訂單入帳時讀
// cardchange:{customerRef}  string：帳戶頁換卡時指定的授權 id，1 小時後過期；customer.instrument.binded 只接到這一把

/** 綁卡付款回應帶回的卡：先記在訂單上，入帳時才接到授權（3D 驗證沒完成就不會動到任何授權）。 */
export async function rememberOrderCard(orderId: string, customerId: string, instrumentId: string) {
  if (!customerId || !instrumentId) return;
  await run([["HSET", `order:${orderId}`, "slpCustomer", customerId, "slpInstrument", instrumentId]]);
}

/** 通知比入帳先到、又不是換卡：暫存，等綁卡付款的訂單入帳時接上。 */
export async function rememberPendingCard(customerRef: string, customerId: string, instrumentId: string) {
  if (!customerRef || !customerId || !instrumentId) return;
  await run([["SET", `slppending:${customerRef}`, JSON.stringify({ customerId, instrumentId }), "EX", 60 * 60]]);
}

/** 這筆訂單的第一次付款有沒有綁卡：新台幣訂閱、刷卡買斷。續扣的那一期不算。 */
function bindsCard(order: Pick<Order, "provider" | "plan" | "bindCard" | "recurring">) {
  return order.provider === "shopline" && !order.recurring && (isSubscription(order.plan) || Boolean(order.bindCard));
}

/** 綁卡付款的卡，來源依序是：付款通知帶的、付款回應記在訂單上的、先到的暫存。 */
async function cardForOrder(order: Order, link: RenewalLink) {
  if (link.card?.customerId && link.card.instrumentId) return link.card;
  if (order.slpCustomer && order.slpInstrument) return { customerId: order.slpCustomer, instrumentId: order.slpInstrument };
  if (!link.customerRef) return null;
  const [pending] = await run([["GET", `slppending:${link.customerRef}`]]);
  if (typeof pending.result !== "string") return null;
  try {
    const parsed = JSON.parse(pending.result) as { customerId?: unknown; instrumentId?: unknown };
    if (typeof parsed.customerId === "string" && typeof parsed.instrumentId === "string") return { customerId: parsed.customerId, instrumentId: parsed.instrumentId };
  } catch {
    // 壞掉的暫存就當沒有
  }
  return null;
}

/**
 * 把續扣接到這筆訂單的授權上並開啟（結帳頁已揭露自動續扣）的指令：SHOPLINE 是綁好的卡，Polar 是訂閱 id。
 * 不是綁卡付款、也不是 Polar 訂閱首期時回空陣列。Team 的其他席位只同步 autoRenew。
 */
async function linkCommands(order: Order, licenseId: string, hash: string, seatHashes: string[], link: RenewalLink = {}): Promise<RedisCommand[]> {
  const syncSeats = seatHashes.map((seat): RedisCommand => ["HSET", `license:${seat}`, "autoRenew", "1"]);
  if (order.provider === "polar") {
    if (!link.polarSubscription || order.recurring || !isSubscription(order.plan)) return [];
    return [
      ["HSET", `license:${hash}`, "autoRenew", "1", "renewVia", "polar", "polarSubscription", link.polarSubscription, ...(link.polarCustomer ? ["polarCustomer", link.polarCustomer] : [])],
      ...syncSeats,
      ["SET", `polarsub:${link.polarSubscription}`, licenseId],
    ];
  }
  const card = bindsCard(order) ? await cardForOrder(order, link) : null;
  if (!card) return [];
  return [
    ["HSET", `license:${hash}`, "autoRenew", "1", "renewVia", "shopline", "slpCustomer", card.customerId, "slpInstrument", card.instrumentId, "chargeFails", 0],
    ["HDEL", `license:${hash}`, "lastChargeAt"],
    ...syncSeats,
    ...(link.customerRef ? [["DEL", `slppending:${link.customerRef}`] as RedisCommand] : []),
  ];
}

/**
 * 已入帳的訂單收到重送：舊版是入帳後才另外接卡，可能入帳了卻沒接到，這裡補上。
 * 只補從來沒接過的（SHOPLINE 看 autoRenew 有沒有值，Polar 看訂閱索引）：客戶取消過的不可以被重送的通知重新打開。
 */
export async function repairRenewalLink(orderId: string, link: RenewalLink) {
  const order = await getOrder(orderId);
  if (!order || order.status !== "paid" || !order.licenseId) return;
  if (order.provider === "polar" ? !link.polarSubscription : !bindsCard(order)) return;
  const found = await licenseById(order.licenseId);
  if (!found || found.license.status !== "active") return;
  if (order.provider === "shopline" && found.license.autoRenew !== undefined) return;
  const commands = await linkCommands(order, found.license.id, found.hash, await siblingSeatHashes(found.license), link);
  if (commands.length === 0) return;
  await atomic([{ read: order.provider === "polar" ? ["GET", `polarsub:${link.polarSubscription}`] : ["HGET", `license:${found.hash}`, "autoRenew"], expected: "" }], commands);
}

/** 帳戶頁要換卡：記下要換的是哪一把授權，綁卡通知只接到這一把。 */
export async function startCardChange(customerRef: string, licenseId: string) {
  if (!customerRef) return;
  await run([["SET", `cardchange:${customerRef}`, licenseId, "EX", 60 * 60]]);
}

/**
 * 換卡完成（換卡回應或 customer.instrument.binded）：只換帳戶頁指定的那一把，不動 autoRenew
 * （已取消的換了卡也不會重新扣款）。回傳授權與要解除綁定的舊卡；沒有進行中的換卡回 null。
 */
export async function finishCardChange(customerRef: string, customerId: string, instrumentId: string) {
  if (!customerRef || !customerId || !instrumentId) return null;
  const [r] = await run([["GET", `cardchange:${customerRef}`]]);
  if (typeof r.result !== "string") return null;
  const license = await getLicense(r.result);
  await run([["DEL", `cardchange:${customerRef}`]]);
  if (!license || license.status !== "active" || license.renewVia !== "shopline") return null;
  const previous = license.slpInstrument && license.slpInstrument !== instrumentId ? { customerId: license.slpCustomer ?? "", instrumentId: license.slpInstrument } : null;
  const changed = license.slpInstrument !== instrumentId;
  // 換了新卡：重試次數歸零，寬限期內扣款失敗的人換卡後不用等
  await setLicenseFields(license.id, { slpCustomer: customerId, slpInstrument: instrumentId, ...(changed ? { chargeFails: 0 } : {}) }, changed ? ["lastChargeAt"] : []);
  return { license, previous };
}

/** 續扣回「處理中」：記下訂單，結果出來前排程不再扣這一期。 */
export async function markChargePending(licenseId: string, orderId: string) {
  await setLicenseFields(licenseId, { pendingOrder: orderId, lastChargeAt: new Date().toISOString() });
}

/** 處理中的續扣有結果了（失敗；成功時入帳會清掉）。 */
export async function clearChargePending(licenseId: string) {
  await setLicenseFields(licenseId, {}, ["pendingOrder"]);
}

/** 卡解除綁定後清掉授權上的卡（取消到期後由 cron 呼叫）。 */
export async function clearShoplineCard(licenseId: string) {
  await setLicenseFields(licenseId, {}, ["slpInstrument"]);
}
