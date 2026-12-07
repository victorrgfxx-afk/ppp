import * as THREE from 'three';
import { GEO, forestCode } from '../geo/data.js';
import { dwOnly } from './state.js';
import { dwRestyle } from './restyle.js';

// (V134) Castles in the world beyond: a great one on the hill of the cross and others here and there on the land's
// prominent heights, away from the houses, the roads and the woods (the same places every time: a seeded draw). Each
// is built from its plan: curtain walls on the uneven ground (their bases below its lowest point, their walks level),
// crenellated; round towers at the corners under slate cones or battlements; a gatehouse with a real opening (one
// can walk in); a keep with corner turrets, slit windows and the order's banner. Some of the far ones are ruins.
// Drawn only where the eye looks into that world (dwOnly) - every castle merged into one mesh per material (7 draws for
// all) - and solid there only (their colliders are ghosts in this world).
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const COUNT = { 'Scăzută': 4, 'Medie': 6, 'Înaltă': 8, 'Ultra': 10 };

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

class Merge {
  constructor() { this.p = []; this.n = []; this.i = []; }
  add(g, m) {
    const P = g.attributes.position, N = g.attributes.normal, base = this.p.length / 3;
    _nm.getNormalMatrix(m);
    for (let k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(N, k).applyMatrix3(_nm).normalize(); this.n.push(_n.x, _n.y, _n.z);
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(base + g.index.getX(k));
    else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    g.dispose();
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setIndex(this.i); g.computeBoundingSphere();
    return g;
  }
}

// the order's sign on the banners: a golden sun, twelve rays
function sunShape(r) {
  const pts = [];
  for (let k = 0; k < 24; k++) { const a = Math.PI / 2 + (k / 24) * Math.PI * 2, rr = k % 2 ? r * 0.6 : r; pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr)); }
  return new THREE.Shape(pts);
}

export class Castles {
  // keepOut: [{ x, z, r }] - what must stay outside the great castle's walls (the cross, the shed, the relay, the post,
  // the Maybach); cross: { x, z }; portal: { x, z }
  constructor(scene, { groundAt, world, quality = 'Medie', cross = null, portal = null, keepOut = [] }) {
    this.groundAt = groundAt; this.world = world; this.boxes = []; this.list = [];
    const mats = {
      stone: dwOnly(dwRestyle(new THREE.MeshStandardMaterial({ color: 0x6f6b64, roughness: 0.95 }), 'stone')),
      slate: dwOnly(dwRestyle(new THREE.MeshStandardMaterial({ color: 0x2e3138, roughness: 0.75, side: THREE.DoubleSide }), 'slate')),
      dark: dwOnly(new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 1 })),
      iron: dwOnly(new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.55, metalness: 0.6 })),
      wood: dwOnly(new THREE.MeshStandardMaterial({ color: 0x3b2716, roughness: 0.9 })),
      blue: dwOnly(new THREE.MeshStandardMaterial({ color: 0x1f418c, roughness: 0.9, side: THREE.DoubleSide })),
      gold: dwOnly(new THREE.MeshStandardMaterial({ color: 0xd4a73c, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide })),
    };
    this.M = {}; for (const k in mats) this.M[k] = new Merge();
    const sites = [];
    if (cross) { const g = this._greatSite(cross, keepOut); if (g) sites.push(g); }
    for (const s of this._randomSites(COUNT[quality] ?? 6, sites, portal)) sites.push(s);
    for (const s of sites) this._build(s);
    this.meshes = [];
    for (const k in mats) {
      if (!this.M[k].p.length) continue;
      const mesh = new THREE.Mesh(this.M[k].geometry(), mats[k]);
      mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.visible = false; mesh.userData.noAO = true;
      scene.add(mesh); this.meshes.push(mesh);
    }
    this.M = null; this.sites = sites; this.on = false;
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
      out.push({ x: c.x + (R() - 0.5) * 30, z: c.z + (R() - 0.5) * 30, R: 20 + R() * 12, rot: R() * Math.PI * 2, seed: Math.floor(R() * 1e9), ruin: R() < 0.3 });
    }
    return out;
  }

  // ---- the castle itself ----
  _build(S) {
    const R = rng(S.seed), M = this.M, g = this.groundAt, great = !!S.great;
    // its plan: a ring of corners (6 for the great one, 4-5 for the others), a little irregular
    const nV = great ? 6 : 4 + (R() < 0.35 ? 1 : 0), V = [];
    for (let k = 0; k < nV; k++) {
      const a = S.rot + Math.PI / nV + (k / nV) * Math.PI * 2 + (R() - 0.5) * 0.25, r = S.R * (0.85 + R() * 0.2);
      V.push([S.x + Math.sin(a) * r, S.z + Math.cos(a) * r]);
    }
    const wallH = great ? 13 : 8 + R() * 3, wallT = great ? 3.2 : 2.4, towR = great ? 5 : 3.2 + R() * 0.8;
    let top = -1e9;                                   // (the walk's level: over the highest ground of the walls)
    for (let k = 0; k < nV; k++) { const [ax, az] = V[k], [bx, bz] = V[(k + 1) % nV]; for (let t = 0; t <= 1; t += 0.1) top = Math.max(top, g(ax + (bx - ax) * t, az + (bz - az) * t)); }
    top += wallH;
    // the gate: in the wall that faces S.rot (toward the cross / the way up), in its middle
    let gateK = 0, gd = -2;
    for (let k = 0; k < nV; k++) { const [ax, az] = V[k], [bx, bz] = V[(k + 1) % nV], mx = (ax + bx) / 2 - S.x, mz = (az + bz) / 2 - S.z, l = Math.hypot(mx, mz) || 1, d = (mx * Math.sin(S.rot) + mz * Math.cos(S.rot)) / l; if (d > gd) { gd = d; gateK = k; } }
    // the curtain walls: pieces (around the gate's opening), merlons along the outer edge; a ruin's broken here and there
    for (let k = 0; k < nV; k++) {
      const [ax, az] = V[k], [bx, bz] = V[(k + 1) % nV], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      const nx = uz, nz = -ux;                                   // (outward for a clockwise ring; checked against the middle below)
      const out = ((ax + bx) / 2 - S.x) * nx + ((az + bz) / 2 - S.z) * nz > 0 ? 1 : -1;
      const pieces = k === gateK ? [[towR * 0.6, L / 2 - 2.4], [L / 2 + 2.4, L - towR * 0.6]] : [[towR * 0.6, L - towR * 0.6]];
      for (const [s0, s1] of pieces) {
        if (s1 - s0 < 1) continue;
        let lo = 1e9; for (let t = s0; t <= s1; t += 3) lo = Math.min(lo, g(ax + ux * t, az + uz * t));
        let tp = top;
        if (S.ruin && R() < 0.5) tp = lo + (top - lo) * (0.35 + R() * 0.4);
        const base = lo - 2, len = s1 - s0, cx = ax + ux * (s0 + s1) / 2, cz = az + uz * (s0 + s1) / 2, ry = Math.atan2(ux, uz);
        M.stone.add(new THREE.BoxGeometry(wallT, tp - base, len), M4(cx, (tp + base) / 2, cz, ry));
        this._box(cx, cz, wallT / 2, len / 2, ry, base, tp);
        // merlons: on the outer edge of the walk, 1.1 m wide, every 2.2 m (a ruin's missing in places)
        for (let t = s0 + 1.1; t < s1 - 0.6; t += 2.2) {
          if (S.ruin && R() < 0.35) continue;
          const mx = ax + ux * t + nx * out * (wallT / 2 - 0.3), mz = az + uz * t + nz * out * (wallT / 2 - 0.3);
          M.stone.add(new THREE.BoxGeometry(0.6, 1.1, 1.1), M4(mx, tp + 0.55, mz, ry));
        }
        // a few dark arrow slits on the outer face
        for (let t = s0 + 3; t < s1 - 2; t += 7) M.dark.add(new THREE.BoxGeometry(0.1, 1.4, 0.18), M4(ax + ux * t + nx * out * (wallT / 2 + 0.02), base + (tp - base) * 0.62, az + uz * t + nz * out * (wallT / 2 + 0.02), ry));
      }
      if (k === gateK) this._gate(ax + ux * L / 2, az + uz * L / 2, ux, uz, nx * out, nz * out, top, wallT, great);
    }
    // the towers at the corners: round, a little battered, over the walls; a slate cone or battlements; slits
    for (let k = 0; k < nV; k++) {
      const [x, z] = V[k], gl = Math.min(g(x, z), g(x + towR, z), g(x - towR, z), g(x, z + towR), g(x, z - towR)) - 2;
      let tt = top + (great ? 6 : 3.5 + R() * 2);
      if (S.ruin && R() < 0.4) tt = gl + (tt - gl) * (0.4 + R() * 0.3);
      M.stone.add(new THREE.CylinderGeometry(towR, towR * 1.08, tt - gl, 20), M4(x, (tt + gl) / 2, z));
      this._box(x, z, towR * 0.88, towR * 0.88, 0, gl, tt);
      const cone = !S.ruin && (great || R() < 0.55);
      if (cone) {
        M.stone.add(new THREE.CylinderGeometry(towR * 1.12, towR, 0.8, 20), M4(x, tt + 0.4, z));
        M.slate.add(new THREE.ConeGeometry(towR * 1.2, towR * 2.1, 20, 1, true), M4(x, tt + 0.8 + towR * 1.05, z));
        M.iron.add(new THREE.CylinderGeometry(0.06, 0.1, 2.2, 6), M4(x, tt + 0.8 + towR * 2.1 + 1.0, z));
      } else {
        const nm = Math.max(6, Math.round((2 * Math.PI * towR) / 2.2));
        for (let j = 0; j < nm; j += S.ruin && R() < 0.3 ? 2 : 1) { const a = (j / nm) * Math.PI * 2; M.stone.add(new THREE.BoxGeometry(1.1, 1.1, 0.6), M4(x + Math.sin(a) * (towR - 0.3), tt + 0.55, z + Math.cos(a) * (towR - 0.3), a)); }
      }
      for (let j = 0; j < 3; j++) { const a = R() * Math.PI * 2, y = gl + (tt - gl) * (0.45 + 0.15 * j); M.dark.add(new THREE.BoxGeometry(0.18, 1.3, 0.1), M4(x + Math.sin(a) * (towR + 0.02), y, z + Math.cos(a) * (towR + 0.02), a)); }
    }
    // the keep: on the highest ground inside, square, its corner turrets, slit windows, a slate pyramid or battlements;
    // the order's banner down its face toward the gate
    let kx = S.x, kz = S.z, kh = -1e9;
    for (let k = 0; k < 9; k++) { const x = S.x + (k ? Math.cos(k * 0.785) * S.R * 0.3 : 0), z = S.z + (k ? Math.sin(k * 0.785) * S.R * 0.3 : 0), h = g(x, z); if (h > kh) { kh = h; kx = x; kz = z; } }
    const kw = great ? 16 : 9 + R() * 3, kd = great ? 13 : 8 + R() * 2;
    let kt = top + (great ? 22 : 9 + R() * 5);
    const kb = Math.min(g(kx - kw / 2, kz - kd / 2), g(kx + kw / 2, kz - kd / 2), g(kx - kw / 2, kz + kd / 2), g(kx + kw / 2, kz + kd / 2)) - 2;
    if (S.ruin) kt = kb + (kt - kb) * 0.6;
    const kr = S.rot;
    M.stone.add(new THREE.BoxGeometry(kw, kt - kb, kd), M4(kx, (kt + kb) / 2, kz, kr));
    this._box(kx, kz, kw / 2, kd / 2, kr, kb, kt);
    const cs = Math.cos(kr), sn = Math.sin(kr), W = (lx, lz) => [kx + lx * cs + lz * sn, kz - lx * sn + lz * cs];
    for (const [fx, fz, w, ry] of [[0, kd / 2, kw, 0], [0, -kd / 2, kw, Math.PI], [kw / 2, 0, kd, Math.PI / 2], [-kw / 2, 0, kd, -Math.PI / 2]]) {
      for (let y = kb + 6; y < kt - 3; y += 6) for (let u = -w / 2 + 2.5; u <= w / 2 - 2.5; u += 3.5) {
        const lx = fx + (ry === 0 || ry === Math.PI ? u : 0) + Math.sin(ry) * 0.02, lz = fz + (ry === 0 || ry === Math.PI ? 0 : u) + Math.cos(ry) * 0.02, [x, z] = W(lx, lz);
        M.dark.add(new THREE.BoxGeometry(0.5, 1.6, 0.1), M4(x, y, z, kr + ry));
      }
    }
    if (!S.ruin) {
      if (great || R() < 0.6) {
        M.stone.add(new THREE.BoxGeometry(kw + 0.8, 0.9, kd + 0.8), M4(kx, kt + 0.45, kz, kr));
        M.slate.add(new THREE.ConeGeometry(Math.hypot(kw, kd) * 0.58, Math.max(kw, kd) * 0.85, 4, 1, true), M4(kx, kt + 0.9 + Math.max(kw, kd) * 0.425, kz, kr + Math.PI / 4, kw / Math.hypot(kw, kd) * 1.41, 1, kd / Math.hypot(kw, kd) * 1.41));
      } else {
        for (const [ex, ez, len, ry] of [[0, kd / 2 - 0.3, kw, 0], [0, -kd / 2 + 0.3, kw, 0], [kw / 2 - 0.3, 0, kd, Math.PI / 2], [-kw / 2 + 0.3, 0, kd, Math.PI / 2]]) {
          for (let u = -len / 2 + 0.7; u < len / 2 - 0.5; u += 2.2) { const [x, z] = W(ry ? ex : u, ry ? u : ez); M.stone.add(new THREE.BoxGeometry(1.1, 1.1, 0.6), M4(x, kt + 0.55, z, kr + ry)); }
        }
      }
      // corner turrets (bartizans) under little cones
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const [x, z] = W(sx * kw / 2, sz * kd / 2), r = great ? 1.7 : 1.1;
        M.stone.add(new THREE.CylinderGeometry(r, r * 0.6, 4.5, 12), M4(x, kt - 1.2, z));
        M.slate.add(new THREE.ConeGeometry(r * 1.2, r * 2.6, 12, 1, true), M4(x, kt + 1.03 + r * 1.3, z));
      }
      // the banner: blue, the golden sun on it, hanging down the face toward the gate
      const bw = great ? 4 : 2.6, bh = great ? 12 : 6.5, [bx, bz] = W(0, kd / 2 + 0.12);
      M.blue.add(new THREE.PlaneGeometry(bw, bh), M4(bx, kt - 1.5 - bh / 2, bz, kr));
      const [sx2, sz2] = W(0, kd / 2 + 0.16);
      M.gold.add(new THREE.ShapeGeometry(sunShape(bw * 0.32)), M4(sx2, kt - 1.5 - bh * 0.38, sz2, kr));
      M.gold.add(new THREE.PlaneGeometry(bw, 0.35), M4(sx2, kt - 1.5 - bh + 0.17, sz2, kr));
    }
    this.list.push({ x: S.x, z: S.z, R: S.R, great, ruin: !!S.ruin, top, keep: kt, gate: V[gateK] });
  }

  // the gatehouse: two square towers flanking a vaulted passage through the wall (open: one can walk in), a dark
  // vault over it, the portcullis raised, the wooden gates folded back
  _gate(cx, cz, ux, uz, ox, oz, top, wallT, great) {
    const M = this.M, g = this.groundAt, ry = Math.atan2(ux, uz), gw = 4.8, th = great ? 4.6 : 3.4, gh = 5.2;
    const gl = g(cx, cz);
    for (const s of [-1, 1]) {
      const x = cx + ux * s * (gw / 2 + th / 2) + ox * 0.6, z = cz + uz * s * (gw / 2 + th / 2) + oz * 0.6;
      const b = Math.min(g(x, z), g(x + ox * th / 2, z + oz * th / 2)) - 2, t = top + (great ? 5 : 3);
      M.stone.add(new THREE.BoxGeometry(th, t - b, wallT + 2.4), M4(x, (t + b) / 2, z, ry + Math.PI / 2));
      this._box(x, z, th / 2, (wallT + 2.4) / 2, ry + Math.PI / 2, b, t);
      for (let u = -th / 2 + 0.6; u <= th / 2 - 0.5; u += 1.6) M.stone.add(new THREE.BoxGeometry(1.0, 1.1, 0.6), M4(x + ux * u + ox * (wallT / 2 + 1.0), t + 0.55, z + uz * u + oz * (wallT / 2 + 1.0), ry + Math.PI / 2));
    }
    // over the passage: the wall carried across from the arch's crown up to the walk
    M.stone.add(new THREE.BoxGeometry(gw, top - (gl + gh), wallT), M4(cx, (top + gl + gh) / 2, cz, ry + Math.PI / 2));
    M.dark.add(new THREE.BoxGeometry(gw - 0.2, 0.4, wallT - 0.2), M4(cx, gl + gh - 0.2, cz, ry + Math.PI / 2));
    // the portcullis, raised into the vault (its teeth show), the gates folded back against the passage's sides
    for (let u = -gw / 2 + 0.35; u < gw / 2 - 0.2; u += 0.45) M.iron.add(new THREE.BoxGeometry(0.08, 1.6, 0.08), M4(cx + ux * u + ox * (wallT / 2 - 0.3), gl + gh + 0.4, cz + uz * u + oz * (wallT / 2 - 0.3), ry));
    for (const s of [-1, 1]) M.wood.add(new THREE.BoxGeometry(0.15, gh - 0.4, gw / 2 - 0.2), M4(cx + ux * s * (gw / 2 - 0.1) - ox * 0.6, gl + (gh - 0.4) / 2, cz + uz * s * (gw / 2 - 0.1) - oz * 0.6, ry + Math.PI / 2));
  }

  _box(x, z, hw, hd, rot, y0, y1) {
    const W = this.world;
    if (!W) return;
    const b = W.addStatic(new W.Box(x, z, hw, hd, rot, y0, y1, 'castle'));
    this.boxes.push(b);
  }

  // their colliders: solid in the dark world only
  setWorld(w) { for (const b of this.boxes) b.ghost = w !== 1; }

  update(dt, { active }) {
    if (active === this.on) return;
    this.on = active;
    for (const m of this.meshes) m.visible = active;
  }
}
