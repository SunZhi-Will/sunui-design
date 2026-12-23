// "Throw a rock at your password": pixel-password (Pro) in one film, then the same castle inside pixel-signup. Read by director.mjs
// and director-compose.py. One subject from start to finish. LOCALE=en|zh-TW changes the captions only. DSF=2 for a rough cut.
// Shot lengths leave room for the narration (promo/castle/mix.py). Build: bash promo/castle/make.sh
// Music: "Buoyant Groove" (the user's own Suno track, see promo/recent/music/SOURCE.md), 125.64 BPM.
const BPM = 125.64;
const b = (n) => (n * 60) / BPM;
const LOCALE = process.env.LOCALE || "en";
const VIEW = { width: 1400, height: 900 };
const SKY = "#8ec9f5", INPUT = "[data-preview-stage] input";

const css = `[data-preview-stage]{background:${SKY}!important}[data-preview-stage],[data-preview-stage] *{--muted-foreground:#24435c;--destructive:#9f1239}[data-preview-stage] ::placeholder{color:#5b7488}`;
const set = (v) => `(()=>{const e=document.querySelector('${INPUT}');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(e,${JSON.stringify(v)});e.dispatchEvent(new Event("input",{bubbles:true}))})()`;
const rock = `[...document.querySelectorAll("[data-preview-stage] button")].find(e=>e.textContent==="Throw a rock").click()`;
// In the close-ups the caption takes the line where the field label is
const take = (block, actions, start) => ({ url: `/preview/${block}?l=en`, ready: INPUT, theme: "light", css: block === "pixel-password" ? `${css}[data-preview-stage] label{visibility:hidden}` : css, settle: 2000, cursorStart: start, actions });
const hand = { x: 868, y: 497 }; // on "Throw a rock"

const takes = {
  weak: take("pixel-password", [{ t: 0.05, glide: 0.01, quiet: true, pos: { x: 930, y: 560 }, js: set("cat") }, { t: 2.4, glide: 0.5, pos: hand, js: rock }], { x: 930, y: 560 }),
  build: take("pixel-password", [
    { t: 0.05, glide: 0.01, quiet: true, pos: { x: 800, y: 590 }, js: set("c") },
    ...[..."castle27K!"].map((_, i) => ({ t: [0, 1.6, 1.72, 1.84, 1.96, 2.08, 2.3, 2.42, 4.3, 6.1][i], glide: 0.05, quiet: true, pos: { x: 800, y: 590 }, js: set("castle27K!".slice(0, i + 1)) })),
  ], { x: 800, y: 590 }),
  strong: take("pixel-password", [{ t: 0.05, glide: 0.01, quiet: true, pos: { x: 930, y: 560 }, js: set("castle27K!") }, { t: 3.9, glide: 0.5, pos: hand, js: rock }], { x: 930, y: 560 }),
  form: take("pixel-signup", [
    { t: 0.05, glide: 0.01, quiet: true, pos: { x: 900, y: 700 }, js: `(()=>{const i=document.querySelectorAll('${INPUT}'),s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;[["mina@tea.co",0],["castle27K!",1]].forEach(([v,n])=>{s.call(i[n],v);i[n].dispatchEvent(new Event("input",{bubbles:true}))})})()` },
    { t: 3, glide: 0.4, sel: { sel: INPUT, nth: 2 } },
    { t: 4, glide: 0.4, sel: "[data-preview-stage] [data-pixel-send] button" },
  ], { x: 900, y: 700 }),
};

const ZH = {
  "Weak password?": "密碼太弱？", "It falls.": "垮了", "Brick": "磚牆", "Stone": "石牆", "Fortress": "城堡", "Now it holds.": "擋住了",
  "One fun\nsign-up": "註冊\n也好玩", "Pixel password castle\nfor React": "像素城牆密碼框\nReact 元件，附完整原始碼",
};
const tr = (s) => {
  if (LOCALE === "en") return s;
  if (!(s in ZH)) throw new Error(`no ${LOCALE} caption for ${JSON.stringify(s)}`);
  return ZH[s];
};
// Camera: the wall fills four fifths of the frame with the caption above it; the taller form sits right of a two-line caption.
// width is the page width in frame
const cam = (from, to, y = 425, y2 = y, side = 0) => [[0, from, y], [1, to, y2]].map(([at, w, cy]) => ({ at, target: "body", fill: VIEW.width / w, dx: -w * side, dy: cy - 450, fitHeight: false, ease: "out" }));

const shots = [
  { id: "01-weak", take: "weak", from: 1.75, speed: 0.8, dur: b(7), camera: cam(600, 480, 430, 425) },
  { id: "02-build", take: "build", from: 1.5, dur: b(13), camera: cam(580, 470, 428, 422) },
  { id: "03-hold", take: "strong", from: 3.3, dur: b(5), camera: cam(600, 470, 430, 422) },
  { id: "04-form", take: "form", from: 2.5, dur: b(8), camera: cam(680, 620, 455, 640, 0.11) },
  { id: "end", type: "card", dur: b(4), end: { name: "SunUI Pro", line: tr("Pixel password castle\nfor React"), url: "sunui.synvize.com" } },
];
const tag = (shot, at, text, out) => ({ kind: "tag", shot, at, text: tr(text), top: shot !== "04-form", ...(out ? { out } : {}) });
const cues = [
  tag("01-weak", 0, "Weak password?", 1.4), tag("01-weak", 1.45, "It falls."),
  tag("02-build", 1.2, "Brick", 2.8), tag("02-build", 2.95, "Stone", 4.6), tag("02-build", 4.75, "Fortress"),
  tag("03-hold", 1.2, "Now it holds."), tag("04-form", 0.1, "One fun\nsign-up"),
  { kind: "end", shot: "end", at: 0.05, ...shots[4].end },
];

export default {
  name: "castle", locale: LOCALE, fps: 30, bpm: BPM, clock: "js", typeLayer: "craft-type.html",
  music: { file: "promo/recent/music/buoyant-groove.mp3", start: 0.221 + (32 * 240) / BPM, firstHit: 0 },
  view: VIEW, dsf: Number(process.env.DSF || 4), bg: SKY, ink: "#0a0a0a", sizes: { "16x9": [1920, 1080] }, takes, shots, cues,
};
