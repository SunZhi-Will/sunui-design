"use client";

import { useState } from "react";

import { sendTrack } from "@/lib/track-client";
import { cn } from "@/lib/utils";

export function CopyButton({
  value,
  className,
  labels = { copy: "Copy", copied: "Copied" },
  track,
}: {
  value: string;
  className?: string;
  labels?: { copy: string; copied: string };
  /** 複製時回報給 /admin/blocks：哪個 block、複製的是什麼。 */
  track?: { block: string; action: "copy" | "prompt" | "port" | "builder" };
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    // 先記點擊：剪貼簿被瀏覽器擋下時，想複製的意圖一樣算數
    if (track) sendTrack({ event: "block", ...track });
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return; // 瀏覽器不給寫剪貼簿（頁面沒有焦點或權限被擋）：不顯示「已複製」
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "shrink-0 rounded-[5px] whitespace-nowrap bg-card px-2.5 py-1 text-xs font-medium text-subtle shadow-e1 transition-[color,background-color,scale] hover:bg-surface-hover hover:text-fg active:scale-[0.97]",
        className,
      )}
    >
      {copied ? labels.copied : labels.copy}
    </button>
  );
}
