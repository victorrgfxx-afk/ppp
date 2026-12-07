import * as THREE from 'three';
import { GEO, forestCode } from '../geo/data.js';
import { DW, dwOnly } from './state.js';
import { dwRestyle } from './restyle.js';
import { CL, CL_N, castleLit } from './castlelight.js';
import { TREE_CLEAR } from '../geo/trees.js';

// (V134) Castles in the world beyond: a great one on the hill of the cross and others here and there on the land's
// prominent heights, away from the houses, the roads and the woods (the same places every time: a seeded draw). Each
// is built from its plan: curtain walls on the uneven ground (their bases below its lowest point, their walks level),
// crenellated; round towers at the corners under slate cones or battlements; a gatehouse with a real opening and its
// portcullis; a keep with corner turrets, slit windows and the order's banner. Some of the far ones are ruins.
// And one goes in (V134, "total funcțional"): through the gate (E lowers and raises the portcullis) into the courtyard;
// up the keep's outer stair to its door (E shuts and opens it) into the hall - for the great castle the throne hall:
// the throne on its dais under the order's banner, the long tables, braziers, the chandelier, torches, the guards; from
// it by a stair in the thickness of the wall (the keep's side walls are thick enough to hold one: a mural stair, as in
// the old keeps) to the floor above (the armoury), by the other wall's stair to the next (the lord's chamber: the bed,
// the hearth, the desk), by the first wall's again out onto the roof between its battlements, its corner turrets and
// the flag. And from the courtyard a stair up to the walls: the wall walk all the way round behind the battlements,
// through the corner towers' rooms and the gatehouse's towers, over the gate.
// Its floors, stairs and walks are walked on (groundAt: the player's ground, collision.js world.unders); its walls,
// parapets, doors and furniture are solid (colliders) - in that world only (ghosts in this one, as the castles are not
// drawn here). Inside, the keep is lit by its fires (castlelight.js: no sun indoors, the sky faint through the slits).
// Drawn only where the eye looks into that world (dwOnly), one mesh per material and castle (culled by the view).
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const COUNT = { 'Scăzută': 4, 'Medie': 6, 'Înaltă': 8, 'Ultra': 10 };

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// (yaw, then the pitch about the turned x axis, then the roll: 'YXZ')
const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

class Merge {
  constructor() { this.p = []; this.n = []; this.i = []; this.uv = []; this.hasUv = false; }
  // flip: turned inside out (a tower room's inner wall, seen from within)
  add(g, m, flip = false) {
    const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, base = this.p.length / 3, sg = flip ? -1 : 1;
    _nm.getNormalMatrix(m);
    if (UV) this.hasUv = true;
    for (let k = 0; k < P.count; k++) {
      if (UV) this.uv.push(UV.getX(k), UV.getY(k)); else this.uv.push(0, 0);
      _v.fromBufferAttribute(P, k).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(N, k).applyMatrix3(_nm).normalize(); this.n.push(sg * _n.x, sg * _n.y, sg * _n.z);
    }
    const tri = (a, b, c) => { if (flip) this.i.push(base + a, base + c, base + b); else this.i.push(base + a, base + b, base + c); };
    if (g.index) for (let k = 0; k < g.index.count; k += 3) tri(g.index.getX(k), g.index.getX(k + 1), g.index.getX(k + 2));
    else for (let k = 0; k < P.count; k += 3) tri(k, k + 1, k + 2);
    g.dispose();
  }
  get empty() { return !this.p.length; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    if (this.hasUv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i); g.computeBoundingSphere();
    return g;
  }
}

// a frame on the ground: origin, turned by rot (local z along (sin rot, cos rot), local x along (cos rot, -sin rot))
class Frame {
  constructor(x, z, rot) { this.x = x; this.z = z; this.rot = rot; this.cs = Math.cos(rot); this.sn = Math.sin(rot); }
  X(lx, lz) { return this.x + lx * this.cs + lz * this.sn; }
  Z(lx, lz) { return this.z - lx * this.sn + lz * this.cs; }
}

// the order's sign on the banners: a golden sun, twelve rays
function sunShape(r) {
  const pts = [];
  for (let k = 0; k < 24; k++) { const a = Math.PI / 2 + (k / 24) * Math.PI * 2, rr = k % 2 ? r * 0.6 : r; pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr)); }
  return new THREE.Shape(pts);
}

// the flames: a teardrop of fire (white-yellow at its root, orange, red at its tips, fading out) on crossed quads,
// added to what is behind it - light, not a solid - bright (not tone-mapped), each flickering on its own (a hash of
// where it is)
function flameTexture() {
  const W = 64, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W * 2 - 1, v = 1 - (y + 0.5) / H;           // (v: 0 at the root, 1 at the tip)
    const half = 0.92 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, v * 1.05 + 0.04))), 0.8) * (1 - 0.55 * v);
    const r = Math.abs(u) / Math.max(half, 1e-3);
    let a = Math.max(0, 1 - r * r) * Math.min(1, v * 9) * (1 - Math.pow(v, 2.5));
    const core = Math.max(0, 1 - r * 1.7) * Math.max(0, 1 - v * 1.6);
    const i = (y * W + x) * 4;
    d[i] = 255; d[i + 1] = Math.round(255 * Math.min(1, 0.42 + 0.5 * core + 0.12 * (1 - v)));
    d[i + 2] = Math.round(255 * Math.min(1, 0.1 + 0.75 * core * core));
    d[i + 3] = Math.round(255 * Math.min(1, a * (0.75 + 0.6 * core)));
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function flameMaterial(uT) {
  const m = new THREE.MeshBasicMaterial({ map: flameTexture(), color: 0xffffff, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFlT = uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vFlW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlW;\nuniform float uFlT;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  {
    float h = fract(sin(dot(floor(vFlW * 1.7), vec3(12.9898, 78.233, 37.719))) * 43758.5453) * 6.2832;
    float f = 0.8 + 0.13 * sin(uFlT * 8.3 + h) + 0.07 * sin(uFlT * 21.7 + 1.7 * h);
    diffuseColor.rgb *= f * 1.35;
  }`);
  };
  m.customProgramCacheKey = () => 'castle-flame';
  return m;
}

export class Castles {
  // keepOut: [{ x, z, r }] - what must stay outside the great castle's walls (the cross, the shed, the relay, the post,
  // the Maybach); cross: { x, z }; portal: { x, z }; audio: the game's (the door's creak, the portcullis's chains)
  constructor(scene, { groundAt, world, quality = 'Medie', cross = null, portal = null, keepOut = [], audio = null }) {
    this.scene = scene; this.groundAt = groundAt; this.world = world; this.audio = audio;
    this.boxes = []; this.list = []; this.guards = []; this.meshes = []; this.casters = [];
    this.uT = { value: 0 }; this.t = 0; this.w = 0; this._lit = null;
    const lit = (m, kind) => dwOnly(kind ? dwRestyle(castleLit(m), kind) : castleLit(m));
    this.mats = {
      stone: lit(new THREE.MeshStandardMaterial({ color: 0x6f6b64, roughness: 0.95 }), 'stone'),
      floor: lit(new THREE.MeshStandardMaterial({ color: 0x5e5a54, roughness: 0.92 }), 'flagL'),
      slate: dwOnly(dwRestyle(new THREE.MeshStandardMaterial({ color: 0x2e3138, roughness: 0.75, side: THREE.DoubleSide }), 'slate')),
      dark: dwOnly(new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 1 })),
      iron: lit(new THREE.MeshStandardMaterial({ color: 0x2c2c2e, roughness: 0.5, metalness: 0.55 })),
      wood: lit(new THREE.MeshStandardMaterial({ color: 0x3b2716, roughness: 0.88 })),
      oak: lit(new THREE.MeshStandardMaterial({ color: 0x5a3c22, roughness: 0.8 })),
      blue: lit(new THREE.MeshStandardMaterial({ color: 0x1f418c, roughness: 0.9, side: THREE.DoubleSide })),
      gold: lit(new THREE.MeshStandardMaterial({ color: 0xd4a73c, roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide })),
      red: lit(new THREE.MeshStandardMaterial({ color: 0x6e1616, roughness: 0.95 })),
      cream: lit(new THREE.MeshStandardMaterial({ color: 0xcdbf9c, roughness: 0.9 })),
      flame: dwOnly(flameMaterial(this.uT)),
      glow: dwOnly(new THREE.MeshBasicMaterial({ color: 0x8a90b0 })),
    };
    const sites = [];
    if (cross) { const g = this._greatSite(cross, keepOut); if (g) sites.push(g); }
    for (const s of this._randomSites(COUNT[quality] ?? 6, sites, portal)) sites.push(s);
    for (const s of sites) this._build(s);
    // no trees inside their walls in that world (trees.js: drawn there only outside them, their trunks not solid)
    this.list.slice(0, 12).forEach((C, i) => TREE_CLEAR.uC.value[i].set(C.x, C.z, C.clearR * C.clearR, 0));
    TREE_CLEAR.uN.value = Math.min(12, this.list.length);
    this.sites = sites; this.on = false;
    this.setWorld(0);
  }

  // ---- where: the great castle near the cross (high, level, clear of the wood and of what must stay outside), the
  // others on the land's prominent heights far from houses, roads, woods and each other ----
  _greatSite(cross, keepOut) {
    const R = 46, g = this.groundAt;
    let best = null;
    for (let dx = -260; dx <= 260; dx += 10) for (let dz = -260; dz <= 260; dz += 10) {
      const x = cross.x + dx, z = cross.z + dz;
      if (Math.hypot(dx, dz) > 260) continue;
      if (keepOut.some(k => Math.hypot(k.x - x, k.z - z) < R + (k.r ?? 12))) continue;
      let lo = 1e9, hi = -1e9, sum = 0, n = 0, wood = 0;
      for (let k = 0; k < 13; k++) {
        const a = k * 0.4833, r = k === 12 ? 0 : R * 0.9, h = g(x + Math.cos(a) * r, z + Math.sin(a) * r);
        lo = Math.min(lo, h); hi = Math.max(hi, h); sum += h; n++;
        if (forestCode(x + Math.cos(a) * r, z + Math.sin(a) * r)) wood++;
      }
      const score = sum / n - 2.5 * (hi - lo) - 30 * wood;
      if (!best || score > best.score) best = { x, z, score };
    }
    if (!best) return null;
    // the gate toward the cross (the way up comes past it)
    return { x: best.x, z: best.z, great: true, R, rot: Math.atan2(cross.x - best.x, cross.z - best.z), seed: 7 };
  }
  _randomSites(n, taken, portal) {
    if (!GEO.buildings || !GEO.roads) return [];
    const g = this.groundAt, C = 100, occ = new Set(), key = (x, z) => Math.floor(x / C) * 100003 + Math.floor(z / C);
    for (const b of GEO.buildings) { const p = b.p; if (p?.length >= 2) occ.add(key(p[0], p[1])); }
    for (const r of GEO.roads) { const p = r.p; if (!p) continue; for (let i = 0; i + 3 < p.length; i += 2) { const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); for (let t = 0; t <= L; t += 25) { const u = t / (L || 1); occ.add(key(p[i] + (p[i + 2] - p[i]) * u, p[i + 1] + (p[i + 3] - p[i + 1]) * u)); } } }
    const near = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (occ.has(key(x + i * C, z + j * C))) return true; return false; };
    const ext = Math.min(3800, (GEO.worldExt ?? 4000) - 300), cand = [];
    for (let x = -ext; x <= ext; x += 120) for (let z = -ext; z <= ext; z += 120) {
      if (Math.hypot(x, z) > ext || near(x, z)) continue;
      if (portal && Math.hypot(x - portal.x, z - portal.z) < 450) continue;
      let wood = 0, lo = 1e9, hi = -1e9;
      for (let k = 0; k < 7; k++) { const a = k * 0.8976, r = k ? 26 : 0, h = g(x + Math.cos(a) * r, z + Math.sin(a) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); if (forestCode(x + Math.cos(a) * r, z + Math.sin(a) * r)) wood++; }
      if (wood || hi - lo > 9) continue;
      const h0 = g(x, z); let ring = 0;
      for (let k = 0; k < 8; k++) ring += g(x + Math.cos(k * 0.785) * 220, z + Math.sin(k * 0.785) * 220) / 8;
      cand.push({ x, z, prom: h0 - ring - 0.4 * (hi - lo) });
    }
    cand.sort((a, b) => b.prom - a.prom);
    const R = rng(1234), out = [];
    for (const c of cand) {
      if (out.length >= n) break;
      if (c.prom < 4) break;
      if ([...taken, ...out].some(o => Math.hypot(o.x - c.x, o.z - c.z) < 900)) continue;
      // (V134: 26-34 m across the corners, room inside for the keep with its outer stair and a stair up to the walls)
      out.push({ x: c.x + (R() - 0.5) * 30, z: c.z + (R() - 0.5) * 30, R: 26 + R() * 8, rot: R() * Math.PI * 2, seed: Math.floor(R() * 1e9), ruin: R() < 0.3 });
    }
    return out;
  }

  // ---- building helpers: into the current castle's merges, colliders, walked surfaces ----
  // a box in frame F: local x0..x1 (across), z0..z1 (along), world heights y0..y1; drawn in material k (null: not drawn);
  // solid if col
  _bx(F, k, x0, x1, y0, y1, z0, z1, col = false) {
    if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3 || z1 - z0 < 1e-3) return;
    const lx = (x0 + x1) / 2, lz = (z0 + z1) / 2, wx = F.X(lx, lz), wz = F.Z(lx, lz);
    if (k) this.M[k].add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), M4(wx, (y0 + y1) / 2, wz, F.rot));
    if (col) this._box(wx, wz, (x1 - x0) / 2, (z1 - z0) / 2, F.rot, y0, y1);
  }
  // a geometry placed in frame F at local (lx, y, lz), turned by ry (and pitched rx, rolled rz) in the frame
  _g(F, k, geo, lx, y, lz, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) { this.M[k].add(geo, M4(F.X(lx, lz), y, F.Z(lx, lz), F.rot + ry, sx, sy, sz, rx, rz)); }
  // a walked surface in frame F: flat (ax 0) or rising along local x (ax 1: h0 at x0, h1 at x1) or z (ax 2); tol: how
  // far below the feet it may be found (one walks up onto it from there: a stair's more, a frame's dt)
  _sf(F, x0, x1, z0, z1, h0, h1 = h0, ax = 0, tol = 0.6) {
    const lx = (x0 + x1) / 2, lz = (z0 + z1) / 2;
    this.C.surf.push({ cx: F.X(lx, lz), cz: F.Z(lx, lz), ex: F.cs, ez: -F.sn, fx: F.sn, fz: F.cs, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, h0, h1, ax, tol });
  }
  _box(x, z, hw, hd, rot, y0, y1) {
    const W = this.world;
    if (!W) return null;
    const b = W.addStatic(new W.Box(x, z, hw, hd, rot, y0, y1, 'castle'));
    this.boxes.push(b);
    return b;
  }
  // a stone wall thin across local x (x0..x1) running along z (z0..z1), y0..y1, with openings [{ z0, z1, y0, y1 }]
  _wallZ(F, x0, x1, z0, z1, y0, y1, doors = []) {
    const cuts = [...new Set([z0, z1, ...doors.flatMap(d => [d.z0, d.z1])])].filter(c => c >= z0 && c <= z1).sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const za = cuts[i], zb = cuts[i + 1], zm = (za + zb) / 2;
      const ds = doors.filter(d => d.z0 < zm && d.z1 > zm).sort((a, b) => a.y0 - b.y0);
      let y = y0;
      for (const d of ds) { this._bx(F, 'stone', x0, x1, y, d.y0, za, zb, true); y = d.y1; }
      this._bx(F, 'stone', x0, x1, y, y1, za, zb, true);
    }
  }
  // a torch in its sconce on a wall: at local (lx, y, lz) on the face, pointing out along local yaw `face`; its light
  _torch(F, lx, y, lz, face, w = 5) {
    const sx = Math.sin(face), sz = Math.cos(face);
    this._g(F, 'iron', new THREE.BoxGeometry(0.06, 0.06, 0.34), lx + sx * 0.17, y, lz + sz * 0.17, face);
    this._g(F, 'iron', new THREE.CylinderGeometry(0.07, 0.05, 0.08, 8), lx + sx * 0.3, y + 0.02, lz + sz * 0.3);
    this._g(F, 'wood', new THREE.CylinderGeometry(0.035, 0.028, 0.55, 6), lx + sx * 0.25, y + 0.2, lz + sz * 0.25, face, 0.32);
    this._fire(F, lx + sx * 0.33, y + 0.47, lz + sz * 0.33, 0.24, 0.5, 2, face + 0.4);
    this._lamp(F.X(lx + sx * 0.5, lz + sz * 0.5), y + 0.65, F.Z(lx + sx * 0.5, lz + sz * 0.5), w);
  }
  _lamp(x, y, z, w) { this.C.lamps.push([x, y, z, w, Math.random() * 6.28]); }
  _fire(F, lx, y, lz, w, h, n = 2, ry = 0) {
    for (let j = 0; j < n; j++) this._g(F, 'flame', new THREE.PlaneGeometry(w, h), lx, y + h * 0.42, lz, ry + j * Math.PI / n);
  }
  // a candle with its flame (no light of its own: the hall's fires are lamps enough)
  _candle(F, lx, y, lz, h = 0.22) {
    this._g(F, 'cream', new THREE.CylinderGeometry(0.03, 0.032, h, 6), lx, y + h / 2, lz);
    this._fire(F, lx, y + h, lz, 0.05, 0.12, 2, lx * 3.1);
  }
  // a banner hanging on a wall: blue, the golden sun, a gold rod over it; centre (lx, lz) on the face, facing local yaw ry
  _banner(F, lx, lz, ry, y1, w, h) {
    const sx = Math.sin(ry), sz = Math.cos(ry);
    this._g(F, 'blue', new THREE.PlaneGeometry(w, h), lx + sx * 0.04, y1 - h / 2, lz + sz * 0.04, ry);
    this._g(F, 'gold', new THREE.ShapeGeometry(sunShape(w * 0.3)), lx + sx * 0.06, y1 - h * 0.36, lz + sz * 0.06, ry);
    this._g(F, 'gold', new THREE.PlaneGeometry(w, 0.12), lx + sx * 0.06, y1 - h + 0.1, lz + sz * 0.06, ry);
    this._g(F, 'iron', new THREE.CylinderGeometry(0.03, 0.03, w + 0.3, 6), lx + sx * 0.08, y1 + 0.03, lz + sz * 0.08, ry, 0, Math.PI / 2);
  }
  // a slit window from within: its narrow light (the sky's: by day pale, by night faint)
  _slitIn(F, lx, y, lz, ry, h = 1.3) { this._g(F, 'glow', new THREE.PlaneGeometry(0.16, h), lx + Math.sin(ry) * 0.012, y, lz + Math.cos(ry) * 0.012, ry); }
  _slitOut(F, lx, y, lz, ry, h = 1.5) { this._g(F, 'dark', new THREE.BoxGeometry(0.22, h, 0.06), lx + Math.sin(ry) * 0.02, y, lz + Math.cos(ry) * 0.02, ry); }

  // ---- the castle itself ----
  _build(S) {
    const R = rng(S.seed), g = this.groundAt, great = !!S.great, ruin = !!S.ruin;
    this.M = {}; for (const k in this.mats) this.M[k] = new Merge();
    const C = this.C = { x: S.x, z: S.z, R: S.R, great, ruin, surf: [], lamps: [], door: null, port: null, keepIn: null, meshes: [], top: 0, keep: 0, gate: null,
      walls: [], wstairs: [], kTour: null, gateAt: null };
    // its plan: a ring of corners (6 for the great one, 4-5 for the others), a little irregular
    const nV = great ? 6 : 4 + (R() < 0.35 ? 1 : 0), V = [];
    for (let k = 0; k < nV; k++) {
      const a = S.rot + Math.PI / nV + (k / nV) * Math.PI * 2 + (R() - 0.5) * 0.25, r = S.R * (0.85 + R() * 0.2);
      V.push([S.x + Math.sin(a) * r, S.z + Math.cos(a) * r]);
    }
    const wallH = great ? 13 : 8 + R() * 3, wallT = great ? 3.2 : 2.4, towR = great ? 5 : 3.2 + R() * 0.8;
    C.clearR = Math.max(...V.map(([x, z]) => Math.hypot(x - S.x, z - S.z))) + towR * 1.1 + 1.5;      // (the ring all of it stands in)
    let top = -1e9;                                   // (the walk's level: over the highest ground of the walls)
    for (let k = 0; k < nV; k++) { const [ax, az] = V[k], [bx, bz] = V[(k + 1) % nV]; for (let t = 0; t <= 1; t += 0.1) top = Math.max(top, g(ax + (bx - ax) * t, az + (bz - az) * t)); }
    top += wallH;
    C.top = top;
    // the gate: in the wall that faces S.rot (toward the cross / the way up), in its middle
    let gateK = 0, gd = -2;
    for (let k = 0; k < nV; k++) { const [ax, az] = V[k], [bx, bz] = V[(k + 1) % nV], mx = (ax + bx) / 2 - S.x, mz = (az + bz) / 2 - S.z, l = Math.hypot(mx, mz) || 1, d = (mx * Math.sin(S.rot) + mz * Math.cos(S.rot)) / l; if (d > gd) { gd = d; gateK = k; } }
    C.gate = V[gateK];
    // the walk: its walked band across the wall's top (the outer parapet 0.6 m, the inner 0.4 m), the towers' rooms on
    // it (RH high), the stair up from the courtyard on the wall(s) across from the gate
    const RH = great ? 3.0 : 2.7, wt = great ? 1.2 : 0.9;
    const stairK = ruin ? [] : great ? [(gateK + 2) % nV, (gateK + 4) % nV] : [(gateK + Math.floor(nV / 2)) % nV];
    for (let k = 0; k < nV; k++) {
      const [ax, az] = V[k], [bx, bz] = V[(k + 1) % nV], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      const F = new Frame(ax, az, Math.atan2(ux, uz));
      // (outward: local +x or -x; checked against the middle)
      const out = (F.X(1, L / 2) - S.x) * F.cs + (F.Z(1, L / 2) - S.z) * (-F.sn) > 0 ? 1 : -1;
      C.walls.push({ F, out, L, k });
      this._wall(F, out, L, k === gateK, top, wallT, towR, great, ruin, R, stairK.includes(k));
    }
    // the towers at the corners: round, a little battered, over the walls; a room at the walk's level (its doors to the
    // walks either side) for the whole ones; a slate cone or battlements; slits
    for (let k = 0; k < nV; k++) this._tower(V, k, nV, top, towR, wt, RH, great, ruin, R);
    // the keep
    this._keep(S, top, great, ruin, R);
    this.list.push(C);
    // its meshes (stone and slate cast shadows in that world: setWorld)
    for (const k in this.M) {
      if (this.M[k].empty) continue;
      const mesh = new THREE.Mesh(this.M[k].geometry(), this.mats[k]);
      mesh.castShadow = false; mesh.receiveShadow = k !== 'flame' && k !== 'glow'; mesh.visible = false; mesh.userData.noAO = true;
      this.scene.add(mesh); this.meshes.push(mesh); C.meshes.push(mesh);
      if (k === 'stone' || k === 'slate') this.casters.push(mesh);
    }
    this.M = null; this.C = null;
  }

  // a curtain wall from corner to corner (frame: origin the corner, z along the wall); its walk and battlements
  _wall(F, out, L, isGate, top, wallT, towR, great, ruin, R, stair) {
    const g = this.groundAt, xo = (n0, n1) => out > 0 ? [n0, n1] : [-n1, -n0];   // (outward n -> local x range)
    const gw = 4.8, th = great ? 4.6 : 3.4;
    // where the wall meets the towers' surfaces (whole castles: ends at them; ruins: into them, as V134 had them)
    const e0 = ruin ? towR * 0.6 : Math.sqrt(towR * towR - (wallT / 2) ** 2);
    const pieces = isGate ? [[e0, L / 2 - (ruin ? gw / 2 : gw / 2 + th)], [L / 2 + (ruin ? gw / 2 : gw / 2 + th), L - e0]] : [[e0, L - e0]];
    for (const [s0, s1] of pieces) {
      if (s1 - s0 < 1) continue;
      let lo = 1e9; for (let t = s0; t <= s1; t += 3) lo = Math.min(lo, g(F.X(0, t), F.Z(0, t)));
      let tp = top;
      if (ruin && R() < 0.5) tp = lo + (top - lo) * (0.35 + R() * 0.4);
      const base = lo - 2;
      this._bx(F, 'stone', -wallT / 2, wallT / 2, base, tp, s0, s1, true);
      if (ruin) {
        // merlons on the outer edge (a ruin's missing in places)
        for (let t = s0 + 1.1; t < s1 - 0.6; t += 2.2) {
          if (R() < 0.35) continue;
          const [x0, x1] = xo(wallT / 2 - 0.6, wallT / 2); this._bx(F, 'stone', x0, x1, tp, tp + 1.1, t - 0.55, t + 0.55);
        }
      }
      // a few dark arrow slits on the outer face
      for (let t = s0 + 3; t < s1 - 2; t += 7) this._slitOut(F, out * (wallT / 2), base + (tp - base) * 0.62, t, out > 0 ? Math.PI / 2 : -Math.PI / 2);
    }
    if (isGate) this._gate(F, out, L, top, wallT, great, ruin);
    if (ruin) return;
    // the walk: the battlements' breastwork on the outer edge (1.0 m) with merlons over it (1.0 m, every 2.2 m), a low
    // parapet on the inner edge (0.9 m; open where the stair from the courtyard comes up), all solid; the band walked
    const u0 = Math.sqrt(Math.max(0, towR * towR - (wallT / 2) ** 2)) - 0.04, u1 = L - u0;
    const gtA = L / 2 - gw / 2 - th, gtB = L / 2 + gw / 2 + th;           // (the gatehouse's towers along the wall)
    const [ox0, ox1] = xo(wallT / 2 - 0.6, wallT / 2), [ix0, ix1] = xo(-wallT / 2, -wallT / 2 + 0.4);
    this._bx(F, 'stone', ox0, ox1, top, top + 1.0, u0, u1, false);
    this._box(F.X((ox0 + ox1) / 2, (u0 + u1) / 2), F.Z((ox0 + ox1) / 2, (u0 + u1) / 2), 0.3, (u1 - u0) / 2, F.rot, top, top + 2.0);
    for (let t = u0 + 0.6; t < u1 - 0.5; t += 2.2) {
      if (isGate && t > gtA - 0.6 && t < gtB + 0.6) continue;
      this._bx(F, 'stone', ox0, ox1, top + 1.0, top + 2.0, t - 0.55, Math.min(u1, t + 0.55));
    }
    let gap = null;
    if (stair) gap = this._wallStair(F, out, L, top, wallT, towR, great);
    const inner = gap ? [[u0, gap[0]], [gap[1], u1]] : [[u0, u1]];
    for (const [a, b] of inner) if (b - a > 0.05) this._bx(F, 'stone', ix0, ix1, top, top + 0.9, a, b, true);
    this._sf(F, -wallT / 2, wallT / 2, 0, L, top);
  }

  // the stair from the courtyard up to the walk, against the wall's inner face: a straight flight of stone steps (a low
  // parapet on its open side), a landing at the walk's level; it starts where it meets the ground. Returns the walk's
  // inner parapet's opening (along the wall) or null
  _wallStair(F, out, L, top, wallT, towR, great) {
    const g = this.groundAt, wS = great ? 2.2 : 1.7, ld = 2.6;
    const n0 = -wallT / 2 - wS, n1 = -wallT / 2;                  // (inward of the wall)
    const X = (n) => out * n, xr = (a, b) => out > 0 ? [a, b] : [-b, -a];
    const ga = (u, n) => g(F.X(X(n), u), F.Z(X(n), u));
    const uLow = towR + 1.2, uHi = L - towR - 1.0 - ld;           // (clear of the towers at both ends)
    if (uHi - uLow < 6) return null;
    // as gentle as it can be in the room there is (at most 1:1)
    let tLow = 1e9; for (let u = uLow; u <= uHi; u += 1) tLow = Math.min(tLow, ga(u, (n0 + n1) / 2));
    const rise = top - tLow, slope = Math.max(0.62, rise / (uHi - uLow));
    if (slope > 1.02) return null;
    const uL = Math.min(uHi, uLow + rise / slope);                 // (the landing's near end: the flight's top)
    // down from the top, step by step, until the ground is met
    const steps = [];
    let u = uL, h = top;
    while (u > uLow - 0.01) {
      const ua = u - 0.3, hn = h - slope * 0.3;
      const tg = Math.max(ga(ua, n0), ga(ua, n1), ga(u, (n0 + n1) / 2));
      steps.push([ua, u, h - slope * 0.15]);
      u = ua; h = hn;
      if (h <= tg + 0.08) break;
    }
    const uS = u, hS = Math.max(h, ga(uS, (n0 + n1) / 2));
    let base = 1e9; for (let t = uS; t <= uL + ld; t += 1) base = Math.min(base, ga(t, n0), ga(t, n1));
    base -= 0.6;
    const [sx0, sx1] = xr(n0, n1), [px0, px1] = xr(n0, n0 + 0.35);
    for (const [a, b, ht] of steps) this._bx(F, 'stone', sx0, sx1, base, ht, a, b);
    this._bx(F, 'stone', sx0, sx1, base, top, uL, uL + ld);
    // the parapet on the open side: stepped with the flight, then along the landing and across its end
    for (let i = 0; i < steps.length; i += 3) {
      const j = Math.min(i + 2, steps.length - 1), a = steps[j][0], b = steps[i][1], ht = steps[i][2];
      this._bx(F, 'stone', px0, px1, steps[j][2] - 0.05, ht + 0.9, a, b);
      this._box(F.X((px0 + px1) / 2, (a + b) / 2), F.Z((px0 + px1) / 2, (a + b) / 2), 0.175, (b - a) / 2, F.rot, base, ht + 0.9);
    }
    this._bx(F, 'stone', px0, px1, top, top + 0.9, uL, uL + ld);
    this._bx(F, null, px0, px1, base, top + 0.9, uL, uL + ld, true);
    this._bx(F, 'stone', sx0, sx1, top, top + 0.9, uL + ld - 0.35, uL + ld);
    this._bx(F, null, sx0, sx1, base, top + 0.9, uL + ld - 0.35, uL + ld, true);
    // walked: the flight (rising along the wall), the landing (to the walk through the parapet's opening)
    const [wx0, wx1] = xr(n0 + 0.35, n1);
    const nm = (n0 + 0.35 + n1) / 2, P = (n, u) => [F.X(X(n), u), F.Z(X(n), u)];
    this.C.wstairs.push({ foot: P(nm, uS - 1.2), top: P(nm, uL - 0.4), landing: P(nm, uL + 1.0), walk: P(-0.1, uL + 1.0), L, F, out, hS, uS });
    this._sf(F, wx0, wx1, uS, uL, hS, top, 2, 1.6);
    this._sf(F, wx0, wx1, uL, uL + ld - 0.35, top);
    return [uL - 0.1, uL + ld - 0.35];
  }

  // a corner tower: whole - its lower part solid up to the walk, a room at the walk's level with a door to each walk,
  // more masonry over it, a slate cone (finial) or battlements; ruin - solid, broken
  _tower(V, k, nV, top, towR, wt, RH, great, ruin, R) {
    const g = this.groundAt, [x, z] = V[k], M = this.M;
    const gl = Math.min(g(x, z), g(x + towR, z), g(x - towR, z), g(x, z + towR), g(x, z - towR)) - 2;
    let tt = top + (great ? 6 : 3.5 + R() * 2);
    if (ruin && R() < 0.4) tt = gl + (tt - gl) * (0.4 + R() * 0.3);
    if (!ruin) tt = Math.max(tt, top + RH + 0.8);
    const slits = (y0, y1) => { for (let j = 0; j < 2; j++) { const a = R() * Math.PI * 2, y = y0 + (y1 - y0) * (0.35 + 0.3 * j); if (y1 - y0 > 3) M.dark.add(new THREE.BoxGeometry(0.18, 1.3, 0.1), M4(x + Math.sin(a) * (towR + 0.02), y, z + Math.cos(a) * (towR + 0.02), a)); } };
    if (ruin) {
      M.stone.add(new THREE.CylinderGeometry(towR, towR * 1.08, tt - gl, 20), M4(x, (tt + gl) / 2, z));
      this._box(x, z, towR * 0.88, towR * 0.88, 0, gl, tt);
      slits(gl, tt);
    } else {
      // below the walk
      M.stone.add(new THREE.CylinderGeometry(towR, towR * 1.08, top - 0.01 - gl, 20), M4(x, (top - 0.01 + gl) / 2, z));
      this._box(x, z, towR * 0.88, towR * 0.88, 0, gl, top);
      slits(gl, top);
      // the room: its wall in two arcs between the doors (toward the corners either side, where the walks come in)
      const [px, pz] = V[(k + nV - 1) % nV], [qx, qz] = V[(k + 1) % nV];
      let a1 = Math.atan2(qx - x, qz - z), a2 = Math.atan2(px - x, pz - z);
      if (a2 < a1) a2 += Math.PI * 2;
      const half = Math.asin(Math.min(0.9, (great ? 1.3 : 0.92) / towR)), ri = towR - wt;
      const arcs = [[a1 + half, a2 - half], [a2 + half, a1 + Math.PI * 2 - half]];
      for (const [s, e] of arcs) {
        if (e - s < 0.05) continue;
        const seg = Math.max(2, Math.round((e - s) / (Math.PI * 2) * 24));
        M.stone.add(new THREE.CylinderGeometry(towR, towR, RH, seg, 1, true, s, e - s), M4(x, top + RH / 2, z));
        M.stone.add(new THREE.CylinderGeometry(ri, ri, RH, seg, 1, true, s, e - s), M4(x, top + RH / 2, z), true);
        // its stones solid: tangent slabs along the arc
        const n = Math.ceil((e - s) / 0.45), d = (e - s) / n;
        for (let j = 0; j < n; j++) { const ac = s + (j + 0.5) * d, rc = towR - wt / 2; this._box(x + Math.sin(ac) * rc, z + Math.cos(ac) * rc, towR * Math.sin(d / 2) + 0.06, wt / 2, ac, top, top + RH); }
        // the doors' jambs
        for (const a of [s, e]) M.stone.add(new THREE.BoxGeometry(0.06, RH, wt), M4(x + Math.sin(a) * (towR - wt / 2), top + RH / 2, z + Math.cos(a) * (towR - wt / 2), a));
      }
      // a slit and a torch in the room (by the wall, between the doors)
      const am = (a1 + a2) / 2 + Math.PI;
      M.glow.add(new THREE.PlaneGeometry(0.16, 1.1), M4(x + Math.sin(am) * (ri - 0.01), top + 1.6, z + Math.cos(am) * (ri - 0.01), am + Math.PI));
      // over the room
      M.stone.add(new THREE.CylinderGeometry(towR, towR, tt - (top + RH), 20), M4(x, (tt + top + RH) / 2, z));
      this._box(x, z, towR * 0.88, towR * 0.88, 0, top + RH, tt);
      slits(top + RH, tt);
      // walked: its floor (the walks' bands cross it too)
      this.C.surf.push({ cx: x, cz: z, ex: 1, ez: 0, fx: 0, fz: 1, hx: ri, hz: ri, h0: top, h1: top, ax: 0, tol: 0.6 });
    }
    const cone = !ruin && (great || R() < 0.55);
    if (cone) {
      M.stone.add(new THREE.CylinderGeometry(towR * 1.12, towR, 0.8, 20), M4(x, tt + 0.4, z));
      M.slate.add(new THREE.ConeGeometry(towR * 1.2, towR * 2.1, 20, 1, true), M4(x, tt + 0.8 + towR * 1.05, z));
      M.iron.add(new THREE.CylinderGeometry(0.06, 0.1, 2.2, 6), M4(x, tt + 0.8 + towR * 2.1 + 1.0, z));
    } else {
      const nm = Math.max(6, Math.round((2 * Math.PI * towR) / 2.2));
      for (let j = 0; j < nm; j += ruin && R() < 0.3 ? 2 : 1) { const a = (j / nm) * Math.PI * 2; M.stone.add(new THREE.BoxGeometry(1.1, 1.1, 0.6), M4(x + Math.sin(a) * (towR - 0.3), tt + 0.55, z + Math.cos(a) * (towR - 0.3), a)); }
    }
  }

  // the gatehouse: two square towers flanking a vaulted passage through the wall (a corridor through each at the
  // walk's level, the walk carried over the passage), the portcullis in its groove (raised; E lowers it), the wooden
  // gates folded back, a torch either side, two guards before it
  _gate(F, out, L, top, wallT, great, ruin) {
    const g = this.groundAt, gw = 4.8, th = great ? 4.6 : 3.4, gh = 5.2, uc = L / 2, RH = great ? 3.0 : 2.7;
    const xr = (a, b) => out > 0 ? [a, b] : [-b, -a], X = (n) => out * n;
    const gl = g(F.X(0, uc), F.Z(0, uc));
    const nd = wallT + 2.4, nC = 0.6, n0 = nC - nd / 2, n1 = nC + nd / 2;
    const t = top + (great ? 5 : 3.6);
    const c0 = -wallT / 2 + 0.4, c1 = wallT / 2 - 0.6;                   // (the corridor: the walk's band)
    for (const s of [-1, 1]) {
      const ua = s > 0 ? uc + gw / 2 : uc - gw / 2 - th, ub = ua + th;
      let b = 1e9; for (const [nn, uu] of [[n0, ua], [n1, ua], [n0, ub], [n1, ub]]) b = Math.min(b, g(F.X(X(nn), uu), F.Z(X(nn), uu)));
      b -= 2;
      const [x0, x1] = xr(n0, n1);
      if (ruin) this._bx(F, 'stone', x0, x1, b, t, ua, ub, true);
      else {
        this._bx(F, 'stone', x0, x1, b, top, ua, ub, true);
        const [la0, la1] = xr(n0, c0), [lb0, lb1] = xr(c1, n1), [cx0, cx1] = xr(c0, c1);
        this._bx(F, 'stone', la0, la1, top, t, ua, ub, true);
        this._bx(F, 'stone', lb0, lb1, top, t, ua, ub, true);
        this._bx(F, 'stone', cx0, cx1, top + RH, t, ua, ub, true);
        // a torch on its face by the passage, outside
        this._torch(F, X(n1), gl + 3.0, uc + s * (gw / 2 + 0.5), out > 0 ? Math.PI / 2 : -Math.PI / 2, 6);
      }
      for (let u = ua + 0.6; u <= ub - 0.5; u += 1.6) { const [mx0, mx1] = xr(n1 - 0.6, n1); this._bx(F, 'stone', mx0, mx1, t, t + 1.1, u - 0.5, u + 0.5); }
      for (let nn = n0 + 0.6; nn <= n1 - 0.5; nn += 1.6) { const [mx0, mx1] = xr(nn - 0.5, nn + 0.5); this._bx(F, 'stone', mx0, mx1, t, t + 1.1, s > 0 ? ub - 0.6 : ua, s > 0 ? ub : ua + 0.6); }
    }
    // over the passage: the wall carried across from the vault's crown up to the walk
    this._bx(F, 'stone', -wallT / 2, wallT / 2, gl + gh, top, uc - gw / 2, uc + gw / 2);
    this._bx(F, 'dark', -wallT / 2 + 0.1, wallT / 2 - 0.1, gl + gh - 0.4, gl + gh, uc - gw / 2 + 0.1, uc + gw / 2 - 0.1);
    // the wooden gates folded back against the passage's sides
    for (const s of [-1, 1]) { const [x0, x1] = xr(-0.6 - (gw / 2 - 0.2) / 2, -0.6 + (gw / 2 - 0.2) / 2); this._bx(F, 'wood', x0, x1, gl, gl + gh - 0.4, uc + s * (gw / 2 - 0.1) - 0.075, uc + s * (gw / 2 - 0.1) + 0.075); }
    if (ruin) {
      // (the ruin's portcullis rusted up in its groove)
      for (let u = -gw / 2 + 0.35; u < gw / 2 - 0.2; u += 0.45) this._g(F, 'iron', new THREE.BoxGeometry(0.08, 1.6, 0.08), X(wallT / 2 - 0.3), gl + gh + 0.4, uc + u);
      return;
    }
    // the portcullis: oak-and-iron grid in a groove near the outer face; raised it shows its teeth under the vault
    const P = new Merge();
    for (let u = -gw / 2 + 0.25; u < gw / 2 - 0.1; u += 0.42) {
      P.add(new THREE.BoxGeometry(0.09, gh + 0.3, 0.09), M4(0, (gh + 0.3) / 2, u));
      P.add(new THREE.ConeGeometry(0.07, 0.3, 4), M4(0, -0.12, u, 0, 1, 1, 1, Math.PI));
    }
    for (let y = 0.5; y < gh; y += 0.6) P.add(new THREE.BoxGeometry(0.11, 0.08, gw - 0.2), M4(0, y, 0));
    const grid = new THREE.Mesh(P.geometry(), this.mats.iron);
    grid.castShadow = false; grid.receiveShadow = true; grid.visible = false; grid.userData.noAO = true;
    const nP = wallT / 2 - 0.35, px = F.X(X(nP), uc), pz = F.Z(X(nP), uc);
    grid.position.set(px, gl + gh - 0.75, pz); grid.rotation.y = F.rot;
    this.scene.add(grid); this.meshes.push(grid); this.C.meshes.push(grid);
    const [bx0, bx1] = xr(nP - 0.22, nP + 0.22);
    const box = this._box(F.X((bx0 + bx1) / 2, uc), F.Z((bx0 + bx1) / 2, uc), (bx1 - bx0) / 2, gw / 2, F.rot, gl - 3, gl + gh);
    this.C.port = { mesh: grid, box, k: 0, to: 0, y0: gl, y1: gl + gh - 0.75, x: F.X(0, uc), z: F.Z(0, uc), gl };
    this.C.gateAt = { x: F.X(0, uc), z: F.Z(0, uc), ox: out * F.cs, oz: -out * F.sn, gl };
    // the guards: two before the gate, either side of the way in, facing out
    const yaw = Math.atan2(out * F.cs, -out * F.sn);
    for (const s of [-1, 1]) this.guards.push({ x: F.X(X(n1 + 1.4), uc + s * 1.9), z: F.Z(X(n1 + 1.4), uc + s * 1.9), yaw });
  }

  // ---- the keep: on the highest ground near the middle, its front (the door) toward the gate ----
  _keep(S, top, great, ruin, R) {
    const g = this.groundAt, M = this.M, C = this.C;
    let kx = S.x, kz = S.z, kh = -1e9;
    const rr = S.R * (great ? 0.15 : ruin ? 0.3 : 0.1);
    for (let k = 0; k < 9; k++) { const x = S.x + (k ? Math.cos(k * 0.785) * rr : 0), z = S.z + (k ? Math.sin(k * 0.785) * rr : 0), h = g(x, z); if (h > kh) { kh = h; kx = x; kz = z; } }
    const kr = S.rot, F = new Frame(kx, kz, kr), gF = (lx, lz) => g(F.X(lx, lz), F.Z(lx, lz));
    if (ruin) {
      // (the ruin's keep: a shell broken off at three-fifths of its height, as V134 had it)
      const kw = 9 + R() * 3, kd = 8 + R() * 2, hx = kw / 2, hz = kd / 2;
      const kb = Math.min(gF(-hx, -hz), gF(hx, -hz), gF(-hx, hz), gF(hx, hz)) - 2, kt = kb + (top + 9 + R() * 5 - kb) * 0.6;
      this._bx(F, 'stone', -hx, hx, kb, kt, -hz, hz, true);
      for (const [fx, fz, w, ry] of [[0, hz, kw, 0], [0, -hz, kw, Math.PI], [hx, 0, kd, Math.PI / 2], [-hx, 0, kd, -Math.PI / 2]])
        for (let y = kb + 6; y < kt - 3; y += 6) for (let u = -w / 2 + 2.5; u <= w / 2 - 2.5; u += 3.5) this._slitOut(F, fx + (ry === 0 || ry === Math.PI ? u : 0), y, fz + (ry === 0 || ry === Math.PI ? 0 : u), ry, 1.6);
      C.keep = kt;
      return;
    }
    // its measures: the great one 16 x 22 m, 22 m to the roof (the hall 8 m high, then 7, 7); the others ~10.5 x 14.5,
    // 13.5 m (4.5 a floor). The side walls thick enough to hold a stair: skin, passage, skin
    const hx = great ? 8 : 5 + R() * 0.8, hz = great ? 11 : 7 + R() * 0.6;
    const skin = great ? 1.0 : 0.8, PW = great ? 1.2 : 1.0, TS = 2 * skin + PW, TF = great ? 2.0 : 1.6;
    const ix = hx - TS, iz = hz - TF, SLAB = great ? 0.6 : 0.5;
    const LV = great ? [8, 7, 7] : [4.5, 4.5, 4.5];
    // the hall's floor over the highest ground under the keep (the grass stays under it), its outer stair down to the ground
    let gmax = -1e9, gmin = 1e9;
    for (let lx = -hx; lx <= hx + 0.01; lx += 2) for (let lz = -hz; lz <= hz + 0.01; lz += 2) { const h = gF(lx, lz); gmax = Math.max(gmax, h); gmin = Math.min(gmin, h); }
    const F0 = gmax + 1.5, F1 = F0 + LV[0], F2 = F1 + LV[1], RF = F2 + LV[2], Fl = [F0, F1, F2];
    const kb = gmin - 2.5;
    C.keep = RF + 2;
    const DWd = great ? 1.2 : 0.9, DH = great ? 3.4 : 2.8;
    // the stairs in the walls: up from the hall (left wall, rising toward the back), to the next floor (right wall,
    // rising toward the front), to the roof (left again, over the first)
    const Lb = great ? 3.0 : 2.2, Lt = great ? 2.4 : 2.0, pd = great ? 0.6 : 0.5, cH = great ? 2.8 : 2.6, lH = great ? 3.1 : 2.9, dH = great ? 2.6 : 2.4;
    const P = [{ s: -1, a: F0, b: F1, dir: -1 }, { s: 1, a: F1, b: F2, dir: 1 }, { s: -1, a: F2, b: RF, dir: -1, roof: true }];
    for (const p of P) {
      p.x0 = p.s < 0 ? -hx + skin : hx - skin - PW; p.x1 = p.x0 + PW;
      // the landings: the bottom one at the end it rises from, the top one at the other
      p.zb = p.dir < 0 ? [iz - Lb, iz] : [-iz, -iz + Lb]; p.zt = p.dir < 0 ? [-iz, -iz + Lt] : [iz - Lt, iz];
      p.zfa = p.dir < 0 ? iz - Lb : -iz + Lb; p.zfb = p.dir < 0 ? -iz + Lt : iz - Lt;   // (the flight from zfa (low) to zfb (high))
      p.h = (z) => { const t = (z - p.zfa) / (p.zfb - p.zfa); return t <= 0 ? p.a : t >= 1 ? p.b : p.a + (p.b - p.a) * t; };
      p.c = (z) => { const t = (z - p.zfa) / (p.zfb - p.zfa); return t <= 0 ? p.a + lH : t >= 1 ? p.b + lH : p.h(z) + cH; };
      p.db = [(p.zb[0] + p.zb[1]) / 2 - pd, (p.zb[0] + p.zb[1]) / 2 + pd]; p.dt = [(p.zt[0] + p.zt[1]) / 2 - pd, (p.zt[0] + p.zt[1]) / 2 + pd];
    }
    // walls: the front (its door), the back, the side walls' outer skins, their inner skins (the stairs' doors)
    const yW = RF - SLAB;
    {
      // (the front and the back in a frame turned a quarter, so that their length runs along its z: there local x is the
      // keep's -z and local z the keep's x)
      const Fq = new Frame(kx, kz, kr + Math.PI / 2);
      this._wallZ(Fq, iz, hz, -hx, hx, kb, yW, []);
      this._wallZ(Fq, -hz, -iz, -hx, hx, kb, yW, [{ z0: -DWd, z1: DWd, y0: F0, y1: F0 + DH }]);
    }
    for (const s of [-1, 1]) {
      const xa = s < 0 ? -hx : hx - skin, xb = xa + skin;
      this._bx(F, 'stone', xa, xb, kb, yW, -iz, iz, true);
      const doors = [];
      for (const p of P) if (p.s === s) { doors.push({ z0: p.db[0], z1: p.db[1], y0: p.a, y1: p.a + dH }); if (!p.roof) doors.push({ z0: p.dt[0], z1: p.dt[1], y0: p.b, y1: p.b + dH }); }
      const ya = s < 0 ? -ix - skin : ix;
      this._wallZ(F, ya, ya + skin, -iz, iz, kb, yW, doors);
      // the passages' fill: stone below each stair's steps, between one's vault and the next's steps (stepped, 0.3 m)
      const col = P.filter(p => p.s === s), x0 = col[0].x0, x1 = col[0].x1, dz = 0.3;
      let prev = null, runZ = -iz;
      const emit = (za, zb, iv) => { for (const [y0, y1] of iv) this._bx(F, 'stone', x0, x1, y0, y1, za, zb); };
      for (let z = -iz; z < iz - 1e-6; z += dz) {
        const zm = z + dz / 2, voids = col.map(p => [p.h(zm), p.roof && p.c(zm) > yW - 0.01 ? 1e9 : p.c(zm)]).sort((a, b) => a[0] - b[0]);
        const iv = []; let y = kb;
        for (const [va, vb] of voids) { if (va > y) iv.push([y, Math.min(va, yW)]); y = Math.max(y, vb); }
        if (y < yW) iv.push([y, yW]);
        const key = iv.map(v => v[0].toFixed(3) + ':' + v[1].toFixed(3)).join('|');
        if (prev && prev.key !== key) { emit(runZ, z, prev.iv); runZ = z; }
        if (!prev || prev.key !== key) prev = { key, iv };
      }
      emit(runZ, iz, prev.iv);
      // walked: each stair's landings and flight; the doorways through the inner skin
      for (const p of col) {
        this._sf(F, p.x0, p.x1, p.zb[0], p.zb[1], p.a);
        this._sf(F, p.x0, p.x1, p.zt[0], p.zt[1], p.b);
        this._sf(F, p.x0, p.x1, Math.min(p.zfa, p.zfb), Math.max(p.zfa, p.zfb), p.dir < 0 ? p.b : p.a, p.dir < 0 ? p.a : p.b, 2, 1.6);
        const dx0 = s < 0 ? -ix - skin - 0.05 : ix - 0.05;
        this._sf(F, dx0, dx0 + skin + 0.1, p.db[0], p.db[1], p.a);
        if (!p.roof) this._sf(F, dx0, dx0 + skin + 0.1, p.dt[0], p.dt[1], p.b);
        // a torch half-way up (on the outer skin's inner face), a slit by it
        const zm = (p.zfa + p.zfb) / 2, xf = s < 0 ? p.x0 : p.x1, zT = zm + 1.2 * p.dir;
        this._torch(F, xf, p.h(zT) + 1.6, zT, s < 0 ? Math.PI / 2 : -Math.PI / 2, 3.5);
        this._slitIn(F, xf, p.h(zm - 2 * p.dir) + 1.7, zm - 2 * p.dir, s < 0 ? Math.PI / 2 : -Math.PI / 2, 1.0);
        this._slitOut(F, s * hx, p.h(zm - 2 * p.dir) + 1.7, zm - 2 * p.dir, s < 0 ? -Math.PI / 2 : Math.PI / 2, 1.1);
      }
    }
    // the floors: the hall's flagged; the upper ones flagged on their oak boards, beamed under; the roof's slab (open
    // over the top stair's flight: hole)
    const top3 = P[2];
    let hz0 = 1e9, hz1 = -1e9;
    for (let z = -iz; z < iz - 1e-6; z += 0.3) { const zm = z + 0.15; if (top3.h(zm) < yW - 0.01 && top3.c(zm) > yW - 0.01) { hz0 = Math.min(hz0, z); hz1 = Math.max(hz1, z + 0.3); } }
    this._bx(F, 'floor', -ix, ix, F0 - SLAB, F0, -iz, iz);
    for (const Fk of [F1, F2]) {
      this._bx(F, 'floor', -ix, ix, Fk - 0.12, Fk, -iz, iz);
      this._bx(F, 'wood', -ix, ix, Fk - SLAB, Fk - 0.12, -iz, iz);
      for (let z = -iz + 1.1; z < iz - 0.5; z += 2.25) this._bx(F, 'oak', -ix, ix, Fk - SLAB - 0.34, Fk - SLAB, z - 0.16, z + 0.16);
    }
    // the roof slab: whole but for the stair's opening
    const tx0 = top3.x0, tx1 = top3.x1;
    const roofRects = [[-hx, tx0, -hz, hz], [tx1, hx, -hz, hz], [tx0, tx1, -hz, Math.min(hz0, hz1)], [tx0, tx1, Math.max(hz0, hz1), hz]];
    for (const [x0, x1, z0, z1] of roofRects) {
      if (x1 - x0 < 0.01 || z1 - z0 < 0.01) continue;
      this._bx(F, 'stone', x0, x1, RF - 0.18, RF, z0, z1);
      this._bx(F, 'wood', x0, x1, RF - SLAB, RF - 0.18, z0, z1);
      this._sf(F, x0, x1, z0, z1, RF);
    }
    // round the opening on the roof: a low parapet (but at its top, where one comes out)
    if (hz1 > hz0) {
      const zOut = top3.dir < 0 ? hz1 : hz0;                   // (the far end of the opening from the landing)
      const sx = top3.s;
      const xin = sx < 0 ? [tx1, tx1 + 0.25] : [tx0 - 0.25, tx0], xout = sx < 0 ? [tx0 - 0.25, tx0] : [tx1, tx1 + 0.25];
      this._bx(F, 'stone', xin[0], xin[1], RF, RF + 0.95, hz0, hz1, true);
      this._bx(F, 'stone', xout[0], xout[1], RF, RF + 0.95, hz0, hz1, true);
      this._bx(F, 'stone', Math.min(xin[0], xout[0]), Math.max(xin[1], xout[1]), RF, RF + 0.95, zOut - (top3.dir < 0 ? 0 : 0.25), zOut + (top3.dir < 0 ? 0.25 : 0), true);
    }
    // the roof's battlements: the breastwork round its edge, merlons over it; the corner turrets corbelled out over the
    // corners under their cones
    const pT = 0.6;
    for (const [x0, x1, z0, z1, alongX] of [[-hx, hx, hz - pT, hz, true], [-hx, hx, -hz, -hz + pT, true], [-hx, -hx + pT, -hz, hz, false], [hx - pT, hx, -hz, hz, false]]) {
      this._bx(F, 'stone', x0, x1, RF, RF + 1.0, z0, z1);
      this._box(F.X((x0 + x1) / 2, (z0 + z1) / 2), F.Z((x0 + x1) / 2, (z0 + z1) / 2), (x1 - x0) / 2, (z1 - z0) / 2, kr, RF, RF + 2.1);
      const len = alongX ? x1 - x0 : z1 - z0;
      for (let u = 1.6; u < len - 1.5; u += 2.2) {
        if (alongX) this._bx(F, 'stone', x0 + u - 0.55, x0 + u + 0.55, RF + 1.0, RF + 2.0, z0, z1);
        else this._bx(F, 'stone', x0, x1, RF + 1.0, RF + 2.0, z0 + u - 0.55, z0 + u + 0.55);
      }
    }
    const tr = great ? 2.0 : 1.3, tH = great ? 4.5 : 3.0;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = F.X(sx * hx, sz * hz), z = F.Z(sx * hx, sz * hz);
      M.stone.add(new THREE.CylinderGeometry(tr, tr, tH + 3.5, 14), M4(x, RF - 3.5 + (tH + 3.5) / 2, z));
      M.stone.add(new THREE.ConeGeometry(tr, 1.8, 14, 1, true), M4(x, RF - 3.5 - 0.9, z, 0, 1, 1, 1, Math.PI));
      M.slate.add(new THREE.ConeGeometry(tr * 1.2, tr * 2.6, 14, 1, true), M4(x, RF + tH + tr * 1.3, z));
      M.iron.add(new THREE.CylinderGeometry(0.04, 0.07, 1.4, 6), M4(x, RF + tH + tr * 2.6 + 0.6, z));
      M.dark.add(new THREE.BoxGeometry(0.16, 1.0, 0.06), M4(F.X(sx * (hx + tr * 0.72), sz * (hz + tr * 0.72)), RF + tH * 0.5, F.Z(sx * (hx + tr * 0.72), sz * (hz + tr * 0.72)), kr + Math.atan2(sx, sz)));
      this._box(x, z, tr * 0.78, tr * 0.78, kr, RF - 5.5, RF + tH);
    }
    // the banner down the front over the door; slits on the outer faces at every floor
    const bw = great ? 4 : 2.6, bh = great ? 12 : 6.5;
    this._g(F, 'blue', new THREE.PlaneGeometry(bw, bh), 0, RF - 1.0 - bh / 2, hz + 0.12);
    this._g(F, 'gold', new THREE.ShapeGeometry(sunShape(bw * 0.32)), 0, RF - 1.0 - bh * 0.38, hz + 0.16);
    this._g(F, 'gold', new THREE.PlaneGeometry(bw, 0.35), 0, RF - 1.0 - bh + 0.17, hz + 0.16);
    for (let k = 0; k < 3; k++) {
      const y = Fl[k] + LV[k] * 0.55;
      for (const sx of [-1, 1]) {
        const lx = sx * (great ? 4.6 : 2.6);
        if (!(Math.abs(lx) < bw / 2 + 0.6 && y > RF - 1 - bh)) this._slitOut(F, lx, y, hz, 0);
        this._slitOut(F, lx, y, -hz, Math.PI);
        this._slitIn(F, lx * 0.8, y, iz, Math.PI); this._slitIn(F, lx * 0.8, y, -iz, 0);
      }
    }
    // the door: a stone frame round it, its two oak leaves (open; E shuts them), its threshold walked
    const Fq = new Frame(kx, kz, kr);
    this._bx(Fq, 'stone', -DWd - 0.45, -DWd, F0, F0 + DH + 0.6, hz, hz + 0.22, true);
    this._bx(Fq, 'stone', DWd, DWd + 0.45, F0, F0 + DH + 0.6, hz, hz + 0.22, true);
    this._bx(Fq, 'stone', -DWd, DWd, F0 + DH, F0 + DH + 0.6, hz, hz + 0.22);
    this._bx(Fq, 'dark', -DWd, DWd, F0 + DH - 0.02, F0 + DH, iz, hz);
    this._sf(F, -DWd, DWd, iz - 0.05, hz + 0.05, F0);
    const leaves = [];
    for (const s of [-1, 1]) {
      const G = new THREE.Group(), lm = new Merge(), im = new Merge();
      lm.add(new THREE.BoxGeometry(DWd, DH - 0.02, 0.12), M4(-s * DWd / 2, DH / 2, -0.08));
      for (const y of [0.45, DH / 2, DH - 0.45]) im.add(new THREE.BoxGeometry(DWd - 0.1, 0.09, 0.03), M4(-s * DWd / 2, y, -0.155));
      im.add(new THREE.TorusGeometry(0.1, 0.018, 5, 10), M4(-s * (DWd - 0.25), DH * 0.45, -0.17));
      const a = new THREE.Mesh(lm.geometry(), this.mats.oak), b = new THREE.Mesh(im.geometry(), this.mats.iron);
      for (const m of [a, b]) { m.receiveShadow = true; m.userData.noAO = true; G.add(m); }
      G.position.set(F.X(s * DWd, iz), F0, F.Z(s * DWd, iz)); G.rotation.y = kr - s * 2.75; G.visible = false;
      this.scene.add(G); this.meshes.push(G); this.C.meshes.push(G);
      leaves.push({ G, s });
    }
    const dbox = this._box(F.X(0, iz - 0.04), F.Z(0, iz - 0.04), DWd, 0.12, kr, F0, F0 + DH);
    C.door = { leaves, box: dbox, k: 1, to: 1, rot: kr, x: F.X(0, (iz + hz) / 2), z: F.Z(0, (iz + hz) / 2), y: F0 };   // (E within 3 m of the doorway's middle: from the landing or the hall)
    // the outer stair: a landing before the door, the flight down along the front to the side where the ground is
    // higher, a parapet on its open side
    const os = this._outerStair(F, hx, hz, F0, DWd, great);
    // (the way through it, for a walk round: the stair's foot, the landing, the door, the hall, each stair's doors and
    // landings, the roof - [x, z, the floor's height there (null: the ground)])
    {
      const W = (lx, lz, y) => [F.X(lx, lz), F.Z(lx, lz), y], t = [], zl = hz + (os.LD - os.pT) / 2;
      t.push(W(os.sd * (os.xEnd + 1.5), zl, null), W(os.sd * (os.LW - 0.7), zl, F0), W(0, hz + 0.7, F0), W(0, iz - 1.6, F0));
      for (const p of P) {
        const zb = (p.db[0] + p.db[1]) / 2, zt = (p.dt[0] + p.dt[1]) / 2, xr = p.s < 0 ? -ix + 0.7 : ix - 0.7, xp = (p.x0 + p.x1) / 2;
        t.push(W(xr, zb, p.a), W(xp, zb, p.a), W(xp, zt, p.b));
        t.push(p.roof ? W(xp - p.s * 1.7, zt, RF) : W(xr, zt, p.b));
      }
      t.push(W(0, -2, RF));
      C.kTour = t;
    }
    // the indoors (for the light: castlelight.js) and the fires
    C.keepIn = { x: kx, z: kz, rot: kr, box: [hx - 0.45, hz - 0.45, F0 - SLAB - 0.3, RF - 0.05], hole: hz1 > hz0 ? [tx0, tx1, hz0, hz1] : [0, 0, 0, 0], holeY: yW - cH - 0.4, front: iz - 0.3 };
    // walked: the floors (and the dais, the furniture's own)
    for (const Fk of Fl) this._sf(F, -ix, ix, -iz, iz, Fk);
    if (great) this._greatHall(F, ix, iz, F0, F1, F2, RF, SLAB);
    else this._smallHall(F, ix, iz, F0, F1, F2, SLAB, R);
  }

  // the keep's outer stair (a forebuilding's): the landing before the door, the flight along the front
  _outerStair(F, hx, hz, F0, DWd, great) {
    const g = this.groundAt, LW = great ? 2.6 : 1.9, LD = great ? 2.6 : 2.1, pT = 0.35, slope = 0.62;
    const ga = (lx, lz) => g(F.X(lx, lz), F.Z(lx, lz));
    // the side where the ground is higher (the shorter flight)
    const sd = ga(LW + 5, hz + LD / 2) >= ga(-LW - 5, hz + LD / 2) ? 1 : -1;
    const steps = [];
    let x = LW, h = F0;
    while (x < LW + 16) {
      const xa = x + 0.3, hn = h - slope * 0.3, tg = Math.max(ga(sd * xa, hz + 0.3), ga(sd * xa, hz + LD - 0.3));
      steps.push([x, xa, h - slope * 0.15]);
      x = xa; h = hn;
      if (h <= tg + 0.08) break;
    }
    const xEnd = x, hEnd = Math.max(h, ga(sd * xEnd, hz + LD / 2));
    let base = 1e9; for (let t = -LW; t <= xEnd; t += 1) base = Math.min(base, ga(sd * t, hz + 0.2), ga(sd * t, hz + LD));
    base -= 0.6;
    const X = (a, b) => sd > 0 ? [a, b] : [-b, -a];
    this._bx(F, 'stone', -LW, LW, base, F0, hz, hz + LD);
    for (const [a, b, ht] of steps) { const [x0, x1] = X(a, b); this._bx(F, 'stone', x0, x1, base, ht, hz, hz + LD); }
    // parapets: along the landing's front and its far end; stepped along the flight's open side
    this._bx(F, 'stone', -LW, LW, F0, F0 + 0.9, hz + LD - pT, hz + LD);
    this._bx(F, null, -LW, LW, base, F0 + 0.9, hz + LD - pT, hz + LD, true);
    { const [x0, x1] = X(-LW, -LW + pT); this._bx(F, 'stone', x0, x1, F0, F0 + 0.9, hz, hz + LD - pT); this._bx(F, null, x0, x1, base, F0 + 0.9, hz, hz + LD - pT, true); }
    for (let i = 0; i < steps.length; i += 3) {
      const j = Math.min(i + 2, steps.length - 1), a = steps[i][0], b = steps[j][1], ht = steps[i][2], [x0, x1] = X(a, b);
      this._bx(F, 'stone', x0, x1, steps[j][2] - 0.05, ht + 0.9, hz + LD - pT, hz + LD);
      this._box(F.X((x0 + x1) / 2, hz + LD - pT / 2), F.Z((x0 + x1) / 2, hz + LD - pT / 2), (x1 - x0) / 2, pT / 2, F.rot, base, ht + 0.9);
    }
    // walked
    this._sf(F, -LW + (sd < 0 ? 0 : pT), LW - (sd < 0 ? pT : 0), hz - 0.05, hz + LD - pT, F0);
    const [fx0, fx1] = X(LW, xEnd);
    this._sf(F, fx0, fx1, hz, hz + LD - pT, sd > 0 ? F0 : hEnd, sd > 0 ? hEnd : F0, 1, 1.6);
    return { sd, xEnd, LW, LD, pT };
  }

  // ---- the great keep's rooms ----
  _greatHall(F, ix, iz, F0, F1, F2, RF, SLAB) {
    // the throne hall: the dais at the back (three steps), the throne on it under the order's banner, two braziers before
    // it, the red runner from the door to it, the long tables either side with their benches, plates, goblets and
    // candles, torches between banners down the walls, the chandelier, guards by the door and by the throne
    const d = F0 + 0.6, tz = -iz + 1.0;
    this._bx(F, 'stone', -3.2, 3.2, F0, F0 + 0.6, -iz, -iz + 2.4, true);
    this._bx(F, 'stone', -3.2, 3.2, F0, F0 + 0.4, -iz + 2.4, -iz + 2.8);
    this._bx(F, 'stone', -3.2, 3.2, F0, F0 + 0.2, -iz + 2.8, -iz + 3.2);
    this._sf(F, -3.2, 3.2, -iz, -iz + 2.4, F0 + 0.6); this._sf(F, -3.2, 3.2, -iz + 2.4, -iz + 2.8, F0 + 0.4); this._sf(F, -3.2, 3.2, -iz + 2.8, -iz + 3.2, F0 + 0.2);
    this._bx(F, 'red', -1.3, 1.3, d, d + 0.02, -iz + 0.3, -iz + 2.35);
    // the throne: oak, gilt, blue cushions; a high back with the sun on it
    this._bx(F, 'wood', -0.6, 0.6, d, d + 0.5, tz - 0.45, tz + 0.45);
    this._bx(F, 'blue', -0.5, 0.5, d + 0.5, d + 0.6, tz - 0.38, tz + 0.42);
    this._bx(F, 'wood', -0.62, 0.62, d + 0.5, d + 2.7, tz - 0.48, tz - 0.32);
    this._bx(F, 'blue', -0.44, 0.44, d + 0.65, d + 1.95, tz - 0.32, tz - 0.26);
    this._g(F, 'gold', new THREE.ShapeGeometry(sunShape(0.34)), 0, d + 2.25, tz - 0.31);
    for (const s of [-1, 1]) {
      this._bx(F, 'wood', s < 0 ? -0.76 : 0.6, s < 0 ? -0.6 : 0.76, d, d + 0.95, tz - 0.45, tz + 0.45);
      this._bx(F, 'gold', s < 0 ? -0.78 : 0.58, s < 0 ? -0.58 : 0.78, d + 0.95, d + 1.0, tz - 0.47, tz + 0.47);
      this._g(F, 'gold', new THREE.ConeGeometry(0.07, 0.3, 6), s * 0.55, d + 2.85, tz - 0.4);
      this._g(F, 'gold', new THREE.SphereGeometry(0.07, 8, 6), s * 0.68, d + 1.05, tz + 0.42);
    }
    this._bx(F, null, -0.8, 0.8, d, d + 2.7, tz - 0.5, tz + 0.5, true);
    this._banner(F, 0, -iz, 0, F0 + 7.3, 3.2, 4.6);
    for (const s of [-1, 1]) {
      // braziers: three iron legs, the bowl, its fire
      const bx = s * 2.3, bz = -iz + 4.0;
      for (let j = 0; j < 3; j++) { const a = j * 2.094; this._g(F, 'iron', new THREE.BoxGeometry(0.05, 1.05, 0.05), bx + Math.sin(a) * 0.22, F0 + 0.5, bz + Math.cos(a) * 0.22, a, 0.2); }
      this._g(F, 'iron', new THREE.CylinderGeometry(0.48, 0.26, 0.32, 12), bx, F0 + 1.12, bz);
      this._fire(F, bx, F0 + 1.22, bz, 0.95, 1.05, 3, s);
      this._fire(F, bx + 0.12, F0 + 1.25, bz - 0.08, 0.5, 0.8, 2, s + 0.5);
      this._bx(F, null, bx - 0.45, bx + 0.45, F0, F0 + 1.3, bz - 0.45, bz + 0.45, true);
      this._lamp(F.X(bx, bz), F0 + 1.75, F.Z(bx, bz), 9);
    }
    this._bx(F, 'red', -0.9, 0.9, F0, F0 + 0.015, -iz + 3.25, iz - 0.15);
    // the long tables (on trestles) and their benches, set
    for (const s of [-1, 1]) {
      const tx = s * 2.9, z0 = -3.6, z1 = 5.0;
      this._bx(F, 'oak', tx - 0.45, tx + 0.45, F0 + 0.72, F0 + 0.8, z0, z1, true);
      for (const zl of [z0 + 0.5, (z0 + z1) / 2, z1 - 0.5]) { this._bx(F, 'wood', tx - 0.3, tx + 0.3, F0, F0 + 0.72, zl - 0.06, zl + 0.06); this._bx(F, 'wood', tx - 0.38, tx + 0.38, F0, F0 + 0.08, zl - 0.12, zl + 0.12); }
      for (const bxc of [tx - 1.0, tx + 0.9]) {
        this._bx(F, 'wood', bxc - 0.17, bxc + 0.17, F0 + 0.42, F0 + 0.47, z0 + 0.2, z1 - 0.2, true);
        for (const zl of [z0 + 0.5, (z0 + z1) / 2, z1 - 0.5]) this._bx(F, 'wood', bxc - 0.12, bxc + 0.12, F0, F0 + 0.42, zl - 0.05, zl + 0.05);
      }
      for (let z = z0 + 0.55; z < z1 - 0.3; z += 0.95) for (const o of [-0.25, 0.25]) {
        this._g(F, 'gold', new THREE.CylinderGeometry(0.13, 0.11, 0.015, 12), tx + o, F0 + 0.81, z);
        this._g(F, 'gold', new THREE.CylinderGeometry(0.035, 0.03, 0.14, 8), tx + o * 1.5, F0 + 0.87, z + 0.25);
      }
      for (const z of [z0 + 1.5, (z0 + z1) / 2, z1 - 1.5]) {
        this._g(F, 'iron', new THREE.CylinderGeometry(0.05, 0.08, 0.2, 8), tx, F0 + 0.9, z);
        for (const o of [-0.09, 0.09]) this._candle(F, tx + o, F0 + 1.0, z, 0.2);
      }
    }
    // torches down the walls, banners between them; the windows' light at the ends
    for (const s of [-1, 1]) {
      for (const z of [-6, -1, 4]) this._torch(F, s * ix, F0 + 2.4, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, 5);
      for (const z of [-3.5, 1.5]) this._banner(F, s * ix, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, F0 + 6.8, 1.15, 3.4);
    }
    // the chandelier: an iron ring of candles on four chains from the beams
    const cz = 1.0, cy = F0 + 5.0;
    this._g(F, 'iron', new THREE.TorusGeometry(1.3, 0.05, 6, 24), 0, cy, cz, 0, Math.PI / 2);
    for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2; this._candle(F, Math.sin(a) * 1.3, cy + 0.04, cz + Math.cos(a) * 1.3, 0.24); }
    for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + 0.785; this._g(F, 'iron', new THREE.BoxGeometry(0.03, F1 - SLAB - cy, 0.03), Math.sin(a) * 1.3, (cy + F1 - SLAB) / 2, cz + Math.cos(a) * 1.3); }
    this._g(F, 'iron', new THREE.CylinderGeometry(0.03, 0.03, F1 - SLAB - cy, 5), 0, (cy + F1 - SLAB) / 2, cz);
    this._lamp(F.X(0, cz), cy + 0.1, F.Z(0, cz), 11);
    // the guards: by the door (facing in) and either side of the throne (facing the door)
    for (const s of [-1, 1]) {
      this.guards.push({ x: F.X(s * 2.1, iz - 0.9), z: F.Z(s * 2.1, iz - 0.9), y: F0, yaw: F.rot + Math.PI });
      this.guards.push({ x: F.X(s * 1.9, -iz + 1.6), z: F.Z(s * 1.9, -iz + 1.6), y: F0 + 0.6, yaw: F.rot });
    }

    // the armoury: weapon racks along the front wall, armour on stands, shields on the walls, a table with a map,
    // barrels and crates
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -4.1 : 1.0, x1 = x0 + 3.1, rz = iz - 0.35;
      this._bx(F, 'wood', x0, x1, F1 + 0.3, F1 + 0.38, rz - 0.18, rz + 0.18);
      this._bx(F, 'wood', x0, x1, F1 + 1.5, F1 + 1.58, rz - 0.18, rz + 0.18);
      for (const xx of [x0, x1 - 0.08]) this._bx(F, 'wood', xx, xx + 0.08, F1, F1 + 1.7, rz - 0.18, rz + 0.18);
      for (let xx = x0 + 0.35; xx < x1 - 0.2; xx += 0.42) {
        if (Math.round((xx - x0) / 0.42) % 3 === 2) {
          this._g(F, 'wood', new THREE.CylinderGeometry(0.025, 0.025, 2.4, 5), xx, F1 + 1.2, rz - 0.05, 0, -0.08);
          this._g(F, 'iron', new THREE.ConeGeometry(0.05, 0.28, 4), xx, F1 + 2.5, rz - 0.15);
        } else {
          this._g(F, 'iron', new THREE.BoxGeometry(0.06, 1.05, 0.015), xx, F1 + 0.85, rz - 0.04, 0, -0.06);
          this._g(F, 'iron', new THREE.BoxGeometry(0.24, 0.04, 0.05), xx, F1 + 1.38, rz - 0.07);
          this._g(F, 'oak', new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), xx, F1 + 1.51, rz - 0.07);
        }
      }
      this._bx(F, null, x0, x1, F1, F1 + 1.7, rz - 0.25, rz + 0.25, true);
      for (const z of [-5.8, 0, 5.8]) {
        this._g(F, 'blue', new THREE.CylinderGeometry(0.46, 0.46, 0.05, 16), s * (ix - 0.03), F1 + 2.5, z, 0, 0, Math.PI / 2);
        this._g(F, 'gold', new THREE.SphereGeometry(0.11, 8, 6), s * (ix - 0.07), F1 + 2.5, z);
      }
      for (const z of [-3.5, 3.5]) this._torch(F, s * ix, F1 + 2.3, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, 5);
    }
    for (const z of [-3, 0, 3]) {
      const x = -ix + 0.55;
      this._bx(F, 'wood', x - 0.3, x + 0.3, F1, F1 + 0.06, z - 0.3, z + 0.3);
      this._g(F, 'wood', new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6), x, F1 + 0.75, z);
      this._bx(F, 'iron', x - 0.26, x + 0.26, F1 + 1.0, F1 + 1.6, z - 0.15, z + 0.15);
      this._bx(F, 'iron', x - 0.36, x + 0.36, F1 + 1.5, F1 + 1.62, z - 0.17, z + 0.17);
      this._g(F, 'iron', new THREE.CylinderGeometry(0.15, 0.17, 0.3, 10), x, F1 + 1.82, z);
      this._g(F, 'iron', new THREE.SphereGeometry(0.15, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), x, F1 + 1.97, z);
      this._bx(F, null, x - 0.4, x + 0.4, F1, F1 + 2.0, z - 0.35, z + 0.35, true);
    }
    this._bx(F, 'oak', -1.0, 1.0, F1 + 0.74, F1 + 0.82, -2.0, 2.0, true);
    for (const [xx, zz] of [[-0.85, -1.85], [0.85, -1.85], [-0.85, 1.85], [0.85, 1.85]]) this._bx(F, 'wood', xx - 0.07, xx + 0.07, F1, F1 + 0.74, zz - 0.07, zz + 0.07);
    this._g(F, 'cream', new THREE.PlaneGeometry(1.3, 0.9), 0, F1 + 0.825, -0.2, 0.15, -Math.PI / 2);
    this._candle(F, 0.7, F1 + 0.82, 1.4, 0.18);
    for (const [xx, zz] of [[ix - 0.5, -3.6], [ix - 0.5, -2.75], [ix - 1.35, -3.2], [ix - 0.5, 2.6]]) {
      this._g(F, 'wood', new THREE.CylinderGeometry(0.36, 0.4, 0.9, 12), xx, F1 + 0.45, zz);
      this._g(F, 'iron', new THREE.TorusGeometry(0.39, 0.02, 4, 16), xx, F1 + 0.2, zz, 0, Math.PI / 2);
      this._g(F, 'iron', new THREE.TorusGeometry(0.39, 0.02, 4, 16), xx, F1 + 0.7, zz, 0, Math.PI / 2);
      this._bx(F, null, xx - 0.4, xx + 0.4, F1, F1 + 0.9, zz - 0.4, zz + 0.4, true);
    }
    for (const [xx, zz, sz] of [[ix - 0.6, 4.0, 0.8], [ix - 0.55, 4.9, 0.7], [ix - 0.6, 4.4, 0.6]]) this._bx(F, 'wood', xx - sz / 2, xx + sz / 2, F1 + (zz === 4.4 ? 0.8 : 0), F1 + (zz === 4.4 ? 0.8 : 0) + sz, zz - sz / 2, zz + sz / 2, zz !== 4.4);

    // the lord's chamber: the bed under its canopy at the back, a chest at its foot, the hearth in the right wall, a desk
    // by the left, a wardrobe, a rug
    const bz0 = -iz, bz1 = -iz + 2.6;
    this._bx(F, 'oak', -1.15, 1.15, F2, F2 + 0.5, bz0 + 0.1, bz1, true);
    this._bx(F, 'blue', -1.05, 1.05, F2 + 0.5, F2 + 0.72, bz0 + 0.55, bz1 - 0.05);
    this._bx(F, 'cream', -1.0, 1.0, F2 + 0.5, F2 + 0.7, bz0 + 0.15, bz0 + 0.55);
    for (const xx of [-0.5, 0.5]) this._bx(F, 'cream', xx - 0.38, xx + 0.38, F2 + 0.7, F2 + 0.86, bz0 + 0.2, bz0 + 0.55);
    this._bx(F, 'oak', -1.15, 1.15, F2, F2 + 1.6, bz0 + 0.02, bz0 + 0.12);
    this._g(F, 'gold', new THREE.ShapeGeometry(sunShape(0.28)), 0, F2 + 1.25, bz0 + 0.13);
    for (const [xx, zz] of [[-1.1, bz0 + 0.1], [1.1, bz0 + 0.1], [-1.1, bz1 - 0.05], [1.1, bz1 - 0.05]]) this._bx(F, 'oak', xx - 0.06, xx + 0.06, F2, F2 + 2.6, zz - 0.06, zz + 0.06);
    this._bx(F, 'blue', -1.2, 1.2, F2 + 2.55, F2 + 2.65, bz0 + 0.05, bz1);
    for (const xx of [-1.18, 1.18]) this._g(F, 'blue', new THREE.PlaneGeometry(2.5, 1.0), xx, F2 + 2.05, (bz0 + bz1) / 2, Math.PI / 2);
    this._bx(F, 'wood', -0.6, 0.6, F2, F2 + 0.55, bz1 + 0.2, bz1 + 0.8, true);
    for (const xx of [-0.4, 0.4]) this._bx(F, 'gold', xx - 0.04, xx + 0.04, F2, F2 + 0.57, bz1 + 0.18, bz1 + 0.82);
    // the hearth: a stone hood up to the beams, the opening black with soot, logs and their fire (a lamp)
    const hz = -1.0, hx = ix;
    this._bx(F, 'stone', hx - 0.7, hx, F2, F2 + 0.15, hz - 1.0, hz + 1.0);
    this._bx(F, 'dark', hx - 0.06, hx, F2 + 0.15, F2 + 1.1, hz - 0.65, hz + 0.65);
    for (const s of [-1, 1]) this._bx(F, 'stone', hx - 0.6, hx, F2, F2 + 1.25, hz + s * 0.65 - (s < 0 ? 0.3 : 0), hz + s * 0.65 + (s > 0 ? 0.3 : 0), true);
    this._bx(F, 'stone', hx - 0.75, hx, F2 + 1.25, F2 + 1.45, hz - 1.05, hz + 1.05);
    this._bx(F, 'stone', hx - 0.55, hx, F2 + 1.45, F2 + LV2(F2, RF, SLAB), hz - 0.8, hz + 0.8);
    for (const o of [-0.12, 0.1]) this._g(F, 'wood', new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6), hx - 0.32 + o, F2 + 0.24, hz, o * 2, Math.PI / 2, 0);
    this._fire(F, hx - 0.32, F2 + 0.28, hz, 0.85, 0.75, 3, 0.3);
    this._fire(F, hx - 0.3, F2 + 0.3, hz + 0.2, 0.45, 0.6, 2, 0.9);
    this._lamp(F.X(hx - 0.9, hz), F2 + 0.8, F.Z(hx - 0.9, hz), 9);
    // the desk and its chair, a candle and a book; the wardrobe; the rug
    const dx = -ix + 0.45;
    this._bx(F, 'oak', dx - 0.4, dx + 0.4, F2 + 0.74, F2 + 0.8, -1.8, -0.2, true);
    for (const [xx, zz] of [[dx - 0.33, -1.72], [dx + 0.33, -1.72], [dx - 0.33, -0.28], [dx + 0.33, -0.28]]) this._bx(F, 'wood', xx - 0.04, xx + 0.04, F2, F2 + 0.74, zz - 0.04, zz + 0.04);
    this._bx(F, 'red', dx - 0.15, dx + 0.15, F2 + 0.8, F2 + 0.86, -1.3, -0.9);
    this._candle(F, dx - 0.15, F2 + 0.8, -0.45, 0.2);
    this._bx(F, 'wood', dx + 0.7, dx + 1.15, F2 + 0.45, F2 + 0.5, -1.25, -0.75, true);
    this._bx(F, 'wood', dx + 1.1, dx + 1.15, F2 + 0.5, F2 + 1.2, -1.25, -0.75);
    this._bx(F, 'oak', -ix, -ix + 0.65, F2, F2 + 2.2, -5.8, -4.2, true);
    this._bx(F, 'red', -1.9, 1.9, F2, F2 + 0.015, -3.5, 2.0);
    for (const s of [-1, 1]) this._torch(F, s * ix, F2 + 2.3, 3.5, s < 0 ? Math.PI / 2 : -Math.PI / 2, 5);
    // the roof's flag on its pole
    this._g(F, 'iron', new THREE.CylinderGeometry(0.07, 0.1, 9.5, 8), 0, RF + 4.75, 2.0);
    this._g(F, 'gold', new THREE.SphereGeometry(0.16, 8, 6), 0, RF + 9.6, 2.0);
    this._g(F, 'blue', new THREE.PlaneGeometry(4.2, 2.6), 2.15, RF + 7.8, 2.0, 0.12);
    for (const o of [0.03, -0.03]) this._g(F, 'gold', new THREE.ShapeGeometry(sunShape(0.8)), 2.15, RF + 7.8, 2.0 + o, 0.12);
    this._bx(F, null, -0.2, 0.2, RF, RF + 9.5, 1.8, 2.2, true);
  }

  // the other keeps' rooms: the hall (a table, its benches, a brazier, torches), the guardroom over it (beds, a chest),
  // the store at the top (barrels, crates)
  _smallHall(F, ix, iz, F0, F1, F2, SLAB, R) {
    const z0 = -iz + 2.2, z1 = iz - 2.8;
    if (z1 - z0 > 2) {
      this._bx(F, 'oak', -0.45, 0.45, F0 + 0.72, F0 + 0.8, z0, z1, true);
      for (const zl of [z0 + 0.4, z1 - 0.4]) this._bx(F, 'wood', -0.3, 0.3, F0, F0 + 0.72, zl - 0.06, zl + 0.06);
      for (const s of [-1, 1]) this._bx(F, 'wood', s * 0.75 - 0.17, s * 0.75 + 0.17, F0 + 0.42, F0 + 0.47, z0 + 0.2, z1 - 0.2, true);
      this._candle(F, 0, F0 + 0.8, (z0 + z1) / 2, 0.22);
    }
    const bz = -iz + 1.1;
    for (let j = 0; j < 3; j++) { const a = j * 2.094; this._g(F, 'iron', new THREE.BoxGeometry(0.05, 0.95, 0.05), Math.sin(a) * 0.2, F0 + 0.45, bz + Math.cos(a) * 0.2, a, 0.2); }
    this._g(F, 'iron', new THREE.CylinderGeometry(0.4, 0.22, 0.28, 10), 0, F0 + 1.02, bz);
    this._fire(F, 0, F0 + 1.12, bz, 0.8, 0.9, 3, 0.2);
    this._bx(F, null, -0.4, 0.4, F0, F0 + 1.2, bz - 0.4, bz + 0.4, true);
    this._lamp(F.X(0, bz), F0 + 1.6, F.Z(0, bz), 7);
    for (const s of [-1, 1]) for (const z of [-iz * 0.45, iz * 0.3]) this._torch(F, s * ix, F0 + 2.1, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, 4);
    this._banner(F, 0, -iz, 0, F0 + 3.4, 1.3, 2.0);
    // the guardroom: beds along the right wall
    for (const z of [-1.8, 0.3, 2.4]) {
      if (z + 0.95 > iz - 2.4) continue;
      const x0 = ix - 0.95, x1 = ix - 0.05;
      this._bx(F, 'wood', x0, x1, F1, F1 + 0.4, z - 0.95, z + 0.95, true);
      this._bx(F, 'cream', x0 + 0.05, x1 - 0.05, F1 + 0.4, F1 + 0.52, z - 0.9, z + 0.9);
      this._bx(F, 'blue', x0 + 0.04, x1 - 0.04, F1 + 0.45, F1 + 0.55, z - 0.4, z + 0.92);
    }
    this._bx(F, 'wood', -ix + 0.05, -ix + 0.65, F1, F1 + 0.55, -0.2, 1.0, true);
    for (const s of [-1, 1]) this._torch(F, s * ix, F1 + 2.0, s < 0 ? 0.5 : -0.5, s < 0 ? Math.PI / 2 : -Math.PI / 2, 4);
    // the store: barrels and crates along the back
    for (let j = 0; j < 4; j++) {
      const xx = -ix + 0.5 + j * 0.85, zz = -iz + 0.5;
      if (xx > ix - 0.4) break;
      if (j % 2) { this._bx(F, 'wood', xx - 0.38, xx + 0.38, F2, F2 + 0.76, zz - 0.38, zz + 0.38, true); }
      else { this._g(F, 'wood', new THREE.CylinderGeometry(0.34, 0.38, 0.85, 12), xx, F2 + 0.425, zz); this._bx(F, null, xx - 0.38, xx + 0.38, F2, F2 + 0.85, zz - 0.38, zz + 0.38, true); }
    }
    for (const s of [-1, 1]) this._torch(F, s * ix, F2 + 2.0, -1.0, s < 0 ? Math.PI / 2 : -Math.PI / 2, 3.5);
  }

  // within a castle's walls (the wraiths keep out: wraiths.js)
  inside(x, z) { for (const C of this.list) { const dx = x - C.x, dz = z - C.z, r = C.clearR; if (dx * dx + dz * dz < r * r) return true; } return false; }

  // (for a walk round them - the tests: the castle's waypoints [x, z, y or null])
  tour(i = 0) {
    const C = this.list[i];
    if (!C || C.ruin) return null;
    const out = { keep: C.kTour, walls: null, gate: C.gateAt, top: C.top };
    const S = C.wstairs[0];
    if (S) {
      const wi = C.walls.findIndex(w => w.F === S.F), w = C.walls[wi], w2 = C.walls[(wi + 1) % C.walls.length];
      const P = (W, n, u, y) => [W.F.X(W.out * n, u), W.F.Z(W.out * n, u), y];
      out.walls = [[...S.foot, null], [...S.top, C.top - 0.4], [...S.landing, C.top], [...S.walk, C.top], P(w, -0.1, w.L - 1.6, C.top), P(w, -0.1, w.L, C.top), P(w2, -0.1, 1.6, C.top), P(w2, -0.1, w2.L / 2, C.top)];
    }
    return out;
  }

  // ---- the eye's ground in them: the highest of their walked surfaces under (x, z) that is not above the feet by more
  // than its tol (ref: the feet's height; undefined - the ground itself is asked: none). In that world only.
  floorAt(x, z, ref) {
    if (ref === undefined || DW.world !== 1) return null;
    let best = null;
    for (let i = 0; i < this.list.length; i++) {
      const C = this.list[i];
      if (C.ruin) continue;
      const dx0 = x - C.x, dz0 = z - C.z, rr = C.R + 30;
      if (dx0 * dx0 + dz0 * dz0 > rr * rr) continue;
      const S = C.surf;
      for (let j = 0; j < S.length; j++) {
        const s = S[j], dx = x - s.cx, dz = z - s.cz;
        const lx = dx * s.ex + dz * s.ez, lz = dx * s.fx + dz * s.fz;
        if (lx < -s.hx || lx > s.hx || lz < -s.hz || lz > s.hz) continue;
        const h = s.ax === 0 ? s.h0 : s.h0 + (s.h1 - s.h0) * (s.ax === 1 ? (lx + s.hx) / (2 * s.hx) : (lz + s.hz) / (2 * s.hz));
        if (h <= ref + s.tol && (best === null || h > best)) best = h;
      }
    }
    // (never below the ground itself: what is under it is not stood on)
    if (best !== null && best < this.groundAt(x, z) - 0.05) return null;
    return best;
  }

  // ---- E: the keep's door, the gate's portcullis (in that world, near them) ----
  interact(cam, input, player) {
    if (DW.world !== 1 || !player) return null;
    const p = player.pos;
    for (const C of this.list) {
      if (C.ruin) continue;
      const dx0 = p.x - C.x, dz0 = p.z - C.z;
      if (dx0 * dx0 + dz0 * dz0 > (C.R + 25) ** 2) continue;
      const D = C.door;
      if (D && Math.hypot(p.x - D.x, p.z - D.z) < 3.0 && Math.abs(p.y - D.y) < 1.6) {
        if (input.hit('KeyE')) { D.to = D.to ? 0 : 1; this._creak(D.to); }
        return D.to ? 'E — închide ușa donjonului' : 'E — deschide ușa donjonului';
      }
      const P = C.port;
      if (P && Math.hypot(p.x - P.x, p.z - P.z) < 4.6 && Math.abs(p.y - P.gl) < 2.6) {
        if (input.hit('KeyE')) { P.to = P.to ? 0 : 1; this._chains(P.to); }
        return P.to ? 'E — ridică grilajul porții' : 'E — coboară grilajul porții';
      }
    }
    return null;
  }
  _creak(open) {
    const a = this.audio; if (!a?.ctx) return;
    a.scrape({ f: open ? 420 : 360, q: 5, gain: 0.1, a: 0.08, hold: 0.7, rel: 0.4, rate: 0.5 });
    a.scrape({ f: 1250, q: 8, gain: 0.04, a: 0.1, hold: 0.4, rel: 0.3, delay: 0.2, rate: 0.45 });
    if (!open) a.burst({ f: 140, q: 0.8, dur: 0.4, gain: 0.5, type: 'lowpass', delay: 1.05 });
  }
  _chains(down) {
    const a = this.audio; if (!a?.ctx) return;
    const n = down ? 6 : 16, dt = down ? 0.12 : 0.22;
    for (let i = 0; i < n; i++) a.ring([900 + Math.random() * 500, 2100 + Math.random() * 600], [0.05, 0.025], [0.06, 0.04], i * dt);
    a.scrape({ f: 260, q: 2, gain: 0.08, a: 0.1, hold: down ? 0.6 : 3.2, rel: 0.3, rate: 0.6 });
    if (down) { a.burst({ f: 120, q: 0.7, dur: 0.5, gain: 0.7, type: 'lowpass', delay: 0.85 }); a.ring([310, 720, 1460], [0.2, 0.12, 0.06], [0.4, 0.3, 0.2], 0.86); }
  }

  // their colliders: solid in the dark world only (the door when shut, the portcullis when down); their stone casting
  // shadows there
  setWorld(w) {
    this.w = w;
    for (const b of this.boxes) b.ghost = w !== 1;
    for (const C of this.list) { if (C.door) C.door.box.ghost = w !== 1 || C.door.k > 0.15; if (C.port) C.port.box.ghost = w !== 1 || C.port.k < 0.8; }
    for (const m of this.casters) m.castShadow = w === 1;
  }

  update(dt, { active, camera, night = 0, t } = {}) {
    if (active !== this.on) { this.on = active; for (const m of this.meshes) m.visible = active; }
    dt = Math.min(dt || 0, 0.1);
    this.t = Number.isFinite(t) ? t : this.t + dt; this.uT.value = this.t;
    // doors (~1.4 s) and portcullises (down ~0.9 s, as it falls; up ~4 s, wound)
    for (const C of this.list) {
      const D = C.door;
      if (D && D.k !== D.to) {
        D.k += Math.sign(D.to - D.k) * Math.min(Math.abs(D.to - D.k), dt / 1.4);
        const e = D.k * D.k * (3 - 2 * D.k);
        for (const L of D.leaves) L.G.rotation.y = D.rot - L.s * e * 2.75;
        D.box.ghost = this.w !== 1 || D.k > 0.15;
      }
      const P = C.port;
      if (P && P.k !== P.to) {
        P.k += Math.sign(P.to - P.k) * Math.min(Math.abs(P.to - P.k), dt / (P.to ? 0.9 : 4.0));
        const e = P.to ? P.k * P.k : 1 - (1 - P.k) * (1 - P.k);
        P.mesh.position.y = P.y1 + (P.y0 - P.y1) * e;
        P.box.ghost = this.w !== 1 || P.k < 0.8;
      }
    }
    if (!active || !camera) return;
    // the light indoors: the nearest keep's frame, its fires (flickering), its glow through the slits
    const cx = camera.position.x, cz = camera.position.z;
    let best = null, bd = 450 * 450;
    for (const C of this.list) if (C.keepIn) { const d = (cx - C.keepIn.x) ** 2 + (cz - C.keepIn.z) ** 2; if (d < bd) { bd = d; best = C; } }
    if (best !== this._lit) {
      this._lit = best;
      if (best) {
        const K = best.keepIn;
        CL.uInv.value.compose(_v.set(K.x, 0, K.z), _q.setFromAxisAngle(_n.set(0, 1, 0), K.rot), _s.set(1, 1, 1)).invert();
        CL.uBox.value.set(...K.box); CL.uHole.value.set(...K.hole); CL.uHoleY.value = K.holeY; CL.uFront.value = K.front;
      } else CL.uBox.value.set(0, 0, 1, -1);
    }
    const L = CL.uL.value, tt = this.t;
    let k = 0;
    if (best) for (const l of best.lamps) {
      if (k >= CL_N) break;
      const f = 0.82 + 0.1 * Math.sin(tt * 8.3 + l[4]) + 0.06 * Math.sin(tt * 21.7 + 1.7 * l[4]) + 0.03 * Math.sin(tt * 47 + 3 * l[4]);
      L[k++].set(l[0], l[1], l[2], l[3] * f);
    }
    for (; k < CL_N; k++) L[k].w = 0;
    CL.uAmb.value.setRGB(1, 0.6, 0.32).multiplyScalar(best ? 0.08 : 0);
    const day = 1 - night;
    this.mats.glow.color.setRGB(0.04 + 0.3 * day, 0.045 + 0.32 * day, 0.07 + 0.4 * day);
  }
}

// (the hearth's hood: up to the beams under the roof)
function LV2(F2, RF, SLAB) { return RF - SLAB - F2 - 0.4; }
