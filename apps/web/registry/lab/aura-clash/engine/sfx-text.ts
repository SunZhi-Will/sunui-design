// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// SfxText: Procedural hand-inked vector SVG anime katakana onomatopoeia.
// Renders skewed, staggered, double-stroked manga sound effects with crisp
// vertical gradients, chromatic drop shadows, and snappy spring pop-in motion.
import { SUNUI_ELEMENTS, sunuiSkinOn, sunuiWord, turnPalette } from './sunui-skin';

const PALETTES = {
  solar:    { top: '#fffef2', mid: '#ffcf33', bot: '#ff2b55', stroke: '#171122', shadow: '#e5134d' },
  cyan:     { top: '#ffffff', mid: '#78f2ff', bot: '#1e78ff', stroke: '#0c1830', shadow: '#1b85f0' },
  thunder:  { top: '#ffffff', mid: '#ffdf5c', bot: '#18c8ff', stroke: '#0d162c', shadow: '#e89614' },
  spectral: { top: '#f4fffb', mid: '#3cf0b4', bot: '#7b4dff', stroke: '#151930', shadow: '#7b4dff' },
  arcane:   { top: '#ffffff', mid: '#f08cff', bot: '#7822e8', stroke: '#160a2a', shadow: '#c434ff' },
  impact:   { top: '#ffffff', mid: '#ffe478', bot: '#ff1f4a', stroke: '#110c1c', shadow: '#110c1c' },
  overdrive:{ top: '#ffffff', mid: '#fff08a', bot: '#ff2442', stroke: '#120b1c', shadow: '#ff9618' },
};

// SunUI elements and lettering (engine/sunui-skin.ts)
for (const [id, , , , sfx, to, sat] of SUNUI_ELEMENTS) PALETTES[id] = turnPalette(PALETTES[sfx], PALETTES[sfx].bot, to, sat, 80);

let uid = 0;

function buildSfxElement(text, {
  x = '50%',
  y = '14%',
  palette = 'solar',
  size = 30,
  tilt = -11,
  zIndex = 20,
} = {}) {
  const pal = PALETTES[palette] || PALETTES.solar;
  // SunUI skin: its own words, drawn as solid ink with a white edge and a hard brand-tint shadow
  const ink = sunuiSkinOn();
  if (ink) text = sunuiWord(text);
  const id = 'sfx-g-' + (++uid);
  const chars = [...text];
  const w = Math.max(130, chars.length * size * 1.12 + 56);
  const h = size * 2.2;

  const wrap = document.createElement('div');
  wrap.className = 'sfx-pop';
  Object.assign(wrap.style, {
    position: 'absolute',
    left: typeof x === 'number' ? x + 'px' : x,
    top: typeof y === 'number' ? y + 'px' : y,
    width: w + 'px',
    height: h + 'px',
    marginLeft: -w / 2 + 'px',
    marginTop: -h / 2 + 'px',
    pointerEvents: 'none',
    zIndex: String(zIndex),
    transformOrigin: '50% 60%',
  });

  const tspans = chars.map((ch, i) => {
    const isSmall = 'ァィゥェォッャュョ・'.includes(ch);
    const isBang = ch === '!' || ch === '！';
    const dy = (i % 2 === 0 ? -2.0 : 2.2) + (isSmall ? 3.2 : 0) - (isBang ? 2.5 : 0);
    const fs = isSmall ? size * 0.78 : isBang ? size * 1.16 : size * (1 + (i === 0 ? 0.14 : 0));
    const dx = i === 0 ? 0 : -size * 0.05;
    return `<tspan dx="${dx.toFixed(1)}" dy="${dy.toFixed(1)}" font-size="${fs.toFixed(1)}">${ch}</tspan>`;
  }).join('');

  const cx = w / 2;
  const cy = h * 0.62;
  const fontAttr = `font-family="'Noto Sans CJK JP Black', 'Noto Sans CJK JP', 'Noto Sans JP', 'Hiragino Kaku Gothic StdN', ui-sans-serif, system-ui, sans-serif" font-weight="900" font-style="italic" text-anchor="middle"`;

  wrap.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" overflow="visible" aria-hidden="true">
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.top}"/>
        <stop offset="50%" stop-color="${pal.mid}"/>
        <stop offset="100%" stop-color="${pal.bot}"/>
      </linearGradient>
    </defs>
    <g transform="translate(${cx}, ${cy}) skewX(-12) rotate(${tilt})">
      ${ink
        ? `<text x="5" y="6" ${fontAttr} fill="${pal.bot}" stroke="${pal.bot}" stroke-width="${(size * 0.2).toFixed(1)}" stroke-linejoin="round" paint-order="stroke fill">${tspans}</text>
      <text x="0" y="0" ${fontAttr} fill="#141414" stroke="#ffffff" stroke-width="${(size * 0.16).toFixed(1)}" stroke-linejoin="round" paint-order="stroke fill">${tspans}</text>`
        : `<text x="5" y="6" ${fontAttr} fill="${pal.shadow}" stroke="${pal.stroke}" stroke-width="${(size * 0.26).toFixed(1)}" stroke-linejoin="round" paint-order="stroke fill" opacity="0.94">${tspans}</text>
      <text x="0" y="0" ${fontAttr} fill="url(#${id})" stroke="${pal.stroke}" stroke-width="${(size * 0.22).toFixed(1)}" stroke-linejoin="round" paint-order="stroke fill">${tspans}</text>`}
    </g>
  </svg>`;

  return wrap;
}

export function spawnSfx(host, text, opts = {}) {
  const { dur = 780, scale = 1 } = opts;
  const wrap = buildSfxElement(text, opts);
  host.appendChild(wrap);

  const anim = wrap.animate([
    { opacity: 0, transform: `scale(${0.35 * scale}, ${1.55 * scale}) translateY(10px)` },
    { opacity: 1, transform: `scale(${1.18 * scale}, ${0.88 * scale}) translateY(-4px)`, offset: 0.14 },
    { opacity: 1, transform: `scale(${0.98 * scale}, ${1.03 * scale}) translate(-2px, -2px)`, offset: 0.28 },
    { opacity: 1, transform: `scale(${1.02 * scale}, ${0.99 * scale}) translate(2px, -4px)`, offset: 0.48 },
    { opacity: 1, transform: `scale(${1.0 * scale}) translateY(-6px)`, offset: 0.72 },
    { opacity: 0, transform: `scale(${1.12 * scale}, ${0.86 * scale}) translateY(-16px)` },
  ], {
    duration: dur,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    fill: 'forwards',
  });

  anim.onfinish = () => wrap.remove();
  return wrap;
}

// Persistent trembling manga callout badge (stays alive & pulses during LV.2 / LV.3 Overdrive!)
export function mountLiveSfx(host, text, opts = {}) {
  const { tremble = 2.2, scale = 1 } = opts;
  const wrap = buildSfxElement(text, { zIndex: 14, ...opts });
  host.appendChild(wrap);

  wrap.animate([
    { opacity: 0, transform: `scale(${0.4 * scale}, ${1.5 * scale}) translateY(12px)` },
    { opacity: 1, transform: `scale(${1.15 * scale}, ${0.92 * scale}) translateY(-3px)`, offset: 0.55 },
    { opacity: 1, transform: `scale(${scale}) translateY(0)` },
  ], { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' });

  const loop = wrap.animate([
    { transform: `scale(${scale}) translate(${-tremble}px, ${-tremble * 0.6}px)` },
    { transform: `scale(${scale * 1.04}) translate(${tremble}px, ${tremble * 0.5}px)` },
    { transform: `scale(${scale * 0.99}) translate(${-tremble * 0.6}px, ${tremble * 0.7}px)` },
    { transform: `scale(${scale * 1.03}) translate(${tremble * 0.8}px, ${-tremble * 0.5}px)` },
  ], { duration: 190, iterations: Infinity, delay: 230, easing: 'steps(2)' });

  return {
    el: wrap,
    remove() {
      loop.cancel();
      wrap.remove();
    },
  };
}
