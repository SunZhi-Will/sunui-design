"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { LOCALE_COOKIE, localeLabels, locales, type Locale } from "@/lib/i18n";

export function LocaleSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(next: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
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
