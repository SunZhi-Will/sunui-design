// @ts-nocheck
// Vendored from Aura Clash UI (MIT, Copyright (c) 2026 Justin Finkelman), github.com/finktheartist/aura-clash-ui.
// Kept close to the original so the look matches; see LICENSE-aura-clash.txt in this folder.
// Dedicated WebGL2 MRT HDR Sakuga Compositor for Concept H · Thunderclap Copy Bar.
// Architecture matches sakuga-gl.js:
//   - RGBA16F MRT (scene + emissive glow)
//   - 4-mip Kawase bloom + thresholded horizontal anamorphic cyan/gold streak
//   - RGBA32F 96-segment GPU SDF 1/d lightning (Layer 0: cyan-turquoise ground-arc, Layer 1: fine gold forks)
//   - Stage 01: 3D perspective concentric cyan electric floor ring + volumetric floor bounce + two-tone grounding lightning
//   - Stage 02: horizontal cyan laser speed-smear + dual counter-curved golden-vermilion slash arcs + blazing HDR Z-lightning cleave + gold sparks
//   - Stage 03: Whisper-thin rising cooling heat-haze wisps + luminous backlit amber-gold optical bokeh embers & crisp diagonal spark streaks

const QUAD_VS = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 pos = vec2((gl_VertexID & 1) * 2 - 1, (gl_VertexID & 2) - 1);
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

const SCENE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
layout(location = 0) out vec4 oScene;
layout(location = 1) out vec4 oGlow;

uniform vec2 uRes;
uniform float uTime;
uniform float uDark;
uniform float uStanceA;
uniform float uCleaveU;
uniform float uCopiedA;

uniform int uBoltCount;
uniform int uFlareCount;
uniform sampler2D uBoltTex;
uniform sampler2D uFlareTex;
uniform vec3 uElPri;
uniform vec3 uElSec;
uniform vec3 uElDeep;
uniform vec3 uElHot;
uniform vec3 uElInk;
uniform vec3 uElArc;

// --- Fast 2D Simplex Noise + FBM ---
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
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
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
float fbm2(vec2 p) {
  float v = 0.0, a = 0.55;
  mat2 r = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 2; i++) {
    v += a * (0.5 + 0.5 * snoise(p));
    p = r * p * 2.04 + vec2(9.2, 4.7);
    a *= 0.5;
  }
  return v;
}
float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
vec2 rot2(vec2 p, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}
float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(0.0001, dot(ba, ba)), 0.0, 1.0);
  return length(pa - ba * h);
}
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// Porter-Duff safe blend onto sc (never darkens transparent Warm Paper toward black!)
void overMix(inout vec4 sc, vec3 col, float a) {
  if (a <= 0.001) return;
  float ac = clamp(a, 0.0, 1.0);
  sc.rgb = mix(sc.a > 0.001 ? sc.rgb : col, col, ac);
  sc.a = max(sc.a, ac);
}

// Evaluate GPU HDR SDF Lightning segments (layer 0: cyan ground-arc, layer 1: fine gold forks)
vec3 evalBolts(vec2 p, float layerFilter, float tStep, bool includeFlares) {
  if (uBoltCount <= 0 && (!includeFlares || uFlareCount <= 0)) return vec3(0.0);
  vec2 warp = vec2(
    snoise(p * 0.064 + vec2(tStep * 3.7, tStep * 1.9)),
    snoise(p * 0.064 + vec2(-tStep * 2.9 + 19.3, tStep * 4.1))
  );
  vec2 pw = p + warp * 1.5;

  float coreAcc = 0.0;
  float sheathAcc = 0.0;
  float auraAcc = 0.0;

  for (int i = 0; i < 96; i++) {
    if (i >= uBoltCount) break;
    vec4 ab = texelFetch(uBoltTex, ivec2(i, 0), 0);
    vec4 pr = texelFetch(uBoltTex, ivec2(i, 1), 0);
    if (abs(pr.w - layerFilter) > 0.25) continue;

    vec2 a = ab.xy;
    vec2 b = ab.zw;
    vec2 lo = min(a, b) - 96.0;
    vec2 hi = max(a, b) + 96.0;
    if (p.x < lo.x || p.x > hi.x || p.y < lo.y || p.y > hi.y) continue;

    vec2 ba = b - a;
    float ba2 = max(dot(ba, ba), 0.001);
    float hu = clamp(dot(p - a, ba) / ba2, 0.0, 1.0);
    float du = length((p - a) - ba * hu);
    float hw0 = clamp(dot(pw - a, ba) / ba2, 0.0, 1.0);
    float dw = length((pw - a) - ba * hw0);

    float w = mix(pr.x, pr.y, hu);
    float tipPin = smoothstep(0.0, 1.35, w);
    float df = mix(du, dw, tipPin * 0.65);
    float inten = pr.z;

    float hw = max(0.22, w * 0.5);
    float cVal = smoothstep(hw * 0.96 + 0.42, hw * 0.14, df) * inten * smoothstep(0.04, 0.55, w + 0.12);
    float sRad = hw * 1.24 + mix(2.2, 2.8, uDark);
    float sVal = smoothstep(sRad + 1.15, hw * 0.55, df) * inten;
    float radFade = smoothstep(88.0, 16.0, df);
    float aVal = (1.0 / (1.0 + pow(df / (hw * 1.4 + 3.6), 1.8))) * radFade * inten * smoothstep(0.04, 1.0, w + 0.35);

    coreAcc += cVal;
    sheathAcc = max(sheathAcc, sVal) + sVal * 0.14;
    auraAcc += aVal * 0.52;
  }

  if (includeFlares) {
    for (int j = 0; j < 16; j++) {
      if (j >= uFlareCount) break;
      vec4 fl = texelFetch(uFlareTex, ivec2(j, 0), 0);
      if (fl.w <= 0.01) continue;
      vec2 q = p - fl.xy;
      float r = max(2.0, fl.z);
      float dist = length(q);
      if (dist > r * 4.5) continue;
      float fFade = smoothstep(r * 4.2, r * 1.15, dist);
      float starH = exp(-abs(q.y) / (r * 0.09 + 0.35)) * exp(-abs(q.x) / (r * 0.88));
      float starV = exp(-abs(q.x) / (r * 0.09 + 0.35)) * exp(-abs(q.y) / (r * 0.88));
      float orb = exp(-(dist * dist) / (r * r * 0.25));
      coreAcc += (orb * 1.15 + (starH + starV) * 0.56) * fFade * fl.w;
      sheathAcc += (orb * 0.95 + (starH + starV) * 0.86) * fFade * fl.w;
      auraAcc += exp(-dist / (r * 0.72)) * fFade * fl.w * 0.74;
    }
  }

  return vec3(coreAcc, sheathAcc, auraAcc);
}

void compositeBoltLayer(vec3 lf, vec3 coreCol, vec3 outCol, vec3 glowCol, vec3 inkCol, float alphaMask, inout vec4 sc, inout vec3 glw) {
  if (alphaMask <= 0.005) return;
  float cE = lf.x * alphaMask;
  float sE = lf.y * alphaMask;
  float aE = lf.z * alphaMask;
  if (cE + sE + aE < 0.004) return;

  if (uDark > 0.5) {
    vec3 hdr = coreCol * (cE * 4.0) + outCol * (sE * 2.1) + glowCol * (aE * 0.95);
    float cov = clamp(max(cE * 1.35, sE * 0.96) + aE * 0.28, 0.0, 1.0);
    sc.rgb = mix(sc.rgb, hdr, cov) + hdr * 0.38 * alphaMask;
    sc.a = max(sc.a, cov);
    glw += coreCol * (cE * 1.8) + outCol * (sE * 1.35) + glowCol * (aE * 0.92);
  } else {
    float auraCov = clamp(aE * 0.32, 0.0, 0.44);
    float inkCov  = clamp(smoothstep(0.14, 0.42, sE), 0.0, 0.92);
    float outCov  = clamp(smoothstep(0.32, 0.76, sE) * 1.15, 0.0, 1.0);
    float coreCov = clamp(cE * 1.34, 0.0, 1.0);
    overMix(sc, glowCol * 1.06, auraCov * (1.0 - inkCov));
    overMix(sc, inkCol, inkCov * (1.0 - outCov));
    overMix(sc, outCol * 1.10, outCov);
    overMix(sc, coreCol * 1.32, coreCov);
    glw += outCol * (sE * 0.72 + aE * 0.44) + coreCol * (cE * 0.32);
  }
}

void main() {
  vec2 p = (vUv - 0.5) * uRes;
  p.y = -p.y;

  vec2 edgeD = (uRes * 0.5 - abs(p)) / 36.0;
  float edgeMask = smoothstep(0.0, 1.0, min(edgeD.x, edgeD.y));

  vec4 sc = vec4(0.0);
  vec3 glw = vec3(0.0);
  float t = uTime;
  float tStep = floor(t * 14.0);

  // =========================================================================
  // STAGE 01 · THUNDERCLAP STANCE (CONCENTRIC CYAN FLOOR RING + GROUND-ARC BOLTS!)
  // =========================================================================
  if (uStanceA > 0.01) {
    float st = uStanceA;
    vec2 fc = vec2(-22.0, 96.0);
    vec2 fq = p - fc;

    // 1. Soft upward volumetric element floor bounce tightly localized above the floor ring!
    float vUp = exp(-pow(fq.x / 88.0, 2.0)) * (1.0 - smoothstep(-8.0, 14.0, fq.y)) * smoothstep(-96.0, -10.0, fq.y) * st;
    if (vUp > 0.004) {
      vec3 bC = mix(uElPri, mix(uElPri, uElHot, 0.14), uDark);
      if (uDark > 0.5) {
        sc.rgb += bC * (vUp * 0.34);
        sc.a = max(sc.a, clamp(vUp * 0.38, 0.0, 1.0));
        glw += bC * (vUp * 0.65);
      } else {
        overMix(sc, bC, vUp * 0.14);
        glw += bC * (vUp * 0.18);
      }
    }

    // 2. Three nested 3D perspective electric floor rings (5:1 foreshortened, strictly bounded!)
    float pulse = 0.97 + 0.03 * sin(t * 12.0);
    vec2 rOuter = vec2(114.0, 22.5) * pulse;
    vec2 rMid   = vec2( 76.0, 15.0) * pulse;
    vec2 rInner = vec2( 36.0,  7.2) * (0.95 + 0.05 * cos(t * 15.0));

    float ellNorm = length(fq / rOuter);
    if (ellNorm < 1.65) {
      float ringBound = 1.0 - smoothstep(1.12, 1.60, ellNorm);
      float dR1 = abs(length(fq / rOuter) - 1.0) * (1.0 / max(0.0001, length(fq / (rOuter * rOuter))));
      float dR2 = abs(length(fq / rMid)   - 1.0) * (1.0 / max(0.0001, length(fq / (rMid * rMid))));
      float dR3 = abs(length(fq / rInner) - 1.0) * (1.0 / max(0.0001, length(fq / (rInner * rInner))));

      float r1 = (1.0 - smoothstep(1.0, 4.2, dR1)) * ringBound * st;
      float r2 = (1.0 - smoothstep(0.9, 3.4, dR2)) * ringBound * st;
      float r3 = (1.0 - smoothstep(0.7, 2.6, dR3)) * ringBound * st;
      float rCore = max(1.0 - smoothstep(0.3, 1.9, dR1), max(1.0 - smoothstep(0.25, 1.5, dR2), 1.0 - smoothstep(0.2, 1.3, dR3))) * ringBound * st;
      float rAll = max(r1, max(r2, r3));
      float dMin = min(dR1, min(dR2, dR3));
      float rHalo = exp(-dMin / 8.5) * (1.0 - smoothstep(6.0, 34.0, dMin)) * ringBound * st;

      if (rAll > 0.005 || rHalo > 0.005) {
        vec3 ringCol = mix(uElPri * 0.94, mix(uElPri, uElHot, 0.16), uDark);
        if (uDark > 0.5) {
          sc.rgb += ringCol * (rHalo * 0.65 + rAll * 1.85) + (uElHot * 3.2) * rCore;
          sc.a = max(sc.a, clamp(rAll * 0.96 + rHalo * 0.42, 0.0, 1.0));
          glw += ringCol * (rHalo * 1.15 + rAll * 1.75) + mix(uElPri, uElHot, 0.55) * (rCore * 2.1);
        } else {
          float inkRing = (1.0 - smoothstep(3.2, 5.2, dMin)) * ringBound * st * 0.62;
          overMix(sc, uElDeep * 1.1, inkRing);
          overMix(sc, ringCol * 1.08, clamp(rAll * 0.96, 0.0, 1.0));
          overMix(sc, uElHot * 1.32, clamp(rCore * 0.92, 0.0, 1.0));
          glw += ringCol * (rAll * 0.68 + rHalo * 0.32);
        }
      }
    }

    // 3. Layer 0: Hero primary lightning grounding from above into floor ring!
    vec3 lfCyan = evalBolts(p, 0.0, tStep, true);
    vec3 cCore = uElHot;
    vec3 cOut  = uDark > 0.5 ? mix(uElPri, uElHot, 0.12) : uElPri * 0.92;
    vec3 cGlow = uDark > 0.5 ? uElPri : mix(uElPri, uElHot, 0.14);
    vec3 cInk  = uElInk;
    compositeBoltLayer(lfCyan, cCore, cOut, cGlow, cInk, st, sc, glw);

    // 4. Layer 1: Secondary razor-thin accent lightning forks!
    vec3 lfGold = evalBolts(p, 1.0, tStep, false);
    vec3 gCore = uElHot;
    vec3 gOut  = uDark > 0.5 ? mix(uElSec, uElHot, 0.10) : uElSec * 0.92;
    vec3 gGlow = uElSec;
    vec3 gInk  = uElInk;
    compositeBoltLayer(lfGold, gCore, gOut, gGlow, gInk, st, sc, glw);
  }

  // =========================================================================
  // STAGE 02 · THUNDERCLAP FLASH-CLEAVE (HORIZONTAL LASER SMEAR + ORBITAL SLASH ARCS + Z-CLEAVE!)
  // =========================================================================
  if (uCleaveU >= 0.0 && uCleaveU < 1.0) {
    float u = uCleaveU;
    float env = (u < 0.06) ? (u / 0.06) : (1.0 - pow(max(0.0, (u - 0.52) / 0.48), 1.55));
    float sweepEase = 1.0 - pow(1.0 - min(1.0, u * 3.8), 3.0);

    // --- PASS 2A: BLINDING HORIZONTAL LASER SPEED-SMEAR ACROSS COPY BAR! ---
    float smEnv = (u < 0.045) ? (u / 0.045) : (1.0 - pow(max(0.0, (u - 0.36) / 0.64), 1.4));
    if (smEnv > 0.01 && abs(p.y) < 42.0) {
      float halfLen = mix(110.0, 295.0, sweepEase);
      float xNorm = abs(p.x + 12.0) / max(1.0, halfLen);
      float taper = pow(max(0.0, 1.0 - xNorm), 1.35);
      float f0 = exp(-pow(p.y / (5.2 * taper + 0.55), 2.0));
      float f1 = exp(-pow((p.y + 8.5) / (2.4 * taper + 0.35), 2.0)) * 0.72;
      float f2 = exp(-pow((p.y - 8.0) / (2.5 * taper + 0.35), 2.0)) * 0.76;
      float f3 = exp(-pow((p.y + 15.5) / (1.5 * taper + 0.28), 2.0)) * 0.46;
      float f4 = exp(-pow((p.y - 14.5) / (1.5 * taper + 0.28), 2.0)) * 0.46;
      float streak = clamp((f0 * 1.25 + f1 + f2 + f3 + f4) * taper * smEnv, 0.0, 1.4);
      float coreH = clamp(exp(-pow(p.y / (2.2 * taper + 0.3), 2.0)) * taper * smEnv, 0.0, 1.0);
      if (streak > 0.005) {
        vec3 sCol = uDark > 0.5 ? mix(uElPri, uElHot, 0.14) : uElPri * 0.94;
        if (uDark > 0.5) {
          sc.rgb += sCol * (streak * 1.95) + (uElHot * 3.8) * coreH;
          sc.a = max(sc.a, clamp(streak * 0.94, 0.0, 1.0));
          glw += sCol * (streak * 1.85) + mix(uElPri, uElHot, 0.55) * (coreH * 2.8);
        } else {
          overMix(sc, sCol * 1.08, clamp(streak * 0.90, 0.0, 0.96));
          overMix(sc, uElHot * 1.38, clamp(coreH * 0.95, 0.0, 1.0));
          glw += sCol * (streak * 0.72 + coreH * 0.45);
        }
      }
    }

    // --- PASS 2B: DUAL COUNTER-CURVED ANIME CEL-SHADED ORBITAL SLASH RIBBONS! ---
    if (env > 0.01) {
      float arcSpin = u * 0.85;
      vec2 ap = rot2(p - vec2(4.0, 2.0), 0.38 - arcSpin * 0.30);
      vec2 eR1 = vec2(196.0, 96.0) * (0.82 + 0.22 * sweepEase);
      vec2 eR2 = vec2(170.0, 74.0) * (0.84 + 0.20 * sweepEase);

      float eNorm1 = length(ap / eR1);
      float eNorm2 = length(ap / eR2);
      if (eNorm1 < 1.45 && eNorm2 > 0.55) {
        float eAng = atan(ap.y / eR1.y, ap.x / eR1.x);
        float sD1 = (eNorm1 - 1.0) / max(0.0001, length(ap / (eR1 * eR1)));
        float sD2 = (eNorm2 - 1.0) / max(0.0001, length(ap / (eR2 * eR2)));
        float flk = snoise(vec2(eAng * 5.0 + u * 6.0, 2.3)) * 2.2;

        float a1 = mod(eAng + 3.05 + 6.283185, 6.283185);
        float span1 = smoothstep(0.0, 0.55, a1) * (1.0 - smoothstep(1.95, 2.85, a1));
        float w1 = (11.0 * pow(span1, 0.72) + 0.15) * env;

        float a2 = mod(eAng - 0.12 + 6.283185, 6.283185);
        float span2 = smoothstep(0.0, 0.55, a2) * (1.0 - smoothstep(1.90, 2.80, a2));
        float w2 = (10.5 * pow(span2, 0.72) + 0.15) * env;

        float a3 = mod(eAng - 0.55 + 6.283185, 6.283185);
        float span3 = smoothstep(0.0, 0.40, a3) * (1.0 - smoothstep(1.30, 2.05, a3));
        float w3 = (4.2 * pow(span3, 0.75) + 0.15) * env;

        float d1 = abs(sD1 + flk * 0.35);
        float d2 = abs(sD2 - flk * 0.35);
        float d3 = abs(sD1 - 13.5);

        float m1 = (1.0 - smoothstep(max(0.2, w1 * 0.72), w1 + 1.2, d1)) * step(0.015, span1);
        float m2 = (1.0 - smoothstep(max(0.2, w2 * 0.72), w2 + 1.2, d2)) * step(0.015, span2);
        float m3 = (1.0 - smoothstep(max(0.2, w3 * 0.65), w3 + 1.1, d3)) * step(0.015, span3);

        float lead1 = smoothstep(w1 * 0.35, -w1 * 0.55, sD1) * m1;
        float lead2 = smoothstep(w2 * 0.35, -w2 * 0.55, sD2) * m2;
        float arcM = max(m1, max(m2, m3));
        float leadM = max(lead1, lead2);

        if (arcM > 0.005) {
          vec3 backC = uElArc;
          vec3 leadC = uElSec;
          vec3 hotC  = uElHot;
          if (uDark > 0.5) {
            vec3 aCol = mix(backC, leadC, clamp(leadM * 1.15, 0.0, 1.0));
            sc.rgb = mix(sc.rgb, aCol * 1.95, clamp(arcM * 0.92, 0.0, 1.0)) + hotC * (pow(leadM, 2.2) * 1.6);
            sc.a = max(sc.a, clamp(arcM * 0.96, 0.0, 1.0));
            glw += mix(backC, leadC, leadM) * (arcM * 1.35) + hotC * (pow(leadM, 2.0) * 0.95);
          } else {
            float backInk1 = smoothstep(w1 * 0.35, w1 * 0.75, sD1) * (1.0 - smoothstep(w1 + 0.5, w1 + 3.2, sD1)) * step(0.04, span1);
            float backInk2 = smoothstep(w2 * 0.35, w2 * 0.75, sD2) * (1.0 - smoothstep(w2 + 0.5, w2 + 3.2, sD2)) * step(0.04, span2);
            float thinIn1  = (1.0 - smoothstep(0.0, 1.5, abs(sD1 + w1 * 0.85))) * step(0.08, span1);
            float thinIn2  = (1.0 - smoothstep(0.0, 1.5, abs(sD2 + w2 * 0.85))) * step(0.08, span2);
            vec3 celFill = mix(backC, leadC, smoothstep(0.28, 0.55, leadM));
            celFill = mix(celFill, hotC * 1.18, smoothstep(0.72, 0.92, leadM));
            overMix(sc, celFill, clamp(arcM * 0.96, 0.0, 1.0));
            overMix(sc, uElInk * 0.65, clamp(max(max(backInk1, backInk2), max(thinIn1, thinIn2) * 0.75), 0.0, 0.96));
            glw += leadC * (arcM * 0.42 + leadM * 0.28);
          }
        }
      }
    }

    // --- PASS 2C: BLAZING HDR Z-LIGHTNING CLEAVE AURA & ANAMORPHIC FLARE! ---
    if (env > 0.01) {
      float zSc = 0.74 + 0.32 * sweepEase;
      vec2 z0 = vec2(-64.0, -48.0) * zSc;
      vec2 z1 = vec2( 78.0, -78.0) * zSc;
      vec2 z2 = vec2(-78.0,  78.0) * zSc;
      vec2 z3 = vec2( 62.0,  46.0) * zSc;

      float dZ1 = sdSegment(p, z0, z1);
      float dZ2 = sdSegment(p, z1, z2);
      float dZ3 = sdSegment(p, z2, z3);
      float dZ = min(dZ2 * 0.88, min(dZ1, dZ3));

      float zGlow = exp(-dZ / 15.0) * (1.0 - smoothstep(10.0, 74.0, dZ)) * env;
      float zHot  = (1.0 - smoothstep(1.5, 10.5, dZ)) * env;

      vec2 fp = p;
      float fH = exp(-abs(fp.y) / 3.0) * exp(-abs(fp.x) / (118.0 * env + 1.0)) * (1.0 - smoothstep(85.0, 260.0, abs(fp.x)));
      float fC = exp(-dot(fp, fp) / 620.0);
      float fl = (fH * 1.15 + fC * 1.30) * env;

      if (uDark > 0.5) {
        sc.rgb += uElSec * (zGlow * 1.35) + (uElHot * 3.8) * (zHot * 0.82 + fC * 0.90);
        sc.a = max(sc.a, clamp(zHot * 0.90 + zGlow * 0.50 + fl * 0.58, 0.0, 1.0));
        glw += uElSec * (zGlow * 1.70 + zHot * 2.0) + (uElHot * 2.5) * fl;
      } else {
        overMix(sc, uElSec, clamp(zGlow * 0.40, 0.0, 0.48));
        overMix(sc, uElHot * 1.32, clamp(zHot * 0.72, 0.0, 0.82));
        glw += uElSec * (zGlow * 0.58 + zHot * 0.78 + fl * 0.50);
      }
    }

    // --- PASS 2D: 16 FLYING SPARK NEEDLES BURSTING OFF THE CLEAVE! ---
    if (env > 0.02) {
      for (int k = 0; k < 16; k++) {
        float fk = float(k);
        float sa = hash11(fk * 13.7 + 1.2) * 6.283185;
        float dist0 = 32.0 + hash11(fk * 23.1) * 38.0;
        float dist1 = dist0 + (82.0 + hash11(fk * 31.7) * 76.0) * sweepEase;
        vec2 sp = vec2(cos(sa) * dist1 * 1.28, sin(sa) * dist1 * 0.58);
        vec2 dq = rot2(p - sp, -sa);
        float sLen = 8.0 + hash11(fk * 41.3) * 10.0;
        float sWid = 1.7 + hash11(fk * 19.9) * 1.1;
        if (abs(dq.x) > sLen * 1.8 || abs(dq.y) > sWid * 3.5) continue;
        float sm = exp(-pow(dq.x / sLen, 2.0)) * exp(-pow(dq.y / sWid, 2.0)) * env;
        if (sm > 0.01) {
          vec3 sCol = mix(uElArc, uElHot * 1.25, sm);
          if (uDark > 0.5) {
            sc.rgb += sCol * (sm * 2.2);
            sc.a = max(sc.a, clamp(sm * 0.95, 0.0, 1.0));
            glw += uElSec * (sm * 1.6);
          } else {
            overMix(sc, sCol, clamp(sm * 0.92, 0.0, 1.0));
            glw += uElSec * (sm * 0.55);
          }
        }
      }
    }
  }

  // =========================================================================
  // STAGE 03 · COPIED · EMBER AFTERGLOW (WHISPER-THIN HEAT-HAZE + BACKLIT ELEMENT BOKEH!)
  // =========================================================================
  if (uCopiedA > 0.01) {
    float ca = uCopiedA;

    if (p.y < -4.0 && p.y > -172.0 && abs(p.x - 24.0) < 190.0) {
      vec2 hp = vec2((p.x - 24.0) * 0.020, p.y * 0.018 + t * 0.46);
      float w1 = fbm2(hp + vec2(fbm2(hp * 1.55 + vec2(3.4, t * 0.28)), 0.0) * 1.05);
      float w2 = fbm2(hp * 1.40 - vec2(4.2, -t * 0.38));
      float hEnv = (1.0 - smoothstep(-28.0, -6.0, p.y)) * smoothstep(-168.0, -56.0, p.y) * (1.0 - smoothstep(52.0, 185.0, abs(p.x - 24.0)));
      float biasR = 0.45 + 0.55 * smoothstep(-75.0, 95.0, p.x);
      float haze = smoothstep(0.32, 0.74, w1 * 0.65 + w2 * 0.35) * hEnv * biasR * ca;
      if (haze > 0.004) {
        vec3 hCol = uDark > 0.5 ? mix(vec3(0.42, 0.46, 0.62), uElPri, 0.24) : mix(vec3(0.76, 0.66, 0.62), uElSec, 0.18);
        if (uDark > 0.5) {
          sc.rgb += hCol * (haze * 0.46);
          sc.a = max(sc.a, clamp(haze * 0.48, 0.0, 1.0));
        } else {
          overMix(sc, hCol, haze * 0.30);
        }
      }
    }

    for (int i = 0; i < 24; i++) {
      float fi = float(i);
      float x0 = (hash11(fi * 17.3 + 1.1) - 0.44) * 310.0;
      float spd = 0.12 + hash11(fi * 23.7 + 2.3) * 0.18;
      float lift = fract(hash11(fi * 31.1 + 3.7) + t * spd);
      float sway = sin(t * 2.1 + fi * 1.9) * (6.0 + hash11(fi * 11.3) * 12.0);
      vec2 bp = vec2(x0 + sway, -14.0 - lift * 150.0);
      float br = (3.4 + hash11(fi * 41.9) * 9.2) * (0.72 + 0.36 * sin(lift * 3.14159));
      float bd = length(p - bp);
      if (bd > br * 2.5) continue;
      float bFade = 1.0 - smoothstep(br * 0.55, br * 2.4, bd);
      float lifeF = sin(lift * 3.14159) * ca * bFade;
      float kind = mod(fi, 3.0);
      float softDisc = exp(-(bd * bd) / (br * br * 0.54));
      float hotCore  = exp(-(bd * bd) / (br * br * 0.14));
      float orb = (softDisc * 0.66 + hotCore * 0.62) * lifeF;
      vec3 bCol = kind < 1.0 ? uElSec : (kind < 2.0 ? uElArc : mix(uElSec, uElHot, 0.45));
      vec3 bHot = uElHot * 1.32;
      vec3 orbCol = mix(bCol, bHot, hotCore);
      if (uDark > 0.5) {
        sc.rgb += orbCol * (orb * 0.86);
        sc.a = max(sc.a, clamp(orb * 0.86, 0.0, 1.0));
        glw += bCol * (orb * 1.05);
      } else {
        overMix(sc, orbCol, clamp(orb * 0.68, 0.0, 0.84));
        glw += bCol * (orb * 0.36);
      }
    }

    for (int s = 0; s < 8; s++) {
      float fs = float(s);
      float lift = fract(hash11(fs * 29.3 + 4.1) + t * (0.28 + hash11(fs * 9.7) * 0.22));
      float sx = 64.0 + (hash11(fs * 13.1) - 0.35) * 138.0 + lift * 22.0;
      float sy = -18.0 - lift * 96.0;
      vec2 dq = rot2(p - vec2(sx, sy), -1.18);
      if (abs(dq.x) > 14.0 || abs(dq.y) > 4.0) continue;
      float sm = exp(-pow(dq.x / 7.5, 2.0)) * exp(-pow(dq.y / 1.15, 2.0)) * sin(lift * 3.14159) * ca;
      if (sm > 0.01) {
        vec3 sc2 = mix(uElSec, uElHot, 0.45) * 1.25;
        if (uDark > 0.5) {
          sc.rgb += sc2 * (sm * 1.9);
          sc.a = max(sc.a, clamp(sm * 0.92, 0.0, 1.0));
          glw += uElSec * (sm * 1.3);
        } else {
          overMix(sc, uElSec, clamp(sm * 0.85, 0.0, 0.94));
          glw += uElSec * (sm * 0.45);
        }
      }
    }
  }

  sc *= edgeMask;
  glw *= edgeMask;

  oScene = vec4(sc.rgb * sc.a, sc.a);
  oGlow = vec4(glw, 1.0);
}`;

const KAWASE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uOff;
void main() {
  vec2 o = uTexel * uOff;
  vec4 c = texture(uTex, vUv) * 0.36;
  c += texture(uTex, vUv + vec2( o.x,  o.y)) * 0.16;
  c += texture(uTex, vUv + vec2(-o.x,  o.y)) * 0.16;
  c += texture(uTex, vUv + vec2( o.x, -o.y)) * 0.16;
  c += texture(uTex, vUv + vec2(-o.x, -o.y)) * 0.16;
  fragColor = c;
}`;

const STREAK_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTex;
uniform vec2 uTexel;
vec3 hotSample(vec2 uv) {
  vec3 c = texture(uTex, uv).rgb;
  float peak = max(c.r, max(c.g, c.b));
  float keep = smoothstep(1.30, 2.50, peak);
  return c * keep;
}
void main() {
  vec3 acc = hotSample(vUv) * 0.22;
  float w[6] = float[6](0.17, 0.13, 0.09, 0.055, 0.03, 0.015);
  for (int i = 1; i <= 6; i++) {
    float dx = float(i) * 3.2 * uTexel.x;
    acc += (hotSample(vUv + vec2(dx, 0.0)) + hotSample(vUv - vec2(dx, 0.0))) * w[i - 1];
  }
  fragColor = vec4(acc, 1.0);
}`;

const COMP_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uScene;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform sampler2D uBloom4;
uniform sampler2D uStreak;
uniform vec2 uRes;
uniform float uDark;
uniform float uShockU;

vec3 aces(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec2 uv = vUv;
  vec2 dCenter = uv - 0.5;
  float r = length(dCenter);
  vec2 dir = r > 0.0001 ? dCenter / r : vec2(0.0);

  float ca = 0.0;
  if (uShockU > 0.001 && uShockU < 1.0) {
    float waveR = uShockU * 0.44;
    float band = exp(-pow((r - waveR) / 0.06, 2.0)) * (1.0 - uShockU);
    uv -= dir * band * 0.009;
    ca = band * 0.0055;
  }

  vec4 sc;
  if (ca > 0.0002) {
    vec4 scR = texture(uScene, uv + dir * ca);
    vec4 scG = texture(uScene, uv);
    vec4 scB = texture(uScene, uv - dir * ca);
    sc = vec4(scR.r, scG.g, scB.b, max(scG.a, max(scR.a, scB.a)));
  } else {
    sc = texture(uScene, uv);
  }

  vec3 b1 = texture(uBloom1, uv).rgb;
  vec3 b2 = texture(uBloom2, uv).rgb;
  vec3 b3 = texture(uBloom3, uv).rgb;
  vec3 b4 = texture(uBloom4, uv).rgb;
  vec3 st = texture(uStreak, uv).rgb;

  vec3 bloom = uDark > 0.5
    ? (b1 * 0.48 + b2 * 0.36 + b3 * 0.24 + b4 * 0.14 + st * 0.28)
    : (b1 * 0.42 + b2 * 0.24 + b3 * 0.12 + b4 * 0.05 + st * 0.18);

  vec2 eDist = (0.5 - abs(vUv - 0.5)) / 0.10;
  float eFade = smoothstep(0.0, 1.0, min(eDist.x, eDist.y));
  bloom *= eFade;

  if (uDark > 0.5) {
    vec3 hdr = sc.rgb + bloom * 0.90;
    float bLum = max(bloom.r, max(bloom.g, bloom.b));
    float outA = clamp(max(sc.a, 1.0 - exp(-bLum * 1.12)), 0.0, 1.0);
    vec3 col = aces(hdr);
    fragColor = vec4(col, outA);
  } else {
    vec3 unpre = sc.a > 0.001 ? sc.rgb / sc.a : vec3(0.0);
    vec3 scTone = clamp(unpre / (1.0 + max(vec3(0.0), unpre - 1.0) * 0.55), 0.0, 1.0);
    float bPeak = max(bloom.r, max(bloom.g, bloom.b));
    vec3 bNorm = bPeak > 0.001 ? bloom / bPeak : vec3(0.0);
    float bAlpha = clamp(1.0 - exp(-bPeak * 0.62), 0.0, 0.66) * (1.0 - sc.a * 0.80);
    vec3 bTone = clamp(bNorm * 1.06, 0.0, 1.0);
    vec3 premul = scTone * sc.a + bTone * bAlpha * (1.0 - sc.a);
    float outA = clamp(sc.a + bAlpha * (1.0 - sc.a), 0.0, 1.0);
    float hot = max(0.0, max(unpre.r, max(unpre.g, unpre.b)) - 1.12) * sc.a;
    premul = clamp(premul + vec3(hot * 0.42), 0.0, outA);
    fragColor = vec4(premul, outA);
  }
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error('ThunderCopyGL shader error: ' + gl.getShaderInfoLog(s));
  }
  return s;
}

function link(gl, vsSrc, fsSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error('ThunderCopyGL link error: ' + gl.getProgramInfoLog(p));
  }
  return p;
}

export class ThunderCopyGL {
  constructor(host, { z = 9, bleedX = 240, bleedY = 200 } = {}) {
    this.host = host;
    this.bleedX = bleedX;
    this.bleedY = bleedY;
    this.cv = document.createElement('canvas');
    Object.assign(this.cv.style, {
      position: 'absolute',
      left: -bleedX + 'px',
      top: -bleedY + 'px',
      pointerEvents: 'none',
      zIndex: String(z),
    });
    host.appendChild(this.cv);

    const gl = this.cv.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    this.gl = gl;
    if (!gl) {
      this.ok = false;
      return;
    }

    this.hasFloatFBO = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    this.ok = true;

    this.progScene  = link(gl, QUAD_VS, SCENE_FS);
    this.progKawase = link(gl, QUAD_VS, KAWASE_FS);
    this.progStreak = link(gl, QUAD_VS, STREAK_FS);
    this.progComp   = link(gl, QUAD_VS, COMP_FS);

    this.uS = this._uniforms(this.progScene, [
      'uRes', 'uTime', 'uDark', 'uStanceA', 'uCleaveU', 'uCopiedA',
      'uBoltCount', 'uFlareCount', 'uBoltTex', 'uFlareTex',
      'uElPri', 'uElSec', 'uElDeep', 'uElHot', 'uElInk', 'uElArc',
    ]);
    this.uK = this._uniforms(this.progKawase, ['uTex', 'uTexel', 'uOff']);
    this.uSt = this._uniforms(this.progStreak, ['uTex', 'uTexel']);
    this.uC = this._uniforms(this.progComp, [
      'uScene', 'uBloom1', 'uBloom2', 'uBloom3', 'uBloom4', 'uStreak',
      'uRes', 'uDark', 'uShockU',
    ]);

    this.vao = gl.createVertexArray();
    this.boltData = new Float32Array(96 * 2 * 4);
    this.flareData = new Float32Array(16 * 4);
    this.boltTex = this._createDataTex(96, 2);
    this.flareTex = this._createDataTex(16, 1);

    this.cssW = 0;
    this.cssH = 0;
    this.pw = 0;
    this.ph = 0;
    this.fbos = null;
    this.resize();
  }

  _uniforms(prog, names) {
    const out = {};
    for (const n of names) out[n] = this.gl.getUniformLocation(prog, n);
    return out;
  }

  _createDataTex(w, h) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null);
    return tex;
  }

  _createRT(w, h, withSecondColor = false) {
    const gl = this.gl;
    const ifmt = this.hasFloatFBO ? gl.RGBA16F : gl.RGBA8;
    const type = this.hasFloatFBO ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const makeTex = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, gl.RGBA, type, null);
      return tex;
    };
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    const tex0 = makeTex();
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex0, 0);
    let tex1 = null;
    if (withSecondColor) {
      tex1 = makeTex();
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tex1, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    } else {
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex0, tex1, w, h };
  }

  _disposeRTs() {
    if (!this.fbos) return;
    const gl = this.gl;
    for (const rt of Object.values(this.fbos)) {
      if (!rt) continue;
      if (rt.tex0) gl.deleteTexture(rt.tex0);
      if (rt.tex1) gl.deleteTexture(rt.tex1);
      if (rt.fbo) gl.deleteFramebuffer(rt.fbo);
    }
    this.fbos = null;
  }

  resize() {
    if (!this.ok) return;
    const w = (this.host.clientWidth || 400) + this.bleedX * 2;
    const h = (this.host.clientHeight || 64) + this.bleedY * 2;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.max(2, Math.round(w * dpr));
    const ph = Math.max(2, Math.round(h * dpr));
    if (pw === this.pw && ph === this.ph && w === this.cssW && h === this.cssH) return;
    this.cssW = w;
    this.cssH = h;
    this.pw = pw;
    this.ph = ph;
    this.cv.width = pw;
    this.cv.height = ph;
    this.cv.style.width = w + 'px';
    this.cv.style.height = h + 'px';
    this._disposeRTs();
    const w2 = Math.max(2, pw >> 1), h2 = Math.max(2, ph >> 1);
    const w4 = Math.max(2, pw >> 2), h4 = Math.max(2, ph >> 2);
    const w8 = Math.max(2, pw >> 3), h8 = Math.max(2, ph >> 3);
    const w16 = Math.max(2, pw >> 4), h16 = Math.max(2, ph >> 4);
    this.fbos = {
      scene:   this._createRT(pw, ph, true),
      b1:      this._createRT(w2, h2),
      b2:      this._createRT(w4, h4),
      b3:      this._createRT(w8, h8),
      b4:      this._createRT(w16, h16),
      streakA: this._createRT(w4, h4),
      streakB: this._createRT(w4, h4),
    };
  }

  render({ timeSec, dark, stanceA, cleaveU, copiedA, segments, flares, el }) {
    if (!this.ok) return;
    this.resize();
    const gl = this.gl;
    const active = stanceA > 0.005 || (cleaveU >= 0 && cleaveU < 1) || copiedA > 0.005;
    if (!active) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.pw, this.ph);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }

    const nB = Math.min(96, segments ? segments.length : 0);
    const bData = this.boltData;
    for (let i = 0; i < nB; i++) {
      const s = segments[i];
      const o0 = i * 4;
      bData[o0]     = s.ax;
      bData[o0 + 1] = s.ay;
      bData[o0 + 2] = s.bx;
      bData[o0 + 3] = s.by;
      const o1 = (96 + i) * 4;
      bData[o1]     = s.wA;
      bData[o1 + 1] = s.wB;
      bData[o1 + 2] = s.inten;
      bData[o1 + 3] = s.layer;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.boltTex);
    if (nB > 0) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 96, 2, gl.RGBA, gl.FLOAT, bData);

    const nF = Math.min(16, flares ? flares.length : 0);
    const fData = this.flareData;
    for (let i = 0; i < nF; i++) {
      const f = flares[i];
      const o = i * 4;
      fData[o]     = f.x;
      fData[o + 1] = f.y;
      fData[o + 2] = f.r;
      fData[o + 3] = f.inten;
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.flareTex);
    if (nF > 0) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 16, 1, gl.RGBA, gl.FLOAT, fData);

    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);

    // 1. Scene + Emissive MRT Pass
    const rtS = this.fbos.scene;
    gl.bindFramebuffer(gl.FRAMEBUFFER, rtS.fbo);
    gl.viewport(0, 0, rtS.w, rtS.h);
    gl.useProgram(this.progScene);
    gl.uniform2f(this.uS.uRes, this.cssW, this.cssH);
    gl.uniform1f(this.uS.uTime, timeSec);
    gl.uniform1f(this.uS.uDark, dark ? 1.0 : 0.0);
    gl.uniform1f(this.uS.uStanceA, stanceA);
    gl.uniform1f(this.uS.uCleaveU, cleaveU);
    gl.uniform1f(this.uS.uCopiedA, copiedA);
    gl.uniform1i(this.uS.uBoltCount, nB);
    gl.uniform1i(this.uS.uFlareCount, nF);
    gl.uniform1i(this.uS.uBoltTex, 0);
    gl.uniform1i(this.uS.uFlareTex, 1);
    const arcCol = el?.id === 'arcane' ? [0.58, 0.12, 1.0] : (el?.id === 'solar' ? [1.0, 0.16, 0.22] : [0.98, 0.24, 0.06]);
    gl.uniform3fv(this.uS.uElPri,  el?.pri  || [0.08, 0.90, 0.96]);
    gl.uniform3fv(this.uS.uElSec,  el?.sec  || [1.00, 0.76, 0.16]);
    gl.uniform3fv(this.uS.uElDeep, el?.deep || [0.05, 0.32, 0.56]);
    gl.uniform3fv(this.uS.uElHot,  el?.hot  || [1.00, 0.99, 0.88]);
    gl.uniform3fv(this.uS.uElInk,  el?.ink  || [0.05, 0.18, 0.24]);
    gl.uniform3fv(this.uS.uElArc,  arcCol);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // 2. 4-Mip Kawase Bloom Chain
    const kawase = (srcTex, srcW, srcH, dstRT, off) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dstRT.fbo);
      gl.viewport(0, 0, dstRT.w, dstRT.h);
      gl.useProgram(this.progKawase);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.uniform1i(this.uK.uTex, 0);
      gl.uniform2f(this.uK.uTexel, 1.0 / srcW, 1.0 / srcH);
      gl.uniform1f(this.uK.uOff, off);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    kawase(rtS.tex1, rtS.w, rtS.h, this.fbos.b1, 1.0);
    kawase(this.fbos.b1.tex0, this.fbos.b1.w, this.fbos.b1.h, this.fbos.b2, 1.5);
    kawase(this.fbos.b2.tex0, this.fbos.b2.w, this.fbos.b2.h, this.fbos.b3, 2.2);
    kawase(this.fbos.b3.tex0, this.fbos.b3.w, this.fbos.b3.h, this.fbos.b4, 2.8);

    // 3. Horizontal Anamorphic Streak Pass (2 iterations for blazing laser flare!)
    const streakPass = (srcTex, srcW, srcH, dstRT) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dstRT.fbo);
      gl.viewport(0, 0, dstRT.w, dstRT.h);
      gl.useProgram(this.progStreak);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.uniform1i(this.uSt.uTex, 0);
      gl.uniform2f(this.uSt.uTexel, 1.0 / srcW, 1.0 / srcH);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    streakPass(this.fbos.b2.tex0, this.fbos.b2.w, this.fbos.b2.h, this.fbos.streakA);
    streakPass(this.fbos.streakA.tex0, this.fbos.streakA.w, this.fbos.streakA.h, this.fbos.streakB);

    // 4. Final Composite + ACES / Warm Paper Color-Accurate Tone Map + Radial Shockwave Distortion
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.pw, this.ph);
    gl.useProgram(this.progComp);
    const bindT = (unit, tex, loc) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(loc, unit);
    };
    bindT(0, rtS.tex0, this.uC.uScene);
    bindT(1, this.fbos.b1.tex0, this.uC.uBloom1);
    bindT(2, this.fbos.b2.tex0, this.uC.uBloom2);
    bindT(3, this.fbos.b3.tex0, this.uC.uBloom3);
    bindT(4, this.fbos.b4.tex0, this.uC.uBloom4);
    bindT(5, this.fbos.streakB.tex0, this.uC.uStreak);
    gl.uniform2f(this.uC.uRes, this.cssW, this.cssH);
    gl.uniform1f(this.uC.uDark, dark ? 1.0 : 0.0);
    const shockU = (cleaveU >= 0 && cleaveU < 0.36) ? (cleaveU / 0.36) : 0.0;
    gl.uniform1f(this.uC.uShockU, shockU);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
