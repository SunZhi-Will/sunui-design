"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { BlockCard } from "@/components/block-card";
import type { BlockGroup } from "@/lib/block-groups";
import { CopyButton } from "@/components/copy-button";
import { collections, collectionSlugs, setAgentPrompt, setInstallCommands, type CollectionSlug, type SetBlock } from "@/lib/collections";
import { format, type Locale } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import type { Interaction, RegistryItem, Series, Tier } from "@/lib/registry";
import { useSaved } from "@/lib/saved";
import { sheetKey, writeSheetOrder } from "@/lib/sheet-order";
import { parseSeries, seriesIds, seriesOf } from "@/lib/series";
import { sendTrack } from "@/lib/track-client";
import { cn } from "@/lib/utils";
import { spotKeys, type SpotKey } from "@/lib/spot";
import { variantFeatured } from "@/registry/__generated__/variants";

const seriesKeys: Series[] = seriesIds;
const interactionKeys: Interaction[] = ["press", "hover", "drag", "type", "loading", "scroll", "section"];

/** title、description 已換成目前語言；search 保留英文標題與描述，讓英文關鍵字也搜得到。 */
/** 型錄只用到的 meta 欄位（lib/catalog-items.ts 只送這些） */
export type CatalogMeta = Pick<RegistryItem["meta"], "tier" | "interaction" | "series" | "catalog"> & { usage?: { aliases?: string[] } };

export type CatalogItem = Pick<RegistryItem, "name" | "title" | "description" | "categories"> & {
  meta: CatalogMeta;
  /** 用途分類，伺服器端算好（lib/catalog-items.ts） */
  group: BlockGroup;
  search: string;
  /** 效果庫拆開後的單一樣式；一般 block 沒有 */
  variant?: string;
  /** 效果庫本身的標題與樣式數，收合成一張卡時使用 */
  libraryTitle?: string;
  styleCount?: number;
  /** 收合的效果庫卡片：卡片預覽這一種樣式，連結仍指向整個庫 */
  preview?: string;
  /** 已改用品牌專色 --sunui-spot 的 block */
  spot?: boolean;
  /** public/og/blocks 有這個區塊的分享圖，卡片載入前先當底圖 */
  poster?: boolean;
  /** 英文原文，給「複製給 agent」的整組 prompt 用 */
  en?: { title: string; description: string };
};

export type CatalogMessages = Pick<Messages, "catalog" | "collections" | "interactions" | "series" | "tier"> & { groups: Record<BlockGroup, string> };

/** 型錄上方的「從一整頁開始」：一個合輯，或這個瀏覽器收藏的區塊 */
type BlockSet = CollectionSlug | "saved";

// 伺服器端沒有 layout effect，直接用會有警告
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** 網址的查詢字串變了就通知型錄。useSearchParams 會讓外層改成瀏覽器端才畫，所以關在自己的 Suspense 裡，卡片照樣靜態產生。 */
function UrlWatcher({ onChange }: { onChange: () => void }) {
  const search = useSearchParams().toString();
  useEffect(() => onChange(), [search, onChange]);
  return null;
}

export function Catalog({ items, locale, messages }: { items: CatalogItem[]; locale: Locale; messages: CatalogMessages }) {
  const { catalog: t, collections: collectionText, interactions: interactionLabels, series: seriesText, tier: tierLabels, groups: groupLabels } = messages;
  const [interaction, setInteraction] = useState<Interaction | "all">("all");
  const [group, setGroup] = useState<BlockGroup | "all">("all");
  const [showAll, setShowAll] = useState(false);
  const [tier, setTier] = useState<Tier | "all">("all");
  const [series, setSeries] = useState<Series | "all">("all");
  const [query, setQuery] = useState("");
  const [blockSet, setBlockSet] = useState<BlockSet | null>(null);
  const { saved, clear: clearSaved } = useSaved();
  const searchRef = useRef<HTMLInputElement>(null);
  const cardLabels = { livePreview: t.livePreview, expand: t.expand, pro: tierLabels.pro, free: tierLabels.free, save: t.save, copy: t.copyBlock };

  // 效果庫平常收合成一張卡，選了 Motion 系列或搜尋時才展開成一種樣式一張。
  // 收合的卡預覽代表樣式（variants.tsx 的 featured），點開是整個庫的樣式格子，不是單一樣式
  const expandStyles = series === "motion" || query.trim() !== "";
  const collapsed = useMemo(() => {
    const seen = new Set<string>();
    return items.flatMap((item) => {
      if (!item.variant) return [item];
      if (seen.has(item.name)) return [];
      seen.add(item.name);
      return [
        {
          ...item,
          variant: undefined,
          preview: variantFeatured[item.name] ?? item.variant,
          title: item.libraryTitle ?? item.title,
        },
      ];
    });
  }, [items]);

  // 每個合輯只算這份 clone 找得到的區塊（公開 repo 沒有 Pro 清單時，Pro 名稱會被略過）
  const available = useMemo(() => new Set(collapsed.map((item) => item.name)), [collapsed]);
  const setNames = useMemo(() => {
    const map = new Map<BlockSet, string[]>();
    for (const c of collections) map.set(c.slug, c.blocks.filter((name) => available.has(name)));
    map.set("saved", saved.filter((name) => available.has(name)));
    return map;
  }, [available, saved]);
  const activeNames = blockSet ? (setNames.get(blockSet) ?? []) : null;

  // 選了合輯或收藏時，照合輯的頁面順序（收藏則照收藏順序）排，效果庫仍是一個庫一張卡
  const viewItems = useMemo(() => {
    if (!activeNames) return expandStyles ? items : collapsed;
    const order = new Map(activeNames.map((name, i) => [name, i]));
    const source = expandStyles ? items : collapsed;
    return source
      .filter((item) => order.has(item.name))
      .sort((a, b) => order.get(a.name)! - order.get(b.name)!);
  }, [activeNames, expandStyles, items, collapsed]);

  // 所有篩選都寫在網址上（2026-12-25）：點進區塊再按上一頁會回到同一組結果，網址也能直接分享。
  // 收藏只存在這個瀏覽器，所以只帶 ?saved=1。robots.ts 擋掉帶查詢字串的 /blocks，不會多出重複頁面
  const search = useMemo(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (group !== "all") params.set("group", group);
    if (interaction !== "all") params.set("interaction", interaction);
    if (series !== "all") params.set("series", series);
    if (tier !== "all") params.set("tier", tier);
    if (blockSet === "saved") params.set("saved", "1");
    else if (blockSet) params.set("collection", blockSet);
    return params.toString();
  }, [query, group, interaction, series, tier, blockSet]);

  // 我們自己寫進網址的那一串：網址變成別的值（站內連結、上一頁）才需要倒回來讀
  const written = useRef<string | null>(null);
  const readUrl = useCallback(
    () => {
      // 一律讀當下的網址：useSearchParams 會晚一點才更新，拿它的值比對會把使用者剛打的字蓋掉
      const params = new URLSearchParams(window.location.search);
      const raw = params.toString();
      if (raw === written.current) return;
      written.current = raw;
      const has = <T extends string>(value: string | null, list: readonly T[]) => (list.includes(value as T) ? (value as T) : null);
      setQuery(params.get("q") ?? "");
      setGroup(has(params.get("group"), Object.keys(groupLabels) as BlockGroup[]) ?? "all");
      setInteraction(has(params.get("interaction"), interactionKeys) ?? "all");
      setSeries(parseSeries(params.get("series")) ?? "all");
      setTier(has(params.get("tier"), ["free", "pro"] as const) ?? "all");
      setBlockSet(has(params.get("collection"), collectionSlugs) ?? (params.has("saved") ? "saved" : null));
    },
    [groupLabels],
  );

  // 第一次繪製前就套用網址上的篩選，按上一頁時不會先閃過整份型錄，瀏覽器也才還原得到原本的捲動位置
  useIsoLayoutEffect(() => {
    readUrl();
    // 篩選後清單變短，瀏覽器先前的錨點跳轉會落在頁尾，篩完再對準一次
    if (window.location.hash === "#blocks") {
      setTimeout(() => document.getElementById("blocks")?.scrollIntoView(), 0);
    }
  }, [readUrl]);

  // 打字時不逐字寫：Safari 限制短時間內改網址的次數。第一輪是進頁時的預設值，不寫
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const path = window.location.pathname;
    const timer = window.setTimeout(() => {
      // 等待期間已經換頁就不寫，免得把篩選寫到別頁的網址上
      if (window.location.pathname !== path) return;
      // 只換型錄自己的參數，utm_source 之類的留著
      const params = new URLSearchParams(window.location.search);
      for (const key of ["q", "group", "interaction", "series", "tier", "saved", "collection"]) params.delete(key);
      new URLSearchParams(search).forEach((value, key) => params.set(key, value));
      const next = params.toString();
      if (next === new URLSearchParams(window.location.search).toString()) return;
      written.current = next;
      window.history.replaceState(window.history.state, "", `${path}${next ? `?${next}` : ""}${window.location.hash}`);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [search]);

  // 按 / 聚焦搜尋框；正在其他輸入框打字時不攔截
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = query.trim() !== "" || interaction !== "all" || tier !== "all" || series !== "all" || group !== "all" || blockSet !== null;
  const reset = () => {
    setQuery("");
    setInteraction("all");
    setTier("all");
    setSeries("all");
    setGroup("all");
    setBlockSet(null);
  };

  // 用途與互動的數字跟著其他篩選走，避免顯示點下去才發現是 0 的選項
  const scoped = useMemo(
    () =>
      viewItems.filter(
        (item) => (tier === "all" || item.meta.tier === tier) && (series === "all" || seriesOf(item) === series),
      ),
    [viewItems, tier, series],
  );

  const counts = useMemo(() => {
    const map = new Map<Interaction, number>();
    for (const item of scoped) if (group === "all" || item.group === group) map.set(item.meta.interaction, (map.get(item.meta.interaction) ?? 0) + 1);
    return map;
  }, [scoped, group]);

  const groupCounts = useMemo(() => {
    const map = new Map<BlockGroup, number>();
    for (const item of scoped) if (interaction === "all" || item.meta.interaction === interaction) map.set(item.group, (map.get(item.group) ?? 0) + 1);
    return map;
  }, [scoped, interaction]);

  // 系列數字一律算收合後的卡片（一個效果庫算一個），才不會出現「動效」比「全部」還多；
  // 選了 Motion 展開成樣式時，下方的數量列改用「N 種樣式」說明
  const seriesCounts = useMemo(() => {
    const map = new Map<Series, number>();
    for (const item of collapsed) map.set(seriesOf(item), (map.get(seriesOf(item)) ?? 0) + 1);
    return map;
  }, [collapsed]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return viewItems.filter((item) => {
      if (group !== "all" && item.group !== group) return false;
      if (interaction !== "all" && item.meta.interaction !== interaction) return false;
      if (tier !== "all" && item.meta.tier !== tier) return false;
      if (series !== "all" && seriesOf(item) !== series) return false;
      if (!q) return true;
      const haystack = [
        item.title,
        item.description,
        item.search,
        item.name,
        ...(item.categories ?? []),
        ...(item.meta.usage?.aliases ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [viewItems, group, interaction, tier, series, query]);

  // 沒有任何篩選、只靠搜尋字卻找不到東西時，停打 1.5 秒後回報一次（/admin/blocks 的零結果搜尋）。
  // 同一個字在這次瀏覽只報一次；字串在伺服器端才正規化與過濾。
  const reportedZero = useRef(new Set<string>());
  const noFilters = group === "all" && interaction === "all" && tier === "all" && series === "all" && blockSet === null;
  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2 || visible.length > 0 || !noFilters || reportedZero.current.has(q)) return;
    const timer = window.setTimeout(() => {
      reportedZero.current.add(q);
      sendTrack({ event: "search_zero", q });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [query, visible.length, noFilters]);

  // 基礎件（meta.catalog = "basic"）排在主型錄後面，自成一區；搜尋與篩選照樣找得到
  const main = useMemo(() => visible.filter((item) => item.meta.catalog !== "basic"), [visible]);
  const basics = useMemo(() => visible.filter((item) => item.meta.catalog === "basic"), [visible]);
  // 區塊頁的上一個／下一個照畫面上的順序走（lib/sheet-order.ts）
  useEffect(() => {
    writeSheetOrder([...main, ...basics].map((item) => sheetKey(item.name, item.variant)));
  }, [main, basics]);
  const renderCard = (list: typeof visible, item: (typeof visible)[number], i: number) => (
    <BlockCard
      spot={spotFor(list, i)}
      key={item.variant ? `${item.name}~${item.variant}` : item.name}
      name={item.name}
      variant={item.variant}
      preview={item.preview}
      poster={item.poster && !item.variant}
      title={item.title}
      note={!expandStyles && item.styleCount ? format(t.styles, { n: item.styleCount }) : undefined}
      group={groupLabels[item.group]}
      tier={item.meta.tier}
      locale={locale}
      labels={cardLabels}
      // 主型錄前兩張是手機首屏的最大圖：不延遲載入
      priority={list === main && i < 2}
    />
  );

  // 整組複製用英文原文，順序同畫面
  const setBlocks: SetBlock[] = useMemo(() => {
    if (!activeNames) return [];
    const byName = new Map(collapsed.map((item) => [item.name, item]));
    return activeNames.flatMap((name) => {
      const item = byName.get(name);
      if (!item) return [];
      return [{ name, title: item.en?.title ?? item.title, description: item.en?.description ?? item.description, tier: item.meta.tier }];
    });
  }, [activeNames, collapsed]);

  return (
    <section id="blocks" aria-label={t.sectionLabel} className="scroll-mt-24">
      <Suspense fallback={null}>
        <UrlWatcher onChange={readUrl} />
      </Suspense>
      {blockSet && (
        <SetPanel
          title={blockSet === "saved" ? t.savedTitle : collectionText[blockSet].title}
          intro={blockSet === "saved" ? t.savedIntro : collectionText[blockSet].intro}
          blocks={setBlocks}
          heading={collections.find((c) => c.slug === blockSet)?.agentTitle}
          proLabel={tierLabels.pro}
          t={t}
          onClearSaved={blockSet === "saved" && setBlocks.length > 0 ? clearSaved : undefined}
        />
      )}

      {/* 篩選：第一列是搜尋、三個下拉（整頁合輯、系列、互動方式）、方案、收藏；第二列是用途的標籤。原本四排共二十幾顆 chip，佔掉第一個畫面，所以只留一排 */}
      <div className="mb-6 grid gap-3">
        {/* min-w-0：格線的子項預設不會縮到比內容窄，手機那一排橫向捲的篩選會把整列撐到七百多 px */}
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <label className="relative min-w-0 basis-full sm:basis-64 sm:grow lg:max-w-xs">
            <span className="sr-only">{t.searchLabel}</span>
            <svg
              viewBox="0 0 24 24"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.searchPlaceholder}
              aria-keyshortcuts="/"
              className="peer w-full rounded-sm border border-line bg-card py-2 pr-10 pl-9 text-sm outline-none placeholder:text-subtle focus-visible:border-fg"
            />
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded border border-line px-1.5 font-mono text-[11px] text-subtle peer-focus:hidden"
            >
              /
            </kbd>
          </label>

          {/* 手機：其餘的篩選收成一排可以橫向捲，不往下疊（原本疊成三排，第一張卡被擠到第一個畫面外）。sm 以上照原樣排 */}
          <div className="flex min-w-0 basis-full items-center gap-2 overflow-x-auto [scrollbar-width:none] max-sm:-mx-4 max-sm:px-4 sm:contents [&::-webkit-scrollbar]:hidden">
          <FilterSelect
            label={t.setsLabel}
            active={blockSet !== null && blockSet !== "saved"}
            value={blockSet && blockSet !== "saved" ? blockSet : ""}
            onChange={(value) => setBlockSet(value ? (value as CollectionSlug) : null)}
          >
            <option value="">{t.setsLabel}</option>
            {collections.map((c) => (
              <option key={c.slug} value={c.slug}>
                {collectionText[c.slug].title} ({setNames.get(c.slug)?.length ?? 0})
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            label={t.filterSeries}
            active={series !== "all"}
            value={series}
            onChange={(value) => setSeries(value as Series | "all")}
          >
            <option value="all">{t.allSeries}</option>
            {/* 數量為 0 的系列不顯示，避免看起來像沒做完；若網址直接帶入該系列則保留 */}
            {seriesKeys.filter((key) => (seriesCounts.get(key) ?? 0) > 0 || series === key).map((key) => (
              <option key={key} value={key}>
                {seriesText.labels[key]} ({seriesCounts.get(key) ?? 0})
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            label={t.filterInteraction}
            active={interaction !== "all"}
            value={interaction}
            onChange={(value) => setInteraction(value as Interaction | "all")}
          >
            <option value="all">{t.allInteractions}</option>
            {interactionKeys.filter((key) => (counts.get(key) ?? 0) > 0 || interaction === key).map((key) => (
              <option key={key} value={key}>
                {interactionLabels[key]} ({counts.get(key) ?? 0})
              </option>
            ))}
          </FilterSelect>

          <div role="group" aria-label={t.filterPlan} className="flex shrink-0 rounded-sm border border-line p-0.5 text-sm whitespace-nowrap">
            {(["all", "free", "pro"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={tier === value}
                onClick={() => setTier(value)}
                className={cn(
                  "rounded-sm px-3 py-1 transition-colors",
                  tier === value ? "bg-fg text-bg" : "text-subtle hover:text-fg",
                )}
              >
                {value === "all" ? t.tierAll : tierLabels[value]}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={blockSet === "saved"}
            onClick={() => setBlockSet(blockSet === "saved" ? null : "saved")}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-sm border px-3 py-2 text-sm whitespace-nowrap transition-colors sm:ml-auto",
              blockSet === "saved" ? "border-fg bg-fg text-bg" : "border-line text-subtle hover:text-fg",
            )}
          >
            <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden="true">
              <path d="M6 3.5h12v17l-6-4.25-6 4.25z" />
            </svg>
            {t.saved}
            <span className="text-xs tabular-nums opacity-70">{setNames.get("saved")?.length ?? 0}</span>
          </button>
          </div>
        </div>
        {/* 用途攤成一排標籤（2026-12-25）：訪客想的是「我要按鈕、我要結帳頁」，所以攤開的是用途，互動方式收進上面的下拉。
            分類跟區塊頁左側清單同一套；只有一排，放不下就橫向捲；數量 0 的不顯示 */}
        <div role="group" aria-label={t.filterGroup} className="flex min-w-0 gap-1.5 overflow-x-auto [scrollbar-width:none] max-sm:-mx-4 max-sm:px-4 [&::-webkit-scrollbar]:hidden">
          {(["all", ...(Object.keys(groupLabels) as BlockGroup[])] as const)
            .filter((key) => key === "all" || (groupCounts.get(key) ?? 0) > 0 || group === key)
            .map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={group === key}
                onClick={() => setGroup(key)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-[13px] whitespace-nowrap transition-colors",
                  group === key ? "border-fg bg-fg font-medium text-bg" : "border-line text-subtle hover:border-fg/30 hover:text-fg",
                )}
              >
                {key === "all" ? t.allGroups : groupLabels[key]}
                {key !== "all" && <span className="ml-1.5 text-xs tabular-nums opacity-60">{groupCounts.get(key) ?? 0}</span>}
              </button>
            ))}
        </div>
        {series !== "all" && <p className="text-sm text-pretty text-subtle">{seriesText.descriptions[series]}</p>}
      </div>

      <div className="mb-4 flex items-center gap-3 text-sm text-subtle">
        <p aria-live="polite">
          {series === "motion"
            ? format(t.styles, { n: visible.length })
            : visible.length === 1
              ? t.countOne
              : format(t.count, { n: visible.length })}
        </p>
        {filtered && (
          <button type="button" onClick={reset} className="underline-offset-4 hover:text-fg hover:underline">
            {t.clearFilters}
          </button>
        )}
      </div>

      {/* 手機一欄排兩百張卡很長（卡片是靜態圖加影片，效果庫單一樣式是 iframe）：先顯示前 24 張，按了才全部展開。sm 以上不受影響 */}
      <ul className={cn("grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3", !showAll && "max-sm:[&>li:nth-child(n+25)]:hidden")}>
        {main.map((item, i) => renderCard(main, item, i))}
      </ul>
      {basics.length > 0 && (
        // 手機上主型錄先只顯示 24 張，基礎件區也等按了「全部顯示」才出現
        <section aria-labelledby="catalog-basics" className={cn(main.length > 0 && "mt-16 border-t border-line pt-10", !showAll && main.length >= 24 && "max-sm:hidden")}>
          <h2 id="catalog-basics" className="text-lg font-semibold tracking-tight">
            {t.basicsTitle}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-subtle">{t.basicsBody}</p>
          <ul className="mt-6 grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">{basics.map((item, i) => renderCard(basics, item, i))}</ul>
        </section>
      )}
      {!showAll && visible.length > 24 && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-8 flex h-11 w-full items-center justify-center rounded-lg text-[15px] font-medium btn-secondary sm:hidden"
        >
          {format(t.showAll, { n: visible.length })}
        </button>
      )}

      {visible.length === 0 && (
        <div className="rounded-lg border border-dashed border-line p-10 text-center text-sm text-subtle">
          <p>{blockSet === "saved" && setBlocks.length === 0 ? t.savedEmpty : t.empty}</p>
          <button
            type="button"
            onClick={reset}
            className="mt-4 rounded-sm border border-line px-4 py-1.5 text-fg transition-colors hover:border-fg"
          >
            {t.clearFilters}
          </button>
        </div>
      )}
    </section>
  );
}

function SetPanel({
  title,
  intro,
  blocks,
  heading,
  proLabel,
  t,
  onClearSaved,
}: {
  title: string;
  intro: string;
  blocks: SetBlock[];
  /** 英文的頁面名稱，寫進 prompt 第一句；收藏沒有 */
  heading?: string;
  proLabel: string;
  t: Messages["catalog"];
  onClearSaved?: () => void;
}) {
  const { free, pro } = setInstallCommands(blocks);
  const install = [free, pro].filter(Boolean).join("\n");
  const proCount = blocks.filter((b) => b.tier === "pro").length;
  const copyLabels = { copy: t.copyInstall, copied: t.copied };
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 rounded-lg border border-line bg-card p-5">
      <div className="min-w-0 max-w-xl">
        <h3 className="font-medium tracking-tight">{title}</h3>
        <p className="mt-1 text-sm text-pretty text-subtle">{intro}</p>
        {proCount > 0 && (
          <p className="mt-2 text-xs text-subtle">
            {format(t.setProNote, { n: proCount, pro: proLabel })}
          </p>
        )}
      </div>
      {blocks.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {onClearSaved && (
            <button type="button" onClick={onClearSaved} className="px-2 py-1.5 text-sm text-subtle underline-offset-4 hover:text-fg hover:underline">
              {t.clearSaved}
            </button>
          )}
          <CopyButton value={install} labels={copyLabels} className="px-3 py-1.5 text-sm" />
          <CopyButton
            value={setAgentPrompt(blocks, heading)}
            labels={{ copy: t.copyPrompt, copied: t.copied }}
            className="border-fg bg-fg px-3 py-1.5 text-sm text-bg hover:text-bg hover:opacity-90"
          />
        </div>
      )}
    </div>
  );
}

function FilterSelect({
  label,
  active,
  value,
  onChange,
  children,
}: {
  label: string;
  /** 選了預設以外的值：邊框與文字轉成墨色，一眼看得出哪個篩選開著 */
  active: boolean;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="relative shrink-0">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "max-w-44 cursor-pointer appearance-none truncate rounded-sm border bg-card py-2 pr-8 pl-3 text-sm outline-none transition-colors focus-visible:border-fg",
          active ? "border-fg text-fg" : "border-line text-subtle hover:text-fg",
        )}
      >
        {children}
      </select>
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-subtle"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  );
}

/**
 * 型錄牆的品牌色示範：支援專色的卡片預設是網站的鈷藍，每三張有一張換成其他示範品牌色，依序輪流。
 * 固定分配不隨機，篩選後也照可見順序重排。說明見 reports/網站灰階單調診斷-2026-11-08.md。
 */
const ROTATE_DEMO_SPOTS: boolean = false;

function spotFor(items: CatalogItem[], index: number): SpotKey | undefined {
  // 2026-11-22 起型錄整面都是網站的鈷藍，不再輪流換示範色（大雜燴，見 reports/色系統一深度分析-2026-11-22.md）。示範色留在區塊頁工具列，要自己點
  if (ROTATE_DEMO_SPOTS === false || !items[index].spot) return undefined;
  const k = items.slice(0, index).filter((item) => item.spot).length;
  if (k % 3 !== 1) return undefined;
  const colors = spotKeys.filter((key) => key !== "ink" && key !== "cobalt");
  return colors[Math.floor(k / 3) % colors.length];
}
