"use client";

import NextLink from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { useLocalizeHref } from "@/components/locale-link";
import { format } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type SidebarGroup = {
  id: string;
  label: string;
  items: { name: string; title: string; en: string; pro: boolean }[];
};

/**
 * 區塊頁左側的元件清單（2026-12-10，使用者要求，跟 shadcn、Magic UI 等元件庫一樣）。
 * 依系列分組，組內照型錄順序；頂端可篩選（中文標題、英文標題、名稱都比對）。
 * 清單自己捲動，進頁時把目前的區塊捲到清單中間。只在 lg 以上出現，手機用標題列的上一個／下一個。
 * 網址已在地化，用 next/link 而不是 locale-link，避免再加一次語言前綴。
 */
export function BlockSidebar({
  current,
  groups,
  labels,
}: {
  current: string;
  groups: SidebarGroup[];
  labels: { label: string; filter: string; empty: string; pro: string };
}) {
  const localize = useLocalizeHref();
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const total = groups.reduce((n, g) => n + g.items.length, 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({ ...g, items: g.items.filter((i) => `${i.title} ${i.en} ${i.name}`.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length > 0);
  }, [groups, query]);

  // 換頁後清單是新的一份：把目前的區塊放到清單可視範圍中間（只捲清單，不動整頁）
  useLayoutEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>("[aria-current=page]");
    if (!list || !active) return;
    list.scrollTop = active.offsetTop - list.clientHeight / 2 + active.offsetHeight / 2;
  }, [current]);

  return (
    <nav
      aria-label={labels.label}
      className="sticky top-[calc(var(--site-top)+1.5rem)] flex h-[calc(100dvh-var(--site-top)-3rem)] flex-col text-sm"
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={format(labels.filter, { n: total })}
        aria-label={format(labels.filter, { n: total })}
        className="mb-3 w-full rounded-md border border-line bg-transparent px-3 py-1.5 text-sm placeholder:text-subtle focus-visible:border-fg/40 focus-visible:outline-none"
      />
      <div ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:thin]">
        {visible.length === 0 && <p className="px-3 py-2 text-subtle">{labels.empty}</p>}
        {visible.map((group) => (
          <section key={group.id} aria-labelledby={`sidebar-${group.id}`} className="mb-4">
            <h2 id={`sidebar-${group.id}`} className="px-3 pb-1 text-xs font-medium text-subtle">
              {group.label}
              <span className="ml-1.5 tabular-nums opacity-60">{group.items.length}</span>
            </h2>
            <ul className="grid gap-px">
              {group.items.map((item) => {
                const active = item.name === current;
                return (
                  <li key={item.name}>
                    <NextLink
                      href={localize(`/blocks/${item.name}`)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2 rounded-md px-3 py-1 transition-colors",
                        active ? "bg-stage font-medium text-fg" : "text-subtle hover:text-fg",
                      )}
                    >
                      <span className="min-w-0 truncate">{item.title}</span>
                      {item.pro && <span className="shrink-0 text-[10px] font-medium tracking-wide text-subtle/80 uppercase">{labels.pro}</span>}
                    </NextLink>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}
