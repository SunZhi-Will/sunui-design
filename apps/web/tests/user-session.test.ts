import assert from "node:assert/strict";
import test from "node:test";

import {
  createCodeTicket,
  createUserSession,
  randomCode,
  safeNext,
  verifyCodeTicket,
  verifyUserSession,
} from "../lib/user-session.ts";
import { clientIpFrom } from "../lib/client-ip.ts";

const SECRET = "test-secret";

test("session round trip, tamper and expiry", async () => {
  const cookie = await createUserSession("a@example.com", SECRET, 1000);
  assert.equal(await verifyUserSession(cookie, SECRET, 1001), "a@example.com");
  assert.equal(await verifyUserSession(cookie, "other", 1001), null);
  assert.equal(await verifyUserSession(cookie.replace(/^[^.]+/, btoa("b@example.com")), SECRET, 1001), null);
  assert.equal(await verifyUserSession(cookie, SECRET, 1000 + 31 * 86400), null);
});

test("code ticket only accepts the right code before it expires", async () => {
  const ticket = await createCodeTicket("a@example.com", "123456", SECRET, 1000);
  assert.equal(await verifyCodeTicket(ticket, "123456", SECRET, 1100), "a@example.com");
  assert.equal(await verifyCodeTicket(ticket, "123457", SECRET, 1100), null);
  assert.equal(await verifyCodeTicket(ticket, "123456", SECRET, 1000 + 601), null);
  assert.equal(await verifyCodeTicket(undefined, "123456", SECRET, 1100), null);
});

test("random code is six digits", () => {
  for (let i = 0; i < 50; i++) assert.match(randomCode(), /^\d{6}$/);
});

test("safeNext keeps only same-site paths", () => {
  assert.equal(safeNext("/pricing#waitlist"), "/pricing#waitlist");
  assert.equal(safeNext("//evil.com"), "/account");
  assert.equal(safeNext("https://evil.com"), "/account");
  assert.equal(safeNext("/\\evil.com"), "/account");
  assert.equal(safeNext("/login?next=/x"), "/account");
  // 瀏覽器會把 tab、換行丟掉，反斜線當斜線
  for (const sneaky of ["/\t/evil.com", "/\n/evil.com", "/\r\n//evil.com", "/\t\\evil.com", "/a\\..\\evil.com"]) {
    assert.equal(safeNext(sneaky), "/account", JSON.stringify(sneaky));
  }
  // 正規化後變成 //evil.com、/login、/admin 的寫法
  for (const dotted of ["/.//evil.com", "/a/..//evil.com", "/%2e//evil.com", "/%2E%2E//evil.com", "/./login", "/a/../admin"]) {
    assert.equal(safeNext(dotted), "/account", dotted);
  }
  assert.equal(safeNext("/blocks?q=anime%20button"), "/blocks?q=anime%20button");
  assert.equal(safeNext("/checkout/pro?currency=usd#form"), "/checkout/pro?currency=usd#form");
});

test("client IP is the entry added by the platform, not what the request claims", () => {
  const from = (value: string | null) => clientIpFrom({ get: () => value });
  assert.equal(from("203.0.113.7"), "203.0.113.7");
  assert.equal(from("1.1.1.1, 203.0.113.7"), "203.0.113.7");
  assert.equal(from("spoofed,2.2.2.2 , 203.0.113.7"), "203.0.113.7");
  assert.equal(from(null), "unknown");
});
