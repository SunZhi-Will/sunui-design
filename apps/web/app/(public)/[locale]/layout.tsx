import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { FoundingBar } from "@/components/founding-bar";
import { HideOnPaths } from "@/components/hide-on-paths";
import { LocaleProvider } from "@/components/locale-link";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { SavedSync } from "@/components/saved-sync";
import { SignedInOnly } from "@/components/signed-in";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SourceBeacon } from "@/components/source-beacon";
import { LOCALE_COOKIE } from "@/lib/i18n";
import { initLocale, localeStaticParams, type LocaleParams } from "@/lib/locale-params";
import { getMessages } from "@/lib/messages";
import { siteUrl } from "@/lib/site";
import { defaultDarkScript, THEME_STORAGE_KEY } from "@/lib/theme";
import { themeScript } from "@/registry/free/theme-picker/theme-script";

import "../../globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// 四種語言各產生一份靜態頁，沒列出的語言一律 404。
export const dynamicParams = false;
export const generateStaticParams = localeStaticParams;
// 創始會員公告條、定價頁的剩餘名額依時間與 Redis 變動：每小時重新產生一次就夠了。
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
  const m = getMessages(await initLocale(params));
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: m.meta.siteTitle, template: "%s | SunUI" },
    description: m.meta.siteDescription,
    openGraph: { siteName: "SunUI", type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

// 第一次來、瀏覽器語言是中文或日文的人，進到英文網址時在第一次繪製前換到對應語言的網址。
// 伺服器端不能轉址（同一個網址要對每個人回一樣的內容才能快取），所以在瀏覽器端做。
// 選過語言的人（cookie）照 cookie；爬蟲的瀏覽器語言是英文，不受影響。
const firstVisitScript = `try{var m=document.cookie.match(/(?:^|; )${LOCALE_COOKIE}=([^;]*)/),l=m&&m[1];if(!l){var a=navigator.languages||[navigator.language||""];for(var i=0;i<a.length;i++){var t=(a[i]||"").toLowerCase();if(t.indexOf("zh")===0){l=/hant|tw|hk|mo/.test(t)?"zh-TW":"zh-CN";break}if(t.indexOf("ja")===0){l="ja";break}if(t.indexOf("en")===0){l="en";break}}}if(l==="zh-TW"||l==="zh-CN"||l==="ja"){var p=location.pathname;location.replace("/"+l+(p==="/"?"":p)+location.search+location.hash)}}catch(e){}`;

/**
 * 公開頁面（首頁、型錄、區塊頁、文件、圖示、定價、授權）的 root layout。
 * 語言來自網址（英文無前綴，其他語言 /zh-TW/…），不讀 cookie 與標頭，頁面才能靜態產生、由 Cloudflare 快取。
 * 登入狀態在瀏覽器端判斷（components/signed-in.tsx）。帳號、結帳頁在 app/(site)，是另一個 root layout。
 */
export default async function PublicLayout({
  children,
  modal,
  params,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
  params: LocaleParams;
}) {
  const locale = await initLocale(params);
  const m = getMessages(locale);
  return (
    // 主題 class 由下面的內嵌腳本在第一次繪製前加上，伺服器端沒有，所以略過這一層的 hydration 比對
    <html lang={locale} suppressHydrationWarning>
      <head>
        {locale === "en" && <script dangerouslySetInnerHTML={{ __html: firstVisitScript }} />}
        <script dangerouslySetInnerHTML={{ __html: themeScript(THEME_STORAGE_KEY) }} />
        <script dangerouslySetInnerHTML={{ __html: defaultDarkScript() }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} flex min-h-dvh flex-col overflow-x-clip`}>
        <LocaleProvider locale={locale}>
          <SiteHeader />
          {/* 公告條放在頁首下面：首頁、定價、結帳不顯示它，放上面的話頁首會在換頁時上下跳 */}
          <HideOnPaths prefixes={["/", "/pricing", "/checkout"]}>
            <FoundingBar />
          </HideOnPaths>
          {/* 首頁的滿寬段落用 50vw 往外推，vw 含捲軸寬度，會比內容區多出幾 px。
              body 的 clip 會傳到視窗上變成 hidden，程式仍能橫向捲過去，所以在這一層裁掉 */}
          <div className="flex-1 overflow-x-clip">
            <main className="site-shell mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">{children}</main>
          </div>
          <SiteFooter />
          {/* 手機的主選單在底部（sm 以上隱藏，桌機用頁首導覽） */}
          <MobileTabBar labels={m.nav} />
          {/* 型錄卡片展開的面板（攔截路由 @modal/(.)blocks/[slug]） */}
          {modal}
          <SignedInOnly>
            <SavedSync />
          </SignedInOnly>
          <SourceBeacon />
        </LocaleProvider>
      </body>
    </html>
  );
}
