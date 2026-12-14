# dinggao.design 參考分析與取捨（2026-12-14）

使用者要求：全面檢視 https://dinggao.design/ ，複製、製作到 SunUI。

## 1. 它是什麼

- 同類商業產品：434 個單檔 HTML 動效（12 個免費 MIT、422 個 Pro），另有 8 組手機 App 介面。月費 $9、年費 $39、終身 $49。
- 分類：UI 動效 408、Apple UI 18、App UI 8。另有 20 篇設計規範、130 個 UI 術語、MCP server、四種組合包、許願池。
- 視覺：黑或白的單色底，加冷藍光暈；招牌是 WebGL2 折射玻璃與儀表類控制項。

## 2. 能拿什麼、不能拿什麼

| 範圍 | 授權 | 我們的做法 |
|---|---|---|
| 12 個免費元件 | MIT，可改可商用，要保留授權聲明 | 讀過原始碼，只取概念，程式重寫 |
| 422 個 Pro | 條款禁止重新包裝成競爭的 UI kit | 不取得、不還原原始碼，也不逐件仿製 |
| 品牌、文案、圖片 | 對方所有 | 不使用 |

## 3. 免費 12 件與 SunUI 的對照

| 對方 | SunUI 既有 | 決定 |
|---|---|---|
| Precision Damped Dial | 沒有旋鈕 | 做：`precision-dial` |
| Liquid Glass Segmented Capsule | `sliding-tabs`（無折射） | 做：`liquid-controls` 的 `LiquidSegment` |
| Liquid Glass Fluid Toggle | `anime-toggle`、`aura-toggle`（風格不同） | 做：`liquid-controls` 的 `LiquidSwitch` |
| Liquid Glass Floating Dock | `glow-dock` | 併入 `LiquidSegment` 的 `iconOnly` |
| Specular Command Bar | `command-palette`、`ask-ai-halo` | 不做 |
| Orbital Magnifier、Dual-Droplet Lens | `glass-lens-hero` | 不做 |
| Dynamic Island Morph | `order-island`、`glow-dock` | 不做 |
| Vernier Scrubber | `dial-scrubber` | 不做 |
| Morphing Action Pill | `liquid-glass-recorder`、`loading-button` | 不做 |
| Harmonic Wave Field | `point-cloud`（含 wave） | 不做 |
| Gyroscopic Resonator | 無 | 不做：純裝飾循環加光暈，違反 DESIGN.md 第 2、5 節 |

## 4. 我們的版本差在哪

- 對方的免費版是示範頁：文字畫死在 canvas，沒有鍵盤、無障礙語意、表單值或主題色，每個元件一個 WebGL context。
- `liquid-controls` 全頁共用一個 WebGL canvas，靜止時不重繪，讀買家的主題色與字體；沒有 WebGL 2 時退回 CSS。
- 外觀照 DESIGN.md：光從正上方、一處品牌色，沒有藍色光暈與彩色陰影。
- 免費型錄凍結到 2027-01-12，所以兩個區塊都是 Pro。

## 5. 值得學的產品做法（未做）

- 設計規範頁用「錯誤對照正確」的並排畫面，每條附可複製的指令。SunUI 已有 `/docs/motion`，可以考慮同樣的呈現。
- 許願池讓付費會員投票下一批元件。

## 6. 第二批：表單與預訂

比對 422 個項目的公開名稱與標籤，先補 SunUI 最缺的表單與預訂控制項。只參考「有這種功能」，設計與程式都是自己的。五個都是 Pro。

| 元件 | 我們的重點 |
|---|---|
| `wheel-picker` | 真正的捲動容器，手機用原生慣性；滑鼠可拋，跳過額滿的選項 |
| `slide-confirm` | 推到底才送出，原位顯示等待與結果，失敗退回；鍵盤按兩次 |
| `date-range` | 已訂的夜晚不能跨過但可當退房日，守住最少晚數，兩端可拖 |
| `seat-picker` | 以人數選相連座位，`bestSeats` 找最佳位置 |
| `signature-pad` | 墨水由濕轉乾，可改打字，輸出 SVG 與 PNG |

## 7. 第三批：AI 介面與清單操作

做法同第二批，五個都是 Pro。

| 元件 | 我們的重點 |
|---|---|
| `agent-run` | 每一步是串在桿上的金屬珠，做完收成一行；要動手前先問允許或拒絕 |
| `cited-answer` | 指到編號就標出它佐證的那句話，卡片在編號之間滑動；支援串流中的文字 |
| `context-meter` | 圓環顯示用量，點開看各部分占多少，可壓縮對話 |
| `swipe-actions` | 拉一點露出按鈕，拉到底直接執行；鍵盤 Tab 也能打開 |
| `task-board` | 滑鼠拖曳、手機長按、鍵盤都能搬卡片；超過上限時數字變琥珀色 |

## 8. 還沒做、SunUI 也沒有的

- 資料表：排序表頭、批次操作列、欄位顯示、行內狀態
- 清單與排版：分割窗格、檔案樹
- 其他輸入：標籤輸入、國碼電話、卡號欄、密碼強度、色環、貝茲曲線

## 9. 順便發現

Tailwind v4 的 `outline-none` 會讓同一元素的 `focus-visible:outline-2` 畫不出來。新元件已修。舊元件 `jobs-tray`、`quota-meter`、`lookbook-expand-hero`、`collection-accordion` 的原始碼有同樣寫法，還沒在瀏覽器確認，也還沒改。
