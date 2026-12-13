// Shot plans for the December 2026 Pro blocks, read by director.mjs and director-compose.py.
// FILM=shred|upload|glass|recorder|chart|stage|roundup. LOCALE=en|zh-TW. DSF=2 for a fast rough cut.
// Each film makes one promise: the result is moving in the first frame, then a title, one or two second shots on the beat with the
// camera pushing in on the thing that decides, and the name at the end. Calm type (type/craft-type.html) and a flat spot colour
// behind a light block, because dark grey on black disappears in a feed.
// Takes are /preview/rec-recent pages (local only: they import Pro source), stepped on the page's own clock (clock: "js").
// Music: "Buoyant Groove" (the user's own Suno track, see promo/recent/music/SOURCE.md), 125.64 BPM; every film starts on a bar line.

const FILM = process.env.FILM || "shred";
const BPM = 125.64;
const b = (n) => (n * 60) / BPM;
const bar = (n) => 0.221 + (n * 240) / BPM;

// LOCALE=zh-TW only changes the captions and titles: the block on screen stays English, so both languages share the same frames.
const LOCALE = process.env.LOCALE || "en";
const ASPECT = process.env.ASPECT || process.argv.find((a) => ["16x9", "1x1", "9x16"].includes(a)) || "16x9";
// Tall and square frames reach above and below a 900 px page, so the page itself is taller. The block stays centred: every
// point below is written for the 900 px page and moved down by OY.
const VIEW = { width: 1400, height: { "16x9": 900, "1x1": 1500, "9x16": 2600 }[ASPECT] };
const OY = (VIEW.height - 900) / 2;
/** A camera key framing a point of the page (CSS px) with a frame `width` px wide */
const spot = (at, x, y, width, ease) => ({ at, target: "[data-stage]", fill: VIEW.width / width, dx: x - VIEW.width / 2, dy: y - 450, fitHeight: false, ease });
const TALL = ASPECT === "9x16", SQUARE = ASPECT === "1x1";
/** Narrowest frame width that still holds the whole subject and its caption, per aspect. Null: the shot may crop. */
const FIT = {
  upload: { "1x1": 660, "9x16": 480 }, chart: { "1x1": 860, "9x16": 600 }, pill: { "1x1": 470, "9x16": 470 }, hi: { "1x1": 480, "9x16": 470 }, desk: { "1x1": 880, "9x16": 0 },
};
/** A 16:9 framing redone for tall and square: scaled by f, then widened (both keys alike, so it still pushes in) until fit holds;
    shift moves the subject down (tall, caption on top) or up (square, caption at the bottom), as a share of the frame width */
const recut = (x, y, from, to, ease, f, shift, fit) => {
  const k = f * Math.max(1, ((fit && FIT[fit][ASPECT]) || 0) / (Math.min(from, to) * f));
  return [from, to].map((w, i) => spot(i, x, y + w * k * shift, w * k, i ? ease : undefined));
};
const push = (x, y, from, to, ease = "out", fit) => ASPECT === "16x9" ? [spot(0, x, y, from), spot(1, x, y, to, ease)] : recut(x, y, from, to, ease, TALL ? 0.64 : 0.8, SQUARE ? 0.05 : 0, fit);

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
  cursorStart: o.cursorStart && { x: o.cursorStart.x, y: o.cursorStart.y + OY },
  css: o.css,
  settle: 2000,
  actions: actions.map((a) => (a.pos ? { ...a, pos: { x: a.pos.x, y: a.pos.y + OY } } : a)),
});

const HOLD = "button.touch-none";
const night = "#15171c";

// ---- takes ----
const shredTake = (o) => take("shred", [{ t: 0.4, sel: HOLD, hold: 1.5, glide: 0.4 }, press(3.5, "Undo", 846, 318)], { cursorStart: { x: 800, y: 520 }, ...o });
const uploadTake = (o) => take("upload", [press(0.5, "Image", 788, 414), press(1.15, "Audio", 695, 572, { glide: 0.4 }), press(1.8, "Zip", 600, 414, { glide: 0.4 }), press(2.6, "Send", 705, 474, { glide: 0.45 }), { t: 4.2, js: "0", quiet: true, pos: { x: 930, y: 640 } }], { cursorStart: { x: 900, y: 600 }, ...o });
// The cells' own side padding leaves the open player 10 px short in a three-column desk, so it is narrowed here
const CLEAR = "[data-rec] .bg-muted\\/50{background:transparent!important;padding-inline:8px!important}";
const glass = (actions, o) => take("glass", actions, { css: CLEAR, ...o });
const DESK = TALL ? `${CLEAR}[data-rec]>div{grid-template-columns:1fr 1fr!important;max-width:35rem!important}` : CLEAR;
/** Where the swatch sits on that desk */
const SW = TALL ? { x: 843, y: 376 } : { x: 414, y: 520 };
/** Only the nth control on screen */
const only = (n) => `${CLEAR}[data-rec]>div>:not(:nth-child(${n})){visibility:hidden}`;
const PLAYER = { js: "document.querySelector('[data-part=player-open]').click()", pos: { x: 976, y: 520 } };
const STACK = { js: "document.querySelector('[data-part=stack-expand]').click()", pos: { x: 976, y: 252 } };
const chartTake = (o) => take("chart", [{ t: 0.3, sel: "[data-view=bars]" }, { t: 1.8, sel: "[data-view=rank]" }, { t: 3.3, sel: "[data-view=area]" }, { t: 4.8, sel: "[data-view=heatmap]" }, { t: 6.9, sel: "[data-view=radial]" }], { cursorStart: { x: 895, y: 420 }, css: "[data-rec]>div{grid-template-columns:1fr!important}[data-rec]>div>:nth-child(2){display:none}", ...o });
const stick = (t, x, y) => ({ t, glide: 0.28, pos: { x, y }, js: `document.querySelector('[role=group][aria-label="Welcome stage"]').dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,button:0,pointerId:1,pointerType:"mouse",clientX:${x},clientY:${y + OY}}))` });
const stageTake = (o) => take("stage", [{ t: 0.1, js: "window.__mount()", pos: { x: 1240, y: 820 }, quiet: true }, stick(5.3, 450, 320), stick(5.75, 930, 330), stick(6.2, 560, 630), stick(6.65, 790, 640), stick(7.1, 700, 290)], { wait: true, cursorStart: { x: 1240, y: 820 }, ...o });
const tug = Array.from({ length: 36 }, (_, i) => {
  const t = 2 + i * 0.05, a = (i / 36) * Math.PI * 1.3 - 0.6;
  const x = Math.round(700 + Math.cos(a) * 205), y = Math.round(450 + Math.sin(a) * 78);
  return { t, quiet: true, glide: 0.05, pos: { x, y }, js: `document.querySelector("[data-rec] button").dispatchEvent(new PointerEvent("pointermove",{bubbles:true,pointerType:"mouse",clientX:${x},clientY:${y + OY}}))` };
});
// The recorder sits in a 560 px panel: tall frames need a taller one, or its edges show
const PANEL = TALL ? "[data-rec]>div>div{aspect-ratio:auto!important;height:1240px!important}" : "";
const REC = { t: 0.4, sel: "[data-rec] button", glide: 0.4 };
const recTake = (o) => take("recorder", [REC, press(4, "Stop", 826, 458)], { cursorStart: { x: 800, y: 560 }, ...o, css: PANEL + (o?.css || "") });

const takes = {
  shred: shredTake(),
  shredEarly: take("shred", [{ t: 0.4, sel: HOLD, hold: 0.72, glide: 0.4 }], { cursorStart: { x: 800, y: 520 } }),
  shredDark: shredTake({ theme: "dark", bg: night }),
  upload: uploadTake(),
  uploadDark: uploadTake({ theme: "dark", bg: night }),
  glassAll: glass([press(0.3, "Actions", 695, 232), { t: 0.42, ...STACK, quiet: true, glide: 0.1 }, { t: 0.54, js: by("Accent colour"), pos: { x: 414, y: 520 }, quiet: true }, { t: 0.66, js: by("Night"), pos: { x: 762, y: 626 }, quiet: true }, { t: 0.78, ...PLAYER, quiet: true }], { css: DESK, cursor: false }),
  glassActions: glass([press(0.35, "Actions", 700, 236)], { css: only(2), cursorStart: { x: 800, y: 380 } }),
  glassStack: glass([{ t: 0.35, ...STACK }], { css: only(3), cursorStart: { x: 1050, y: 400 } }),
  glassWeather: glass([press(0.35, "Night", 762, 628), press(1.6, "Morning", 628, 628)], { css: only(5), cursorStart: { x: 800, y: 720 } }),
  glassPlayer: glass([{ t: 0.35, ...PLAYER }], { css: only(6), cursorStart: { x: 1060, y: 690 } }),
  glassSwatch: glass([press(0.35, "Accent colour", SW.x, SW.y), { t: 1.15, pos: { x: SW.x + 38, y: SW.y }, js: `document.activeElement.blur();document.querySelectorAll("[data-rec] [role=radiogroup] [role=radio]")[2]?.click()` }, { t: 1.95, pos: { x: SW.x + 66, y: SW.y }, js: `document.activeElement.blur();document.querySelectorAll("[data-rec] [role=radiogroup] [role=radio]")[3]?.click()` }], { css: DESK, cursorStart: { x: SW.x + 106, y: SW.y + 130 } }),
  glassSearch: glass([{ t: 0.3, js: "document.querySelector('[data-rec] input').focus()", pos: { x: 440, y: 234 } }, { t: 0.7, kind: "type", sel: "[data-rec] input", text: "gl", dur: 0.3 }], { css: only(1), cursorStart: { x: 520, y: 380 } }),
  rec: recTake(),
  recTug: take("recorder", [REC, ...tug], { cursorStart: { x: 800, y: 560 }, css: PANEL }),
  recGreen: recTake({ css: ":root{--sunui-spot:#1f9d6b!important}" }),
  recRed: recTake({ css: ":root{--sunui-spot:#e0503a!important}" }),
  chart: chartTake(),
  chartDark: chartTake({ theme: "dark", bg: night }),
  stage: stageTake(),
  stageDark: stageTake({ theme: "dark", bg: night }),
};

// ---- captions ----
const ZH = {
  "Don’t click delete.|Shred it.": "別再點刪除|直接碎掉它",
  "Hold to shred": "按住就碎掉",
  "Let go,\nit rewinds": "放開\n整列倒回來",
  "Undo plays it\nbackwards": "復原時\n倒著播回去",
  "Light or dark": "淺色深色都行",
  "Shred Delete": "碎紙刪除",
  "A delete you can feel, and take back. SunUI Pro, for React": "有手感，也能反悔的刪除。SunUI Pro，React 元件",
  "Six file types.|One dial.": "六種檔案|一個轉盤",
  "Pick by type": "照類型選檔",
  "One button\nsends": "一顆按鈕\n送出",
  "The ring is\nthe progress": "外圈就是\n進度",
  "Green when\nit’s sent": "送完變綠色",
  "Radial Upload": "放射狀上傳",
  "An upload dial that sorts your files. SunUI Pro, for React": "會自動分類檔案的上傳轉盤。SunUI Pro，React 元件",
  "Six controls.|All glass.": "六個控制項|全是玻璃",
  "Grows out\nof a pill": "從膠囊裡\n長出來",
  "Fans out": "一疊展開",
  "Opens in place": "原地展開",
  "Day to night": "從白天到夜晚",
  "A player\nin a pill": "膠囊裡的\n播放器",
  "One accent,\nall six": "一個主題色\n六個一起換",
  "Glass Widgets": "玻璃小工具組",
  "Six glass controls, one accent. SunUI Pro, for React": "六個玻璃控制項，共用一個主題色。SunUI Pro，React 元件",
  "A record button,|poured in glass.": "一顆錄音鍵|用玻璃倒出來",
  "Glows with\nyour voice": "跟著聲音\n發光",
  "The edge\nreaches for you": "邊緣會\n靠向游標",
  "One tap, done": "點一下就結束",
  "Your brand\ncolour": "換成你的\n品牌色",
  "Liquid Glass Recorder": "液態玻璃錄音鍵",
  "A voice button that feels alive. SunUI Pro, for React": "像活的一樣的語音按鈕。SunUI Pro，React 元件",
  "One day.|Five charts.": "同一天的數據|五種圖表",
  "Same bars,\nnew order": "同一批長條\n換個順序",
  "Into an area": "變成面積圖",
  "Out to a week": "展開成一週",
  "Back to the dial": "回到錶盤",
  "Morph Chart": "視圖流轉圖表",
  "Every bar travels to its next view. SunUI Pro, for React": "每根長條都走到下一張圖。SunUI Pro，React 元件",
  "Give your homepage|an entrance.": "給你的首頁|一個開場",
  "Curtain up": "布幕拉開",
  "Doodles,\nthen a pouch": "先是塗鴉\n再變成袋子",
  "It says hi": "跟你說哈囉",
  "Visitors leave\nstickers": "訪客可以\n貼貼紙",
  "Playful Stage": "玩心舞台",
  "A one-time welcome intro. SunUI Pro, for React": "只播一次的歡迎開場。SunUI Pro，React 元件",
  "Liquid Glass\nRecorder": "液態玻璃\n錄音鍵",
  "New in SunUI.": "SunUI 新元件",
  "SunUI Pro": "SunUI Pro",
  "Animated React and Tailwind blocks": "會動的 React 與 Tailwind 元件",
};
/** The caption in this film's language; a missing one stops the run instead of shipping English in a Chinese film */
const tr = (text) => {
  if (LOCALE === "en") return text;
  if (!(text in ZH)) throw new Error(`no ${LOCALE} caption for ${JSON.stringify(text)}`);
  return ZH[text];
};

// ---- films ----
const shot = (id, t, from, beats, camera, tag, extra = {}) => ({ id, take: t, from, dur: b(beats), camera, tag: tag && tr(tag), ...extra });
/** A push with the subject right of centre, leaving the left of the frame to the caption */
const aside = (x, y, from, to, ease = "out", by = 0.13, fit) => ASPECT === "16x9" ? [spot(0, x - from * by, y, from), spot(1, x - to * by, y, to, ease)] : recut(x, y, from, to, ease, TALL ? 0.64 : 1, TALL ? -0.14 : 0.09, fit);
const title = (words, beats = 3) => ({ id: "title", type: "card", dur: b(beats), title: tr(words.join("|")).split("|") });
const end = (name, line) => ({ id: "end", type: "card", dur: b(5), end: { name: tr(name), line: ASPECT === "16x9" ? tr(line) : tr(line).replace(/([.。]) ?/, "$1\n"), url: "sunui.synvize.com" } });
/** Tall frames lay the six controls out in two columns, so the whole desk fits */
const desk = (camera) => (TALL ? [spot(0, 700, 366, 640), spot(1, 700, 366, 590, "out")] : camera);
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
      shot("02-pick", "upload", 0.2, 5, aside(695, 462, 780, 680, "inOut", 0.13, "upload"), "Pick by type"),
      shot("03-send", "upload", 2.3, 2, aside(695, 462, 660, 620, "out", 0.13, "upload"), "One button\nsends"),
      shot("04-ring", "upload", 3.1, 4, aside(695, 462, 680, 630, "linear", 0.13, "upload"), "The ring is\nthe progress", { speed: 1.25 }),
      shot("05-done", "upload", 5.9, 4, aside(695, 462, 630, 720, "inOut", 0.13, "upload"), "Green when\nit’s sent"),
      shot("06-dark", "uploadDark", 3.6, 3, aside(695, 462, 700, 640, "out", 0.13, "upload"), "Light or dark", { tagInk: white }),
      end("Radial Upload", "An upload dial that sorts your files. SunUI Pro, for React"),
    ],
  },
  glass: {
    bg: BG.glass, ink: white, start: bar(52),
    shots: [
      shot("01-hook", "glassAll", 0.3, 3, desk(push(695, 440, 980, 860, "out", "desk"))),
      title(["Six controls.", "All glass."]),
      shot("02-actions", "glassActions", 0.2, 3, push(695, 296, 520, 440), "Grows out\nof a pill"),
      shot("03-stack", "glassStack", 0.2, 3, aside(966, 300, 560, 490), "Fans out"),
      shot("04-search", "glassSearch", 0.25, 3, aside(424, 290, 540, 470, "out", 0.08), "Opens in place"),
      shot("05-weather", "glassWeather", 0.25, 4, push(695, 575, 520, 450), "Day to night"),
      shot("06-player", "glassPlayer", 0.2, 3, aside(966, 570, 540, 460), "A player\nin a pill"),
      shot("07-tint", "glassSwatch", 0.3, 5, TALL ? [spot(0, 843, 390, 330), spot(0.35, 843, 390, 320), spot(1, 700, 366, 600)] : SQUARE ? [spot(0, 424, 570, 400), spot(0.35, 424, 570, 390), spot(1, 695, 530, 900)] : [spot(0, 424, 560, 480), spot(0.35, 424, 560, 470), spot(1, 695, 462, 1060)], "One accent,\nall six"),
      end("Glass Widgets", "Six glass controls, one accent. SunUI Pro, for React"),
    ],
  },
  recorder: {
    bg: BG.recorder, ink: white, start: bar(64),
    shots: [
      shot("01-hook", "rec", 0.42, 3, push(700, 450, 560, 470, "out", "pill")),
      title(["A record button,", "poured in glass."]),
      shot("02-listen", "rec", 1.3, 4, push(700, 450, 700, 520, "linear", "pill"), "Glows with\nyour voice"),
      shot("03-tug", "recTug", 2.1, 4, push(700, 450, 600, 520, "out", "pill"), "The edge\nreaches for you"),
      shot("04-macro", "rec", 2.2, 2, [spot(0, 620, 450, 300), spot(1, 780, 450, 300, "inOut")]),
      shot("05-stop", "rec", 3.6, 3, push(700, 450, 520, 600, "out", "pill"), "One tap, done"),
      shot("06-green", "recGreen", 0.9, 2, push(700, 450, 620, 560, "out", "pill"), "Your brand\ncolour", { span: "07-red" }),
      shot("07-red", "recRed", 1.6, 2, push(700, 450, 560, 520, "out", "pill")),
      end("Liquid Glass Recorder", "A voice button that feels alive. SunUI Pro, for React"),
    ],
  },
  chart: {
    bg: BG.chart, ink, start: bar(19),
    shots: [
      shot("01-hook", "chart", 0.4, 3, push(700, 474, 800, 700, "out", "chart")),
      title(["One day.", "Five charts."]),
      shot("02-rank", "chart", 1.7, 3, aside(700, 474, 800, 730, "out", 0.13, "chart"), "Same bars,\nnew order"),
      shot("03-area", "chart", 3.2, 3, aside(700, 474, 800, 730, "out", 0.13, "chart"), "Into an area"),
      shot("04-week", "chart", 4.7, 4, aside(700, 474, 800, 730, "out", 0.13, "chart"), "Out to a week"),
      shot("05-dial", "chart", 6.8, 3, aside(700, 474, 730, 800, "out", 0.13, "chart"), "Back to the dial"),
      shot("06-dark", "chartDark", 0.4, 3, aside(700, 474, 800, 730, "out", 0.13, "chart"), "Light or dark", { tagInk: white }),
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
      shot("04-hello", "stage", 3.75, 4, push(1000, TALL ? 560 : SQUARE ? 590 : 690, 480, 430, "out", "hi"), "It says hi"),
      shot("05-stick", "stage", 5.05, 5, push(700, 470, 940, 1020, "linear"), "Visitors leave\nstickers"),
      shot("06-dark", "stageDark", 2.2, 3, push(720, 460, 900, 800), "Light or dark", { tagInk: white }),
      end("Playful Stage", "A one-time welcome intro. SunUI Pro, for React"),
    ],
  },
  // Only blocks that are live on the site: a block that is not deployed yet gets its own film, not a place here
  roundup: {
    bg: "#f4f4f2", ink, start: bar(11),
    shots: [
      shot("01-recorder", "rec", 0.5, 3, push(700, 450, 620, 520, "out", "pill"), "Liquid Glass\nRecorder", { tagInk: white }),
      title(["New in SunUI."], 2),
      shot("02-stage", "stage", 2.15, 3, push(720, 450, 820, 700), "Playful Stage"),
      shot("03-chart", "chart", 0.4, 3, aside(700, 474, 820, 740, "out", 0.13, "chart"), "Morph Chart"),
      shot("04-upload", "upload", 3.6, 3, aside(695, 462, 700, 620, "out", 0.13, "upload"), "Radial Upload"),
      shot("05-glass", "glassAll", 0.3, 3, desk(push(695, 470, 1080, 980, "out", "desk")), "Glass Widgets", { tagInk: white }),
      shot("06-week", "chart", 4.85, 2, push(700, 474, 760, 700, "out", "chart")),
      shot("07-stick", "stage", 5.6, 2, push(700, 470, 900, 820)),
      shot("08-tug", "recTug", 2.2, 2, push(700, 450, 560, 500, "out", "pill")),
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
  locale: LOCALE,
  fps: 30,
  bpm: BPM,
  clock: "js",
  typeLayer: "craft-type.html",
  music: { file: "promo/recent/music/buoyant-groove.mp3", start: film.start, firstHit: 0 },
  view: VIEW,
  dsf: Number(process.env.DSF || 4),
  bg: film.bg,
  ink: film.ink,
  sizes: { "16x9": [1920, 1080], "1x1": [1080, 1080], "9x16": [1080, 1920] },
  takes,
  shots: film.shots,
  cues,
};
