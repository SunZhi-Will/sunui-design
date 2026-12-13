// Shot plans for the December 2026 Pro blocks, read by director.mjs and director-compose.py.
// FILM=shred|upload|glass|recorder|chart|stage|roundup. DSF=2 for a fast rough cut.
// Each film makes one promise: the result is moving in the first frame, then a title, one or two second shots on the beat with the
// camera pushing in on the thing that decides, and the name at the end. Calm type (type/craft-type.html) and a flat spot colour
// behind a light block, because dark grey on black disappears in a feed.
// Takes are /preview/rec-recent pages (local only: they import Pro source), stepped on the page's own clock (clock: "js").
// Music: "Buoyant Groove" (the user's own Suno track, see promo/recent/music/SOURCE.md), 125.64 BPM; every film starts on a bar line.

const FILM = process.env.FILM || "shred";
const BPM = 125.64;
const b = (n) => (n * 60) / BPM;
const bar = (n) => 0.221 + (n * 240) / BPM;

const VIEW = { width: 1400, height: 900 };
/** A camera key framing a point of the page (CSS px) with a frame `width` px wide */
const spot = (at, x, y, width, ease) => ({ at, target: "[data-stage]", fill: VIEW.width / width, dx: x - VIEW.width / 2, dy: y - VIEW.height / 2, fitHeight: false, ease });
const push = (x, y, from, to, ease = "out") => [spot(0, x, y, from), spot(1, x, y, to, ease)];

/** Click the first control in the block whose label starts with this */
const by = (label) => `[...document.querySelectorAll("[data-rec] button,[data-rec] [role]")].find(e=>(e.getAttribute("aria-label")||e.textContent).startsWith(${JSON.stringify(label)}))?.click()`;
const press = (t, label, x, y, extra = {}) => ({ t, js: by(label), pos: { x, y }, ...extra });

const BG = {
  shred: "#f3a48c", upload: "#a9cdf6", glass: "#2f5fe0", recorder: "#8ea8de", chart: "#f6c945", stage: "#9fd3b4",
};
const take = (block, actions, o = {}) => ({
  url: `/preview/rec-recent?b=${block}&l=en${o.wait ? "&wait=1" : ""}&bg=${encodeURIComponent(o.bg || BG[block])}`,
  ready: "[data-stage]",
  theme: o.theme || "light",
  cursor: o.cursor ?? true,
  cursorStart: o.cursorStart,
  css: o.css,
  settle: 2000,
  actions,
});

const HOLD = "button.touch-none";
const night = "#15171c";

// ---- takes ----
const shredTake = (o) => take("shred", [{ t: 0.4, sel: HOLD, hold: 1.5, glide: 0.4 }, press(3.5, "Undo", 846, 318)], { cursorStart: { x: 800, y: 520 }, ...o });
const uploadTake = (o) => take("upload", [press(0.5, "Image", 788, 414), press(1.15, "Audio", 695, 572, { glide: 0.4 }), press(1.8, "Zip", 600, 414, { glide: 0.4 }), press(2.6, "Send", 705, 474, { glide: 0.45 }), { t: 4.2, js: "0", quiet: true, pos: { x: 930, y: 640 } }], { cursorStart: { x: 900, y: 600 }, ...o });
// The cells' own side padding leaves the open player 10 px short in a three-column desk, so it is narrowed here
const CLEAR = "[data-rec] .bg-muted\\/50{background:transparent!important;padding-inline:8px!important}";
const glass = (actions, o) => take("glass", actions, { css: CLEAR, ...o });
/** Only the nth control on screen */
const only = (n) => `${CLEAR}[data-rec]>div>:not(:nth-child(${n})){visibility:hidden}`;
const PLAYER = { js: "document.querySelector('[data-part=player-open]').click()", pos: { x: 976, y: 520 } };
const STACK = { js: "document.querySelector('[data-part=stack-expand]').click()", pos: { x: 976, y: 252 } };
const chartTake = (o) => take("chart", [{ t: 0.3, sel: "[data-view=bars]" }, { t: 1.8, sel: "[data-view=rank]" }, { t: 3.3, sel: "[data-view=area]" }, { t: 4.8, sel: "[data-view=heatmap]" }, { t: 6.9, sel: "[data-view=radial]" }], { cursorStart: { x: 895, y: 420 }, css: "[data-rec]>div{grid-template-columns:1fr!important}[data-rec]>div>:nth-child(2){display:none}", ...o });
const stick = (t, x, y) => ({ t, glide: 0.28, pos: { x, y }, js: `document.querySelector('[role=group][aria-label="Welcome stage"]').dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,button:0,pointerId:1,pointerType:"mouse",clientX:${x},clientY:${y}}))` });
const stageTake = (o) => take("stage", [{ t: 0.1, js: "window.__mount()", pos: { x: 1240, y: 820 }, quiet: true }, stick(5.3, 450, 320), stick(5.75, 930, 330), stick(6.2, 560, 630), stick(6.65, 790, 640), stick(7.1, 700, 290)], { wait: true, cursorStart: { x: 1240, y: 820 }, ...o });
const tug = Array.from({ length: 36 }, (_, i) => {
  const t = 2 + i * 0.05, a = (i / 36) * Math.PI * 1.3 - 0.6;
  const x = Math.round(700 + Math.cos(a) * 205), y = Math.round(450 + Math.sin(a) * 78);
  return { t, quiet: true, glide: 0.05, pos: { x, y }, js: `document.querySelector("[data-rec] button").dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerType:"mouse",clientX:${x},clientY:${y}}))` };
});
const REC = { t: 0.4, sel: "[data-rec] button", glide: 0.4 };
const recTake = (o) => take("recorder", [REC, press(4, "Stop", 826, 458)], { cursorStart: { x: 800, y: 560 }, ...o });

const takes = {
  shred: shredTake(),
  shredEarly: take("shred", [{ t: 0.4, sel: HOLD, hold: 0.72, glide: 0.4 }], { cursorStart: { x: 800, y: 520 } }),
  shredDark: shredTake({ theme: "dark", bg: night }),
  upload: uploadTake(),
  uploadDark: uploadTake({ theme: "dark", bg: night }),
  glassAll: glass([press(0.3, "Actions", 695, 232), { t: 0.42, ...STACK, quiet: true, glide: 0.1 }, { t: 0.54, js: by("Accent colour"), pos: { x: 414, y: 520 }, quiet: true }, { t: 0.66, js: by("Night"), pos: { x: 762, y: 626 }, quiet: true }, { t: 0.78, ...PLAYER, quiet: true }], { cursor: false }),
  glassActions: glass([press(0.35, "Actions", 700, 236)], { css: only(2), cursorStart: { x: 800, y: 380 } }),
  glassStack: glass([{ t: 0.35, ...STACK }], { css: only(3), cursorStart: { x: 1050, y: 400 } }),
  glassWeather: glass([press(0.35, "Night", 762, 628), press(1.6, "Morning", 628, 628)], { css: only(5), cursorStart: { x: 800, y: 720 } }),
  glassPlayer: glass([{ t: 0.35, ...PLAYER }], { css: only(6), cursorStart: { x: 1060, y: 690 } }),
  glassSwatch: glass([press(0.35, "Accent colour", 414, 520), { t: 1.15, pos: { x: 452, y: 520 }, js: `document.activeElement.blur();document.querySelectorAll("[data-rec] [role=radiogroup] [role=radio]")[2]?.click()` }, { t: 1.95, pos: { x: 480, y: 520 }, js: `document.activeElement.blur();document.querySelectorAll("[data-rec] [role=radiogroup] [role=radio]")[3]?.click()` }], { cursorStart: { x: 520, y: 650 } }),
  glassSearch: glass([{ t: 0.3, js: "document.querySelector('[data-rec] input').focus()", pos: { x: 440, y: 234 } }, { t: 0.7, kind: "type", sel: "[data-rec] input", text: "gl", dur: 0.3 }], { css: only(1), cursorStart: { x: 520, y: 380 } }),
  rec: recTake(),
  recTug: take("recorder", [REC, ...tug], { cursorStart: { x: 800, y: 560 } }),
  recGreen: recTake({ css: ":root{--sunui-spot:#1f9d6b!important}" }),
  recRed: recTake({ css: ":root{--sunui-spot:#e0503a!important}" }),
  chart: chartTake(),
  chartDark: chartTake({ theme: "dark", bg: night }),
  stage: stageTake(),
  stageDark: stageTake({ theme: "dark", bg: night }),
};

// ---- films ----
const shot = (id, t, from, beats, camera, tag, extra = {}) => ({ id, take: t, from, dur: b(beats), camera, tag, ...extra });
/** A push with the subject right of centre, leaving the left of the frame to the caption */
const aside = (x, y, from, to, ease = "out", by = 0.13) => [spot(0, x - from * by, y, from), spot(1, x - to * by, y, to, ease)];
const title = (words, beats = 3) => ({ id: "title", type: "card", dur: b(beats), title: words });
const end = (name, line) => ({ id: "end", type: "card", dur: b(5), end: { name, line, url: "sunui.synvize.com" } });
const ink = "#0a0a0a", white = "#ffffff";

const films = {
  shred: {
    bg: BG.shred, ink, start: bar(11),
    shots: [
      shot("01-hook", "shred", 1.05, 2, push(695, 385, 520, 430)),
      title(["Don’t click delete.", "Shred it."]),
      shot("02-hold", "shred", 0.12, 6, aside(695, 400, 780, 680, "inOut"), "Hold to shred"),
      shot("03-rewind", "shredEarly", 0.5, 3, aside(695, 372, 680, 620), "Let go,\nit rewinds"),
      shot("04-undo", "shred", 3.1, 4, aside(695, 380, 720, 640, "inOut"), "Undo plays it\nbackwards"),
      shot("05-close", "shred", 1.25, 2, push(600, 392, 330, 290, "linear"), null, { speed: 0.45 }),
      shot("06-dark", "shredDark", 0.85, 3, aside(695, 385, 700, 640), "Light or dark", { tagInk: white }),
      end("Shred Delete", "A delete you can feel, and take back. SunUI Pro, for React"),
    ],
  },
  upload: {
    bg: BG.upload, ink, start: bar(28),
    shots: [
      shot("01-hook", "upload", 3.9, 2, push(695, 462, 440, 370)),
      title(["Six file types.", "One dial."]),
      shot("02-pick", "upload", 0.2, 5, aside(695, 462, 780, 680, "inOut"), "Pick by type"),
      shot("03-send", "upload", 2.3, 2, aside(695, 462, 660, 620), "One button\nsends"),
      shot("04-ring", "upload", 3.1, 4, aside(695, 462, 680, 630, "linear"), "The ring is\nthe progress", { speed: 1.25 }),
      shot("05-done", "upload", 5.9, 4, aside(695, 462, 630, 720, "inOut"), "Green when\nit’s sent"),
      shot("06-dark", "uploadDark", 3.6, 3, aside(695, 462, 700, 640), "Light or dark", { tagInk: white }),
      end("Radial Upload", "An upload dial that sorts your files. SunUI Pro, for React"),
    ],
  },
  glass: {
    bg: BG.glass, ink: white, start: bar(52),
    shots: [
      shot("01-hook", "glassAll", 0.3, 3, push(695, 440, 980, 860)),
      title(["Six controls.", "All glass."]),
      shot("02-actions", "glassActions", 0.2, 3, push(695, 296, 520, 440), "Grows out\nof a pill"),
      shot("03-stack", "glassStack", 0.2, 3, aside(966, 300, 560, 490), "Fans out"),
      shot("04-search", "glassSearch", 0.25, 3, aside(424, 290, 540, 470, "out", 0.08), "Opens in place"),
      shot("05-weather", "glassWeather", 0.25, 4, push(695, 575, 520, 450), "Day to night"),
      shot("06-player", "glassPlayer", 0.2, 3, aside(966, 570, 540, 460), "A player\nin a pill"),
      shot("07-tint", "glassSwatch", 0.3, 5, [spot(0, 424, 560, 480), spot(0.35, 424, 560, 470), spot(1, 695, 462, 1060)], "One accent,\nall six"),
      end("Glass Widgets", "Six glass controls, one accent. SunUI Pro, for React"),
    ],
  },
  recorder: {
    bg: BG.recorder, ink: white, start: bar(64),
    shots: [
      shot("01-hook", "rec", 0.42, 3, push(700, 450, 560, 470)),
      title(["A record button,", "poured in glass."]),
      shot("02-listen", "rec", 1.3, 4, push(700, 450, 700, 520, "linear"), "Glows with\nyour voice"),
      shot("03-tug", "recTug", 2.1, 4, push(700, 450, 600, 520), "The edge\nreaches for you"),
      shot("04-macro", "rec", 2.2, 2, [spot(0, 620, 450, 300), spot(1, 780, 450, 300, "inOut")]),
      shot("05-stop", "rec", 3.6, 3, push(700, 450, 520, 600), "One tap, done"),
      shot("06-green", "recGreen", 0.9, 2, push(700, 450, 620, 560), "Your brand\ncolour", { span: "07-red" }),
      shot("07-red", "recRed", 1.6, 2, push(700, 450, 560, 520)),
      end("Liquid Glass Recorder", "A voice button that feels alive. SunUI Pro, for React"),
    ],
  },
  chart: {
    bg: BG.chart, ink, start: bar(19),
    shots: [
      shot("01-hook", "chart", 0.4, 3, push(700, 474, 800, 700)),
      title(["One day.", "Five charts."]),
      shot("02-rank", "chart", 1.7, 3, aside(700, 474, 800, 730), "Same bars,\nnew order"),
      shot("03-area", "chart", 3.2, 3, aside(700, 474, 800, 730), "Into an area"),
      shot("04-week", "chart", 4.7, 4, aside(700, 474, 800, 730), "Out to a week"),
      shot("05-dial", "chart", 6.8, 3, aside(700, 474, 730, 800), "Back to the dial"),
      shot("06-dark", "chartDark", 0.4, 3, aside(700, 474, 800, 730), "Light or dark", { tagInk: white }),
      end("Morph Chart", "Every bar travels to its next view. SunUI Pro, for React"),
    ],
  },
  stage: {
    bg: BG.stage, ink, start: bar(5),
    shots: [
      shot("01-hook", "stage", 2.15, 3, push(720, 450, 760, 660)),
      title(["Give your homepage", "an entrance."]),
      shot("02-curtain", "stage", 0.22, 2, push(700, 460, 1100, 1000), "Curtain up"),
      shot("03-doodles", "stage", 0.75, 4, push(700, 470, 1000, 820, "inOut"), "Doodles,\nthen a pouch"),
      shot("04-hello", "stage", 3.75, 4, push(1000, 690, 480, 430), "It says hi"),
      shot("05-stick", "stage", 5.05, 5, push(700, 470, 940, 1020, "linear"), "Visitors leave\nstickers"),
      shot("06-dark", "stageDark", 2.2, 3, push(720, 460, 900, 800), "Light or dark", { tagInk: white }),
      end("Playful Stage", "A one-time welcome intro. SunUI Pro, for React"),
    ],
  },
  // Only blocks that are live on the site: a block that is not deployed yet gets its own film, not a place here
  roundup: {
    bg: "#f4f4f2", ink, start: bar(11),
    shots: [
      shot("01-recorder", "rec", 0.5, 3, push(700, 450, 620, 520), "Liquid Glass\nRecorder", { tagInk: white }),
      title(["New in SunUI."], 2),
      shot("02-stage", "stage", 2.15, 3, push(720, 450, 820, 700), "Playful Stage"),
      shot("03-chart", "chart", 0.4, 3, aside(700, 474, 820, 740), "Morph Chart"),
      shot("04-upload", "upload", 3.6, 3, aside(695, 462, 700, 620), "Radial Upload"),
      shot("05-glass", "glassAll", 0.3, 3, push(695, 470, 1080, 980), "Glass Widgets", { tagInk: white }),
      shot("06-week", "chart", 4.85, 2, push(700, 474, 760, 700)),
      shot("07-stick", "stage", 5.6, 2, push(700, 470, 900, 820)),
      shot("08-tug", "recTug", 2.2, 2, push(700, 450, 560, 500)),
      shot("09-sent", "upload", 5.9, 2, push(695, 462, 480, 430)),
      shot("10-night", "glassWeather", 0.35, 2, push(695, 575, 480, 430)),
      end("SunUI Pro", "Animated React and Tailwind blocks"),
    ],
  },
};

const film = films[FILM];
const cues = film.shots.flatMap((s) => [
  s.title && { kind: "title", shot: s.id, at: 0, words: s.title },
  s.end && { kind: "end", shot: s.id, at: 0.05, ...s.end },
  s.tag && { kind: "tag", shot: s.id, at: 0.08, text: s.tag, ink: s.tagInk, ...(s.span ? { span: [s.id, s.span] } : {}) },
]).filter(Boolean);

export default {
  name: `recent-${FILM}`,
  locale: "en",
  fps: 30,
  bpm: BPM,
  clock: "js",
  typeLayer: "craft-type.html",
  music: { file: "promo/recent/music/buoyant-groove.mp3", start: film.start, firstHit: 0 },
  view: VIEW,
  dsf: Number(process.env.DSF || 4),
  bg: film.bg,
  ink: film.ink,
  sizes: { "16x9": [1920, 1080] },
  takes,
  shots: film.shots,
  cues,
};
