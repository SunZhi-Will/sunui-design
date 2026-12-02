import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { defaultLocale, isLocale, locales, type Locale } from "@/lib/i18n";
import { setRequestLocale } from "@/lib/i18n-server";
import { localizeHref } from "@/lib/locale-path";

export type LocaleParams = Promise<{ locale: string }>;

/** app/(public)/[locale] 底下每一頁、版面、generateMetadata 開頭呼叫：驗證語言並設定這次渲染的語言。 */
export async function initLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  return locale;
}

export function localeStaticParams() {
  return locales.map((locale) => ({ locale }));
}

/** 各語言版本的網址（canonical 與 hreflang），讓搜尋引擎分別收錄中文、日文頁面。 */
export function localeAlternates(locale: Locale, path: string): Metadata["alternates"] {
  return {
    canonical: localizeHref(locale, path),
    languages: {
      ...Object.fromEntries(locales.map((l) => [l, localizeHref(l, path)])),
      "x-default": localizeHref(defaultLocale, path),
    },
  };
}
