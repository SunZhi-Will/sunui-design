// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-button>: generated from the Aura Clash showcase, then edited by hand. See button/README.md.
import { AuraElement, define } from '../runtime';

const markup = `
<div class="stage" id="s-button">
  <button class="unleash" type="button">Unleash</button>
</div>
<p class="line" id="l-button">Hold to build pressure, release for a 2-frame impact burst.</p>
`;

export class AuraButton extends AuraElement {
  static key = 'button';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-button');
      const cell = stage.closest('.cell');
      const btn = stage.querySelector('.unleash');
      const line = document.getElementById('l-button');
      const fx = makeFx(stage, { z: 8, bleed: 32 });
      const kiFlame = makeAura(stage, { mode: 'celKiFlame', palette: 'arcane', height: 92, speed: 1.35, z: 1 });
      const aura = makeAura(stage, { mode: 'burstFlare', palette: 'solar', speed: 1.5, z: 2 });

      let burstT0 = -1;
      let burstDur = 480;
      let holdTimer = null;
      let holding = false;
      let hovering = false;
      let chargePower = 0;
      let flameLevel = 0.78;

      function placeBurst() {
        const w = stage.clientWidth, h = stage.clientHeight;
        const size = Math.min(340, Math.max(250, Math.min(w, h) * 1.15));
        aura.place((w - size) / 2, (h - size) / 2, size, size, {
          cx: size / 2, cy: size / 2, hw: 70, hh: 26, r: 14,
        });
        const bw = btn.offsetWidth || 168;
        const bh = btn.offsetHeight || 52;
        const fw = Math.max(280, bw + 120);
        const fh = 228;
        const fx0 = (w - fw) / 2;
        const fy0 = (h / 2) - fh + bh / 2 + 24;
        kiFlame.place(fx0, fy0, fw, fh, {
          cx: fw / 2,
          cy: fh - bh / 2 - 24,
          hw: bw / 2 - 2,
          hh: bh / 2 - 2,
          r: bh / 2,
        });
      }
      layoutCallbacks.push(placeBurst);
      placeBurst();
      kiFlame.level = flameLevel;
      kiFlame.snap(1);

      // Drive celKiFlame breathing + burstFlare p1 uniform smoothly (calm gallery breathing -> blazing overdrive!)
      (function burstLoop(now) {
        requestAnimationFrame(burstLoop);
        const idleLvl = soloKey ? 0.78 : 0.56;
        const wantLvl = holding ? (1.12 + chargePower * 0.36) : hovering ? 1.14 : idleLvl;
        flameLevel += (wantLvl - flameLevel) * 0.14;
        kiFlame.level = flameLevel;
        kiFlame.speed = holding ? 2.10 : hovering ? 1.62 : (soloKey ? 1.28 : 1.12);
        if (burstT0 >= 0) {
          const k = (now - burstT0) / burstDur;
          if (k >= 1) {
            burstT0 = -1;
            aura.snap(0);
          } else {
            aura.p1 = k;
            aura.snap(1);
          }
        }
      })(performance.now());

      btn.addEventListener('pointerenter', () => { hovering = true; });
      btn.addEventListener('pointerleave', () => { hovering = false; });

      function fire(power = 1) {
        flashHot(cell, 950);
        placeBurst();
        const cx = stage.clientWidth / 2;
        const cy = stage.clientHeight / 2;
        const scale = 0.92 + power * 0.24;

        btn.classList.remove('down');
        btn.classList.remove('sheen');
        void btn.offsetWidth;

        // 45ms anime hit-stop freeze before spring rebound!
        const el = getElement();
        sound.unleash();
        fx.impactFrame(cx, cy, {
          rMax: 126 * scale,
          spikes: 28,
          dur: 370,
          colors: el.hex.sparks,
        });
        burstT0 = performance.now();
        burstDur = 460 + power * 100;
        aura.p1 = 0.01;
        aura.snap(1);

        setTimeout(() => {
          btn.classList.add('rebound', 'sheen');
          shake(stage, 7 * scale, 260);
          rgbRecoil(btn);
          fx.ring(cx, cy, { r0: 26, r1: 125 * scale, dur: 400, color: el.hex.sec, outerColor: el.hex.pri, width: 9 });
          fx.ring(cx, cy, { r0: 22, r1: 112 * scale, dur: 360, color: el.hex.ring, outerColor: el.hex.ringOut, width: 6, aspect: 0.44, tilt: -0.26 });
          fx.sparks(cx, cy, { n: Math.round(24 * scale), speed: 300 * scale, dur: 580, debris: true, size: 4.8, colors: el.hex.sparks });
          for (let i = 0; i < 2; i++) {
            const a = (i === 0 ? -0.45 : 2.65) + (Math.random() - 0.5) * 0.4;
            fx.bolt(
              cx + Math.cos(a) * 32, cy + Math.sin(a) * 18,
              cx + Math.cos(a) * 116 * scale, cy + Math.sin(a) * 86 * scale,
              { dur: 240, width: 2.4, jag: 0.26, midColor: el.hex.boltMid, outerColor: el.hex.boltOut, outerColorDark: el.hex.boltDark }
            );
          }
          spawnSfx(stage, 'ドゴォン!', { x: cx + 26, y: cy - 66, palette: el.sfx, size: 30, tilt: -12, dur: 760 });
          setTimeout(() => btn.classList.remove('rebound'), 160);
        }, 45);

        line.textContent = power > 1.2
          ? 'OVERCHARGED FINISHER! Full impact frame + debris scatter.'
          : 'FINISHING BLOW! 2-frame B&W impact burst + ki flare.';
        announce('Unleash finishing blow triggered');
      }

      function startHold() {
        if (holding) return;
        holding = true;
        chargePower = 0.7;
        btn.classList.add('down');
        line.textContent = 'Building pressure… release to detonate!';
        const cx0 = stage.clientWidth / 2, cy0 = stage.clientHeight / 2;
        const el0 = getElement();
        fx.compressRings(cx0, cy0, { hw: (btn.offsetWidth || 168) / 2, hh: (btn.offsetHeight || 52) / 2, dur: 380, pri: el0.hex.pri, sec: el0.hex.sec });
        holdTimer = setInterval(() => {
          chargePower = Math.min(1.55, chargePower + 0.16);
          const cx = stage.clientWidth / 2, cy = stage.clientHeight / 2;
          const el = getElement();
          fx.compressRings(cx, cy, { hw: (btn.offsetWidth || 168) / 2, hh: (btn.offsetHeight || 52) / 2, dur: 320, pri: el.hex.pri, sec: el.hex.sec });
          fx.sparks(cx, cy, { n: 5, speed: 95, dur: 240, colors: el.hex.sparks, gravity: -20, size: 3 });
          sound.crackle(1.2 + chargePower * 0.4);
        }, 150);
      }

      function releaseHold() {
        if (!holding) return;
        holding = false;
        clearInterval(holdTimer);
        fire(chargePower);
      }

      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        btn.setPointerCapture?.(e.pointerId);
        startHold();
      });
      btn.addEventListener('pointerup', releaseHold);
      btn.addEventListener('pointercancel', () => {
        holding = false;
        clearInterval(holdTimer);
        btn.classList.remove('down');
      });
      btn.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          btn.classList.add('down');
          setTimeout(() => fire(1.0), 90);
        }
      });

      api.button = { fire };
    })();
  }

  // <aura-button label="Deploy" disabled>  ·  click events reach the page as usual
  bridge({ root }) {
    const b = this._btn = root.querySelector('.unleash');
    const label = this.getAttribute('label') || this.textContent.trim();
    if (label) b.textContent = label;
    b.disabled = this.hasAttribute('disabled');
  }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { this.toggleAttribute('disabled', !!v); if (this._btn) this._btn.disabled = !!v; }
}

define('aura-button', AuraButton);
