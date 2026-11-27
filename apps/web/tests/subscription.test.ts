// 訂閱方案（預付期間制）的期間計算與方案判斷。Runs with `npm test -w @sunui-design/web`.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addTerm,
  isBuyoutWithUpdates,
  isPlan,
  isSubscription,
  isTeamPlan,
  isUpdatePlan,
  licenseSummary,
  planOnSale,
  planUsd,
  prices,
  pricesTwd,
  termOf,
  updatePlanFor,
} from "../lib/site.ts";

test("monthly, yearly and teamYearly are plans, unknown names are not", () => {
  for (const plan of ["founding", "pro", "team", "monthly", "yearly", "teamYearly"]) assert.equal(isPlan(plan), true);
  for (const plan of ["", "lifetime", "toString", "__proto__"]) assert.equal(isPlan(plan), false);
});

test("only monthly, yearly and teamYearly are subscriptions", () => {
  assert.equal(isSubscription("monthly"), true);
  assert.equal(isSubscription("yearly"), true);
  assert.equal(isSubscription("teamYearly"), true);
  assert.equal(isSubscription("pro"), false);
  assert.equal(isSubscription("team"), false);
  assert.equal(isSubscription("founding"), false);
});

test("team plans and billing terms", () => {
  assert.equal(isTeamPlan("team"), true);
  assert.equal(isTeamPlan("teamYearly"), true);
  assert.equal(isTeamPlan("yearly"), false);
  assert.equal(termOf("monthly"), "month");
  assert.equal(termOf("yearly"), "year");
  assert.equal(termOf("teamYearly"), "year");
  const from = new Date("2026-11-15T03:00:00.000Z");
  assert.equal(addTerm("teamYearly", from).toISOString(), "2027-11-15T03:00:00.000Z");
});

test("only Founding has a sales window; one-time Pro and Team stay on sale", () => {
  const before = new Date("2027-01-11T15:59:59.000Z"); // 2027-01-11 23:59:59 Taipei
  const after = new Date("2027-01-11T16:00:00.000Z"); // 2027-01-12 00:00 Taipei
  const early = new Date("2026-11-20T00:00:00.000Z");
  assert.equal(planOnSale("founding", early), false);
  assert.equal(planOnSale("founding", before), true);
  assert.equal(planOnSale("founding", after), false);
  for (const plan of ["pro", "team", "monthly", "yearly", "teamYearly", "proUpdate", "teamUpdate"] as const) {
    assert.equal(planOnSale(plan, after), true);
  }
});

test("one-time Pro and Team carry a year of updates; Founding is lifetime", () => {
  assert.equal(isBuyoutWithUpdates("pro"), true);
  assert.equal(isBuyoutWithUpdates("team"), true);
  assert.equal(isBuyoutWithUpdates("founding"), false);
  assert.equal(isBuyoutWithUpdates("yearly"), false);
  assert.equal(updatePlanFor("pro"), "proUpdate");
  assert.equal(updatePlanFor("team"), "teamUpdate");
  assert.equal(updatePlanFor("founding"), null);
  assert.equal(isUpdatePlan("proUpdate"), true);
  assert.equal(isUpdatePlan("pro"), false);
  // 更新續購不是訂閱：不會被自動續扣的排程撿到
  assert.equal(isSubscription("proUpdate"), false);
  const from = new Date("2026-11-27T03:00:00.000Z");
  assert.equal(addTerm("pro", from).toISOString(), "2027-11-27T03:00:00.000Z");
  assert.equal(addTerm("proUpdate", from).toISOString(), "2027-11-27T03:00:00.000Z");
});

test("update renewal is cheaper than buying again and than a year of subscription", () => {
  assert.ok(prices.proUpdate < prices.pro && prices.proUpdate < prices.yearly);
  assert.ok(prices.teamUpdate < prices.team && prices.teamUpdate < prices.teamYearly);
  assert.ok(pricesTwd.proUpdate < pricesTwd.pro && pricesTwd.teamUpdate < pricesTwd.team);
});

test("the agent summary describes the year of updates and Founding only while it is open", () => {
  const open = licenseSummary(new Date("2026-12-01T00:00:00.000Z"));
  const closed = licenseSummary(new Date("2027-02-01T00:00:00.000Z"));
  assert.match(open, /\$129/);
  assert.match(open, /year of new blocks/);
  assert.match(open, /Founding/);
  assert.match(closed, /\$129/);
  assert.match(closed, /\$79/);
  assert.doesNotMatch(closed, /Founding/);
});

test("every plan has a USD and a TWD price", () => {
  for (const plan of Object.keys(pricesTwd) as (keyof typeof pricesTwd)[]) {
    assert.ok(planUsd(plan) > 0);
    assert.ok(pricesTwd[plan] > 0);
  }
  // 年訂要比 12 個月便宜，買斷要比一年貴，方案之間才有梯度
  assert.ok(prices.yearly < prices.monthly * 12);
  assert.ok(prices.pro > prices.yearly);
  assert.ok(pricesTwd.yearly < pricesTwd.monthly * 12);
  // 團隊年訂比 5 個人各買年訂便宜，但比 1 個人貴
  assert.ok(prices.teamYearly < prices.yearly * prices.teamSeats && prices.teamYearly > prices.yearly);
  assert.ok(pricesTwd.teamYearly < pricesTwd.yearly * prices.teamSeats);
});

test("addTerm adds one month or one year", () => {
  const from = new Date("2026-11-15T03:00:00Z");
  assert.equal(addTerm("monthly", from).toISOString(), "2026-12-15T03:00:00.000Z");
  assert.equal(addTerm("yearly", from).toISOString(), "2027-11-15T03:00:00.000Z");
  // 續兩期等於加兩個月；退款用 -1 扣回一期
  assert.equal(addTerm("monthly", from, 2).toISOString(), "2027-01-15T03:00:00.000Z");
  assert.equal(addTerm("monthly", addTerm("monthly", from), -1).toISOString(), from.toISOString());
  // 不改到傳進來的日期
  assert.equal(from.toISOString(), "2026-11-15T03:00:00.000Z");
});

// ---------- 自動續扣（2026-11-20 起）----------

import { chargeDue, GRACE_MS, licenseExpired, MAX_CHARGE_ATTEMPTS, renewalGaveUp, type RenewalState } from "../lib/subscription-core.ts";

const DAY = 24 * 60 * 60 * 1000;
const EXPIRES = "2026-12-20T03:00:00.000Z";
const at = (offsetMs: number) => new Date(new Date(EXPIRES).getTime() + offsetMs);
const shopline = (extra: Partial<RenewalState> = {}): RenewalState => ({
  status: "active",
  expiresAt: EXPIRES,
  autoRenew: true,
  renewVia: "shopline",
  slpCustomer: "cus_1",
  slpInstrument: "pi_1",
  ...extra,
});

test("auto-renewing licenses get a 7-day grace period, canceled and prepaid ones do not", () => {
  assert.equal(licenseExpired({ expiresAt: EXPIRES, autoRenew: true }, at(DAY)), false);
  assert.equal(licenseExpired({ expiresAt: EXPIRES, autoRenew: true }, at(GRACE_MS)), true);
  assert.equal(licenseExpired({ expiresAt: EXPIRES, autoRenew: false }, at(1)), true);
  assert.equal(licenseExpired({ expiresAt: EXPIRES }, at(1)), true);
  assert.equal(licenseExpired({}, at(1000 * DAY)), false);
});

test("SHOPLINE renewal is charged from 12 hours before expiry, only for active auto-renewing cards", () => {
  assert.equal(chargeDue(shopline(), at(-13 * 60 * 60 * 1000)), false);
  assert.equal(chargeDue(shopline(), at(-11 * 60 * 60 * 1000)), true);
  assert.equal(chargeDue(shopline({ autoRenew: false }), at(0)), false);
  assert.equal(chargeDue(shopline({ renewVia: "polar" }), at(0)), false);
  assert.equal(chargeDue(shopline({ slpInstrument: undefined }), at(0)), false);
  assert.equal(chargeDue(shopline({ status: "revoked" }), at(0)), false);
  assert.equal(chargeDue(shopline(), at(GRACE_MS)), false);
});

test("failed SHOPLINE charges retry on days 1, 3 and 5, then give up", () => {
  const failedAt = at(0).toISOString();
  assert.equal(chargeDue(shopline({ chargeFails: 1, lastChargeAt: failedAt }), at(12 * 60 * 60 * 1000)), false);
  assert.equal(chargeDue(shopline({ chargeFails: 1, lastChargeAt: failedAt }), at(DAY)), true);
  assert.equal(chargeDue(shopline({ chargeFails: 2, lastChargeAt: at(DAY).toISOString() }), at(2 * DAY)), false);
  assert.equal(chargeDue(shopline({ chargeFails: 2, lastChargeAt: at(DAY).toISOString() }), at(3 * DAY)), true);
  assert.equal(chargeDue(shopline({ chargeFails: MAX_CHARGE_ATTEMPTS, lastChargeAt: at(5 * DAY).toISOString() }), at(6 * DAY)), false);
  assert.equal(renewalGaveUp(shopline({ chargeFails: MAX_CHARGE_ATTEMPTS }), at(5 * DAY)), true);
  assert.equal(renewalGaveUp(shopline({ chargeFails: 1 }), at(2 * DAY)), false);
  assert.equal(renewalGaveUp(shopline({ chargeFails: 1 }), at(GRACE_MS)), true);
  // 已取消的不算放棄（它本來就會到期）
  assert.equal(renewalGaveUp(shopline({ autoRenew: false }), at(GRACE_MS)), false);
});
