import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";

import { formatDate, isAdmin } from "@/lib/admin";
import { licenseOverview } from "@/lib/admin-data";
import { RAIL_COOKIE } from "@/lib/admin-session";
import { webhookLast } from "@/lib/events";
import { openFeedbackCount } from "@/lib/feedback";
import { polarConfigured } from "@/lib/polar";
import { redisEnabled } from "@/lib/redis";
import { foundingState, foundingWindow, salesOpen, shoplineConfigured } from "@/lib/site";

import { logout } from "./admin/login/actions";
import { AdminSidebar, type SourceStatus } from "./admin/sidebar";

import "../globals.css";
import "./admin.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "SunUI Admin", template: "%s | SunUI Admin" },
  robots: { index: false, follow: false },
};

function countdown(now = new Date()) {
  const state = foundingState(now);
  const days = (to: Date) => Math.max(0, Math.ceil((to.getTime() - now.getTime()) / 86_400_000));
  if (state === "upcoming") return `Founding 開賣 D-${days(foundingWindow.opensAt)}`;
  if (state === "open") return `Founding 截止 D-${days(foundingWindow.closesAt)}`;
  return "Founding 已截止";
}

async function sources(): Promise<SourceStatus[]> {
  const redis = redisEnabled();
  const last = redis ? await webhookLast().catch(() => null) : null;
  // webhook:last 的欄位：Polar 寫 `polar:<事件>`（驗簽失敗是 `polar`），其餘是 SHOPLINE
  const latest = (polar: boolean) =>
    Object.entries(last ?? {})
      .filter(([type]) => type.startsWith("polar") === polar)
      .map(([, at]) => at)
      .sort()
      .at(-1);
  const notice = (at: string | undefined) => (at ? `最後通知 ${formatDate(at)}` : "尚未收到通知");
  const open = salesOpen() ? "已開賣" : "未開賣";
  return [
    { label: "Upstash Redis", ok: redis, detail: "訂單、授權、安裝、漏斗" },
    {
      label: "SHOPLINE（新台幣）",
      ok: shoplineConfigured(),
      detail: `${process.env.SHOPLINE_ENV === "live" ? "正式環境" : "測試環境"}，${open}；${notice(latest(false))}`,
    },
    {
      label: "Polar（美金）",
      ok: polarConfigured(),
      detail: `${process.env.POLAR_ENV === "live" ? "正式環境" : process.env.POLAR_ENV === "dev" ? "本機直接入帳" : "sandbox"}，${open}；${notice(latest(true))}`,
    },
  ];
}

async function dormantCount() {
  const overview = await licenseOverview().catch(() => null);
  return overview?.ok ? overview.dormant.length : 0;
}

/** 作者自己看的後台，和網站分開一個 root layout：不讀語言 cookie、沒有網站導覽。只給作者看，文案只寫繁中。 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const authed = await isAdmin();
  const railCollapsed = (await cookies()).get(RAIL_COOKIE)?.value === "1";
  return (
    // 後台固定深色（照 VideoAligner 後台），不跟網站的淺深色設定
    <html lang="zh-TW">
      <body className={`${geistSans.variable} ${geistMono.variable} adm min-h-dvh antialiased`}>
        {authed ? (
          <div className="flex min-h-dvh">
            <AdminSidebar
              sources={await sources()}
              countdown={countdown()}
              logout={logout}
              initialCollapsed={railCollapsed}
              badges={{ dormant: await dormantCount(), feedback: redisEnabled() ? await openFeedbackCount().catch(() => 0) : 0 }}
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <main className="a-enter mx-auto w-full max-w-[1200px] flex-1 px-4 pt-20 pb-28 md:px-8 md:pt-9 md:pb-16">{children}</main>
            </div>
          </div>
        ) : (
          // 未登入只會看到登入頁（自帶全版面版型）；其他頁面由 requireAdmin 導向登入頁
          children
        )}
      </body>
    </html>
  );
}
