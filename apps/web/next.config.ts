import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Cloud Run 用自帶 Node 伺服器的 standalone 輸出（apps/web/Dockerfile 設 NEXT_OUTPUT_STANDALONE=1）。
  // 這是 monorepo，相依套件裝在 repo 根目錄，追蹤要從根目錄算起，否則 node_modules 會缺檔。
  // 其他環境（本機、Vercel）不設，行為不變。見 reports/SunUI部署平台CP值與用戶規模預估-2026-11-26.md
  ...(process.env.NEXT_OUTPUT_STANDALONE ? { output: "standalone" as const, outputFileTracingRoot: path.resolve(process.cwd(), "../..") } : {}),
  // 同一個資料夾同時開多個 dev server 時，各自指定輸出目錄，避免互相覆寫 .next
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // block 頁、MCP、registry 端點與四語文案都在執行期用 fs 讀原始碼（Pro 還要先驗授權），
  // 檔案追蹤看不出這種動態路徑，部署時要明確打包進每個 function，否則線上會 ENOENT
  outputFileTracingIncludes: {
    "/**": ["./registry/**/*", "./content/**/*", "./lib/**/*", "./registry.json"],
  },
  // 不走 Vercel 圖片優化：Hobby 每月 5,000 次轉換，超過就整個團隊停權（2026-11-25 已因 CPU 停過一次）。
  // 用到 next/image 的都是 public/ 裡預先截好、尺寸固定的海報與卡片圖，直接送原檔即可。
  // 見 reports/部署平台流量爆量與是否換平台深度分析-2026-11-26.md 第 7 節
  images: { unoptimized: true },
  // public/blocks/<block>/<檔名> 的示範照片給一週快取：預設的 max-age=0 會讓每個新掛上的 <img> 先回伺服器確認，
  // 翻頁、換系列這類動態會先畫出空白再補圖。只比對兩層的圖片路徑，/blocks/<slug> 區塊頁本身不受影響
  async headers() {
    return [
      {
        source: "/blocks/:block/:file((?:.+)\\.(?:webp|png|jpe?g|avif))",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
    ];
  },
  // 公開頁面的網址帶語言（lib/locale-path.ts）：實際路由是 app/(public)/[locale]，英文網址沒有前綴，
  // 在這裡對到 /en/...。用 afterFiles：public/ 的檔案（/blocks/<block>/<圖>）先照常送出，沒有檔案才改寫。
  // 純設定、不經 middleware，靜態頁照樣直接回應、可以快取。見 reports/全站改可快取免費部署規劃-2026-11-28.md
  async rewrites() {
    return {
      // 型錄卡片就地展開的面板（攔截路由 @modal/(.)blocks/[slug]）：Next 自動產生的攔截改寫只認
      // /<語言>/blocks/<名稱>，英文網址沒有前綴就不會被攔截、變成跳到完整頁面。站內換頁（帶 Next-Url 標頭）
      // 從英文頁面點進 /blocks/<名稱> 時，自己改寫到英文的攔截路由。直接開網址沒有這個標頭，照常是完整頁面。
      beforeFiles: [
        {
          source: "/blocks/:slug",
          // 中文、日文頁面的連結都帶前綴，不會走到這條
          has: [{ type: "header", key: "next-url" }],
          destination: "/en/%28.%29blocks/:slug",
        },
      ],
      afterFiles: [
        { source: "/", destination: "/en" },
        { source: `/:section(${PUBLIC_SECTIONS})`, destination: "/en/:section" },
        { source: `/:section(${PUBLIC_SECTIONS})/:rest*`, destination: "/en/:section/:rest*" },
        { source: "/:file(opengraph-image.*)", destination: "/en/:file" },
      ],
      fallback: [],
    };
  },
  async redirects() {
    return [
      // 英文頁面只用沒有前綴的網址，/en/... 轉回去，避免同一頁有兩個網址（分享圖 opengraph-image 除外）
      { source: "/en", destination: "/", permanent: true },
      { source: `/en/:section(${PUBLIC_SECTIONS})`, destination: "/:section", permanent: true },
      { source: `/en/:section(${PUBLIC_SECTIONS})/:rest((?!.*opengraph-image).*)`, destination: "/:section/:rest", permanent: true },
      // 型錄搬到 /blocks 之前，篩選與合輯的網址掛在首頁上（?q=、?series= …）：舊連結轉過去，參數會原樣帶著
      ...["q", "series", "tier", "collection", "saved"].map((key) => ({
        source: "/",
        has: [{ type: "query" as const, key }],
        destination: "/blocks",
        permanent: true,
      })),
    ];
  },
};

// 與 lib/locale-path.ts 的 PUBLIC_PATHS 對應（首頁另外處理）
const PUBLIC_SECTIONS = "blocks|docs|icons|license|pricing";

export default nextConfig;
