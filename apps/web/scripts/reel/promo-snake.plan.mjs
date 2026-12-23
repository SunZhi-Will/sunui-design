// "A snake eats the old data": pixel-refresh (Pro) in one film. Read by director.mjs and director-compose.py. One card from start to
// finish. LOCALE=en|zh-TW changes the captions only. Shot lengths leave room for the narration (promo/snake/mix.py).
// Build: bash promo/snake/make.sh. Music: "Buoyant Groove" (the user's own Suno track, see promo/recent/music/SOURCE.md), 125.64 BPM.
const BPM = 125.64;
const b = (n) => (n * 60) / BPM;
const LOCALE = process.env.LOCALE || "en";
const VIEW = { width: 1400, height: 900 };
const SUN = "#f6c945", STAGE = "[data-preview-stage]", BUTTON = `${STAGE} button`;

// The caption takes the line where the card's title is; the status line under the card would be cut by the frame
const css = `${STAGE}{background:${SUN}!important}${STAGE},${STAGE} *{--muted-foreground:#5c4a12}${STAGE} section>div:first-child>div,${STAGE} section>p{visibility:hidden}`;
// The demo loads for 1.5 s; the "still loading" shots need a slower answer, which is what the snake is for
const slowLoad = `(()=>{const o=window.setTimeout;window.setTimeout=(f,m,...a)=>o(f,m===1500?3000:m,...a)})()`;
const take = (slow) => ({
  url: "/preview/pixel-refresh?l=en", ready: BUTTON, theme: "light", css, settle: 2000, cursorStart: { x: 900, y: 610 },
  actions: [...(slow ? [{ t: 0.02, glide: 0.01, quiet: true, pos: { x: 900, y: 610 }, js: slowLoad }] : []), { t: 1, glide: 0.5, sel: BUTTON }],
});
const takes = { slow: take(true), quick: take(false) };

const ZH = {
  "It ate the old data": "舊資料被吃掉了", "Hit refresh": "按下重新整理", "Still loading?": "還沒載完？", "Fresh data": "新資料來了", "No more spinners": "不用再看轉圈圈",
  "Pixel snake refresh\nfor React": "貪吃蛇重新整理\nReact 元件，附完整原始碼",
};
const tr = (s) => {
  if (LOCALE === "en") return s;
  if (!(s in ZH)) throw new Error(`no ${LOCALE} caption for ${JSON.stringify(s)}`);
  return ZH[s];
};
// Camera: the card fills four fifths of the frame; width is the page width in frame
const cam = (from, to) => [[0, from], [1, to]].map(([at, w]) => ({ at, target: "body", fill: VIEW.width / w, dy: -9, fitHeight: false, ease: "out" }));
const shot = (id, t, from, beats, speed, camera, tag) => ({ id, take: t, from, dur: b(beats), speed, camera, tag: tr(tag) });

const shots = [
  shot("01-eat", "slow", 1.3, 6, 0.24, cam(500, 470), "It ate the old data"),
  shot("02-press", "slow", 0.2, 5, 0.9, cam(560, 490), "Hit refresh"),
  shot("03-wait", "slow", 2.2, 5, 0.75, cam(500, 470), "Still loading?"),
  shot("04-lay", "slow", 4.2, 6, 0.5, cam(500, 470), "Fresh data"),
  shot("05-again", "quick", 0.55, 8, 1, cam(560, 480), "No more spinners"),
  { id: "end", type: "card", dur: b(4), end: { name: "SunUI Pro", line: tr("Pixel snake refresh\nfor React"), url: "sunui.synvize.com" } },
];
const cues = shots.map((s) => (s.end ? { kind: "end", shot: s.id, at: 0.05, ...s.end } : { kind: "tag", shot: s.id, at: 0, text: s.tag, top: true }));

export default {
  name: "snake", locale: LOCALE, fps: 30, bpm: BPM, clock: "js", typeLayer: "craft-type.html",
  music: { file: "promo/recent/music/buoyant-groove.mp3", start: 0.221 + (16 * 240) / BPM, firstHit: 0 },
  view: VIEW, dsf: Number(process.env.DSF || 4), bg: SUN, ink: "#0a0a0a", sizes: { "16x9": [1920, 1080] }, takes, shots, cues,
};
