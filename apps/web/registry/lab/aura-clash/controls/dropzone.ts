// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-dropzone>: generated from the Aura Clash showcase, then edited by hand. See dropzone/README.md.
// SunUI: the original's fixed violet accents turned to cobalt (engine/sunui-skin.ts); element palettes keep their own colours.
import { AuraElement, define } from '../runtime';
import { SakugaDropGL } from '../engine/sakuga-gl';

const markup = `
<div class="stage" id="s-dropzone">
  <div class="drop-wrap">
    <div class="drop-stage">
      <div class="drop-file" role="button" tabindex="0" aria-label="Drag build-v2.zip into the dropbox">
        <svg class="df-ico" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/>
          <polyline points="13 2 13 9 20 9"/>
        </svg>
        <span>build-v2.zip</span>
        <em class="df-hint">DRAG ME</em>
      </div>
      <svg class="drop-cursor" viewBox="0 0 28 28" aria-hidden="true">
        <path d="M5 3 L5 21 L10.2 16.2 L14 24 L16.8 22.6 L13.1 15 L19.8 15 Z" fill="#ffffff" stroke="#0d1a28" stroke-width="2" stroke-linejoin="round"/>
      </svg>
      <div class="drop-zone" role="button" tabindex="0" aria-label="Drop file to cast transmutation spell">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 16V4m0 0l-4.5 4.5M12 4l4.5 4.5"/>
          <path d="M4 17v1.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V17"/>
        </svg>
        <span class="dz-lbl">Drop file to deploy</span>
      </div>
      <button class="drop-verified" type="button" aria-label="Transmuted build-v2.zip verified relic — click to re-arm">
        <svg class="dv-crest" viewBox="0 0 32 32" aria-hidden="true">
          <defs>
            <linearGradient id="dvAmethyst" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop id="dv-cr-0" offset="0%" stop-color="#c4d0ff"/>
              <stop id="dv-cr-1" offset="48%" stop-color="#3d70ff"/>
              <stop id="dv-cr-2" offset="100%" stop-color="#1254b8"/>
            </linearGradient>
          </defs>
          <polygon points="16,2.2 29,11.6 24.1,27.2 7.9,27.2 3,11.6" fill="url(#dvAmethyst)" stroke="#dde0ff" stroke-width="1.8" stroke-linejoin="round"/>
          <polygon points="16,5.8 25.4,12.6 21.8,23.8 10.2,23.8 6.6,12.6" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1"/>
          <path d="M10.8 16.4 L14.5 20.1 L21.6 12.6" fill="none" stroke="#ffffff" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span class="dv-name">build-v2.zip</span>
        <span class="dv-meta">· 4.2 MB</span>
      </button>
    </div>
    <div class="drop-chips" aria-label="Jump to arcane alchemy dropzone stage">
      <button class="chip" type="button" data-dz="demo">Replay Spell</button>
      <button class="chip" type="button" data-dz="hover">01 Pentagon Glyphs</button>
      <button class="chip" type="button" data-dz="lock">02 Alchemy Forge</button>
      <button class="chip" type="button" data-dz="verified">03 Verified Relic</button>
      <button class="chip" type="button" data-dz="reset">Reset</button>
    </div>
  </div>
</div>
<p class="line" id="l-dropzone">Grab build-v2.zip and drag it over the dropbox to ignite the pentagon glyphs, then release to transmute!</p>
`;

export class AuraDropzone extends AuraElement {
  static key = 'dropzone';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    // the crystal is lit from wherever the pointer is, relative to this dropzone
    const pointerState = { dropMouse: [0, 0], dropTarget: [0, 0] };
    addEventListener('pointermove', (e) => {
      const st = document.getElementById('s-dropzone'); if (!st) return;
      const r = st.getBoundingClientRect();
      pointerState.dropTarget[0] = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width * 0.5)) / Math.max(120, r.width * 0.5)));
      pointerState.dropTarget[1] = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.5)) / Math.max(120, r.height * 0.5)));
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { pointerState.dropTarget[0] = 0; pointerState.dropTarget[1] = 0; }, { passive: true });
    (() => {
      const stage = document.getElementById('s-dropzone');
      if (!stage) return;
      const cell = stage.closest('.cell');
      const wrap = stage.querySelector('.drop-wrap');
      const stageBox = wrap.querySelector('.drop-stage');
      const zone = stageBox.querySelector('.drop-zone');
      const fileChip = stageBox.querySelector('.drop-file');
      const fileChipName = fileChip.querySelector('span');
      const demoCursor = stageBox.querySelector('.drop-cursor');
      const verifiedBtn = stageBox.querySelector('.drop-verified');
      const verifiedName = verifiedBtn.querySelector('.dv-name');
      const verifiedMeta = verifiedBtn.querySelector('.dv-meta');
      const line = document.getElementById('l-dropzone');

      const fxBack = makeFx(stageBox, { z: 2, bleed: 220 });
      const glVfx = new SakugaDropGL(stageBox, { z: 9, bleed: 220 });
      const fxFront = makeFx(stageBox, { z: 11, bleed: 220 });
      if (glVfx.ok) layoutCallbacks.push(() => glVfx.resize());

      let mode = 'rest'; // 'rest' | 'hover' | 'lock' | 'impact' | 'verified'
      let hoverAlpha = 0;
      let hoverStart = -1;
      let lockStart = -1;
      const lockDur = 480;
      let impactStart = -1;
      let impactDur = 1900;
      let verifyAlpha = 0;
      let liveStamp = null;
      let demoTimers = [];
      let seqTimers = [];

      // Real tactile drag state + animated demo drag path for build-v2.zip!
      const REST_POS = { x: -146, y: -116, rot: -7 };
      let fPos = { x: REST_POS.x, y: REST_POS.y, rot: REST_POS.rot, sc: 1 };
      let fTarget = { x: REST_POS.x, y: REST_POS.y, rot: REST_POS.rot };
      let isUserDragging = false;
      let dragStartPtr = { x: 0, y: 0, fx: 0, fy: 0 };
      let demoDragStart = -1;
      const demoDragDur = 640;

      // 5 Pentagon Arcane Glyph nodes surrounding the dropbox (matches pentVertex() in sakuga-gl.js!)
      const PENT_NODES = [
        { x:    0, y: -144, kanji: '封', delay: 0.00 }, // Top apex: Seal
        { x:  166, y:  -46, kanji: '雷', delay: 0.08 }, // Upper-right: Lightning
        { x:  104, y:  122, kanji: '焔', delay: 0.16 }, // Lower-right: Flame
        { x: -104, y:  122, kanji: '虚', delay: 0.24 }, // Lower-left: Void
        { x: -166, y:  -46, kanji: '陣', delay: 0.32 }, // Upper-left: Array
      ];
      const glyphAlphas = [0, 0, 0, 0, 0];
      const glyphPopped = [false, false, false, false, false];

      // Deterministic 15 sinuous curling ink flame tongues (all curling organically UPWARD!)
      const inkTongues = [
        // Tall billowing ink flames rising behind build-v2.zip
        { ox: -46, oy: -48, len: 92,  w: 38, lean: -16, curl:  22, ph: 0.2, spd: 4.8 },
        { ox: -12, oy: -60, len: 122, w: 46, lean:   8, curl: -26, ph: 1.3, spd: 4.4 },
        { ox:  22, oy: -58, len: 112, w: 42, lean:  18, curl: -20, ph: 2.5, spd: 5.0 },
        { ox:  54, oy: -46, len: 86,  w: 34, lean:  28, curl: -22, ph: 3.6, spd: 4.7 },
        // Left flank licking & curling sharply upward
        { ox: -102, oy: -24, len: 88, w: 36, lean: -34, curl:  26, ph: 0.9, spd: 4.6 },
        { ox: -120, oy:  16, len: 92, w: 38, lean: -44, curl:  32, ph: 2.1, spd: 5.2 },
        { ox: -112, oy:  54, len: 76, w: 34, lean: -40, curl:  30, ph: 3.3, spd: 4.9 },
        { ox:  -78, oy:  74, len: 52, w: 28, lean: -28, curl:  20, ph: 4.4, spd: 5.3 },
        // Right flank licking & curling sharply upward
        { ox:  102, oy: -22, len: 90, w: 36, lean:  34, curl: -26, ph: 1.7, spd: 4.5 },
        { ox:  120, oy:  18, len: 94, w: 38, lean:  46, curl: -34, ph: 2.9, spd: 5.3 },
        { ox:  110, oy:  56, len: 78, w: 34, lean:  40, curl: -28, ph: 4.1, spd: 4.8 },
        { ox:   74, oy:  72, len: 52, w: 28, lean:  28, curl: -20, ph: 0.6, spd: 5.1 },
        // Mid-shoulder connecting swells so silhouette reads as one sinuous roaring aura
        { ox:  -78, oy: -42, len: 74, w: 34, lean: -24, curl:  18, ph: 3.9, spd: 4.9 },
        { ox:   78, oy: -40, len: 76, w: 34, lean:  26, curl: -18, ph: 5.0, spd: 5.0 },
        { ox:    0, oy:  76, len: 38, w: 40, lean:   0, curl:  12, ph: 2.2, spd: 4.6 },
      ];
      // Foreground mini ink flame licks curling over bottom-left & bottom-right corners of dropzone
      const inkFrontLicks = [
        { ox: -102, oy:  64, len: 42, w: 20, lean: -14, curl:  16, ph: 1.2, spd: 5.4 },
        { ox:   94, oy:  54, len: 46, w: 22, lean:  16, curl: -18, ph: 3.1, spd: 5.1 },
      ];

      // 8 levitating dark 3D Yutapon stone cubes hovering around the dropzone in Stage 01
      const hoverCubes = [
        { x: -136, y: -38, sz: 19, rot: -0.25, ph: 0.3 },
        { x: -146, y:  34, sz: 12, rot:  0.40, ph: 1.4 },
        { x:  132, y: -44, sz: 20, rot:  0.22, ph: 2.5 },
        { x:  144, y:  14, sz: 12, rot: -0.45, ph: 3.6 },
        { x:  -74, y: -96, sz: 13, rot:  0.32, ph: 4.2 },
        { x:   78, y: -88, sz: 15, rot: -0.18, ph: 5.1 },
        { x:  -92, y:  88, sz: 11, rot:  0.55, ph: 1.9 },
        { x:   96, y:  82, sz: 12, rot: -0.35, ph: 0.8 },
      ];

      // Sculpted 19-billow cel-shaded anime smoke cloud geometry (rendered back-to-front with unified ink silhouette!)
      const smokeBillows = [
        // Bottom deep charcoal base billows
        { ox: -78, oy:  42, r: 34, tier: 0 },
        { ox: -42, oy:  56, r: 39, tier: 0 },
        { ox:   2, oy:  62, r: 42, tier: 0 },
        { ox:  46, oy:  54, r: 38, tier: 0 },
        { ox:  78, oy:  40, r: 33, tier: 0 },
        // Mid billowing cauliflower body
        { ox: -96, oy:  16, r: 34, tier: 1 },
        { ox: -62, oy:  20, r: 44, tier: 1 },
        { ox: -16, oy:  28, r: 46, tier: 1 },
        { ox:  22, oy:  26, r: 45, tier: 1 },
        { ox:  64, oy:  16, r: 43, tier: 1 },
        { ox:  96, oy:  14, r: 33, tier: 1 },
        // Outer tight cauliflower edge puffs
        { ox: -102, oy: -4, r: 24, tier: 1 },
        { ox:  102, oy: -4, r: 24, tier: 1 },
        { ox:  -52, oy: 42, r: 26, tier: 0 },
        { ox:   54, oy: 42, r: 26, tier: 0 },
        // Upper sunlit / crimson-pillar-lit crowns
        { ox: -72, oy: -18, r: 35, tier: 2 },
        { ox: -34, oy: -28, r: 42, tier: 2 },
        { ox:  34, oy: -26, r: 42, tier: 2 },
        { ox:  74, oy: -16, r: 33, tier: 2 },
      ];

      // 14 tumbling 3D dark basalt Yutapon stone cubes erupting out of Stage 02 Meteor Impact
      // (angled cleanly off-center so they frame the energy pillar & leave ズガァン!! 100% crisp!)
      const blastCubes = [
        { a: -2.82, d: 138, sz: 23, rot0: 0.3, rv: -4.2, up: 28 },
        { a: -2.42, d: 122, sz: 14, rot0: 1.1, rv:  5.4, up: 38 },
        { a: -2.12, d: 158, sz: 18, rot0: 0.6, rv: -5.0, up: 54 },
        { a: -1.04, d: 162, sz: 20, rot0: 2.1, rv:  4.6, up: 54 },
        { a: -0.76, d: 128, sz: 15, rot0: 0.4, rv: -4.8, up: 36 },
        { a: -0.40, d: 142, sz: 24, rot0: 1.5, rv:  3.8, up: 26 },
        { a:  0.16, d: 134, sz: 13, rot0: 2.4, rv: -6.1, up: 14 },
        { a:  0.74, d: 128, sz: 21, rot0: 0.8, rv:  4.4, up: 10 },
        { a:  2.36, d: 122, sz: 16, rot0: 1.8, rv: -5.2, up: 12 },
        { a:  2.90, d: 132, sz: 12, rot0: 0.2, rv:  5.8, up: 18 },
        { a: -1.90, d: 104, sz: 15, rot0: 1.2, rv: -3.5, up: 42 },
        { a: -1.24, d: 102, sz: 19, rot0: 2.7, rv:  3.9, up: 40 },
        { a: -0.14, d: 114, sz: 17, rot0: 0.9, rv: -4.6, up: 22 },
        { a: -2.98, d: 116, sz: 11, rot0: 1.6, rv:  6.4, up: 20 },
      ];

      // 30 warm crimson-gold bokeh ember orbs for Stage 03 Verified
      const bokehEmbers = [...Array(30)].map((_, i) => ({
        x: (Math.random() - 0.5) * 280,
        y: Math.random(),
        vy: 0.14 + Math.random() * 0.24,
        sway: 6 + Math.random() * 14,
        ph: Math.random() * 6.28,
        r: 4.5 + Math.random() * 11.5,
        gold: i % 2 === 0,
        soft: i % 3 !== 0,
      }));

      function setStageHud(st) {
        if (soloKey === 'dropzone') {
          const xSteps = document.getElementById('x-steps');
          if (xSteps) {
            xSteps.querySelectorAll('span[data-st]').forEach((sp) => {
              sp.classList.toggle('on', Number(sp.dataset.st) === st);
            });
          }
        }
      }

      function setLiveStamp(text, opts) {
        if (liveStamp) { liveStamp.remove(); liveStamp = null; }
        if (text) liveStamp = mountLiveSfx(stageBox, text, opts);
      }

      function centerOf() {
        return [(stageBox.offsetWidth || 260) / 2, (stageBox.offsetHeight || 172) / 2];
      }

      // Helper: draw an authentic 3-face cel-shaded isometric Yutapon stone cube!
      function drawYutaponCube(c, x, y, sz, rot, rimCol, dark, alpha = 1) {
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        c.globalAlpha = alpha;
        const h = sz * 0.52;
        const w = sz * 0.56;

        // Top lit face
        c.fillStyle = dark ? '#343248' : '#4a455a';
        c.beginPath();
        c.moveTo(0, -h * 1.15);
        c.lineTo(w, -h * 0.42);
        c.lineTo(0, h * 0.22);
        c.lineTo(-w, -h * 0.42);
        c.closePath();
        c.fill();

        // Left shadow face
        c.fillStyle = dark ? '#1a1928' : '#262232';
        c.beginPath();
        c.moveTo(-w, -h * 0.42);
        c.lineTo(0, h * 0.22);
        c.lineTo(0, h * 1.15);
        c.lineTo(-w, h * 0.48);
        c.closePath();
        c.fill();

        // Right mid-dark face
        c.fillStyle = dark ? '#100f1b' : '#191522';
        c.beginPath();
        c.moveTo(w, -h * 0.42);
        c.lineTo(0, h * 0.22);
        c.lineTo(0, h * 1.15);
        c.lineTo(w, h * 0.48);
        c.closePath();
        c.fill();

        // Outer razor ink / neon catchlight contour
        c.strokeStyle = dark ? rimCol : '#0b1116';
        c.lineWidth = dark ? 1.5 : 1.8;
        c.beginPath();
        c.moveTo(0, -h * 1.15);
        c.lineTo(w, -h * 0.42);
        c.lineTo(w, h * 0.48);
        c.lineTo(0, h * 1.15);
        c.lineTo(-w, h * 0.48);
        c.lineTo(-w, -h * 0.42);
        c.closePath();
        c.stroke();

        // Inner bright ridge catchlight
        c.strokeStyle = rimCol;
        c.globalAlpha = alpha * (dark ? 0.85 : 0.45);
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(-w * 0.86, -h * 0.36);
        c.lineTo(0, h * 0.18);
        c.lineTo(w * 0.86, -h * 0.36);
        c.stroke();
        c.restore();
      }

      // Helper: draw stark ink sinuous S-curving jet-black flames rimmed in neon violet-magenta!
      function drawInkFlames(c, cx, cy, alpha, T, dark, list = inkTongues) {
        if (alpha <= 0.02) return;
        const t = T * 0.001;
        c.save();
        c.globalAlpha = alpha;

        const traceSinuousTongue = (fl, expand) => {
          const bx = cx + fl.ox;
          const by = cy + fl.oy;
          const pulse = 0.90 + 0.14 * Math.sin(t * fl.spd + fl.ph);
          const len = fl.len * pulse + expand * 1.4;
          const hw = fl.w * 0.5 + expand;
          const wave = Math.sin(t * (fl.spd * 1.15) + fl.ph) * 10;
          const lean = fl.lean + wave * 0.6;
          const curl = fl.curl + Math.cos(t * (fl.spd * 0.9) + fl.ph) * 8;

          // S-curve spine going upward (-Y), swelling in belly then curling sharply to a sinuous anime flame tip!
          const tipX = bx + lean + curl * 0.48;
          const tipY = by - len;

          const l1x = bx - hw * 1.28 + lean * 0.22;
          const l1y = by - len * 0.36;
          const l2x = bx - hw * 0.18 + lean * 0.78 - curl * 0.42;
          const l2y = by - len * 0.74;

          const r1x = bx + hw * 1.24 + lean * 0.24;
          const r1y = by - len * 0.34;
          const r2x = bx + hw * 0.22 + lean * 0.82 - curl * 0.28;
          const r2y = by - len * 0.72;

          c.beginPath();
          c.moveTo(bx - hw * 0.92, by + hw * 0.24);
          c.bezierCurveTo(l1x, l1y, l2x, l2y, tipX, tipY);
          c.bezierCurveTo(r2x, r2y, r1x, r1y, bx + hw * 0.92, by + hw * 0.24);
          c.quadraticCurveTo(bx, by + hw * 0.62, bx - hw * 0.92, by + hw * 0.24);
          c.closePath();
        };

        // Pass 1: Soft neon violet-magenta ink aura bloom
        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        c.shadowColor = '#3e56ff';
        c.shadowBlur = dark ? 24 : 13;
        c.fillStyle = dark ? 'rgba(52, 86, 255, 0.72)' : 'rgba(52, 94, 248, 0.50)';
        for (const fl of list) { traceSinuousTongue(fl, 6.2); c.fill(); }
        c.restore();

        // Pass 2: Electric violet-magenta rim silhouette (unified across all sinuous tongues!)
        const rimGrad = c.createLinearGradient(cx, cy + 80, cx, cy - 170);
        rimGrad.addColorStop(0, '#2e71ff');
        rimGrad.addColorStop(0.52, '#4569ff');
        rimGrad.addColorStop(1, '#7c89ff');
        c.fillStyle = rimGrad;
        for (const fl of list) { traceSinuousTongue(fl, 3.8); c.fill(); }

        // Pass 3: Stark ink JET-BLACK ink inner flame body!
        c.fillStyle = dark ? '#080612' : '#0c151e';
        for (const fl of list) { traceSinuousTongue(fl, -1.2); c.fill(); }
        c.restore();
      }

      // =========================================================================
      // AUTHENTIC SAKUGA ANIME LIGHTNING ENGINE (Studied frame-by-frame from
      // Concept G):
      //  - True recursive midpoint subdivision (depth 3 -> 8 unequal organic runs,
      //    ZERO uniform accordion/ECG sawtooth!)
      //  - Sweeping C/S-curved blade-whip trajectories with long hypodermic tips
      //  - Crisp uncluttered negative space: 3–4 breathing hero bolts + delicate
      //    hairline forks & tiny crooked floating spark shards
      //  - Luminous 3-pass cel-weld glow stack: radiant outer colored halo ->
      //    vivid sharp glowing colored outline -> blazing pure-white core
      // =========================================================================
      function hashRng(s) {
        const x = Math.sin(s * 127.1 + 311.7) * 43758.5453123;
        return x - Math.floor(x);
      }

      // Build a razor-sharp true-mitered tapered polygon ribbon.
      // Supports concentric sheath expansion (`padW` + `tipExt`) so outer glow & neon outline
      // taper cleanly to a 0.0px surgical anime needle point (ZERO Canvas2D stroke miter-bevel chops!)
      function buildJaggedRibbonPoly(pts, widths, padW = 0, tipExt = 0) {
        const n = pts.length;
        if (n < 2) return null;

        // Extend any 0-width needle tips slightly outward along the end tangent for outer colored sheath passes!
        let pArr = pts;
        if (tipExt > 0) {
          pArr = pts.map(([x, y]) => [x, y]);
          if ((widths[0] ?? 0) <= 0.16) {
            const dx = pts[0][0] - pts[1][0], dy = pts[0][1] - pts[1][1];
            const L = Math.hypot(dx, dy) || 1;
            pArr[0] = [pts[0][0] + (dx / L) * tipExt, pts[0][1] + (dy / L) * tipExt];
          }
          if ((widths[n - 1] ?? 0) <= 0.16) {
            const dx = pts[n - 1][0] - pts[n - 2][0], dy = pts[n - 1][1] - pts[n - 2][1];
            const L = Math.hypot(dx, dy) || 1;
            pArr[n - 1] = [pts[n - 1][0] + (dx / L) * tipExt, pts[n - 1][1] + (dy / L) * tipExt];
          }
        }

        const segN = [];
        for (let i = 0; i < n - 1; i++) {
          const dx = pArr[i + 1][0] - pArr[i][0];
          const dy = pArr[i + 1][1] - pArr[i][1];
          const L = Math.hypot(dx, dy) || 1;
          segN.push([-dy / L, dx / L]);
        }
        const left = [];
        const right = [];
        for (let i = 0; i < n; i++) {
          const baseW = widths[i] ?? 0;
          if ((i === 0 || i === n - 1) && baseW <= 0.16) {
            left.push([pArr[i][0], pArr[i][1]]);
            continue;
          }
          const hw = (baseW + padW) * 0.5;
          let bx, by, miter = 1;
          if (i === 0) {
            bx = segN[0][0]; by = segN[0][1];
          } else if (i === n - 1) {
            bx = segN[n - 2][0]; by = segN[n - 2][1];
          } else {
            const n0 = segN[i - 1], n1 = segN[i];
            bx = n0[0] + n1[0];
            by = n0[1] + n1[1];
            const bL = Math.hypot(bx, by);
            if (bL < 0.02) {
              bx = n1[0]; by = n1[1];
            } else {
              bx /= bL; by /= bL;
              const dot = bx * n1[0] + by * n1[1];
              miter = Math.min(2.05, 1 / Math.max(0.44, Math.abs(dot)));
            }
          }
          left.push([pArr[i][0] + bx * hw * miter, pArr[i][1] + by * hw * miter]);
          right.push([pArr[i][0] - bx * hw * miter, pArr[i][1] - by * hw * miter]);
        }
        return [...left, ...right.reverse()];
      }

      // Push a ribbon descriptor `{ pts, widths }` so our 3-pass renderer expands EVERY sheath cleanly to 0px needle points!
      function pushRibbon(list, pts, widths) {
        if (pts && pts.length >= 2) list.push({ pts, widths });
      }

      // True recursive fractal stepped-leader subdivision along a sweeping curved macro arc!
      // Produces unequal organic runs (long sleek blade-segments + crisp sudden angular kinks — NEVER uniform ECG teeth!)
      function subdivideCurvedBolt(p0, ctrl, p1, { seed, step, depth = 3, jagAmp = 0.24, grow = 1 }) {
        const evalCurve = (t) => {
          const u = t * grow;
          const omt = 1 - u;
          return [
            omt * omt * p0[0] + 2 * omt * u * ctrl[0] + u * u * p1[0],
            omt * omt * p0[1] + 2 * omt * u * ctrl[1] + u * u * p1[1],
          ];
        };
        const out = [evalCurve(0)];
        let idx = 0;

        function rec(tA, tB, aPt, bPt, d, dispScale) {
          if (d <= 0) {
            out.push(bPt);
            return;
          }
          idx++;
          // Asymmetric split ratio (0.34..0.66) guarantees UNEQUAL natural anime segment lengths!
          const split = 0.36 + hashRng(seed * 13.7 + idx * 7.3) * 0.28;
          const tM = tA + (tB - tA) * split;
          const cMid = evalCurve(tM);
          const dx = bPt[0] - aPt[0];
          const dy = bPt[1] - aPt[1];
          const segL = Math.hypot(dx, dy) || 1;
          const nx = -dy / segL;
          const ny = dx / segL;

          // Top level (macro kink) stays locked per bolt lifecycle; finer levels crackle subtly on stepped anime twos!
          const rKey = d >= depth
            ? seed * 29.3 + idx * 11.7
            : seed * 29.3 + step * 17.1 + idx * 11.7;
          // Avoid tiny near-zero offsets on macro kink so every bolt has bold, crisp, unmistakable angular character
          const raw = hashRng(rKey) * 2 - 1;
          const signed = (raw >= 0 ? 1 : -1) * (0.32 + Math.abs(raw) * 0.68);
          const disp = signed * segL * dispScale;

          // Pull slightly toward the sweeping Bezier curve while snapping sharply along normal
          const mx = aPt[0] + dx * split + (cMid[0] - (aPt[0] + dx * split)) * 0.65 + nx * disp;
          const my = aPt[1] + dy * split + (cMid[1] - (aPt[1] + dy * split)) * 0.65 + ny * disp;
          const mPt = [mx, my];

          rec(tA, tM, aPt, mPt, d - 1, dispScale * 0.56);
          rec(tM, tB, mPt, bPt, d - 1, dispScale * 0.56);
        }

        rec(0, 1, evalCurve(0), evalCurve(1), depth, jagAmp);
        return out;
      }

      // Emit ONE living anime Sakuga bolt (sweep-curve blade body + variable hot-knot taper + delicate forks + death breakup!)
      function emitLivingAnimeBolt(polys, flares, p0, ctrl, p1, {
        seed,
        microStep,
        u,
        depth = 3,
        jagAmp = 0.24,
        peakW = 7.4,
        taperStart = true,
        taperEnd = true,
        forks = 1,
        splitLoop = false,
      }) {
        // Lifecycle:
        //  0.00..0.14: snaps rapidly out along curved path with blazing ignition flare
        //  0.14..0.70: peak glowing whip-bolt crackling cleanly on stepped anime twos
        //  0.70..1.00: pinches thin & snaps into 2 crooked floating electric fragments before vanishing!
        if (u < 0 || u >= 1) return;
        const grow = u < 0.14 ? (1 - Math.pow(1 - u / 0.14, 2.4)) : 1;
        const dieU = u > 0.70 ? (u - 0.70) / 0.30 : 0;
        const wEnv = (u < 0.09 ? (0.45 + 0.55 * (u / 0.09)) : 1) * (1 - dieU * 0.82);
        if (wEnv <= 0.10) return;

        const pts = subdivideCurvedBolt(p0, ctrl, p1, { seed, step: microStep, depth, jagAmp, grow });
        const n = pts.length;
        const hotPos = 0.24 + hashRng(seed * 9.1) * 0.32;

        // Sleek anime blade-whip thickness profile:
        // wide blazing plasma body around hotPos, crisp pinched neck, tapering to a long hypodermic needle tip!
        const widths = pts.map((_, i) => {
          const f = i / (n - 1);
          if ((i === 0 && taperStart) || (i === n - 1 && taperEnd)) return 0;
          const surge = Math.exp(-Math.pow((f - hotPos) / 0.28, 2));
          const secondary = 0.35 + 0.45 * hashRng(seed * 41.3 + i * 7.1);
          const endFade = (taperStart ? Math.min(1, f * 4.2) : 1) * (taperEnd ? Math.pow(Math.max(0, 1 - f), 0.85) : 1);
          return (1.2 + peakW * (0.28 + 0.72 * surge) * secondary) * endFade * wEnv;
        });

        if (u < 0.24) {
          flares.push({ x: p0[0], y: p0[1], r: (8 + peakW * 1.1) * (1 - u / 0.24) });
        }

        // Fragment into 2 clean crooked floating arcs right before disappearing (classic anime decay!)
        if (dieU > 0.18 && n >= 7) {
          const cut = Math.floor(n * (0.42 + hashRng(seed * 5.7) * 0.18));
          const s1 = pts.slice(0, Math.max(3, cut - 1));
          const w1 = widths.slice(0, s1.length);
          w1[0] = 0; w1[w1.length - 1] = 0;
          pushRibbon(polys, s1, w1);

          const s2 = pts.slice(Math.min(n - 3, cut + 1));
          const w2 = widths.slice(n - s2.length);
          w2[0] = 0; w2[w2.length - 1] = 0;
          pushRibbon(polys, s2, w2);
        } else {
          pushRibbon(polys, pts, widths);
        }

        // Optional clean hollow plasma split-loop
        if (splitLoop && dieU < 0.20 && n >= 8) {
          const aI = 2;
          const bI = n - 3;
          const aP = pts[aI], bP = pts[bI];
          const dx = bP[0] - aP[0], dy = bP[1] - aP[1];
          const L = Math.hypot(dx, dy) || 1;
          const nx = -dy / L, ny = dx / L;
          const side = hashRng(seed * 33.7) < 0.5 ? 1 : -1;
          const ctrlS = [
            (aP[0] + bP[0]) * 0.5 + nx * side * (22 + hashRng(seed * 39.1) * 14),
            (aP[1] + bP[1]) * 0.5 + ny * side * (22 + hashRng(seed * 39.1) * 14),
          ];
          const spPts = subdivideCurvedBolt(aP, ctrlS, bP, { seed: seed + 77.7, step: microStep, depth: 2, jagAmp: 0.22, grow: 1 });
          const spW = spPts.map((_, k) => {
            const sf = k / (spPts.length - 1);
            return (k === 0 || k === spPts.length - 1) ? 1.6 * wEnv : (1.2 + peakW * 0.42 * Math.sin(sf * Math.PI)) * wEnv;
          });
          pushRibbon(polys, spPts, spW);
        }

        // Delicate razor-thin branching hairline forks shooting cleanly into open negative space!
        if (forks > 0 && dieU < 0.45 && n >= 6) {
          for (let fk = 0; fk < forks; fk++) {
            const fIdx = Math.min(n - 3, Math.max(2, Math.floor(n * (0.34 + fk * 0.28))));
            const orig = pts[fIdx];
            const prev = pts[fIdx - 1];
            const dirA = Math.atan2(orig[1] - prev[1], orig[0] - prev[0]);
            const side = ((fk + Math.floor(seed)) % 2 === 0 ? 1 : -1);
            const fAng = dirA + side * (0.48 + hashRng(seed * 53.1 + fk * 7.7) * 0.46);
            const fLen = (28 + hashRng(seed * 61.3 + fk * 9.3) * 32) * grow;
            const fEnd = [orig[0] + Math.cos(fAng) * fLen, orig[1] + Math.sin(fAng) * fLen];
            const fCtrl = [
              (orig[0] + fEnd[0]) * 0.5 - Math.sin(fAng) * side * 12,
              (orig[1] + fEnd[1]) * 0.5 + Math.cos(fAng) * side * 12,
            ];
            const fPts = subdivideCurvedBolt(orig, fCtrl, fEnd, { seed: seed + 41 + fk * 19, step: microStep, depth: 2, jagAmp: 0.24, grow: 1 });
            const fW = fPts.map((_, j) => (j === fPts.length - 1 ? 0 : Math.max(0.8, peakW * 0.40 * (1 - j / (fPts.length - 1)) * wEnv)));
            pushRibbon(polys, fPts, fW);
          }
        }
      }

      // Emit ONE tiny crooked floating anime spark shard
      function emitFloatingSpark(polys, x, y, ang, len, w) {
        const dx = Math.cos(ang), dy = Math.sin(ang);
        const nx = -dy, ny = dx;
        const pts = [
          [x - dx * len * 0.55, y - dy * len * 0.55],
          [x - dx * len * 0.08 + nx * (len * 0.26), y - dy * len * 0.08 + ny * (len * 0.26)],
          [x + dx * len * 0.22 - nx * (len * 0.14), y + dy * len * 0.22 - ny * (len * 0.14)],
          [x + dx * len * 0.60, y + dy * len * 0.60],
        ];
        pushRibbon(polys, pts, [0, w, w * 0.65, 0]);
      }

      // Unified 3-pass concentric filled-sheath Sakuga renderer:
      //  Pass 1: Wide radiant atmospheric colored bloom (tapers to 0px needle tip!)
      //  Pass 2: Crisp glowing saturated neon color outline sheath (extends cleanly into surgical colored needle point!)
      //  Pass 3: Scorching pure-white incandescent core fill (welds every fork & split-loop seamlessly!)
      function renderSakugaPolys(c, ribbons, flares, { coreCol, outlineCol, glowCol, outlineW }, dark, alpha) {
        if ((!ribbons.length && !flares.length) || alpha <= 0.02) return;
        const fillSheath = (padW, tipExt) => {
          for (const r of ribbons) {
            const poly = buildJaggedRibbonPoly(r.pts, r.widths, padW, tipExt);
            if (!poly || poly.length < 3) continue;
            c.beginPath();
            c.moveTo(poly[0][0], poly[0][1]);
            for (let i = 1; i < poly.length; i++) c.lineTo(poly[i][0], poly[i][1]);
            c.closePath();
            c.fill();
          }
        };

        c.save();

        // Pass 1: Wide radiant atmospheric neon energy glow halo (ZERO flat tip bevels!)
        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        c.globalAlpha = alpha * (dark ? 0.85 : 0.52);
        c.shadowColor = glowCol;
        c.shadowBlur = dark ? 28 : 14;
        c.fillStyle = glowCol;
        fillSheath(outlineW * 2.2 + (dark ? 3.0 : 1.6), dark ? 9.0 : 6.0);
        c.restore();

        // Pass 2: Razor-sharp glowing saturated neon color outline sheath!
        c.save();
        c.globalAlpha = alpha * 0.98;
        c.shadowColor = outlineCol;
        c.shadowBlur = dark ? 11 : 5.5;
        c.fillStyle = outlineCol;
        fillSheath(outlineW * 1.45, 4.5);
        c.restore();

        // Pass 3: Scorching pure-white incandescent core fill — welds all junctions cleanly!
        c.globalAlpha = alpha;
        c.shadowBlur = 0;
        c.fillStyle = coreCol;
        fillSheath(0, 0);

        // Pass 4: Crisp electric ignition star flares where new bolts erupt off the UI rim!
        if (flares.length) {
          c.save();
          if (dark) c.globalCompositeOperation = 'lighter';
          for (const fl of flares) {
            const g = c.createRadialGradient(fl.x, fl.y, 0.5, fl.x, fl.y, fl.r * 1.45);
            g.addColorStop(0, `rgba(255, 255, 255, ${0.95 * alpha})`);
            g.addColorStop(0.42, glowCol);
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            c.globalAlpha = alpha * (dark ? 0.95 : 0.72);
            c.fillStyle = g;
            c.beginPath(); c.arc(fl.x, fl.y, fl.r * 1.45, 0, Math.PI * 2); c.fill();
          }
          c.restore();
        }
        c.restore();
      }

      // Stage 01 · LIVING INK LIGHTNING (uncluttered sweeping violet-white Sakuga blade-whips!)
      function drawInkLightning(c, cx, cy, alpha, T, dark) {
        if (alpha <= 0.02) return;
        const microStep = Math.floor(T / 74); // crisp ~13.5fps anime twos stepping!
        const polys = [];
        const flares = [];

        // 4 clean, high-impact staggered slots with generous negative space (zero hairball clutter!)
        const slots = [
          // 0: Hero top-right curved blade-whip slashing past upper-right corner & soaring up-right (with hollow plasma split!)
          { per: 480, ph:  30, p0: [cx + 96, cy + 4],  ctrl: [cx + 128, cy - 68], p1: [cx + 188, cy - 144], jag: 0.22, w: 8.2, forks: 1, split: true  },
          // 1: Hero bottom-left curved whip snapping around tilted corner & lashing down-left
          { per: 520, ph: 210, p0: [cx - 88, cy + 58], ctrl: [cx - 148, cy + 42], p1: [cx - 188, cy + 98],  jag: 0.23, w: 7.4, forks: 1, split: false },
          // 2: Sweeping left-flank C-curve weaving cleanly through black ink flames
          { per: 430, ph: 115, p0: [cx - 110, cy + 32], ctrl: [cx - 160, cy - 28], p1: [cx - 102, cy - 110], jag: 0.21, w: 6.2, forks: 1, split: false },
          // 3: Lower-right curved whip crackling cleanly around bottom-right corner
          { per: 450, ph: 300, p0: [cx + 62, cy + 74], ctrl: [cx + 144, cy + 74], p1: [cx + 168, cy + 16],  jag: 0.22, w: 6.0, forks: 1, split: false },
        ];

        for (let i = 0; i < slots.length; i++) {
          const s = slots[i];
          const cyc = Math.floor((T + s.ph) / s.per);
          const u = ((T + s.ph) % s.per) / s.per;
          const seed = (i + 1) * 19.7 + cyc * 7.3;
          const dx1 = (hashRng(seed + 1.1) - 0.5) * 32;
          const dy1 = (hashRng(seed + 2.3) - 0.5) * 32;
          const dcx = (hashRng(seed + 3.7) - 0.5) * 28;
          const dcy = (hashRng(seed + 4.9) - 0.5) * 28;
          emitLivingAnimeBolt(
            polys, flares,
            s.p0,
            [s.ctrl[0] + dcx, s.ctrl[1] + dcy],
            [s.p1[0] + dx1, s.p1[1] + dy1],
            {
              seed, microStep, u,
              depth: 3, jagAmp: s.jag, peakW: s.w,
              forks: s.forks, splitLoop: s.split,
            }
          );
        }

        // 2 crisp floating crooked ink spark shards in open negative space
        emitFloatingSpark(polys, cx + 158 + (hashRng(microStep * 3.1) - 0.5) * 22, cy - 64 + (hashRng(microStep * 5.3) - 0.5) * 18, -0.7, 22, 3.0);
        emitFloatingSpark(polys, cx - 156 + (hashRng(microStep * 7.1) - 0.5) * 20, cy + 14 + (hashRng(microStep * 9.3) - 0.5) * 22,  2.2, 20, 2.8);

        renderSakugaPolys(c, polys, flares, {
          coreCol: '#ffffff',
          outlineCol: dark ? '#5475ff' : '#2062ff',
          glowCol: dark ? '#2e4fff' : '#3e62ff',
          outlineW: dark ? 3.2 : 2.6,
        }, dark, alpha);
      }

      // Helper: draw Dual Razor-Thin Pure-White Horizontal Shockwave Rings (zero seam at 0 & PI!)
      function drawDualWhiteRings(c, cx, cy, u, dark, pass) {
        const fade = u < 0.08 ? (u / 0.08) : (1 - Math.pow(Math.max(0, (u - 0.56) / 0.44), 1.6));
        if (fade <= 0.02) return;
        const ease = 1 - Math.pow(1 - Math.min(1, u * 1.45), 3.0);
        const rings = [
          { y: cy - 8,  rx: 76 + ease * 72, ry: 20 + ease * 19, w: 4.8 }, // upper tighter shock ring
          { y: cy + 36, rx: 96 + ease * 96, ry: 25 + ease * 25, w: 6.2 }, // lower wide shock ring
        ];
        // Use exact butt-capped ink contour + slightly overlapped white core so back & front fuse with ZERO dark cap seam!
        const inkA0 = pass === 'back' ? Math.PI : 0;
        const inkA1 = pass === 'back' ? Math.PI * 2 : Math.PI;
        const whiteA0 = pass === 'back' ? Math.PI - 0.05 : -0.05;
        const whiteA1 = pass === 'back' ? Math.PI * 2 + 0.05 : Math.PI + 0.05;

        c.save();
        c.globalAlpha = fade;
        for (const rg of rings) {
          if (dark) {
            c.save();
            c.globalCompositeOperation = 'lighter';
            c.shadowColor = '#ffffff';
            c.shadowBlur = 18;
            c.lineCap = 'round';
            c.strokeStyle = 'rgba(214, 244, 255, 0.86)';
            c.lineWidth = rg.w * 1.55;
            c.beginPath(); c.ellipse(cx, rg.y, rg.rx, rg.ry, 0, whiteA0, whiteA1); c.stroke();
            c.restore();
          } else {
            // Crisp dark ink outer hairline (butt-capped at 0 & PI so no dark cap cuts across the white ring!)
            c.lineCap = 'butt';
            c.strokeStyle = '#121b24';
            c.lineWidth = rg.w + 2.8;
            c.beginPath(); c.ellipse(cx, rg.y, rg.rx, rg.ry, 0, inkA0, inkA1); c.stroke();
          }
          c.lineCap = 'round';
          c.strokeStyle = '#ffffff';
          c.lineWidth = rg.w;
          c.beginPath(); c.ellipse(cx, rg.y, rg.rx, rg.ry, 0, whiteA0, whiteA1); c.stroke();
        }
        c.restore();
      }

      // Helper: draw sculpted 3-tone cel-shaded anime smoke cloud with unified ink contour!
      function drawCelSmokeCloud(c, cx, cy, u, dark) {
        const fade = u < 0.06 ? (u / 0.06) : (1 - Math.pow(Math.max(0, (u - 0.62) / 0.38), 1.65));
        if (fade <= 0.02) return;
        const expand = 0.42 + 0.72 * (1 - Math.pow(1 - Math.min(1, u * 1.5), 2.8));
        const driftY = -u * 10;

        c.save();
        c.globalAlpha = fade;

        // Pass 1: Unified thick jet-black manga ink silhouette contour around ALL billows
        c.fillStyle = dark ? '#080912' : '#16111e';
        for (const b of smokeBillows) {
          const px = cx + b.ox * expand;
          const py = cy + 16 + b.oy * expand + driftY;
          const r = b.r * expand + 3.2;
          c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
        }

        // Pass 2: Deep charcoal underside shadow tier
        c.fillStyle = dark ? '#2a2d3e' : '#70685d';
        for (const b of smokeBillows) {
          const px = cx + b.ox * expand;
          const py = cy + 16 + b.oy * expand + driftY;
          const r = b.r * expand;
          c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
        }

        // Pass 3: Mid-tone sculpted cel smoke body (shifted slightly upward for directional top light!)
        c.fillStyle = dark ? '#64687a' : '#cfc5ad';
        for (const b of smokeBillows) {
          if (b.tier === 0) continue;
          const px = cx + b.ox * expand;
          const py = cy + 12 + b.oy * expand + driftY;
          const r = b.r * expand * 0.94;
          c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
        }

        // Pass 4: Sunlit / crimson-pillar-lit crisp cel highlight crowns!
        c.fillStyle = dark ? '#eae2d2' : '#f7f2df';
        for (const b of smokeBillows) {
          if (b.tier < 1) continue;
          const px = cx + b.ox * expand * 0.94;
          const py = cy + (b.tier === 2 ? 7 : 10) + b.oy * expand * 0.92 + driftY;
          const r = b.r * expand * (b.tier === 2 ? 0.86 : 0.62);
          c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
        }

        // Pass 5: Subtle crimson inner bounce-light on the smoke walls flanking the energy spear
        const bounce = c.createRadialGradient(cx, cy + 4 + driftY, 6, cx, cy + 4 + driftY, 62 * expand);
        bounce.addColorStop(0, 'rgba(255, 42, 86, 0.36)');
        bounce.addColorStop(1, 'rgba(255, 42, 86, 0)');
        c.fillStyle = bounce;
        c.beginPath(); c.arc(cx, cy + 4 + driftY, 62 * expand, 0, Math.PI * 2); c.fill();

        // Pass 6: Hand-drawn internal manga smoke fold crevices (curved dark ink lines!)
        c.strokeStyle = dark ? '#161826' : '#241d28';
        c.lineWidth = 2.0;
        c.lineCap = 'round';
        for (let i = 5; i < smokeBillows.length; i++) {
          const b = smokeBillows[i];
          const px = cx + b.ox * expand;
          const py = cy + 14 + b.oy * expand + driftY;
          const r = b.r * expand * 0.78;
          const aStart = b.ox < 0 ? 0.35 : 1.75;
          c.beginPath(); c.arc(px, py, r, aStart, aStart + 1.05); c.stroke();
        }
        c.restore();
      }

      // Helper: draw blinding vertical Crimson-Vermilion & Pure-White Energy Pillar!
      function drawEnergyPillar(c, cx, cy, u, dark) {
        const fade = u < 0.05 ? (u / 0.05) : (1 - Math.pow(Math.max(0, (u - 0.50) / 0.50), 1.45));
        if (fade <= 0.02) return;
        const grow = Math.min(1, u * 4.5);
        const height = (224 * grow) * (1 - Math.max(0, u - 0.55) * 0.30);
        const baseW = (42 * (1 - u * 0.28)) * (0.82 + 0.18 * Math.sin(u * 46));
        const baseY = cy + 32;
        const tipY = baseY - height;

        c.save();
        c.globalAlpha = fade;
        if (dark) c.globalCompositeOperation = 'lighter';

        // Outer radiant crimson bloom glow
        const glow = c.createRadialGradient(cx, baseY - height * 0.52, 8, cx, baseY - height * 0.52, 108);
        glow.addColorStop(0, 'rgba(255, 24, 68, 0.56)');
        glow.addColorStop(0.55, 'rgba(255, 20, 62, 0.18)');
        glow.addColorStop(1, 'rgba(255, 20, 62, 0)');
        c.fillStyle = glow;
        c.beginPath(); c.arc(cx, baseY - height * 0.52, 108, 0, Math.PI * 2); c.fill();

        // Razor-tapered crimson-vermilion spear sheath + jagged base energy whiskers
        const drawSpear = (wMul, col) => {
          const hw = baseW * wMul * 0.5;
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(cx, tipY);
          c.quadraticCurveTo(cx + hw * 0.72, baseY - height * 0.42, cx + hw, baseY);
          c.lineTo(cx - hw, baseY);
          c.quadraticCurveTo(cx - hw * 0.72, baseY - height * 0.42, cx, tipY);
          c.closePath();
          c.fill();
        };
        drawSpear(1.48, 'rgba(255, 24, 72, 0.40)');
        drawSpear(1.06, '#ff1848');
        drawSpear(0.62, '#ff7c9c');
        drawSpear(0.36, '#ffffff');

        // Flickering upward crimson plasma whiskers hugging the base of the beam
        c.fillStyle = '#ff2a58';
        for (let s = -1; s <= 1; s += 2) {
          const wx = cx + s * (baseW * 0.42);
          const wh = height * (0.42 + 0.10 * Math.sin(u * 38 + s));
          c.beginPath();
          c.moveTo(wx, baseY);
          c.quadraticCurveTo(wx + s * 10, baseY - wh * 0.5, wx + s * 4, baseY - wh);
          c.quadraticCurveTo(wx + s * 2, baseY - wh * 0.45, wx - s * 4, baseY);
          c.closePath();
          c.fill();
        }

        // Blinding horizontal anamorphic lens flare glint near the spear crest!
        const fy = tipY + height * 0.25;
        const flareW = 104 * fade;
        const flareH = 38 * fade;
        c.fillStyle = 'rgba(255, 110, 148, 0.45)';
        c.beginPath();
        c.moveTo(cx - flareW * 1.15, fy);
        c.quadraticCurveTo(cx, fy - 8, cx + flareW * 1.15, fy);
        c.quadraticCurveTo(cx, fy + 8, cx - flareW * 1.15, fy);
        c.closePath();
        c.fill();

        c.fillStyle = '#ffffff';
        c.beginPath();
        c.moveTo(cx - flareW, fy);
        c.quadraticCurveTo(cx, fy - 4.5, cx + flareW, fy);
        c.quadraticCurveTo(cx, fy + 4.5, cx - flareW, fy);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(cx, fy - flareH);
        c.quadraticCurveTo(cx + 4, fy, cx, fy + flareH);
        c.quadraticCurveTo(cx - 4, fy, cx, fy - flareH);
        c.closePath();
        c.fill();
        c.restore();
      }

      // Stage 03 · LIVING ANIME GROUND LIGHTNING around Verified pill!
      // Clean, high-contrast negative space: 4 breathing sweeping curved blade-whips + 1–2 delicate outer rim arcs!
      function drawGroundArcs(c, cx, cy, alpha, T, dark, pass = 'back') {
        if (alpha <= 0.02) return;
        const microStep = Math.floor(T / 70); // crisp ~14fps Sakuga anime lightning stepping!
        const polys = [];
        const flares = [];

        if (pass === 'back') {
          // 4 bold uncluttered hero bolts with open negative space
          const slots = [
            // 0: Hero top-right soaring curved blade-whip with hollow plasma split & delicate fork!
            { per: 480, ph:  25, p0: [cx + 76, cy - 10], ctrl: [cx + 150, cy - 22], p1: [cx + 216, cy - 114], jag: 0.22, w: 8.6, forks: 2, split: true  },
            // 1: Hero bottom-left soaring curved blade-whip mirroring top-right!
            { per: 500, ph: 190, p0: [cx - 76, cy + 10], ctrl: [cx - 150, cy + 24], p1: [cx - 216, cy + 112], jag: 0.22, w: 8.4, forks: 2, split: true  },
            // 2: Sweeping orbital crescent blade arcing gracefully over top-left shoulder!
            { per: 420, ph: 110, p0: [cx - 48, cy - 24], ctrl: [cx - 144, cy - 60], p1: [cx - 196, cy - 42],  jag: 0.19, w: 6.4, forks: 1, split: false },
            // 3: Secondary right-upper whip sweeping cleanly off right curve (keeps bottom-right 100% open for 完了!!)
            { per: 440, ph: 270, p0: [cx + 102, cy + 0], ctrl: [cx + 166, cy - 18], p1: [cx + 188, cy - 68],  jag: 0.21, w: 5.8, forks: 1, split: false },
          ];
          for (let i = 0; i < slots.length; i++) {
            const s = slots[i];
            const cyc = Math.floor((T + s.ph) / s.per);
            const u = ((T + s.ph) % s.per) / s.per;
            const seed = (i + 11) * 23.1 + cyc * 9.7;
            const dx1 = (hashRng(seed + 1.1) - 0.5) * 34;
            const dy1 = (hashRng(seed + 2.3) - 0.5) * 30;
            const dcx = (hashRng(seed + 3.7) - 0.5) * 30;
            const dcy = (hashRng(seed + 4.9) - 0.5) * 26;
            emitLivingAnimeBolt(
              polys, flares,
              s.p0,
              [s.ctrl[0] + dcx, s.ctrl[1] + dcy],
              [s.p1[0] + dx1, s.p1[1] + dy1],
              {
                seed, microStep, u,
                depth: 3, jagAmp: s.jag, peakW: s.w,
                forks: s.forks, splitLoop: s.split,
              }
            );
          }
          // 3 crisp crooked floating electric spark shards in open negative space (zero hairball!)
          emitFloatingSpark(polys, cx + 174 + (hashRng(microStep * 4.1) - 0.5) * 24, cy - 36 + (hashRng(microStep * 6.3) - 0.5) * 22, -0.6, 22, 3.0);
          emitFloatingSpark(polys, cx - 172 + (hashRng(microStep * 8.1) - 0.5) * 24, cy + 32 + (hashRng(microStep * 10.3) - 0.5) * 22, 2.4, 21, 2.8);
          emitFloatingSpark(polys, cx - 142 + (hashRng(microStep * 12.1) - 0.5) * 22, cy - 64 + (hashRng(microStep * 14.3) - 0.5) * 18, -2.5, 17, 2.4);
        } else {
          // FRONT PASS: just 2 sleek, delicate rim-hugging orbital arcs cleanly outside the pill bezel!
          const rimSlots = [
            { per: 340, ph:  60, p0: [cx - 72, cy - 29], ctrl: [cx + 2, cy - 58],  p1: [cx + 76, cy - 28],  jag: 0.16, w: 3.0 },
            { per: 310, ph: 195, p0: [cx - 102, cy - 18], ctrl: [cx - 134, cy + 4], p1: [cx - 98, cy + 24],  jag: 0.16, w: 2.8 },
          ];
          for (let i = 0; i < rimSlots.length; i++) {
            const s = rimSlots[i];
            const cyc = Math.floor((T + s.ph) / s.per);
            const u = ((T + s.ph) % s.per) / s.per;
            const seed = (i + 31) * 29.3 + cyc * 11.1;
            emitLivingAnimeBolt(
              polys, flares,
              s.p0,
              [s.ctrl[0] + (hashRng(seed + 1.5) - 0.5) * 14, s.ctrl[1] + (hashRng(seed + 2.7) - 0.5) * 12],
              s.p1,
              {
                seed, microStep, u,
                depth: 2, jagAmp: s.jag, peakW: s.w,
                forks: 0, splitLoop: false,
              }
            );
          }
        }

        renderSakugaPolys(c, polys, flares, {
          coreCol: '#ffffff',
          outlineCol: dark ? '#20f2ff' : '#00b4ea',
          glowCol: dark ? '#00d4ff' : '#18deff',
          outlineW: pass === 'back' ? (dark ? 3.2 : 2.6) : (dark ? 2.2 : 1.9),
        }, dark, alpha);
      }

      // Helper: collect living fractal lightning segments in centered CSS coordinates for WebGL2 HDR SDF shader!
      function ribbonsToGlSegments(ribbons, cx, cy, layer, outSegs) {
        for (const r of ribbons) {
          const pts = r.pts, ws = r.widths;
          for (let i = 0; i < pts.length - 1; i++) {
            if (outSegs.length >= 96) return;
            outSegs.push({
              ax: pts[i][0] - cx,
              ay: pts[i][1] - cy,
              bx: pts[i + 1][0] - cx,
              by: pts[i + 1][1] - cy,
              wA: ws[i] ?? 0,
              wB: ws[i + 1] ?? 0,
              inten: 1.0,
              layer,
            });
          }
        }
      }

      function buildStageGlBolts(cx, cy, T, isHover) {
        const segs = [];
        const glFlares = [];
        const addFlares = (fls) => {
          for (const fl of fls) {
            if (glFlares.length >= 16) break;
            glFlares.push({ x: fl.x - cx, y: fl.y - cy, r: fl.r, inten: 1.0 });
          }
        };

        if (isHover) {
          const microStep = Math.floor(T / 74);
          const ribbons = [], flares = [];
          const slots = [
            { per: 480, ph:  30, p0: [cx + 96, cy + 4],  ctrl: [cx + 128, cy - 68], p1: [cx + 188, cy - 144], jag: 0.22, w: 6.2, forks: 1, split: true  },
            { per: 520, ph: 210, p0: [cx - 88, cy + 58], ctrl: [cx - 148, cy + 42], p1: [cx - 188, cy + 98],  jag: 0.23, w: 5.8, forks: 1, split: false },
            { per: 430, ph: 115, p0: [cx - 110, cy + 32], ctrl: [cx - 160, cy - 28], p1: [cx - 102, cy - 110], jag: 0.21, w: 4.8, forks: 1, split: false },
            { per: 450, ph: 300, p0: [cx + 62, cy + 74], ctrl: [cx + 144, cy + 74], p1: [cx + 168, cy + 16],  jag: 0.22, w: 4.6, forks: 1, split: false },
          ];
          for (let i = 0; i < slots.length; i++) {
            const s = slots[i];
            const cyc = Math.floor((T + s.ph) / s.per);
            const u = ((T + s.ph) % s.per) / s.per;
            const seed = (i + 1) * 19.7 + cyc * 7.3;
            emitLivingAnimeBolt(
              ribbons, flares,
              s.p0,
              [s.ctrl[0] + (hashRng(seed + 3.7) - 0.5) * 28, s.ctrl[1] + (hashRng(seed + 4.9) - 0.5) * 28],
              [s.p1[0] + (hashRng(seed + 1.1) - 0.5) * 32, s.p1[1] + (hashRng(seed + 2.3) - 0.5) * 32],
              { seed, microStep, u, depth: 3, jagAmp: s.jag, peakW: s.w, forks: s.forks, splitLoop: s.split }
            );
          }
          emitFloatingSpark(ribbons, cx + 158 + (hashRng(microStep * 3.1) - 0.5) * 22, cy - 64 + (hashRng(microStep * 5.3) - 0.5) * 18, -0.7, 20, 2.4);
          emitFloatingSpark(ribbons, cx - 156 + (hashRng(microStep * 7.1) - 0.5) * 20, cy + 14 + (hashRng(microStep * 9.3) - 0.5) * 22,  2.2, 18, 2.2);
          ribbonsToGlSegments(ribbons, cx, cy, 0, segs);
          addFlares(flares);
        } else {
          const microStep = Math.floor(T / 70);
          const backR = [], backF = [];
          const slots = [
            { per: 480, ph:  25, p0: [cx + 76, cy - 10], ctrl: [cx + 150, cy - 22], p1: [cx + 216, cy - 114], jag: 0.22, w: 6.4, forks: 2, split: true  },
            { per: 500, ph: 190, p0: [cx - 76, cy + 10], ctrl: [cx - 150, cy + 24], p1: [cx - 216, cy + 112], jag: 0.22, w: 6.2, forks: 2, split: true  },
            { per: 420, ph: 110, p0: [cx - 48, cy - 24], ctrl: [cx - 144, cy - 60], p1: [cx - 196, cy - 42],  jag: 0.19, w: 5.0, forks: 1, split: false },
            { per: 440, ph: 270, p0: [cx + 102, cy + 0], ctrl: [cx + 166, cy - 18], p1: [cx + 188, cy - 68],  jag: 0.21, w: 4.6, forks: 1, split: false },
          ];
          for (let i = 0; i < slots.length; i++) {
            const s = slots[i];
            const cyc = Math.floor((T + s.ph) / s.per);
            const u = ((T + s.ph) % s.per) / s.per;
            const seed = (i + 11) * 23.1 + cyc * 9.7;
            emitLivingAnimeBolt(
              backR, backF,
              s.p0,
              [s.ctrl[0] + (hashRng(seed + 3.7) - 0.5) * 30, s.ctrl[1] + (hashRng(seed + 4.9) - 0.5) * 26],
              [s.p1[0] + (hashRng(seed + 1.1) - 0.5) * 34, s.p1[1] + (hashRng(seed + 2.3) - 0.5) * 30],
              { seed, microStep, u, depth: 3, jagAmp: s.jag, peakW: s.w, forks: s.forks, splitLoop: s.split }
            );
          }
          emitFloatingSpark(backR, cx + 174 + (hashRng(microStep * 4.1) - 0.5) * 24, cy - 36 + (hashRng(microStep * 6.3) - 0.5) * 22, -0.6, 20, 2.4);
          emitFloatingSpark(backR, cx - 172 + (hashRng(microStep * 8.1) - 0.5) * 24, cy + 32 + (hashRng(microStep * 10.3) - 0.5) * 22, 2.4, 19, 2.2);
          ribbonsToGlSegments(backR, cx, cy, 0, segs);
          addFlares(backF);

          const frontR = [], frontF = [];
          const rimSlots = [
            { per: 340, ph:  60, p0: [cx - 72, cy - 29], ctrl: [cx + 2, cy - 58],  p1: [cx + 76, cy - 28],  jag: 0.16, w: 2.6 },
            { per: 310, ph: 195, p0: [cx - 102, cy - 18], ctrl: [cx - 134, cy + 4], p1: [cx - 98, cy + 24],  jag: 0.16, w: 2.4 },
          ];
          for (let i = 0; i < rimSlots.length; i++) {
            const s = rimSlots[i];
            const cyc = Math.floor((T + s.ph) / s.per);
            const u = ((T + s.ph) % s.per) / s.per;
            const seed = (i + 31) * 29.3 + cyc * 11.1;
            emitLivingAnimeBolt(
              frontR, frontF,
              s.p0,
              [s.ctrl[0] + (hashRng(seed + 1.5) - 0.5) * 14, s.ctrl[1] + (hashRng(seed + 2.7) - 0.5) * 12],
              s.p1,
              { seed, microStep, u, depth: 2, jagAmp: s.jag, peakW: s.w, forks: 0, splitLoop: false }
            );
          }
          ribbonsToGlSegments(frontR, cx, cy, 1, segs);
          addFlares(frontF);
        }
        return { segs, glFlares };
      }

      // Build razor-straight HDR purple laser segments connecting the 5 pentagon points + inner 5-point pentagram star!
      function appendPentagonLasers(segs, glFlares, lockU) {
        // Phase 1 (0.00 -> 0.48): Perimeter purple lasers race rapidly around V0->V1->V2->V3->V4->V0!
        // Phase 2 (0.34 -> 0.88): All 5 inner pentagram star lasers snap across the center where build-v2.zip dissolves!
        const pulse = 0.88 + 0.18 * Math.sin(lockU * 38);
        const wPerim = (3.4 + lockU * 1.8) * pulse;
        const wStar  = (3.0 + lockU * 2.0) * pulse;

        for (let k = 0; k < 5; k++) {
          const a = PENT_NODES[k];
          const b = PENT_NODES[(k + 1) % 5];
          const pProg = Math.max(0, Math.min(1, (lockU - k * 0.065) / 0.22));
          if (pProg > 0.01 && segs.length < 96) {
            const bx = a.x + (b.x - a.x) * pProg;
            const by = a.y + (b.y - a.y) * pProg;
            segs.push({ ax: a.x, ay: a.y, bx, by, wA: wPerim, wB: wPerim * (0.85 + 0.15 * pProg), inten: 1.22, layer: 2 });
            if (pProg < 0.99 && glFlares.length < 16) {
              glFlares.push({ x: bx, y: by, r: 10, inten: 1.2 });
            }
          }
        }

        for (let k = 0; k < 5; k++) {
          const a = PENT_NODES[k];
          const c = PENT_NODES[(k + 2) % 5];
          const sProg = Math.max(0, Math.min(1, (lockU - 0.34 - k * 0.05) / 0.26));
          if (sProg > 0.01 && segs.length < 96) {
            const cx2 = a.x + (c.x - a.x) * sProg;
            const cy2 = a.y + (c.y - a.y) * sProg;
            segs.push({ ax: a.x, ay: a.y, bx: cx2, by: cy2, wA: wStar, wB: wStar * (0.85 + 0.15 * sProg), inten: 1.30, layer: 2 });
          }
        }

        // Blazing 4-point electric star flares at all 5 pentagon vertices + converging center core!
        for (let k = 0; k < 5; k++) {
          if (glFlares.length < 16) {
            glFlares.push({ x: PENT_NODES[k].x, y: PENT_NODES[k].y, r: 10 + lockU * 6, inten: 1.05 + lockU * 0.45 });
          }
        }
        if (lockU > 0.45 && glFlares.length < 16) {
          const cu = (lockU - 0.45) / 0.55;
          glFlares.push({ x: 0, y: 0, r: 12 + cu * 18, inten: 1.05 + cu * 1.25 });
        }
      }

      // Helper: draw crisp hand-inked 5-point Pentagon Arcane Glyph Medallions on fxFront!
      function drawPentagonGlyphs(c, cx, cy, T, dark, lockU, impactU) {
        // Hidden cleanly during Stage 03 Verified
        if (mode === 'verified' && verifyAlpha > 0.6) return;
        const tSec = T * 0.001;
        const showStandby = (mode === 'rest' || mode === 'hover' || mode === 'lock');
        const blastFade = impactU >= 0 ? Math.max(0, 1 - impactU * 5.2) : 0;
        const globalVis = showStandby ? 1 : blastFade;
        if (globalVis <= 0.02) return;

        c.save();
        for (let k = 0; k < 5; k++) {
          const nd = PENT_NODES[k];
          const lit = Math.max(glyphAlphas[k], lockU >= 0 ? 1 : 0, blastFade);
          const alpha = (0.26 + 0.74 * lit) * globalVis;
          const sc = 0.88 + 0.18 * lit + (lockU >= 0 ? Math.sin(lockU * 28 + k) * 0.05 : 0);
          const px = cx + nd.x;
          const py = cy + nd.y;
          const rotDir = k % 2 === 0 ? 1 : -1;

          c.save();
          c.translate(px, py);
          c.scale(sc, sc);
          c.globalAlpha = alpha;

          // Dark backing disc so rune pops cleanly over flames & Warm Paper!
          c.fillStyle = dark
            ? (lit > 0.15 ? 'rgba(12, 27, 48, 0.86)' : 'rgba(16, 19, 36, 0.55)')
            : (lit > 0.15 ? 'rgba(12, 25, 40, 0.90)' : 'rgba(22, 25, 48, 0.12)');
          c.beginPath();
          c.arc(0, 0, 19.5, 0, Math.PI * 2);
          c.fill();

          // Rotating segmented outer arcane rune ring
          const elG = getElement();
          c.save();
          c.rotate(tSec * (0.9 + lit * 1.9) * rotDir + k * 0.8);
          c.strokeStyle = lit > 0.15
            ? (dark ? elG.hex.light : elG.hex.pri)
            : (dark ? elG.crystal.lineD : elG.crystal.lineL);
          c.lineWidth = lit > 0.15 ? 2.2 : 1.5;
          for (let s = 0; s < 4; s++) {
            const a0 = s * (Math.PI * 0.5) + 0.14;
            const a1 = a0 + Math.PI * 0.34;
            c.beginPath();
            c.arc(0, 0, 21.5, a0, a1);
            c.stroke();
          }
          // 4 crisp cardinal arcane tick needles
          for (let s = 0; s < 4; s++) {
            const a = s * (Math.PI * 0.5);
            c.beginPath();
            c.moveTo(Math.cos(a) * 18.5, Math.sin(a) * 18.5);
            c.lineTo(Math.cos(a) * 25.0, Math.sin(a) * 25.0);
            c.stroke();
          }
          c.restore();

          // Counter-rotating inner geometric diamond sigil
          c.save();
          c.rotate(-tSec * (0.7 + lit * 1.3) * rotDir + Math.PI * 0.25);
          c.strokeStyle = lit > 0.15 ? '#ffffff' : (dark ? elG.crystal.innerD : elG.crystal.innerL);
          c.lineWidth = lit > 0.15 ? 1.5 : 1.1;
          c.strokeRect(-11.5, -11.5, 23, 23);
          c.restore();

          // Crisp centered arcane kanji glyph (封 雷 焔 虚 陣)
          c.font = `900 17px 'Noto Sans CJK JP Black', 'Noto Sans CJK JP', 'Noto Sans JP', sans-serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          if (lit > 0.15) {
            c.shadowColor = elG.hex.pri;
            c.shadowBlur = dark ? 14 : 6;
            c.fillStyle = '#ffffff';
          } else {
            c.fillStyle = dark ? elG.crystal.runeD : elG.crystal.runeL;
          }
          c.fillText(nd.kanji, 0, 1);
          c.restore();
        }
        c.restore();
      }

      // Helper: draw crisp hand-inked Concept 1 · Arcane Alchemy Forge (engraved rune rings + orbiting ellipses + 8-facet amethyst crystal!)
      const ALCHEMY_GLYPHS = ['封', '錬', '陣', '焔', '虚', '晶', '転', '印', '環', '結', '浄', '輝', '魔', '術', '核', '紋'];
      function drawAlchemyForge(c, cx, cy, T, dark, impactU) {
        if (impactU < 0 || impactU >= 1) return;
        const tSec = T * 0.001;
        const openE = 1 - Math.pow(1 - Math.min(1, impactU / 0.24), 3);
        const closeE = impactU > 0.72 ? Math.max(0, 1 - (impactU - 0.72) / 0.28) : 1;
        const fScale = (0.42 + 0.61 * openE) * (0.62 + 0.38 * closeE);
        const fAlpha = Math.min(1, impactU / 0.06) * Math.min(1, (1 - impactU) / 0.18);
        if (fAlpha <= 0.01) return;

        c.save();
        c.translate(cx, cy);
        c.scale(fScale, fScale);
        c.globalAlpha = fAlpha;

        // 1. Engraved concentric outer alchemy rune band (R=84..102) with slowly rotating arcane glyphs!
        const crR = getElement().crystal;
        c.save();
        c.rotate(tSec * 0.36);
        c.strokeStyle = dark ? crR.runeD : 'rgba(250, 251, 255, 0.88)';
        c.lineWidth = 1.4;
        c.beginPath(); c.arc(0, 0, 102, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.arc(0, 0, 84, 0, Math.PI * 2); c.stroke();
        // Subtle outer tick segments
        c.strokeStyle = dark ? crR.lineD : 'rgba(240, 242, 255, 0.65)';
        c.lineWidth = 1.1;
        for (let k = 0; k < 32; k++) {
          const a = (k / 32) * Math.PI * 2;
          const r0 = k % 2 === 0 ? 102 : 103.5;
          const r1 = k % 2 === 0 ? 108 : 106;
          c.beginPath();
          c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
          c.stroke();
        }
        // 16 tiny crisp arcane runes orbiting inside the concentric magic band!
        c.font = `800 9.5px 'Noto Sans CJK JP', 'Noto Sans JP', sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = dark ? crR.runeD : 'rgba(252, 252, 255, 0.94)';
        for (let k = 0; k < ALCHEMY_GLYPHS.length; k++) {
          const a = (k / ALCHEMY_GLYPHS.length) * Math.PI * 2;
          c.save();
          c.rotate(a + Math.PI * 0.5);
          c.translate(0, -93);
          c.fillText(ALCHEMY_GLYPHS[k], 0, 0);
          c.restore();
        }
        c.restore();

        // 2. Three delicate counter-rotating luminous elliptical alchemy orbits intersecting around the crystal!
        c.save();
        c.rotate(-tSec * 0.58);
        c.strokeStyle = dark ? crR.runeD : 'rgba(248, 249, 255, 0.88)';
        c.lineWidth = 1.35;
        for (let k = 0; k < 3; k++) {
          c.save();
          c.rotate((k * Math.PI) / 3);
          c.beginPath();
          c.ellipse(0, 0, 74, 52, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }
        c.restore();

        // 3. Central 8-Facet Refracted Crystal Relic is now rendered live by WebGL2 MRT HDR
        //    Delaunay Prismatic Crystal Shader (sakuga-gl.js Pass 5) with 4-level Kawase Bloom!
        //    (Fallback to Canvas2D crystal ONLY if WebGL2 context is unavailable.)
        if (!glVfx.ok) {
          const crysPop = Math.min(1, Math.max(0, (impactU - 0.05) / 0.22));
          const crysEase = crysPop < 1 ? (1 - Math.pow(1 - crysPop, 3) + Math.sin(crysPop * Math.PI) * 0.14) : 1;
          const crysFold = impactU > 0.78 ? Math.max(0.25, 1 - (impactU - 0.78) / 0.22) : 1;
          const cSc = crysEase * crysFold;
          const hoverY = Math.sin(tSec * 5.2) * 3.4;

          if (cSc > 0.04) {
            c.save();
            c.translate(0, hoverY);
            c.scale(cSc, cSc);
            const cr = getElement().crystal;
            c.beginPath();
            c.moveTo(0, -47); c.lineTo(25, -15); c.lineTo(20, 18); c.lineTo(0, 47); c.lineTo(-20, 18); c.lineTo(-25, -15);
            c.closePath();
            c.fillStyle = dark ? cr.f1D : cr.f1L;
            c.fill();
            c.strokeStyle = dark ? '#ffffff' : '#08172e';
            c.lineWidth = 2;
            c.stroke();
            c.restore();
          }
        }
        c.restore();
      }

      // Helper: draw calm rotating hairline concentric element rune circles BEHIND the Verified Relic pill (fxBack z:2)!
      function drawVerifiedRuneCircles(c, cx, cy, T, dark, alpha) {
        if (alpha <= 0.02) return;
        const tSec = T * 0.001;
        const sc = 0.86 + 0.14 * Math.min(1, alpha * 1.15);
        const cr = getElement().crystal;
        c.save();
        c.translate(cx, cy);
        c.scale(sc, sc);
        c.globalAlpha = alpha;

        // 1. Twin outer concentric hairline rune rings rotating slowly clockwise (R=94..108)
        c.save();
        c.rotate(tSec * 0.14);
        c.strokeStyle = dark ? cr.lineD : cr.lineL;
        c.lineWidth = 1.25;
        c.beginPath(); c.arc(0, 0, 108, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.arc(0, 0, 92, 0, Math.PI * 2); c.stroke();

        c.font = `700 8.5px 'Noto Sans CJK JP', 'Noto Sans JP', sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = dark ? cr.runeD : cr.runeL;
        for (let k = 0; k < ALCHEMY_GLYPHS.length; k++) {
          const a = (k / ALCHEMY_GLYPHS.length) * Math.PI * 2;
          c.save();
          c.rotate(a + Math.PI * 0.5);
          c.translate(0, -100);
          c.fillText(ALCHEMY_GLYPHS[k], 0, 0);
          c.restore();
        }
        c.restore();

        // 2. Inner delicate counter-rotating hairline circles & fine ticks (R=72 & R=82)
        c.save();
        c.rotate(-tSec * 0.19);
        c.strokeStyle = dark ? cr.innerD : cr.innerL;
        c.lineWidth = 1.0;
        c.beginPath(); c.arc(0, 0, 82, 0, Math.PI * 2); c.stroke();
        c.setLineDash([4, 6]);
        c.beginPath(); c.arc(0, 0, 72, 0, Math.PI * 2); c.stroke();
        c.setLineDash([]);
        // 6 cardinal tiny diamond nodes on the outer ring
        c.fillStyle = dark ? cr.nodeD : cr.nodeL;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const dx = Math.cos(a) * 108;
          const dy = Math.sin(a) * 108;
          c.save();
          c.translate(dx, dy);
          c.rotate(a + Math.PI * 0.25);
          c.fillRect(-2.4, -2.4, 4.8, 4.8);
          c.restore();
        }
        c.restore();

        c.restore();
      }

      function applyFileTransform() {
        fileChip.style.setProperty('--fx', `${fPos.x.toFixed(1)}px`);
        fileChip.style.setProperty('--fy', `${fPos.y.toFixed(1)}px`);
        fileChip.style.setProperty('--frot', `${fPos.rot.toFixed(1)}deg`);
        fileChip.style.setProperty('--fsc', fPos.sc.toFixed(3));
      }

      // Persistent BACK layer: updates drag kinematics, pentagon glyph cascade & drives WebGL2 HDR SakugaDropGL!
      fxBack.addPersistent((c, T, dark) => {
        const tSec = T * 0.001;
        const [cx, cy] = centerOf();

        // Update animated demo drag trajectory when active
        if (demoDragStart >= 0) {
          const du = Math.min(1, (T - demoDragStart) / demoDragDur);
          // Smooth ease-in-out cubic curved arc from REST_POS (-146, -116) into center (0, -4)!
          const ease = du < 0.5 ? 4 * du * du * du : 1 - Math.pow(-2 * du + 2, 3) / 2;
          const arcLift = Math.sin(du * Math.PI) * -28;
          fPos.x = REST_POS.x + (0 - REST_POS.x) * ease;
          fPos.y = REST_POS.y + (-4 - REST_POS.y) * ease + arcLift;
          fPos.rot = REST_POS.rot + (5 - REST_POS.rot) * ease;
          fPos.sc = 1 + Math.sin(du * Math.PI) * 0.06;
          applyFileTransform();
          if (demoCursor) {
            demoCursor.style.setProperty('--cx', `${(fPos.x + 12).toFixed(1)}px`);
            demoCursor.style.setProperty('--cy', `${(fPos.y + 18).toFixed(1)}px`);
          }
          if (du >= 1) demoDragStart = -1;
        } else if (!isUserDragging && mode === 'rest') {
          // Smooth spring back to launch perch + subtle inviting float
          const bob = Math.sin(tSec * 2.8) * 3.2;
          fPos.x += (fTarget.x - fPos.x) * 0.18;
          fPos.y += ((fTarget.y + bob) - fPos.y) * 0.18;
          fPos.rot += (fTarget.rot - fPos.rot) * 0.18;
          fPos.sc += (1 - fPos.sc) * 0.18;
          applyFileTransform();
        } else if (!isUserDragging && mode === 'hover') {
          // Hovering gently over dropbox center
          const bob = Math.sin(tSec * 4.2) * 4.0;
          fPos.x += (0 - fPos.x) * 0.18;
          fPos.y += ((-6 + bob) - fPos.y) * 0.18;
          fPos.rot += (5 - fPos.rot) * 0.18;
          fPos.sc += (1.03 - fPos.sc) * 0.18;
          applyFileTransform();
          if (demoCursor && demoCursor.classList.contains('show')) {
            demoCursor.style.setProperty('--cx', `${(fPos.x + 12).toFixed(1)}px`);
            demoCursor.style.setProperty('--cy', `${(fPos.y + 18).toFixed(1)}px`);
          }
        }

        // Phase 2A: Purple Laser Lock & File Dissolve progression!
        let lockU = -1;
        if (lockStart >= 0) {
          lockU = Math.min(1, (T - lockStart) / lockDur);
          // Tremble, glow incandescent violet & dissolve smoothly into burning purple ash/embers!
          const trem = (1 - lockU) * 3.8;
          fPos.x = Math.sin(T * 0.09) * trem;
          fPos.y = -2 + Math.cos(T * 0.11) * trem - lockU * 14;
          fPos.rot = Math.sin(T * 0.07) * 5 * (1 - lockU);
          fPos.sc = Math.max(0.35, 1.04 - lockU * 0.62);
          applyFileTransform();
          const op = Math.max(0, 1 - Math.pow(Math.max(0, (lockU - 0.22) / 0.72), 1.4));
          fileChip.style.opacity = op.toFixed(3);
          fileChip.style.filter = `brightness(${(1.2 + lockU * 1.8).toFixed(2)}) blur(${(lockU * 2.2).toFixed(1)}px)`;
        }

        // Sequential 5-glyph pentagon cascade ignition when hovering / locking!
        const hoverElapsed = hoverStart >= 0 ? (T - hoverStart) * 0.001 : 0;
        for (let k = 0; k < 5; k++) {
          let targetG = 0;
          if (mode === 'lock') {
            targetG = 1;
          } else if (mode === 'hover') {
            targetG = hoverElapsed >= PENT_NODES[k].delay ? 1 : 0;
            if (targetG > 0.5 && !glyphPopped[k]) {
              glyphPopped[k] = true;
              fxFront.ring(cx + PENT_NODES[k].x, cy + PENT_NODES[k].y, {
                r0: 10, r1: 36, dur: 260, color: '#b8c6ff', outerColor: '#2864ff', width: 3.4,
              });
            }
          }
          glyphAlphas[k] += (targetG - glyphAlphas[k]) * (targetG > glyphAlphas[k] ? 0.26 : 0.16);
        }

        hoverAlpha += ((mode === 'hover' ? 1 : 0) - hoverAlpha) * 0.16;
        verifyAlpha += ((mode === 'verified' ? 1 : 0) - verifyAlpha) * 0.14;

        let impactU = -1;
        if (impactStart >= 0) {
          impactU = (T - impactStart) / impactDur;
          if (impactU >= 1) {
            impactStart = -1;
            impactU = -1;
          }
        }

        // Concept 1 · Verified Relic: calm rotating hairline concentric violet rune circles BEHIND the obsidian pill (fxBack z:2)!
        if (verifyAlpha > 0.02) {
          drawVerifiedRuneCircles(c, cx, cy, T, dark, verifyAlpha);
        }

        if (glVfx.ok) {
          const el = getElement();
          const useHoverBolts = (hoverAlpha > 0.02 && verifyAlpha < 0.5) || lockU >= 0;
          let segs = [], glFlares = [];
          const boltColors = dark
            ? { core: el.hot, out: el.sec, glow: el.pri }
            : { core: [1.0, 1.0, 1.0], out: el.pri, glow: el.sec };
          if (useHoverBolts) {
            ({ segs, glFlares } = buildStageGlBolts(cx, cy, T, true));
            if (lockU >= 0) appendPentagonLasers(segs, glFlares, lockU);
          }
          pointerState.dropMouse[0] += (pointerState.dropTarget[0] - pointerState.dropMouse[0]) * 0.14;
          pointerState.dropMouse[1] += (pointerState.dropTarget[1] - pointerState.dropMouse[1]) * 0.14;
          glVfx.render({
            timeSec: tSec,
            dark,
            hoverA: hoverAlpha,
            lockU,
            impactU,
            verifyA: verifyAlpha,
            glyphs: glyphAlphas,
            segments: segs,
            flares: glFlares,
            boltColors,
            el,
            mouse: pointerState.dropMouse,
          });
        }

        // Stage 02B · Concept 1 Arcane Alchemy Forge engraved rune rings & orbital arcs (rendered in fxBack BEHIND the 3D WebGL2 crystal!)
        if (impactU >= 0 && impactU < 1) {
          drawAlchemyForge(c, cx, cy, T, dark, impactU);
        }
      });

      // Persistent FRONT layer: 5-point Pentagon Glyphs & Stage 01 cubes (crystal shines unobstructed in foreground!)
      fxFront.addPersistent((c, T, dark) => {
        const tSec = T * 0.001;
        const [cx, cy] = centerOf();
        const lockU = lockStart >= 0 ? Math.min(1, (T - lockStart) / lockDur) : -1;
        const impactU = impactStart >= 0 ? (T - impactStart) / impactDur : -1;
        const el = getElement();

        // 1. Crisp hand-inked 5-point Pentagon Arcane Glyph Medallions (封 雷 焔 虚 陣)!
        drawPentagonGlyphs(c, cx, cy, T, dark, lockU, impactU);

        // 2. Stage 01/02A: Levitating 3D Yutapon stone cubes around the hovered dropbox
        const cubeHoverA = Math.max(hoverAlpha, lockU >= 0 ? 1 : 0);
        if (cubeHoverA > 0.03) {
          for (const cb of hoverCubes) {
            const bob = Math.sin(tSec * 3.8 + cb.ph) * 7;
            drawYutaponCube(
              c,
              cx + cb.x,
              cy + cb.y + bob,
              cb.sz,
              cb.rot + Math.sin(tSec * 2.4 + cb.ph) * 0.18,
              el.hex.cubeRim,
              dark,
              cubeHoverA
            );
          }
        }
      });

      function clearSeqTimers() {
        seqTimers.forEach((id) => clearTimeout(id));
        seqTimers = [];
      }
      function clearDemoTimers() {
        demoTimers.forEach((id) => clearTimeout(id));
        demoTimers = [];
      }
      function clearTimers() {
        clearDemoTimers();
        clearSeqTimers();
      }

      function enterHover(fname = 'build-v2.zip') {
        if (mode === 'hover') return;
        clearSeqTimers();
        mode = 'hover';
        hoverStart = performance.now();
        lockStart = -1;
        impactStart = -1;
        for (let k = 0; k < 5; k++) glyphPopped[k] = false;
        setStageHud(1);
        if (fileChipName) fileChipName.textContent = fname;
        zone.classList.remove('hidden', 'locking');
        zone.classList.add('hover');
        fileChip.classList.remove('dissolving', 'gone');
        fileChip.style.opacity = '';
        fileChip.style.filter = '';
        verifiedBtn.classList.remove('show');
        flashHot(cell, 1600);
        sound.dropHover();
        const [cx, cy] = centerOf();
        const elSfx = getElement().sfx;
        setLiveStamp('ゴゴゴッ!', { x: cx - 108, y: cy - 94, palette: elSfx, size: 28, tilt: -11, tremble: 1.8, zIndex: 20 });
        line.textContent = '01 PENTAGON GLYPHS IGNITED — Release inside the dropbox to connect the purple lasers!';
        announce('Pentagon glyphs awakened around dropbox');
      }

      function triggerLaserLock(fname = 'build-v2.zip', fsize = '4.2 MB', autoVerifyDelay = 1650) {
        clearSeqTimers();
        mode = 'lock';
        demoDragStart = -1;
        isUserDragging = false;
        lockStart = performance.now();
        impactStart = -1;
        setStageHud(2);
        if (demoCursor) demoCursor.classList.remove('show');
        if (fileChipName) fileChipName.textContent = fname;
        if (verifiedName) verifiedName.textContent = fname;
        if (verifiedMeta) verifiedMeta.textContent = `· ${fsize}`;
        zone.classList.remove('hover', 'hidden');
        zone.classList.add('locking');
        fileChip.classList.remove('dragging', 'gone');
        fileChip.classList.add('dissolving');
        verifiedBtn.classList.remove('show');
        flashHot(cell, 1800);
        shake(wrap, 5, 320);
        sound.crackle(1.8);
        const [cx, cy] = centerOf();
        const elSfx = getElement().sfx;
        setLiveStamp('連成!!', { x: cx + 92, y: cy - 108, palette: elSfx, size: 29, tilt: -9, tremble: 2.2, zIndex: 20 });
        line.textContent = '02 PENTAGON LASER SEAL — Purple laser lines locking & dissolving file into arcane flame!';
        announce('Pentagon lasers connecting and dissolving file');

        seqTimers.push(setTimeout(() => {
          triggerImpact(fname, fsize, autoVerifyDelay);
        }, lockDur));
      }

      function triggerImpact(fname = 'build-v2.zip', fsize = '4.2 MB', autoVerifyDelay = 1650) {
        clearSeqTimers();
        mode = 'impact';
        lockStart = -1;
        hoverStart = -1;
        setStageHud(2);
        if (verifiedName) verifiedName.textContent = fname;
        if (verifiedMeta) verifiedMeta.textContent = `· ${fsize}`;
        zone.classList.remove('hover', 'locking');
        zone.classList.add('hidden');
        fileChip.classList.remove('dragging', 'dissolving');
        fileChip.classList.add('gone');
        fileChip.style.opacity = '';
        fileChip.style.filter = '';
        verifiedBtn.classList.remove('show');

        impactStart = performance.now();
        flashHot(cell, 1800);
        shake(wrap, 7, 260);
        sound.dropImpact();
        const [cx, cy] = centerOf();
        const elSfx = getElement().sfx;
        setLiveStamp('錬成!!', { x: cx + 104, y: cy - 114, palette: elSfx, size: 34, tilt: -7, tremble: 1.8, zIndex: 20 });
        line.textContent = '02 ALCHEMY FORGE — Lotus spellfire & concentric rune rings transmuting file into an amethyst relic!';
        announce('Alchemy forge transmuting file into amethyst relic');

        if (autoVerifyDelay > 0) {
          seqTimers.push(setTimeout(() => enterVerified(), autoVerifyDelay));
        }
      }

      function enterVerified() {
        clearSeqTimers();
        mode = 'verified';
        lockStart = -1;
        hoverStart = -1;
        setStageHud(3);
        if (demoCursor) demoCursor.classList.remove('show');
        zone.classList.add('hidden');
        zone.classList.remove('hover', 'locking');
        fileChip.classList.remove('dragging', 'dissolving');
        fileChip.classList.add('gone');
        fileChip.style.opacity = '';
        fileChip.style.filter = '';
        verifiedBtn.classList.add('show');
        flashHot(cell, 1100);
        sound.dropVerify();
        const [cx, cy] = centerOf();
        const el = getElement();
        fxFront.ring(cx, cy, { r0: 26, r1: 122, dur: 420, color: el.hex.ring, outerColor: el.hex.ringOut, width: 4.5, aspect: 0.72 });
        setLiveStamp('完了!!', { x: cx + 104, y: cy + 72, palette: el.sfx, size: 30, tilt: -7, tremble: 1.0, zIndex: 20 });
        line.textContent = '03 VERIFIED RELIC — Sealed with amethyst pentagon crest & rotating hairline rune rings. Click pill to re-arm.';
        announce('File transmuted and verified');
      }

      function resetDrop() {
        clearTimers();
        mode = 'rest';
        hoverAlpha = 0;
        hoverStart = -1;
        lockStart = -1;
        impactStart = -1;
        verifyAlpha = 0;
        isUserDragging = false;
        demoDragStart = -1;
        for (let k = 0; k < 5; k++) { glyphAlphas[k] = 0; glyphPopped[k] = false; }
        fPos = { x: REST_POS.x, y: REST_POS.y, rot: REST_POS.rot, sc: 1 };
        fTarget = { x: REST_POS.x, y: REST_POS.y, rot: REST_POS.rot };
        applyFileTransform();
        setLiveStamp(null);
        setStageHud(0);
        if (demoCursor) {
          demoCursor.classList.remove('show');
          demoCursor.style.setProperty('--cx', `${(REST_POS.x + 12).toFixed(1)}px`);
          demoCursor.style.setProperty('--cy', `${(REST_POS.y + 18).toFixed(1)}px`);
        }
        zone.classList.remove('hover', 'locking', 'hidden');
        fileChip.classList.remove('dragging', 'dissolving', 'gone');
        fileChip.style.opacity = '';
        fileChip.style.filter = '';
        verifiedBtn.classList.remove('show');
        line.textContent = 'Grab build-v2.zip and drag it over the dropbox to ignite the pentagon glyphs, then release to cast!';
      }

      function startDemo() {
        resetDrop();
        // 6.10s cinematic spell sequence:
        //  0.00s..0.25s: 00 DRAG FILE (build-v2.zip perched top-left, faint pentagon glyphs visible)
        //  0.25s..0.89s: Demo cursor grabs build-v2.zip and drags smoothly into center of dropbox
        //  0.50s..1.85s: 01 PENTAGON GLYPHS (5 glyphs ignite in cascade as file hovers over dropbox)
        //  1.85s..2.33s: 02 LASER LOCK & DISSOLVE (10 HDR purple lasers connect pentagon + pentagram, file dissolves!)
        //  2.33s..4.00s: 02 PURPLE SPELL BLAST & FLAMES (roaring purple flames, pentagon seal, I Am Atomic violet pillar!)
        //  4.00s..6.10s: 03 VERIFIED (HDR cyan lightning + optical bokeh embers)
        demoTimers.push(setTimeout(() => {
          if (demoCursor) demoCursor.classList.add('show');
          fileChip.classList.add('dragging');
          demoDragStart = performance.now();
        }, 250));
        demoTimers.push(setTimeout(() => {
          enterHover('build-v2.zip');
        }, 500));
        demoTimers.push(setTimeout(() => {
          triggerLaserLock('build-v2.zip', '4.2 MB', 1670);
        }, 1850));
      }

      // --- Real Pointer / Touch Drag-and-Drop on the tactile build-v2.zip card! ---
      function isOverDropzone(fx, fy) {
        return Math.abs(fx) < 136 && Math.abs(fy) < 96;
      }

      fileChip.addEventListener('pointerdown', (e) => {
        if (mode === 'lock' || mode === 'impact' || mode === 'verified') return;
        e.preventDefault();
        clearDemoTimers();
        demoDragStart = -1;
        if (demoCursor) demoCursor.classList.remove('show');
        isUserDragging = true;
        fileChip.classList.add('dragging');
        try { fileChip.setPointerCapture(e.pointerId); } catch {}
        const rect = stageBox.getBoundingClientRect();
        const scaleX = rect.width / (stageBox.offsetWidth || 260);
        dragStartPtr = { x: e.clientX, y: e.clientY, fx: fPos.x, fy: fPos.y, scale: scaleX || 1 };
      });

      fileChip.addEventListener('pointermove', (e) => {
        if (!isUserDragging) return;
        const sc = dragStartPtr.scale || 1;
        const nx = dragStartPtr.fx + (e.clientX - dragStartPtr.x) / sc;
        const ny = dragStartPtr.fy + (e.clientY - dragStartPtr.y) / sc;
        const vx = nx - fPos.x;
        fPos.x = Math.max(-240, Math.min(240, nx));
        fPos.y = Math.max(-190, Math.min(180, ny));
        fPos.rot = Math.max(-20, Math.min(20, vx * 1.4));
        fPos.sc = 1.06;
        applyFileTransform();

        if (isOverDropzone(fPos.x, fPos.y)) {
          if (mode !== 'hover') enterHover('build-v2.zip');
        } else if (mode === 'hover') {
          mode = 'rest';
          hoverStart = -1;
          setStageHud(0);
          setLiveStamp(null);
          zone.classList.remove('hover');
          for (let k = 0; k < 5; k++) glyphPopped[k] = false;
          line.textContent = 'Drag build-v2.zip back over the dropbox to light up the pentagon glyphs!';
        }
      });

      const endPointerDrag = (e) => {
        if (!isUserDragging) return;
        isUserDragging = false;
        fileChip.classList.remove('dragging');
        try { fileChip.releasePointerCapture(e.pointerId); } catch {}
        if (isOverDropzone(fPos.x, fPos.y)) {
          triggerLaserLock('build-v2.zip', '4.2 MB', 1650);
        } else {
          mode = 'rest';
          hoverStart = -1;
          setStageHud(0);
          setLiveStamp(null);
          zone.classList.remove('hover');
          fTarget = { x: REST_POS.x, y: REST_POS.y, rot: REST_POS.rot };
        }
      };
      fileChip.addEventListener('pointerup', endPointerDrag);
      fileChip.addEventListener('pointercancel', endPointerDrag);

      // Native OS File Drag & Drop support too!
      zone.addEventListener('dragenter', (e) => {
        e.preventDefault();
        clearDemoTimers();
        if (mode === 'rest') {
          fPos = { x: 0, y: -6, rot: 5, sc: 1.03 };
          applyFileTransform();
          enterHover('upload.zip');
        }
      });
      zone.addEventListener('dragover',  (e) => { e.preventDefault(); });
      zone.addEventListener('dragleave', (e) => { if (!zone.contains(e.relatedTarget) && mode === 'hover') resetDrop(); });
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        clearDemoTimers();
        takeFiles(e.dataTransfer?.files);
      });

      // a real file input behind the zone: click picks files, and every drop or pick is handed to the page
      const picker = Object.assign(document.createElement('input'), { type: 'file', hidden: true, tabIndex: -1 });
      stage.append(picker);
      const syncPicker = () => { picker.multiple = ctx.host.hasAttribute('multiple'); picker.accept = ctx.host.getAttribute('accept') || ''; };
      picker.addEventListener('change', () => { takeFiles(picker.files); picker.value = ''; });
      function takeFiles(files) {
        const f = files?.[0];
        const name = f ? f.name : 'build-v2.zip';
        const sz = f ? `${Math.max(0.1, f.size / 1e6).toFixed(1)} MB` : '4.2 MB';
        triggerLaserLock(name, sz, 1650);
        if (files?.length) {
          ctx.host.files = files;
          ctx.host.dispatchEvent(new CustomEvent('aura-files', { detail: files, bubbles: true, composed: true }));
        }
      }

      // One-click fallback on dropbox (runs full smooth drag -> glyphs -> purple laser lock -> blast!)
      zone.addEventListener('click', () => {
        clearDemoTimers();
        if (!ctx.host.hasAttribute('demo')) { if (mode === 'rest') { syncPicker(); picker.click(); } return; }
        if (mode === 'rest') startDemo();
        else if (mode === 'hover') triggerLaserLock('build-v2.zip', '4.2 MB', 1650);
      });
      zone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zone.click(); }
      });
      fileChip.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startDemo(); }
      });
      verifiedBtn.addEventListener('click', resetDrop);

      stage.querySelectorAll('.drop-chips .chip[data-dz]').forEach((ch) => {
        ch.addEventListener('click', () => {
          const m = ch.dataset.dz;
          clearDemoTimers();
          if (m === 'demo') startDemo();
          else if (m === 'hover') {
            fPos = { x: 0, y: -6, rot: 5, sc: 1.03 };
            applyFileTransform();
            enterHover('build-v2.zip');
          }
          else if (m === 'lock' || m === 'impact') triggerLaserLock('build-v2.zip', '4.2 MB', 1650);
          else if (m === 'verified') { resetDrop(); enterVerified(); }
          else if (m === 'reset') resetDrop();
        });
      });

      resetDrop();

      api.dropzone = {
        demo: startDemo,
        hover: enterHover,
        lock: triggerLaserLock,
        impact: triggerImpact,
        verify: enterVerified,
        reset: resetDrop,
      };
    })();
  }

  // <aura-dropzone label="Drop a file" accept=".zip" multiple>  ·  .files  ·  aura-files event with the FileList
  bridge({ root }) {
    if (this.getAttribute('label')) { root.querySelector('.dz-lbl').textContent = this.getAttribute('label'); root.querySelector('.drop-zone').setAttribute('aria-label', this.getAttribute('label')); }
    this.files = null;
  }
}

define('aura-dropzone', AuraDropzone);
