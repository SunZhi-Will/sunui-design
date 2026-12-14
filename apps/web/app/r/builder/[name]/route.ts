import { after } from "next/server";

import { builderPrompt } from "@/lib/agent/builder";
import { isBot, recordPort, recordProDenied } from "@/lib/events";
import { checkLicense, clientIp, readBearer } from "@/lib/license";
import { getItem } from "@/lib/registry";
import { licenseSummary, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// 給 AI 建站工具（Lovable、v0、Bolt）貼上的提示詞：/r/builder/<name>.md。
// 免費 block 直接給；Pro 含原始碼，和 /r/pro、/r/port 一樣先驗授權。計數記在 port 的 "builder" 平台下。

const plain = (body: string, status: number, headers?: Record<string, string>) =>
  new Response(`${body}\n`, { status, headers: { "Content-Type": "text/plain; charset=utf-8", ...headers } });

export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const item = getItem(name.replace(/\.md$/, ""));
  if (!item) return plain(`No SunUI block named "${name}".`, 404);

  if (item.meta.tier !== "pro") {
    if (!isBot(request.headers.get("user-agent"))) after(() => recordPort(item.name, "builder", "free"));
    return new Response(await builderPrompt(item), {
      headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=3600" },
    });
  }

  const key = readBearer(request);
  if (!key) {
    after(() => recordProDenied(item.name, 401, request.headers.get("user-agent")));
    return plain(
      [
        `"${item.title}" is a SunUI Pro block. Its builder prompt contains the Pro source, so it needs a license.`,
        licenseSummary(),
        `Get a license at ${siteUrl()}/pricing, then send it as: Authorization: Bearer <your key>.`,
      ].join("\n"),
      401,
    );
  }

  const license = await checkLicense(key, clientIp(request));
  if (!license.ok) {
    after(() => recordProDenied(item.name, license.status, request.headers.get("user-agent")));
    return plain(license.message, license.status, license.status === 429 ? { "Retry-After": "900" } : undefined);
  }

  after(() => recordPort(item.name, "builder", "pro", license.licenseId));
  return new Response(await builderPrompt(item, { displayKey: license.displayKey }), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "private, no-store" },
  });
}
