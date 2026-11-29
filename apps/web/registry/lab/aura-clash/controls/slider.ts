// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-slider>: generated from the Aura Clash showcase, then edited by hand. See slider/README.md.
// SunUI: the original's fixed violet accents turned to cobalt (engine/sunui-skin.ts); element palettes keep their own colours.
import { AuraElement, define } from '../runtime';

const markup = `
<div class="stage" id="s-slider">
  <div class="clash-wrap">
    <div class="clash" id="clash-box">
      <div class="rail"></div>
      <div class="thumb" id="clash-thumb"></div>
      <div class="val" id="clash-val">50%</div>
      <input type="range" min="0" max="100" value="50" aria-label="Beam clash power balance">
    </div>
    <div class="clash-chips" aria-label="Jump to beam clash stage">
      <button class="chip" type="button" data-cs="demo">Demo Clash</button>
      <button class="chip" type="button" data-cs="50">50% Deadlock</button>
      <button class="chip" type="button" data-cs="82">82% Overpower</button>
      <button class="chip" type="button" data-cs="100">100% Break</button>
    </div>
  </div>
</div>
<p class="line" id="l-slider">Deadlock. Drag right or left to overpower and break the opposing beam.</p>
`;

export class AuraSlider extends AuraElement {
  static key = 'slider';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-slider');
      const cell = stage.closest('.cell');
      const box = document.getElementById('clash-box');
      const thumb = document.getElementById('clash-thumb');
      const input = box.querySelector('input');
      const badge = document.getElementById('clash-val');
      const line = document.getElementById('l-slider');

      const RAIL_CY = 112;
      const RAIL_PAD = 16;
      const padX = 165;
      const padY = 120;

      const aura = makeAura(box, { mode: 'beamClash', palette: 'solar', speed: 1.1, z: 4 });
      const clashRibbon = makeAura(box, { mode: 'brushRibbon', palette: 'arcane', speed: 1.45, z: 8 });
      const fxBack = makeFx(box, { z: 2, bleed: 175 }); // stone fractures, rear 3D helical ribbons, speedlines, rocks
      const fx = makeFx(box, { z: 7, bleed: 195 });     // front 3D helical ribbons, tilted shockwave rings, lightning, impacts

      let target = 50;
      let disp = 50;
      let vel = 0;
      let surge = 0;
      let dragging = false;
      let clashStage = 0; // 0 = deadlock, 1 = overpowering, 2 = beam break finish
      let winSide = 1;    // +1 = Cyan (left->right), -1 = Crimson-Gold (right->left)
      let stageBlend = 0;
      let crackAlpha = 0;
      let lastSfxPop = 0;
      let lastBolt = 0;
      let lastSpark = 0;
      let lastWaveRing = 0;
      let lastAmbientSfx = 0;
      let ambientIdx = 0;
      let liveStamp = null;
      let demoStart = -1;

      function setLiveStamp(text, opts) {
        if (liveStamp) { liveStamp.remove(); liveStamp = null; }
        if (text) liveStamp = mountLiveSfx(box, text, opts);
      }

      // Deterministic tapered stone fracture cracks radiating from the clash/break zone
      const cracks = [
        { a: -2.55, len: 68, w: 4.4, kinks: [0.14, -0.18, 0.12] },
        { a: -1.90, len: 56, w: 3.8, kinks: [-0.12, 0.16, -0.10] },
        { a: -0.95, len: 64, w: 4.2, kinks: [0.16, -0.14, 0.11] },
        { a: -0.35, len: 74, w: 4.8, kinks: [-0.11, 0.15, -0.09] },
        { a:  0.42, len: 76, w: 4.8, kinks: [0.12, -0.16, 0.10] },
        { a:  1.05, len: 62, w: 4.2, kinks: [-0.14, 0.12, -0.08] },
        { a:  1.95, len: 58, w: 4.0, kinks: [0.11, -0.13, 0.09] },
        { a:  2.55, len: 70, w: 4.6, kinks: [-0.15, 0.14, -0.10] },
      ];

      // 26 angular floating rock chunks & horizontal energy shards shearing off the beam
      const shards = [...Array(26)].map((_, i) => ({
        u: Math.random(),
        yOff: (Math.random() - 0.5) * 92,
        spd: 0.45 + Math.random() * 0.85,
        sz: 3.4 + Math.random() * 5.6,
        rot: Math.random() * 6.28,
        rv: (Math.random() - 0.5) * 9.5,
        isStreak: i % 3 === 0,
        alpha: 0,
      }));

      // 3D perspective-tilted shockwave rings racing along the blasting super-beam
      const beamRings = [];
      function spawnBeamRing(x, dir, { rx = 14, ry = 44, col = '#38e4ff', outer = '#1c56ff', dur = 420 } = {}) {
        beamRings.push({ x, dir, rx, ry, col, outer, dur, t0: performance.now() });
      }

      function drawClashHelix(c, xStart, xEnd, T, dark, pass, { phase, speed, color, core, ampY, width, alpha, dir }) {
        if (alpha <= 0.02 || Math.abs(xEnd - xStart) < 24) return;
        const steps = 44;
        const t = T * 0.001 * speed + phase;
        const turns = 2.1;

        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';

        let seg = [];
        const flush = () => {
          if (seg.length < 3) { seg = []; return; }
          const drawPoly = (maxW, fill, a) => {
            const top = [], bot = [];
            for (let j = 0; j < seg.length; j++) {
              const f = j / (seg.length - 1);
              const taper = Math.pow(Math.sin(f * Math.PI), 0.72);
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
          drawPoly(width * (dark ? 3.0 : 2.0), color, 0.24);
          drawPoly(width * 1.15, color, 0.88);
          drawPoly(width * 0.42, core, 0.98);
          seg = [];
        };

        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const env = Math.sin(u * Math.PI);
          const ang = u * Math.PI * 2 * turns - t * 7.2 * dir;
          const z = Math.cos(ang);
          const want = pass === 'front' ? z >= -0.06 : z <= 0.06;
          if (want) {
            const px = xStart + (xEnd - xStart) * u;
            const whip = Math.sin(u * 15 - t * 13 * dir) * 4.2 * env;
            const py = RAIL_CY + Math.sin(ang) * ampY * (0.38 + 0.72 * env) + whip;
            seg.push([px, py]);
          } else {
            flush();
          }
        }
        flush();
        c.restore();
      }

      // Persistent BACK layer: stone cracks, localized horizontal speedlines, rear helical ribbons, floating rocks
      fxBack.addPersistent((c, T, dark) => {
        const w = box.clientWidth;
        const x0 = RAIL_PAD, x1 = w - RAIL_PAD;
        const cx = x0 + (x1 - x0) * (disp / 100);
        const ovp = Math.min(1, Math.max(0, stageBlend));
        const brk = Math.min(1, Math.max(0, stageBlend - 1));
        const isCyan = winSide >= 0;

        const wantCrack = brk > 0.1 ? 1.0 : ovp > 0.1 ? 0.78 * ovp : 0;
        crackAlpha += (wantCrack - crackAlpha) * 0.14;

        if (crackAlpha > 0.02) {
          const originX = brk > 0.2 ? (isCyan ? x1 - 4 : x0 + 4) : cx + (isCyan ? 18 : -18);
          const pulse = 0.74 + 0.26 * Math.sin(T * 0.015);
          c.save();

          // Scorched blast footprint on Beam Break
          if (brk > 0.05) {
            const g = c.createRadialGradient(originX, RAIL_CY, 6, originX, RAIL_CY, 76);
            g.addColorStop(0, dark ? `rgba(255, 190, 46, ${0.34 * brk * pulse})` : `rgba(20, 29, 38, ${0.28 * brk})`);
            g.addColorStop(0.55, isCyan ? `rgba(40, 210, 255, ${0.14 * brk})` : `rgba(232, 25, 74, ${0.14 * brk})`);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = g;
            c.beginPath();
            c.ellipse(originX, RAIL_CY, 76, 56, 0, 0, Math.PI * 2);
            c.fill();
          }

          for (const cr of cracks) {
            const lenScale = 0.65 + 0.55 * brk;
            const spine = [[originX, RAIL_CY]];
            let ang = cr.a;
            for (let s = 0; s < cr.kinks.length; s++) {
              ang += cr.kinks[s];
              const r = (cr.len * lenScale * (s + 1)) / cr.kinks.length;
              spine.push([originX + Math.cos(ang) * r, RAIL_CY + Math.sin(ang) * r * 0.76]);
            }
            const left = [], right = [];
            for (let i = 0; i < spine.length; i++) {
              const u = i / (spine.length - 1);
              const hw = cr.w * (0.85 + 0.35 * brk) * Math.pow(1 - u, 1.3) * 0.5;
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
            c.fillStyle = dark ? '#131e26' : '#21182c';
            c.beginPath();
            c.moveTo(left[0][0], left[0][1]);
            for (let i = 1; i < left.length; i++) c.lineTo(left[i][0], left[i][1]);
            for (let i = right.length - 1; i >= 0; i--) c.lineTo(right[i][0], right[i][1]);
            c.closePath();
            c.fill();

            c.strokeStyle = isCyan ? '#58ecff' : '#ffcb38';
            c.lineWidth = 1.2 + 0.7 * brk;
            c.globalAlpha = crackAlpha * pulse * (0.65 + 0.35 * brk);
            c.beginPath();
            c.moveTo(spine[0][0], spine[0][1]);
            for (let i = 1; i < spine.length - 1; i++) c.lineTo(spine[i][0], spine[i][1]);
            c.stroke();
          }
          c.restore();
        }

        // Localized horizontal Sakuga wind-speedlines along the blasting beam (100% self-contained!)
        if (ovp > 0.15) {
          const jitter = Math.floor(T / 65);
          const count = brk > 0.2 ? 22 : 12;
          c.save();
          if (dark) c.globalCompositeOperation = 'lighter';
          for (let i = 0; i < count; i++) {
            const seed = Math.sin(i * 19.13 + jitter * 71.7) * 43758.5453;
            const rnd = seed - Math.floor(seed);
            const yOff = ((i / (count - 1)) - 0.5) * (brk > 0.2 ? 128 : 82) + (rnd - 0.5) * 14;
            const len = (42 + rnd * 64) * (0.7 + 0.5 * brk);
            const maxReach = Math.min(w + 78, x1 + 92);
            const minReach = Math.max(-78, x0 - 92);
            const startX = isCyan
              ? Math.min(maxReach - len, x0 + 48 + rnd * (w - 95 + brk * 52))
              : Math.max(minReach + len, x1 - 48 - rnd * (w - 95 + brk * 52));
            const endX = startX + (isCyan ? len : -len);
            const g = c.createLinearGradient(startX, RAIL_CY + yOff, endX, RAIL_CY + yOff);
            const col = i % 3 === 0 ? (isCyan ? '#38e4ff' : '#ffbe2e') : (dark ? '#ffffff' : '#1a2434');
            g.addColorStop(0, 'rgba(0,0,0,0)');
            g.addColorStop(0.5, col);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            c.strokeStyle = g;
            c.globalAlpha = (ovp * 0.32 + brk * 0.34) * (0.4 + 0.6 * rnd);
            c.lineWidth = 1.1 + rnd * 1.8;
            c.beginPath();
            c.moveTo(startX, RAIL_CY + yOff);
            c.lineTo(endX, RAIL_CY + yOff);
            c.stroke();
          }
          c.restore();
        }

        // Rear pass of twin 3D helical plasma ribbons wrapping the winning beam
        if (ovp > 0.08) {
          const rStart = isCyan ? x0 + 6 : x1 - 6;
          const rEnd = isCyan ? (brk > 0.2 ? x1 + 118 * brk : cx) : (brk > 0.2 ? x0 - 118 * brk : cx);
          drawClashHelix(c, rStart, rEnd, T, dark, 'back', {
            phase: 0, speed: 1.35 + brk * 0.65,
            color: isCyan ? '#1472ff' : '#e8194a',
            core: isCyan ? '#d8fbff' : '#fff2a8',
            ampY: 26 + 18 * brk, width: 4.8 + 1.6 * brk,
            alpha: Math.min(0.92, ovp * 0.85 + brk * 0.2), dir: winSide,
          });
          if (brk > 0.1 || ovp > 0.55) {
            drawClashHelix(c, rStart, rEnd, T, dark, 'back', {
              phase: Math.PI, speed: 1.55 + brk * 0.7,
              color: isCyan ? '#38e4ff' : '#ffbe2e',
              core: '#ffffff',
              ampY: 32 + 22 * brk, width: 3.6 + 1.4 * brk,
              alpha: Math.min(0.88, ovp * 0.65 + brk * 0.35), dir: winSide,
            });
          }
        }

        // Floating angular dark stone rocks & energy streaks tearing off the clash zone
        const wantShard = brk > 0.1 ? 1.0 : ovp > 0.1 ? 0.82 * ovp : 0.16;
        const dt = 0.016;
        for (const s of shards) {
          s.alpha += (wantShard - s.alpha) * 0.12;
          if (s.alpha < 0.02) continue;
          s.u += s.spd * (0.55 + ovp * 0.9 + brk * 1.1) * dt;
          if (s.u > 1) { s.u = 0; s.yOff = (Math.random() - 0.5) * (66 + brk * 52); }
          s.rot += s.rv * dt;

          const travel = (110 + brk * 115) * s.u;
          const baseAnchor = brk > 0.2 ? (isCyan ? x1 - 36 : x0 + 36) : cx - winSide * 38;
          const px = baseAnchor + winSide * travel;
          const py = RAIL_CY + s.yOff * (0.65 + 0.55 * s.u) - Math.sin(s.u * Math.PI) * 18;
          const fade = Math.sin(s.u * Math.PI) * s.alpha;
          const sz = s.sz * (0.85 + 0.35 * brk);

          c.save();
          c.translate(px, py);
          c.globalAlpha = fade * 0.92;
          if (s.isStreak) {
            if (dark) c.globalCompositeOperation = 'lighter';
            const len = sz * (3.2 + 2.8 * brk);
            c.fillStyle = isCyan ? '#58ecff' : '#ffcf38';
            c.beginPath();
            c.moveTo(winSide * len, 0);
            c.lineTo(0, sz * 0.36);
            c.lineTo(-winSide * len * 0.45, 0);
            c.lineTo(0, -sz * 0.36);
            c.closePath();
            c.fill();
          } else {
            c.rotate(s.rot);
            c.fillStyle = dark ? '#3c3458' : '#2e263f';
            c.strokeStyle = isCyan ? '#66e4ff' : '#ffcf38';
            c.lineWidth = 1.4;
            c.beginPath();
            c.moveTo(-sz, sz * 0.3);
            c.lineTo(-sz * 0.28, -sz * 0.85);
            c.lineTo(sz * 0.92, -sz * 0.24);
            c.lineTo(sz * 0.44, sz * 0.78);
            c.closePath();
            c.fill();
            c.stroke();
          }
          c.restore();
        }
      });

      // Persistent FRONT layer: front 3D helical ribbons + vertical perspective shockwave rings along the beam!
      fx.addPersistent((c, T, dark) => {
        const w = box.clientWidth;
        const x0 = RAIL_PAD, x1 = w - RAIL_PAD;
        const cx = x0 + (x1 - x0) * (disp / 100);
        const ovp = Math.min(1, Math.max(0, stageBlend));
        const brk = Math.min(1, Math.max(0, stageBlend - 1));
        const isCyan = winSide >= 0;

        if (ovp > 0.08) {
          const rStart = isCyan ? x0 + 6 : x1 - 6;
          const rEnd = isCyan ? (brk > 0.2 ? x1 + 118 * brk : cx) : (brk > 0.2 ? x0 - 118 * brk : cx);
          drawClashHelix(c, rStart, rEnd, T, dark, 'front', {
            phase: 0, speed: 1.35 + brk * 0.65,
            color: isCyan ? '#1472ff' : '#e8194a',
            core: isCyan ? '#d8fbff' : '#fff2a8',
            ampY: 26 + 18 * brk, width: 4.8 + 1.6 * brk,
            alpha: Math.min(0.96, ovp * 0.90 + brk * 0.15), dir: winSide,
          });
          if (brk > 0.1 || ovp > 0.55) {
            drawClashHelix(c, rStart, rEnd, T, dark, 'front', {
              phase: Math.PI, speed: 1.55 + brk * 0.7,
              color: isCyan ? '#38e4ff' : '#ffbe2e',
              core: '#ffffff',
              ampY: 32 + 22 * brk, width: 3.6 + 1.4 * brk,
              alpha: Math.min(0.94, ovp * 0.72 + brk * 0.30), dir: winSide,
            });
          }
        }

        // Draw perspective-tilted vertical shockwave rings racing along the beam (matches Concept A Stage 3!)
        for (let i = beamRings.length - 1; i >= 0; i--) {
          const rg = beamRings[i];
          const u = (T - rg.t0) / rg.dur;
          if (u < 0) continue;
          if (u >= 1) { beamRings.splice(i, 1); continue; }
          const ease = 1 - Math.pow(1 - u, 2.4);
          const rx = rg.rx * (0.55 + ease * 1.15);
          const ry = rg.ry * (0.55 + ease * 1.15);
          const px = rg.x + rg.dir * ease * 68;
          const a = (1 - u) * 0.95;

          c.save();
          if (dark) c.globalCompositeOperation = 'lighter';
          c.globalAlpha = a;
          c.strokeStyle = rg.outer;
          c.lineWidth = 6.5 * (1 - u * 0.65);
          c.beginPath();
          c.ellipse(px, RAIL_CY, rx, ry, 0, 0, Math.PI * 2);
          c.stroke();

          c.strokeStyle = rg.col;
          c.lineWidth = 2.8 * (1 - u * 0.55);
          c.beginPath();
          c.ellipse(px, RAIL_CY, rx, ry, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }
      });

      function placeClash() {
        const w = box.clientWidth, h = box.clientHeight;
        aura.place(-padX, -padY, w + padX * 2, h + padY * 2, {
          cx: padX + w / 2,
          cy: padY + RAIL_CY,
          hw: w / 2 - RAIL_PAD,
          hh: 14,
          r: 14,
        });
      }
      layoutCallbacks.push(placeClash);
      placeClash();
      aura.snap(1);

      function spawnClashBolts(count, mode) {
        const w = box.clientWidth;
        const x0 = RAIL_PAD, x1 = w - RAIL_PAD;
        const cx = x0 + (x1 - x0) * (disp / 100);
        const isCyan = winSide >= 0;
        for (let i = 0; i < count; i++) {
          let bx1, by1, bx2, by2, width = 2.0, dur = 210, jag = 0.28;
          if (mode === 'break') {
            const capX = isCyan ? x1 : x0;
            const kind = Math.random();
            if (kind < 0.45) {
              bx1 = isCyan ? x0 + Math.random() * (w * 0.55) : x1 - Math.random() * (w * 0.55);
              bx2 = capX + winSide * (30 + Math.random() * 115);
              by1 = RAIL_CY + (Math.random() - 0.5) * 44;
              by2 = RAIL_CY + (Math.random() - 0.5) * 96;
              width = 2.8 + Math.random() * 0.9; dur = 250;
            } else {
              const ang = (Math.random() - 0.5) * 2.4 + (isCyan ? 0 : Math.PI);
              const len = 72 + Math.random() * 110;
              bx1 = capX; by1 = RAIL_CY;
              bx2 = capX + Math.cos(ang) * len;
              by2 = RAIL_CY + Math.sin(ang) * len * 0.78;
              width = 2.5; dur = 240; jag = 0.31;
            }
          } else if (mode === 'ovp') {
            bx1 = cx - winSide * (18 + Math.random() * 90);
            bx2 = cx + winSide * (28 + Math.random() * 95);
            by1 = RAIL_CY + (Math.random() - 0.5) * 52;
            by2 = RAIL_CY + (Math.random() - 0.5) * 68;
            width = 2.3; dur = 220;
          } else {
            const sx = 26 + surge * 24;
            const sy = 24 + surge * 18;
            bx1 = cx - sx * (0.4 + Math.random() * 0.7);
            bx2 = cx + sx * (0.4 + Math.random() * 0.7);
            by1 = RAIL_CY + (Math.random() - 0.5) * sy * 1.4;
            by2 = RAIL_CY + (Math.random() - 0.5) * sy * 1.4;
          }
          const goldRoll = (mode === 'break' || mode === 'ovp') && Math.random() < 0.36;
          fx.bolt(bx1, by1, bx2, by2, {
            dur, width, jag,
            midColor: goldRoll ? '#ffe878' : isCyan ? '#78f2ff' : '#ffd86b',
            outerColor: goldRoll ? '#e8194a' : isCyan ? '#1c4eff' : '#d9224a',
            outerColorDark: goldRoll ? '#ff9824' : isCyan ? '#38b6ff' : '#ff6a2b',
          });
        }
      }

      function enterStage(newSt, newSide, quiet = false) {
        clashStage = newSt;
        winSide = newSide;
        const isCyan = winSide >= 0;

        box.classList.toggle('ovp-cyan', clashStage === 1 && isCyan);
        box.classList.toggle('ovp-red',  clashStage === 1 && !isCyan);
        box.classList.toggle('brk-cyan', clashStage === 2 && isCyan);
        box.classList.toggle('brk-red',  clashStage === 2 && !isCyan);

        if (soloKey === 'slider') {
          const xSteps = document.getElementById('x-steps');
          if (xSteps) {
            xSteps.querySelectorAll('span[data-st]').forEach((sp) => {
              sp.classList.toggle('on', Number(sp.dataset.st) === clashStage);
            });
          }
        }

        const w = box.clientWidth;
        const x0 = RAIL_PAD, x1 = w - RAIL_PAD;
        const cx = x0 + (x1 - x0) * (target / 100);

        if (clashStage === 0) {
          setLiveStamp('ギギギッ!', { x: w * 0.5 + 78, y: RAIL_CY - 62, palette: 'cyan', size: 20, tilt: -10, tremble: 1.5 });
          line.textContent = 'Deadlock. Drag right or left to overpower and break the opposing beam.';
          return;
        }

        if (clashStage === 1) {
          setLiveStamp('押せッ!!', {
            x: isCyan ? w * 0.36 : w * 0.64,
            y: RAIL_CY - 66,
            palette: isCyan ? 'cyan' : 'solar',
            size: 25,
            tilt: isCyan ? -10 : 10,
            tremble: 2.0,
          });
          if (!quiet) {
            sound.beamPush();
            shake(stage, 8, 260);
            flashHot(cell, 1100);
            spawnClashBolts(4, 'ovp');
            spawnBeamRing(cx, winSide, {
              rx: 14, ry: 48,
              col: isCyan ? '#78f2ff' : '#ffe478',
              outer: isCyan ? '#1458ff' : '#e8194a',
              dur: 420,
            });
            fx.sparks(cx, RAIL_CY, {
              n: 26, speed: 290, dur: 480, debris: true, size: 4.4,
              colors: isCyan ? ['#38e4ff', '#1c64ff', '#ffffff', '#ffbe2e'] : ['#ffbe2e', '#e8194a', '#ffffff'],
            });
            spawnSfx(box, 'バチバチッ!!', {
              x: Math.max(92, Math.min(w - 92, cx)),
              y: RAIL_CY + 66,
              palette: isCyan ? 'cyan' : 'solar',
              size: 27,
              tilt: isCyan ? -11 : 11,
              dur: 780,
            });
          }
          line.textContent = isCyan
            ? 'OVERPOWERING — Cyan beam surging with helical ribbons & rail fractures!'
            : 'OVERPOWERING — Solar Crimson beam crushing the opposing beam!';
        } else if (clashStage === 2) {
          const capX = isCyan ? x1 : x0;
          setLiveStamp('完全撃破!!', {
            x: isCyan ? w * 0.36 : w * 0.64,
            y: RAIL_CY - 74,
            palette: isCyan ? 'cyan' : 'overdrive',
            size: 28,
            tilt: isCyan ? -10 : 10,
            tremble: 2.7,
          });
          lastAmbientSfx = performance.now() - 450;
          if (!quiet) {
            sound.beamBreak();
            shake(stage, 16, 440);
            rgbRecoil(box);
            flashHot(cell, 1600);
            fx.impactFrame(capX, RAIL_CY, {
              rMax: 185, spikes: 34, dur: 430,
              colors: isCyan ? ['#38e4ff', '#ffbe2e', '#ffffff', '#1c56ff'] : ['#ffbe2e', '#ff244e', '#ffffff', '#38e4ff'],
            });
            // Concentric tilted golden & cyan shockwave rings bursting down the beam!
            spawnBeamRing(capX - winSide * 62, winSide, { rx: 14, ry: 44, col: '#ffe878', outer: '#ff8a18', dur: 520 });
            spawnBeamRing(capX - winSide * 26, winSide, { rx: 18, ry: 60, col: '#78f2ff', outer: '#1462ff', dur: 560 });
            spawnBeamRing(capX + winSide * 2,  winSide, { rx: 20, ry: 68, col: '#ffffff', outer: isCyan ? '#24dcff' : '#e8194a', dur: 600 });
            fx.ring(capX, RAIL_CY, { r0: 20, r1: 172, dur: 480, color: '#ffe478', outerColor: isCyan ? '#1c64ff' : '#e8194a', width: 10 });
            spawnClashBolts(9, 'break');
            fx.sparks(capX, RAIL_CY, {
              n: 52, speed: 370, dur: 660, debris: true, size: 5.2,
              colors: isCyan ? ['#38e4ff', '#ffbe2e', '#ffffff', '#1c56ff'] : ['#ffbe2e', '#ff2450', '#ffffff', '#38e4ff'],
            });
            spawnSfx(box, 'ドォォォン!!', {
              x: isCyan ? w * 0.80 : w * 0.20,
              y: RAIL_CY + 72,
              palette: 'impact',
              size: 36,
              tilt: isCyan ? -11 : 11,
              dur: 1080,
            });
          }
          line.textContent = isCyan
            ? '100% MAX — BEAM BREAK FINISH! Right endcap obliterated!'
            : '0% BREAK — SOLAR BEAM FINISH! Left endcap obliterated!';
          announce(isCyan ? 'Beam Clash 100 percent Beam Break Finish' : 'Beam Clash 0 percent Solar Finish');
        }
      }

      function updateUI(val) {
        const w = box.clientWidth;
        const x0 = RAIL_PAD, x1 = w - RAIL_PAD;
        const cx = x0 + (x1 - x0) * (val / 100);
        if (thumb) thumb.style.left = cx + 'px';

        const clampedBadgeX = Math.max(66, Math.min(w - 72, cx));
        badge.style.left = clampedBadgeX + 'px';
        if (clashStage === 2) {
          badge.textContent = winSide >= 0 ? '100% MAX!' : '0% BREAK!';
        } else {
          badge.textContent = Math.round(val) + '%';
        }
        badge.classList.toggle('red-lead', val < 48);
        const tilt = Math.max(-18, Math.min(18, -10 - vel * 0.42));
        badge.style.transform = `translateX(-50%) skewX(${tilt.toFixed(1)}deg) scale(${(1 + surge * 0.08).toFixed(3)})`;
        return cx;
      }

      function applyValue(next, fromUser = true, quiet = false) {
        const clamped = Math.max(0, Math.min(100, next));
        const delta = clamped - target;
        target = clamped;
        input.value = String(Math.round(clamped));
        vel = vel * 0.42 + delta * 0.85;
        surge = Math.min(1.5, surge + Math.abs(delta) * 0.08 + 0.35);
        if (!quiet) flashHot(cell, 750);

        const w = box.clientWidth;
        const cx = RAIL_PAD + (w - RAIL_PAD * 2) * (target / 100);
        const now = performance.now();

        const dist = Math.abs(target - 50);
        const side = target >= 50 ? 1 : -1;
        const wantSt = dist >= 46 ? 2 : dist >= 18 ? 1 : 0;

        if (wantSt !== clashStage || (wantSt > 0 && side !== winSide)) {
          enterStage(wantSt, side, quiet);
        }

        if (!quiet && fromUser && Math.abs(delta) >= 2 && now - lastSpark > 45) {
          lastSpark = now;
          const pushDir = delta > 0 ? 0 : Math.PI;
          fx.sparks(cx, RAIL_CY, {
            n: 8,
            speed: 205 + Math.abs(delta) * 9,
            dur: 360,
            dir: pushDir + (Math.random() < 0.5 ? -1.15 : 1.15),
            spread: 1.4,
            colors: delta > 0 ? ['#38e4ff', '#1c64ff', '#ffffff'] : ['#ffbe2e', '#ff2450', '#ffffff'],
            gravity: 85,
            size: 3.6,
          });
          if (Math.abs(delta) >= 5 && now - lastSfxPop > 380) {
            lastSfxPop = now;
            sound.beamSweep(target / 100);
          }
        }
      }

      // Dramatic scripted Beam Clash struggle curve (50% Deadlock -> back-and-forth -> 82% Overpower -> 100% Beam Break!)
      function startDemo() {
        demoStart = performance.now();
        clashStage = -1;
        stageBlend = 0;
        crackAlpha = 0;
        applyValue(50, false, true);
        disp = 50;
        enterStage(0, 1, true);
      }

      function evalDemoCurve(elapsedSec) {
        // Keyframes [tSec, value]
        const kf = [
          [0.00, 50],
          [0.45, 46],
          [0.85, 55],
          [1.20, 49],
          [1.55, 63],
          [1.95, 76],
          [2.45, 84],
          [2.95, 79],
          [3.35, 92],
          [3.65, 100],
          [6.30, 100],
        ];
        for (let i = 0; i < kf.length - 1; i++) {
          const [t0, v0] = kf[i];
          const [t1, v1] = kf[i + 1];
          if (elapsedSec <= t1) {
            const u = Math.max(0, Math.min(1, (elapsedSec - t0) / Math.max(0.001, t1 - t0)));
            const ease = u * u * (3 - 2 * u);
            return v0 + (v1 - v0) * ease;
          }
        }
        return 100;
      }

      input.addEventListener('pointerdown', () => { demoStart = -1; dragging = true; surge = Math.max(surge, 0.75); });
      window.addEventListener('pointerup', () => { dragging = false; });
      input.addEventListener('input', () => { demoStart = -1; applyValue(+input.value, true, false); });

      stage.querySelectorAll('.clash-chips .chip[data-cs]').forEach((ch) => {
        ch.addEventListener('click', () => {
          const mode = ch.dataset.cs;
          if (mode === 'demo') startDemo();
          else {
            demoStart = -1;
            applyValue(+mode, true, false);
          }
        });
      });

      const AMBIENT_CLASH_JP = [
        { txt: 'バリバリッ!', pal: 'cyan' },
        { txt: 'ゴゴゴゴ!!', pal: 'solar' },
        { txt: 'バチッ!', pal: 'cyan' },
      ];

      // Start cleanly in Deadlock with subtle trembling ギギギッ!
      enterStage(0, 1, true);

      (function clashTick(now) {
        requestAnimationFrame(clashTick);

        if (demoStart >= 0) {
          const elSec = (now - demoStart) / 1000;
          const v = evalDemoCurve(elSec);
          applyValue(v, false, false);
          if (elSec > 6.35) demoStart = -1;
        }

        disp += (target - disp) * (state.stepped ? 0.36 : 0.24);
        vel *= 0.86;
        const dist = Math.abs(disp - 50);
        const wantBlend = clashStage === 2 ? 2.0 : clashStage === 1 ? Math.min(1.0, (dist - 14) / 26) : 0;
        stageBlend += (wantBlend - stageBlend) * 0.16;

        const baseSurge = clashStage === 2 ? 1.35 : clashStage === 1 ? 0.85 : dragging ? 0.60 : 0.18;
        surge = Math.max(baseSurge, surge * 0.92);

        const cx = updateUI(disp);
        aura.p1 = padX + cx;
        aura.p2 = Math.max(-1, Math.min(1, vel * 0.08 + (disp - 50) / 42));
        aura.p3 = surge;
        aura.level = stageBlend;
        aura.speed = 1.15 + stageBlend * 0.55;

        // Plate 03 · Tapered Calligraphic Elemental Brush Ribbon wrapping the clash rail core!
        const rw = 260, rh = 160;
        clashRibbon.place(cx - rw * 0.5, RAIL_CY - rh * 0.5, rw, rh, {
          cx: rw * 0.5,
          cy: rh * 0.5,
          hw: 66,
          hh: 14,
          r: 14,
        });
        const baseRib = soloKey ? 0.84 : ((clashStage > 0 || dragging) ? 0.88 : 0.58);
        clashRibbon.level = baseRib + Math.min(0.58, stageBlend * 0.28 + surge * 0.18);
        clashRibbon.p1 = Math.min(1, surge * 0.65);
        clashRibbon.p2 = elStyleIdx(state.el);
        clashRibbon.snap(1);

        // Keep Deadlock stamp anchored cleanly right of the 50% badge (zero overlap!)
        if (clashStage === 0 && liveStamp?.el) {
          const w = box.clientWidth;
          liveStamp.el.style.left = Math.min(w - 52, cx + 82) + 'px';
        }

        if (aura.visible) {
          const boltGap = clashStage === 2 ? 115 : clashStage === 1 ? 210 : dragging ? 160 : 760;
          if (now - lastBolt > boltGap + Math.random() * (clashStage === 2 ? 85 : 180)) {
            lastBolt = now;
            if (clashStage === 2) spawnClashBolts(Math.random() < 0.5 ? 3 : 4, 'break');
            else if (clashStage === 1) spawnClashBolts(2, 'ovp');
            else spawnClashBolts(1, 'deadlock');
          }

          // Continuous vertical tilted shockwave rings pulsing along the blasting beam!
          if (clashStage >= 1) {
            const ringGap = clashStage === 2 ? 320 : 680;
            if (now - lastWaveRing > ringGap) {
              lastWaveRing = now;
              const w = box.clientWidth;
              const isCyan = winSide >= 0;
              const x0 = RAIL_PAD, x1 = w - RAIL_PAD;
              const spawnX = clashStage === 2
                ? (isCyan ? x1 - 44 : x0 + 44)
                : (cx - winSide * 34);
              const gold = Math.random() < 0.45;
              spawnBeamRing(spawnX, winSide, {
                rx: clashStage === 2 ? 16 : 11,
                ry: clashStage === 2 ? 56 : 36,
                col: gold ? '#ffe878' : '#78f2ff',
                outer: gold ? '#ff8a18' : '#1462ff',
                dur: clashStage === 2 ? 480 : 420,
              });
            }
          }

          // Ambient Japanese manga bursts during Beam Break Overdrive!
          if (clashStage === 2 && now - lastAmbientSfx > 1250) {
            lastAmbientSfx = now;
            const w = box.clientWidth;
            const pick = AMBIENT_CLASH_JP[ambientIdx++ % AMBIENT_CLASH_JP.length];
            const topSide = ambientIdx % 2 === 0;
            spawnSfx(box, pick.txt, {
              x: winSide >= 0 ? (topSide ? w * 0.24 : w * 0.84) : (topSide ? w * 0.76 : w * 0.16),
              y: topSide ? RAIL_CY - 74 : RAIL_CY + 58,
              palette: pick.pal,
              size: 21,
              tilt: winSide >= 0 ? -12 : 12,
              dur: 740,
            });
          }
        }
      })(performance.now());

      api.slider = {
        get value() { return target; },
        get stage() { return clashStage; },
        demo: startDemo,
        set(v) {
          demoStart = -1;
          applyValue(v, true, false);
        },
      };
    })();
  }

  // <aura-slider value="50" label="Balance">  ·  .value 0–100  ·  change event when the user lets go
  bridge({ root, emit }) {
    const input = this._input = root.querySelector('input[type=range]');
    input.addEventListener('change', () => emit('change', this.value));
    if (this.getAttribute('label')) input.setAttribute('aria-label', this.getAttribute('label'));
    if (this.hasAttribute('value')) this.set(+this.getAttribute('value'));
  }
  get value() { return +this._input.value; }
  set value(v) { this.set(Math.max(0, Math.min(100, +v))); }
}

define('aura-slider', AuraSlider);
