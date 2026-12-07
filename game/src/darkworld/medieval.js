import * as THREE from 'three';
import { GEO } from '../geo/data.js';
import { dwOnly } from './state.js';
import { dwRestyle } from './restyle.js';

// (V133) The houses of the world beyond, changed in shape too (their skins: restyle.js): on a corner of the larger
// ones a round stone turret under a slate cone, a finial and the order's pennant; iron torches burning on the corners
// of the rest. Near the eye only (they come and go as it moves, out past where the eye would see them pop), drawn only
// where the eye looks into that world (dwOnly), one instanced draw per part. Nothing in this world.
const R_TURRET = 280, R_TORCH = 120, MAX_T = { 'Scăzută': 24, 'Medie': 40, 'Înaltă': 56, 'Ultra': 72 }, MAX_F = 150;
const RESCAN = 35, CELL = 64, MIN_AREA = 95;          // m, m, m²: a turret only on a house this big or bigger
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

function inst(geo, mat, n, scene) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.userData.noAO = true;
  scene.add(m);
  return m;
}

export class Medieval {
  constructor(scene, { groundAt, quality = 'Medie' }) {
    this.groundAt = groundAt;
    const nT = MAX_T[quality] ?? 40;
    // the turret: its stone body (coursed stone beyond the portal: restyle.js), the corbelled ring under the roof, the
    // slate cone, the finial, the pennant; the torches: the bracket and haft, the flame
    const stone = dwOnly(dwRestyle(new THREE.MeshStandardMaterial({ color: 0x77726a, roughness: 0.95 }), 'stone'));
    const slate = dwOnly(dwRestyle(new THREE.MeshStandardMaterial({ color: 0x33363e, roughness: 0.75, side: THREE.DoubleSide }), 'slate'));
    const iron = dwOnly(new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.6, metalness: 0.6 }));
    const cloth = dwOnly(new THREE.MeshStandardMaterial({ color: 0x1f418c, roughness: 0.9, side: THREE.DoubleSide }));
    const flame = dwOnly(new THREE.MeshBasicMaterial({ color: 0xffb04a, toneMapped: false }));
    const body = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, 0.5, 0);
    const ring = new THREE.CylinderGeometry(1.14, 1.0, 0.45, 16, 1, false).translate(0, 0.225, 0);
    const cone = new THREE.ConeGeometry(1.24, 1, 16, 1, true).translate(0, 0.5, 0);
    const pole = new THREE.CylinderGeometry(0.035, 0.05, 1.6, 6).translate(0, 0.8, 0);
    const flag = new THREE.BufferGeometry();
    flag.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.55, 0, 0, 1.15, 0, 1.0, 1.32, 0.04], 3));
    flag.computeVertexNormals();
    const haft = new THREE.CylinderGeometry(0.03, 0.025, 0.55, 6).translate(0, 0.27, 0).rotateX(0.35);
    const bracket = new THREE.BoxGeometry(0.06, 0.06, 0.28).translate(0, -0.1, 0.12);      // (from the wall out: +z)
    const fl = new THREE.ConeGeometry(0.09, 0.32, 7).translate(0, 0.16, 0);
    this.parts = {
      body: inst(body, stone, nT, scene), ring: inst(ring, stone, nT, scene), cone: inst(cone, slate, nT, scene),
      pole: inst(pole, iron, nT, scene), flag: inst(flag, cloth, nT, scene),
      haft: inst(haft, iron, MAX_F, scene), bracket: inst(bracket, iron, MAX_F, scene), flame: inst(fl, flame, MAX_F, scene),
    };
    this.nT = nT; this.torches = []; this.last = null; this.index = null; this.on = false; this.t = 0;
  }

  // the houses by 64 m cells (built the first time that world is seen)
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
      const e = { b, cx, cz, area: Math.abs(a) / 2, h: hash(String(b.id)) };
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

  // the eave's height of a house (as buildings.js builds it, near enough)
  _top(b) { return b.y1 + 0.6 + (b.lv || 1) * 2.85; }
  // a corner of its footprint picked by its own hash, the way out from its middle there
  _corner(e, k = 0) {
    const p = e.b.p, n = p.length / 2, i = Math.floor(((e.h * 997 + k * 0.37) % 1) * n) % n;
    const x = p[2 * i], z = p[2 * i + 1], dx = x - e.cx, dz = z - e.cz, l = Math.hypot(dx, dz) || 1;
    return { x, z, ux: dx / l, uz: dz / l };
  }

  _place(cam) {
    const P = this.parts, T = [];
    for (const [, e] of this._near(cam.x, cam.z, R_TURRET)) { if (e.area >= MIN_AREA) T.push(e); if (T.length >= this.nT) break; }
    let k = 0;
    for (const e of T) {
      const c = this._corner(e), R = 1.25 + 0.5 * e.h, x = c.x + c.ux * R * 0.35, z = c.z + c.uz * R * 0.35;
      const g = this.groundAt(x, z) - 0.3, top = Math.max(this._top(e.b), g + 4) + 2.2, H = top - g, coneH = 2.8 + 1.4 * e.h;
      P.body.setMatrixAt(k, _m.compose(_p.set(x, g, z), _q.identity(), _s.set(R, H, R)));
      P.ring.setMatrixAt(k, _m.compose(_p.set(x, top - 0.4, z), _q.identity(), _s.set(R, 1, R)));
      P.cone.setMatrixAt(k, _m.compose(_p.set(x, top, z), _q.identity(), _s.set(R, coneH, R)));
      P.pole.setMatrixAt(k, _m.compose(_p.set(x, top + coneH - 0.15, z), _q.identity(), _s.set(1, 1, 1)));
      P.flag.setMatrixAt(k, _m.compose(_p.set(x, top + coneH - 0.15, z), _q.setFromEuler(_e.set(0, e.h * 6.283, 0)), _s.set(1, 1, 1)));
      k++;
    }
    for (const m of [P.body, P.ring, P.cone, P.pole, P.flag]) { m.count = k; m.instanceMatrix.needsUpdate = true; }
    // the torches: one or two corners of every house near, 2.2 m up, leaning out from the wall
    const F = this.torches; F.length = 0;
    for (const [, e] of this._near(cam.x, cam.z, R_TORCH)) {
      for (let j = 0; j < (e.h > 0.5 ? 2 : 1) && F.length < MAX_F; j++) {
        const c = this._corner(e, j + 1), x = c.x + c.ux * 0.12, z = c.z + c.uz * 0.12;
        F.push({ x, y: this.groundAt(x, z) + 2.1, z, yaw: Math.atan2(c.ux, c.uz), ph: (e.h * 13 + j) % 1 * 6.283 });
      }
      if (F.length >= MAX_F) break;
    }
    for (let i = 0; i < F.length; i++) {
      const f = F[i];
      _q.setFromEuler(_e.set(0, f.yaw, 0));
      P.bracket.setMatrixAt(i, _m.compose(_p.set(f.x, f.y, f.z), _q, _s.set(1, 1, 1)));
      P.haft.setMatrixAt(i, _m.compose(_p.set(f.x + Math.sin(f.yaw) * 0.18, f.y - 0.1, f.z + Math.cos(f.yaw) * 0.18), _q, _s.set(1, 1, 1)));
    }
    for (const m of [P.bracket, P.haft, P.flame]) { m.count = F.length; m.instanceMatrix.needsUpdate = true; }
  }

  // every frame: placed anew after the eye has moved RESCAN m; the flames flicker
  update(dt, { camera, active }) {
    const P = this.parts;
    if (!active) { if (this.on) { for (const k in P) P[k].visible = false; this.on = false; } return; }
    if (!this.on) { for (const k in P) P[k].visible = true; this.on = true; }
    if (!this.index) this._index();
    const cam = camera.position;
    if (!this.last || Math.hypot(cam.x - this.last.x, cam.z - this.last.z) > RESCAN) { this._place(cam); this.last = { x: cam.x, z: cam.z }; }
    this.t += dt;
    const F = this.torches;
    for (let i = 0; i < F.length; i++) {
      const f = F[i], fl = 0.85 + 0.15 * Math.sin(this.t * 11 + f.ph) * Math.sin(this.t * 7.3 + f.ph * 2);
      const ox = Math.sin(f.yaw) * 0.37, oz = Math.cos(f.yaw) * 0.37;           // (at the haft's top: 0.55 m leaning 0.35 rad out)
      P.flame.setMatrixAt(i, _m.compose(_p.set(f.x + ox, f.y + 0.42, f.z + oz), _q.setFromEuler(_e.set(0.1 * Math.sin(this.t * 5 + f.ph), f.yaw, 0)), _s.set(fl, 0.8 + 0.4 * fl, fl)));
    }
    if (F.length) P.flame.instanceMatrix.needsUpdate = true;
  }

  dispose() { for (const k in this.parts) { const m = this.parts[k]; m.removeFromParent(); m.geometry.dispose(); } }
}
