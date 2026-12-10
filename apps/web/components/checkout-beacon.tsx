"use client";

import { useEffect } from "react";

import { sendTrack, type CheckoutStep } from "@/lib/track-client";

/** 進頁後這麼多毫秒內沒碰任何欄位就離開，算「看一眼就走」。 */
const BOUNCE_MS = 10_000;

/**
 * 結帳頁的分步計數（/admin/funnel）。掛在 checkout/[plan]/layout.tsx，用事件委派看頁面上的動作，
 * 不改結帳表單本身：看到頁面、已登入帶入 email、點 email 欄、按 Google、點優惠碼欄、按付款、看一眼就走。
 * 每一步每次進頁只送一次，不送 email 或任何輸入內容。
 */
export function CheckoutBeacon({ plan }: { plan: string }) {
  useEffect(() => {
    const sent = new Set<CheckoutStep>();
    const start = Date.now();
    const send = (step: CheckoutStep) => {
      if (sent.has(step)) return;
      sent.add(step);
      sendTrack({ event: "checkout", step, plan });
    };
    const touched = () => [...sent].some((s) => s !== "view" && s !== "signed");

    send("view");
    // 已登入時 email 收成隱藏欄位
    if (document.querySelector('form input[type="hidden"][name="email"]')) send("signed");

    const onFocus = (e: FocusEvent) => {
      const el = e.target;
      if (!(el instanceof HTMLInputElement)) return;
      if (el.name === "email" || el.type === "email") send("email");
      else if (!el.name && el.type === "text") send("coupon");
    };
    const onSubmit = (e: Event) => {
      if (e.target instanceof HTMLFormElement && e.target.querySelector('[name="email"]')) send("submit");
    };
    // Google 按鈕是 accounts.google.com 的 iframe：點下去時焦點移進 iframe，主視窗會 blur
    const onBlur = () => {
      setTimeout(() => {
        const active = document.activeElement;
        if (active instanceof HTMLIFrameElement && /accounts\.google\.com/.test(active.src)) send("google");
      }, 0);
    };
    const onLeave = () => {
      if (!touched() && Date.now() - start < BOUNCE_MS) send("bounce");
    };

    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("blur", onBlur);
    window.addEventListener("pagehide", onLeave);
    return () => {
      // 站內換頁（回到定價）也算離開
      onLeave();
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [plan]);
  return null;
}
