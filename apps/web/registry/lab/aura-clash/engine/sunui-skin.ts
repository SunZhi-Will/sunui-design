// @ts-nocheck
// SunUI's own layer over the vendored Aura Clash UI engine (MIT): not part of the original.
// - Colour: the cobalt, ember and verdant elements, made by turning the hues of the original element palettes
//   toward SunUI's brand blue and its semantic red and green. Only the colours near an element's main hue turn,
//   so whites, inks and the second accent keep their part in each palette.
// - Lettering: SunUI's own sound-effect words, Chinese on Chinese pages and Japanese elsewhere, drawn as solid ink with
//   a white edge and a hard brand-tint shadow (the anime series' lettering) instead of the original gradient fill.
// - Shell: the anime series' ink outline and hard spot shadow on every control body (see SKIN_CSS).
// Turned on by the "sunui" skin (the default); skin "classic" is the original look.

// ───────── colour ─────────

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return h.length === 4 ? [((n >> 8) & 15) * 17, ((n >> 4) & 15) * 17, (n & 15) * 17] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
const hueDist = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/** Turn one colour (hex, rgb(a) string or a 0..1 [r, g, b] array) by delta degrees if its hue is within reach of base. */
function turn(v, base, delta, reach, satMul) {
  const apply = (r, g, b) => {
    const [h, s, l] = rgbToHsl(r, g, b);
    if (s < 0.12 || hueDist(h, base) > reach) return null;
    // Neighbouring hues are pulled in close to the target, so a magenta second accent does not land on violet
    const off = ((h - base + 540) % 360) - 180;
    return hslToRgb(base + delta + off * 0.35, Math.min(1, s * satMul), l);
  };
  if (Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number')) {
    const o = apply(v[0] * 255, v[1] * 255, v[2] * 255);
    return o ? o.map((n) => +(n / 255).toFixed(3)) : v;
  }
  if (typeof v !== 'string') return v;
  return v
    .replace(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g, (h) => {
      const o = apply(...hexToRgb(h));
      return o ? '#' + o.map((n) => n.toString(16).padStart(2, '0')).join('') : h;
    })
    .replace(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g, (m, r, g, b) => {
      const o = apply(+r, +g, +b);
      return o ? m.slice(0, m.indexOf('(') + 1) + o.join(', ') : m;
    });
}

function deep(o, f) {
  if (Array.isArray(o) && o.every((n) => typeof n === 'number')) return f(o);
  if (Array.isArray(o)) return o.map((x) => deep(x, f));
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, deep(x, f)]));
  return f(o);
}

const hueOf = (hex) => rgbToHsl(...hexToRgb(hex))[0];

/** [id, label, original element, original aura palette, original lettering palette, target colour, saturation] */
export const SUNUI_ELEMENTS = [
  ['cobalt', 'Cobalt', 'arcane', 'arcane', 'arcane', '#2f6bff', 1],
  ['ember', 'Ember', 'solar', 'solar', 'solar', '#dc3d43', 0.95],
  ['verdant', 'Verdant', 'thunder', 'volt', 'cyan', '#1f9d55', 0.9],
];

/** Make a turned copy of any palette-like object for one SunUI element. */
export function turnPalette(obj, fromHex, toHex, sat = 1, reach = 62) {
  const base = hueOf(fromHex);
  const delta = ((hueOf(toHex) - base + 540) % 360) - 180;
  return deep(obj, (v) => turn(v, base, delta, reach, sat));
}

/** Shader style index (which of the three original looks the brush ribbons and copy bar use). */
export const SUNUI_STYLE = { cobalt: 0, verdant: 1, ember: 2 };

// ───────── lettering ─────────

// Original word → [zh-TW, zh-CN, ja]. SunUI's own vocabulary, not the original's words.
const WORDS = {
  'ドゴォン!': ['砰轟!', '砰轰!', 'ドカーン!'],
  'バチバチッ!!': ['劈啪!!', '噼啪!!', 'ビリビリッ!!'],
  'バチッ!': ['啪!', '啪!', 'ピシッ!'],
  'バリバリッ!': ['霹靂!', '霹雳!', 'ビシャーン!'],
  'ガキンッ!!': ['鏘!!', '锵!!', 'カキーン!!'],
  'パリンッ!!': ['喀啦!!', '咔啦!!', 'バリーン!!'],
  '完全制覇!!': ['全破!!', '全破!!', '全撃破!!'],
  '完全撃破!!': ['擊破!!', '击破!!', '撃破!!'],
  'シュンッ!': ['咻!', '咻!', 'シュバッ!'],
  '瞬歩!': ['閃!', '闪!', '疾風!'],
  'メラメラッ!!': ['熊熊!!', '熊熊!!', 'ボォォッ!!'],
  'ドンッ!!': ['砰!!', '砰!!', 'ズドン!!'],
  'ザンッ!': ['斬!', '斩!', 'ズバァ!'],
  'ズバッ!': ['唰!', '唰!', 'スパッ!'],
  'シュッ!': ['颼!', '飕!', 'ヒュッ!'],
  'ドシュッ!': ['噗咻!', '噗咻!', 'ズシュ!'],
  'ゴッ!': ['轟!', '轰!', 'ゴウッ!'],
  'ゴゴゴッ!': ['隆隆!', '隆隆!', 'ズズズ!'],
  'ゴゴゴゴ!!': ['隆隆隆!!', '隆隆隆!!', 'ズズズズ!!'],
  'ドドドッ!': ['咚咚!', '咚咚!', 'ダダダッ!'],
  'メキメキッ!': ['嘎吱!', '嘎吱!', 'ミシミシッ!'],
  '破ァァッ!!': ['破!!', '破!!', '爆ッ!!'],
  'ドォォォン!!': ['轟隆!!', '轰隆!!', 'ズガァン!!'],
  'キィィィン!!': ['鏗!!', '铿!!', 'ギィン!!'],
  'カッ!!': ['錚!!', '铮!!', 'ピカッ!!'],
  'ピキィン!': ['叮!', '叮!', 'チリン!'],
  'ギギギッ!': ['嘎嘎!', '嘎嘎!', 'グググッ!'],
  'コピー完了!': ['複製好了!', '复制好了!', 'コピーOK!'],
  '完了!!': ['完成!!', '完成!!', 'できた!!'],
  '押せッ!!': ['推!!', '推!!', 'いけッ!!'],
  '極・発動!!': ['全開!!', '全开!!', '全開!!'],
  '極・限界突破!!': ['突破極限!!', '突破极限!!', '限界超え!!'],
  '連成!!': ['合成!!', '合成!!', '合成!!'],
  '錬成!!': ['鍛成!!', '锻成!!', '鍛造!!'],
  '霹靂一閃!!': ['雷光一閃!!', '雷光一闪!!', '雷光!!'],
  '一刀両断!!': ['一刀兩斷!!', '一刀两断!!', '真っ二つ!!'],
};

function lang() {
  const l = (document.documentElement.lang || '').toLowerCase();
  if (!l.startsWith('zh')) return 2;
  return /hant|tw|hk|mo/.test(l) ? 0 : 1;
}

/** SunUI's word for an original word (the original word when it has none). */
export function sunuiWord(text) {
  const w = WORDS[text];
  return w ? w[lang()] : text;
}

/** The skin is page-wide: <html data-aura-skin="classic"> turns the SunUI layer off. */
export const sunuiSkinOn = () => document.documentElement.dataset.auraSkin !== 'classic';

// ───────── shell ─────────

// The anime series' resting look on every control body. Page tokens reach inside the shadow root because custom properties
// inherit; the fallbacks are SunUI's own values for pages without them.
const INK = 'var(--foreground, #141414)';
const CARD = 'var(--card, #ffffff)';
const SPOT_TINT = 'color-mix(in oklch, var(--sunui-spot, #2f6bff) 38%, var(--card, #ffffff))';
const SHELL = `background: ${CARD} !important; color: ${INK} !important; border: 3px solid ${INK} !important; box-shadow: 4px 5px 0 ${SPOT_TINT} !important; text-shadow: none !important; font-style: italic; font-weight: 800;`;

export const SKIN_CSS = `
.ac-body.skin-sunui { --shadow-ink: ${INK}; --pill-bg: ${CARD}; --shell-bg: ${CARD}; --shell-bg-dark: ${CARD}; --shell-border: ${INK}; --shell-spec: none; }
.ac-body.skin-sunui .unleash,
.ac-body.skin-sunui .seal-btn,
.ac-body.skin-sunui .copy-bar,
.ac-body.skin-sunui .tabs,
.ac-body.skin-sunui .ki input,
.ac-body.skin-sunui .toast,
.ac-body.skin-sunui .drop-zone,
.ac-body.skin-sunui .drop-verified,
.ac-body.skin-sunui .meter .pill,
.ac-body.skin-sunui .tp { ${SHELL} }
.ac-body.skin-sunui .unleash { border-radius: 14px !important; letter-spacing: 0.02em; }
.ac-body.skin-sunui .unleash::after { background: linear-gradient(112deg, transparent 20%, color-mix(in oklch, var(--sunui-spot, #2f6bff) 22%, transparent) 48%, transparent 70%); }
.ac-body.skin-sunui .unleash.down { box-shadow: 1px 1px 0 ${SPOT_TINT} !important; }
.ac-body.skin-sunui .unleash:focus-visible,
.ac-body.skin-sunui .seal-btn:focus-visible { outline: 3px solid var(--sunui-spot, #2f6bff); outline-offset: 5px; }
.ac-body.skin-sunui .rgb-hit { filter: none !important; }
/* Text inside the light shells: ink, not the original's white on dark */
.ac-body.skin-sunui :is(.tabs, .copy-bar, .drop-zone, .drop-verified, .drop-file, .toast, .meter .pill, .parry-row, .radio label, .ki, .seal-btn, .unleash, .tp)
  :is(span, b, em, i, code, button, label, div, strong, p, input, small) { color: ${INK}; text-shadow: none; -webkit-text-stroke: 0; }
.ac-body.skin-sunui :is(.seal-btn, .unleash) { -webkit-text-stroke: 0 !important; }
.ac-body.skin-sunui .ki input::placeholder { color: color-mix(in oklch, ${INK} 45%, transparent); }
.ac-body.skin-sunui .tabs button[aria-selected="true"] { color: #ffffff !important; }
.ac-body.skin-sunui .copy-bar .cc-cmd { color: var(--sunui-spot, #2f6bff); }
.ac-body.skin-sunui .copy-btn { background: ${INK} !important; border-color: ${INK} !important; box-shadow: none !important; }
.ac-body.skin-sunui .copy-btn :is(span) { color: ${CARD} !important; }
.ac-body.skin-sunui :is(.parry-row, .radio label, .drop-file) { background: ${CARD} !important; border: 3px solid ${INK} !important; box-shadow: 4px 5px 0 ${SPOT_TINT} !important; }
`;
