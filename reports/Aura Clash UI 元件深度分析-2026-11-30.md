# Aura Clash UI：深度分析與做成 SunUI 元件的規劃（2026-11-30）

> 來源：https://aura-clash-ui.vercel.app/gallery/ ，原始碼 github.com/finktheartist/aura-clash-ui（MIT，2026-11-28 建立，兩天 90 星）。
> 讀過：README、`hold/` `copy/` `dropzone/` `toast/` 的 README、`src/` 結構與行數；在瀏覽器逐一觸發十二個元件的示範，在打擊格與落定格截圖。
> 對照：`apps/web/DESIGN-anime.md`、`reports/動漫作畫特效元件深度分析與完整規劃-2026-11-26.md`、`registry/free/anime-*`、Pro `anime-preregister`。

## 1. 一句話結論

**這是 Sakuga VFX 的同一位作者兩天後出的第二版**，也就是 SunUI anime 系列當初參考的那一份的升級。十二個裡有九個 SunUI 已經有對應；真正新的只有三個：**長按確認、複製按鈕、檔案拖放**，外加兩個值得吸收的手法：**「一拍二」影格模式**與**通知的切入條加斬斷關閉**。

不要照它的樣子做：它的招牌是紫色發光、HDR 火焰、玻璃折射，全部違反 `DESIGN-anime.md` 的「雙色加一條線，沒有漸層、沒有模糊」。拿它的**節拍與機制**，用 SunUI 的墨線硬影重畫。

## 2. 它是什麼

| 項目 | 內容 |
|---|---|
| 形式 | 十二個 Web Component（`<aura-button>` 等），每個一個 ES 模組，也能 `npx shadcn add finktheartist/aura-clash-ui/button` |
| 繪製 | WebGL2 著色器畫氣場、火焰、光束；Canvas2D 畫作畫線條（階梯閃電、新月斬、水晶碎裂、翻滾碎塊）；片假名擬聲字是 SVG |
| 聲音 | 30 個取樣音效（ElevenLabs 生成），缺檔時用瀏覽器合成 |
| 全頁設定 | 主題 paper / dark；**動態 smooth / twos（全部特效以 12fps 步進，像手繪）**；元素 arcane 紫 / thunder 青金 / solar 紅；靜音；全頁玻璃背景 |
| 體積 | 每個控制項約 210 KB（壓縮後），全包 460 KB，大多是著色器 |
| 來歷 | 先用 Gemini 生成一整頁展示，再拆成十二個元件後手改 |
| 自述限制 | 只在 Chrome 測過；**沒試過 Safari、Firefox、螢幕閱讀器**；特效外溢 200px，被 `overflow: hidden` 切掉；一頁一百個跑不動 |

## 3. 十二個逐一拆解（四拍：預備、打擊、餘韻、落定）

| # | Aura | 預備 | 打擊 | 餘韻與落定 | SunUI 對應 | 差距 |
|---|---|---|---|---|---|---|
| 01 | Button | 按住，壓力環向內收 | 放手：兩格黑白反轉的衝擊格 + 氣焰 | 碎塊、ドゴォン! | `anime-button` | 已有反白打擊格。它多了「按住蓄力」 |
| 02 | Slider | 兩道光束在拇指處對頂 | 拖動，一方壓過另一方 | 到底時輸的那道斷掉 | `anime-slider` | 概念完全不同（光束拔河）。好看但讀值困難，見 5.3 |
| 03 | Progress | LV.1 點燃 | LV.2 裂痕、緞帶 | LV.3 MAX 雷暴與衝擊波 | `anime-progress` | 已有完成落定到勾。它多了「分級」 |
| 04 | Checkboxes | 點一列 | 完美格擋 / 防禦碎成水晶 / 三連擊 | 全清橫幅 | `anime-checkbox` | 三種反應寫死在三列，示範性大於實用 |
| 05 | Toggle | 撥動 | 閃步：殘影 + 音爆 | 鎖進超載；關閉時被煙熄滅 | `anime-toggle` | 已有旋鈕拖影與撞擊 |
| 06 | Tabs | 換分頁 | 新月斬飛到新分頁 | 新分頁燒著火、電或虛空氣場 | `anime-tabs` | 已有 |
| 07 | Text input | 聚焦，氣場亮起、小石浮起 | 打字噴火花、計連擊 | Enter 收招 | `anime-input` | 已有，且 SunUI 處理了中文輸入法組字，它沒有 |
| 08 | Radio | 選另一個 | 兩道追蹤彈螺旋飛進圓點 | 依元素顏色爆開、準星鎖定 | `anime-radio` | 已有 |
| 09 | **Hold to confirm** | 按住，符印自己描出來、漩渦 | 重力內爆、地面碎裂、碎塊被吸入 | 100% 引爆成彈坑，蓋上 CONFIRMED；提早放手就洩掉 | **無** | **新** |
| 10 | Notification | 區域變暗 | 斜切的「眼神切入條」橫掃 | 訊息帶火焰邊落地；按 × 被一刀斬成兩半 | `anime-toast` | 有通知；**沒有切入條與斬斷關閉** |
| 11 | **File dropzone** | 拖檔進來，五角形符文在四周點亮 | 放下：五道雷射鎖定、能量柱 | 檔案變成水晶，顯示檔名與大小，「完了!」 | **無** | **新** |
| 12 | **Copy button** | 滑過 COPY，閃電在底下接地成環 | 點下：Z 字閃電橫斬整條 | 文字進剪貼簿，按鈕變 COPIED | **無** | **新** |

SunUI 有而它沒有的：`anime-rating`、`anime-tooltip`、`anime-loader`。

## 4. 它強在哪、弱在哪

**強**
- 展示力極高：每一下都有完整的四拍，擬聲字的位置與大小抓得準。
- 「一拍二」模式：一個開關讓所有特效以 12fps 步進。成本低，卻最像真正的作畫，而且讓影格驗收更容易。
- 三個新控制項都是**真實產品會用的場景**：刪除前長按確認、複製指令或邀請碼、上傳檔案。這比勾選框的三種寫死反應實用。
- 一樣走 shadcn 發佈，`llms.txt` 與 agent prompt 都有，跟 SunUI 搶同一條管道。

**弱**
- 210 KB 一個。SunUI 的 `anime-fx` 引擎全部約 800 行，十二個控制項加起來約 2000 行。
- 無障礙未驗證：沒測螢幕閱讀器、沒測 Safari 與 Firefox。SunUI 每個都是原生元素或正確 ARIA，能進 `<form>`，有 reduced motion。
- 不吃設計 token：只有三組寫死的元素色，換不到品牌色。SunUI 跟著 `--sunui-spot` 走。
- 只有日文擬聲字；SunUI 依 `<html lang>` 切中文。
- 發光、漸層、模糊滿版，在淺色頁面上看起來像遊戲 UI 的截圖，不像產品元件。

## 5. 和 SunUI 規則的衝突

1. **外觀**：發光、HDR 火焰、玻璃折射違反 `DESIGN-anime.md` 第 3 節第 4 條（雙色加一條線，沒有漸層、沒有模糊）。紫色違反第 2 節（不用原作紫粉，用品牌專色）。**只拿機制，不拿外觀。**
2. **WebGL 與聲音**：SunUI 沒有任何 block 用 WebGL 或播音效。加進來體積與相容性都是新負擔，這輪不做。
3. **滑桿光束拔河**：數值藏在兩道光束的交界，`DESIGN-anime.md` 第 3 節第 3 條「要讀的資訊不能靠特效」。不改 `anime-slider`；若要做，只能當 Pro 場景裡的「對戰投票」裝飾，不當表單控制項。
4. **免費型錄凍結**：新免費元件只能是 Pro 場景的原子，或使用者核准的例外（AGENTS.md）。anime 的例外（2026-11-26）只涵蓋 `anime-fx` 與已上架的十二個。**新增三個需要使用者再核准一次，或放進 Pro。**

## 6. 要做的元件

### 6.1 三個新控制項（照 `DESIGN-anime.md` 重畫）

| SunUI block | 原生基礎 | 四拍（SunUI 版） | 擬聲字槽位 |
|---|---|---|---|
| `anime-hold` 長按確認 | `<button>`，`aria-describedby` 說明「按住 1.2 秒」；鍵盤按住空白鍵或 Enter 同樣計時 | 預備：墨線圈沿外框描一圈（進度就是描線長度，可讀）、按鈕依進度壓扁。打擊：100% 那格整顆反白 + `burst` + 碎片往外飛。餘韻：`puff` 煙。落定：勾 + 標籤換成完成文字。提早放手：描線用彈簧倒捲回去，不爆 | 預備中 `rumble`（轟轟／ゴゴゴ）網點字，打擊 `impact` |
| `anime-copy` 複製 | `<button>` 包在一條 `<code>` 旁；`navigator.clipboard.writeText`，失敗時退回選取文字 | 預備：hover 或 focus 時按鈕底下兩道 `ticks`。打擊：點下那格一條墨線斜斬過整條（`lines` 改成單刀），按鈕反白。餘韻：被斬開的上下半條各錯開 2px 再彈回。落定：按鈕變勾 + 「已複製」，2 秒回原狀；`aria-live` 唸出 | 打擊 `click`（喀!／カチッ）空心字 |
| `anime-dropzone` 檔案拖放 | 隱藏的 `<input type="file">` + `<label>`；點擊、鍵盤 Enter、拖放三條路 | 預備：拖進來時外框變虛線並沿框流動、四角 `kira`。打擊：放下那格框收縮再彈開 + `burst`。餘韻：`shards`。落定：檔名、大小一列，帶勾；超過 `accept` 或大小限制時落定成語意紅的錯誤列，不爆 | 打擊 `pop`（啵!／ポン） |

共同規則（照系列）：狀態立刻改變；reduced motion 時特效全關、狀態與彈簧保留；特效不蓋標籤；375px 無橫捲；跟著 `--sunui-spot`；四語文案。

### 6.2 吸收進既有元件的兩個手法

1. **「一拍二」模式**：`anime-fx` 共用時鐘加一個 `setMotion("twos")`（或 `<html data-anime-motion="twos">`），畫布每兩格才畫一次、彈簧照算。改一個檔，十二個控制項全吃到。
2. **`anime-toast` 的切入條與斬斷關閉**：開啟時一條斜切的品牌色帶從左掃過（約 220ms）再落下通知；按 × 時一刀斜斬，上下兩半往相反方向滑出並縮小（系列規則：靠縮小離場，不改透明度）。做成 `entrance="cut-in"` 選項，預設維持現在的樣子。

### 6.3 不做的

WebGL 著色器、玻璃背景、取樣音效、三組元素色、光束拔河滑桿、勾選框三種寫死反應。

## 7. 凍結怎麼處理（需要決定）

- `anime-hold` 與 `anime-copy` 都能自然放進 Pro `anime-preregister`：**長按預約**（防誤觸，比按一下更有儀式感）、**複製邀請碼**（預約完成後的分享步驟）。先改 Pro 場景用上它們，就符合第一種例外「Pro 場景拆出來的原子」。
- `anime-dropzone` 放不進預約頁。三個選擇：等未來的 Pro 場景（例如「同人投稿活動頁」）再拆出來；只做成 Pro；或這輪不做。
- 「一拍二」與 toast 切入條是既有免費元件的升級，不是新項目，不受凍結限制。

## 8. 工時

| 項目 | 估計 |
|---|---|
| 「一拍二」模式（引擎一處 + 文件） | 0.5 天 |
| `anime-toast` 切入條與斬斷 | 0.5 天 |
| `anime-hold` | 1 天 |
| `anime-copy` | 0.5 天 |
| `anime-dropzone` | 1 天 |
| Pro `anime-preregister` 換上長按預約與複製邀請碼 | 0.5 天 |
| 上架：registry.json（含 `meta.usage`）、四語 i18n、卡片影片與海報、影格表驗收 | 1 天 |
| 合計 | 約 5 天 |

## 9. 對定位的意義

同一個利基（動漫作畫特效控制項）現在有一套免費、MIT、走 shadcn、展示力比 SunUI 高的競品。SunUI 不該在「更炫」上比，它比的是：**React 原生、無障礙完整、吃設計 token、中文擬聲字、體積小十倍、有移植指南**。行銷文案與型錄卡片應該把這幾點講出來，而不是只放動畫。

## 10. 需要使用者決定

1. 三個新控制項：同意以「`anime-preregister` 的原子」名義讓 `anime-hold`、`anime-copy` 進免費型錄嗎？
2. `anime-dropzone`：免費（再開一次例外）、只做 Pro、還是這輪不做？
3. 「一拍二」模式與 toast 切入條直接做？

## 決策紀錄

- **2026-11-30 使用者決定**：長按與複製以 `anime-preregister` 原子身分進免費型錄；拖放只做 Pro；「一拍二」與 toast 切入條都做。
- **2026-11-30 完成**：
  - `anime-fx`：`setMotion("twos")` 與 `data-anime-motion="twos"`（實測 0.5 秒內重畫次數 smooth 30、twos 6）；新增共用特效 `slash`。
  - `anime-toast`：`variant="cut-in"`，切入色帶畫在卡片後面的圖層，卡片從 0 砸到 1.22 再彈回；關閉時一刀斬開，兩半沿刀口錯開並縮小。
  - 免費 `anime-hold`、`anime-copy`；Pro `anime-dropzone`（含展示版 `preview.tsx`）。
  - Pro `anime-preregister`：`confirm="hold"`（表單不合法時搖頭拒絕、不引爆）與 `invite`（登錄後顯示可複製的邀請碼）；demo 與展示版都改用。
  - 影格表調整：長按的轟鳴字原本放在按鈕上方會蓋到說明文字，改到按鈕右側同一列；複製的斬擊線加粗到 12px；拖放的衝擊星改以框高為準，原本以框寬算會蓋滿整個區塊。
- **還沒做**：型錄卡片影片與海報（`anime-hold` 需要錄影腳本支援長按，`record-cards.mjs` 目前只有點擊、滑過、拖曳、按鍵）；移植指南。
- **2026-11-30 方向修正**：使用者看了墨線版說「跟原作完全不一樣」。決定另開 `aura` 系列，外觀照原作，放 Pro；原本的墨線版 anime 十二個控制項不動（使用者偏好舊版），上一輪加的切入與一拍二都是可選的。
  - 做法：原作 `src/` 原樣放進 `registry/lab/aura-clash/`（MIT，附授權檔），`aura-core.tsx` 是 React 接口（瀏覽器掛載後才載入控制項模組）；Pro `aura-fx` 把整包裝進買家的 `components/aura-clash/`，十二個 `aura-*` Pro block 是型別化的元件。對照頁 `/preview/aura-study`。
  - 不附原作取樣音效（ElevenLabs，授權不明），只用合成音並預設靜音。
  - 要注意：原作本身免費、可直接 `npx shadcn add finktheartist/aura-clash-ui/button`。Pro 的價值目前只有 React 介面；上架前建議補上原作沒有的：品牌色元素、中文擬聲字、中文輸入法、螢幕閱讀器、Safari 與 Firefox 測試，以及用它們組成的 Pro 場景。
- **2026-11-30 拉開差距**：使用者說「太過一樣，希望多點變化以免說是抄襲」，選了三項：SunUI 配色、墨線硬影外殼、自己的擬聲字。做成預設的 SunUI 外觀（`registry/lab/aura-clash/engine/sunui-skin.ts`），原作外觀保留為 `skin: "classic"`。原作寫死的紫色點綴也換成鈷藍。沒動的：火焰、光束、內爆的形狀（要重寫著色器）。
