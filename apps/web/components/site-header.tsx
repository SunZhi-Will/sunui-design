import Link from "next/link";

import { LocaleSwitcher } from "@/components/locale-switcher";
import { SiteNavLinks } from "@/components/site-nav-links";
import { SunMark } from "@/components/sun-mark";
import { ThemeMenu } from "@/components/theme-menu";
import { getI18n } from "@/lib/i18n-server";
import { currentUserEmail } from "@/lib/user-auth";
import { githubUrl } from "@/lib/site";

export async function SiteHeader() {
  const { locale, m } = await getI18n();
  const email = await currentUserEmail();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/75 backdrop-blur-md backdrop-saturate-150">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link
          href="/"
          className="-ml-1 flex shrink-0 items-center gap-2 rounded-md px-1 py-1 font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-accent"
        >
          <SunMark />
          {/* 窄螢幕只留標誌，導覽的四個連結（含圖示）才放得下；日文的導覽字最長，440px 以下就收起 */}
          <span className="max-[399px]:sr-only [:lang(ja)_&]:max-[439px]:sr-only">SunUI</span>
        </Link>
        <div className="flex items-center gap-1 text-sm sm:gap-2">
          <nav>
            <SiteNavLinks labels={m.nav} />
          </nav>
          <span aria-hidden="true" className="mx-0.5 hidden h-5 w-px bg-line sm:block" />
          <div className="flex items-center gap-1.5">
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={m.nav.github}
              title={m.nav.github}
              className="hidden size-8 place-items-center rounded-md bg-card text-subtle shadow-e1 transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-accent sm:grid"
            >
              <GitHubMark />
            </a>
            <LocaleSwitcher locale={locale} label={m.nav.language} />
            <ThemeMenu labels={m.nav} />
            {/* 帳號：登入後是信箱首字的圓形，沒登入是人像圖示，都連到帳號或登入頁 */}
            <Link
              href={email ? "/account" : "/login"}
              aria-label={email ? m.login.account : m.login.signIn}
              title={email ? `${m.login.account} (${email})` : m.login.signIn}
              className={
                email
                  ? "grid size-8 place-items-center rounded-full bg-fg text-[13px] font-semibold text-bg uppercase transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-accent"
                  : "grid size-8 place-items-center rounded-md bg-card text-subtle shadow-e1 transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
              }
            >
              {email ? email.slice(0, 1) : <PersonMark />}
            </Link>
            <Link href="/pricing" className="ml-1 hidden h-8 items-center rounded-md px-3 text-[13px] font-semibold btn-primary sm:inline-flex">
              {m.home.hero.getPro}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

function PersonMark() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" aria-hidden="true">
      <circle cx="8" cy="5.5" r="2.75" />
      <path d="M2.75 13.75c.75-2.5 2.75-3.75 5.25-3.75s4.5 1.25 5.25 3.75" />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}
