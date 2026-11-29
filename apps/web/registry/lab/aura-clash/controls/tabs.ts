// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// <aura-tabs>: generated from the Aura Clash showcase, then edited by hand. See tabs/README.md.
// SunUI: the original's fixed violet accents turned to cobalt (engine/sunui-skin.ts); element palettes keep their own colours.
import { AuraElement, define } from '../runtime';

const markup = `
<div class="stage" id="s-tabs">
  <div class="tabs-wrap">
    <div class="tabs" role="tablist" aria-label="Battle stance">
      <span class="tab-slider" aria-hidden="true"></span>
      <button role="tab" aria-selected="true" id="tab-1" data-stance="flame">Form 1</button>
      <button role="tab" aria-selected="false" tabindex="-1" id="tab-2" data-stance="volt">Form 2</button>
      <button role="tab" aria-selected="false" tabindex="-1" id="tab-3" data-stance="void">Form 3</button>
    </div>
    <div class="tabpanel" role="tabpanel" aria-labelledby="tab-1">Flame Stance — relentless solar pressure.</div>
  </div>
</div>
<p class="line" id="l-tabs">Switch forms to launch a tag-in crescent slash.</p>
`;

export class AuraTabs extends AuraElement {
  static key = 'tabs';
  static markup = markup;

  setup(ctx) {
    const { document, soloKey, state, ELEMENTS, getElement, elStyleIdx, sound, spawnSfx, mountLiveSfx, layoutCallbacks, api, makeAura, makeFx, shake, flashHot, rgbRecoil, announce } = ctx;
    (() => {
      const stage = document.getElementById('s-tabs');
      const cell = stage.closest('.cell');
      const wrap = stage.querySelector('.tabs-wrap');
      const tabBar = wrap.querySelector('.tabs');
      const tabSlider = tabBar?.querySelector('.tab-slider');
      const tabs = [...wrap.querySelectorAll('[role="tab"]')];
      const panel = wrap.querySelector('[role="tabpanel"]');
      const line = document.getElementById('l-tabs');

      const aura = makeAura(wrap, { mode: 'kiAura', palette: 'solar', height: 34, speed: 1.4, z: 1 });
      const tabRibbon = makeAura(wrap, { mode: 'brushRibbon', palette: 'arcane', speed: 1.55, z: 2 });
      const fx = makeFx(wrap, { z: 8, bleed: 32 });
      let tabSurge = 0.2;

      const STANCES = {
        flame: { pal: 'solar',  col: '#e8194a', mid: '#ffbe2e', sfx: 'solar',  copy: 'Flame Stance — relentless solar pressure.' },
        volt:  { pal: 'volt',   col: '#2542e8', mid: '#38e4ff', sfx: 'cyan',   copy: 'Volt Stance — hyper-velocity counter frames.' },
        void:  { pal: 'arcane', col: '#2a93e6', mid: '#7896ff', sfx: 'arcane', copy: 'Void Stance — phantom guard-break mixups.' },
      };

      let currentIdx = 0;

      function syncTabSlider(tabEl) {
        if (!tabSlider || !tabEl) return;
        tabSlider.style.left = `${tabEl.offsetLeft}px`;
        tabSlider.style.width = `${tabEl.offsetWidth}px`;
      }

      function spawnTabGhosts(fromTab, toTab, elSpec) {
        if (!tabBar || !fromTab || !toTab || fromTab === toTab) return;
        const x0 = fromTab.offsetLeft, w0 = fromTab.offsetWidth;
        const x1 = toTab.offsetLeft,   w1 = toTab.offsetWidth;
        const ghostCols = [elSpec.hex.pri, elSpec.hex.sec, '#38ecff'];
        for (let g = 0; g < 3; g++) {
          const f = (g + 1) / 4;
          const gx = x0 + (x1 - x0) * f;
          const gw = w0 + (w1 - w0) * f;
          const gh = document.createElement('span');
          gh.className = 'tab-ghost';
          gh.style.left = `${gx}px`;
          gh.style.width = `${gw}px`;
          gh.style.background = ghostCols[g % ghostCols.length];
          gh.style.boxShadow = `0 0 18px ${ghostCols[g % ghostCols.length]}`;
          tabBar.appendChild(gh);
          const anim = gh.animate([
            { opacity: 0.72 - g * 0.14, transform: `scaleX(1.08) translateX(${(x1 > x0 ? -6 : 6) * (3 - g)}px)` },
            { opacity: 0, transform: 'scaleX(0.92) translateX(0px)' },
          ], { duration: 280 + g * 55, delay: g * 24, easing: 'cubic-bezier(0.2, 0.85, 0.35, 1)', fill: 'forwards' });
          anim.onfinish = () => gh.remove();
        }
      }

      function tabCenter(el) {
        const wr = wrap.getBoundingClientRect();
        const tr = el.getBoundingClientRect();
        return {
          x: tr.left - wr.left + tr.width / 2,
          y: tr.top - wr.top + tr.height / 2,
          w: tr.width,
          h: tr.height,
          left: tr.left - wr.left,
          top: tr.top - wr.top,
        };
      }

      function placeTabAura() {
        const active = tabs[currentIdx];
        syncTabSlider(active);
        const m = tabCenter(active);
        const padX = 32, padTop = 68, padBot = 14;
        aura.place(m.left - padX, m.top - padTop, m.w + padX * 2, m.h + padTop + padBot, {
          cx: padX + m.w / 2,
          cy: padTop + m.h / 2,
          hw: m.w / 2 - 2,
          hh: m.h / 2 - 2,
          r: 10,
        });
        if (tabBar) {
          const bm = tabCenter(tabBar);
          const rPadX = 64, rPadY = 58;
          tabRibbon.place(bm.left - rPadX, bm.top - rPadY, bm.w + rPadX * 2, bm.h + rPadY * 2, {
            cx: rPadX + bm.w / 2,
            cy: rPadY + bm.h / 2,
            hw: bm.w / 2 - 2,
            hh: bm.h / 2 - 2,
            r: 16,
          });
        }
      }
      layoutCallbacks.push(placeTabAura);
      placeTabAura();
      aura.snap(1);
      tabRibbon.level = soloKey ? 0.80 : 0.56;
      tabRibbon.p2 = elStyleIdx(state.el);
      tabRibbon.snap(1);
      (function tabRibLoop() {
        requestAnimationFrame(tabRibLoop);
        tabSurge *= 0.92;
        tabRibbon.p1 = tabSurge;
        const baseT = soloKey ? 0.80 : 0.56;
        tabRibbon.level = baseT + tabSurge * 0.62;
      })();

      function selectTab(idx, animate = true) {
        if (idx === currentIdx && animate) return;
        const prevTab = tabs[currentIdx];
        const nextTab = tabs[idx];
        const st = STANCES[nextTab.dataset.stance] || STANCES.flame;

        tabs.forEach((t, i) => {
          t.setAttribute('aria-selected', String(i === idx));
          t.tabIndex = i === idx ? 0 : -1;
        });
        panel.textContent = ctx.host._panels?.[idx] ?? st.copy;
        panel.setAttribute('aria-labelledby', nextTab.id);

        const from = tabCenter(prevTab);
        const el = getElement();
        currentIdx = idx;
        aura.setPalette(el.aura);
        placeTabAura();
        const to = tabCenter(nextTab);

        if (animate) {
          tabSurge = 1.0;
          flashHot(cell, 750);
          rgbRecoil(tabBar);
          spawnTabGhosts(prevTab, nextTab, el);
          sound.slash(idx === 1 ? 1.2 : idx === 2 ? 0.9 : 1.05);
          const dirRight = to.x >= from.x;
          fx.slash(from.x, from.y + 4, to.x, to.y - 4, {
            dur: 290,
            bend: dirRight ? -34 : 34,
            width: 18,
            color: el.hex.slash,
            midColor: el.hex.slashMid,
          });
          fx.glint(to.x, to.y - 8, { r: 26, dur: 260, color: el.hex.sec, delay: 75 });
          fx.sparks(to.x, to.y - 4, {
            n: 16, speed: 215, dur: 420,
            colors: el.hex.sparks,
            delay: 70,
          });
          if (nextTab.dataset.stance === 'volt' || el.id === 'thunder') {
            fx.bolt(from.x, from.y, to.x, to.y, { dur: 220, width: 2.2, midColor: el.hex.boltMid, outerColor: el.hex.boltOut, outerColorDark: el.hex.boltDark });
          }
          spawnSfx(wrap, 'ザンッ!', { x: to.x, y: to.y - 46, palette: el.sfx, size: 23, tilt: dirRight ? -10 : 9, dur: 640 });
          line.textContent = `Tagged into ${nextTab.textContent} (${el.label.toUpperCase()} stance active).`;
          announce(`${nextTab.textContent} selected`);
        }
      }

      tabs.forEach((t, i) => {
        t.addEventListener('click', () => selectTab(i, true));
        t.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); const n = (i + 1) % tabs.length; tabs[n].focus(); selectTab(n, true); }
          if (e.key === 'ArrowLeft')  { e.preventDefault(); const n = (i + tabs.length - 1) % tabs.length; tabs[n].focus(); selectTab(n, true); }
        });
      });

      api.tabs = { select: (i) => selectTab(i, true) };
    })();
  }

  // <aura-tabs tabs="One|Two|Three" panels="First panel|Second|Third">  ·  .selected  ·  change event
  bridge({ root, emit }) {
    const tabs = this._tabs = [...root.querySelectorAll('[role=tab]')];
    const names = (this.getAttribute('tabs') || '').split('|').map((s) => s.trim());
    tabs.forEach((t, i) => { if (names[i]) t.textContent = names[i]; });
    const panels = this.getAttribute('panels');
    if (panels) { this._panels = panels.split('|').map((s) => s.trim()); root.querySelector('[role=tabpanel]').textContent = this._panels[0]; }
    for (const t of tabs) new MutationObserver(() => { if (t.getAttribute('aria-selected') === 'true') emit('change', this.selected); }).observe(t, { attributes: true, attributeFilter: ['aria-selected'] });
  }
  get selected() { return this._tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'); }
  set selected(i) { this.select(+i); }
}

define('aura-tabs', AuraTabs);
