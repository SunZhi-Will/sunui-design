# 付費 React + Tailwind 元件／blocks／模板市場與買家決策（2025-2026，擷取日 2026-12-19）

標記：【一手】直接讀取原頁或 API；【二手】新聞或第三方整理；【推估】研究者推論。前一份研究（ai_shadcn_trends.md，2026-11-04）已涵蓋 shadcn registry 演進，本篇只補新資料。

## 1. 市場規模與成長：Tailwind Labs、模板市場、shadcn 採用、AI 生成工具

### Takeaway
2026 年這個市場最大的事件是：最大的付費 Tailwind UI 賣家 Tailwind Labs 1 月裁掉 75% 工程師、營收掉近 80%，9 月被 Shopify 收購並「停止新購買」Tailwind Plus 與 ui.sh。同一時間 shadcn 與 Tailwind 的安裝量暴增數十倍，代表「免費使用量」與「付費購買」已徹底脫鉤：使用爆炸，付費崩塌。

### Cited Findings
- Tailwind Labs 2026-01 裁掉 4 名工程師中的 3 人；Wathan 原話大意：Tailwind 比以往任何時候都大，但營收掉了近 80%【二手】，來源：[AOL/Business Insider](https://www.aol.com/articles/tailwind-lays-off-75-4-171658940.html)、[The New Stack](https://thenewstack.io/tailwind-creator-says-ai-played-a-role-in-downsizing/)、[DevClass 2026-01-08](https://www.devclass.com/ai-ml/2026/01/08/tailwind-labs-lays-off-75-percent-of-its-engineers-thanks-to-brutal-impact-of-ai/4079571)
- 機制：文件站流量比 2023 初掉約 40%，而「唯一讓人發現付費產品的管道就是文件」；Wathan 拒絕把文件改成 AI 友善（llms.txt）的 PR，理由是會加速流量下滑【二手】，來源：[SE Roundtable](https://www.seroundtable.com/tailwind-css-google-drop-40725.html)、[The Decoder](https://the-decoder.com/tailwinds-shattered-business-model-is-a-grim-warning-for-every-business-relying-on-site-visits-in-the-ai-era/)、[Codeminer42](https://blog.codeminer42.com/how-ai-wiped-out-80-of-tailwinds-revenue/)
- Tailwind Labs 2024 營收約 US$3.6M（GetKatka 第三方估計，非官方）；之後 Google AI Studio、Vercel、Supabase、Gumroad 宣布贊助，金額未公開【二手，營收為估計】，來源：[Analytics India Mag 2026-01-24](https://analyticsindiamag.com/ai-features/tailwind-was-crushed-by-ai-now-ai-companies-are-rescuing-it)
- 2026-09-09 Shopify 收購 Tailwind Labs（金額未公開）；Tailwind Plus 與 ui.sh 停止新註冊／新購買，既有客戶保留使用權；Tailwind Labs 不再嘗試擴大商業業務【二手】，來源：[CMSWire 2026-09-10](https://www.cmswire.com/digital-experience/shopify-acquires-tailwind-labs-to-secure-css-framework/)、[GCN](https://gcn.com/shopify-acquires-tailwind-labs-open-source/22147/)、[Dealroom](https://app.dealroom.co/news/feed/shopify-acquires-tailwind-css-as-ai-coding-tools-erode-web-dev-platform-s-revenue)。注意：本研究嘗試直接讀 tailwindcss.com/plus 只拿到登入頁，未能一手確認「停售」字樣。
- 收購前 Tailwind Plus 定價：個人 US$299 一次付清、Team US$979 一次付清（最多 25 人）【一手，官方頁面】，來源：[Tailwind Plus Catalyst](https://tailwindcss.com/plus/templates/catalyst)、[Tailwind UI is now Tailwind Plus](https://tailwindcss.com/blog/tailwind-plus)
- npm 月下載量（本研究以 npm API 擷取）【一手】：`shadcn` 2024-11 約 40 萬、2025-11 約 195 萬、2026-01 約 295 萬、2026-05 約 1,849 萬、2026-09 約 4,297 萬、2026-11（1 至 28 日）約 7,240 萬；近 30 天（2026-11-18 至 12-17）8,055 萬。`tailwindcss` 2026-01 約 1.46 億，2026-11 約 7.2 億，近 30 天 8.31 億。`motion` 近 30 天 1.78 億、`framer-motion` 3.24 億。來源：[npm downloads API shadcn](https://api.npmjs.org/downloads/point/last-month/shadcn)、[tailwindcss](https://api.npmjs.org/downloads/point/last-month/tailwindcss)、[motion](https://api.npmjs.org/downloads/point/last-month/motion)
- shadcn 官方 registry 索引：2026-11-04 共 539 個，2026-12-19 共 673 個（@sunui、@magicui、@aceternity、@shadcnblocks、@tailark、@animate-ui 均在列）【一手】，來源：[registries.json](https://ui.shadcn.com/r/registries.json)
- State of React 2025：shadcn/ui 兩年內使用率由 20% 升到 56%，為成長最大的 UI 元件庫，報導並將成長歸因於 v0、Cursor、Lovable、Bolt【二手，未讀到官方表格】；問卷期間 2025-11-19 至 2026-01-13，3,760 人【二手】，來源：[iThome](https://www.ithome.com.tw/news/174034)、[Telerik](https://www.telerik.com/blogs/whats-next-react-2026)。Tailwind 在 State of CSS 2025 使用率 51%【二手】，來源：[Analytics India Mag](https://analyticsindiamag.com/ai-features/tailwind-was-crushed-by-ai-now-ai-companies-are-rescuing-it)
- AI app builder 規模：Lovable ARR 2025-07 US$1 億、2025-11 US$2 億、2026-02 US$4 億，2026-08 傳朝 US$6 億前進（公司自報，年化值）；2025-11 近 800 萬用戶【二手】，來源：[TechCrunch 2025-11-10](https://techcrunch.com/2025/11/10/lovable-says-its-nearing-8-million-users-as-the-year-old-ai-coding-startup-eyes-more-corporate-employees)、[AI Magazine](https://aimagazine.com/news/lovable-europes-vibe-coding-platform-crosses-us-600m-arr)、[DEV 摘要](https://dev.to/andrew-ooo/lovable-hits-400m-arr-with-146-employees-274-million-per-person-1i63)
- ThemeForest／Envato：作者長期回報銷量下滑（論壇宣稱 2018 至 2023 降 70%，屬軼事），主因多歸於 Envato Elements 訂閱制吃掉單品銷售、行銷預算減少，而非 AI；Envato 官方未發布市場整體跌幅【二手】，來源：[Envato 論壇](https://forums.envato.com/t/sales-down-70-from-2018-to-2023-terrible-status-what-do-you-think-about-the-future/474798/337)、[WP Tavern](https://wptavern.com/envato-passes-1-billion-in-community-earnings-while-continuing-to-aggressively-market-its-elements-subscription-against-marketplace-authors)。2026-07 起取消作者獨家分級、改為統一 50% 分潤（第三方報導，未見官方原文）【二手】，來源：[PureThemes](https://purethemes.net/envato-author-exclusivity-merchant-of-record/)、[Peerlist](https://peerlist.io/nicolafranchini/articles/the-end-of-envato-as-we-know-it-why-july-2026-changes-everyt)
- ThemeForest 上 Tailwind／Next.js 後台模板定價約 US$12 至 39；熱賣的 Materialize（多框架）US$39、銷量 12.7K；Tailwind+Next.js 的 WowDash US$12、銷量 147【一手，商品列表】，來源：[ThemeForest 搜尋](https://themeforest.net/search/ui%20component)

### Inferences
- 【推估】shadcn 下載量一年 37 倍、Tailwind 一年約 5 倍，遠超真人開發者成長，大部分應來自 AI app builder 與 agent 的沙盒、CI 自動安裝。這與 SunUI 自己看到的「agent 直接裝免費 block、不來網站」一致：使用量是 agent 產生的，不會轉成人類購買。
- 【推估】Tailwind Labs 停售等於市場上最有名、品質公認最高的付費 Tailwind UI 產品退場。一方面空出一塊「願意為官方級品質付費」的需求；另一方面也證明，就算品質頂尖、品牌最強，靠文件站導流的一次性買斷模式在 AI 時代撐不住。
- 【推估】Envato 的經驗說明：單品買斷市場被「全庫訂閱」吃掉，價格帶被壓到 US$12 至 39；SunUI 若走市集，價格會被拉低。

### Gaps
- Tailwind Plus 停售後的現況頁面無法一手讀取；收購金額、Tailwind Labs 2025 實際營收皆未公開。
- shadcn 下載中真人與機器的比例沒有公開數據。
- 沒找到 2025-2026 付費 React UI 元件市場的整體規模（美元）可信估計。

## 2. 誰在買、買的觸發點

### Takeaway
沒有找到中立的買家問卷。現有證據全來自賣家自述與社群討論：主力是自由接案者、agency、獨立開發者與早期新創做 landing page；觸發點是「手上有案子要交」「需要比 AI 預設更好看」「授權可用於客戶案」。

### Cited Findings
- React Bits Pro 對 agency 的方案：一人授權、可做無限客戶專案，3 人以上另洽量價；主打「Get lifetime access」一次付清；賣點是客戶作品集、前後對照、詢價表單等接案常用區塊【一手】，來源：[React Bits Pro for agencies](https://pro.reactbits.dev/best-for/agencies)
- Aceternity UI Pro 定位為「給開發者與創辦人快速做出精緻 landing page」，有 lifetime 選項【一手】，來源：[Aceternity Pro](https://ui.aceternity.com/pro)
- Aceternity 創辦人 2024-10 自述：Pro 上線約兩個月破 US$8 萬，當時月營收約 US$4 萬來自 Pro、3 萬來自接案服務【二手，自報、已兩年】，來源：[Starter Story](https://www.starterstory.com/stories/aceternity-ui)
- TrustMRR（以金流 API 驗證）上的 shadcn／Tailwind block 小型賣家，多數終身營收在四到五位數：Shadcn UI Blocks Pro 累計 US$949；Efferd 約 US$1.6 至 1.8 萬、無訂閱；beUI Pro（動畫 React blocks）約 US$1.6 萬；Pagedone 約 US$3.1 萬、MRR US$120（6 個訂閱）【二手，數字可能變動】，來源：[Shadcn UI Blocks Pro](https://trustmrr.com/startup/shadcn-ui-blocks-pro)、[Efferd](https://trustmrr.com/startup/efferd)、[beUI](https://trustmrr.com/startup/beui)、[Pagedone](https://trustmrr.com/startup/pagedone)
- 賣家常見說法：免費 starter 要花一週清理，比 US$79 付費模板更貴；授權限制（網域數、再散佈）會讓 agency 被迫買多份，所以「無限客戶專案」是常見賣點【二手，賣家觀點】，來源：[Bootstrapdash](https://www.bootstrapdash.com/blog/dashboard-templates-pricing)
- 社群對 Tailwind Plus 的看法分歧：有老買家說「值得，現在仍推薦」；也有人認為終身授權模式本身就脆弱，shadcn 加 LLM 拿走了市場【二手，HN 留言】，來源：[HN 討論 46527950](https://hn.svelte.dev/item/46527950)、[HN 討論 46545077](https://hn.nuxt.dev/item/46545077)、[HN 討論 49626190](https://hn.nuxt.dev/item/49626190)

### Inferences
- 【推估】真正會掏錢的人是「有交付壓力的人」（接案、agency、要上線的新創），不是逛 catalog 的開發者。SunUI 1% 複製率、Pro 意向 0 的現象，與「訪客多是看熱鬧的開發者」相符；要找的是有案子在手的人，訊息應以「客戶專案可用、明天就能交」為主。
- 【推估】TrustMRR 分布顯示這個品類的長尾賣家大多年營收不到 US$2 萬，Aceternity 這種月入數萬美元屬於頭部，且頭部有一半營收來自接案服務。

### Gaps
- 沒有找到買家職業分布、平均客單價、購買觸發點的獨立問卷數據。
- Reddit 直接討論串搜尋結果多被部落格取代，未取得可引用的 Reddit 原帖。

## 3. AI 生成是在侵蝕付費 UI kit，還是創造新需求？

### Takeaway
「侵蝕」的證據強且直接（Tailwind Labs）；「新需求」的證據是供給方在轉型：把設計品質包成給 agent 用的技能或 MCP，改收年費（ui.sh、21st.dev）。賣的從「程式碼」變成「讓 AI 產出更好看的東西」。

### Cited Findings
- AI 讓開發者不再讀文件，切斷付費產品的唯一導流管道，Tailwind 營收掉近 80%【二手】，來源：[The Decoder](https://the-decoder.com/tailwinds-shattered-business-model-is-a-grim-warning-for-every-business-relying-on-site-visits-in-the-ai-era/)
- 反方觀點：有評論者認為 AI 是代罪羔羊，問題出在終身授權模式（沒有續費收入），且 shadcn 免費替代品早已出現【二手】，來源：[DEV: Developers killed Tailwind, not AI](https://dev.to/developerbishwas/developers-killed-tailwind-not-ai-9dd)、[LevelUp](https://levelup.gitconnected.com/are-tailwinds-financial-woes-really-caused-by-ai-151d7cc7fe5f)、[Dries Buytaert: AI is a business model stress test](https://dri.es/node/6041)
- ui.sh（Wathan 與 Steve Schoger）：不是元件庫，是給 coding agent 的設計技能、參考範例與 MCP，支援 Claude Code、Cursor、Codex 等；第三方評測列價個人 US$120／年、年營收超過 US$25 萬的公司 US$300／年；目前偏重單一現代風格與 landing page；收購後已停止新註冊【二手】，來源：[Dan Vega](https://www.danvega.dev/blog/ui-dot-sh-agent-skills-for-building-beautiful-uis)、[Tailkits 評測](https://tailkits.com/tools/uish/)、[CMSWire](https://www.cmswire.com/digital-experience/shopify-acquires-tailwind-labs-to-secure-css-framework/)
- 21st.dev 的 Magic MCP 已改名 21st MCP：讓 agent 搜尋、生成 21st.dev 元件；免費方案加付費月費（第三方列 US$11 至 20／月，互相矛盾）；第三方稱全產品超過 100 萬用戶，未見官方營收【二手】，來源：[21st.dev pricing](https://21st.dev/pricing)、[MakerStack 評測](https://makerstack.co/reviews/21st-dev-review/)、[EveryDev](https://www.everydev.ai/developers/21st-dev)
- 評論者指出 AI 產生的模板已在削弱 US$300 以上的價格點【二手】，來源：[Hamy](https://hamy.xyz/blog/2026-01_ai-destroys-tailwind-business)

### Inferences
- 【推估】「AI 讓 Tailwind 使用量暴增但付費崩塌」與「Tailwind 創辦人自己新做的產品是給 agent 用的設計品味，收年費」兩件事合起來，是本篇最重要的訊號：付費的價值從「可複製的程式碼」移到「可被 agent 消費的設計判斷與品質保證」。SunUI 已有 MCP、skill、agent 設計規則，方向與 ui.sh 相同；ui.sh 停售後這個位置短期內少了一個強競品。
- 【推估】但侵蝕證據顯示：任何依賴「人來網站逛、再轉付費」的漏斗都會持續變窄。SunUI 的 agent 安裝流量若無法在 agent 端（CLI、MCP 回應、registry 安裝訊息）觸及購買，就不會有營收。
- 【推估】未找到「AI 產出品質差導致付費需求上升」的量化證據；「設計品質落差」目前只是賣家敘事。

### Gaps
- 沒有任何一家元件賣家公開「AI 時代前後」的銷售對比數字（除 Tailwind 的 80%）。
- ui.sh 實際售出數量、21st.dev 付費轉換率都未公開。

## 4. 價格敏感度：價格帶、終身 vs 訂閱、區域定價

### Takeaway
主流 shadcn／動畫 block 庫幾乎都是「一次付清、終身」：個人 US$149 至 299、團隊 US$599 至 979；訂閱制只在 AI 工具型產品（ui.sh、21st.dev）出現。SunUI 的 US$79 Founding／US$129 Pro 落在市場低端，價格不是主要障礙。

### Cited Findings
- shadcnblocks：Pro US$149、Premium US$299、Elite US$399，皆一次付清含終身更新；Team US$599／10 人；常有 30% 折扣碼（Pro 約 US$104）【一手，不同頁面數字略有衝突】，來源：[shadcnblocks pricing](https://shadcnblocks.com/pricing)、[shadcnblocks pro](https://www.shadcnblocks.com/pro)
- Magic UI Pro：US$199 一次付清【二手】，來源：[pro.magicui.design](https://pro.magicui.design/)
- Tailwind Plus：US$299 個人、US$979 團隊，一次付清（已停售新客）【一手】，來源：[Tailwind Plus](https://tailwindcss.com/plus/templates/catalyst)
- Tailark Pro 有早鳥價並常打 35% 折扣，價格未取得【一手頁面，無數字】，來源：[pro.tailark.com](https://pro.tailark.com)
- ui.sh：個人 US$120／年、商用 US$300／年（年營收超過 US$25 萬）【二手】，來源：[Tailkits](https://tailkits.com/tools/uish/)
- ThemeForest 模板 US$12 至 39【一手】，來源：[ThemeForest](https://themeforest.net/search/ui%20component)
- HN 有評論指終身買斷是 Tailwind 商業模式的根本問題（無經常性收入）【二手】，來源：[HN 46545077](https://hn.nuxt.dev/item/46545077)

### Inferences
- 【推估】TrustMRR 上幾乎沒有 block 賣家有像樣的 MRR（Pagedone 只有 6 個訂閱），代表這個品類的買家強烈偏好買斷；SunUI 的 US$19 月費可能少有人選，買斷才是主力。
- 【推估】競品普遍「標高價再打 30 至 35% 折」，SunUI 直接標低價，在心理上未必占優；價格帶上 US$129 可以支撐，問題在流量與觸發點而不是價格。

### Gaps
- 找不到「終身 vs 訂閱」選擇比例的任何公開數據。
- 找不到元件庫賣家做 PPP／區域定價（亞洲、台灣折扣）的公開成效數據。

## 5. 台灣／華語開發者付費 UI 資源市場

### Takeaway
找不到任何可信的台灣或華語區「付費 UI 元件」市場規模、付款習慣或在地通路數據。只能取得軟體人才供需的間接數據。

### Cited Findings
- 104《2025 科技業人才報告》：軟體及網路業職缺最多，平均每個職缺僅 0.15 至 0.2 名求職者；軟體工程師薪資年增 15%【二手】，來源：[104 人力銀行 2025 科技人才報告](https://blog.104.com.tw/2025-tech-talent-report-hr-2)
- 數位時代報導台灣軟體工程職缺創五年新低，顯示招募縮水【二手】，來源：[數位時代](https://www.bnext.com.tw/article/82396/software-engineering-job-)
- iThome 以中文報導 State of React 2025 的 shadcn/ui 成長（20% 到 56%），代表台灣技術媒體有在追這個生態【二手】，來源：[iThome](https://www.ithome.com.tw/news/174034)

### Inferences
- 【推估】台灣前端開發者總數可能僅數萬人量級（未找到來源，純推估），即使轉換率比全球高，絕對營收也有限；華語市場較適合作為口碑與早期使用者來源，而非主要營收。
- 【推估】台灣開發者熟悉信用卡與國際平台（Gumroad、Lemon Squeezy、Stripe 結帳），但本研究未找到支持數據。

### Gaps
- 台灣前端工程師人數、付費工具使用率、對美元定價接受度：無資料。
- 中國大陸付費 UI 元件市場（如掘金、Gitee 生態）：本研究未涵蓋。
- 在地通路（Hahow、Pressplay、六角學院等）是否有賣 UI 元件或模板：未查到。
