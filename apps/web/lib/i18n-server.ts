import { cookies, headers } from "next/headers";
import { cache } from "react";

import { defaultLocale, isLocale, LOCALE_COOKIE, negotiateLocale, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";

// 公開頁面（app/(public)/[locale]）的語言來自網址，頁面才能靜態產生、讓 Cloudflare 快取。
// 每一頁、版面與 generateMetadata 開頭呼叫 setRequestLocale，之後同一次渲染裡任何深層元件
// 呼叫 getLocale() / getI18n() 都拿到網址的語言，不會碰 cookie 或標頭。
// 帳號、結帳、登入這些頁面（app/(site)）沒有呼叫它，照舊依 cookie 與 Accept-Language。
// 理由與規劃：reports/全站改可快取免費部署規劃-2026-11-28.md
const requestLocale = cache((): { value: Locale | null } => ({ value: null }));

export function setRequestLocale(locale: Locale) {
  requestLocale().value = locale;
}

/** 先看網址指定的語言，再看使用者選過的 cookie，最後照瀏覽器的 Accept-Language。 */
export async function getLocale(): Promise<Locale> {
  const fixed = requestLocale().value;
  if (fixed) return fixed;
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  return negotiateLocale((await headers()).get("accept-language"));
}

/**
 * 公開頁面的 404 用：not-found 拿不到網址參數，同一次渲染裡設定過語言就用它，否則用英文，
 * 絕不讀 cookie（讀了整個公開版面會變成動態）。
 */
export function getStaticI18n() {
  const locale = requestLocale().value ?? defaultLocale;
  return { locale, m: getMessages(locale) };
}

/** 伺服器元件用：一次取得語言與對應的網站文字。 */
export async function getI18n() {
  const locale = await getLocale();
  return { locale, m: getMessages(locale) };
}
