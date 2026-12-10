"use client";

import { useEffect, useMemo, useState } from "react";

import { routeDemo } from "@/registry/pro/route-atlas/preview-data";
import { RouteAtlas } from "@/registry/pro/route-atlas/route-atlas";

/** /preview/rec-route-atlas?l=zh-TW&theme=dark&w=1300 */
export function RecRouteAtlas() {
  const [cfg, setCfg] = useState<{ l: string; theme: string; w: number } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const theme = q.get("theme") || "dark";
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
    setCfg({ l: q.get("l") || "zh-TW", theme, w: Number(q.get("w") || 1300) });
  }, []);
  const data = useMemo(() => routeDemo(cfg?.l ?? "zh-TW"), [cfg?.l]);
  if (!cfg) return null;
  return (
    <main className="grid min-h-screen place-items-center bg-background p-0" data-stage>
      <div style={{ width: cfg.w }}>
        <RouteAtlas title={data.title} hubs={data.hubs} links={data.links} scenarios={data.scenarios} defaultFrom="lon" defaultTo="hkg" locale={cfg.l} />
      </div>
      <style>{"nextjs-portal{display:none}"}</style>
    </main>
  );
}
