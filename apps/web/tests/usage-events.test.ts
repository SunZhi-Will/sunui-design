// 區塊與搜尋統計的白名單與搜尋字串過濾。Runs with `npm test -w @sunui-design/web`.

import { test } from "node:test";
import assert from "node:assert/strict";

import { isBlockAction, normalizeQuery } from "../lib/usage-core.ts";

test("搜尋字串：小寫、空白收成一格、最多 40 字", () => {
  assert.equal(normalizeQuery("  Coupon   WALLET "), "coupon wallet");
  assert.equal(normalizeQuery("優惠券"), "優惠券");
  assert.equal(normalizeQuery("a".repeat(60))?.length, 40);
});

test("太短、非字串、像 email 網址或長數字的不存", () => {
  assert.equal(normalizeQuery("a"), null);
  assert.equal(normalizeQuery(42), null);
  assert.equal(normalizeQuery("me@example.com"), null);
  assert.equal(normalizeQuery("https://x.com/a"), null);
  assert.equal(normalizeQuery("0912345678"), null);
  assert.equal(normalizeQuery("2026 sale"), "2026 sale");
});

test("區塊動作只接受白名單", () => {
  assert.ok(isBlockAction("view"));
  assert.ok(isBlockAction("prompt"));
  assert.ok(!isBlockAction("install"));
  assert.ok(!isBlockAction(undefined));
});
