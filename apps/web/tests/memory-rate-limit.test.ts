// 記憶體版限流：計數正確，且 Map 不會隨不同 IP 無限長大。Runs with `npm test -w @sunui-design/web`.

import { test } from "node:test";
import assert from "node:assert/strict";

import { hitSlidingWindow, sweep, sweepIfLarge } from "../lib/memory-rate-limit.ts";

test("視窗內累計，視窗外的舊紀錄不算", () => {
  const map = new Map<string, number[]>();
  assert.equal(hitSlidingWindow(map, "a", 1000, 0), 1);
  assert.equal(hitSlidingWindow(map, "a", 1000, 500), 2);
  assert.equal(hitSlidingWindow(map, "a", 1000, 1400), 2); // 0 已過期，剩 500 與 1400
  assert.equal(hitSlidingWindow(map, "a", 1000, 2400), 1); // 剛好滿 1000 毫秒的也算過期（與原本的寫法一致）
  assert.equal(hitSlidingWindow(map, "b", 1000, 1500), 1);
});

test("大量不同 key 時，過期的會被清掉", () => {
  const map = new Map<string, number[]>();
  for (let i = 0; i < 5000; i++) hitSlidingWindow(map, `old-${i}`, 1000, 0);
  // 之後的請求都在視窗外，第一次超過清理門檻時就把舊的清光
  for (let i = 0; i < 2001; i++) hitSlidingWindow(map, `new-${i}`, 1000, 10_000);
  assert.ok(map.size <= 2001, `size ${map.size}`);
  assert.ok(![...map.keys()].some((k) => k.startsWith("old-")));
});

test("都還在視窗內也不會超過硬上限，先刪最久沒出現的", () => {
  const map = new Map<string, number[]>();
  for (let i = 0; i < 12_000; i++) hitSlidingWindow(map, `ip-${i}`, 60_000, i);
  assert.ok(map.size <= 10_000, `size ${map.size}`);
  assert.ok(map.has("ip-11999"));
  assert.ok(!map.has("ip-0"));
});

test("重新出現的 key 會移到最新，不會被硬上限誤刪", () => {
  const map = new Map<string, number[]>();
  hitSlidingWindow(map, "keep", 60_000, 0);
  for (let i = 0; i < 12_000; i++) {
    hitSlidingWindow(map, `ip-${i}`, 60_000, i);
    if (i % 1000 === 0) hitSlidingWindow(map, "keep", 60_000, i);
  }
  assert.ok(map.has("keep"));
});

test("sweep 與 sweepIfLarge 用於其他形狀的 Map", () => {
  const cache = new Map<string, { expiresAt: number }>([
    ["expired", { expiresAt: 5 }],
    ["fresh", { expiresAt: 50 }],
  ]);
  sweep(cache, (e) => e.expiresAt <= 10);
  assert.deepEqual([...cache.keys()], ["fresh"]);

  const small = new Map([["x", { day: "2026-12-10" }]]);
  sweepIfLarge(small, (e) => e.day !== "2026-12-11");
  assert.equal(small.size, 1); // 小的 Map 不掃
});
