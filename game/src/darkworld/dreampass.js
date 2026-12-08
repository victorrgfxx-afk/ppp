import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { DW, DW_MASK_GLSL } from './state.js';

// (V135) The dream world's look: a late pass over the finished picture (after the grade, display-referred colour, as
// the dark world's: darkpass.js), per pixel by the mask (state.js: dwDream) - the normal world's pixels go through
// untouched, the dream world's are dreamed:
//  - the soft focus of a dream: the picture screened with a blurred copy of itself (its glow - the Orton effect) and
//    blurred more toward the edges, where it dissolves;
//  - a honey-yellow light: warm lifted shadows, golden mid-tones, cream highlights, the colours a little softened;
//  - a golden-cream haze with the distance; the edges fall off into a golden glow (not black); a slow light leak
//    drifting over; a few soft four-pointed glints twinkling in and out;
//  - hallucinations: the picture slowly wavers (more toward the edges) and breathes, its hues drift, what is bright
//    leaves trails (the last frames linger), a faint second picture drifts round it (double vision), a chromatic
//    fringe at the edges, now and then a ripple across it, and now and then a wave of colour sweeping over it.
// Where the eye looks through the dream portal's opening (from either world) its rim glows gold and swirls.
// Cost while on: three small passes at quarter size (the blur), one at half (the afterimage), one full-screen pass
// (at most ~8 fetches a pixel; 1 in the normal world away from the opening), plus a copy of the scene's depth.

const VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const DEPTH_COPY = /* glsl */`uniform sampler2D tDepth; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tDepth, vUv).r, 0.0, 0.0, 1.0); }`;
// a 13-tap downsample (a tent over 4x4): its weights sum to 1 - the blur keeps the picture's own brightness (the
// glow is taken from it in the main pass, above a threshold; measured: an unnormalized tap set here once made the
// soft focus alone lift the sky to white)
const DOWN = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.25;
  c += (texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb
      + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb) * 0.125;
  c += (texture2D(tSrc, vUv + uTexel * vec2(-2.0, 0.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(2.0, 0.0)).rgb
      + texture2D(tSrc, vUv + uTexel * vec2(0.0, -2.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.0, 2.0)).rgb) * 0.0625;
  c += (texture2D(tSrc, vUv + uTexel * vec2(-2.0, -2.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(2.0, -2.0)).rgb
      + texture2D(tSrc, vUv + uTexel * vec2(-2.0, 2.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(2.0, 2.0)).rgb) * 0.03125;
  gl_FragColor = vec4(c / 1.125, 1.0);
}`;
// a 9-tap gaussian along one axis
const BLUR = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
void main() {
  vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
  c += (texture2D(tSrc, vUv + uDir * 1.3846153846).rgb + texture2D(tSrc, vUv - uDir * 1.3846153846).rgb) * 0.3162162162;
  c += (texture2D(tSrc, vUv + uDir * 3.2307692308).rgb + texture2D(tSrc, vUv - uDir * 3.2307692308).rgb) * 0.0702702703;
  gl_FragColor = vec4(c, 1.0);
}`;
const COPY = /* glsl */`uniform sampler2D tSrc; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tSrc, vUv).rgb, 1.0); }`;

const FRAG = /* glsl */`
uniform sampler2D tDiffuse;     // the picture so far (display-referred, sRGB-encoded)
uniform sampler2D tBlur;        // its blur (quarter size)
uniform sampler2D tHist;        // the last frames' dream (half size): the afterimage
uniform sampler2D tDepth;
uniform float uHasDepth, uHasHist;
uniform vec2 uRes;
uniform mat4 uInvProj;
uniform mat3 uCamRot;
uniform mat4 uProjRot;
uniform vec3 uCamPos;
uniform float uLight;           // the air's own colours dimmed as the exposure opens at night
uniform float uDTime;
uniform float uNight;
uniform vec4 uRipple;           // a ripple across the screen: its centre (uv), its age (s), its strength
uniform vec4 uWave;             // a wave of colour sweeping across: its direction (cos, sin), its age (s), on
${DW_MASK_GLSL}
varying vec2 vUv;

const vec3 LW = vec3(0.2126, 0.7152, 0.0722);
const float FAR = 1e9;
const float RIM_DEPTH = 0.6;
const vec3 HAZE = vec3(1.0, 0.9, 0.66);
const vec3 HAZE_NIGHT = vec3(0.42, 0.34, 0.6);

vec3 rayDir(vec2 uv) { vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, -1.0, 1.0); return normalize(uCamRot * (v.xyz / v.w)); }
float rayDist(vec2 uv, float d) {
  if (d >= 0.999999) return FAR;
  vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return length(v.xyz / v.w);
}
float depthAt(vec2 uv) { return uHasDepth > 0.5 ? textureLod(tDepth, uv, 0.0).r : 1.0; }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// the hue turned by a (radians) round the grey axis
vec3 hueTurn(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  float ca = cos(a);
  return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
}

vec3 dreamLook(vec2 uv, float dist, vec3 dir) {
  float t = uDTime, asp = uRes.x / uRes.y;
  vec2 q = uv - 0.5;
  float er = length(q * vec2(asp, 1.0)) / length(vec2(asp, 1.0) * 0.5);   // 0 in the middle, 1 in the corners
  float edge = smoothstep(0.2, 0.95, er);
  // the wavering (more toward the edges), the breathing, the ripple now and then
  vec2 w = vec2(sin(uv.y * 9.0 + t * 0.8) + 0.5 * sin(uv.y * 23.0 - t * 1.6 + uv.x * 3.0),
                cos(uv.x * 7.0 + t * 0.6) + 0.5 * cos(uv.x * 19.0 + t * 1.25 - uv.y * 4.0));
  vec2 wuv = uv + w * (0.0012 + 0.0065 * edge);
  wuv = 0.5 + (wuv - 0.5) * (1.0 + 0.0055 * sin(t * 0.35));
  if (uRipple.w > 0.0) {
    vec2 rq = (uv - uRipple.xy) * vec2(asp, 1.0);
    float rd = length(rq), front = uRipple.z * 0.45;
    float ring = exp(-pow((rd - front) * 14.0, 2.0)) * uRipple.w * (1.0 - smoothstep(1.0, 2.6, uRipple.z));
    wuv += rq / max(rd, 1e-3) * ring * 0.012 / vec2(asp, 1.0);
  }
  wuv = clamp(wuv, 0.001, 0.999);
  // a chromatic fringe toward the edges
  vec2 ca = q * 0.005 * edge;
  vec3 sharp = vec3(textureLod(tDiffuse, wuv + ca, 0.0).r, textureLod(tDiffuse, wuv, 0.0).g, textureLod(tDiffuse, wuv - ca, 0.0).b);
  vec3 blur = textureLod(tBlur, wuv, 0.0).rgb;
  // the soft focus: blurred more toward the edges, the glow screened over all of it
  vec3 col = mix(sharp, blur, 0.16 + 0.6 * edge * edge);
  // double vision: a faint second picture (soft) drifting slowly round the first
  vec2 go = vec2(sin(t * 0.23), cos(t * 0.17)) * (0.004 + 0.003 * sin(t * 0.11));
  col = mix(col, textureLod(tBlur, clamp(wuv + go, 0.001, 0.999), 0.0).rgb, 0.16);
  // the glow (screened): only from what is bright (the sky, the sun on a wall, the lights) - a bloom, not a lift of
  // everything (the dream world under it is already light and clear: measured, keep its colours)
  vec3 gl = max(blur - 0.7, 0.0) * 1.5;
  col = 1.0 - (1.0 - col) * (1.0 - clamp(gl, 0.0, 1.0) * 0.45);
  // the light of the dream: a honey-yellow cast - the blue held back, the shadows warmed - the colours kept (the sky
  // takes a little less of it: a golden land under a soft vault)
  float l = dot(col, LW), tk = dist >= FAR * 0.5 ? 0.6 : 1.0;
  vec3 tc = mix(vec3(l), col, 0.92);
  tc = tc * mix(vec3(1.03, 1.0, 0.84), vec3(0.94, 0.9, 1.08), uNight) + mix(vec3(0.035, 0.028, 0.0), vec3(0.03, 0.02, 0.06), uNight) * (1.0 - l);
  col = mix(col, tc, tk);
  // the hues drift, slowly, differently across the picture
  col = max(hueTurn(col, 0.1 * sin(t * 0.19 + uv.x * 2.3 + uv.y * 1.4) + 0.05 * sin(t * 0.53 - uv.y * 3.0)), 0.0);
  // the wave of colour: a broad band crossing the picture in ~4.5 s, turning the hues and deepening them as it passes
  if (uWave.w > 0.0) {
    float pos = dot((uv - 0.5) * vec2(asp, 1.0), uWave.xy), front = -1.15 + uWave.z * 0.5;
    float band = exp(-pow((pos - front) * 3.0, 2.0)) * smoothstep(0.0, 0.6, uWave.z) * (1.0 - smoothstep(3.8, 4.8, uWave.z));
    col = max(hueTurn(col, band * 1.4), 0.0);
    float lw = dot(col, LW);
    col = max(mix(vec3(lw), col, 1.0 + band * 0.5), 0.0);
  }
  // the haze: a pastel-gold veil with the distance (the sky only toward its horizon)
  float fog = dist >= FAR * 0.5 ? (1.0 - smoothstep(0.0, 0.3, dir.y)) * 0.25 : (1.0 - exp(-pow(dist / 900.0, 1.25))) * 0.35;
  col = mix(col, mix(HAZE, HAZE_NIGHT, uNight) * uLight, fog);
  // the afterimage: what was bright lingers a moment, a little drawn toward the middle (the trails of a dream)
  if (uHasHist > 0.5) {
    vec3 h = textureLod(tHist, 0.5 + (uv - 0.5) * 0.992, 0.0).rgb;
    col = mix(col, max(col, h * 0.96), 0.42);
  }
  // glints: a few soft four-pointed twinkles (one cell in ~70 of 44 px), each fading in and out over two seconds
  float sz = 44.0 * max(1.0, uRes.y / 720.0);
  vec2 gc = uv * uRes / sz, gi = floor(gc);
  float ph = t * 0.5 + hash12(gi * 1.7 + 5.3), gh = hash12(gi + floor(ph) * 17.0);
  if (gh > 0.986) {
    vec2 g = (fract(gc) - 0.5 - (vec2(hash12(gi + 3.1 + floor(ph)), hash12(gi + 7.7 + floor(ph))) - 0.5) * 0.5) * 44.0;
    float life = sin(fract(ph) * 3.14159), k = 1.0 / (0.35 + life);
    float star = exp(-dot(g, g) * 0.35 * k) + 0.55 * (exp(-abs(g.x) * 0.45 * k - g.y * g.y * 1.4) + exp(-abs(g.y) * 0.45 * k - g.x * g.x * 1.4));
    col += mix(vec3(1.0, 0.92, 0.66), vec3(0.85, 0.8, 1.0), uNight) * star * life * life * (0.35 + 0.45 * l);
  }
  // a slow light leak drifting across; the edges fall off into a golden glow (not black)
  vec2 lp = vec2(0.5 + 0.7 * sin(t * 0.045), 0.3 + 0.25 * sin(t * 0.07 + 1.0));
  float leak = exp(-dot((uv - lp) * vec2(asp, 1.0), (uv - lp) * vec2(asp, 1.0)) * 3.0);
  col += vec3(1.0, 0.82, 0.42) * leak * 0.07 * (1.0 - uNight * 0.6);
  float ev = smoothstep(0.38, 1.1, er);
  col *= mix(vec3(1.0), mix(vec3(0.97, 0.9, 0.7), vec3(0.5, 0.4, 0.66), uNight), ev * 0.5);
  col = 1.0 - (1.0 - clamp(col, 0.0, 1.0)) * (1.0 - mix(vec3(1.0, 0.84, 0.45), vec3(0.36, 0.28, 0.6), uNight) * ev * ev * 0.15);
  return col;
}

// the dream portal's rim, from either world (e: its circle's coordinates, r = |e|): gold and rose light inside the rim,
// a bright line on it, a fainter halo out over the ring
vec3 rimGlow(vec2 e, float r) {
  float a = atan(e.y, e.x), t = uDTime;
  float fil = 0.5 + 0.5 * sin(a * 12.0 + r * 30.0 - t * 1.4 + sin(a * 3.0 + t * 0.8));
  vec3 hue = mix(vec3(1.0, 0.8, 0.42), vec3(1.0, 0.66, 0.86), 0.5 + 0.5 * sin(a * 2.0 + t * 0.55));
  float inner = r < 1.0 ? pow(smoothstep(0.76, 1.0, r), 1.5) * (0.3 + 0.5 * fil) : 0.0;
  float halo = r >= 1.0 ? (1.0 - smoothstep(1.0, 1.08, r)) * 0.55 + exp(-(r - 1.0) * 16.0) * 0.18 : 0.0;
  float line = exp(-abs(r - 0.99) * 50.0);
  return hue * (inner + halo) + vec3(1.0, 0.97, 0.9) * line * 0.85;
}

void main() {
  vec3 dir = rayDir(vUv);
  // (from this world a ray that does not even come near the opening keeps its pixel: one fetch)
  vec3 c0 = dvCross(uCamPos, dir, FAR);
  if (uDWorld < 0.5 && (c0.z < 0.5 || dot(c0.xy, c0.xy) > 1.5)) { gl_FragColor = textureLod(tDiffuse, vUv, 0.0); return; }
  if (uDWorld > 0.5 && uDWorld < 1.5) { gl_FragColor = textureLod(tDiffuse, vUv, 0.0); return; }
  float dist = rayDist(vUv, depthAt(vUv));
  float dream = dwDream(uCamPos, dir, dist);
  vec3 cr = dvCross(uCamPos, dir, dist + RIM_DEPTH);
  float r = length(cr.xy);
  bool rim = cr.z > 0.5 && r > 0.76 && r < 1.25;
  // the swirl: near the rim the picture read from a point turned round the opening's middle (in its plane)
  vec2 suv = vUv;
  if (rim && r < 1.06) {
    float w = smoothstep(0.76, 1.0, r) * (1.0 - smoothstep(1.0, 1.06, r));
    float a = atan(cr.y, cr.x), t = uDTime;
    float th = w * (0.16 * sin(a * 3.0 - t * 1.4) + 0.06 * sin(a * 6.0 + t * 1.1 + r * 8.0));
    vec2 e2 = mat2(cos(th), sin(th), -sin(th), cos(th)) * cr.xy * (1.0 + w * 0.035 * sin(a * 9.0 - t * 2.4));
    vec3 X = uVPortalC - uCamPos + uVPortalU * (e2.x * uVPortalR.x) + uVPortalV * (e2.y * uVPortalR.y);
    vec4 cp = uProjRot * vec4(X, 1.0);
    if (cp.w > 1e-4) suv = clamp(cp.xy / cp.w * 0.5 + 0.5, 0.0, 1.0);
  }
  vec3 col = vec3(0.0);
  float alpha = 1.0;
  if (dream < 1.0) { vec4 b = textureLod(tDiffuse, suv, 0.0); col = b.rgb; alpha = b.a; }
  if (dream > 0.0) col = mix(col, dreamLook(suv, dist, dir), dream);
  if (rim) col = 1.0 - (1.0 - clamp(col, 0.0, 1.0)) * (1.0 - clamp(rimGlow(cr.xy, r), 0.0, 1.0));
  gl_FragColor = vec4(col, alpha);
}`;

const _rot = new THREE.Matrix4();
const rt = (w, h, linear = true) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, minFilter: linear ? THREE.LinearFilter : THREE.NearestFilter, magFilter: linear ? THREE.LinearFilter : THREE.NearestFilter, depthBuffer: false });

export class DreamPass extends Pass {
  // camera: the scene's camera; tap: the scene pass's depth (post.js DepthTap) or null
  constructor(camera, tap = null) {
    super();
    this.camera = camera;
    this.tap = tap || null;
    this.needsSwap = true;
    this.night = 0;
    this.depth = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.rtA = rt(1, 1); this.rtB = rt(1, 1); this.rtH = rt(1, 1); this.histOk = false;
    const sm = (frag, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false });
    this.copyMat = sm(DEPTH_COPY, { tDepth: { value: null } });
    this.downMat = sm(DOWN, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.blurMat = sm(BLUR, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
    this.histMat = sm(COPY, { tSrc: { value: null } });
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        ...DW.uniforms,
        tDiffuse: { value: null }, tBlur: { value: this.rtA.texture }, tHist: { value: this.rtH.texture }, tDepth: { value: this.depth.texture },
        uHasDepth: { value: 0 }, uHasHist: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
        uInvProj: { value: new THREE.Matrix4() }, uCamRot: { value: new THREE.Matrix3() }, uProjRot: { value: new THREE.Matrix4() },
        uCamPos: { value: new THREE.Vector3() }, uLight: { value: 1 }, uNight: { value: 0 }, uRipple: { value: new THREE.Vector4(0.5, 0.5, 0, 0) },
        uWave: { value: new THREE.Vector4(1, 0, 0, 0) },
      },
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
    this.fresh = false;
    this.hook = (renderer, rb) => this.keepDepth(renderer, rb);
    this.ripT = 12 + Math.random() * 10; this.rip = null;
    this.waveT = 20 + Math.random() * 15; this.wave = null;
    this.enabled = false;
  }
  get enabled() { return this._on === true; }
  set enabled(on) {
    this._on = !!on;
    if (!this.hook) return;
    if (this._on) this.tap?.hooks.add(this.hook);
    else { this.tap?.hooks.delete(this.hook); this.fresh = false; this.histOk = false; }
  }
  setActive(on) { this.enabled = on; }
  keepDepth(renderer, rb) {
    if (!rb.depthTexture) return;
    if (this.depth.width !== rb.width || this.depth.height !== rb.height) this.depth.setSize(rb.width, rb.height);
    this.copyMat.uniforms.tDepth.value = rb.depthTexture;
    this._draw(renderer, this.copyMat, this.depth);
    this.fresh = true;
  }
  _draw(renderer, mat, target) {
    const prev = renderer.getRenderTarget();
    this.quad.material = mat;
    renderer.setRenderTarget(target);
    this.quad.render(renderer);
    renderer.setRenderTarget(prev);
    this.quad.material = this.material;
  }
  setSize(w, h) {
    this.depth.setSize(w, h);
    const qw = Math.max(1, Math.round(w / 4)), qh = Math.max(1, Math.round(h / 4));
    this.rtA.setSize(qw, qh); this.rtB.setSize(qw, qh);
    this.rtH.setSize(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
    this.histOk = false;
  }
  render(renderer, writeBuffer, readBuffer, deltaTime) {
    const u = this.material.uniforms, cam = this.camera, w = readBuffer.width, h = readBuffer.height;
    if (this.rtA.width !== Math.max(1, Math.round(w / 4)) || this.rtH.width !== Math.max(1, Math.round(w / 2))) this.setSize(w, h);
    // the blur: down to a quarter, then across and up (its radius ~ the same share of the picture at any size)
    this.downMat.uniforms.tSrc.value = readBuffer.texture; this.downMat.uniforms.uTexel.value.set(1 / w, 1 / h);
    this._draw(renderer, this.downMat, this.rtA);
    const qw = this.rtA.width, qh = this.rtA.height, s = Math.max(1, h / 720);
    this.blurMat.uniforms.tSrc.value = this.rtA.texture; this.blurMat.uniforms.uDir.value.set(1.6 * s / qw, 0);
    this._draw(renderer, this.blurMat, this.rtB);
    this.blurMat.uniforms.tSrc.value = this.rtB.texture; this.blurMat.uniforms.uDir.value.set(0, 1.6 * s / qh);
    this._draw(renderer, this.blurMat, this.rtA);
    // a ripple across the picture now and then (in the dream world)
    const dt = Math.min(0.1, deltaTime || 1 / 60);
    if (DW.world === 2) {
      if (this.rip) { this.rip.age += dt; if (this.rip.age > 3) this.rip = null; }
      else if ((this.ripT -= dt) <= 0) { this.ripT = 14 + Math.random() * 16; this.rip = { x: 0.25 + Math.random() * 0.5, y: 0.3 + Math.random() * 0.4, age: 0 }; }
      if (this.wave) { this.wave.age += dt; if (this.wave.age > 4.8) this.wave = null; }
      else if ((this.waveT -= dt) <= 0) { this.waveT = 22 + Math.random() * 22; const a = Math.random() * Math.PI * 2; this.wave = { c: Math.cos(a), s: Math.sin(a), age: 0 }; }
    } else { this.rip = null; this.wave = null; }
    u.uRipple.value.set(this.rip?.x ?? 0.5, this.rip?.y ?? 0.5, this.rip?.age ?? 0, this.rip ? 1 : 0);
    u.uWave.value.set(this.wave?.c ?? 1, this.wave?.s ?? 0, this.wave?.age ?? 0, this.wave ? 1 : 0);
    u.tDiffuse.value = readBuffer.texture;
    u.uHasDepth.value = this.fresh && this.depth.width === w && this.depth.height === h ? 1 : 0;
    u.uHasHist.value = this.histOk && DW.world === 2 ? 1 : 0;
    u.uRes.value.set(w, h);
    u.uInvProj.value.copy(cam.projectionMatrixInverse);
    u.uCamRot.value.setFromMatrix4(cam.matrixWorld);
    u.uProjRot.value.multiplyMatrices(cam.projectionMatrix, _rot.extractRotation(cam.matrixWorld).transpose());
    u.uCamPos.value.setFromMatrixPosition(cam.matrixWorld);
    u.uLight.value = THREE.MathUtils.clamp(0.92 / Math.max(renderer.toneMappingExposure, 1e-3), 0.25, 1);
    u.uNight.value = this.night;
    this.quad.material = this.material;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
    // the afterimage: this frame kept (half size) for the next
    if (!this.renderToScreen && DW.world === 2) { this.histMat.uniforms.tSrc.value = writeBuffer.texture; this._draw(renderer, this.histMat, this.rtH); this.histOk = true; }
    else this.histOk = false;
    this.fresh = false;
  }
  dispose() {
    this.tap?.hooks.delete(this.hook);
    for (const r of [this.depth, this.rtA, this.rtB, this.rtH]) r.dispose();
    for (const m of [this.material, this.copyMat, this.downMat, this.blurMat, this.histMat]) m.dispose();
    this.quad.dispose();
  }
}
