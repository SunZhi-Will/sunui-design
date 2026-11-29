// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// Aura Clash runtime: the one shared piece behind every control.
// It owns the page-wide settings (theme, motion, element, sound), hands each control its effect layers,
// and gives each control a shadow root with the shared stylesheet in it.
//
// Every control file carries a copy of this module. The first copy to run puts itself on window.AuraClash and
// the others use that one, so two controls loaded from two files still share one theme, one element and one sound.

import { AuraLayer, registerAura } from './engine/aura-gl';
import { VfxCanvas } from './engine/vfx-engine';
import { GlassFieldGL } from './engine/glass-field-gl';
import { ELEMENTS, ELEMENT_KEYS, getElement, setGlobalElement } from './engine/elements';
import { spawnSfx, mountLiveSfx } from './engine/sfx-text';
import { sound } from './engine/sound';
import baseCss from './styles';
import { SKIN_CSS, SUNUI_ELEMENTS, SUNUI_STYLE, turnPalette } from './engine/sunui-skin';

// SunUI: element variables for its own elements, turned from the original blocks, plus the ink shell (engine/sunui-skin.ts)
const elementBlock = (id) => baseCss.match(new RegExp(`\\.ac-body\\[data-el="${id}"\\]\\s*\\{[^}]*\\}`))?.[0] ?? '';
const css = baseCss + '\n' + SUNUI_ELEMENTS.map(([id, , from, , , to, sat]) => {
  const block = elementBlock(from);
  const pri = block.match(/--el-pri:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? '#a84dff';
  return turnPalette(block, pri, to, sat).replace(`[data-el="${from}"]`, `[data-el="${id}"]`);
}).join('\n') + SKIN_CSS;

// Where the sound files are, relative to this script. tools/build.mjs sets it per bundle.
/* global __SOUNDS__ */
// SunUI: no sound files ship; the synthesized fallback plays, and sound starts muted.
const SOUNDS = '/aura-clash-sounds/';

function createRuntime() {
  const html = document.documentElement;
  const state = {
    dark: html.dataset.auraTheme === 'dark',
    stepped: html.dataset.auraMotion === 'twos',
    // SunUI skin is the default; "classic" is the original look (and the original element)
    skin: html.dataset.auraSkin === 'classic' ? 'classic' : 'sunui',
    el: ELEMENTS[html.dataset.auraElement] ? html.dataset.auraElement : html.dataset.auraSkin === 'classic' ? 'arcane' : 'cobalt',
  };
  const instances = new Set();
  const listeners = new Set();
  let field = null;

  sound.base = new URL(SOUNDS, document.baseURI);
  sound.muted = html.dataset.auraSound !== 'on';
  setGlobalElement(state.el);

  // The effects reach well past each control. So they never make the page scroll sideways, clip the page's x overflow.
  // :where() keeps it at no specificity: a page's own html { overflow-x: ... } wins.
  document.head.append(Object.assign(document.createElement('style'), { textContent: ':where(html, body){overflow-x:clip}' }));

  let sheet = null;
  const adopt = (root) => {
    if (root.adoptedStyleSheets !== undefined && typeof CSSStyleSheet === 'function' && 'replaceSync' in CSSStyleSheet.prototype) {
      if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(css); }
      root.adoptedStyleSheets = [sheet];
    } else {
      root.prepend(Object.assign(document.createElement('style'), { textContent: css }));
    }
  };

  const elStyleIdx = (id) => (id in SUNUI_STYLE ? SUNUI_STYLE[id] : id === 'thunder' ? 1 : id === 'solar' ? 2 : 0);
  const emit = () => { for (const fn of listeners) fn({ ...state }); };

  function setTheme(mode) {
    state.dark = mode === 'dark' || mode === true;
    for (const i of instances) i._applyTheme();
    field?.setTheme(state.dark);
    emit();
  }
  function setSkin(mode) {
    state.skin = mode === 'classic' ? 'classic' : 'sunui';
    html.dataset.auraSkin = state.skin;
    for (const i of instances) i._applySkin();
    emit();
  }
  function setMotion(mode) {
    state.stepped = mode === 'twos' || mode === true;
    for (const i of instances) i._applyMotion();
    if (field) field.stepped = state.stepped;
    emit();
  }
  function setElement(key, { wave = false } = {}) {
    const prev = ELEMENTS[state.el];
    const spec = setGlobalElement(key);
    state.el = spec.id;
    for (const i of instances) i._applyElement(spec);
    field?.setElement(spec, { wave: wave && prev.id !== spec.id });
    if (prev.id !== spec.id) sound.elementShift?.(spec.id);
    emit();
    return spec.id;
  }

  // The glass field: an optional WebGL backdrop behind the whole page that the controls' glass refracts.
  // Off by default because it paints the page background. Turn it on with AuraClash.field(true).
  const PILLS = '.unleash, .meter .pill, .tp, .tabs, .ki input, .seal-btn, .toast, .drop-zone, .drop-verified, .copy-bar';
  function trackPills() {
    if (!field) return;
    field.trackPills([...instances].flatMap((i) => [...i.shadowRoot.querySelectorAll(PILLS)]));
  }
  function setField(on = true) {
    if (on && !field) {
      field = new GlassFieldGL();
      field.setSolo(false);
      field.setTheme(state.dark);
      field.stepped = state.stepped;
      field.setElement(ELEMENTS[state.el]);
      trackPills();
    } else if (!on && field) {
      field.cv?.remove(); field.ok = false; field = null;
    }
    return !!field;
  }

  addEventListener('resize', () => { for (const i of instances) i._layout(); if (field) field.rectsDirty = true; });

  return {
    version: '1.0.0',
    ELEMENTS, ELEMENT_KEYS, state, sound, instances, adopt, elStyleIdx, trackPills,
    setTheme, setMotion, setElement, setSkin,
    get theme() { return state.dark ? 'dark' : 'paper'; },
    get motion() { return state.stepped ? 'twos' : 'smooth'; },
    get skin() { return state.skin; },
    get element() { return state.el; },
    get muted() { return sound.muted; },
    set muted(v) { sound.muted = !!v; emit(); },
    field: setField,
    get fieldOn() { return !!field; },
    get glass() { return field; },
    // AuraClash.sounds('https://cdn.example/sounds/') points every control at your copy of the sound files
    sounds(url) { sound.base = new URL(url, document.baseURI); sound._loading = false; sound.buffers?.clear?.(); if (sound.ctx) sound._loadSamples(sound.ctx); },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    AuraLayer, registerAura, VfxCanvas, spawnSfx, mountLiveSfx, getElement,
  };
}

export const R = (window.AuraClash ||= createRuntime());

// A stand-in for `document` that looks things up inside one control's shadow root.
// The control code was written for a page; with this it finds its own parts and nothing else.
function scopedDocument(root) {
  return new Proxy(document, {
    get(t, k) {
      if (k === 'getElementById') return (id) => root.getElementById(id);
      if (k === 'querySelector') return (s) => root.querySelector(s);
      if (k === 'querySelectorAll') return (s) => root.querySelectorAll(s);
      const v = Reflect.get(t, k);
      return typeof v === 'function' ? v.bind(t) : v;
    },
  });
}

export class AuraElement extends HTMLElement {
  // set by each control: static key, static markup (the stage HTML), setup(ctx)
  connectedCallback() {
    if (this._built) { R.instances.add(this); R.trackPills(); return; }
    this._built = true;
    const C = this.constructor;
    const root = this.attachShadow({ mode: 'open' });
    R.adopt(root);
    const body = this._body = document.createElement('div');
    body.className = 'ac-body';
    body.innerHTML = `<section class="cell" data-k="${C.key}">${C.markup}</section><p class="sr" aria-live="polite"></p>`;
    root.append(body);
    this._cell = body.firstElementChild;
    this._live = body.lastElementChild;
    this._auras = []; this._fxs = []; this._layouts = [];
    R.instances.add(this);
    this._applyTheme(); this._applyMotion(); this._applySkin(); body.dataset.el = R.state.el;

    const api = {};
    const el = this;
    const ctx = {
      root, body, cell: this._cell, host: this,
      document: scopedDocument(root),
      soloKey: this.hasAttribute('featured') ? C.key : null,
      state: R.state, ELEMENTS: R.ELEMENTS, getElement: R.getElement, elStyleIdx: R.elStyleIdx,
      sound: R.sound, spawnSfx: R.spawnSfx, mountLiveSfx: R.mountLiveSfx,
      layoutCallbacks: this._layouts,
      api: new Proxy(api, {
        // the control's methods and getters become the element's own, unless the element already has that name
        set(t, k, v) {
          t[k] = v;
          for (const [name, d] of Object.entries(Object.getOwnPropertyDescriptors(v))) {
            const own = name in C.prototype && !(name in HTMLElement.prototype);
            if (own || (name in HTMLElement.prototype && name !== 'focus' && name !== 'blur')) continue;
            Object.defineProperty(el, name, { ...d, configurable: true });
          }
          return true;
        },
      }),
      makeAura: (parent, opts) => {
        const layer = R.registerAura(new R.AuraLayer(parent, opts));
        layer.dark = R.state.dark; layer.stepped = R.state.stepped;
        layer._followEl = opts?.followElement !== false;
        if (layer._followEl && R.ELEMENTS[R.state.el]) layer.setPalette(R.ELEMENTS[R.state.el].aura);
        if (opts?.mode === 'brushRibbon') layer.p2 = R.elStyleIdx(R.state.el);
        this._auras.push(layer);
        return layer;
      },
      makeFx: (host, opts) => {
        const fx = new R.VfxCanvas(host, opts);
        fx.dark = R.state.dark; fx.stepped = R.state.stepped;
        this._fxs.push(fx);
        return fx;
      },
      shake(target, px = 6, dur = 260) {
        target?.animate([
          { transform: `translate(${px}px, ${-px * 0.7}px)` }, { transform: `translate(${-px * 0.9}px, ${px * 0.6}px)` },
          { transform: `translate(${px * 0.65}px, ${px * 0.4}px)` }, { transform: `translate(${-px * 0.4}px, ${-px * 0.3}px)` },
          { transform: 'translate(0, 0)' },
        ], { duration: dur, easing: 'linear' });
      },
      // lifts the control above its neighbours while an effect spills out of it
      flashHot: (cell, ms = 900) => {
        cell?.classList.add('hot'); this.classList.add('aura-hot'); this.style.zIndex = '6';
        clearTimeout(this._hotTimer);
        this._hotTimer = setTimeout(() => { cell?.classList.remove('hot'); this.classList.remove('aura-hot'); this.style.zIndex = ''; }, ms);
      },
      rgbRecoil(target) {
        if (!target) return;
        target.classList.remove('rgb-hit'); void target.offsetWidth; target.classList.add('rgb-hit');
        clearTimeout(target._rgbTimer); target._rgbTimer = setTimeout(() => target.classList.remove('rgb-hit'), 155);
      },
      emit: (type, detail) => this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true })),
      announce: (msg) => { this._live.textContent = ''; requestAnimationFrame(() => { this._live.textContent = msg; }); },
    };
    this._ctx = ctx;

    // the status line under each control becomes an event, and shows when the control has a status attribute
    const line = this._cell.querySelector('.line');
    if (line) new MutationObserver(() => this.dispatchEvent(new CustomEvent('aura-status', { detail: line.textContent, bubbles: true, composed: true })))
      .observe(line, { childList: true, characterData: true, subtree: true });

    this.setup(ctx);
    this.bridge?.(ctx);
    new ResizeObserver(() => this._layout()).observe(this);
    R.trackPills();
  }
  disconnectedCallback() { R.instances.delete(this); R.trackPills(); }

  _layout() {
    cancelAnimationFrame(this._lr);
    this._lr = requestAnimationFrame(() => { for (const fn of this._layouts) fn(); if (R.glass) R.glass.rectsDirty = true; });
  }
  _applyTheme() {
    this._body?.classList.toggle('dark', R.state.dark);
    for (const a of this._auras || []) a.dark = R.state.dark;
    for (const f of this._fxs || []) f.dark = R.state.dark;
  }
  _applySkin() {
    this._body?.classList.toggle('skin-sunui', R.state.skin !== 'classic');
  }
  _applyMotion() {
    for (const a of this._auras || []) a.stepped = R.state.stepped;
    for (const f of this._fxs || []) f.stepped = R.state.stepped;
  }
  _applyElement(spec) {
    if (!this._body) return;
    this._body.dataset.el = spec.id;
    for (const a of this._auras) {
      if (a._followEl !== false) a.setPalette(spec.aura);
      if (a.mode === 8) a.p2 = R.elStyleIdx(spec.id);
    }
    const stops = ['dv-cr-0', 'dv-cr-1', 'dv-cr-2'].map((id) => this.shadowRoot.getElementById(id));
    [spec.hex.crest0, spec.hex.crest1, spec.hex.crest2].forEach((c, n) => stops[n]?.setAttribute('stop-color', c));
    this.onElement?.(spec);
  }
}

export function define(tag, cls) {
  if (!customElements.get(tag)) customElements.define(tag, cls);
  return cls;
}

export { ELEMENTS };
