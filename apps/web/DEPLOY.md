# 部署 SunUI 網站（Google Cloud Run）

2026-11-26 起，正式站 `sunui.synvize.com` 跑在 Google Cloud Run，不再用 Vercel。
原因與成本估算：`reports/部署平台流量爆量與是否換平台深度分析-2026-11-26.md`、`reports/SunUI部署平台CP值與用戶規模預估-2026-11-26.md`。

| 項目 | 值 |
|---|---|
| GCP 專案 | `sunkoro`（和 sunkoro.com 的 beacon 共用帳單與免費額度） |
| 區域 | `us-east4` |
| Cloud Run 服務 | `sunui` |
| 映像 | `us-east4-docker.pkg.dev/sunkoro/sunui/web` |
| 媒體 | Cloudflare R2 bucket `sunui-media`，網址 `https://media.synvize.com`（`lib/media.ts`） |
| 續訂排程 | Cloud Scheduler `sunui-renewals`，每天 01:00 UTC 打服務本身的 run.app 網址 `/api/cron/renewals`，帶 `Authorization: Bearer $CRON_SECRET` |
| 網域 | Cloud Run 網域對應；Cloudflare DNS 的 `sunui` 是 CNAME 到 `ghs.googlehosted.com`（灰雲，只做 DNS） |

## 部署新版本

一律用部署腳本：

```bash
bash apps/web/scripts/deploy.sh
```

它依序做五件事：檢查、建映像、換上新版、清 Cloudflare 快取、檢查 3 個網址。說明寫在腳本開頭，重點：

- **建置用免費的預設機型**（e2-standard-2，每月前 2,500 分鐘免費，約 8 分鐘建完）。`cloudbuild.yaml` 出現 `machineType` 腳本就停止。付費機型沒有免費額度，2026-11 因此多花約 NT$75。本機的 Claude Code 也掛了檢查，會擋下這類設定。
- **從 HEAD 的乾淨副本建置**，這個資料夾裡其他 session 還沒 commit 的修改不會被帶上線。要連目前資料夾的修改一起建，加 `--worktree`。
- **依這次建置的 digest 部署**，不用 `:latest`。新版健康後流量才切過去，失敗時舊版照常服務。
- **部署後一定清 `sunui.synvize.com` 的 Cloudflare 快取**。Cloudflare 會快取頁面，不清的話舊頁面會指向已經不存在的 JS 檔，網站會壞。網站經過 Cloudflare 代理（回應有 `cf-ray`）時，金鑰檔 `~/.config/sunui/cloudflare.env` 不存在或 token 無效，腳本在建置前就停止。
- **部署後只檢查 3 個網址，而且只取標頭**。不要用腳本把每個 `/blocks/*` 頁面整頁抓一遍：2026-11-27 這種檢查一天傳出約 500MB，Cloud Run 對外流量每月只有 1GB 免費。

建置來源由 `.gcloudignore` 決定。`apps/web/registry/pro`（私有 Pro 原始碼）會上傳，只用在建置階段，不會進最後的映像（`apps/web/Dockerfile` 是多階段建置）。本機沒有 `registry/pro` 時建出來的是沒有 Pro 的版本，部署前先確認它在。

## 環境變數

```bash
bash apps/web/scripts/cloudrun-env.sh
```

非敏感值從 Vercel 拉；Vercel 上標成 sensitive 的值讀不回來，腳本會逐一詢問（輸入不顯示，按 Enter 保留 Cloud Run 現有值）。同時更新續訂排程的 `CRON_SECRET`。

只改一個值時：

```bash
gcloud run services update sunui --project sunkoro --region us-east4 --update-env-vars SUNUI_SALES_OPEN=1
```

SHOPLINE 付款方式：`SHOPLINE_PAYMENT_METHODS`（逗號分隔）要和 SHOPLINE 後台「付款方式管理」已啟用的方式完全一致，有一種沒啟用，付款頁就只剩信用卡。目前是 `CreditCard,ApplePay,LinePay,VirtualAccount,ChaileaseBNPL`（街口未啟用）。啟用新方式後加進去，並改 `lib/messages.ts` 的付款方式 FAQ。細節：`reports/SHOPLINE付款方式只剩信用卡深度分析-2026-11-28.md`。

`NEXT_PUBLIC_*` 是建置時寫進 JS 的，在 `apps/web/Dockerfile` 的 `ARG` 設定，改了要重新建映像。

## 媒體

重錄卡片影片、重截海報之後：

```bash
node apps/web/scripts/sync-media.mjs
```

只上傳內容有變的檔，雜湊記在 `content/media-manifest.json`（要 commit）。

## 服務設定與理由

- 1 vCPU、1GiB、每個實例同時 80 個請求、開啟啟動時 CPU 加速（降低冷啟動）。
- 不要開 `--no-cpu-throttling`（CPU 一直計費）或加大 CPU、記憶體，這些都要先問。
- 最少 0 個實例：沒流量時不收費，代價是閒置後第一個請求慢 2 到 4 秒。開最少 1 個實例每月會多約 10 美元，現階段不划算。
- 最多 3 個實例：擋住異常流量把帳單衝高。PH 上線當天如果實例常常滿載，再調高。
- 逾時 300 秒：續訂排程可能跑比較久（Vercel Hobby 時是 60 秒上限）。

## 本機模擬正式環境

`.claude/launch.json` 的 `web-standalone`：用和 Docker 相同的 standalone 輸出建置並跑在 3118 埠，媒體讀 R2。

## 付款入帳出問題時怎麼查（2026-12-24 起）

入帳的所有寫入在一個 Redis 腳本裡一次完成（`lib/orders.ts` 的 `fulfillOrder`，`lib/redis.ts` 的 `atomic`）。沒有入帳就不會回成功，金流會重送。後台「訂單」頁的付款通知紀錄：

- `store_failed`：Redis 讀寫失敗，等重送。Redis 整個連不上時這裡也寫不進去，要看 Cloud Run 紀錄裡的 `store_failed`。
- `busy`：另一個通知正在處理同一筆，等重送。
- `stuck_lock`：2026-12-24 以前的流程中斷留下的鎖，不會自動入帳，要人工確認。
- `orphan`：收到款但沒有授權可以延長，要退款。

`node scripts/stuck-orders.mjs` 列出卡住、沒接到卡、信沒寄出的訂單，預設只讀。補入帳的用法寫在檔案開頭。
