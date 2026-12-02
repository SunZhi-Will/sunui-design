// 一般使用者登入（候補名單、收藏同步、Pro 授權）。沒有密碼：Google 或寄到信箱的 6 位數驗證碼。
// 做法沿用作者 KapZoom 與 Sunkoro 的登入：第一次登入就是建立帳號，不另外註冊。
//
// session cookie：`<email base64url>.<到期秒數>.<簽章>`，30 天。無狀態，不需要資料庫也能登入。
// 驗證碼 cookie：`<email base64url>.<到期秒數>.<簽章(email.到期.驗證碼)>`，10 分鐘。
//   驗證碼本身不存在任何地方：使用者送回來的碼重算一次簽章，對得上才算數。cookie 只在申請的瀏覽器上，
//   所以碼被別人看到也沒用；暴力猜碼由次數上限擋住：每個 IP、每一張驗證碼、每個信箱能拿幾張（login/actions.ts）。
// HMAC key 由 SUNUI_ADMIN_TOKEN 衍生，用途字串和後台、/account 連結不同。只用 Web Crypto，方便單元測試。

export const USER_COOKIE = "sunui_user";
export const CODE_COOKIE = "sunui_login_code";
// 給瀏覽器讀的登入提示（不是憑證）：值只有信箱首字。公開頁面是靜態快取的，伺服器不知道誰登入了，
// 頁首的帳號鈕、頁尾意見回饋、收藏同步改在瀏覽器端看這個 cookie。真正的權限檢查仍然驗 USER_COOKIE。
export const USER_HINT_COOKIE = "sunui_signed_in";
export const USER_SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
export const CODE_TTL_SECONDS = 10 * 60;

export function userSecret() {
  return process.env.SUNUI_ADMIN_TOKEN ?? (process.env.NODE_ENV !== "production" ? "dev-secret" : "");
}

function toBase64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string) {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  return new TextDecoder().decode(Uint8Array.from(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4)), (c) => c.charCodeAt(0)));
}

async function sign(payload: string, secret: string, purpose: "session" | "code") {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`sunui-user-${purpose}:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload))));
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: unknown) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  return EMAIL_PATTERN.test(email) && email.length <= 254 ? email : null;
}

const encodeEmail = (email: string) => toBase64Url(new TextEncoder().encode(email));

function decodeEmail(encoded: string) {
  try {
    return normalizeEmail(fromBase64Url(encoded));
  } catch {
    return null;
  }
}

const now = () => Math.floor(Date.now() / 1000);

export async function createUserSession(email: string, secret: string, nowSeconds = now()) {
  const encoded = encodeEmail(email);
  const expires = String(nowSeconds + USER_SESSION_TTL_SECONDS);
  return `${encoded}.${expires}.${await sign(`${encoded}.${expires}`, secret, "session")}`;
}

/** 驗證 session cookie，回傳 email；過期或簽章不對回 null。 */
export async function verifyUserSession(value: string | undefined, secret: string, nowSeconds = now()) {
  if (!value || !secret) return null;
  const [encoded, expires, signature] = value.split(".");
  if (!encoded || !expires || !signature || !/^\d+$/.test(expires) || Number(expires) <= nowSeconds) return null;
  if (!safeEqual(signature, await sign(`${encoded}.${expires}`, secret, "session"))) return null;
  return decodeEmail(encoded);
}

/** 6 位數驗證碼（000000 到 999999，均勻分布）。 */
export function randomCode() {
  const max = 4_294_967_296 - (4_294_967_296 % 1_000_000);
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= max);
  return String(buf[0] % 1_000_000).padStart(6, "0");
}

export async function createCodeTicket(email: string, code: string, secret: string, nowSeconds = now()) {
  const encoded = encodeEmail(email);
  const expires = String(nowSeconds + CODE_TTL_SECONDS);
  return `${encoded}.${expires}.${await sign(`${encoded}.${expires}.${code}`, secret, "code")}`;
}

/** 驗證碼對不對：用 cookie 裡的 email 與到期時間加上使用者輸入的碼重算簽章。成功回傳 email。 */
export async function verifyCodeTicket(ticket: string | undefined, code: string, secret: string, nowSeconds = now()) {
  if (!ticket || !secret || !/^\d{6}$/.test(code)) return null;
  const [encoded, expires, signature] = ticket.split(".");
  if (!encoded || !expires || !signature || !/^\d+$/.test(expires) || Number(expires) <= nowSeconds) return null;
  if (!safeEqual(signature, await sign(`${encoded}.${expires}.${code}`, secret, "code"))) return null;
  return decodeEmail(encoded);
}

/** 驗證碼 cookie 裡的 email（顯示「已寄到 xxx」用，不代表驗證過）。 */
export function ticketEmail(ticket: string | undefined) {
  const encoded = ticket?.split(".")[0];
  return encoded ? decodeEmail(encoded) : null;
}

/** 登入後要回去的同站路徑。只收 / 開頭、解析後仍在同一個網站的路徑，避免被拿來導到別的網站。 */
export function safeNext(value: unknown, fallback = "/account") {
  if (typeof value !== "string" || !value.startsWith("/") || value.length > 300) return fallback;
  // 瀏覽器解析網址時會丟掉 tab 和換行，反斜線當成斜線：/<tab>/evil.com 會變成 //evil.com。整串不收這些字元
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;
  // 要看解析完的路徑：/.//evil.com、/a/..//evil.com、/%2e//evil.com 正規化後都是 //evil.com，
  // Next 的前端導頁會把它當成別的網站。回傳正規化後的值，檢查的和實際導向的才是同一個
  const base = "https://same-site.invalid";
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return fallback;
  }
  const { origin, pathname, search, hash } = url;
  if (origin !== base || pathname.startsWith("//")) return fallback;
  if (pathname.startsWith("/login") || pathname.startsWith("/admin")) return fallback;
  return pathname + search + hash;
}
