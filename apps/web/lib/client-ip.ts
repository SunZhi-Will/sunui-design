// 用戶端 IP，給次數上限用。
// Cloud Run 前面的 Google 前端會把它看到的來源 IP 接在 X-Forwarded-For 最後面；前面的值是請求自己帶來的，
// 任何人都能亂填，不能拿來限流。所以只取最後一個。在 Cloud Run 前面再加代理（例如 Cloudflare 橘雲）時，這裡要跟著改。

export function clientIpFrom(headers: { get(name: string): string | null }, fallback = "unknown") {
  return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || fallback;
}

/**
 * 統計用（不重複訪客、安裝請求者）的來源 IP。2026-12-02 起 Cloudflare 橘雲在 Cloud Run 前面，
 * X-Forwarded-For 最後一個是 Cloudflare 的節點，所以先讀 Cloudflare 帶的 cf-connecting-ip。
 * 這個標頭可以被直接打 Cloud Run 網址的人偽造，只能拿來算統計，不能拿來限流。
 */
export function visitorIpFrom(headers: { get(name: string): string | null }, fallback = "unknown") {
  return headers.get("cf-connecting-ip")?.trim() || clientIpFrom(headers, fallback);
}
