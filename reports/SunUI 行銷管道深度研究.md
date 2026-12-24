# 把流量借來，集中在 1 月 16 至 20 日

**結論：從現在到 2027-01-20，SunUI 的行銷只做一件事：把「正在找元件的英文 React 開發者」集中帶到 Product Hunt（01-16）、Show HN（01-18）和 Founding 截止（01-20）這五天，並在他們離開前留下 email。** 具體做法依預期價值排序是：(1) Product Hunt 加上一個在 01-16 前上線的 email 名單與截止倒數信；(2) 利基 Reddit 版（r/tailwindcss、r/nextjs、r/SideProject、r/webdev 的 Showoff Saturday）以「求意見」口吻貼液態玻璃短片；(3) Show HN 用「液態玻璃怎麼在手機上不卡」這個技術鉤子，不是「75 個區塊」；(4) 免費送 Pro 給 10 到 20 位英文 React 創作者，附 30% 分潤折扣碼；(5) shadcn 生態內的目錄與清單文（awesome-shadcn-ui、「best shadcn libraries」作者）。台灣的 LINE 與 Threads 只當口碑與回饋的種子，日本與中國延到 2 月之後各做一次測試。理由很一致：同類產品裡賣得動的（Aceternity、Magic UI、Cue）全部是一則英文動畫展示加上一位放大者加上一個期限，而 SunUI 的 Threads 每週 22.7 萬觀看只換到約 6 次造訪（自有數據），問題是受眾錯位，不是內容不夠。現在每天約 18 次造訪，就算 10% 留 email，到 01-20 也只有 30 到 60 人（推估），所以名單真正的來源是上線週的流量高峰，表單必須在 01-16 之前就掛好。最大的單一風險不在行銷而在收款：Polar（美元）尚未上線，若英文訪客在 01-16 無法順利用美元付款，所有英文通路的努力都會漏掉，這件事要在 01-09 前確定。

> 數字分四類，文中逐一標示。**自有數據**：SunUI 後台與 Broadvize（12-19 讀取，站長提供，本研究未另行查證）。**自述**：競品創辦人自己公開的營收或追蹤數，未經稽核。**估計**：Semrush、Similarweb 等第三方工具，彼此常不一致。**推估**：本報告依上述資料推算，非實測。另有兩個方法限制：reddit.com 的版規頁在研究期間無法直接讀取，所有版規取自第三方鏡像或指南，**標為未驗證，貼文前必須親自開 `/r/<版名>/about/rules` 確認**；Indie Hackers 多數頁面回 403，相關數字取自搜尋摘要。

## 進度更新：2026-12-24

當天先盤點排序，下午做完第 1 項，尚未推送與部署。結帳頁與價格正在量測，不動。後台登入已過期，12-19 之後的造訪與訂單數字沒有讀到；最後一次讀到的是每天約 18 次造訪、0 筆付款。

### 盤點結果

| 項目 | 狀態 | 證據 |
|---|---|---|
| Founding 到 01-20、定價頁、外國卡說明 | 已上線 | 12-24 看過正式站；目前版本 `sunui-00076-gnv` |
| 12-19 之後的開發 | 像素表單四件、像素天氣卡、後台停用授權，都已上線並推送 | commit `28a7041d` 到 `54aa1624` |
| 英文站點進區塊 | **壞的** | 在英文目錄點卡片，資料請求回 404，瀏覽器改成整頁重新載入；中文正常。12-10 的 `5f594f80` 移除了攔截面板，但 `next.config.ts` 的 `beforeFiles` 改寫規則還指向它 |
| 正式站記憶體 | 有風險 | 12-03 到 12-23（台灣到 12-24 早上）有 18 次超過 1 GB 上限。新實例約用 28%，三小時左右爬到九成以上，遇到爬蟲連抓就超限。本機用正式建置抓約 6,400 次，回收後的 JavaScript heap 維持在 108 到 119 MB，排除程式洩漏。目前最可能的原因是讀過的頁面檔被算進記憶體（預先產生的頁面共 839 MB），還沒在 Cloud Run 上證實 |
| CI | 最新一次失敗 | `promo/pixel-weather/` 三支工具腳本不符合舊套件的 lint 規則，和網站程式無關 |
| 每頁 email 表單 | 沒做 | 開賣後表單就隱藏；使用者 11-27 說過不再做候補名單，等使用者決定 |
| Product Hunt 素材、技術長文 | repo 裡沒找到 | 期限 01-09 |
| 目錄投稿、Reddit、X、創作者私訊、延期公告 | 不知道有沒有做 | repo 裡沒有紀錄，要問使用者 |

### 原計畫要更正的一點

上面的 Reddit 與 Show HN 文案寫「液態玻璃，免費 MIT 可直接安裝」，這不成立：目錄裡所有名稱含 glass 或 liquid 的區塊都是 Pro。照原文發會被當場指出。改法二選一：主題換成真的免費的區塊，或從 Pro 場景抽一個免費的玻璃小元件（免費目錄凍結的規則允許這種例外，但要使用者同意）。

### 接下來三項，依價值排序

1. **修好英文站點進區塊，並讓 CI 變綠（程式已完成，commit `2c0f763f`；同時把 Next.js 升到 15.5.31，commit `ed243b0b`）。** 規模小。拿掉過期的改寫規則；eslint 忽略 `promo/`。完成標準：帶 `Next-Url` 標頭抓英文區塊頁回 200，在英文目錄點卡片不再整頁重載，中文、日文照舊，CI 通過；部署後連看三天記憶體紀錄，仍有超限就查原因，不加大規格。
2. **上線週素材。** 規模中到大，錄影片需要高效能，其他不用。完成標準：01-09 前備好 60 秒內示範影片、7 張圖、開場留言、Show HN 第一則留言與一篇技術長文，內容都和實際的免費與 Pro 範圍相符，由使用者確認後才發。
3. **上線週 email 表單。** 規模小到中，要使用者先同意。完成標準：01-15 前四個語系上線，不放在結帳頁和定價頁，實際收得到一筆測試信箱，並能匯出名單。

## 行動計畫表：12-20 到 02-15

時間一律為台北時間。Founding 截止 **2027-01-20（三）23:59 台北** 等於 UTC 15:59、美東 10:59、美西 07:59，所有英文文案都要寫出美國時間。Product Hunt 01-16（六）16:01 台北上線（美西 00:01）。

### 第一階段：Founding 截止前（12-20 至 01-20）

| 日期 | 管道 | 具體動作 | 需要的內容或素材 | 成功指標 |
|---|---|---|---|---|
| 12-20（日）至 12-22（二） | Email | 開 Kit 免費帳號（1 萬訂閱內免費），首頁與每個區塊頁掛一行表單：「提醒我 Product Hunt 上線日與 Founding 截止」；寫好歡迎信（Founding 是什麼、截止時間含美國時間） | 表單文案四語系、歡迎信一封 | 01-15 前訂閱數；基準線預期 30 至 60 人（推估） |
| 12-21（一） | 收款 | 確認 Polar 何時上線；若 01-09 前無法上線，確認 SHOPLINE 能收外國信用卡並在英文頁說明以新台幣計價 | 無 | 01-09 前英文訪客能用一種方式付款 |
| 12-21（一） | 目錄 | 經 awesomeshadcn.dev 表單提交 awesome-shadcn-ui，類別選 Registries 或 Animations，描述寫明有 Pro | 一句具體描述 | PR 被合併（該 repo 積壓約 115 個 PR，可能要數週） |
| 12-21 至 01-15 每天 | Reddit 暖身 | 用個人帳號在 r/tailwindcss、r/nextjs、r/reactjs 回答問題，每 9 則有用留言才發 1 則自家內容 | 無 | 01-09 前累積約 30 則有用留言 |
| 12-21 起每天 | X（英文） | 每天一支原生上傳的 1:1 或 9:16 動畫短片，主文不放連結，連結放第一則回覆與個人簡介；每天回覆 20 至 50 則 React、Tailwind、design engineering 帳號的貼文 | 現有宣傳片切成 10 至 20 秒單一區塊版本，液態玻璃優先 | 01-16 前 300 至 1,000 位追蹤者算合理（推估）；X 帶來的造訪數 |
| 12-22（二） | LINE、Threads | 公告 Founding 延到 01-20 與原因（Product Hunt 上線週）；LINE 用 `line-1222` 短網址 | 一則公告，連結指向首頁 | LINE 點擊與進站數 |
| 12-22（二） | Reddit 第一篇 | r/tailwindcss（或 r/SideProject）：「I built a liquid glass nav in Tailwind, looking for feedback on mobile performance」，內文講問題、做法、免費 MIT 可直接安裝，最後問一個具體問題；不提價格 | 液態玻璃 15 秒影片或 GIF、一段技術說明 | 留言數、該篇帶來的造訪（後台來源 reddit） |
| 12-23 至 01-03 | 收成期 | 聖誕到元旦英文社群活動低（推估），不發新 Reddit 帖；完成液態玻璃技術長文，並把 Product Hunt 素材做完一半 | 長文一篇：怎麼做折射、Firefox Android 與 Safari 的效能處理、文字對比、`prefers-reduced-motion` | 長文完成 |
| 12-28（一）至 01-05（二） | 創作者 | 私訊 10 至 20 位英文 React 或 Tailwind 創作者（X 與 YouTube），送 Pro 授權，請他們自由評論；附個人專屬折扣碼，成交給 30% 分潤，手動對帳 | 私訊範本、每人一個折扣碼、一支 30 秒總覽影片 | 01-16 前至少 2 位答應在上線週發文 |
| 01-05（一）至 01-09（五） | 清單文與目錄 | 寫信給「best shadcn block libraries」「Magic UI alternatives」「animated UI libraries」清單作者（AdminLTE、shadcndeck、designrevision、WrapPixel、pkgpulse）請求收錄；提交 Tailwind Weekly 表單（先確認近期仍有出刊） | 每位作者客製一段兩三句說明 | 01-31 前至少 2 篇清單收錄 |
| 01-06（二） | Reddit 第二篇 | r/nextjs：同一題材換角度，例如「怎麼把一個動畫區塊做成 shadcn registry 一行安裝」 | 安裝指令截圖、短片 | 同上 |
| 01-09（五）前 | Product Hunt | 完成：60 秒內示範影片、7 張以上圖庫、開場留言（誰做的、為什麼、免費與 Pro 差別）、優惠欄填 Founding 與 01-20 截止；首頁加 Product Hunt 橫幅；帳號每週在其他開發工具發表下留真實留言 | 影片、圖庫、開場留言 | 01-09 全部就緒 |
| 01-09（六） | Reddit 第三篇 | r/webdev 只在 Showoff Saturday 發，展示型，不寫賣點 | 短片 | 未被移除；造訪數 |
| 01-12（二）至 01-15（五） | 測試 | 在 Firefox Android、Safari、舊 iPad 實測液態玻璃與首頁；確認 reduced motion 生效 | 無 | 無卡頓、無錯位（HN 會逐一挑） |
| 01-15（五） | Email、LINE | 寄「明天上 Product Hunt」，請大家去看、有用過的人留真實評論；不要求投票 | 一封信、一則 LINE | 開信率 |
| 01-16（六） | Product Hunt | 16:01 上線，整天回覆每一則留言；X、LINE、Threads 各發一則；寄 email；創作者同步發文 | 開場留言、各平台文案 | 週六進前五約需 165 至 194 票；留言 40 則以上；當日造訪與 email 新增 |
| 01-16 至 01-18 | 上線週附帶 | Uneed、DevHunt、Peerlist 上架（拿反向連結與一次性曝光）；Reactiflux `#i-built-this` 發一次，只談免費區塊 | 上架文案 | 反向連結數 |
| 01-18（一）約 21:00 | Show HN | 標題講一件具體的事，例如「Show HN: Liquid glass UI blocks for React that stay smooth on mobile」；第一則留言手寫：為什麼做、免費 MIT 與 registry 安裝、Pro 價格直接寫出；不請任何人去投票 | 技術長文、第一則留言 | 進首頁；留言品質；HN 來源造訪 |
| 01-18 至 01-19 | 電子報編輯 | 寄短信給 React Status、This Week in React、JavaScript Weekly、Frontend Focus 編輯，附 Show HN 或技術長文連結 | 三行說明 | 被收錄（可能落在 01-20 之後） |
| 01-18（一） | Email | 「Show HN 上線，Founding 剩 2 天」 | 一封信 | 點擊 |
| 01-19（二） | Email、LINE、X | 「剩 24 小時」 | 一封信、一則貼文 | 結帳頁真人數 |
| 01-20（三） | Email 四封 | 09:00、14:00、20:00、23:00 各一封，最後一封是一小時前最後通知；X、LINE、Threads 各一則；23:59 準時關閉，不再延 | 四封短信 | 付費筆數；看到結帳頁的真人數 |

### 第二階段：截止後到檢查點（01-21 至 02-15）

| 日期 | 管道 | 具體動作 | 需要的內容或素材 | 成功指標 |
|---|---|---|---|---|
| 01-21（四） | 網站、Email | 定價頁換成 Pro US$129 與 Team US$349；寄一封感謝與結果信給全部名單 | 一封信 | 退訂率低於 2%（推估合理值） |
| 01-22 至 01-26 | Reddit、Indie Hackers | 發一篇誠實的上線報告：Product Hunt 名次、HN 結果、賣了幾份、學到什麼；r/SideProject 為主 | 數字截圖 | 留言與造訪 |
| 01-21 起每週 | 電子報收錄的尾巴 | 若 Cooperpress 收錄落在截止後，對應訊息改成 Pro US$129 | 無 | 收錄週的造訪 |
| 01-21 起每天 | X | 維持每天一支短片與回覆；每週一則「這週做了什麼」 | 現有宣傳片 | 追蹤數與 X 造訪週增 |
| 01-25 至 02-05 | 創作者 | 追蹤上線週答應的創作者；擴大到第二批 10 位 | 同上 | 折扣碼成交數 |
| 01-25 至 02-10 | 搜尋 | 把現有區塊頁的標題與 H1 改成「通用名詞 + react/tailwind」，例如 animated pricing section react；不新增頁面 | 標題清單 | Google 造訪從每週約 3 次往上 |
| 01-25 至 02-10 | Agent 轉換 | 免費區塊檔頭加一行出處與 `?ref=registry` 首頁連結；MCP `search_blocks` 相符時附 Pro 場景名稱與一句說明（不附 Pro 原始碼） | 一行註解範本 | 後台出現 `ref=registry` 造訪 |
| 02-01 至 02-10 | 日本 | 只在有人能校對日文時，於 Zenn 發一篇實用教學（例如 Tailwind 與 React 的質感動畫），附免費區塊安裝指令 | 一篇日文文章 | ja 頁造訪從 0 開始有數字 |
| 02-01 至 02-10 | 中國 | V2EX 獨立開發節點發一篇開發故事（例如 anime-fx 引擎怎麼做），不放硬廣告連結；同步掘金 | 一篇簡中文章 | zh-CN 造訪 |
| 02-06（六）前後 | 農曆新年 | 不打折，以免違背「Founding 是最低價」的承諾；可以做台灣 LINE 的非價格活動 | 無 | 無 |
| 02-15（一） | 檢查點 | 依前一份報告的規則判斷：付費 10 筆以上加碼英文通路；1 至 9 筆維持路線；0 筆但看到結帳頁真人 30 位以上才改結帳頁或價格；0 筆且不到 30 位只改通路 | 後台數字 | 付費筆數、結帳頁真人數 |

## 通路排序：同類賣家靠的是一則英文展示、一位放大者和一個期限

先把 SunUI 的位置說清楚。依自有數據，近 7 天每天約 18 次造訪、0 筆付費；LINE 短網址 17 次點擊帶來 17 次進站；Threads 22.7 萬觀看帶來約 6 次造訪；shadcn 目錄每週約 12 次英文造訪；Google 每週約 3 次；AI agent 會直接安裝免費區塊卻不進站。下表依「對 SunUI 在接下來八週的預期價值」排序，不是依通路的一般重要性。

| 排名 | 通路 | 主要角色 | 預期價值的理由 |
|---|---|---|---|
| 1 | Product Hunt 加 email 倒數 | 集中流量並在截止前收成 | 唯一可預期的流量高峰，期限就在四天後 |
| 2 | 利基 Reddit | 上線前的第一批英文開發者與第一筆單 | 無受眾的元件庫第一筆單最常見來源 |
| 3 | Show HN | 一次大量開發者流量與反向連結 | 液態玻璃有現成的技術爭論可回應 |
| 4 | 創作者與分潤 | 借別人的受眾 | 上限最高，但命中率未知 |
| 5 | shadcn 生態目錄與清單文 | 長期、會累積，也餵 AI 引擎 | 已有每週 12 次穩定英文造訪 |
| 6 | X 英文帳號 | 讓創作者與 Product Hunt 訪客看得到你 | 必要基礎建設，但八週內長不大 |
| 7 | LINE 與 Threads | 台灣口碑與回饋 | 轉換好但市場小 |
| 8 | 免費電子報收錄 | 落後指標的放大 | 只收已經在動的東西 |
| 9 | SEO、AI 引擎、MCP 目錄 | 長期被找得到 | 品牌字搜尋量近零前效果很小 |
| 10 | 日本、中國 | 2 月後的低成本測試 | 自有數據 ja 頁 0 造訪，收款也有障礙 |

### Product Hunt 與 email：名單是倒數信的分母

Product Hunt 的時程與週六的選擇已在前一份報告定案，這裡只補 email 的部分，因為它決定 Product Hunt 的流量能不能在四天後變成付款。實務資料顯示，有期限的發表裡最後一天常占 **40% 到 60% 的銷售**，最後 48 小時寄 4 封的推廣者平均成交高於只寄約 2 封的人；同一位作者的單日測試中，截止日寄 2 封得到 US$4,790、寄 4 封得到 US$9,437，退訂沒有明顯增加（自述，樣本是資訊商品而非開發工具）([Matt McWilliams](https://www.mattmcwilliams.com/how-close-sales-final-day-launch/))。Kajabi 也說自家限時發表「約一半」銷售落在最後一天（廠商說法）([Kajabi](https://www.kajabi.com/blog/how-to-2x-your-next-product-launch))。這些乘數只作用在名單上，沒有名單就是零乘以四。

名單的來源要算清楚。跨產業彙整的贈品留資率多落在 **5% 到 20%**，冷流量約 3% 到 10%（二手彙整）([digitalapplied](https://www.digitalapplied.com/blog/lead-magnet-conversion-benchmarks-2026-b2b-data-guide/))；Unbounce 分析 4.1 萬個落地頁，中位轉換率 6.6%([Unbounce](https://unbounce.com/conversion-benchmark-report/methodology/))。以每天 18 次、32 天約 580 次造訪計，到 01-20 只有約 30 到 60 人（推估）。真正的名單會在上線週產生：有一位作者的 Product Hunt 發表約 1,500 位訪客、約 30% 訂閱了免費電子報([Blogging for Devs](https://bloggingfordevs.com/product-hunt-launch))，Dub.co 帶著 2.5 萬人名單上 Product Hunt，當天註冊是平日約 8 倍([Dub](https://dub.co/blog/product-hunt))。所以表單一定要在 01-16 前上線，而 Product Hunt 與 Show HN 的訪客訂閱後，正好能收到 01-18 到 01-20 的整套截止信。

工具用免費方案就夠：Kit 免費方案到 1 萬訂閱，含表單、落地頁與群發([Kit](https://help.kit.com/en/articles/16627071))；Resend 免費每月 3,000 封但每天上限 100 封([Resend](https://resend.com/blog/new-free-tier))，名單超過 100 人時群發會被卡住；Buttondown 免費只到 100 人([Buttondown](https://buttondown.com/pricing))。贈品不需要違反免費型錄凍結，最便宜的是「上線與截止提醒」本身，其次是一份從 `lib/motion.ts` 與 DESIGN.md 整理出的動態時間速查表；資料顯示工具與範本的留資率遠高於電子書（二手彙整）([amraandelma](https://www.amraandelma.com/lead-magnet-conversion-statistics/))。倒數計時必須是真的 01-20 截止，不能每位訪客各自重設([Convertcart](https://www.convertcart.com/blog/abandoned-cart-email-subject-lines))。

### 利基 Reddit：第一筆單最可能來的地方，但規則要親自看

前一份研究已記錄 Zukoni UI 的第一筆單來自在 Tailwind 版徵求意見的貼文([Indie Hackers](https://www.indiehackers.com/product/zukoni-ui-library/500-in-sales-after-2-5-months-for-tailwindcss-lib--MI3KqJJS533MwIlMHzl))，Indie Kit 幾乎只靠 Reddit 賣到約 6,000 美元（自述）([Indie Hackers](https://www.indiehackers.com/post/the-solo-founder-behind-indie-kit-and-6k-in-revenue-3eb22f1de6))。大版的規則則是把專案文關進固定日子：依非官方鏡像，**r/webdev 只在 Showoff Saturday 收專案文，其他日子刪除，商業推銷禁止**（未驗證）([r-weld 鏡像](https://r-weld.vercel.app/r/webdev))，而且有人的免費網站因為讀起來像廣告被刪([yomotherboard](https://yomotherboard.com/question/why-was-my-free-front-end-website-removed-from-showoff-saturday/))。r/reactjs 在 2021 年經版主投票設了 Portfolio Showoff Sunday 標籤([redlib 鏡像](https://redlib.hackliberty.org/r/reactjs/comments/kzmt3u/introducing_portfolio_showoff_sunday_user_flair))，但一份 2026 年的指南說它現在改成週五的推廣串([teract.ai](https://www.teract.ai/resources/reddit-marketing-developer-tools-2026))，兩者衝突，所以 r/reactjs 一定要看當下側欄再決定。同一份指南的通用守則是每則推廣配約 9 則有用留言、同一版每月最多一篇、推廣前有 500 以上留言 karma（指南建議，非版規）。它還舉了一個未具名的「免費加 Pro 的 React 元件庫」拿到 1,200 讚、1.8 萬造訪，但產品不具名、無法查證，只能當示意。

對 SunUI 的意思是：主角永遠是免費的 MIT 區塊，標題用「I built X, looking for feedback」，內文講問題與做法，不提價格與 Founding；r/tailwindcss、r/nextjs、r/SideProject 先發，r/webdev 只在週六，r/reactjs 只在指定串。液態玻璃是首選題材，因為它是唯一有兩個獨立訊號支持的題材：`liquid-glass-nav` 連兩週站內瀏覽第一，Threads 上的液態玻璃轉介文有 2.8 萬觀看（皆自有數據）。研究找不到任何具名 UI 庫 Reddit 貼文的已驗證讚數與流量，這是本段最大的不確定處。

### Show HN：用液態玻璃的技術爭論當入口

Hacker News 的數字直接取自 HN Algolia API，是本研究最可靠的一組。2023 年後 UI 庫類 Show HN 多半落在 **100 到 250 分**，例如 Flyon UI 176 分、ReverseUI 156 分、Basecoat 146 分，最高的 Performative-UI 是 1,181 分，靠的是好玩又具體的標題([HN Algolia](https://hn.algolia.com/api/v1/search?query=component%20library&tags=show_hn))。和 SunUI 最相關的是「CSS generator for a high-def glass effect」拿到 **420 分、117 則留言**，留言集中在三件事：沒有 Apple Liquid Glass 的折射與邊緣扭曲、Firefox Android 捲動卡頓、玻璃上文字對比不足([HN](https://news.ycombinator.com/item?id=44445238))。一篇正面回答這三點的「液態玻璃導覽列怎麼在手機上保持流暢」，比「75 個動畫區塊」更有機會上首頁。

HN 對付費 UI 套件的敵意要先處理掉。ReverseUI（US$50 付費動畫庫）的留言攻擊包括抄別站設計、Firefox 吃 GPU、動態過多與沒有 reduced motion、Safari 錯位、「登入才能看程式碼」被稱為暗黑模式([HN](https://hn.algolia.com/api/v1/items/43785464))；Flyon UI 被點名「大量讚美來自低 karma 帳號」([HN](https://hn.algolia.com/api/v1/items/41727621))；另有留言者說看到付費資訊被藏起來就直接關分頁([HN](https://hn.svelte.dev/item/46709543))。所以第一則留言要手寫、直接寫出 Pro 價格，免費程式碼不設任何登入，上線前在 Firefox Android 與 Safari 實測，並且**不要請 LINE 或 Threads 的朋友去投票**。沒有任何 UI 庫的 Show HN 公開過流量或銷售數字，首頁流量的第三方估計從數百到數萬都有([daily.dev](https://business.daily.dev/resources/hacker-news-marketing-developer-tools-show-hn-launch-day-sustained-coverage/))，期望要放在保守端。

### 創作者與分潤：上限最高的一步，用折扣碼起步

同類成功案例的共同形狀，是一則展示動作本身的英文發文，再被一位 React 開發者信任的帳號放大。Magic UI 的發表推文約 32 萬觀看，推文上就賣出 6,000 美元以上預購，8 天 2 萬美元以上（自述）([Product Hunt](https://www.producthunt.com/products/magic-ui))；Aceternity 的創辦人說 Product Hunt 帶來第一批用戶、Twitter 讓它傳得很快，Fireship 的影片再讓它「往四面八方」擴散（自述）([Starter Story](https://www.starterstory.com/stories/aceternity-ui))；Emil Kowalski 把 Sonner 的自然擴散歸功於 Theo 做的影片與 shadcn 的轉發([Emil Kowalski](https://emilkowal.ski/ui/building-an-animation-course))。Cue 這個印度單人 UI 庫在發表時只有約 800 位追蹤者，仍在 15 分鐘內有付費客戶、16 天 900 美元以上（自述）([Indie Hackers](https://www.indiehackers.com/product/cue-2))。SunUI 已經有導演過的宣傳片，缺的是放置與放大，不是產量。

付費贊助不適合現階段。Theo 自稱「超過一半的 React 開發者看我的影片」([t3.gg](https://t3.gg/sponsor-me))，第三方估他每支業配約 3,500 至 7,100 美元（估計）([SponsorRadar](https://sponsorradar.com/channels/t3dotgg))；YouTube 業配行情約每千次觀看 10 至 50 美元([1of10](https://www.1of10.com/blog/youtube-sponsorship-rates/))。以 US$79 的單價，這些都很可能是負報酬（推估）。可負擔的做法是送 Pro 授權加分潤：元件庫的分潤幾乎都是 **30%**，例如 Magic UI Pro([Magic UI](https://pro.magicui.design/affiliates))、Untitled UI([Untitled UI](https://untitledui.com/affiliates))、shadcnblocks 的 30 天 cookie([shadcnblocks](https://shadcnblocks.com/affiliates))。以 SunUI 價格算，創作者每筆 Founding 約得 US$24、每筆 Pro 約 US$39（推估）。分潤工具要月費（見成本決策），所以先用每位創作者一個專屬折扣碼、手動對帳；Polar 本身沒有原生分潤，但支援 3 至 256 字元的折扣碼([Polar](https://polar.sh/docs/features/discounts.md))。SHOPLINE 的折扣碼與分潤功能本研究沒有查證。研究也找不到送授權給創作者的實測轉換率，這是有根據的嘗試，不是保證。

### shadcn 生態的目錄與清單文：慢，但會累積，也是 AI 推薦的來源

競品流量的大頭是直接造訪與品牌字搜尋，不是泛關鍵字：Aceternity 直接造訪約 55%、前五自然搜尋字全是品牌名與錯拼（估計）([Semrush](https://www.semrush.com/website/aceternity.com/overview/))，React Bits 直接造訪約 58%、社群主要來自 X（估計）([Similarweb](https://www.similarweb.com/website/reactbits.dev/))。所以 Google 每週 3 次不代表 SEO 做錯，而是還沒有人知道名字。能讓名字出現的地方是生態內的清單：awesome-shadcn-ui 接受免費層真的可用、並註明付費層的 freemium 專案，經 awesomeshadcn.dev 表單提交([CONTRIBUTING](https://github.com/birobirobiro/awesome-shadcn-ui/blob/main/CONTRIBUTING.md))；「Magic UI 替代品」「best shadcn block libraries」這類第三方清單大量存在([AdminLTE](https://adminlte.io/blog/shadcn-ui-block-libraries/), [shadcndeck](https://www.shadcndeck.com/blog/shadcn-component-libraries))，是競品被比較的主要場景。

這同時是 AI 答案引擎的槓桿。Ahrefs 研究 7.5 萬個品牌，**YouTube 提及與 ChatGPT、AI Overviews 可見度的相關約 0.737，網路品牌提及約 0.66 至 0.71**，遠高於反向連結（相關非因果）([Ahrefs](https://ahrefs.com/blog/ai-brand-visibility-correlations))；llms.txt 則在約 30 萬網域的研究中找不到與 AI 引用的關係（二手）([Digital Applied](https://www.digitalapplied.com/blog/llms-txt-in-practice-adoption-evidence-2026))。就算做好，量級也小：Magic UI 這種規模每月從 ChatGPT 約數百次造訪（估計）([Semrush](https://www.semrush.com/website/magicui.design/overview/))。MCP 目錄已過度飽和，Glama 一處就列出 12 萬多個 server，且沒有任何目錄公開安裝數([DEV](https://dev.to/lei_qin_486b5f0693eac8f66/mcp-server-directories-compared-the-official-registry-glama-mcpso-mcp-market-smithery-53p))，一次性提交即可，不要期待流量。把 agent 安裝轉成付費的成熟做法是 shadcnblocks 式：Pro 走同一個 CLI，未授權時 CLI 回「需要授權」並指向購買([shadcnblocks](https://www.shadcnblocks.com/docs/shadcn-cli/overview))。SunUI 能補的是讓免費區塊本身帶一行出處，才看得到這條路有沒有轉換。

程式化 SEO 不用再擴頁。1,230 萬個程式化頁面中 96.7% 每月自然流量不到 100 次（二手）([SEO Savages](https://www.seosavages.com/lab/does-programmatic-seo-work/))，但 Magic UI 的單一元件頁確實吃到「confetti」「dropdown」這種高量通用字（估計）([Semrush](https://www.semrush.com/website/magicui.design/overview/))。SunUI 已有每區塊一頁、四語系，改標題對上通用名詞即可，而且這件事放在截止後做，因為 SEO 要數月才見效。

### X 英文帳號：必要，但八週內長不大

X 是創作者與 Product Hunt 訪客會去查的地方，所以要有，但別指望它在 01-16 前帶量。自述的成長案例多在第一個月 400 到 1,600 位追蹤者([Indie Hackers](https://www.indiehackers.com/post/how-i-grew-my-twitter-from-0-to-400-followers-in-a-month-299454ac63))，全是倖存者故事。Buffer 分析 1,880 萬則貼文：2025 年 3 月後，**一般帳號含連結貼文的中位互動是 0%**，Premium 帳號約 0.28%；影片在一般帳號約 0.25%、Premium 約 0.85%；Premium 觸及約為一般帳號 10 倍([Buffer](https://buffer.com/resources/links-on-x/))。X 高層否認降權連結([Nieman Lab](https://www.niemanlab.org/2025/10/x-makes-overtures-to-journalists-with-new-feature-designed-to-improve-reach-for-links/))，但與實測資料衝突，所以做法是原生影片、主文不放連結、連結放第一則回覆。Screen Studio 的創辦人在 0 到 2 個讚時仍每天發，直到一位知名 CEO 按讚才帶來第一批銷售([Indie Hackers](https://www.indiehackers.com/post/how-buildinpublic-brought-the-first-10-customers-for-screen-studio-and-later-became-the-main-marketing-challenge-ea7c6f0eb1))，這說明 X 的回報來自「被一位放大者看到」，與上一節的創作者策略是同一件事。X Premium 是否購買由站長決定。

### 台灣：LINE 轉換好但池子小，Threads 是觀看不是需求

Threads 的低轉換有兩層原因疊在一起。平台層：Chartbeat 資料顯示 Threads 有約 18 個月占網站轉介流量不到千分之一([Engadget](https://www.engadget.com/social-media/threads-users-still-barely-click-links-170139103.html))，Meta 還從洞察報表拿掉了連結點擊數([Engadget](https://engadget.com/2251592/threads-is-overhauling-its-in-app-analytics-with-more-details-except-for-link-clicks))。受眾層：NapoleonCat 估台灣約 1,025 萬 Threads 用戶、女性過半（估計）([NapoleonCat](https://napoleoncat.com/stats/threads-users-in-taiwan/))，Meta 的 Threads 負責人把台灣的快速成長主要歸因於 2024 選舉([MIT Technology Review](https://technologyreview.com/2024/04/02/1090518/threads-taiwan-election-politics-popular))。22.7 萬觀看換 6 次造訪（約 0.003%，自有數據）正好符合這兩層。Threads 照 Broadvize 既有排程走，用來導向 LINE 社群，不再用銷售衡量。

台灣的前端社群本來就小。研究找到的硬數字只有 Front-End Developers Taiwan 自稱 2 萬人以上（自述，未標日期）([LinkedIn](https://tw.linkedin.com/in/kevinzhuang))、iThome 鐵人賽 2025 年 902 位參賽者([iThome](https://ithelp.ithome.com.tw/ironman))。這讓台灣適合當口碑與第一批回饋，撐不起營收。對價格的心理錨點也值得利用：Founding NT$2,490 落在 Hahow 一門課的價位，而 Hahow 的購買者中曾有約 6,000 個公司統編([數位時代](https://www.bnext.com.tw/article/55870/hahow-a-round))，代表台灣公司會買開發學習產品並需要統編發票，SHOPLINE 結帳應確認能開統編。可以在 Front-End Developers Taiwan 發一篇技術分享（入社團後先看群組規則），但不要投入超過總時間的 15%。

### 日本與中國：2 月後各一次低成本測試

日本的開發者內容平台很大，Qiita 自報約 150 萬註冊會員([A-TM](https://www.a-tm.co.jp/news/58515/))，Zenn 每月約數百萬到上千萬造訪（估計，各工具不一致）([Semrush](https://cw.semrush.com/website/zenn.dev/overview))。SunUI ja 頁 0 造訪（自有數據）符合「日本開發者透過日文文章找工具，不是透過翻譯頁」的推論。一位日本獨立開發者寫道，在日本賣 app 的管道比英文市場「極其有限」([DEV](https://dev.to/ktg0215/i-started-indie-development-with-ai-building-was-easy-selling-was-100x-harder-42kg))。所以日本只在有人能校對日文時，於 Zenn 發一篇實用教學測試。

中國的 V2EX 歡迎獨立開發者發產品，但要講開發故事、不要純連結([V2EX](https://v2ex.com/t/1195356))；有一位 iOS 獨立開發者估計即刻帶來約 500 次下載，仍然虧損（自述）([V2EX](https://v2ex.com/t/844767))。收款是主要障礙：Paddle 的支付寶需要審核且必須以人民幣定價([Paddle](https://developer.paddle.com/concepts/payment-methods/alipay))，微信支付只限桌機與中國地址客戶([Paddle](https://developer.paddle.com/concepts/payment-methods/wechat-pay))，Polar 是否支援兩者本研究未查證。React Bits 有約 6% 轉介來自中國設計媒體優設網（估計）([Similarweb](https://www.similarweb.com/website/reactbits.dev/))，顯示中文設計社群會帶看的人，但能不能付款是另一回事。兩者都等到截止後。

### 免費電子報收錄：只收已經在動的東西

Tailwind Weekly 有公開投稿表單([Google Form](https://docs.google.com/forms/d/e/1FAIpQLSe4ebD1JdmEWXDSDItAAR_hLcQRaaYWbHCw2L0Y3JmZiln1OA/viewform))，但有目錄將它列為停刊，投稿前先看近期是否仍出刊([inboxreads](https://inboxreads.co/n/tailwind-weekly))。JavaScript Weekly 與 Frontend Focus 的網站沒有投稿說明，形容自己是「親手挑選」([JavaScript Weekly](https://javascriptweekly.com/))；有作者說 JavaScript Weekly 與 React Status 收錄各帶來明顯流量高峰（自述，搜尋摘要）([Indie Hackers](https://www.indiehackers.com/post/1-on-product-hunt-thanks-to-newsletters-and-good-timing-2c7d8809d9))，另一個開源專案投稿幾份 JS 電子報後兩天多了 800 星([DEV](https://dev.to/quanticdev/my-project-got-800-stars-in-two-days-on-github-47in))。編輯收的是已經在 HN、Reddit 有動靜的東西，所以投稿時間放在 Show HN 之後，並預期收錄落在 01-20 之後，訊息屆時改成 Pro。

## 停止或不要做的事

| 項目 | 原因 |
|---|---|
| 用銷售衡量 Threads、加開 Threads 產品文 | 平台轉介不到千分之一，受眾不是 React 買家 |
| 再增產新的宣傳片 | 素材已夠，缺的是英文放置與放大者 |
| 把 9:16 影片大量丟 Shorts、Reels、TikTok 期待銷售 | 與 Threads 同樣是泛受眾；研究找不到元件庫靠短影音平台賣出的證據 |
| r/webdev 非週六發專案文、同一天多版貼同一篇 | 依鏡像版規會被刪（未驗證） |
| 請 LINE、Threads 朋友去 Product Hunt 或 HN 衝票 | HN 會點名低 karma 讚美；臨時新帳號集中投票可能被降權（推估） |
| 公開顯示「0 / 100」或每位訪客重設的倒數 | 反向社會證明；假倒數會失去買家 |
| 再延一次 Founding、農曆新年打折 | 毀掉期限與「最低價」承諾的可信度 |
| 免費程式碼加登入牆 | HN 視為暗黑模式 |
| 為 MCP 目錄、llms.txt 投入額外時間 | 無證據帶來 AI 推薦或流量 |
| 擴充 ja 頁翻譯 | ja 頁 0 造訪，日本靠日文文章而非翻譯頁 |
| 上 AppSumo 或任何低價 bundle | 價格錨點被拉低，買家是優惠獵人 |

## 需要站長決定的成本項目

| 項目 | 價格（來源） | 建議 |
|---|---|---|
| X Premium | 月費，以 X 當下標價為準（本研究未查價）；Buffer 實測 Premium 觸及約 10 倍([Buffer](https://buffer.com/resources/links-on-x/)) | 若決定把 X 當主力英文帳號，這是最值得考慮的一筆；不買則接受觸及低 |
| 分潤管理工具 | Rewardful 每月 US$49 起([Rewardful](https://www.rewardful.com/pricing-old))；Dub Partners 約每月 US$75 起（Dub 自家比較頁）([Dub](https://dub.co/compare/rewardful))；Referly 每月 US$90 加 5%（競品說法，未驗證）([Referly](https://www.referly.so/pricing/dub-pricing)) | 有 10 筆以上分潤成交前不買，改用折扣碼手動對帳 |
| 分潤佣金本身 | 每筆 30%（業界常態） | 只在成交後支付，屬營收成本，建議採用 |
| 付費電子報版位 | React Status 分類廣告 US$200、主贊助 US$1,265；Frontend Focus 分類 US$180；JavaScript Weekly 主贊助 US$3,680([hackmamba](https://hackmamba.io/tech-influencer-marketing/developer-newsletters-to-sponsor/)) | 前 10 筆付費前不買；若要試，只試一個 US$200 級分類廣告 |
| 小型電子報或創作者媒合平台 | Passionfroot 抽 15%([Passionfroot](https://help.passionfroot.me/creators/getting-started/pricing))；1 千至 4.9 千觸及的電子報平均約 US$217([Passionfroot 價格指南](https://files.tryflowdrive.com/293/file-d1af3435-221b-4da4-b1de-4e3aa34a81b6_Passionfroot-Pricing-Guide.pdf)) | 暫不 |
| YouTube 業配 | 每千次觀看約 US$10 至 50([1of10](https://www.1of10.com/blog/youtube-sponsorship-rates/))；Theo 估計每支 US$3,500 至 7,100（估計）([SponsorRadar](https://sponsorradar.com/channels/t3dotgg)) | 不買，改送授權 |
| Email 工具超出免費額度 | Kit 免費到 1 萬人([Kit](https://help.kit.com/en/articles/16627071))；Resend 付費每月 US$20 起([Resend](https://resend.com/pricing.md)) | 用 Kit 免費方案，預期不會超量 |
| Product Hunt 發表代辦、付費影片 | 前一份報告：TeamOut 花 1.5 萬美元換約 100 位新用戶([BTR Growth](https://btrgrowth.com/blog/what-a-product-hunt-launch-is-worth-in-2026)) | 不買 |
| V2EX PRO 置頂、Zenn 付費書 | V2EX 有付費置頂([V2EX](https://v2ex.com/t/478544))；Zenn 收 3.6% 金流費加 10% 平台費([Zenn](https://zenn.dev/terms/transaction-law)) | 2 月前不考慮 |

## 結論

這份研究把 SunUI 的行銷問題從「哪個通路最好」改寫成「怎麼讓五天的流量高峰不白白流走」。現有數據已經回答了前一個問題：觀看量不是瓶頸（Threads 一週 22.7 萬），對的受眾才是；LINE 的 17 比 17 證明熟人管道轉換好，但池子太小。真正會決定 01-20 結果的，是三個在 01-16 前就必須完成的基礎建設：一個能讓美元買家順利付款的結帳、一個掛在每頁的 email 表單、一篇能在 HN 正面回應液態玻璃爭議的技術文。這三件都不花錢，卻比任何一則貼文更關鍵。

更長期的意涵是，SunUI 的對手在 AI 時代改成「被提及的次數」。AI 引擎推薦的、Google 品牌字搜尋的、創作者影片裡出現的，都是同一個變數：別人在別的地方說了 SunUI 的名字。llms.txt 與 MCP 讓已經在用的 agent 方便取用，卻不會讓新的人知道你；清單文收錄、一位放大者的轉發、一篇上了 HN 首頁的技術文，才會。所以 2 月 15 日檢查點之後，無論付費數字如何，衡量行銷的主要指標都應該從「造訪數」換成「本月新增了幾個第三方提及」。
