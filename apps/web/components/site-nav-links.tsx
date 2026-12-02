"use client";

import Link from "@/components/locale-link";
import { usePublicPathname } from "@/components/locale-link";

type Item = { href: string; label: string; match: (path: string) => boolean };

/** 桌機頁首主導覽：依目前路徑標示 aria-current，並給連結一致的 hover 與鍵盤焦點樣式。
 * 「價格」由旁邊的「取得 Pro」按鈕代表；手機不顯示這一列，改用底部的 MobileTabBar。 */
export function SiteNavLinks({ labels }: { labels: { blocks: string; icons: string; docs: string } }) {
  const pathname = usePublicPathname() ?? "/";
  const items: Item[] = [
    { href: "/blocks", label: labels.blocks, match: (p) => p.startsWith("/blocks") },
    { href: "/icons", label: labels.icons, match: (p) => p.startsWith("/icons") },
    { href: "/docs", label: labels.docs, match: (p) => p.startsWith("/docs") },
  ];

  return (
    <ul className="flex items-center gap-1">
      {items.map((item) => {
        const active = item.match(pathname);
        return (
          <li key={item.href} className="inline-flex">
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex h-8 items-center rounded-md px-3 text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                active ? "bg-stage font-medium text-fg" : "text-subtle hover:bg-surface-hover hover:text-fg"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
