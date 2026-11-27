"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";

import { EASE_SITE } from "@/lib/motion";

import "./pricing.css";

/**
 * 結帳頁左欄的授權卡：一張珠光的實體卡，代表付款後拿到的東西。
 * 跟著游標微微傾斜（彈簧只用在跟著游標的東西上，SITE-MOTION 第 1 節），反光跟著移動；觸控與 reduced motion 不傾斜。
 * 卡上的授權碼是遮起來的示意，不是真的碼。
 */
export function LicenseCard({ plan }: { plan: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.3);
  const spring = { stiffness: 220, damping: 22, mass: 0.6 };
  const rx = useSpring(useTransform(py, [0, 1], [7, -7]), spring);
  const ry = useSpring(useTransform(px, [0, 1], [-9, 9]), spring);
  const sx = useTransform(px, (v) => `${v * 100}%`);
  const sy = useTransform(py, (v) => `${v * 100}%`);
  const sheen = useMotionTemplate`radial-gradient(90% 70% at ${sx} ${sy}, rgb(255 255 255 / 0.75), rgb(255 255 255 / 0) 60%)`;

  return (
    <div style={{ perspective: 900 }} className="w-full max-w-[20rem]">
      <motion.div
        ref={ref}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18, rotateX: 18 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.9, ease: EASE_SITE, delay: 0.15 }}
        style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== "mouse" || !ref.current) return;
          const r = ref.current.getBoundingClientRect();
          px.set((e.clientX - r.left) / r.width);
          py.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => {
          px.set(0.5);
          py.set(0.3);
        }}
        className="pearl-stops pearl-surface relative aspect-[1.586] overflow-hidden rounded-2xl p-5 text-[#0a0a0a] shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_18px_36px_-12px_rgb(0_0_0/0.35),inset_0_1px_0_rgb(255_255_255/0.7)]"
      >
        <motion.span aria-hidden="true" style={{ backgroundImage: sheen }} className="pointer-events-none absolute inset-0" />
        {/* 細細的同心圓紋路，像卡面壓印 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-24 size-72 rounded-full opacity-30 [background:repeating-radial-gradient(circle,transparent_0_10px,rgb(255_255_255/0.6)_10px_11px)]"
        />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="flex items-center gap-1.5 text-sm font-semibold tracking-tight">
              <SunMark />
              SunUI
            </span>
            <span className="rounded-full bg-white/55 px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase shadow-[inset_0_1px_0_rgb(255_255_255/0.8)]">
              {plan}
            </span>
          </div>
          <div>
            {/* 晶片 */}
            <span
              aria-hidden="true"
              className="mb-3 block h-7 w-9 rounded-md bg-[linear-gradient(135deg,rgb(255_255_255/0.9),rgb(0_0_0/0.12))] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]"
            />
            <p className="font-mono text-[15px] tracking-[0.14em] tabular-nums opacity-80">SUNUI-••••-••••-••••</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function SunMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4">
      <circle cx="8" cy="8" r="3" fill="currentColor" />
      <path
        d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
