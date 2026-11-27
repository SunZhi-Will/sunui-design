import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

/**
 * 把 email 加進 Resend 的候補名單聯絡人（開賣時從 Resend 寄信）。已存在也算成功，不透露名單內容。
 * 本機沒設定 Resend 時寫到 .data/waitlist.jsonl。回傳 "ok"、"failed"（Resend 出錯）或 "closed"（正式環境沒設定）。
 */
export async function addWaitlistContact(email: string, source: string): Promise<"ok" | "failed" | "closed"> {
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    const segmentId = process.env.RESEND_WAITLIST_SEGMENT_ID;
    const response = await fetch("https://api.resend.com/contacts", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email, unsubscribed: false, ...(segmentId ? { segments: [{ id: segmentId }] } : {}) }),
      // 登入流程會等這個請求，Resend 沒回應時不能一直卡著
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!response?.ok && response?.status !== 409) console.error(`[waitlist] Resend responded ${response?.status ?? "no response"}`);
    return response && (response.ok || response.status === 409) ? "ok" : "failed";
  }
  if (process.env.NODE_ENV !== "production") {
    const dir = path.join(process.cwd(), ".data");
    await mkdir(dir, { recursive: true });
    await appendFile(path.join(dir, "waitlist.jsonl"), JSON.stringify({ email, source, at: new Date().toISOString() }) + "\n");
    return "ok";
  }
  return "closed";
}
