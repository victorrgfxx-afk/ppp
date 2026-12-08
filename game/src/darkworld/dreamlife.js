import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DW, DW_MASK_GLSL, dvOnly } from './state.js';

// (V135) The dream world's creatures (dream-only: dvOnly on the lit ones, the mask in the others' own shaders):
//  - sky whales: great whales and a calf swimming slow loops high over the valley - pearl bellies, blue-violet backs,
//    long white flippers (a humpback's), glowing spots along their flanks, brighter at night;
//  - jellyfish of light drifting up through the air round the eye, their bells pulsing, their tentacles trailing;
//  - koi swimming through the air in schools over the roofs - kohaku, showa, ogon, tancho - their veil fins flowing;
//  - glowing butterflies over the grass round the eye;
//  - spirit stags of light with crystal antlers, grazing on the open ground near the eye; come too close and they
//    run, dissolving into the air (and come back elsewhere).
// No assets: every body is built here from lathes, extruded shapes, tubes and planes; its motion is in its shader
// (the swim, the pulse, the flap, the gait) from a few numbers an instance; the paths are here.
// What comes and goes near the eye (the koi, the butterflies, the stags) dissolves in and out (a dither by the
// instance's fade: opaque, no sorting) instead of popping.

const TAU = Math.PI * 2;
const N_JELLY = { 'Scăzută': 18, 'Medie': 30, 'Înaltă': 42, 'Ultra': 54 };
const N_FLY = { 'Scăzută': 36, 'Medie': 60, 'Înaltă': 90, 'Ultra': 120 };
const N_HERD = { 'Scăzută': 1, 'Medie': 1, 'Înaltă': 2, 'Ultra': 2 };
const N_WHALE = { 'Scăzută': 4, 'Medie': 5, 'Înaltă': 6, 'Ultra': 6 };
const KOI_CELL = 70, KOI_W = 3, KOI_FADE = [108, 136], KOI_MAX = 110;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _r = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const h2 = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

const NOISE = /* glsl */`
float dlHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dlNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dlHash(i), dlHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(dlHash(i + vec3(0.0, 1.0, 0.0)), dlHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(dlHash(i + vec3(0.0, 0.0, 1.0)), dlHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(dlHash(i + vec3(0.0, 1.0, 1.0)), dlHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}`;
// the instance's fade as a dither (interleaved gradient noise): 1 shown .. 0 gone
const DITHER = /* glsl */`if (vF.w < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > vF.w) discard;`;
// the dream-only test for the module's own shaders (vW: the fragment's world position)
const MASK = /* glsl */`{ vec3 mv = vW - cameraPosition; float md = length(mv); if (dwDream(cameraPosition, mv / max(md, 1e-4), md) < 0.5) discard; }`;

// a lit creature: MeshStandardMaterial + its motion (vertex: on `transformed`, from position, aPart, aF, uT), its
// colours (on diffuseColor), its glow (on totalEmissiveRadiance); aF.w its fade; dream-only
function litCreature(name, opts, { vertex = '', early = '', color = '', emissive = '' }) {
  const m = new THREE.MeshStandardMaterial(opts);
  const U = { uT: { value: 0 }, uNt: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
uniform float uT; uniform float uNt;
attribute vec4 aF; attribute float aPart;
varying vec3 vLp; varying vec4 vF; varying float vPart; varying vec2 vFu;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vLp = position; vF = aF; vPart = aPart; vFu = uv;
${vertex}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uT; uniform float uNt;
varying vec3 vLp; varying vec4 vF; varying float vPart; varying vec2 vFu;
${NOISE}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  ${DITHER}
${early}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${color}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
${emissive}`);
  };
  m.customProgramCacheKey = () => 'dl-' + name;
  m.U = U;
  return dvOnly(m);
}
// tag a geometry's vertices with a part (and make it non-indexed, to merge)
function part(g, k, extra = {}) {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count;
  g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1));
  for (const [name, f] of Object.entries(extra)) {
    const a = new Float32Array(n), P = g.attributes.position;
    for (let i = 0; i < n; i++) a[i] = typeof f === 'function' ? f(P.getX(i), P.getY(i), P.getZ(i)) : f;
    g.setAttribute(name, new THREE.BufferAttribute(a, 1));
  }
  return g;
}
function lathe(profile, n, seg) {
  const pts = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(n).map(p => new THREE.Vector2(Math.max(0, p.x), p.y));
  pts[0].x = 0; pts[pts.length - 1].x = 0;
  const g = new THREE.LatheGeometry(pts, seg);
  g.rotateZ(-Math.PI / 2);            // its axis along x, the profile's top (the head) toward +x
  return g;
}
// a thin flat shape lying along the basis (u: its x, v: its y), its thickness along u x v, its origin at o
function blade(shape, depth, u, v, o, segs = 8) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: segs });
  g.translate(0, 0, -depth / 2);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(u, v, new THREE.Vector3().crossVectors(u, v)));
  g.translate(o.x, o.y, o.z);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// The sky whales (unit length along x, the head at +x)
function whaleGeo() {
  const body = lathe([[0, -0.475], [0.013, -0.468], [0.022, -0.43], [0.036, -0.38], [0.055, -0.31], [0.077, -0.22], [0.098, -0.12],
    [0.113, -0.02], [0.127, 0.1], [0.131, 0.22], [0.123, 0.32], [0.101, 0.4], [0.07, 0.452], [0.038, 0.483], [0.014, 0.497], [0, 0.5]], 60, 30);
  body.scale(1, 0.86, 1.04);
  const fl = new THREE.Shape();
  fl.moveTo(0.012, 0);
  fl.bezierCurveTo(-0.02, 0.04, -0.06, 0.12, -0.105, 0.175);
  fl.quadraticCurveTo(-0.122, 0.165, -0.112, 0.12);
  fl.bezierCurveTo(-0.104, 0.07, -0.09, 0.025, -0.1, 0.0);
  fl.bezierCurveTo(-0.09, -0.025, -0.104, -0.07, -0.112, -0.12);
  fl.quadraticCurveTo(-0.122, -0.165, -0.105, -0.175);
  fl.bezierCurveTo(-0.06, -0.12, -0.02, -0.04, 0.012, 0);
  const flukes = blade(fl, 0.008, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-0.452, 0.004, 0), 10);
  const fin = new THREE.Shape();
  fin.moveTo(0, -0.026);
  fin.bezierCurveTo(0.1, -0.036, 0.22, -0.026, 0.3, 0.004);
  fin.bezierCurveTo(0.22, 0.016, 0.1, 0.034, 0, 0.026);
  fin.lineTo(0, -0.026);
  const flipper = (sd) => {
    const u = new THREE.Vector3(-0.32, -0.42, 0.85 * sd).normalize();
    const v = new THREE.Vector3(1, 0, 0).sub(u.clone().multiplyScalar(u.x)).normalize();
    return blade(fin, 0.012, u, v, new THREE.Vector3(0.26, -0.045, 0.095 * sd), 8);
  };
  const df = new THREE.Shape();
  df.moveTo(0.03, 0); df.quadraticCurveTo(-0.01, 0.012, -0.03, 0.03); df.quadraticCurveTo(-0.035, 0.012, -0.07, 0); df.lineTo(0.03, 0);
  const dorsal = blade(df, 0.008, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.14, 0.068, 0), 6);
  return mergeGeometries([part(body, 0), part(flukes, 1), part(flipper(1), 2), part(flipper(-1), 3), part(dorsal, 4)]);
}
const WHALE = {
  vertex: /* glsl */`
  {
    float ph = uT * 0.8 + aF.x * 6.2831;
    // the flippers: a slow beat round the body's axis, from their roots
    if (aPart > 1.5 && aPart < 3.5) {
      float sd = aPart < 2.5 ? 1.0 : -1.0;
      vec3 root = vec3(0.26, -0.045, 0.095 * sd);
      vec3 r = transformed - root;
      float a = (0.12 + 0.2 * sin(uT * 0.55 + aF.x * 6.2831)) * sd;
      r.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * r.yz;
      transformed = root + r;
    }
    // the swim: a slow wave down the body, up and down (a whale's tail beats vertically), growing to the flukes
    float tw = smoothstep(0.15, -0.5, position.x);
    transformed.y += (0.01 + 0.05 * tw * tw) * sin(position.x * 5.5 + ph) - 0.01 * sin(ph + 2.0) * (1.0 - tw);
  }`,
  color: /* glsl */`
  {
    float up = vLp.y / max(length(vLp.yz), 1e-4);          // -1 the belly .. 1 the back
    vec3 back = mix(vec3(0.3, 0.36, 0.8), vec3(0.58, 0.42, 0.86), vF.y);
    vec3 belly = vec3(0.98, 0.95, 0.92);
    float n = dlNoise(vLp * vec3(30.0, 60.0, 60.0));
    vec3 c = mix(belly, back, smoothstep(-0.35, 0.15, up + (n - 0.5) * 0.35));
    // the throat's pleats, from the chin back to the navel
    float pleat = smoothstep(-0.3, -0.6, up) * smoothstep(0.0, 0.18, vLp.x) * smoothstep(0.5, 0.4, vLp.x);
    c *= 1.0 - 0.2 * pleat * smoothstep(0.3, 0.9, 0.5 + 0.5 * sin(vLp.z * 260.0));
    // pale scars and spots on the back
    c = mix(c, vec3(0.92, 0.9, 0.96), step(0.84, dlNoise(vLp * 90.0)) * smoothstep(0.0, 0.5, up) * 0.6);
    // the flippers white (a humpback's), the flukes white below, the dorsal the back's colour
    if (vPart > 1.5 && vPart < 3.5) c = mix(vec3(0.97, 0.96, 0.95), back, 0.3 * smoothstep(0.55, 0.9, n));
    if (vPart > 0.5 && vPart < 1.5) c = vLp.y < 0.004 ? mix(belly, back, step(0.62, n)) : back;
    if (vPart > 3.5) c = back;
    // the eye, the mouth's line
    float eye = 1.0 - smoothstep(0.004, 0.0065, length(vec2(vLp.x - 0.395, vLp.y + 0.012)));
    c = mix(c, vec3(0.03, 0.03, 0.06), eye * step(0.05, abs(vLp.z)) * step(vPart, 0.5));
    float my = -0.01 - 0.03 * smoothstep(0.48, 0.36, vLp.x);
    c *= 1.0 - 0.55 * (1.0 - smoothstep(0.002, 0.005, abs(vLp.y - my))) * smoothstep(0.34, 0.38, vLp.x) * step(0.02, abs(vLp.z)) * step(vPart, 0.5);
    diffuseColor.rgb = c;
  }`,
  emissive: /* glsl */`
  {
    float up = vLp.y / max(length(vLp.yz), 1e-4);
    // glowing spots along the flanks, pulsing slowly; brighter by night
    vec3 q = vec3(vLp.x * 26.0, vLp.y * 34.0, vLp.z * 34.0);
    vec3 i = floor(q), f = fract(q) - 0.5;
    float h = dlHash(i + 7.0);
    float spot = (1.0 - smoothstep(0.12, 0.3, length(f))) * step(0.68, h) * smoothstep(-0.3, 0.1, up) * (1.0 - smoothstep(0.55, 0.85, up)) * step(vPart, 0.5);
    float pulse = 0.55 + 0.45 * sin(uT * 1.3 + h * 40.0 + vLp.x * 8.0);
    totalEmissiveRadiance += mix(vec3(0.35, 1.0, 0.95), vec3(1.0, 0.55, 0.95), fract(h * 7.3)) * spot * pulse * mix(1.2, 3.5, uNt);
    // the belly's pearl a little self-lit (it is seen from below, in its own shade); a rim of light round the silhouette
    totalEmissiveRadiance += vec3(1.0, 0.95, 0.9) * smoothstep(0.1, -0.6, up) * mix(0.22, 0.12, uNt) * step(vPart, 0.5);
    float fr = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
    totalEmissiveRadiance += mix(vec3(1.0, 0.86, 0.6), vec3(0.55, 0.65, 1.0), uNt) * fr * mix(0.35, 0.9, uNt);
  }`,
};

class Whales {
  constructor(root, groundAt, n, seed = 11) {
    const R = rng(seed);
    this.geo = whaleGeo();
    this.n = n + 1;                                     // (and a calf)
    this.aF = new Float32Array(this.n * 4);
    this.geo.setAttribute('aF', new THREE.InstancedBufferAttribute(this.aF, 4));
    this.mat = litCreature('whale', { color: 0xffffff, roughness: 0.5, metalness: 0.04 }, WHALE);
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, this.n);
    this.mesh.frustumCulled = false; this.mesh.userData.noAO = true;
    root.add(this.mesh);
    // the loops over the valley: [centre x, z, radius]; each one high over the highest ground under it
    // (the first over the river by the dream portal: the first thing one sees beyond it)
    const LOOPS = [[30, 230, 190], [520, -260, 280], [-560, 160, 330], [260, 560, 260], [-260, -620, 300], [860, 320, 280]];
    this.list = [];
    for (let i = 0; i < n; i++) {
      const [cx, cz, Rl] = LOOPS[i % LOOPS.length];
      let g = groundAt(cx, cz);
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; g = Math.max(g, groundAt(cx + Math.cos(a) * Rl, cz + Math.sin(a) * Rl)); }
      if (!Number.isFinite(g)) g = 0;
      const L = 30 + 12 * R();
      this.list.push({ cx, cz, R: Rl, dir: i % 2 ? -1 : 1, v: 6 + 2.5 * R(), th: R() * TAU, H: g + 48 + 30 * R(), L, hue: R(), ph: R(), p: new THREE.Vector3(), f: new THREE.Vector3(1, 0, 0) });
      this.aF.set([R(), this.list[i].hue, 0, 1], i * 4);
    }
    this.aF.set([R(), 0.5, 0, 1], n * 4);
    this.calf = { p: new THREE.Vector3(), L: 11 };
  }
  _at(w, t, out) {
    const th = w.th + w.dir * w.v / w.R * t;
    const r = w.R + 18 * Math.sin(t * 0.021 + w.ph * 9);
    return out.set(w.cx + r * Math.cos(th), w.H + 9 * Math.sin(t * 0.05 + w.ph * 13), w.cz + r * Math.sin(th));
  }
  update(t) {
    const list = this.list;
    for (let i = 0; i <= list.length; i++) {
      const calf = i === list.length;
      const w = calf ? list[0] : list[i];
      this._at(w, t, _a); this._at(w, t + 1, _b);
      _f.subVectors(_b, _a).normalize();
      _r.crossVectors(_f, _u.set(0, 1, 0)).normalize();
      let L = w.L;
      if (calf) {
        // the calf: close by its mother's flank, a little below, keeping her pace
        _a.addScaledVector(_r, 0.55 * w.L * w.dir).addScaledVector(_f, -0.1 * w.L); _a.y -= 0.15 * w.L;
        L = this.calf.L; this.calf.p.copy(_a);
      } else { w.p.copy(_a); w.f.copy(_f); }
      // banked into the turn a little
      const bank = 0.07 * w.dir;
      _u.set(0, 1, 0).applyAxisAngle(_f, bank);
      _u.sub(_p.copy(_f).multiplyScalar(_f.dot(_u))).normalize();
      _r.crossVectors(_f, _u);
      _m.makeBasis(_f, _u, _r).scale(_s.set(L, L, L)).setPosition(_a);
      this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The jellyfish of light (bell radius 1, its rim at y 0)
function jellyGeo() {
  const G = [];
  const bell = new THREE.SphereGeometry(1, 30, 10, 0, TAU, 0, Math.PI * 0.5);
  bell.scale(1, 0.75, 1);
  G.push(part(bell, 0, { aT: 0 }));
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * TAU, len = 2.4 + 1.3 * ((k * 7) % 5) / 5;
    const g = new THREE.CylinderGeometry(0.022, 0.008, len, 4, 18, true);
    g.translate(Math.cos(a) * 0.86, -len / 2, Math.sin(a) * 0.86);
    G.push(part(g, 1, { aT: (x, y) => Math.min(1, Math.max(0, -y / len)) }));
  }
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * TAU + 0.4, len = 1.8;
    const g = new THREE.CylinderGeometry(0.075, 0.03, len, 5, 14, true);
    g.translate(Math.cos(a) * 0.16, -len / 2, Math.sin(a) * 0.16);
    G.push(part(g, 2, { aT: (x, y) => Math.min(1, Math.max(0, -y / len)) }));
  }
  const m = mergeGeometries(G.map(g => { g.deleteAttribute('uv'); return g; }));
  const geo = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'aPart', 'aT']) geo.setAttribute(k, m.attributes[k]);
  return geo;
}
const JELLY_VERT = /* glsl */`
attribute float aPart; attribute float aT; attribute vec4 aJ; attribute vec4 aJ2;
uniform float uT; uniform vec3 uCam; uniform float uBaseY;
varying vec3 vW; varying vec3 vN; varying vec3 vLp; varying float vPart; varying float vTT; varying float vFade; varying float vHue; varying float vPulse;
void main() {
  const float T = 170.0, H = 46.0;
  float ph = aJ.w * 6.2831, t = uT;
  float beat = t * (1.1 + 0.5 * aJ2.w) + ph;
  float pulse = 0.5 + 0.5 * sin(beat);                       // 1 open .. 0 drawn in
  vec3 p = position;
  if (aPart < 0.5) {
    float rim = 1.0 - smoothstep(0.0, 0.42, p.y);
    float k = mix(0.8, 1.04, pulse) * (1.0 + rim * 0.05 * sin(atan(p.z, p.x) * 16.0));
    p.xz *= mix(1.0, k, 0.35 + 0.65 * rim);
    p.y *= mix(1.14, 0.96, pulse);
  } else {
    float s = aT * aT;
    p.xz *= mix(mix(0.8, 1.04, pulse), 1.0, aT);
    p.x += sin(aT * 7.0 - t * 1.7 + ph + position.z * 4.0) * 0.32 * s;
    p.z += cos(aT * 6.0 - t * 1.4 + ph + position.x * 4.0) * 0.32 * s;
    p.y += 0.25 * s * (1.0 - pulse);
  }
  vLp = position; vPart = aPart; vTT = aT; vHue = aJ2.y; vPulse = pulse; vN = normal;
  vec2 b = (aJ.xy - 0.5) * T + vec2(sin(t * 0.031 + ph), cos(t * 0.027 + ph * 1.3)) * 8.0;
  vec2 xz = uCam.xz + mod(b - uCam.xz + T * 0.5, T) - T * 0.5;
  float rise = mod(aJ.z * H + t * aJ2.z, H);
  vec3 base = vec3(xz.x, uBaseY + 2.0 + rise + 0.6 * sin(beat - 1.2), xz.y);
  vW = base + p * aJ2.x;
  vFade = (1.0 - smoothstep(T * 0.34, T * 0.48, length(xz - uCam.xz))) * smoothstep(0.0, 5.0, rise) * (1.0 - smoothstep(H - 8.0, H, rise))
        * smoothstep(3.0, 10.0, length(base - uCam)) * smoothstep(1.5, 5.0, length(vW - uCam));
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const JELLY_FRAG = /* glsl */`
uniform float uGlow;
${DW_MASK_GLSL}
varying vec3 vW; varying vec3 vN; varying vec3 vLp; varying float vPart; varying float vTT; varying float vFade; varying float vHue; varying float vPulse;
vec3 jellyHue(float h) { return h < 0.25 ? vec3(1.0, 0.5, 0.85) : h < 0.5 ? vec3(0.45, 0.95, 1.0) : h < 0.75 ? vec3(0.78, 0.6, 1.0) : vec3(1.0, 0.85, 0.45); }
void main() {
  if (vFade < 0.01) discard;
  ${MASK}
  vec3 V = normalize(cameraPosition - vW), hue = jellyHue(vHue);
  float a; vec3 glow;
  if (vPart < 0.5) {
    float fr = 1.0 - abs(dot(normalize(vN), V));
    float ang = atan(vLp.z, vLp.x);
    float canals = pow(0.5 + 0.5 * cos(ang * 8.0), 10.0) * smoothstep(0.08, 0.5, vLp.y);
    float rim = 1.0 - smoothstep(0.0, 0.12, vLp.y);
    float gonad = smoothstep(0.6, 1.0, 0.5 + 0.5 * cos(ang * 4.0)) * (1.0 - smoothstep(0.18, 0.42, length(vLp.xz))) * step(0.4, vLp.y);
    a = 0.14 + 0.5 * fr * fr + 0.35 * rim;
    glow = hue * (0.35 * fr * fr + 1.1 * rim + 0.6 * canals + 0.7 * gonad) + vec3(1.0, 0.95, 1.0) * pow(fr, 5.0) * 0.5;
  } else if (vPart < 1.5) {
    a = (1.0 - vTT) * 0.42;
    glow = hue * (1.0 - vTT * 0.7) * 0.95;
  } else {
    a = (1.0 - vTT) * 0.45;
    glow = mix(hue, vec3(1.0), 0.3) * (1.0 - vTT) * 0.9;
  }
  a = clamp(a * vFade, 0.0, 1.0);
  glow *= vFade * (0.75 + 0.35 * (1.0 - vPulse)) * uGlow;
  gl_FragColor = vec4(hue * 0.5 * a + glow, a);
}`;

class Jellies {
  constructor(root, n, seed = 23) {
    const R = rng(seed);
    const geo = jellyGeo();
    const aJ = new Float32Array(n * 4), aJ2 = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { aJ.set([R(), R(), R(), R()], i * 4); aJ2.set([0.8 + 1.6 * R() * R(), R(), 0.25 + 0.45 * R(), R()], i * 4); }
    geo.setAttribute('aJ', new THREE.InstancedBufferAttribute(aJ, 4));
    geo.setAttribute('aJ2', new THREE.InstancedBufferAttribute(aJ2, 4));
    geo.instanceCount = n;
    this.U = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBaseY: { value: 0 }, uGlow: { value: 1 } };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { ...DW.uniforms, ...this.U }, vertexShader: JELLY_VERT, fragmentShader: JELLY_FRAG,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.userData.noAO = true;
    root.add(this.mesh);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The koi (unit length along x, the head at +x); their fins are planes cut to shape in the shader (their uv)
function koiGeo() {
  const body = lathe([[0, -0.34], [0.02, -0.33], [0.035, -0.28], [0.06, -0.18], [0.085, -0.05], [0.095, 0.08], [0.088, 0.2],
    [0.066, 0.3], [0.04, 0.37], [0.016, 0.4], [0, 0.405]], 40, 18);
  body.scale(1, 1.08, 0.68);
  const tail = new THREE.PlaneGeometry(0.42, 0.44, 14, 4); tail.translate(-0.33 - 0.21, 0, 0);
  const dorsal = new THREE.PlaneGeometry(0.34, 0.1, 8, 2); dorsal.translate(-0.02, 0.135, 0);
  const pec = (sd) => {
    const g = new THREE.PlaneGeometry(0.17, 0.11, 4, 2); g.translate(0.085, 0, 0);
    const u = new THREE.Vector3(-0.45, -0.55, 0.7 * sd).normalize();
    const v = new THREE.Vector3(1, 0, 0).sub(u.clone().multiplyScalar(u.x)).normalize();
    g.applyMatrix4(new THREE.Matrix4().makeBasis(u, v, new THREE.Vector3().crossVectors(u, v)));
    g.translate(0.2, -0.04, 0.045 * sd);
    return g;
  };
  return mergeGeometries([part(body, 0), part(tail, 1), part(dorsal, 2), part(pec(1), 3), part(pec(-1), 3)]);
}
const KOI = {
  vertex: /* glsl */`
  {
    float ph = uT * aF.z + aF.x * 6.2831;
    float bx = position.x;
    if (aPart > 2.5) {
      // the pectorals paddle, from their roots
      float sd = sign(position.z);
      vec3 root = vec3(0.2, -0.04, 0.045 * sd);
      vec3 r = transformed - root;
      float a = 0.3 * sin(ph * 0.5) * sd;
      r.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * r.yz;
      transformed = root + r;
    }
    // the swim: a wave down the body from side to side, growing to the tail; the veil flowing after it
    float tw = clamp((0.28 - bx) / 0.62, 0.0, 1.8);
    transformed.z += (0.012 + 0.07 * tw * tw) * sin(bx * 9.5 + ph);
    if (aPart > 0.5 && aPart < 1.5) transformed.y += 0.02 * tw * sin(bx * 14.0 + ph * 1.3 + position.y * 6.0);
  }`,
  early: /* glsl */`
  if (vPart > 0.5) {
    float s = vPart < 1.5 ? 1.0 - vFu.x : vFu.x, w = vFu.y * 2.0 - 1.0;
    bool inside = true;
    if (vPart < 1.5) inside = abs(w) < mix(0.2, 1.0, smoothstep(0.0, 0.7, s)) && s < 0.97 - 0.32 * pow(1.0 - abs(w), 1.5) - 0.06 * w * w;
    else if (vPart < 2.5) inside = vFu.y < 0.92 * pow(max(sin(3.14159 * vFu.x), 0.0), 0.6) && vFu.x > 0.03;
    else inside = abs(w) < 0.35 + 0.55 * s && s < 0.96 - 0.25 * w * w;
    if (!inside) discard;
  }`,
  color: /* glsl */`
  {
    vec3 c = vec3(0.98, 0.96, 0.92);
    vec3 red = vec3(0.95, 0.22, 0.06), gold = vec3(1.0, 0.7, 0.18), blk = vec3(0.05, 0.045, 0.05);
    float n = dlNoise(vLp * vec3(9.0, 11.0, 11.0) + vF.x * 17.0) * 0.7 + dlNoise(vLp * 22.0 + vF.x * 5.0) * 0.3;
    float v = vF.y;
    if (v < 0.35) c = mix(c, red, smoothstep(0.5, 0.56, n) * step(-0.02, vLp.y));                              // kohaku
    else if (v < 0.55) { c = mix(c, red, smoothstep(0.47, 0.53, n)); c = mix(c, blk, smoothstep(0.6, 0.66, dlNoise(vLp * 14.0 + 3.0 + vF.x * 9.0))); }   // showa
    else if (v < 0.78) c = mix(gold, vec3(1.0, 0.9, 0.62), smoothstep(0.3, 0.7, n));                             // ogon
    else c = mix(c, red, (1.0 - smoothstep(0.035, 0.045, length(vLp.xz - vec2(0.3, 0.0)))) * step(0.03, vLp.y)); // tancho
    c = mix(c, vec3(1.0, 0.97, 0.94), smoothstep(0.0, -0.06, vLp.y) * 0.6);
    // the eyes
    float eye = 1.0 - smoothstep(0.011, 0.015, length(vec2(vLp.x - 0.33, vLp.y - 0.022)));
    c = mix(c, vec3(0.02), eye * step(0.025, abs(vLp.z)) * step(vPart, 0.5));
    // the fins: white veils, their roots the body's colour, rays along them
    if (vPart > 0.5) c = mix(vec3(1.0, 0.98, 0.95), c, 0.3) * (0.86 + 0.14 * sin((vPart < 1.5 ? vFu.y : vFu.x) * 70.0));
    diffuseColor.rgb = c;
  }`,
  emissive: /* glsl */`
  {
    float fr = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5);
    totalEmissiveRadiance += diffuseColor.rgb * (0.24 + 0.3 * uNt) + mix(vec3(1.0, 0.9, 0.7), vec3(0.6, 0.75, 1.0), uNt) * fr * 0.4;
    if (vPart > 0.5) totalEmissiveRadiance += vec3(1.0, 0.95, 0.9) * (0.15 + 0.35 * uNt);
  }`,
};

class Koi {
  constructor(root, groundAt) {
    this.groundAt = groundAt;
    this.geo = koiGeo();
    this.aF = new Float32Array(KOI_MAX * 4);
    this.aFA = new THREE.InstancedBufferAttribute(this.aF, 4); this.aFA.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('aF', this.aFA);
    this.mat = litCreature('koi', { color: 0xffffff, roughness: 0.32, metalness: 0.08, side: THREE.DoubleSide }, KOI);
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, KOI_MAX);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.userData.noAO = true;
    root.add(this.mesh);
    this.cells = new Map();
  }
  // the school of a cell (or null): its loop, its height over the ground under it, its fish
  _school(i, j) {
    const k = i * 100003 + j;
    if (this.cells.has(k)) return this.cells.get(k);
    let s = null;
    if (h2(i * 1.31, j * 2.17) < 0.42) {
      const R = rng((i * 73856093) ^ (j * 19349663));
      const cx = (i + 0.3 + 0.4 * R()) * KOI_CELL, cz = (j + 0.3 + 0.4 * R()) * KOI_CELL, r = 12 + 14 * R();
      let g = this.groundAt(cx, cz);
      for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; g = Math.max(g, this.groundAt(cx + Math.cos(a) * r, cz + Math.sin(a) * r)); }
      const nf = 4 + Math.floor(R() * 4), fish = [];
      const kind = R();
      for (let q = 0; q < nf; q++) fish.push({ dr: (R() - 0.5) * 6, dy: (R() - 0.5) * 3, lag: q * 0.9 + R() * 0.5, ph: R(), L: 1.4 + 1.2 * R(), v: R() < 0.7 ? kind : R(), beat: 4 + 2 * R() });
      s = { cx, cz, r, H: (Number.isFinite(g) ? g : 0) + 7 + 6 * R(), dir: R() < 0.5 ? -1 : 1, v: 2 + 1.4 * R(), th: R() * TAU, ph: R() * 50, fish };
    }
    this.cells.set(k, s);
    return s;
  }
  _at(s, f, t, out) {
    const tt = t - f.lag;
    const th = s.th + s.dir * s.v / s.r * tt;
    const r = s.r + f.dr + 2 * Math.sin(tt * 0.31 + f.ph * 9);
    return out.set(s.cx + r * Math.cos(th), s.H + f.dy + 2 * Math.sin(tt * 0.23 + s.ph) + 0.6 * Math.sin(tt * 0.7 + f.ph * 7), s.cz + r * Math.sin(th));
  }
  update(t, cam) {
    const ci = Math.floor(cam.x / KOI_CELL), cj = Math.floor(cam.z / KOI_CELL);
    let n = 0;
    for (let i = ci - KOI_W; i <= ci + KOI_W; i++) for (let j = cj - KOI_W; j <= cj + KOI_W; j++) {
      const s = this._school(i, j);
      if (!s) continue;
      if (Math.hypot(s.cx - cam.x, s.cz - cam.z) - s.r - 6 > KOI_FADE[1]) continue;
      for (const f of s.fish) {
        if (n >= KOI_MAX) break;
        this._at(s, f, t, _a);
        const d = _a.distanceTo(cam);
        if (d > KOI_FADE[1]) continue;
        this._at(s, f, t + 0.2, _b);
        _f.subVectors(_b, _a).normalize();
        _u.set(0, 1, 0).sub(_p.copy(_f).multiplyScalar(_f.y)).normalize();
        _r.crossVectors(_f, _u);
        _m.makeBasis(_f, _u, _r).scale(_s.set(f.L, f.L, f.L)).setPosition(_a);
        this.mesh.setMatrixAt(n, _m);
        this.aF.set([f.ph, f.v, f.beat, 1 - smooth(KOI_FADE[0], KOI_FADE[1], d)], n * 4);
        n++;
      }
    }
    // (the cells far behind forgotten)
    if (this.cells.size > 400) for (const [k, s] of this.cells) if (!s || Math.hypot(s.cx - cam.x, s.cz - cam.z) > KOI_CELL * (KOI_W + 3)) this.cells.delete(k);
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.aFA.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The butterflies (wings in the xz plane, the body along z, their span 1)
function flyGeo() {
  const wings = new THREE.PlaneGeometry(1, 1, 2, 2); wings.rotateX(-Math.PI / 2);
  const body = new THREE.CylinderGeometry(0.03, 0.018, 0.46, 6); body.rotateX(Math.PI / 2);
  const m = mergeGeometries([part(wings, 0), part(body, 1)]);
  return m;
}
const FLY_VERT = /* glsl */`
attribute vec4 aF; attribute float aPart;
uniform float uT;
varying vec3 vW; varying vec3 vP; varying float vPart; varying vec4 vF;
void main() {
  vec3 p = position;
  vP = position; vPart = aPart; vF = aF;
  if (aPart < 0.5) {
    float fl = pow(0.5 + 0.5 * sin(uT * aF.z + aF.x * 6.2831), 1.4);
    float ang = 0.12 + 1.25 * fl, s = abs(p.x);
    p = vec3(sign(p.x) * s * cos(ang), s * sin(ang), p.z);
  }
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FLY_FRAG = /* glsl */`
uniform float uGlow;
${DW_MASK_GLSL}
varying vec3 vW; varying vec3 vP; varying float vPart; varying vec4 vF;
vec3 flyHue(float h) { return h < 0.2 ? vec3(0.35, 0.72, 1.0) : h < 0.4 ? vec3(1.0, 0.5, 0.78) : h < 0.6 ? vec3(1.0, 0.8, 0.3) : h < 0.8 ? vec3(0.76, 0.55, 1.0) : vec3(0.45, 1.0, 0.75); }
void main() {
  ${DITHER}
  ${MASK}
  vec3 c;
  if (vPart < 0.5) {
    float s = abs(vP.x) / 0.5, f = vP.z / 0.5;      // s: 0 at the body .. 1 at the wing's tip; f: -1 behind .. 1 ahead
    float d1 = length(vec2(s - 0.5, f - 0.28) / vec2(0.52, 0.44));
    float d2 = length(vec2(s - 0.36, f + 0.36) / vec2(0.4, 0.36));
    float d = min(d1, d2);
    if (d > 1.0 || s < 0.04) discard;
    vec3 h = flyHue(vF.y);
    c = mix(h * 1.5, vec3(1.0, 0.98, 0.95) * 1.7, (1.0 - smoothstep(0.0, 0.65, d)) * 0.45);
    float edge = smoothstep(0.78, 0.9, d);
    c = mix(c, vec3(0.14, 0.07, 0.22), edge * 0.85);
    c += vec3(1.0) * (1.0 - smoothstep(0.0, 0.05, abs(d - 0.92))) * step(0.5, fract(atan(f, s) * 5.0)) * 0.8;   // white dots on the margin
    float eye = 1.0 - smoothstep(0.09, 0.13, length(vec2(s - 0.42, f + 0.42)));
    c = mix(c, vec3(1.0, 0.92, 0.45) * 2.4, eye);
    float vein = (1.0 - smoothstep(0.0, 0.06, abs(fract(atan(f + 0.05, s) * 2.2) - 0.5))) * (1.0 - edge);
    c += h * vein * 0.6;
    c *= uGlow;
  } else c = vec3(0.12, 0.08, 0.16);
  gl_FragColor = vec4(c, 1.0);
}`;

class Butterflies {
  constructor(root, n, groundAt, land, seed = 31) {
    this.R = rng(seed); this.groundAt = groundAt; this.land = land; this.n = n;
    this.geo = flyGeo();
    this.aF = new Float32Array(n * 4);
    this.aFA = new THREE.InstancedBufferAttribute(this.aF, 4); this.aFA.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('aF', this.aFA);
    this.U = { uT: { value: 0 }, uGlow: { value: 1 } };
    this.mesh = new THREE.InstancedMesh(this.geo, new THREE.ShaderMaterial({ uniforms: { ...DW.uniforms, ...this.U }, vertexShader: FLY_VERT, fragmentShader: FLY_FRAG, side: THREE.DoubleSide }), n);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.userData.noAO = true;
    root.add(this.mesh);
    this.list = [];
    for (let i = 0; i < n; i++) this.list.push({ ax: 0, az: 0, g: 0, age: -1, ph: this.R(), hue: this.R(), r: 1 + 3 * this.R(), h: 0.5 + 2 * this.R(), w: 0.5 + 0.6 * this.R(), sz: 0.3 + 0.25 * this.R(), beat: 9 + 6 * this.R() });
  }
  _anchor(b, cam, fresh) {
    for (let k = 0; k < 6; k++) {
      const a = this.R() * TAU, d = (fresh ? 3 : 14) + this.R() * (fresh ? 30 : 20);
      const x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d;
      if (this.land && !this.land.open(x, z, 1, true)) continue;
      const g = this.groundAt(x, z);
      if (!Number.isFinite(g)) continue;
      b.ax = x; b.az = z; b.g = g; b.age = 0;
      return;
    }
  }
  update(dt, t, cam) {
    let n = 0;
    for (const b of this.list) {
      if (b.age < 0 || Math.hypot(b.ax - cam.x, b.az - cam.z) > 40) this._anchor(b, cam, b.age < 0);
      if (b.age < 0) continue;
      b.age += dt;
      const w = b.w, tt = t + b.ph * 100;
      const pos = (q, out) => out.set(b.ax + b.r * Math.cos(w * q) + 0.5 * b.r * Math.sin(1.7 * w * q), b.g + b.h + 0.45 * Math.sin(2.3 * q + b.ph * 9) + 0.2 * Math.sin(5.1 * q), b.az + b.r * Math.sin(w * q) + 0.4 * b.r * Math.cos(1.3 * w * q));
      pos(tt, _a); pos(tt + 0.1, _b);
      const d = _a.distanceTo(cam);
      if (d > 40) continue;
      _f.subVectors(_b, _a); const yaw = Math.atan2(_f.x, _f.z);
      _q.setFromEuler(_e.set(0.25 * Math.sin(tt * 3.0), yaw, 0.15 * Math.sin(tt * 2.1)));
      _m.compose(_a, _q, _s.set(b.sz, b.sz, b.sz));
      this.mesh.setMatrixAt(n, _m);
      this.aF.set([b.ph, b.hue, b.beat, Math.min(1, b.age / 1.5) * (1 - smooth(32, 40, d))], n * 4);
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.aFA.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The spirit stags (facing +x, standing on y 0; shoulder ~1.4 m)
function stagGeo() {
  const G = [];
  const S = (sx, sy, sz, x, y, z, rz = 0, w = 18, h = 12) => { const g = new THREE.SphereGeometry(1, w, h); g.scale(sx, sy, sz); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
  const tube = (pts, r, seg = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 6, false);
  G.push(part(S(0.8, 0.37, 0.3, -0.05, 1.22, 0), 0, { aLeg: -1 }));                  // the body
  G.push(part(S(0.38, 0.38, 0.29, 0.38, 1.21, 0), 0, { aLeg: -1 }));                 // the chest
  G.push(part(S(0.2, 0.16, 0.18, -0.78, 1.3, 0, 0, 10, 8), 0, { aLeg: -1 }));        // the rump's tuft
  G.push(part(tube([[0.52, 1.32, 0], [0.7, 1.58, 0], [0.84, 1.84, 0]], 0.15, 10), 3, { aLeg: -1 }));   // the neck
  G.push(part(S(0.27, 0.13, 0.12, 1.0, 1.9, 0, -0.45), 3, { aLeg: -1 }));            // the head
  for (const sd of [1, -1]) {
    const ear = new THREE.ConeGeometry(0.05, 0.2, 6); ear.rotateZ(0.9); ear.rotateX(-0.5 * sd); ear.translate(0.88, 2.02, 0.09 * sd);
    G.push(part(ear, 3, { aLeg: -1 }));
    // the antlers: a beam sweeping back and up, its tines forward
    const beam = [[0.92, 2.02, 0.05 * sd], [0.86, 2.35, 0.2 * sd], [0.72, 2.68, 0.32 * sd], [0.56, 2.94, 0.38 * sd]];
    G.push(part(tube(beam, 0.026, 14), 2, { aLeg: -1 }));
    for (const t of [[[0.9, 2.15, 0.11 * sd], [1.12, 2.26, 0.16 * sd]], [[0.84, 2.45, 0.24 * sd], [1.0, 2.68, 0.3 * sd]], [[0.7, 2.72, 0.33 * sd], [0.8, 2.98, 0.3 * sd]], [[0.6, 2.88, 0.37 * sd], [0.5, 3.1, 0.48 * sd]]])
      G.push(part(tube(t, 0.017, 6), 2, { aLeg: -1 }));
  }
  [[0.5, 0.15, 0], [0.5, -0.15, 1], [-0.55, 0.14, 2], [-0.55, -0.14, 3]].forEach(([x, z, k]) => {
    const leg = new THREE.CylinderGeometry(0.085, 0.032, 1.12, 7, 6); leg.translate(x, 0.56, z);
    G.push(part(leg, 1, { aLeg: k }));
  });
  const m = mergeGeometries(G.map(g => { if (g.attributes.uv) g.deleteAttribute('uv'); return g; }));
  return m;
}
const STAG_VERT = /* glsl */`
attribute float aPart; attribute float aLeg; attribute vec4 aF;       // aF: the gait's phase, grazing 0..1, the gait 0..1, the fade
varying vec3 vW; varying vec3 vN; varying float vPart; varying float vFade;
vec2 rot(vec2 v, float a) { return vec2(v.x * cos(a) - v.y * sin(a), v.x * sin(a) + v.y * cos(a)); }
void main() {
  vec3 p = position, n = normal;
  vPart = aPart; vFade = aF.w;
  if (aLeg > -0.5) {
    // the legs swing from the hip, the diagonal pairs together (the left fore with the right hind)
    float off = (aLeg > 0.5 && aLeg < 2.5) ? 3.14159 : 0.0;
    float a = sin(aF.x + off) * (0.22 + 0.32 * aF.z) * step(0.01, aF.z);
    vec2 hip = vec2(aLeg < 1.5 ? 0.5 : -0.55, 1.12);
    p.xy = hip + rot(p.xy - hip, a);
    p.y += max(0.0, cos(aF.x + off)) * 0.09 * aF.z * (1.0 - position.y / 1.12);
  }
  if (aPart > 1.5) {
    // the head and the neck lowered to graze, round the base of the neck
    vec2 piv = vec2(0.58, 1.15);
    float a = -aF.y * 1.75;
    p.xy = piv + rot(p.xy - piv, a);
    n.xy = rot(n.xy, a);
  }
  p.y += abs(sin(aF.x)) * 0.05 * aF.z;
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix * instanceMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const STAG_FRAG = /* glsl */`
uniform float uT; uniform float uGlow;
${DW_MASK_GLSL}
${NOISE}
varying vec3 vW; varying vec3 vN; varying float vPart; varying float vFade;
void main() {
  if (vFade < 0.01) discard;
  ${MASK}
  vec3 V = normalize(cameraPosition - vW);
  float fr = 1.0 - abs(dot(normalize(vN), V));
  // the stuff of a spirit: a soft light brightest at its edges, stars drifting up through it
  float st = dlNoise(vW * 3.0 + vec3(0.0, uT * 0.4, 0.0));
  float sp = pow(max(0.0, dlNoise(vW * 11.0 - vec3(uT * 0.3, uT * 0.7, 0.0)) - 0.62) / 0.38, 3.0);
  vec3 core = mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.9, 0.7), st);
  float a = 0.32 + 0.6 * fr * fr;
  vec3 glow = core * (0.22 + 1.5 * pow(fr, 2.5)) + vec3(1.0, 0.96, 0.85) * sp * 2.0;
  if (vPart > 1.5 && vPart < 2.5) { a = 0.7; glow = mix(vec3(1.0, 0.78, 0.95), vec3(0.75, 1.0, 1.0), st) * (1.6 + 1.4 * fr * fr); }
  a = clamp(a * vFade, 0.0, 1.0);
  gl_FragColor = vec4(core * 0.55 * a + glow * vFade * uGlow * 0.7, a);
}`;

class Stags {
  constructor(root, herds, groundAt, land, seed = 41) {
    this.R = rng(seed); this.groundAt = groundAt; this.land = land;
    this.max = herds * 5;
    this.geo = stagGeo();
    this.aF = new Float32Array(this.max * 4);
    this.aFA = new THREE.InstancedBufferAttribute(this.aF, 4); this.aFA.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('aF', this.aFA);
    this.U = { uT: { value: 0 }, uGlow: { value: 1 } };
    // (two draws of the same instances: the depth alone first, then the light where it is the nearest surface - a
    // translucent body that does not show its own far side, legs and chest through itself)
    const mat = (depth) => new THREE.ShaderMaterial({
      uniforms: { ...DW.uniforms, ...this.U }, vertexShader: STAG_VERT, fragmentShader: STAG_FRAG, transparent: true,
      ...(depth ? { colorWrite: false, depthWrite: true } : { depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }),
    });
    this.depthMesh = new THREE.InstancedMesh(this.geo, mat(true), this.max);
    this.mesh = new THREE.InstancedMesh(this.geo, mat(false), this.max);
    this.depthMesh.instanceMatrix = this.mesh.instanceMatrix;
    for (const [m, o] of [[this.depthMesh, 2.9], [this.mesh, 3]]) { m.count = 0; m.frustumCulled = false; m.renderOrder = o; m.userData.noAO = true; root.add(m); }
    this.herds = [];
    for (let h = 0; h < herds; h++) this.herds.push({ x: 0, z: 0, stags: [], wait: h * 6 });
  }
  // a new herd 45-100 m from the eye, on open ground (a few tries)
  _spawn(H, cam) {
    for (let k = 0; k < 14; k++) {
      const a = this.R() * TAU, d = 45 + 55 * this.R();
      const x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d;
      if (!this._ok(x, z)) continue;
      H.x = x; H.z = z; H.stags = [];
      const n = 3 + Math.floor(this.R() * 3);
      for (let i = 0; i < n; i++) {
        for (let q = 0; q < 6; q++) {
          const sx = x + (this.R() - 0.5) * 14, sz = z + (this.R() - 0.5) * 14;
          if (!this._ok(sx, sz)) continue;
          H.stags.push({ x: sx, z: sz, yaw: this.R() * TAU, st: 'graze', timer: 2 + 6 * this.R(), graze: this.R(), gait: this.R() * TAU, amt: 0, sp: 0, fade: 0, out: false, sc: 0.95 + 0.2 * this.R(), tx: 0, tz: 0, fx: 0, fz: 0 });
          break;
        }
      }
      return H.stags.length > 0;
    }
    return false;
  }
  // (open ground: clear of the houses by 10 m - a meadow, a field, not a yard between houses - off roads and water)
  _ok(x, z) {
    if (this.land && !this.land.open(x, z, 10)) return false;
    const g = this.groundAt(x, z);
    if (!Number.isFinite(g)) return false;
    return Math.abs(this.groundAt(x + 2, z) - g) < 1.2 && Math.abs(this.groundAt(x, z + 2) - g) < 1.2;
  }
  update(dt, t, cam) {
    let n = 0;
    for (const H of this.herds) {
      const far = !H.stags.length || Math.hypot(H.x - cam.x, H.z - cam.z) > 220 || H.stags.every(s => s.out);
      if (far) {
        if ((H.wait -= dt) > 0) continue;
        if (!this._spawn(H, cam)) { H.wait = 2; continue; }
        H.wait = 6 + 10 * this.R();
      }
      for (const s of H.stags) {
        if (s.out) continue;
        const dx = s.x - cam.x, dz = s.z - cam.z, d = Math.hypot(dx, dz);
        if (s.st !== 'flee' && d < 13) { s.st = 'flee'; s.timer = 3.2; s.fx = dx / (d || 1); s.fz = dz / (d || 1); }
        let want = 0;
        if (s.st === 'flee') {
          want = 5.2;
          s.yaw = Math.atan2(s.fz, s.fx);
          s.fade = Math.max(0, s.fade - dt / 2.4);
          if ((s.timer -= dt) <= 0 || s.fade <= 0) s.out = true;
        } else {
          s.fade = Math.min(1, s.fade + dt / 2.5);
          if (s.st === 'graze') {
            if ((s.timer -= dt) <= 0) {
              for (let q = 0; q < 4; q++) {
                const tx = H.x + (this.R() - 0.5) * 24, tz = H.z + (this.R() - 0.5) * 24;
                if (this._ok(tx, tz)) { s.tx = tx; s.tz = tz; s.st = 'walk'; break; }
              }
              if (s.st !== 'walk') s.timer = 2 + 3 * this.R();
            }
          } else {
            const ex = s.tx - s.x, ez = s.tz - s.z, ed = Math.hypot(ex, ez);
            if (ed < 0.6) { s.st = 'graze'; s.timer = 3 + 6 * this.R(); }
            else {
              want = 0.95;
              const ty = Math.atan2(ez, ex);
              let dy = ty - s.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
              s.yaw += dy * Math.min(1, dt * 2.5);
            }
          }
        }
        s.sp += (want - s.sp) * Math.min(1, dt * 3);
        s.x += Math.cos(s.yaw) * s.sp * dt; s.z += Math.sin(s.yaw) * s.sp * dt;
        s.graze += ((s.st === 'graze' ? 1 : 0) - s.graze) * Math.min(1, dt * 1.6);
        s.amt += ((s.sp > 3 ? 1 : s.sp > 0.15 ? 0.5 : 0) - s.amt) * Math.min(1, dt * 4);
        s.gait += dt * (2.2 + s.sp * 2.4);
        if (n >= this.max) continue;
        const g = this.groundAt(s.x, s.z);
        _q.setFromAxisAngle(_u.set(0, 1, 0), -s.yaw);
        _m.compose(_p.set(s.x, Number.isFinite(g) ? g : 0, s.z), _q, _s.set(s.sc, s.sc, s.sc));
        this.mesh.setMatrixAt(n, _m);
        this.aF.set([s.gait % TAU, s.graze, s.amt, s.fade * (1 - smooth(150, 200, d))], n * 4);
        n++;
      }
    }
    this.mesh.count = this.depthMesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.aFA.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------------------------
export class DreamLife {
  // groundAt(x, z): the ground's height; land: the dreamscape (its open(x, z, margin, water): not on a road, in a
  // house, in the water); quality: the settings' label
  constructor(scene, { groundAt, land = null, quality = 'Medie' } = {}) {
    this.groundAt = (x, z) => { const h = groundAt ? groundAt(x, z) : 0; return Number.isFinite(h) ? h : 0; };
    this.root = new THREE.Group(); this.root.name = 'dreamlife'; this.root.visible = false;
    scene.add(this.root);
    this.whales = new Whales(this.root, this.groundAt, N_WHALE[quality] ?? 5);
    this.jellies = new Jellies(this.root, N_JELLY[quality] ?? 30);
    this.koi = new Koi(this.root, this.groundAt);
    this.flies = new Butterflies(this.root, N_FLY[quality] ?? 60, this.groundAt, land);
    this.stags = new Stags(this.root, N_HERD[quality] ?? 1, this.groundAt, land);
    this.on = false; this.t = 0; this.baseY = null;
  }
  // (the whales' shadows in their own world only: a shadow is not masked; the koi cast none - their fins are cut
  // to shape in their own shader, which the shadow's does not run)
  setWorld(w) { this.whales.mesh.castShadow = w === 2; }
  // every frame: active - the dream world can show (in it, or its portal in view)
  update(dt, { camera, active, t, night = 0 } = {}) {
    if (!active || !camera) { if (this.on) { this.on = false; this.root.visible = false; } return; }
    if (!this.on) { this.on = true; this.root.visible = true; }
    dt = Math.min(Math.max(dt || 0, 0), 0.1);
    this.t = Number.isFinite(t) ? t : this.t + dt;
    const cam = camera.position, T = this.t;
    // (the jellyfish keep to the ground's level near the eye, followed slowly - not to the eye's own jumps)
    const g = this.groundAt(cam.x, cam.z);
    this.baseY = this.baseY === null || Math.abs(this.baseY - g) > 60 ? g : this.baseY + (g - this.baseY) * (1 - Math.exp(-dt / 4));
    for (const m of [this.whales.mat, this.koi.mat]) { m.U.uT.value = T; m.U.uNt.value = night; }
    const glow = 1 + 0.9 * night;
    this.jellies.U.uT.value = T; this.jellies.U.uCam.value.copy(cam); this.jellies.U.uBaseY.value = this.baseY; this.jellies.U.uGlow.value = glow;
    this.flies.U.uT.value = T; this.flies.U.uGlow.value = glow;
    this.stags.U.uT.value = T; this.stags.U.uGlow.value = glow;
    this.whales.update(T);
    this.koi.update(T, cam);
    this.flies.update(dt, T, cam);
    this.stags.update(dt, T, cam);
  }
}
