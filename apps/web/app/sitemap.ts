import type { MetadataRoute } from "next";

import { locales } from "@/lib/i18n";
import { localizeHref } from "@/lib/locale-path";
import { getItems } from "@/lib/registry";
import { siteUrl } from "@/lib/site";

// 每一頁的四種語言各列一筆，並用 hreflang 互相指向，中文、日文頁面才會分別被收錄
// （語言在網址上之後才做得到，見 reports/全站改可快取免費部署規劃-2026-11-28.md）。
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const pages = ["/", "/blocks", "/icons", "/pricing", "/license", "/docs", "/docs/installation", "/docs/pro", "/docs/ai-agents", "/docs/motion", "/docs/changelog"];
  const entries = (path: string, extra: Omit<MetadataRoute.Sitemap[number], "url">) => {
    const languages = Object.fromEntries(locales.map((l) => [l, `${base}${localizeHref(l, path)}`]));
    return locales.map((l) => ({ url: `${base}${localizeHref(l, path)}`, alternates: { languages }, ...extra }));
  };
  return [
    ...pages.flatMap((path) => entries(path, { changeFrequency: "weekly", priority: path === "/" ? 1 : 0.6 })),
    ...getItems().flatMap((item) =>
      entries(`/blocks/${item.name}`, { lastModified: new Date(`${item.meta.addedAt}T00:00:00Z`), changeFrequency: "monthly", priority: 0.8 }),
    ),
  ];
}
