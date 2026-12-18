# 付費 React/Tailwind 元件庫：從 0 到第 10、100、1,000 位付費客戶的軌跡（研究日 2026-12-19）

> 範圍：補充 2026-11-04 舊筆記（`research_notes/SunUI 商業化深度規劃/animated_competitors.md`、`blocks_templates_revenue.md`）沒有的「上市頭幾個月」數字與 2026 年新事件。舊筆記已有的價格表、星數、Tailwind 2023 到 2025 營收下滑、shadcnblocks 2025-09 月營收，這裡只在需要時引用。
> 標示：「自述」= 創辦人自己的貼文或訪談；「二手」= 聚合站或媒體轉述；「推估」= 本筆記計算。所有營收數字皆未經稽核。
> 限制：X（Twitter）與 Indie Hackers 原文多數抓取失敗（403/429），部分數字只能取自搜尋摘要轉述，已標明。

## Q1. 各競品從 0 到前 10 / 100 / 1,000 位付費客戶花了多久、做了什麼

### Takeaway
有公開早期數字的成功案例，全部在「開始收費之前」就已經有受眾：Tailwind UI（Tailwind CSS 已 1,000 萬次安裝 + Refactoring UI 書的客群）、Aceternity（X 約 2 萬追蹤）、Magic UI（一則病毒推文 32 萬次觀看）。沒有受眾的 RetroUI，Pro 上市首月 1 筆、第二月 3 筆、第三月 0 筆，半年約 28 位客戶。SunUI 目前「三週 0 單、每天 18 訪」完全落在無受眾組的正常範圍，不是產品失敗的證據，但也代表 Product Hunt 單日曝光不會自己變成持續銷售。

### Cited Findings

**Tailwind UI / Tailwind Plus（有龐大既有受眾的上限案例）**
- 2019-03-30 首次公開展示元件庫概念，約 11 個月後（2020-02-26）才上線 early access；上線前有 Refactoring UI（2018-12 出版）累積的資金與客群，並提供免費預覽元件（自述）：[Adam Wathan 部落格](https://adamwathan.me/tailwindcss-from-side-project-byproduct-to-multi-mullion-dollar-business/)
- 上線約 5 個月「即將跨過 200 萬美元營收」；同文寫 Tailwind 約 1,000 萬次總安裝（自述，2020-08-02）：[Adam Wathan 部落格](https://adamwathan.me/tailwindcss-from-side-project-byproduct-to-multi-mullion-dollar-business/)
- 有 Indie Hackers 貼文標題稱「3 天賺 50 萬美元」，內文未取得（二手）：[Indie Hackers](https://www.indiehackers.com/post/adam-wathan-just-made-500k-in-3-days-from-his-new-product-603feefe61)
- 「首日 40 萬美元」的說法找不到出處，不採用。

**Aceternity UI Pro（Manu Arora）**
- 免費站一開始是週末做出的 7 個元件；Pro 在免費庫上線約 4 個月後推出；Pro 上線時 X 約 2 萬追蹤；「上線幾天後」就有第一批客戶（數量未公布）（自述，Starter Story 2024-10-08）：[Starter Story](https://www.starterstory.com/stories/aceternity-ui)
- Pro 上線日 2024-08-22（Product Hunt）：[Product Hunt launches](https://www.producthunt.com/products/aceternity-ui-pro/launches)
- 首週營收約 8,000 美元（自述，Indie Hackers 貼文標題；原文 403 未能直接讀取）：[Indie Hackers](https://www.indiehackers.com/post/my-ui-library-of-react-and-tailwind-css-components-made-8-000-in-1-week-ama-7de905a1a0)
- 上線約 2 個月 Pro 累計破 8 萬美元；最近一個月 Pro 4 萬 + 接案 3 萬美元；平均月營收 6 萬到 10 萬美元；支出約每月 5,000 美元（自述）：[Starter Story](https://www.starterstory.com/stories/aceternity-ui)
- 管道：X 為主、Product Hunt、Fireship YouTube 影片、口碑；有效做法列為「免費送元件降低摩擦」「快速上線」「build in public」（自述）：[Starter Story](https://www.starterstory.com/stories/aceternity-ui)
- 推估：以當時單價約 US$100 到 200 計，首週 8,000 美元約 40 到 80 筆，2 個月 8 萬美元約 400 到 800 筆。即「第一個 100 位」大約在第一到第二週，「第一個 1,000 位」約在 2 到 3 個月內。

**Magic UI（Dillion Verma）**
- 起點是 2023 年夏天，創辦人為自己的 SaaS 重做 landing page 時發推說要自己做元件，推文爆紅，10 天內產品就到用戶手上；推文寫「starting at just $29」並附預購連結（自述）：[Magic UI Story](https://magicui.design/docs/story)
- 該推文約 3.7k 讚、32 萬+ 觀看；預購 6,000 美元以上；8 天內銷售 2 萬美元以上（自述，Product Hunt 論壇貼文，經搜尋摘要轉述，原貼文未直接讀取）：[Product Hunt Magic UI](https://www.producthunt.com/products/magic-ui)
- LinkedIn 自述「從零到每月 2 萬美元，靠一則推文」（二手，第三方目錄轉述）：[EveryDev](https://www.everydev.ai/developers/magic-ui)
- 首則推文約 2 年後（2025-05）才上 Product Hunt，自述拿到當日第 1 名（自述 + 二手）：[X @dillionverma](https://x.com/dillionverma/status/1923993964321046615)、[EveryDev](https://www.everydev.ai/developers/magic-ui)
- 推估：$29 預購價下 6,000 美元約 200 筆預購，即「前 100 位」在推文當天或隔天就達成。關鍵是先賣（預購）後做。

**shadcnblocks（Rob Austin）**
- 2024-08 自行上線（無 Product Hunt），之後才上 PH；PH 留言時 13,000 免費用戶、2,000+ 付費用戶；每月至少新增 50 個 blocks + 1 個 template（自述）：[Product Hunt shadcnblocks](https://www.producthunt.com/p/shadcnblocks-2/shadcnblocks-2)
- 有目錄稱 PH 上線為 2025-11-08、當日第 2 名（二手，與上條時間需交叉確認）：[EveryDev](https://www.everydev.ai/developers/shadcnblocks)
- 2025-08 自述單月銷售 5 萬美元以上；2025-09 約 A$87,503（約 US$5.8 萬）、註冊破 1 萬、日訪客 2,000+（自述轉述）：[X @ausrobdev](https://x.com/ausrobdev/status/1961583250595332404)、[Tiny Startups #81](https://tinystartups.beehiiv.com/p/twits-81)
- 2025-08 底 Labour Day 打 7 折，官方稱「一年多來第一次促銷」；2025 黑五 6 折，創辦人稱當月已超過 10 萬美元（自述，搜尋摘要轉述）：[X @shadcnblocks](https://x.com/shadcnblocks/status/1961277968828809696)、[X @ausrobdev](https://x.com/ausrobdev)
- 官網 About 頁列 1M 美元 ARR、6,345 位付費用戶（未標日期；本次抓取 429，取自搜尋摘要）：[shadcnblocks About](https://www.shadcnblocks.com/about)
- 2025-10-27 收購 Hayden Bleasel 的 Kibo UI（二手）：[EveryDev](https://www.everydev.ai/developers/shadcnblocks)
- 推估：約 13 個月從 0 到 2,000+ 付費（每月平均約 150 位）；約 2 年到 6,345 位。首月數字未公開。

**RetroUI（Arif，無既有受眾的對照組，最接近 SunUI 現況）**
- 2024-09 第一個 commit，2024-10 公開（YouTube）；GitHub 前兩週約 100 星，2025 初 300+，2025-10 約 1,000（自述）：[Fake Mayo 訪談](https://www.fakemayo.com/p/how-arif-finds-customers-for-his-neobrutalism-styled-component-library)
- 2025-04 推出 Pro：30 個 blocks，US$99 終身；首月 1 筆、第二月 3 筆、第三月（2025-06）0 筆；第一塊錢出現在專案開始 8 個月後；至 2025-10 累計約 2.7K 美元、28 位 Pro 客戶；零付費廣告（自述）：[Fake Mayo 訪談](https://www.fakemayo.com/p/how-arif-finds-customers-for-his-neobrutalism-styled-component-library)
- 有效做法：開源核心引流、YouTube 100+ 支影片、在 X 與 Reddit 的 UI 庫討論串出現；放下其他專案全職投入後銷售才恢復（自述）：同上
- 推估：無受眾的獨立作者，從 Pro 上市到第 10 位客戶約 3 到 4 個月，到第 28 位約 6 個月。

**Cult UI Pro（Jordan Gilliam）**
- 2023 年開始，2024 年把免費 Cult UI 與付費 Cult Pro 合併；2024 年的收入「足夠讓作者結婚並環遊世界」（自述，無金額）：[Cult Pro 公開信](https://pro.cult-ui.com/affiliate)
- 2026-11 舊筆記記錄頁面曾寫「416+ buyers」（自述）：見 `animated_competitors.md`

**React Bits Pro（David Haz）**
- 免費 React Bits 在 Pro 推出前已超過 3 萬 GitHub 星（2026-11 已 5.1 萬），但作者自述直到開放贊助前「幾乎零收入」，只用約 20% 時間經營（自述）：[Motion Magazine 訪談](https://motion.dev/magazine/interview-david-haz-creator-of-react-bits)
- Pro 於 2026-02-11 上 Product Hunt：[Product Hunt](https://www.producthunt.com/products/react-bits-pro/launches)；營收未公開（TrustMRR 頁面本次 404）。
- 價格來源互相矛盾：上市價一次性起 $74；官網 $129 / $249 / $349；llms.txt 另列年費 $79 / $149 / $199（二手搜尋摘要）：[pro.reactbits.dev](https://pro.reactbits.dev/best-for/indie-hackers)、[llms.txt](https://pro.reactbits.dev/llms.txt)

**其他小型案例**
- Shadcn UI Blocks Pro（TrustMRR 已驗證）：累計營收僅 949 美元（二手摘要）：[TrustMRR](https://trustmrr.com/startup/shadcn-ui-blocks-pro?metric=mrr)
- Moving Parts（148 個可互動元件）：上市後「至今零銷售」，作者因此免費送出 10 個元件建立信任（自述）：[DEV](https://dev.to/noterbrew/i-built-148-ui-components-you-can-actually-play-with-before-buying-and-gave-10-away-free-56ih)
- Gumroad 上 5 個 Next.js templates，數月 $0（舊筆記已記錄）：[Indie Hackers](https://www.indiehackers.com/post/next-js-templates-months-of-work-0-in-revenue-here-is-what-i-got-wrong-25d7012907)

**沒有找到早期數字的競品**
- Untitled UI：唯一數字為第三方「約每月 2.5 萬美元」推估，基於「每天約 5 筆」假設，非揭露；付費版起價 $129（二手推估）：[Goodreads 轉載的 Starter Story 類文章](https://www.goodreads.com/author_blog_posts/24333927-this-daily-practice-helps-him-earn-25k-each-month?tab=book)；用戶近 10 萬設計師（二手）：[Juicy Ideas](https://juicyideas.substack.com/p/case-study-how-jordan-hughes-built)
- 21st.dev：YC W26，種子輪 50 萬美元（2026-01）；YC 頁稱 140 萬開發者、20 萬 MAU，另一頁稱 200 萬、37 萬 MAU（互相矛盾）；營收只有模型推估 17.1 萬美元/年（35% 信心）（二手）：[YC](https://www.ycombinator.com/companies/21st)、[StartupHub](https://www.startuphub.ai/startups/21st-dev)、[YC tier list](https://yctierlist.pages.dev/w26/21st)
- Flowbite、Launch UI、Motion Primitives Pro、Shadcn Studio、Preline、Animata、Origin UI：本次未找到任何營收或客戶數。

### Inferences
- 「第一個 100 位客戶」的時間差距是天 vs 年：有受眾者（Magic UI、Aceternity）在 1 到 14 天內達到；無受眾者（RetroUI）一年半仍未到 30 位。決定因素是付費前的受眾，不是元件數量或品質。
- 成功者的共同步驟：先在 X 用影片或 GIF 展示單一動畫元件 → 爆紅推文 → 當下就放付款或預購連結（Magic UI $29 預購）。SunUI 的 Founding 方案在結構上類似預購，但缺「爆紅的那一則」。
- shadcnblocks 是唯一「沒有明星創辦人」仍做大的案例，靠的是數量（每月 50+ blocks）、SEO 長尾與一年才一次的促銷；這條路需要 1 年以上的持續產出。

### Gaps
- 沒有任何一家公開「第 10 位客戶」的確切日期；Aceternity 首週筆數、shadcnblocks 首月營收皆未公開。
- Magic UI「8 天 2 萬美元」「預購 6,000 美元」的原始 PH 論壇貼文未能直接讀取，只能引用搜尋摘要。
- Aceternity、Magic UI 2025 到 2026 的營收沒有新數字。

## Q2. 開始收費前，創辦人有多少受眾、免費部分有多大

### Takeaway
成功者付費前的資產通常是「X 追蹤數萬」或「一則 30 萬觀看的推文」，而不是很大的免費庫：Aceternity 只有 7 個元件起步、4 個月後就收費；Magic UI 甚至在推文當下就收預購。反過來，React Bits 有 3 萬星卻多年幾乎零收入，說明「免費庫很大」不會自動轉成付費。

### Cited Findings
- Aceternity：免費庫起始 7 個元件，約 4 個月後推 Pro，當時 X 約 2 萬追蹤（自述）：[Starter Story](https://www.starterstory.com/stories/aceternity-ui)
- Magic UI：推文當天開預購，10 天內交付第一版（自述）：[Magic UI Story](https://magicui.design/docs/story)
- Tailwind UI：Tailwind 已 1,000 萬次安裝，並先展示概念 11 個月（自述）：[Adam Wathan 部落格](https://adamwathan.me/tailwindcss-from-side-project-byproduct-to-multi-mullion-dollar-business/)
- React Bits：3 萬+ 星，作者自述在贊助開放前幾乎零收入（自述）：[Motion Magazine](https://motion.dev/magazine/interview-david-haz-creator-of-react-bits)
- RetroUI：Pro 上市時約 300 到 1,000 星，前三個月只賣出 4 筆（自述）：[Fake Mayo](https://www.fakemayo.com/p/how-arif-finds-customers-for-his-neobrutalism-styled-component-library)

### Inferences
- SunUI 已有 75 個免費 blocks，免費部分的規模比 Aceternity 起步時大十倍以上；缺口不在免費內容，而在分發（個人帳號受眾、可被轉發的單則展示）。
- GitHub 星數與付費相關性弱（React Bits 反例），X 追蹤與爆紅影片相關性強（Aceternity、Magic UI）。

### Gaps
- Aceternity、Magic UI、shadcnblocks 創辦人目前的 X 追蹤數本次未取得（X 頁面無法抓取）。

## Q3. 哪些失敗或停滯，原因是什麼

### Takeaway
2026 年最重要的新事件是 Cult UI Pro 於 2026-09-30 停止銷售、全部開源，原因明說是「付費 shadcn registry 大量出現」加上「AI 能直接生成單一元件或 landing section」。這與 Tailwind Labs 營收下滑約 80% 是同一股力量。存活下來的是量大的 blocks 商店（shadcnblocks 1M ARR）或被大公司收購（Tremor 被 Vercel 收購後全面免費）。

### Cited Findings
- Cult Pro：2026-01 起付費 shadcn registry 普及、AI 生成 UI 變好，作者寫「Cult Pro sales fell off a cliff」；2026-09-30 停售並開源，免費 registry 現有 137 個元件，其中 58 個原為 Pro（自述）：[Cult Pro 公開信](https://pro.cult-ui.com/affiliate)
- 同信引用 Tailwind：文件流量自 2023 年降約 40%、營收降近 80%、裁掉 75% 工程人員：[Cult Pro 公開信](https://pro.cult-ui.com/affiliate)；原始出處：[GitHub PR #2388](https://github.com/tailwindlabs/tailwindcss.com/pull/2388)
- Tremor：2025-01-22 被 Vercel 收購，所有產品（含付費 Tremor Blocks）改為免費開源，創辦人加入 Vercel：[Vercel 部落格](https://vercel.com/blog/vercel-acquires-tremor)
- Origin UI：已被 Cal.com 母公司收購並改為 coss ui（舊筆記記錄）：[coss ui docs](https://coss.com/ui/docs)
- RetroUI：Pro 上市第三個月銷售歸零，作者歸因於「上市熱潮消退」與「同時做太多專案」（自述）：[Fake Mayo](https://www.fakemayo.com/p/how-arif-finds-customers-for-his-neobrutalism-styled-component-library)
- 一位 indie 開發者總結：零銷售通常不是產品差，而是從沒行銷（自述）：[Indie Hackers](https://www.indiehackers.com/post/i-built-12-apps-in-10-months-and-made-10k-here-are-10-things-i-wish-i-knew-when-i-started-XHPgZpvwWhpVf0PeKY3P)

### Inferences
- 失敗模式有兩種：(1) 無受眾的上市尖峰後歸零（RetroUI、Moving Parts、SunUI 目前）；(2) 有營收但被 AI 與大量免費 registry 侵蝕（Cult Pro、Tailwind）。第二種對 SunUI 是結構性風險：賣「單一動畫元件」最容易被 AI 取代，賣「組合好的完整場景 + 持續更新 + 品牌信任」較能防守，這和 SunUI 既定的 Pro 賣場景（option C）方向一致。
- 收購是小型元件庫常見的出口（Tremor、Origin UI、Kibo UI），但三者都是先有大量免費用戶。

### Gaps
- Cult Pro 銷量下滑的幅度與 2025 年營收未公開。
- 未找到 Animata、Motion Primitives Pro、Launch UI 是否停滯的直接證據。

## Q4. 有效的價格點與方案結構（買斷 vs 訂閱）與價格變動

### Takeaway
早期衝量的成功案例都用「低價入場」：Magic UI $29 預購、React Bits Pro 上市價 $74 起、RetroUI $99。成熟後才拉到 $129 到 $399 買斷。訂閱在這個品類仍是少數，且 React Bits Pro 出現買斷與年費並存的跡象。促銷頻率低（shadcnblocks 一年一到兩次）被當成價格信任的一部分。

### Cited Findings
- Magic UI 起步價 $29（預購）（自述）：[Magic UI Story](https://magicui.design/docs/story)
- shadcnblocks 2026-12 價格 Pro $149 / Premium $299 / Elite $399 單人買斷（二手比較文）：[DEV 比較文 2026-12](https://dev.to/frankspin89/shadcn-block-libraries-you-pay-for-once-11-compared-december-2026-108d)
- shadcnblocks 促銷：2025-08 Labour Day 7 折是「一年多來第一次」，黑五 6 折當月破 10 萬美元（自述）：[X @shadcnblocks](https://x.com/shadcnblocks/status/1961277968828809696)、[X @ausrobdev](https://x.com/ausrobdev)
- React Bits Pro：上市價一次性 $74 起；官網 $129 / $249 / $349；llms.txt 列年費 $79 / $149 / $199（來源矛盾）：[pro.reactbits.dev](https://pro.reactbits.dev/best-for/indie-hackers)、[llms.txt](https://pro.reactbits.dev/llms.txt)
- RetroUI Pro $99 終身：[Fake Mayo](https://www.fakemayo.com/p/how-arif-finds-customers-for-his-neobrutalism-styled-component-library)
- ogBlocks 終身方案標價 $120，折扣後 $59（二手摘要）：[ogBlocks](https://ogblocks.dev/blog/best-ui-library-for-indie-hackers)
- Untitled UI 付費版起 $129（二手）：[Goodreads 轉載](https://www.goodreads.com/author_blog_posts/24333927-this-daily-practice-helps-him-earn-25k-each-month?tab=book)
- Tailwind Plus $299 → $399 → 回 $299，營收都持平（舊筆記，二手）：[Dan Cleary Substack](https://danjcleary.substack.com/p/ai-is-both-propelling-and-undermining)

### Inferences
- SunUI 的 Founding US$79 終身已在「早期入場價」區間（Magic UI $29、React Bits $74、RetroUI $99），價格不是 0 單的主因；同時開五種方案（Founding / Pro / Team / 月 / 年）對一個沒有信任基礎的新品牌可能造成選擇負擔，成功的早期案例多半只有一個價格。
- Tailwind 的漲價實驗與 shadcnblocks 的少促銷，都顯示價格調整對營收的影響小於流量；SunUI 的瓶頸是每天 18 訪，即使 2% 轉換也只有每月約 11 單的上限（推估：18 × 30 × 2%）。

### Gaps
- 沒有任何一家公開「買斷 vs 訂閱」同產品對照數據。
- Aceternity 早期定價與之後的調價過程未公開。
