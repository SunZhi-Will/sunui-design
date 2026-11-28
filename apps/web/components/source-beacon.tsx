"use client";

import { useEffect } from "react";

import {
  CAMPAIGN_PATTERN,
  detectSource,
  formatSourceCookie,
  landingOf,
  parseSourceCookie,
  SOURCE_COOKIE,
  SOURCE_COOKIE_DAYS,
} from "@/lib/attribution";

const SESSION_KEY = "sunui_visit";

function readCookie(name: string) {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

/**
 * 每個工作階段回報一次「從哪裡來、落在哪一頁」（/admin 的流量與宣傳）。
 * 第一次來源另外寫進 sunui_src cookie，結帳時存到訂單，才算得出各管道的營收。
 * 不送 referrer 原文、不送任何識別資料；頁面被 CDN 快取時一樣會執行，所以不放在 middleware。
 */
export function SourceBeacon() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // 無痕或封鎖儲存：照樣回報，最壞是同一工作階段多算幾次
    }

    const params = new URLSearchParams(location.search);
    const source = detectSource({
      utmSource: params.get("utm_source"),
      ref: params.get("ref"),
      referrer: document.referrer,
      siteHost: location.hostname,
    });
    const rawCampaign = (params.get("utm_campaign") ?? "").toLowerCase();
    const campaign = CAMPAIGN_PATTERN.test(rawCampaign) ? rawCampaign : undefined;
    const landing = landingOf(location.pathname);

    // first touch：已經有 cookie 就不覆蓋
    if (!parseSourceCookie(readCookie(SOURCE_COOKIE))) {
      const value = formatSourceCookie({ source, campaign, day: new Date().toISOString().slice(0, 10) });
      const secure = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${SOURCE_COOKIE}=${value}; Max-Age=${SOURCE_COOKIE_DAYS * 86_400}; Path=/; SameSite=Lax${secure}`;
    }

    const body = JSON.stringify({ event: "visit", source, landing, ...(campaign ? { campaign } : {}) });
    if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
      fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
    }
  }, []);
  return null;
}
