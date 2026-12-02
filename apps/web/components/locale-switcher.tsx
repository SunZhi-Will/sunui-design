"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

import { LOCALE_COOKIE, localeLabels, locales, type Locale } from "@/lib/i18n";
import { isPublicPath, splitLocale, switchLocaleHref } from "@/lib/locale-path";

export function LocaleSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const [pending, startTransition] = useTransition();

  function change(next: Locale) {
    // cookie 記住選擇：帳號、結帳頁依它顯示語言，英文網址的第一次造訪轉址也依它（app/(public)/[locale]/layout.tsx）
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    if (isPublicPath(splitLocale(pathname).path)) {
      // 公開頁面的語言在網址上：換到同一頁的另一個語言網址。兩種語言是不同的 root layout 參數，用整頁載入最穩
      window.location.assign(switchLocaleHref(pathname, next, window.location.search + window.location.hash));
      return;
    }
    startTransition(() => router.refresh());
  }

  return (
    <label
      title={`${label}: ${localeLabels[locale]}`}
      className={`relative grid size-8 place-items-center rounded-md text-subtle transition-colors hover:bg-surface-hover hover:text-fg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${pending ? "opacity-60" : ""}`}
    >
      <span className="sr-only">{`${label}: ${localeLabels[locale]}`}</span>
      {/* 只放地球圖示，目前語言寫在 title 與原生選單裡；選單透明覆蓋在上面，點擊開啟原生選單 */}
      <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none size-4">
        <g fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
        </g>
      </svg>
      <select
        value={locale}
        onChange={(e) => change(e.target.value as Locale)}
        disabled={pending}
        className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
      >
        {locales.map((l) => (
          <option key={l} value={l}>
            {localeLabels[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
