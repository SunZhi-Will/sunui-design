// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-checkbox>: generated from the Aura Clash showcase, then edited by hand. See checkbox/README.md.
// SunUI: the original's fixed violet accents turned to cobalt (engine/sunui-skin.ts); element palettes keep their own colours.
import { AuraElement, define } from '../runtime';

const markup = `
<div class="stage" id="s-guard">
  <div class="parry-wrap">
    <span class="all-clear-pill" aria-hidden="true">ALL CLEAR · 3× CHAIN</span>
    <div class="parry-list">
      <label class="parry-row guard" data-role="parry">
        <input type="checkbox">
        <span class="box">
          <svg viewBox="0 0 54 54" aria-hidden="true">
            <path class="ink"  d="M11 29 L22 41 L47 6"/>
            <path class="hot"  d="M11 29 L22 41 L47 6"/>
            <path class="core" d="M11 29 L22 41 L47 6"/>
          </svg>
        </span>
        <span class="word">Deploy to production</span>
        <span class="parry-tag t-parry">PARRY!</span>
      </label>
      <label class="parry-row crushed" data-role="crush">
        <input type="checkbox">
        <span class="box">
          <svg viewBox="0 0 54 54" aria-hidden="true">
            <path class="ink"  d="M11 29 L22 41 L47 6"/>
            <path class="hot"  d="M11 29 L22 41 L47 6"/>
            <path class="core" d="M11 29 L22 41 L47 6"/>
          </svg>
        </span>
        <span class="word">Ship v2 release</span>
        <span class="parry-tag t-crush">GUARD CRUSH!</span>
      </label>
      <label class="parry-row" data-role="chain">
        <input type="checkbox">
        <span class="box">
          <svg viewBox="0 0 54 54" aria-hidden="true">
            <path class="ink"  d="M11 29 L22 41 L47 6"/>
            <path class="hot"  d="M11 29 L22 41 L47 6"/>
            <path class="core" d="M11 29 L22 41 L47 6"/>
          </svg>
        </span>
        <span class="word">Shipped live</span>
        <span class="parry-tag t-chain">3× CHAIN</span>
      </label>
    </div>
    <div class="parry-chips" aria-label="Jump to parry checkbox stage">
      <button class="chip" type="button" data-pr="demo">Demo 3× Chain</button>
      <button class="chip" type="button" data-pr="parry">01 Parry</button>
      <button class="chip" type="button" data-pr="crush">02 Guard Crush</button>
      <button class="chip" type="button" data-pr="chain">03 All-Clear</button>
      <button class="chip" type="button" data-pr="reset">Reset</button>
    </div>
  </div>
</div>
<p class="line" id="l-guard">Click any row: Perfect Parry → Hex Guard Crush → 3× Chain All-Clear.</p>
`;

export class AuraCheckbox extends AuraElement {
  static key = 'guard';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-guard');
      const cell = stage.closest('.cell');
      const wrap = stage.querySelector('.parry-wrap');
      const listEl = wrap.querySelector('.parry-list');
      const rows = [...wrap.querySelectorAll('.parry-row')];
      const allClearPill = wrap.querySelector('.all-clear-pill');
      const line = document.getElementById('l-guard');

      const aura = makeAura(wrap, { mode: 'spectralRing', palette: 'parryGold', height: 40, speed: 1.55, z: 2 });
      const fxBack = makeFx(wrap, { z: 3, bleed: 130 });
      const fxFront = makeFx(wrap, { z: 11, bleed: 130 });

      const rowData = rows.map((el, idx) => ({
        idx,
        el,
        role: el.dataset.role || 'parry',
        input: el.querySelector('input'),
        box: el.querySelector('.box'),
        paths: [...el.querySelectorAll('.box path')],
        tag: el.querySelector('.parry-tag'),
        seq: 0,
      }));

      let parryStars = [];
      let crystalShards = [];
      let chainRibbons = [];
      let crownFlares = [];
      let demoTimers = [];
      let allClearActive = false;
      let lastChainSpark = 0;

      // Drifting golden-cyan embers rising peacefully off completed 3x chain stack
      const chainEmbers = [...Array(16)].map((_, i) => ({
        x: (Math.random() - 0.5) * 320,
        y: Math.random(),
        vy: 0.25 + Math.random() * 0.4,
        sway: 6 + Math.random() * 12,
        phase: Math.random() * 6.28,
        sz: 2.0 + Math.random() * 2.5,
        cyan: i % 2 === 0,
      }));

      function setStageHud(st) {
        if (soloKey === 'guard') {
          const xSteps = document.getElementById('x-steps');
          if (xSteps) {
            xSteps.querySelectorAll('span[data-st]').forEach((sp) => {
              sp.classList.toggle('on', Number(sp.dataset.st) === st);
            });
          }
        }
      }

      function boxCenterOf(rd) {
        const wr = wrap.getBoundingClientRect();
        const br = rd.box.getBoundingClientRect();
        if (!wr.width || !br.width) {
          return [rd.el.offsetLeft + 27, listEl.offsetTop + rd.el.offsetTop + rd.el.offsetHeight / 2];
        }
        const sc = wr.width / (wrap.offsetWidth || wr.width);
        return [
          (br.left - wr.left + br.width / 2) / sc,
          (br.top - wr.top + br.height / 2) / sc,
        ];
      }

      function placeGuardAura() {
        const padX = 28, padTop = 58, padBot = 24;
        const lw = listEl.offsetWidth || 336;
        const lh = listEl.offsetHeight || 180;
        aura.place(
          listEl.offsetLeft - padX,
          listEl.offsetTop - padTop,
          lw + padX * 2,
          lh + padTop + padBot,
          {
            cx: padX + lw / 2,
            cy: padTop + lh / 2,
            hw: lw / 2,
            hh: lh / 2,
            r: 16,
          }
        );
      }
      layoutCallbacks.push(placeGuardAura);
      placeGuardAura();

      function setCheckStroke(rd, drawn, animate = true) {
        rd.paths.forEach((p, idx) => {
          p.getAnimations().forEach((a) => a.cancel());
          if (!animate) {
            p.style.strokeDashoffset = drawn ? '0' : '76';
            return;
          }
          if (drawn) {
            p.animate([
              { strokeDashoffset: 76 },
              { strokeDashoffset: 0 },
            ], {
              duration: 185,
              delay: idx * 14,
              easing: 'cubic-bezier(0.18, 0.9, 0.25, 1)',
              fill: 'forwards',
            });
          } else {
            p.style.strokeDashoffset = '76';
          }
        });
      }

      // Helper: draw the shimmering crystalline hexagonal guard hovering over Row 2 before it's shattered!
      function drawHexCrystalBarrier(c, bx, by, T, dark) {
        const t = T * 0.001;
        const r = 24 + Math.sin(t * 3.8) * 1.1;
        const pulse = 0.78 + 0.22 * Math.sin(t * 5.2);
        c.save();
        c.translate(bx, by);

        // Outer crystalline hex glow
        const g = c.createRadialGradient(0, 0, 2, 0, 0, r * 1.45);
        g.addColorStop(0, 'rgba(72, 238, 255, 0.42)');
        g.addColorStop(0.65, 'rgba(38, 128, 255, 0.22)');
        g.addColorStop(1, 'rgba(38, 128, 255, 0)');
        c.fillStyle = g;
        c.beginPath(); c.arc(0, 0, r * 1.45, 0, Math.PI * 2); c.fill();

        // Faceted translucent hexagon shield body
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
          pts.push([Math.cos(a) * r, Math.sin(a) * r]);
        }
        c.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
        c.closePath();
        const bodyGrad = c.createLinearGradient(-r, -r, r, r);
        bodyGrad.addColorStop(0, 'rgba(186, 250, 255, 0.56)');
        bodyGrad.addColorStop(0.45, 'rgba(42, 206, 255, 0.34)');
        bodyGrad.addColorStop(1, 'rgba(66, 78, 232, 0.46)');
        c.fillStyle = bodyGrad;
        c.fill();
        c.strokeStyle = dark ? '#8cf8ff' : '#121424';
        c.lineWidth = dark ? 2.2 : 2.6;
        c.stroke();

        // Crisp inner cyan rim highlight + crystal facet ribs
        c.strokeStyle = `rgba(218, 252, 255, ${0.55 + 0.35 * pulse})`;
        c.lineWidth = 1.4;
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          c.moveTo(0, 0);
          c.lineTo(pts[i][0] * 0.88, pts[i][1] * 0.88);
        }
        c.stroke();

        // Inner bright nested hexagon ring
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const x = pts[i][0] * 0.56, y = pts[i][1] * 0.56;
          if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.closePath();
        c.strokeStyle = '#ffffff';
        c.globalAlpha = 0.72 * pulse;
        c.stroke();
        c.restore();
      }

      // Helper: spawn 14 cel-shaded translucent cyan/indigo glass shards when Guard Crush shatters!
      function spawnCrystalShards(bx, by) {
        const now = performance.now();
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
          const dist = 42 + Math.random() * 68;
          crystalShards.push({
            t0: now,
            dur: 620 + Math.random() * 180,
            cx: bx,
            cy: by,
            a,
            dist,
            sz: 9 + Math.random() * 11,
            rot0: Math.random() * 6.28,
            rv: (Math.random() - 0.5) * 10,
            tone: i % 3, // 0=bright cyan, 1=deep cobalt-indigo, 2=icy white-cyan
          });
        }
      }

      // Persistent BACK layer: subtle golden-cyan sheen behind completed 3x chain stack
      fxBack.addPersistent((c, T, dark) => {
        if (!allClearActive) return;
        const tSec = T * 0.001;
        const cx = listEl.offsetLeft + listEl.offsetWidth / 2;
        const cy = listEl.offsetTop + listEl.offsetHeight / 2;
        const pulse = 0.78 + 0.22 * Math.sin(tSec * 6.5);
        c.save();
        if (dark) c.globalCompositeOperation = 'lighter';
        const g = c.createRadialGradient(cx, cy, 18, cx, cy, 210);
        g.addColorStop(0, dark ? `rgba(56, 228, 255, ${0.22 * pulse})` : `rgba(255, 206, 56, ${0.20 * pulse})`);
        g.addColorStop(0.58, dark ? `rgba(72, 165, 255, ${0.12 * pulse})` : `rgba(42, 212, 255, ${0.10 * pulse})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = g;
        c.beginPath(); c.arc(cx, cy, 210, 0, Math.PI * 2); c.fill();
        c.restore();
      });

      // Persistent FRONT layer: hex shield on Row 2, Sekiro Parry diamond starbursts, cel crystal shards, 3x chain ribbons & crown!
      fxFront.addPersistent((c, T, dark) => {
        const dt = 0.016;
        const tSec = T * 0.001;

        // 1. Living translucent cyan hex barrier hovering over Row 2 while unchecked
        const r2 = rowData[1];
        if (r2 && !r2.input.checked) {
          const [bx, by] = boxCenterOf(r2);
          drawHexCrystalBarrier(c, bx, by, T, dark);
        }

        // 2. Iconic SF3 / Sekiro PERFECT PARRY 4-point diamond glint starburst + golden radial spikes!
        for (let i = parryStars.length - 1; i >= 0; i--) {
          const ps = parryStars[i];
          const u = (T - ps.t0) / ps.dur;
          if (u >= 1) { parryStars.splice(i, 1); continue; }
          const pop = u < 0.16 ? (u / 0.16) : 1 - Math.pow((u - 0.16) / 0.84, 1.55);
          const scale = 0.55 + Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5) * 0.65;
          c.save();
          c.translate(ps.x, ps.y);
          if (dark) c.globalCompositeOperation = 'lighter';

          // Expanding crisp cyan double parry halo ring
          const rr = (18 + u * 48) * ps.scale;
          c.globalAlpha = (1 - u) * 0.94;
          c.strokeStyle = '#38ecff';
          c.lineWidth = 6.5 * (1 - u * 0.6);
          c.beginPath(); c.arc(0, 0, rr, 0, Math.PI * 2); c.stroke();
          c.strokeStyle = '#ffffff';
          c.lineWidth = 2.0;
          c.beginPath(); c.arc(0, 0, rr, 0, Math.PI * 2); c.stroke();

          // 14 golden metallic needle clang spikes radiating around the parry circle
          c.globalAlpha = pop * 0.95;
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * Math.PI * 2 + ps.rot;
            const rIn = (14 + u * 24) * ps.scale;
            const rOut = (44 + (k % 2) * 20 + u * 34) * ps.scale;
            const hw = (k % 2 === 0 ? 3.2 : 2.1) * (1 - u * 0.5);
            c.save();
            c.rotate(a);
            c.fillStyle = dark ? '#ffdf6b' : '#d68800';
            c.strokeStyle = '#17121f';
            c.lineWidth = 1.0;
            c.beginPath();
            c.moveTo(rIn, -hw * 0.45);
            c.lineTo(rOut, 0);
            c.lineTo(rIn, hw * 0.45);
            c.closePath();
            c.fill();
            if (!dark) c.stroke();
            c.restore();
          }

          // Blinding 4-point Sekiro diamond clang starburst right at the parry point!
          const draw4Pt = (len, wid, fill, a) => {
            c.globalAlpha = pop * a;
            c.fillStyle = fill;
            c.beginPath();
            for (let p = 0; p < 8; p++) {
              const ang = (p / 8) * Math.PI * 2;
              const rad = p % 2 === 0 ? len * scale : wid * scale;
              const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
              if (p === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath();
            c.fill();
          };
          draw4Pt(52 * ps.scale, 10 * ps.scale, '#ffbe2e', 0.92);
          draw4Pt(38 * ps.scale, 6.5 * ps.scale, '#ffffff', 0.98);
          c.restore();
        }

        // 3. Shattered 3D cel-shaded translucent cyan & cobalt crystal shards (Guard Crush!)
        for (let i = crystalShards.length - 1; i >= 0; i--) {
          const sh = crystalShards[i];
          const u = (T - sh.t0) / sh.dur;
          if (u >= 1) { crystalShards.splice(i, 1); continue; }
          const ease = 1 - Math.pow(1 - u, 2.7);
          const px = sh.cx + Math.cos(sh.a) * sh.dist * ease;
          const py = sh.cy + Math.sin(sh.a) * sh.dist * ease + u * u * 26;
          const alpha = 1 - Math.pow(u, 2.1);
          const s = sh.sz * (1 - u * 0.22);

          c.save();
          c.translate(px, py);
          c.rotate(sh.rot0 + sh.rv * u);
          c.globalAlpha = alpha;
          c.fillStyle = sh.tone === 0 ? 'rgba(92, 240, 255, 0.88)' : (sh.tone === 1 ? 'rgba(84, 96, 240, 0.85)' : 'rgba(220, 252, 255, 0.92)');
          c.strokeStyle = dark ? '#e0fcff' : '#101222';
          c.lineWidth = 1.9;
          c.beginPath();
          c.moveTo(0, -s);
          c.lineTo(s * 0.78, s * 0.22);
          c.lineTo(-s * 0.25, s * 0.82);
          c.lineTo(-s * 0.72, -s * 0.10);
          c.closePath();
          c.fill();
          c.stroke();
          // Sharp glass specular catchlight stripe
          c.strokeStyle = '#ffffff';
          c.lineWidth = 1.3;
          c.beginPath(); c.moveTo(-s * 0.28, -s * 0.55); c.lineTo(s * 0.35, 0.0); c.stroke();
          c.restore();
        }

        // 4. Sweeping 3x Chain All-Clear golden-cyan energy ribbons linking all 3 boxes up to the crown!
        for (let i = chainRibbons.length - 1; i >= 0; i--) {
          const cr = chainRibbons[i];
          const u = (T - cr.t0) / cr.dur;
          if (u >= 1) { chainRibbons.splice(i, 1); continue; }
          const head = Math.min(1, u * 2.4);
          const tail = Math.max(0, (u - 0.35) / 0.65);
          const fade = (1 - Math.pow(u, 2.2));
          const pts = [];
          const segs = 26;
          for (let s = 0; s <= segs; s++) {
            const f = tail + (head - tail) * (s / segs);
            // Quadratic S-sweep from bottom-left checkbox up & across to the top-right ALL CLEAR crown!
            const x = (1 - f) * (1 - f) * cr.x0 + 2 * (1 - f) * f * cr.cx + f * f * cr.x1 + Math.sin(f * 8 + cr.phase) * 14;
            const y = (1 - f) * (1 - f) * cr.y0 + 2 * (1 - f) * f * cr.cy + f * f * cr.y1;
            pts.push([x, y]);
          }
          if (pts.length >= 3) {
            c.save();
            if (dark) c.globalCompositeOperation = 'lighter';
            const drawBand = (maxW, col, a) => {
              const top = [], bot = [];
              for (let j = 0; j < pts.length; j++) {
                const ff = j / (pts.length - 1);
                const hw = maxW * Math.sin(ff * Math.PI) * 0.5;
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
              c.globalAlpha = fade * a;
              c.fillStyle = col;
              c.fill();
            };
            if (!dark) drawBand(cr.w * 1.28, '#17121f', 0.8);
            drawBand(cr.w, cr.col, 0.94);
            drawBand(cr.w * 0.38, '#ffffff', 0.98);
            c.restore();
          }
        }

        // 5. Compact 8-point golden-white starburst crown behind the ALL CLEAR pill
        for (let i = crownFlares.length - 1; i >= 0; i--) {
          const cf = crownFlares[i];
          const u = (T - cf.t0) / cf.dur;
          if (u >= 1) { crownFlares.splice(i, 1); continue; }
          const alpha = Math.sin(Math.min(1, u * 1.15) * Math.PI) * (1 - u * 0.35);
          const sc = 0.6 + 0.55 * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5);
          c.save();
          c.translate(cf.x, cf.y);
          c.rotate(u * 0.4);
          if (dark) c.globalCompositeOperation = 'lighter';
          for (let r = 0; r < 8; r++) {
            c.save();
            c.rotate((r / 8) * Math.PI * 2);
            const len = (r % 2 === 0 ? 58 : 38) * sc;
            const wid = (r % 2 === 0 ? 11 : 7) * sc;
            c.globalAlpha = alpha * 0.88;
            c.fillStyle = '#ffcf38';
            c.beginPath();
            c.moveTo(0, -len); c.lineTo(wid, 0); c.lineTo(0, len); c.lineTo(-wid, 0); c.closePath();
            c.fill();
            c.globalAlpha = alpha * 0.96;
            c.fillStyle = '#ffffff';
            c.beginPath();
            c.moveTo(0, -len * 0.72); c.lineTo(wid * 0.45, 0); c.lineTo(0, len * 0.72); c.lineTo(-wid * 0.45, 0); c.closePath();
            c.fill();
            c.restore();
          }
          c.restore();
        }

        // 6. Living rising gold & cyan diamond embers while 3x All-Clear is active
        if (allClearActive) {
          const cx = listEl.offsetLeft + listEl.offsetWidth / 2;
          const by = listEl.offsetTop + listEl.offsetHeight;
          for (const em of chainEmbers) {
            em.y = (em.y + em.vy * dt) % 1;
            const fade = Math.sin(em.y * Math.PI) * 0.92;
            const px = cx + em.x + Math.sin(tSec * 4 + em.phase) * em.sway;
            const py = by - em.y * (listEl.offsetHeight + 84);
            const r = em.sz * (1 - em.y * 0.4);
            c.save();
            if (dark) c.globalCompositeOperation = 'lighter';
            c.globalAlpha = fade;
            c.fillStyle = em.cyan ? '#48ecff' : '#ffcf38';
            c.beginPath();
            c.moveTo(px, py - r * 1.45); c.lineTo(px + r, py); c.lineTo(px, py + r * 1.45); c.lineTo(px - r, py);
            c.closePath();
            c.fill();
            c.restore();
          }
          if (fxFront.visible && T - lastChainSpark > 780) {
            lastChainSpark = T;
            const [x0, y0] = boxCenterOf(rowData[2]);
            const [x2, y2] = boxCenterOf(rowData[0]);
            fxFront.bolt(x0, y0, x2, y2, {
              dur: 170, width: 1.8, jag: 0.26, midColor: '#fff4b0', outerColor: '#18c8ff', outerColorDark: '#38ecff',
            });
          }
        }
      });

      function triggerAllClear() {
        allClearActive = true;
        setStageHud(3);
        placeGuardAura();
        aura.on = true;
        allClearPill.classList.add('show');
        rowData.forEach((r) => r.el.classList.add('chained'));
        flashHot(cell, 1300);
        shake(wrap, 6.5, 280);
        sound.parryChain();

        const [x3, y3] = boxCenterOf(rowData[2]);
        const [x2, y2] = boxCenterOf(rowData[1]);
        const [x1, y1] = boxCenterOf(rowData[0]);
        const crownX = listEl.offsetLeft + listEl.offsetWidth - 78;
        const crownY = listEl.offsetTop - 24;

        // Blazing vertical golden-cyan chain-lightning up the checkbox spine -> arcing cleanly above Row 1 to ALL CLEAR crown!
        fxFront.bolt(x3, y3, x2, y2, { dur: 340, width: 3.4, jag: 0.26, midColor: '#fff5b8', outerColor: '#18c8ff', outerColorDark: '#38ecff' });
        fxFront.bolt(x2, y2, x1, y1, { dur: 360, width: 3.6, jag: 0.26, midColor: '#fff5b8', outerColor: '#ff9618', outerColorDark: '#ffcf38' });
        fxFront.bolt(x1, y1, crownX, crownY, { dur: 390, width: 3.4, jag: 0.24, midColor: '#ffffff', outerColor: '#24dcff', outerColorDark: '#58f0ff' });

        const now = performance.now();
        chainRibbons.push(
          { t0: now, dur: 780, x0: x3, y0: y3, cx: x1 - 44, cy: y1 - 38, x1: crownX, y1: crownY, w: 12.5, col: '#18d4ff', phase: 0.0 },
          { t0: now + 35, dur: 800, x0: x3 + 4, y0: y3, cx: x1 - 24, cy: y1 - 54, x1: crownX, y1: crownY, w: 9.8, col: '#ffbe2e', phase: 1.9 },
        );
        crownFlares.push({ t0: now + 60, dur: 940, x: crownX, y: crownY });
        fxFront.sparks(crownX, crownY, { n: 28, speed: 240, dur: 580, colors: ['#ffcf38', '#38ecff', '#ffffff'], debris: true, size: 4.2 });
        spawnSfx(wrap, '完全制覇!!', { x: listEl.offsetLeft + 102, y: listEl.offsetTop - 52, palette: 'solar', size: 30, tilt: -7, dur: 1240 });
        line.textContent = 'ALL CLEAR · 3× CHAIN! Every task parried & guard-crushed.';
        announce('All three tasks completed — 3x chain clear');
      }

      function clearAllClear() {
        allClearActive = false;
        allClearPill.classList.remove('show');
        rowData.forEach((r) => r.el.classList.remove('chained'));
        aura.on = false;
      }

      function runRow(rd, checked) {
        const seq = ++rd.seq;
        const [bx, by] = boxCenterOf(rd);
        if (checked) {
          rd.el.classList.add('checked');
          rd.box.classList.add('on', 'punch');
          setTimeout(() => rd.box.classList.remove('punch'), 190);
          setCheckStroke(rd, true, true);
          rd.tag?.classList.add('show');
          flashHot(cell, 950);

          if (rd.role === 'crush') {
            // STAGE 2: GUARD CRUSH SHATTER!
            setStageHud(2);
            sound.parryCrush();
            shake(wrap, 5.5, 240);
            spawnCrystalShards(bx, by);
            fxFront.ring(bx, by, { r0: 10, r1: 68, dur: 340, color: '#ffcf38', outerColor: '#e8194a', width: 7 });
            fxFront.slash(bx - 30, by + 18, bx + 48, by - 34, {
              dur: 270, bend: -16, width: 15, color: '#ffbe2e', midColor: '#ffffff',
            });
            for (let k = 0; k < 4; k++) {
              const a = (k / 4) * Math.PI * 2 + 0.55;
              const dist = 58 + Math.random() * 24;
              const isRed = k % 2 === 0;
              fxFront.bolt(bx, by, bx + Math.cos(a) * dist, by + Math.sin(a) * dist, {
                dur: 250, width: 2.4, jag: 0.28,
                midColor: isRed ? '#ffdf80' : '#80f4ff',
                outerColor: isRed ? '#e8194a' : '#2458ff',
                outerColorDark: isRed ? '#ff3a6e' : '#38ecff',
              });
            }
            fxFront.sparks(bx, by, { n: 20, speed: 230, dur: 480, colors: ['#58ecff', '#ffbe2e', '#ff3a6e', '#ffffff'], size: 3.8 });
            spawnSfx(wrap, 'パリンッ!!', { x: listEl.offsetLeft + 102, y: listEl.offsetTop - 44, palette: 'solar', size: 28, tilt: -10, dur: 880 });
            line.textContent = '02 GUARD CRUSH! Hex crystal barrier shattered — golden check carved!';
            announce('Ship v2 release guard crushed and checked');
          } else {
            // STAGE 1: PERFECT PARRY CLANG! (also triggers on Row 3 right before 3x Chain!)
            if (rd.role === 'parry') setStageHud(1);
            sound.parryClang();
            shake(wrap, 3.8, 170);
            parryStars.push({ t0: performance.now(), dur: 520, x: bx, y: by, scale: 1.05, rot: Math.random() * 0.4 });
            fxFront.sparks(bx, by, { n: 18, speed: 215, dur: 420, colors: ['#ffcf38', '#38ecff', '#ffffff'], size: 3.4 });
            if (rd.role === 'parry') {
              spawnSfx(wrap, 'ガキンッ!!', { x: listEl.offsetLeft + 92, y: listEl.offsetTop - 44, palette: 'cyan', size: 28, tilt: -11, dur: 860 });
              line.textContent = '01 PERFECT PARRY! Metallic Sekiro/SF3 clang locked Deploy to production.';
              announce('Deploy to production parried and checked');
            }
          }

          // Check if ALL 3 rows are now checked -> ignite 03 · 3x CHAIN ALL-CLEAR FINISHER!
          if (rowData.every((r) => r.input.checked)) {
            setTimeout(() => {
              if (seq !== rd.seq) return;
              if (rowData.every((r) => r.input.checked)) triggerAllClear();
            }, 145);
          }
        } else {
          rd.el.classList.remove('checked');
          rd.box.classList.remove('on', 'punch');
          rd.tag?.classList.remove('show');
          setCheckStroke(rd, false, false);
          clearAllClear();
          sound.puff();
          fxFront.sparks(bx, by, { n: 8, speed: 95, dur: 360, colors: ['#38ecff', '#5586f7'], gravity: -35, size: 2.6 });
          if (rowData.every((r) => !r.input.checked)) setStageHud(0);
          line.textContent = 'Task unchecked — barrier re-armed.';
          announce('Task unchecked');
        }
      }

      function clearDemo() {
        demoTimers.forEach((id) => clearTimeout(id));
        demoTimers = [];
      }

      function resetAll() {
        clearDemo();
        clearAllClear();
        aura.snap(0);
        parryStars = [];
        crystalShards = [];
        chainRibbons = [];
        crownFlares = [];
        rowData.forEach((rd) => {
          rd.seq++;
          rd.input.checked = false;
          rd.el.classList.remove('checked', 'chained');
          rd.box.classList.remove('on', 'punch');
          rd.tag?.classList.remove('show');
          setCheckStroke(rd, false, false);
        });
        setStageHud(0);
        line.textContent = 'Click any row: Perfect Parry → Hex Guard Crush → 3× Chain All-Clear.';
      }

      function setRow(idx, v) {
        const rd = rowData[idx];
        if (!rd || rd.input.checked === !!v) return;
        rd.input.checked = !!v;
        runRow(rd, rd.input.checked);
      }

      function startDemo() {
        resetAll();
        // Choreographed 3-beat Sakuga showcase: Parry (0.55s) -> Guard Crush (2.05s) -> 3x Chain Clear (3.55s)
        demoTimers.push(setTimeout(() => setRow(0, true), 550));
        demoTimers.push(setTimeout(() => setRow(1, true), 2050));
        demoTimers.push(setTimeout(() => setRow(2, true), 3550));
      }

      rowData.forEach((rd) => {
        rd.input.addEventListener('change', () => {
          clearDemo();
          runRow(rd, rd.input.checked);
        });
      });

      stage.querySelectorAll('.parry-chips .chip[data-pr]').forEach((ch) => {
        ch.addEventListener('click', () => {
          const m = ch.dataset.pr;
          if (m === 'demo') startDemo();
          else if (m === 'reset') resetAll();
          else if (m === 'parry') { resetAll(); setRow(0, true); }
          else if (m === 'crush') { resetAll(); setRow(0, true); setTimeout(() => setRow(1, true), 120); }
          else if (m === 'chain') { resetAll(); setRow(0, true); setRow(1, true); setTimeout(() => setRow(2, true), 160); }
        });
      });

      api.guard = {
        set(v) { setRow(0, v); }, // preserves verify.mjs compatibility on .guard input!
        setRow,
        demo: startDemo,
        reset: resetAll,
      };
    })();
  }

  // <aura-checkbox items="Lint|Test|Ship">  ·  .checked is an array  ·  change event with { index, checked }
  bridge({ root, emit }) {
    const rows = this._rows = [...root.querySelectorAll('.parry-row')];
    const words = (this.getAttribute('items') || '').split('|').map((s) => s.trim()).filter(Boolean);
    rows.forEach((row, i) => {
      if (words[i]) row.querySelector('.word').textContent = words[i];
      const box = row.querySelector('input');
      box.addEventListener('change', () => emit('change', { index: i, checked: box.checked }));
    });
  }
  get checked() { return this._rows.map((r) => r.querySelector('input').checked); }
  set checked(list) { [].concat(list).forEach((v, i) => this.setRow(i, !!v)); }
}

define('aura-checkbox', AuraCheckbox);
