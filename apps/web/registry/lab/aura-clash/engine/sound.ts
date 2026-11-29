// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// SoundEngine: ElevenLabs v3 anime SFX samples backed by Web Audio API,
// with zero-latency procedural synthesis fallback.
// Unlocks cleanly on first user gesture; toggleable via muted flag.

const SAMPLE_FILES = {
  lv1: 'sounds/lv1-ignite.wav',
  lv2: 'sounds/lv2-overclock.wav',
  lv3: 'sounds/lv3-max.wav',
  lv3Alt: 'sounds/lv3-max-alt.wav',
  aura: 'sounds/aura-storm.wav',
  bolt1: 'sounds/bolt-1.wav',
  bolt2: 'sounds/bolt-2.wav',
  bolt3: 'sounds/bolt-3.wav',
  flash: 'sounds/flash-step.wav',
  beamDeadlock: 'sounds/beam-deadlock.wav',
  beamSweep: 'sounds/beam-sweep.wav',
  beamPush: 'sounds/beam-push.wav',
  beamBreak: 'sounds/beam-break.wav',
  beamBreakAlt: 'sounds/beam-break-alt.wav',
  sealAwake: 'sounds/seal-awake.wav',
  sealImplode: 'sounds/seal-implode.wav',
  sealDetonate: 'sounds/seal-detonate.wav',
  sealEmbers: 'sounds/seal-embers.wav',
  toggleFlashStep: 'sounds/toggle-flashstep.wav',
  toggleBoom: 'sounds/toggle-boom.wav',
  toggleLock: 'sounds/toggle-lock.wav',
  toggleOff: 'sounds/toggle-off.wav',
  parryClang: 'sounds/parry-clang.wav',
  parryCrush: 'sounds/parry-crush.wav',
  parryChain: 'sounds/parry-chain.wav',
  dropHover: 'sounds/drop-hover.wav',
  dropImpact: 'sounds/drop-impact.wav',
  dropVerify: 'sounds/drop-verify.wav',
};

class AnimeSound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuf = null;
    this.onEvent = null;
    this.buffers = new Map();
    this._loading = false;
    this._boltIdx = 0;
  }

  _emit(name, ...args) {
    if (this.onEvent) this.onEvent(name, ...args);
  }

  _loadSamples(c) {
    if (this._loading || !c || typeof fetch !== 'function') return;
    this._loading = true;
    for (const [key, url] of Object.entries(SAMPLE_FILES)) {
      fetch(new URL(url.replace(/^sounds\//, ''), this.base || new URL('sounds/', document.baseURI)))
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((ab) => (ab ? c.decodeAudioData(ab) : null))
        .then((buf) => { if (buf) this.buffers.set(key, buf); })
        .catch(() => {});
    }
  }

  _playSample(key, { vol = 0.72, rate = 1 } = {}) {
    const c = this.ensure();
    if (!c) return false;
    const buf = this.buffers.get(key);
    if (!buf) return false;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(g).connect(c.destination);
    src.start(c.currentTime);
    return true;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this._loadSamples(this.ctx);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!this.noiseBuf && this.ctx) {
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 1.2, sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    return this.ctx;
  }

  // Heavy finishing blow impact boom (Unleash)
  unleash() {
    this._emit('unleash');
    if (this._playSample('lv3Alt', { vol: 0.72, rate: 1.04 })) return;
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    // Sub bass impact drop
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.34);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(420, t);
    osc.connect(lp).connect(g).connect(c.destination);
    osc.start(t); osc.stop(t + 0.4);

    // Filtered noise burst crack
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800, t); bp.frequency.exponentialRampToValueAtTime(280, t + 0.25);
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.24, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    src.connect(bp).connect(ng).connect(c.destination);
    src.start(t); src.stop(t + 0.3);
  }

  // Beam clash / plasma lightning electric crackle snap
  crackle(pitch = 1) {
    this._emit('crackle', pitch);
    const keys = ['bolt1', 'bolt2', 'bolt3'];
    const k = keys[this._boltIdx++ % keys.length];
    if (this._playSample(k, { vol: 0.36, rate: 0.94 + Math.random() * 0.14 * pitch })) return;
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const hp = c.createBiquadFilter(); hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2400 * pitch, t); hp.Q.value = 3.2;
    const g = c.createGain();
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    src.connect(hp).connect(g).connect(c.destination);
    src.start(t); src.stop(t + 0.07);
  }

  // Beam clash dedicated ElevenLabs anime SFX triggers
  beamSweep(pitch = 1) {
    this._emit('beamSweep', pitch);
    if (this._playSample('beamSweep', { vol: 0.44, rate: 0.92 + pitch * 0.16 })) return;
    this.crackle(pitch);
  }

  beamPush() {
    this._emit('beamPush');
    if (this._playSample('beamPush', { vol: 0.78 })) return;
    this.levelUp(2);
  }

  beamBreak() {
    this._emit('beamBreak');
    if (this._playSample('beamBreak', { vol: 0.92 })) return;
    this.levelUp(3);
  }

  sealAwake() {
    this._emit('sealAwake');
    if (this._playSample('sealAwake', { vol: 0.72 })) return;
    this.levelUp(1);
  }

  sealImplode() {
    this._emit('sealImplode');
    if (this._playSample('sealImplode', { vol: 0.78 })) return;
    this.sealPulse(0.75);
  }

  sealDetonate() {
    this._emit('sealDetonate');
    if (this._playSample('sealDetonate', { vol: 0.94 })) return;
    this.unleash();
  }

  toggleFlashStep() {
    this._emit('toggleFlashStep');
    if (this._playSample('toggleFlashStep', { vol: 0.78 })) return;
    this.flashStep(true);
  }

  toggleBoom() {
    this._emit('toggleBoom');
    if (this._playSample('toggleBoom', { vol: 0.88 })) return;
    this.levelUp(2);
  }

  toggleOff() {
    this._emit('toggleOff');
    if (this._playSample('toggleOff', { vol: 0.72 })) return;
    this.flashStep(false);
  }

  parryClang() {
    this._emit('parryClang');
    if (this._playSample('parryClang', { vol: 0.84 })) return;
    this.crackle(1.5);
  }

  parryCrush() {
    this._emit('parryCrush');
    if (this._playSample('parryCrush', { vol: 0.90 })) return;
    this.shatter();
  }

  parryChain() {
    this._emit('parryChain');
    if (this._playSample('parryChain', { vol: 0.94 })) return;
    this.levelUp(3);
  }

  dropHover() {
    this._emit('dropHover');
    if (this._playSample('dropHover', { vol: 0.78 })) return;
    this.sealImplode();
  }

  dropImpact() {
    this._emit('dropImpact');
    if (this._playSample('dropImpact', { vol: 0.95 })) return;
    this.unleash();
  }

  dropVerify() {
    this._emit('dropVerify');
    if (this._playSample('dropVerify', { vol: 0.86 })) return;
    this.parryClang();
  }

  // Super meter level-up chime & eruption (LV.1 / LV.2 / LV.3 Super Flash!)
  levelUp(lv) {
    this._emit('levelUp', lv);
    if (lv === 1 && this._playSample('lv1', { vol: 0.72 })) return;
    if (lv === 2 && this._playSample('lv2', { vol: 0.80 })) return;
    if (lv === 3 && this._playSample('lv3', { vol: 0.90 })) return;
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    const notes = lv === 1 ? [523.25, 659.25] : lv === 2 ? [659.25, 880] : [587.33, 880, 1174.66, 1760];
    notes.forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = lv === 3 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f, t + i * 0.035);
      if (lv === 3) o.frequency.exponentialRampToValueAtTime(f * 1.015, t + 0.45);
      g.gain.setValueAtTime(lv === 3 ? 0.12 : 0.09, t + i * 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, t + (lv === 3 ? 0.55 : 0.22) + i * 0.035);
      o.connect(g).connect(c.destination);
      o.start(t + i * 0.035); o.stop(t + 0.65);
    });
    if (lv === 3) this.unleash();
  }

  // Guard-crush barrier shatter + katana check slash
  shatter() {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    [1920, 2640, 3380, 4120].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t + i * 0.018);
      o.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.18 + i * 0.018);
      g.gain.setValueAtTime(0.07, t + i * 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2 + i * 0.018);
      o.connect(g).connect(c.destination);
      o.start(t + i * 0.018); o.stop(t + 0.24);
    });
    this.slash(1.15);
  }

  // Soft anime smoke puff on uncheck
  puff() {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(220, t + 0.22);
    const g = c.createGain();
    g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    src.connect(lp).connect(g).connect(c.destination);
    src.start(t); src.stop(t + 0.25);
  }

  // Flash-step instant teleport chirp
  flashStep(on) {
    this._emit('flashStep', on);
    if (this._playSample('flash', { vol: 0.72, rate: on ? 1.04 : 0.92 })) return;
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(on ? 540 : 1280, t);
    o.frequency.exponentialRampToValueAtTime(on ? 1960 : 420, t + 0.085);
    g.gain.setValueAtTime(0.13, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.12);
    this.crackle(1.4);
  }

  // Energy blade slash (tabs, dismiss, check)
  slash(pitch = 1) {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(3600 * pitch, t);
    bp.frequency.exponentialRampToValueAtTime(620 * pitch, t + 0.14);
    const g = c.createGain();
    g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    src.connect(bp).connect(g).connect(c.destination);
    src.start(t); src.stop(t + 0.18);
  }

  // Homing ki whistle + impact pop
  homing() {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(920, t);
    o.frequency.exponentialRampToValueAtTime(1640, t + 0.24);
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.28);
  }

  // Light crisp jab tick (typing in Ki input)
  jab() {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(480 + Math.random() * 240, t);
    o.frequency.exponentialRampToValueAtTime(160, t + 0.04);
    g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.05);
  }

  // Seal charge pulse tick
  sealPulse(prog) {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    const f = 220 + prog * 540;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.18, t + 0.09);
    g.gain.setValueAtTime(0.06 + prog * 0.05, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.12);
  }

  // Super cut-in flash chord (Notification)
  cutIn() {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    [440, 659.25, 1108.73, 1760].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      o.frequency.setValueAtTime(f, t + i * 0.015);
      g.gain.setValueAtTime(0.055, t + i * 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      o.connect(lp).connect(g).connect(c.destination);
      o.start(t + i * 0.015); o.stop(t + 0.36);
    });
  }

  // Distinct Elemental Shift Stance Signature (Arcane / Thunder / Solar)
  elementShift(elId = 'arcane') {
    this._emit('elementShift', elId);
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;

    if (elId === 'thunder') {
      // High-voltage flash-zip + dual electric snap crackle
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3.2;
      bp.frequency.setValueAtTime(2800, t);
      bp.frequency.exponentialRampToValueAtTime(720, t + 0.14);
      o.frequency.setValueAtTime(2180, t);
      o.frequency.exponentialRampToValueAtTime(340, t + 0.09);
      o.frequency.exponentialRampToValueAtTime(1640, t + 0.22);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.connect(bp).connect(g).connect(c.destination);
      o.start(t); o.stop(t + 0.28);
      this.crackle(1.65);
      setTimeout(() => this.crackle(1.25), 70);
      return;
    }

    if (elId === 'solar') {
      // Roaring flame sweep + deep taiko sub-thump
      const src = c.createBufferSource(); src.buffer = this.noiseBuf;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6;
      bp.frequency.setValueAtTime(340, t);
      bp.frequency.exponentialRampToValueAtTime(2150, t + 0.14);
      bp.frequency.exponentialRampToValueAtTime(520, t + 0.42);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.22, t + 0.07);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
      src.connect(bp).connect(ng).connect(c.destination);
      src.start(t); src.stop(t + 0.46);

      const sub = c.createOscillator();
      const sg = c.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(132, t);
      sub.frequency.exponentialRampToValueAtTime(42, t + 0.30);
      sg.gain.setValueAtTime(0.26, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      sub.connect(sg).connect(c.destination);
      sub.start(t); sub.stop(t + 0.36);
      return;
    }

    // Arcane: Shimmering crystal fifth chord + deep void sub-swell
    [587.33, 880.0, 1318.51, 1760.0].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = i % 2 === 0 ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(f * 0.996, t + i * 0.022);
      o.frequency.exponentialRampToValueAtTime(f * 1.012, t + 0.36);
      g.gain.setValueAtTime(0.001, t + i * 0.022);
      g.gain.linearRampToValueAtTime(0.068 - i * 0.01, t + i * 0.022 + 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
      o.connect(g).connect(c.destination);
      o.start(t + i * 0.022); o.stop(t + 0.46);
    });
    const voidSub = c.createOscillator();
    const vg = c.createGain();
    voidSub.type = 'sine';
    voidSub.frequency.setValueAtTime(155, t);
    voidSub.frequency.exponentialRampToValueAtTime(56, t + 0.32);
    vg.gain.setValueAtTime(0.18, t);
    vg.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    voidSub.connect(vg).connect(c.destination);
    voidSub.start(t); voidSub.stop(t + 0.38);
  }

  // Rising pentatonic arcade fighting-game combo hit chime (Control 07 Command Input)
  comboTick(count = 1) {
    const c = this.ensure(); if (!c) return;
    const t = c.currentTime;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const semi = scale[Math.min(scale.length - 1, Math.max(0, (count - 1) % scale.length))];
    const oct = count > 11 ? 1.25 : 1.0;
    const freq = 440 * Math.pow(2, semi / 12) * oct;

    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.055);
    g.gain.setValueAtTime(0.075, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.095);

    if (count > 0 && count % 5 === 0) {
      const hi = c.createOscillator();
      const hg = c.createGain();
      hi.type = 'sine';
      hi.frequency.setValueAtTime(freq * 2.0, t);
      hg.gain.setValueAtTime(0.055, t);
      hg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      hi.connect(hg).connect(c.destination);
      hi.start(t); hi.stop(t + 0.18);
    }
  }
}

export const sound = new AnimeSound();
