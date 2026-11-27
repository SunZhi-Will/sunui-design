import { clientIp } from "@/lib/license";
import { addWaitlistContact } from "@/lib/waitlist";

export const dynamic = "force-dynamic";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_IP = 10;
const hits = new Map<string, number[]>();

export async function POST(request: Request) {
  const ip = clientIp(request);
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (recent.length > MAX_PER_IP) {
    return Response.json({ message: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as { email?: unknown; company?: unknown; source?: unknown };
  // 蜜罐欄位有值代表是機器人，假裝成功
  if (body.company) return Response.json({ message: "You are on the list." });

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254) {
    return Response.json({ message: "Please enter a valid email address." }, { status: 400 });
  }
  const source = typeof body.source === "string" ? body.source.slice(0, 40) : "site";

  const result = await addWaitlistContact(email, source);
  if (result === "failed") {
    return Response.json({ message: "Could not join right now. Please try again later." }, { status: 502 });
  }
  if (result === "closed") return Response.json({ message: "The waitlist is not open yet." }, { status: 503 });

  return Response.json({ message: "You are on the list. We will email you when Founding seats open." });
}
