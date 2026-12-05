"use client";

import NextLink from "next/link";
import { createContext, useCallback, useContext, type ComponentProps } from "react";

import { defaultLocale, type Locale } from "@/lib/i18n";
import { usePathname, useRouter } from "next/navigation";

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

/**
 * 頁首、手機分頁列用的連結：不在進頁時預先抓目標頁，等滑鼠移上去、手指按下或鍵盤聚焦才抓。
 * 每頁都有這排連結，原本一進站就會預抓型錄（約 210 KiB）、價格、圖示、文件，占手機頁面重量約三成（2026-12-05 量測）。
 */
export function NavLink({ href, onPointerEnter, onTouchStart, onFocus, ...props }: Omit<ComponentProps<typeof NextLink>, "prefetch"> & { href: string }) {
  const locale = useLocale();
  const router = useRouter();
  const target = localizeHref(locale, href);
  const warm = () => router.prefetch(target);
  return (
    <NextLink
      href={target}
      prefetch={false}
      onPointerEnter={(e) => {
        warm();
        onPointerEnter?.(e);
      }}
      onTouchStart={(e) => {
        warm();
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        warm();
        onFocus?.(e);
      }}
      {...props}
    />
  );
}
