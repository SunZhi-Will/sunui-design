#!/bin/bash
# 錄一支或多支最近更新的宣傳片：bash promo/recent/make.sh shred upload ...（先開 dev server，網址放 SUNUI_BASE；DSF=2 是粗剪）
cd "$(dirname "$0")/../.." || exit 1
R=apps/web/scripts/reel; P=$R/promo-recent.plan.mjs
for f in "$@"; do
  export FILM=$f
  node $R/director.mjs $P 16x9 && node $R/director.mjs $P 16x9 --type && python3 -I $R/director-compose.py $P 16x9 "${OUT:-promo/recent}/$f-en-16x9.mp4" || echo "FAILED $f"
done
