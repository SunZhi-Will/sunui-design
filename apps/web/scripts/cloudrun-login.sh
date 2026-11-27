#!/usr/bin/env bash
# 一次開啟正式站的登入與候補名單。使用者只要先在 Resend 複製一把 API key（Full access），再跑：
#   bash apps/web/scripts/cloudrun-login.sh
#
# 腳本自己做的事：Redis 與寄件者設定從 Vercel 帶過來；SUNUI_ADMIN_TOKEN、SUNUI_HASH_SALT 在 Cloud Run
# 還沒有時產生新的（已經有就沿用，重跑不會換掉）；管理員 email 用 gcloud 目前登入的帳號；
# 設定完把流量切到新版本。不碰 SHOPLINE_* 和 SUNUI_SALES_OPEN，所以不會開賣。
# 密鑰不會顯示在畫面上。暫存檔權限 600，結束時刪除。
# DRY_RUN=1 只列出會設定哪些變數名稱，不改任何東西。
set -euo pipefail
umask 077

PROJECT="${PROJECT:-sunkoro}"
REGION="${REGION:-us-east4}"
SERVICE="${SERVICE:-sunui}"
SITE="https://sunui.synvize.com"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

if [ "${DRY_RUN:-}" = "1" ]; then
  KEY="re_dry_run_placeholder"
else
  echo "先到 https://resend.com/api-keys 按 Create API Key，權限選 Full access，然後按複製。"
  read -r -p "複製好之後，回來這裡按 Enter（不用貼上）"
  KEY="$(pbpaste | tr -d '[:space:]')"
  if [[ ! "$KEY" =~ ^re_[A-Za-z0-9_]{10,}$ ]]; then
    echo "剪貼簿裡不是 Resend 的 key（應該是 re_ 開頭）。回 Resend 再按一次複製，然後重跑這個指令。沒有改任何東西。"
    exit 1
  fi
fi

echo "讀取現有設定..."
(cd "$ROOT" && vercel env pull "$WORK/vercel.env" --environment=production --yes >/dev/null 2>&1)
gcloud run services describe "$SERVICE" --project "$PROJECT" --region "$REGION" --format=json >"$WORK/service.json"
ADMIN_EMAIL="$(gcloud config get-value account 2>/dev/null)"

# 合併成完整的環境變數檔（--env-vars-file 會整組覆蓋，所以現有的值要一起帶上）。密鑰走環境變數傳入，不放在指令列
RESEND_KEY="$KEY" ADMIN_EMAIL="$ADMIN_EMAIL" DRY_RUN="${DRY_RUN:-}" node - "$WORK" <<'NODE'
const fs = require("fs");
const { randomBytes } = require("crypto");
const work = process.argv[2];
const fail = (message) => { console.error(message + " 沒有改任何東西。"); process.exit(1); };

const env = {};
for (const e of JSON.parse(fs.readFileSync(work + "/service.json", "utf8")).spec.template.spec.containers[0].env ?? []) {
  if ("value" in e) env[e.name] = e.value;
}
const had = new Set(Object.keys(env));

const vercel = {};
for (const line of fs.readFileSync(work + "/vercel.env", "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!m) continue;
  const value = m[2].replace(/^"|"$/g, "");
  if (value && !value.includes("[SENSITIVE]")) vercel[m[1]] = value;
}
for (const name of ["KV_REST_API_URL", "KV_REST_API_TOKEN", "RESEND_FROM", "RESEND_REPLY_TO"]) {
  if (vercel[name]) env[name] = vercel[name];
}
if (!env.KV_REST_API_URL || !env.KV_REST_API_TOKEN) fail("Vercel 上拿不到 Redis 設定，候補名單會存不進去。");
if (!env.RESEND_FROM) fail("拿不到寄件者 RESEND_FROM。");

env.RESEND_API_KEY = process.env.RESEND_KEY;
env.SUNUI_ADMIN_TOKEN ||= randomBytes(32).toString("hex");
env.SUNUI_HASH_SALT ||= randomBytes(32).toString("hex");
env.SUNUI_ADMIN_EMAILS ||= process.env.ADMIN_EMAIL || fail("gcloud 沒有登入帳號。");
if (env.SUNUI_SALES_OPEN === "1") fail("SUNUI_SALES_OPEN 已經是 1。收款問題修好前不應該開賣，請先處理。");

fs.writeFileSync(work + "/env.yaml", Object.entries(env).map(([k, v]) => k + ": " + JSON.stringify(v)).join("\n") + "\n");
for (const name of Object.keys(env).sort()) console.log("  " + name + (had.has(name) ? "（原本就有）" : "（新增）"));
NODE

if [ "${DRY_RUN:-}" = "1" ]; then
  echo "試跑結束，沒有改任何東西。"
  exit 0
fi

echo "更新 Cloud Run（約一分鐘）..."
gcloud run services update "$SERVICE" --project "$PROJECT" --region "$REGION" --env-vars-file "$WORK/env.yaml" --quiet >/dev/null
# 流量固定指在某個版本上，新版本要明確切過去
# 要用 latestCreated：流量固定時，latestReady 可能還指著舊版本（2026-11-27 實際發生過，流量留在沒有密鑰的版本上）
NEW="$(gcloud run services describe "$SERVICE" --project "$PROJECT" --region "$REGION" --format='value(status.latestCreatedRevisionName)')"
READY="$(gcloud run revisions describe "$NEW" --project "$PROJECT" --region "$REGION" --format=json |
  node -e 'const r = JSON.parse(require("fs").readFileSync(0, "utf8")); const env = r.spec.containers[0].env ?? []; const ready = r.status.conditions.some((c) => c.type === "Ready" && c.status === "True"); process.stdout.write(ready && env.some((e) => e.name === "RESEND_API_KEY") ? "yes" : "no")')"
if [ "$READY" != "yes" ]; then
  echo "新版本 ${NEW} 還沒就緒或沒有帶到新設定，流量沒有切換。回到對話回報。"
  exit 1
fi
gcloud run services update-traffic "$SERVICE" --project "$PROJECT" --region "$REGION" --to-revisions "${NEW}=100" --quiet >/dev/null

CODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 60 "$SITE/login")"
echo "完成。版本 ${NEW} 已接到全部流量，登入頁回應 ${CODE}。回到對話說「跑完了」。"
