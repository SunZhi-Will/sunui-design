import type { Messages } from "@/lib/messages";
import { currentUserEmail } from "@/lib/user-auth";
import { waitlistPosition } from "@/lib/users";

import { WaitlistJoin } from "./waitlist-join";

/** 加入候補名單後回到哪裡：回到原本那一頁的表單位置，畫面會改成顯示名次。 */
const NEXT_BY_SOURCE: Record<string, string> = { home: "/", pricing: "/pricing#waitlist", "pricing-founding": "/pricing" };

/** 候補名單的入口（首頁、價格頁）。讀登入狀態與名次，畫面交給 WaitlistJoin。 */
export async function WaitlistForm({ source, className, messages }: { source: string; className?: string; messages: Messages["waitlist"] }) {
  const email = await currentUserEmail();
  const place = email ? await waitlistPosition(email).catch(() => null) : null;
  return <WaitlistJoin email={email} initial={place} next={NEXT_BY_SOURCE[source] ?? "/"} className={className} messages={messages} />;
}
