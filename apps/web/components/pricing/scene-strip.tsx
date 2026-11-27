"use client";

import { useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";

import { mediaUrl } from "@/lib/media";

/**
 * 結帳頁左欄的一條場景縮圖帶：Pro 場景的卡片圖（和首頁帶狀型錄同一批），慢慢往左捲。
 * 只在畫面裡、沒開 reduced motion 時捲；hover 時停下來。圖是靜態 jpg，不放 iframe 或影片。
 */
export function SceneStrip({ names, label }: { names: string[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  const running = inView && !reduce;
  const loop = [...names, ...names];

  return (
    <figure ref={ref} className="w-full">
      <div className="group relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
        <div
          className="flex w-max gap-3 group-hover:[animation-play-state:paused]"
          style={{
            animation: `scene-strip ${names.length * 4}s linear infinite`,
            animationPlayState: running ? undefined : "paused",
          }}
        >
          {loop.map((name, i) => (
            <img
              key={`${name}-${i}`}
              src={mediaUrl(`/cards/${name}.jpg`)}
              alt=""
              aria-hidden={i >= names.length || undefined}
              loading="lazy"
              decoding="async"
              width={160}
              height={100}
              className="h-[100px] w-40 shrink-0 rounded-lg object-cover shadow-e1"
            />
          ))}
        </div>
      </div>
      <figcaption className="mt-2.5 text-xs text-subtle">{label}</figcaption>
      <style>{`@keyframes scene-strip { to { transform: translateX(calc(-50% - 0.375rem)); } }`}</style>
    </figure>
  );
}
