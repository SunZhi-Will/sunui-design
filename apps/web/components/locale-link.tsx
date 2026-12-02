"use client";

import NextLink from "next/link";
import { createContext, useCallback, useContext, type ComponentProps } from "react";

import { defaultLocale, type Locale } from "@/lib/i18n";
import { usePathname } from "next/navigation";

import { localizeHref, splitLocale } from "@/lib/locale-path";

// 目前頁面的語言：公開頁面由 app/(public)/[locale]/layout.tsx 依網址提供，
// 帳號、結帳頁由 app/(site)/layout.tsx 依 cookie 提供。站內連結據此加上語言前綴。
const LocaleContext = createContext<Locale>(defaultLocale);

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

/** client 元件裡算站內網址用（router.push、window.location）。 */
export function useLocalizeHref() {
  const locale = useLocale();
  return useCallback((href: string) => localizeHref(locale, href), [locale]);
}

/** 去掉語言前綴的目前路徑（/zh-TW/blocks → /blocks），導覽列判斷「目前在哪一頁」用。 */
export function usePublicPathname() {
  return splitLocale(usePathname() ?? "/").path;
}

/** next/link 的替身：公開頁面的站內路徑自動加上目前語言的前綴。 */
export default function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  const target = typeof href === "string" ? localizeHref(locale, href) : href;
  return <NextLink href={target} {...props} />;
}
