import * as THREE from 'three';

// (V137) The export's geometry tools: triangle soups per material, welding, the glTF 2.0 binary (.glb) writer, and the
// loose parts of a merged landmark found again. No game code here: scene3d.js decides what is exported.

export const plain = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[„”“"‚’'`]/g, '').replace(/[^\x20-\x7e]/g, '-').replace(/\s+/g, ' ').trim();
export const slug = (s) => plain(s).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 56) || 'x';
// a name not given yet: 'Casa', 'Casa 002'...
export class Names {
  constructor() { this.n = new Map(); }
  of(name) { const k = name.toLowerCase(), c = (this.n.get(k) ?? 0) + 1; this.n.set(k, c); return c === 1 ? name : this.of(`${name} ${String(c).padStart(3, '0')}`); }
}

export class Grow {
  constructor(T = Float32Array, n = 192) { this.T = T; this.a = new T(n); this.n = 0; }
  room(k) { if (this.n + k <= this.a.length) return; let m = this.a.length * 2; while (m < this.n + k) m *= 2; const b = new this.T(m); b.set(this.a.subarray(0, this.n)); this.a = b; }
  push(v) { this.room(1); this.a[this.n++] = v; }
  view() { return this.a.subarray(0, this.n); }
}

// what a car's glass draws twice (its two sides) and the like: each range of a geometry once
const rangesOf = (geo, mats, count) => {
  if (!Array.isArray(mats)) return [[0, count, mats]];
  if (!geo.groups.length) return [[0, count, mats[0]]];
  return geo.groups.filter((r, i) => !geo.groups.slice(0, i).some(q => q.start === r.start && q.count === r.count)).map(r => [r.start, Math.min(count, r.start + r.count), mats[r.materialIndex]]);
};

const V = new THREE.Vector3(), NM = new THREE.Matrix3();
// triangles by material record ({ vcol, T: the texture transform, flipV })
export class Soup {
  constructor() { this.b = new Map(); }
  bucket(rec) {
    let a = this.b.get(rec);
    if (!a) this.b.set(rec, a = { rec, p: new Grow(), n: new Grow(), u: new Grow(), c: rec.vcol ? new Grow() : null });
    return a;
  }
  get tris() { let n = 0; for (const a of this.b.values()) n += a.p.n / 9; return n; }
  // mats: the mesh's material(s); recOf: material -> record, or null to leave its triangles out; from, to: a part of it
  add(geo, M, mats, recOf, from = 0, to = Infinity) {
    const P = geo.attributes.position; if (!P) return this;
    let N = geo.attributes.normal;
    if (!N) { geo = geo.clone(); geo.computeVertexNormals(); N = geo.attributes.normal; }
    const U = geo.attributes.uv, C = geo.attributes.color, idx = geo.index ? geo.index.array : null;
    const count = Math.min(to, idx ? idx.length : P.count, geo.drawRange.start + geo.drawRange.count);
    const e = M.elements; NM.getNormalMatrix(M);
    const flip = M.determinant() < 0;
    for (const [r0, r1, m] of rangesOf(geo, mats, count)) {
      const rec = m && recOf(m); if (!rec) continue;
      const a = this.bucket(rec), T = rec.T, n = Math.max(0, r1 - Math.max(r0, from));
      a.p.room(n * 3); a.n.room(n * 3); a.u.room(n * 2); if (a.c) a.c.room(n * 3);
      for (let k = Math.max(r0, from); k < r1 - 2; k += 3) for (let t = 0; t < 3; t++) {
        const kk = k + (flip ? (3 - t) % 3 : t), i = idx ? idx[kk] : kk;
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        a.p.a[a.p.n++] = e[0] * x + e[4] * y + e[8] * z + e[12]; a.p.a[a.p.n++] = e[1] * x + e[5] * y + e[9] * z + e[13]; a.p.a[a.p.n++] = e[2] * x + e[6] * y + e[10] * z + e[14];
        V.fromBufferAttribute(N, i).applyMatrix3(NM); a.n.a[a.n.n++] = V.x; a.n.a[a.n.n++] = V.y; a.n.a[a.n.n++] = V.z;
        let u = U ? U.getX(i) : 0, v = U ? U.getY(i) : 0;
        if (T) { const q = T[0] * u + T[1] * v + T[2]; v = T[3] * u + T[4] * v + T[5]; u = q; }
        a.u.a[a.u.n++] = u; a.u.a[a.u.n++] = rec.flipV === false ? v : 1 - v;
        if (a.c) { a.c.a[a.c.n++] = C ? C.getX(i) : 1; a.c.a[a.c.n++] = C ? C.getY(i) : 1; a.c.a[a.c.n++] = C ? C.getZ(i) : 1; }
      }
    }
    return this;
  }
  bounds() {
    const b = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity };
    for (const a of this.b.values()) { const p = a.p.a; for (let i = 0; i < a.p.n; i += 3) { b.x0 = Math.min(b.x0, p[i]); b.x1 = Math.max(b.x1, p[i]); b.y0 = Math.min(b.y0, p[i + 1]); b.y1 = Math.max(b.y1, p[i + 1]); b.z0 = Math.min(b.z0, p[i + 2]); b.z1 = Math.max(b.z1, p[i + 2]); } }
    return b;
  }
  // every triangle to the record pick(bucket, triangle) gives it
  sorted(pick) {
    const out = new Soup();
    for (const a of this.b.values()) for (let t = 0; t < a.p.n / 9; t++) {
      const b = out.bucket(pick(a, t));
      for (const [g, w] of [['p', 9], ['n', 9], ['u', 6]]) { b[g].room(w); b[g].a.set(a[g].a.subarray(t * w, t * w + w), b[g].n); b[g].n += w; }
    }
    return out;
  }
  // the vertex colours made into materials (tint: record, colour -> record): a wall's colour is then its material's,
  // changed in one place, and every program shows it. A triangle shaded across takes its mean
  tinted(tint) {
    const s8 = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)), by = new Map();
    return this.sorted((a, t) => {
      if (!a.c) return a.rec;
      const c = a.c.a, o = t * 9, m = [0, 1, 2].map(i => (c[o + i] + c[o + 3 + i] + c[o + 6 + i]) / 3), k = (s8(m[0]) << 16) | (s8(m[1]) << 8) | s8(m[2]);
      let of = by.get(a); if (!of) by.set(a, of = new Map());
      let rec = of.get(k); if (!rec) of.set(k, rec = tint(a.rec, m));
      return rec;
    });
  }
  // moved by a turn about y and a shift: into the frame of an object standing at (x, y, z), turned by rot
  local({ x, y, z, rot = 0 }) {
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const a of this.b.values()) {
      const p = a.p.a, n = a.n.a;
      for (let i = 0; i < a.p.n; i += 3) { const dx = p[i] - x, dz = p[i + 2] - z; p[i] = c * dx - s * dz; p[i + 1] -= y; p[i + 2] = s * dx + c * dz; }
      if (rot) for (let i = 0; i < a.n.n; i += 3) { const nx = n[i], nz = n[i + 2]; n[i] = c * nx - s * nz; n[i + 2] = s * nx + c * nz; }
    }
    return this;
  }
  prims(round) { return [...this.b.values()].filter(a => a.p.n).map(a => ({ rec: a.rec, ...weld(a.p.view(), a.n.view(), a.u.view(), a.c?.view(), round) })).filter(p => p.I.length); }
}

// One vertex for the corners that are the same in place, normal, texture and colour; the numbers rounded where nobody can
// see it (0.24 mm, 0.1 degrees, 1/16384 of a texture; FAR: 2 mm, 0.9 degrees, 1/2048), so the files pack well. Slivers
// that fall together are dropped
export const FINE = [4096, 512, 16384], FAR = [512, 64, 2048];
export function weld(P, N, U, C, [RP, RN, RU] = FINE) {
  const nv = P.length / 3; let size = 4; while (size < nv * 2) size <<= 1;
  const table = new Int32Array(size).fill(-1), key = new Int32Array(nv * 11), map = new Uint32Array(nv), k = new Int32Array(11);
  const oP = new Float32Array(nv * 3), oN = new Float32Array(nv * 3), oU = U ? new Float32Array(nv * 2) : null, oC = C ? new Uint16Array(nv * 4) : null;
  let n = 0;
  for (let i = 0; i < nv; i++) {
    const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
    for (let c = 0; c < 3; c++) { k[c] = Math.round(P[i * 3 + c] * RP); k[3 + c] = l > 1e-6 ? Math.round(N[i * 3 + c] / l * RN) : c === 1 ? RN : 0; k[8 + c] = C ? Math.round(Math.max(0, Math.min(1, C[i * 3 + c])) * 65535) : 0; }
    k[6] = U ? Math.round(U[i * 2] * RU) : 0; k[7] = U ? Math.round(U[i * 2 + 1] * RU) : 0;
    let h = 2166136261; for (let t = 0; t < 11; t++) h = Math.imul(h ^ k[t], 16777619);
    h ^= h >>> 15;
    for (let s = (h >>> 0) & (size - 1); ; s = (s + 1) & (size - 1)) {
      const e = table[s];
      if (e < 0) {
        table[s] = n; key.set(k, n * 11);
        const nl = Math.hypot(k[3], k[4], k[5]) || 1;                    // (rounded, then of length 1 again: glTF asks for it)
        for (let c = 0; c < 3; c++) { oP[n * 3 + c] = k[c] / RP; oN[n * 3 + c] = k[3 + c] / nl; if (C) oC[n * 4 + c] = k[8 + c]; }
        if (U) { oU[n * 2] = k[6] / RU; oU[n * 2 + 1] = k[7] / RU; }
        if (C) oC[n * 4 + 3] = 65535;
        map[i] = n++; break;
      }
      let same = true; for (let t = 0; t < 11; t++) if (key[e * 11 + t] !== k[t]) { same = false; break; }
      if (same) { map[i] = e; break; }
    }
  }
  const I = new Uint32Array(nv); let m = 0;
  const at = (a, b) => key[a * 11] === key[b * 11] && key[a * 11 + 1] === key[b * 11 + 1] && key[a * 11 + 2] === key[b * 11 + 2];
  for (let t = 0; t < nv; t += 3) { const a = map[t], b = map[t + 1], c = map[t + 2]; if (at(a, b) || at(b, c) || at(a, c)) continue; I[m++] = a; I[m++] = b; I[m++] = c; }
  return { P: oP.slice(0, n * 3), N: oN.slice(0, n * 3), U: oU?.slice(0, n * 2) ?? null, C: oC?.slice(0, n * 4) ?? null, I: n < 65535 ? Uint16Array.from(I.subarray(0, m)) : I.slice(0, m) };
}

// a .glb: meshes with their materials (as glTF's own, matJson: record -> its JSON), nodes; the pictures stay beside it
export class Glb {
  // up: the way from the file to the folder that holds texturi/ ('../' for scena/x.glb)
  constructor(matJson, up = '../') {
    this.matJson = matJson; this.up = up; this.parts = []; this.off = 0; this.mats = new Map(); this.tex = new Map(); this.tris = 0;
    this.json = { asset: { version: '2.0', generator: 'Poiana Campina: export 3D', copyright: 'Harta: © OpenStreetMap contributors (ODbL). Relief: FABDEM; culoarea solului: Sentinel-2 cloudless, EOX (CC BY-NC-SA 4.0): fara uz comercial' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], textures: [], images: [], samplers: [{ wrapS: 10497, wrapT: 10497 }, { wrapS: 33071, wrapT: 33071 }], accessors: [], bufferViews: [], buffers: [] };
  }
  view(arr, target) {
    const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - b.byteLength % 4) % 4;
    this.parts.push(b); if (pad) this.parts.push(new Uint8Array(pad));
    this.json.bufferViews.push({ buffer: 0, byteOffset: this.off, byteLength: b.byteLength, ...(target ? { target } : {}) });
    this.off += b.byteLength + pad;
    return this.json.bufferViews.length - 1;
  }
  acc(arr, type, componentType, target, more = {}) {
    const w = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type];
    this.json.accessors.push({ bufferView: this.view(arr, target), componentType, count: arr.length / w, type, ...more });
    return this.json.accessors.length - 1;
  }
  texture(file, clamp) {
    const k = file + (clamp ? '|c' : ''); if (this.tex.has(k)) return this.tex.get(k);
    let i = this.json.images.findIndex(m => m.uri === this.up + file); if (i < 0) i = this.json.images.push({ uri: this.up + file }) - 1;
    this.json.textures.push({ source: i, sampler: clamp ? 1 : 0 }); this.tex.set(k, this.json.textures.length - 1);
    return this.tex.get(k);
  }
  material(rec) { if (!this.mats.has(rec)) { this.mats.set(rec, this.json.materials.length); this.json.materials.push(this.matJson(rec, this)); } return this.mats.get(rec); }
  // prims: Soup.prims(); returns the mesh's index, or -1 with nothing in it
  mesh(name, prims) {
    const out = [];
    for (const p of prims) {
      if (!p.I.length) continue;
      const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < p.P.length; i++) { const c = i % 3; if (p.P[i] < mn[c]) mn[c] = p.P[i]; if (p.P[i] > mx[c]) mx[c] = p.P[i]; }
      const attributes = { POSITION: this.acc(p.P, 'VEC3', 5126, 34962, { min: mn, max: mx }) };
      if (p.N) attributes.NORMAL = this.acc(p.N, 'VEC3', 5126, 34962);
      if (p.U) attributes.TEXCOORD_0 = this.acc(p.U, 'VEC2', 5126, 34962);
      if (p.C) attributes.COLOR_0 = this.acc(p.C, 'VEC4', 5123, 34962, { normalized: true });
      out.push({ attributes, indices: this.acc(p.I, 'SCALAR', p.I instanceof Uint16Array ? 5123 : 5125, 34963), material: this.material(p.rec) });
      this.tris += p.I.length / 3;
    }
    if (!out.length) return -1;
    this.json.meshes.push({ name, primitives: out });
    return this.json.meshes.length - 1;
  }
  // { name, mesh, at: { x, y, z, rot }, translation, rotation, scale, children, extras }; root: stands in the scene itself
  node({ at, root = true, ...o }) {
    const n = {};
    for (const [k, v] of Object.entries(o)) if (v !== undefined && !(Array.isArray(v) && !v.length)) n[k] = v;
    if (at) { n.translation = [at.x, at.y, at.z]; if (at.rot) n.rotation = [0, Math.sin(at.rot / 2), 0, Math.cos(at.rot / 2)]; }
    const i = this.json.nodes.push(n) - 1;
    if (root) this.json.scenes[0].nodes.push(i);
    return i;
  }
  blob() {
    const j = this.json;
    for (const k of ['materials', 'textures', 'images', 'meshes', 'accessors', 'bufferViews']) if (!j[k].length) delete j[k];
    if (!j.textures) delete j.samplers;
    j.buffers = this.off ? [{ byteLength: this.off }] : undefined;
    let s = new TextEncoder().encode(JSON.stringify(j)); const pad = (4 - s.length % 4) % 4;
    if (pad) { const t = new Uint8Array(s.length + pad).fill(32); t.set(s); s = t; }
    const head = (len, type) => new Uint8Array(new Uint32Array([len, type]).buffer);
    const total = 12 + 8 + s.length + (this.off ? 8 + this.off : 0);
    return new Blob([new Uint8Array(new Uint32Array([0x46546c67, 2, total]).buffer), head(s.length, 0x4e4f534a), s, ...(this.off ? [head(this.off, 0x004e4942), ...this.parts] : [])], { type: 'model/gltf-binary' });
  }
}

// A merged place taken apart again: the pieces that hold together (they share corners, or their boxes touch) are one
// object, the ground (paving, platforms' tops, verges) is kept apart by its material, the crumbs go with their neighbours.
// Returns [{ soup, ground: a record or null, main: the record that covers most of it }]
export function pieces(soup, { reach = 0.015, span = 40, cell = 60, crumb = 0.35, shell = Infinity } = {}) {
  const bs = [...soup.b.values()], first = []; let nt = 0;
  for (const a of bs) { first.push(nt); nt += a.p.n / 9; }
  if (!nt) return [];
  // the corners by place (1 mm), the triangles joined through them
  let size = 4; while (size < nt * 6) size <<= 1;
  const table = new Int32Array(size).fill(-1), key = new Int32Array(nt * 9), id = new Int32Array(nt * 3); let nk = 0;
  const up = []; const find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  const join = (a, b) => { a = find(a); b = find(b); if (a !== b) up[b] = a; };
  bs.forEach((a, bi) => {
    const p = a.p.a;
    for (let i = 0; i < a.p.n / 3; i++) {
      const x = Math.round(p[i * 3] * 1000), y = Math.round(p[i * 3 + 1] * 1000), z = Math.round(p[i * 3 + 2] * 1000);
      let h = Math.imul(Math.imul(Math.imul(2166136261 ^ x, 16777619) ^ y, 16777619) ^ z, 16777619); h ^= h >>> 15;
      let s = (h >>> 0) & (size - 1);
      for (; ; s = (s + 1) & (size - 1)) { const e = table[s]; if (e < 0) { table[s] = nk; key[nk * 3] = x; key[nk * 3 + 1] = y; key[nk * 3 + 2] = z; up.push(nk); id[first[bi] * 3 + i] = nk++; break; } if (key[e * 3] === x && key[e * 3 + 1] === y && key[e * 3 + 2] === z) { id[first[bi] * 3 + i] = e; break; } }
    }
  });
  for (let t = 0; t < nt; t++) { join(id[t * 3], id[t * 3 + 1]); join(id[t * 3], id[t * 3 + 2]); }
  // each piece: its box, its area, how much of it lies flat, its materials
  const C = new Map();
  bs.forEach((a, bi) => {
    const p = a.p.a, n = a.n.a;
    for (let t = 0; t < a.p.n / 9; t++) {
      const r = find(id[(first[bi] + t) * 3]); let c = C.get(r);
      if (!c) C.set(r, c = { b: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], area: 0, flat: 0, t: [], m: new Map() });
      const o = t * 9; for (let q = 0; q < 9; q++) { const k = q % 3; c.b[k] = Math.min(c.b[k], p[o + q]); c.b[k + 3] = Math.max(c.b[k + 3], p[o + q]); }
      const ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
      const ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
      c.area += ar; if (n[o + 1] > 0.75) c.flat += ar; c.t.push(bi, t); c.m.set(a.rec, (c.m.get(a.rec) ?? 0) + ar);
    }
  });
  const L = [...C.values()], W = (c) => Math.max(c.b[3] - c.b[0], c.b[5] - c.b[2]), S = (c) => Math.min(c.b[3] - c.b[0], c.b[5] - c.b[2]);
  const main = (c) => [...c.m].sort((a, b) => b[1] - a[1])[0][0];
  for (const c of L) c.ground = c.flat > 0.55 * c.area && W(c) > 2.5 && S(c) > 0.35 && c.area > 2.5 && c.b[4] - c.b[1] < 0.4 + 0.25 * W(c) ? main(c) : null;
  // a room's floor, walls and ceiling (two of their sides over `shell`): each kind of them a piece, so the furniture comes apart
  if (shell < Infinity) for (const c of L) if (!c.ground && [c.b[3] - c.b[0], c.b[4] - c.b[1], c.b[5] - c.b[2]].sort((a, b) => b - a)[1] > shell) c.ground = main(c);
  // boxes that touch (a table's legs and top), not through the ground, and not into one endless thing
  const T = L.filter(c => !c.ground).sort((a, b) => a.b[0] - b.b[0]); T.forEach((c, i) => { c.i = i; c.up = i; c.B = [...c.b]; });
  const top = (i) => { while (T[i].up !== i) i = T[i].up = T[T[i].up].up; return i; };
  const merge = (r, near, far) => {
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length && T[j].b[0] <= T[i].b[3] + r; j++) {
      const A = T[i].b, B = T[j].b; if (B[1] > A[4] + r || A[1] > B[4] + r || B[2] > A[5] + r || A[2] > B[5] + r) continue;
      const a = top(i), b = top(j); if (a === b || !near(T[a], T[b])) continue;
      const X = T[a].B, Y = T[b].B, U = [0, 1, 2].map(k => Math.min(X[k], Y[k])).concat([3, 4, 5].map(k => Math.max(X[k], Y[k])));
      if (Math.max(U[3] - U[0], U[5] - U[2]) > far && Math.max(X[3] - X[0], X[5] - X[2], Y[3] - Y[0], Y[5] - Y[2]) <= far) continue;
      T[b].up = a; T[a].B = U; T[a].area2 = (T[a].area2 ?? T[a].area) + (T[b].area2 ?? T[b].area);
    }
  };
  const diag = (c) => Math.hypot(c.B[3] - c.B[0], c.B[4] - c.B[1], c.B[5] - c.B[2]);
  merge(reach, () => true, span);
  merge(0.5, (a, b) => Math.min(diag(a), diag(b)) < crumb, span);               // (a bolt by its post)
  const out = new Map();
  const put = (k, c, ground) => { let o = out.get(k); if (!o) out.set(k, o = { ground, soup: new Soup(), t: bs.map(() => []), m: new Map() }); for (const [r, v] of c.m) o.m.set(r, (o.m.get(r) ?? 0) + v); for (let i = 0; i < c.t.length; i += 2) o.t[c.t[i]].push(c.t[i + 1]); };
  for (const c of L) if (c.ground) put(`g${bs.findIndex(a => a.rec === c.ground)}|${Math.floor((c.b[0] + c.b[3]) / 2 / cell)}|${Math.floor((c.b[2] + c.b[5]) / 2 / cell)}`, c, c.ground); else put(top(c.i), c, null);
  for (const o of out.values()) {
    o.t.forEach((list, bi) => {
      if (!list.length) return;
      const a = bs[bi], d = o.soup.bucket(a.rec), k = list.length;
      d.p.room(k * 9); d.n.room(k * 9); d.u.room(k * 6); d.c?.room(k * 9);
      for (const t of list) for (const [g, w] of [['p', 9], ['n', 9], ['u', 6], ['c', 9]]) if (d[g]) { d[g].a.set(a[g].a.subarray(t * w, t * w + w), d[g].n); d[g].n += w; }
    });
    o.main = [...o.m].sort((x, y) => y[1] - x[1])[0][0]; delete o.t; delete o.m;
  }
  return [...out.values()];
}
