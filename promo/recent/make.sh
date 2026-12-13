#!/bin/bash
# 錄一支或多支最近更新的宣傳片：bash promo/recent/make.sh shred upload ...（先開 dev server，網址放 SUNUI_BASE；DSF=2 是粗剪）
# SIZES="16x9 1x1 9x16" 選比例，LOCALES="en zh-TW" 選字幕語言。畫面只錄一次，兩種語言共用，只換字幕。SKIP_REC=1 沿用上次的畫面。
cd "$(dirname "$0")/../.." || exit 1
R=apps/web/scripts/reel; P=$R/promo-recent.plan.mjs
for f in "$@"; do
  for s in ${SIZES:-16x9}; do
    export FILM=$f ASPECT=$s
    [ -n "$SKIP_REC" ] || node $R/director.mjs $P $s || { echo "FAILED $f $s"; continue; }
    for l in ${LOCALES:-en}; do
      export LOCALE=$l
      node $R/director.mjs $P $s --type && python3 -I $R/director-compose.py $P $s "${OUT:-promo/recent}/$f-$l-$s.mp4" || echo "FAILED $f $l $s"
    done
  done
done
