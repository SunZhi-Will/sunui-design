// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-meter>: generated from the Aura Clash showcase, then edited by hand. See meter/README.md.
// SunUI: the original's fixed violet accents turned to cobalt (engine/sunui-skin.ts); element palettes keep their own colours.
import { AuraElement, define } from '../runtime';

const markup = `
<div class="stage" id="s-meter">
  <div class="meter-wrap">
    <div class="meter" role="progressbar" aria-label="Super meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
      <div class="lv">LV.0</div>
      <div class="pill">
        <div class="fill"></div>
        <i class="seg" style="left:33.33%"></i>
        <i class="seg" style="left:66.66%"></i>
        <b class="num" style="left:16.66%">1</b>
        <b class="num" style="left:50%">2</b>
        <b class="num" style="left:83.33%">3</b>
      </div>
    </div>
    <div class="meter-chips" aria-label="Jump to meter level">
      <button class="chip" type="button" data-lv="replay">Replay</button>
      <button class="chip" type="button" data-lv="1">LV.1</button>
      <button class="chip" type="button" data-lv="2">LV.2</button>
      <button class="chip" type="button" data-lv="3">LV.3 Max</button>
    </div>
  </div>
</div>
<p class="line" id="l-meter">Charging super gauge. Click bar or pick a stage.</p>
`;

export class AuraMeter extends AuraElement {
  static key = 'meter';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-meter');
      const cell = stage.closest('.cell');
      const meter = stage.querySelector('.meter');
      const pill = meter.querySelector('.pill');
      const fill = meter.querySelector('.fill');
      const lvEl = meter.querySelector('.lv');
      const line = document.getElementById('l-meter');

      const PILL_TOP = 140;
      const PILL_H = 36;
      const PILL_CY = PILL_TOP + PILL_H / 2; // 158px inside .meter
      const padX = 136;
      const padTop = 104;
      const padBot = 92;

      const aura = makeAura(meter, { mode: 'flameBar', palette: 'solar', height: 20, speed: 1.3, z: 4 });
      const fxBack = makeFx(meter, { z: 2, bleed: 140 }); // cracked molten ground, rear tapered ribbons, speedlines, levitating rocks
      const fx = makeFx(meter, { z: 7, bleed: 160 });     // front tapered ribbons, stepped-leader plasma storm, impacts

      let progress = 0;
      let targetProg = 100;
      let level = 0;
      let autoCharging = ctx.host.hasAttribute('demo') && (!soloKey || soloKey === 'meter');
      let crackAlpha = 0;
      let speedAlpha = 0;
      let lastBoltAt = 0;
      let lastEmberAt = 0;
      let lastPulseAt = 0;
      let lastTensionAt = 0;
      let lastAmbientSfxAt = 0;
      let liveStamp = null;

      const getPillW = () => Math.max(120, pill.offsetWidth || meter.clientWidth);

      function setLiveStamp(text, opts) {
        if (liveStamp) { liveStamp.remove(); liveStamp = null; }
        if (text) liveStamp = mountLiveSfx(meter, text, opts);
      }

      // Deterministic tapered ground fissures radiating under & around the bar from LV.2 onward!
      const fissures = [
        { ox: 0.14, a: 2.32, len: 84,  w: 5.0, minLv: 2, kinks: [0.10, -0.14, 0.08] },
        { ox: 0.34, a: 1.92, len: 74,  w: 4.5, minLv: 2, kinks: [-0.09, 0.12, -0.07] },
        { ox: 0.52, a: 1.54, len: 92,  w: 5.6, minLv: 2, kinks: [0.08, -0.11, 0.10] },
        { ox: 0.68, a: 1.18, len: 78,  w: 4.8, minLv: 2, kinks: [-0.11, 0.09, -0.08] },
        { ox: 0.86, a: 0.78, len: 88,  w: 5.2, minLv: 2, kinks: [0.09, 0.12, -0.10] },
        { ox: 0.04, a: 2.75, len: 105, w: 6.0, minLv: 3, kinks: [-0.08, 0.14, -0.10] },
        { ox: 0.96, a: 0.38, len: 108, w: 6.0, minLv: 3, kinks: [0.08, -0.14, 0.10] },
        { ox: 0.24, a: 2.08, len: 66,  w: 4.2, minLv: 3, kinks: [0.12, -0.08, 0.06] },
        { ox: 0.78, a: 0.96, len: 72,  w: 4.4, minLv: 3, kinks: [-0.12, 0.08, -0.06] },
        { ox: 0.44, a: 1.72, len: 64,  w: 4.0, minLv: 3, kinks: [-0.07, -0.11, 0.09] },
        { ox: 0.60, a: 1.34, len: 68,  w: 4.2, minLv: 3, kinks: [0.07, 0.11, -0.09] },
      ];

      // 30 jagged levitating boulders + supersonic vertical ki-spears tearing upward from LV.2 -> LV.3!
      const rocks = [...Array(30)].map((_, i) => ({
        x: -0.12 + (i / 29) * 1.24 + (Math.random() - 0.5) * 0.04,
        y: Math.random(),
        vy: 0.38 + Math.random() * 0.65,
        sz: 3.8 + Math.random() * 6.2,
        rot: Math.random() * 6.28,
        rv: (Math.random() - 0.5) * 8.5,
        isShard: i % 3 === 0,
        col: i % 3 === 0 ? '#ffdf58' : i % 2 === 0 ? '#ff3358' : '#38e4ff',
        alpha: 0,
      }));

      // Razor-tapered calligraphic 3D helical energy ribbons with organic whip turbulence
      function drawHelixRibbon(c, w, T, dark, pass, { phase, speed, color, core, ampY, width, alpha }) {
        if (alpha <= 0.01) return;
        const steps = 48;
        const t = T * 0.001 * speed + phase;
        const xPad = 42;
        const span = w + xPad * 2;
        const turns = 2.4;

        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';

        let seg = [];
        const flush = () => {
          if (seg.length < 3) { seg = []; return; }
          const drawTaperPoly = (maxW, fill, a) => {
            const top = [], bot = [];
            for (let j = 0; j < seg.length; j++) {
              const f = j / (seg.length - 1);
              const taper = Math.pow(Math.sin(f * Math.PI), 0.78);
              const hw = maxW * taper * 0.5;
              const p0 = seg[Math.max(0, j - 1)];
              const p1 = seg[Math.min(seg.length - 1, j + 1)];
              const tx = p1[0] - p0[0], ty = p1[1] - p0[1];
              const tl = Math.hypot(tx, ty) || 1;
              const nx = -ty / tl, ny = tx / tl;
              top.push([seg[j][0] + nx * hw, seg[j][1] + ny * hw]);
              bot.push([seg[j][0] - nx * hw, seg[j][1] - ny * hw]);
            }
            c.beginPath();
            c.moveTo(top[0][0], top[0][1]);
            for (let j = 1; j < top.length; j++) c.lineTo(top[j][0], top[j][1]);
            for (let j = bot.length - 1; j >= 0; j--) c.lineTo(bot[j][0], bot[j][1]);
            c.closePath();
            c.globalAlpha = a * alpha;
            c.fillStyle = fill;
            c.fill();
          };
          drawTaperPoly(width * (dark ? 3.2 : 2.1), color, dark ? 0.24 : 0.22);
          drawTaperPoly(width * 1.15, color, 0.86);
          drawTaperPoly(width * 0.42, core, 0.98);
          seg = [];
        };

        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const env = Math.sin(u * Math.PI);
          const ang = u * Math.PI * 2 * turns - t * 6.5;
          const z = Math.cos(ang);
          const want = pass === 'front' ? z >= -0.06 : z <= 0.06;
          if (want) {
            const px = -xPad + u * span;
            const whip = Math.sin(u * 17 - t * 14) * 5.2 * env;
            const py = PILL_CY + Math.sin(ang) * ampY * (0.42 + 0.68 * env) - env * 12 + whip;
            seg.push([px, py]);
          } else {
            flush();
          }
        }
        flush();
        c.restore();
      }

      // Persistent BACK layer: molten ground cracks, radial manga speedlines, rear tapered ribbons, levitating rocks
      fxBack.addPersistent((c, T, dark) => {
        const w = getPillW();
        const wantCrack = level >= 3 ? 1.0 : level === 2 ? 0.72 : 0;
        crackAlpha += (wantCrack - crackAlpha) * 0.1;

        if (crackAlpha > 0.02) {
          const pulse = 0.72 + 0.28 * Math.sin(T * 0.012);
          c.save();
          const scorch = c.createRadialGradient(w * 0.5, PILL_CY + 14, 16, w * 0.5, PILL_CY + 24, w * 0.64);
          scorch.addColorStop(0, dark ? `rgba(255, 110, 24, ${0.28 * crackAlpha * pulse})` : `rgba(22, 27, 48, ${0.24 * crackAlpha})`);
          scorch.addColorStop(0.55, dark ? `rgba(232, 25, 74, ${0.12 * crackAlpha})` : `rgba(232, 60, 24, ${0.08 * crackAlpha})`);
          scorch.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = scorch;
          c.beginPath();
          c.ellipse(w * 0.5, PILL_CY + 24, w * 0.66, 56, 0, 0, Math.PI * 2);
          c.fill();

          for (const f of fissures) {
            if (level < f.minLv) continue;
            const x0 = f.ox * w;
            const y0 = PILL_TOP + PILL_H - 2;
            const lenScale = level >= 3 ? 1.12 : 0.76;
            const spine = [[x0, y0]];
            let ang = f.a;
            for (let s = 0; s < f.kinks.length; s++) {
              ang += f.kinks[s];
              const r = (f.len * lenScale * (s + 1)) / f.kinks.length;
              spine.push([x0 + Math.cos(ang) * r, y0 + Math.sin(ang) * r * 0.72]);
            }

            const left = [], right = [];
            for (let i = 0; i < spine.length; i++) {
              const u = i / (spine.length - 1);
              const hw = f.w * (level >= 3 ? 1.18 : 0.9) * Math.pow(1 - u, 1.3) * 0.5;
              const pCur = spine[i];
              const pRef = spine[Math.min(spine.length - 1, i + 1)];
              const pPrev = spine[Math.max(0, i - 1)];
              const tx = pRef[0] - pPrev[0], ty = pRef[1] - pPrev[1];
              const tl = Math.hypot(tx, ty) || 1;
              const nx = -ty / tl, ny = tx / tl;
              left.push([pCur[0] + nx * hw, pCur[1] + ny * hw]);
              right.push([pCur[0] - nx * hw, pCur[1] - ny * hw]);
            }
            c.globalAlpha = crackAlpha;
            c.fillStyle = dark ? '#121a26' : '#21182c';
            c.beginPath();
            c.moveTo(left[0][0], left[0][1]);
            for (let i = 1; i < left.length; i++) c.lineTo(left[i][0], left[i][1]);
            for (let i = right.length - 1; i >= 0; i--) c.lineTo(right[i][0], right[i][1]);
            c.closePath();
            c.fill();

            c.strokeStyle = level >= 3 ? '#ffcb38' : '#ff6a22';
            c.lineWidth = level >= 3 ? 1.8 : 1.1;
            c.globalAlpha = crackAlpha * pulse * (level >= 3 ? 0.95 : 0.65);
            c.beginPath();
            c.moveTo(spine[0][0], spine[0][1]);
            for (let i = 1; i < spine.length - 1; i++) c.lineTo(spine[i][0], spine[i][1]);
            c.stroke();
          }
          c.restore();
        }

        const wantSpeed = level >= 3 ? 1.0 : level === 2 ? 0.45 : 0;
        speedAlpha += (wantSpeed - speedAlpha) * 0.1;
        if (speedAlpha > 0.02) {
          const cx = w * 0.5, cy = PILL_CY - 12;
          const lineCount = level >= 3 ? 28 : 16;
          const jitterStep = Math.floor(T / 70);
          c.save();
          if (dark) c.globalCompositeOperation = 'lighter';
          for (let i = 0; i < lineCount; i++) {
            const seed = Math.sin(i * 12.9898 + jitterStep * 78.233) * 43758.5453;
            const rand = seed - Math.floor(seed);
            const a = (i / lineCount) * Math.PI * 2 + (rand - 0.5) * 0.14;
            const rIn = (148 + rand * 48) * (Math.abs(Math.cos(a)) * 0.76 + 0.54);
            const rOut = rIn + (44 + rand * 54) * (level >= 3 ? 1.15 : 0.75);
            const isCyan = i % 4 === 0;
            const col = isCyan ? '#38e4ff' : (i % 2 === 0 ? '#ffbe2e' : (dark ? '#ff2a55' : '#1b2434'));
            c.strokeStyle = col;
            c.globalAlpha = speedAlpha * (0.28 + 0.40 * rand) * (dark ? 0.85 : 0.58);
            c.lineWidth = 1.2 + rand * 2.0;
            c.beginPath();
            c.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn * 0.54);
            c.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut * 0.54);
            c.stroke();
          }
          c.restore();
        }

        const elMb = getElement();
        if (level >= 2) {
          drawHelixRibbon(c, w, T, dark, 'back', {
            phase: 0, speed: level >= 3 ? 1.45 : 0.9,
            color: elMb.hex.pri, core: elMb.hex.light,
            ampY: level >= 3 ? 52 : 34, width: level >= 3 ? 6.2 : 4.2,
            alpha: level >= 3 ? 0.90 : 0.65,
          });
        }
        if (level >= 3) {
          drawHelixRibbon(c, w, T, dark, 'back', {
            phase: Math.PI, speed: -1.65,
            color: elMb.hex.sec, core: '#ffffff',
            ampY: 58, width: 5.2, alpha: 0.88,
          });
        }

        const wantRock = level >= 3 ? 1.0 : level === 2 ? 0.85 : level === 1 ? 0.35 : 0;
        const dt = 0.016;
        const spdM = level >= 3 ? 2.35 : level === 2 ? 1.45 : 0.75;

        for (const r of rocks) {
          r.alpha += (wantRock - r.alpha) * 0.1;
          if (r.alpha < 0.02) continue;
          r.y += r.vy * spdM * dt;
          if (r.y > 1.0) {
            r.y = 0;
            r.x = -0.14 + Math.random() * 1.28;
          }
          r.rot += r.rv * spdM * dt;

          const px = r.x * w + Math.sin(T * 0.007 + r.rot) * (level >= 3 ? 11 : 6);
          const py = PILL_CY + 58 - r.y * (level >= 3 ? 240 : level === 2 ? 175 : 100);
          const fade = Math.sin(r.y * Math.PI) * r.alpha;
          const s = r.sz * (level >= 3 ? 1.25 : level === 2 ? 1.05 : 0.75);

          c.save();
          c.translate(px, py);
          c.globalAlpha = fade * (r.isShard ? 0.96 : 0.92);
          if (r.isShard) {
            if (dark) c.globalCompositeOperation = 'lighter';
            const hLen = s * (level >= 3 ? 6.2 : 4.0);
            const g = c.createLinearGradient(0, -hLen, 0, hLen * 0.4);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.45, r.col);
            g.addColorStop(1, 'rgba(255,200,50,0)');
            c.fillStyle = g;
            c.beginPath();
            c.moveTo(0, -hLen);
            c.lineTo(s * 0.42, 0);
            c.lineTo(0, hLen * 0.45);
            c.lineTo(-s * 0.42, 0);
            c.closePath();
            c.fill();
          } else {
            c.rotate(r.rot);
            c.fillStyle = dark ? '#3c3458' : '#352c48';
            c.strokeStyle = level >= 3 ? '#ffda48' : level === 2 ? '#ff8828' : '#17121f';
            c.lineWidth = level >= 3 ? 1.8 : 1.35;
            c.beginPath();
            c.moveTo(-s, s * 0.35);
            c.lineTo(-s * 0.3, -s * 0.85);
            c.lineTo(s * 0.9, -s * 0.3);
            c.lineTo(s * 0.48, s * 0.75);
            c.closePath();
            c.fill();
            c.stroke();
          }
          c.restore();
        }
      });

      // Persistent FRONT layer: sleek tapered 3D helix plasma ribbons crossing cleanly OVER the pill!
      fx.addPersistent((c, T, dark) => {
        const w = getPillW();
        const el = getElement();
        if (level >= 2) {
          drawHelixRibbon(c, w, T, dark, 'front', {
            phase: 0, speed: level >= 3 ? 1.45 : 0.9,
            color: el.hex.pri, core: el.hex.light,
            ampY: level >= 3 ? 52 : 34, width: level >= 3 ? 6.2 : 4.2,
            alpha: level >= 3 ? 0.94 : 0.72,
          });
        }
        if (level >= 3) {
          drawHelixRibbon(c, w, T, dark, 'front', {
            phase: Math.PI, speed: -1.65,
            color: el.hex.sec, core: '#ffffff',
            ampY: 58, width: 5.2, alpha: 0.92,
          });
        }
      });

      function placeMeterAura() {
        const w = getPillW();
        aura.place(-padX, -padTop, w + padX * 2, PILL_TOP + PILL_H + padTop + padBot, {
          cx: padX + w / 2,
          cy: padTop + PILL_CY,
          hw: w / 2,
          hh: PILL_H / 2,
          r: PILL_H / 2,
        });
        aura.p1 = padX + (progress / 100) * w;
      }
      layoutCallbacks.push(placeMeterAura);
      placeMeterAura();

      function spawnMeterBolt(count = 1, mode = 'normal') {
        const w = getPillW();
        const fillX = Math.max(40, (progress / 100) * w);
        for (let i = 0; i < count; i++) {
          let x1, y1, x2, y2, width = 2.2, dur = 230, jag = 0.26;
          if (mode === 'ultra' || mode === 'wild') {
            const isUltra = mode === 'ultra';
            const kind = Math.random();
            if (kind < 0.34) {
              x1 = -34 + Math.random() * (w * 0.36);
              x2 = w * 0.60 + Math.random() * (w * 0.54);
              y1 = PILL_CY + (Math.random() - 0.5) * (isUltra ? 88 : 60);
              y2 = PILL_CY + (Math.random() - 0.5) * (isUltra ? 96 : 66);
              width = isUltra ? 2.9 + Math.random() * 1.0 : 2.4;
              dur = 270; jag = 0.28;
            } else if (kind < 0.62) {
              x1 = 12 + Math.random() * (w - 24);
              x2 = x1 + (Math.random() - 0.5) * 145;
              y1 = PILL_CY + (Math.random() - 0.5) * 24;
              y2 = PILL_TOP - (isUltra ? 76 + Math.random() * 88 : 54 + Math.random() * 54);
              width = isUltra ? 2.6 : 2.1;
              dur = 230; jag = 0.31;
            } else if (kind < 0.84) {
              const rightSide = Math.random() < 0.5;
              x1 = rightSide ? w - 6 : 6;
              x2 = rightSide ? w + (isUltra ? 82 + Math.random() * 56 : 48 + Math.random() * 38)
                             : -(isUltra ? 82 + Math.random() * 56 : 48 + Math.random() * 38);
              y1 = PILL_CY + (Math.random() - 0.5) * 20;
              y2 = PILL_CY + (Math.random() - 0.5) * (isUltra ? 105 : 70);
              width = isUltra ? 2.8 : 2.2;
              dur = 240; jag = 0.29;
            } else {
              x1 = 24 + Math.random() * (w - 48);
              x2 = x1 + (Math.random() - 0.5) * 95;
              y1 = PILL_TOP + PILL_H;
              y2 = PILL_TOP + PILL_H + (isUltra ? 54 + Math.random() * 44 : 38 + Math.random() * 28);
              width = 2.4; dur = 220; jag = 0.30;
            }
          } else {
            const span = 65 + Math.random() * 145;
            x1 = Math.max(8, Math.random() * Math.max(20, fillX - span * 0.45));
            x2 = Math.min(fillX + 24, x1 + span);
            y1 = PILL_CY - 6 + (Math.random() - 0.5) * 44;
            y2 = PILL_CY + (Math.random() - 0.5) * 52;
          }

          const elM = getElement();
          const alt = Math.random() < 0.45;
          fx.bolt(x1, y1, x2, y2, {
            dur, width, jag,
            midColor: alt ? elM.hex.light : elM.hex.boltMid,
            outerColor: alt ? elM.hex.sec : elM.hex.boltOut,
            outerColorDark: alt ? elM.hex.sec : elM.hex.boltDark,
          });
        }
      }

      function enterLevel(newLv, quiet = false) {
        level = newLv;
        const labels = ['LV.0', 'LV.1', 'LV.2', 'LV.3 MAX!'];
        lvEl.textContent = labels[level] || 'LV.3 MAX!';
        meter.classList.toggle('l1', level === 1);
        meter.classList.toggle('l2', level === 2);
        meter.classList.toggle('l3', level === 3);
        if (!soloKey || soloKey === 'meter') {
          const xSteps = document.getElementById('x-steps');
          if (xSteps) {
            xSteps.querySelectorAll('span[data-st]').forEach((sp) => {
              sp.classList.toggle('on', Number(sp.dataset.st) === level);
            });
          }
        }

        lvEl.classList.remove('pop');
        void lvEl.offsetWidth;
        if (level > 0) {
          lvEl.classList.add('pop');
          setTimeout(() => lvEl.classList.remove('pop'), 320);
        }

        const w = getPillW();
        const edgeX = (progress / 100) * w;
        const elL = getElement();

        if (level === 0) {
          aura.setPalette(elL.aura);
          aura.height = 18;
          aura.level = 0.35;
          aura.speed = 1.2;
          aura.on = false;
          setLiveStamp(null);
          line.textContent = 'Charging super gauge. Click bar or pick a stage.';
          return;
        }

        if (level === 1) {
          aura.setPalette(elL.aura);
          aura.height = 36;
          aura.level = 1.15;
          aura.speed = 1.55;
          aura.on = true;
          setLiveStamp(null);
          if (!quiet) {
            sound.levelUp(1);
            shake(meter, 3.5, 160);
            fx.ring(edgeX, PILL_CY, { r0: 10, r1: 66, dur: 320, color: elL.hex.sec, outerColor: elL.hex.pri, width: 6.5 });
            fx.glint(edgeX, PILL_CY, { r: 26, dur: 240, color: elL.hex.light });
            spawnMeterBolt(1, 'normal');
            fx.sparks(edgeX, PILL_CY, { n: 14, speed: 210, dur: 400, dir: -Math.PI * 0.72, spread: 1.5, colors: elL.hex.sparks });
            spawnSfx(meter, 'ゴッ!', { x: edgeX + 18, y: PILL_TOP - 42, palette: elL.sfx, size: 22, tilt: -10, dur: 580 });
          }
          line.textContent = `LV.1 — ${elL.label} ki ignited.`;
        } else if (level === 2) {
          // 2ND NOTCH: ALL HELL BREAKS LOOSE WITH BOLD JAPANESE MANGA BURSTS!
          aura.setPalette(elL.aura);
          aura.height = 74;
          aura.level = 2.28;
          aura.speed = 2.3;
          aura.on = true;
          setLiveStamp('ゴゴゴッ!', { x: w * 0.78, y: PILL_TOP - 68, palette: elL.sfx, size: 26, tilt: -9, tremble: 1.8 });
          if (!quiet) {
            flashHot(cell, 1200);
            sound.levelUp(2);
            sound.unleash();
            shake(stage, 10, 300);
            fx.impactFrame(edgeX, PILL_CY, { rMax: 165, spikes: 28, dur: 420, colors: [elL.hex.pri, elL.hex.sec, elL.hex.light, '#ffffff'] });
            fx.ring(edgeX, PILL_CY, { r0: 16, r1: 156, dur: 400, color: elL.hex.sec, outerColor: elL.hex.pri, width: 9.5 });
            fx.ring(edgeX, PILL_CY, { r0: 20, r1: 148, dur: 350, color: elL.hex.light, outerColor: elL.hex.pri, width: 6, aspect: 0.36, tilt: -0.18 });
            spawnMeterBolt(5, 'wild');
            fx.sparks(edgeX, PILL_CY, { n: 34, speed: 320, dur: 560, debris: true, size: 4.8, colors: elL.hex.sparks });
            spawnSfx(meter, 'バチバチッ!!', { x: Math.min(w - 50, edgeX), y: PILL_TOP - 92, palette: elL.sfx, size: 29, tilt: -11, dur: 820 });
          }
          line.textContent = 'LV.2 — Ground cracking, plasma ribbons & lightning storm!';
        } else if (level === 3) {
          // LV.3 MAX: COLOSSAL JAPANESE MANGA BURSTS & LIVING OVERDRIVE!
          aura.setPalette(elL.aura);
          aura.height = 98;
          aura.level = 3.0;
          aura.speed = 3.0;
          aura.on = true;
          setLiveStamp('極・限界突破!!', { x: w * 0.74, y: PILL_TOP - 74, palette: elL.id === 'solar' ? 'overdrive' : elL.sfx, size: 29, tilt: -10, tremble: 2.8 });
          lastAmbientSfxAt = performance.now() - 480;
          if (!quiet) {
            flashHot(cell, 1600);
            sound.levelUp(3);
            shake(stage, 16, 440);
            rgbRecoil(meter);
            fx.impactFrame(w * 0.50, PILL_CY, { rMax: 250, spikes: 36, dur: 500, colors: [elL.hex.pri, elL.hex.sec, elL.hex.light, '#ffffff'] });
            fx.ring(w * 0.50, PILL_CY, { r0: 24, r1: 238, dur: 520, color: elL.hex.sec, outerColor: elL.hex.pri, width: 13 });
            fx.ring(w * 0.50, PILL_CY, { r0: 28, r1: 228, dur: 470, color: elL.hex.light, outerColor: elL.hex.pri, width: 8.5, aspect: 0.30, tilt: -0.16 });
            fx.ring(w * 0.50, PILL_CY, { r0: 22, r1: 205, dur: 420, color: '#ffffff', outerColor: '#ff9618', width: 6.5, aspect: 0.32, tilt: 0.20 });
            fx.ring(w * 0.50, PILL_CY, { r0: 14, r1: 165, dur: 340, color: '#9ebbff', outerColor: '#2a8de8', width: 5, aspect: 0.45, tilt: 0 });
            spawnMeterBolt(10, 'ultra');
            fx.sparks(w * 0.50, PILL_CY, { n: 58, speed: 425, dur: 720, debris: true, size: 5.6 });
            spawnSfx(meter, 'キィィィン!!', { x: w * 0.52, y: 18, palette: 'impact', size: 38, tilt: -12, dur: 1050 });
          }
          line.textContent = 'LV.3 MAX — Full overdrive aura, plasma storm & shockwaves!';
          announce('Super meter reached Level 3 Maximum Overdrive');
        }
      }

      function applyProgress(p, quiet = false) {
        progress = Math.max(0, Math.min(100, p));
        fill.style.width = progress.toFixed(2) + '%';
        meter.setAttribute('aria-valuenow', String(Math.round(progress)));

        const w = getPillW();
        aura.p1 = padX + (progress / 100) * w;
        aura.p2 = autoCharging && progress < 99.5 ? 0.65 : (level >= 2 ? 0.05 : 0.14);
        aura.p3 = autoCharging && progress < 99.5 ? 1.25 : (level >= 3 ? 1.5 : level === 2 ? 1.05 : 0.35);
        if (progress > 5 && !aura.target) aura.on = true;

        if (progress >= 66.6 && progress < 99.8) {
          const f = (progress - 66.6) / 33.2;
          aura.height = 74 + f * 24;
          aura.level = 2.28 + f * 0.70;
          aura.speed = 2.3 + f * 0.68;
        } else if (progress >= 33.3 && progress < 66.6) {
          const f = (progress - 33.3) / 33.3;
          aura.height = 36 + f * 28;
          aura.level = 1.15 + f * 0.85;
          aura.speed = 1.55 + f * 0.55;
        }

        const wantLv = progress >= 99.8 ? 3 : progress >= 66.6 ? 2 : progress >= 33.3 ? 1 : 0;
        if (wantLv !== level) enterLevel(wantLv, quiet);
      }

      function startReplay() {
        autoCharging = true;
        targetProg = 100;
        level = -1;
        crackAlpha = 0;
        speedAlpha = 0;
        setLiveStamp(null);
        applyProgress(0, true);
        enterLevel(0, true);
        aura.snap(0);
      }

      function jumpLevel(lv) {
        autoCharging = false;
        const map = { 1: 42, 2: 78, 3: 100 };
        const p = map[lv] ?? 100;
        targetProg = p;
        level = lv - 1;
        applyProgress(p, false);
      }

      meter.addEventListener('click', startReplay);
      meter.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startReplay(); }
      });
      stage.querySelectorAll('.meter-chips .chip[data-lv]').forEach((ch) => {
        ch.addEventListener('click', () => {
          const lv = ch.dataset.lv;
          if (lv === 'replay') startReplay();
          else jumpLevel(+lv);
        });
      });

      const AMBIENT_JP = [
        { txt: 'バリバリッ!', pal: 'cyan' },
        { txt: 'ゴゴゴゴ!!', pal: 'solar' },
        { txt: 'バチッ!', pal: 'cyan' },
        { txt: 'ドドドッ!', pal: 'overdrive' },
      ];
      let ambientIdx = 0;

      let prev = performance.now();
      (function meterLoop(now) {
        requestAnimationFrame(meterLoop);
        const dt = Math.min(0.05, (now - prev) / 1000);
        prev = now;

        const curW = getPillW();
        if (autoCharging && progress < targetProg) {
          const speed = progress < 33 ? 28 : progress < 66 ? 28 : 26;
          applyProgress(progress + speed * dt, false);
          if (progress >= 100) autoCharging = false;

          if (progress > 58 && progress < 99.5 && now - lastTensionAt > 140) {
            lastTensionAt = now;
            const ex = (progress / 100) * curW;
            fx.ring(ex, PILL_CY, { r0: 82, r1: 14, dur: 200, color: '#ffdf6b', outerColor: '#e8194a', width: 4 });
            spawnMeterBolt(progress > 72 ? 2 : 1, progress > 72 ? 'wild' : 'normal');
          }
        }

        if (aura.visible && level >= 1) {
          const gap = level >= 3 ? 115 : level === 2 ? 230 : 950;
          if (now - lastBoltAt > gap + Math.random() * (level >= 3 ? 95 : level === 2 ? 190 : 450)) {
            lastBoltAt = now;
            if (level >= 3) spawnMeterBolt(Math.random() < 0.5 ? 3 : 4, 'ultra');
            else if (level === 2) spawnMeterBolt(2, 'wild');
            else spawnMeterBolt(1, 'normal');
          }

          if (level >= 2 && now - lastEmberAt > (level >= 3 ? 75 : 150)) {
            lastEmberAt = now;
            const fillW = (progress / 100) * curW;
            fx.sparks(8 + Math.random() * Math.max(40, fillW - 16), PILL_TOP + 6, {
              n: level >= 3 ? 6 : 3,
              speed: level >= 3 ? 250 : 175,
              dur: 520,
              dir: -Math.PI / 2,
              spread: 1.55,
              colors: ['#ffffff', '#ffdf6b', '#ff2855', '#38e4ff'],
              gravity: -95,
              size: level >= 3 ? 3.5 : 2.8,
            });
          }

          // Rhythmic living Japanese manga onomatopoeia pops bursting off the storm at LV.3!
          if (level >= 3 && now - lastAmbientSfxAt > 1350) {
            lastAmbientSfxAt = now;
            const pick = AMBIENT_JP[ambientIdx++ % AMBIENT_JP.length];
            const leftSide = ambientIdx % 2 === 0;
            spawnSfx(meter, pick.txt, {
              x: leftSide ? curW * 0.14 : curW * 0.90,
              y: leftSide ? PILL_TOP - 94 : PILL_TOP - 32,
              palette: pick.pal,
              size: 21,
              tilt: leftSide ? -13 : 9,
              dur: 760,
            });
          }

          const pulseGap = level >= 3 ? 660 : 1150;
          if (level >= 2 && now - lastPulseAt > pulseGap) {
            lastPulseAt = now;
            const rx = curW * (0.2 + Math.random() * 0.6);
            fx.ring(rx, PILL_CY, {
              r0: 26, r1: level >= 3 ? 190 : 122, dur: 440,
              color: level >= 3 && Math.random() < 0.4 ? '#66e4ff' : '#ffdf6b',
              outerColor: level >= 3 ? '#e8194a' : '#ff8c18',
              width: level >= 3 ? 6.0 : 4.2,
              aspect: 0.34,
              tilt: (Math.random() - 0.5) * 0.24,
            });
            fx.glint(rx, PILL_TOP, { r: level >= 3 ? 34 : 24, dur: 240, color: '#66e4ff' });
          }
        }
      })(performance.now());

      api.meter = {
        get progress() { return progress; },
        get level() { return level; },
        replay: startReplay,
        setLevel: jumpLevel,
        set(frac) {
          autoCharging = false;
          targetProg = frac * 100;
          applyProgress(targetProg, false);
        },
      };
      api.sound = sound;
    })();
  }

  // <aura-meter value="40" label="Upload">  ·  .value 0–100 eases there and climbs the power levels
  bridge({ root }) {
    const bar = root.querySelector('.meter');
    if (this.getAttribute('label')) bar.setAttribute('aria-label', this.getAttribute('label'));
    if (this.hasAttribute('value')) this.set(+this.getAttribute('value') / 100);
  }
  get value() { return this.progress ?? 0; }
  set value(v) { this.set(Math.max(0, Math.min(100, +v)) / 100); }
}

define('aura-meter', AuraMeter);
