# 搜尋、AI 答案引擎、目錄與 agent 分發管道：UI 元件庫在 2025-2026 怎麼被找到（擷取日 2026-12-19）

範圍：Google SEO、AI 答案引擎（ChatGPT、Claude、Perplexity、Gemini、AI Overviews）、開發者目錄與上架平台、MCP 目錄與 agent 分發。SunUI 現況（由委派者提供，非本研究查證）：shadcn 官方 registry 目錄每週約 12 個英文訪客、Google 每週約 3、AI 助理每月 0 至 6。
先前筆記已涵蓋 shadcn registry 收錄數（673 個，2026-12-19）、Tailwind 文件站流量下滑與 llms.txt 爭議、npm 下載量，見 `元件庫競品與商業決策研究/market_buyers.md`、`SunUI 商業化深度規劃/ai_shadcn_trends.md`，本檔不重複。

標示：【一手】官方或工具頁直接讀到；【估計】Semrush／Similarweb 等第三方流量估計，非實測；【二手】部落格轉述。

## 1. 競品流量從哪來：關鍵字與頁面類型

### Takeaway
競品流量的大頭是「直接造訪」與「品牌字搜尋」，不是泛關鍵字：Aceternity、Magic UI、React Bits、21st.dev 的直接造訪都在 50 至 62%，前幾名自然搜尋字幾乎全是自家品牌名。泛關鍵字流量確實存在（Magic UI 靠元件頁吃到 "confetti"、"dropdown"；React Bits 吃到 "swarm cursor"），但只占小比例；Magic UI 另外養了 164 篇 SEO 部落格文。品牌字的量來自社群曝光（X、YouTube）與口碑，SEO 是放大器而非起點。

### Cited Findings
- Aceternity（aceternity.com），2026-11：約 42.7 萬次造訪、每次 7.67 頁、停留 6 分 23 秒；直接 55.36%、google.com 19.67%；自然搜尋流量 1.775 萬；美國前五自然字全是品牌字及錯拼（"aceternity ui" 2,400 量、"acernity ui" 880、"aceternity" 880、"acternity" 260），前五字合計約 65% 自然流量；反向連結 3.1 萬、引用網域 4,740、Authority Score 36【估計】，來源：[Semrush aceternity.com](https://www.semrush.com/website/aceternity.com/overview/)
- 同站較早期 Similarweb（2026-03）：42.19 萬造訪，自然搜尋約占桌機 47%【估計，與 Semrush 口徑不同，數字衝突】，來源：[Similarweb aceternity.com](https://www.similarweb.com/website/aceternity.com/)
- Magic UI（magicui.design），2026-11：約 35.9 萬造訪（月增 22%）、自然搜尋流量 3.06 萬；直接 49.61%、google.com 21.74%；前五自然字："magic ui"（2,900 量，第 1 名，38%）、"magic ui:"（720）、"confetti confetti"（27,100 量，第 5 名，3.12%）、"magic.ui"、"dropdown"（4,400 量，第 4 名，1.73%）；反向連結 4 萬、引用網域 6,370【估計】，來源：[Semrush magicui.design](https://www.semrush.com/website/magicui.design/overview/)
- React Bits（reactbits.dev），2026-11：約 94.1 萬造訪（月增 10%）；直接 57.9% 居首，自然搜尋第二、自然社群第三（社群主要來自 X，其次 YouTube、Facebook）；前幾名關鍵字 "react bits"、"reactbits"、"reactbits dev"、"swarm cursor"、"reactbit"，共約 1,500 個關鍵字；國家：印度 17.18%、美國 12.16%、巴西 11.26%、中國 6.79%；可見的轉介站包括 uisdc.com（中國設計媒體）6.17%、templens.com 4.02%【估計】，來源：[Similarweb reactbits.dev](https://www.similarweb.com/website/reactbits.dev/)
- 21st.dev，2026-11：約 200 萬造訪（月增 17%）；直接 61.7%；前幾名關鍵字全是品牌（"21st dev"、"21dev"、"21st"）共約 4,200 個關鍵字；轉介站含 vc.ru 3.34%、stork.ai 2.84%、daily.dev 2.79%；社群主要來自 X、YouTube【估計】，來源：[Similarweb 21st.dev](https://www.similarweb.com/website/21st.dev/)
- Magic UI 部落格共 164 篇，類型包括 best-of 清單（"12 Best Tailwind CSS Template Kits"、"43 Best Landing Page Examples"）、比較文（"Mantine vs Chakra"、"Tailwind vs Bootstrap"）、教學（"Build a Dropdown in React JS From Scratch"）、元件關鍵字文（"A Practical Guide to the Tailwind CSS Button"、"css loading animation"）【一手】，來源：[magicui.design/blog](https://magicui.design/blog)
- Magic UI 也自己寫「React animation libraries」清單文，出現在這類查詢的搜尋結果裡【一手】，來源：[Magic UI blog: react animation libraries](https://magicui.design/blog/react-animation-libraries)
- 「Magic UI 替代品」「shadcnblocks 替代品」這類 alternatives 頁由第三方網站大量產出，是競品被比較、被列入的主要場景【一手，頁面存在】，來源：[designrevision: Magic UI Alternatives](https://designrevision.com/alternatives/magic-ui.md)、[designprompts: Shadcnblocks alternatives](https://designprompts.dev/blog/shadcnblocks-alternatives)、[AdminLTE: 13 Best shadcn/ui Block Libraries 2026](https://adminlte.io/blog/shadcn-ui-block-libraries/)、[shadcndeck: 21 Best Shadcn Component Libraries](https://www.shadcndeck.com/blog/shadcn-component-libraries)

### Inferences
- 對 SunUI 而言，「每週 Google 3 訪」並不代表 SEO 做錯，而是品牌字搜尋量近零。競品 Google 流量多半是品牌字，先有人知道名字才有搜尋。品牌曝光（X、YouTube、被列入清單）比寫泛關鍵字文更優先。
- 泛關鍵字唯一被證實有效的頁面型態是「單一元件頁對上高量通用字」（Magic UI 的 confetti 頁、dropdown 頁；React Bits 的 swarm cursor）。SunUI 的 block 頁若標題與 H1 用「通用名詞 + react/tailwind」（例如 animated pricing table react），有機會吃到長尾，但量級預期是每頁每月個位數到數十。
- Magic UI 的 164 篇部落格看起來大多是外包或 AI 量產的泛前端文，主要價值可能是讓品牌出現在更多「best X」查詢與 AI 引用來源中，而非直接轉換（推論，無轉換數據）。

### Gaps
- shadcnblocks、Origin UI（originui.com）的 Semrush 公開頁回 404，未取得流量與關鍵字。
- 無法取得競品「頁面層級」的流量排名（哪一類頁面帶最多自然流量），公開頁只給前五關鍵字。
- 所有數字為第三方估計，Semrush 與 Similarweb 對同站的口徑差很多，只能看量級與結構。

## 2. GEO：什麼讓網站被 ChatGPT、Perplexity、Claude、AI Overviews 引用

### Takeaway
目前最強的公開證據是「品牌在網路上被提及的次數」（尤其 YouTube 提及），相關係數約 0.66 至 0.74，遠高於反向連結；llms.txt 沒有被證實能提升引用。Reddit 是 Perplexity 的重要來源，但在 ChatGPT 的比重忽高忽低。競品實際從 AI 平台拿到的流量約占總流量 2 至 3%，ChatGPT 與 Gemini 為主。

### Cited Findings
- Ahrefs 2025-12 研究 75,000 個品牌：YouTube 提及（影片標題、逐字稿、描述出現品牌名）與 ChatGPT、AI Mode、AI Overviews 可見度的 Spearman 相關約 0.737，為最強因子；網路品牌提及約 0.66 至 0.71；三個 AI 提到的品牌高度重疊（0.779）；作者強調是相關非因果【二手，Ahrefs 自家研究】，來源：[Ahrefs: AI brand visibility correlations](https://ahrefs.com/blog/ai-brand-visibility-correlations)、[The Next Web 報導](https://thenextweb.com/news/ahrefs-youtube-mentions-ai-visibility-brand-search)
- Ahrefs 較早研究（AI Overviews）：品牌網路提及相關 0.664，反向連結相關弱得多；提及量前 25% 的品牌平均 169 次 AI Overview 提及，50 至 75% 組只有約 14 次；26% 品牌在 AI Overviews 完全沒被提到【二手】，來源：[Ahrefs: AI Overview brand correlation](https://ahrefs.com/blog/ai-overview-brand-correlation/?app=wp)
- Reddit 被引用比例：Profound 分析 6.8 億次引用（2024-08 至 2025-06），Reddit 占 Perplexity 全部引用 6.6%（但占其前十來源的 46.7%），占 ChatGPT 全部引用 1.8%（Wikipedia 7.8%）；Semrush 追蹤 ChatGPT 回答中含 Reddit 的比例從 2025-08 初約 60% 跌到 9 月中約 10%；常被轉述的 40.1% 是「含 Reddit 連結的回答比例」，分母不同【二手，多為 SEO 廠商部落格轉述】，來源：[Strivelabs: What LLMs Actually Cite](https://strivelabs.ai/blog/llm-citation-sources/)、[quickseo: Reddit AI visibility](https://quickseo.ai/blog/how-reddit-affects-ai-visibility-2026)、[Mentionova](https://mentionova.com/blog/reddit-ai-citation-statistics)
- 僅 11% 網域同時被 ChatGPT 與 Perplexity 引用（5WPR Index）【二手】，來源：[Loudspeaker: 24 LLM Citation Statistics](https://loudspeakermarketing.com/blog/llm-citation-statistics.html)
- llms.txt：SE Ranking 2025-11 研究約 30 萬網域（約 10% 有 llms.txt），相關檢定與機器學習模型都找不到 llms.txt 與 AI 引用頻率的關係；另有爬蟲日誌研究稱 97% 有效 llms.txt 在研究月份內零請求；Google 表示 Search（含生成式功能）不使用 llms.txt【二手，未讀原始報告】，來源：[Digital Applied: llms.txt in Practice](https://www.digitalapplied.com/blog/llms-txt-in-practice-adoption-evidence-2026)、[yabado: llms.txt explained](https://yabado.ai/zine/llms-txt-explained)、[Pixis: Does llms.txt help AI citations](https://pixis.ai/blog/does-llms-txt-help-ai-citations-what-the-evidence-actually-shows/)
- 競品從 AI 平台拿到的流量（2026-11 單月占總流量）：Aceternity：ChatGPT 1.447%、Gemini 0.919%、Perplexity 0.083%；六個月累計 ChatGPT 5K、Gemini 3K、Perplexity 302【估計】，來源：[Semrush aceternity.com](https://www.semrush.com/website/aceternity.com/overview/)。Magic UI：ChatGPT 1.322%、Gemini 1.078%、Perplexity 0.231%、Claude 0.126%；六個月 ChatGPT 4K、Gemini 3K、Perplexity 695、Claude 380【估計】，來源：[Semrush magicui.design](https://www.semrush.com/website/magicui.design/overview/)
- 搜「best react animation library」類查詢時出現的來源以清單文為主（DEV、Medium、WrapPixel、Syncfusion、pkgpulse、Magic UI 自家部落格），反覆被列出的是 Magic UI、Aceternity、React Bits【一手，搜尋結果；未能取得 ChatGPT 實際引用】，來源：[WrapPixel](https://www.wrappixel.com/animated-ui-component-libraries/)、[pkgpulse: React Bits vs Aceternity vs Magic UI 2026](https://www.pkgpulse.com/guides/react-bits-vs-aceternity-magic-ui-2026)、[DEV: Top animated UI component libraries](https://dev.to/codedthemes/top-animated-ui-component-libraries-for-react-1383)
- Google AI Overviews 壓低點擊：Ahrefs 2025-04 估第一名 CTR 降約 34.5%；2026-02 更新（2025-12 資料）估降 58%，第一名 CTR 從 0.073 到 0.016；Seer、Kevin Indig、Authoritas 報告類似 47 至 65% 降幅；屬相關非因果【一手，Ahrefs】，來源：[Ahrefs: AI Overviews reduce clicks by 58%](https://ahrefs.com/blog/ai-overviews-reduce-clicks-update)

### Inferences
- SunUI 要被 AI 推薦，最可能有效的槓桿是「讓名字出現在別人寫的地方」：YouTube 影片（自家宣傳片的標題與描述也算提及）、第三方清單文、Reddit 討論、GitHub awesome 清單。llms.txt 與 MCP 可以留著（成本低、對已安裝 agent 有用），但不要期待它帶來 AI 答案引擎的推薦。
- 即使做得好，AI 答案引擎的導流量級也小：Magic UI 這種規模每月 ChatGPT 約 700 次左右（六個月 4K 推算）。SunUI 目前每月 0 至 6 次，若做到品牌被清單文收錄，合理預期是每月數十次，不會成為主管道（推論）。
- 資訊型查詢（"how to animate X"）被 AI Overviews 吃掉點擊，寫教學文拿 Google 流量的報酬在下降；元件展示頁與品牌字較不受影響（推論）。

### Gaps
- 找不到針對「開發者工具／元件庫」類別的 AI 引用研究；上面的研究都是跨產業。
- 沒有直接證據顯示 MCP server 或 agent skill 會讓 ChatGPT／Perplexity 在答案中推薦該品牌。

## 3. 會帶真實流量的目錄與清單

### Takeaway
對元件庫最有效的「目錄」是生態系內部的：shadcn registry 目錄、awesome-shadcn-ui（約 1.8 萬至 2.1 萬星）、第三方「best shadcn libraries／alternatives」清單文、以及 daily.dev、uisdc 這種開發者／設計媒體。一般上架平台（Uneed、DevHunt、Microlaunch、Peerlist）的流量數字多為自報或估計，量級小，適合拿反向連結與一次性曝光，不是持續管道。

### Cited Findings
- shadcn 官方 Registry Directory 透過對 shadcn-ui/ui repo 發 PR、把項目加入 directory.json 收錄【一手】，來源：[shadcn Registry Index docs](https://ui.shadcn.com/docs/registry/registry-index)、[ui.shadcn.com/directory](https://ui.shadcn.com/directory)
- awesome-shadcn-ui（birobirobiro）星數：一處列 21k、Trendshift 列 18,320（不同日期快照，數字衝突）【二手】，來源：[GitHub birobirobiro/awesome-shadcn-ui](https://www.github.com/birobirobiro/awesome-shadcn-ui)、[Trendshift](https://trendshift.io/repositories/303256)；另有 2-fly-4-ai/awesome-shadcnui 自稱最大清單，來源：[GitHub 2-fly-4-ai/awesome-shadcnui](https://github.com/2-fly-4-ai/awesome-shadcnui)
- 21st.dev 也寫了 shadcn registry directory 的介紹文，顯示 registry 本身成為一種被聚合的內容【一手】，來源：[21st.dev blog: shadcn registry directory](https://21st.dev/blog/shadcn-registry-directory)
- 實際轉介給競品的網站：React Bits 有 uisdc.com（優設網）6.17%、templens.com 4.02%；21st.dev 有 vc.ru 3.34%、stork.ai 2.84%、daily.dev 2.79%【估計】，來源：[Similarweb reactbits.dev](https://www.similarweb.com/website/reactbits.dev/)、[Similarweb 21st.dev](https://www.similarweb.com/website/21st.dev/)；stork.ai 也出現在 Aceternity 與 Magic UI 的 AI 平台來源中（約 0.19 至 0.24%）【估計】，來源：[Semrush magicui.design](https://www.semrush.com/website/magicui.design/overview/)
- 上架平台流量（多為自報或估計，互相矛盾）：Uneed 自報每月 12.5 萬訪客，另一處列 2.2 萬；某排名估中位每月點擊 Peerlist 80,645、Uneed 5,720、DevHunt 2,652、MicroLaunch 1,197（方法未公開）；2025 年一份清單列 Peerlist 每月 18.8 萬、BetaList 9.65 萬【二手／估計】，來源：[LaunchList: 12 Product Hunt Alternatives](https://getlaunchlist.com/blog/product-hunt-alternatives)、[zplatform: Best places to launch](https://zplatform.ai/best-ai-tools/best-places-to-launch-your-ai-tool/)、[California Bulletin](https://californiabulletin.substack.com/p/best-producthunt-alternatives-for)
- 形式差異：Uneed 每日榜、Peerlist Launchpad 每週、DevHunt 每週且要 GitHub 驗證（多篇文章稱對開發工具轉換較好，但無實測數據）、Microlaunch 給約一個月曝光【二手】，來源：[Huzzler: best launch websites](https://huzzler.so/blog/best-product-launch-websites)、[saascity: Uneed alternatives](https://saascity.io/uneed-alternatives)

### Inferences
- 優先順序建議（推論）：(1) 主動聯絡寫「best shadcn block libraries」「Magic UI alternatives」「animated UI libraries」的清單作者（AdminLTE、shadcndeck、designrevision、WrapPixel、pkgpulse、DEV 作者）請求收錄，這同時服務 Google 與 AI 引用；(2) 發 PR 進 awesome-shadcn-ui；(3) daily.dev 發文、uisdc 這類中文設計媒體（React Bits 的經驗顯示中文設計社群會帶量，SunUI 有繁中、簡中語系）；(4) DevHunt、Uneed、Peerlist 在 PH 上線週附帶做，當作反向連結。
- SaaSHub、AlternativeTo、There's An AI For That、BetaList 對元件庫的實際導流本研究找不到證據，列為低優先。

### Gaps
- 找不到 ui.shadcn.com 目錄、awesome 清單、CodePen、Dribbble、Behance、uiverse 對單一元件庫的實際轉介數字。
- 找不到元件庫在 Uneed、DevHunt、Peerlist 上架後的公開成效 postmortem。

## 4. MCP 目錄、agent 分發，以及把 agent 安裝轉成付費

### Takeaway
MCP 目錄已經過度飽和（Glama 收錄 6.8 萬至 12.4 萬、官方 registry 數萬筆），列進去只是基本盤，不會帶來可觀發現量，且 Smithery 已併入 Arcade、連線服務 2026-10-31 終止。對元件庫真正有效的 agent 分發是 shadcn CLI 的 namespace registry（`@sunui/...`），付費轉換的成熟作法是 shadcnblocks 式：Pro 區塊走同一個 CLI，以環境變數 API key 驗證，未授權時 CLI 回錯誤訊息導向購買。

### Cited Findings
- MCP 目錄規模：Glama 2026-11-20 顯示 124,343 個 server（另一來源稱約 6.76 萬）、mcp.so 約 2 萬、PulseMCP 約 1.2 萬；官方 MCP Registry 2026-10-07 為 40,528 個（另一來源稱約 9,652）；官方 registry 只存 metadata、仍在 preview，被其他目錄當上游資料源【二手，數字衝突】，來源：[DEV: MCP server directories compared](https://dev.to/lei_qin_486b5f0693eac8f66/mcp-server-directories-compared-the-official-registry-glama-mcpso-mcp-market-smithery-53p)、[Unyly](https://unyly.org/mcp-directories)、[saascity: MCP directories](https://saascity.io/mcp-server-directories)
- Smithery 已併入 Arcade，連線服務 2026-10-31 結束；2026-03 一次抽樣掃描發現其目錄 22% server 有資安問題【二手】，來源：[agentopsguide: Smithery vs Glama vs official registry](https://agentopsguide.com/smithery-vs-glama-vs-official-mcp-registry/)、[automationswitch](https://automationswitch.com/ai-workflows/where-to-find-mcp-servers-2026)
- 沒有任何目錄公開安裝數或流量數字【二手，來源明確指出】，來源：同上 [DEV 比較文](https://dev.to/lei_qin_486b5f0693eac8f66/mcp-server-directories-compared-the-official-registry-glama-mcpso-mcp-market-smithery-53p)
- shadcn CLI 3.0 起支援 namespace registry 與私有 registry 驗證（Bearer token、API key header、query 參數），設定寫在 components.json，密鑰放環境變數【一手】，來源：[shadcn registry authentication](https://ui.shadcn.com/docs/registry/authentication)、[shadcn changelog CLI 3.0 + MCP](https://ui.shadcn.com/docs/changelog/2025-08-cli-3-mcp)；2026-08 起 GitHub registry 支援私有 repo【一手】，來源：[shadcn changelog 2026-08](https://ui.shadcn.com/docs/changelog/2026-08-private-github-registries)
- shadcnblocks 的付費流程：在 Dashboard 建 API key，存成 `SHADCNBLOCKS_API_KEY`，用 `npx shadcn add @shadcnblocks/<block>` 安裝 Pro；未設定時 CLI 顯示 "Authentication required for pro blocks"【一手，官方文件】，來源：[shadcnblocks docs: shadcn CLI](https://www.shadcnblocks.com/docs/shadcn-cli/overview)、[shadcnblocks blog: private registry](https://www.shadcnblocks.com/blog/private-shadcn-registry)；Creative Tim 採同一模式【一手】，來源：[Creative Tim registry docs](https://www.creative-tim.com/ui/docs/registry)
- 21st.dev 的 21st MCP（原 Magic MCP）讓 agent 搜尋、生成其元件，免費加月費方案；21st.dev 本身每月約 200 萬造訪，直接占 61.7%【一手定價頁／估計流量】，來源：[21st.dev pricing](https://21st.dev/pricing)、[Similarweb 21st.dev](https://www.similarweb.com/website/21st.dev/)

### Inferences
- SunUI 已具備 MCP、skill、llms.txt，再多上架 Glama、mcp.so、官方 MCP registry 成本低（一次性提交），值得做但只當「被找得到」，不期待流量（推論）。
- 「agent 安裝了免費 block 卻不到站」是結構性的，轉換要靠安裝物本身帶訊息（推論，以下為具體可做項）：
  - 免費 block 的 registry JSON 或檔頭註解帶一行出處與對應 Pro 場景網址（例如「此元件取自 Pro 場景 X，完整場景見 URL」），agent 常會把註解留在使用者專案中，使用者在編輯器看得到。
  - MCP `search_blocks` 結果在相符時附上 Pro 場景的名稱與一句說明（只給描述與連結，不給原始碼，符合 AGENTS.md 的 Pro 規則）。
  - Pro 走 `@sunui` namespace + 授權 header，未授權時錯誤訊息清楚寫購買網址與價格，仿 shadcnblocks。
  - 在網站的 analytics 標記來自 registry 安裝的 UTM（例如註解中連結帶 `?ref=registry`），才能衡量這條路的轉換。
- Cursor directory、v0／Lovable／Bolt 社群模板：本研究未找到元件庫靠這些得到可量化流量的證據（見 Gaps）。

### Gaps
- 未找到 Cursor directory、v0 community、Lovable／Bolt 模板庫對元件庫的導流或轉換數據。
- 未找到任何元件庫公開「CLI／registry 安裝轉付費」的轉換率。

## 5. 反向連結與程式化 SEO

### Takeaway
程式化 SEO（每個元件一頁）在元件庫圈是基本配備，但通用證據顯示絕大多數程式化頁面流量極低（96.7% 每月 100 次以下），價值集中在少數對上真實搜尋量的頁面。競品反向連結量級約 3 至 4 萬條、4,700 至 6,400 個引用網域，主要來自清單文、目錄與自身 GitHub 熱度。

### Cited Findings
- 1,230 萬個程式化頁面的分析：96.7% 每月自然流量 100 次以下【二手，SEO 廠商研究】，來源：[SEO Savages: Does programmatic SEO work](https://www.seosavages.com/lab/does-programmatic-seo-work/)
- 512 頁的 18 個月案例：87% 頁面 90 天內被索引、40% 進到第一頁【二手】，來源：[thestacc: programmatic SEO case study](https://thestacc.com/blog/programmatic-seo-case-study/)；另一新網域約 8,000 頁案例達每月 3.4 萬自然流量，但平均排名 11.4（多在第二頁）【二手】，來源：[seoskit](https://seoskit.com/case-studies/programmatic-seo)
- 賣 Tailwind 元件套件的文章指出 SEO 要 6 至 12 個月才能排上有用的字，建議專注利基而非泛元件堆疊【二手】，來源：[jakeinsight](https://jakeinsight.com/side-income/2026-04-23-sell-prebuilt-tailwind-ui-component-libraries/)
- 反向連結量級：Aceternity 3.1 萬條、4,740 引用網域（11 月連結數月增 63%）；Magic UI 4 萬條、6,370 引用網域；兩者 Authority Score 皆 36【估計】，來源：[Semrush aceternity.com](https://www.semrush.com/website/aceternity.com/overview/)、[Semrush magicui.design](https://www.semrush.com/website/magicui.design/overview/)
- Magic UI 有元件頁排上 "confetti"（27,100 量，第 5 名）、"dropdown"（4,400 量，第 4 名），證明單一元件頁能吃到高量通用字【估計】，來源：[Semrush magicui.design](https://www.semrush.com/website/magicui.design/overview/)

### Inferences
- SunUI 已有每個 block 一頁、四語系；與其新增頁面，不如優化現有頁面的標題與描述去對上通用名詞（"animated pricing section"、"react confetti"、"tailwind testimonial marquee"），並把「替代品／比較」頁限縮在誠實的少數幾頁（例如 SunUI vs Magic UI 的動態風格差異），因為第三方 alternatives 頁已大量存在、AI 引擎會引用它們（推論）。
- 反向連結最可行來源：清單文收錄、awesome 清單 PR、shadcn 目錄（已在）、GitHub 公開 repo 的星數與 README（Aceternity、Magic UI 的連結量多半與其 GitHub 曝光相關，此為推論，未驗證）。
- 非英文語系頁面（zh-TW、zh-CN、ja）競爭較少，是少數 SunUI 有結構優勢的 SEO 面向，但需要查中文、日文實際搜尋量（未查）。

### Gaps
- 找不到元件庫本身的程式化 SEO 流量案例（只有其他產業）。
- 未查中文、日文元件相關關鍵字的搜尋量。
- Origin UI、shadcnblocks 的反向連結數據未取得。
