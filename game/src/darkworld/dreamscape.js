import * as THREE from 'three';
import { GEO } from '../geo/data.js';
import { treeOnRoad } from '../geo/roadbed.js';
import { DW, DW_MASK_GLSL, dvOnly } from './state.js';

// (V135) The dream world's buildings and air (dream-only: dvOnly / the mask in their own shaders):
//  - crystal spires on the larger houses round the eye: a twisted, tapering six-sided spire of pearl rising from a
//    corner over the eaves, a gold ring, a glowing crystal over it (rose, aqua, gold, lilac) turning slowly;
//  - floating islands over the valley: grass on top, a jagged rock cone under it, a white pavilion under a gold dome
//    or a blossoming tree on each, a waterfall of light falling from its edge and dissolving, small rocks floating
//    round it; each bobs and turns slowly;
//  - giant mushrooms on the open ground near the eye (not on roads, in houses or in the water): pale stems, domed caps
//    in pastel colours with glowing spots, their gills glowing underneath;
//  - sky lanterns rising slowly from all round, hundreds, warm, drifting on the air;
//  - golden pollen twinkling in the air near the eye, rose petals falling.
// Their stone and caps cast shadows in that world only (setWorld).
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
const h2 = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const N_SPIRE = { 'Scăzută': 20, 'Medie': 36, 'Înaltă': 52, 'Ultra': 70 }, N_MUSH = { 'Scăzută': 40, 'Medie': 70, 'Înaltă': 100, 'Ultra': 130 };
const N_LANT = { 'Scăzută': 180, 'Medie': 320, 'Înaltă': 480, 'Ultra': 640 };
const R_SPIRE = 300, R_MUSH = 220, RESCAN = 40, CELL = 64, MIN_AREA = 90;
const CRYSTAL = [0xffb8de, 0xa8fff0, 0xffe08a, 0xd2b8ff, 0xb8e0ff];
const CAP = [0xff9ec8, 0x8fe3d2, 0xc9a8ff, 0xffb27a, 0xfff08f, 0x9fc8ff];

// the dream-only test for the module's own shaders (vW: the fragment's world position)
const MASK_FRAG = /* glsl */`{ vec3 mv = vW - cameraPosition; float md = length(mv); if (dwDream(cameraPosition, mv / max(md, 1e-4), md) < 0.5) discard; }`;

// the lanterns: rising from all round the eye (a 900 m tile that wraps with it), warm paper glowing from its flame
const LANT_VERT = /* glsl */`
attribute vec4 aL;          // tile x, tile z (0..1), phase, speed
uniform float uTime; uniform vec3 uCam;
varying vec3 vW; varying vec2 vUv; varying float vA;
void main() {
  vUv = uv;
  const float T = 900.0, H = 420.0;
  vec2 b = (aL.xy - 0.5) * T;
  vec2 xz = uCam.xz + mod(b - uCam.xz + T * 0.5, T) - T * 0.5;
  float h = mod(uTime * aL.w + aL.z * H, H);
  xz += vec2(sin(uTime * 0.07 + aL.z * 40.0), cos(uTime * 0.05 + aL.z * 31.0)) * (4.0 + h * 0.05);
  vec3 base = vec3(xz.x, uCam.y - 30.0 + h, xz.y);
  vA = smoothstep(0.0, 40.0, h) * (1.0 - smoothstep(H - 90.0, H, h));
  float sway = sin(uTime * 0.9 + aL.z * 17.0) * 0.06;
  vec3 p = position * (0.9 + 0.4 * fract(aL.z * 7.0));
  p.xy = mat2(cos(sway), sin(sway), -sin(sway), cos(sway)) * p.xy;
  vW = base + p;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const LANT_FRAG = /* glsl */`
${DW_MASK_GLSL}
varying vec3 vW; varying vec2 vUv; varying float vA;
void main() {
  ${MASK_FRAG}
  float g = mix(1.0, 0.45, vUv.y);
  vec3 c = mix(vec3(1.0, 0.55, 0.2), vec3(1.0, 0.85, 0.55), g) * (1.3 + 0.9 * g);
  gl_FragColor = vec4(c * vA, vA);
}`;
// the pollen and the petals: points round the eye (a tile that wraps with it)
const MOTE_VERT = /* glsl */`
attribute vec4 aM;          // tile x, y, z (0..1), kind (0 pollen, 1 petal)
uniform float uTime; uniform vec3 uCam; uniform float uPx;
varying vec3 vW; varying float vK; varying float vTw;
void main() {
  const float T = 70.0;
  vec3 b = (aM.xyz - 0.5) * vec3(T, 24.0, T);
  float t = uTime;
  if (aM.w > 0.5) b.y = mod(b.y - t * 0.6 + 12.0, 24.0) - 12.0;
  else b.y += sin(t * 0.3 + aM.x * 40.0) * 1.5;
  b.x += sin(t * 0.21 + aM.y * 30.0) * 2.0; b.z += cos(t * 0.17 + aM.z * 27.0) * 2.0;
  vec2 xz = uCam.xz + mod(b.xz - uCam.xz + T * 0.5, T) - T * 0.5;
  vec3 p = vec3(xz.x, uCam.y + b.y + 3.0, xz.y);
  vW = p; vK = aM.w; vTw = 0.5 + 0.5 * sin(t * (2.0 + 4.0 * aM.x) + aM.z * 50.0);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uPx * (aM.w > 0.5 ? 0.12 : 0.05) / max(-mv.z, 0.5), 1.0, 28.0);
}`;
const MOTE_FRAG = /* glsl */`
${DW_MASK_GLSL}
varying vec3 vW; varying float vK; varying float vTw;
void main() {
  ${MASK_FRAG}
  vec2 q = gl_PointCoord - 0.5;
  float a = vK > 0.5 ? 1.0 - smoothstep(0.22, 0.5, length(q * vec2(1.0, 1.6))) : exp(-dot(q, q) * 18.0) * (0.4 + 0.6 * vTw);
  if (a < 0.02) discard;
  vec3 c = vK > 0.5 ? vec3(1.0, 0.72, 0.84) : vec3(1.0, 0.88, 0.5) * 1.5;
  gl_FragColor = vec4(c * a, a);
}`;
// a waterfall of light from an island's edge: streaks falling, dissolving below
const FALL_VERT = /* glsl */`varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FALL_FRAG = /* glsl */`
${DW_MASK_GLSL}
uniform float uTime;
varying vec2 vUv; varying vec3 vW;
void main() {
  ${MASK_FRAG}
  float x = vUv.x, y = 1.0 - vUv.y;            // (y: 0 at the lip, 1 at the bottom)
  float streak = 0.5 + 0.5 * sin(x * 37.0 + sin(x * 13.0) * 2.0);
  float flow = fract(y * 3.0 - uTime * 0.55 + sin(x * 21.0) * 0.2);
  float a = (0.35 + 0.65 * streak) * (0.6 + 0.4 * smoothstep(0.0, 0.3, flow)) * (1.0 - smoothstep(0.35, 1.0, y)) * smoothstep(0.0, 0.08, x) * smoothstep(1.0, 0.92, x);
  vec3 c = mix(vec3(0.75, 0.95, 1.0), vec3(1.0, 0.85, 0.95), y);
  gl_FragColor = vec4(c * a * 1.2, a * 0.8);
}`;

// a twisted, tapering six-sided spire (unit height, base radius 1)
function spireGeo() {
  const g = new THREE.CylinderGeometry(0.42, 1, 1, 6, 14);
  g.translate(0, 0.5, 0);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), a = y * 1.6, x = P.getX(i), z = P.getZ(i);
    P.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a));
  }
  g.computeVertexNormals();
  return g;
}
// a jagged rock cone (unit radius, unit depth below 0)
function rockGeo(seed) {
  const g = new THREE.ConeGeometry(1, 1, 11, 5, true);
  g.rotateX(Math.PI); g.translate(0, -0.5, 0);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z);
    if (r < 1e-3) continue;
    const k = 1 + 0.22 * (h2(x * 3.1 + seed, z * 2.7 - seed) - 0.5) + 0.1 * Math.sin(y * 9 + seed);
    P.setXYZ(i, x * k, y * (1 + 0.15 * (h2(x + seed, y) - 0.5)), z * k);
  }
  g.computeVertexNormals();
  return g;
}

export class Dreamscape {
  constructor(scene, { groundAt, quality = 'Medie' } = {}) {
    this.scene = scene;
    this.groundAt = groundAt || (() => 0);
    this.nS = N_SPIRE[quality] ?? 36; this.nM = N_MUSH[quality] ?? 70;
    this.t = 0; this.on = false; this.last = null; this.casters = [];
    this.root = new THREE.Group(); this.root.name = 'dreamscape'; this.root.visible = false;
    scene.add(this.root);
    const std = (o) => dvOnly(new THREE.MeshStandardMaterial(o));
    this.mats = {
      pearl: std({ color: 0xf6f0f4, roughness: 0.3, metalness: 0.15 }),
      gold: std({ color: 0xe8c068, roughness: 0.3, metalness: 0.85, emissive: 0x4a3008, emissiveIntensity: 0.5 }),
      crystal: dvOnly(new THREE.MeshBasicMaterial({ color: 0xffffff })),
      grass: std({ color: 0x9fdc84, roughness: 0.9 }),
      rock: std({ color: 0xc8b0b8, roughness: 0.85 }),
      marble: std({ color: 0xfbf7f0, roughness: 0.35 }),
      blossom: std({ color: 0xffb8d6, roughness: 0.8, emissive: 0x401020, emissiveIntensity: 0.4 }),
      bark: std({ color: 0x8a6a70, roughness: 0.9 }),
      stem: std({ color: 0xcfc2b2, roughness: 0.75 }),
      cap: this._capMat(),
      gill: dvOnly(new THREE.MeshBasicMaterial({ color: 0xbff8ff })),
    };
    this._spires();
    this._islands();
    this._mushrooms();
    this._lanterns(N_LANT[quality] ?? 320);
    this._motes(quality === 'Scăzută' ? 300 : 600);
  }

  // the caps: their instance colour, glowing spots over them (in their own coordinates: they stay on the cap)
  _capMat() {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCapP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vCapP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCapP;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  {
    vec3 sp = normalize(vCapP) * 5.0;
    vec3 i = floor(sp), f = fract(sp) - 0.5;
    float h = fract(sin(dot(i, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float d = length(f + (vec3(fract(h * 7.0), fract(h * 13.0), fract(h * 17.0)) - 0.5) * 0.4);
    float spot = (1.0 - smoothstep(0.12, 0.2, d)) * step(0.45, h) * step(0.0, vCapP.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.98, 0.92), spot * 0.8);
    totalEmissiveRadiance += vec3(1.0, 0.95, 0.85) * spot * 0.9 + diffuseColor.rgb * 0.12;
  }`);
    };
    m.customProgramCacheKey = () => 'dream-cap';
    return dvOnly(m);
  }

  _inst(geo, mat, n, cast = true) {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.userData.noAO = true;
    this.root.add(m);
    if (cast) this.casters.push(m);
    return m;
  }

  // ---- the spires ----
  _spires() {
    const n = this.nS;
    this.S = {
      body: this._inst(spireGeo(), this.mats.pearl, n),
      ring: this._inst(new THREE.TorusGeometry(1, 0.12, 8, 24).rotateX(Math.PI / 2), this.mats.gold, n),
      crystal: this._inst(new THREE.OctahedronGeometry(1, 0), this.mats.crystal, n, false),
    };
    this.spireList = [];
  }
  _index() {
    const idx = new Map();
    for (const b of GEO.buildings ?? []) {
      const p = b.p;
      if (!p || p.length < 6) continue;
      let cx = 0, cz = 0, a = 0;
      const n = p.length / 2;
      for (let i = 0; i < n; i++) {
        const x0 = p[2 * i], z0 = p[2 * i + 1], x1 = p[(2 * i + 2) % p.length], z1 = p[(2 * i + 3) % p.length];
        cx += x0 / n; cz += z0 / n; a += x0 * z1 - x1 * z0;
      }
      const e = { b, cx, cz, area: Math.abs(a) / 2, h: hash(String(b.id)), r: 0 };
      for (let i = 0; i < n; i++) e.r = Math.max(e.r, Math.hypot(p[2 * i] - cx, p[2 * i + 1] - cz));
      const k = Math.floor(cx / CELL) * 100003 + Math.floor(cz / CELL);
      if (!idx.has(k)) idx.set(k, []);
      idx.get(k).push(e);
    }
    this.index = idx;
  }
  _near(x, z, r) {
    const out = [], c0 = Math.floor((x - r) / CELL), c1 = Math.floor((x + r) / CELL), d0 = Math.floor((z - r) / CELL), d1 = Math.floor((z + r) / CELL);
    for (let i = c0; i <= c1; i++) for (let j = d0; j <= d1; j++) {
      const L = this.index.get(i * 100003 + j);
      if (L) for (const e of L) { const d = Math.hypot(e.cx - x, e.cz - z); if (d < r) out.push([d, e]); }
    }
    return out.sort((a, b) => a[0] - b[0]);
  }
  // inside (or within m of) a house's footprint
  _inHouse(x, z, m = 3) {
    for (const [, e] of this._near(x, z, 60)) {
      if (Math.hypot(x - e.cx, z - e.cz) > e.r + m) continue;
      const p = e.b.p, n = p.length / 2;
      let c = false;
      for (let i = 0, j = n - 1; i < n; j = i++) { const xi = p[2 * i], zi = p[2 * i + 1], xj = p[2 * j], zj = p[2 * j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; }
      if (c || Math.hypot(x - e.cx, z - e.cz) < Math.sqrt(e.area) * 0.5 + m) return true;
    }
    return false;
  }
  _placeSpires(cam) {
    const S = this.S, L = this.spireList; L.length = 0;
    for (const [, e] of this._near(cam.x, cam.z, R_SPIRE)) {
      if (e.area < MIN_AREA) continue;
      const p = e.b.p, n = p.length / 2, i = Math.floor(e.h * 997 % 1 * n) % n;
      const cx = p[2 * i], cz = p[2 * i + 1], dx = cx - e.cx, dz = cz - e.cz, l = Math.hypot(dx, dz) || 1;
      const R = 0.9 + 0.5 * e.h, x = cx + dx / l * R * 0.3, z = cz + dz / l * R * 0.3;
      const g = this.groundAt(x, z) - 0.3, eave = (e.b.y1 ?? g) + 0.6 + (e.b.lv || 1) * 2.85;
      const H = Math.max(eave, g + 4) + 3.5 + 3 * e.h - g;
      L.push({ x, z, g, R, H, h: e.h, col: CRYSTAL[Math.floor(e.h * 50) % CRYSTAL.length] });
      if (L.length >= this.nS) break;
    }
    L.forEach((s, k) => {
      S.body.setMatrixAt(k, _m.compose(_p.set(s.x, s.g, s.z), _q.setFromEuler(_e.set(0, s.h * 6.28, 0)), _s.set(s.R, s.H, s.R)));
      S.ring.setMatrixAt(k, _m.compose(_p.set(s.x, s.g + s.H, s.z), _q.identity(), _s.set(s.R * 0.62, 1, s.R * 0.62)));
      S.crystal.setColorAt(k, _c.setHex(s.col));
    });
    for (const m of [S.body, S.ring, S.crystal]) { m.count = L.length; m.instanceMatrix.needsUpdate = true; }
    if (S.crystal.instanceColor) S.crystal.instanceColor.needsUpdate = true;
  }

  // ---- the islands ----
  _islands() {
    const A = [[-160, 300, 95, 26], [230, 120, 120, 20], [-330, -60, 140, 30], [90, -260, 85, 16], [380, 430, 130, 24], [-450, 330, 110, 18]];
    this.islands = A.map(([x, z, up, R], i) => {
      const G = new THREE.Group(), g = this.groundAt(x, z), y = g + up;
      const add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = true; m.userData.noAO = true; G.add(m); if (cast) this.casters.push(m); return m; };
      // the grass on top: a low dome, its rim at the island's edge (y 0), ty high in its middle
      const capGeo = new THREE.SphereGeometry(R, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.18);
      capGeo.translate(0, -R * Math.cos(Math.PI * 0.18), 0); capGeo.scale(1, 0.55, 1);
      const ty = 0.55 * R * (1 - Math.cos(Math.PI * 0.18)) - 0.15;
      add(capGeo, this.mats.grass);
      const rock = add(rockGeo(i * 3.7), this.mats.rock); rock.scale.set(R * 0.98, R * 1.7, R * 0.98); rock.position.y = 0.05;
      if (i % 2 === 0) {
        // a pavilion: six columns, a gold dome
        const pr = Math.min(6, R * 0.3);
        add(new THREE.CylinderGeometry(pr + 0.6, pr + 0.8, 0.5, 24), this.mats.marble).position.y = ty + 0.25;
        for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, c = add(new THREE.CylinderGeometry(0.22, 0.25, 4.2, 10), this.mats.marble); c.position.set(Math.cos(a) * pr, ty + 2.6, Math.sin(a) * pr); }
        add(new THREE.CylinderGeometry(pr + 0.4, pr + 0.4, 0.45, 24), this.mats.marble).position.y = ty + 4.9;
        const dome = add(new THREE.SphereGeometry(pr + 0.3, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), this.mats.gold); dome.position.y = ty + 5.1;
        add(new THREE.OctahedronGeometry(0.5, 0), this.mats.crystal, false).position.y = ty + 5.4 + pr + 0.6;
      } else {
        // a blossoming tree
        const tr = add(new THREE.CylinderGeometry(0.35, 0.6, 5, 8), this.mats.bark); tr.position.y = ty + 2.4;
        for (let k = 0; k < 6; k++) { const b = add(new THREE.SphereGeometry(2 + (k % 3) * 0.6, 14, 10), this.mats.blossom); b.position.set(Math.cos(k * 1.3) * 2.2, ty + 5.4 + (k % 2) * 1.4, Math.sin(k * 1.3) * 2.2); }
      }
      // the waterfall of light from the edge, the rocks floating round
      const fall = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 80), this.fallMat ??= new THREE.ShaderMaterial({ uniforms: { ...DW.uniforms, uTime: { value: 0 } }, vertexShader: FALL_VERT, fragmentShader: FALL_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      fall.position.set(R * 0.9, -40, 0); fall.rotation.y = Math.PI / 2; fall.userData.noAO = true; G.add(fall);
      const bits = [];
      for (let k = 0; k < 5; k++) { const b = add(new THREE.DodecahedronGeometry(1 + (k % 3) * 0.7, 0), this.mats.rock); bits.push(b); }
      G.position.set(x, y, z);
      this.root.add(G);
      return { G, y, ph: i * 1.7, bits, R };
    });
  }

  // ---- the mushrooms ----
  _mushrooms() {
    const n = this.nM;
    this.M = {
      stem: this._inst(new THREE.CylinderGeometry(0.16, 0.24, 1, 10).translate(0, 0.5, 0), this.mats.stem, n),
      cap: this._inst(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1), this.mats.cap, n),
      gill: this._inst(new THREE.CircleGeometry(0.96, 20).rotateX(Math.PI / 2), this.mats.gill, n, false),
    };
    this.water = new Set(); this.water2 = new Set();
    for (const c of GEO.water ?? []) this.water.add(c[0] * 100003 + c[1]);
    for (const c of GEO.water2 ?? []) this.water2.add(c[0] * 100003 + c[1]);
  }
  // in the water: the near grid's cells, the world grid's beyond it (as anexe.js)
  _wet(x, z) {
    const s = GEO.step ?? 5, e = GEO.ext ?? 3000;
    if (Math.abs(x) < e && Math.abs(z) < e) return this.water.has(Math.floor((x + e) / s) * 100003 + Math.floor((z + e) / s));
    const W = GEO.W;
    return !!W && this.water2.has(Math.floor((x + W.ext) / W.step) * 100003 + Math.floor((z + W.ext) / W.step));
  }
  // open ground for the creatures (dreamlife.js): not in (or within m of) a house; for those on foot also not on a
  // road or in the water
  open(x, z, m = 2, air = false) {
    if (!this.index) this._index();
    if (this._inHouse(x, z, m)) return false;
    return air || (!this._wet(x, z) && !treeOnRoad(x, z));
  }
  _placeMushrooms(cam) {
    const M = this.M, L = [], step = 13, r = R_MUSH;
    for (let gx = Math.floor((cam.x - r) / step); gx <= Math.floor((cam.x + r) / step); gx++) for (let gz = Math.floor((cam.z - r) / step); gz <= Math.floor((cam.z + r) / step); gz++) {
      const hh = h2(gx * 1.7, gz * 2.3);
      if (hh > 0.3) continue;
      const x = (gx + 0.15 + 0.7 * h2(gx, gz)) * step, z = (gz + 0.15 + 0.7 * h2(gz, gx)) * step, d = Math.hypot(x - cam.x, z - cam.z);
      if (d > r) continue;
      L.push({ x, z, d, h: hh / 0.3 });
    }
    L.sort((a, b) => a.d - b.d);
    let k = 0;
    for (const s of L) {
      if (k >= this.nM) break;
      if (this._wet(s.x, s.z) || this._wet(s.x + 4, s.z) || this._wet(s.x - 4, s.z) || treeOnRoad(s.x, s.z) || this._inHouse(s.x, s.z, 4)) continue;
      const vp = DW.uniforms.uVPortalC.value;
      if (Math.hypot(s.x - vp.x, s.z - vp.z) < 16) continue;            // (clear of the dream portal's dais)
      const g = this.groundAt(s.x, s.z), gx = this.groundAt(s.x + 1.5, s.z), gz = this.groundAt(s.x, s.z + 1.5);
      if (Math.abs(gx - g) > 0.6 || Math.abs(gz - g) > 0.6) continue;
      const H = 2 + 7 * s.h * s.h, Rc = 1.2 + H * 0.38, tilt = (h2(s.x, s.z) - 0.5) * 0.3;
      _q.setFromEuler(_e.set(tilt, s.h * 6.28, tilt * 0.6));
      M.stem.setMatrixAt(k, _m.compose(_p.set(s.x, g - 0.2, s.z), _q, _s.set(1 + H * 0.12, H, 1 + H * 0.12)));
      const top = _p.set(0, H - 0.2, 0).applyQuaternion(_q).add(_s.set(s.x, g, s.z));
      M.cap.setMatrixAt(k, _m.compose(top, _q, _s.set(Rc, Rc, Rc)));
      M.gill.setMatrixAt(k, _m.compose(top, _q, _s.set(Rc, 1, Rc)));
      M.cap.setColorAt(k, _c.setHex(CAP[Math.floor(s.h * 97) % CAP.length]));
      k++;
    }
    for (const m of [M.stem, M.cap, M.gill]) { m.count = k; m.instanceMatrix.needsUpdate = true; }
    if (M.cap.instanceColor) M.cap.instanceColor.needsUpdate = true;
    this.nMush = k;
  }

  // ---- the lanterns and the motes ----
  _lanterns(n) {
    const geo = new THREE.InstancedBufferGeometry(), q = new THREE.CylinderGeometry(0.42, 0.32, 0.8, 8, 1, true);
    geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
    const a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { a[i * 4] = Math.random(); a[i * 4 + 1] = Math.random(); a[i * 4 + 2] = Math.random(); a[i * 4 + 3] = 0.5 + Math.random() * 0.9; }
    geo.setAttribute('aL', new THREE.InstancedBufferAttribute(a, 4));
    geo.instanceCount = n;
    this.lantU = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() } };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...DW.uniforms, ...this.lantU }, vertexShader: LANT_VERT, fragmentShader: LANT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = 5; m.userData.noAO = true;
    this.root.add(m); this.lanterns = m;
  }
  _motes(n) {
    const geo = new THREE.BufferGeometry(), a = new Float32Array(n * 4), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 4] = Math.random(); a[i * 4 + 1] = Math.random(); a[i * 4 + 2] = Math.random(); a[i * 4 + 3] = i % 5 === 0 ? 1 : 0; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aM', new THREE.BufferAttribute(a, 4));
    this.moteU = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uPx: { value: 800 } };
    const m = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: { ...DW.uniforms, ...this.moteU }, vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.frustumCulled = false; m.renderOrder = 6; m.userData.noAO = true;
    this.root.add(m); this.motes = m;
  }

  setWorld(w) { for (const m of this.casters) m.castShadow = w === 2; }

  // every frame: active - the dream world can show (in it, or its portal in view); px: the view's height in pixels
  update(dt, { camera, active, t, px = 800 } = {}) {
    if (!active || !camera) { if (this.on) { this.on = false; this.root.visible = false; } return; }
    if (!this.on) { this.on = true; this.root.visible = true; }
    dt = Math.min(dt || 0, 0.1);
    this.t = Number.isFinite(t) ? t : this.t + dt;
    const cam = camera.position;
    if (!this.index) this._index();
    if (!this.last || Math.hypot(cam.x - this.last.x, cam.z - this.last.z) > RESCAN) {
      this.last = { x: cam.x, z: cam.z };
      this._placeSpires(cam); this._placeMushrooms(cam);
    }
    // the crystals turning and bobbing over their spires
    const S = this.S;
    this.spireList.forEach((s, k) => {
      const y = s.g + s.H + 1.2 + s.R * 0.4 + 0.25 * Math.sin(this.t * 1.3 + s.h * 20);
      S.crystal.setMatrixAt(k, _m.compose(_p.set(s.x, y, s.z), _q.setFromEuler(_e.set(0, this.t * 0.6 + s.h * 6, 0)), _s.set(s.R * 0.45, s.R * 0.9, s.R * 0.45)));
    });
    S.crystal.instanceMatrix.needsUpdate = true;
    // the islands bob and turn; their rocks orbit
    for (const I of this.islands) {
      I.G.position.y = I.y + 1.6 * Math.sin(this.t * 0.27 + I.ph);
      I.G.rotation.y = this.t * 0.012 + I.ph;
      I.bits.forEach((b, k) => { const a = this.t * (0.05 + 0.02 * k) + k * 1.3; b.position.set(Math.cos(a) * I.R * (1.15 + 0.1 * k), -4 - k * 2 + Math.sin(this.t * 0.4 + k) * 1.5, Math.sin(a) * I.R * (1.15 + 0.1 * k)); b.rotation.set(this.t * 0.1 + k, this.t * 0.13, 0); });
    }
    if (this.fallMat) this.fallMat.uniforms.uTime.value = this.t;
    this.lantU.uTime.value = this.t; this.lantU.uCam.value.copy(cam);
    this.moteU.uTime.value = this.t; this.moteU.uCam.value.copy(cam); this.moteU.uPx.value = px;
  }
}
