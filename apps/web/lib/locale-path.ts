import { defaultLocale, isLocale, type Locale } from "@/lib/i18n";

// 公開頁面的網址帶語言：英文沒有前綴（/blocks），其他語言加前綴（/zh-TW/blocks、/ja/blocks）。
// 實際路由在 app/(public)/[locale]，英文由 next.config.ts 的 rewrites 對到 /en/...。
// 帳號、結帳、登入、/r、/api 不在這裡，網址不帶語言。
export const PUBLIC_PATHS = ["/", "/blocks", "/docs", "/icons", "/license", "/pricing"] as const;

export function isPublicPath(path: string) {
  return PUBLIC_PATHS.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(`${p}/`)));
}

/** 把 /zh-TW/blocks 拆成 { locale: "zh-TW", path: "/blocks" }；沒有前綴的就是英文。 */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const first = pathname.split("/")[1];
  // 英文網址沒有前綴，但建置時產生靜態頁的路徑是 rewrites 後的 /en/...，也要拆掉，
  // 否則伺服器端以為不在首頁或定價頁，多畫出公告條，瀏覽器接手時對不起來（React #418）
  if (isLocale(first)) {
    const rest = pathname.slice(first.length + 1);
    return { locale: first, path: rest || "/" };
  }
  return { locale: defaultLocale, path: pathname || "/" };
}

/** 站內連結加上語言前綴。只處理公開頁面的站內路徑，其他（外部網址、/account、/r/…、#錨點）原樣回傳。 */
export function localizeHref(locale: Locale, href: string): string {
  if (locale === defaultLocale || !href.startsWith("/") || href.startsWith("//")) return href;
  const match = href.match(/^([^?#]*)(.*)$/);
  const path = match?.[1] || "/";
  const rest = match?.[2] ?? "";
  if (splitLocale(path).locale !== defaultLocale || !isPublicPath(path)) return href;
  return `/${locale}${path === "/" ? "" : path}${rest}`;
}

/** 同一頁換成另一個語言的網址（語言切換器、hreflang 用）。 */
export function switchLocaleHref(pathname: string, next: Locale, search = ""): string {
  const { path } = splitLocale(pathname);
  if (!isPublicPath(path)) return `${pathname}${search}`;
  return `${localizeHref(next, path)}${search}`;
}
