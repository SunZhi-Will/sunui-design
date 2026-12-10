// Shot plan for the anime-preregister promo, read by director.mjs (footage and type pass) and director-compose.py (cut).
// One file, three cuts sharing the same shots: CUT=15 (default), CUT=6 (ad) and CUT=30 (adds the form, errors,
// the result line and the install command). LOCALE=zh-TW|en.
// Take times are seconds on the page's virtual clock; shot lengths are whole beats of the music (141.75 BPM, a beat is
// 0.42 s), so every cut lands on the grid. One promise: every sign-up lands like a hit.
// Plan and reasons: reports/宣傳影片為何不像宣傳片深度分析-2026-11-29.md §6.
//
// Showcase take (/preview/anime-preregister): tick at 0.45, hold the button from 1.6, the hold lands its hit at about 2.86,
// count turns 300,000 at about 3.31 (the showcase waits 450 ms), the bar finishes at about 3.7, the 300K chip pops at 4.01.
// Full take (/preview/rec-anime-preregister, the Pro demo, local only): see `full` below.

const S = "[data-preview-stage] section";
const check = `${S} label:has(input[type=checkbox])`;
const sel = {
  frame: S,
  count: `${S} p.leading-none`,
  chips: `${S} ol`,
  bar: `${S} [role=progressbar]`,
  check: [{ sel: `${check} > span`, nth: 0 }, { sel: `${check} > span`, nth: 1 }],
  button: `${S} button`,
  result: `${S} div:has(> span.isolate > button)`,
};
const unlock = [sel.count, sel.chips, sel.bar];

// "Triumph in C Major" (voxel-world boss theme, Suno Pro, see promo/anime-preregister/music/SOURCE.md)
const BPM = 141.75;
const b = (n) => (n * 60) / BPM;
const music = { file: "promo/anime-preregister/music/triumph-in-c-major.mp3", start: 135.81, firstHit: 0.07 };

// The submit button is press-and-hold (anime-hold, 1.2 s): the cursor holds a little longer, and everything after the
// hit lands 1.2 s later than it did with a click
const HOLD = 1.3;
const HOLD_SHIFT = 1.2;

const LOCALE = process.env.LOCALE || "zh-TW";
const CUT = process.env.CUT || "15";
const zh = LOCALE.startsWith("zh");

const main = { url: `/preview/anime-preregister?l=${LOCALE}`, ready: S, actions: [
  { t: 0.45, sel: { sel: `${check} > span`, nth: 0 }, glide: 0.4 },
  { t: 1.6, sel: sel.button, fx: 0.55, fy: 0.6, glide: 0.6, hold: HOLD },
] };
// Colour takes: tick early, hold from 1.0, so the chip pops at about 3.4
const colour = (spot, theme = "dark", extra = {}) => ({
  ...main,
  theme,
  cursor: false,
  css: spot ? `:root,.dark{--sunui-spot:${spot}!important}` : "",
  actions: [
    { t: 0.1, sel: { sel: `${check} > span`, nth: 0 }, glide: 0.05 },
    { t: 1.0, sel: sel.button, fx: 0.55, fy: 0.6, glide: 0.3, hold: HOLD },
  ],
  ...extra,
});
const control = (name, target, nth) => ({
  url: `/preview/${name}?l=${LOCALE}`,
  ready: `[data-preview-stage] ${target}`,
  cursor: false,
  actions: nth === undefined ? [] : [{ t: 0.3, sel: { sel: `[data-preview-stage] ${target}`, nth }, glide: 0.2 }],
});

// Full Pro demo: pick PC at 0.3, retype the email wrong at 1.1, hold at 2.2 (the form is submitted when the hold would
// land, about 3.46: the error shows and the form stays), fix it at 4.4. The sign-up itself is filmed on the showcase.
const F = {
  platforms: `${S} fieldset`,
  pc: { sel: `${S} fieldset label`, nth: 2 },
  email: `${S} input[type=email]`,
  emailRow: `${S} form > div:has(input[type=email])`,
  form: `${S} form`,
  check: { sel: `${S} label:has(input[type=checkbox]) > span`, nth: 0 },
  submit: `${S} form span.isolate > button`,
  result: `${S} form div:has(> [role=status])`,
};
const full = {
  url: `/preview/rec-anime-preregister?l=${LOCALE}`,
  ready: F.submit,
  dsf: 2,
  actions: [
    { t: 0.3, sel: F.pc, glide: 0.25 },
    { t: 1.1, kind: "type", sel: F.email, text: "player@exa", dur: 0.55, glide: 0.4, fx: 0.3 },
    { t: 2.2, sel: F.submit, fx: 0.5, fy: 0.6, glide: 0.4, hold: 1.2, submit: true },
    { t: 4.4, kind: "type", sel: F.email, text: "player@example.com", keep: 10, dur: 0.45, glide: 0.35, fx: 0.45 },
  ],
};

const T = zh
  ? {
      title: ["每一次登錄", "都像一記重擊"],
      tick: "勾一下，就有回應",
      press: "按住，蓄力",
      unlock: "全服解鎖",
      colour: "換成你的主題色",
      series: "動漫系列 · 13 件",
      platform: "選平台",
      typo: "打錯了？",
      stays: "表單不會清空",
      fix: "改好就能送",
      reader: "報讀器也聽得到",
      calm: "關掉特效也讀得懂",
      codeTitle: "一行裝好",
      again: "再看一次",
      kicker: "SunUI Pro · 動漫系列",
      name: "Anime Pre-register",
      line: "遊戲事前登錄頁的 React 元件",
      url: "sunui.synvize.com",
    }
  : {
      title: ["Every sign-up", "lands like a hit"],
      tick: "Tick it. It answers.",
      press: "Hold to charge.",
      unlock: "Everyone unlocks",
      colour: "Your theme colour",
      series: "Anime series · 13 parts",
      platform: "Pick a platform",
      typo: "Typo?",
      stays: "The form stays",
      fix: "Fix it, send it",
      reader: "Screen readers hear it",
      calm: "Effects off, still clear",
      codeTitle: "One command",
      again: "Once more",
      kicker: "SunUI Pro · Anime series",
      name: "Anime Pre-register",
      line: "A React block for game pre-registration pages",
      url: "sunui.synvize.com",
    };
const install = "npx shadcn@latest add @sunui-pro/anime-preregister";

// Shots. fx times are seconds from the shot's start on the output timeline.
const shot = {
  hit: { id: "01-hit", take: "main", from: 2.8, dur: b(2), camera: [
    { at: 0, target: sel.button, fill: 0.34 },
    { at: 1, target: sel.button, fill: 0.24, ease: "out" },
  ], fx: [{ at: 0.07, kind: "invert", frames: 2 }, { at: 0.07, kind: "shake", amp: 26, dur: 0.35 }] },
  unlock: { id: "02-unlock", take: "main", from: 3.2, dur: b(3), camera: [
    { at: 0, target: [sel.count, sel.chips], fill: 0.8 },
    { at: 1, target: [sel.count, sel.chips], fill: 0.9, ease: "linear" },
  ], fx: [{ at: 0.82, kind: "shake", amp: 18, dur: 0.3 }] },
  title: (beats = 4) => ({ id: "03-title", type: "card", dur: b(beats) }),
  tick: { id: "04-tick", take: "main", from: 0.22, dur: b(2), camera: [
    { at: 0, target: sel.check, fill: 0.62 },
    { at: 1, target: sel.check, fill: 0.7, ease: "linear" },
  ] },
  approach: { id: "05-approach", take: "main", from: 1.6 - b(1.5), dur: b(1.5), camera: [
    { at: 0, target: sel.frame, fill: 0.62 },
    { at: 1, target: sel.button, fill: 0.36, ease: "inOut" },
  ] },
  // The hold charging: the trace runs round the edge, the rumble word, the tremble past 60 %; cut just before the hit
  charge: { id: "05b-charge", take: "main", from: 2.8 - b(2.5), dur: b(2.5), camera: [
    { at: 0, target: sel.button, fill: 0.36 },
    { at: 1, target: sel.button, fill: 0.3, ease: "inOut" },
  ] },
  slow: { id: "06-slow", take: "main", from: 2.8, dur: b(3), speed: 0.25, camera: [
    { at: 0, target: sel.button, fill: 0.36 },
    { at: 1, target: sel.button, fill: 0.27, ease: "out" },
  ], fx: [{ at: 0.24, kind: "invert", frames: 2 }, { at: 0.24, kind: "shake", amp: 22, dur: 0.5 }] },
  ramp: { id: "07-ramp", take: "main", from: 3.18, dur: b(3), camera: [
    { at: 0, target: sel.button, fill: 0.27 },
    { at: 0.18, target: unlock, fill: 0.74, dy: 40, ease: "outExpo" },
    { at: 1, target: unlock, fill: 0.78, dy: 40, ease: "linear" },
  ], fx: [{ at: 0.83, kind: "shake", amp: 18, dur: 0.3 }] },
  chipSlow: { id: "07b-chip-slow", take: "main", from: 3.94, dur: b(3), speed: 0.25, camera: [
    { at: 0, target: sel.chips, fill: 0.62 },
    { at: 1, target: sel.chips, fill: 0.7, ease: "out" },
  ], fx: [{ at: 0.3, kind: "shake", amp: 14, dur: 0.4 }] },
  colours: (beats = 1) => [["red", "08a"], ["green", "08b"], ["amber", "08c"], ["cobaltLight", "08d"]].map(([take, id]) => ({
    id: `${id}-${take}`, take, from: 2.12 + HOLD_SHIFT - (beats - 1) * b(1), dur: b(beats), camera: [
      { at: 0, target: unlock, fill: 0.9 },
      { at: 1, target: unlock, fill: 0.96, ease: "linear" },
    ] })),
  series: (extra = false) => [
    { id: "09a-toggle", take: "toggle", from: 0.28, dur: b(1), camera: [{ at: 0, target: { sel: "[data-preview-stage] :has(> [role=switch])", nth: 0 }, fill: 0.55 }, { at: 1, target: { sel: "[data-preview-stage] :has(> [role=switch])", nth: 0 }, fill: 0.6, ease: "linear" }] },
    { id: "09b-rating", take: "rating", from: 0.28, dur: b(1), camera: [{ at: 0, target: "[data-preview-stage] [role=radiogroup]", fill: 0.5 }, { at: 1, target: "[data-preview-stage] [role=radiogroup]", fill: 0.55, ease: "linear" }] },
    { id: "09c-tabs", take: "tabs", from: 0.28, dur: b(1), camera: [{ at: 0, target: "[data-preview-stage] [role=tablist]", fill: 0.5 }, { at: 1, target: "[data-preview-stage] [role=tablist]", fill: 0.55, ease: "linear" }] },
    ...(extra
      ? [
          { id: "09d-radio", take: "radio", from: 0.28, dur: b(1), camera: [{ at: 0, target: [{ sel: "[data-preview-stage] label", nth: 0 }, { sel: "[data-preview-stage] label", nth: 2 }], fill: 0.6 }, { at: 1, target: [{ sel: "[data-preview-stage] label", nth: 0 }, { sel: "[data-preview-stage] label", nth: 2 }], fill: 0.66, ease: "linear" }] },
          { id: "09e-loader", take: "loader", from: 0.6, dur: b(1), camera: [{ at: 0, target: "[data-preview-stage] [role=status]", fill: 0.6 }, { at: 1, target: "[data-preview-stage] [role=status]", fill: 0.66, ease: "linear" }] },
        ]
      : []),
  ],
  end: (beats = 6) => ({ id: "10-end", take: "main", from: 4.6, dur: b(beats), dim: 0.86, camera: [
    { at: 0, target: sel.frame, fill: 0.62 },
    { at: 1, target: sel.frame, fill: 0.58, ease: "linear" },
  ] }),
  // 30 s only: the full demo
  platform: { id: "11-platform", take: "full", from: 0.1, dur: b(2), camera: [
    { at: 0, target: F.platforms, fill: 0.62 },
    { at: 1, target: F.platforms, fill: 0.68, ease: "linear" },
  ] },
  typo: { id: "12-typo", take: "full", from: 0.95, dur: b(3), camera: [
    { at: 0, target: F.emailRow, fill: 0.7 },
    { at: 1, target: F.emailRow, fill: 0.76, ease: "linear" },
  ] },
  stays: { id: "13-error", take: "full", from: 2.9, dur: b(3), camera: [
    { at: 0, target: F.form, fill: 0.7 },
    { at: 1, target: F.form, fill: 0.74, ease: "linear" },
  ] },
  fix: { id: "14-fix", take: "full", from: 4.32, dur: b(2), camera: [
    { at: 0, target: F.emailRow, fill: 0.76 },
    { at: 1, target: F.emailRow, fill: 0.7, ease: "linear" },
  ] },
  reader: { id: "15-reader", take: "main", from: 3.2, dur: b(3), camera: [
    { at: 0, target: sel.result, fill: 0.8 },
    { at: 1, target: sel.result, fill: 0.86, ease: "linear" },
  ] },
  calm: { id: "16-calm", take: "calm", from: 0.95, dur: b(3), camera: [
    { at: 0, target: [...unlock, sel.button], fill: 0.62 },
    { at: 1, target: [...unlock, sel.button], fill: 0.66, ease: "linear" },
  ] },
  code: { id: "17-code", type: "card", dur: b(6) },
};

const titleCues = (beats) => [
  { kind: "slam", shot: "03-title", at: 0.05, words: [T.title[0]], y: -0.1, size: 0.12 },
  { kind: "slam", shot: "03-title", at: b(beats >= 4 ? 2 : 1.5), words: [T.title[1]], y: 0.07, size: 0.12, accent: true },
  { kind: "lines", shot: "03-title", at: 0 },
];
const endCue = { kind: "end", shot: "10-end", at: 0.15, kicker: T.kicker, name: T.name, line: T.line, url: T.url };

const cuts = {
  // 34 beats, 14.4 s
  15: {
    shots: [shot.hit, shot.unlock, shot.title(4), shot.tick, shot.approach, shot.charge, shot.slow, shot.ramp, ...shot.colours(1), ...shot.series(), shot.end(6)],
    cues: [
      ...titleCues(4),
      { kind: "tag", shot: "04-tick", at: 0.1, text: T.tick },
      { kind: "tag", shot: "05-approach", at: 0.1, text: T.press, span: ["05-approach", "05b-charge"] },
      { kind: "slam", shot: "07-ramp", at: 0.8, words: [T.unlock], y: 0.36, size: 0.1, accent: true },
      { kind: "tag", shot: "08a-red", at: 0, text: T.colour, span: ["08a-red", "08d-cobaltLight"] },
      { kind: "tag", shot: "09a-toggle", at: 0, text: T.series, span: ["09a-toggle", "09c-tabs"] },
      endCue,
    ],
  },
  // 14 beats, 5.9 s: hook, promise, name
  6: {
    shots: [shot.hit, shot.unlock, shot.title(3), shot.end(6)],
    cues: [...titleCues(3), endCue],
  },
  // 70 beats, 29.6 s
  30: {
    shots: [
      shot.hit, shot.unlock, shot.title(4),
      shot.platform, shot.typo, shot.stays, shot.fix,
      shot.tick, shot.approach, shot.charge, shot.slow, shot.ramp, shot.chipSlow, shot.reader,
      ...shot.colours(3), ...shot.series(true), shot.code, shot.end(10),
    ],
    cues: [
      ...titleCues(4),
      { kind: "tag", shot: "11-platform", at: 0.08, text: T.platform },
      { kind: "tag", shot: "12-typo", at: 0.08, text: T.typo },
      { kind: "tag", shot: "13-error", at: 0.3, text: T.stays },
      { kind: "tag", shot: "14-fix", at: 0.08, text: T.fix },
      { kind: "tag", shot: "04-tick", at: 0.1, text: T.tick },
      { kind: "tag", shot: "05-approach", at: 0.1, text: T.press, span: ["05-approach", "05b-charge"] },
      { kind: "slam", shot: "07-ramp", at: 0.8, words: [T.unlock], y: 0.36, size: 0.1, accent: true },
      { kind: "tag", shot: "07b-chip-slow", at: 0.08, text: T.again },
      { kind: "tag", shot: "15-reader", at: 0.2, text: T.reader },
      { kind: "tag", shot: "08a-red", at: 0, text: T.colour, span: ["08a-red", "08d-cobaltLight"] },
      { kind: "tag", shot: "09a-toggle", at: 0, text: T.series, span: ["09a-toggle", "09e-loader"] },
      { kind: "code", shot: "17-code", at: 0.05, title: T.codeTitle, text: install, typeDur: 0.9 },
      endCue,
    ],
  },
};
if (!cuts[CUT]) throw new Error(`CUT must be one of ${Object.keys(cuts).join(", ")}`);

export default {
  // The 15 s cut keeps its original folder name
  name: CUT === "15" ? `anime-preregister-${LOCALE}` : `anime-preregister-${CUT}s-${LOCALE}`,
  locale: LOCALE,
  cut: CUT,
  fps: 30,
  bpm: BPM,
  music,
  view: { width: 1400, height: 1300 },
  dsf: 3,
  closeUpZoom: { "9x16": 1.35 },
  // The card: the camera follows it when the invite box appears and it shifts
  anchor: `${S} p.leading-none, ${S} > p`,
  bg: "#0a0a0a",
  sizes: { "16x9": [1920, 1080], "1x1": [1080, 1080], "9x16": [1080, 1920] },
  takes: {
    main,
    full,
    calm: colour("", "dark", { reducedMotion: true, dsf: 2, realtime: true }),
    red: colour("#e5484d"),
    green: colour("#30a46c"),
    amber: colour("#e8a013", "light"),
    cobaltLight: colour("", "light"),
    toggle: control("anime-toggle", "[role=switch]", 0),
    rating: control("anime-rating", "[role=radio]", 4),
    tabs: control("anime-tabs", "[role=tab]", 2),
    radio: control("anime-radio", "label", 2),
    loader: control("anime-loader", "[role=status]"),
  },
  shots: cuts[CUT].shots,
  cues: cuts[CUT].cues,
};
