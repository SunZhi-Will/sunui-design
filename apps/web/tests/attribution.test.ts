// 流量來源判斷與第一次來源 cookie。Runs with `npm test -w @sunui-design/web`.

import { test } from "node:test";
import assert from "node:assert/strict";

import { detectSource, formatSourceCookie, landingOf, parseSourceCookie } from "../lib/attribution.ts";

const site = "sunui.synvize.com";

test("utm_source 與 ?ref= 優先於 referrer，別名對到固定代號", () => {
  assert.equal(detectSource({ utmSource: "twitter", referrer: "https://www.google.com/", siteHost: site }), "x");
  assert.equal(detectSource({ ref: "producthunt", siteHost: site }), "ph");
  assert.equal(detectSource({ utmSource: "YouTube", siteHost: site }), "youtube");
  assert.equal(detectSource({ utmSource: "some-blog", siteHost: site }), "other");
});

test("referrer 網域對應來源，站內轉跳與沒有 referrer 算直接造訪", () => {
  assert.equal(detectSource({ referrer: "https://www.threads.net/@sun", siteHost: site }), "threads");
  assert.equal(detectSource({ referrer: "https://t.co/abc", siteHost: site }), "x");
  assert.equal(detectSource({ referrer: "https://www.google.com.tw/", siteHost: site }), "google");
  assert.equal(detectSource({ referrer: "https://gemini.google.com/app", siteHost: site }), "gemini");
  assert.equal(detectSource({ referrer: "https://chatgpt.com/", siteHost: site }), "chatgpt");
  assert.equal(detectSource({ referrer: "https://claude.ai/chat/1", siteHost: site }), "claude");
  assert.equal(detectSource({ referrer: "https://old.reddit.com/r/reactjs", siteHost: site }), "reddit");
  assert.equal(detectSource({ referrer: "https://example.org/", siteHost: site }), "other");
  assert.equal(detectSource({ referrer: `https://${site}/blocks`, siteHost: site }), "direct");
  assert.equal(detectSource({ referrer: "", siteHost: site }), "direct");
  assert.equal(detectSource({ referrer: "not a url", siteHost: site }), "direct");
});

test("落地頁類型，含語系前綴", () => {
  assert.equal(landingOf("/"), "home");
  assert.equal(landingOf("/blocks"), "blocks");
  assert.equal(landingOf("/blocks/point-cloud"), "block");
  assert.equal(landingOf("/ja/pricing"), "pricing");
  assert.equal(landingOf("/zh-TW"), "home");
  assert.equal(landingOf("/docs/motion"), "docs");
  assert.equal(landingOf("/account"), "other");
});

test("第一次來源 cookie 來回一致，壞值回 null", () => {
  const value = formatSourceCookie({ source: "threads", campaign: "reel-tw", day: "2026-11-28" });
  assert.equal(value, "threads.reel-tw.2026-11-28");
  assert.deepEqual(parseSourceCookie(value), { source: "threads", campaign: "reel-tw", day: "2026-11-28" });
  assert.deepEqual(parseSourceCookie("direct.-.2026-11-28"), { source: "direct", day: "2026-11-28" });
  assert.equal(parseSourceCookie("evil.-.2026-11-28"), null);
  assert.equal(parseSourceCookie("x.-.yesterday"), null);
  assert.equal(parseSourceCookie(undefined), null);
  // 活動代號不合規就丟掉，來源照留
  assert.deepEqual(parseSourceCookie("x.BAD CODE.2026-11-28"), { source: "x", day: "2026-11-28" });
});

import { matchCampaign, type Campaign } from "../lib/campaign-match.ts";

const list: Campaign[] = [
  { code: "threads", to: "/", source: "threads", note: "Threads" },
  { code: "gh", to: "/docs", source: "github", note: "GitHub" },
];
const findCampaign = (code: string) => matchCampaign(list, code);

test("per-post short codes inherit the listed campaign", () => {
  assert.equal(findCampaign("threads")?.source, "threads");
  const post = findCampaign("threads-1211-glass");
  assert.equal(post?.code, "threads-1211-glass");
  assert.equal(post?.source, "threads");
  assert.equal(post?.to, "/");
  assert.equal(findCampaign("gh-readme")?.to, "/docs");
  assert.equal(findCampaign("threads-"), undefined);
  assert.equal(findCampaign("nope-1"), undefined);
  assert.equal(findCampaign("Threads-1"), undefined);
  assert.equal(findCampaign(`threads-${"a".repeat(40)}`), undefined);
});

test("LINE and Discord are their own sources", () => {
  assert.equal(detectSource({ utmSource: "line", siteHost: site }), "line");
  assert.equal(detectSource({ referrer: "https://discord.com/channels/1/2", siteHost: site }), "discord");
  assert.equal(detectSource({ referrer: "https://line.me/R/msg", siteHost: site }), "line");
});

test("utm_source 直接寫網域時照網域規則對應（shadcn 目錄）", () => {
  assert.equal(detectSource({ utmSource: "ui.shadcn.com", siteHost: site }), "shadcn");
  assert.equal(detectSource({ utmSource: "example.org", siteHost: site }), "other");
});
