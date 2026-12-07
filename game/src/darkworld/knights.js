import * as THREE from 'three';
import { GEO } from '../geo/data.js';
import { DW, dwOnly } from './state.js';

// (V131) The knights of the world beyond the portal. Patrols of two to four knights march in file, in step, along
// the map's real roads near the eye; two sentinels stand guard either side of the path beyond the gate. (V131, the
// user's wish: knights, not villains.) Bright grey plate - fluted breastplate, rivets, mail at the neck and under the
// fauld, couters and poleyns with fans, lamed gauntlets and sabatons - a bascinet with its visor down (a dark eye slit,
// breaths) and a white-and-blue plume, a blue cape and tabard trimmed in gold bearing the order's sign - a golden sun -
// a sword in its scabbard at the hip, and a greatsword or a halberd, some with a kite shield. Everything is procedural.
//
// - Cost: one InstancedMesh per body part, shared by every knight (torso, helm, upper and lower arms, thighs, shins,
//   the cloth, greatsword, halberd, shield: 10 draw calls for all of them). Each frame every knight's pose (the walk:
//   legs, arms, hips, the bob; the cape's sway) becomes the parts' instance matrices; the cloth bends in its vertex
//   shader from four numbers per knight. Everything is drawn through dwOnly, so it shows only where the eye looks into
//   the dark world; shadows are not masked, so the parts cast them only while we are in that world.
// - Feet planted: the pelvis is lifted each frame exactly so the lowest point of either sole touches the ground
//   (groundAt, the lower of the samples under heel and toe): one foot is always on it, none ever floats.
// - Sound (only in the dark world): the nearest patrol's footfalls - they march in step, so one event per step for
//   the whole file - and the leader's sword ringing as he raises it in salute; short buffers rendered once.

// ---- tuning ----
const PATROLS = { 'Scăzută': [2, 2, 3], 'Medie': [3, 2, 4], 'Înaltă': [3, 3, 4], 'Ultra': [4, 3, 4] };   // patrols, knights min, max
const SPEED = 1.3;            // m/s: the march
const GAP = 2.2;              // m between the knights of a file
const SPAWN_MIN = 40, SPAWN_MAX = 160, DESPAWN = 220;   // m from the eye
const VIEW_NEAR = 75;         // m: right in front of the eye, a patrol appears only beyond this (no popping in)
const HALT_R = 12, HALT_CLEAR = 18, HALT_T = 4.8, REARM_T = 30;   // m, m, s, s: the halt when the eye comes near
const SENT_B = 3.2, SENT_A = 1.75, SENT_LOOK = 25;      // m: the sentinels, out from the opening and to its sides (V131: close enough to its
                                                        // axis to be seen through it from the village's side)
const STEP_R = 40;            // m: footfalls are heard within this
const STEP_GAIN = 0.36, RING_GAIN = 0.34;   // the buffers peak at 1: at 3 m and nearer -8.9 and -9.4 dBFS
const CELL = 32;              // m: the road index' cells

// ---- the skeleton (m; the knight faces +z, his left is +x, y up from the ground between his feet) ----
const THIGH = 0.46, SOLE = 0.52, HIP_Y = THIGH + SOLE;   // hip to knee; knee to sole (the foot in the shin's part)
const HIP_X = 0.11, SH_X = 0.26, SH_Y = 0.46, NECK_Y = 0.585;   // hips, shoulders, neck (from the hip joints' height)
const UARM = 0.3, FARM = 0.27;                            // shoulder to elbow, elbow to the grip of the fist
const HEEL = -0.065, TOE = 0.16;                          // the sole's ends (z in the shin's frame)
const A_LEG = 0.42;                                       // rad: the thighs' swing
// the march's angular rate: one step (half a cycle) carries the body one stride, 2 L sin A, so the planted foot
// barely slides
const OMEGA = SPEED * Math.PI / (2 * HIP_Y * Math.sin(A_LEG));
const GREAT = 0, HALBERD = 1;
const MAX_GUARDS = 16, GUARD_R = 260;     // (V134) the castles' guards: how many at most, and within what distance of the eye they are drawn

// ---- colours (sRGB, made linear by THREE.Color) and materials per vertex: [metalness, roughness, emissive] ----
const C = (h) => new THREE.Color(h);
const STEEL = C(0x8b8e95), STEEL_HI = C(0xbcbfc6), EDGE = C(0xe0e2e7), RUST = C(0x4f4a44), LEATHER = C(0x4a2f1e),
  BRASS = C(0xb08b3a), BLUE = C(0x1f418c), BLUE_DK = C(0x142c5e), GOLD = C(0xd4a73c), MAIL = C(0x5e6168),
  SLIT = C(0x0a0b0d), PLUME = C(0xebe8e1), PLUME_B = C(0x2b50aa), WOOD = C(0x5a3d22);
const PLATE = [0.55, 0.36, 0], RIDGE = [0.62, 0.28, 0],   // (grey whatever light there is: not a mirror of a dark sky)
  HIDE = [0, 0.8, 0], MAILP = [0.7, 0.62, 0], FEATHER = [0, 0.9, 0],
  BLADE = [0.85, 0.25, 0], TIMBER = [0, 0.85, 0], PAINT = [0, 0.7, 0], CLOTH = [0, 0.92, 0], GILT = [0.6, 0.4, 0];

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const key = (ix, iz) => (ix + 32768) * 65536 + (iz + 32768);
// a small seeded random, so the cape's tatters and the sounds are the same every time
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ======================================================================================================================
// geometry: each part is merged from primitives into one BufferGeometry with per-vertex colour and material values
// ======================================================================================================================
const _bv = new THREE.Vector3(), _bn = new THREE.Vector3(), _bnm = new THREE.Matrix3(), _bc = new THREE.Color();
const _bq = new THREE.Quaternion(), _bp = new THREE.Vector3(), _bs = new THREE.Vector3(), _be = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);
const I4 = new THREE.Matrix4();

class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.b = []; this.i = []; }
  // a primitive moved by mat; col: a colour, or a function of the primitive's own (unmoved) coordinates; pbr per vertex;
  // bend: the cloth's class (0 rigid, 1 tabard, 2 cape)
  add(g, mat, col, pbr = PLATE, bend = 0) {
    const pos = g.attributes.position, nor = g.attributes.normal, base = this.p.length / 3;
    _bnm.getNormalMatrix(mat);
    for (let k = 0; k < pos.count; k++) {
      _bv.fromBufferAttribute(pos, k);
      const c = typeof col === 'function' ? col(_bv.x, _bv.y, _bv.z) : col;
      this.c.push(c.r, c.g, c.b);
      _bv.applyMatrix4(mat); this.p.push(_bv.x, _bv.y, _bv.z);
      _bn.fromBufferAttribute(nor, k).applyMatrix3(_bnm).normalize(); this.n.push(_bn.x, _bn.y, _bn.z);
      this.m.push(pbr[0], pbr[1], pbr[2]); this.b.push(bend);
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(base + g.index.getX(k));
    else for (let k = 0; k < pos.count; k++) this.i.push(base + k);
    g.dispose();
    return this;
  }
  build(cloth = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (cloth) g.setAttribute('aBend', new THREE.Float32BufferAttribute(this.b, 1));
    else g.setAttribute('aPbr', new THREE.Float32BufferAttribute(this.m, 3));
    g.setIndex(this.i);
    return g;
  }
}

// a transform: position, rotation (Euler XYZ), scale
function X(px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return new THREE.Matrix4().compose(_bp.set(px, py, pz), _bq.setFromEuler(_be.set(rx, ry, rz)), _bs.set(sx, sy, sz));
}
// rust creeping up from a plate's lower edge: full k at y0 and below, none from y1 up (the primitive's own y)
function rustLo(base, y0, y1, k) { return (x, y) => _bc.copy(base).lerp(RUST, k * clamp((y1 - y) / (y1 - y0), 0, 1)); }
const shape = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));

// the order's sign: a golden sun, twelve rays round a disk
function sunSign(r) {
  const rays = 12, r0 = r * 0.6, TAU = Math.PI * 2, pts = [];
  for (let k = 0; k < rays * 2; k++) { const a = Math.PI / 2 + (k / (rays * 2)) * TAU, rr = k % 2 ? r0 : r; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  return [shape(pts)];
}

// a kite shield's outline, scaled by s about a point a little below its strap
function kite(s) {
  const half = [[0, 0.27], [0.15, 0.255], [0.25, 0.2], [0.255, 0.08], [0.22, -0.1], [0.15, -0.32], [0.07, -0.5], [0, -0.62]];
  const all = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  return shape(all.map(([x, y]) => [x * s, (y + 0.05) * s - 0.05]));
}

function buildTorso() {
  const b = new Builder(), v2 = (a) => a.map(([r, y]) => new THREE.Vector2(r, y));
  const rivet = (x, y, z) => b.add(new THREE.SphereGeometry(0.009, 5, 3), X(x, y, z), STEEL_HI, RIDGE);
  // the cuirass: a lathe (a full chest over a narrower waist) flattened front to back; a ridge down the breastplate
  b.add(new THREE.LatheGeometry(v2([[0.13, 0.04], [0.168, 0.09], [0.182, 0.17], [0.2, 0.28], [0.205, 0.38], [0.186, 0.46], [0.12, 0.53]]), 12),
    X(0, 0, 0, 0, 0, 0, 1, 1, 0.72), rustLo(STEEL, 0.04, 0.1, 0.25), PLATE);
  b.add(new THREE.BoxGeometry(0.02, 0.36, 0.02), X(0, 0.3, 0.142, -0.06, Math.PI / 4, 0), STEEL_HI, RIDGE);
  // the breastplate's fluting (four ridges fanning up from the waist) and the plackart's edge across its lower half
  for (const [x, rz] of [[-0.11, 0.2], [-0.055, 0.09], [0.055, -0.09], [0.11, -0.2]]) b.add(new THREE.BoxGeometry(0.012, 0.24, 0.012), X(x, 0.29, 0.135 - Math.abs(x) * 0.25, -0.08, 0, rz), STEEL_HI, RIDGE);
  b.add(new THREE.CylinderGeometry(0.187, 0.19, 0.016, 12, 1, true, -1.2, 2.4), X(0, 0.17, 0, 0, 0, 0, 1, 1, 0.74), STEEL_HI, RIDGE);
  for (const x of [-0.14, -0.07, 0.07, 0.14]) rivet(x, 0.46, 0.105 - Math.abs(x) * 0.2);
  // the fauld: a flared skirt of lames over the hips, its rivets; mail hanging below it
  b.add(new THREE.LatheGeometry(v2([[0.215, -0.15], [0.2, -0.08], [0.186, 0.0], [0.17, 0.08]]), 12), X(0, 0, 0, 0, 0, 0, 1, 1, 0.74), rustLo(STEEL, -0.15, -0.09, 0.3), PLATE);
  b.add(new THREE.CylinderGeometry(0.205, 0.209, 0.022, 12, 1, true), X(0, -0.08, 0, 0, 0, 0, 1, 1, 0.74), STEEL_HI, RIDGE);
  b.add(new THREE.CylinderGeometry(0.19, 0.194, 0.022, 12, 1, true), X(0, -0.005, 0, 0, 0, 0, 1, 1, 0.74), STEEL_HI, RIDGE);
  for (let k = 0; k < 6; k++) { const a = -1.0 + k * 0.4; rivet(Math.sin(a) * 0.212, -0.115, Math.cos(a) * 0.212 * 0.74 + 0.004); }
  b.add(new THREE.CylinderGeometry(0.214, 0.232, 0.12, 12, 1, true), X(0, -0.205, 0, 0, 0, 0, 1, 1, 0.64), MAIL, MAILP);   // (behind the tabard in front)
  // the belt (over the tabard), its buckle; the sword in its scabbard at the left hip, hanging back a little
  b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.045, 12, 1, true), X(0, 0.095, 0, 0, 0, 0, 1, 1, 0.78), LEATHER, HIDE);
  b.add(new THREE.BoxGeometry(0.055, 0.05, 0.016), X(0, 0.095, 0.143), BRASS, GILT);
  b.add(new THREE.BoxGeometry(0.045, 0.8, 0.028), X(-0.205, -0.3, -0.07, 0.3, 0, 0.06), LEATHER, HIDE);
  b.add(new THREE.BoxGeometry(0.05, 0.07, 0.032), X(-0.204, 0.06, 0.04, 0.3, 0, 0.06), BRASS, GILT);
  b.add(new THREE.BoxGeometry(0.05, 0.06, 0.032), X(-0.226, -0.67, -0.19, 0.3, 0, 0.06), BRASS, GILT);
  b.add(new THREE.CylinderGeometry(0.014, 0.016, 0.14, 6, 1, true), X(-0.198, 0.15, 0.075, 0.3, 0, 0.06), LEATHER, HIDE);
  b.add(new THREE.BoxGeometry(0.13, 0.018, 0.026), X(-0.2, 0.08, 0.055, 0.3, 0, 0.06), STEEL_HI, RIDGE);
  b.add(new THREE.SphereGeometry(0.022, 6, 4), X(-0.196, 0.23, 0.1), STEEL_HI, RIDGE);
  // the gorget, the mail of the aventail showing above it
  b.add(new THREE.CylinderGeometry(0.098, 0.155, 0.1, 12, 1, true), X(0, 0.535, 0, 0, 0, 0, 1, 1, 0.88), rustLo(STEEL_HI, -0.05, 0.05, 0.2), RIDGE);
  b.add(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 10, 1, true), X(0, 0.59, 0, 0, 0, 0, 1, 1, 0.9), MAIL, MAILP);
  // the pauldrons: a dome tipped towards the neck, two lames below it, rivets, a raised guard by the neck
  for (const sx of [-1, 1]) {
    const x = sx * 0.265;
    b.add(new THREE.SphereGeometry(0.135, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), X(x, 0.44, 0, 0, 0, sx * 0.25, 1, 0.85, 1.15), STEEL, PLATE);
    for (let k = 0; k < 2; k++) {
      b.add(new THREE.CylinderGeometry(0.13 + 0.012 * k, 0.144 + 0.012 * k, 0.055, 10, 1, true), X(x + sx * 0.012 * (k + 1), 0.415 - 0.048 * k, 0, 0, 0, sx * 0.25, 1, 1, 1.15),
        rustLo(STEEL, -0.0275, -0.02, k ? 0.3 : 0.15), PLATE);
    }
    for (const a of [-0.9, 0, 0.9]) rivet(x + sx * 0.035, 0.5, Math.sin(a) * 0.12);
    b.add(new THREE.BoxGeometry(0.012, 0.075, 0.17), X(sx * 0.168, 0.525, 0, 0, 0, sx * 0.12), STEEL_HI, RIDGE);
  }
  return b.build();
}

function buildHelm() {
  const b = new Builder(), SZ = 1.06;
  // a bascinet with its visor down (origin: the neck's pivot): the skull rising to a gentle point, the cheeks, the
  // brow band, the visor's eye slit and breaths dark - a face hidden, not a fire - and a plume of white and blue
  b.add(new THREE.CylinderGeometry(0.128, 0.138, 0.24, 12, 1, true), X(0, 0.1, 0, 0, 0, 0, 1, 1, SZ), rustLo(STEEL, -0.12, -0.11, 0.25), PLATE);
  b.add(new THREE.SphereGeometry(0.128, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), X(0, 0.22, -0.006, 0, 0, 0, 1, 1.3, SZ), STEEL, PLATE);
  b.add(new THREE.CylinderGeometry(0.137, 0.137, 0.03, 12, 1, true), X(0, 0.16, 0, 0, 0, 0, 1, 1, SZ), STEEL_HI, RIDGE);   // the brow band
  b.add(new THREE.BoxGeometry(0.014, 0.17, 0.014), X(0, 0.27, 0.1, 0.62, Math.PI / 4, 0), STEEL_HI, RIDGE);                  // the skull's ridge
  // the visor: its eye slit round the front, a row of breaths on the right; the hinge bosses on the sides
  b.add(new THREE.CylinderGeometry(0.1395, 0.1395, 0.017, 10, 1, true, -0.6, 1.2), X(0, 0.128, 0, 0, 0, 0, 1, 1, SZ), SLIT, PLATE);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) b.add(new THREE.BoxGeometry(0.009, 0.009, 0.006), X(0.03 + k * 0.022, 0.07 - r * 0.026, 0.142 - k * 0.006, 0, 0.12 + k * 0.1, 0), SLIT, PLATE);
  for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 8), X(sx * 0.142, 0.13, 0.01, 0, 0, Math.PI / 2), STEEL_HI, RIDGE);
  // the aventail's mail falling from under the helm onto the shoulders
  b.add(new THREE.CylinderGeometry(0.13, 0.16, 0.08, 12, 1, true), X(0, -0.045, -0.01, 0, 0, 0, 1, 1, SZ), MAIL, MAILP);
  // the plume: its holder at the crown, three feathers sweeping back
  b.add(new THREE.CylinderGeometry(0.012, 0.016, 0.05, 6), X(0, 0.375, -0.02), BRASS, GILT);
  for (const [k, col] of [[0, PLUME], [1, PLUME_B], [2, PLUME]]) {
    b.add(new THREE.SphereGeometry(0.045, 7, 5), X((k - 1) * 0.022, 0.42 - k * 0.012, -0.11 - k * 0.012, -1.05 + k * 0.08, 0, (k - 1) * 0.12, 0.55, 3.0, 0.5), col, FEATHER);
  }
  return b.build();
}

function buildUpperArm() {         // from the shoulder down: the rerebrace, the couter with its fan behind the elbow
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(0.06, 0.052, 0.25, 9, 1, true), X(0, -0.13, 0), rustLo(STEEL, -0.125, -0.12, 0.2), PLATE);
  b.add(new THREE.CylinderGeometry(0.063, 0.063, 0.014, 9, 1, true), X(0, -0.06, 0), STEEL_HI, RIDGE);
  b.add(new THREE.SphereGeometry(0.062, 9, 6), X(0, -0.29, 0, 0, 0, 0, 1, 0.9, 1), STEEL_HI, RIDGE);
  b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 10), X(0, -0.29, -0.058, Math.PI / 2, 0, 0), STEEL_HI, RIDGE);
  return b.build();
}

function buildForearm() {          // from the elbow down: the vambrace, the gauntlet's flared cuff, the fist with its lames
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(0.052, 0.044, 0.2, 9, 1, true), X(0, -0.11, 0), STEEL, PLATE);
  b.add(new THREE.CylinderGeometry(0.062, 0.048, 0.07, 9, 1, true), X(0, -0.205, 0), rustLo(STEEL_HI, -0.035, -0.03, 0.2), RIDGE);
  b.add(new THREE.BoxGeometry(0.07, 0.09, 0.085), X(0, -0.27, 0), STEEL, PLATE);
  for (let k = 0; k < 3; k++) b.add(new THREE.BoxGeometry(0.074, 0.012, 0.02), X(0, -0.245 - k * 0.022, 0.04), STEEL_HI, RIDGE);
  b.add(new THREE.BoxGeometry(0.02, 0.05, 0.05), X(0.042, -0.255, 0.02, 0, 0, -0.3), STEEL_HI, RIDGE);   // the thumb
  return b.build();
}

function buildThigh() {            // from the hip down: the cuisse, the poleyn with its fans
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(0.088, 0.07, 0.4, 10, 1, true), X(0, -0.2, 0), STEEL, PLATE);
  b.add(new THREE.BoxGeometry(0.012, 0.3, 0.012), X(0, -0.2, 0.08, -0.05, Math.PI / 4, 0), STEEL_HI, RIDGE);
  b.add(new THREE.SphereGeometry(0.07, 10, 6), X(0, -0.455, 0.02, 0, 0, 0, 1, 1.1, 1), rustLo(STEEL_HI, -0.07, -0.03, 0.2), RIDGE);
  for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 10), X(sx * 0.068, -0.455, 0, 0, 0, Math.PI / 2), STEEL_HI, RIDGE);
  return b.build();
}

function buildShin() {             // from the knee down: the greave, the sabaton's lames over the foot (sole at -SOLE)
  const b = new Builder();
  b.add(new THREE.CylinderGeometry(0.064, 0.05, 0.4, 10, 1, true), X(0, -0.22, 0), rustLo(STEEL, -0.2, -0.19, 0.25), PLATE);
  b.add(new THREE.BoxGeometry(0.1, 0.08, TOE - HEEL), X(0, -SOLE + 0.04, (TOE + HEEL) / 2), rustLo(STEEL, -0.04, -0.03, 0.2), PLATE);
  for (let k = 0; k < 3; k++) b.add(new THREE.BoxGeometry(0.104, 0.014, 0.03), X(0, -SOLE + 0.082 - k * 0.012, 0.035 + k * 0.035, 0.25, 0, 0), STEEL_HI, RIDGE);
  b.add(new THREE.SphereGeometry(0.05, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), X(0, -SOLE + 0.04, TOE - 0.005, Math.PI / 2, 0, 0, 1, 0.5, 0.6), STEEL, PLATE);
  return b.build();
}

// the cloth: the cape (hangs from the shoulders, wrapped round the back, its hem in tatters) and the tabard (from the
// chest to below the knees, cinched under the belt), both with the sign; their bend is the vertex shader's
const CAPE_TOP = 0.47, CAPE_LEN = 0.98, CAPE_PZ = -0.17, TAB_Y = 0.08, TAB_PZ = 0.13;
function buildCloth() {
  const b = new Builder(), R = rng(77), v = new THREE.Vector3();
  const capeAt = (u, w, L, off, out) => {      // u: -1..1 across, w: 0..1 down a column of length L
    const a = u * 1.15, rx = 0.25 + 0.1 * w + off, rz = 0.175 + 0.075 * w + off;
    return out.set(Math.sin(a) * rx, CAPE_TOP - w * L, -Math.cos(a) * rz);
  };
  const NC = 10, NR = 14, hem = [];
  for (let i = 0; i <= NC; i++) hem.push(CAPE_LEN - R() * 0.02);                  // (a kept cape: an even hem)
  const grid = (cols, rows, at, front) => {
    const pos = [], idx = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { at(i, j, v); pos.push(v.x, v.y, v.z); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b2 = a + 1, c = a + cols + 2, d = a + cols + 1;
      if (front) idx.push(a, d, b2, b2, d, c); else idx.push(a, b2, d, b2, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  // blue, a shade darker toward the hem, a gold band along it
  const dirt = (x, y) => (y < CAPE_TOP - CAPE_LEN + 0.06 ? GOLD : _bc.copy(BLUE).lerp(BLUE_DK, clamp((CAPE_TOP - y - 0.55) / 0.4, 0, 1)));
  b.add(grid(NC, NR, (i, j, o) => capeAt(i / NC * 2 - 1, j / NR, hem[i], 0, o), false), I4, dirt, CLOTH, 2);
  // the sign on the cape's back, wrapped onto it (mirrored so its faces look out of the back)
  const wrapOn = (g, cy) => {
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const sx = -p.getX(k), w = (CAPE_TOP - cy - p.getY(k)) / CAPE_LEN, rx = 0.25 + 0.1 * w;
      capeAt(sx / rx / 1.15, w, CAPE_LEN, 0.004, v); p.setXYZ(k, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  };
  for (const s of sunSign(0.13)) b.add(wrapOn(new THREE.ShapeGeometry(s), 0.24), I4, GOLD, CLOTH, 2);
  // the tabard: its depth follows the body (over the chest, in at the waist, out over the fauld, then straight down)
  const lerpK = (K, y) => { for (let k = 1; k < K.length; k++) if (y >= K[k][0]) { const [y0, a] = K[k - 1], [y1, c] = K[k]; return c + (a - c) * (y - y1) / (y0 - y1); } return K[K.length - 1][1]; };
  const ZK = [[0.44, 0.155], [0.3, 0.163], [0.18, 0.15], [0.1, 0.128], [0.02, 0.145], [-0.08, 0.157], [-0.18, 0.166], [-0.6, 0.17]];
  const WK = [[0.44, 0.15], [0.3, 0.16], [0.1, 0.13], [-0.1, 0.145], [-0.6, 0.15]];
  const tz = (x, y) => lerpK(ZK, y) - (y > TAB_Y ? 1.3 : 0.5) * x * x;
  const TY = [0.44, 0.32, 0.2, 0.1, 0.02, -0.08, -0.2, -0.32, -0.42, -0.458, -0.5], tHem = [-0.515, -0.525, -0.53, -0.525, -0.515];
  b.add(grid(4, TY.length - 1, (i, j, o) => {
    const y = j === TY.length - 1 ? tHem[i] : TY[j], x = (i / 4 * 2 - 1) * lerpK(WK, y);
    return o.set(x, y, tz(x, y));
  }, true), I4, (x, y) => (y < -0.45 ? GOLD : BLUE), CLOTH, 1);
  for (const s of sunSign(0.075)) {
    const g = new THREE.ShapeGeometry(s), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k) + 0.29; p.setXYZ(k, x, y, tz(x, y) + 0.003); }
    b.add(g, I4, GOLD, CLOTH, 1);
  }
  return b.build(true);
}

function buildSword() {            // origin: the grip under the guard (the main hand); the blade along +y
  const b = new Builder(), edged = (x) => (Math.abs(x) > 0.5 ? EDGE : STEEL);
  b.add(new THREE.CylinderGeometry(0.017, 0.019, 0.25, 6, 1, true), X(0, -0.02, 0), LEATHER, HIDE);
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.17, 0.026, 0.038), X(s * 0.085, 0.137, 0, 0, 0, s * 0.2), STEEL_HI, RIDGE);
  b.add(new THREE.BoxGeometry(0.05, 0.045, 0.045), X(0, 0.12, 0), STEEL_HI, RIDGE);
  // the blade: a diamond section, bright along its edges, dark along its spine; then the point
  b.add(new THREE.CylinderGeometry(0.75, 1, 0.86, 4, 1, true), X(0, 0.57, 0, 0, 0, 0, 0.034, 1, 0.009), edged, BLADE);
  b.add(new THREE.ConeGeometry(1, 0.12, 4, 1, true), X(0, 1.06, 0, 0, 0, 0, 0.0255, 1, 0.00675), edged, BLADE);
  b.add(new THREE.SphereGeometry(0.034, 8, 6), X(0, -0.17, 0), BRASS, GILT);
  return b.build();
}

function buildHalberd() {          // origin: the hand on the shaft; the head up (+y), its axe forward (+z)
  const b = new Builder(), flat = X(0.006, 0, 0, 0, -Math.PI / 2, 0), ex = { depth: 0.012, bevelEnabled: false };
  b.add(new THREE.CylinderGeometry(0.018, 0.021, 2.05, 6, 1, true), X(0, 0.075, 0), WOOD, TIMBER);
  b.add(new THREE.ConeGeometry(0.022, 0.07, 5), X(0, -0.985, 0, Math.PI, 0, 0), STEEL, PLATE);
  b.add(new THREE.BoxGeometry(0.046, 0.34, 0.046), X(0, 1.0, 0), STEEL, PLATE);
  const axe = shape([[0.02, 0.96], [0.1, 0.99], [0.2, 0.92], [0.255, 0.98], [0.28, 1.08], [0.27, 1.18], [0.23, 1.28], [0.15, 1.2], [0.02, 1.17]]);
  b.add(new THREE.ExtrudeGeometry(axe, ex), flat, (x) => (x > 0.2 ? EDGE : STEEL_HI), BLADE);
  b.add(new THREE.ExtrudeGeometry(shape([[-0.02, 1.04], [-0.12, 1.06], [-0.2, 1.0], [-0.13, 1.1], [-0.02, 1.13]]), ex), flat, STEEL_HI, BLADE);
  b.add(new THREE.CylinderGeometry(0, 1, 0.34, 4, 1, true), X(0, 1.34, 0, 0, 0, 0, 0.028, 1, 0.012), (x) => (Math.abs(x) > 0.5 ? EDGE : STEEL), BLADE);
  return b.build();
}

function buildShield() {           // origin: the strap on the forearm; the face towards +z, the point down
  const b = new Builder();
  b.add(new THREE.ExtrudeGeometry(kite(1), { depth: 0.022, bevelEnabled: false }), X(0, 0, 0.055), STEEL, PLATE);
  b.add(new THREE.ShapeGeometry(kite(0.9)), X(0, 0, 0.078), BLUE, PAINT);
  b.add(new THREE.ShapeGeometry(sunSign(0.12)), X(0, 0, 0.079), GOLD, GILT);
  return b.build();
}

// ======================================================================================================================
// materials: the built-in standard material, its metalness, roughness and glow taken per vertex; the cloth bends
// ======================================================================================================================
function bodyMaterial(uGlow) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = uGlow;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aPbr;\nvarying vec3 vPbr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPbr = aPbr;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPbr;\nuniform float uGlow;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = vPbr.y;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = vPbr.x;')
      // the visor's glow: emissive, so it still reads after the dark world's grade
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vPbr.z * uGlow;');
  };
  m.customProgramCacheKey = () => 'dark-knights-body';
  return m;
}

// The cloth's bend, per knight from aSway (x: the cape kicked back by the march, rad; y: its flutter, rad; z: a phase;
// w: the tabard pushed forward by the leading knee, rad): each vertex turns about its piece's pivot line (the shoulders
// for the cape, the belt for the tabard) by an angle growing with how far below it hangs - a curve, not a hinge.
function clothMaterial(uKT) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uKT = uKT;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aBend;\nattribute vec4 aSway;\nuniform float uKT;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  float kbA = 0.0; vec2 kbP = vec2(0.0);
  if (aBend > 1.5) {
    float s = clamp((${CAPE_TOP.toFixed(3)} - position.y) / ${CAPE_LEN.toFixed(3)}, 0.0, 1.2);
    kbA = aSway.x * s + aSway.y * s * s * sin(uKT * 3.4 + aSway.z - s * 3.2 + position.x * 6.0);
    kbP = vec2(${CAPE_TOP.toFixed(3)}, ${CAPE_PZ.toFixed(3)});
  } else if (aBend > 0.5) {
    float s = clamp((${TAB_Y.toFixed(3)} - position.y) / 0.58, 0.0, 1.0);
    kbA = -(aSway.w * s + 0.35 * aSway.y * s * sin(uKT * 2.9 + aSway.z * 1.7));
    kbP = vec2(${TAB_Y.toFixed(3)}, ${TAB_PZ.toFixed(3)});
  }
  float kbC = cos(kbA), kbS = sin(kbA);
  objectNormal.yz = vec2(objectNormal.y * kbC - objectNormal.z * kbS, objectNormal.y * kbS + objectNormal.z * kbC);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec2 q = transformed.yz - kbP; transformed.yz = kbP + vec2(q.x * kbC - q.y * kbS, q.x * kbS + q.y * kbC); }`);
  };
  m.customProgramCacheKey = () => 'dark-knights-cloth';
  return m;
}

// ======================================================================================================================
// sound: rendered once per AudioContext into short mono buffers (peak 1), played through gain -> pan -> audio.master
// ======================================================================================================================
function makeSounds(ctx) {
  const sr = ctx.sampleRate, R = rng(1331), TAU = Math.PI * 2;
  const buf = (sec, fill) => {
    const n = Math.floor(sec * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    fill(d, n);
    let pk = 1e-9; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
    const fade = Math.floor(0.01 * sr);
    for (let i = 0; i < n; i++) d[i] = d[i] / pk * Math.min(1, (n - 1 - i) / fade);
    return b;
  };
  const one = (fc) => 1 - Math.exp(-TAU * fc / sr);     // a one-pole low-pass' coefficient
  const partial = (d, n, t0, f, a, tau, ph = 0) => {
    const i0 = Math.floor(t0 * sr), len = Math.min(n - i0, Math.floor(tau * 7 * sr));
    for (let i = 0; i < len; i++) { const t = i / sr; d[i0 + i] += a * Math.sin(TAU * f * t + ph) * Math.exp(-t / tau) * (1 - Math.exp(-t / 0.0008)); }
  };
  // a footfall of the file: three iron-shod feet nearly together (a low thump, a gravelly scuff), the mail's jingle,
  // then the plates knocking (a few inharmonic partials)
  const step = (d, n) => {
    const cl = one(190), ch = one(1400), cb = one(3200);
    for (let f = 0; f < 3; f++) {
      const t0 = 0.004 + (f ? (0.01 + R() * 0.03) * f : 0), a = f ? 0.6 + R() * 0.3 : 1, f0 = 62 + R() * 25;
      let l1 = 0, l2 = 0, hl = 0, bp = 0;
      const i0 = Math.floor(t0 * sr), len = Math.min(n - i0, Math.floor(0.18 * sr));
      for (let i = 0; i < len; i++) {
        const t = i / sr, w = R() * 2 - 1, att = 1 - Math.exp(-t / 0.002);
        l1 += (w - l1) * cl; l2 += (l1 - l2) * cl; hl += (w - hl) * ch; bp += ((w - hl) - bp) * cb;
        d[i0 + i] += a * att * (l2 * 9 * Math.exp(-t / 0.035) + 0.5 * Math.sin(TAU * f0 * t) * Math.exp(-t / 0.045) + 0.35 * bp * Math.exp(-t / 0.02));
      }
    }
    for (let k = 0; k < 7; k++) partial(d, n, 0.01 + R() * 0.06, 2300 + R() * 4200, 0.05 + R() * 0.07, 0.03 + R() * 0.07, R() * TAU);
    const f0 = 480 + R() * 260, t0 = 0.025 + R() * 0.03;
    [[1, 0.28, 0.11], [1.47, 0.2, 0.09], [2.09, 0.15, 0.06], [2.97, 0.1, 0.04]].forEach(([r, a, tau]) => partial(d, n, t0, f0 * r, a, tau, R() * TAU));
  };
  // the greatsword raised: the blade scraping up out of its rest (high noise, its colour rising), then its ring - two
  // close partials beating, and higher, shorter ones
  const ring = (d, n) => {
    let hl = 0, bp = 0;
    const len = Math.floor(0.34 * sr);
    for (let i = 0; i < len; i++) {
      const t = i / sr, w = R() * 2 - 1;
      hl += (w - hl) * one(1500 + 5000 * t); bp += ((w - hl) - bp) * one(6000 + 6000 * t);
      d[i] += 0.3 * bp * Math.sin(Math.PI * t / 0.34) ** 2;
    }
    [[940, 0.5, 0.95], [942.6, 0.35, 0.9], [2266, 0.3, 0.6], [3705, 0.17, 0.42], [5262, 0.1, 0.28], [7120, 0.05, 0.18]].forEach(([f, a, tau]) => partial(d, n, 0.22, f, a, tau, R() * TAU));
  };
  return { ctx, steps: [0, 1, 2, 3].map(() => buf(0.5, step)), ring: buf(2.0, ring) };
}

// ======================================================================================================================
// the walk and the arms
// ======================================================================================================================
// the lowest point of a sole below the hip joint, for a thigh swung th forward and a knee bent k (both rad): the shin
// turns by th - k, its sole's heel and toe with it
function footLow(th, k) {
  const ky = -THIGH * Math.cos(th), a = th - k, ca = Math.cos(a), sa = Math.sin(a);
  return Math.min(ky - SOLE * ca + HEEL * sa, ky - SOLE * ca + TOE * sa);
}
// the arm's angles: psi (turn about the vertical at the shoulder), alpha (raised forward from hanging), beta (elbow),
// sigma (out to the side). ik(): the two-bone solution that brings the fist to a point (torso space).
function ik(sx, t, out) {
  const dx = t[0] - sx * SH_X, dy = t[1] - SH_Y, dz = Math.max(0.04, t[2]);
  const f = Math.hypot(dx, dz), d = clamp(Math.hypot(f, dy), 0.12, UARM + FARM - 1e-3);
  out.psi = Math.atan2(dx, dz);
  out.alpha = Math.atan2(f, -dy) - Math.acos(clamp((UARM * UARM + d * d - FARM * FARM) / (2 * UARM * d), -1, 1));
  out.beta = Math.PI - Math.acos(clamp((UARM * UARM + FARM * FARM - d * d) / (2 * UARM * FARM), -1, 1));
  out.sigma = 0;
  return out;
}
const arm = () => ({ psi: 0, alpha: 0, beta: 0, sigma: 0 });
function blendArm(a, b, s) { a.psi += (b.psi - a.psi) * s; a.alpha += (b.alpha - a.alpha) * s; a.beta += (b.beta - a.beta) * s; a.sigma += (b.sigma - a.sigma) * s; }
// the fist's targets (torso space: from the hip joints' height, the knight facing +z, his right at -x)
const CARRY = [-0.15, 0.2, 0.2], SALUTE = [-0.05, 0.6, 0.36], SALUTE_L = [0.0, 0.49, 0.35];
const PLANT_R = [-0.03, 0.05, 0.3], PLANT_L = [0.03, 0.13, 0.3], HALB = [-0.27, 0.03, 0.1], GUARD = [-0.2, 0.22, 0.26];
// what the fists hold, turned in torso space: the greatsword shouldered (its blade up and back over the right
// shoulder), raised upright before the helm, planted point-down; the halberd upright or levelled; the shield's face
// to the left and a little forward, so the forearm runs across its back
const qFrom = (x, y, z) => new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(x, y, z).normalize());
const Q_CARRY = qFrom(-0.09, 0.46, -0.3), Q_SALUTE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.08);
const Q_PLANT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI - 0.05);
const Q_UP = new THREE.Quaternion(), Q_GUARD = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.6);
const Q_SHIELD = new THREE.Quaternion().setFromAxisAngle(UP, 1.3);

// scratch (no allocation per frame)
const _P = new THREE.Matrix4(), _T = new THREE.Matrix4(), _A = new THREE.Matrix4(), _W = new THREE.Matrix4(), _R = new THREE.Matrix4();
const _hand = new THREE.Vector3(), _mid = new THREE.Vector3(), _sv = new THREE.Vector3(), _q = new THREE.Quaternion();
const _ra = arm(), _la = arm(), _ta = arm(), _h = [0, 0, 0];
const _pa = { x: 0, z: 0 }, _pb = { x: 0, z: 0 }, _pc = { x: 0, z: 0 };
const put = (mesh, i, m) => m.toArray(mesh.instanceMatrix.array, i * 16);
const lerp3 = (o, a, b, s) => { o[0] = a[0] + (b[0] - a[0]) * s; o[1] = a[1] + (b[1] - a[1]) * s; o[2] = a[2] + (b[2] - a[2]) * s; return o; };

// roads the patrols keep off; and how far to the right of a way's middle they march (on its edge; on a path, on it)
const SKIP = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'steps', 'construction', 'proposed', 'platform', 'raceway', 'elevator', 'corridor', 'abandoned', 'razed']);
function sideOf(c, w) {
  if (c === 'path' || c === 'footway' || c === 'bridleway' || c === 'cycleway' || c === 'pedestrian') return 0;
  if (c === 'track') return Math.max(0.35, (w || 3) / 2 - 0.6);
  return Math.max(0.6, (w || 5) / 2 - 0.75);
}

function newKnight() {
  return { x: 0, y: 0, z: 0, yaw: 0, scale: 1, amp: 0, phase: 0, kit: GREAT, shield: false, planted: false, salute: 0, guard: 0,
    headYaw: 0, headPitch: 0, twist: 0, cape: 0.06, seed: 0 };
}

// ======================================================================================================================
export class Knights {
  constructor(scene, { audio = null, groundAt = null, quality = 'Medie' } = {}) {
    this.scene = scene;
    this.audio = audio;
    this.groundAt = groundAt || (() => 0);
    const q = PATROLS[quality] || PATROLS['Medie'];
    this.nPatrols = q[0]; this.minK = q[1]; this.maxK = q[2];
    this.capacity = this.nPatrols * this.maxK + 2 + MAX_GUARDS;
    this.haltDist = HALT_R;          // m: the eye this near halts a patrol (0: never)
    this.sentinelSide = -1;          // -1: behind the opening as you come from the village (seen through it from this world, the
                                     // path between them once you are through), +1: on the stair's side
    this._t = 0; this._count = 0; this._cast = null; this._shown = true;
    this._roads = null; this._grid = null;
    this._sound = null; this._bufs = null;
    this._cam = { x: 0, y: 0, z: 0, fx: 0, fz: 1, rx: 1, rz: 0 };

    // the parts, shared by every knight
    this._uGlow = { value: 1.4 }; this._uKT = { value: 0 };
    this._body = dwOnly(bodyMaterial(this._uGlow));
    this._clothMat = dwOnly(clothMaterial(this._uKT));
    const cap = this.capacity, cloth = buildCloth();
    this._sway = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this._sway.setUsage(THREE.DynamicDrawUsage);
    cloth.setAttribute('aSway', this._sway);
    const mk = (name, geo, mat, n) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.name = 'knights-' + name; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;       // the matrices move every frame; the knights are near the eye anyway
      m.receiveShadow = true; m.castShadow = false; m.count = 0;
      scene.add(m);
      return m;
    };
    this._m = {
      torso: mk('torso', buildTorso(), this._body, cap), helm: mk('helm', buildHelm(), this._body, cap),
      uarm: mk('uarm', buildUpperArm(), this._body, cap * 2), farm: mk('farm', buildForearm(), this._body, cap * 2),
      thigh: mk('thigh', buildThigh(), this._body, cap * 2), shin: mk('shin', buildShin(), this._body, cap * 2),
      cloth: mk('cloth', cloth, this._clothMat, cap), sword: mk('sword', buildSword(), this._body, cap),
      halberd: mk('halberd', buildHalberd(), this._body, cap), shield: mk('shield', buildShield(), this._body, cap),
    };
    this._list = Object.values(this._m);

    this._patrols = [];
    for (let i = 0; i < this.nPatrols; i++) {
      const knights = []; for (let k = 0; k < this.maxK; k++) knights.push(newKnight());
      this._patrols.push({ alive: false, wait: 0, knights, n: 0, rx: [], rz: [], rs: [], road: -1, dir: 1, end: 0, s: 0, speed: 0,
        state: 0, timer: 0, armed: true, rearm: 0, phase: 0, stepIdx: 0, stepped: false, rang: false, turn: 0,
        dCam: 1e9, nx: 0, nz: 0 });
    }
    this._sentinels = [newKnight(), newKnight()];
    for (const K of this._sentinels) { K.planted = true; K.kit = GREAT; K.seed = Math.random() * 10; }
    this._guards = [];                 // (V134) the castles' guards (castles.js: setGuards)
    this._sentOn = false;
    this._show(false);
  }

  get count() { return this._count; }

  // (V134) knights standing guard where a castle puts them - at its gate, in its hall by the door and by the throne:
  // planted like the portal's sentinels, the helm following the eye when it comes near. [{ x, z, yaw, y? }] (y: a
  // floor's height indoors; else the ground's)
  setGuards(list) {
    this._guards = [];
    for (const g of list.slice(0, MAX_GUARDS)) {
      const K = newKnight();
      K.planted = true; K.kit = GREAT; K.seed = Math.random() * 10;
      K.x = g.x; K.z = g.z; K.yaw = g.yaw; K.y = Number.isFinite(g.y) ? g.y : this._ground(g.x, g.z, g.yaw); K.near = false;
      this._guards.push(K);
    }
  }

  update(dt, { camera, active, world, night = 0, t } = {}) {
    if (!active || !camera) { if (this._shown) this._show(false); return; }
    if (!this._shown) this._show(true);
    dt = clamp(dt || 0, 0, 0.1);
    this._t = Number.isFinite(t) ? t : this._t + dt;
    const e = camera.matrixWorld.elements, cam = this._cam;
    cam.x = e[12]; cam.y = e[13]; cam.z = e[14];
    const fl = Math.hypot(e[8], e[10]) || 1; cam.fx = -e[8] / fl; cam.fz = -e[10] / fl;
    cam.rx = e[0]; cam.rz = e[2];
    this._uKT.value = this._t;
    this._uGlow.value = (1.4 + 1.0 * (night || 0)) * (0.9 + 0.1 * Math.sin(this._t * 1.3));   // a little brighter at night
    const cast = world === 1;
    if (cast !== this._cast) { this._cast = cast; for (const m of this._list) m.castShadow = cast; }
    if (!this._roads && GEO.roads) this._buildIndex();
    this._sound = world === 1 ? this._audioCtx() : null;

    let near = null, nearD = STEP_R;
    for (const P of this._patrols) {
      if (!P.alive) {
        P.wait -= dt;
        if (P.wait <= 0) { P.wait = 0.7; if (this._roads) this._trySpawn(P, cam); }
        continue;
      }
      this._updatePatrol(P, dt, cam);
      if (P.alive && P.dCam < nearD) { nearD = P.dCam; near = P; }
    }
    // only the nearest file is heard, and only while it marches (halted, its shuffling turns stay silent, so nothing
    // sounds over the sword's ring and no two sounds ever pile up past the level set at 3 m)
    if (this._sound && near && near.stepped && near.state === 0) this._play(this._bufs.steps[(Math.random() * 4) | 0], near.nx, near.nz, STEP_GAIN, cam);
    this._updateSentinels(dt, cam);
    this._updateGuards(dt, cam);
    this._write();
  }

  dispose() {
    for (const m of this._list) { this.scene.remove(m); m.geometry.dispose(); m.dispose(); }
    this._body.dispose(); this._clothMat.dispose();
    this._list = []; this._bufs = null; this._sound = null;
  }

  // ---- drawing ----
  _show(on) { this._shown = on; for (const m of this._list) m.visible = on && m.count > 0; }

  _write() {
    const M = this._m;
    this._i = 0; this._ns = 0; this._nh = 0; this._nsh = 0;
    for (const P of this._patrols) if (P.alive) for (let k = 0; k < P.n; k++) this._pose(P.knights[k]);
    if (this._sentOn) for (const K of this._sentinels) this._pose(K);
    for (const K of this._guards) if (K.near) this._pose(K);
    const n = this._i;
    M.torso.count = M.helm.count = M.cloth.count = n;
    M.uarm.count = M.farm.count = M.thigh.count = M.shin.count = 2 * n;
    M.sword.count = this._ns; M.halberd.count = this._nh; M.shield.count = this._nsh;
    for (const m of this._list) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
    this._sway.needsUpdate = true;
    this._count = n;
  }

  // one knight's pose -> his parts' instance matrices
  _pose(K) {
    const M = this._m, i = this._i++, t = this._t, amp = K.amp, sp = Math.sin(K.phase), cp = Math.cos(K.phase);
    // legs: the thighs swing (the left one forward while sin > 0), each knee bends while its leg swings through
    const thL = A_LEG * sp * amp, thR = -thL;
    const kL = amp * (0.06 + 0.9 * Math.max(0, cp) ** 1.5), kR = amp * (0.06 + 0.9 * Math.max(0, -cp) ** 1.5);
    // the pelvis: lifted so the lower sole just touches the ground; the weight over the foot that carries it; the hips
    // turn with the stride, the shoulders against them; a slight lean into the march; breath
    const lift = -Math.min(footLow(thL, kL), footLow(thR, kR)), sh = -0.022 * cp * amp;
    _P.makeRotationY(K.yaw + 0.07 * sp * amp).scale(_sv.set(K.scale, K.scale, K.scale)).setPosition(K.x, K.y, K.z);
    _P.multiply(_R.makeTranslation(sh, lift, 0));
    _T.copy(_P).multiply(_R.makeRotationY(-0.13 * sp * amp + K.twist)).multiply(_R.makeRotationX(0.06 * amp))
      .multiply(_R.makeTranslation(0, 0.005 * Math.sin(t * 1.7 + K.seed), 0));
    put(M.torso, i, _T); put(M.cloth, i, _T);
    _A.copy(_T).multiply(_R.makeTranslation(0, NECK_Y, 0.005)).multiply(_R.makeRotationY(K.headYaw)).multiply(_R.makeRotationX(-K.headPitch));
    put(M.helm, i, _A);
    const sw = this._sway.array, o = i * 4;
    sw[o] = K.cape + 0.03 * Math.abs(cp) * amp; sw[o + 1] = 0.05 + 0.05 * amp; sw[o + 2] = K.seed; sw[o + 3] = Math.max(0, thL, thR) * 0.9;
    this._leg(HIP_X, thL, kL, 2 * i); this._leg(-HIP_X, thR, kR, 2 * i + 1);
    // arms: the left swings against the left leg; the right holds the weapon
    const swing = 0.38 * sp * amp;
    let la;
    if (K.planted) { ik(-1, PLANT_R, _ra); la = ik(1, PLANT_L, _la); }
    else if (K.kit === GREAT) {
      lerp3(_h, CARRY, SALUTE, K.salute); _h[1] += 0.012 * Math.sin(2 * K.phase) * amp;
      ik(-1, _h, _ra);
      la = this._free(-swing, _la);
      if (K.salute > 0) blendArm(la, ik(1, SALUTE_L, _ta), K.salute);
    } else {
      lerp3(_h, HALB, GUARD, K.guard); _h[2] += 0.05 * swing;
      ik(-1, _h, _ra);
      la = K.shield ? this._shieldArm(-swing, _la) : this._free(-swing, _la);
    }
    this._arm(-1, _ra, 2 * i);
    if (K.kit === GREAT) {
      const q = K.planted ? Q_PLANT : _q.slerpQuaternions(Q_CARRY, Q_SALUTE, K.salute);
      this._held(M.sword, this._ns++, _hand, q);
    } else this._held(M.halberd, this._nh++, _hand, _q.slerpQuaternions(Q_UP, Q_GUARD, K.guard));
    this._arm(1, la, 2 * i + 1);
    if (K.shield) this._held(M.shield, this._nsh++, _mid, Q_SHIELD);
  }

  _free(swing, out) { out.psi = 0; out.alpha = 0.06 + swing; out.beta = 0.22 + 0.25 * Math.max(0, swing); out.sigma = 0.1; return out; }
  // the shield arm: forearm forward and a little in, across the shield's back; it swings less
  _shieldArm(swing, out) { out.psi = -0.25; out.alpha = 0.24 + 0.35 * swing; out.beta = 1.25; out.sigma = 0.12; return out; }

  _leg(x, th, k, slot) {
    _A.copy(_P).multiply(_R.makeTranslation(x, 0, 0)).multiply(_R.makeRotationX(-th)); put(this._m.thigh, slot, _A);
    _A.multiply(_R.makeTranslation(0, -THIGH, 0)).multiply(_R.makeRotationX(k)); put(this._m.shin, slot, _A);
  }

  // an arm from the torso (sx: +1 left, -1 right); leaves its fist in _hand, its forearm's middle in _mid
  _arm(sx, a, slot) {
    _A.copy(_T).multiply(_R.makeTranslation(sx * SH_X, SH_Y, 0)).multiply(_R.makeRotationY(a.psi)).multiply(_R.makeRotationX(-a.alpha))
      .multiply(_R.makeRotationZ(sx * a.sigma));
    put(this._m.uarm, slot, _A);
    _A.multiply(_R.makeTranslation(0, -UARM, 0)).multiply(_R.makeRotationX(-a.beta));
    put(this._m.farm, slot, _A);
    const e = _A.elements;
    _hand.set(e[12] - FARM * e[4], e[13] - FARM * e[5], e[14] - FARM * e[6]);
    _mid.set(e[12] - 0.13 * e[4], e[13] - 0.13 * e[5], e[14] - 0.13 * e[6]);
  }

  // something held: at p, turned by q in the torso's frame
  _held(mesh, slot, p, q) {
    _W.copy(_T); _W.elements[12] = p.x; _W.elements[13] = p.y; _W.elements[14] = p.z;
    _W.multiply(_R.makeRotationFromQuaternion(q));
    put(mesh, slot, _W);
  }

  // the ground under a knight: the lowest of the samples under his heels and toes, so neither foot floats on a slope
  _ground(x, z, yaw) {
    const g = this.groundAt, dx = Math.sin(yaw) * 0.28, dz = Math.cos(yaw) * 0.28;
    const y = Math.min(g(x, z), g(x + dx, z + dz), g(x - dx, z - dz));
    return Number.isFinite(y) ? y : 0;
  }

  // ---- the sentinels: either side of the path on one side of the gate, facing the opening ----
  _updateSentinels(dt, cam) {
    const u = DW.uniforms, C0 = u.uDPortalC.value, N = u.uDPortalN.value, U = u.uDPortalU.value;
    const nl = Math.hypot(N.x, N.z);
    this._sentOn = (C0.x !== 0 || C0.z !== 0) && nl > 1e-3;   // the portal sets its frame; until then there is none
    if (!this._sentOn) return;
    // (V131: they stand on sentinelSide and face the opening - whoever comes through it, and the eye that looks through it)
    const nx = N.x / nl * this.sentinelSide, nz = N.z / nl * this.sentinelSide, yaw = Math.atan2(-nx, -nz), kk = Math.min(1, dt * 3);
    for (let i = 0; i < 2; i++) {
      const K = this._sentinels[i], side = i ? 1 : -1;
      K.x = C0.x + nx * SENT_B + U.x * SENT_A * side; K.z = C0.z + nz * SENT_B + U.z * SENT_A * side;
      K.yaw = yaw; K.amp = 0; K.y = this._ground(K.x, K.z, yaw);
      // the helm follows the eye when it is near (the shoulders a little with it; the planted sword stays put)
      const dx = cam.x - K.x, dz = cam.z - K.z, d = Math.hypot(dx, dz);
      let hy = 0, hp = 0;
      if (d < SENT_LOOK) { hy = clamp(wrap(Math.atan2(dx, dz) - yaw), -1.2, 1.2); hp = clamp(Math.atan2(cam.y - (K.y + 1.7), d), -0.45, 0.45); }
      K.headYaw += (hy - K.headYaw) * kk; K.headPitch += (hp - K.headPitch) * kk; K.twist = 0.15 * K.headYaw;
    }
  }

  // (V134) the castles' guards: drawn within GUARD_R of the eye; the helm turns to it within SENT_LOOK
  _updateGuards(dt, cam) {
    const kk = Math.min(1, dt * 3);
    for (const K of this._guards) {
      const dx = cam.x - K.x, dz = cam.z - K.z, d = Math.hypot(dx, dz);
      K.near = d < GUARD_R;
      if (!K.near) continue;
      let hy = 0, hp = 0;
      if (d < SENT_LOOK && Math.abs(cam.y - K.y) < 6) { hy = clamp(wrap(Math.atan2(dx, dz) - K.yaw), -1.2, 1.2); hp = clamp(Math.atan2(cam.y - (K.y + 1.7), d), -0.45, 0.45); }
      K.headYaw += (hy - K.headYaw) * kk; K.headPitch += (hp - K.headPitch) * kk; K.twist = 0.15 * K.headYaw;
    }
  }

  // ---- the patrols ----
  _updatePatrol(P, dt, cam) {
    const n = P.n;
    let d = 1e9;
    for (let k = 0; k < n; k++) {
      const K = P.knights[k], dk = Math.hypot(K.x - cam.x, K.z - cam.z);
      if (dk < d) { d = dk; P.nx = K.x; P.nz = K.z; }
    }
    P.dCam = d;
    if (d > DESPAWN) { P.alive = false; P.n = 0; P.wait = 1; return; }
    if (!P.armed) { P.rearm -= dt; if (d > HALT_CLEAR || P.rearm <= 0) P.armed = true; }
    // marching; halted (they turn to the eye, the leader raises his sword, then they go on); waiting while the eye
    // stands right among them
    let target = SPEED;
    if (P.state === 0) {
      if (P.armed && d < this.haltDist) { P.state = 1; P.timer = 0; P.armed = false; P.rearm = REARM_T; P.rang = false; }
      else if (d < 1.6) target = 0;
    }
    if (P.state === 1) { target = 0; P.timer += dt; if (P.timer > HALT_T) P.state = 0; }
    P.speed += clamp(target - P.speed, -2.6 * dt, 1.6 * dt);
    P.s += P.speed * dt;
    if (P.rs[P.rs.length - 1] - P.s < 30) this._extend(P);
    if (P.rs.length > 64 && P.rs[32] < P.s - n * GAP - 10) { P.rx.splice(0, 32); P.rz.splice(0, 32); P.rs.splice(0, 32); }
    // in step: one phase for the file; a footfall each time a heel strikes (the swinging leg at its front)
    const go = Math.max(P.speed / SPEED, P.turn);
    P.phase += OMEGA * go * dt;
    const si = Math.floor((P.phase - Math.PI / 2) / Math.PI);
    P.stepped = si !== P.stepIdx && go > 0.3; P.stepIdx = si;
    const halted = P.state === 1, tm = P.timer, face = halted && tm > 0.25 && tm < HALT_T - 0.3, kk = Math.min(1, dt * 4);
    let turn = 0;
    for (let k = 0; k < n; k++) {
      const K = P.knights[k], s = P.s - k * GAP;
      this._at(P, s, _pa); this._at(P, s + 1.2, _pb); this._at(P, s - 1.2, _pc);
      K.x = _pa.x; K.z = _pa.z;
      const want = face ? Math.atan2(cam.x - K.x, cam.z - K.z) : Math.atan2(_pb.x - _pc.x, _pb.z - _pc.z);
      const st = clamp(wrap(want - K.yaw), -2 * dt, 2 * dt);
      K.yaw = wrap(K.yaw + st);
      const tA = dt > 0 ? Math.min(0.45, Math.abs(st) / dt * 0.3) : 0;   // turning on the spot: short steps
      turn = Math.max(turn, tA);
      K.amp = Math.max(P.speed / SPEED, tA); K.phase = P.phase;
      K.y = this._ground(K.x, K.z, K.yaw);
      let hy = 0, hp = 0;
      if (face) {
        const dx = cam.x - K.x, dz = cam.z - K.z;
        hy = clamp(wrap(Math.atan2(dx, dz) - K.yaw), -1.0, 1.0); hp = clamp(Math.atan2(cam.y - (K.y + 1.7), Math.hypot(dx, dz)), -0.4, 0.4);
      }
      K.headYaw += (hy - K.headYaw) * kk; K.headPitch += (hp - K.headPitch) * kk;
      K.cape += (0.06 + 0.2 * P.speed / SPEED - K.cape) * Math.min(1, dt * 2);
      K.salute = k === 0 && halted ? sm(0.9, 2.4, tm) * (1 - sm(3.6, 4.6, tm)) : 0;
      K.guard = K.kit === HALBERD && halted ? sm(0.7, 1.7, tm) * (1 - sm(3.7, 4.5, tm)) : 0;
    }
    P.turn = turn;
    if (halted && !P.rang && tm > 1.2) {           // the greatsword leaves the shoulder
      P.rang = true;
      if (this._sound) this._play(this._bufs.ring, P.knights[0].x, P.knights[0].z, RING_GAIN, cam);
    }
  }

  // the point of a patrol's route at arc length s
  _at(P, s, out) {
    const S = P.rs, n = S.length;
    if (s <= S[0]) { out.x = P.rx[0]; out.z = P.rz[0]; return; }
    if (s >= S[n - 1]) { out.x = P.rx[n - 1]; out.z = P.rz[n - 1]; return; }
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const f = (s - S[lo]) / (S[hi] - S[lo] || 1);
    out.x = P.rx[lo] + (P.rx[hi] - P.rx[lo]) * f; out.z = P.rz[lo] + (P.rz[hi] - P.rz[lo]) * f;
  }

  _push(P, x, z) {
    const n = P.rx.length;
    if (n) { const d = Math.hypot(x - P.rx[n - 1], z - P.rz[n - 1]); if (d < 0.05) return; P.rs.push(P.rs[n - 1] + d); } else P.rs.push(0);
    P.rx.push(x); P.rz.push(z);
  }

  // add a road to the route: from vertex i the way dir runs to its end, each point moved onto the marching line (the
  // road's side to the right of the way of travel)
  _append(P, id, i, dir) {
    const R = this._roads[id], last = dir > 0 ? R.n - 1 : 0;
    for (let j = i; ; j += dir) {
      // the way of travel here: from the vertex before to the one after (in the order we walk them)
      const ja = clamp(j - dir, 0, R.n - 1), jb = clamp(j + dir, 0, R.n - 1);
      const tx = R.x[jb] - R.x[ja], tz = R.z[jb] - R.z[ja], tl = Math.hypot(tx, tz) || 1;
      this._push(P, R.x[j] - tz / tl * R.side, R.z[j] + tx / tl * R.side);
      if (j === last) break;
    }
    P.road = id; P.dir = dir; P.end = last;
  }

  // at the end of the current road: go on along a road that meets it there (rather straight on than back), else turn
  // and march back along the other side
  _extend(P) {
    const R = this._roads[P.road], e = P.end, ex = R.x[e], ez = R.z[e];
    const pv = clamp(e - P.dir, 0, R.n - 1);
    let hx = ex - R.x[pv], hz = ez - R.z[pv]; const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
    const cx = Math.floor(ex / CELL), cz = Math.floor(ez / CELL);
    let best = -1, bj = 0, bd = 0, tot = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const list = this._grid.get(key(cx + a, cz + b)); if (!list) continue;
      for (const code of list) {
        const id = Math.floor(code / 65536), j = code - id * 65536;
        if (id === P.road && Math.abs(j - e) < 4) continue;
        const Q = this._roads[id], qx = Q.x[j] - ex, qz = Q.z[j] - ez;
        if (qx * qx + qz * qz > 6.25) continue;
        for (const dd of [-1, 1]) {
          const jn = clamp(j + dd * 2, 0, Q.n - 1);
          if (jn === j || (dd > 0 ? Q.len[Q.n - 1] - Q.len[j] : Q.len[j]) < 12) continue;
          let ux = Q.x[jn] - Q.x[j], uz = Q.z[jn] - Q.z[j]; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
          const dot = ux * hx + uz * hz; if (dot < -0.4) continue;
          const w = dot + 1.3; tot += w;
          if (Math.random() * tot < w) { best = id; bj = j; bd = dd; }
        }
      }
    }
    if (best >= 0) this._append(P, best, bj, bd);
    else this._append(P, P.road, e, -P.dir);
  }

  _trySpawn(P, cam) {
    const yaw0 = Math.atan2(cam.fx, cam.fz);
    for (let tries = 0; tries < 12; tries++) {
      // mostly ahead and beside the eye
      const a = yaw0 + (Math.random() < 0.75 ? (Math.random() * 2 - 1) * 1.8 : Math.random() * Math.PI * 2);
      const r = SPAWN_MIN + 5 + Math.random() * (SPAWN_MAX - SPAWN_MIN - 10);
      const code = this._nearest(cam.x + Math.sin(a) * r, cam.z + Math.cos(a) * r, 20);
      if (code < 0) continue;
      const id = Math.floor(code / 65536), j = code - id * 65536, R = this._roads[id];
      const vx = R.x[j] - cam.x, vz = R.z[j] - cam.z, d = Math.hypot(vx, vz);
      if (d < SPAWN_MIN || d > SPAWN_MAX) continue;
      if ((vx * cam.fx + vz * cam.fz) / d > 0.64 && d < VIEW_NEAR) continue;   // right in view, and not far: no
      let clash = false;
      for (const Q of this._patrols) if (Q !== P && Q.alive && Math.hypot(Q.knights[0].x - R.x[j], Q.knights[0].z - R.z[j]) < 50) clash = true;
      if (clash) continue;
      if (this._spawn(P, id, j, cam)) return true;
    }
    return false;
  }

  _spawn(P, id, j, cam) {
    const R = this._roads[id], n = this.minK + Math.floor(Math.random() * (this.maxK - this.minK + 1));
    const need = (n - 1) * GAP + 6, lenF = R.len[R.n - 1] - R.len[j], lenB = R.len[j];
    // usually the way that brings them towards the eye
    const jf = Math.min(R.n - 1, j + 2), jb = Math.max(0, j - 2);
    const towards = Math.hypot(R.x[jf] - cam.x, R.z[jf] - cam.z) < Math.hypot(R.x[jb] - cam.x, R.z[jb] - cam.z) ? 1 : -1;
    let dir = Math.random() < 0.65 ? towards : -towards;
    if ((dir > 0 ? lenF : lenB) < need) dir = -dir;
    if ((dir > 0 ? lenF : lenB) < need) return false;
    P.rx.length = 0; P.rz.length = 0; P.rs.length = 0;
    this._append(P, id, j, dir);
    P.n = n; P.s = (n - 1) * GAP + 0.5;
    for (let g = 0; g < 4 && P.rs[P.rs.length - 1] < P.s + 30; g++) this._extend(P);
    Object.assign(P, { alive: true, speed: SPEED, state: 0, timer: 0, armed: true, rearm: 0, phase: Math.random() * Math.PI * 2, turn: 0, dCam: 1e9 });
    P.stepIdx = Math.floor((P.phase - Math.PI / 2) / Math.PI);
    for (let k = 0; k < n; k++) {
      const K = P.knights[k], s = P.s - k * GAP;
      // the leader bears a greatsword; the others a greatsword or a halberd, most halberdiers a shield
      K.kit = k === 0 || Math.random() < 0.3 ? GREAT : HALBERD;
      K.shield = K.kit === HALBERD && Math.random() < 0.65;
      K.scale = 0.96 + Math.random() * 0.08; K.seed = Math.random() * 10;
      this._at(P, s, _pa); this._at(P, s + 1.2, _pb); this._at(P, s - 1.2, _pc);
      K.x = _pa.x; K.z = _pa.z; K.yaw = Math.atan2(_pb.x - _pc.x, _pb.z - _pc.z);
      K.y = this._ground(K.x, K.z, K.yaw);
      K.amp = 1; K.phase = P.phase; K.salute = 0; K.guard = 0; K.headYaw = 0; K.headPitch = 0; K.twist = 0; K.cape = 0.26;
    }
    return true;
  }

  // the road vertex nearest (x, z) within r (< CELL), as id * 65536 + index; -1 if none
  _nearest(x, z, r) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    let best = -1, bd = r * r;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const list = this._grid.get(key(cx + a, cz + b)); if (!list) continue;
      for (const code of list) {
        const id = Math.floor(code / 65536), j = code - id * 65536, R = this._roads[id], dx = R.x[j] - x, dz = R.z[j] - z, d2 = dx * dx + dz * dz;
        if (d2 < bd) { bd = d2; best = code; }
      }
    }
    return best;
  }

  // the roads, once: densified to a point every <= 8 m, indexed by 32 m cells
  _buildIndex() {
    this._roads = []; this._grid = new Map();
    const xs = [], zs = [];
    const add = (x, z) => {
      const n = xs.length;
      if (n) {
        const d = Math.hypot(x - xs[n - 1], z - zs[n - 1]); if (d < 0.01) return;
        const k = Math.ceil(d / 8);
        for (let s = 1; s < k; s++) { xs.push(xs[n - 1] + (x - xs[n - 1]) * s / k); zs.push(zs[n - 1] + (z - zs[n - 1]) * s / k); }
      }
      xs.push(x); zs.push(z);
    };
    for (const r of GEO.roads) {
      if (!r || !r.p || SKIP.has(r.c)) continue;
      xs.length = 0; zs.length = 0;
      const p = r.p;
      if (typeof p[0] === 'number') for (let i = 0; i + 1 < p.length; i += 2) add(p[i], p[i + 1]);
      else for (const q of p) add(q[0], q[1]);
      const n = Math.min(xs.length, 65535);
      if (n < 2) continue;
      const R = { x: Float32Array.from(xs.slice(0, n)), z: Float32Array.from(zs.slice(0, n)), len: new Float32Array(n), n, side: sideOf(r.c, r.w) };
      for (let i = 1; i < n; i++) R.len[i] = R.len[i - 1] + Math.hypot(R.x[i] - R.x[i - 1], R.z[i] - R.z[i - 1]);
      if (R.len[n - 1] < 15) continue;
      const id = this._roads.length; this._roads.push(R);
      for (let i = 0; i < n; i++) {
        const k = key(Math.floor(R.x[i] / CELL), Math.floor(R.z[i] / CELL));
        let l = this._grid.get(k); if (!l) this._grid.set(k, (l = []));
        l.push(id * 65536 + i);
      }
    }
  }

  // ---- sound ----
  _audioCtx() {
    const a = this.audio, ctx = a && a.ctx;
    if (!ctx || !a.master || ctx.state !== 'running') return null;
    if (!this._bufs || this._bufs.ctx !== ctx) this._bufs = makeSounds(ctx);
    return ctx;
  }

  // one sound at (x, z): 1/d beyond 3 m, panned by the eye's right
  _play(buf, x, z, gain, cam) {
    const ctx = this._sound; if (!ctx) return;
    const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz);
    const src = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createStereoPanner();
    src.buffer = buf; src.playbackRate.value = 0.94 + Math.random() * 0.12;
    g.gain.value = gain * Math.min(1, 3 / Math.max(3, d));
    pan.pan.value = d > 0.01 ? clamp((dx * cam.rx + dz * cam.rz) / d, -1, 1) * 0.9 : 0;
    src.connect(g); g.connect(pan); pan.connect(this.audio.master);
    src.onended = () => pan.disconnect();
    src.start();
  }
}
