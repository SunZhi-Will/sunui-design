// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-hold>: generated from the Aura Clash showcase, then edited by hand. See hold/README.md.
// SunUI: the original's fixed violet accents turned to cobalt (engine/sunui-skin.ts); element palettes keep their own colours.
import { AuraElement, define } from '../runtime';

const markup = `
<div class="stage" id="s-seal">
  <div class="seal-wrap">
    <div class="seal">
      <button class="seal-btn" type="button" aria-label="Hold to confirm singularity seal">
        <span class="seal-fill"></span>
        <span class="en">HOLD TO CONFIRM</span>
      </button>
    </div>
    <div class="seal-chips" aria-label="Jump to singularity hold stage">
      <button class="chip" type="button" data-sl="demo">Demo Hold</button>
      <button class="chip" type="button" data-sl="awake">01 Awake</button>
      <button class="chip" type="button" data-sl="implode">02 Implode</button>
      <button class="chip" type="button" data-sl="detonate">03 Detonate</button>
      <button class="chip" type="button" data-sl="reset">Reset</button>
    </div>
  </div>
</div>
<p class="line" id="l-seal">Press and hold to awaken the seal, implode gravity, and detonate.</p>
`;

export class AuraHold extends AuraElement {
  static key = 'seal';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-seal');
      const cell = stage.closest('.cell');
      const wrap = stage.querySelector('.seal');
      const btn = wrap.querySelector('.seal-btn');
      const fillEl = btn.querySelector('.seal-fill');
      const enEl = btn.querySelector('.en');
      const line = document.getElementById('l-seal');

      const aura = makeAura(wrap, { mode: 'sealVortex', palette: 'arcane', speed: 1.25, z: 3 });
      const fxBack = makeFx(wrap, { z: 2, bleed: 120 });  // golden rune ring, violet floor disc, fissures, crater, rear ribbons & starburst
      const fxFront = makeFx(wrap, { z: 7, bleed: 140 }); // tight pill needles, front ribbons, tilted shockwave rings, cubes, bolts, smoke

      let mode = 'rest'; // 'rest' | 'charge' | 'blast' | 'done'
      let prog = 0;
      let blastT = 0;
      let craterAlpha = 0;
      let starburstAlpha = 0;
      let holding = false;
      let demoMode = false;
      let demoStandby = 0;
      let stageIdx = 0; // 0 standby, 1 awake, 2 implode, 3 detonate
      let lastPulse = 0;
      let lastBolt = 0;
      let lastDoneSmoke = 0;
      let crackedPopDone = false;
      let liveStamp = null;

      const PILL_W = 230;
      const PILL_H = 56;
      const getCenter = () => [wrap.clientWidth / 2, wrap.clientHeight / 2 - 8];

      function setLiveStamp(text, opts) {
        if (liveStamp) { liveStamp.remove(); liveStamp = null; }
        if (text) liveStamp = mountLiveSfx(wrap, text, opts);
      }

      function setStageHud(st) {
        stageIdx = st;
        if (soloKey === 'seal') {
          const xSteps = document.getElementById('x-steps');
          if (xSteps) {
            xSteps.querySelectorAll('span[data-st]').forEach((sp) => {
              sp.classList.toggle('on', Number(sp.dataset.st) === st);
            });
          }
        }
      }

      // Deterministic short local molten fissures radiating strictly around the floor disc (zero edge cropping!)
      const floorFissures = [
        { a: -2.92, len: 54, w: 4.4, kinks: [0.08, -0.10] },
        { a: -2.42, len: 42, w: 3.6, kinks: [-0.09, 0.08] },
        { a: -1.80, len: 32, w: 3.0, kinks: [0.07, -0.06] },
        { a: -1.32, len: 32, w: 3.0, kinks: [-0.07, 0.06] },
        { a: -0.72, len: 44, w: 3.6, kinks: [0.09, -0.08] },
        { a: -0.22, len: 56, w: 4.4, kinks: [-0.08, 0.10] },
        { a:  0.26, len: 54, w: 4.4, kinks: [0.09, -0.10] },
        { a:  0.84, len: 48, w: 4.0, kinks: [-0.08, 0.09] },
        { a:  1.56, len: 42, w: 3.8, kinks: [0.07, -0.08] },
        { a:  2.28, len: 48, w: 4.0, kinks: [0.08, -0.09] },
        { a:  2.86, len: 54, w: 4.4, kinks: [-0.09, 0.10] },
      ];

      // 28 angular dark stone pebbles lifting from local floor & spiraling inward toward the pill!
      const pebbles = [...Array(28)].map((_, i) => ({
        ang: (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
        rad: 0.35 + Math.random() * 0.65, // 0=pill rim, 1=outer orbit (~148px)
        vAng: (1.5 + Math.random() * 1.4) * (i % 2 === 0 ? 1 : -1),
        vIn: 0.42 + Math.random() * 0.45,
        sz: 3.4 + Math.random() * 5.2,
        rot: Math.random() * 6.28,
        rv: (Math.random() - 0.5) * 8.0,
        alpha: 0,
      }));

      // 3D tumbling cobalt-gold debris cubes flying cleanly outward on Domain Detonation
      const blastCubes = [];
      function spawnBlastCubes(cx, cy) {
        blastCubes.length = 0;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
          const dist = 68 + Math.random() * 68;
          blastCubes.push({
            cx, cy, a, dist,
            sz: 5.5 + Math.random() * 6.5,
            rot0: Math.random() * 6.28,
            rv: (Math.random() - 0.5) * 7.5,
            t0: performance.now(),
            dur: 760 + Math.random() * 280,
            isBlue: i % 2 === 0,
          });
        }
      }

      // Opposing +-36 deg perspective-tilted shockwave rings (exact Concept B v2 State 3!)
      const tiltRings = [];
      function spawnTiltRings(cx, cy) {
        tiltRings.push(
          { cx: cx - 74, cy: cy + 8,  tilt: -0.62, rx: 22, ry: 58, t0: performance.now(), dur: 760 },
          { cx: cx + 76, cy: cy - 10, tilt:  0.62, rx: 24, ry: 64, t0: performance.now(), dur: 820 },
          { cx,          cy,          tilt:  0.00, rx: 110, ry: 42, t0: performance.now(), dur: 640 },
        );
      }

      function placeSeal() {
        const [cx, cy] = getCenter();
        const size = 320;
        aura.place(cx - size / 2, cy - size / 2, size, size, {
          cx: size / 2,
          cy: size / 2,
          hw: 68,
          hh: 68,
          r: 68,
        });
      }
      layoutCallbacks.push(placeSeal);
      placeSeal();

      function drawGoldenRuneRing(c, cx, cy, alpha, T, dark) {
        if (alpha <= 0.01) return;
        const t = T * 0.001;
        const rOut = 74;
        const rIn = 57;
        c.save();
        c.translate(cx, cy);
        c.globalAlpha = alpha;

        // Soft warm golden glow behind the medallion ring
        const g = c.createRadialGradient(0, 0, rIn * 0.65, 0, 0, rOut + 24);
        g.addColorStop(0, 'rgba(255, 224, 96, 0.16)');
        g.addColorStop(0.65, dark ? 'rgba(255, 190, 46, 0.42)' : 'rgba(255, 196, 54, 0.34)');
        g.addColorStop(1, 'rgba(255, 170, 20, 0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, rOut + 24, 0, Math.PI * 2);
        c.fill();

        // Concentric golden ring body
        c.rotate(t * 0.55);
        c.fillStyle = 'rgba(255, 232, 130, 0.24)';
        c.beginPath();
        c.arc(0, 0, rOut, 0, Math.PI * 2);
        c.arc(0, 0, rIn, 0, Math.PI * 2, true);
        c.fill();

        c.strokeStyle = dark ? '#ffe680' : '#f29f05';
        c.lineWidth = 2.6;
        c.beginPath(); c.arc(0, 0, rOut, 0, Math.PI * 2); c.stroke();
        c.lineWidth = 2.0;
        c.beginPath(); c.arc(0, 0, rIn, 0, Math.PI * 2); c.stroke();

        // Crisp sacred geometric rune ticks around the golden ring
        const nTicks = 24;
        c.strokeStyle = dark ? '#fff8cc' : '#d67e00';
        c.lineWidth = 1.6;
        for (let i = 0; i < nTicks; i++) {
          const a = (i / nTicks) * Math.PI * 2;
          const rMid = (rIn + rOut) * 0.5;
          c.save();
          c.rotate(a);
          c.beginPath();
          if (i % 3 === 0) {
            c.moveTo(rIn + 3, 0); c.lineTo(rOut - 3, 0);
            c.moveTo(rMid, -4.5); c.lineTo(rMid + 4, 0); c.lineTo(rMid, 4.5);
          } else if (i % 3 === 1) {
            c.moveTo(rIn + 4, -3.5); c.lineTo(rOut - 4, 3.5);
            c.moveTo(rMid - 2, 3.5); c.lineTo(rMid + 3, -3.5);
          } else {
            c.arc(rMid, 0, 3.2, 0, Math.PI * 2);
          }
          c.stroke();
          c.restore();
        }
        c.restore();
      }

      function drawVioletFloorDisc(c, cx, cy, alpha, T, dark) {
        if (alpha <= 0.01) return;
        const discY = cy + 78;
        const rx = 86, ry = 28;
        const t = T * 0.001;
        const pulse = 0.78 + 0.22 * Math.sin(T * 0.014);

        c.save();
        c.globalAlpha = alpha;

        // 1. Short tapered dark-ink & molten-gold floor fissures radiating locally off the disc
        for (const f of floorFissures) {
          const ox = cx + Math.cos(f.a) * (rx * 0.88);
          const oy = discY + Math.sin(f.a) * (ry * 0.88);
          const spine = [[ox, oy]];
          let ang = f.a;
          for (let s = 0; s < f.kinks.length; s++) {
            ang += f.kinks[s];
            const r = (f.len * (s + 1)) / f.kinks.length;
            spine.push([ox + Math.cos(ang) * r, oy + Math.sin(ang) * r * 0.45]);
          }
          const left = [], right = [];
          for (let i = 0; i < spine.length; i++) {
            const u = i / (spine.length - 1);
            const hw = f.w * Math.pow(1 - u, 1.35) * 0.5;
            const pCur = spine[i];
            const pRef = spine[Math.min(spine.length - 1, i + 1)];
            const pPrev = spine[Math.max(0, i - 1)];
            const tx = pRef[0] - pPrev[0], ty = pRef[1] - pPrev[1];
            const tl = Math.hypot(tx, ty) || 1;
            const nx = -ty / tl, ny = tx / tl;
            left.push([pCur[0] + nx * hw, pCur[1] + ny * hw]);
            right.push([pCur[0] - nx * hw, pCur[1] - ny * hw]);
          }
          c.fillStyle = dark ? '#121c28' : '#2a1d35';
          c.beginPath();
          c.moveTo(left[0][0], left[0][1]);
          for (let i = 1; i < left.length; i++) c.lineTo(left[i][0], left[i][1]);
          for (let i = right.length - 1; i >= 0; i--) c.lineTo(right[i][0], right[i][1]);
          c.closePath();
          c.fill();

          c.strokeStyle = '#ffcf38';
          c.lineWidth = 1.6;
          c.globalAlpha = alpha * pulse;
          c.beginPath();
          c.moveTo(spine[0][0], spine[0][1]);
          for (let i = 1; i < spine.length; i++) c.lineTo(spine[i][0], spine[i][1]);
          c.stroke();
          c.globalAlpha = alpha;
        }

        // 2. Perspective-tilted violet-magenta arcane seal disc
        c.translate(cx, discY);
        c.scale(1, ry / rx);

        const discGrad = c.createRadialGradient(0, 0, 8, 0, 0, rx + 18);
        discGrad.addColorStop(0, 'rgba(92, 135, 255, 0.72)');
        discGrad.addColorStop(0.72, 'rgba(48, 108, 232, 0.55)');
        discGrad.addColorStop(0.92, 'rgba(42, 113, 224, 0.16)');
        discGrad.addColorStop(1, 'rgba(42, 113, 224, 0)');
        c.fillStyle = discGrad;
        c.beginPath();
        c.arc(0, 0, rx + 18, 0, Math.PI * 2);
        c.fill();

        c.rotate(t * 1.15);
        c.strokeStyle = '#ffe878';
        c.lineWidth = 3.2;
        c.beginPath(); c.arc(0, 0, rx * 0.94, 0, Math.PI * 2); c.stroke();
        c.lineWidth = 2.0;
        c.beginPath(); c.arc(0, 0, rx * 0.74, 0, Math.PI * 2); c.stroke();

        // Inner sacred hexagram (two counter-rotated equilateral triangles)
        const drawTri = (rot) => {
          c.beginPath();
          for (let i = 0; i < 3; i++) {
            const a = rot + (i / 3) * Math.PI * 2;
            const px = Math.cos(a) * rx * 0.72, py = Math.sin(a) * rx * 0.72;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
          }
          c.closePath();
          c.stroke();
        };
        c.strokeStyle = '#fff3a8';
        c.lineWidth = 2.2;
        drawTri(0);
        drawTri(Math.PI / 3);

        // Inner center ring
        c.beginPath(); c.arc(0, 0, rx * 0.34, 0, Math.PI * 2); c.stroke();
        c.restore();
      }

      // Deterministic jagged shattered crater geometry + upturned broken rock slabs + forked fissure network!
      const craterRim = [...Array(36)].map((_, i) => {
        const a = (i / 36) * Math.PI * 2;
        const h1 = Math.sin(i * 3.7 + 0.4) * 0.09 + Math.cos(i * 7.3) * 0.06;
        const jag = 1 + h1 + (i % 3 === 0 ? 0.05 : -0.03);
        return { a, jag };
      });
      const craterSlabs = [
        { a: -2.85, w: 28, h: 11, tilt: -0.22, dist: 0.96 },
        { a: -2.25, w: 32, h: 12, tilt: -0.14, dist: 0.94 },
        { a: -1.60, w: 26, h: 10, tilt:  0.04, dist: 0.93 },
        { a: -0.95, w: 34, h: 12, tilt:  0.16, dist: 0.95 },
        { a: -0.32, w: 30, h: 11, tilt:  0.24, dist: 0.97 },
        { a:  0.30, w: 32, h: 13, tilt:  0.20, dist: 0.98 },
        { a:  0.90, w: 36, h: 14, tilt:  0.12, dist: 0.96 },
        { a:  1.52, w: 34, h: 13, tilt: -0.02, dist: 0.95 },
        { a:  2.14, w: 36, h: 14, tilt: -0.12, dist: 0.96 },
        { a:  2.76, w: 30, h: 12, tilt: -0.22, dist: 0.97 },
      ];
      const craterBranches = [
        { a: -2.95, len: 76, w: 5.4, kinks: [0.12, -0.16, 0.10], fork: { at: 1, da: -0.45, len: 34 } },
        { a: -2.42, len: 62, w: 4.6, kinks: [-0.11, 0.14, -0.08], fork: { at: 1, da: 0.42, len: 28 } },
        { a: -1.92, len: 48, w: 3.8, kinks: [0.09, -0.11] },
        { a: -1.24, len: 48, w: 3.8, kinks: [-0.09, 0.11] },
        { a: -0.68, len: 66, w: 4.8, kinks: [0.12, -0.14, 0.09], fork: { at: 1, da: -0.44, len: 30 } },
        { a: -0.18, len: 82, w: 5.6, kinks: [-0.10, 0.16, -0.11], fork: { at: 1, da: 0.38, len: 36 } },
        { a:  0.24, len: 78, w: 5.4, kinks: [0.11, -0.15, 0.09], fork: { at: 1, da: -0.42, len: 34 } },
        { a:  0.74, len: 68, w: 5.0, kinks: [-0.12, 0.13, -0.09], fork: { at: 1, da: 0.46, len: 32 } },
        { a:  1.26, len: 56, w: 4.4, kinks: [0.10, -0.12, 0.08] },
        { a:  1.86, len: 58, w: 4.4, kinks: [-0.10, 0.12, -0.08], fork: { at: 1, da: -0.40, len: 26 } },
        { a:  2.38, len: 68, w: 5.0, kinks: [0.11, -0.13, 0.10], fork: { at: 1, da: 0.44, len: 32 } },
        { a:  2.88, len: 78, w: 5.4, kinks: [-0.12, 0.15, -0.09], fork: { at: 1, da: -0.38, len: 34 } },
      ];
      // Scattered angular cel-shaded rubble chips around the shattered CONFIRMED crater
      const craterRubble = [
        { a: -2.92, d: 1.24, sz: 7.5, rot: 0.4 },
        { a: -2.48, d: 1.19, sz: 6.0, rot: -0.6 },
        { a: -1.96, d: 1.18, sz: 5.5, rot: 0.9 },
        { a: -1.16, d: 1.18, sz: 6.2, rot: -0.3 },
        { a: -0.58, d: 1.22, sz: 7.2, rot: 0.5 },
        { a: -0.14, d: 1.29, sz: 8.2, rot: -0.8 },
        { a:  0.22, d: 1.27, sz: 7.4, rot: 0.3 },
        { a:  0.64, d: 1.22, sz: 6.5, rot: 1.1 },
        { a:  1.14, d: 1.19, sz: 5.8, rot: -0.5 },
        { a:  1.68, d: 1.21, sz: 6.8, rot: 0.7 },
        { a:  2.22, d: 1.23, sz: 7.6, rot: -0.4 },
        { a:  2.72, d: 1.28, sz: 7.8, rot: 0.8 },
        { a:  3.04, d: 1.34, sz: 5.6, rot: -0.9 },
        { a: -0.02, d: 1.36, sz: 5.2, rot: 0.2 },
      ];
      // 14 bold curved Sakuga gravity-shear speed blades sweeping inward along spiral streamlines!
      const shearBlades = [...Array(14)].map((_, i) => ({
        a0: (i / 14) * Math.PI * 2 + (i % 2) * 0.14,
        phase: (i * 0.19) % 1,
        spd: 0.68 + (i % 4) * 0.16,
        span: 0.58 + (i % 3) * 0.24,
        rxMul: 1.02 + (i % 3) * 0.18,
        ryMul: 0.94 + (i % 4) * 0.14,
        w: 4.2 + (i % 3) * 1.6,
        dir: i % 5 === 0 ? -1 : 1,
        tilt: ((i % 3) - 1) * 0.11,
        kind: i % 4, // 0=cyan, 1=ink/white, 2=crimson, 3=violet/gold
      }));
      // 22 glowing embers + 6 crisp calligraphic tapered anime smoke curls rising off the shattered CONFIRMED crater
      const craterEmbers = [...Array(22)].map((_, i) => ({
        x: (Math.random() - 0.5) * 210,
        y: Math.random(),
        vy: 0.26 + Math.random() * 0.44,
        sway: 6 + Math.random() * 14,
        phase: Math.random() * 6.28,
        sz: 1.8 + Math.random() * 2.6,
        cyan: i % 3 === 0,
        diamond: i % 4 === 0,
      }));
      const craterWisps = [...Array(6)].map((_, i) => ({
        ox: -82 + i * 33 + ((i % 2) * 6 - 3),
        oy: (i % 2 === 0 ? -6 : 12),
        phase: i * 0.17,
        spd: 0.28 + (i % 3) * 0.07,
        amp: 10 + (i % 2) * 6,
        h: 58 + (i % 3) * 16,
        w: 5.5 + (i % 2) * 2.0,
      }));

      function drawConfirmedCrater(c, cx, cy, alpha, T, dark) {
        if (alpha <= 0.01) return;
        const discY = cy + 88;
        const rx = 122, ry = 43;
        const pulse = 0.70 + 0.30 * Math.sin(T * 0.006);

        c.save();
        c.globalAlpha = alpha;

        // 1. Deep scorched battleground blast stain (elliptically scaled -> zero hard clip!)
        c.save();
        c.translate(cx, discY);
        c.scale(1, ry / rx);
        const sc = c.createRadialGradient(0, 0, rx * 0.42, 0, 0, rx * 1.78);
        sc.addColorStop(0, dark ? 'rgba(4, 6, 16, 0.96)' : 'rgba(26, 18, 30, 0.82)');
        sc.addColorStop(0.50, dark ? 'rgba(30, 69, 110, 0.38)' : 'rgba(46, 30, 38, 0.34)');
        sc.addColorStop(0.76, dark ? 'rgba(20, 110, 185, 0.16)' : 'rgba(180, 72, 22, 0.10)');
        sc.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = sc;
        c.beginPath();
        c.arc(0, 0, rx * 1.78, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Helper: draw a razor-tapered jagged polygonal crack with glowing molten/arcane core
        const drawCrackPoly = (pts, baseW, glowCol) => {
          const left = [], right = [];
          for (let i = 0; i < pts.length; i++) {
            const u = i / (pts.length - 1);
            const hw = baseW * Math.pow(1 - u, 1.32) * 0.5;
            const pCur = pts[i];
            const pRef = pts[Math.min(pts.length - 1, i + 1)];
            const pPrev = pts[Math.max(0, i - 1)];
            const tx = pRef[0] - pPrev[0], ty = pRef[1] - pPrev[1];
            const tl = Math.hypot(tx, ty) || 1;
            const nx = -ty / tl, ny = tx / tl;
            left.push([pCur[0] + nx * hw, pCur[1] + ny * hw]);
            right.push([pCur[0] - nx * hw, pCur[1] - ny * hw]);
          }
          c.fillStyle = dark ? '#0b0e1c' : '#1b1420';
          c.beginPath();
          c.moveTo(left[0][0], left[0][1]);
          for (let i = 1; i < left.length; i++) c.lineTo(left[i][0], left[i][1]);
          for (let i = right.length - 1; i >= 0; i--) c.lineTo(right[i][0], right[i][1]);
          c.closePath();
          c.fill();

          c.strokeStyle = glowCol;
          c.lineWidth = Math.max(1.1, baseW * 0.30);
          c.globalAlpha = alpha * (0.58 + 0.42 * pulse);
          c.beginPath();
          c.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length - 1; i++) c.lineTo(pts[i][0], pts[i][1]);
          c.stroke();
          c.globalAlpha = alpha;
        };

        // 2. Forked branching tectonic floor fissures glowing with residual molten-gold & cyan spell energy
        for (let bi = 0; bi < craterBranches.length; bi++) {
          const f = craterBranches[bi];
          const ox = cx + Math.cos(f.a) * (rx * 0.86);
          const oy = discY + Math.sin(f.a) * (ry * 0.86);
          const spine = [[ox, oy]];
          let ang = f.a;
          for (let s = 0; s < f.kinks.length; s++) {
            ang += f.kinks[s];
            const r = (f.len * 1.08 * (s + 1)) / f.kinks.length;
            spine.push([ox + Math.cos(ang) * r, oy + Math.sin(ang) * r * 0.42]);
          }
          const glow = bi % 3 === 0 ? (dark ? '#58ecff' : '#18a8e8') : (dark ? '#ffcb38' : '#ff7a18');
          drawCrackPoly(spine, f.w * 1.06, glow);

          if (f.fork && spine[f.fork.at]) {
            const fp0 = spine[f.fork.at];
            const fa = f.a + f.fork.da;
            const fp1 = [fp0[0] + Math.cos(fa) * f.fork.len * 0.56, fp0[1] + Math.sin(fa) * f.fork.len * 0.26];
            const fp2 = [fp1[0] + Math.cos(fa + 0.14) * f.fork.len * 0.56, fp1[1] + Math.sin(fa + 0.14) * f.fork.len * 0.24];
            drawCrackPoly([fp0, fp1, fp2], f.w * 0.66, glow);
          }
        }

        // 3. Multi-tiered jagged shattered stone crater basin (NOT a clean oval!)
        const traceJagged = (scaleX, scaleY, yShift = 0) => {
          c.beginPath();
          for (let i = 0; i < craterRim.length; i++) {
            const pt = craterRim[i];
            const px = cx + Math.cos(pt.a) * rx * scaleX * pt.jag;
            const py = discY + yShift + Math.sin(pt.a) * ry * scaleY * pt.jag;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
          }
          c.closePath();
        };

        // Outer fractured stone rim shelf (cel-shaded stone grey-violet)
        traceJagged(1.07, 1.09, 2);
        c.fillStyle = dark ? '#242b48' : '#4a4052';
        c.strokeStyle = dark ? '#080a14' : '#17121f';
        c.lineWidth = 2.8;
        c.fill();
        c.stroke();

        // Inner recessed abyssal pit (stepped cliff drop!)
        traceJagged(0.91, 0.89, 1);
        const pitGrad = c.createRadialGradient(cx, discY - 4, 8, cx, discY + 4, rx * 0.96);
        pitGrad.addColorStop(0, dark ? '#1d2448' : '#2f2034');
        pitGrad.addColorStop(0.54, dark ? '#0d1024' : '#1a1220');
        pitGrad.addColorStop(1, dark ? '#05060e' : '#090d12');
        c.fillStyle = pitGrad;
        c.fill();
        c.strokeStyle = dark ? 'rgba(92, 234, 255, 0.72)' : '#17121f';
        c.lineWidth = 2.5;
        c.stroke();

        // Inner cliff-wall rim highlight + glowing molten impact veins inside the pit!
        c.save();
        traceJagged(0.91, 0.89, 1);
        c.clip();
        traceJagged(0.91, 0.89, 7);
        c.strokeStyle = dark ? 'rgba(120, 232, 255, 0.30)' : 'rgba(255, 224, 168, 0.28)';
        c.lineWidth = 5.0;
        c.stroke();

        // Radial incandescent scorch veins radiating from the spell landing center out to the cliff wall
        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        for (let vi = 0; vi < 8; vi++) {
          const va = (vi / 8) * Math.PI * 2 + 0.25;
          const vx1 = cx + Math.cos(va) * rx * 0.26;
          const vy1 = discY + Math.sin(va) * ry * 0.26;
          const vx2 = cx + Math.cos(va + 0.10) * rx * 0.58;
          const vy2 = discY + Math.sin(va + 0.10) * ry * 0.58;
          const vx3 = cx + Math.cos(va - 0.08) * rx * 0.90;
          const vy3 = discY + Math.sin(va - 0.08) * ry * 0.90;
          c.globalAlpha = alpha * (0.34 + 0.28 * pulse);
          c.strokeStyle = vi % 2 === 0 ? (dark ? '#48e6ff' : '#ff9f2e') : (dark ? '#6c98ff' : '#e83858');
          c.lineWidth = 1.9;
          c.beginPath();
          c.moveTo(vx1, vy1); c.lineTo(vx2, vy2); c.lineTo(vx3, vy3);
          c.stroke();
        }
        c.restore();

        // 4. Residual smoldering broken arcane magic circle burned into the crater floor!
        c.save();
        c.translate(cx, discY + 2);
        c.scale(1, ry / rx);
        c.globalAlpha = alpha * (0.38 + 0.26 * pulse);
        c.strokeStyle = dark ? '#48e6ff' : '#ff9f2e';
        c.lineWidth = 2.4;
        c.setLineDash([28, 10, 16, 8]);
        c.beginPath(); c.arc(0, 0, rx * 0.78, 0, Math.PI * 2); c.stroke();
        c.setLineDash([18, 12]);
        c.strokeStyle = dark ? '#6c98ff' : '#e83858';
        c.lineWidth = 1.8;
        c.beginPath(); c.arc(0, 0, rx * 0.58, 0, Math.PI * 2); c.stroke();
        c.setLineDash([]);
        // Residual etched hexagram star glowing in the scorched bedrock
        c.globalAlpha = alpha * (0.28 + 0.18 * pulse);
        c.strokeStyle = dark ? '#ffd86b' : '#ffbe2e';
        c.lineWidth = 1.8;
        for (const rot of [0, Math.PI / 3]) {
          c.beginPath();
          for (let i = 0; i < 3; i++) {
            const a = rot + (i / 3) * Math.PI * 2;
            const x = Math.cos(a) * rx * 0.72, y = Math.sin(a) * rx * 0.72;
            if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
          }
          c.closePath();
          c.stroke();
        }
        c.restore();
        c.restore();

        // 5. Upturned broken cel-shaded rock slabs jutting jaggedly around the crater rim!
        for (const sl of craterSlabs) {
          const px = cx + Math.cos(sl.a) * rx * sl.dist;
          const py = discY + Math.sin(sl.a) * ry * sl.dist;
          const isBack = Math.sin(sl.a) < 0;
          const sw = sl.w * 1.08, sh = sl.h * 1.12;
          c.save();
          c.translate(px, py);
          c.rotate(sl.tilt);
          // Dark underside cast shadow
          c.fillStyle = dark ? '#06070f' : '#16111c';
          c.beginPath();
          c.moveTo(-sw * 0.52, 4);
          c.lineTo(-sw * 0.34, -sh * 0.72);
          c.lineTo(sw * 0.22, -sh * 0.92);
          c.lineTo(sw * 0.54, 3);
          c.closePath();
          c.fill();
          // Lit beveled top stone slab facet
          c.fillStyle = dark ? (isBack ? '#2c365c' : '#3d4a7a') : (isBack ? '#574c62' : '#70637d');
          c.strokeStyle = dark ? '#0b0e1c' : '#17121f';
          c.lineWidth = 2.1;
          c.beginPath();
          c.moveTo(-sw * 0.48, 1);
          c.lineTo(-sw * 0.30, -sh * 0.85);
          c.lineTo(sw * 0.24, -sh * 0.98);
          c.lineTo(sw * 0.48, 0);
          c.lineTo(sw * 0.10, 3);
          c.closePath();
          c.fill();
          c.stroke();
          // Sharp cel rim catchlight on the uplifted rock edge
          c.strokeStyle = dark ? 'rgba(120, 232, 255, 0.72)' : 'rgba(255, 240, 200, 0.60)';
          c.lineWidth = 1.4;
          c.beginPath();
          c.moveTo(-sw * 0.28, -sh * 0.78);
          c.lineTo(sw * 0.22, -sh * 0.90);
          c.stroke();
          c.restore();
        }

        // 5b. Scattered cel-shaded broken rubble chips resting around the outer perimeter
        for (const rb of craterRubble) {
          const px = cx + Math.cos(rb.a) * rx * rb.d;
          const py = discY + Math.sin(rb.a) * ry * rb.d;
          const s = rb.sz;
          c.save();
          c.translate(px, py);
          c.rotate(rb.rot);
          c.fillStyle = dark ? '#343f6b' : '#5e526b';
          c.strokeStyle = dark ? '#080a14' : '#17121f';
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(-s, s * 0.28);
          c.lineTo(-s * 0.2, -s * 0.72);
          c.lineTo(s * 0.88, -s * 0.18);
          c.lineTo(s * 0.42, s * 0.56);
          c.closePath();
          c.fill();
          c.stroke();
          c.restore();
        }

        // 6. Heavy chiseled incandescent "CONFIRMED" seal burned into the crater floor!
        c.save();
        c.translate(cx, discY + 2);
        c.font = 'italic 900 21px "Noto Sans CJK JP Black", ui-sans-serif, system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.shadowColor = dark ? 'rgba(56, 228, 255, 0.95)' : 'rgba(255, 168, 36, 0.88)';
        c.shadowBlur = dark ? 18 : 11;
        c.lineWidth = 4.8;
        c.strokeStyle = '#090e14';
        c.strokeText('CONFIRMED', 0, 0);
        const txtGrad = c.createLinearGradient(0, -10, 0, 10);
        txtGrad.addColorStop(0, '#ffffff');
        txtGrad.addColorStop(0.55, dark ? '#b8f6ff' : '#fff3b8');
        txtGrad.addColorStop(1, dark ? '#48d4ff' : '#ffb838');
        c.fillStyle = txtGrad;
        c.fillText('CONFIRMED', 0, 0);
        // Chiseled glowing underline rune bar + flanking diamond notches
        c.shadowBlur = 9;
        c.strokeStyle = dark ? '#58ecff' : '#ffbe2e';
        c.lineWidth = 2.1;
        c.beginPath();
        c.moveTo(-50, 14); c.lineTo(50, 14);
        c.stroke();
        c.fillStyle = '#ffffff';
        for (const sx of [-54, 54]) {
          c.beginPath();
          c.moveTo(sx, 11); c.lineTo(sx + 3, 14); c.lineTo(sx, 17); c.lineTo(sx - 3, 14);
          c.closePath(); c.fill();
        }
        c.restore();

        // 7. Crisp tapered calligraphic anime smoke ribbons + glowing rising embers (ZERO fuzzy blobs!)
        const dt = 0.016;
        const tSec = T * 0.001;
        for (const w of craterWisps) {
          const u = (tSec * w.spd + w.phase) % 1;
          const fade = Math.sin(u * Math.PI) * 0.56 * alpha;
          if (fade < 0.03) continue;
          const bx = cx + w.ox;
          const by = discY + w.oy - u * w.h;
          const steps = 10;
          const left = [], right = [];
          for (let i = 0; i <= steps; i++) {
            const f = i / steps;
            const px = bx + Math.sin(f * 4.4 + u * 5.2 + w.phase) * w.amp * (0.45 + f * 0.65);
            const py = by + 18 - f * 38;
            const hw = w.w * Math.sin(f * Math.PI) * (1 - u * 0.45) * 0.5;
            left.push([px - hw, py]);
            right.push([px + hw, py]);
          }
          c.save();
          c.globalAlpha = fade;
          c.fillStyle = dark ? 'rgba(136, 218, 255, 0.55)' : 'rgba(54, 44, 68, 0.46)';
          c.beginPath();
          c.moveTo(left[0][0], left[0][1]);
          for (let i = 1; i < left.length; i++) c.lineTo(left[i][0], left[i][1]);
          for (let i = right.length - 1; i >= 0; i--) c.lineTo(right[i][0], right[i][1]);
          c.closePath();
          c.fill();
          c.restore();
        }
        for (const em of craterEmbers) {
          em.y = (em.y + em.vy * dt) % 1;
          const fade = Math.sin(em.y * Math.PI) * alpha;
          if (fade < 0.03) continue;
          const px = cx + em.x * (1 - em.y * 0.25) + Math.sin(tSec * 4 + em.phase) * em.sway;
          const py = discY + 8 - em.y * 102;
          const r = em.sz * (1 - em.y * 0.42);
          c.save();
          if (dark) c.globalCompositeOperation = 'lighter';
          c.globalAlpha = fade * 0.94;
          c.fillStyle = em.cyan ? '#58ecff' : '#ffcf38';
          c.beginPath();
          if (em.diamond) {
            c.moveTo(px, py - r * 1.4); c.lineTo(px + r, py); c.lineTo(px, py + r * 1.4); c.lineTo(px - r, py);
            c.closePath();
          } else {
            c.arc(px, py, r, 0, Math.PI * 2);
          }
          c.fill();
          c.restore();
        }
        c.restore();
      }

      // Helper: draw a razor-tapered Sakuga cel ribbon polygon along a polyline
      function strokeSakugaRibbon(c, pts, maxW, col, coreCol, alpha, dark, inkOutline = true) {
        if (pts.length < 3) return;
        const buildPoly = (wMul) => {
          const top = [], bot = [];
          for (let j = 0; j < pts.length; j++) {
            const f = j / (pts.length - 1);
            // Asymmetric sharp spear taper: wider belly near leading head, needle tail!
            const taper = Math.pow(Math.sin(f * Math.PI), 0.72) * (0.55 + 0.55 * Math.sin(f * Math.PI * 0.75));
            const hw = maxW * wMul * taper * 0.5;
            const p0 = pts[Math.max(0, j - 1)];
            const p1 = pts[Math.min(pts.length - 1, j + 1)];
            const tx = p1[0] - p0[0], ty = p1[1] - p0[1];
            const tl = Math.hypot(tx, ty) || 1;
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
          buildPoly(2.15);
          c.globalAlpha = alpha * 0.24;
          c.fillStyle = col;
          c.fill();
        } else if (inkOutline) {
          buildPoly(1.24);
          c.globalAlpha = alpha * 0.84;
          c.fillStyle = '#111a24';
          c.fill();
        }
        buildPoly(1.0);
        c.globalAlpha = alpha * 0.94;
        c.fillStyle = col;
        c.fill();
        if (coreCol) {
          buildPoly(0.36);
          c.globalAlpha = alpha * 0.98;
          c.fillStyle = coreCol;
          c.fill();
        }
      }

      function drawInwardRibbons(c, cx, cy, imp, pinch, T, dark, pass) {
        if (imp <= 0.02) return;
        const t = T * 0.001;
        const scale = 1 - pinch * 0.34;
        const rx = (172 - imp * 16) * scale;
        const ry = (84 - imp * 8) * scale;

        // 5 bold, multi-axis asymmetric Sakuga cyclone blades spiraling tightly around the pill!
        const ribbons = [
          { off: 0.0,       col: '#18d4ff', core: '#f0ffff', w: 12.8, dir:  1, tilt: -0.07, span: 4.0, r0: 1.24, r1: 0.74, ink: true  },
          { off: Math.PI,   col: '#e8194a', core: '#ffefa8', w: 11.6, dir:  1, tilt:  0.08, span: 3.8, r0: 1.20, r1: 0.76, ink: true  },
          { off: 1.45,      col: '#4da0ff', core: '#d8eaff', w:  9.4, dir:  1, tilt: -0.15, span: 3.4, r0: 1.16, r1: 0.78, ink: true  },
          { off: 2.30,      col: '#48ecff', core: '#ffffff', w:  5.8, dir: -1, tilt:  0.12, span: 3.0, r0: 1.12, r1: 0.76, ink: false },
          { off: 4.90,      col: '#ffcf38', core: '#ffffff', w:  4.8, dir:  1, tilt: -0.10, span: 2.7, r0: 1.06, r1: 0.74, ink: false },
        ];

        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        for (const rb of ribbons) {
          const steps = 42;
          const cosT = Math.cos(rb.tilt), sinT = Math.sin(rb.tilt);
          let seg = [];
          const flush = () => {
            if (seg.length >= 3) {
              strokeSakugaRibbon(c, seg, rb.w, rb.col, rb.core, imp, dark, rb.ink);
            }
            seg = [];
          };
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const spiralR = rb.r0 + (rb.r1 - rb.r0) * Math.pow(u, 0.88);
            const ang = rb.off + (u * rb.span + t * (2.6 + imp * 2.1)) * rb.dir;
            const z = Math.sin(ang);
            const want = pass === 'front' ? z >= -0.04 : z <= 0.04;
            if (want) {
              const lx = Math.cos(ang) * rx * spiralR;
              const ly = Math.sin(ang) * ry * spiralR;
              const px = cx + lx * cosT - ly * sinT;
              const py = cy + lx * sinT + ly * cosT;
              seg.push([px, py]);
            } else {
              flush();
            }
          }
          flush();
        }
        c.restore();
      }

      function drawStarburstFlare(c, cx, cy, alpha, T, dark) {
        if (alpha <= 0.01) return;
        c.save();
        c.translate(cx, cy);
        if (dark) c.globalCompositeOperation = 'lighter';
        c.globalAlpha = alpha;

        // 8-point golden-white sunburst spikes erupting behind the pill (State 3 of Concept B v2!)
        const drawRay = (ang, len, wid, col, a) => {
          c.save();
          c.rotate(ang);
          c.globalAlpha = alpha * a;
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(0, -len);
          c.lineTo(wid, 0);
          c.lineTo(0, len);
          c.lineTo(-wid, 0);
          c.closePath();
          c.fill();
          c.restore();
        };
        const pulse = 1 + 0.06 * Math.sin(T * 0.025);
        drawRay(0,           102 * pulse, 22, '#ffcf38', 0.86);
        drawRay(Math.PI / 2, 118 * pulse, 18, '#ffcf38', 0.80);
        drawRay(0.72,         78 * pulse, 13, '#ffe478', 0.72);
        drawRay(-0.72,        78 * pulse, 13, '#ffe478', 0.72);
        drawRay(0,            84 * pulse, 10, '#ffffff', 0.96);
        drawRay(Math.PI / 2,  96 * pulse,  8, '#ffffff', 0.94);
        c.restore();
      }

      function drawCorkscrewTendrils(c, cx, cy, impA, pinch, T, dark, pass) {
        if (impA <= 0.04) return;
        const tSec = T * 0.001;
        const scale = 1 - pinch * 0.30;
        const discY = cy + 78;
        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        for (let ti = 0; ti < 3; ti++) {
          const baseA = tSec * 2.7 + ti * ((Math.PI * 2) / 3);
          const col = ti === 0 ? '#5586f7' : (ti === 1 ? '#18d4ff' : '#ff3868');
          const core = ti === 2 ? '#ffeaa8' : '#f2ffff';
          const segs = 20;
          let seg = [];
          const flush = () => {
            if (seg.length >= 3) strokeSakugaRibbon(c, seg, 6.6, col, core, impA * 0.88, dark, false);
            seg = [];
          };
          for (let s = 0; s <= segs; s++) {
            const u = s / segs; // 0 at floor circle -> 1 swirling around pill flanks
            const a = baseA + u * 2.15;
            const rX = (86 + u * 78) * scale;
            const rY = (24 + u * 18) * scale;
            const py = discY * (1 - u) + (cy + 26) * u + Math.sin(a) * rY * (1 - u * 0.35);
            const px = cx + Math.cos(a) * rX;
            const isFront = Math.sin(a) >= 0 && py > cy + 20;
            const want = pass === 'front' ? isFront : !isFront;
            if (want) seg.push([px, py]);
            else flush();
          }
          flush();
        }
        c.restore();
      }

      function drawShearBlades(c, cx, cy, impA, pinch, T, dark, pass) {
        if (impA <= 0.04) return;
        const tSec = T * 0.001;
        const scale = 1 - pinch * 0.30;
        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        for (const sb of shearBlades) {
          const uLife = (sb.phase + tSec * sb.spd * (0.9 + impA * 0.65)) % 1;
          const fade = Math.sin(uLife * Math.PI) * impA;
          if (fade < 0.05) continue;
          const rShrink = 1.28 - uLife * 0.40; // stays >= 0.88 so blades whip tightly AROUND pill without obscuring text!
          const radX = 158 * sb.rxMul * rShrink * scale;
          const radY = 76 * sb.ryMul * rShrink * scale;
          const aStart = sb.a0 + (tSec * 2.9 + uLife * 2.0) * sb.dir;
          const cosT = Math.cos(sb.tilt), sinT = Math.sin(sb.tilt);
          const midA = aStart + sb.span * 0.5 * sb.dir;
          const isFront = Math.sin(midA) >= 0.08;
          if ((pass === 'front') !== isFront) continue;
          const pts = [];
          const steps = 14;
          for (let s = 0; s <= steps; s++) {
            const f = s / steps;
            const ang = aStart + f * sb.span * sb.dir;
            const rTap = 1.0 - f * 0.14;
            const lx = Math.cos(ang) * radX * rTap;
            const ly = Math.sin(ang) * radY * rTap;
            pts.push([cx + lx * cosT - ly * sinT, cy + lx * sinT + ly * cosT]);
          }
          let col = '#18d4ff', core = '#efffff';
          if (sb.kind === 1) { col = dark ? '#d8f8ff' : '#111a24'; core = dark ? '#ffffff' : null; }
          else if (sb.kind === 2) { col = dark ? '#ff3a6e' : '#e8194a'; core = '#ffefa8'; }
          else if (sb.kind === 3) { col = dark ? '#ffcf38' : '#3f8ae4'; core = '#ffffff'; }
          strokeSakugaRibbon(c, pts, sb.w, col, core, fade * 0.92, dark, false);
        }
        c.restore();
      }

      // Persistent BACK layer: golden rune ring, violet floor disc & cracks, rear inward ribbons, rear tendrils & shear blades, starburst, CONFIRMED crater
      fxBack.addPersistent((c, T, dark) => {
        const [cx, cy] = getCenter();
        const awakeA = mode === 'charge' ? Math.min(1, prog / 0.14) * Math.max(0, 1 - Math.max(0, prog - 0.34) / 0.20) : 0;
        const impA = mode === 'charge' ? Math.min(1, Math.max(0, (prog - 0.32) / 0.20)) : (mode === 'blast' ? Math.max(0, 1 - blastT * 3.5) : 0);
        const pinch = mode === 'charge' ? Math.min(1, Math.max(0, (prog - 0.88) / 0.12)) : 0;

        drawGoldenRuneRing(c, cx, cy, awakeA, T, dark);
        drawVioletFloorDisc(c, cx, cy, impA, T, dark);
        drawConfirmedCrater(c, cx, cy, craterAlpha, T, dark);
        drawCorkscrewTendrils(c, cx, cy, impA, pinch, T, dark, 'back');
        drawShearBlades(c, cx, cy, impA, pinch, T, dark, 'back');
        drawInwardRibbons(c, cx, cy, impA, pinch, T, dark, 'back');
        drawStarburstFlare(c, cx, cy, starburstAlpha, T, dark);
      });

      // Persistent FRONT layer: front corkscrew tendrils, front shear blades, pill outer-bevel compression flares, front cyclone blades, pebbles, tilted rings, cubes
      fxFront.addPersistent((c, T, dark) => {
        const [cx, cy] = getCenter();
        const impA = mode === 'charge' ? Math.min(1, Math.max(0, (prog - 0.32) / 0.20)) : (mode === 'blast' ? Math.max(0, 1 - blastT * 3.5) : 0);
        const pinch = mode === 'charge' ? Math.min(1, Math.max(0, (prog - 0.88) / 0.12)) : 0;

        drawCorkscrewTendrils(c, cx, cy, impA, pinch, T, dark, 'front');
        drawShearBlades(c, cx, cy, impA, pinch, T, dark, 'front');

        // Asymmetric crackling gravitational compression flares hugging the pill's outer bevel (never obscuring text!)
        if (impA > 0.04) {
          const tSec = T * 0.001;
          const scale = 1 - pinch * 0.30;
          c.save();
          if (dark) c.globalCompositeOperation = 'lighter';
          const flareCount = 6;
          for (let i = 0; i < flareCount; i++) {
            const phase = (tSec * 3.8 + i * 0.61) % 1;
            const fade = Math.sin(phase * Math.PI) * impA;
            if (fade < 0.08) continue;
            const side = i % 2 === 0 ? -1 : 1;
            const topBot = (i % 3) - 1; // -1, 0, +1
            const px0 = cx + side * (topBot === 0 ? PILL_W * 0.51 : PILL_W * 0.34 + (i % 3) * 14) * scale;
            const py0 = cy + topBot * (PILL_H * 0.56) * scale;
            const outA = Math.atan2(py0 - cy, px0 - cx) + Math.sin(tSec * 14 + i) * 0.24;
            const len = (24 + 26 * (1 - phase)) * (0.75 + 0.5 * impA);
            const tx = px0 + Math.cos(outA) * len;
            const ty = py0 + Math.sin(outA) * len * 0.72;
            const mx = (px0 + tx) * 0.5 + Math.cos(outA + 1.57) * 7 * side;
            const my = (py0 + ty) * 0.5 + Math.sin(outA + 1.57) * 7 * side;
            strokeSakugaRibbon(
              c,
              [[tx, ty], [mx, my], [px0, py0]],
              4.4,
              i % 2 === 0 ? '#38ecff' : '#ffcf38',
              '#ffffff',
              fade * 0.95,
              dark,
              false
            );
          }
          c.restore();
        }

        // 2. Front pass of twin orbital inward cyan & crimson plasma ribbons
        drawInwardRibbons(c, cx, cy, impA, pinch, T, dark, 'front');

        // 3. 28 jagged dark stone pebbles lifting & spiraling inward into the pill
        const dt = 0.016;
        const wantPeb = mode === 'charge' ? impA : 0;
        for (const p of pebbles) {
          p.alpha += (wantPeb - p.alpha) * 0.14;
          if (p.alpha < 0.02) continue;
          p.ang += p.vAng * (1 + impA * 1.4) * dt;
          p.rad -= p.vIn * (0.65 + impA * 0.85) * dt;
          if (p.rad < 0.06) { p.rad = 0.82 + Math.random() * 0.24; p.ang = Math.random() * Math.PI * 2; }
          p.rot += p.rv * dt;
          const scale = 1 - pinch * 0.34;
          const px = cx + Math.cos(p.ang) * (58 + p.rad * 102) * scale;
          const py = cy + Math.sin(p.ang) * (32 + p.rad * 56) * scale + 6;
          const fade = Math.sin(Math.min(1, p.rad) * Math.PI) * p.alpha;
          const s = p.sz * (0.7 + 0.4 * p.rad);

          c.save();
          c.translate(px, py);
          c.rotate(p.rot);
          c.globalAlpha = fade * 0.94;
          c.fillStyle = dark ? '#3e385c' : '#2a2438';
          c.strokeStyle = dark ? '#66e4ff' : '#17121f';
          c.lineWidth = 1.4;
          c.beginPath();
          c.moveTo(-s, s * 0.32);
          c.lineTo(-s * 0.25, -s * 0.85);
          c.lineTo(s * 0.9, -s * 0.2);
          c.lineTo(s * 0.45, s * 0.78);
          c.closePath();
          c.fill();
          c.stroke();
          c.restore();
        }

        // 4. Opposing +-36 deg tilted glowing cyan-gold 3D shockwave rings on Domain Detonation!
        for (let i = tiltRings.length - 1; i >= 0; i--) {
          const rg = tiltRings[i];
          const u = (T - rg.t0) / rg.dur;
          if (u >= 1) { tiltRings.splice(i, 1); continue; }
          const ease = 1 - Math.pow(1 - u, 2.6);
          const a = (1 - Math.pow(u, 1.5)) * 0.95;
          const rx = rg.rx * (0.52 + ease * 0.95);
          const ry = rg.ry * (0.52 + ease * 0.95);

          c.save();
          c.translate(rg.cx, rg.cy);
          c.rotate(rg.tilt);
          if (dark) c.globalCompositeOperation = 'lighter';
          c.globalAlpha = a;
          c.strokeStyle = '#38e4ff';
          c.lineWidth = 9 * (1 - u * 0.55);
          c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.stroke();
          c.strokeStyle = '#ffcf38';
          c.lineWidth = 4.6 * (1 - u * 0.5);
          c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.stroke();
          c.strokeStyle = '#ffffff';
          c.lineWidth = 1.8;
          c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.stroke();
          c.restore();
        }

        // 5. Flying 3D cobalt-gold debris cubes on Domain Detonation
        for (let i = blastCubes.length - 1; i >= 0; i--) {
          const cb = blastCubes[i];
          const u = (T - cb.t0) / cb.dur;
          if (u >= 1) { blastCubes.splice(i, 1); continue; }
          const ease = 1 - Math.pow(1 - u, 3);
          const px = cb.cx + Math.cos(cb.a) * cb.dist * ease;
          const py = cb.cy + Math.sin(cb.a) * cb.dist * 0.72 * ease - Math.sin(u * Math.PI) * 16;
          const a = 1 - Math.pow(u, 2.2);
          const s = cb.sz * (1 - u * 0.25);

          c.save();
          c.translate(px, py);
          c.rotate(cb.rot0 + cb.rv * u);
          c.globalAlpha = a;
          c.fillStyle = cb.isBlue ? '#6ab8ff' : '#322b48';
          c.strokeStyle = dark ? '#d8fbff' : '#17121f';
          c.lineWidth = 1.6;
          c.fillRect(-s / 2, -s / 2, s, s);
          c.strokeRect(-s / 2, -s / 2, s, s);
          // Facet highlight
          c.fillStyle = cb.isBlue ? '#d4f3ff' : '#ffcf38';
          c.fillRect(-s / 2 + 1, -s / 2 + 1, s * 0.45, s * 0.35);
          c.restore();
        }
      });

      function detonate() {
        ctx.emit('aura-confirm');
        mode = 'blast';
        holding = false;
        demoMode = false;
        blastT = 0;
        starburstAlpha = 1;
        btn.classList.remove('charging', 'imploding');
        btn.style.transform = '';
        if (fillEl) fillEl.style.width = '100%';
        flashHot(cell, 1400);
        setLiveStamp(null);
        setStageHud(3);

        const [cx, cy] = getCenter();
        const el = getElement();
        sound.sealDetonate();
        shake(wrap, 13, 380);
        rgbRecoil(btn);

        fxFront.impactFrame(cx, cy, { rMax: 162, spikes: 32, dur: 520, colors: [el.hex.pri, el.hex.sec, el.hex.light, '#ffffff'] });
        spawnTiltRings(cx, cy);
        spawnBlastCubes(cx, cy);
        fxFront.sparks(cx, cy, { n: 38, speed: 300, dur: 640, colors: el.hex.sparks, debris: true, size: 4.8 });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.35;
          const r = 105 + Math.random() * 35;
          const gold = i % 2 === 0;
          fxFront.bolt(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.72, {
            dur: 300, width: 2.5,
            midColor: gold ? '#ffe878' : '#78f2ff',
            outerColor: gold ? '#e8194a' : '#1854ff',
            outerColorDark: gold ? '#ff9824' : '#38c0ff',
          });
        }
        fxFront.smoke(cx, cy + 72, { n: 10, dur: 980, r: 20, spread: 64, rise: 44, tint: 'cool', delay: 110 });
        spawnSfx(wrap, '破ァァッ!!', { x: cx, y: cy - 98, palette: 'impact', size: 35, tilt: -9, dur: 1100 });

        btn.classList.add('done');
        enEl.textContent = enEl.getRootNode().host?.getAttribute('label') || 'HOLD TO CONFIRM'; // SunUI: keep the label attribute after a reset
        line.textContent = 'DOMAIN DETONATED! Scorched crater stamped CONFIRMED. Click to re-arm.';
        announce('Singularity seal confirmed and detonated');
      }

      function resetSeal() {
        mode = 'rest';
        prog = 0;
        blastT = 0;
        craterAlpha = 0;
        starburstAlpha = 0;
        holding = false;
        demoMode = false;
        demoStandby = 0;
        crackedPopDone = false;
        setLiveStamp(null);
        setStageHud(0);
        btn.classList.remove('charging', 'imploding', 'done');
        btn.style.transform = '';
        if (fillEl) fillEl.style.width = '0%';
        enEl.textContent = enEl.getRootNode().host?.getAttribute('label') || 'HOLD TO CONFIRM'; // SunUI: keep the label attribute after a reset
        aura.p1 = 0;
        aura.level = 0;
        aura.snap(0);
        line.textContent = 'Press and hold to awaken the seal, implode gravity, and detonate.';
      }

      function startHold(quiet = false) {
        if (mode === 'done') {
          resetSeal();
          return;
        }
        if (mode === 'blast') return;
        holding = true;
        mode = 'charge';
        crackedPopDone = false;
        btn.classList.add('charging');
        aura.on = true;
        setStageHud(1);
        flashHot(cell, 2800);
        const [cx, cy] = getCenter();
        if (!quiet) {
          sound.sealAwake();
          spawnSfx(wrap, 'ゴッ!', { x: cx + 98, y: cy - 66, palette: 'solar', size: 25, tilt: -10, dur: 1050 });
        }
        line.textContent = '01 AWAKENING — Golden arcane seal & flames ignited… keep holding!';
      }

      function startDemo() {
        resetSeal();
        demoMode = true;
        demoStandby = 0.25; // brief crisp 0.25s standby frame before Awakening begins
      }

      function stopHold() {
        if (!holding) return;
        holding = false;
        demoMode = false;
        btn.classList.remove('charging', 'imploding');
        btn.style.transform = '';
        setLiveStamp(null);
        if (mode === 'charge' && prog < 1) {
          const [cx, cy] = getCenter();
          fxFront.sparks(cx, cy, { n: 10, speed: 120, dur: 380, colors: ['#5586f7', '#38e4ff'], gravity: 70, size: 2.8 });
          line.textContent = 'Released early — singularity seal draining back to standby.';
        }
      }

      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        demoMode = false;
        btn.setPointerCapture?.(e.pointerId);
        startHold();
      });
      btn.addEventListener('pointerup', stopHold);
      btn.addEventListener('pointercancel', stopHold);
      btn.addEventListener('keydown', (e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          demoMode = false;
          startHold();
        }
      });
      btn.addEventListener('keyup', (e) => {
        if (e.key === ' ' || e.key === 'Enter') stopHold();
      });

      stage.querySelectorAll('.seal-chips .chip[data-sl]').forEach((ch) => {
        ch.addEventListener('click', () => {
          const m = ch.dataset.sl;
          if (m === 'demo') startDemo();
          else if (m === 'reset') resetSeal();
          else if (m === 'awake') { resetSeal(); api.seal.setProgress(0.24); }
          else if (m === 'implode') { resetSeal(); api.seal.setProgress(0.76); }
          else if (m === 'detonate') { resetSeal(); api.seal.setProgress(0.98); detonate(); }
        });
      });

      let prev = performance.now();
      (function sealLoop(now) {
        requestAnimationFrame(sealLoop);
        const dt = Math.min(0.05, (now - prev) / 1000);
        prev = now;

        if (demoMode && mode === 'rest') {
          demoStandby -= dt;
          if (demoStandby <= 0) startHold(false);
        }

        if (mode === 'charge') {
          if (holding) {
            // 3.15s cinematic charge: 0.00->0.38 Awakening (~1.2s), 0.38->1.00 Gravity Implosion (~1.95s)
            prog = Math.min(1, prog + dt / 3.15);
            aura.level = prog;
            aura.p1 = 0;
            aura.on = true;
            if (fillEl) fillEl.style.width = (prog * 100).toFixed(1) + '%';

            const [cx, cy] = getCenter();

            // Transition into Stage 2: GRAVITY IMPLOSION!
            if (prog >= 0.38 && stageIdx < 2) {
              setStageHud(2);
              btn.classList.add('imploding');
              sound.sealImplode();
              shake(wrap, 6, 220);
              setLiveStamp('ゴゴゴゴ!!', { x: cx, y: cy - 96, palette: 'arcane', size: 28, tilt: -8, tremble: 2.3 });
              line.textContent = '02 GRAVITY IMPLOSION — Local floor fracturing, debris pulling inward!';
            }

            if (prog >= 0.68 && !crackedPopDone) {
              crackedPopDone = true;
              spawnSfx(wrap, 'メキメキッ!', { x: cx - 126, y: cy + 44, palette: 'solar', size: 22, tilt: 9, dur: 720 });
            }

            // Escalating intense pill vibration
            const j = prog < 0.38 ? prog * 2.2 : (prog - 0.3) * 5.2;
            btn.style.transform = `translate(${(Math.random() - 0.5) * j}px, ${(Math.random() - 0.5) * j}px) scale(${1 - prog * 0.035})`;

            if (now - lastPulse > Math.max(130, 320 - prog * 180)) {
              lastPulse = now;
              if (prog < 0.38) sound.sealPulse(prog);
            }
            if (prog > 0.42 && now - lastBolt > Math.max(125, 310 - prog * 170)) {
              lastBolt = now;
              const a1 = Math.random() * Math.PI * 2;
              const r1 = 108 + Math.random() * 26;
              fxFront.bolt(
                cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1 * 0.58,
                cx + (Math.random() - 0.5) * 90, cy + (Math.random() - 0.5) * 18,
                { dur: 175, width: 1.7 + prog * 0.9, jag: 0.27, midColor: '#78f2ff', outerColor: '#2a93e6', outerColorDark: '#38c0ff' }
              );
            }
            if (prog >= 1) detonate();
          } else {
            prog = Math.max(0, prog - dt * 1.45);
            aura.level = prog;
            if (fillEl) fillEl.style.width = (prog * 100).toFixed(1) + '%';
            if (prog <= 0.005) {
              mode = 'rest';
              prog = 0;
              aura.on = false;
              setStageHud(0);
            }
          }
        } else if (mode === 'blast') {
          blastT += dt / 0.72;
          craterAlpha = Math.min(1, blastT * 2.0);
          starburstAlpha = Math.max(0, 1 - Math.pow(blastT, 1.35));
          aura.p1 = Math.min(1, blastT);
          aura.snap(1);
          if (blastT >= 1) {
            mode = 'done';
            prog = 0;
            starburstAlpha = 0;
            aura.p1 = 0;
            aura.snap(0);
          }
        } else if (mode === 'done') {
          craterAlpha = 1;
        }
      })(performance.now());

      api.seal = {
        get state() { return mode; },
        get progress() { return prog; },
        demo: startDemo,
        hold: startHold,
        release: stopHold,
        setProgress(p) {
          demoMode = false;
          mode = 'charge';
          holding = true;
          prog = p;
          aura.level = p;
          aura.snap(1);
          if (fillEl) fillEl.style.width = (p * 100).toFixed(1) + '%';
          btn.classList.add('charging');
          const [cx, cy] = getCenter();
          if (p >= 0.38) {
            setStageHud(2);
            btn.classList.add('imploding');
            setLiveStamp('ゴゴゴゴ!!', { x: cx, y: cy - 96, palette: 'arcane', size: 28, tilt: -8, tremble: 2.3 });
          } else {
            setStageHud(1);
            setLiveStamp(null);
          }
        },
        detonate,
        reset: resetSeal,
      };
    })();
  }

  // <aura-hold label="Hold to delete">  ·  aura-confirm when the hold completes
  bridge({ root }) {
    const label = this.getAttribute('label');
    if (label) { root.querySelector('.seal-btn .en').textContent = label; root.querySelector('.seal-btn').setAttribute('aria-label', label); }
  }
}

define('aura-hold', AuraHold);
