import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";

import nextConfig from "../next.config.ts";

const { match, compile } = createRequire(import.meta.url)("next/dist/compiled/path-to-regexp");
const LOCALES = path.resolve(import.meta.dirname, "../app/(public)/[locale]");

type Rule = { source: string; destination: string; has?: { type: string; key: string }[] };
const result = await nextConfig.rewrites!();
const rules = (Array.isArray(result) ? result : [...(result.beforeFiles ?? []), ...(result.afterFiles ?? []), ...(result.fallback ?? [])]) as Rule[];

// The first rule that fits wins. Only header conditions are used in this config.
function resolve(url: string, headers: string[]) {
  for (const rule of rules) {
    assert.ok((rule.has ?? []).every((h) => h.type === "header"), `teach this test about the "has" of ${rule.source}`);
    if (!(rule.has ?? []).every((h) => headers.includes(h.key))) continue;
    const found = match(rule.source)(url);
    if (found) return compile(rule.destination, { validate: false })(found.params) as string;
  }
  return url;
}

// The page file under [locale] that serves a path, following [param] folders
function pageFor(resolved: string) {
  let dir = LOCALES;
  for (const part of resolved.split("/").filter(Boolean).slice(1).map(decodeURIComponent)) {
    const names = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
    const next = names.includes(part) ? part : names.find((n) => /^\[[^.\]]+\]$/.test(n));
    if (!next) return null;
    dir = path.join(dir, next);
  }
  return existsSync(path.join(dir, "page.tsx")) ? path.relative(LOCALES, dir) : null;
}

// From 2026-12-10 to 12-24 a rewrite for in-site navigation pointed at a removed route: every English card click was a 404 and a full reload
const PAGES = { "": "", "/blocks": "blocks", "/blocks/depth-hero": "blocks/[slug]", "/docs": "docs", "/icons": "icons", "/license": "license", "/pricing": "pricing" };
for (const [locale, prefix] of [["en", ""], ["zh-TW", "/zh-TW"], ["zh-CN", "/zh-CN"], ["ja", "/ja"]]) {
  test(`${locale} pages resolve to a real page, opened directly or from inside the site`, () => {
    for (const [url, page] of Object.entries(PAGES)) {
      for (const headers of [[], ["next-url", "rsc"], ["next-url", "rsc", "next-router-prefetch"]]) {
        const resolved = resolve(prefix + url || "/", headers);
        assert.equal(resolved.split("/")[1], locale, `${prefix + url} [${headers}] went to ${resolved}`);
        assert.equal(pageFor(resolved), page, `${prefix + url} [${headers}] went to ${resolved}`);
      }
    }
  });
}
