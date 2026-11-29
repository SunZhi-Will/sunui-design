// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-radio>: generated from the Aura Clash showcase, then edited by hand. See radio/README.md.
import { AuraElement, define } from '../runtime';

const markup = `
<div class="stage" id="s-radio">
  <div class="radio-wrap">
    <fieldset class="radio">
      <legend class="sr">Elemental affinity</legend>
      <label data-el="Flame"><input type="radio" name="el" value="Flame"><span class="dot"></span>Flame</label>
      <label data-el="Volt" class="lit"><input type="radio" name="el" value="Volt" checked><span class="dot"></span>Volt</label>
      <label data-el="Gale"><input type="radio" name="el" value="Gale"><span class="dot"></span>Gale</label>
    </fieldset>
  </div>
</div>
<p class="line" id="l-radio">Volt locked on. Pick another element to fire homing bolts.</p>
`;

export class AuraRadio extends AuraElement {
  static key = 'radio';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-radio');
      const cell = stage.closest('.cell');
      const wrap = stage.querySelector('.radio-wrap');
      const labels = [...wrap.querySelectorAll('label')];
      const line = document.getElementById('l-radio');
      const fx = makeFx(wrap, { z: 7, bleed: 36 });
      const radioRibbon = makeAura(wrap, { mode: 'brushRibbon', palette: 'arcane', speed: 1.45, z: 2 });
      let activeLabel = labels.find((l) => l.classList.contains('lit')) || labels[1] || labels[0];
      let radioSurge = 0.25;

      // Persistent Tactical HUD Lock-On Reticle ([◇] + snapping 4-corner target brackets)
      let retX = 0, retY = 0, retTx = 0, retTy = 0, retInit = false;
      let retSpread = 16;
      let retFlash = 0;

      function dotCenterOf(labelEl) {
        const dot = labelEl?.querySelector('.dot');
        if (!dot) return null;
        const wr = wrap.getBoundingClientRect();
        const dr = dot.getBoundingClientRect();
        if (dr.width < 4) return null;
        return [dr.left - wr.left + dr.width * 0.5, dr.top - wr.top + dr.height * 0.5];
      }

      function syncReticleTarget(snap = false) {
        const pt = dotCenterOf(activeLabel);
        if (!pt) return;
        retTx = pt[0];
        retTy = pt[1];
        if (snap || !retInit) {
          retX = retTx;
          retY = retTy;
          retInit = true;
        }
      }

      fx.addPersistent((c, T, dark) => {
        if (!retInit) syncReticleTarget(true);
        if (!retInit) return;
        retX += (retTx - retX) * 0.24;
        retY += (retTy - retY) * 0.24;
        retSpread += (16.5 - retSpread) * 0.16;
        retFlash *= 0.88;

        const tSec = T * 0.001;
        const elR = getElement();
        const pri = elR.hex.pri;
        const sec = elR.hex.sec;
        const hot = elR.hex.light || '#ffffff';

        c.save();
        c.translate(retX, retY);
        if (dark) c.globalCompositeOperation = 'lighter';

        // 1. Rotating outer dashed HUD telemetry circle
        c.save();
        c.rotate(tSec * 1.15);
        c.strokeStyle = dark ? sec : pri;
        c.globalAlpha = 0.58 + retFlash * 0.38;
        c.lineWidth = 1.5;
        c.setLineDash([7, 6]);
        c.beginPath();
        c.arc(0, 0, retSpread + 6.5, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        c.restore();

        // 2. Counter-rotating razor inner diamond reticle [◇]
        c.save();
        c.rotate(-tSec * 1.65 + Math.PI * 0.25);
        const dSz = 11.5 + retFlash * 4.5;
        c.strokeStyle = retFlash > 0.25 ? '#ffffff' : (dark ? hot : pri);
        c.globalAlpha = 0.78 + retFlash * 0.22;
        c.lineWidth = 1.8 + retFlash * 1.0;
        c.strokeRect(-dSz, -dSz, dSz * 2, dSz * 2);
        c.restore();

        // 3. 4 snapping tactical corner brackets (⌜ ⌝ ⌞ ⌟) + cardinal lock ticks
        const b = retSpread + 1.5;
        const arm = 7.5;
        c.strokeStyle = retFlash > 0.3 ? '#ffffff' : (dark ? sec : pri);
        c.lineWidth = 2.3 + retFlash * 1.1;
        c.lineCap = 'square';
        c.globalAlpha = 0.90 + retFlash * 0.10;
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (const [sx, sy] of corners) {
          c.beginPath();
          c.moveTo(sx * b, sy * (b - arm));
          c.lineTo(sx * b, sy * b);
          c.lineTo(sx * (b - arm), sy * b);
          c.stroke();
        }
        // 4 tiny cardinal crosshair pips
        c.strokeStyle = '#ffffff';
        c.lineWidth = 1.6;
        c.globalAlpha = 0.72 + retFlash * 0.28;
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI * 0.5;
          c.beginPath();
          c.moveTo(Math.cos(a) * (b + 2), Math.sin(a) * (b + 2));
          c.lineTo(Math.cos(a) * (b + 7), Math.sin(a) * (b + 7));
          c.stroke();
        }
        c.restore();
      });

      function placeRadioRibbon() {
        if (!activeLabel) return;
        syncReticleTarget(false);
        const wr = wrap.getBoundingClientRect();
        const lr = activeLabel.getBoundingClientRect();
        if (lr.width < 10) return;
        const lx = lr.left - wr.left;
        const ly = lr.top - wr.top;
        const padX = 52, padY = 44;
        radioRibbon.place(lx - padX, ly - padY, lr.width + padX * 2, lr.height + padY * 2, {
          cx: padX + lr.width / 2,
          cy: padY + lr.height / 2,
          hw: lr.width / 2 - 2,
          hh: lr.height / 2 - 2,
          r: 14,
        });
      }
      layoutCallbacks.push(() => { syncReticleTarget(true); placeRadioRibbon(); });
      placeRadioRibbon();
      syncReticleTarget(true);
      radioRibbon.level = soloKey ? 0.78 : 0.56;
      radioRibbon.p2 = elStyleIdx(state.el);
      radioRibbon.snap(1);
      (function radioRibLoop() {
        requestAnimationFrame(radioRibLoop);
        radioSurge *= 0.91;
        radioRibbon.p1 = radioSurge;
        const baseR = soloKey ? 0.78 : 0.56;
        radioRibbon.level = baseR + radioSurge * 0.62;
      })();

      function lockElement(labelEl) {
        const val = labelEl.dataset.el || 'Volt';
        const elR = getElement();
        activeLabel = labelEl;
        radioSurge = 1.0;
        retSpread = 29;
        retFlash = 1.0;
        placeRadioRibbon();
        const dot = labelEl.querySelector('.dot');
        const wr = wrap.getBoundingClientRect();
        const dr = dot.getBoundingClientRect();
        const tx = dr.left - wr.left + dr.width / 2;
        const ty = dr.top - wr.top + dr.height / 2;
        retTx = tx;
        retTy = ty;

        flashHot(cell, 800);
        labels.forEach((l) => l.classList.remove('lit', 'hit'));
        sound.homing();

        // Launch twin sweeping Bézier homing ki missiles into the target circle!
        let impacted = false;
        const onHit = () => {
          if (impacted) return;
          impacted = true;
          retFlash = 1.0;
          retSpread = 12.5;
          labelEl.classList.add('lit', 'hit');
          rgbRecoil(labelEl);
          setTimeout(() => labelEl.classList.remove('hit'), 200);
          sound.crackle(1.3);
          fx.ring(tx, ty, { r0: 6, r1: 46, dur: 320, color: elR.hex.sec, outerColor: elR.hex.pri, width: 6.5 });
          fx.ring(tx, ty, { r0: 14, r1: 32, dur: 240, color: '#ffffff', outerColor: elR.hex.sec, width: 3 });
          fx.glint(tx, ty, { r: 24, dur: 240, color: elR.hex.sec });
          fx.sparks(tx, ty, { n: 16, speed: 205, dur: 420, colors: elR.hex.sparks, size: 3.4 });
          if (val === 'Volt' || elR.id === 'thunder') {
            fx.bolt(tx - 32, ty - 22, tx + 24, ty + 24, { dur: 220, width: 2.0, midColor: elR.hex.boltMid, outerColor: elR.hex.boltOut, outerColorDark: elR.hex.boltDark });
          }
          spawnSfx(wrap, 'ドシュッ!', { x: tx + 52, y: ty - 34, palette: elR.sfx, size: 21, tilt: -9, dur: 600 });
          line.textContent = `${val} locked on with Tactical Reticle + homing ki bolts!`;
          announce(`${val} selected`);
        };

        fx.homingBolt(8, ty - 42, tx, ty, { dur: 240, bend: -46, color: elR.hex.pri, midColor: elR.hex.sec, onHit });
        fx.homingBolt(10, ty + 44, tx, ty, { dur: 265, bend: 48, color: elR.hex.pri, midColor: elR.hex.sec });
      }

      labels.forEach((l) => {
        const inp = l.querySelector('input');
        inp.addEventListener('change', () => {
          if (inp.checked) lockElement(l);
        });
      });

      api.radio = {
        pick(val) {
          const l = labels.find((x) => x.dataset.el === val);
          if (!l) return;
          const inp = l.querySelector('input');
          inp.checked = true;
          lockElement(l);
        },
      };
    })();
  }

  // <aura-radio value="Flame">  ·  .value is Flame, Volt or Gale  ·  change event
  bridge({ root, emit }) {
    const inputs = this._inputs = [...root.querySelectorAll('input[type=radio]')];
    for (const i of inputs) i.addEventListener('change', () => { if (i.checked) emit('change', i.value); });
    if (this.getAttribute('label')) root.querySelector('legend').textContent = this.getAttribute('label');
    if (this.hasAttribute('value')) this.pick(this.getAttribute('value'));
  }
  get value() { return this._inputs.find((i) => i.checked)?.value ?? null; }
  set value(v) { this.pick(v); }
}

define('aura-radio', AuraRadio);
