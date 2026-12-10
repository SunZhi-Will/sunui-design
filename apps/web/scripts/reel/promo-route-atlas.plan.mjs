// Shot plan for the Route Atlas promo (SunUI Pro), read by director.mjs and director-compose.py.
// One promise: cut a cable, watch it reroute. Hook in the first frame (the Red Sea link flaring red as it is cut), beat cuts
// of one or two beats, the camera pushing in on the decisive object (the cut, the comet, the counter, the card), kinetic
// type, music.
// Takes are /preview/rec-route-atlas pages (the full block, local only: it imports Pro source).
// Camera targets on the globe have no DOM element, so they are points on the stage: the positions come from the block's own
// projection (frameRoute + makeView, stage 1298 x 811 at 46, 94 in a 1400 x 1000 view), worked out once with tsx.
// Music: "transit" (the user's own game HollowFog, see promo/route-atlas/music/SOURCE.md), about 109 BPM; the cut starts at
// 37.55 s so the drop after the near-silent break lands on the opening cut.
// LOCALE=zh-TW|en. DSF=1.5 for a fast rough cut.

const BPM = 109;
const b = (n) => (n * 60) / BPM;
const music = { file: "promo/route-atlas/music/transit.mp3", start: 37.55, firstHit: 0.03 };

const LOCALE = process.env.LOCALE || "zh-TW";
const zh = LOCALE.startsWith("zh");
const L = (zhText, enText) => (zh ? zhText : enText);

const G = "[data-part=globe]";
const STAGE = { cx: 695, cy: 499.5, w: 1298 };
/** A camera key framing a point of the page (CSS px) with a frame `width` px wide */
const spot = (at, x, y, width, ease) => ({ at, target: G, fill: STAGE.w / width, dx: x - STAGE.cx, dy: y - STAGE.cy, fitHeight: false, ease });
const wide = (at, width = 1360, ease) => spot(at, STAGE.cx, STAGE.cy, width, ease);
// 9x16: a frame w px wide is w * 16 / 9 tall; at 456 or less it stays inside the 811 px stage, so its edges never show. Wide shots
// scaled into a tall frame came out as a thin strip (2026-12-10), so they get their own framing there.
const tall = (keys) => ({ "9x16": keys });

const RED = "[data-scenario=red-sea]";
const ATL = "[data-scenario=transatlantic]";
const take = (actions, extra = {}) => ({
  url: `/preview/rec-route-atlas?l=${LOCALE}&theme=${extra.theme || "dark"}`,
  ready: G,
  theme: extra.theme || "dark",
  cursor: extra.cursor ?? true,
  settle: 2500,
  actions,
});

// red: Red Sea cut at 1.0 (fires at 1.06). The camera flies 1.1 s, the new route draws in from 1.31 for 0.8 s, then the
// packet loops (2.11 s on), 3.0 s each way.
const takes = {
  red: take([{ t: 1.0, sel: RED }]),
  atl: take([{ t: 0.5, sel: RED }, { t: 3.2, sel: ATL }]),
  // Restore all only renders once something is cut, and the director measures click targets at load: toggle both off instead
  restore: take([{ t: 0.5, sel: RED }, { t: 1.0, sel: ATL }, { t: 4.2, sel: ATL, glide: 0.4 }, { t: 4.6, sel: RED, glide: 0.3 }]),
  light: take([{ t: 0.5, sel: RED }], { theme: "light" }),
  calm: take([], { cursor: false }),
};

const T = zh
  ? { title: ["斷一條纜線", "看它改道"], reroute: "自動改道", delta: "+21.9 ms", trace: "路由重寫", card: "數字跟著變", again: "再斷一條", cape: "繞過好望角", track: "長度一比就懂", theme: "跟著主題", restore: "一鍵恢復", kicker: "SunUI Pro · 路由地球", name: "Route Atlas", line: "斷纜模擬地球，React 元件", url: "sunui.synvize.com" }
  : { title: ["Cut a cable.", "Watch it reroute."], reroute: "Reroutes itself", delta: "+21.9 ms", trace: "Traceroute rewrites", card: "Live figures", again: "Cut another", cape: "Round the Cape", track: "See the detour", theme: "Your theme", restore: "Restore in one tap", kicker: "SunUI Pro · Route Atlas", name: "Route Atlas", line: "An outage-simulator globe for React", url: "sunui.synvize.com" };

const shots = [
  // Hook: the Red Sea link flares red the moment it is cut, then the globe swings away
  { id: "01-cut", take: "red", from: 1.02, dur: b(2), camera: [spot(0, 546, 444, 560), spot(1, 546, 430, 400, "out")], fx: [{ at: 0.05, kind: "shake", amp: 10, dur: 0.3 }] },
  { id: "02-title", type: "card", dur: b(3) },
  { id: "03-reroute", take: "red", from: 1.25, dur: b(2), camera: [wide(0, 1360), wide(1, 1180)], cameraByAspect: tall([wide(0, 456), wide(1, 420)]) },
  // The comet down the US and out over the Pacific, the camera riding with it
  { id: "04-comet", take: "red", from: 2.46, dur: b(2), camera: [spot(0, 850, 245, 460), spot(1, 915, 450, 400, "linear")] },
  { id: "05-figure", take: "red", from: 1.3, dur: b(2), camera: [spot(0, 227, 528, 420), spot(1, 227, 528, 360, "linear")] },
  { id: "06-trace", take: "red", from: 1.2, dur: b(2), camera: [spot(0, 227, 755, 420), spot(1, 227, 755, 380, "linear")] },
  // The destination card rides with Hong Kong as the globe turns, and changes its figures on the way
  { id: "07-card", take: "red", from: 1.05, dur: b(2), camera: [spot(0, 1088, 300, 560), spot(1, 542, 245, 480)] },
  { id: "08-atlantic", take: "atl", from: 3.22, dur: b(2), camera: [spot(0, 920, 325, 520), spot(1, 920, 325, 420, "out")], fx: [{ at: 0.05, kind: "shake", amp: 8, dur: 0.25 }] },
  { id: "09-cape", take: "atl", from: 3.5, dur: b(2), camera: [wide(0, 1160), wide(1, 1300)], cameraByAspect: tall([spot(0, 695, 499.5, 420), spot(1, 695, 499.5, 456)]) },
  { id: "10-track", take: "atl", from: 3.45, dur: b(2), camera: [spot(0, 227, 560, 380), spot(1, 227, 560, 330, "linear")] },
  { id: "11-light", take: "light", from: 2.4, dur: b(1), camera: [wide(0, 1300), wide(1, 1240, "linear")], cameraByAspect: tall([wide(0, 456), wide(1, 430, "linear")]) },
  { id: "12-light-comet", take: "light", from: 2.9, dur: b(1), camera: [spot(0, 880, 300, 460), spot(1, 905, 380, 440, "linear")] },
  { id: "13-restore", take: "restore", from: 4.58, dur: b(2), camera: [wide(0, 1180), wide(1, 1320)], cameraByAspect: tall([wide(0, 420), wide(1, 456)]) },
  { id: "14-end", take: "calm", from: 3.0, dur: b(5), dim: 0.86, camera: [wide(0, 1500), wide(1, 1380, "linear")], cameraByAspect: tall([wide(0, 456), wide(1, 420, "linear")]) },
];

const cues = [
  { kind: "slam", shot: "02-title", at: 0.05, words: [T.title[0]], y: -0.1, size: 0.11 },
  { kind: "slam", shot: "02-title", at: b(1.5), words: [T.title[1]], y: 0.07, size: 0.11, accent: true },
  { kind: "lines", shot: "02-title", at: 0 },
  { kind: "tag", shot: "03-reroute", at: 0.1, text: T.reroute },
  { kind: "tag", shot: "05-figure", at: 0.1, text: T.delta },
  { kind: "tag", shot: "06-trace", at: 0.1, text: T.trace },
  { kind: "tag", shot: "07-card", at: 0.1, text: T.card },
  { kind: "tag", shot: "08-atlantic", at: 0.1, text: T.again },
  { kind: "tag", shot: "09-cape", at: 0.1, text: T.cape },
  { kind: "tag", shot: "10-track", at: 0.1, text: T.track },
  { kind: "tag", shot: "11-light", at: 0, text: T.theme, span: ["11-light", "12-light-comet"] },
  { kind: "tag", shot: "13-restore", at: 0.1, text: T.restore },
  { kind: "end", shot: "14-end", at: 0.15, kicker: T.kicker, name: T.name, line: T.line, url: T.url },
];

export default {
  name: `route-atlas-${LOCALE}`,
  locale: LOCALE,
  fps: 30,
  bpm: BPM,
  music,
  view: { width: 1400, height: 1000 },
  dsf: Number(process.env.DSF || 3),
  bg: "#0a0a0a",
  spot: "#7aa2ff",
  sizes: { "16x9": [1920, 1080], "1x1": [1080, 1080], "9x16": [1080, 1920] },
  takes,
  shots,
  cues,
};
