"use client";

import NextLink from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { useLocalizeHref } from "@/components/locale-link";
import { format } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type SidebarGroup = {
  id: string;
  label: string;
  items: { name: string; title: string; en: string; pro: boolean }[];
};

// 換頁時清單整個重新掛載：展開的組與捲動位置記在模組裡，回來時接著原本的位置，不會每次跳回中間
let rememberedOpen: Set<string> | null = null;
let rememberedScroll: number | null = null;

/**
 * 區塊頁左側的元件清單（2026-12-10，使用者要求，跟 shadcn、Magic UI 等元件庫一樣）。
 * 2026-12-13 依用途分組（lib/block-groups.ts），每組可收合，預設只展開目前區塊所在的組。
 * 頂端可篩選（中文標題、英文標題、名稱都比對），篩選時符合的組全部展開。
 * 清單自己捲動：捲軸細、平時淡，滑到清單上才明顯；上下緣淡出；捲到底不帶動整頁。
 * 只在 lg 以上出現，手機用標題列的上一個／下一個。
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
  const currentGroup = groups.find((g) => g.items.some((i) => i.name === current))?.id;

  const [open, setOpen] = useState<Set<string>>(() => {
    const next = new Set(rememberedOpen ?? []);
    if (currentGroup) next.add(currentGroup);
    return next;
  });
  useEffect(() => {
    rememberedOpen = open;
  }, [open]);
  // 清單沒重新掛載時（同一棵樹換了目前的區塊）也要展開新區塊所在的組
  useEffect(() => {
    if (currentGroup) setOpen((prev) => (prev.has(currentGroup) ? prev : new Set(prev).add(currentGroup)));
  }, [currentGroup]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => {
    if (!q) return groups;
    return groups
      .map((g) => ({ ...g, items: g.items.filter((i) => `${i.title} ${i.en} ${i.name}`.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length > 0);
  }, [groups, q]);

  // 進頁：先還原上一頁的捲動位置；目前的區塊不在可視範圍內才把它捲到中間（只捲清單，不動整頁）
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (rememberedScroll !== null) list.scrollTop = rememberedScroll;
    const active = list.querySelector<HTMLElement>("[aria-current=page]");
    if (!active) return;
    const top = active.offsetTop;
    const bottom = top + active.offsetHeight;
    if (top < list.scrollTop + 32 || bottom > list.scrollTop + list.clientHeight - 32) {
      list.scrollTop = top - list.clientHeight / 2 + active.offsetHeight / 2;
    }
  }, [current]);

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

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
        className="mb-2 w-full rounded-md border border-line bg-transparent px-3 py-1.5 text-sm placeholder:text-subtle focus-visible:border-fg/40 focus-visible:outline-none"
      />
      <div
        ref={listRef}
        onScroll={(e) => {
          rememberedScroll = e.currentTarget.scrollTop;
        }}
        className="sidebar-scroll relative -mr-2 min-h-0 flex-1 overflow-y-auto overscroll-contain pt-2 pr-2 pb-6"
      >
        {visible.length === 0 && <p className="px-2 py-2 text-subtle">{labels.empty}</p>}
        {visible.map((group) => {
          const expanded = q !== "" || open.has(group.id);
          return (
            <section key={group.id} className="mb-1">
              <h2>
                <button
                  type="button"
                  onClick={() => toggle(group.id)}
                  disabled={q !== ""}
                  aria-expanded={expanded}
                  aria-controls={`sidebar-${group.id}`}
                  className={cn(
                    "flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs font-medium transition-colors disabled:cursor-default",
                    group.id === currentGroup ? "text-fg" : "text-subtle hover:text-fg",
                  )}
                >
                  <svg
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                    className={cn("size-3 shrink-0 transition-transform duration-200", expanded && "rotate-90")}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m6 4 4 4-4 4" />
                  </svg>
                  <span className="min-w-0 flex-1 truncate">{group.label}</span>
                  <span className="tabular-nums opacity-60">{group.items.length}</span>
                </button>
              </h2>
              {expanded && (
                <ul id={`sidebar-${group.id}`} className="mb-2 ml-[0.8rem] grid gap-px border-l border-line pl-1.5">
                  {group.items.map((item) => {
                    const active = item.name === current;
                    return (
                      <li key={item.name}>
                        <NextLink
                          href={localize(`/blocks/${item.name}`)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-2 rounded-md px-2 py-1 transition-colors",
                            active ? "bg-stage font-medium text-fg" : "text-subtle hover:bg-stage/60 hover:text-fg",
                          )}
                        >
                          <span className="min-w-0 truncate">{item.title}</span>
                          {item.pro && (
                            <span className="ml-auto shrink-0 text-[10px] font-medium tracking-wide text-subtle/80 uppercase">{labels.pro}</span>
                          )}
                        </NextLink>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </nav>
  );
}
