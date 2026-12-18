# Product Hunt 與發表通路：2025-2026 實際能帶來什麼（SunUI 2027-01-12 發表用）

> 研究日期：2026-12-19。延續 `research_notes/SunUI 商業化深度規劃/gtm_channels.md`（2026-11-04），本篇只補較新、較量化的資料，前篇已有的 Magic UI 2（606 票第 1）、Untitled UI React（628 票第 1）、Once UI、Tailkits、This Week in React 價目等不重複展開。大部分 PH 統計來自第三方分析或廠商部落格，非 PH 官方，已逐條標註。本文不含破折號。

## 1. UI 庫與開發者工具在 PH 的實際成績（票數、名次、流量、註冊、銷售）

### Takeaway
UI 庫在 PH 拿到前 5 名甚至第 1 名並不罕見（約 300 到 600 票），但幾乎沒有任何 UI 庫或模板公開「發表日造訪數或營收」；有數字的開發者工具案例顯示，即使第 1 名，發表日也只有約 2,000 名不重複訪客、數百個免費註冊，且這些案例都建立在既有的大名單上。

### Cited Findings
- 21st.dev 2.0（2025-07-08 featured）：482 票、57 則留言；其 2025 年 1 月首發拿到 Product of the Day，並列當月 Product of the Month 第 5；自稱「1.4M developers (200K MAU)」（自述）：[hunted.space](https://hunted.space/dashboard/21st-dev-the-npm-for-design-engineers)；[Product Hunt](https://www.producthunt.com/products/21st-dev-the-npm-for-design-engineers)
- Shadcnblocks：2024 年 8 月上線，2025-11-08 才上 PH；PH 頁面創辦人自述「13000 free users and over 2000 paid users」，未公布營收，未公布 PH 票數於本次結果中：[Product Hunt](https://www.producthunt.com/products/shadcnblocks-2)；[X @shadcnblocks](https://x.com/shadcnblocks?lang=en)
- Tailwind UI Kit（第三方套件）：183 票、當日第 5，無銷售數據：[hunted.space](https://hunted.space/dashboard/288646)
- Dub.co（開發者工具，2024 年 3 月）：1,085 票、210 則留言，當日、當週、當月第 1；發表日 2,000+ 不重複訪客、663 個新註冊（約平日 8 倍）；發表前已有 25,000+ email 名單與 15,000+ GitHub stars：[Dub 部落格](https://dub.co/blog/product-hunt)；彙整於 [BTR Growth](https://btrgrowth.com/blog/what-a-product-hunt-launch-is-worth-in-2026)
- Open SaaS by Wasp（開源 SaaS 模板，最接近 SunUI 品類）：約 400 票、當日第 7；同一產品在 Hacker News 帶來的 repo 訪客是 PH 的 3 倍以上：[BTR Growth 引 Wasp](https://btrgrowth.com/blog/what-a-product-hunt-launch-is-worth-in-2026)
- TeamOut（第 4 次發表）：當日第 2、當週第 5，100 個新用戶，創辦人估 2 到 3 個付費客戶；花費 15K 美元（影片 7K、發表代辦 7.5K）：[BTR Growth](https://btrgrowth.com/blog/what-a-product-hunt-launch-is-worth-in-2026)
- Headroom for Mac：132 票、第 16 名，20 次下載，「no revenue」：[BTR Growth](https://btrgrowth.com/blog/what-a-product-hunt-launch-is-worth-in-2026)
- Tomas Blatak：2023 年 300 票得 91 個付費客戶；2024 年 612 票只得 1 個付費客戶（二手轉述）：[shno.co 彙整 Awesome Directories](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)
- 某 API 監控工具：612 票、11,400 訪客、247 註冊、18 付費（單一廠商案例，未獨立驗證）：[SaaSify](https://saasify.sh/what-happens-when-you-launch-on-product-hunt-5-times/)
- 一位 Tailwind 模板作者在 HN 留言稱 PH 發表後 Gumroad 頁面有流量，但轉換率「flat 0%」：[HN 搜尋結果彙整](https://news.ycombinator.com/threads?id=asliper)
- 一般流量衰減：某創辦人資料 Day 1 共 229 訪（PH 68）、Day 2 64（PH 20）、Day 3 33（PH 0）：[PH 論壇 rolyai](https://www.producthunt.com/p/rolyai/3-days-after-my-first-product-hunt-launch-traffic-learnings-next-steps)
- 查詢 UI 庫、shadcn 模板「發表日或首週美元營收」：兩次專門搜尋皆無任何創辦人公開數字（見 Gaps）。

### Inferences
- 對 SunUI 而言合理的參考區間：若 featured 且進前 5，發表日約 1,000 到 3,000 訪客；若未 featured，約 100 到 500（見第 3 節）。以目前每日 18 訪的基數，即使「好」的發表日也只是一兩週的流量，不會改變月營收量級。
- 「票數高 ≠ 付費多」有多個反例（Blatak 612 票 1 個付費、TeamOut 第 2 名 2 到 3 個客戶），PH 應當作社會證明與徽章，不是銷售主力。
- 最接近 SunUI 的案例（Open SaaS 模板）顯示 HN 帶來的開發者流量遠高於 PH，值得在 PH 之外另排 Show HN。

### Gaps
- Magic UI、Aceternity、Origin UI、Tailark、Shadcnblocks 的 PH 發表日訪客數、營收：查無公開數字。
- 2026 年 1 月的 UI 庫 PH 成績：未取得。

## 2. PH 在 2025-2026 的變化（featured 機制、流量、「launch 不是 distribution」）

### Takeaway
最確定的變化是 featured（上首頁）比例大幅下降：2023 年多數上榜，2024 年起約 10% 到 25%，2026 年約 14%；未被 featured 的發表中位數只有 1 票。但 PH 整站流量並未崩潰，featured 總數在 2025-2026 反而增加，發表總量也暴增（AI、vibecoding 工具），競爭更擠。

### Cited Findings
- Featured 比例：2023 年 60% 到 98%；2024-01-25 起約 25%；2024 年 9 月約 10%；每日 featured 數 2023 年 9 月約 47 個、2024 年 9 月約 16 個；PH 未發公告，featuring 標準不透明：[Tetriz](https://www.tetriz.io/blog/is-product-hunt-dying/)
- 2026 年發表只有 14% 被 featured（2023 年為 64%）；未 featured 的 2026 年發表中位數 1 票；前 1% 發表拿走 20.1% 票數、前 10% 拿走 75.6%（PandorLabs，二手）：[shno.co 彙整](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)；原始：[PandorLabs](https://www.pandorlabs.com/blog/product-hunt-statistics-2026)
- 2025-10 到 2026-09 共 5,681 個 featured 發表，比前一年 4,192 個多 36%；featured 發表中 32.4% 結束時不到 100 票：[shno.co 引 LaunchPact](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)
- 第 1 名中位票數由 591 降到 487，第 5 名由 251 降到 204（LaunchPact）：[shno.co](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)
- PH 官方 Q2 2026 報告：當季 2,345 個發表（2025 Q2 為 1,508）；Developer Tools 633 個發表、年增 136%、平均每發表 201 票；Open Source 243 個、年增 143%；全站平均 190 票；61% 的 AI 類開發者為首次發表；報告只給平均不給中位數：[Product Hunt](https://www.producthunt.com/p/general/product-hunt-s-state-of-tech-discovery-q2-2026)
- 整站流量：Similarweb 2025 年 12 月顯示月增 12.15%，全球排名 19,104 升到 17,092；另一來源稱流量約為 2018-2019 高峰的一半：[shno.co 引 Similarweb 與 Shadow](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)
- 自然搜尋流量（Ahrefs）自 2023 年 7 月高峰後下滑；2024 年 3 月推 Shoutouts 無明顯效果；2025 年起限制每天 featured 數（原文寫 25 個）：[Tetriz](https://www.tetriz.io/blog/is-product-hunt-dying/)
- 未 featured 的產品流量約少 70%，1,000 票但未 featured 的產品流量與轉換可能不如 300 票 featured 的產品（二手，未經 PH 數據驗證）：[Awesome Directories](https://awesome-directories.com/blog/product-hunt-launch-guide-2025-algorithm-changes/)
- 「PH 流量是好奇流量而非購買流量」的批評、以及 PH 對 indie maker 變得較無用的論點：[launchedly](https://launchedly.app/blog/why-product-hunt-killed-indie-makers)；[DEV startupcafe](https://dev.to/startupcafe/product-hunt-launches-look-impressive-but-do-they-bring-paying-customers-239l)

### Inferences
- 對 SunUI 最大的風險不是名次，而是「沒被 featured」：那等於發表日幾乎無人看見（中位數 1 票）。featured 標準不透明，但完整素材（見第 4 節）與真實社群互動是目前唯一可控因素。
- 開發者工具類每季 600+ 個發表且年增一倍以上，大多是 AI 工具；一個「動畫 React 元件」在 AI 洪流中反而有辨識度，但也代表票數門檻不會下降。

### Gaps
- PH 官方 featured 比例、平均送出流量：PH 未公布（多個來源確認）。
- 2025-2026 PH 是否有新的排名演算法正式公告：未找到官方說明。

## 3. PH 流量的造訪到購買轉換率（付費數位商品）

### Takeaway
沒有任何經獨立驗證的「PH 流量買付費 UI 庫」轉換率。可用的區間：PH 造訪到免費註冊約 1% 到 3%；數位商品頁面造訪到購買整體約 0.5% 到 3%（Gumroad 平均約 3.2% 為廠商模型估計），PH 的好奇流量應取下緣。

### Cited Findings
- Featured 發表日 1,000 到 5,000 訪客、10 到 150 註冊；未 featured 100 到 500 訪客、1 到 15 註冊；多數產品每 1,000 訪客 10 到 30 個註冊（約 1% 到 3%）（Awesome Directories，二手）：[shno.co](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)
- 另一行銷文章稱 PH 發表典型轉換 0.1% 到 0.5%，理由是好奇流量；同一批搜尋中另一頁宣稱 PH 3.1%、Indie Hackers 12% 到 24%，數字前後矛盾，可信度低：[Awesome Directories IH 指南](https://awesome-directories.com/blog/indie-hackers-launch-strategy-guide-2025/)
- 廠商範例（示意）：HN 7,900 訪、160 註冊（2.0%）、6 付費；PH 4,300 訪、190 註冊；小眾電子報訪客少但轉換最好：[visitrack](https://visitrack.app/use-cases/product-launches)
- Gumroad 銷售頁平均轉換 3.2%，頂尖 8% 到 12%、差的 0.5% 到 1%；但營收為模型推估（評價數 × 價格 × 轉換係數），非實測：[InsightRaider](https://insightraider.com/en/state-of-gumroad-2026)
- Unbounce 2024 一般電商轉換中位數 4.2%（含實體商品，僅能粗比）：[Unbounce](https://unbounce.com/conversion-benchmark-report/ecommerce-conversion-rate/)
- Easy Digital Downloads 表示純數位商品轉換率的公開資料很少：[EDD](https://easydigitaldownloads.com/blog/calculating-and-comparing-the-performance-of-your-digital-products/)
- 創辦人自述調查：42% 發表後有銷售增加，16% 註冊完全沒增加（MySignature，二手）：[shno.co](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)

### Inferences
- 粗估（推論，非數據）：featured 且前 5，發表週總訪客約 2,000 到 5,000，以 0.3% 到 1% 的 79 到 129 美元購買率計，約 6 到 50 筆，約 500 到 5,000 美元；未 featured 則可能個位數筆。這個區間應拿來校準期望，而非預測。
- 79 美元 lifetime 的 Founding 方案在發表日當「限時」錨點，是少數能把好奇流量轉成當場購買的手段。

### Gaps
- UI 庫或 shadcn 模板的實測 PH 轉換率：查無。
- PH 訪客對一次買斷（相對於訂閱）的反應差異：查無。

## 4. 哪些準備與成績相關（支持者名單、hunter、時機、星期、1 月）

### Takeaway
2026 年的資料中，與好名次最相關的是：多人 maker 團隊、demo 影片、7 張以上 gallery、40 則以上留言，以及選在週末或週一（競爭少）。前 5 名在平日約需 230 到 260 票，週末約 165 到 195 票。1 月或節慶時機查無資料。hunter 的影響沒有量化數據。

### Cited Findings
- LaunchPact（979 個 featured 發表，2026-05-01 到 07-14）第 1 名中位票數：週一 552、週二 700、週三 685、週四 741、週五 516、週六 439、週日 482；進前 5 約需：週一 248、週二 249、週三 258、週四 232、週五 235、週六與週日 194：[LaunchPact](https://www.launchpact.io/blog/product-hunt-launch-analysis)
- 同資料每日平均競爭 featured 數與進前 5 比例：週一 12 個 / 32.8%、週二 20 / 18.6%、週三 18 / 21.7%、週四 19 / 21.8%、週五 14 / 27.3%、週六 6 / 65.5%、週日 4 / 78.3%：[LaunchPact](https://www.launchpact.io/blog/product-hunt-launch-analysis)
- 團隊人數：Solo 進前 5 比例 13.8%（中位 100 票）；2 到 3 人 32.7%（143 票）；4 人以上 54.6%（246 票）：[LaunchPact](https://www.launchpact.io/blog/product-hunt-launch-analysis)
- Demo 影片：有影片 33.8% 進前 5（中位 146 票），無影片 17.6%（111 票）；gallery 7 張以上 33.6%、4 到 6 張 26.8%、0 到 3 張 16.7%；作者聲明皆為相關非因果：[LaunchPact](https://www.launchpact.io/blog/product-hunt-launch-analysis)
- Databox（4,962 個發表，2026-01-01 到 09-01）：前 5 中位分數週一 220、週二 210、週四 235、週五 205、週六 165；週二平均每日 30.4 個發表、週六 10.7 個；作者建議週六最容易進榜，平日首選週五；評論者指出無類別細分：[Product Hunt / Databox](https://www.producthunt.com/p/databox/best-day-to-launch-on-product-hunt-here-s-what-4-962-launches-in-2026-actually-show-2)
- 週日進前 5 機率 6.9%、週二 2.9%（以全部發表計，PandorLabs）；週日 39.7% 進前 3、週二 8.6%（Anysite）：[shno.co](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)
- 留言：40 則以上 82.8% 進前 5；15 到 39 則 28.6%（PandorLabs）：[shno.co](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)
- 前 4 小時約需 400 名「承諾的支持者」（Awesome Directories，經驗值）：[shno.co](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)
- Marketing Examples 發表時 email 點擊率 15%，名單由 1,300 增至 3,300（Waitlister，二手）：[shno.co](https://www.shno.co/marketing-statistics/product-hunt-launch-statistics)
- 月份：PH 社群月份分析多為軼事，有評論者認為無法預測哪個月最好；本次查無 1 月或節慶期專屬數據：[Product Hunt 論壇](https://www.producthunt.com/p/general/is-september-the-best-month-to-launch-on-product-hunt)

### Inferences
- 2027-01-12 是週二：依 2026 資料，週二是發表最多、進前 5 比例最低的平日之一（18.6%），第 1 名中位約 700 票。若日期仍可調，週六或週日（如 01-16、01-17）或週一（01-11）在同等支持度下名次期望明顯較好；代價是週末訪客總量較少（推論，資料未直接比較週末流量）。
- SunUI 是 solo maker、名單小：資料中 solo 中位只有 100 票、進前 5 僅 13.8%。可控的改善是：把協作者或 hunter 列入 maker、準備 demo 影片（SunUI 已有大量 promo 影片）、gallery 7 張以上、準備在發表日主動回覆以累積 40+ 則真實留言。
- 以 Threads 4.8k 台灣追蹤者推估，即使 1% 到 3% 實際上 PH 註冊並按讚，也只有約 50 到 150 票，且 PH 可能降權新帳號集中投票（推論）。要達週二前 5（約 250 票）需要額外的英文開發者社群支持。

### Gaps
- hunter（例如 fmerian）對 featured 機率或名次的量化影響：查無數據。
- 1 月、年初假期後一週的 PH 競爭量：查無；可在 hunted.space 自查 2026 年 1 月第 2 週的每日票數。

## 5. 替代與互補通路：Show HN、Reddit、X、shadcn directory、電子報、YouTube

### Takeaway
在有數字的來源中，Show HN 上首頁的開發者流量通常大於 PH（數千到數萬），但轉換率低且對付費程式碼敵意高；電子報有明確價格（React Status 主贊助 1,265 美元、Frontend Focus 1,790 美元、JavaScript Weekly 3,680 美元），但沒有任何公開的點擊或銷售成效。Reddit 與 shadcn directory 本次查無量化成效。

### Cited Findings
- Show HN 首頁流量估計差距極大：多份指南稱 24 小時 5,000 到 30,000 不重複訪客，另有來源估 200 到 1,000：[daily.dev business](https://business.daily.dev/resources/hacker-news-marketing-developer-tools-show-hn-launch-day-sustained-coverage/)；[Awesome Directories HN 指南](https://awesome-directories.com/blog/hacker-news-front-page-guide/)
- 2025 年 10 月某健康資料工具 Show HN 上首頁：約 6,000 頁面瀏覽、500+ 不重複訪客，無直接轉換：[Indie Hackers](https://www.indiehackers.com/post/front-page-of-hn-the-full-postmortem-traffic-lessons-surprises-cbe9e0a7f6)
- 某發票工具 Show HN：4,100 訪、150+ 新用戶、3.5% 造訪到註冊：[awiser](https://awiser.co/growth/show-hn-launch)
- Wasp Open SaaS：HN 帶來的 repo 訪客為 PH 的 3 倍以上：[BTR Growth](https://btrgrowth.com/blog/what-a-product-hunt-launch-is-worth-in-2026)
- 前篇已記錄：付費動畫 React UI 庫的 Show HN（2025-04）引發付費程式碼爭議；需注意 HN 對付費 UI 套件的反應：見 `gtm_channels.md` 第 5 節
- 電子報（Cooper Press 2026 年 8 月 media kit，經 hackmamba 轉述）：React Status 53,382 訂閱、開信 40%、主贊助 1,265 美元、分類廣告 200 美元；Frontend Focus 69,192 訂閱、開信 37%、主贊助 1,790 美元、sponsored link 560 美元、分類 180 美元；JavaScript Weekly 163,202 訂閱、主贊助 3,680 美元、sponsored link 1,260 美元、分類 250 美元：[hackmamba](https://hackmamba.io/tech-influencer-marketing/developer-newsletters-to-sponsor/)；Cooper Press 官方頁仍寫 React Status 約 4 萬訂閱，與 media kit 不一致：[Cooper Press](https://cooperpress.com/publications/)
- Bytes（Fireship）：210,000+ 訂閱、開信 40%+，價格需詢價（BuySellAds 或 sponsor@fireship.dev）；TLDR Dev 約 47 萬到 48 萬訂閱，價格需詢價：[hackmamba](https://hackmamba.io/tech-influencer-marketing/developer-newsletters-to-sponsor/)；[devhunt promote](https://devhunt.org/promote)
- Cooper Press 版位通常提前一季預訂：[devhunt promote](https://devhunt.org/promote)
- 上述電子報皆未公開贊助點擊率或成效；hackmamba 建議預訂前索取近期點擊報告：[hackmamba](https://hackmamba.io/tech-influencer-marketing/developer-newsletters-to-sponsor/)
- 電子報贊助版位市場中位價 350 美元（彙整統計）：[bookasponsor](https://bookasponsor.com/newsletter-sponsorship-statistics)
- 前篇已記錄：This Week in React 39,697 訂閱、點擊率 11%、第一贊助位 1,500 歐元：見 `gtm_channels.md`
- Reddit（r/reactjs、r/nextjs、r/webdev）元件庫發文的流量或銷售：專門搜尋無任何一手數據。
- shadcn directory、X 開發者社群、YouTube 創作者對 UI 庫的量化導流：本次未取得新數據（前篇：Aceternity 的擴散來自 Fireship 影片，見 `gtm_channels.md`）。

### Inferences
- 依每次曝光的開發者流量與成本，可排序：Show HN（免費、量大、對付費可能有敵意，宜以免費 75 個 block 與 registry 為主角）> 電子報分類廣告或 sponsored link（200 到 560 美元，可小額測點擊）> 主贊助（1,265 到 3,680 美元，在無點擊數據前不建議投入）。
- React Status 免費投稿收錄（編輯挑選）成本為零，比付費版位更適合先試（推論，未驗證收錄機率）。
- 既然 PH 的訪客數以千計，而 SunUI 平日只有 18 訪，PH 發表的實際價值在於：徽章、反向連結、可用於後續貼文的「Product of the Day」社會證明，以及在同一週串起 Show HN、電子報、Threads 的集中曝光。

### Gaps
- Reddit 各版、shadcn registries 收錄、YouTube 業配對付費 UI 庫的實際流量與轉換：查無可靠數據。
- 各電子報的實際點擊與銷售成效：出版商未公開。
- TLDR Web Dev、This Week in React 2026 年 12 月最新價格：本次未重新查證。
