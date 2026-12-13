import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

// A revalidate on the shared layout makes every public page re-render on a new instance: a crawler burst then runs out of memory
test("only the home and pricing pages regenerate on a timer", () => {
  const root = path.resolve(import.meta.dirname, "../app/(public)");
  const timed = readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx") && /^export const revalidate\b/m.test(readFileSync(path.join(root, file), "utf8")))
    .sort();
  assert.deepEqual(timed, ["[locale]/page.tsx", "[locale]/pricing/page.tsx"]);
});
