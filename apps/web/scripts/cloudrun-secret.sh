#!/usr/bin/env bash
# 只設一兩個敏感值到 Cloud Run 服務 sunui（例如 SHOPLINE_SIGN_KEY），不用跑整支 cloudrun-env.sh。
# 在自己的終端機跑，貼上值時不會顯示，值不會進任何檔案或對話：
#   bash apps/web/scripts/cloudrun-secret.sh SHOPLINE_SIGN_KEY
# 其他現有的環境變數保持不變（--update-env-vars 只改指定的那幾個），建好新版本後把 100% 流量切過去。
set -euo pipefail

PROJECT="${PROJECT:-sunkoro}"
REGION="${REGION:-us-east4}"
SERVICE="${SERVICE:-sunui}"

[ $# -gt 0 ] || { echo "用法：bash $0 名稱 [名稱…]"; exit 1; }

pairs=()
for name in "$@"; do
  read -r -s -p "  ${name}（貼上後按 Enter，輸入不會顯示）: " value; echo
  if [ -z "$value" ]; then echo "  略過 $name"; continue; fi
  pairs+=("$name=$value")
done
[ ${#pairs[@]} -gt 0 ] || { echo "沒有輸入任何值"; exit 0; }

# 用 ^|^ 當分隔字元，值裡有逗號也安全
joined="$(IFS='|'; echo "${pairs[*]}")"
gcloud run services update "$SERVICE" --project "$PROJECT" --region "$REGION" --update-env-vars "^|^$joined" 2>&1 | tail -2
unset value pairs joined

# 流量是釘在某個版本上的（多個對話用 tag 部署），update 不會自動切過去：把 100% 切到剛建好的版本
rev="$(gcloud run services describe "$SERVICE" --project "$PROJECT" --region "$REGION" --format='value(status.latestCreatedRevisionName)')"
gcloud run services update-traffic "$SERVICE" --project "$PROJECT" --region "$REGION" --to-revisions "$rev=100" 2>&1 | tail -1
echo "完成：100% 流量在 ${rev}。"
