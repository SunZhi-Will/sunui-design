import { after } from "next/server";

import { isInternalRequest } from "@/lib/admin-session";
import { CAMPAIGN_PATTERN, isLanding, isSiteLocale, isSource } from "@/lib/attribution";
import { browserLangOf, deviceOf, isBlockAction, isBot, normalizeQuery, recordAudience, recordBlock, recordFunnel, recordSearchZero, recordUniqueVisitor, recordVisit } from "@/lib/events";
import { visitorIpFrom } from "@/lib/client-ip";
import { clientIp } from "@/lib/license";
import { getItem } from "@/lib/registry";
import { isPlan } from "@/lib/site";
import { CHECKOUT_STEPS, type CheckoutStep } from "@/lib/track-client";

export const dynamic = "force-dynamic";

// 頁面 beacon（lib/track-client.ts 的呼叫端：view-beacon、source-beacon、區塊頁、型錄搜尋）的接收端。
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
  const userAgent = request.headers.get("user-agent");
  // 站長自己的瀏覽器（登入過 /admin）不計
  if (recent.length > MAX_PER_IP || isBot(userAgent) || isInternalRequest(request)) return new Response(null, { status: 204 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.event === "pricing_view") {
    after(() => recordFunnel("pricing_view"));
  } else if (body.event === "visit" && isSource(body.source) && isLanding(body.landing)) {
    const campaign = typeof body.campaign === "string" && CAMPAIGN_PATTERN.test(body.campaign) ? body.campaign : undefined;
    const { source, landing } = body;
    // 國家碼來自 Cloudflare；XX（不明）與 T1（Tor）不記
    const cc = request.headers.get("cf-ipcountry")?.toUpperCase() ?? "";
    const audience = {
      locale: isSiteLocale(body.locale) ? body.locale : "en",
      device: deviceOf(userAgent ?? ""),
      browserLang: browserLangOf(request.headers.get("accept-language")),
      ...(/^[A-Z]{2}$/.test(cc) && cc !== "XX" ? { country: cc } : {}),
    } as const;
    after(() =>
      Promise.all([
        recordVisit(source, landing, campaign),
        recordAudience(audience, source, landing),
        recordUniqueVisitor(visitorIpFrom(request.headers), userAgent ?? ""),
      ]),
    );
  } else if (body.event === "block" && isBlockAction(body.action) && typeof body.block === "string" && getItem(body.block)) {
    const { action, block } = body;
    after(() => recordBlock(action, block));
  } else if (
    body.event === "checkout" &&
    typeof body.step === "string" &&
    (CHECKOUT_STEPS as readonly string[]).includes(body.step) &&
    typeof body.plan === "string" &&
    isPlan(body.plan)
  ) {
    const field = `checkout_${body.step as CheckoutStep}:${body.plan}` as const;
    after(() => recordFunnel(field));
  } else if (body.event === "search_zero") {
    const query = normalizeQuery(body.q);
    if (query) after(() => recordSearchZero(query));
  }
  return new Response(null, { status: 204 });
}
