"use client";

import { animate, AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { EASE_SITE } from "@/lib/motion";
import { cn } from "@/lib/utils";

import "./pricing.css";

/**
 * 價格頁與結帳頁共用的小動效（2026-11-28）。
 * 全部在 reduced motion 下只剩淡入或直接顯示最終值；常駐的東西只在畫面裡才動。
 */

/** 數字補間：值改變時從舊值滾到新值；第一次進入畫面時從 0.6 倍滾上來。保留原字串的幣別與千分位 */
export function AnimatedAmount({ value, className }: { value: string; className?: string }) {
  const match = value.match(/^([^\d]*)([\d,]+)(.*)$/);
  const target = match ? Number(match[2].replace(/,/g, "")) : NaN;
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const reduce = useReducedMotion();
  const shown = useRef<number | null>(null);
  const [n, setN] = useState(target);

  useEffect(() => {
    if (Number.isNaN(target) || !inView) return;
    const from = shown.current ?? Math.round(target * 0.6);
    if (reduce || from === target) {
      shown.current = target;
      setN(target);
      return;
    }
    const controls = animate(from, target, {
      duration: 0.9,
      ease: EASE_SITE,
      onUpdate: (v) => {
        shown.current = Math.round(v);
        setN(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [target, inView, reduce]);

  if (!match) return <span className={className}>{value}</span>;
  return (
    <span ref={ref} className={className}>
      {match[1]}
      {n.toLocaleString("en-US")}
      {match[3]}
    </span>
  );
}

/** 打勾：進入畫面時依序畫出來 */
export function DrawCheck({ delay = 0, className }: { delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <motion.path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.45, delay, ease: EASE_SITE }}
      />
    </svg>
  );
}

/** 捲進畫面時往上 12px 淡入；一列裡用 index 錯開 */
export function Reveal({
  children,
  index = 0,
  className,
  as = "div",
}: {
  children: ReactNode;
  index?: number;
  className?: string;
  as?: "div" | "section" | "li";
}) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.6, delay: index * 0.07, ease: EASE_SITE }}
      className={className}
    >
      {children}
    </Tag>
  );
}

/** 珠光邊框的外框：在畫面裡才讓邊框轉（data-live） */
export function LiveFrame({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  return (
    <div ref={ref} data-live={inView ? "true" : "false"} className={className}>
      {children}
    </div>
  );
}

/** 倒數：天、時、分、秒，每秒換一次，換的那一位往上翻 */
export function Countdown({
  to,
  labels,
  className,
}: {
  to: string;
  labels: { d: string; h: string; m: string; s: string };
  className?: string;
}) {
  const end = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  const left = Math.max(0, end - (now ?? end));
  const parts = [
    { v: Math.floor(left / 86_400_000), l: labels.d },
    { v: Math.floor(left / 3_600_000) % 24, l: labels.h },
    { v: Math.floor(left / 60_000) % 60, l: labels.m },
    { v: Math.floor(left / 1000) % 60, l: labels.s },
  ];
  return (
    <div className={cn("flex items-end gap-1.5", className)} role="timer" aria-live="off">
      {parts.map((p, i) => (
        <div key={p.l} className="flex items-end gap-1.5">
          <div className="flex flex-col items-center">
            <span className="relative grid h-11 min-w-11 place-items-center overflow-hidden rounded-md bg-muted px-1.5 text-xl font-semibold tabular-nums shadow-[inset_0_1px_2px_rgb(0_0_0/0.08)]">
              {now === null ? "--" : <Flip value={String(p.v).padStart(2, "0")} />}
            </span>
            <span className="mt-1 text-[10px] tracking-wide text-subtle uppercase">{p.l}</span>
          </div>
          {i < parts.length - 1 && <span className="mb-6 text-subtle/60">:</span>}
        </div>
      ))}
    </div>
  );
}

function Flip({ value }: { value: string }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={value}
        initial={reduce ? { opacity: 0 } : { y: "70%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={reduce ? { opacity: 0 } : { y: "-70%", opacity: 0 }}
        transition={{ duration: 0.35, ease: EASE_SITE }}
        className="block"
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
}

/** 跟著游標的一圈淡淡的光：只有明度，不帶色相 */
export function Spotlight({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el || e.pointerType !== "mouse") return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className={cn("group/spot", className)}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100 bg-[radial-gradient(260px_circle_at_var(--mx,50%)_var(--my,0px),color-mix(in_oklab,var(--fg)_6%,transparent),transparent_70%)]"
      />
      {children}
    </div>
  );
}

/** FAQ：一次只開一題，高度用動畫展開 */
export function Accordion({ items }: { items: readonly { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item, i) => {
        const isOpen = open === i;
        const id = `faq-${i}`;
        return (
          <div key={item.q}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group flex w-full items-center justify-between gap-6 py-5 text-left font-medium transition-colors hover:text-subtle focus-visible:outline-2 focus-visible:outline-fg"
              >
                {item.q}
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full bg-muted text-subtle transition-[rotate,background-color] duration-300 ease-site group-hover:bg-accent-soft",
                    isOpen && "rotate-45",
                  )}
                >
                  <svg viewBox="0 0 12 12" className="size-3" fill="none">
                    <path d="M6 2v8M2 6h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={id}
                  key="a"
                  initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.32, ease: EASE_SITE }}
                  className="overflow-hidden"
                >
                  <p className="-mt-1 pr-10 pb-5 text-sm leading-relaxed text-pretty text-subtle">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
