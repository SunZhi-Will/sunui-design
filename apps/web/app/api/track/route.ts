import { after } from "next/server";

import { CAMPAIGN_PATTERN, isLanding, isSource } from "@/lib/attribution";
import { isBot, recordFunnel, recordVisit } from "@/lib/events";
import { clientIp } from "@/lib/license";

export const dynamic = "force-dynamic";

// 頁面 beacon（components/view-beacon.tsx、components/source-beacon.tsx）的接收端。
// 只接受白名單事件與白名單值，同一個 IP 每分鐘最多 20 次。
const WINDOW_MS = 60 * 1000;
const MAX_PER_IP = 20;
const hits = new Map<string, number[]>();

export async function POST(request: Request) {
  const ip = clientIp(request);
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (recent.length > MAX_PER_IP || isBot(request.headers.get("user-agent"))) return new Response(null, { status: 204 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.event === "pricing_view") {
    after(() => recordFunnel("pricing_view"));
  } else if (body.event === "visit" && isSource(body.source) && isLanding(body.landing)) {
    const campaign = typeof body.campaign === "string" && CAMPAIGN_PATTERN.test(body.campaign) ? body.campaign : undefined;
    const { source, landing } = body;
    after(() => recordVisit(source, landing, campaign));
  }
  return new Response(null, { status: 204 });
}
