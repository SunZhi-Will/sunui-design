import { NavLink } from "@/components/locale-link";

import { LocaleSwitcher } from "@/components/locale-switcher";
import { SiteNavLinks } from "@/components/site-nav-links";
import { SunMark } from "@/components/sun-mark";
import { ThemeMenu } from "@/components/theme-menu";
import { AccountButton } from "@/components/account-button";
import { getI18n } from "@/lib/i18n-server";
import { githubUrl } from "@/lib/site";

/** account 由動態頁面傳入確定的登入狀態；公開頁面不傳，帳號鈕改在瀏覽器端判斷（頁面才能靜態快取）。 */
export async function SiteHeader({ account }: { account?: { email: string | null } }) {
  const { locale, m } = await getI18n();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/75 backdrop-blur-md backdrop-saturate-150">
      <div className="site-shell mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <NavLink
          href="/"
          className="-ml-1 flex shrink-0 items-center gap-2 rounded-md px-1 py-1 font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-accent"
        >
          <SunMark />
          <span>SunUI</span>
        </NavLink>
        <div className="flex items-center gap-1 text-sm sm:gap-3">
          {/* 手機的主選單在畫面底部（MobileTabBar），頁首只留標誌與工具列 */}
          <nav className="hidden sm:block">
            <SiteNavLinks labels={m.nav} />
          </nav>
          {/* 工具列：GitHub、語言、主題、帳號都是無底色的圖示鈕，視覺上退到導覽之後；GitHub 在手機上收起，靠頁尾連結 */}
          <div className="flex items-center">
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={m.nav.github}
              title={m.nav.github}
              className="hidden size-8 place-items-center rounded-md text-subtle transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-accent sm:grid"
            >
              <GitHubMark />
            </a>
            <LocaleSwitcher locale={locale} label={m.nav.language} />
            <ThemeMenu labels={m.nav} />
            <AccountButton labels={{ account: m.login.account, signIn: m.login.signIn }} server={account} />
            {/* 桌機的「價格」由這顆按鈕代表，導覽裡就不重複 */}
            <NavLink href="/pricing" className="ml-2 hidden h-8 items-center rounded-md px-3 text-[13px] font-semibold btn-primary sm:inline-flex">
              {m.home.hero.getPro}
            </NavLink>
          </div>
        </div>
      </div>
    </header>
  );
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}
