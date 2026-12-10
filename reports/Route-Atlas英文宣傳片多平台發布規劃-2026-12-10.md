# Route Atlas 英文宣傳片：用 Broadvize 多平台發布規劃（2026-12-10）

## 素材

| 檔案 | 尺寸 | 大小 | 適合 |
|---|---|---|---|
| `promo/route-atlas/route-atlas-en-16x9.mp4` | 1920x1080，16.5 秒，有配樂 | 19.7 MB | X、YouTube、Threads |
| `promo/route-atlas/route-atlas-en-9x16.mp4` | 1080x1920 | 13.9 MB | YouTube Shorts、IG Reels（遠景要重調，見下） |
| `promo/route-atlas/route-atlas-en-1x1.mp4` | 1080x1080 | 11.7 MB | 不建議用（見下） |

1:1 版的遠景鏡頭是把 16:9 畫面縮進方框、上下留黑邊。Broadvize 的寫作規則（`docs/prompts/sun-products.md` 6b）明寫「不要 1:1 裡再包黑邊」，所以 Threads 改用 16:9。

9:16 版問題更明顯：特寫鏡頭正常，但三個遠景鏡頭（09-cape、11-light、13-restore）縮成畫面中間一條細帶。要當 Shorts 或 Reels 用，得在分鏡檔替直式另寫鏡頭（遠景改成跟著地球或側欄的特寫），再重錄 9:16（約 15 分鐘）。

## Broadvize 現在能做什麼

| 平台 | 帳號 | 怎麼發 | 影片 | 狀態 |
|---|---|---|---|---|
| Threads | `threads-dev` | Discord 草稿按「排程發送」，雲端每小時發 | 支援（VIDEO 容器，從 Discord 附件網址抓） | 可用 |
| X | `x-main` | 草稿按「排入 X」，Mac 每分鐘用瀏覽器發 | 支援（取草稿第一個影片附件） | 可用 |
| YouTube | `youtube-dev`（@suncodestudio） | `npm run social:youtube-upload` | 支援，預設私人，可排程公開 | 可用 |
| Instagram | `instagram-main` | 只有授權，發文還沒寫 | 無 | planned |
| LINE | `line-share` | 草稿產生分享短連結，站長自己送 | 只是連結 | 可用 |
| Discord | `discord-main` | 控制台本身（素材收集頻道） | | 可用 |

## 會卡住的地方

1. **Discord 上傳上限 9.5 MB**：Threads 和 X 都經過 Discord 草稿附件，16:9 版 19.7 MB 傳不上去。要另外壓一支 9 MB 以下的社群版（H.264，降碼率，解析度可維持 1080p 或降 720p，熱門影片多是 1280x720）。
2. **Route Atlas 單獨發表現差**：同一份規則記錄 Route Atlas 那篇只有 888 觀看，判斷是 B2B 題材（網路、CDN）不合受眾。規則要求這類元件當「SunUI 幾百個區塊中的一個例子」，不要整篇只講它。
3. **IG 發文沒做**：要在 Broadvize 寫 Reels 發布（Graph API 的 REELS 容器，影片要公開網址），權杖照規則放 state-store，動到 cron 要重新部署 broadvize-social。
4. **貼文時段**：工具文 12 點（本週試行），產品文排程 11 點與 22 點，不要半夜手動發。

## 建議做法

### 第一波（現有功能就能做）

1. **壓社群版**：`route-atlas-en-16x9-social.mp4`，9 MB 以下。
2. **YouTube**（@suncodestudio）：
   - 16:9 當一般影片，9:16 當 Shorts。
   - 先 `--dry-run`，再私人上傳，站長看過再排程公開（`social:youtube-schedule --yes`）。
   - 標題與說明用英文（影片是英文版），附 `https://sunui.synvize.com/blocks/route-atlas`。
3. **Threads + X**：走一則 Discord 草稿，附壓好的 16:9 社群版。
   - 文字繁中（規則：影片英文、貼文繁中），寫法照 `docs/prompts/sun-style.md`。
   - 角度：不要整篇講斷纜地球。例如「SunUI 有幾百個會動的區塊，這是其中一個：斷一條海纜，看路由自己繞路」，再帶一兩個別的系列。
   - 網址不放正文，由程式放留言。
   - 排程到 11 點或 22 點的產品時段。
4. **LINE**：草稿上按「分享到 LINE」即可，不另外做。

### 第二波（要寫程式）

5. **IG Reels 發布**：在 Broadvize 加 `instagram-publish`，用 9:16 版。完成後 Discord 草稿可加一顆「發到 IG」。
6. **英文受眾的 X 貼文**：目前 X 只能自動發一個帳號，要不要開英文帳號是另一個決定。

## 要站長決定的事

- YouTube 要放 @suncodestudio 嗎？公開或先不公開連結？
- Threads 這篇要不要接受「多區塊合輯」角度，還是照中文版單獨講 Route Atlas？
- IG Reels 發布現在就寫，還是等第一波數據？
- 1:1 版要不要針對方形重調鏡頭（遠景改特寫），或直接不做？

所有上傳、發文、Broadvize 的 commit 與部署，都等站長逐項同意才做。
