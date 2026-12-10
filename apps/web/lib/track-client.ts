// 瀏覽器端送統計事件到 /api/track。只送事件名稱與白名單值，不送識別資料；失敗不理會。

/** 結帳頁的分步（components/checkout-beacon.tsx）。 */
export const CHECKOUT_STEPS = ["view", "signed", "email", "google", "coupon", "submit", "bounce"] as const;
export type CheckoutStep = (typeof CHECKOUT_STEPS)[number];

export type TrackEvent =
  | { event: "pricing_view" }
  | { event: "visit"; source: string; landing: string; locale?: string; campaign?: string }
  | { event: "block"; action: "view" | "sheet" | "copy" | "prompt" | "port" | "builder"; block: string }
  | { event: "search_zero"; q: string }
  | { event: "checkout"; step: CheckoutStep; plan: string };

export function sendTrack(payload: TrackEvent) {
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) return;
    fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  } catch {
    // 統計失敗不影響頁面
  }
}
