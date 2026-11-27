import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site";

// SEO 工具的爬蟲（不帶來訪客）。每頁都在 Cloud Run 上即時產生，2026-11-27 光 SemrushBot
// 一天就抓了約 180MB，流量超出免費額度就要付錢，所以整站擋掉。搜尋引擎（Google、Bing）照常。
const SEO_CRAWLERS = ["SemrushBot", "AhrefsBot", "MJ12bot", "DotBot", "PetalBot", "BLEXBot", "DataForSeoBot", "serpstatbot", "Barkrowler"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/preview/", "/api/", "/admin", "/go/"] },
      { userAgent: SEO_CRAWLERS, disallow: "/" },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
