import { headers } from "next/headers";

import { cleanPage, createFeedback, FEEDBACK_MAX, isFeedbackKind } from "@/lib/feedback";
import { getLocale } from "@/lib/i18n-server";
import { clientIp } from "@/lib/license";
import { redisEnabled } from "@/lib/redis";
import { currentUserEmail, tooMany } from "@/lib/user-auth";
import { normalizeEmail } from "@/lib/user-session";

export const dynamic = "force-dynamic";

/** 網站的「回報問題」表單送到這裡。回應只有狀態碼，文案在前端。 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  // 蜜罐欄位有值代表是機器人，假裝成功
  if (body.website) return Response.json({ ok: true });

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!isFeedbackKind(body.kind) || message.length < 3 || message.length > 2000) {
    return Response.json({ ok: false, error: "invalid" }, { status: 400 });
  }
  const typed = typeof body.email === "string" && body.email.trim() ? normalizeEmail(body.email) : "";
  if (typed === null) return Response.json({ ok: false, error: "email" }, { status: 400 });
  if (!redisEnabled()) return Response.json({ ok: false, error: "closed" }, { status: 503 });

  const ip = clientIp(new Request("http://x", { headers: await headers() }));
  if ((await tooMany("feedback-ip", ip, 5, 3600)) || (await tooMany("feedback-all", "site", 300, 3600))) {
    return Response.json({ ok: false, error: "rate" }, { status: 429 });
  }

  try {
    await createFeedback({
      kind: body.kind,
      message: message.slice(0, FEEDBACK_MAX),
      // 登入的人用帳號 email，比自己填的可靠
      email: (await currentUserEmail()) ?? typed ?? "",
      page: cleanPage(body.page),
      locale: await getLocale(),
    });
  } catch (error) {
    console.error("[feedback] save", error);
    return Response.json({ ok: false, error: "failed" }, { status: 502 });
  }
  return Response.json({ ok: true });
}
