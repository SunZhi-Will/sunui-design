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

import { installKind, splitSweeps } from "../lib/usage-core.ts";

test("安裝來源：爬蟲與常見腳本 UA 不算工具，沒有 UA 的算工具（Node fetch 可能不帶）", () => {
  assert.equal(installKind("Mozilla/5.0 (Macintosh)"), "browser");
  assert.equal(installKind("Mozilla/5.0 (compatible; Googlebot/2.1)"), "crawler");
  assert.equal(installKind("python-requests/2.31"), "crawler");
  assert.equal(installKind("curl/8.4.0"), "crawler");
  assert.equal(installKind("node"), "tool");
  assert.equal(installKind(null), "tool");
});

test("整批抓取：同一請求者一天抓超過門檻種區塊就整組剔除", () => {
  const fields: Record<string, number> = { "aa:stamp": 2, "aa:toast-stack": 1, "bb:stamp": 1 };
  for (let i = 0; i < 20; i++) fields[`cc:block-${i}`] = 1;
  const split = splitSweeps(fields, 15);
  assert.deepEqual(split.blocks, { stamp: 3, "toast-stack": 1 });
  assert.equal(split.installers, 2);
  assert.equal(split.sweepSources, 1);
  assert.equal(split.sweepRequests, 20);
});

test("整批抓取：剛好等於門檻的不算整批，格式錯誤的欄位略過", () => {
  const fields: Record<string, number> = { broken: 5 };
  for (let i = 0; i < 15; i++) fields[`dd:b-${i}`] = 1;
  const split = splitSweeps(fields, 15);
  assert.equal(split.sweepSources, 0);
  assert.equal(Object.keys(split.blocks).length, 15);
});
