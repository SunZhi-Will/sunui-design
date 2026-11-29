// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// VfxEngine: High-DPI Canvas2D procedural Sakuga VFX engine.
// Renders realistic stepped-leader branching lightning, crescent energy slashes,
// hexagonal crystalline barrier shatters, 2-frame B&W impact starbursts, volumetric
// anime smoke, homing ki bolts, debris cubes, and progressive arcane seals.
// SunUI: the original's fixed violet accents turned to cobalt (engine/sunui-skin.ts); element palettes keep their own colours.

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function drawStar4(c, x, y, rLong, rShort, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.beginPath();
  c.moveTo(0, -rLong);
  c.quadraticCurveTo(0, 0, rShort, 0);
  c.quadraticCurveTo(0, 0, 0, rLong);
  c.quadraticCurveTo(0, 0, -rShort, 0);
  c.quadraticCurveTo(0, 0, 0, -rLong);
  c.closePath();
  c.restore();
}

function buildFractalBolt(x1, y1, x2, y2, jag = 0.24, maxBranches = 5) {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const branches = [];
  let branchCount = 0;

  function subdivide(ax, ay, bx, by, disp, depth, pts, level) {
    if (depth <= 0) {
      pts.push([bx, by]);
      return;
    }
    const dx = bx - ax, dy = by - ay;
    const segLen = Math.hypot(dx, dy) || 1;
    const nx = -dy / segLen, ny = dx / segLen;
    // Perpendicular offset + slight longitudinal kink for authentic stepped-leader plasma look
    const off = (Math.random() - 0.5) * disp;
    const along = 0.42 + Math.random() * 0.16;
    const mx = ax + dx * along + nx * off;
    const my = ay + dy * along + ny * off;

    subdivide(ax, ay, mx, my, disp * 0.54, depth - 1, pts, level);

    if (level < 2 && depth >= 2 && branchCount < maxBranches && Math.random() < (level === 0 ? 0.34 : 0.22)) {
      branchCount++;
      const baseAng = Math.atan2(by - ay, bx - ax);
      const forkAng = baseAng + (Math.random() < 0.5 ? -1 : 1) * rnd(0.32, 0.88);
      const forkLen = segLen * rnd(0.55, 1.05) * (level === 0 ? 0.85 : 0.65);
      const fx = mx + Math.cos(forkAng) * forkLen;
      const fy = my + Math.sin(forkAng) * forkLen;
      const bPts = [[mx, my]];
      subdivide(mx, my, fx, fy, disp * 0.58, Math.max(2, depth - 1), bPts, level + 1);
      branches.push({ pts: bPts, level: level + 1 });
    }

    subdivide(mx, my, bx, by, disp * 0.54, depth - 1, pts, level);
  }

  const main = [[x1, y1]];
  subdivide(x1, y1, x2, y2, L * jag * 1.15, 5, main, 0);
  return [{ pts: main, level: 0 }, ...branches];
}

// Single master RAF scheduler for all VfxCanvas instances
const canvases = new Set();
let rafStarted = false;

function masterTick(now) {
  for (const fx of canvases) fx.frame(now);
  requestAnimationFrame(masterTick);
}

export class VfxCanvas {
  constructor(host, { z = 6, bleed = 0 } = {}) {
    this.host = host;
    this.bleed = bleed;
    this.cv = document.createElement('canvas');
    Object.assign(this.cv.style, {
      position: 'absolute',
      left: -bleed + 'px',
      top: -bleed + 'px',
      pointerEvents: 'none',
      zIndex: String(z),
    });
    host.appendChild(this.cv);
    this.ctx = this.cv.getContext('2d');
    this.items = [];
    this.persistent = [];
    this.stepped = false;
    this.dark = false;
    this.dirty = false;
    this.visible = true;

    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver((es) => {
        this.visible = es[0]?.isIntersecting ?? true;
      }, { rootMargin: '120px' }).observe(this.cv);
    }

    canvases.add(this);
    if (!rafStarted) {
      rafStarted = true;
      requestAnimationFrame(masterTick);
    }
  }

  size() {
    const w = this.host.clientWidth + this.bleed * 2;
    const h = this.host.clientHeight + this.bleed * 2;
    const d = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(2, Math.round(w * d));
    const H = Math.max(2, Math.round(h * d));
    if (this.cv.width !== W || this.cv.height !== H) {
      this.cv.width = W;
      this.cv.height = H;
      this.cv.style.width = w + 'px';
      this.cv.style.height = h + 'px';
    }
    this.ctx.setTransform(d, 0, 0, d, this.bleed * d, this.bleed * d);
  }

  add(item) {
    item.t0 = performance.now() + (item.delay || 0);
    this.items.push(item);
    return item;
  }

  addPersistent(drawFn) {
    this.persistent.push(drawFn);
    return () => {
      const i = this.persistent.indexOf(drawFn);
      if (i >= 0) this.persistent.splice(i, 1);
    };
  }

  clear() {
    this.items.length = 0;
    this.dirty = true;
  }

  frame(now) {
    const hasWork = this.items.length > 0 || this.persistent.length > 0;
    if (!hasWork) {
      if (this.dirty) {
        this.size();
        this.ctx.clearRect(-this.bleed, -this.bleed, this.host.clientWidth + this.bleed * 2, this.host.clientHeight + this.bleed * 2);
        this.dirty = false;
      }
      return;
    }
    if (!this.visible && this.items.length === 0) return;

    this.size();
    this.dirty = true;
    const c = this.ctx;
    c.clearRect(-this.bleed, -this.bleed, this.host.clientWidth + this.bleed * 2, this.host.clientHeight + this.bleed * 2);
    const T = this.stepped ? Math.floor(now / 83.33) * 83.33 : now;

    for (const fn of this.persistent) fn(c, T, this.dark);

    this.items = this.items.filter((it) => {
      const k = (T - it.t0) / it.dur;
      if (k >= 1) {
        if (it.onDone && !it._done) {
          it._done = true;
          it.onDone();
        }
        return false;
      }
      if (k >= 0) {
        c.save();
        it.draw(c, clamp(k, 0, 1), T, this.dark);
        c.restore();
      }
      return true;
    });
  }

  // -------------------------------------------------------------------------
  // 1. REALISTIC STEPPED-LEADER BRANCHING LIGHTNING WITH CONTACT NODES
  // -------------------------------------------------------------------------
  bolt(x1, y1, x2, y2, {
    dur = 270,
    width = 2.6,
    jag = 0.22,
    coreColor = '#ffffff',
    midColor = '#66e4ff',
    outerColor = '#2542e8',
    outerColorDark = '#3a86ff',
    anchorFlare = true,
    taper = 'both', // 'both' | 'tip' | 'none'
    delay = 0,
  } = {}) {
    let paths = buildFractalBolt(x1, y1, x2, y2, jag, 5);
    let lastRe = 0;

    // Realistic double-strike lightning strobe envelope:
    // blinding initial strike -> dim -> sudden re-strike -> ionized fadeout
    const strobe = (k) => {
      if (k < 0.14) return 1.0;
      if (k < 0.25) return 0.28;
      if (k < 0.40) return 0.96;
      if (k < 0.56) return 0.42;
      if (k < 0.66) return 0.78;
      return Math.max(0, (1 - (k - 0.66) / 0.34) * 0.72);
    };

    return this.add({
      dur,
      delay,
      draw(c, k, T, dark) {
        if (T - lastRe > 72 && k > 0.22 && k < 0.72 && Math.random() < 0.65) {
          paths = buildFractalBolt(x1, y1, x2, y2, jag * 1.08, 4);
          lastRe = T;
        }
        const a = strobe(k);
        if (a <= 0.01) return;

        c.lineCap = 'round';
        c.lineJoin = 'round';

        const drawPass = (strokeStyle, multW, alphaMult, comp = 'source-over') => {
          c.save();
          c.globalCompositeOperation = comp;
          c.strokeStyle = strokeStyle;
          for (const { pts, level } of paths) {
            const n = pts.length - 1;
            const lvScale = level === 0 ? 1.0 : level === 1 ? 0.52 : 0.30;
            for (let i = 0; i < n; i++) {
              const u = (i + 0.5) / n;
              let tap = 1.0;
              if (level > 0 || taper === 'tip') {
                tap = Math.max(0.18, 1.0 - u * 0.85);
              } else if (taper === 'both') {
                tap = 0.58 + 0.52 * Math.sin(u * Math.PI);
              }
              const w = Math.max(0.45, width * lvScale * tap * multW);
              c.globalAlpha = clamp(a * alphaMult * (level === 0 ? 1 : 0.82), 0, 1);
              c.lineWidth = w;
              c.beginPath();
              c.moveTo(pts[i][0], pts[i][1]);
              c.lineTo(pts[i + 1][0], pts[i + 1][1]);
              c.stroke();
            }
          }
          c.restore();
        };

        if (dark) {
          drawPass(outerColorDark, 4.6, 0.17, 'lighter');
          drawPass(midColor, 2.0, 0.56, 'lighter');
          drawPass(coreColor, 0.72, 1.0, 'lighter');
        } else {
          // Razor-sharp high-voltage anime lightning on Warm Paper:
          // subtle atmospheric blue corona + crisp cobalt channel + hair-thin blazing white core
          drawPass(outerColor, 3.6, 0.11, 'source-over');
          drawPass(outerColor, 1.65, 0.72, 'source-over');
          drawPass(midColor, 1.05, 0.94, 'source-over');
          drawPass(coreColor, 0.48, 1.0, 'source-over');
        }

        // Anchor contact star flares where the arc bites into the UI rim
        if (anchorFlare && k < 0.65) {
          const fs = (1 - k / 0.65) * a;
          const pts = [[x1, y1], [x2, y2]];
          for (const [ax, ay] of pts) {
            c.save();
            c.globalCompositeOperation = dark ? 'lighter' : 'source-over';
            c.globalAlpha = fs * 0.65;
            c.fillStyle = dark ? midColor : outerColor;
            drawStar4(c, ax, ay, 9 * fs + 3, 2.2 * fs + 0.8, 0.2);
            c.fill();
            c.globalAlpha = fs;
            c.fillStyle = '#ffffff';
            drawStar4(c, ax, ay, 5.5 * fs + 2, 1.3 * fs + 0.5, 0.2);
            c.fill();
            c.restore();
          }
        }
      },
    });
  }

  // -------------------------------------------------------------------------
  // 2. SAKUGA CRESCENT ENERGY SLASH (TABS, CHECKBOX, TOAST DISMISS)
  // -------------------------------------------------------------------------
  slash(x1, y1, x2, y2, {
    dur = 280,
    bend = -28,
    width = 16,
    color = '#e8194a',
    midColor = '#ffbe2e',
    coreColor = '#ffffff',
    inkColor = '#2a0918',
    delay = 0,
  } = {}) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = x2 - x1, dy = y2 - y1;
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const cx = mx + nx * bend, cy = my + ny * bend;

    const ptAt = (u) => {
      const iu = 1 - u;
      return [
        iu * iu * x1 + 2 * iu * u * cx + u * u * x2,
        iu * iu * y1 + 2 * iu * u * cy + u * u * y2,
      ];
    };
    const normAt = (u) => {
      const tx = 2 * (1 - u) * (cx - x1) + 2 * u * (x2 - cx);
      const ty = 2 * (1 - u) * (cy - y1) + 2 * u * (y2 - cy);
      const tl = Math.hypot(tx, ty) || 1;
      return [-ty / tl, tx / tl];
    };

    const drawRibbon = (c, u0, u1, maxW, fill) => {
      const steps = 18;
      const top = [], bot = [];
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const u = u0 + (u1 - u0) * f;
        const [px, py] = ptAt(u);
        const [nnx, nny] = normAt(u);
        // Taper sharply at both ends, swell dramatically slightly ahead of middle (anime blade sweep!)
        const profile = Math.pow(Math.sin(f * Math.PI), 0.72) * (0.65 + 0.55 * f);
        const hw = maxW * profile * 0.5;
        top.push([px + nnx * hw, py + nny * hw]);
        bot.push([px - nnx * hw, py - nny * hw]);
      }
      c.beginPath();
      c.moveTo(top[0][0], top[0][1]);
      for (let i = 1; i < top.length; i++) c.lineTo(top[i][0], top[i][1]);
      for (let i = bot.length - 1; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]);
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    };

    return this.add({
      dur,
      delay,
      draw(c, k, _T, dark) {
        // Head rockets ahead quickly, tail chases and whips closed
        const head = clamp(Math.pow(k * 1.45, 0.55), 0, 1);
        const tail = clamp((k - 0.16) / 0.84, 0, 1);
        const fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        if (head - tail < 0.02) return;

        const curW = width * (1 - k * 0.45);
        c.save();
        if (dark) {
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = fade * 0.35;
          drawRibbon(c, tail, head, curW * 2.1, color);
        } else {
          c.globalAlpha = fade * 0.25;
          drawRibbon(c, tail, head, curW * 1.75, color);
          c.globalAlpha = fade * 0.75;
          drawRibbon(c, tail, head, curW * 1.15, inkColor);
        }
        c.globalAlpha = fade * 0.96;
        drawRibbon(c, tail, head, curW, color);
        c.globalAlpha = fade;
        drawRibbon(c, tail, head, curW * 0.62, midColor);
        drawRibbon(c, tail, head, curW * 0.32, coreColor);
        c.restore();
      },
    });
  }

  // -------------------------------------------------------------------------
  // 3. HEXAGONAL CRYSTALLINE GUARD-BARRIER SHATTER (CHECKBOX OVERDRIVE)
  // -------------------------------------------------------------------------
  hexShatter(x, y, radius = 34, { dur = 580, delay = 0 } = {}) {
    // Pre-build 14 irregular crystal shards tiled radially around the hex barrier
    const shards = [];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + rnd(-0.1, 0.1);
      const a1 = a0 + rnd(0.28, 0.56);
      const rIn = rnd(0.15, 0.48) * radius;
      const rOut = rnd(0.75, 1.12) * radius;
      const midA = (a0 + a1) / 2;
      const dist0 = (rIn + rOut) * 0.5;
      const px0 = Math.cos(midA) * dist0;
      const py0 = Math.sin(midA) * dist0;
      // Local vertices around shard centroid
      const poly = [
        [Math.cos(a0) * rIn - px0, Math.sin(a0) * rIn - py0],
        [Math.cos(a0) * rOut - px0, Math.sin(a0) * rOut - py0],
        [Math.cos(a1) * rOut - px0, Math.sin(a1) * rOut - py0],
        [Math.cos(a1) * rIn - px0, Math.sin(a1) * rIn - py0],
      ];
      shards.push({
        px0, py0, poly,
        vx: Math.cos(midA) * rnd(110, 235),
        vy: Math.sin(midA) * rnd(110, 235) - rnd(20, 65),
        rotSpd: rnd(-11, 11),
        flipSpd: rnd(5, 13),
        tint: i % 3 === 0 ? '#a8f8ff' : i % 3 === 1 ? '#3ee0ff' : '#a8d3ff',
      });
    }

    // Internal fracture crack spokes
    const cracks = [...Array(7)].map((_, i) => {
      const a = (i / 7) * Math.PI * 2 + rnd(-0.2, 0.2);
      const pts = [[0, 0]];
      let r = 0;
      for (let s = 1; s <= 3; s++) {
        r = (s / 3) * radius;
        const aa = a + rnd(-0.22, 0.22);
        pts.push([Math.cos(aa) * r, Math.sin(aa) * r]);
      }
      return pts;
    });

    return this.add({
      dur,
      delay,
      draw(c, k, _T, dark) {
        if (k < 0.24) {
          // Phase 1: Glowing hexagonal shield flashes & cracks violently!
          const p = k / 0.24;
          c.save();
          c.translate(x, y);
          c.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
            const px = Math.cos(a) * radius * (0.94 + 0.1 * p);
            const py = Math.sin(a) * radius * (0.94 + 0.1 * p);
            i === 0 ? c.moveTo(px, py) : c.lineTo(px, py);
          }
          c.closePath();
          c.fillStyle = dark ? 'rgba(56, 224, 255, 0.24)' : 'rgba(32, 190, 240, 0.22)';
          c.fill();
          c.strokeStyle = dark ? '#7ef4ff' : '#1680c8';
          c.lineWidth = 2.6;
          c.stroke();

          // Luminous fracture lines shooting outward from impact point
          c.strokeStyle = '#ffffff';
          c.lineWidth = 2.2;
          for (const pts of cracks) {
            c.beginPath();
            c.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0] * (0.4 + 0.65 * p), pts[i][1] * (0.4 + 0.65 * p));
            c.stroke();
          }
          c.restore();
          return;
        }

        // Phase 2: Rotating translucent 3D-foreshortened crystal shards explode outward!
        const pk = (k - 0.24) / 0.76;
        const t = pk * (dur * 0.76) / 1000;
        const fade = pk < 0.55 ? 1 : 1 - (pk - 0.55) / 0.45;
        const drag = (1 - Math.exp(-t * 3.8)) / 3.8;

        for (const s of shards) {
          const sx = x + s.px0 + s.vx * drag;
          const sy = y + s.py0 + s.vy * drag + 220 * t * t;
          const rot = s.rotSpd * t;
          const scaleY = 0.28 + 0.72 * Math.abs(Math.cos(s.flipSpd * t));

          c.save();
          c.translate(sx, sy);
          c.rotate(rot);
          c.scale(1, scaleY);
          c.globalAlpha = fade * 0.92;
          c.beginPath();
          c.moveTo(s.poly[0][0], s.poly[0][1]);
          for (let i = 1; i < s.poly.length; i++) c.lineTo(s.poly[i][0], s.poly[i][1]);
          c.closePath();
          c.fillStyle = s.tint;
          c.fill();
          // Bright crystalline facet edge + crisp dark refraction line on light paper
          c.strokeStyle = dark ? '#ffffff' : '#1b3b72';
          c.lineWidth = 1.4;
          c.stroke();
          c.restore();
        }
      },
    });
  }

  // -------------------------------------------------------------------------
  // 4. UPGRADE 02 · SAKUGA 2-FRAME POLAR SPEED-LINE IMPACT FLASH + REFRACTIVE GLASS SHOCKWAVE
  // Inspired by MirzaBeig/Anime-Speed-Lines & GarrettGunnell/Post-Processing:
  // Frame 1-2: Localized high-contrast B&W polar manga speed lines + jagged ink starburst
  //            + neon elemental shock ring + crackling electric fracture bolts!
  // Frame 3+:  Expanding chromatic glass shockwave bubble (warped lens grid + RGB rim split)
  //            + diagonal cel smoke wisps + drifting bokeh embers!
  // -------------------------------------------------------------------------
  impactFrame(x, y, { rMax = 136, spikes = 28, dur = 480, colors = ['#24f0ff', '#4d83ff', '#ffca2c', '#ffffff'], delay = 0 } = {}) {
    const rays = [...Array(spikes)].map((_, i) => {
      const a = (i / spikes) * Math.PI * 2 + rnd(-0.08, 0.08);
      return {
        a,
        len: rnd(0.56, 1.06),
        w: rnd(0.028, 0.074),
        col: colors[i % colors.length],
      };
    });
    const speedLines = [...Array(56)].map((_, i) => ({
      a: (i / 56) * Math.PI * 2 + rnd(-0.025, 0.025),
      inR: rnd(0.32, 0.62),
      w: rnd(0.010, 0.036),
    }));
    const cracks = [...Array(4)].map((_, i) => {
      const baseA = i * (Math.PI * 0.5) + rnd(-0.35, 0.35);
      const pts = [];
      for (let s = 0; s <= 6; s++) {
        const u = s / 6;
        const a = baseA + (s > 0 && s < 6 ? rnd(-0.22, 0.22) : 0);
        pts.push({ a, r: u * 0.96 });
      }
      return pts;
    });
    const embers = [...Array(14)].map(() => ({
      a: rnd(0, Math.PI * 2),
      dist0: rnd(0.28, 0.62),
      dist1: rnd(0.88, 1.28),
      sz: rnd(2.2, 5.2),
      col: colors[Math.floor(rnd(0, colors.length))],
    }));

    return this.add({
      dur,
      delay,
      draw(c, k, _T, dark) {
        const priCol = colors[0] || '#24f0ff';
        const secCol = colors[1] || '#4d83ff';
        const goldCol = colors[2] || '#ffca2c';

        // BEAT 2 · FRAMES 1–2 (k < 0.24): Stark B&W Polar Manga Speed Lines + Elemental Halo + Cracks!
        if (k < 0.24) {
          const invertPhase = k < 0.12;
          const pop = 0.84 + 0.20 * (k / 0.24);
          const R = rMax * pop;

          c.save();
          c.translate(x, y);
          // Localized circular impact clip so the flash punches dramatically without covering the whole page
          c.beginPath();
          c.arc(0, 0, R, 0, Math.PI * 2);
          c.clip();

          // Stark high-contrast impact backdrop
          c.fillStyle = invertPhase ? '#ffffff' : '#0a0b14';
          c.fillRect(-R, -R, R * 2, R * 2);

          // 56 razor-sharp polar manga speed-line wedges converging from perimeter to core
          c.fillStyle = invertPhase ? '#080912' : '#ffffff';
          for (const sl of speedLines) {
            const rIn = R * sl.inR;
            c.beginPath();
            c.moveTo(Math.cos(sl.a - sl.w) * (R * 1.05), Math.sin(sl.a - sl.w) * (R * 1.05));
            c.lineTo(Math.cos(sl.a) * rIn, Math.sin(sl.a) * rIn);
            c.lineTo(Math.cos(sl.a + sl.w) * (R * 1.05), Math.sin(sl.a + sl.w) * (R * 1.05));
            c.closePath();
            c.fill();
          }

          // Jagged high-contrast anime impact explosion silhouette
          c.beginPath();
          for (let i = 0; i < spikes; i++) {
            const r1 = rays[i];
            const outerR = R * r1.len * 0.88;
            const innerR = R * (i % 2 === 0 ? 0.24 : 0.34);
            const aMid = r1.a + Math.PI / spikes;
            const ox = Math.cos(r1.a) * outerR, oy = Math.sin(r1.a) * outerR;
            const ix = Math.cos(aMid) * innerR, iy = Math.sin(aMid) * innerR;
            i === 0 ? c.moveTo(ox, oy) : c.lineTo(ox, oy);
            c.lineTo(ix, iy);
          }
          c.closePath();
          c.fillStyle = invertPhase ? '#080912' : '#ffffff';
          c.fill();

          // Blinding inner white/inverted impact burst core
          c.beginPath();
          c.arc(0, 0, R * (invertPhase ? 0.28 : 0.22), 0, Math.PI * 2);
          c.fillStyle = invertPhase ? '#ffffff' : '#080912';
          c.fill();

          // Luminous elemental neon shock ring slicing cleanly over the stark B&W speed lines!
          c.save();
          c.strokeStyle = priCol;
          c.lineWidth = 6.5;
          c.shadowColor = priCol;
          c.shadowBlur = 22;
          c.beginPath();
          c.arc(0, 0, R * 0.62, 0, Math.PI * 2);
          c.stroke();
          c.strokeStyle = '#ffffff';
          c.lineWidth = 2.0;
          c.stroke();
          c.restore();

          // Crackling jagged white/elemental fracture lightning cutting across the impact frame!
          c.save();
          c.strokeStyle = '#ffffff';
          c.shadowColor = priCol;
          c.shadowBlur = 12;
          c.lineWidth = 2.6;
          c.lineJoin = 'miter';
          for (const pts of cracks) {
            c.beginPath();
            for (let i = 0; i < pts.length; i++) {
              const px = Math.cos(pts[i].a) * R * pts[i].r;
              const py = Math.sin(pts[i].a) * R * pts[i].r;
              i === 0 ? c.moveTo(px, py) : c.lineTo(px, py);
            }
            c.stroke();
          }
          c.restore();

          c.restore();
          return;
        }

        // BEAT 3 · AFTERMATH (k >= 0.24): Chromatic Refractive Glass Shockwave Bubble + Ember Drift!
        const pk = (k - 0.24) / 0.76;
        const ease = 1 - Math.pow(1 - pk, 3);
        const fade = Math.pow(1 - pk, 1.25);
        const bubR = rMax * (0.44 + 0.72 * ease);

        c.save();
        c.translate(x, y);

        // 1. Subtle warped refractive lens-grid curves inside the glass shockwave sphere!
        if (fade > 0.08) {
          c.save();
          c.beginPath();
          c.arc(0, 0, bubR, 0, Math.PI * 2);
          c.clip();

          // Subtle luminous spherical glass interior gradient
          const gIn = c.createRadialGradient(0, 0, bubR * 0.52, 0, 0, bubR);
          gIn.addColorStop(0, 'rgba(255,255,255,0)');
          gIn.addColorStop(0.76, dark ? 'rgba(255,255,255,0.03)' : 'rgba(16, 19, 38,0.02)');
          gIn.addColorStop(0.94, priCol);
          gIn.addColorStop(1, 'rgba(255,255,255,0)');
          c.globalAlpha = fade * (dark ? 0.24 : 0.14);
          c.fillStyle = gIn;
          c.fillRect(-bubR, -bubR, bubR * 2, bubR * 2);

          // Warped fisheye refractive grid lines bending cleanly across the shockwave lens!
          c.strokeStyle = dark ? 'rgba(180, 232, 255, 0.22)' : 'rgba(32, 36, 68, 0.12)';
          c.lineWidth = 1;
          c.globalAlpha = fade * (1 - pk * 0.5);
          const step = Math.max(18, bubR * 0.26);
          for (let g = -bubR; g <= bubR; g += step) {
            const bend = (g / bubR) * bubR * 0.22 * (1 - pk * 0.4);
            c.beginPath();
            c.moveTo(-bubR, g);
            c.quadraticCurveTo(0, g + bend, bubR, g);
            c.stroke();
            c.beginPath();
            c.moveTo(g, -bubR);
            c.quadraticCurveTo(g + bend, 0, g, bubR);
            c.stroke();
          }

          // Diagonal translucent anime cel smoke wisp drifting across the glass sphere
          c.save();
          c.rotate(-0.62);
          const smGrad = c.createLinearGradient(-bubR, 0, bubR, 0);
          smGrad.addColorStop(0, 'rgba(255,255,255,0)');
          smGrad.addColorStop(0.5, dark ? 'rgba(220,235,255,0.28)' : 'rgba(60,55,88,0.14)');
          smGrad.addColorStop(1, 'rgba(255,255,255,0)');
          c.globalAlpha = fade * 0.65;
          c.fillStyle = smGrad;
          c.beginPath();
          c.ellipse(bubR * 0.15 * pk, -bubR * 0.08, bubR * 0.85, 11 * (1 - pk * 0.4), 0, 0, Math.PI * 2);
          c.fill();
          c.restore();

          c.restore();
        }

        // 2. Chromatic RGB Dispersion Shockwave Bubble Rim (shifted cyan/magenta/gold Fresnel edges!)
        if (dark) c.globalCompositeOperation = 'lighter';
        const rimW = Math.max(1.2, (7.5 - 5.5 * pk));
        // Shifted secondary chromatic edge (inner-offset)
        c.globalAlpha = fade * (dark ? 0.72 : 0.48);
        c.strokeStyle = secCol;
        c.lineWidth = rimW * 0.85;
        c.beginPath();
        c.arc(2.4 * (1 - pk * 0.5), 1.6 * (1 - pk * 0.5), Math.max(2, bubR - 2.2), 0, Math.PI * 2);
        c.stroke();

        // Outer primary luminous refractive glass edge
        c.globalAlpha = fade * (dark ? 0.92 : 0.72);
        c.strokeStyle = priCol;
        c.lineWidth = rimW;
        if (dark) { c.shadowColor = priCol; c.shadowBlur = 14; }
        c.beginPath();
        c.arc(0, 0, bubR, 0, Math.PI * 2);
        c.stroke();

        // Razor white Fresnel glass specular arcs (upper-left & lower-right)
        c.shadowBlur = 0;
        c.globalAlpha = fade * 0.88;
        c.strokeStyle = '#ffffff';
        c.lineWidth = Math.max(1.0, rimW * 0.36);
        c.beginPath();
        c.arc(0, 0, bubR - 0.5, -Math.PI * 0.82, -Math.PI * 0.24);
        c.stroke();
        c.beginPath();
        c.arc(0, 0, bubR - 0.5, Math.PI * 0.16, Math.PI * 0.64);
        c.stroke();

        // 3. Fast fading inner luminous speed rays (first half of aftermath)
        if (pk < 0.55) {
          const rk = pk / 0.55;
          for (let i = 0; i < rays.length; i += 2) {
            const r = rays[i];
            const rStart = rMax * (0.22 + 0.48 * rk);
            const rEnd = rMax * r.len * (0.68 + 0.38 * rk);
            const hw = r.w * (1 - rk * 0.75);
            c.globalAlpha = (1 - rk) * 0.68;
            c.beginPath();
            c.moveTo(Math.cos(r.a - hw) * rStart, Math.sin(r.a - hw) * rStart);
            c.lineTo(Math.cos(r.a) * rEnd, Math.sin(r.a) * rEnd);
            c.lineTo(Math.cos(r.a + hw) * rStart, Math.sin(r.a + hw) * rStart);
            c.closePath();
            c.fillStyle = r.col;
            c.fill();
          }
        }

        // 4. Drifting elongated golden/elemental bokeh embers around the glass shockwave
        for (const e of embers) {
          const dist = rMax * (e.dist0 + (e.dist1 - e.dist0) * ease);
          const ex = Math.cos(e.a) * dist;
          const ey = Math.sin(e.a) * dist - pk * 14;
          c.save();
          c.translate(ex, ey);
          c.rotate(e.a);
          c.globalAlpha = fade * 0.92;
          c.fillStyle = e.col;
          c.beginPath();
          c.ellipse(0, 0, e.sz * 1.45, e.sz * 0.58, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.ellipse(0, 0, e.sz * 0.65, e.sz * 0.25, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }

        c.restore();
      },
    });
  }

  // -------------------------------------------------------------------------
  // 4B. ANTICIPATION SPACE-COMPRESSION ARCS Panel 1!)
  // Concentric twin gravitational compression waves pulling inward on both sides of a pill
  // -------------------------------------------------------------------------
  compressRings(x, y, { hw = 74, hh = 26, dur = 360, pri = '#24f0ff', sec = '#4d83ff', delay = 0 } = {}) {
    return this.add({
      dur,
      delay,
      draw(c, k, _T, dark) {
        const pull = 1 - Math.pow(k, 1.5);
        const alpha = Math.sin(k * Math.PI) * (dark ? 0.82 : 0.62);
        if (alpha <= 0.01) return;
        c.save();
        c.translate(x, y);
        if (dark) c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const pad = (12 + i * 16) * (0.28 + 0.72 * pull);
          const rx = hw + pad;
          const ry = hh + pad * 0.85;
          c.globalAlpha = alpha * (1 - i * 0.25);
          c.strokeStyle = i % 2 === 0 ? pri : sec;
          c.lineWidth = Math.max(1.1, 2.4 - i * 0.5);
          // Left inward compression parenthesis
          c.beginPath();
          c.ellipse(0, 0, rx, ry, 0, Math.PI * 0.64, Math.PI * 1.36);
          c.stroke();
          // Right inward compression parenthesis
          c.beginPath();
          c.ellipse(0, 0, rx, ry, 0, -Math.PI * 0.36, Math.PI * 0.36);
          c.stroke();
        }
        c.restore();
      },
    });
  }

  // -------------------------------------------------------------------------
  // 5. ANISOTROPIC SHOCKWAVE RING (CIRCULAR OR TILTED PERSPECTIVE WAVE)
  // -------------------------------------------------------------------------
  ring(x, y, {
    r0 = 12,
    r1 = 96,
    dur = 380,
    color = '#ffbe2e',
    outerColor = '#e8194a',
    width = 8,
    aspect = 1.0,
    tilt = 0,
    delay = 0,
  } = {}) {
    return this.add({
      dur,
      delay,
      draw(c, k, _T, dark) {
        const ease = 1 - Math.pow(1 - k, 3);
        const r = r0 + (r1 - r0) * ease;
        const w = Math.max(0.8, width * (1 - k * 0.88));
        const a = 1 - k * k;

        c.save();
        c.translate(x, y);
        c.rotate(tilt);
        c.scale(1, aspect);
        if (dark) c.globalCompositeOperation = 'lighter';

        c.beginPath();
        c.arc(0, 0, r, 0, Math.PI * 2);

        // Soft outer luminous bloom (sleeker on light paper so it stays crisp and translucent)
        const paperThin = dark ? 1.0 : 0.68;
        c.strokeStyle = outerColor;
        c.globalAlpha = a * (dark ? 0.34 : 0.20);
        c.lineWidth = w * 2.4 * paperThin;
        c.stroke();

        // Crisp colored plasma shell
        c.strokeStyle = color;
        c.globalAlpha = a * (dark ? 0.94 : 0.85);
        c.lineWidth = w * 1.05 * paperThin;
        c.stroke();

        // Incandescent white-hot inner edge
        c.strokeStyle = '#ffffff';
        c.globalAlpha = a;
        c.lineWidth = Math.max(0.8, w * 0.36 * paperThin);
        c.stroke();
        c.restore();
      },
    });
  }

  // -------------------------------------------------------------------------
  // 6. MOTION-STRETCHED ANIME SPARKS & DEBRIS CUBES
  // -------------------------------------------------------------------------
  sparks(x, y, {
    n = 16,
    speed = 240,
    dur = 520,
    colors = ['#ffbe2e', '#ff2855', '#34d8ff', '#ffffff'],
    dir = 0,
    spread = Math.PI * 2,
    size = 4.5,
    gravity = 190,
    debris = false,
    delay = 0,
  } = {}) {
    const ps = [...Array(n)].map((_, i) => {
      const ang = dir + rnd(-spread / 2, spread / 2);
      const spd = speed * rnd(0.38, 1.15);
      return {
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        col: colors[i % colors.length],
        sz: size * rnd(0.65, 1.35),
        rot: rnd(0, Math.PI * 2),
        rotV: rnd(-10, 10),
        isCube: debris && i % 3 === 0,
      };
    });

    return this.add({
      dur,
      delay,
      draw(c, k, _T, dark) {
        const t = (k * dur) / 1000;
        const dragRate = 3.4;
        const dragDist = (1 - Math.exp(-t * dragRate)) / dragRate;
        const velFactor = Math.exp(-t * dragRate);
        const fade = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;

        c.save();
        for (const p of ps) {
          const px = x + p.vx * dragDist;
          const py = y + p.vy * dragDist + 0.5 * gravity * t * t;

          if (p.isCube) {
            // Iconic rotating angular impact debris cube!
            const s = p.sz * 1.45 * (1 - k * 0.55);
            c.save();
            c.translate(px, py);
            c.rotate(p.rot + p.rotV * t);
            c.globalAlpha = fade;
            c.fillStyle = dark ? '#2a3048' : '#262033';
            c.fillRect(-s * 0.5, -s * 0.5, s, s * 0.72);
            c.fillStyle = p.col;
            c.fillRect(-s * 0.5, -s * 0.5, s, s * 0.26);
            c.restore();
            continue;
          }

          // Motion-stretched glowing spark streak
          const vxNow = p.vx * velFactor;
          const vyNow = p.vy * velFactor + gravity * t;
          const tailLen = 0.042;
          const tx = px - vxNow * tailLen;
          const ty = py - vyNow * tailLen;

          c.save();
          if (dark) c.globalCompositeOperation = 'lighter';
          c.lineCap = 'round';
          // Outer streak glow
          c.strokeStyle = p.col;
          c.globalAlpha = fade * (dark ? 0.5 : 0.4);
          c.lineWidth = p.sz * 1.65 * (1 - k * 0.5);
          c.beginPath();
          c.moveTo(tx, ty);
          c.lineTo(px, py);
          c.stroke();

          // Vivid mid streak
          c.globalAlpha = fade * 0.95;
          c.lineWidth = p.sz * 0.85 * (1 - k * 0.5);
          c.stroke();

          // White-hot leading head
          c.strokeStyle = '#ffffff';
          c.globalAlpha = fade;
          c.lineWidth = Math.max(0.8, p.sz * 0.38 * (1 - k * 0.5));
          c.beginPath();
          c.moveTo((tx + px) * 0.5, (ty + py) * 0.5);
          c.lineTo(px, py);
          c.stroke();
          c.restore();
        }
        c.restore();
      },
    });
  }

  // -------------------------------------------------------------------------
  // 7. VOLUMETRIC CEL-COMPOSITED ANIME SMOKE BILLOWS
  // -------------------------------------------------------------------------
  smoke(x, y, { n = 8, dur = 760, r = 14, spread = 24, rise = 44, tint = 'cool', delay = 0 } = {}) {
    const puffs = [...Array(n)].map((_, i) => {
      const a = (i / n) * Math.PI * 2 + rnd(-0.35, 0.35);
      return {
        ox: Math.cos(a) * rnd(0.25, 1) * spread,
        oy: Math.sin(a) * rnd(0.2, 0.8) * spread * 0.6,
        vx: Math.cos(a) * rnd(18, 52),
        vy: -rnd(rise * 0.55, rise * 1.25),
        r: r * rnd(0.75, 1.38),
        phase: rnd(0, 6.28),
      };
    });

    return this.add({
      dur,
      delay,
      draw(c, k, _T, dark) {
        const t = (k * dur) / 1000;
        const swell = k < 0.28 ? 0.45 + (k / 0.28) * 0.72 : 1.17 + (k - 0.28) * 0.32;
        const fade = k < 0.32 ? k / 0.32 : Math.pow(1 - (k - 0.32) / 0.68, 1.35);

        for (const p of puffs) {
          const px = x + p.ox + p.vx * t * 0.75 + Math.sin(t * 4 + p.phase) * 3;
          const py = y + p.oy + p.vy * t;
          const rad = p.r * swell;

          // Layered two-tone anime vapor puff: soft shaded core + warm top-lit rim
          const g = c.createRadialGradient(px - rad * 0.25, py - rad * 0.28, rad * 0.08, px, py, rad);
          if (dark) {
            const cHi = tint === 'spectral' ? `rgba(180, 245, 225, ${0.55 * fade})` : `rgba(206, 209, 232, ${0.52 * fade})`;
            const cLo = tint === 'spectral' ? `rgba(74, 83, 155, ${0.28 * fade})` : `rgba(108, 102, 134, ${0.26 * fade})`;
            g.addColorStop(0, cHi);
            g.addColorStop(0.62, cLo);
            g.addColorStop(1, 'rgba(80, 76, 110, 0)');
          } else {
            const cHi = tint === 'spectral' ? `rgba(145, 210, 194, ${0.65 * fade})` : `rgba(220, 214, 228, ${0.72 * fade})`;
            const cLo = tint === 'spectral' ? `rgba(96, 84, 136, ${0.42 * fade})` : `rgba(132, 124, 148, ${0.42 * fade})`;
            g.addColorStop(0, cHi);
            g.addColorStop(0.65, cLo);
            g.addColorStop(1, 'rgba(120, 112, 138, 0)');
          }
          c.fillStyle = g;
          c.beginPath();
          c.arc(px, py, rad, 0, Math.PI * 2);
          c.fill();
        }
      },
    });
  }

  // -------------------------------------------------------------------------
  // 8. HOMING CURVED KI BOLTS + HIT-SPARK DOME (RADIO GROUP)
  // -------------------------------------------------------------------------
  homingBolt(x1, y1, x2, y2, {
    dur = 300,
    bend = 55,
    color = '#ff2454',
    midColor = '#ffbe2e',
    onHit = null,
    delay = 0,
  } = {}) {
    const dx = x2 - x1, dy = y2 - y1;
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L, ny = dx / L;
    const c1x = x1 + dx * 0.28 + nx * bend;
    const c1y = y1 + dy * 0.28 + ny * bend;
    const c2x = x1 + dx * 0.72 + nx * (bend * 0.55);
    const c2y = y1 + dy * 0.72 + ny * (bend * 0.55);

    const pt = (u) => {
      const iu = 1 - u;
      return [
        iu * iu * iu * x1 + 3 * iu * iu * u * c1x + 3 * iu * u * u * c2x + u * u * u * x2,
        iu * iu * iu * y1 + 3 * iu * iu * u * c1y + 3 * iu * u * u * c2y + u * u * u * y2,
      ];
    };

    return this.add({
      dur,
      delay,
      onDone: onHit,
      draw(c, k, _T, dark) {
        const head = clamp(Math.pow(k, 0.78), 0, 1);
        const tail = clamp(head - 0.44, 0, 1);
        const steps = 16;

        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        c.lineCap = 'round';
        for (let i = 0; i < steps; i++) {
          const u0 = tail + ((head - tail) * i) / steps;
          const u1 = tail + ((head - tail) * (i + 1)) / steps;
          const p0 = pt(u0), p1 = pt(u1);
          const f = (i + 1) / steps;

          // Outer glow ribbon
          c.strokeStyle = color;
          c.globalAlpha = f * (dark ? 0.55 : 0.42);
          c.lineWidth = f * 12;
          c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();

          // Vivid mid ribbon
          c.strokeStyle = midColor;
          c.globalAlpha = f * 0.95;
          c.lineWidth = f * 5.5;
          c.stroke();

          // White core
          c.strokeStyle = '#ffffff';
          c.globalAlpha = f;
          c.lineWidth = Math.max(1, f * 2.4);
          c.stroke();
        }

        // Blazing missile head star
        const [hx, hy] = pt(head);
        c.fillStyle = '#ffffff';
        c.globalAlpha = 1;
        drawStar4(c, hx, hy, 11, 3.4, head * 4);
        c.fill();
        c.restore();
      },
    });
  }

  // -------------------------------------------------------------------------
  // 9. FLASH-STEP SPEEDLINES (TOGGLE / CUT-IN)
  // -------------------------------------------------------------------------
  speedLines(x1, y1, x2, y2, { n = 9, spreadY = 22, dur = 240, color = '#24d8ff', delay = 0 } = {}) {
    const lines = [...Array(n)].map(() => ({
      oy: rnd(-spreadY, spreadY),
      s0: rnd(0, 0.25),
      s1: rnd(0.75, 1.08),
      w: rnd(1.2, 2.8),
    }));

    return this.add({
      dur,
      delay,
      draw(c, k, _T, dark) {
        const fade = 1 - k;
        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        for (const l of lines) {
          const u0 = l.s0 + (l.s1 - l.s0) * clamp(k * 0.9, 0, 1);
          const u1 = clamp(l.s1 + k * 0.15, 0, 1.15);
          const sx = x1 + (x2 - x1) * u0, sy = y1 + (y2 - y1) * u0 + l.oy;
          const ex = x1 + (x2 - x1) * u1, ey = y1 + (y2 - y1) * u1 + l.oy;
          const g = c.createLinearGradient(sx, sy, ex, ey);
          g.addColorStop(0, 'rgba(36, 216, 255, 0)');
          g.addColorStop(0.6, color);
          g.addColorStop(1, '#ffffff');
          c.strokeStyle = g;
          c.globalAlpha = fade * (dark ? 0.95 : 0.85);
          c.lineWidth = l.w * (1 - k * 0.4);
          c.beginPath();
          c.moveTo(sx, sy);
          c.lineTo(ex, ey);
          c.stroke();
        }
        c.restore();
      },
    });
  }

  // -------------------------------------------------------------------------
  // 10. 4-POINT ANIME SPECULAR GLINT STAR
  // -------------------------------------------------------------------------
  glint(x, y, { r = 24, dur = 240, color = '#ffbe2e', rot = 0.25, delay = 0 } = {}) {
    return this.add({
      dur,
      delay,
      draw(c, k, _T, dark) {
        const pop = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65;
        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        c.globalAlpha = pop * 0.85;
        c.fillStyle = color;
        drawStar4(c, x, y, r * pop * 1.25, r * 0.22 * pop, rot + k * 0.35);
        c.fill();
        c.globalAlpha = pop;
        c.fillStyle = '#ffffff';
        drawStar4(c, x, y, r * pop * 0.85, r * 0.12 * pop, rot + k * 0.35);
        c.fill();
        c.restore();
      },
    });
  }

  // -------------------------------------------------------------------------
  // 11. PROGRESSIVE ARCANE PENTAGRAM SEAL + CRACKED CRATER IMPRINT (HOLD)
  // -------------------------------------------------------------------------
  drawPentagram(c, cx, cy, R, progress, time, dark) {
    if (progress <= 0.01) return;
    const p = clamp(progress, 0, 1);

    c.save();
    c.translate(cx, cy);
    if (dark) c.globalCompositeOperation = 'lighter';

    const outerGlow = dark ? '#3a8aed' : '#2639d4';
    const midCol = dark ? '#84aafc' : '#3d8dff';
    const coreCol = '#eefaff';

    const strokeGlow = (fn, wMain) => {
      c.lineCap = 'round';
      c.lineJoin = 'round';
      // Wide plasma aura
      c.strokeStyle = outerGlow;
      c.globalAlpha = (dark ? 0.32 : 0.24) * Math.min(1, p * 2.2);
      c.lineWidth = wMain * 4.2;
      c.beginPath(); fn(); c.stroke();
      // Mid electric violet
      c.strokeStyle = midCol;
      c.globalAlpha = 0.88 * Math.min(1, p * 2.0);
      c.lineWidth = wMain * 1.7;
      c.beginPath(); fn(); c.stroke();
      // White-hot rune core
      c.strokeStyle = coreCol;
      c.globalAlpha = 0.96 * Math.min(1, p * 2.0);
      c.lineWidth = Math.max(1.0, wMain * 0.68);
      c.beginPath(); fn(); c.stroke();
    };

    // Outer arcane double ring draws smoothly around 0..1
    const ringSweep = Math.PI * 2 * clamp(p * 1.25, 0, 1);
    const spin = time * (0.45 + p * 0.9);
    strokeGlow(() => {
      c.arc(0, 0, R, -Math.PI / 2 + spin * 0.35, -Math.PI / 2 + spin * 0.35 + ringSweep);
    }, 2.4);

    if (p > 0.12) {
      const innerSweep = Math.PI * 2 * clamp((p - 0.12) * 1.3, 0, 1);
      strokeGlow(() => {
        c.arc(0, 0, R * 0.86, Math.PI / 2 - spin * 0.5, Math.PI / 2 - spin * 0.5 + innerSweep);
      }, 1.5);
    }

    // Arcane tick notches rotating between the two rings
    if (p > 0.22) {
      const tickCount = 24;
      const shown = Math.floor(tickCount * clamp((p - 0.22) / 0.68, 0, 1));
      c.save();
      c.rotate(spin * 0.25);
      strokeGlow(() => {
        for (let i = 0; i < shown; i++) {
          const a = (i / tickCount) * Math.PI * 2;
          const rIn = R * (i % 4 === 0 ? 0.82 : 0.87);
          const rOut = R * (i % 4 === 0 ? 1.03 : 0.98);
          c.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
          c.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        }
      }, 1.2);
      c.restore();
    }

    // 5-Pointed Star (Pentagram) progressively drawing stroke-by-stroke from 0.15 -> 0.95!
    const starP = clamp((p - 0.15) / 0.80, 0, 1);
    if (starP > 0) {
      const order = [0, 2, 4, 1, 3, 0]; // classic continuous 5-stroke star order
      const verts = [...Array(5)].map((_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5 + spin * 0.15;
        return [Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84];
      });
      const totalSegs = 5;
      const progSeg = starP * totalSegs;

      strokeGlow(() => {
        for (let s = 0; s < totalSegs; s++) {
          const segF = clamp(progSeg - s, 0, 1);
          if (segF <= 0) break;
          const v0 = verts[order[s]];
          const v1 = verts[order[s + 1]];
          c.moveTo(v0[0], v0[1]);
          c.lineTo(v0[0] + (v1[0] - v0[0]) * segF, v0[1] + (v1[1] - v0[1]) * segF);
        }
      }, 2.6);

      // Glowing diamond rune nodes illuminating at each completed vertex
      for (let i = 0; i < 5; i++) {
        if (progSeg >= i + 0.25) {
          const [vx, vy] = verts[order[i]];
          c.save();
          c.globalAlpha = 0.95;
          c.fillStyle = '#ffffff';
          drawStar4(c, vx, vy, 9 + p * 6, 2.5 + p * 1.5, time * 2);
          c.fill();
          c.restore();
        }
      }
    }

    c.restore();
  }

  // Cracked stone crater imprint left behind after Hold-to-Confirm detonation
  drawCrater(c, cx, cy, R, alpha, dark) {
    if (alpha <= 0.01) return;
    c.save();
    c.translate(cx, cy);
    c.globalAlpha = alpha;

    // Scorched stone impact depression + inner crater lip shadow
    const g = c.createRadialGradient(0, 0, R * 0.35, 0, 0, R * 1.12);
    if (dark) {
      g.addColorStop(0, 'rgba(6, 5, 14, 0.8)');
      g.addColorStop(0.58, 'rgba(26, 30, 62, 0.42)');
      g.addColorStop(1, 'rgba(14, 16, 34, 0)');
    } else {
      g.addColorStop(0, 'rgba(36, 28, 48, 0.32)');
      g.addColorStop(0.55, 'rgba(72, 62, 86, 0.16)');
      g.addColorStop(1, 'rgba(72, 62, 86, 0)');
    }
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, R * 1.12, 0, Math.PI * 2);
    c.fill();

    // Jagged tapered manga fissure wedges (wide dark fracture at rim -> needle-sharp tips!)
    const fissures = [
      { a: 0.18, len: 1.02, w: 5.0, kinks: [0.06, -0.09, 0.07, -0.04], fork: 0.42 },
      { a: 0.92, len: 0.88, w: 4.2, kinks: [-0.08, 0.11, -0.05, 0.03], fork: -0.48 },
      { a: 1.62, len: 1.08, w: 5.4, kinks: [0.09, -0.07, 0.08, -0.06], fork: 0.38 },
      { a: 2.38, len: 0.82, w: 3.8, kinks: [-0.07, -0.05, 0.10, -0.03], fork: 0 },
      { a: 3.04, len: 1.04, w: 4.8, kinks: [0.05, 0.09, -0.10, 0.05], fork: -0.40 },
      { a: 3.82, len: 0.90, w: 4.2, kinks: [-0.09, 0.06, -0.08, 0.04], fork: 0.46 },
      { a: 4.62, len: 1.00, w: 5.0, kinks: [0.08, -0.10, 0.06, -0.05], fork: -0.44 },
      { a: 5.42, len: 0.86, w: 3.6, kinks: [-0.06, 0.08, -0.04, 0.03], fork: 0 },
    ];

    const crackCol = dark ? '#7e76a8' : '#241c30';
    const crackHi  = dark ? 'rgba(170, 178, 230,0.35)' : 'rgba(255,250,242,0.55)';

    for (const f of fissures) {
      const r0 = R * 0.46;
      const total = R * f.len * 0.68;
      const spine = [[Math.cos(f.a) * r0, Math.sin(f.a) * r0]];
      let ang = f.a;
      for (let s = 0; s < f.kinks.length; s++) {
        ang += f.kinks[s];
        const rr = r0 + (total * (s + 1)) / f.kinks.length;
        spine.push([Math.cos(ang) * rr, Math.sin(ang) * rr]);
      }

      // Build tapered wedge polygon along the jagged spine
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

      // Subtle light bevel along one lip of the crack
      c.strokeStyle = crackHi;
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(left[0][0] + 0.8, left[0][1] + 0.8);
      for (let i = 1; i < left.length; i++) c.lineTo(left[i][0] + 0.8, left[i][1] + 0.8);
      c.stroke();

      c.fillStyle = crackCol;
      c.beginPath();
      c.moveTo(left[0][0], left[0][1]);
      for (let i = 1; i < left.length; i++) c.lineTo(left[i][0], left[i][1]);
      for (let i = right.length - 1; i >= 0; i--) c.lineTo(right[i][0], right[i][1]);
      c.closePath();
      c.fill();

      // Secondary sharp tapered offshoot crack
      if (f.fork) {
        const origin = spine[2];
        const fa = f.a + f.fork;
        const fl = R * 0.24;
        const midX = origin[0] + Math.cos(fa + 0.08) * fl * 0.5;
        const midY = origin[1] + Math.sin(fa + 0.08) * fl * 0.5;
        const endX = origin[0] + Math.cos(fa - 0.06) * fl;
        const endY = origin[1] + Math.sin(fa - 0.06) * fl;
        const nx = -Math.sin(fa), ny = Math.cos(fa);
        c.beginPath();
        c.moveTo(origin[0] + nx * 1.4, origin[1] + ny * 1.4);
        c.lineTo(midX + nx * 0.7, midY + ny * 0.7);
        c.lineTo(endX, endY);
        c.lineTo(midX - nx * 0.7, midY - ny * 0.7);
        c.lineTo(origin[0] - nx * 1.4, origin[1] - ny * 1.4);
        c.closePath();
        c.fill();
      }
    }

    // Concentric broken impact lip arc segments right outside the medallion
    c.strokeStyle = dark ? 'rgba(130, 118, 172, 0.45)' : 'rgba(32, 24, 44, 0.5)';
    c.lineWidth = 2.0;
    for (let i = 0; i < 5; i++) {
      const a0 = i * 1.26 + 0.15;
      c.beginPath();
      c.arc(0, 0, R * 0.68, a0, a0 + 0.65);
      c.stroke();
    }

    // Two-tone anime faceted rubble stones scattered cleanly around crater lip
    const rocks = [
      [0.78, -0.32, 11, 7, 0.4], [-0.76, 0.36, 12, 8, -0.5], [0.40, 0.80, 10, 7, 1.1],
      [-0.52, -0.72, 11, 7, 0.8], [0.68, 0.58, 8, 5, -0.2], [-0.82, -0.20, 8, 5, 0.5],
      [0.14, -0.82, 9, 6, -0.9], [-0.22, 0.82, 8, 5, 0.3],
    ];
    for (const [rx, ry, rw, rh, rot] of rocks) {
      c.save();
      c.translate(rx * R * 0.9, ry * R * 0.9);
      c.rotate(rot);
      c.fillStyle = dark ? '#383254' : '#554c66';
      c.strokeStyle = dark ? '#0e101c' : '#1b1526';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-rw * 0.55, rh * 0.32);
      c.lineTo(-rw * 0.22, -rh * 0.58);
      c.lineTo(rw * 0.52, -rh * 0.22);
      c.lineTo(rw * 0.36, rh * 0.52);
      c.closePath();
      c.fill();
      // Top-lit rock facet highlight
      c.fillStyle = dark ? '#5b5282' : '#857b98';
      c.beginPath();
      c.moveTo(-rw * 0.52, rh * 0.1);
      c.lineTo(-rw * 0.22, -rh * 0.56);
      c.lineTo(rw * 0.48, -rh * 0.22);
      c.lineTo(0, -rh * 0.05);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }

    c.restore();
  }
}
