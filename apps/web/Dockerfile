# SunUI 網站的 Cloud Run 映像。建置環境是 repo 根目錄（monorepo，相依套件裝在根目錄）：
#   gcloud builds submit --config apps/web/cloudbuild.yaml   （見 apps/web/DEPLOY.md）
# 只有最後一層會推上去：前兩層的原始碼、registry/pro 都不在映像裡，只留建好的 standalone 輸出。

FROM node:22-slim AS deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages ./packages
COPY apps/web/package.json ./apps/web/package.json
RUN npm ci -w @sunui-design/web --ignore-scripts --no-audit --no-fund

FROM deps AS build
COPY apps/web ./apps/web
# 用戶端會看到的網址要在建置時寫死進 JS（NEXT_PUBLIC_*）
ARG NEXT_PUBLIC_SITE_URL=https://sunui.synvize.com
ARG NEXT_PUBLIC_MEDIA_URL=https://media.synvize.com
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_MEDIA_URL=$NEXT_PUBLIC_MEDIA_URL \
    NEXT_OUTPUT_STANDALONE=1 \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w @sunui-design/web \
 && rm -f apps/web/.next/standalone/apps/web/.env*

FROM node:22-slim AS run
WORKDIR /app
# 記憶體（2026-12-11）：Cloud Run 第一代環境下 V8 看不到容器的 1 GiB 上限，heap 會一路長到被強制重啟
# （近 30 天容器 OOM 5 次、V8 自己回報 heap 不足 0 次，部署後約 10 小時必定 OOM）。
# 2026-12-14 又發生一次，主因是公開頁每小時重新產生，遇到爬蟲會同時重畫上百頁，已改成只有首頁與定價頁會重畫。
# 2026-12-24 查出之後仍持續發生的原因：Next 把看過的頁面整份複製到磁碟，Cloud Run 的磁碟寫入算記憶體。
# 已在 next.config.ts 關掉（isrFlushToDisk）。執行時不要再往容器的檔案系統寫會累積的檔案。
# 讓 V8 在 640 MB 前主動回收；改服務記憶體時這個數字要一起改（約為上限的 6 成）。
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS=--max-old-space-size=640 \
    PORT=8080 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
# public 要整包帶上：目錄頁在執行期用 public/og 判斷有沒有海報（媒體本身由 R2 送，不從這裡讀）
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public
# 修正 Google 前端把 %40 解碼造成的 chunk 404（@modal 彈窗），理由見檔頭
COPY --chown=node:node apps/web/docker/normalize-static-url.cjs ./normalize-static-url.cjs
USER node
EXPOSE 8080
CMD ["node", "-r", "./normalize-static-url.cjs", "apps/web/server.js"]
