#!/usr/bin/env bash
# 部署 SunUI 到 Cloud Run：建映像、換上新版、清 Cloudflare 快取、輕量檢查。
# 從 repo 根目錄或任何地方執行：
#   bash apps/web/scripts/deploy.sh
#
# 為什麼要用這支而不是手打兩條 gcloud：
# - 只用免費的 Cloud Build 預設機型（cloudbuild.yaml 有 machineType 就停止）。
# - 從 HEAD 的乾淨副本建置，其他 session 在這個資料夾裡還沒 commit 的修改不會被帶上線。
#   要連同目前資料夾的修改一起建，加 --worktree。
# - 依這次建置的 digest 部署，不用 :latest，避免和同時在建置的 session 互相蓋掉。
# - 部署後一定清 sunui.synvize.com 的 Cloudflare 快取：Cloudflare 會快取頁面，
#   不清的話舊頁面會指向已經不存在的 JS 檔，網站會壞。
# - 部署後只檢查 3 個網址、只取標頭：整站抓一遍會吃掉 Cloud Run 的免費流量。
#
# 網站經過 Cloudflare 代理之後，部署一定要清快取，金鑰放在 ~/.config/sunui/cloudflare.env（權限 600），內容：
#   CF_ZONE_ID=synvize.com 的 Zone ID
#   CF_PURGE_TOKEN=只有 Zone → Cache Purge 權限的 API token
set -euo pipefail

PROJECT="${PROJECT:-sunkoro}"
REGION="${REGION:-us-east4}"
SERVICE="${SERVICE:-sunui}"
IMAGE="${IMAGE:-us-east4-docker.pkg.dev/sunkoro/sunui/web}"
HOST="${HOST:-sunui.synvize.com}"
CF_ENV="${CF_ENV:-$HOME/.config/sunui/cloudflare.env}"

REPO="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
USE_WORKTREE=0
for arg in "$@"; do
  case "$arg" in
    --worktree) USE_WORKTREE=1 ;;
    *) echo "不認得的參數：$arg" >&2; exit 1 ;;
  esac
done

echo "[1/5] 檢查"
if grep -Eq '^\s*machineType\s*:' "$REPO/apps/web/cloudbuild.yaml"; then
  echo "cloudbuild.yaml 指定了 machineType（付費機型沒有免費額度），停止。" >&2; exit 1
fi
if [ ! -d "$REPO/apps/web/registry/pro" ]; then
  echo "找不到 apps/web/registry/pro，建出來會沒有 Pro 區塊，停止。" >&2; exit 1
fi
# 網站經過 Cloudflare 代理（回應有 cf-ray）時，頁面可能被快取，部署後一定要清。
PURGE=0
if curl -sI "https://$HOST/" | grep -qi '^cf-ray:'; then PURGE=1; fi
if [ "$PURGE" = 1 ]; then
  if [ ! -f "$CF_ENV" ]; then
    echo "網站已經過 Cloudflare，但找不到 $CF_ENV（清快取用），停止。格式見本檔開頭。" >&2; exit 1
  fi
  # shellcheck disable=SC1090
  source "$CF_ENV"
  : "${CF_ZONE_ID:?CF_ZONE_ID 沒設}" "${CF_PURGE_TOKEN:?CF_PURGE_TOKEN 沒設}"
  if ! curl -fsS -H "Authorization: Bearer $CF_PURGE_TOKEN" "https://api.cloudflare.com/client/v4/user/tokens/verify" >/dev/null; then
    echo "Cloudflare token 無效，停止（不清快取就部署會讓網站壞掉）。" >&2; exit 1
  fi
else
  echo "  網站還沒經過 Cloudflare 代理，這次不需要清快取"
fi

SRC="$REPO"
if [ "$USE_WORKTREE" = 0 ]; then
  SRC="$(mktemp -d)"
  trap 'rm -rf "$SRC"' EXIT
  git -C "$REPO" archive HEAD | tar -x -C "$SRC"
  PRO="$REPO/apps/web/registry/pro"
  mkdir -p "$SRC/apps/web/registry/pro"
  if git -C "$PRO" rev-parse --git-dir >/dev/null 2>&1; then
    git -C "$PRO" archive HEAD | tar -x -C "$SRC/apps/web/registry/pro"
    PRO_REV="Pro $(git -C "$PRO" rev-parse --short HEAD)"
  else
    cp -R "$PRO/." "$SRC/apps/web/registry/pro/"
    PRO_REV="Pro（不是 git，整個資料夾複製）"
  fi
  echo "  從 HEAD $(git -C "$REPO" rev-parse --short HEAD) + $PRO_REV 的乾淨副本建置"
else
  echo "  從目前資料夾建置（含未 commit 的修改）"
fi

echo "[2/5] Cloud Build 建映像（免費預設機型，約 8 分鐘）"
# 在 us-east4 建置、原始碼放同區的 bucket：預設會上傳到美國多區域 bucket，會收跨區複製費（2026-12-07 改）。
BUILD_ID="$(cd "$SRC" && gcloud builds submit --project "$PROJECT" --region "$REGION" --gcs-source-staging-dir gs://sunkoro-cloudbuild-use4/source --config apps/web/cloudbuild.yaml --async --format='value(id)' .)"
echo "  build $BUILD_ID"
gcloud builds log --stream "$BUILD_ID" --project "$PROJECT" --region "$REGION" >/dev/null 2>&1 || true
STATUS="$(gcloud builds describe "$BUILD_ID" --project "$PROJECT" --region "$REGION" --format='value(status)')"
if [ "$STATUS" != "SUCCESS" ]; then
  echo "建置結果 $STATUS，停止。看紀錄：gcloud builds log $BUILD_ID --project $PROJECT --region $REGION" >&2; exit 1
fi
DIGEST="$(gcloud artifacts docker images describe "$IMAGE:$BUILD_ID" --format='value(image_summary.digest)')"

echo "[3/5] 換上新版 $DIGEST"
gcloud run deploy "$SERVICE" --project "$PROJECT" --region "$REGION" --image "$IMAGE@$DIGEST" --quiet

if [ "$PURGE" = 1 ]; then
echo "[4/5] 清 Cloudflare 快取（只清 $HOST）"
RESULT="$(curl -sS -X POST "https://api.cloudflare.com/client/v4/zones/$CF_ZONE_ID/purge_cache" \
  -H "Authorization: Bearer $CF_PURGE_TOKEN" -H "Content-Type: application/json" \
  --data "{\"hosts\":[\"$HOST\"]}")"
if ! echo "$RESULT" | grep -q '"success":true'; then
  echo "清快取失敗：$RESULT" >&2
  echo "網站可能顯示舊頁面或壞掉，請到 Cloudflare 後台 Caching → Purge 手動清 $HOST。" >&2
  exit 1
fi
else
  echo "[4/5] 網站還沒經過 Cloudflare，略過清快取"
fi

echo "[5/5] 輕量檢查（3 個網址，只取標頭）"
FAIL=0
for path in / /blocks /pricing; do
  code="$(curl -sI -o /dev/null -w '%{http_code}' "https://$HOST$path")"
  echo "  $code $path"
  [ "$code" = 200 ] || FAIL=1
done
[ "$FAIL" = 0 ] || { echo "有網址不是 200，請檢查。" >&2; exit 1; }
echo "完成。"
