"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useLocalizeHref } from "@/components/locale-link";
import { format } from "@/lib/i18n";
import { readSheetOrder } from "@/lib/sheet-order";
import { cn } from "@/lib/utils";

/**
 * 區塊頁的上一個／下一個（2026-12-10，reports/左側導覽列為何普遍與SunUI是否採用深度分析-2026-12-10.md）。
 * 順序跟型錄面板同一份：型錄存過篩選後的畫面順序就照它走，否則用伺服器給的型錄預設順序。
 * 面板順序裡的效果庫單一樣式（name?style=x）在完整頁合併成一個區塊。
 * 用一般 <a> 整頁換頁：站內軟導覽到 /blocks/<name> 會被 @modal 攔成面板，這裡要的是下一個完整頁。
 */
export function BlockStepper({
  name,
  order,
  labels,
}: {
  name: string;
  order: string[];
  labels: { prev: string; next: string; position: string };
}) {
  const localize = useLocalizeHref();
  const [stored, setStored] = useState<string[] | null>(null);
  useEffect(() => setStored(readSheetOrder()), []);

  const keys = useMemo(() => {
    const names = stored ? [...new Set(stored.map((key) => key.split("?")[0]))] : null;
    return names?.includes(name) ? names : order;
  }, [stored, order, name]);
  const index = keys.indexOf(name);
  const prev = index > 0 ? keys[index - 1] : undefined;
  const next = index >= 0 && index < keys.length - 1 ? keys[index + 1] : undefined;
  const hrefOf = (key: string | undefined) => (key ? localize(`/blocks/${key}`) : undefined);

  const stepRef = useRef({ prev: hrefOf(prev), next: hrefOf(next) });
  stepRef.current = { prev: hrefOf(prev), next: hrefOf(next) };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      // 在輸入框、分頁、選項或可橫向捲動的程式碼上按方向鍵是在操作它們，不換區塊
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, pre, [contenteditable], [role=tab], [role=radio], [role=slider], [role=dialog]")) return;
      const href = event.key === "ArrowLeft" ? stepRef.current.prev : stepRef.current.next;
      if (!href) return;
      event.preventDefault();
      window.location.assign(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (index < 0) return null;

  return (
    <div className="flex shrink-0 items-center gap-1">
      <span className="mr-1 text-xs text-subtle tabular-nums">{format(labels.position, { n: index + 1, total: keys.length })}</span>
      <Step href={hrefOf(prev)} label={labels.prev}>
        <path d="m15 6-6 6 6 6" />
      </Step>
      <Step href={hrefOf(next)} label={labels.next}>
        <path d="m9 6 6 6-6 6" />
      </Step>
    </div>
  );
}

function Step({ href, label, children }: { href?: string; label: string; children: ReactNode }) {
  const icon = (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
  const box = "grid size-8 place-items-center rounded-sm border border-line text-subtle";
  if (!href) {
    return (
      <span aria-disabled="true" aria-label={label} className={cn(box, "opacity-30")}>
        {icon}
      </span>
    );
  }
  return (
    <a href={href} aria-label={label} title={label} className={cn(box, "transition-colors hover:border-fg/30 hover:bg-stage hover:text-fg")}>
      {icon}
    </a>
  );
}
