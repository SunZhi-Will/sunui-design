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

import { uaFamily } from "../lib/usage-core.ts";

test("registry indexers seen in Cloud Run logs count as crawlers, not installs", () => {
  for (const ua of [
    "Mozilla/5.0 (ui-indexador registry survey)",
    "shadcn-registry-health/1.0",
    "21st-discovery",
    "registry-sweep/1.0",
    "Mozilla/5.0 (compatible; templates-dataset-fetch)",
    "bes-ui-universal-index/0.3",
    "helm-ingest/0.1",
    "Decant-Studio/1.0 (+https://decant.local)",
    "Mozilla/5.0 (compatible; Registry Catalog Research/1.0)",
  ])
    assert.equal(installKind(ua), "crawler", ua);
  assert.equal(installKind("shadcn"), "tool");
  assert.equal(installKind("node"), "tool");
});

test("uaFamily keeps only the product name", () => {
  assert.equal(uaFamily("Bun/1.4.4"), "bun");
  assert.equal(uaFamily("node"), "node");
  assert.equal(uaFamily(null), "none");
  assert.equal(uaFamily("  "), "none");
  assert.equal(uaFamily("Weird~Name:1/2"), "weirdname1");
});

test("a UA family that covers too many blocks is dropped even when spread over many requesters", () => {
  const fields: Record<string, number> = {};
  // 50 個 node 請求者，各抓 1 種不同區塊：每個請求者都沒超過 15，但家族合計 50 種
  for (let i = 0; i < 50; i++) fields[`node~r${i}:block-${i}`] = 1;
  // 真人：shadcn CLI 兩個人裝同一個區塊
  fields["shadcn~a:depth-hero"] = 1;
  fields["shadcn~b:depth-hero"] = 1;
  // 舊格式（沒有家族）不受家族規則影響
  fields["old1:point-cloud"] = 2;
  const split = splitSweeps(fields, 15, 40);
  assert.deepEqual(split.blocks, { "depth-hero": 2, "point-cloud": 2 });
  assert.equal(split.families.node.indexer, true);
  assert.equal(split.families.node.blocks, 50);
  assert.equal(split.families.shadcn.indexer, false);
  assert.equal(split.families.unknown.indexer, false);
  assert.equal(split.installers, 3);
  assert.equal(split.sweepSources, 50);
});
