# SunUI Aura 格鬥系列（aura）

> **狀態：生效（2026-11-30）。** 使用者看過墨線版之後決定：要和 Aura Clash UI 長得一樣，另開新系列，放 Pro。
> 改這份文件時，`lib/agent/guidelines.ts` 的 aura 段落要一起改。
> 分析與決策：`reports/Aura Clash UI 元件深度分析-2026-11-30.md`。

## 一句話

**原作的樣子，SunUI 的 React 介面。** 外觀、特效與節奏照 Aura Clash UI（MIT，作者 Justin Finkelman），不改成 craft 或 anime 的樣子。

## 1. 程式從哪來

- 引擎與十二個控制項原樣放在 `registry/lab/aura-clash/`（WebGL2 著色器、Canvas2D 作畫引擎、片假名擬聲字、合成音效、樣式表），檔頭標明出處，附 `LICENSE-aura-clash.txt`。
- 這一份是公開的（原作本來就是 MIT 公開），網站展示版直接用它。
- Pro 交付：`aura-fx`（引擎，整包裝進買家的 `components/aura-clash/`，含授權檔）加上十二個 `aura-*` block（型別化的 React 元件與事件回呼）。
- 要改引擎時，改 `registry/lab/aura-clash/`，並在檔頭註記與原作不同的地方，方便日後同步原作更新。

## 2. 和原作不同的地方

- 不附原作的 30 個取樣音效（ElevenLabs 生成，商用授權不明），只用原作內建的瀏覽器合成音，而且預設靜音（`setAura({ muted: false })` 或 `<html data-aura-sound="on">` 打開）。
- 控制項模組在瀏覽器掛載後才載入（它們一載入就碰 `window`），伺服器端只輸出佔位。

## 3. 和其他系列的關係

- 不受 `DESIGN-anime.md` 的「雙色加一條線、不用發光與紫粉」約束：發光、漸層、HDR 火焰是這個系列的本體。
- 顏色用原作的三組元素色（arcane 紫、thunder 青金、solar 紅），不跟 `--sunui-spot`。
- 要墨線硬影、跟品牌色、體積小的控制項，用 anime 系列。

## 4. 已知限制（寫進每個 block 的 watchOut）

- 特效會超出控制項約 200px，父層 `overflow: hidden` 會切掉。
- 每個控制項約 200 KB（大多是著色器），一頁十來個沒問題，一百個不行。
- 原作只在 Chrome 測過，沒測 Safari、Firefox 與螢幕閱讀器；中文輸入法組字沒處理。上架前要補的清單在報告裡。
