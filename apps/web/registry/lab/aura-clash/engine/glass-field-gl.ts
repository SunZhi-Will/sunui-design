// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// GlassFieldGL: Unified DOM-Synced WebGL2 Ambient Ki Field + Prismatic Obsidian Glass Refraction
// + 3-Level Dual-Kawase HDR Bloom (inspired by canvas-ui & X-PostProcessing-Library).
// Zero external dependencies. Runs behind the 12 Obsidian Glass controls and live-syncs to
// Global Element Switcher (Arcane / Thunder / Solar), Theme (Midnight Dojo / Warm Paper),
// and visible control bounding boxes without layout thrash.

const FULL_VS = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const SCENE_FS = `#version 300 es
precision highp float;

in vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform float uDark;
uniform float uSolo;
uniform vec3 uElPri;
uniform vec3 uElSec;
uniform vec3 uElDeep;
uniform vec3 uElHot;
uniform float uWaveU;
uniform vec3 uPrevPri;
uniform vec3 uPrevSec;
uniform vec3 uPrevDeep;
uniform int uPillCount;
uniform vec4 uPills[16];     // cx, cy, hw, hh (CSS px, y-down)
uniform vec4 uPillMeta[16];  // radius, energy, active, pad

layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outBloom;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                     -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

const mat2 ROT = mat2(0.80, 0.60, -0.60, 0.80);

float fbm2(vec2 p) {
  float f = 0.64 * (snoise(p) * 0.5 + 0.5);
  p = ROT * p * 2.02 + vec2(13.1, 7.7);
  f += 0.36 * (snoise(p) * 0.5 + 0.5);
  return f;
}

float sdRR(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// Flowing multi-ribbon anime ki energy currents sweeping diagonally across the viewport
vec4 evalKiStreams(vec2 uv, float t, vec3 pri, vec3 sec, vec3 deep) {
  // Diagonal flow coordinate (bottom-left -> top-right, sweeping gently behind controls)
  vec2 p = vec2(uv.x * 1.45 - 0.22, uv.y * 1.15 - 0.08);
  float warpA = snoise(vec2(p.x * 1.35 - t * 0.16, p.y * 1.55 + t * 0.11));
  float warpB = fbm2(vec2(p.x * 2.4 - t * 0.28 + warpA * 0.45, p.y * 2.1 + t * 0.19));

  // Stream 1: Broad hero primary silk ribbon sweeping lower-left to upper-right
  float y1 = 0.72 - p.x * 0.46 + 0.13 * sin(p.x * 3.6 - t * 0.45) + (warpA * 0.09);
  float d1 = abs(p.y - y1);
  float w1 = 0.055 + 0.045 * warpB;
  float s1Body = exp(-pow(d1 / max(0.015, w1), 1.65));
  float s1Silk = pow(clamp(1.0 - abs(sin((p.y - y1) * 44.0 + warpB * 4.5 - t * 1.6)), 0.0, 1.0), 3.2) * s1Body;

  // Stream 2: Secondary accent ribbon weaving gracefully across mid-screen
  float y2 = 0.34 + p.x * 0.26 + 0.11 * cos(p.x * 4.2 + t * 0.38) - (warpA * 0.08);
  float d2 = abs(p.y - y2);
  float w2 = 0.044 + 0.036 * (1.0 - warpB);
  float s2Body = exp(-pow(d2 / max(0.015, w2), 1.75));
  float s2Silk = pow(clamp(1.0 - abs(sin((p.y - y2) * 52.0 - warpB * 3.8 + t * 1.9)), 0.0, 1.0), 3.5) * s2Body;

  // Stream 3: Lower sweeping luminous counter-ribbon near bottom cards
  float y3 = 0.88 - p.x * 0.20 + 0.08 * sin(p.x * 5.0 - t * 0.52 + 1.4) + (warpB - 0.5) * 0.09;
  float d3 = abs(p.y - y3);
  float w3 = 0.038 + 0.028 * warpB;
  float s3Body = exp(-pow(d3 / max(0.014, w3), 1.8));
  float s3Silk = pow(clamp(1.0 - abs(sin((p.y - y3) * 58.0 + warpA * 4.2 - t * 2.1)), 0.0, 1.0), 3.6) * s3Body;

  // Rich elemental silk color ramp (never flat noise, pure luminous silk)
  vec3 c1 = mix(deep, pri, smoothstep(0.10, 0.72, s1Body)) + sec * (s1Silk * 0.72) + uElHot * (s1Silk * s1Silk * 0.85);
  vec3 c2 = mix(pri, sec, smoothstep(0.15, 0.80, s2Body)) + uElHot * (s2Silk * 0.92);
  vec3 c3 = mix(sec, pri, 0.55) * (0.75 + 0.45 * warpB) + uElHot * (s3Silk * 0.80);

  vec3 col = c1 * (s1Body * 0.62 + s1Silk * 0.55)
           + c2 * (s2Body * 0.48 + s2Silk * 0.52)
           + c3 * (s3Body * 0.36 + s3Silk * 0.42);
  float density = clamp(s1Body * 0.62 + s2Body * 0.46 + s3Body * 0.34 + (s1Silk + s2Silk + s3Silk) * 0.45, 0.0, 1.0);
  return vec4(col, density);
}

void main() {
  vec2 px = vec2(vUv.x * uRes.x, (1.0 - vUv.y) * uRes.y);
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float t = uTime;

  float soloAtten = mix(1.0, 0.45, uSolo);

  // Diagonal Elemental Shockwave Transition Curtain (0..1 sweep across viewport)
  bool waveActive = (uWaveU >= 0.0 && uWaveU <= 1.0);
  float diag = uv.x * 0.78 + uv.y * 0.42;
  float waveFront = -10.0;
  float waveDelta = -10.0;
  float waveEnv = 0.0;
  vec3 curPri = uElPri;
  vec3 curSec = uElSec;
  vec3 curDeep = uElDeep;

  if (waveActive) {
    float ripple = snoise(vec2(uv.y * 5.6 - uWaveU * 3.8, uv.x * 3.4 + t * 1.4)) * 0.032;
    waveFront = mix(-0.18, 1.38, uWaveU) + ripple;
    waveDelta = diag - waveFront; // < 0: behind slash (NEW element), > 0: ahead (PREV element)
    waveEnv = sin(clamp(uWaveU, 0.0, 1.0) * 3.14159265);
    float side = smoothstep(-0.025, 0.025, waveDelta);
    curPri = mix(uElPri, uPrevPri, side);
    curSec = mix(uElSec, uPrevSec, side);
    curDeep = mix(uElDeep, uPrevDeep, side);
  }

  vec4 stream = evalKiStreams(uv, t, curPri, curSec, curDeep);

  // Balanced ambient energy visibility (silky luminous currents on Midnight Dojo that never wash out captions;
  // ultra-clean pure pastel tinted ribbons on Warm Paper with ZERO grey muddiness!)
  float baseStrength = mix(0.18, 0.34, uDark) * soloAtten;
  vec3 paperTint = mix(curPri, curSec, 0.45);
  vec3 scRgb = uDark > 0.5 ? (stream.rgb * baseStrength) : (paperTint * 0.92);
  float scA = uDark > 0.5
    ? clamp(stream.a * 0.48 * soloAtten, 0.0, 0.72)
    : clamp(smoothstep(0.28, 0.92, stream.a) * 0.13 * soloAtten, 0.0, 0.15);
  vec3 bloomRgb = stream.rgb * max(0.0, stream.a - 0.42) * mix(0.08, 0.58, uDark) * soloAtten;

  // Blazing 3-Band Sakuga Diagonal Energy Shockwave Slash + Turbulent Elemental Plasma Wake!
  if (waveActive && waveEnv > 0.01) {
    float wakeN = fbm2(vec2(uv.x * 11.5 - uWaveU * 9.0, uv.y * 11.5 + t * 2.8));
    // Razor-thin hot blade core + vivid colored elemental plasma edge + silky trailing wake (never foggy white!)
    float leadCore = exp(-pow(waveDelta / 0.0042, 2.0)) * waveEnv;
    float midBlade = exp(-pow((waveDelta + 0.011) / 0.016, 2.0)) * waveEnv;
    float backDist = max(0.0, -waveDelta);
    float wakeBand = (1.0 - smoothstep(0.0, 0.13, backDist)) * (1.0 - smoothstep(-0.006, 0.010, waveDelta)) * (0.35 + 0.65 * wakeN) * waveEnv;
    float streakLine = pow(clamp(1.0 - abs(sin((uv.y - uv.x * 0.48) * 72.0 + wakeN * 4.5 - uWaveU * 20.0)), 0.0, 1.0), 4.5) * wakeBand;

    vec3 slashCol = mix(uElSec, uElHot, 0.72) * (leadCore * mix(1.05, 1.55, uDark))
                  + mix(uElPri, uElSec, 0.55) * (midBlade * mix(0.85, 1.45, uDark))
                  + mix(uElDeep, uElPri, wakeN) * ((wakeBand * 0.62 + streakLine * 0.95) * mix(0.55, 1.15, uDark));
    float slashA = clamp(leadCore * 0.94 + midBlade * 0.76 + wakeBand * 0.44 + streakLine * 0.48, 0.0, 0.92);

    scRgb = mix(scRgb, slashCol, clamp(slashA * mix(0.52, 0.88, uDark), 0.0, 0.90)) + uElHot * (leadCore * mix(0.20, 0.45, uDark));
    scA = max(scA, slashA * mix(0.42, 0.90, uDark));
    bloomRgb += (mix(uElSec, uElHot, 0.45) * (leadCore * 1.05) + mix(uElPri, uElSec, 0.45) * (midBlade * 1.15 + wakeBand * 0.48 + streakLine * 0.72)) * mix(0.28, 0.95, uDark);
  }

  // --- DOM-SYNCED PRISMATIC OBSIDIAN GLASS BEVEL REFRACTION ---
  // For every visible Obsidian Glass pill, compute smooth rounded-box SDF bevel normal
  // and refract the underlying WebGL2 ki stream prismatically (R/G/B dispersion!) along the bevel!
  for (int i = 0; i < 16; i++) {
    if (i >= uPillCount) break;
    vec4 box = uPills[i];
    vec4 meta = uPillMeta[i];
    vec2 rel = px - box.xy;
    float d = sdRR(rel, box.zw, meta.x);

    // Quick reject far outside pill influence halo
    if (d > 38.0) continue;

    // Bevel band right along the glass perimeter (-7px inside to +4px outside)
    float bevelMask = exp(-pow((d + 1.2) / 4.2, 2.0));
    // Soft exterior Fresnel spill aura hugging the pill
    float outerAura = (1.0 - smoothstep(0.0, 32.0, max(0.0, d))) * smoothstep(-2.0, 2.0, d);

    if (bevelMask > 0.015 || outerAura > 0.015) {
      // Analytic rounded-box outward normal for prismatic refraction
      vec2 q = abs(rel) - box.zw + meta.x;
      vec2 g = (q.x > 0.0 || q.y > 0.0)
        ? normalize(max(q, 0.0) + 1e-5) * sign(rel)
        : (q.x > q.y ? vec2(sign(rel.x), 0.0) : vec2(0.0, sign(rel.y)));

      // Prismatic RGB chromatic dispersion sampling the live ki streams through the glass bevel!
      vec2 offR = g * (0.012);
      vec2 offG = g * (0.004);
      vec2 offB = g * (-0.010);
      float sR = evalKiStreams(uv + offR, t, curPri, curSec, curDeep).r;
      float sG = evalKiStreams(uv + offG, t, curPri, curSec, curDeep).g;
      float sB = evalKiStreams(uv + offB, t, curPri, curSec, curDeep).b;
      vec3 refrCol = vec3(sR, sG, sB) * 1.45;

      // Extra incandescent bezel ignition right as the diagonal elemental wave hits this pill!
      float waveHit = waveActive ? exp(-pow(waveDelta / 0.065, 2.0)) * waveEnv : 0.0;

      // Top-edge specular glass glint + chromatic Fresnel corner highlight
      float topSpec = (1.0 - smoothstep(-0.85, 0.35, g.y)) * (0.55 + 0.45 * meta.y);
      vec3 fresCol = mix(curPri, curSec, 0.5 + 0.5 * g.x) * (0.65 + 0.55 * meta.y + waveHit * 1.1)
                   + refrCol * (0.75 + 0.5 * uDark)
                   + uElHot * (topSpec * 0.42 + waveHit * 0.95);

      float bAmt = bevelMask * mix(0.24, 0.92, uDark) * (0.65 + 0.55 * meta.y + waveHit * 0.85);
      float aAmt = outerAura * (0.14 + 0.34 * stream.a + 0.24 * meta.y + waveHit * 0.65) * mix(0.18, 0.65, uDark);

      scRgb += fresCol * bAmt + mix(curPri, curSec, 0.35) * aAmt;
      scA = clamp(scA + bAmt * 0.72 + aAmt * 0.55, 0.0, 0.96);

      // Selective HDR Bloom feeds ONLY the luminous glass rim refraction & active corner highlights!
      bloomRgb += fresCol * (bAmt * mix(0.18, 1.15, uDark)) + mix(curPri, curSec, 0.4) * (aAmt * mix(0.10, 0.68, uDark));
    }
  }

  // On Warm Paper, keep strictly non-muddy tinted color without dark premultiply halos
  outColor = vec4(scRgb, scA);
  outBloom = vec4(bloomRgb, clamp(max(bloomRgb.r, max(bloomRgb.g, bloomRgb.b)), 0.0, 1.0));
}`;

const KAWASE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uOff;
out vec4 fragColor;
void main() {
  vec2 d = uTexel * uOff;
  vec4 c = texture(uTex, vUv) * 0.25;
  c += texture(uTex, vUv + vec2( d.x,  d.y)) * 0.1875;
  c += texture(uTex, vUv + vec2(-d.x,  d.y)) * 0.1875;
  c += texture(uTex, vUv + vec2( d.x, -d.y)) * 0.1875;
  c += texture(uTex, vUv + vec2(-d.x, -d.y)) * 0.1875;
  fragColor = c;
}`;

const COMP_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uB1;
uniform sampler2D uB2;
uniform sampler2D uB3;
uniform float uDark;
out vec4 fragColor;

vec3 aces(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec4 sc = texture(uScene, vUv);
  vec3 b1 = texture(uB1, vUv).rgb;
  vec3 b2 = texture(uB2, vUv).rgb;
  vec3 b3 = texture(uB3, vUv).rgb;
  vec3 bloom = b1 * 0.42 + b2 * 0.55 + b3 * 0.65;

  if (uDark > 0.5) {
    vec3 hdr = sc.rgb + bloom * 0.85;
    vec3 col = aces(hdr);
    float bLum = max(bloom.r, max(bloom.g, bloom.b));
    float a = clamp(max(sc.a, bLum * 0.78), 0.0, 1.0);
    fragColor = vec4(col * a, a);
  } else {
    // Warm Paper: ultra-clean tinted editorial silk (zero grey muddiness!)
    vec3 rgb = clamp(sc.rgb, 0.0, 1.0);
    float a = clamp(sc.a, 0.0, 0.22);
    fragColor = vec4(rgb * a, a);
  }
}`;

export class GlassFieldGL {
  constructor() {
    this.cv = document.createElement('canvas');
    this.cv.id = 'glass-field-gl';
    this.cv.setAttribute('aria-hidden', 'true');
    Object.assign(this.cv.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '0',
    });
    document.body.prepend(this.cv);

    this.gl = this.cv.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    this.ok = false;
    if (!this.gl) return;

    const gl = this.gl;
    this.halfFloat = !!gl.getExtension('EXT_color_buffer_float');
    this.internalFmt = this.halfFloat ? gl.RGBA16F : gl.RGBA8;
    this.texType = this.halfFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error('GlassFieldGL shader error: ' + gl.getShaderInfoLog(s));
      }
      return s;
    };
    const link = (vsSrc, fsSrc) => {
      const pr = gl.createProgram();
      gl.attachShader(pr, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        throw new Error('GlassFieldGL link error: ' + gl.getProgramInfoLog(pr));
      }
      return pr;
    };

    this.prScene = link(FULL_VS, SCENE_FS);
    this.prKawase = link(FULL_VS, KAWASE_FS);
    this.prComp = link(FULL_VS, COMP_FS);

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const getU = (pr, names) => {
      const m = {};
      for (const n of names) m[n] = gl.getUniformLocation(pr, n);
      return m;
    };
    this.uScene = getU(this.prScene, [
      'uRes', 'uTime', 'uDark', 'uSolo',
      'uElPri', 'uElSec', 'uElDeep', 'uElHot',
      'uWaveU', 'uPrevPri', 'uPrevSec', 'uPrevDeep',
      'uPillCount',
    ]);
    this.uScene.uPills = gl.getUniformLocation(this.prScene, 'uPills[0]');
    this.uScene.uPillMeta = gl.getUniformLocation(this.prScene, 'uPillMeta[0]');
    this.uKawase = getU(this.prKawase, ['uTex', 'uTexel', 'uOff']);
    this.uComp = getU(this.prComp, ['uScene', 'uB1', 'uB2', 'uB3', 'uDark']);

    this.dark = false;
    this.solo = false;
    this.stepped = false;
    this.el = {
      id: 'arcane',
      pri: [0.64, 0.22, 1.0],
      sec: [0.95, 0.34, 1.0],
      deep: [0.30, 0.06, 0.64],
      hot: [1.0, 0.94, 1.0],
    };
    this.prevEl = {
      pri: [...this.el.pri],
      sec: [...this.el.sec],
      deep: [...this.el.deep],
    };
    this.waveStart = -1;
    this.waveDur = 580;
    this.waveFreeze = null;

    this.pillData = new Float32Array(16 * 4);
    this.pillMeta = new Float32Array(16 * 4);
    this.pillCount = 0;
    this.pillNodes = [];
    this.rectsDirty = true;
    this.w = 0;
    this.h = 0;
    this.cssW = 1;
    this.cssH = 1;
    this.targets = null;
    this.t0 = performance.now();

    this.ok = true;
    this._bindEvents();
    this._resize();
    this._start();
  }

  _bindEvents() {
    const markDirty = () => { this.rectsDirty = true; };
    window.addEventListener('scroll', markDirty, { passive: true });
    window.addEventListener('resize', () => {
      this._resize();
      this.rectsDirty = true;
    }, { passive: true });
  }

  trackPills(nodes) {
    this.pillNodes = [...nodes].filter(Boolean);
    this.rectsDirty = true;
  }

  setElement(spec, { wave = false } = {}) {
    if (!spec) return;
    if (wave && this.el && spec.id !== this.el.id) {
      this.prevEl = {
        pri: [...this.el.pri],
        sec: [...this.el.sec],
        deep: [...this.el.deep],
      };
      this.waveStart = performance.now();
      this.waveFreeze = null;
      this.rectsDirty = true;
    }
    this.el = spec;
  }

  triggerWave(prevSpec = null, freezeU = null) {
    if (prevSpec) {
      this.prevEl = {
        pri: [...prevSpec.pri],
        sec: [...prevSpec.sec],
        deep: [...prevSpec.deep],
      };
    }
    this.waveFreeze = typeof freezeU === 'number' ? freezeU : null;
    this.waveStart = performance.now();
    this.rectsDirty = true;
  }

  setTheme(dark) {
    this.dark = !!dark;
  }

  setSolo(solo) {
    this.solo = !!solo;
  }

  _makeTex(w, h) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, this.internalFmt, w, h, 0, gl.RGBA, this.texType, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  _makeFbo(texs) {
    const gl = this.gl;
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    const bufs = [];
    texs.forEach((tex, i) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
      bufs.push(gl.COLOR_ATTACHMENT0 + i);
    });
    gl.drawBuffers(bufs);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return fbo;
  }

  _destroyTargets() {
    if (!this.targets) return;
    const gl = this.gl;
    for (const k of Object.keys(this.targets)) {
      const t = this.targets[k];
      if (t.fbo) gl.deleteFramebuffer(t.fbo);
      if (t.tex) gl.deleteTexture(t.tex);
      if (t.tex2) gl.deleteTexture(t.tex2);
    }
    this.targets = null;
  }

  _resize() {
    if (!this.ok) return;
    this.cssW = Math.max(1, window.innerWidth);
    this.cssH = Math.max(1, window.innerHeight);
    // Smart capped resolution (max 1.0x CSS px) keeps Dual-Kawase smooth at 60fps even on 4x CPU throttle!
    const dpr = Math.min(1.0, window.devicePixelRatio || 1);
    const W = Math.max(64, Math.round(this.cssW * dpr));
    const H = Math.max(64, Math.round(this.cssH * dpr));
    if (W === this.w && H === this.h && this.targets) return;
    this.w = W;
    this.h = H;
    this.cv.width = W;
    this.cv.height = H;

    this._destroyTargets();
    const scTex = this._makeTex(W, H);
    const blTex = this._makeTex(W, H);
    const w1 = Math.max(16, W >> 1), h1 = Math.max(16, H >> 1);
    const w2 = Math.max(8, W >> 2),  h2 = Math.max(8, H >> 2);
    const w3 = Math.max(4, W >> 3),  h3 = Math.max(4, H >> 3);
    const b1Tex = this._makeTex(w1, h1);
    const b2Tex = this._makeTex(w2, h2);
    const b3Tex = this._makeTex(w3, h3);

    this.targets = {
      scene: { fbo: this._makeFbo([scTex, blTex]), tex: scTex, tex2: blTex, w: W, h: H },
      b1: { fbo: this._makeFbo([b1Tex]), tex: b1Tex, w: w1, h: h1 },
      b2: { fbo: this._makeFbo([b2Tex]), tex: b2Tex, w: w2, h: h2 },
      b3: { fbo: this._makeFbo([b3Tex]), tex: b3Tex, w: w3, h: h3 },
    };
  }

  _syncPills() {
    if (!this.rectsDirty) return;
    this.rectsDirty = false;
    let count = 0;
    const vh = this.cssH;
    const vw = this.cssW;
    for (let i = 0; i < this.pillNodes.length && count < 16; i++) {
      const node = this.pillNodes[i];
      if (!node || !node.isConnected) continue;
      const r = node.getBoundingClientRect();
      if (r.width < 12 || r.height < 10) continue;
      if (r.bottom < -40 || r.top > vh + 40 || r.right < -40 || r.left > vw + 40) continue;
      const idx = count * 4;
      this.pillData[idx]     = r.left + r.width * 0.5;
      this.pillData[idx + 1] = r.top + r.height * 0.5;
      this.pillData[idx + 2] = r.width * 0.5;
      this.pillData[idx + 3] = r.height * 0.5;
      const rad = Math.min(r.height * 0.5, Number(node.dataset.glassRad) || 18);
      const hot = node.classList.contains('on') || node.classList.contains('lit') || node.classList.contains('checked') || node.classList.contains('charging') ? 1.0 : 0.45;
      this.pillMeta[idx]     = rad;
      this.pillMeta[idx + 1] = hot;
      this.pillMeta[idx + 2] = 1.0;
      this.pillMeta[idx + 3] = 0.0;
      count++;
    }
    this.pillCount = count;
  }

  _kawasePass(srcTex, dst, srcW, srcH, off) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
    gl.viewport(0, 0, dst.w, dst.h);
    gl.useProgram(this.prKawase);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, srcTex);
    gl.uniform1i(this.uKawase.uTex, 0);
    gl.uniform2f(this.uKawase.uTexel, 1 / srcW, 1 / srcH);
    gl.uniform1f(this.uKawase.uOff, off);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  _render(now) {
    if (!this.ok || !this.targets || document.hidden) return;
    this._syncPills();
    const gl = this.gl;
    const T = this.targets;
    let t = (now - this.t0) * 0.001;
    if (this.stepped) t = Math.floor(t * 12) / 12;

    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);

    // Pass 1: Scene + Selective HDR Bloom Mask
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.scene.fbo);
    gl.viewport(0, 0, T.scene.w, T.scene.h);
    gl.useProgram(this.prScene);
    const u = this.uScene;
    gl.uniform2f(u.uRes, this.cssW, this.cssH);
    gl.uniform1f(u.uTime, t);
    gl.uniform1f(u.uDark, this.dark ? 1.0 : 0.0);
    gl.uniform1f(u.uSolo, this.solo ? 1.0 : 0.0);
    gl.uniform3fv(u.uElPri, this.el.pri);
    gl.uniform3fv(u.uElSec, this.el.sec);
    gl.uniform3fv(u.uElDeep, this.el.deep);
    gl.uniform3fv(u.uElHot, this.el.hot);
    let waveU = -1.0;
    if (typeof this.waveFreeze === 'number') {
      waveU = this.waveFreeze;
    } else if (this.waveStart >= 0) {
      const raw = (now - this.waveStart) / this.waveDur;
      if (raw >= 1.0) {
        this.waveStart = -1;
      } else if (raw >= 0) {
        // Fast explosive slash-in, smooth decelerating energy dissipation out
        waveU = 1.0 - Math.pow(1.0 - raw, 2.2);
      }
    }
    gl.uniform1f(u.uWaveU, waveU);
    gl.uniform3fv(u.uPrevPri, this.prevEl.pri);
    gl.uniform3fv(u.uPrevSec, this.prevEl.sec);
    gl.uniform3fv(u.uPrevDeep, this.prevEl.deep);
    gl.uniform1i(u.uPillCount, this.pillCount);
    gl.uniform4fv(u.uPills, this.pillData);
    gl.uniform4fv(u.uPillMeta, this.pillMeta);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Pass 2..4: 3-Level Dual-Kawase HDR Bloom Pyramid
    this._kawasePass(T.scene.tex2, T.b1, T.scene.w, T.scene.h, 1.25);
    this._kawasePass(T.b1.tex, T.b2, T.b1.w, T.b1.h, 1.75);
    this._kawasePass(T.b2.tex, T.b3, T.b2.w, T.b2.h, 2.25);

    // Pass 5: ACES Filmic Composite to Screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.w, this.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prComp);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, T.scene.tex);
    gl.uniform1i(this.uComp.uScene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, T.b1.tex);
    gl.uniform1i(this.uComp.uB1, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, T.b2.tex);
    gl.uniform1i(this.uComp.uB2, 2);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, T.b3.tex);
    gl.uniform1i(this.uComp.uB3, 3);
    gl.uniform1f(this.uComp.uDark, this.dark ? 1.0 : 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindVertexArray(null);
  }

  _start() {
    let lastRectSync = 0;
    const loop = (now) => {
      if (now - lastRectSync > 450) {
        this.rectsDirty = true;
        lastRectSync = now;
      }
      this._render(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
