"use client";

import { motion, useReducedMotion } from "framer-motion";

import { EASE_SITE } from "@/lib/motion";

/**
 * 刷卡頁的扣款時間軸：今天、下次扣款、隨時取消。
 * 進場時連接線由上往下畫出、節點依序亮起；「今天」的節點有一圈慢慢擴散的光點，表示就是現在。
 */
export function RenewTimeline({ steps }: { steps: { label: string; text: string; active: boolean }[] }) {
  const reduce = useReducedMotion();
  return (
    <ol className="relative">
      <motion.span
        aria-hidden="true"
        initial={reduce ? false : { scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.9, delay: 0.3, ease: EASE_SITE }}
        className="absolute top-3 bottom-8 left-[11px] w-px origin-top bg-[linear-gradient(var(--accent),var(--line-strong)_40%)]"
      />
      {steps.map((step, i) => (
        <motion.li
          key={i}
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.25 + i * 0.18, ease: EASE_SITE }}
          className="relative flex gap-4 pb-7 last:pb-0"
        >
          <span aria-hidden="true" className="relative mt-0.5 grid size-6 shrink-0 place-items-center">
            {step.active ? (
              <>
                <span className="absolute inset-0 animate-ping rounded-full bg-[var(--accent)] opacity-25 motion-reduce:hidden [animation-duration:2.4s]" />
                <span className="relative grid size-6 place-items-center rounded-full bg-[var(--accent)] text-[var(--sunui-spot-foreground)] shadow-[inset_0_1px_0_rgb(255_255_255/0.25)]">
                  <svg viewBox="0 0 16 16" className="size-3.5" fill="none">
                    <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </>
            ) : (
              <span className="grid size-6 place-items-center rounded-full bg-card shadow-e1">
                <span className="size-1.5 rounded-full bg-subtle/60" />
              </span>
            )}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium tabular-nums">{step.label}</p>
            <p className="mt-0.5 text-sm text-pretty text-subtle tabular-nums">{step.text}</p>
          </div>
        </motion.li>
      ))}
    </ol>
  );
}
