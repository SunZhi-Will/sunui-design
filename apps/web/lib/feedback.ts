import { pipeline, randomHex, type RedisCommand } from "@/lib/redis";
import { siteUrl } from "@/lib/site";

// 網站上的「回報問題」。訪客不用登入也能送；登入的人自動附上帳號 email。
//
// fb:{id}   hash：kind、message、email、page、locale、createdAt、status（open / done）、doneAt
// fb:all    zset：id → 建立時間（毫秒），新的在前
// fb:open   set：還沒處理的 id（側邊欄的數字）
//
// 寄一封通知給作者（SUNUI_ADMIN_EMAILS）。寄信失敗不影響回報本身。

export const FEEDBACK_KINDS = ["bug", "idea", "other"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];
export type FeedbackStatus = "open" | "done";

export type Feedback = {
  id: string;
  kind: FeedbackKind;
  message: string;
  email: string;
  page: string;
  locale: string;
  createdAt: string;
  status: FeedbackStatus;
  doneAt: string | null;
};

export const FEEDBACK_MAX = 2000;
const RETENTION = 365 * 24 * 60 * 60;

async function redis(commands: RedisCommand[]) {
  const replies = await pipeline(commands);
  if (!replies) throw new Error("Redis is not configured");
  const failed = replies.find((r) => r.error);
  if (failed) throw new Error(`Redis error: ${failed.error}`);
  return replies;
}

export function isFeedbackKind(value: unknown): value is FeedbackKind {
  return typeof value === "string" && (FEEDBACK_KINDS as readonly string[]).includes(value);
}

/** 只留站內路徑，給後台點回去看。 */
export function cleanPage(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 300);
}

export async function createFeedback(input: Omit<Feedback, "id" | "createdAt" | "status" | "doneAt">) {
  const id = `fb_${randomHex(8)}`;
  const at = Date.now();
  const fields = ["kind", input.kind, "message", input.message, "email", input.email, "page", input.page, "locale", input.locale, "createdAt", new Date(at).toISOString(), "status", "open"];
  await redis([
    ["HSET", `fb:${id}`, ...fields],
    ["EXPIRE", `fb:${id}`, RETENTION],
    ["ZADD", "fb:all", at, id],
    ["SADD", "fb:open", id],
  ]);
  await notifyOwnerFeedback(id, input).catch((error) => console.error("[feedback] notify", error));
  return id;
}

function toFeedback(id: string, raw: unknown): Feedback | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const d: Record<string, string> = {};
  for (let i = 0; i + 1 < raw.length; i += 2) d[String(raw[i])] = String(raw[i + 1]);
  return {
    id,
    kind: isFeedbackKind(d.kind) ? d.kind : "other",
    message: d.message ?? "",
    email: d.email ?? "",
    page: d.page ?? "",
    locale: d.locale ?? "",
    createdAt: d.createdAt ?? "",
    status: d.status === "done" ? "done" : "open",
    doneAt: d.doneAt || null,
  };
}

export async function listFeedback(limit = 300) {
  const [ids] = await redis([["ZRANGE", "fb:all", 0, limit - 1, "REV"]]);
  const list = (ids.result as string[] | undefined) ?? [];
  if (list.length === 0) return [];
  const replies = await redis(list.map((id): RedisCommand => ["HGETALL", `fb:${id}`]));
  return list.map((id, i) => toFeedback(id, replies[i]?.result)).filter((f): f is Feedback => f !== null);
}

export async function openFeedbackCount() {
  const replies = await pipeline([["SCARD", "fb:open"]]);
  return Number(replies?.[0]?.result) || 0;
}

export async function setFeedbackStatus(id: string, status: FeedbackStatus) {
  if (!/^fb_[0-9a-f]{16}$/.test(id)) return;
  await redis(
    status === "done"
      ? [["HSET", `fb:${id}`, "status", "done", "doneAt", new Date().toISOString()], ["SREM", "fb:open", id]]
      : [["HSET", `fb:${id}`, "status", "open"], ["HDEL", `fb:${id}`, "doneAt"], ["SADD", "fb:open", id]],
  );
}

export async function deleteFeedback(id: string) {
  if (!/^fb_[0-9a-f]{16}$/.test(id)) return;
  await redis([["DEL", `fb:${id}`], ["ZREM", "fb:all", id], ["SREM", "fb:open", id]]);
}

const KIND_LABEL: Record<FeedbackKind, string> = { bug: "問題", idea: "建議", other: "其他" };

/** 直接打 Resend（不經 lib/mailer.ts，避免和其他工作改到同一個檔案）。 */
async function notifyOwnerFeedback(id: string, input: Omit<Feedback, "id" | "createdAt" | "status" | "doneAt">) {
  const apiKey = process.env.RESEND_API_KEY;
  const owners = (process.env.SUNUI_ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (!apiKey || owners.length === 0) return;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.RESEND_FROM ?? "SunUI <onboarding@resend.dev>",
      to: owners,
      ...(input.email ? { reply_to: input.email } : {}),
      subject: `SunUI 回報（${KIND_LABEL[input.kind]}）：${input.message.slice(0, 40).replace(/\s+/g, " ")}`,
      text: [
        input.message,
        "",
        `頁面：${input.page ? siteUrl() + input.page : "（沒有）"}`,
        `聯絡：${input.email || "（沒留）"}，語言 ${input.locale}`,
        `後台：${siteUrl()}/admin/feedback#${id}`,
      ].join("\n"),
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) console.error(`[feedback] Resend responded ${response.status}`);
}
