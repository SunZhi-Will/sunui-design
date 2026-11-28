import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { FoundingBar } from "@/components/founding-bar";
import { HideOnPaths } from "@/components/hide-on-paths";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { SiteFooter } from "@/components/site-footer";
import { SavedSync } from "@/components/saved-sync";
import { SourceBeacon } from "@/components/source-beacon";
import { SiteHeader } from "@/components/site-header";
import { getLocale } from "@/lib/i18n-server";
import { getMessages } from "@/lib/messages";
import { siteUrl } from "@/lib/site";
import { currentUserEmail } from "@/lib/user-auth";
import { defaultDarkScript, THEME_STORAGE_KEY } from "@/lib/theme";
import { themeScript } from "@/registry/free/theme-picker/theme-script";

import "../globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const m = getMessages(await getLocale());
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: m.meta.siteTitle, template: "%s | SunUI" },
    description: m.meta.siteDescription,
    openGraph: { siteName: "SunUI", type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

/**
 * 網站的 root layout。預覽 iframe（app/(preview)）有自己的 root layout：
 * 這裡讀 cookie 決定語言，會讓底下每一頁都變成動態，預覽頁要能靜態產生就不能共用這一層。
 */
export default async function SiteLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  const locale = await getLocale();
  const m = getMessages(locale);
  const signedIn = Boolean(await currentUserEmail());
  return (
    // 主題 class 由下面的內嵌腳本在第一次繪製前加上，伺服器端沒有，所以略過這一層的 hydration 比對
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript(THEME_STORAGE_KEY) }} />
        <script dangerouslySetInnerHTML={{ __html: defaultDarkScript() }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} flex min-h-dvh flex-col overflow-x-clip`}>
        <SiteHeader />
        {/* 公告條放在頁首下面：首頁、定價、結帳不顯示它，放上面的話頁首會在換頁時上下跳 */}
        <HideOnPaths prefixes={["/", "/pricing", "/checkout"]}>
          <FoundingBar />
        </HideOnPaths>
        {/* 首頁的滿寬段落用 50vw 往外推，vw 含捲軸寬度，會比內容區多出幾 px。
            body 的 clip 會傳到視窗上變成 hidden，程式仍能橫向捲過去，所以在這一層裁掉 */}
        <div className="flex-1 overflow-x-clip">
          <main className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">{children}</main>
        </div>
        <SiteFooter />
        {/* 手機的主選單在底部（sm 以上隱藏，桌機用頁首導覽） */}
        <MobileTabBar labels={m.nav} />
        {/* 型錄卡片展開的面板（攔截路由 @modal/(.)blocks/[slug]） */}
        {modal}
        {signedIn && <SavedSync />}
        <SourceBeacon />
      </body>
    </html>
  );
}
