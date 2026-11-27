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
});
