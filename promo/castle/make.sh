#!/bin/bash
# 像素城牆密碼框宣傳片：bash promo/castle/make.sh（先開 dev server）。畫面只錄一次，SKIP_REC=1 沿用上次的畫面。
#   castle-en-16x9-silent.mp4   英文字幕，沒有聲音（給預設靜音的社群動態牆）
#   castle-zh-TW-16x9-voice.mp4 繁中字幕，旁白＋配樂＋音效（旁白用 VoxCPM 產生，見 voice.py）
cd "$(dirname "$0")/../.." || exit 1
R=apps/web/scripts/reel; P=$R/promo-castle.plan.mjs; PY=${PY:-/Applications/Projects/other/voxcpm-video-generator/venv/bin/python}
export DSF=${DSF:-4}
if [ -z "$SKIP_REC" ]; then for s in 01-weak 02-build 03-hold 04-form; do node $R/director.mjs $P 16x9 --only $s & done; wait; fi
for l in ${LOCALES:-en zh-TW}; do
  out=promo/castle/castle-$l-16x9-silent.mp4; [ $l = zh-TW ] && out=${TMPDIR:-/tmp}/castle-zh-TW.mp4
  LOCALE=$l node $R/director.mjs $P 16x9 --type && LOCALE=$l $PY -I $R/director-compose.py $P 16x9 "$out" --silent || exit 1
done
[ -n "$NO_VOICE" ] || $PY -I promo/castle/mix.py "${TMPDIR:-/tmp}/castle-zh-TW.mp4" promo/castle/castle-zh-TW-16x9-voice.mp4
