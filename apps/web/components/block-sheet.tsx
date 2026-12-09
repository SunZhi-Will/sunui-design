"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "@/components/locale-link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { CopyButton } from "@/components/copy-button";
import { previewUrl } from "@/lib/demo-locale";
import { format, type Locale } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import type { Messages } from "@/lib/messages";
import { DURATION, EASE_SITE } from "@/lib/motion";
import { readSheetOrder, sheetKey } from "@/lib/sheet-order";
import { sendTrack } from "@/lib/track-client";
import { cn } from "@/lib/utils";
import { useLocalizeHref } from "@/components/locale-link";

export type BlockSheetItem = {
  name: string;
  /** 從效果庫的單一樣式卡片展開時帶著它，面板只跑這一種 */
  variant?: string;
  title: string;
  description: string;
  tier: "free" | "pro";
  install: string | null;
  /** 網站目前的語言，帶進預覽 iframe 的網址（預覽頁是靜態檔，自己讀不到 cookie） */
  locale: Locale;
  /** 側欄的平台切換：React 以外是移植指南 */
  ports: SheetPort[];
  /** 側欄底部的相似區塊 */
  related: { name: string; title: string; tier: "free" | "pro"; poster: boolean }[];
};

type Level = "verified" | "untested" | "manual" | "web-only";

export type SheetPort = {
  id: string;
  label: string;
  level: Level;
  body: string;
  /** 免費：移植指南網址，選到才抓 */
  url?: string;
  /** Pro：帶授權碼的取得指令 */
  command?: string;
};

export type SheetGetLabels = {
  platform: string;
  copied: string;
  copyCommand: string;
  portCopy: string;
  portLoading: string;
  portRetry: string;
  portLevels: Record<Level, string>;
  portLevelNotes: Record<Level, string>;
  similar: string;
  pro: string;
};


// 和區塊頁 PreviewFrame 同一組尺寸：面板裡也能直接看平板、手機寬，不必先跳到區塊頁
const viewports = [
  { key: "desktop", width: "100%", icon: "M3 5h18v11H3zM8 20h8M12 16v4" },
  { key: "tablet", width: "768px", icon: "M6 3h12v18H6zM11 18h2" },
  { key: "mobile", width: "375px", icon: "M8 3h8v18H8zM11.5 18h1" },
] as const;
type Viewport = (typeof viewports)[number]["key"];

// 主要動作（複製）：墨色按鈕，淺色黑底白字、深色反過來（同區塊頁 AgentPrompt）
const primary = "bg-fg px-4 py-2.5 text-sm text-bg shadow-btn hover:bg-fg hover:text-bg hover:opacity-90";

/**
 * 從型錄點卡片時打開這個面板，網址同時變成 /blocks/<name>。
 * 面板只做淡入加小位移（SITE-MOTION.md）：以前用 layoutId 從卡片放大，會把 iframe 一起縮放拉伸，看起來卡。
 * 直接打開或重新整理該網址時不會經過這裡，而是完整的 block 頁，方便分享。
 * 2026-12-10（參考 Kites Motion）：左右箭頭與鍵盤 ← → 換上一個、下一個，不必回型錄；
 * 寬螢幕右側多一條側欄：說明、React 或其他平台的取得方式、相似區塊。中間仍是可操作的實際元件。
 */
export function BlockSheet({
  item,
  labels,
  viewportLabels,
  getLabels,
  order,
}: {
  item: BlockSheetItem;
  labels: Messages["sheet"];
  viewportLabels: Messages["preview"];
  getLabels: SheetGetLabels;
  /** 型錄「全部」的預設順序（區塊名稱），型錄頁存過篩選後的順序時以那份為準 */
  order: string[];
}) {
  const router = useRouter();
  const localize = useLocalizeHref();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [run, setRun] = useState(0);
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const width = viewports.find((v) => v.key === viewport)!.width;
  const panelRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef(false);
  const current = sheetKey(item.name, item.variant);

  // 換區塊時 iframe 換網址，先藏起來等它載完，避免閃出上一個的畫面
  useEffect(() => {
    setLoaded(false);
  }, [current]);

  // 左右切換的順序：型錄存的畫面順序裡有目前這張就用它，否則用預設順序
  const [stored, setStored] = useState<string[] | null>(null);
  useEffect(() => setStored(readSheetOrder()), []);
  const keys = useMemo(() => (stored?.includes(current) ? stored : order.includes(item.name) ? order : []), [stored, order, current, item.name]);
  const index = keys.indexOf(stored?.includes(current) ? current : item.name);
  const prevKey = index > 0 ? keys[index - 1] : undefined;
  const nextKey = index >= 0 && index < keys.length - 1 ? keys[index + 1] : undefined;
  // replace 不疊歷史：關閉時退一步就回到型錄
  const go = (key: string | undefined) => key && router.replace(localize(`/blocks/${key}`), { scroll: false });
  const goRef = useRef(go);
  goRef.current = go;
  const stepRef = useRef({ prevKey, nextKey });
  stepRef.current = { prevKey, nextKey };

  // 關閉：先播退場動畫再回上一頁；分頁在背景時動畫不會跑，所以加一個保險計時器
  const leave = () => {
    if (leftRef.current) return;
    leftRef.current = true;
    const sheetPath = window.location.pathname;
    // 連點展開可能疊出兩筆同樣的 /blocks/<name>，退一步網址沒變就再退；
    // 沒有上一頁可退（例如歷史被換掉）時改回首頁，面板才會真的卸下
    const back = (tries: number) => {
      router.back();
      window.setTimeout(() => {
        if (window.location.pathname !== sheetPath) return;
        if (tries > 1) back(tries - 1);
        else router.replace(localize("/"), { scroll: false });
      }, 400);
    };
    back(3);
  };
  const close = () => {
    setOpen(false);
    window.setTimeout(leave, 400);
  };

  const closeRef = useRef(close);
  closeRef.current = close;

  // 型錄裡打開預覽面板算一次（/admin/blocks 的「面板」欄）；ref 擋掉開發模式 StrictMode 的第二次執行
  const trackedRef = useRef<string | null>(null);
  useEffect(() => {
    if (trackedRef.current === item.name) return;
    trackedRef.current = item.name;
    sendTrack({ event: "block", action: "sheet", block: item.name });
  }, [item.name]);

  // 鎖捲動只跟著面板開著：一關就還原，不等路由切換才卸下元件
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") return closeRef.current();
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      // 在輸入框或分頁切換鈕上按方向鍵是在操作它們，不換區塊
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable], [role=tab], [role=radio]")) return;
      event.preventDefault();
      goRef.current(event.key === "ArrowLeft" ? stepRef.current.prevKey : stepRef.current.nextKey);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <AnimatePresence onExitComplete={leave}>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <motion.div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : DURATION.base, ease: EASE_SITE }}
            onClick={close}
          />
          {/* 面板兩側的大箭頭：只在旁邊放得下時出現，窄一點改用標題列的小箭頭 */}
          <StepButton side="left" label={labels.prev} disabled={!prevKey} onClick={() => go(prevKey)} />
          <StepButton side="right" label={labels.next} disabled={!nextKey} onClick={() => go(nextKey)} />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="block-sheet-title"
            tabIndex={-1}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DURATION.panelIn, ease: EASE_SITE } }}
            exit={reduce ? { opacity: 0, transition: { duration: DURATION.panelOut } } : { opacity: 0, y: 8, transition: { duration: DURATION.panelOut, ease: "easeIn" } }}
            className="relative flex h-full max-h-[860px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-card shadow-e3 outline-none lg:max-w-[1240px]"
          >
            <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
              <div className="min-w-0 flex-1">
                <h2 id="block-sheet-title" className="flex items-center gap-2 font-medium tracking-tight">
                  <span className="truncate">{item.title}</span>
                  {item.tier === "pro" && (
                    <span className="rounded-md bg-fg px-2 py-0.5 text-[11px] font-medium text-bg shadow-btn">Pro</span>
                  )}
                </h2>
              </div>
              {index >= 0 && (
                <div className="flex items-center min-[1360px]:hidden">
                  <IconButton label={labels.prev} onClick={() => go(prevKey)} disabled={!prevKey}>
                    <path d="m15 6-6 6 6 6" />
                  </IconButton>
                  <IconButton label={labels.next} onClick={() => go(nextKey)} disabled={!nextKey}>
                    <path d="m9 6 6 6-6 6" />
                  </IconButton>
                </div>
              )}
              {/* 面板夠寬時才有意義：sm 以下整個面板就是手機寬，不顯示 */}
              <div role="radiogroup" aria-label={viewportLabels.viewport} className="hidden rounded-md bg-muted p-0.5 sm:flex">
                {viewports.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    role="radio"
                    aria-checked={viewport === v.key}
                    aria-label={viewportLabels[v.key]}
                    title={`${viewportLabels[v.key]}${v.key === "desktop" ? "" : ` · ${v.width}`}`}
                    onClick={() => setViewport(v.key)}
                    className={cn(
                      "grid h-7 w-8 place-items-center rounded-[4px] transition-[color,background-color,box-shadow] outline-none focus-visible:ring-2 focus-visible:ring-fg",
                      viewport === v.key ? "bg-card text-fg shadow-e1" : "text-subtle hover:text-fg",
                    )}
                  >
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={v.icon} />
                    </svg>
                  </button>
                ))}
              </div>
              <IconButton label={labels.replay} onClick={() => { setLoaded(false); setRun((n) => n + 1); }}>
                <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
              </IconButton>
              <CopyLink label={labels.copyLink} />
              {/* 用一般連結強制整頁載入，才會離開彈窗、進到完整的 block 頁 */}
              <a
                href={`/blocks/${item.name}`}
                className="hidden rounded-sm px-3 py-1.5 text-sm text-subtle transition-colors hover:bg-stage hover:text-fg sm:inline-block"
              >
                {labels.docs}
              </a>
              <IconButton label={labels.close} onClick={close}>
                <path d="M6 6l12 12M18 6 6 18" />
              </IconButton>
            </header>

            <div className="flex min-h-0 flex-1">
            <div className={cn("relative flex min-h-0 min-w-0 flex-1 justify-center", viewport !== "desktop" && "stage-surround")}>
              <iframe
                key={`${current}-${run}`}
                src={previewUrl(
                  item.variant
                    ? `/preview/${item.name}/v/${encodeURIComponent(item.variant)}/sheet`
                    : `/preview/${item.name}/sheet`,
                  item.locale,
                )}
                title={format(labels.frameTitle, { title: item.title })}
                onLoad={() => setLoaded(true)}
                className={cn("h-full border-0 transition-[opacity,width] duration-300", viewport !== "desktop" && "device-frame")}
                style={{ opacity: loaded ? 1 : 0, width, maxWidth: "100%" }}
              />
            </div>
            <SheetAside
              key={current}
              item={item}
              labels={labels}
              t={getLabels}
              position={index >= 0 ? format(labels.position, { n: index + 1, total: keys.length }) : null}
            />
            </div>

            {/* 寬螢幕改由側欄負責說明與安裝 */}
            <footer className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:px-5 lg:hidden">
              <p className="line-clamp-2 min-w-0 flex-1 text-sm text-pretty text-subtle">{item.description}</p>
              {/* 窄螢幕的頂部列放不下說明連結，改放這裡，手機才有路到程式碼與用法 */}
              <a
                href={`/blocks/${item.name}`}
                className="text-sm font-medium text-fg underline underline-offset-4 sm:hidden"
              >
                {labels.docs}
              </a>
              {item.install ? (
                <div className="flex min-w-0 items-center gap-2 rounded-lg bg-bg py-1.5 pr-1.5 pl-3 shadow-e1 sm:max-w-md">
                  <code className="min-w-0 flex-1 overflow-x-auto font-mono text-xs whitespace-nowrap">{item.install}</code>
                  <CopyButton value={item.install} track={{ block: item.name, action: "copy" }} />
                </div>
              ) : (
                <Link
                  href="/pricing"
                  className="shrink-0 rounded-md px-4 py-2 text-sm font-medium btn-primary"
                >
                  {labels.getPro}
                </Link>
              )}
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-8 shrink-0 place-items-center rounded-sm text-subtle transition-colors hover:bg-stage hover:text-fg disabled:pointer-events-none disabled:opacity-30"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

// 複製目前網址，分享出去的人會直接看到完整的 block 頁
function CopyLink({ label }: { label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          // 剪貼簿被瀏覽器拒絕時不顯示勾勾，使用者仍可從網址列複製
        }
      }}
      className="grid size-8 shrink-0 place-items-center rounded-sm text-subtle transition-colors hover:bg-stage hover:text-fg"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {copied ? <path d="m5 12 4.5 4.5L19 7" /> : <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />}
      </svg>
    </button>
  );
}

// 面板外側的大箭頭（只在 1360px 以上，面板旁邊放得下時）
function StepButton({ side, label, disabled, onClick }: { side: "left" | "right"; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-fg shadow-e2 backdrop-blur transition-[opacity,scale] hover:scale-105 active:scale-95 disabled:pointer-events-none disabled:opacity-0 min-[1360px]:grid",
        side === "left" ? "left-4" : "right-4",
      )}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={side === "left" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
      </svg>
    </button>
  );
}

/**
 * 寬螢幕（lg 以上）的右側欄：說明、相似區塊，底部固定「取得」：React 是安裝指令，
 * 其他平台是移植指南（免費選到才抓，每份 20 KB 以上；Pro 給帶授權碼的取得指令）。
 */
function SheetAside({
  item,
  labels,
  t,
  position,
}: {
  item: BlockSheetItem;
  labels: Messages["sheet"];
  t: SheetGetLabels;
  position: string | null;
}) {
  const [tab, setTab] = useState("react");
  const [guides, setGuides] = useState<Record<string, string | "loading" | "failed">>({});
  const requested = useRef(new Set<string>());
  const port = item.ports.find((p) => p.id === tab);
  const guide = port ? guides[port.id] : undefined;

  function load(target: SheetPort) {
    if (!target.url) return;
    requested.current.add(target.id);
    setGuides((g) => ({ ...g, [target.id]: "loading" }));
    fetch(target.url)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(String(res.status)))))
      .then((text) => setGuides((g) => ({ ...g, [target.id]: text })))
      .catch(() => setGuides((g) => ({ ...g, [target.id]: "failed" })));
  }

  function select(id: string) {
    setTab(id);
    const target = item.ports.find((p) => p.id === id);
    if (target && !requested.current.has(id)) load(target);
  }

  return (
    <aside className="hidden w-[340px] shrink-0 flex-col border-l border-line lg:flex">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {position && <p className="text-xs text-subtle tabular-nums">{position}</p>}
        <p className={cn("text-sm leading-relaxed text-pretty text-subtle", position && "mt-2")}>{item.description}</p>

        {item.related.length > 0 && (
          <section className="mt-7">
            <h3 className="text-[13px] font-semibold">{t.similar}</h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4">
              {item.related.map((other) => (
                <li key={other.name}>
                  <Link href={`/blocks/${other.name}`} replace scroll={false} className="group block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-accent">
                    <span className="relative block aspect-[16/10] overflow-hidden rounded-md bg-stage shadow-e1">
                      {/* 沒有截圖的區塊（部分 Pro 與新上架的）放名稱，不留灰底空框 */}
                      {!other.poster && (
                        <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_30%_20%,var(--accent-soft),transparent_70%)] px-3 text-center text-[11px] leading-snug font-medium text-fg/70">
                          {other.title}
                        </span>
                      )}
                      {other.poster && (
                        <>
                          <Image src={mediaUrl(`/og/blocks-light/${other.name}.jpg`)} alt="" fill sizes="150px" className="object-cover transition-transform duration-500 ease-site group-hover:scale-[1.04] dark:hidden" />
                          <Image src={mediaUrl(`/og/blocks/${other.name}.jpg`)} alt="" fill sizes="150px" className="hidden object-cover transition-transform duration-500 ease-site group-hover:scale-[1.04] dark:block" />
                        </>
                      )}
                      {other.tier === "pro" && (
                        <span className="absolute top-1.5 left-1.5 rounded-[4px] bg-fg px-1.5 py-px text-[10px] font-medium text-bg shadow-btn">{t.pro}</span>
                      )}
                    </span>
                    <span className="mt-1.5 block truncate text-xs text-subtle transition-colors group-hover:text-fg">{other.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="border-t border-line px-5 py-4">
        <p className="text-[13px] font-semibold">{labels.get}</p>
        <div role="tablist" aria-label={t.platform} className="mt-2.5 flex flex-wrap gap-1.5">
          {[{ id: "react", label: "React" }, ...item.ports].map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={tab === p.id}
              onClick={() => select(p.id)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs whitespace-nowrap transition-colors",
                tab === p.id ? "border-fg bg-fg font-medium text-bg" : "border-line text-subtle hover:border-fg/30 hover:text-fg",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="mt-3.5">
          {!port ? (
            item.install ? (
              <>
                <code className="block overflow-x-auto rounded-md bg-stage px-3 py-2 font-mono text-[11px] whitespace-nowrap text-subtle">{item.install}</code>
                <CopyButton
                  value={item.install}
                  labels={{ copy: labels.installCopy, copied: t.copied }}
                  track={{ block: item.name, action: "copy" }}
                  className={cn("mt-2.5 w-full", primary)}
                />
              </>
            ) : (
              <>
                <p className="text-[13px] text-pretty text-subtle">{labels.proNote}</p>
                <Link href="/pricing" className={cn("mt-2.5 block rounded-[5px] text-center font-medium", primary)}>
                  {labels.getPro}
                </Link>
              </>
            )
          ) : (
            <>
              <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs text-pretty text-subtle">
                <span
                  className={cn(
                    "rounded-sm border px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase",
                    port.level === "verified" ? "border-fg/25 text-fg" : "border-line",
                  )}
                >
                  {t.portLevels[port.level]}
                </span>
                <span>{t.portLevelNotes[port.level]}</span>
              </p>
              {port.url &&
                (typeof guide === "string" && guide !== "loading" && guide !== "failed" ? (
                  <CopyButton value={guide} labels={{ copy: t.portCopy, copied: t.copied }} track={{ block: item.name, action: "port" }} className={cn("mt-2.5 w-full", primary)} />
                ) : guide === "failed" ? (
                  <button type="button" onClick={() => load(port)} className={cn("mt-2.5 w-full rounded-[5px] font-medium", primary)}>
                    {t.portRetry}
                  </button>
                ) : (
                  <p aria-live="polite" className="mt-2.5 py-2.5 text-center text-sm text-subtle">
                    {t.portLoading}
                  </p>
                ))}
              {port.command && (
                <>
                  <p className="mt-2 text-xs text-pretty text-subtle">{port.body}</p>
                  <div className="mt-2 flex items-center gap-2 rounded-md bg-stage py-1 pr-1 pl-3">
                    <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[11px] whitespace-nowrap">{port.command}</code>
                    <CopyButton value={port.command} labels={{ copy: t.copyCommand, copied: t.copied }} track={{ block: item.name, action: "port" }} />
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
