// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-toggle>: generated from the Aura Clash showcase, then edited by hand. See toggle/README.md.
// SunUI: the original's fixed violet accents turned to cobalt (engine/sunui-skin.ts); element palettes keep their own colours.
import { AuraElement, define } from '../runtime';

const markup = `
<div class="stage" id="s-tp">
  <div class="tp-wrap">
    <div class="tp-row">
      <span class="tp-cap">TURBO</span>
      <button class="tp" role="switch" aria-checked="false" aria-label="Turbo flash step">
        <span class="tp-on-txt" aria-hidden="true">ON</span>
        <span class="ghost"></span>
        <span class="k"></span>
      </button>
    </div>
    <div class="tp-chips" aria-label="Jump to flash-step toggle stage">
      <button class="chip" type="button" data-tp="demo">Demo Flash-Step</button>
      <button class="chip" type="button" data-tp="on">Toggle ON</button>
      <button class="chip" type="button" data-tp="off">Toggle OFF</button>
    </div>
  </div>
</div>
<p class="line" id="l-tp">Standby. Flip to flash-step with afterimages and sonic boom.</p>
`;

export class AuraToggle extends AuraElement {
  static key = 'tp';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-tp');
      const cell = stage.closest('.cell');
      const wrap = stage.querySelector('.tp-wrap');
      const row = wrap.querySelector('.tp-row');
      const btn = row.querySelector('.tp');
      const thumb = btn.querySelector('.k');
      const line = document.getElementById('l-tp');

      const aura = makeAura(row, { mode: 'brushRibbon', palette: 'arcane', height: 66, speed: 1.85, z: 6 });
      const fxBack = makeFx(row, { z: 3, bleed: 195 });
      const fxFront = makeFx(row, { z: 9, bleed: 195 });

      let afterimages = [];
      let zSlashes = [];
      let sonicRings = [];
      let shockCrescents = [];
      let boomStars = [];
      let diamondShards = [];
      let impactCubes = [];
      let speedStreaks = [];
      let demoTimers = [];
      let stepTimers = [];
      let isLockedOn = false;
      let lockAlpha = 0;
      let lastOrbBolt = 0;

      // 24 drifting cyan & hot-gold diamond embers rising off the roaring locked-ON plasma aura
      const tpEmbers = [...Array(24)].map((_, i) => ({
        x: (Math.random() - 0.5) * 168,
        y: Math.random(),
        vy: 0.36 + Math.random() * 0.48,
        sway: 6 + Math.random() * 11,
        phase: Math.random() * 6.28,
        sz: 1.8 + Math.random() * 2.5,
        cyan: i % 3 === 0,
        diamond: i % 2 === 0,
      }));

      function setStageHud(st) {
        if (soloKey === 'tp') {
          const xSteps = document.getElementById('x-steps');
          if (xSteps) {
            xSteps.querySelectorAll('span[data-st]').forEach((sp) => {
              sp.classList.toggle('on', Number(sp.dataset.st) === st);
            });
          }
        }
      }

      function placeTpAura() {
        const padX = 56, padTop = 98, padBot = 46;
        const bw = btn.offsetWidth || 148;
        const bh = btn.offsetHeight || 68;
        aura.place(
          btn.offsetLeft - padX,
          btn.offsetTop - padTop,
          bw + padX * 2,
          bh + padTop + padBot,
          {
            cx: padX + bw / 2,
            cy: padTop + bh / 2,
            hw: bw / 2 - 2,
            hh: bh / 2 - 2,
            r: bh / 2,
          }
        );
      }
      layoutCallbacks.push(placeTpAura);
      placeTpAura();

      function trackMetrics() {
        const bx = btn.offsetLeft, by = btn.offsetTop;
        const bw = btn.offsetWidth || 148, bh = btn.offsetHeight || 68;
        const cy = by + bh / 2;
        return {
          bx, by, bw, bh, cy,
          leftX: bx + 35,
          rightX: bx + bw - 35,
          midX: bx + bw / 2,
        };
      }

      // Helper: draw razor-tapered Sakuga cel ribbon polygon along polyline
      function drawTpRibbon(c, pts, maxW, col, coreCol, alpha, dark, inkOutline = true) {
        if (pts.length < 3 || alpha <= 0.02) return;
        const trace = (wMul) => {
          const top = [], bot = [];
          for (let j = 0; j < pts.length; j++) {
            const f = j / (pts.length - 1);
            const taper = Math.pow(Math.sin(f * Math.PI), 0.72) * (0.58 + 0.52 * Math.sin(f * Math.PI * 0.75));
            const hw = maxW * wMul * taper * 0.5;
            const p0 = pts[Math.max(0, j - 1)], p1 = pts[Math.min(pts.length - 1, j + 1)];
            const tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1;
            const nx = -ty / tl, ny = tx / tl;
            top.push([pts[j][0] + nx * hw, pts[j][1] + ny * hw]);
            bot.push([pts[j][0] - nx * hw, pts[j][1] - ny * hw]);
          }
          c.beginPath();
          c.moveTo(top[0][0], top[0][1]);
          for (let j = 1; j < top.length; j++) c.lineTo(top[j][0], top[j][1]);
          for (let j = bot.length - 1; j >= 0; j--) c.lineTo(bot[j][0], bot[j][1]);
          c.closePath();
        };
        if (dark) {
          trace(2.0);
          c.globalAlpha = alpha * 0.24;
          c.fillStyle = col;
          c.fill();
        } else if (inkOutline) {
          trace(1.26);
          c.globalAlpha = alpha * 0.86;
          c.fillStyle = '#101224';
          c.fill();
        }
        trace(1.0);
        c.globalAlpha = alpha * 0.96;
        c.fillStyle = col;
        c.fill();
        if (coreCol) {
          trace(0.38);
          c.globalAlpha = alpha;
          c.fillStyle = coreCol;
          c.fill();
        }
      }

      // Helper: 2 sleek orbiting 3D Sakuga plasma ribbons swirling seamlessly around the locked-ON switch!
      function drawOverdriveOrbit(c, m, T, dark, pass) {
        // Replaced cleanly by Upgrade 03 live WebGL2 tapered calligraphic brushRibbon (aura mode 8)
        return;
        if (lockAlpha <= 0.02) return;
        const t = T * 0.001;
        const ribbons = [
          { off: 0.0,     rx: 112, ry: 54, w: 8.8, col: '#18d8ff', core: '#f2ffff', tilt: -0.09, dir:  1, span: 2.45, ink: true  },
          { off: Math.PI, rx: 106, ry: 50, w: 7.6, col: '#4892ff', core: '#e4efff', tilt:  0.11, dir: -1, span: 2.30, ink: true  },
        ];
        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        for (const rb of ribbons) {
          const cosT = Math.cos(rb.tilt), sinT = Math.sin(rb.tilt);
          const a0 = rb.off + t * 2.8 * rb.dir;
          const midA = a0 + rb.span * 0.5 * rb.dir;
          // Render each entire sweeping crescent unbroken in front or back pass (zero mid-arc split pinch!)
          const isFront = Math.sin(midA) >= 0.0;
          if ((pass === 'front') !== isFront) continue;
          const steps = 28;
          const pts = [];
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const ang = a0 + u * rb.span * rb.dir;
            const lx = Math.cos(ang) * rb.rx;
            const ly = Math.sin(ang) * rb.ry;
            pts.push([m.midX + lx * cosT - ly * sinT, m.cy + lx * sinT + ly * cosT]);
          }
          drawTpRibbon(c, pts, rb.w, rb.col, rb.core, lockAlpha * 0.90, dark, rb.ink);
        }
        c.restore();
      }

      // Persistent BACK layer: 5-ghost flash-step afterimages, kinetic speed smear, tapered speed blades, rear overdrive orbit!
      fxBack.addPersistent((c, T, dark) => {
        const m = trackMetrics();
        lockAlpha += ((isLockedOn ? 1 : 0) - lockAlpha) * 0.12;

        // 1. Staggered 5-layer translucent cyan, violet & crimson-magenta flash-step ghost silhouettes
        for (let i = afterimages.length - 1; i >= 0; i--) {
          const g = afterimages[i];
          const u = (T - g.t0) / g.dur;
          if (u < 0) continue;
          if (u >= 1) { afterimages.splice(i, 1); continue; }
          const ease = 1 - Math.pow(1 - u, 2.2);
          const alpha = (1 - Math.pow(u, 1.45)) * g.maxA;
          const px = g.x + g.driftX * ease;
          const stretchX = 1.12 + (1 - u) * 0.22;
          const stretchY = 0.94 - (1 - u) * 0.08;
          c.save();
          c.translate(px, g.y);
          c.scale(stretchX, stretchY);
          if (dark) c.globalCompositeOperation = 'lighter';
          c.globalAlpha = alpha;
          c.fillStyle = g.fill;
          c.strokeStyle = g.stroke;
          c.lineWidth = 2.6;
          c.beginPath();
          c.arc(0, 0, g.r, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.restore();
        }

        // 2. 14 bold tapered calligraphy horizontal flash-step speed blades!
        for (let i = speedStreaks.length - 1; i >= 0; i--) {
          const s = speedStreaks[i];
          const u = (T - s.t0) / s.dur;
          if (u < 0) continue;
          if (u >= 1) { speedStreaks.splice(i, 1); continue; }
          const fade = Math.sin(u * Math.PI);
          const shift = s.dir * u * 54;
          c.save();
          if (dark) c.globalCompositeOperation = 'lighter';
          c.globalAlpha = fade * (dark ? 0.90 : 0.92);
          c.fillStyle = dark ? s.colDark : s.colLight;
          const x0 = s.x0 + shift, x1 = s.x1 + shift;
          const hw = s.w * 0.5 * (1 - u * 0.35);
          c.beginPath();
          c.moveTo(x0, s.y);
          c.lineTo(x0 + (x1 - x0) * 0.64, s.y - hw);
          c.lineTo(x1, s.y);
          c.lineTo(x0 + (x1 - x0) * 0.64, s.y + hw);
          c.closePath();
          c.fill();
          c.restore();
        }

        // 3. Rear pass of 3D orbiting Overdrive Lock plasma ribbons
        drawOverdriveOrbit(c, m, T, dark, 'back');
      });

      // Persistent FRONT layer: double flash-step Z-cleave, 3 tilted 3D Mach sonic rings, sweeping plasma shock-crescents, 16-ray sunburst, diamond shards, debris cubes, front overdrive orbit & lightning!
      fxFront.addPersistent((c, T, dark) => {
        const dt = 0.016;
        const tSec = T * 0.001;
        const m = trackMetrics();

        // 1. Massive razor-tapered diagonal flash-step Z-lightning cleave across the track (Concept E Stage 01!)
        for (let i = zSlashes.length - 1; i >= 0; i--) {
          const z = zSlashes[i];
          const u = (T - z.t0) / z.dur;
          if (u < 0) continue;
          if (u >= 1) { zSlashes.splice(i, 1); continue; }
          const alpha = u < 0.12 ? (u / 0.12) : 1 - Math.pow((u - 0.12) / 0.88, 1.45);
          const pts = z.pts;
          const drawPoly = (wMul, fill, a) => {
            const top = [], bot = [];
            for (let j = 0; j < pts.length; j++) {
              const f = j / (pts.length - 1);
              const taper = Math.pow(Math.sin(f * Math.PI), 0.52);
              const hw = z.w * wMul * taper * 0.5;
              const p0 = pts[Math.max(0, j - 1)], p1 = pts[Math.min(pts.length - 1, j + 1)];
              const tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1;
              const nx = -ty / tl, ny = tx / tl;
              top.push([pts[j][0] + nx * hw, pts[j][1] + ny * hw]);
              bot.push([pts[j][0] - nx * hw, pts[j][1] - ny * hw]);
            }
            c.beginPath();
            c.moveTo(top[0][0], top[0][1]);
            for (let j = 1; j < top.length; j++) c.lineTo(top[j][0], top[j][1]);
            for (let j = bot.length - 1; j >= 0; j--) c.lineTo(bot[j][0], bot[j][1]);
            c.closePath();
            c.globalAlpha = alpha * a;
            c.fillStyle = fill;
            c.fill();
          };
          c.save();
          if (dark) c.globalCompositeOperation = 'lighter';
          if (dark) drawPoly(2.1, z.midCol, 0.25);
          else drawPoly(1.36, '#101222', 0.92);
          drawPoly(1.16, z.rimCol, 0.94);
          drawPoly(0.84, z.midCol, 0.98);
          drawPoly(0.36, '#ffffff', 1.0);
          c.restore();
        }

        // 2. Three staggered tilted 3D Mach Cone Sonic Boom shockwave rings (Concept E Stage 02!)
        for (let i = sonicRings.length - 1; i >= 0; i--) {
          const rg = sonicRings[i];
          const u = (T - rg.t0) / rg.dur;
          if (u < 0) continue;
          if (u >= 1) { sonicRings.splice(i, 1); continue; }
          const ease = 1 - Math.pow(1 - u, 2.7);
          const alpha = 1 - Math.pow(u, 1.5);
          const rx = Math.max(1, rg.rx0 + (rg.rx1 - rg.rx0) * ease);
          const ry = Math.max(1, rg.ry0 + (rg.ry1 - rg.ry0) * ease);
          const px = rg.x + rg.shiftX * ease;
          c.save();
          c.translate(px, rg.y);
          c.rotate(rg.tilt);
          if (dark) c.globalCompositeOperation = 'lighter';

          if (!dark) {
            c.globalAlpha = alpha * 0.72;
            c.strokeStyle = '#111c24';
            c.lineWidth = (rg.w + 7.5) * (1 - u * 0.42);
            c.beginPath(); c.ellipse(0, 0, rx + 4, ry + 6, 0, 0, Math.PI * 2); c.stroke();
          }
          c.globalAlpha = alpha * 0.80;
          c.strokeStyle = rg.outerCol;
          c.lineWidth = (rg.w + 4.5) * (1 - u * 0.42);
          c.beginPath(); c.ellipse(0, 0, rx + 4, ry + 6, 0, 0, Math.PI * 2); c.stroke();

          c.globalAlpha = alpha * 0.96;
          c.strokeStyle = rg.midCol;
          c.lineWidth = rg.w * (1 - u * 0.42);
          c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.stroke();

          c.globalAlpha = alpha;
          c.strokeStyle = '#ffffff';
          c.lineWidth = 2.2;
          c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.stroke();
          c.restore();
        }

        // 3. Sweeping tapered Sakuga plasma shock-crescents whipping dramatically around the Mach impact!
        for (let i = shockCrescents.length - 1; i >= 0; i--) {
          const sc = shockCrescents[i];
          const u = (T - sc.t0) / sc.dur;
          if (u < 0) continue;
          if (u >= 1) { shockCrescents.splice(i, 1); continue; }
          const ease = 1 - Math.pow(1 - u, 2.5);
          const alpha = (1 - Math.pow(u, 1.65));
          const rx = sc.rx0 + (sc.rx1 - sc.rx0) * ease;
          const ry = sc.ry0 + (sc.ry1 - sc.ry0) * ease;
          const a0 = sc.a0 + sc.dir * u * 1.45;
          const pts = [];
          for (let s = 0; s <= 18; s++) {
            const ang = a0 + (s / 18) * sc.span * sc.dir;
            pts.push([sc.x + Math.cos(ang) * rx, sc.y + Math.sin(ang) * ry]);
          }
          c.save();
          if (dark) c.globalCompositeOperation = 'lighter';
          drawTpRibbon(c, pts, sc.w * (1 - u * 0.35), sc.col, sc.core, alpha, dark, true);
          c.restore();
        }

        // 4. Blinding 16-ray golden-white Mach Impact Starburst right at the landing thumb!
        for (let i = boomStars.length - 1; i >= 0; i--) {
          const bs = boomStars[i];
          const u = (T - bs.t0) / bs.dur;
          if (u < 0) continue;
          if (u >= 1) { boomStars.splice(i, 1); continue; }
          const pop = u < 0.12 ? (u / 0.12) : 1 - Math.pow((u - 0.12) / 0.88, 1.42);
          const sc = 0.6 + 0.72 * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5);
          c.save();
          c.translate(bs.x, bs.y);
          c.rotate(u * 0.18);
          if (dark) c.globalCompositeOperation = 'lighter';

          // Outer razor crimson-gold 16-ray anime impact star
          c.beginPath();
          for (let k = 0; k < 32; k++) {
            const a = (k / 32) * Math.PI * 2 + bs.rot;
            const isTip = k % 2 === 0;
            const major = k % 4 === 0;
            const rad = (isTip ? (major ? 96 : 64) : 22) * sc;
            const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
            if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
          }
          c.closePath();
          c.globalAlpha = pop * 0.94;
          c.fillStyle = '#ffcf38';
          c.fill();
          if (!dark) {
            c.strokeStyle = '#101824';
            c.lineWidth = 1.6;
            c.stroke();
          }

          // Incandescent white-cyan inner flare orb
          const g = c.createRadialGradient(0, 0, 5, 0, 0, 52 * sc);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.54, '#fff8cc');
          g.addColorStop(0.82, 'rgba(56, 232, 255, 0.45)');
          g.addColorStop(1, 'rgba(255, 208, 56, 0)');
          c.globalAlpha = pop;
          c.fillStyle = g;
          c.beginPath(); c.arc(0, 0, 52 * sc, 0, Math.PI * 2); c.fill();
          c.restore();
        }

        // 5. Flying angular cyan & gold diamond shards blasting out of the sonic boom!
        for (let i = diamondShards.length - 1; i >= 0; i--) {
          const ds = diamondShards[i];
          const u = (T - ds.t0) / ds.dur;
          if (u >= 1) { diamondShards.splice(i, 1); continue; }
          const ease = 1 - Math.pow(1 - u, 2.5);
          const px = ds.x + Math.cos(ds.a) * ds.dist * ease;
          const py = ds.y + Math.sin(ds.a) * ds.dist * ease;
          const alpha = 1 - Math.pow(u, 2.0);
          const s = ds.sz * (1 - u * 0.25);
          c.save();
          c.translate(px, py);
          c.rotate(ds.a);
          c.globalAlpha = alpha;
          c.fillStyle = ds.col;
          c.strokeStyle = dark ? '#ffffff' : '#101222';
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(s * 1.55, 0); c.lineTo(0, -s * 0.56); c.lineTo(-s * 1.15, 0); c.lineTo(0, s * 0.56);
          c.closePath();
          c.fill();
          c.stroke();
          c.restore();
        }

        // 6. Flying 3D cobalt-gold debris cubes!
        for (let i = impactCubes.length - 1; i >= 0; i--) {
          const cb = impactCubes[i];
          const u = (T - cb.t0) / cb.dur;
          if (u >= 1) { impactCubes.splice(i, 1); continue; }
          const ease = 1 - Math.pow(1 - u, 2.9);
          const px = cb.x + Math.cos(cb.a) * cb.dist * ease;
          const py = cb.y + Math.sin(cb.a) * cb.dist * ease - Math.sin(u * Math.PI) * 14;
          const alpha = 1 - Math.pow(u, 2.1);
          const s = cb.sz * (1 - u * 0.22);
          c.save();
          c.translate(px, py);
          c.rotate(cb.rot0 + cb.rv * u);
          c.globalAlpha = alpha;
          c.fillStyle = cb.isBlue ? '#4ab4ff' : '#2c2544';
          c.strokeStyle = dark ? '#dffbff' : '#101222';
          c.lineWidth = 1.6;
          c.fillRect(-s / 2, -s / 2, s, s);
          c.strokeRect(-s / 2, -s / 2, s, s);
          c.fillStyle = cb.isBlue ? '#e4fbff' : '#ffcf38';
          c.fillRect(-s / 2 + 1, -s / 2 + 1, s * 0.45, s * 0.36);
          c.restore();
        }

        // 7. Front pass of 3D orbiting Overdrive Lock plasma ribbons + crackling arc lightning + rising diamond embers!
        drawOverdriveOrbit(c, m, T, dark, 'front');

        if (isLockedOn) {
          for (const em of tpEmbers) {
            em.y = (em.y + em.vy * dt) % 1;
            const fade = Math.sin(em.y * Math.PI) * 0.94;
            const px = m.midX + em.x + Math.sin(tSec * 4.5 + em.phase) * em.sway;
            const py = m.by + 16 - em.y * 108;
            const r = em.sz * (1 - em.y * 0.42);
            c.save();
            if (dark) c.globalCompositeOperation = 'lighter';
            c.globalAlpha = fade;
            c.fillStyle = em.cyan ? '#58ecff' : '#ffcf38';
            c.beginPath();
            if (em.diamond) {
              c.moveTo(px, py - r * 1.45); c.lineTo(px + r, py); c.lineTo(px, py + r * 1.45); c.lineTo(px - r, py);
              c.closePath();
            } else {
              c.arc(px, py, r, 0, Math.PI * 2);
            }
            c.fill();
            c.restore();
          }
          if (fxFront.visible && T - lastOrbBolt > 340) {
            lastOrbBolt = T;
            const topEdge = Math.random() < 0.55;
            const y0 = topEdge ? m.by + 2 : m.by + m.bh - 2;
            const y1 = topEdge ? m.by - 22 : m.by + m.bh + 18;
            const x0 = m.bx + 14 + Math.random() * (m.bw - 28);
            const x1 = m.bx + 14 + Math.random() * (m.bw - 28);
            fxFront.bolt(x0, y0, x1, y1, {
              dur: 210, width: 1.9, jag: 0.32,
              midColor: '#c4f8ff', outerColor: '#3a9aff', outerColorDark: '#38ecff',
            });
          }
        }
      });

      function clearStepTimers() {
        stepTimers.forEach((id) => clearTimeout(id));
        stepTimers = [];
      }

      function clearDemoTimers() {
        demoTimers.forEach((id) => clearTimeout(id));
        demoTimers = [];
      }

      function toggle(next, { cinematic = false } = {}) {
        const on = typeof next === 'boolean' ? next : btn.getAttribute('aria-checked') !== 'true';
        const wasOn = btn.getAttribute('aria-checked') === 'true';
        if (on === wasOn) return;

        clearStepTimers();
        placeTpAura();
        flashHot(cell, 1300);
        const m = trackMetrics();
        const fromX = wasOn ? m.rightX : m.leftX;
        const toX = on ? m.rightX : m.leftX;
        const now = performance.now();

        if (on) {
          // === STAGE 1: 01 FLASH-STEP AFTERIMAGE (5-layer ghost trail + massive Z-cleave + 3 bolts + 14 speed blades!) ===
          setStageHud(1);
          isLockedOn = false;
          aura.on = false;
          sound.toggleFlashStep();

          // 5 staggered overlapping cyan, electric-violet & crimson-magenta flash-step ghost silhouettes!
          afterimages.push(
            { t0: now,      dur: 620, x: fromX - 76, y: m.cy, r: 24, driftX: -14, fill: 'rgba(56, 232, 255, 0.24)', stroke: 'rgba(36, 216, 255, 0.72)', maxA: 0.86 },
            { t0: now + 14, dur: 600, x: fromX - 56, y: m.cy, r: 25, driftX: -10, fill: 'rgba(68, 151, 255, 0.32)', stroke: 'rgba(96, 154, 255, 0.84)', maxA: 0.90 },
            { t0: now + 28, dur: 580, x: fromX - 36, y: m.cy, r: 26, driftX: -6,  fill: 'rgba(232, 25, 86, 0.40)',  stroke: 'rgba(255, 58, 110, 0.90)', maxA: 0.95 },
            { t0: now + 42, dur: 550, x: fromX - 18, y: m.cy, r: 26, driftX: -2,  fill: 'rgba(56, 232, 255, 0.46)', stroke: 'rgba(140, 246, 255, 0.95)', maxA: 0.96 },
            { t0: now + 56, dur: 510, x: fromX - 2,  y: m.cy, r: 26, driftX: 8,   fill: 'rgba(255, 255, 255, 0.52)', stroke: 'rgba(255, 255, 255, 0.95)', maxA: 0.98 },
          );

          // Massive diagonal Z-lightning flash-step cleave + secondary razor counter-streak!
          zSlashes.push(
            {
              t0: now,
              dur: 520,
              w: 14.5,
              rimCol: '#e8195a',
              midCol: '#18d8ff',
              pts: [
                [m.bx - 48, m.by + m.bh + 56],
                [m.midX - 8, m.cy + 14],
                [m.midX - 28, m.cy - 2],
                [m.midX + 24, m.cy - 6],
                [m.midX + 4, m.cy - 22],
                [m.bx + m.bw + 54, m.by - 52],
              ],
            },
            {
              t0: now + 28,
              dur: 460,
              w: 7.5,
              rimCol: '#4da0ff',
              midCol: '#ffcf38',
              pts: [
                [m.bx - 64, m.cy + 18],
                [m.midX - 22, m.cy + 6],
                [m.midX + 12, m.cy - 12],
                [m.bx + m.bw + 66, m.cy - 24],
              ],
            },
          );

          // 3 jagged electric stepped-leader lightning arcs tearing across the track!
          fxFront.bolt(m.bx - 48, m.cy + 12, m.bx + m.bw + 38, m.cy - 14, { dur: 290, width: 2.6, jag: 0.28, midColor: '#d0faff', outerColor: '#18c8ff', outerColorDark: '#38ecff' });
          fxFront.bolt(m.bx - 30, m.cy - 24, m.bx + m.bw + 24, m.cy + 20, { dur: 270, width: 2.2, jag: 0.30, midColor: '#ffe0f0', outerColor: '#e8195a', outerColorDark: '#ff3a6e' });
          fxFront.bolt(m.bx - 16, m.by + m.bh + 18, m.bx + m.bw + 44, m.by - 20, { dur: 250, width: 2.0, jag: 0.28, midColor: '#d8eaff', outerColor: '#3a9aff', outerColorDark: '#5586f7' });

          // 14 tapered calligraphy horizontal flash-step speed blades whipping past the pill!
          for (let k = 0; k < 14; k++) {
            const sy = m.by - 24 + (k / 13) * (m.bh + 48);
            const len = 130 + (k % 4) * 46;
            speedStreaks.push({
              t0: now + k * 10,
              dur: 380,
              x0: m.bx - 96 + (k % 3) * 24,
              x1: m.bx - 96 + (k % 3) * 24 + len,
              y: sy,
              w: k % 3 === 0 ? 5.2 : (k % 2 === 0 ? 3.4 : 2.2),
              dir: 1,
              colLight: k % 4 === 0 ? '#18c8ff' : (k % 5 === 0 ? '#e8194a' : '#101a24'),
              colDark: k % 3 === 0 ? '#58ecff' : (k % 3 === 1 ? '#ff3a6e' : '#ffcf38'),
            });
          }

          spawnSfx(row, 'シュッ!', { x: m.bx + 8,  y: m.by - 58, palette: 'cyan', size: 28, tilt: -10, dur: 780 });
          spawnSfx(row, '瞬歩!',   { x: m.bx + m.bw + 10, y: m.by - 44, palette: 'cyan', size: 29, tilt: -7, dur: 800 });

          btn.setAttribute('aria-checked', 'true');
          btn.classList.add('dashing');
          row.classList.add('on', 'dashing');
          thumb.getAnimations().forEach((a) => a.cancel());

          const boomDelay = cinematic ? 740 : 125;
          if (cinematic) {
            thumb.animate([
              { transform: 'translateX(-77px) scaleX(0.80) scaleY(1.22)', offset: 0 },
              { transform: 'translateX(-68px) scaleX(1.48) scaleY(0.72)', offset: 0.72 },
              { transform: 'translateX(0px) scaleX(1.30) scaleY(0.80)', offset: 0.92 },
              { transform: 'translateX(0px) scale(1)', offset: 1 },
            ], { duration: boomDelay + 90, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' });
          } else {
            thumb.animate([
              { transform: 'translateX(-77px) scaleX(1.48) scaleY(0.72)' },
              { transform: 'translateX(5px) scaleX(1.24) scaleY(0.82)', offset: 0.72 },
              { transform: 'translateX(0px) scale(1)' },
            ], { duration: 190, easing: 'cubic-bezier(0.18, 0.95, 0.25, 1)' });
          }

          // === STAGE 2: 02 MACH SONIC BOOM IMPACT (recoil lunge + 3 Mach cone rings + Sakuga shock crescents + 16-ray sunburst + 6 lightning bolts + debris cubes!) ===
          stepTimers.push(setTimeout(() => {
            setStageHud(2);
            btn.classList.remove('dashing');
            row.classList.remove('dashing');
            sound.toggleBoom();
            shake(row, 10.5, 340);

            // Physical Mach-impact recoil lunge on the whole pill switch!
            btn.animate([
              { transform: 'translateX(0px) scaleX(1) scaleY(1)' },
              { transform: 'translateX(12px) scaleX(1.07) scaleY(0.93)', offset: 0.18 },
              { transform: 'translateX(-4px) scaleX(0.98) scaleY(1.02)', offset: 0.54 },
              { transform: 'translateX(0px) scale(1)' },
            ], { duration: 310, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });

            const tB = performance.now();
            // 3 staggered tilted 3D Mach Cone Sonic Boom rings!
            sonicRings.push(
              { t0: tB,       dur: 680, x: toX - 30, y: m.cy, shiftX: -14, rx0: 16, rx1: 48, ry0: 32, ry1: 118, w: 9.5, tilt: -0.11, midCol: '#24dcff', outerCol: '#ffcf38' },
              { t0: tB + 45,  dur: 620, x: toX - 10, y: m.cy, shiftX: -6,  rx0: 12, rx1: 36, ry0: 26, ry1: 92,  w: 6.5, tilt: -0.09, midCol: '#58f0ff', outerCol: '#e8195a' },
              { t0: tB + 95,  dur: 560, x: toX + 8,  y: m.cy, shiftX: 4,   rx0: 10, rx1: 28, ry0: 20, ry1: 68,  w: 4.5, tilt: -0.06, midCol: '#ffdf6b', outerCol: '#38ecff' },
            );

            // 2 massive sweeping tapered Sakuga plasma shock-crescents whipping around the impact!
            shockCrescents.push(
              { t0: tB,      dur: 560, x: toX - 6, y: m.cy, rx0: 46, rx1: 126, ry0: 42, ry1: 106, a0: -2.15, span: 2.35, dir:  1, w: 12.5, col: '#18d8ff', core: '#f2ffff' },
              { t0: tB + 28, dur: 540, x: toX - 6, y: m.cy, rx0: 42, rx1: 118, ry0: 38, ry1: 98,  a0:  1.05, span: 2.25, dir: -1, w: 11.0, col: '#e8195a', core: '#fff2a8' },
            );

            boomStars.push({ t0: tB, dur: 560, x: toX, y: m.cy, rot: 0.12 });

            // 6 jagged radial electric-gold & cyan impact lightning bolts firing cleanly into open space!
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * Math.PI * 2 + 0.25;
              const dist = 82 + Math.random() * 44;
              const gold = k % 2 === 0;
              fxFront.bolt(toX, m.cy, toX + Math.cos(a) * dist, m.cy + Math.sin(a) * dist * 0.85, {
                dur: 280, width: 2.4, jag: 0.28,
                midColor: gold ? '#fff4b0' : '#80f4ff',
                outerColor: gold ? '#e8194a' : '#2458ff',
                outerColorDark: gold ? '#ffae24' : '#38ecff',
              });
            }

            // 24 flying diamond shards + 8 cobalt-gold 3D debris cubes!
            for (let k = 0; k < 24; k++) {
              const a = (k / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
              diamondShards.push({
                t0: tB,
                dur: 560 + Math.random() * 180,
                x: toX,
                y: m.cy,
                a,
                dist: 56 + Math.random() * 88,
                sz: 4.5 + Math.random() * 5.2,
                col: k % 4 === 0 ? '#ffcf38' : (k % 5 === 0 ? '#ff3a6e' : '#48ecff'),
              });
            }
            for (let k = 0; k < 8; k++) {
              const a = -1.2 + (k / 7) * 2.4 + (Math.random() - 0.5) * 0.25;
              impactCubes.push({
                t0: tB,
                dur: 640 + Math.random() * 180,
                x: toX,
                y: m.cy,
                a,
                dist: 66 + Math.random() * 76,
                sz: 7.5 + Math.random() * 5.5,
                rot0: Math.random() * 6.28,
                rv: (Math.random() - 0.5) * 9,
                isBlue: k % 2 === 0,
              });
            }

            fxFront.sparks(toX, m.cy, { n: 32, speed: 290, dur: 520, colors: ['#38ecff', '#ffcf38', '#ff3a6e', '#ffffff'], size: 4.0 });
            spawnSfx(row, 'ドンッ!!', { x: toX + 26, y: m.by - 58, palette: 'solar', size: 34, tilt: -8, dur: 940 });
            line.textContent = '02 MACH SONIC BOOM! Triple shock-cone + plasma crescents on impact!';
          }, boomDelay));

          // === STAGE 3: 03 OVERDRIVE LOCKED ON (roaring WebGL2 cyan-violet cel flames + orbiting 3D ribbons + lightning!) ===
          stepTimers.push(setTimeout(() => {
            setStageHud(3);
            isLockedOn = true;
            placeTpAura();
            aura.on = true;
            spawnSfx(row, 'メラメラッ!!', { x: m.midX + 6, y: m.by - 94, palette: 'arcane', size: 28, tilt: -5, dur: 1320 });
            line.textContent = '03 OVERDRIVE LOCKED ON — roaring cyan-violet plasma flames & orbiting ribbons.';
          }, boomDelay + (cinematic ? 980 : 320)));

          announce('Turbo flash step enabled');
        } else {
          // Crisp reverse Flash-Step OFF sheath!
          isLockedOn = false;
          aura.on = false;
          setStageHud(0);
          btn.setAttribute('aria-checked', 'false');
          btn.classList.remove('dashing');
          row.classList.remove('on', 'dashing');
          sound.toggleOff();

          afterimages.push(
            { t0: now,      dur: 460, x: fromX + 36, y: m.cy, r: 24, driftX: 12, fill: 'rgba(68, 155, 255, 0.30)', stroke: 'rgba(96, 154, 255, 0.78)', maxA: 0.85 },
            { t0: now + 18, dur: 430, x: fromX + 16, y: m.cy, r: 25, driftX: 6,  fill: 'rgba(56, 232, 255, 0.38)', stroke: 'rgba(88, 240, 255, 0.86)', maxA: 0.90 },
            { t0: now + 36, dur: 390, x: fromX - 2,  y: m.cy, r: 25, driftX: 0,  fill: 'rgba(255, 255, 255, 0.42)', stroke: 'rgba(180, 246, 255, 0.92)', maxA: 0.92 },
          );
          shockCrescents.push(
            { t0: now, dur: 420, x: toX + 8, y: m.cy, rx0: 36, rx1: 88, ry0: 32, ry1: 72, a0: 1.4, span: 2.1, dir: 1, w: 8.5, col: '#38ecff', core: '#ffffff' },
          );
          fxFront.bolt(fromX + 12, m.cy, toX - 10, m.cy, { dur: 210, width: 2.4, jag: 0.25, midColor: '#b8f4ff', outerColor: '#2660ff', outerColorDark: '#38ecff' });
          fxFront.ring(toX, m.cy, { r0: 8, r1: 48, dur: 300, color: '#58ecff', outerColor: '#38a8ff', width: 5.5 });
          spawnSfx(row, 'シュンッ!', { x: toX - 20, y: m.by - 48, palette: 'cyan', size: 24, tilt: 9, dur: 660 });
          line.textContent = 'Vanished back to standby stance.';
          announce('Turbo flash step disabled');
        }
      }

      function resetTp() {
        clearDemoTimers();
        clearStepTimers();
        isLockedOn = false;
        lockAlpha = 0;
        aura.snap(0);
        afterimages = [];
        zSlashes = [];
        sonicRings = [];
        shockCrescents = [];
        boomStars = [];
        diamondShards = [];
        impactCubes = [];
        speedStreaks = [];
        btn.setAttribute('aria-checked', 'false');
        btn.classList.remove('dashing');
        row.classList.remove('on', 'dashing');
        thumb.getAnimations().forEach((a) => a.cancel());
        btn.getAnimations().forEach((a) => a.cancel());
        setStageHud(0);
        line.textContent = 'Standby. Flip to flash-step with afterimages and sonic boom.';
      }

      function startDemo() {
        resetTp();
        demoTimers.push(setTimeout(() => toggle(true, { cinematic: true }), 550));
        demoTimers.push(setTimeout(() => toggle(false), 4650));
      }

      btn.addEventListener('click', () => { clearDemoTimers(); toggle(); });
      stage.querySelectorAll('.tp-chips .chip[data-tp]').forEach((ch) => {
        ch.addEventListener('click', () => {
          const m = ch.dataset.tp;
          if (m === 'demo') startDemo();
          else if (m === 'on') { clearDemoTimers(); toggle(true); }
          else if (m === 'off') { clearDemoTimers(); toggle(false); }
        });
      });

      api.tp = {
        set: (v, opts) => toggle(!!v, opts),
        demo: startDemo,
        reset: resetTp,
      };
    })();
  }

  // <aura-toggle label="Turbo" checked>  ·  .checked  ·  change event
  bridge({ root, emit }) {
    const sw = this._sw = root.querySelector('.tp');
    const label = this.getAttribute('label');
    if (label) { root.querySelector('.tp-cap').textContent = label; sw.setAttribute('aria-label', label); }
    new MutationObserver(() => emit('change', this.checked)).observe(sw, { attributes: true, attributeFilter: ['aria-checked'] });
    if (this.hasAttribute('checked')) this.set(true);
  }
  get checked() { return this._sw.getAttribute('aria-checked') === 'true'; }
  set checked(v) { if (!!v !== this.checked) this.set(!!v); }
}

define('aura-toggle', AuraToggle);
