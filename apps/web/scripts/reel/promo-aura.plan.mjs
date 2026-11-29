// Shot plan for the Aura series promo (SunUI skin), read by director.mjs and director-compose.py.
// One promise: press it and it fights back. Hook in the first frame (the button's impact), beat cuts of one or two beats,
// the camera pushing in on each control, kinetic type, music.
// Takes are /preview/rec-aura pages (one control each, local only); clicks go to its light-DOM proxies.
// Music: "Roadside Skirmish" (voxel-world regional boss theme, Suno Pro, see promo/aura/music/SOURCE.md), 129 BPM;
// the cut starts on the downbeat at 97.07 s, where the track lifts after a quieter bar.
// LOCALE=zh-TW|en. DSF=1.5 for a fast rough cut.

const BPM = 129;
const b = (n) => (n * 60) / BPM;
const music = { file: "promo/aura/music/roadside-skirmish.mp3", start: 97.07, firstHit: 0.05 };

const LOCALE = process.env.LOCALE || "zh-TW";
const zh = LOCALE.startsWith("zh");

const P = (name) => `[data-proxy="${name}"]`;
const STAGE = P("@stage");
const L = (zhText, enText) => (zh ? zhText : enText);
const BTN = P(L("開打", "FIGHT"));
const HOLDBTN = P(L("長按確認", "Hold to confirm"));
const take = (c, actions, extra = {}) => ({
  url: `/preview/rec-aura?c=${c}&l=${LOCALE}&el=${extra.el || "cobalt"}&theme=${extra.theme || "dark"}`,
  ready: STAGE,
  theme: extra.theme || "dark",
  cursor: extra.cursor ?? false,
  settle: 2500,
  actions,
});

// The button: press at 0.4, hold 1.0 s (pressure rings close in), release at about 1.46; the impact fires 45 ms later
const pressUnleash = [{ t: 0.4, sel: BTN, hold: 1.0, glide: 0.3 }];
const HIT = 1.5;

const takes = {
  button: take("button", pressUnleash, { cursor: true }),
  ember: take("button", pressUnleash, { el: "ember" }),
  verdant: take("button", pressUnleash, { el: "verdant" }),
  cobaltLight: take("button", pressUnleash, { theme: "light" }),
  slider: take("slider", [{ t: 0.3, sel: P("100% Break") }]),
  meter: take("meter", [{ t: 0.3, sel: P("LV.3 Max") }]),
  checkbox: take("checkbox", [{ t: 0.3, sel: P("Demo 3× Chain") }]),
  toggle: take("toggle", [{ t: 0.3, sel: P("Toggle ON") }]),
  tabs: take("tabs", [{ t: 0.3, sel: P(L("弓手", "Archer")) }]),
  radio: take("radio", [{ t: 0.3, sel: P("Flame") }]),
  hold: take("hold", [{ t: 0.3, sel: P("Demo Hold") }]),
  toast: take("toast", [{ t: 0.3, sel: P("Send cut-in alert") }, { t: 2.6, sel: P("Dismiss notification") }]),
  copy: take("copy", [{ t: 0.3, sel: P("02 Flash-Cleave") }]),
  dropzone: take("dropzone", [{ t: 0.3, sel: P("02 Alchemy Forge") }]),
};

const cam = (fill0, fill1, ease = "linear", target = STAGE) => [
  { at: 0, target, fill: fill0 },
  { at: 1, target, fill: fill1, ease },
];

const T = zh
  ? { title: ["一按下去", "就開打"], press: "按住，放手", beam: "光束對決", hold: "長按引爆", series: "十二個控制項", slice: "一刀兩斷", colour: "換你的配色", meter: "集氣到滿", kicker: "SunUI Pro · Aura 格鬥系列", name: "Aura 格鬥", line: "十二個帶即時特效的 React 控制項", url: "sunui.synvize.com" }
  : { title: ["Press it.", "It fights back."], press: "Hold, release", beam: "Beam clash", hold: "Hold to detonate", series: "Twelve controls", slice: "Sliced in half", colour: "Your colours", meter: "Full power", kicker: "SunUI Pro · Aura series", name: "Aura", line: "Twelve React controls with live effects", url: "sunui.synvize.com" };

const shots = [
  { id: "01-hit", take: "button", from: HIT, dur: b(2), camera: cam(0.26, 0.2, "out", BTN), fx: [{ at: 0.03, kind: "invert", frames: 2 }, { at: 0.03, kind: "shake", amp: 26, dur: 0.35 }] },
  { id: "02-beam", take: "slider", from: 0.9, dur: b(2), camera: cam(0.6, 0.68, "linear", P("Beam clash power balance")) },
  { id: "03-title", type: "card", dur: b(3) },
  { id: "04-charge", take: "button", from: 0.42, dur: b(2), camera: cam(0.22, 0.3, "inOut", BTN) },
  { id: "05-hold-charge", take: "hold", from: 1.5, dur: b(2), camera: cam(0.3, 0.38, "linear", HOLDBTN) },
  { id: "06-hold-boom", take: "hold", from: 3.05, dur: b(2), camera: cam(0.38, 0.32, "out", HOLDBTN), fx: [{ at: 0.05, kind: "shake", amp: 20, dur: 0.4 }] },
  { id: "07-toggle", take: "toggle", from: 0.35, dur: b(1), camera: cam(0.28, 0.33, "linear", P(L("加速", "TURBO"))) },
  { id: "08-tabs", take: "tabs", from: 0.35, dur: b(1), camera: cam(0.52, 0.58, "linear", [P(L("劍士", "Sword")), P(L("弓手", "Archer"))]) },
  { id: "09-radio", take: "radio", from: 0.4, dur: b(1), camera: cam(0.46, 0.52, "linear", [P("Flame"), P("Gale")]) },
  { id: "10-check", take: "checkbox", from: 0.75, dur: b(1), camera: cam(0.58, 0.64, "linear", [{ sel: `[data-proxy^='${L("完成教學", "Finish the tutorial")}']` }, { sel: `[data-proxy^='${L("三連勝", "Win three")}']` }]) },
  { id: "11-toast-in", take: "toast", from: 0.62, dur: b(2), camera: [{ at: 0, target: STAGE, fill: 0.95, dy: -50 }, { at: 1, target: STAGE, fill: 1, dy: -50, ease: "linear" }] },
  { id: "12-slice", take: "toast", from: 2.6, dur: b(1), camera: [{ at: 0, target: STAGE, fill: 1, dy: -50 }, { at: 1, target: STAGE, fill: 0.95, dy: -50, ease: "linear" }] },
  { id: "13-copy", take: "copy", from: 0.35, dur: b(1), camera: cam(0.8, 0.88) },
  { id: "14-drop", take: "dropzone", from: 0.6, dur: b(2), camera: cam(0.86, 0.8) },
  { id: "15a-ember", take: "ember", from: HIT, dur: b(1), camera: cam(0.26, 0.24, "linear", BTN) },
  { id: "15b-verdant", take: "verdant", from: HIT, dur: b(1), camera: cam(0.26, 0.24, "linear", BTN) },
  { id: "15c-light", take: "cobaltLight", from: HIT, dur: b(1), camera: cam(0.26, 0.24, "linear", BTN) },
  { id: "16-meter", take: "meter", from: 1.0, dur: b(2), camera: cam(0.84, 0.9) },
  { id: "17-end", take: "button", from: 3.2, dur: b(5), dim: 0.86, camera: cam(0.3, 0.28, "linear", BTN) },
];

const cues = [
  { kind: "slam", shot: "03-title", at: 0.05, words: [T.title[0]], y: -0.1, size: 0.12 },
  { kind: "slam", shot: "03-title", at: b(1.5), words: [T.title[1]], y: 0.07, size: 0.12, accent: true },
  { kind: "lines", shot: "03-title", at: 0 },
  { kind: "tag", shot: "04-charge", at: 0.08, text: T.press },
  { kind: "tag", shot: "05-hold-charge", at: 0.08, text: T.hold, span: ["05-hold-charge", "06-hold-boom"] },
  { kind: "tag", shot: "07-toggle", at: 0, text: T.series, span: ["07-toggle", "10-check"] },
  { kind: "tag", shot: "12-slice", at: 0.1, text: T.slice },
  { kind: "tag", shot: "15a-ember", at: 0, text: T.colour, span: ["15a-ember", "15c-light"] },
  { kind: "slam", shot: "16-meter", at: 0.5, words: [T.meter], y: 0.34, size: 0.1, accent: true },
  { kind: "end", shot: "17-end", at: 0.15, kicker: T.kicker, name: T.name, line: T.line, url: T.url },
];

export default {
  name: `aura-${LOCALE}`,
  locale: LOCALE,
  fps: 30,
  bpm: BPM,
  music,
  // The page is laid out per aspect, so tall and square close-ups never reach past the rendered page
  view: { "9x16": { width: 1000, height: 1800 }, "1x1": { width: 1200, height: 1200 } }[process.argv[3]] || { width: 1400, height: 1000 },
  dsf: Number(process.env.DSF || 3),
  closeUpZoom: { "9x16": 1.3 },
  bg: "#0a0a0a",
  spot: "#7aa2ff",
  sizes: { "16x9": [1920, 1080], "1x1": [1080, 1080], "9x16": [1080, 1920] },
  takes,
  shots,
  cues,
};
