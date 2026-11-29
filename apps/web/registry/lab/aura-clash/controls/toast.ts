// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-toast>: generated from the Aura Clash showcase, then edited by hand. See toast/README.md.
import { AuraElement, define } from '../runtime';

const markup = `
<div class="stage" id="s-nm">
  <div class="nm-outer">
    <div class="nm">
      <div class="dim"></div>
      <div class="cutin" aria-hidden="true">
        <svg viewBox="0 0 600 90" preserveAspectRatio="none">
          <!-- Radiating high-speed manga speedlines -->
          <g stroke="#ffffff" stroke-opacity="0.32" stroke-width="2">
            <line x1="0" y1="12" x2="600" y2="12"/><line x1="0" y1="24" x2="600" y2="24"/>
            <line x1="0" y1="68" x2="600" y2="68"/><line x1="0" y1="79" x2="600" y2="79"/>
          </g>
          <g stroke="#34d8ff" stroke-opacity="0.55" stroke-width="3">
            <line x1="40" y1="36" x2="580" y2="32"/><line x1="10" y1="56" x2="550" y2="59"/>
          </g>
          <!-- Fierce stylized anime power-eye glint (pure abstract graphic silhouette) -->
          <g transform="translate(260, 45)">
            <path d="M-86 4 Q-22 -24 72 -12 Q24 14 -86 4 Z" fill="#090b18" stroke="#34d8ff" stroke-width="2.5"/>
            <path d="M-46 0 Q-6 -14 42 -6 Q6 10 -46 0 Z" fill="#ffffff"/>
            <circle cx="0" cy="-2" r="9" fill="#ffbe2e"/>
            <circle cx="0" cy="-2" r="4.5" fill="#e8194a"/>
            <circle cx="2" cy="-4" r="2" fill="#ffffff"/>
            <!-- Blazing horizontal eye-glint flare -->
            <path d="M-160 -2 L0 -6 L190 -2 L0 2 Z" fill="#ffffff" opacity="0.92"/>
            <path d="M-4 -36 L0 -2 L4 34 L-4 -2 Z" fill="#34d8ff" opacity="0.88"/>
          </g>
        </svg>
      </div>
      <div class="toast-slot">
        <div class="toast" role="status" aria-live="polite">
          <div class="ico">!</div>
          <div>
            <b>NEW MESSAGE</b>
            <span class="msg"></span>
          </div>
          <button class="x" type="button" aria-label="Dismiss notification">×</button>
        </div>
      </div>
    </div>
    <button class="nm-send" type="button">Send cut-in alert</button>
  </div>
</div>
<p class="line" id="l-nm">Trigger a super cut-in alert, then click × to bisect it.</p>
`;

export class AuraToast extends AuraElement {
  static key = 'nm';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-nm');
      const cell = stage.closest('.cell');
      const box = stage.querySelector('.nm');
      const dim = box.querySelector('.dim');
      const cutin = box.querySelector('.cutin');
      const slot = box.querySelector('.toast-slot');
      const toast = box.querySelector('.toast');
      const msgEl = toast.querySelector('.msg');
      const closeBtn = toast.querySelector('.x');
      const sendBtn = stage.querySelector('.nm-send');
      const line = document.getElementById('l-nm');

      const aura = makeAura(box, { mode: 'flameBar', palette: 'solar', height: 22, speed: 1.5, z: 6 });
      const fx = makeFx(box, { z: 9, bleed: 0 });

      const MESSAGES = [
        'Challenger approaching — lobby match ready in 5s.',
        'Combo rank S++ achieved! Replay saved to gallery.',
        'Super gauge full — Overdrive deployment unlocked.',
        'Frame data updated: zero dropped frames on GPU.',
      ];
      let msgIdx = 0;
      let isUp = false;
      let busy = false;
      let lastToastBolt = 0;

      function placeToastAura() {
        const padX = 16, padTop = 48, padBot = 14;
        const tx = slot.offsetLeft;
        const ty = slot.offsetTop;
        const tw = toast.offsetWidth || (box.clientWidth - 36);
        const th = toast.offsetHeight || 68;
        aura.place(tx - padX, ty - padTop, tw + padX * 2, th + padTop + padBot, {
          cx: padX + tw / 2,
          cy: padTop + th / 2,
          hw: tw / 2,
          hh: th / 2,
          r: 14,
        });
        aura.p1 = padX + tw; // entire width lit!
        aura.level = 1.6;
      }
      layoutCallbacks.push(placeToastAura);

      function arrive(message) {
        if (busy) return;
        nextMessage = typeof message === 'string' ? message : null;
        busy = true;
        isUp = false;
        aura.snap(0);
        toast.classList.remove('up');
        toast.style.opacity = '0';
        msgEl.textContent = nextMessage ?? ctx.host.getAttribute('message') ?? MESSAGES[msgIdx++ % MESSAGES.length];

        flashHot(cell, 1700);
        sound.cutIn();
        line.textContent = 'SUPER CUT-IN INTERRUPT!';

        const w = box.clientWidth, h = box.clientHeight;

        // 1. Stage dims + slanted anime super cut-in blasts across with eye-glint freeze!
        dim.animate([
          { opacity: 0 },
          { opacity: 0.72, offset: 0.14 },
          { opacity: 0.65, offset: 0.74 },
          { opacity: 0 },
        ], { duration: 920, fill: 'forwards' });

        cutin.animate([
          { opacity: 1, transform: 'rotate(-7deg) translateX(-110%) scaleY(0.45)' },
          { opacity: 1, transform: 'rotate(-7deg) translateX(0%) scaleY(1.06)', offset: 0.15 },
          { opacity: 1, transform: 'rotate(-7deg) translateX(2%) scaleY(1.0)', offset: 0.74 },
          { opacity: 0, transform: 'rotate(-7deg) translateX(110%) scaleY(0.35)' },
        ], { duration: 820, easing: 'cubic-bezier(0.14, 0.9, 0.25, 1)', fill: 'forwards' });

        fx.speedLines(0, h * 0.45, w, h * 0.45, { n: 18, spreadY: 56, dur: 640, color: '#38e4ff' });
        spawnSfx(box, 'カッ!!', { x: w * 0.76, y: h * 0.28, palette: 'cyan', size: 32, tilt: -14, dur: 760 });

        // 2. Toast slams down from above with crackling live WebGL fire border!
        setTimeout(() => {
          placeToastAura();
          toast.classList.add('up');
          toast.animate([
            { opacity: 0, transform: 'translateY(-38px) scale(1.08, 0.88)' },
            { opacity: 1, transform: 'translateY(4px) scale(0.98, 1.04)', offset: 0.52 },
            { opacity: 1, transform: 'translateY(0) scale(1)' },
          ], { duration: 280, easing: 'cubic-bezier(0.2, 1.5, 0.35, 1)', fill: 'forwards' });

          shake(box, 5, 220);
          rgbRecoil(toast);
          const elN = getElement();
          const tx = slot.offsetLeft + toast.offsetWidth / 2;
          const ty = slot.offsetTop + toast.offsetHeight / 2;
          fx.ring(tx, ty, { r0: 26, r1: 155, dur: 360, color: elN.hex.sec, outerColor: elN.hex.pri, width: 7, aspect: 0.32 });
          fx.bolt(slot.offsetLeft + 10, slot.offsetTop + 6, slot.offsetLeft + toast.offsetWidth - 10, slot.offsetTop + toast.offsetHeight - 6, {
            dur: 280, width: 2.2, midColor: elN.hex.boltMid, outerColor: elN.hex.boltOut, outerColorDark: elN.hex.boltDark,
          });
          fx.sparks(tx, ty, { n: 18, speed: 230, dur: 440, colors: elN.hex.sparks });
          aura.on = true;
          isUp = true;
          busy = false;
          line.textContent = 'Alert landed with live HDR flame border. Click × to katana-bisect it.';
          announce(`New message: ${msgEl.textContent}`);
        }, 580);
      }

      let nextMessage = null;
      function dismiss({ holdMs = 0 } = {}) {
        if (!isUp || busy) return;
        ctx.emit('aura-dismiss');
        isUp = false;
        busy = true;
        aura.snap(0);
        toast.classList.remove('up');

        const elN = getElement();
        const sx = slot.offsetLeft, sy = slot.offsetTop;
        const tw = toast.offsetWidth, th = toast.offsetHeight;

        // True glowing 14-deg diagonal katana bisect split across the full toast card!
        toast.getAnimations().forEach((a) => a.cancel());
        const topHalf = toast.cloneNode(true);
        const botHalf = toast.cloneNode(true);
        topHalf.className = 'toast half';
        botHalf.className = 'toast half';
        topHalf.style.opacity = '1';
        botHalf.style.opacity = '1';
        topHalf.style.clipPath = 'polygon(0 0, 100% 0, 100% 24%, 0 76%)';
        botHalf.style.clipPath = 'polygon(0 76%, 100% 24%, 100% 100%, 0 100%)';

        const seam = document.createElement('div');
        seam.className = 'bisect-seam';

        toast.style.opacity = '0';
        slot.append(topHalf, botHalf, seam);

        // Blazing diagonal katana slash + molten edge sparks along the exact 14-deg cut!
        sound.slash(1.28);
        shake(box, 7, 260);
        rgbRecoil(box);
        fx.slash(sx + tw + 16, sy + th * 0.14, sx - 16, sy + th * 0.86, {
          dur: 340, bend: -10, width: 18, color: elN.hex.slash, midColor: elN.hex.slashMid,
        });
        for (const frac of [0.22, 0.50, 0.78]) {
          const px = sx + tw * frac;
          const py = sy + th * (0.76 - frac * 0.52);
          fx.sparks(px, py, { n: 10, speed: 235, dur: 460, colors: elN.hex.sparks, size: 3.4 });
        }
        fx.glint(sx + tw * 0.52, sy + th * 0.49, { r: 30, dur: 280, color: '#ffffff' });
        spawnSfx(box, '一刀両断!!', { x: sx + tw * 0.54, y: sy + th + 38, palette: elN.sfx, size: 26, tilt: -11, dur: 740 });

        const dur = 540 + holdMs;
        const splitAt = holdMs > 0 ? 0.18 : 0.20;
        const holdAt = holdMs > 0 ? 0.78 : 0.22;

        seam.animate([
          { opacity: 0, transform: 'translateY(-50%) rotate(-10.5deg) scaleX(0.08) scaleY(1.8)' },
          { opacity: 1, transform: 'translateY(-50%) rotate(-10.5deg) scaleX(1.06) scaleY(1.25)', offset: 0.14 },
          { opacity: 0.95, transform: 'translateY(-50%) rotate(-10.5deg) scaleX(1.02) scaleY(0.95)', offset: holdAt },
          { opacity: 0, transform: 'translateY(-50%) rotate(-10.5deg) scaleX(1.12) scaleY(0.15)' },
        ], { duration: dur, easing: 'cubic-bezier(0.18, 0.9, 0.3, 1)', fill: 'forwards' });

        // Brief katana hit-stop, then both halves shear cleanly apart along the diagonal cut vector!
        const a1 = topHalf.animate([
          { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
          { transform: 'translate(-2px, -1px) rotate(0deg)', opacity: 1, offset: splitAt },
          { transform: 'translate(-22px, -14px) rotate(-2.4deg)', opacity: holdMs > 0 ? 0.96 : 0.45, offset: holdAt },
          { transform: 'translate(-34px, -22px) rotate(-4deg)', opacity: 0 },
        ], { duration: dur, easing: 'cubic-bezier(0.22, 0.85, 0.35, 1)', fill: 'forwards' });

        botHalf.animate([
          { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
          { transform: 'translate(2px, 1px) rotate(0deg)', opacity: 1, offset: splitAt },
          { transform: 'translate(24px, 15px) rotate(2.6deg)', opacity: holdMs > 0 ? 0.96 : 0.45, offset: holdAt },
          { transform: 'translate(38px, 24px) rotate(4.2deg)', opacity: 0 },
        ], { duration: dur, easing: 'cubic-bezier(0.22, 0.85, 0.35, 1)', fill: 'forwards' });

        a1.onfinish = () => {
          topHalf.remove();
          botHalf.remove();
          seam.remove();
          busy = false;
          line.textContent = 'Clean 14° katana bisect! Press "Send cut-in alert" to fire again.';
          announce('Notification dismissed');
        };
      }

      // Subtle living sparks on landed toast
      (function toastIdle(now) {
        requestAnimationFrame(toastIdle);
        if (isUp && fx.visible && now - lastToastBolt > 1100 + Math.random() * 700) {
          lastToastBolt = now;
          const sx = slot.offsetLeft, sy = slot.offsetTop, tw = toast.offsetWidth;
          const rx = sx + 20 + Math.random() * (tw - 60);
          fx.bolt(rx, sy, rx + 42, sy - 6, { dur: 170, width: 1.5, jag: 0.25, anchorFlare: false });
        }
      })(performance.now());

      sendBtn.addEventListener('click', arrive);
      closeBtn.addEventListener('click', () => dismiss());

      api.nm = {
        get up() { return isUp; },
        arrive,
        dismiss,
      };
    })();
  }

  // <aura-toast heading="Saved" message="All changes are live.">  ·  .arrive('text')  ·  aura-dismiss
  bridge({ root }) {
    if (this.hasAttribute('heading')) root.querySelector('.toast b').textContent = this.getAttribute('heading');
  }
  get open() { return this.up; }
}

define('aura-toast', AuraToast);
