import Link from "@/components/locale-link";

import { FoundingBarDismiss } from "@/components/founding-bar-dismiss";
import { format } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n-server";
import { intlLocale } from "@/lib/messages";
import { foundingState, foundingWindow } from "@/lib/site";

/**
 * Founding member 期間的常駐公告條（reports/Planes 參考分析-2026-11-08.md 第 9 節 F1）。
 * 開賣前寫開賣日，開賣中寫截止日，結束後不出現。放在頁首下面，下緣是一條 hairline。
 * 跟頁首一起固定在上方（2026-12-10）：sticky 在頁首正下方（頁首 h-14 加 1px 下框）。
 * 它在的時候 --site-top 會加上它的高度，其他 sticky 側欄靠這個變數避開（app/globals.css）。
 * 文案重點是「終身免費更新」：Pro / Team 也是買斷但只含一年更新，終身更新才是創始會員獨有的。
 * 關閉後記在 localStorage；key 帶著狀態，所以關掉「即將開賣」後，開賣當天還會再出現一次。
 * 頁面是部署時產生的靜態檔，截止日過了還會留在快取裡，所以截止也由內嵌腳本判斷，不靠重新產生頁面。
 * 截止後另外標上 data-founding-closed（跟「使用者關掉公告條」分開）：Pro 區塊頁的價格靠它換回一般價。
 * 先在第一次繪製前用內嵌腳本藏起來，已關閉的人不會看到它閃一下。
 */
export async function FoundingBar() {
  const state = foundingState();
  if (state === "closed") return null;
  const { locale, m } = await getI18n();
  const t = m.pricing.bar;
  const date = new Intl.DateTimeFormat(intlLocale(locale), { month: "short", day: "numeric", timeZone: "Asia/Taipei" });
  const text =
    state === "upcoming"
      ? format(t.upcoming, { opens: date.format(foundingWindow.opensAt) })
      : format(t.open, { closes: date.format(new Date(foundingWindow.closesAt.getTime() - 1)) });
  const shortText =
    state === "upcoming"
      ? format(t.upcomingShort, { opens: date.format(foundingWindow.opensAt) })
      : format(t.openShort, { closes: date.format(new Date(foundingWindow.closesAt.getTime() - 1)) });
  const seats = format(t.seats, { seats: foundingWindow.seats });
  const storageKey = `sunui-founding-bar-${state}`;

  return (
    <div className="founding-bar sticky top-[calc(3.5rem+1px)] z-30 border-b border-line bg-card text-sm [[data-founding-bar=hidden]_&]:hidden">
      <script
        dangerouslySetInnerHTML={{
          __html: `if(Date.now()>=${foundingWindow.closesAt.getTime()})document.documentElement.dataset.foundingBar=document.documentElement.dataset.foundingClosed="hidden";try{if(localStorage.getItem(${JSON.stringify(storageKey)}))document.documentElement.dataset.foundingBar="hidden"}catch(e){}`,
        }}
      />
      <div className="site-shell mx-auto flex max-w-6xl items-center gap-2 px-4 sm:px-6">
        {/* 整條都是連結，手機上好點；限量席位數只在桌機顯示，手機維持一行 */}
        <Link
          href={state === "upcoming" ? "/pricing#waitlist" : "/pricing"}
          className="group flex min-w-0 flex-1 items-center gap-2 py-2 text-[13px] sm:gap-2.5 focus-visible:outline-2 focus-visible:outline-accent sm:justify-center sm:text-sm"
        >
          <span className="shrink-0 rounded-full bg-accent-soft px-1.5 py-0.5 sm:px-2 text-[11px] font-semibold text-accent sm:text-xs">{t.label}</span>
          <span className="min-w-0 truncate text-fg/90 tabular-nums sm:hidden">{shortText}</span>
          <span className="hidden min-w-0 truncate text-fg/90 tabular-nums sm:inline">{text}</span>
          <span aria-hidden="true" className="hidden h-3 w-px shrink-0 bg-line sm:block" />
          <span className="hidden shrink-0 text-subtle tabular-nums sm:inline">{seats}</span>
          <span className="hidden shrink-0 items-center gap-1 font-medium text-fg sm:inline-flex">
            {state === "upcoming" ? t.upcomingCta : t.openCta}
            <Arrow />
          </span>
          <span className="shrink-0 text-subtle sm:hidden">
            <span className="sr-only">{state === "upcoming" ? t.upcomingCta : t.openCta}</span>
            <Arrow />
          </span>
        </Link>
        <FoundingBarDismiss storageKey={storageKey} label={t.dismiss} />
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}
