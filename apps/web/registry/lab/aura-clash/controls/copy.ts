// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-copy>: generated from the Aura Clash showcase, then edited by hand. See copy/README.md.
// SunUI: the original's fixed violet accents turned to cobalt (engine/sunui-skin.ts); element palettes keep their own colours.
import { AuraElement, define } from '../runtime';
import { ThunderCopyGL } from '../engine/thunder-gl';

const markup = `
<div class="stage" id="s-copy">
  <div class="copy-wrap">
    <div class="copy-stage">
      <div class="copy-bar" data-text="gh repo clone finktheartist/aura-clash-ui">
        <code class="copy-code"><span class="cc-cmd">gh</span> <span class="cc-pkg">repo</span> <span class="cc-arg">clone finktheartist/aura-clash-ui</span></code>
        <button class="copy-btn" type="button" aria-label="Copy gh repo clone finktheartist/aura-clash-ui">
          <span class="cb-chk" aria-hidden="true">✓</span>
          <span class="cb-lbl">COPY</span>
        </button>
      </div>
      <svg class="copy-cursor" viewBox="0 0 28 28" aria-hidden="true">
        <path d="M5 3 L5 21 L10.2 16.2 L14 24 L16.8 22.6 L13.1 15 L19.8 15 Z" fill="#ffffff" stroke="#0d1a28" stroke-width="2" stroke-linejoin="round"/>
      </svg>
    </div>
    <div class="copy-chips" aria-label="Jump to thunderclap copy bar stage">
      <button class="chip" type="button" data-cp="demo">Replay Flash</button>
      <button class="chip" type="button" data-cp="stance">01 Stance</button>
      <button class="chip" type="button" data-cp="cleave">02 Flash-Cleave</button>
      <button class="chip" type="button" data-cp="copied">03 Copied</button>
      <button class="chip" type="button" data-cp="reset">Reset</button>
    </div>
  </div>
</div>
<p class="line" id="l-copy">Hover COPY to enter Thunderclap Stance, then click to cleave and copy it!</p>
`;

export class AuraCopy extends AuraElement {
  static key = 'copy';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-copy');
      if (!stage) return;
      const cell = stage.closest('.cell');
      const wrap = stage.querySelector('.copy-wrap');
      const stageBox = wrap.querySelector('.copy-stage');
      const bar = stageBox.querySelector('.copy-bar');
      const btn = stageBox.querySelector('.copy-btn');
      const btnLbl = btn.querySelector('.cb-lbl');
      const demoCursor = stageBox.querySelector('.copy-cursor');
      const line = document.getElementById('l-copy');

      const glVfx = new ThunderCopyGL(stageBox, { z: 9, bleedX: 240, bleedY: 200 });
      const fxFront = makeFx(stageBox, { z: 11, bleed: 240 });
      if (glVfx.ok) layoutCallbacks.push(() => glVfx.resize());

      let mode = 'rest'; // 'rest' | 'stance' | 'cleave' | 'copied'
      let stanceAlpha = 0;
      let cleaveStart = -1;
      const cleaveDur = 1420;
      let copiedAlpha = 0;
      let liveStamps = [];
      let demoTimers = [];
      let seqTimers = [];
      let demoCursorStart = -1;
      const demoCursorDur = 360;

      function setStageHud(st) {
        if (soloKey !== 'copy') return;
        const steps = document.getElementById('x-steps');
        if (!steps) return;
        steps.querySelectorAll('span').forEach((s) => s.classList.toggle('on', Number(s.dataset.st) === st));
      }

      function clearLiveStamps() {
        for (const s of liveStamps) s.remove();
        liveStamps = [];
      }
      function pushLiveStamp(text, opts) {
        liveStamps.push(mountLiveSfx(stageBox, text, opts));
      }

      function centerOf() {
        return [stageBox.clientWidth * 0.5, stageBox.clientHeight * 0.5];
      }

      // Deterministic PRNG for crisp sakuga lightning variation
      function mkRng(seed) {
        let s = (seed | 0) ^ 0x9e3779b9;
        return () => {
          s = (s + 0x6d2b79f5) | 0;
          let t = Math.imul(s ^ (s >>> 15), 1 | s);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }

      // Recursive curved unequal-segment fractal arc (matches anime reference study — zero uniform zigzags!)
      function subdivideCurvedBolt(x0, y0, x1, y1, bow, jag, depth, rng) {
        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;
        const dx = x1 - x0, dy = y1 - y0;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const cpx = mx + nx * bow, cpy = my + ny * bow;
        let pts = [[x0, y0], [cpx, cpy], [x1, y1]];
        for (let d = 0; d < depth; d++) {
          const next = [pts[0]];
          const amp = jag * Math.pow(0.56, d);
          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            const tSplit = 0.32 + rng() * 0.36; // unequal split ratios!
            const sx = a[0] + (b[0] - a[0]) * tSplit;
            const sy = a[1] + (b[1] - a[1]) * tSplit;
            const sdx = b[0] - a[0], sdy = b[1] - a[1];
            const sl = Math.hypot(sdx, sdy) || 1;
            const snx = -sdy / sl, sny = sdx / sl;
            const off = (rng() - 0.5) * 2 * sl * amp;
            next.push([sx + snx * off, sy + sny * off]);
            next.push(b);
          }
          pts = next;
        }
        return pts;
      }

      function pushPolyline(segs, pts, w0, w1, inten, layer) {
        const n = pts.length - 1;
        for (let i = 0; i < n; i++) {
          if (segs.length >= 96) return;
          const u0 = i / n, u1 = (i + 1) / n;
          segs.push({
            ax: pts[i][0], ay: pts[i][1],
            bx: pts[i + 1][0], by: pts[i + 1][1],
            wA: w0 + (w1 - w0) * u0,
            wB: w0 + (w1 - w0) * u1,
            inten,
            layer,
          });
        }
      }

      // Build Stage 01 · ground-arc grounding cyan-turquoise + secondary gold bolts into the floor ring!
      function buildStanceBolts(T) {
        const segs = [];
        const flares = [];
        const beat = Math.floor(T / 86); // crisp ~11.6fps sakuga lightning cadence!
        const rng = mkRng(4109 + beat * 97);

        // 1. Primary Hero Cyan-Turquoise Grounding Bolt (top-center -> arcs right over COPY -> grounds into floor ring!)
        const topX = -24 + (rng() - 0.5) * 34;
        const midX = 112 + (rng() - 0.5) * 24;
        const midY = -2 + (rng() - 0.5) * 18;
        const ringX = -22 + (rng() - 0.5) * 16;
        const ringY = 95;

        const upper = subdivideCurvedBolt(topX, -138, midX, midY, -46 + (rng() - 0.5) * 24, 0.36, 3, rng);
        const lower = subdivideCurvedBolt(midX, midY, ringX, ringY, 34 + (rng() - 0.5) * 20, 0.34, 3, rng);
        // Needle-tapered top entry (0.5 -> 6.8 -> 5.4) so top tip looks razor-crisp anime lightning, never sausage-blunt!
        const uHead = upper.slice(0, 3);
        const uBody = upper.slice(2);
        pushPolyline(segs, uHead, 0.4, 7.2, 1.25, 0);
        pushPolyline(segs, uBody, 7.2, 5.4, 1.25, 0);
        pushPolyline(segs, lower, 5.8, 1.8, 1.25, 0);

        // Secondary Cyan-Turquoise Counter-Arc wrapping the right shoulder of COPY
        const sideStart = upper[Math.floor(upper.length * 0.45)];
        const sideBolt = subdivideCurvedBolt(sideStart[0], sideStart[1], 144 + (rng() - 0.5) * 20, -68 + (rng() - 0.5) * 24, -18, 0.38, 2, rng);
        pushPolyline(segs, sideBolt, 4.4, 0.2, 1.1, 0);

        // Lower Cyan Branch licking across the floor ring!
        const lowFork = lower[Math.floor(lower.length * 0.52)];
        const floorArc = subdivideCurvedBolt(lowFork[0], lowFork[1], -88 + (rng() - 0.5) * 30, 88 + (rng() - 0.5) * 14, -22, 0.35, 2, rng);
        pushPolyline(segs, floorArc, 4.8, 0.3, 1.05, 0);

        // 2. Secondary Fine Golden Forks (layer 1!) crackling around the cyan bolts & COPY button!
        const g1A = upper[Math.floor(upper.length * 0.28)];
        const g1 = subdivideCurvedBolt(g1A[0], g1A[1], g1A[0] - 68, g1A[1] - 24, -16, 0.42, 2, rng);
        pushPolyline(segs, g1, 2.8, 0.15, 1.25, 1);

        const g2 = subdivideCurvedBolt(62, -44, 158, 22, 28, 0.40, 2, rng);
        pushPolyline(segs, g2, 3.0, 0.2, 1.20, 1);

        const g3 = subdivideCurvedBolt(44, 24, -12 + (rng() - 0.5) * 26, 94, -18, 0.38, 2, rng);
        pushPolyline(segs, g3, 3.2, 0.2, 1.25, 1);

        const g4 = subdivideCurvedBolt(-44, 52, 48, 86, 18, 0.40, 2, rng);
        pushPolyline(segs, g4, 2.4, 0.15, 1.15, 1);

        // Crisp electric contact flares at top strike, COPY arc bend & floor-ring grounding bullseye!
        flares.push({ x: ringX, y: ringY, r: 14, inten: 1.25 });
        flares.push({ x: midX, y: midY, r: 10, inten: 1.05 });

        return { segs, flares };
      }

      // Helper: Draw Warm Paper hand-inked radial floor-impact speed lines around the turquoise floor ring
      function drawFloorImpactLines(c, cx, cy, T, dark, alpha) {
        if (dark || alpha <= 0.04) return;
        const fcX = cx - 22;
        const fcY = cy + 96;
        const beat = Math.floor(T / 90);
        const rng = mkRng(733 + beat * 31);
        c.save();
        c.translate(fcX, fcY);
        c.globalAlpha = alpha * 0.72;
        c.strokeStyle = '#121826';
        c.lineCap = 'round';
        for (let k = 0; k < 28; k++) {
          const a = (k / 28) * Math.PI * 2 + (rng() - 0.5) * 0.08;
          // Emphasize sweeping diagonal upward bursts left & right!
          const lenBoost = Math.abs(Math.cos(a)) * 28 + (Math.sin(a) < 0 ? 18 : 0);
          const r0 = 1.04 + rng() * 0.08;
          const r1 = 1.24 + rng() * 0.38;
          const x0 = Math.cos(a) * 116 * r0;
          const y0 = Math.sin(a) * 24 * r0;
          const x1 = Math.cos(a) * (116 * r1 + lenBoost);
          const y1 = Math.sin(a) * (24 * r1 + lenBoost * 0.42) - (Math.sin(a) < 0 ? lenBoost * 0.55 : 0);
          c.lineWidth = 0.8 + rng() * 0.9;
          c.beginPath();
          c.moveTo(x0, y0);
          c.lineTo(x1, y1);
          c.stroke();
        }
        c.restore();
      }

      // Helper: Draw razor-sharp hand-inked tapered Golden-White Z-Lightning Cleave & ink slash accents
      function drawThunderCleave(c, cx, cy, T, dark, u) {
        if (u < 0 || u >= 1) return;
        const env = u < 0.06 ? (u / 0.06) : (1 - Math.pow(Math.max(0, (u - 0.52) / 0.48), 1.55));
        if (env <= 0.01) return;
        const sweepEase = 1 - Math.pow(1 - Math.min(1, u * 3.8), 3);
        const zSc = 0.72 + 0.34 * sweepEase;
        const jit = Math.sin(T * 0.09) * 1.4;

        c.save();
        c.translate(cx, cy);
        c.scale(zSc, zSc);
        c.globalAlpha = env;

        // True razor-sharp sleek italic Z-lightning cleave blade (10-vertex acute lightning Z!)
        const zOuter = [
          [-68, -44], // 0 top-left needle tip
          [ 84, -82], // 1 top-right blazing lightning apex
          [ 56, -42], // 2 upper-right outer elbow
          [-26,  42], // 3 inner bottom-left crook
          [ 66,  42], // 4 bottom-right needle tip
          [-84,  82], // 5 bottom-left blazing lightning apex
          [-56,  42], // 6 lower-left outer elbow
          [ 26, -42], // 7 inner top-right crook
        ];
        const zInner = [
          [-50, -46],
          [ 66, -70],
          [ 44, -44],
          [-40,  46],
          [ 48,  46],
          [-66,  70],
          [-44,  44],
          [ 40, -46],
        ];

        const tracePoly = (pts, ox = 0, oy = 0) => {
          c.beginPath();
          c.moveTo(pts[0][0] + ox, pts[0][1] + oy);
          for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0] + ox, pts[i][1] + oy);
          c.closePath();
        };

        // 1. Element-synced Z-cleave outer edge + crisp sumi outline on Warm Paper!
        const zc = getElement().zCleave;
        if (dark) {
          c.shadowColor = zc.glow;
          c.shadowBlur = 24;
        }
        const zGrad = c.createLinearGradient(-70, -70, 70, 70);
        zGrad.addColorStop(0, zc.g0);
        zGrad.addColorStop(0.5, zc.g1);
        zGrad.addColorStop(1, zc.g2);
        tracePoly(zOuter, jit * 0.4, -jit * 0.3);
        c.fillStyle = zGrad;
        c.fill();

        if (!dark) {
          c.strokeStyle = zc.ink;
          c.lineWidth = 2.4;
          c.lineJoin = 'miter';
          c.stroke();
        }
        c.shadowBlur = 0;

        // 2. Incandescent blinding white-cream inner Z core!
        tracePoly(zInner, jit * 0.2, 0);
        c.fillStyle = '#fffef2';
        c.fill();

        // 3. Secondary razor lightning micro-crackle whips snapping off the Z tips!
        const beat = Math.floor(T / 68);
        const rng = mkRng(9201 + beat * 47);
        c.strokeStyle = dark ? zc.whipD : zc.whipL;
        c.lineWidth = dark ? 2.0 : 2.2;
        c.lineCap = 'round';
        const corners = [
          [88, -82, 118, -104],
          [-88, 84, -122, 102],
          [42, -30, 88, -22],
          [-40, 28, -86, 22],
        ];
        for (const [x0, y0, x1, y1] of corners) {
          const mx = (x0 + x1) * 0.5 + (rng() - 0.5) * 18;
          const my = (y0 + y1) * 0.5 + (rng() - 0.5) * 18;
          c.beginPath();
          c.moveTo(x0, y0);
          c.lineTo(mx, my);
          c.lineTo(x1, y1);
          c.stroke();
        }

        c.restore();
      }

      fxFront.addPersistent((c, T, dark) => {
        const tSec = T * 0.001;
        const [cx, cy] = centerOf();

        // Animate demo pointer gliding onto COPY button
        if (demoCursorStart >= 0 && demoCursor) {
          const du = Math.min(1, (T - demoCursorStart) / demoCursorDur);
          const ease = du < 0.5 ? 2 * du * du : 1 - Math.pow(-2 * du + 2, 2) / 2;
          const x = 195 + (138 - 195) * ease;
          const y = 52 + (6 - 52) * ease;
          demoCursor.style.setProperty('--cx', `${x.toFixed(1)}px`);
          demoCursor.style.setProperty('--cy', `${y.toFixed(1)}px`);
          if (du >= 1) demoCursorStart = -1;
        }

        stanceAlpha += ((mode === 'stance' ? 1 : 0) - stanceAlpha) * 0.22;
        copiedAlpha += ((mode === 'copied' ? 1 : 0) - copiedAlpha) * 0.14;

        let cleaveU = -1;
        if (cleaveStart >= 0) {
          cleaveU = (T - cleaveStart) / cleaveDur;
          if (cleaveU >= 1) {
            cleaveStart = -1;
            cleaveU = -1;
          }
        }

        if (glVfx.ok) {
          let segs = [], flares = [];
          if (stanceAlpha > 0.02) {
            ({ segs, flares } = buildStanceBolts(T));
          }
          glVfx.render({
            timeSec: tSec,
            dark,
            stanceA: stanceAlpha,
            cleaveU,
            copiedA: copiedAlpha,
            segments: segs,
            flares,
            el: getElement(),
          });
        }

        // Crisp vector front accents!
        if (stanceAlpha > 0.04) {
          drawFloorImpactLines(c, cx, cy, T, dark, stanceAlpha);
        }
        if (cleaveU >= 0 && cleaveU < 1) {
          drawThunderCleave(c, cx, cy, T, dark, cleaveU);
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

      function enterStance() {
        if (mode === 'stance' || mode === 'cleave') return;
        clearSeqTimers();
        mode = 'stance';
        cleaveStart = -1;
        setStageHud(1);
        bar.classList.remove('cleaving', 'copied');
        bar.classList.add('stance');
        btn.classList.remove('copied');
        btnLbl.textContent = 'COPY';
        flashHot(cell, 1400);
        sound.crackle(1.25);
        const [cx, cy] = centerOf();
        const el = getElement();
        clearLiveStamps();
        pushLiveStamp('ピキィン!', { x: cx + 98, y: cy - 92, palette: el.sfx, size: 28, tilt: -9, tremble: 1.5, zIndex: 20 });
        line.textContent = '01 THUNDERCLAP STANCE — ground-arc electric ring grounding under the bar. Click COPY to flash!';
        announce('Thunderclap stance charged');
      }

      function triggerCleave(autoCopiedDelay = 1280) {
        clearSeqTimers();
        mode = 'cleave';
        cleaveStart = performance.now();
        setStageHud(2);
        if (demoCursor) demoCursor.classList.remove('show');
        bar.classList.remove('stance', 'copied');
        bar.classList.add('cleaving');
        btn.classList.remove('copied');
        btnLbl.textContent = 'COPY';
        try { navigator.clipboard?.writeText(bar.dataset.text)?.catch?.(() => {}); } catch {}
        ctx.emit('aura-copy', bar.dataset.text);
        flashHot(cell, 1500);
        shake(wrap, 12, 300);
        rgbRecoil(bar);
        sound.flashStep(true);
        sound.crackle(1.9);
        const [cx, cy] = centerOf();
        const el = getElement();
        const clPal = el.id === 'thunder' ? 'solar' : el.sfx;
        // Upgrade 02 · Localized 2-frame Sakuga Impact Flash + Chromatic Glass Shockwave Bubble!
        fxFront.impactFrame(cx, cy, {
          rMax: 132,
          spikes: 28,
          dur: 460,
          colors: [el.hex.pri, el.hex.sec, el.hex.light, '#ffffff'],
        });
        clearLiveStamps();
        pushLiveStamp('霹靂一閃!!', { x: cx + 10, y: cy - 102, palette: clPal, size: 33, tilt: -7, tremble: 2.2, zIndex: 20 });
        pushLiveStamp('ズバッ!', { x: cx + 114, y: cy + 84, palette: clPal, size: 29, tilt: -11, tremble: 1.8, zIndex: 20 });
        line.textContent = '02 THUNDERCLAP FLASH-CLEAVE — Horizontal cyan smear + golden Z-bolt cleaving command to clipboard!';
        announce('Thunderclap flash cleave executed');

        if (autoCopiedDelay > 0) {
          seqTimers.push(setTimeout(() => enterCopied(), autoCopiedDelay));
        }
      }

      function enterCopied() {
        clearSeqTimers();
        mode = 'copied';
        cleaveStart = -1;
        setStageHud(3);
        if (demoCursor) demoCursor.classList.remove('show');
        bar.classList.remove('stance', 'cleaving');
        bar.classList.add('copied');
        btn.classList.add('copied');
        btnLbl.textContent = 'COPIED';
        flashHot(cell, 900);
        sound.parryClang();
        const [cx, cy] = centerOf();
        const el = getElement();
        const cpPal = el.id === 'thunder' ? 'solar' : el.sfx;
        clearLiveStamps();
        pushLiveStamp('コピー完了!', { x: cx + 112, y: cy - 82, palette: cpPal, size: 26, tilt: -7, tremble: 0.8, zIndex: 20 });
        line.textContent = `03 COPIED · EMBER AFTERGLOW — ${bar.dataset.text} is in your clipboard. Click ✓ COPIED to reset.`;
        announce(`Copied ${bar.dataset.text} to the clipboard`);
      }

      function resetCopy() {
        clearTimers();
        mode = 'rest';
        stanceAlpha = 0;
        cleaveStart = -1;
        copiedAlpha = 0;
        demoCursorStart = -1;
        setStageHud(0);
        clearLiveStamps();
        if (demoCursor) {
          demoCursor.classList.remove('show');
          demoCursor.style.setProperty('--cx', '195px');
          demoCursor.style.setProperty('--cy', '52px');
        }
        bar.classList.remove('stance', 'cleaving', 'copied');
        btn.classList.remove('copied');
        btnLbl.textContent = 'COPY';
        line.textContent = 'Hover COPY to enter Thunderclap Stance, then click to cleave and copy it!';
      }

      function startDemo() {
        resetCopy();
        // 5.60s crisp Thunderclap sequence:
        //  0.00s..0.45s: 00 READY (pointer glides onto COPY)
        //  0.45s..1.85s: 01 THUNDERCLAP STANCE (concentric cyan floor ring + ground-arc grounding bolts)
        //  1.85s..3.15s: 02 FLASH-CLEAVE (horizontal cyan speed smear + golden Z-cleave + vermilion slash arcs)
        //  3.15s..5.60s: 03 COPIED · EMBER AFTERGLOW (glowing ✓ COPIED pill + rising embers & cooling wisps)
        demoTimers.push(setTimeout(() => {
          if (demoCursor) demoCursor.classList.add('show');
          demoCursorStart = performance.now();
        }, 120));
        demoTimers.push(setTimeout(() => {
          enterStance();
        }, 450));
        demoTimers.push(setTimeout(() => {
          triggerCleave(1300);
        }, 1850));
      }

      btn.addEventListener('pointerenter', () => {
        if (mode === 'rest') { clearDemoTimers(); enterStance(); }
      });
      btn.addEventListener('pointerleave', () => {
        if (mode === 'stance') resetCopy();
      });
      btn.addEventListener('focus', () => {
        if (mode === 'rest') enterStance();
      });
      btn.addEventListener('blur', () => {
        if (mode === 'stance') resetCopy();
      });
      btn.addEventListener('click', () => {
        clearDemoTimers();
        if (mode === 'copied') resetCopy();
        else triggerCleave(1300);
      });

      stage.querySelectorAll('.copy-chips .chip[data-cp]').forEach((ch) => {
        ch.addEventListener('click', () => {
          const m = ch.dataset.cp;
          clearDemoTimers();
          if (m === 'demo') startDemo();
          else if (m === 'stance') enterStance();
          else if (m === 'cleave') triggerCleave(1300);
          else if (m === 'copied') { resetCopy(); enterCopied(); }
          else if (m === 'reset') resetCopy();
        });
      });

      resetCopy();

      api.copy = {
        demo: startDemo,
        stance: enterStance,
        cleave: triggerCleave,
        copied: enterCopied,
        reset: resetCopy,
      };
    })();
  }

  // <aura-copy text="gh repo clone finktheartist/aura-clash-ui">  ·  aura-copy event with the text once it is on the clipboard
  bridge({ root }) {
    const text = this.getAttribute('text') || this.textContent.trim() || 'gh repo clone finktheartist/aura-clash-ui';
    this.text = text;
  }
  get text() { return this._text; }
  set text(v) {
    this._text = String(v);
    const root = this.shadowRoot; if (!root) return;
    root.querySelector('.copy-bar').dataset.text = this._text;
    const [a = '', b = '', ...rest] = this._text.split(' ');
    const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    root.querySelector('.copy-code').innerHTML = `<span class="cc-cmd">${esc(a)}</span> <span class="cc-pkg">${esc(b)}</span> <span class="cc-arg">${esc(rest.join(' '))}</span>`;
    root.querySelector('.copy-btn').setAttribute('aria-label', 'Copy ' + this._text);
  }
}

define('aura-copy', AuraCopy);
