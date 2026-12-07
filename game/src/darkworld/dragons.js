import * as THREE from 'three';
import { DW, DW_MASK_GLSL, dwOnly } from './state.js';
import { forestCode } from '../geo/data.js';

// (V131) The dark world's dragons: two or three great wyverns circling high over the map round wherever the eye
// is, now and then one of them stooping into a low pass near it - a roar, a jet of fire, the climb back up. Ambient
// only: nothing they do touches the player.
//
// Each dragon is one SkinnedMesh (one draw call; ~5k triangles) on a procedural skeleton of 26 bones - spine, neck,
// head and jaw, tail, and per wing the arm and three fingers - built here from lofted rings, tubes and membrane
// panels (no assets). The look survives the dark world's post pass (darkpass.js maps the picture's brightness onto
// its palette and inks the silhouettes): obsidian scales whose belly and throat seams glow like embers under ash
// (emissive, per pixel), molten eyes, and wing skin that lets the crimson sky's light through - so they read as a
// dark shape with a glowing underside against the dark vault and as a black cut-out against the burning horizon.
// They draw only where the eye looks into the dark world (dwOnly, state.js); the fire's particles likewise (the mask
// in their own shaders). Sound (Web Audio, made on the fly): wing beats, roars, the breath of fire - spatial by
// distance and bearing, only while the player is in the dark world.

const COUNT = { 'Scăzută': 2, 'Medie': 2, 'Înaltă': 3, 'Ultra': 3 };
const FIRE_N = { 'Scăzută': 320, 'Medie': 420, 'Înaltă': 520, 'Ultra': 640 };

const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// the share of the way to a target a first-order lag of time constant tau covers in dt (frame-rate independent)
const lag = (dt, tau) => 1 - Math.exp(-dt / tau);
function rngFrom(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------------------------------------------------------
// The skeleton, in the bind pose (model space, m): the dragon looks along +z, up is +y, its left wing on +x. Every
// bone starts unrotated, so a bone's rotation axes are the body's own (x across, y up, z forward).
// [name, parent, x, y, z]
const SKEL = [
  ['pelvis', null, 0, 0, -2.0], ['chest', 'pelvis', 0, 0.1, 1.4],
  ['neck0', 'chest', 0, 0.24, 3.0], ['neck1', 'neck0', 0, 0.4, 4.3], ['neck2', 'neck1', 0, 0.54, 5.6], ['neck3', 'neck2', 0, 0.63, 6.8],
  ['head', 'neck3', 0, 0.68, 7.8], ['jaw', 'head', 0, 0.6, 7.75],
  ['tail0', 'pelvis', 0, 0, -3.6], ['tail1', 'tail0', 0, -0.05, -5.1], ['tail2', 'tail1', 0, -0.1, -6.5],
  ['tail3', 'tail2', 0, -0.14, -7.8], ['tail4', 'tail3', 0, -0.17, -8.9], ['tail5', 'tail4', 0, -0.19, -9.8],
];
for (const [sd, s] of [['L', 1], ['R', -1]]) {
  // the arm (shoulder → elbow → wrist) and three fingers, all three pivoting at the wrist
  SKEL.push([`sh${sd}`, 'chest', 0.95 * s, 0.74, 2.0], [`el${sd}`, `sh${sd}`, 4.4 * s, 0.88, 1.0], [`ha${sd}`, `el${sd}`, 8.6 * s, 0.94, 1.9]);
  for (let f = 1; f <= 3; f++) SKEL.push([`f${f}${sd}`, `ha${sd}`, 8.6 * s, 0.94, 1.9]);
}
const BI = Object.fromEntries(SKEL.map((b, i) => [b[0], i]));
const TIP = [null, [14.2, 0.74, -1.5], [12.4, 0.56, -5.1], [9.0, 0.42, -6.6]];      // the fingertips (left wing)
const NECK = ['neck0', 'neck1', 'neck2', 'neck3', 'head'], NECK_W = [0.18, 0.22, 0.24, 0.2, 0.16];
const TAIL = ['tail0', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5'];
const MOUTH = new THREE.Vector3(0, 0.6, 9.9);        // where the fire leaves (between the jaws, near the tip)

// The body's profile along z: [z, centre y, half-width, half-height] - a long tapering tail, deep chest, a long neck
const BODY = [
  [-10.4, -0.2, 0.03, 0.03], [-9.7, -0.19, 0.11, 0.13], [-8.6, -0.16, 0.2, 0.23], [-7.3, -0.12, 0.32, 0.35],
  [-5.8, -0.06, 0.48, 0.52], [-4.2, -0.01, 0.72, 0.76], [-2.6, 0, 0.98, 0.98], [-0.8, 0.04, 1.1, 1.08],
  [0.8, 0.08, 1.1, 1.12], [1.9, 0.12, 0.96, 1.04], [2.8, 0.2, 0.68, 0.76], [3.8, 0.32, 0.49, 0.55],
  [5.2, 0.48, 0.39, 0.44], [6.6, 0.6, 0.36, 0.41], [7.4, 0.65, 0.39, 0.43], [8.0, 0.68, 0.39, 0.41],
];
function bodyAt(z) {
  let k = 0;
  while (k < BODY.length - 2 && z > BODY[k + 1][0]) k++;
  const a = BODY[Math.max(k - 1, 0)], b = BODY[k], c = BODY[k + 1], d = BODY[Math.min(k + 2, BODY.length - 1)];
  const t = clamp((z - b[0]) / (c[0] - b[0]), 0, 1), t2 = t * t, t3 = t2 * t;
  // (Catmull-Rom through the keys: a smooth body, no kinks at them)
  const cr = (i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t2 + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t3);
  return [cr(1), Math.max(cr(2), 0.02), Math.max(cr(3), 0.02)];
}
// Which bones carry a point of the body at z: its segment's bone, blended with the next one over ±0.55 m round each
// joint (the body bends smoothly there instead of creasing)
const CUTS = [-9.8, -8.9, -7.8, -6.5, -5.1, -3.6, 1.4, 3.0, 4.3, 5.6, 6.8, 7.8];
const OWN = ['tail5', 'tail4', 'tail3', 'tail2', 'tail1', 'tail0', 'pelvis', 'chest', 'neck0', 'neck1', 'neck2', 'neck3', 'head'].map(n => BI[n]);
function spineW(z) {
  let k = 0;
  while (k < CUTS.length && z >= CUTS[k]) k++;
  const BL = 0.55, w = [];
  let own = 1;
  if (k > 0 && z - CUTS[k - 1] < BL) { const t = 0.5 * (1 - (z - CUTS[k - 1]) / BL); w.push([OWN[k - 1], t]); own -= t; }
  if (k < CUTS.length && CUTS[k] - z < BL) { const t = 0.5 * (1 - (CUTS[k] - z) / BL); w.push([OWN[k + 1], t]); own -= t; }
  w.push([OWN[k], own]);
  return w;
}
const wb = (name) => [[BI[name], 1]];
function wmix(a, b, t) { return [...a.map(([i, w]) => [i, w * (1 - t)]), ...b.map(([i, w]) => [i, w * t])]; }

// colours (linear albedo; each dragon's material tints them a little)
const C_TOP = [0.024, 0.022, 0.027], C_BELLY = [0.06, 0.036, 0.028], C_MEMB = [0.05, 0.024, 0.022];
const C_HORN = [0.13, 0.11, 0.095], C_TOOTH = [0.32, 0.29, 0.24], C_EYE = [0.5, 0.3, 0.05], C_MOUTH = [0.16, 0.025, 0.02];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// aDrag.w, the kind of surface: 0 scales, 1 wing skin, 2 eye, 3 horn/claw/tooth, 4 the mouth's inside
const K_SCALE = 0, K_SKIN = 1, K_EYE = 2, K_HORN = 3, K_MOUTH = 4;

// A mesh being built: per vertex its place, colour, aDrag (x, y: the surface's own coordinates for the shader's
// patterns; z: how much of the belly's ember glow it has; w: the kind) and its four strongest bone weights
class Mesher {
  constructor() { this.p = []; this.c = []; this.d = []; this.si = []; this.sw = []; this.ix = []; this.n = 0; }
  v(p, col, d, w) {
    const m = new Map();
    for (const [i, x] of w) if (x > 1e-4) m.set(i, (m.get(i) || 0) + x);
    const s = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const tot = s.reduce((a, e) => a + e[1], 0) || 1;
    this.p.push(p.x, p.y, p.z); this.c.push(col[0], col[1], col[2]); this.d.push(d[0], d[1], d[2], d[3]);
    for (let k = 0; k < 4; k++) { this.si.push(s[k] ? s[k][0] : 0); this.sw.push(s[k] ? s[k][1] / tot : 0); }
    return this.n++;
  }
  // quads between neighbouring rows of vertices (wrapping round the ring when `wrap`); rows run along the surface's
  // axis and each row turns the right-handed way round it, so the faces look outward
  sheet(rows, wrap) {
    for (let j = 0; j + 1 < rows.length; j++) {
      const A = rows[j], B = rows[j + 1], n = A.length;
      for (let i = 0; i < (wrap ? n : n - 1); i++) { const i1 = (i + 1) % n; this.ix.push(A[i], A[i1], B[i1], A[i], B[i1], B[i]); }
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aDrag', new THREE.Float32BufferAttribute(this.d, 4));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.ix);
    g.computeVertexNormals();
    return g;
  }
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// A tube along a polyline (radii per point; 0 closes it to a point): limbs, horns, claws, teeth, finger bones. ax, ay
// stretch the ring across its two axes (a blade, a flat fin); `ref` picks the first axis (else "down", or "forward"
// for a vertical tube).
function tube(M, pts, radii, sides, col, kind, wFn, opt = {}) {
  const ax = opt.ax ?? 1, ay = opt.ay ?? 1, n = pts.length, rows = [];
  for (let j = 0; j < n; j++) {
    const T = pts[Math.min(j + 1, n - 1)].clone().sub(pts[Math.max(j - 1, 0)]).normalize();
    const R = opt.ref ? opt.ref.clone() : (Math.abs(T.y) < 0.9 ? V(0, -1, 0) : V(0, 0, 1));
    const N = R.sub(T.clone().multiplyScalar(R.dot(T))).normalize(), B = V(0, 0, 0).crossVectors(T, N);
    const row = [], w = wFn(j / (n - 1));
    for (let i = 0; i < sides; i++) {
      const th = i / sides * TAU;
      const p = pts[j].clone().addScaledVector(N, Math.cos(th) * radii[j] * ax).addScaledVector(B, Math.sin(th) * radii[j] * ay);
      row.push(M.v(p, col, [0, 0, 0, kind], w));
    }
    rows.push(row);
  }
  M.sheet(rows, true);
}

// The whole dragon, once (all the dragons share it; each has its own skeleton)
function buildGeometry() {
  const M = new Mesher();

  // the body: rings along z from the tail's tip to inside the skull. aDrag: x = z (the belly plates' pattern runs
  // along it), y = how far round from the belly's midline (0) to the spine (1), z = the ember glow's share (the
  // belly and throat, fading out along the tail)
  const rows = [], NR = 14;
  for (let z = -10.4; z <= 8.0 + 1e-6; z += 0.3) {
    const [cy, rx, ry] = bodyAt(z), w = spineW(z), row = [];
    const along = smooth((z + 8.0) / 4.5);
    for (let i = 0; i < NR; i++) {
      const th = i / NR * TAU, c = Math.cos(th);
      const around = Math.abs(th > Math.PI ? th - TAU : th) / Math.PI;
      const belly = (1 - smooth((around - 0.27) / 0.16)) * along;
      // (a flatter belly, a rounder back)
      const p = V(rx * Math.sin(th), cy - ry * c * (c > 0 ? 0.86 : 1), z);
      row.push(M.v(p, mixc(C_TOP, C_BELLY, belly), [z, around, belly, K_SCALE], w));
    }
    rows.push(row);
  }
  M.sheet(rows, true);

  // the head: the skull an arch over the mouth line closed by the palate, the jaw a trough under it closed by the
  // tongue - two closed shapes, so the opening mouth shows its glowing inside, not a hole
  const mouthY = (z) => 0.6 + 0.04 * (z - 7.6);
  const SK = [[7.55, 0.48, 0.42], [7.9, 0.53, 0.46], [8.3, 0.52, 0.5], [8.7, 0.45, 0.44], [9.1, 0.36, 0.33], [9.5, 0.29, 0.26], [9.9, 0.22, 0.2], [10.25, 0.08, 0.07]];
  const JW = [[7.55, 0.44, 0.38], [7.9, 0.45, 0.36], [8.4, 0.41, 0.32], [8.9, 0.33, 0.26], [9.4, 0.26, 0.2], [9.8, 0.2, 0.15], [10.15, 0.07, 0.06]];
  const lerpKeys = (K, z) => { let k = 0; while (k < K.length - 2 && z > K[k + 1][0]) k++; const t = clamp((z - K[k][0]) / (K[k + 1][0] - K[k][0]), 0, 1); return [K[k][1] + (K[k + 1][1] - K[k][1]) * t, K[k][2] + (K[k + 1][2] - K[k][2]) * t]; };
  const headRows = (keys, z0, z1, arch, bone, glow) => {
    const skin = [], flat = [], NA = 9;
    for (let z = z0; z <= z1 + 1e-6; z += (z1 - z0) / 14) {
      const [rx, rh] = lerpKeys(keys, z), y0 = mouthY(z), row = [], frow = [];
      for (let i = 0; i <= NA; i++) {
        // the skull: from the left side over the top to the right; the jaw: from the right side under the chin
        const th = arch ? Math.PI / 2 + i / NA * Math.PI : -Math.PI / 2 + i / NA * Math.PI;
        const p = V(rx * Math.sin(th), y0 - rh * Math.cos(th), z);
        const around = Math.abs(wrapA(th)) / Math.PI;
        const g = glow ? (1 - smooth((around - 0.2) / 0.2)) * (1 - smooth((z - 8.6) / 0.8)) * 0.8 : 0;
        row.push(M.v(p, mixc(C_TOP, C_BELLY, g), [z, around, g, K_SCALE], wb(bone)));
      }
      // the palate (facing down) / the tongue (facing up): across from -x to +x, or from +x to -x
      for (let i = 0; i <= 3; i++) {
        const x = (arch ? -1 : 1) * rx * (1 - i / 1.5);
        frow.push(M.v(V(x, y0 + (arch ? 0.01 : -0.01), z), C_MOUTH, [z, 0, 0, K_MOUTH], wb(bone)));
      }
      skin.push(row); flat.push(frow);
    }
    M.sheet(skin, false); M.sheet(flat, false);
  };
  headRows(SK, 7.55, 10.25, true, 'head', false);
  headRows(JW, 7.55, 10.15, false, 'jaw', true);
  // teeth along both rims, pointing at each other
  for (const s of [1, -1]) {
    for (let k = 0; k < 6; k++) {
      const z = 8.35 + k * 0.3, [rxS] = lerpKeys(SK, z), [rxJ] = lerpKeys(JW, z + 0.12), y0 = mouthY(z), len = 0.17 - k * 0.012;
      tube(M, [V(s * rxS * 0.86, y0 + 0.03, z), V(s * rxS * 0.8, y0 - len, z + 0.03)], [0.045, 0], 3, C_TOOTH, K_HORN, () => wb('head'));
      tube(M, [V(s * rxJ * 0.84, y0 - 0.03, z + 0.12), V(s * rxJ * 0.78, y0 + len * 0.8, z + 0.1)], [0.04, 0], 3, C_TOOTH, K_HORN, () => wb('jaw'));
    }
  }
  // the eyes: small lenses on the head's sides, set forward and a little up; aDrag.xy = the eye's own front-back
  // and up-down coordinates (the shader cuts a slit pupil from them)
  for (const s of [1, -1]) {
    const c = V(s * 0.41, 0.98, 8.62), ax = V(s * 0.85, 0.25, 0.45).normalize(), up = V(0, 1, 0), fwd = V(0, 0, 1);
    const N = up.clone().sub(ax.clone().multiplyScalar(up.dot(ax))).normalize(), B = V(0, 0, 0).crossVectors(ax, N);
    const eRows = [];
    for (let j = 0; j <= 6; j++) {
      const ph = j / 6 * Math.PI, row = [];
      for (let i = 0; i < 8; i++) {
        const th = i / 8 * TAU;
        const p = c.clone().addScaledVector(ax, -Math.cos(ph) * 0.07).addScaledVector(N, Math.cos(th) * Math.sin(ph) * 0.12).addScaledVector(B, Math.sin(th) * Math.sin(ph) * 0.12);
        const rel = p.clone().sub(c);
        row.push(M.v(p, C_EYE, [rel.dot(fwd) / 0.12, rel.dot(up) / 0.12, 0, K_EYE], wb('head')));
      }
      eRows.push(row);
    }
    M.sheet(eRows, true);
  }
  // horns: a long pair sweeping back from the skull, a shorter pair under them, spikes on the cheeks and jaw
  for (const s of [1, -1]) {
    const hw = () => wb('head'), jw = () => wb('jaw');
    tube(M, [V(0.3 * s, 1.0, 7.95), V(0.5 * s, 1.3, 7.3), V(0.62 * s, 1.48, 6.55), V(0.6 * s, 1.42, 5.85), V(0.52 * s, 1.25, 5.35)], [0.17, 0.14, 0.1, 0.06, 0], 6, C_HORN, K_HORN, hw);
    tube(M, [V(0.42 * s, 0.9, 7.85), V(0.68 * s, 1.0, 7.3), V(0.86 * s, 1.02, 6.75)], [0.11, 0.07, 0], 5, C_HORN, K_HORN, hw);
    tube(M, [V(0.46 * s, 0.62, 7.75), V(0.8 * s, 0.52, 7.15)], [0.08, 0], 4, C_HORN, K_HORN, hw);
    tube(M, [V(0.4 * s, 0.34, 7.95), V(0.66 * s, 0.2, 7.45)], [0.06, 0], 4, C_HORN, K_HORN, jw);
    tube(M, [V(0.3 * s, 0.38, 8.6), V(0.45 * s, 0.26, 8.25)], [0.045, 0], 4, C_HORN, K_HORN, jw);
  }
  tube(M, [V(0, 0.82, 9.65), V(0, 1.0, 9.92)], [0.07, 0], 4, C_HORN, K_HORN, () => wb('head'));

  // the spined back: blades leaning back along the neck, back and tail, tallest over the shoulders
  for (let z = 7.1; z > -9.6; z -= 0.6) {
    const [cy, , ry] = bodyAt(z);
    const h = z > 3 ? 0.26 + 0.03 * (7.1 - z) : z > -3.6 ? 0.42 + 0.3 * Math.exp(-((z - 0.3) ** 2) / 6) : 0.12 + 0.36 * smooth((z + 10) / 6.4);
    const base = V(0, cy + ry * 0.95, z), tip = V(0, cy + ry + h, z - 0.55 * h);
    tube(M, [base, tip], [0.32 * h + 0.04, 0], 4, C_HORN, K_HORN, () => spineW(z), { ref: V(0, 0, 1), ax: 1, ay: 0.22 });
  }
  // the tail's end: a flat vertical blade of bone
  tube(M, [V(0, -0.2, -9.4), V(0, -0.2, -10.3), V(0, -0.21, -11.4)], [0.05, 0.5, 0], 4, C_HORN, K_HORN, () => wb('tail5'), { ax: 1, ay: 0.12 });

  // the hind legs, tucked back under the tail's root in flight, three claws each
  for (const s of [1, -1]) {
    tube(M, [V(0.82 * s, -0.45, -2.0), V(1.02 * s, -1.05, -3.05), V(0.92 * s, -1.12, -4.45), V(0.75 * s, -0.95, -5.45), V(0.66 * s, -0.9, -6.05)], [0.55, 0.36, 0.22, 0.14, 0.06], 7, C_TOP, K_SCALE, () => wb('pelvis'));
    for (let c = -1; c <= 1; c++) tube(M, [V((0.66 + 0.12 * c) * s, -0.9, -5.85), V((0.68 + 0.16 * c) * s, -1.02, -6.5)], [0.06, 0], 3, C_HORN, K_HORN, () => wb('pelvis'));
  }

  // the wings (left, then the right one mirrored)
  for (const [sd, s] of [['L', 1], ['R', -1]]) {
    const P = (x, y, z) => V(x * s, y, z);
    const S = P(0.95, 0.74, 2.0), E = P(4.4, 0.88, 1.0), W = P(8.6, 0.94, 1.9), F = P(0.75, 0.55, 2.2), H = P(0.85, 0.18, -3.4);
    const T = TIP.map(t => t && P(t[0], t[1], t[2]));
    const b = (n) => wb(n + sd);
    // the arm's bones and the fingers: dark ridges across the skin (each a little past its joint: no gaps when bent)
    tube(M, [S.clone().lerp(E, -0.06), E.clone().lerp(S, -0.04)], [0.34, 0.22], 6, C_TOP, K_SCALE, () => b('sh'));
    tube(M, [E, W.clone().lerp(E, -0.03)], [0.23, 0.15], 6, C_TOP, K_SCALE, () => b('el'));
    for (let f = 1; f <= 3; f++) tube(M, [W, W.clone().lerp(T[f], 0.5), T[f]], [0.13 - 0.01 * f, 0.07, 0.015], 5, C_TOP, K_SCALE, () => b('f' + f));
    // the thumb's hooked claw at the wrist
    tube(M, [P(8.6, 0.98, 2.0), P(8.75, 1.15, 2.45), P(8.68, 1.08, 2.8)], [0.11, 0.06, 0], 4, C_HORN, K_HORN, () => b('ha'));
    // the skin, both faces (its own vertices each: their normals face apart). aDrag.xy = the panel's (s, r): r
    // runs across it, so sin(pi r) is greatest mid-panel, where the skin is thinnest
    const panel = (pos, wts, ns, nr) => {
      for (const flip of [false, true]) {
        const grid = [];
        for (let i = 0; i <= ns; i++) {
          const row = [];
          for (let j = 0; j <= nr; j++) {
            const sv = i / ns, rv = j / nr;
            row.push(M.v(pos(sv, rv), C_MEMB, [sv, rv, 0, K_SKIN], wts(sv, rv)));
          }
          grid.push(flip ? row.reverse() : row);
        }
        M.sheet(grid, false);
      }
    };
    // between the fingers: the edge between the tips scalloped in toward the wrist
    for (const [fa, fb] of [[1, 2], [2, 3]]) {
      panel((sv, rv) => {
        const p = W.clone().lerp(T[fa], sv).lerp(W.clone().lerp(T[fb], sv), rv);
        return p.lerp(W, 0.12 * Math.sin(Math.PI * rv) * sv * sv);
      }, (sv, rv) => wmix(b('f' + fa), b('f' + fb), rv), 6, 4);
    }
    // the inner panel: from the arm (wrist → elbow → shoulder → the flank) back to the trailing edge (the last
    // fingertip → the hip), that edge scalloped forward
    const arm = (sv) => sv < 0.5 ? W.clone().lerp(E, sv / 0.5) : sv < 0.92 ? E.clone().lerp(S, (sv - 0.5) / 0.42) : S.clone().lerp(F, (sv - 0.92) / 0.08);
    const trail = (sv) => T[3].clone().lerp(H, sv).add(V(0, 0, 1.3 * Math.sin(Math.PI * sv)));
    const wArm = (sv) => sv < 0.5 ? wmix(b('el'), b('sh'), smooth((sv - 0.38) / 0.24)) : sv < 0.92 ? b('sh') : wmix(b('sh'), wb('chest'), (sv - 0.92) / 0.08);
    const wTrail = (sv) => sv < 0.45 ? wmix(b('f3'), b('el'), sv / 0.45) : sv < 0.8 ? wmix(b('el'), b('sh'), (sv - 0.45) / 0.35) : wmix(b('sh'), wb('pelvis'), (sv - 0.8) / 0.2);
    panel((sv, rv) => arm(sv).lerp(trail(sv), rv), (sv, rv) => wmix(wArm(sv), wTrail(sv), rv), 10, 5);
  }
  return M.geometry();
}

// ---------------------------------------------------------------------------------------------------------------
// The scales' shader additions (MeshStandardMaterial, patched; dwOnly then adds the world mask on top)
const VERT_HEAD = /* glsl */`
attribute vec4 aDrag;
varying vec4 vDrag;`;
const FRAG_HEAD = /* glsl */`
varying vec4 vDrag;
uniform float uDrTime;
uniform float uDrGlow;
uniform float uDrThroat;
uniform float uDrMouth;
uniform float uDrEye;
uniform float uDrSkin;
uniform float uDrExpo;
uniform vec3 uDrEmber;
// thin lines at every whole x (w: half-width, in units of x), anti-aliased; once thinner than a pixel they fade to
// their mean coverage instead (far off the seams' glow is averaged, not flickering)
float drLines(float x, float w) {
  float d = abs(fract(x + 0.5) - 0.5), fw = fwidth(x);
  return mix(1.0 - smoothstep(w - fw, w + fw, d), 2.0 * w, smoothstep(w, 4.0 * w, fw));
}
float drLine(float d, float w) {
  float fw = fwidth(d);
  return mix(1.0 - smoothstep(w - fw, w + fw, abs(d)), w / (w + fw), smoothstep(w, 4.0 * w, fw));
}`;
const FRAG_ROUGH = /* glsl */`
  roughnessFactor = vDrag.w > 0.5 && vDrag.w < 1.5 ? 0.85 : (vDrag.w > 2.5 && vDrag.w < 3.5 ? 0.6 : roughnessFactor);`;
const FRAG_GLOW = /* glsl */`
  {
    float drNdv = abs(dot(normal, normalize(vViewPosition)));
    vec3 drGlow = vec3(0.0);
    if (vDrag.w < 0.5) {
      // the scales: on the belly and throat the plates' seams glow like embers under ash, the fire inside showing
      // through; slow waves of heat run down the body; the throat brightens as a breath of fire gathers
      float plates = drLines(vDrag.x * 1.5, 0.07) * (1.0 - smoothstep(0.24, 0.3, vDrag.y));
      float side = drLine(vDrag.y - 0.31, 0.022);
      float heat = 0.7 + 0.3 * sin(uDrTime * 1.7 - vDrag.x * 0.85);
      float throat = uDrThroat * smoothstep(2.0, 6.5, vDrag.x);
      drGlow = uDrEmber * vDrag.z * ((plates + side) * 2.6 + 0.12) * (uDrGlow * heat + throat * 3.0);
      // the crimson sky's light wrapping round the silhouette
      drGlow += vec3(0.26, 0.03, 0.025) * pow(1.0 - drNdv, 3.0) * uDrSkin * 0.5;
    } else if (vDrag.w < 1.5) {
      // the wings' skin: the sky's light coming through it, most where it is thinnest (mid-panel)
      float thin = sin(3.14159 * clamp(vDrag.y, 0.0, 1.0));
      drGlow = vec3(0.5, 0.05, 0.032) * (0.18 + 0.82 * thin) * uDrSkin * 0.22;
    } else if (vDrag.w < 2.5) {
      // the eyes: molten gold round a black slit
      float slit = smoothstep(0.12, 0.24, abs(vDrag.x));
      drGlow = vec3(1.0, 0.6, 0.12) * uDrEye * (0.12 + 0.88 * slit) * (1.15 - 0.5 * dot(vDrag.xy, vDrag.xy));
    } else if (vDrag.w > 3.5) {
      // the mouth's inside: a furnace while it breathes
      drGlow = uDrEmber * (0.08 + 4.0 * uDrMouth);
    }
    totalEmissiveRadiance += drGlow * uDrExpo;
  }`;

function makeMaterial(tint, ember) {
  const u = {
    uDrTime: { value: 0 }, uDrGlow: { value: 1 }, uDrThroat: { value: 0 }, uDrMouth: { value: 0 }, uDrEye: { value: 6 },
    uDrSkin: { value: 1 }, uDrExpo: { value: 1 }, uDrEmber: { value: new THREE.Color().setRGB(ember[0], ember[1], ember[2]) },
  };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color().setRGB(tint[0], tint[1], tint[2]), roughness: 0.33, metalness: 0.05 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_HEAD)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vDrag = aDrag;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + FRAG_ROUGH)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + FRAG_GLOW);
  };
  m.customProgramCacheKey = () => 'dwDragon1';
  dwOnly(m);
  m.userData.u = u;
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// The fire: one pool of particles for all the dragons, each moving on its own from its birth (place, velocity,
// time): the shader works out where it is now - the CPU only writes the new ones. A jet slowing in the air, rising
// as it cools, swelling and turning from white-yellow through orange and red to dark smoke. Premultiplied blending:
// the flame adds light (alpha 0), the smoke covers what is behind it (alpha > 0) - one draw for both.
const FIRE_VERT = /* glsl */`
${DW_MASK_GLSL}
attribute vec3 aP0;
attribute vec3 aV0;
attribute vec4 aT;              // birth time (s), life (s), its own random number, size factor
uniform float uTime;
uniform float uPxH;
varying vec3 vWorld;
varying float vSize;
varying float vF;
varying float vSeed;
void main() {
  float age = uTime - aT.x, f = age / aT.y;
  vF = f; vSeed = aT.z;
  if (f < 0.0 || f >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vWorld = vec3(0.0); vSize = 0.0; return; }
  const float K = 1.7;          // the air's drag (1/s)
  vec3 p = aP0 + aV0 * ((1.0 - exp(-K * age)) / K);
  p.y += 1.6 * age * age;       // the hot gas rising
  float sd = aT.z * 6.2832;
  p += vec3(sin(age * 2.9 + sd), 0.5 * sin(age * 2.1 + sd * 1.7), cos(age * 2.5 + sd * 2.3)) * (0.9 * age * age + 0.3 * age);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = aT.w * (0.7 + 6.5 * pow(f, 0.7));
  float pxPerM = projectionMatrix[1][1] * 0.5 * uPxH / max(-mv.z, 0.1);
  float px = clamp(size * pxPerM, 2.0, 360.0);
  // (this world: a particle whose ray is nowhere near the opening is not drawn at all)
  vec3 dv = p - cameraPosition;
  float dist = length(dv);
  vec3 cr = dwCross(cameraPosition, dv / max(dist, 1e-4), dist);
  if (-mv.z < 0.1 || (uDWorld < 0.5 && (cr.z < 0.5 || dot(cr.xy, cr.xy) > 1.4))) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); px = 0.0; }
  gl_PointSize = px;
  vSize = px / pxPerM;
  vWorld = p;
}`;
const FIRE_FRAG = /* glsl */`
${DW_MASK_GLSL}
uniform float uTime;
uniform float uGain;
varying vec3 vWorld;
varying float vSize;
varying float vF;
varying float vSeed;
void main() {
  vec2 pc = gl_PointCoord - 0.5;
  float r2 = dot(pc, pc) * 4.0;
  if (r2 > 1.0) discard;
  // (the mask at the fragment's own point on the sprite: a puff on the opening's rim is cut by it)
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 dv = vWorld + (right * pc.x - up * pc.y) * vSize - cameraPosition;
  float dist = length(dv);
  if (dwDark(cameraPosition, dv / max(dist, 1e-4), dist) < 0.5) discard;
  // a soft lumpy puff, its lumps turning with it
  float a0 = vSeed * 6.2832 + uTime * (0.8 + vSeed);
  vec2 q = mat2(cos(a0), sin(a0), -sin(a0), cos(a0)) * pc;
  float lump = 0.72 + 0.28 * sin(q.x * 13.0 + vSeed * 20.0) * sin(q.y * 11.0 - vSeed * 13.0);
  float m = exp(-r2 * 2.6) * (1.0 - r2) * lump;
  float f = vF;
  // white-yellow core → orange → deep red → smoke (linear radiance: the tone mapping comes later)
  vec3 c = mix(vec3(1.0, 0.92, 0.62) * 5.0, vec3(1.0, 0.42, 0.07) * 3.0, smoothstep(0.0, 0.16, f));
  c = mix(c, vec3(0.75, 0.09, 0.02) * 1.4, smoothstep(0.16, 0.42, f));
  float fire = 1.0 - smoothstep(0.42, 0.62, f);
  float smoke = smoothstep(0.36, 0.6, f) * (1.0 - smoothstep(0.7, 1.0, f));
  float alpha = smoke * 0.55 * m;
  gl_FragColor = vec4(c * (m * fire * uGain) + vec3(0.035, 0.03, 0.032) * alpha, alpha);
}`;

const _vp = new THREE.Vector4(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3(), _d = new THREE.Vector3();

class Fire {
  constructor(scene, n) {
    this.n = n; this.next = 0; this.acc = 0; this.until = -1;
    const g = new THREE.BufferGeometry();
    this.aP0 = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    this.aV0 = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    const t = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { t[i * 4] = -1e6; t[i * 4 + 1] = 1; }
    this.aT = new THREE.BufferAttribute(t, 4);
    for (const a of [this.aP0, this.aV0, this.aT]) a.setUsage(THREE.DynamicDrawUsage);
    // (the draw count comes from `position`; the places themselves are worked out in the shader)
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aP0', this.aP0); g.setAttribute('aV0', this.aV0); g.setAttribute('aT', this.aT);
    const pxH = { value: 1080 };
    this.u = { ...DW.uniforms, uTime: { value: 0 }, uPxH: pxH, uGain: { value: 1 } };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: FIRE_VERT, fragmentShader: FIRE_FRAG, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.points.renderOrder = 7;
    this.points.raycast = () => {};
    this.points.userData.noAO = true;
    this.points.onBeforeRender = (renderer) => { pxH.value = renderer.getCurrentViewport(_vp).w; };
    scene.add(this.points);
  }
  // particles for this frame: from the mouth (where it was over the frame), along dir in a narrow cone, carrying the
  // dragon's own velocity
  emit(time, dt, mouth, vel, dir, rate, rng) {
    this.acc += rate * dt;
    let k = Math.floor(this.acc);
    if (k <= 0) return;
    this.acc -= k;
    _e1.set(dir.z, 0, -dir.x);
    if (_e1.lengthSq() < 1e-6) _e1.set(1, 0, 0);
    _e1.normalize(); _e2.crossVectors(dir, _e1);
    const P = this.aP0.array, Vv = this.aV0.array, T = this.aT.array;
    for (; k > 0; k--) {
      const i = this.next;
      this.next = (i + 1) % this.n;
      const back = rng() * dt, a = rng() * TAU, r = Math.sqrt(rng()) * (0.1 + 0.06 * rng()), sp = 46 + 14 * rng();
      _d.copy(dir).addScaledVector(_e1, Math.cos(a) * r).addScaledVector(_e2, Math.sin(a) * r).normalize();
      const f = rng() * 0.8;
      P[i * 3] = mouth.x - vel.x * back + dir.x * f; P[i * 3 + 1] = mouth.y - vel.y * back + dir.y * f; P[i * 3 + 2] = mouth.z - vel.z * back + dir.z * f;
      Vv[i * 3] = vel.x * 0.95 + _d.x * sp; Vv[i * 3 + 1] = vel.y * 0.95 + _d.y * sp; Vv[i * 3 + 2] = vel.z * 0.95 + _d.z * sp;
      T[i * 4] = time - back; T[i * 4 + 1] = 0.85 + 0.75 * rng(); T[i * 4 + 2] = rng(); T[i * 4 + 3] = 0.75 + 0.5 * rng();
    }
    this.aP0.needsUpdate = this.aV0.needsUpdate = this.aT.needsUpdate = true;
    this.until = time + 1.7;
  }
  update(time, on) {
    this.u.uTime.value = time;
    // (nothing alive: no draw at all)
    this.points.visible = on && time < this.until;
  }
  dispose() { this.points.removeFromParent(); this.points.geometry.dispose(); this.material.dispose(); }
}

// ---------------------------------------------------------------------------------------------------------------
// Sound. Each dragon its own voice: everything it plays goes into one gain (its distance: inverse from 20 m) → a
// low-pass (the air dulls it with distance) → a stereo panner (its bearing) → audio.master. Levels at 20 m (gain
// 1), set so its roar peaks near -6 dBFS at 60 m; the distance gain stops rising at 42 m, so even a roar right over
// the player stays under ~-3 dBFS (the game's compressor follows besides).
const ROAR_L = 2.35, WHUMP_L = 0.67, BREATH_L = 1.9;
const NEAR_CAP = 20 / 42;
let SOFTCLIP = null;
function softClip() {
  if (!SOFTCLIP) { SOFTCLIP = new Float32Array(1024); for (let i = 0; i < 1024; i++) SOFTCLIP[i] = Math.tanh((i / 1023 * 2 - 1) * 2.2) / Math.tanh(2.2); }
  return SOFTCLIP;
}

class Voice {
  constructor(audio, pitch) { this.audio = audio; this.pitch = pitch; this.ctx = null; this.lastPlace = -1; this.on = false; }
  // the chain, once the game's AudioContext exists (it is made on the first click)
  ready() {
    if (this.ctx) return true;
    const a = this.audio;
    if (!a || !a.ctx || !a.master) return false;
    const ctx = this.ctx = a.ctx;
    this.in = ctx.createGain(); this.in.gain.value = 0;
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 4000; this.lp.Q.value = 0.5;
    this.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    this.in.connect(this.lp);
    if (this.pan) this.lp.connect(this.pan).connect(a.master); else this.lp.connect(a.master);
    this.noise = a.noise || this.makeNoise();
    return true;
  }
  makeNoise() {
    const ctx = this.ctx, n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.6;
    return b;
  }
  // distance (m), pan (-1..1), on: heard at all; snap: jump there (a new voice) instead of gliding
  place(dist, pan, on, snap = false) {
    const now = this.ctx.currentTime;
    const g = on ? Math.min(20 / Math.max(dist, 20), NEAR_CAP) : 0, f = 18000 / (1 + dist / 60);
    if (snap) {
      this.in.gain.setValueAtTime(g, now); this.lp.frequency.setValueAtTime(f, now);
      if (this.pan) this.pan.pan.setValueAtTime(pan, now);
    } else {
      this.in.gain.setTargetAtTime(g, now, 0.08); this.lp.frequency.setTargetAtTime(f, now, 0.1);
      if (this.pan) this.pan.pan.setTargetAtTime(pan, now, 0.1);
    }
    this.on = on;
  }
  silence() { if (this.ctx && this.on) { this.in.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03); this.on = false; } }
  src(rate, loop) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise; s.loop = loop; s.playbackRate.value = rate;
    return s;
  }
  filt(type, f, q) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  gain(v) { const g = this.ctx.createGain(); g.gain.value = v; return g; }
  // the roar (~len s): a sawtooth and a square an octave under it, gliding up into the roar and sagging away,
  // soft-clipped, fluttering at ~20-28 Hz (the growl), with rasping noise, all through two gliding band-passes (the
  // mouth's formants: an 'aah' darkening to 'ooh') and a low body
  roar(t0, len = 2.5, level = 1) {
    const ctx = this.ctx, Pp = this.pitch, L = ROAR_L * level, end = t0 + len + 0.05;
    const out = this.gain(0); out.connect(this.in);
    const g = out.gain;
    g.setValueAtTime(0, t0); g.linearRampToValueAtTime(L * 0.5, t0 + 0.1); g.linearRampToValueAtTime(L, t0 + 0.5);
    g.linearRampToValueAtTime(L * 0.75, t0 + len * 0.7); g.linearRampToValueAtTime(0, t0 + len);
    const f0 = 64 * Pp, vox = this.gain(0.5);
    for (const [type, m, lv] of [['sawtooth', 1, 1], ['square', 0.503, 0.6]]) {
      const o = ctx.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0 * 0.72 * m, t0); o.frequency.exponentialRampToValueAtTime(f0 * 1.3 * m, t0 + 0.45);
      o.frequency.exponentialRampToValueAtTime(f0 * 1.05 * m, t0 + len * 0.6); o.frequency.exponentialRampToValueAtTime(f0 * 0.62 * m, end);
      o.connect(this.gain(lv)).connect(vox); o.start(t0); o.stop(end);
    }
    const nz = this.src(0.7, true), nf = this.filt('bandpass', 650, 0.8);
    nz.connect(nf).connect(this.gain(0.9)).connect(vox); nz.start(t0, Math.random() * 1.2); nz.stop(end);
    const sh = ctx.createWaveShaper(); sh.curve = softClip();
    const am = this.gain(0.55), lfo = ctx.createOscillator(), depth = this.gain(0.45);
    lfo.type = 'triangle'; lfo.frequency.setValueAtTime(19 * Pp, t0); lfo.frequency.linearRampToValueAtTime(28 * Pp, end);
    lfo.connect(depth).connect(am.gain); lfo.start(t0); lfo.stop(end);
    vox.connect(sh).connect(am);
    const f1 = this.filt('bandpass', 420, 3), f2 = this.filt('bandpass', 1150, 5), body = this.filt('lowpass', 260, 0.7);
    f1.frequency.setValueAtTime(330 * Pp, t0); f1.frequency.linearRampToValueAtTime(720 * Pp, t0 + 0.5); f1.frequency.linearRampToValueAtTime(430 * Pp, end);
    f2.frequency.setValueAtTime(1000 * Pp, t0); f2.frequency.linearRampToValueAtTime(1500 * Pp, t0 + 0.5); f2.frequency.linearRampToValueAtTime(880 * Pp, end);
    am.connect(f1).connect(this.gain(1.0)).connect(out);
    am.connect(f2).connect(this.gain(0.45)).connect(out);
    am.connect(body).connect(this.gain(0.8)).connect(out);
  }
  // a wing's downstroke (k 0..1): the air pushed down - a dark puff of noise and a low thump falling in pitch -
  // then the softer rush of air over the skin
  whump(t0, k) {
    const ctx = this.ctx, L = WHUMP_L * k;
    const nz = this.src(0.45, false), lp = this.filt('lowpass', 170 + 60 * k, 0.9), g = this.gain(0);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(L, t0 + 0.05); g.gain.setTargetAtTime(0, t0 + 0.05, 0.12);
    nz.connect(lp).connect(g).connect(this.in); nz.start(t0, Math.random() * 1.2); nz.stop(t0 + 0.8);
    const o = ctx.createOscillator(), og = this.gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(52, t0); o.frequency.exponentialRampToValueAtTime(30, t0 + 0.25);
    og.gain.setValueAtTime(0, t0); og.gain.linearRampToValueAtTime(L * 0.7, t0 + 0.03); og.gain.setTargetAtTime(0, t0 + 0.03, 0.09);
    o.connect(og).connect(this.in); o.start(t0); o.stop(t0 + 0.6);
    const wz = this.src(1, false), bp = this.filt('bandpass', 750, 0.6), wg = this.gain(0);
    wg.gain.setValueAtTime(0, t0); wg.gain.linearRampToValueAtTime(L * 0.18, t0 + 0.12); wg.gain.setTargetAtTime(0, t0 + 0.12, 0.15);
    wz.connect(bp).connect(wg).connect(this.in); wz.start(t0, Math.random() * 1.2); wz.stop(t0 + 0.9);
  }
  // the breath of fire (len s): a roaring jet - noise in a broad band round 500 Hz over a rumble - and a crackle
  // (bright noise, chopped), swelling in and dying away
  breath(t0, len) {
    const ctx = this.ctx, L = BREATH_L, end = t0 + len + 0.6;
    const out = this.gain(0); out.connect(this.in);
    out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(L, t0 + 0.15);
    out.gain.linearRampToValueAtTime(L * 0.8, t0 + len); out.gain.linearRampToValueAtTime(0, end);
    const nz = this.src(0.85, true);
    nz.connect(this.filt('bandpass', 480, 0.55)).connect(this.gain(1.0)).connect(out);
    nz.connect(this.filt('lowpass', 150, 0.7)).connect(this.gain(0.8)).connect(out);
    nz.start(t0, Math.random() * 1.2); nz.stop(end);
    const cz = this.src(1.4, true), cg = this.gain(0.06), lfo = ctx.createOscillator(), depth = this.gain(0.06);
    lfo.type = 'square'; lfo.frequency.value = 11;
    lfo.connect(depth).connect(cg.gain);
    cz.connect(this.filt('highpass', 2400, 0.7)).connect(cg).connect(out);
    cz.start(t0, Math.random() * 1.2); cz.stop(end); lfo.start(t0); lfo.stop(end);
  }
}

// ---------------------------------------------------------------------------------------------------------------
const _q = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _eu = new THREE.Euler(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _mouth = new THREE.Vector3(), _dir = new THREE.Vector3(), _vel = new THREE.Vector3();
const _mouthLocal = MOUTH.clone().sub(new THREE.Vector3(SKEL[BI.head][2], SKEL[BI.head][3], SKEL[BI.head][4]));

class Dragon {
  constructor(owner, k, geometry) {
    const rng = owner.rng;
    this.owner = owner;
    this.size = 0.9 + 0.12 * rng();                       // (wingspan 25.6..29 m, nose to tail 19.6..22.2 m)
    this.cruiseV = 26 + 6 * rng();
    this.aglBase = [140, 198, 252][k % 3] + 25 * rng();   // (each its own height band: they never meet)
    this.agl = this.aglBase;
    this.freq0 = 0.84 + 0.12 * rng();
    this.orbit = rng() < 0.5 ? 1 : -1;
    const tints = [[1, 1, 1], [1.12, 0.98, 0.86], [0.95, 0.92, 1.12]], embers = [[1, 0.32, 0.06], [1, 0.42, 0.08], [1, 0.24, 0.05]];
    this.material = makeMaterial(tints[k % 3], embers[k % 3]);
    this.u = this.material.userData.u;
    this.bones = SKEL.map(([name]) => { const b = new THREE.Bone(); b.name = name; return b; });
    SKEL.forEach(([, parent, x, y, z], i) => {
      if (!parent) { this.bones[i].position.set(x, y, z); return; }
      const p = SKEL[BI[parent]];
      this.bones[i].position.set(x - p[2], y - p[3], z - p[4]);
      this.bones[BI[parent]].add(this.bones[i]);
    });
    const mesh = this.mesh = new THREE.SkinnedMesh(geometry, this.material);
    mesh.add(this.bones[0]);
    mesh.bind(new THREE.Skeleton(this.bones));
    // (a fixed bound round the flapping wings: the default one would be worked out from every vertex each time)
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 16.5);
    mesh.scale.setScalar(this.size);
    mesh.raycast = () => {};
    mesh.userData.noAO = true;
    mesh.onBeforeRender = (renderer) => { this.u.uDrExpo.value = Math.sqrt(clamp(0.92 / Math.max(renderer.toneMappingExposure, 1e-3), 0.3, 1)); };
    owner.group.add(mesh);
    this.head = this.bones[BI.head];

    this.p = new THREE.Vector3(); this.yaw = 0; this.yawRate = 0; this.roll = 0; this.pitch = 0; this.vy = 0; this.v = this.cruiseV;
    this.wp = new THREE.Vector3(); this.legT = 0;
    this.phase = rng() * TAU; this.amp = 0; this.fold = 0; this.beats = 0; this.glide = 2 + 6 * rng(); this.freq = this.freq0;
    this.neckYaw = 0; this.neckPitch = 0; this.jaw = 0; this.tailYaw = 0;
    this.roarIn = 15 + 40 * rng(); this.roarT = -1; this.breathT = -1; this.throat = 0; this.mouth = 0;
    this.mode = 'cruise'; this.pass = null;
    this.voice = new Voice(owner.audio, 0.88 + 0.24 * rng());
  }
  // somewhere on the ring round the eye, flying on round it
  placeAround(cam) {
    const rng = this.owner.rng, a = rng() * TAU, r = 550 + 300 * rng();
    this.p.set(cam.x + Math.sin(a) * r, 0, cam.z + Math.cos(a) * r);
    this.p.y = this.owner.ground(this.p.x, this.p.z) + this.agl;
    this.yaw = a + this.orbit * Math.PI / 2; this.yawRate = 0; this.roll = 0; this.vy = 0;
    this.mode = 'cruise'; this.pass = null; this.breathT = -1; this.roarT = -1;
    this.pickWaypoint(cam);
  }
  // the next point of its circuit: on round the eye by 35-90 degrees, 300-900 m out
  pickWaypoint(cam) {
    const rng = this.owner.rng, a0 = Math.atan2(this.p.x - cam.x, this.p.z - cam.z);
    const a = a0 + this.orbit * (0.6 + 0.9 * rng()), r = 300 + 600 * rng();
    this.wp.set(cam.x + Math.sin(a) * r, 0, cam.z + Math.cos(a) * r);
    this.agl = clamp(this.aglBase + (rng() - 0.5) * 50, 125, 300);
    this.legT = 0;
    if (rng() < 0.12) this.orbit = -this.orbit;
  }
  // the low pass: a straight run past the eye 30-60 m to one side, 32-48 m over the ground (10 m more over the
  // forest's crowns), from far enough back to dive into it; it turns out to that start first if it is too close
  startPass(cam) {
    const rng = this.owner.rng;
    let dx = cam.x - this.p.x, dz = cam.z - this.p.z;
    const d = Math.hypot(dx, dz) || 1;
    dx /= d; dz /= d;
    const side = rng() < 0.5 ? 1 : -1, off = 30 + 30 * rng();
    const P = new THREE.Vector3(cam.x - dz * side * off, 0, cam.z + dx * side * off);
    const D = new THREE.Vector3(P.x - this.p.x, 0, P.z - this.p.z).normalize();
    let forest = 0;
    try { forest = this.owner.forestAt ? this.owner.forestAt(P.x, P.z) : 0; } catch { forest = 0; }
    this.pass = { P, D, h: 32 + 16 * rng() + (forest ? 10 : 0), run: d > 650, roared: false, fired: false, t: 0, s: -d, minAgl: 1e9 };
    this.mode = 'pass';
  }
  endPass(cam) { this.mode = 'cruise'; this.pass = null; this.pickWaypoint(cam); this.beats = 8; }

  update(dt, S) {
    const ground = this.owner.ground, rng = this.owner.rng, cam = S.cam, p = this.p;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), gNow = ground(p.x, p.z);
    // the ground ahead along its heading: the highest over the next ~3 s (gA) and ~8 s (gB) - it climbs before a
    // rise instead of meeting it
    let gA = gNow, gB = gNow;
    for (const s of [1.5, 3, 5, 8]) {
      const h = ground(p.x + fx * this.v * s, p.z + fz * this.v * s);
      if (s <= 3) gA = Math.max(gA, h);
      gB = Math.max(gB, h);
    }
    let tx, tz, yT, vT = this.cruiseV, maxTurn = 0.13, ampT = -1, foldT = 0, look = null, aimDown = 0;
    if (this.mode === 'cruise') {
      this.legT += dt;
      if (Math.hypot(this.wp.x - p.x, this.wp.z - p.z) < 150 || this.legT > 50) this.pickWaypoint(cam);
      tx = this.wp.x; tz = this.wp.z; yT = gB + this.agl;
    } else {
      const ps = this.pass, P = ps.P, D = ps.D;
      ps.t += dt;
      const s = ps.s = (p.x - P.x) * D.x + (p.z - P.z) * D.z;
      maxTurn = 0.2;
      if (!ps.run) {
        // out to the start of the run, 750 m back along it, at its own height
        const ex = P.x - D.x * 750, ez = P.z - D.z * 750;
        tx = ex; tz = ez; yT = gB + this.agl;
        if (Math.hypot(ex - p.x, ez - p.z) < 160 || s < -650) ps.run = true;
      } else {
        // along the line (pure pursuit 160 m ahead): down from its height to the low stretch, past, back up
        tx = P.x + D.x * (s + 160); tz = P.z + D.z * (s + 160);
        const k = s < -750 ? 0 : s < -250 ? smooth((s + 750) / 500) : s < 60 ? 1 : 1 - smooth((s - 60) / 380);
        yT = (gB + this.agl) * (1 - k) + Math.max(gA, gNow) * k + ps.h * k;
        vT = this.cruiseV + 7 * k;
        if (s < 60 && k > 0.05) { ampT = 0; foldT = 0.5 * k; }     // the stoop: a glide, wings half folded
        if (s > -420 && s < -60) look = cam;                         // it watches the player as it comes
        if (!ps.roared && s > -330) { ps.roared = true; this.startRoar(S, 1); }
        if (!ps.fired && s > -80) { ps.fired = true; this.breathT = 2.6; }
        if (s > 60) { ampT = 1; vT = this.cruiseV - 2; }            // the climb out, beating hard
        if (s > -80 && s < 60) ps.minAgl = Math.min(ps.minAgl, p.y - gNow);
        if (s > 480) this.endPass(cam);
      }
      if (ps.t > 100) this.endPass(cam);                             // (never lined up: give it up)
    }
    if (this.breathT > 0) { foldT = 0; ampT = 0; aimDown = 0.36; look = null; }

    // steering: a turn rate toward the target, limited, eased in and out; the bank follows it (a coordinated turn,
    // exaggerated: a 30 m/s dragon turning 0.13 rad/s banks ~25 degrees)
    const want = Math.atan2(tx - p.x, tz - p.z);
    const rateT = clamp(wrapA(want - this.yaw) * 0.6, -maxTurn, maxTurn);
    this.yawRate += (rateT - this.yawRate) * lag(dt, 0.9);
    this.yaw = wrapA(this.yaw + this.yawRate * dt);
    const bankT = clamp(-Math.atan(this.v * this.yawRate / 9.81) * 1.3, -0.8, 0.8);
    this.roll += (bankT - this.roll) * lag(dt, 0.6);
    // height: a climb or sink rate toward the target height, limited; never under 30 m over the ground under it
    yT = Math.max(yT, gNow + 40);
    const climbMax = this.mode === 'pass' ? 12 : 9, sinkMax = this.mode === 'pass' ? 16 : 10;
    const vyT = clamp((yT - p.y) * (this.mode === 'pass' ? 0.45 : 0.3), -sinkMax, climbMax);
    this.vy += (vyT - this.vy) * lag(dt, 0.7);
    // speed: faster sinking, slower climbing
    this.v += (clamp(vT - 0.3 * this.vy, 22, 40) - this.v) * lag(dt, 2);
    const vh = Math.sqrt(Math.max(this.v * this.v - this.vy * this.vy, 0.25 * this.v * this.v));
    p.x += Math.sin(this.yaw) * vh * dt; p.z += Math.cos(this.yaw) * vh * dt; p.y += this.vy * dt;
    const floor = ground(p.x, p.z) + 30;
    if (p.y < floor) { p.y = floor; this.vy = Math.max(this.vy, 0); }
    this.pitch += (Math.atan2(this.vy, vh) * 0.85 + 0.04 - this.pitch) * lag(dt, 0.5);

    // the wings: bursts of beats and long glides; beating always to climb or regain speed
    if (ampT < 0) {
      if (vyT > 3 || this.v < this.cruiseV - 3) ampT = 1;
      else if (this.beats > 0) ampT = 1;
      else {
        this.glide -= dt;
        if (this.glide <= 0) { this.beats = 3 + Math.floor(4 * rng()); this.glide = 4 + 6 * rng(); }
        ampT = 0;
      }
    }
    this.amp += (ampT - this.amp) * lag(dt, 0.5);
    this.fold += (foldT - this.fold) * lag(dt, 0.6);
    this.freq += (clamp(this.freq0 + 0.02 * this.vy, 0.8, 1.1) - this.freq) * lag(dt, 1);
    this.phase += TAU * this.freq * dt;
    if (this.phase >= TAU) {
      // the top of the stroke: the downstroke begins (its thump)
      this.phase -= TAU;
      if (this.beats > 0) this.beats--;
      if (this.amp > 0.45 && S.sound && S.dist < 300) this.voice.whump(S.now + 0.02 + S.dist / 343, Math.min(1, this.amp));
    }

    // the roar now and then, wherever it is (heard far off)
    if (this.mode === 'cruise') { this.roarIn -= dt; if (this.roarIn <= 0) { this.roarIn = 25 + 45 * rng(); this.startRoar(S, 0.9); } }
    if (this.roarT >= 0) { this.roarT += dt; if (this.roarT > 2.6) this.roarT = -1; }
    if (this.breathT > 0) this.breathT -= dt;
    const breathing = this.breathT > 0;
    // the fire gathering in the throat for ~1.5 s before the breath, the mouth's furnace while it lasts
    const gathering = this.mode === 'pass' && this.pass.run && !this.pass.fired && this.pass.s > -140;
    this.throat += ((gathering || breathing ? 1 : 0) - this.throat) * lag(dt, 0.5);
    this.mouth += ((breathing ? 1 : this.roarT >= 0 ? 0.15 : 0) - this.mouth) * lag(dt, 0.12);

    this.pose(dt, S, look, aimDown);
    if (breathing) {
      // the fire, from the mouth along the head's line a little down, carrying the dragon's speed
      this.mesh.updateMatrixWorld(true);
      _mouth.copy(_mouthLocal).applyMatrix4(this.head.matrixWorld);
      this.head.getWorldQuaternion(_q);
      _dir.set(0, -0.3, 1).normalize().applyQuaternion(_q);
      _vel.set(Math.sin(this.yaw) * vh, this.vy, Math.cos(this.yaw) * vh);
      this.owner.fire.emit(S.time, dt, _mouth, _vel, _dir, this.owner.fireRate, rng);
      if (!this.breathSounded && S.sound) this.voice.breath(S.now + 0.02 + S.dist / 343, this.breathT);
      this.breathSounded = true;
    } else this.breathSounded = false;
  }

  startRoar(S, level) {
    this.roarT = 0;
    if (S.sound && S.dist < 1600) this.voice.roar(S.now + 0.03 + S.dist / 343, 2.5, level);
  }

  // the bones for this frame: wings, neck and head, jaw, tail; then the body's place and attitude
  pose(dt, S, look, aimDown) {
    const B = this.bones, t = S.time, ph = this.phase, a = this.amp, fold = this.fold;
    const c = Math.cos(ph), sn = Math.sin(ph), up = Math.max(0, -sn) * a;      // (the upstroke: sin < 0)
    for (const [sd, s] of [['L', 1], ['R', -1]]) {
      // shoulder: the beat (about the body's long axis), swept forward in the downstroke, the leading edge
      // pitched down in it; held in a shallow V when gliding, swept back when stooping
      const elev = a * (0.12 + 0.62 * c) + (1 - a) * (0.09 + 0.03 * Math.sin(t * 0.7 + s)) + fold * 0.1;
      B[BI['sh' + sd]].quaternion.setFromEuler(_eu.set(a * 0.18 * sn, s * (a * -0.16 * sn + fold * 0.42), s * elev, 'YZX'));
      // elbow and wrist: the beat travelling out along the wing (each a little later), the wing folding in the
      // upstroke and the stoop: the elbow brings the wrist forward, the hand folds back
      B[BI['el' + sd]].quaternion.setFromEuler(_eu.set(0, -s * (0.3 * up + 0.7 * fold), s * a * 0.28 * Math.cos(ph - 0.8), 'YZX'));
      B[BI['ha' + sd]].quaternion.setFromEuler(_eu.set(0, s * (0.45 * up + 1.1 * fold), s * a * 0.22 * Math.cos(ph - 1.5), 'YZX'));
      const fe = s * a * 0.08 * Math.cos(ph - 2.0);
      B[BI['f1' + sd]].quaternion.setFromEuler(_eu.set(0, s * 0.06 * up, fe, 'YZX'));
      B[BI['f2' + sd]].quaternion.setFromEuler(_eu.set(0, 0, fe, 'YZX'));
      B[BI['f3' + sd]].quaternion.setFromEuler(_eu.set(0, -s * 0.12 * up, fe, 'YZX'));
    }
    // neck and head: looking into its turns and a little round, at the player as it comes in, ahead and down as it
    // breathes fire (sweeping it a little); the bend shared down the neck
    let yawT = clamp(this.yawRate * 2.5, -0.5, 0.5) + 0.12 * Math.sin(t * 0.23 + this.freq0 * 9), pitchT = clamp(this.vy / 30, -0.3, 0.3) * 0.5 + 0.06 * Math.sin(t * 0.31);
    if (look) {
      _qi.copy(this.mesh.quaternion).invert();
      _v.copy(look).sub(this.p).applyQuaternion(_qi);
      yawT = clamp(Math.atan2(_v.x, _v.z), -0.95, 0.95);
      pitchT = clamp(Math.atan2(_v.y, Math.hypot(_v.x, _v.z)), -0.6, 0.45);
    }
    if (aimDown) { yawT = 0.15 * Math.sin(t * 2.2); pitchT = -aimDown; }
    this.neckYaw += (yawT - this.neckYaw) * lag(dt, 0.45);
    this.neckPitch += (pitchT - this.neckPitch) * lag(dt, 0.45);
    NECK.forEach((n, i) => B[BI[n]].quaternion.setFromEuler(_eu.set(-this.neckPitch * NECK_W[i] + (i === 0 ? -0.06 : i === 4 ? 0.08 : 0), this.neckYaw * NECK_W[i], 0, 'YXZ')));
    // the jaw: open to roar, wide to breathe
    const jawT = this.breathT > 0 ? 0.55 : this.roarT >= 0 ? 0.42 * smooth(this.roarT / 0.25) * (1 - smooth((this.roarT - 2.2) / 0.35)) : 0.02 + 0.015 * Math.sin(t * 0.9);
    this.jaw += (jawT - this.jaw) * lag(dt, 0.1);
    B[BI.jaw].quaternion.setFromEuler(_eu.set(this.jaw, 0, 0));
    // the tail: curving along the path in turns (into the turn, as the path behind does, a little lagging),
    // heaving with the beats, a slow sway
    this.tailYaw += (-this.yawRate * 0.9 - this.tailYaw) * lag(dt, 0.8);
    TAIL.forEach((n, i) => B[BI[n]].quaternion.setFromEuler(_eu.set(
      a * 0.05 * Math.sin(ph - 1.2 - 0.45 * i) + clamp(this.vy * 0.004, -0.05, 0.05),
      this.tailYaw * (0.35 + 0.05 * i) + 0.045 * Math.sin(t * 0.8 - 0.7 * i + this.freq0 * 5), 0, 'YXZ')));
    // the body: rising as the wings come down (lowest at the stroke's top)
    const bob = -0.45 * a * Math.cos(ph - 0.3) * this.size;
    this.mesh.position.set(this.p.x, this.p.y + bob, this.p.z);
    this.mesh.quaternion.setFromEuler(_eu.set(-this.pitch, this.yaw, this.roll, 'YXZ'));
    // the glows: the belly's embers breathing slowly, the throat, the mouth
    const u = this.u;
    u.uDrTime.value = t; u.uDrThroat.value = this.throat; u.uDrMouth.value = this.mouth;
    u.uDrGlow.value = 0.85 + 0.15 * Math.sin(t * 0.37 + this.freq0 * 7);
    u.uDrSkin.value = S.skin;
  }
}

// ---------------------------------------------------------------------------------------------------------------
export class Dragons {
  // scene: where they fly; audio: the game's audio (ctx may still be null: made on the first click); groundAt(x, z):
  // the ground's height; quality: the settings' label. (Optional: forestAt(x, z), nonzero in the forest - a pass
  // over the crowns flies 15 m higher; seed, the random sequence's.)
  constructor(scene, { audio = null, groundAt, quality = 'Medie', forestAt = forestCode, seed = 7 } = {}) {
    this.scene = scene; this.audio = audio; this.forestAt = forestAt;
    this.ground = (x, z) => { const h = groundAt ? groundAt(x, z) : 0; return Number.isFinite(h) ? h : 0; };
    this.rng = rngFrom(seed);
    this.group = new THREE.Group();
    this.group.name = 'dwDragons';
    this.group.visible = false;
    scene.add(this.group);
    this.geometry = buildGeometry();
    const n = COUNT[quality] ?? COUNT['Medie'];
    this.list = [];
    for (let k = 0; k < n; k++) this.list.push(new Dragon(this, k, this.geometry));
    const fn = FIRE_N[quality] ?? FIRE_N['Medie'];
    this.fire = new Fire(scene, fn);
    this.fireRate = fn / 2.9;                     // (particles a second: a breath's 2.6 s fill most of the pool)
    this.time = 0; this.on = false; this.placed = false;
    this.passIn = 12 + 8 * this.rng();                 // (V131: the first soon after that world opens to you)
    this.camPos = new THREE.Vector3(); this.camRight = new THREE.Vector3();
    this.lastPlace = -1;
  }
  // the next low pass now (tests, debugging)
  forcePass() { this.passIn = 0; }

  // every frame. active false: nothing drawn, nothing heard, nothing done. world: 1 in the dark world (sound only
  // then); night 0..1
  update(dt, { camera, active, world = DW.world, night = 0 } = {}) {
    if (!active || !camera) { if (this.on) this.sleep(); return; }
    dt = clamp(dt || 0, 0, 0.1);
    const cam = this.camPos.setFromMatrixPosition(camera.matrixWorld);
    this.camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    if (!this.on) {
      this.on = true; this.group.visible = true;
      // (back after a while away, or the eye far off - through the portal, a long drive: round it again)
      for (const d of this.list) if (!this.placed || Math.hypot(d.p.x - cam.x, d.p.z - cam.z) > 2500) d.placeAround(cam);
      this.placed = true;
    }
    this.time += dt;
    const a = this.audio, ctx = a && a.ctx;
    const sound = world === 1 && !!ctx && ctx.state === 'running' && this.list.length > 0 && this.list[0].voice.ready();
    const S = { cam, time: this.time, now: sound ? ctx.currentTime : 0, sound, dist: 0, skin: 1 - 0.55 * clamp(night, 0, 1) };
    // the low pass: every 35-75 s one of them (the first 12-20 s after that world opens to you), the one farthest out
    // (room to line up and dive); the clock runs only in that world, not while it is seen through the portal
    if (world === 1) this.passIn -= dt;
    if (this.passIn <= 0 && !this.list.some(d => d.mode === 'pass')) {
      let best = null, bd = -1;
      for (const d of this.list) { const dd = Math.hypot(d.p.x - cam.x, d.p.z - cam.z); if (dd > bd) { bd = dd; best = d; } }
      if (best) best.startPass(cam);
      this.passIn = 35 + 40 * this.rng();
    }
    const placeNow = sound && (this.time - this.lastPlace > 0.1 || this.lastPlace < 0);
    for (const d of this.list) {
      S.dist = d.p.distanceTo(cam);
      d.update(dt, S);
      d.mesh.castShadow = world === 1;          // (shadows are not masked: cast only in its own world)
      if (sound && d.voice.ready()) {
        if (placeNow) {
          _v2.copy(d.p).sub(cam).normalize();
          d.voice.place(S.dist, clamp(_v2.dot(this.camRight), -1, 1) * 0.85, true, !d.voice.on);
        }
      } else d.voice.silence();
    }
    if (placeNow) this.lastPlace = this.time;
    this.fire.update(this.time, true);
  }
  sleep() {
    this.on = false; this.group.visible = false; this.fire.points.visible = false;
    for (const d of this.list) d.voice.silence();
  }
  dispose() {
    this.sleep();
    this.scene.remove(this.group);
    for (const d of this.list) { d.material.dispose(); d.mesh.skeleton.dispose(); }
    this.geometry.dispose();
    this.fire.dispose();
  }
}
