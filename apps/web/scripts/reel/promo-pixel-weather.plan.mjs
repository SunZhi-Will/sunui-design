// "Drag the day": pixel-weather (Pro) in one film. One banner whose painting changes, one hand that never lets go, then the whole
// demo on one drag. The stage is promo/pixel-weather/film.jsx. LOCALE=en|zh-TW changes captions and the card's language.
// The camera uses only 960 and 480 px wide frames, so an art pixel is always 4 or 8 output pixels and stays sharp.
// Build: bash promo/pixel-weather/make.sh. Music: "Buoyant Groove" (promo/recent/music/SOURCE.md), 125.64 BPM.
import path from "node:path";
import { pathToFileURL } from "node:url";

const BPM = 125.64;
const b = (n) => (n * 60) / BPM;
const LOCALE = process.env.LOCALE || "en";
const page = pathToFileURL(path.resolve(import.meta.dirname, "../../check-out/pixel-weather-film/index.html")).href;
const take = (shot) => ({ url: `${page}?l=${LOCALE}&shot=${shot}`, ready: "[role=slider]", theme: "light", settle: 1200, cursor: false, actions: [{ t: 0.02, quiet: true, pos: { x: 0, y: 0 }, js: "window.__go()" }] });
const takes = Object.fromEntries(["day", "hill", "city", "onsen", "all"].map((s) => [s, take(s)]));

const ZH = {
  "Drag the day": "拖一下，就是一天", "Lanterns come on": "燈籠一盞盞亮", "Storm rolls in": "暴雨來了", "Northern lights": "極光出現了", "One drag, every place": "四個地方一起天黑",
  "Pixel weather cards\nfor React": "像素天氣卡\nReact 元件，附完整原始碼",
};
const tr = (s) => {
  if (LOCALE === "en") return s;
  if (!(s in ZH)) throw new Error(`no ${LOCALE} caption for ${JSON.stringify(s)}`);
  return ZH[s];
};
const VIEW = { width: 1400, height: 900 };
// x, y: middle of the frame in the page
const cam = (w, x = 700, y = 450) => [{ at: 0, target: "body", fill: VIEW.width / w, dx: x - 700, dy: y - 450, fitHeight: false }];
const shot = (id, t, from, beats, camera, tag) => ({ id, take: t, from, dur: b(beats), camera, tag });

const shots = [
  shot("01-day", "day", 0.1, 14, cam(960), "Drag the day"),
  shot("02-hill", "hill", 0.1, 6, cam(960), "Lanterns come on"),
  shot("03-lanterns", "hill", 0.1 + b(6), 4, cam(480, 800, 475)),
  shot("04-city", "city", 0.1, 6, cam(960), "Storm rolls in"),
  shot("05-train", "city", 0.1 + b(6), 4, cam(480, 640, 500)),
  shot("06-onsen", "onsen", 0.1, 6, cam(960), "Northern lights"),
  shot("07-monkeys", "onsen", 0.1 + b(6), 4, cam(480, 640, 500)),
  shot("08-all", "all", 0.1, 11, cam(960), "One drag, every place"),
  { id: "end", type: "card", dur: b(5), end: { name: "SunUI Pro", line: tr("Pixel weather cards\nfor React"), url: "sunui.synvize.com" } },
];
const cues = shots.filter((s) => s.tag || s.end).map((s) => (s.end ? { kind: "end", shot: s.id, at: 0.05, ...s.end } : { kind: "tag", shot: s.id, at: 0, text: tr(s.tag), top: true }));

export default {
  name: `pixel-weather-${LOCALE}`, locale: LOCALE, fps: 30, bpm: BPM, clock: "js", typeLayer: "craft-type.html",
  music: { file: "promo/recent/music/buoyant-groove.mp3", start: 0.221 + (24 * 240) / BPM, firstHit: 0 },
  view: VIEW, dsf: Number(process.env.DSF || 4), bg: "#f6b48f", ink: "#0a0a0a", sizes: { "16x9": [1920, 1080] }, takes, shots, cues,
};
