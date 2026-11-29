// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-input>: generated from the Aura Clash showcase, then edited by hand. See input/README.md.
import { AuraElement, define } from '../runtime';

const markup = `
<div class="stage" id="s-ki">
  <div class="ki">
    <div class="ki-combo" aria-hidden="true">
      <span class="kc-lbl">COMBO</span>
      <b class="kc-num">00</b>
      <span class="kc-hits">HITS!</span>
    </div>
    <input type="text" placeholder="Enter command (press Enter)" aria-label="Battle command" autocomplete="off" spellcheck="false">
  </div>
</div>
<p class="line" id="l-ki">Focus to ignite ki aura &amp; levitate debris; type for caret sparks.</p>
`;

export class AuraInput extends AuraElement {
  static key = 'ki';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-ki');
      const cell = stage.closest('.cell');
      const wrap = stage.querySelector('.ki');
      const input = wrap.querySelector('input');
      const comboEl = wrap.querySelector('.ki-combo');
      const comboNum = comboEl?.querySelector('.kc-num');
      const line = document.getElementById('l-ki');

      const aura = makeAura(wrap, { mode: 'kiAura', palette: 'solar', height: 54, speed: 1.5, z: 2 });
      const fxPebbles = makeFx(wrap, { z: 3, bleed: 32 }); // strictly behind the text input (z: 4)!
      const fx = makeFx(wrap, { z: 7, bleed: 96 });

      // Hidden measurer for exact caret X sparks
      const measureCtx = document.createElement('canvas').getContext('2d');
      let focused = false;
      let lastArc = 0;
      let comboCount = 0;
      let comboDecayTimer = null;

      function renderCombo(count, { pop = true, finisher = false } = {}) {
        comboCount = Math.max(0, Math.min(99, count));
        if (!comboEl || !comboNum) return;
        if (comboCount <= 0) {
          comboEl.classList.remove('show', 'pop', 'finisher');
          aura.level = focused ? 0.82 : 0.4;
          return;
        }
        comboNum.textContent = String(comboCount).padStart(2, '0');
        comboEl.classList.add('show');
        comboEl.classList.toggle('finisher', finisher);
        aura.level = Math.min(1.85, 0.85 + comboCount * 0.085);
        aura.speed = 1.45 + Math.min(1.1, comboCount * 0.08);
        if (pop) {
          comboEl.classList.remove('pop');
          void comboEl.offsetWidth;
          comboEl.classList.add('pop');
          clearTimeout(comboEl._popTimer);
          comboEl._popTimer = setTimeout(() => comboEl.classList.remove('pop'), 140);
        }
      }

      // Persistent levitating angular pebbles rising cleanly around the exterior of the field!
      const pebbles = [...Array(11)].map((_, i) => ({
        x: -0.04 + (i / 10) * 1.08 + (Math.random() - 0.5) * 0.05,
        y: Math.random(),
        vy: 0.24 + Math.random() * 0.28,
        sz: 3.5 + Math.random() * 4.2,
        rot: Math.random() * 6.28,
        rv: (Math.random() - 0.5) * 3.5,
        alpha: 0,
      }));

      fxPebbles.addPersistent((c, T, dark) => {
        const dt = 0.016;
        const iw = input.offsetWidth;
        const ix = input.offsetLeft;
        const iy = input.offsetTop;
        const ih = input.offsetHeight;

        let any = false;
        for (const p of pebbles) {
          p.alpha += ((focused ? 1 : 0) - p.alpha) * 0.1;
          if (p.alpha < 0.02) continue;
          any = true;
          p.y += p.vy * dt;
          if (p.y > 1.0) p.y = 0;
          p.rot += p.rv * dt;

          const px = ix + p.x * iw + Math.sin(T * 0.004 + p.rot) * 4;
          const py = iy + ih + 10 - p.y * (ih + 74);
          const fade = Math.sin(p.y * Math.PI) * p.alpha;
          const s = p.sz;

          c.save();
          c.translate(px, py);
          c.rotate(p.rot);
          c.globalAlpha = fade * 0.9;
          c.fillStyle = dark ? '#4c4668' : '#352e45';
          c.strokeStyle = dark ? '#ffbe2e' : '#17121f';
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(-s, s * 0.4);
          c.lineTo(-s * 0.3, -s * 0.75);
          c.lineTo(s * 0.85, -s * 0.35);
          c.lineTo(s * 0.5, s * 0.7);
          c.closePath();
          c.fill();
          c.stroke();
          c.restore();
        }

        if (focused && T - lastArc > 520 + Math.random() * 500) {
          lastArc = T;
          const side = Math.random() < 0.5 ? ix + 4 : ix + iw - 4;
          fx.bolt(side, iy + ih - 4, side + (side < ix + iw / 2 ? -18 : 18), iy - 28, {
            dur: 200, width: 1.7, jag: 0.28, anchorFlare: false,
          });
        }
        if (!any && !focused) return;
      });

      function placeKiAura() {
        const padX = 28, padTop = 82, padBot = 20;
        aura.place(input.offsetLeft - padX, input.offsetTop - padTop, input.offsetWidth + padX * 2, input.offsetHeight + padTop + padBot, {
          cx: padX + input.offsetWidth / 2,
          cy: padTop + input.offsetHeight / 2,
          hw: input.offsetWidth / 2,
          hh: input.offsetHeight / 2,
          r: 12,
        });
      }
      layoutCallbacks.push(placeKiAura);
      placeKiAura();

      function caretX() {
        const cs = getComputedStyle(input);
        measureCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const txt = input.value.slice(0, input.selectionStart ?? input.value.length);
        const w = measureCtx.measureText(txt).width;
        return input.offsetLeft + Math.min(input.offsetWidth - 18, 16 + w);
      }

      input.addEventListener('focus', () => {
        focused = true;
        placeKiAura();
        aura.level = Math.max(0.85, 0.85 + comboCount * 0.08);
        aura.on = true;
        flashHot(cell, 900);
        const cx = input.offsetLeft + input.offsetWidth / 2;
        const cy = input.offsetTop + input.offsetHeight / 2;
        const elF = getElement();
        fx.ring(cx, cy, { r0: 28, r1: 112, dur: 320, color: elF.hex.sec, outerColor: elF.hex.pri, width: 5.5, aspect: 0.34 });
        sound.crackle(0.95);
        line.textContent = 'KI CHARGING — type to build combo hits, press Enter for Finisher!';
      });

      input.addEventListener('blur', () => {
        focused = false;
        aura.on = false;
        line.textContent = 'Power lowered. Focus again to ignite ki.';
      });

      input.addEventListener('input', () => {
        const x = caretX();
        const y = input.offsetTop + input.offsetHeight / 2;
        const elK = getElement();
        const len = input.value.length;
        clearTimeout(comboDecayTimer);
        if (len === 0) {
          renderCombo(0, { pop: false });
        } else {
          const nextHits = Math.max(comboCount + 1, len);
          renderCombo(nextHits, { pop: true, finisher: false });
          sound.comboTick(nextHits);
          fx.glint(x, y, { r: 17, dur: 185, color: elK.hex.sec });
          fx.sparks(x, y, { n: 7, speed: 145, dur: 270, colors: elK.hex.sparks, gravity: 55, size: 2.8 });
          if (nextHits >= 5 && nextHits % 5 === 0) {
            fx.ring(x, y, { r0: 6, r1: 38, dur: 240, color: elK.hex.sec, outerColor: elK.hex.pri, width: 4.5 });
          }
          line.textContent = `${String(nextHits).padStart(2, '0')} HIT COMBO! Press Enter to detonate Finisher.`;
          comboDecayTimer = setTimeout(() => {
            if (!focused) renderCombo(0, { pop: false });
          }, 4500);
        }
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          ctx.emit('aura-submit', input.value);
          const cmd = input.value.trim() || 'FINISHER';
          const cx = input.offsetLeft + input.offsetWidth / 2;
          const cy = input.offsetTop + input.offsetHeight / 2;
          const elK = getElement();
          const hits = Math.max(1, comboCount || cmd.length);
          renderCombo(hits, { pop: true, finisher: true });
          flashHot(cell, 1200);
          sound.unleash();
          shake(wrap, 8, 280);
          rgbRecoil(wrap);
          // Full Sakuga Combo Finisher: 2-frame B&W impact flash + refractive shockwave bubble + slash cleave!
          fx.impactFrame(cx, cy, {
            rMax: 118,
            spikes: 26,
            dur: 390,
            colors: elK.hex.sparks,
          });
          fx.ring(cx, cy, { r0: 24, r1: 152, dur: 400, color: elK.hex.sec, outerColor: elK.hex.pri, width: 8.5, aspect: 0.36 });
          fx.slash(input.offsetLeft - 14, cy + 8, input.offsetLeft + input.offsetWidth + 14, cy - 10, {
            dur: 280, bend: -16, width: 15, color: elK.hex.slash, midColor: elK.hex.slashMid,
          });
          fx.sparks(cx, cy, { n: 24, speed: 270, dur: 480, debris: true, colors: elK.hex.sparks });
          spawnSfx(wrap, hits >= 5 ? '極・発動!!' : 'ゴゴゴッ!', {
            x: cx - 32, y: input.offsetTop - 26, palette: elK.sfx, size: 25, tilt: -9, dur: 820,
          });
          line.textContent = `COMBO FINISHER (${hits} HITS) · "${cmd}"!`;
          announce(`Combo finisher executed ${cmd} with ${hits} hits`);
        }
      });

      api.ki = {
        focus: () => input.focus(),
        blur: () => input.blur(),
        type: (txt, { finish = false } = {}) => {
          input.focus();
          comboCount = 0;
          input.value = '';
          for (let i = 0; i < txt.length; i++) {
            input.value = txt.slice(0, i + 1);
            input.dispatchEvent(new Event('input'));
          }
          if (finish) input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        },
        execute: (txt) => {
          input.focus();
          comboCount = Math.max(0, (txt?.length || 1) - 1);
          input.value = txt;
          input.dispatchEvent(new Event('input'));
          input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        },
      };
    })();
  }

  // <aura-input placeholder="Type a command" label="Command">  ·  .value  ·  aura-submit on Enter (input events reach the page as usual)
  bridge({ root }) {
    const input = this._input = root.querySelector('input');
    if (this.hasAttribute('placeholder')) input.placeholder = this.getAttribute('placeholder');
    if (this.getAttribute('label')) input.setAttribute('aria-label', this.getAttribute('label'));
    if (this.hasAttribute('value')) input.value = this.getAttribute('value');
  }
  get value() { return this._input.value; }
  set value(v) { this._input.value = String(v ?? ''); }
}

define('aura-input', AuraInput);
