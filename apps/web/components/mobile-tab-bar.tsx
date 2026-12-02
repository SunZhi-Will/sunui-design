"use client";

import Link from "@/components/locale-link";
import type { ReactNode } from "react";
import { usePublicPathname } from "@/components/locale-link";

type Labels = { home: string; blocks: string; icons: string; docs: string; pricing: string };
type Tab = { href: string; label: string; icon: ReactNode; match: (path: string) => boolean };

/** 這些頁面不顯示底部選單：結帳是付款的那一刻，不該把人帶去別頁 */
const HIDDEN_ON = ["/checkout"];

/**
 * 手機的主選單：固定在畫面底部，像手機 App 的分頁列，拇指搆得到。
 * 版型照 registry/free/app-shell 的 MobileTabBar：圖示在上、短標籤在下，目前頁面加粗並在圖示後面墊一塊底色（靜態標示，不靠動畫）。
 * sm 以上隱藏，桌機用頁首的導覽。後面跟一塊同高的留白，頁尾最後一行才不會被蓋住。
 */
export function MobileTabBar({ labels }: { labels: Labels }) {
  const pathname = usePublicPathname() ?? "/";
  if (HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  const tabs: Tab[] = [
    { href: "/", label: labels.home, icon: <HomeIcon />, match: (p) => p === "/" },
    { href: "/blocks", label: labels.blocks, icon: <BlocksIcon />, match: (p) => p.startsWith("/blocks") },
    { href: "/icons", label: labels.icons, icon: <ShapesIcon />, match: (p) => p.startsWith("/icons") },
    { href: "/docs", label: labels.docs, icon: <BookIcon />, match: (p) => p.startsWith("/docs") },
    { href: "/pricing", label: labels.pricing, icon: <TagIcon />, match: (p) => p.startsWith("/pricing") },
  ];

  return (
    <>
      <div aria-hidden="true" className="h-[calc(3.75rem+env(safe-area-inset-bottom))] sm:hidden" />
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md backdrop-saturate-150 sm:hidden"
      >
        <ul className="mx-auto flex h-15 max-w-md items-stretch">
          {tabs.map((tab) => {
            const active = tab.match(pathname);
            return (
              <li key={tab.href} className="min-w-0 flex-1">
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={`group flex h-full flex-col items-center justify-center gap-1 text-[11px] leading-none transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent ${
                    active ? "font-semibold text-fg" : "text-subtle active:text-fg"
                  }`}
                >
                  <span
                    className={`grid h-7 w-12 place-items-center rounded-full transition-[background-color,scale] duration-100 group-active:scale-95 motion-reduce:group-active:scale-100 ${
                      active ? "bg-stage" : ""
                    }`}
                  >
                    {tab.icon}
                  </span>
                  <span className="max-w-full truncate px-0.5">{tab.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function HomeIcon() {
  return (
    <Icon>
      <path d="M3.5 8.75 10 3.5l6.5 5.25V16a.75.75 0 0 1-.75.75H12.5V12h-5v4.75H4.25A.75.75 0 0 1 3.5 16V8.75Z" />
    </Icon>
  );
}

function BlocksIcon() {
  return (
    <Icon>
      <rect x="3.25" y="3.25" width="5.5" height="5.5" rx="1.25" />
      <rect x="11.25" y="3.25" width="5.5" height="5.5" rx="1.25" />
      <rect x="3.25" y="11.25" width="5.5" height="5.5" rx="1.25" />
      <rect x="11.25" y="11.25" width="5.5" height="5.5" rx="1.25" />
    </Icon>
  );
}

function ShapesIcon() {
  return (
    <Icon>
      <circle cx="6.25" cy="6.25" r="3" />
      <path d="M14 3.25 17 8.5h-6l3-5.25Z" />
      <rect x="3.25" y="11.25" width="5.5" height="5.5" rx="1.25" />
      <path d="M11.5 11.5h5v5h-5z" transform="rotate(45 14 14)" />
    </Icon>
  );
}

function BookIcon() {
  return (
    <Icon>
      <path d="M4 4.5A1.25 1.25 0 0 1 5.25 3.25H15.5a.5.5 0 0 1 .5.5v10.5H5.25A1.25 1.25 0 0 0 4 15.5v-11Z" />
      <path d="M4 15.5a1.25 1.25 0 0 0 1.25 1.25H16M7.5 6.75h5" />
    </Icon>
  );
}

function TagIcon() {
  return (
    <Icon>
      <path d="M3.25 4.25a1 1 0 0 1 1-1h5.1a1 1 0 0 1 .7.3l6.4 6.4a1 1 0 0 1 0 1.4l-5.1 5.1a1 1 0 0 1-1.4 0l-6.4-6.4a1 1 0 0 1-.3-.7v-5.1Z" />
      <circle cx="7" cy="7" r="1.1" />
    </Icon>
  );
}
