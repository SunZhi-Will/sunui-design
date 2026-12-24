"use client";

import Image from "next/image";
import Link from "@/components/locale-link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { CardVideo } from "@/components/card-video";
import { LivePreview } from "@/components/live-preview";
import cardsMedia from "@/content/cards-media.json";
import { format, type Locale } from "@/lib/i18n";
import type { Tier } from "@/lib/registry";
import { useSaved } from "@/lib/saved";
import { freeInstallCommand } from "@/lib/site";
import { sendTrack } from "@/lib/track-client";
import type { SpotKey } from "@/lib/spot";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";
import { useLocalizeHref } from "@/components/locale-link";

/** save 有給才顯示書籤，例如「收藏 {title}」；copy 有給，免費卡片多一顆複製安裝指令 */
export type BlockCardLabels = { livePreview: string; expand: string; pro: string; free?: string; save?: string; copy?: string };

const media = cardsMedia as Record<string, { av1?: boolean }>;

/**
 * 型錄卡片：/blocks 型錄與區塊頁的相似區塊共用。
 * 錄好預覽影片的（content/cards-media.json 有，scripts/record-cards.mjs --catalog 錄的）放靜態圖加影片，點整張卡展開成面板，
 * 和首頁的卡片一樣（2026-11-22 起）；效果庫拆開的單一樣式沒有影片，仍是即時跑的 iframe，可以直接操作。
 */
export function BlockCard({
  name,
  variant,
  preview,
  spot,
  poster,
  title,
  note,
  group,
  tier,
  locale,
  labels,
  className,
  priority = false,
}: {
  name: string;
  /** 效果庫拆開後的單一樣式：卡片只跑這一種，展開時面板也帶著它 */
  variant?: string;
  /** 只換預覽、不換連結：收合的效果庫卡片跑代表樣式，點開仍是整個庫 */
  preview?: string;
  /** 卡片預覽套用的示範品牌色，省略時是出廠墨色 */
  spot?: SpotKey;
  /** 有分享圖時，iframe 載入前先顯示 /og/blocks/<name>.jpg */
  poster?: boolean;
  title: string;
  /** 標題旁的小字，例如效果庫收合時的樣式數 */
  note?: string;
  /** 用途分類的名稱，標題下面一行「用途 · 免費」，不點進去也知道是什麼、要不要錢 */
  group?: string;
  tier: Tier;
  locale: Locale;
  labels: BlockCardLabels;
  /** 加在最外層 <li> 上，例如依欄數隱藏多出來的卡 */
  className?: string;
  /** 型錄最前面幾張：靜態圖不延遲載入、優先下載（它是手機上的最大內容繪製元素） */
  priority?: boolean;
}) {
  const router = useRouter();
  const localize = useLocalizeHref();
  const path = `/blocks/${name}`;
  const href = variant ? `${path}?style=${encodeURIComponent(variant)}` : path;
  const video = variant ? undefined : media[name];

  return (
    <li className={cn("group", className)}>
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-card shadow-e1 transition-shadow duration-200 group-hover:shadow-e2">
        {video ? (
          // 影片只是畫面，鍵盤使用者用下面標題的連結：這裡不重複進 tab 順序
          <Link href={href} aria-hidden="true" tabIndex={-1} className="absolute inset-0 block">
            <Image
              src={mediaUrl(`/cards/${name}.jpg`)}
              alt=""
              fill
              sizes="(min-width: 1024px) 370px, (min-width: 640px) 50vw, 100vw"
              priority={priority}
              fetchPriority={priority ? "high" : undefined}
              className="object-cover transition-transform duration-700 ease-site group-hover:scale-[1.04] motion-reduce:transition-none"
            />
            <CardVideo name={name} av1={video.av1} className="group-hover:scale-[1.04]" />
          </Link>
        ) : (
          <LivePreview
            name={name}
            variant={variant ?? preview}
            spot={spot}
            poster={poster ? mediaUrl(`/og/blocks/${name}.jpg`) : undefined}
            title={format(labels.livePreview, { title })}
            locale={locale}
            onExpand={() => router.push(localize(href))}
          />
        )}
        {tier === "pro" && (
          <span className="pointer-events-none absolute top-3 left-3 rounded-md bg-fg px-2 py-0.5 text-[11px] font-medium text-bg shadow-btn">
            {labels.pro}
          </span>
        )}
        <Link
          href={href}
         
          aria-hidden="true"
          tabIndex={-1}
          title={labels.expand}
          className="absolute top-3 right-3 grid size-8 place-items-center rounded-md bg-fg/90 text-bg opacity-0 shadow-btn transition-opacity group-hover:opacity-100 [@media(hover:none)]:opacity-100"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
            <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
          </svg>
        </Link>
      </div>
      <div className="mt-3 flex items-start justify-between gap-2 px-1">
        <div className="min-w-0">
        <h3 className="text-sm font-medium tracking-tight">
          <Link
            href={href}
           
            className="rounded-sm text-subtle transition-colors outline-none group-hover:text-fg hover:text-fg focus-visible:text-fg focus-visible:ring-2 focus-visible:ring-accent"
          >
            {title}
          </Link>
          {note && <span className="ml-2 text-xs font-normal text-subtle">{note}</span>}
        </h3>
        {group && (
          <p className="mt-0.5 text-[13px] text-subtle">
            {group} · {tier === "pro" ? labels.pro : labels.free}
          </p>
        )}
        </div>
        <div className="flex shrink-0 items-center">
          {/* 不點進去也能複製（2026-12-10，參考 Kites Motion）。效果庫的單一樣式裝的也是整個庫 */}
          {labels.copy && tier === "free" && <CopyInstall name={name} title={title} label={labels.copy} />}
          {labels.save && <SaveButton name={name} title={title} label={labels.save} />}
        </div>
      </div>
    </li>
  );
}

/** 書籤：存在這個瀏覽器，不需要帳號。效果庫的單一樣式也存整個庫的名稱。 */
function SaveButton({ name, title, label }: { name: string; title: string; label: string }) {
  const { saved, toggle } = useSaved();
  const on = saved.includes(name);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={format(label, { title })}
      title={format(label, { title })}
      onClick={() => toggle(name)}
      className={cn(
        "-mt-1 -mr-1 grid size-7 shrink-0 place-items-center rounded-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent",
        on ? "text-fg" : "text-subtle/60 hover:text-fg",
      )}
    >
      <svg viewBox="0 0 24 24" className="size-4" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 3.5h12v17l-6-4.25-6 4.25z" />
      </svg>
    </button>
  );
}

/** 卡片上的複製安裝指令：複製後兩秒內顯示勾勾。剪貼簿被擋時不顯示，但點擊照樣記一次（同 CopyButton） */
function CopyInstall({ name, title, label }: { name: string; title: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={format(label, { title })}
      title={format(label, { title })}
      onClick={async () => {
        sendTrack({ event: "block", block: name, action: "copy" });
        try {
          await navigator.clipboard.writeText(freeInstallCommand(name));
        } catch {
          return;
        }
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }}
      className="-mt-1 grid size-7 shrink-0 place-items-center rounded-sm text-subtle/60 transition-colors outline-none hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {copied ? <path d="m5 12 4.5 4.5L19 7" /> : <><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></>}
      </svg>
    </button>
  );
}
