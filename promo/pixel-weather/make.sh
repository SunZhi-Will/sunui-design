#!/bin/bash
# 像素天氣宣傳片：bash promo/pixel-weather/make.sh（不用開 dev server，舞台是 film.jsx）。SKIP_REC=1 沿用上次的畫面。
#   pixel-weather-en-16x9-silent.mp4   英文畫面，沒有聲音（給預設靜音的社群動態牆）
#   pixel-weather-zh-TW-16x9-voice.mp4 繁中畫面，旁白＋配樂＋音效（旁白用 VoxCPM 產生，見 voice.py）
#   pixel-weather-<en|zh-TW>-16x9-music.mp4 只有配樂＋音效，沒有旁白
# 卡片裡的地名與文字會跟著語言變，所以兩種語言各錄一次。
cd "$(dirname "$0")/../.." || exit 1
R=apps/web/scripts/reel; P=$R/promo-pixel-weather.plan.mjs; O=promo/pixel-weather; PY=${PY:-/Applications/Projects/other/voxcpm-video-generator/venv/bin/python}
export DSF=${DSF:-4}
node $O/build-film.mjs || exit 1
for l in ${LOCALES:-en zh-TW}; do
  export LOCALE=$l
  if [ -z "$SKIP_REC" ]; then
    for group in "01-day 02-hill 03-lanterns 04-city" "05-train 06-onsen 07-monkeys 08-all"; do for s in $group; do node $R/director.mjs $P 16x9 --only $s & done; wait; done
  fi
  out=$O/pixel-weather-$l-16x9-silent.mp4; [ $l = zh-TW ] && out=${TMPDIR:-/tmp}/pixel-weather-zh-TW.mp4
  node $R/director.mjs $P 16x9 --type && $PY -I $R/director-compose.py $P 16x9 "$out" --silent || exit 1
  [ $l = zh-TW ] && [ -z "$NO_VOICE" ] && $PY -I $O/mix.py "$out" $O/pixel-weather-zh-TW-16x9-voice.mp4
  MUTE_VOICE=1 $PY -I $O/mix.py "$out" $O/pixel-weather-$l-16x9-music.mp4
done
