import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/site";

// SEO 工具的爬蟲（不帶來訪客）。每頁都在 Cloud Run 上即時產生，2026-11-27 光 SemrushBot
// 一天就抓了約 180MB，流量超出免費額度就要付錢，所以整站擋掉。搜尋引擎（Google、Bing）照常。
const SEO_CRAWLERS = ["SemrushBot", "AhrefsBot", "MJ12bot", "DotBot", "PetalBot", "BLEXBot", "DataForSeoBot", "serpstatbot", "Barkrowler"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // /blocks? 擋掉目錄的搜尋與篩選網址（?q=、?series=、?tier=）。區塊頁的「Also called」
      // 連結會產生無限多個 ?q= 網址，每頁約 230KB：2026-12-01 爬蟲（ClaudeBot 為主）一天抓了
      // 4,567 個，傳出約 1.1GB，超出 Cloud Run 免費流量。/blocks 本身與 /blocks/<名稱> 照常收錄。
      { userAgent: "*", allow: "/", disallow: ["/preview/", "/api/", "/admin", "/go/", "/blocks?", "/*?q="] },
      { userAgent: SEO_CRAWLERS, disallow: "/" },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
