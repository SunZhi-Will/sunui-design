import type { Messages } from "@/lib/messages";

import { WaitlistJoin } from "./waitlist-join";

/** 加入候補名單後回到哪裡：回到原本那一頁的表單位置，畫面會改成顯示名次。 */
const NEXT_BY_SOURCE: Record<string, string> = { home: "/", pricing: "/pricing#waitlist", "pricing-founding": "/pricing" };

/**
 * 候補名單的入口（首頁、價格頁；2026-11-27 開賣後只在未開賣時出現）。
 * 這兩頁是靜態快取的公開頁面，不能讀登入 cookie：一律先顯示「登入並加入」，
 * 登入後（/login?join=1）由登入流程加入並回到這頁。
 */
export function WaitlistForm({ source, className, messages }: { source: string; className?: string; messages: Messages["waitlist"] }) {
  return <WaitlistJoin email={null} initial={null} next={NEXT_BY_SOURCE[source] ?? "/"} className={className} messages={messages} />;
}
