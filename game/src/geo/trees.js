import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GEO, heightAt, forestCode, inHole, speciesAt, speciesCompanion, treeKept } from './data.js';
import { M, addWind, mossy } from '../materials.js';
import { TEX } from '../textures.js';
import { rng } from '../util.js';
import { spruceDetail } from './firs.js';
import { broadTree } from './broadgen.js';
import { treeOnRoad } from './roadbed.js';
import { SEASON, autumnize } from '../season.js';
import { DITHER, DITHER_GLSL } from '../taa.js';
import { CLOUD_SH } from '../lighting.js';
import { windTree, windShadows, windAuto, windStem } from '../treewind.js';
import { DW, DW_MASK_GLSL, DW_MASK_KEYS } from '../darkworld/state.js';

// (V134) where the trees are not, in the world beyond: inside its castles' walls (castles.js sets the rings: x, z,
// radius^2; main.js the test for the trunks' colliders). In this world they all stand as the map has them.
export const TREE_CLEAR = { uC: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uN: { value: 0 }, test: null };

// ~90 000 trees placed from the map (forests, orchards, riverside willows, yard trees where
// Sentinel-2 shows vegetation). Near: light 3D trees per 200 m chunk; far: impostor billboards
// rendered from the same models. A vertex-shader distance switch avoids drawing both.

const TYPES = [
  { name: 'oak', H: 15, crown: 5.0, trunkR: 0.34, cards: 115, leaf: 'leavesOak', tint: 0xd2dcc0, form: 'oak', bark: 'barkOak', bole: 0.3 },
  { name: 'hornbeam', H: 12, crown: 3.8, trunkR: 0.24, cards: 100, leaf: 'leavesHornbeam', tint: 0xdae2c4, form: 'hornbeam', bark: 'barkHornbeam', bole: 0.3 },
  { name: 'spruce', H: 17, crown: 3.0, conifer: true },
  { name: 'fruit', H: 5.2, crown: 2.4, trunkR: 0.13, cards: 80, leaf: 'leavesDense', tint: 0xd8e0c0 },
  { name: 'walnut', H: 13, crown: 5.4, trunkR: 0.36, cards: 115, leaf: 'leaves', tint: 0xb4c49c, form: 'oak', bole: 0.25 },
  { name: 'willow', H: 11, crown: 4.0, trunkR: 0.3, cards: 100, leaf: 'leavesDense', tint: 0xc8d7a0, droop: true },
  // forest-grown trees of the mapped stands (generated around the player): tall clear boles, high crowns
  { name: 'beech', H: 23, crown: 4.3, trunkR: 0.32, cards: 125, leaf: 'leavesBeech', tint: 0xdfe6c8, bole: 0.5, bark: 'barkBeech', form: 'beech' },
  { name: 'oak (forest)', H: 20, crown: 4.7, trunkR: 0.36, cards: 130, leaf: 'leavesOak', tint: 0xd0dabc, bole: 0.44, bark: 'barkOak', form: 'oak' },
  { name: 'hornbeam (forest)', H: 16, crown: 3.5, trunkR: 0.23, cards: 105, leaf: 'leavesHornbeam', tint: 0xdce4c6, bole: 0.4, bark: 'barkHornbeam', form: 'hornbeam' },
  { name: 'spruce (forest)', H: 26, crown: 3.3, conifer: true, low: 7 },
  { name: 'black pine', H: 19, crown: 3.4, pine: true },
  { name: 'shrub', H: 2.6, crown: 1.5, trunkR: 0.022, cards: 48, leaf: 'leavesHornbeam', tint: 0xe2ead0, bole: 0.1, noImpostor: true, form: 'shrub', bark: 'barkHazel', cardScale: 0.85 },
  // stand edges: trees in the light keep their branches down to the ground (a wall of leaves, not a row of poles)
  { name: 'edge broadleaf', H: 13, crown: 4.4, trunkR: 0.26, cards: 140, leaf: 'leavesBeech', tint: 0xdce4c4, bole: 0.13, bark: 'barkBeech', form: 'edge' },
  // Strada Gării (photos 46-48): Lombardy poplars (narrow columns), a black poplar (tall oval), young planted pines
  { name: 'lombardy poplar', H: 26, crown: 2.5, trunkR: 0.34, cards: 180, leaf: 'leaves', tint: 0xb2c294, bole: 0.14 },
  { name: 'poplar', H: 25, crown: 4.2, trunkR: 0.42, cards: 170, leaf: 'leaves', tint: 0xb6c698, bole: 0.2 },
  { name: 'young pine', H: 8.5, crown: 2.3, conifer: true, low: 1.9 },
  // the wood of the user's clip IMG_0725 in mid-October (geo/urcus.js): broadleaves gone yellow, a birch
  { name: 'autumn broadleaf', H: 16, crown: 4.6, trunkR: 0.3, cards: 150, leaf: 'leavesAutumn', tint: 0xffffff, bole: 0.28 },
  { name: 'autumn birch', H: 15, crown: 3.1, trunkR: 0.19, cards: 115, leaf: 'leavesAutumn', tint: 0xfff4dc, bole: 0.36, bark: 'barkBirch' },
  // and the wood there (forest-grown, as the stands' beech and hornbeam): beech turning orange and yellow, hornbeam yellow
  { name: 'autumn beech (forest)', H: 22, crown: 4.3, trunkR: 0.3, cards: 125, leaf: 'leavesAutumn', tint: 0xffe2c0, bole: 0.48, bark: 'barkBeech' },
  { name: 'autumn hornbeam (forest)', H: 16, crown: 3.5, trunkR: 0.22, cards: 105, leaf: 'leavesAutumn', tint: 0xf4f6d6, bole: 0.4 },
  // black locust (Robinia, planted on the eroded slopes and by the villages): airy crown of pinnate light leaves, dark
  // bark; at the stand edges (as along DN1 at Cornu, KartaView July 2016) leafy down to a few metres
  { name: 'black locust (forest)', H: 18, crown: 3.7, trunkR: 0.24, cards: 105, leaf: 'leavesPinnate', tint: 0xd6e2a6, bole: 0.42, bark: 'barkRobinia', form: 'robinia' },
  { name: 'edge black locust', H: 14, crown: 4.0, trunkR: 0.22, cards: 125, leaf: 'leavesPinnate', tint: 0xd6e2a6, bole: 0.18, bark: 'barkRobinia', form: 'robinia' },
  // natural regeneration in the spruce and fir stands: young spruces branched down to the ground (understory only)
  { name: 'young spruce', H: 4.6, crown: 1.6, conifer: true, low: 0.15, noImpostor: true },
  // the stand edges of the oak and hornbeam stands (the beech ones keep 'edge broadleaf')
  { name: 'edge oak', H: 13, crown: 4.8, trunkR: 0.3, cards: 140, leaf: 'leavesOak', tint: 0xd0dabc, bole: 0.15, bark: 'barkOak', form: 'edge' },
  { name: 'edge hornbeam', H: 11, crown: 3.9, trunkR: 0.22, cards: 125, leaf: 'leavesHornbeam', tint: 0xdce4c6, bole: 0.12, bark: 'barkHornbeam', form: 'edge' },
];
// the variants grown of each skeleton type (broadgen.js): a tree picks one from its own hash
export const NVAR = 3;
// the detailed model of each spruce-like type for the near ones (firs.js)
const FIR_SPEC = TYPES.map((t, i) => t.conifer && !t.pine ? { key: 'ty' + i, H: t.H, crown: t.crown, low: t.low ?? 1.3, seed: 50 + i, stubs: (t.low ?? 1.3) > 3 } : null);
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
// a near conifer's record for firs.js: its card model instances (refs) are hidden while it is drawn in detail
function firRecord(t, spec) {
  t.spec = spec; t.refs = [];
  t.hide = (on) => {
    t.pooled = on;
    const m = on ? ZERO : new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot), new THREE.Vector3(t.s, t.s, t.s));
    for (const [im, j] of t.refs) { im.setMatrixAt(j, m); im.instanceMatrix.needsUpdate = true; }
  };
  return t;
}
export const TREE_T = { oak: 0, hornbeam: 1, spruceLow: 2, beech: 6, oakF: 7, hornbeamF: 8, spruceF: 9, pine: 10, shrubTall: 11, edge: 12, autumn: 16, autumnBirch: 17, autumnBeechF: 18, autumnHornbeamF: 19, robinia: 20, robiniaEdge: 21, youngSpruce: 22, edgeOak: 23, edgeHorn: 24 };
const T_BEECH = 6, T_OAK = 7, T_HORN = 8, T_SPRUCE = 9, T_PINE = 10, T_SHRUB = 11, T_EDGE = 12, T_SPRUCE_LOW = 2, T_ROBINIA = 20, T_ROBINIA_EDGE = 21, T_YOUNG = 22, T_EDGE_OAK = 23, T_EDGE_HORN = 24;
// genus groups of species.json (data.js) -> forest tree type: Fagus, Quercus, Carpinus, Abies, Picea, Pinus, Populus,
// Robinia, Salix, Tilia, other deciduous (maples, ash, cherry ...), other evergreen
const GENUS_T = [0, T_BEECH, T_OAK, T_HORN, T_SPRUCE, T_SPRUCE, T_PINE, 14, T_ROBINIA, 5, T_HORN, T_HORN, T_SPRUCE];
const GENUS_CONIFER = [0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1];
// understory under each genus: beech casts the deepest shade (a bare floor), oak and black locust stands are full of
// hazel, hawthorn and dogwood
const GENUS_SHRUB = [1, 0.45, 1, 0.65, 0.5, 0.5, 0.6, 0.9, 1, 0.9, 0.7, 0.8, 0.5];

// (the bark texture keeps its scale, as on the broadleaves' stems (broadgen.js): a tile 0.55 m round, 1.2 m up)
// (hs: rings up it - a stem that bends in the wind needs them)
function cyl(p0, p1, r0, r1, seg, hs = 1) {
  const d = new THREE.Vector3().subVectors(p1, p0), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, hs, true), uv = g.attributes.uv, rep = Math.max(1, Math.round(2 * Math.PI * r0 / 0.55));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep, uv.getY(i) * L / 1.2);
  g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(p0.x, p0.y, p0.z);
  return g.toNonIndexed();
}
const clean = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; };

function broadModel(t, seed) {
  const r = rng(seed);
  const wood = [], cards = [];
  const bole = t.bole ?? 0.4, vr = t.H * 0.34 * (1 - bole) / 0.6;          // crown base and vertical radius
  const top = new THREE.Vector3(0, t.H * bole, 0);
  wood.push(cyl(new THREE.Vector3(0, -0.3, 0), top, t.trunkR, t.trunkR * 0.7, 6, 4));
  const ends = [];
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + r() * 0.6;
    const e = top.clone().add(new THREE.Vector3(Math.cos(a) * t.crown * 0.55, vr * 0.74, Math.sin(a) * t.crown * 0.55));
    wood.push(cyl(top, e, t.trunkR * 0.55, t.trunkR * 0.2, 5));
    ends.push(e);
  }
  const c = new THREE.Vector3(0, t.H * bole + vr * 0.65, 0);
  for (let i = 0; i < t.cards; i++) {
    const u = r() * 2 - 1, th = r() * Math.PI * 2, rr = Math.pow(r(), 0.45);
    const p = c.clone().add(new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(th) * t.crown * rr, u * vr * rr, Math.sqrt(1 - u * u) * Math.sin(th) * t.crown * rr));
    if (t.droop) p.y -= (1 - rr) * 0.5 + Math.max(0, rr - 0.6) * 1.2;
    const s = t.crown * 0.7 * (0.75 + r() * 0.5);
    const g = new THREE.PlaneGeometry(s, s * (t.droop ? 1.4 : 1));
    const out = p.clone().sub(c).setY(0).normalize();
    g.rotateX(-Math.PI / 2 + (r() - 0.5) * 1.5 + (t.droop ? 1.0 : 0));
    g.rotateY(Math.atan2(out.x, out.z) + (r() - 0.5) * 1.2);
    g.translate(p.x, p.y, p.z);
    // normals pointing out of the crown: soft, volumetric lighting
    const nrm = g.attributes.normal, pos = g.attributes.position;
    for (let k = 0; k < nrm.count; k++) {
      const v = new THREE.Vector3(pos.getX(k), pos.getY(k), pos.getZ(k)).sub(c).normalize();
      v.y = v.y * 0.7 + 0.4; v.normalize();
      nrm.setXYZ(k, v.x, v.y, v.z);
    }
    cards.push(clean(g));
  }
  // dark, slightly lumpy inner volume so the crown reads as a solid mass from a distance
  const parts = [[mergeGeometries(wood.map(clean)), t.bark ?? 'bark'], [mergeGeometries(cards), 'leaf']];
  if (t.crown > 3) {
    const core = new THREE.IcosahedronGeometry(1, 1);
    const cp = core.attributes.position, cn = core.attributes.normal;
    for (let k = 0; k < cp.count; k++) {
      const x = cp.getX(k), y = cp.getY(k), z = cp.getZ(k);
      const f = 0.85 + 0.2 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 + y * 1.3);
      cp.setXYZ(k, x * t.crown * 0.5 * f, y * vr * 0.65 * f + c.y, z * t.crown * 0.5 * f);
      const v = new THREE.Vector3(x, y * 0.7 + 0.35, z).normalize();
      cn.setXYZ(k, v.x, v.y, v.z);                       // smooth, sky-facing normals
    }
    parts.splice(1, 0, [clean(core), 'crown']);
  }
  return parts;
}

function spruceModel(t, seed) {
  const r = rng(seed);
  const cards = [];
  const low = t.low ?? 1.3;                         // forest spruces shed their lower whorls
  const core = new THREE.ConeGeometry(t.crown * 0.42, t.H - low - 0.3, 8, 4);
  core.translate(0, low + 0.3 + (t.H - low - 0.3) / 2, 0);
  for (let y = low; y < t.H - 0.4; y += 0.85) {
    const k = (y - low + 0.1) / (t.H - low + 0.1), R = t.crown * Math.pow(1 - k, 0.9) + 0.35;
    const nW = 7 + Math.round(3 * (1 - k));
    for (let i = 0; i < nW; i++) {
      const a = i / nW * Math.PI * 2 + r() * 0.8;
      const g = new THREE.PlaneGeometry(R * 1.05, R * 1.25);
      g.translate(0, R * 0.55, 0);
      g.rotateX(-(Math.PI / 2 + 0.35));
      g.rotateY(a);
      g.translate(0, y, 0);
      cards.push(clean(g));
    }
  }
  const trunk = cyl(new THREE.Vector3(0, -0.3, 0), new THREE.Vector3(0, t.H * 0.9, 0), 0.3, 0.05, 9, 8);
  return [[clean(trunk), 'barkSpruce'], [clean(core.toNonIndexed()), 'core'], [mergeGeometries(cards), 'fir']];
}

// Black pine (Pinus nigra), planted on the eroded hills around Câmpina (photos 17, 23): long straight
// bole, flat-topped crown of dark needle clumps in the top third.
function pineModel(t, seed) {
  const r = rng(seed);
  const wood = [], cards = [];
  const base = t.H * 0.6;
  wood.push(cyl(new THREE.Vector3(0, -0.3, 0), new THREE.Vector3(0, t.H * 0.96, 0), 0.27, 0.07, 9, 8));
  const clumps = [];
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + r() * 0.8, k = r();
    const y = base + 0.8 + k * (t.H - base - 1.6);
    const rad = t.crown * (0.3 + 0.7 * r()) * (1 - 0.45 * k);
    const p = new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad);
    clumps.push(p);
    wood.push(cyl(new THREE.Vector3(0, y - 0.9, 0), p, 0.07, 0.03, 4));
    for (let q = 0; q < 9; q++) {
      const s = 1.1 + r() * 0.7;
      const g = new THREE.PlaneGeometry(s * 1.3, s);
      g.rotateX(-Math.PI / 2 + (r() - 0.5) * 1.9);         // (tilted every way: a clump reads full from the side too)
      g.rotateY(r() * Math.PI * 2);
      g.translate(p.x + (r() - 0.5) * 0.8, p.y + (r() - 0.3) * 0.5, p.z + (r() - 0.5) * 0.8);
      const nrm = g.attributes.normal, pos = g.attributes.position;
      for (let m = 0; m < nrm.count; m++) {
        const v = new THREE.Vector3(pos.getX(m), (pos.getY(m) - (base + t.H) / 2) * 0.6 + 0.8, pos.getZ(m)).normalize();
        nrm.setXYZ(m, v.x, v.y, v.z);
      }
      cards.push(clean(g));
    }
  }
  const core = new THREE.SphereGeometry(1, 8, 5);
  const cp = core.attributes.position;
  for (let k = 0; k < cp.count; k++) cp.setXYZ(k, cp.getX(k) * t.crown * 0.62, cp.getY(k) * (t.H - base) * 0.3 + base + (t.H - base) * 0.55, cp.getZ(k) * t.crown * 0.62);
  // (the dark inner volume fills the crown of the far impostors only: near, a solid ball in the needle clumps would show,
  // and under snow it would read as a white-capped lollipop)
  return [[mergeGeometries(wood.map(clean)), 'barkPine'], [clean(core), 'pineCore'], [mergeGeometries(cards), 'pine']];
}

// ---- distance switch in the vertex shader (per instance) ----
// near side: hidden beyond `near`; far side: hidden inside `near` and (dithered per tree) beyond `far`
// (with the temporal anti-aliasing on, the switch is a dissolve over LOD_BAND m either side: both are drawn there, each
// pixel showing one or the other by a threshold that changes every frame - taa.js DITHER - which the anti-aliasing turns
// into a cross-fade; off, it is a hard switch)
const LOD_BAND = 5;
function withSwitch(material, near, farSide, key, far = 0) {
  const m = material.clone();
  const prev = material.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.uSwitch = { value: near };
    sh.uniforms.uFar = { value: far };
    Object.assign(sh.uniforms, DITHER);
    sh.uniforms.uCcC = TREE_CLEAR.uC; sh.uniforms.uCcN = TREE_CLEAR.uN;
    for (const k of DW_MASK_KEYS) sh.uniforms[k] = DW.uniforms[k];
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vLodT = ${farSide ? '1.0' : '0.0'};
  vCcIn = 0.0; vCcO = vec2(0.0);
#ifdef USE_INSTANCING
  { vec3 ip = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vCcO = ip.xz;
    for (int i = 0; i < 12; i++) { if (i >= uCcN) break; vec2 cd = ip.xz - uCcC[i].xy; if (dot(cd, cd) < uCcC[i].z) vCcIn = 1.0; }
    float dd = distance(ip.xz, cameraPosition.xz), band = uDitherOn > 0.5 ? ${LOD_BAND.toFixed(1)} : 0.0;
    float hh = fract(sin(dot(floor(ip.xz), vec2(12.9898, 78.233))) * 43758.5453);
    vLodT = band > 0.0 ? smoothstep(uSwitch - band, uSwitch + band, dd) : ${farSide ? '1.0' : '0.0'};
    if (${farSide ? 'dd < uSwitch - band || (uFar > 0.0 && dd > uFar * (0.78 + 0.22 * hh))' : 'dd > uSwitch + band'}) transformed *= 0.0; }
#endif`).replace('#include <common>', '#include <common>\nuniform float uSwitch, uFar, uDitherOn;\nvarying float vLodT;\nuniform vec4 uCcC[12];\nuniform int uCcN;\nvarying float vCcIn;\nvarying vec2 vCcO;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDitherOn, uDitherFrame;\nvarying float vLodT;\nvarying float vCcIn;\nvarying vec2 vCcO;\n' + DITHER_GLSL + DW_MASK_GLSL)
      // (V135) in the dream world the crowns blossom: each tree (by where it stands) cherry pink, apple white, gold or
      // wisteria lilac, the leaves' own light and shade kept through it
      .replace('#include <color_fragment>', material.userData.bark ? '#include <color_fragment>' : `#include <color_fragment>
  {
    vec3 bD = transpose(mat3(viewMatrix)) * (-vViewPosition); float bL = length(bD);
    float bv = dwDream(cameraPosition, bD / max(bL, 1e-4), bL);
    if (bv > 0.0) {
      float bh = fract(sin(dot(floor(vCcO), vec2(12.9898, 78.233))) * 43758.5453);
      vec3 bc = bh < 0.4 ? vec3(1.0, 0.7, 0.84) : bh < 0.7 ? vec3(1.0, 0.96, 0.92) : bh < 0.9 ? vec3(1.0, 0.84, 0.42) : vec3(0.82, 0.7, 1.0);
      float bl = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
      diffuseColor.rgb = mix(diffuseColor.rgb, bc * clamp(0.24 + 1.6 * bl, 0.22, 0.78), bv * 0.92);
    }
  }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  if (uDitherOn > 0.5 && ${farSide ? 'ditherIGN() >= vLodT' : 'ditherIGN() < vLodT'}) discard;
  if (vCcIn > 0.5) { vec3 ccD = transpose(mat3(viewMatrix)) * (-vViewPosition); float ccL = length(ccD); if (dwDark(cameraPosition, ccD / max(ccL, 1e-4), ccL) > 0.5) discard; }`);
  };
  m.customProgramCacheKey = () => key + (material.userData.bark ? '|b' : '|l') + (material.customProgramCacheKey ? material.customProgramCacheKey() : '');
  return m;
}

function bakeImpostor(renderer, parts, t) {
  const size = 256;
  const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
  const sc = new THREE.Scene();
  for (const [g, mat] of parts) sc.add(new THREE.Mesh(g, mat));
  sc.add(new THREE.HemisphereLight(0xe8eef4, 0x4a4a3a, 1.6));
  const dl = new THREE.DirectionalLight(0xfff4e0, 1.8); dl.position.set(0.5, 1, 0.8); sc.add(dl);
  const S = Math.max(2 * (t.crown * 1.15 + 0.4), t.H * 1.04 + 0.3);
  const cam = new THREE.OrthographicCamera(-S / 2, S / 2, S - 0.3, -0.3, 0.1, 100);
  cam.position.set(0, 0, 40); cam.lookAt(0, 0, 0);
  cam.updateProjectionMatrix();
  const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x3d4a30, 0);
  renderer.clear();
  const aut = SEASON.uAutumn.value; SEASON.uAutumn.value = 0;        // (baked green: the billboards turn as the crowns do)
  const cw = CLOUD_SH.w; CLOUD_SH.w = 0;                               // (and in full sun: no clouds' shade baked in, lighting.js)
  renderer.render(sc, cam);
  SEASON.uAutumn.value = aut; CLOUD_SH.w = cw;
  renderer.setRenderTarget(prevT);
  renderer.setClearColor(prevC, prevA);
  rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
  return { tex: rt.texture, halfW: S / 2, H: S, y0: -0.3 };
}

export function buildTrees(scene, world, renderer, quality) {
  const T = GEO.trees;
  const density = quality.label === 'Scăzută' ? 0.35 : quality.label === 'Medie' ? 0.65 : 1;
  const nearR = { 'Scăzută': 110, 'Medie': 150, 'Înaltă': 200 }[quality.label] ?? 260;
  const mats = {
    bark: M.bark, core: M.firCore, fir: M.fir, pine: M.pine, pineCore: M.firCore.clone(),
    crown: new THREE.MeshStandardMaterial({ color: 0x3a4b2c, roughness: 1 }),
    barkBeech: M.barkBeech, barkHornbeam: M.barkHornbeam, barkOak: M.barkOak, barkRobinia: M.barkRobinia, barkBirch: M.barkBirch,
    barkSpruce: M.barkSpruce, barkPine: M.barkPine,
    barkHazel: M.barkHornbeam.clone(),
  };
  mats.barkHazel.color = new THREE.Color(0x8f8170);              // the understory's hazel: smooth grey-brown stems
  mossy(mats.barkHazel, 0.6);                                     // (a clone keeps no shader hooks: its moss again)
  for (const k of ['bark', 'barkBeech', 'barkHornbeam', 'barkOak', 'barkRobinia', 'barkBirch', 'barkHazel', 'barkSpruce', 'barkPine']) if (mats[k]) mats[k].userData.bark = true;
  mats.crown.userData.core = mats.pineCore.userData.core = true;
  // every skeleton type (broadgen.js) in NVAR variants; the billboards far away are baked from the first
  // (the wind's facts on every part, treewind.js: the skeleton trees bring their own; the others from the shape -
  // the conifers' needles flutter less than leaves)
  const partsOf = (t, i, v, lite) => {
    if (t.form) { const g = broadTree(t, t.form, 50 + i + 101 * v, lite ? -1 : 0); return [[g.wood, t.bark ?? 'bark'], [g.core, 'crown'], [g.leaves, 'leaf']]; }
    const ps = t.pine ? pineModel(t, 50 + i) : t.conifer ? spruceModel(t, 50 + i) : broadModel(t, 50 + i);
    for (const [g, k] of ps) windAuto(g, t.H, t.crown, k === 'leaf' || k === 'fir' || k === 'pine', k === 'leaf' ? 1 : 0.3);
    return ps;
  };
  // (lite: the same tree with fewer limbs drawn, for the forest's sub-tiles from ~75 m on)
  const variants = TYPES.map((t, i) => {
    const leaf = M[t.leaf] ?? M.leaves, mat = (ps) => ps.map(([g, k]) => [g, k === 'leaf' ? leaf : mats[k]]);
    return Array.from({ length: t.form ? NVAR : 1 }, (_, v) => { const parts = mat(partsOf(t, i, v)); return { t, parts, lite: t.form ? mat(partsOf(t, i, v, true)) : parts }; });
  });
  const models = variants.map(([m0]) => ({ ...m0, imp: m0.t.noImpostor ? null : bakeImpostor(renderer, m0.parts, m0.t) }));
  const varOf = (ty, x, z) => variants[ty].length > 1 ? Math.floor(Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) * 977) % variants[ty].length : 0;
  // compact per-tree arrays + chunk lists (near: 300 m, far impostors: 1500 m)
  const n = T.n, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), R = new Float32Array(n), S = new Float32Array(n), V = new Float32Array(n), TY = new Uint8Array(n);
  const CH = 300, FCH = 1500, near = new Map(), far = new Map(), cell = new Map(), CELL = 16;
  const r = rng(99);
  let count = 0;
  for (let i = 0; i < n; i++) {
    const kept = T.keep?.[i] || treeKept(T.x[i], T.z[i]);
    if (density < 1 && !kept && r() > density) continue;                     // (kept: trees a place needs at every quality)
    if (T.s[i] > 0 && !kept && treeOnRoad(T.x[i], T.z[i])) T.s[i] = 0;               // (none on a road: roadbed.js; a place's own kept)
    if (T.s[i] <= 0 || inHole(T.x[i], T.z[i])) { r(); r(); r(); continue; }      // (scale 0: a tree a place has removed)
    const k = count++;
    X[k] = T.x[i]; Z[k] = T.z[i]; Y[k] = heightAt(X[k], Z[k]) - 0.05;
    TY[k] = Math.min(T_ROBINIA_EDGE, T.t[i]); R[k] = r() * Math.PI * 2; S[k] = T.s[i] * (0.9 + r() * 0.2); V[k] = 0.85 + r() * 0.3;
    const push = (map, key, cx, cz) => { let c = map.get(key); if (!c) { c = { cx, cz, idx: [] }; map.set(key, c); } c.idx.push(k); };
    const ci = Math.floor(X[k] / CH), cj = Math.floor(Z[k] / CH);
    push(near, ci + ',' + cj, (ci + 0.5) * CH, (cj + 0.5) * CH);
    const fi = Math.floor(X[k] / FCH), fj = Math.floor(Z[k] / FCH);
    push(far, fi + ',' + fj, 0, 0);
    const key = Math.floor(X[k] / CELL) + ',' + Math.floor(Z[k] / CELL);
    let l = cell.get(key); if (!l) { l = []; cell.set(key, l); } l.push(k);
  }
  // trunk colliders on demand (a static box per tree would cost ~300k objects)
  const pool = [];
  world.addProvider((qx, qz, qr, out) => {
    let used = 0;
    for (let i = Math.floor((qx - qr) / CELL); i <= Math.floor((qx + qr) / CELL); i++) for (let j = Math.floor((qz - qr) / CELL); j <= Math.floor((qz + qr) / CELL); j++) {
      const l = cell.get(i + ',' + j); if (!l) continue;
      for (const k of l) {
        if (Math.abs(X[k] - qx) > qr + 1 || Math.abs(Z[k] - qz) > qr + 1) continue;
        if (TREE_CLEAR.test && TREE_CLEAR.test(X[k], Z[k])) continue;          // (V134: none inside a castle beyond)
        const tr = (TYPES[TY[k]].trunkR ?? 0.3) * S[k] + 0.05;
        let b = pool[used];
        if (!b) { b = new world.Box(0, 0, 1, 1, 0, 0, 1, 'tree'); pool.push(b); }
        b.x = X[k]; b.z = Z[k]; b.hw = b.hd = tr; b.rot = 0; b.y0 = Y[k] - 1; b.y1 = Y[k] + 8; b.update();
        out.push(b); used++;
      }
    }
  });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const setInst = (im, k, j, tint, leafy) => {
    im.setMatrixAt(j, m4.compose(p.set(X[k], Y[k], Z[k]), q.setFromAxisAngle(up, R[k]), sv.setScalar(S[k])));
    im.setColorAt(j, leafy ? c.setHex(tint).multiplyScalar(V[k]) : c.setScalar(0.8 + 0.2 * V[k]));
  };
  // near 3D models: built lazily the first time a chunk comes close
  const nearMats = new Map();
  const nearMat = (mat) => { if (!nearMats.has(mat)) nearMats.set(mat, windTree(withSwitch(mat, nearR, false, 'near'))); return nearMats.get(mat); };
  const buildNear = (ch) => {
    const grp = new THREE.Group();
    ch.firs = [];
    const byType = new Map();
    for (const k of ch.idx) { const key = TY[k] * 8 + varOf(TY[k], X[k], Z[k]); if (!byType.has(key)) byType.set(key, []); byType.get(key).push(k); }
    byType.forEach((list, key) => {
      const ty = key >> 3, va = key & 7;
      const recs = FIR_SPEC[ty] ? list.map(k => firRecord({ x: X[k], y: Y[k], z: Z[k], s: S[k], rot: R[k], v: V[k] }, FIR_SPEC[ty])) : null;
      for (const [g, mat] of variants[ty][va].parts) {
        if (mat.userData.core) continue;                 // the dark inner volume is only for the impostors
        const leafy = !mat.userData.bark;
        const im = new THREE.InstancedMesh(g, nearMat(mat), list.length);
        list.forEach((k, j) => setInst(im, k, j, TYPES[ty].tint ?? 0xffffff, leafy));
        im.castShadow = true; im.receiveShadow = true;
        windShadows(im);                                 // (the shadows sway with the tree)
        im.userData.noAO = true;
        im.computeBoundingSphere();
        grp.add(im);
        if (recs) recs.forEach((t, j) => t.refs.push([im, j]));
      }
      if (recs) ch.firs.push(...recs);
    });
    grp.userData.ueSkip = 'trees';
    scene.add(grp);
    return grp;
  };
  // far impostors: 3 crossed quads per tree, one InstancedMesh per 1.5 km chunk and type (frustum culled)
  const impGeo = models.map(({ imp, t }) => {
    if (!imp) return null;
    const quads = [];
    for (const a of [0, Math.PI / 3, 2 * Math.PI / 3]) {
      const g = new THREE.PlaneGeometry(imp.halfW * 2, imp.H);
      g.translate(0, imp.H / 2 + imp.y0, 0);
      g.rotateY(a);
      const nn = g.attributes.normal; for (let k = 0; k < nn.count; k++) nn.setXYZ(k, 0, 1, 0);
      quads.push(g);
    }
    return windStem(mergeGeometries(quads), t.H);              // (far off a tree still bends in a strong wind: its stem only)
  });
  const farList = [];
  const farCull = { 'Scăzută': 3200, 'Medie': 4300, 'Înaltă': 5500 }[quality.label] ?? 6500;   // impostor chunks fade into the ground colour
  const impMat = models.map(({ t, imp }) => imp && windTree(withSwitch(autumnize(new THREE.MeshStandardMaterial({ map: imp.tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, color: 0xffffff }), t.leaf), nearR, true, 'far')));
  for (const ch of far.values()) {
    const byType = TYPES.map(() => []);
    for (const k of ch.idx) byType[TY[k]].push(k);
    byType.forEach((list, ty) => {
      if (!list.length || !impGeo[ty]) return;                   // (shrubs have no impostor: none far away)
      const im = new THREE.InstancedMesh(impGeo[ty], impMat[ty], list.length);
      list.forEach((k, j) => {
        im.setMatrixAt(j, m4.compose(p.set(X[k], Y[k], Z[k]), q.setFromAxisAngle(up, R[k]), sv.setScalar(S[k])));
        im.setColorAt(j, c.setScalar(V[k]));
      });
      im.computeBoundingSphere();
      im.castShadow = false; im.receiveShadow = true;
      im.userData.noAO = true;
      im.userData.ueSkip = 'trees';
      scene.add(im);
      farList.push({ im, c: im.boundingSphere.center, r: im.boundingSphere.radius });
    });
  }
  const nearList = [...near.values()];
  const forest = buildForest(scene, world, quality, { models, variants, varOf, impGeo, withSwitch, setInst });
  // the far billboards keep only part of a snow cover (rain.js), the near crowns' cards their default share
  for (const m of [...impMat, ...(forest.impMat || [])]) if (m) m.userData.snow = 0.35;
  // winter (the snow modes): the broadleaves stand bare. Their leaf cards draw twigs (main.js swaps the maps of every
  // leaf material); their far billboards are baked again once, from the same models with twigs and no inner crown
  // volume. Spruces and pines keep their needles; the spruces' billboards are baked from their detailed model with
  // the snow lying on every branch (firs.js).
  let winterImp = null;
  const setWinter = (on) => {
    if (on && !winterImp) {
      const twig = new THREE.MeshStandardMaterial({ map: TEX.twigs, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.92, color: 0xc2b8ab });
      const needle = new THREE.MeshStandardMaterial({ map: TEX.spruceAtlas, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.74, color: 0xe2f0d6 });
      const snow = new THREE.MeshStandardMaterial({ roughness: 0.85, color: new THREE.Color().setRGB(0.87, 0.9, 0.94) });
      winterImp = models.map(({ t, parts, imp }, ty) => {
        if (!imp || t.pine) return null;
        if (t.conifer) { const d = spruceDetail(FIR_SPEC[ty]); return bakeImpostor(renderer, [[d.wood, M.barkSpruce], [d.needle, needle], [d.snow, snow], ...parts.filter(([, m]) => m.userData.core)], t); }
        return bakeImpostor(renderer, parts.filter(([, m]) => !m.userData.core).map(([g, m]) => [g, m.userData.bark ? m : twig]), t);
      });
    }
    models.forEach((mo, ty) => {
      const w = winterImp?.[ty];
      if (!w) return;
      for (const m of [impMat[ty], forest.impMat?.[ty]]) if (m) m.map = on ? w.tex : mo.imp.tex;
    });
  };
  // the conifers near (x, z) for the detailed pool (firs.js): mapped ones and the forest's
  const firSource = (x, z, Rr, out) => {
    for (const ch of nearList) {
      if (!ch.firs || !ch.grp?.visible || Math.abs(ch.cx - x) > CH / 2 + Rr || Math.abs(ch.cz - z) > CH / 2 + Rr) continue;
      for (const t of ch.firs) if (Math.abs(t.x - x) < Rr && Math.abs(t.z - z) < Rr) out.push(t);
    }
    forest.firSource?.(x, z, Rr, out);
  };
  return {
    count,
    forest,
    setWinter,
    firSource,
    // everything the Unreal export needs (tools/export-unreal.mjs): the models and every mapped tree as placed here
    exportData: { TYPES, models, count, X, Y, Z, R, S, V, TY },
    update(camPos) {
      forest.update(camPos);
      for (const f of farList) f.im.visible = Math.hypot(f.c.x - camPos.x, f.c.z - camPos.z) - f.r < farCull;
      const reach = nearR + CH * 0.75;
      for (const ch of nearList) {
        const inside = Math.hypot(ch.cx - camPos.x, ch.cz - camPos.z) < reach;
        if (inside && !ch.grp) ch.grp = buildNear(ch);
        if (ch.grp) ch.grp.visible = inside;
      }
    },
  };
}

// ------------------------------------------------------------------ procedural forest
// The mapped stands (geo/build_geo.py -> forest.json, 5 m cells: broadleaved / mixed / needleleaved) are filled
// with trees generated around the player from a hash of their 5.2 m cell, so every forest is dense and the
// same each time: 3D trees and understory near, impostors to ~1 km, the canopy shell (canopy.js) beyond.
export const FOREST_Q = { 'Scăzută': { imp: 520, near: 75, shrub: 0 }, 'Medie': { imp: 820, near: 105, shrub: 45 }, 'Înaltă': { imp: 1100, near: 140, shrub: 70 } };

function hash3(i, j, s) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function valueNoise2(x, z, cell, s) {
  const fx = x / cell, fz = z / cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const a = hash3(i, j, s), b = hash3(i + 1, j, s), c = hash3(i, j + 1, s), d = hash3(i + 1, j + 1, s);
  return (a * (1 - su) + b * su) * (1 - sv) + (c * (1 - su) + d * su) * sv;
}

const SP = 5.2, GT = 280, ST = 70, SSP = 7.5;
// places that set their own stand composition (urcus.js: the wood around the clip IMG_0725):
// fn(x, z, type, edge, code, h1, h2) -> type (< 0: no tree there), with h1 and h2 two hashes of the tree's cell
const MIX = [];
export function addForestMix(fn) { MIX.push(fn); }
// spots kept free of trees, bushes and deadwood: a car parked on the verge (main.js: the Maybach)
const CLEARINGS = [];
export function keepClear(x, z, r) { CLEARINGS.push([x, z, r * r]); }
// and areas kept free the same way: test(x, z) within the box [x0, x1] x [z0, z1] (sonda.js: the forest road's gravel,
// where the understory and the stand's edge bushes would otherwise grow on the road)
const CLEAR_AREAS = [];
export function keepClearArea(x0, z0, x1, z1, test) { CLEAR_AREAS.push([x0, z0, x1, z1, test]); }
// and the roads (roadbed.js: a trunk or a bush on the asphalt)
export const cleared = (x, z) => (CLEARINGS.length > 0 && CLEARINGS.some(([cx, cz, r2]) => (x - cx) * (x - cx) + (z - cz) * (z - cz) < r2)) ||
  (CLEAR_AREAS.length > 0 && CLEAR_AREAS.some(([x0, z0, x1, z1, test]) => x >= x0 && x <= x1 && z >= z0 && z <= z1 && test(x, z))) ||
  treeOnRoad(x, z);
// every forest tree in [x0, x1) x [z0, z1): cb(x, z, type, scale, rotation, brightness)
// (V118) the trees the storm has broken (windthrow.js): left out of the forest from then on - its stump and its top are
// drawn on their own
const BROKEN = new Set();
export const treeKey = (x, z) => Math.round(x * 4) * 100003 + Math.round(z * 4);
function eachForestTree(x0, z0, x1, z1, cb) {
  for (let j = Math.floor(z0 / SP); j <= Math.floor(z1 / SP); j++) for (let i = Math.floor(x0 / SP); i <= Math.floor(x1 / SP); i++) {
    if (hash3(i, j, 1) > 0.93) continue;
    const x = (i + 0.5 + (hash3(i, j, 2) - 0.5) * 0.9) * SP, z = (j + 0.5 + (hash3(i, j, 3) - 0.5) * 0.9) * SP;
    if (x < x0 || x >= x1 || z < z0 || z >= z1 || cleared(x, z)) continue;
    const code = forestCode(x, z);
    if (!code) continue;
    if (BROKEN.size && BROKEN.has(treeKey(x, z))) continue;                 // (V118: broken in a storm - windthrow.js)
    // (V118: which way the open ground lies from an edge tree, for the wind that comes at it from there)
    const ePx = !forestCode(x + 8, z), eMx = !forestCode(x - 8, z), ePz = !forestCode(x, z + 8), eMz = !forestCode(x, z - 8);
    const edge = ePx || eMx || ePz || eMz;
    const sp = speciesAt(x, z), g = sp & 15;
    let ty;
    if (g && g < 13) {
      // the mapped genus (Romanian genus map 2025): it leads with >= 80 % of the trees in a pure stand, 50-80 % in a
      // dominant one (taken as 88 / 62 %); the others are its companions. Open stands are thinned to their cover density.
      if (hash3(i, j, 14) > Math.min(1, Math.max(0.3, (sp >> 5) / 7 * 100 / 80))) continue;
      const gg = hash3(i, j, 4) < (sp & 16 ? 0.88 : 0.62) ? g : speciesCompanion(x, z, g, hash3(i, j, 15));
      ty = GENUS_T[gg];
      // stand edges: the broadleaves keep their branches down to the ground, spruces their low skirts
      if (edge && (ty === T_BEECH || ty === T_OAK || ty === T_HORN)) ty = ty === T_OAK ? T_EDGE_OAK : ty === T_HORN ? T_EDGE_HORN : T_EDGE;
      else if (edge && ty === T_ROBINIA) ty = T_ROBINIA_EDGE;
      else if (edge && ty === T_SPRUCE) ty = T_SPRUCE_LOW;
    } else {
      // stands outside the genus map: species in stands of a few hectares, pines in the needle stands
      const needle = code === 3 ? 0.9 : code === 2 ? 0.45 : 0.02;
      if (hash3(i, j, 4) < needle * (0.55 + 0.9 * valueNoise2(x, z, 55, 7))) ty = edge ? T_SPRUCE_LOW : hash3(i, j, 5) < 0.62 ? T_PINE : T_SPRUCE;
      else { const b = hash3(i, j, 6) * 0.7 + valueNoise2(x, z, 80, 11) * 0.6 - 0.15; ty = b < 0.55 ? T_BEECH : b < 0.75 ? T_HORN : T_OAK; if (edge) ty = ty === T_OAK ? T_EDGE_OAK : ty === T_HORN ? T_EDGE_HORN : T_EDGE; }
    }
    for (const f of MIX) ty = f(x, z, ty, edge, code, hash3(i, j, 12), hash3(i, j, 13));
    if (ty < 0) continue;                                                   // (a place keeps that spot free)
    // age classes: whole stands younger or older
    const s = (0.68 + 0.45 * valueNoise2(x, z, 110, 9)) * (0.88 + 0.24 * hash3(i, j, 7));
    cb(x, z, ty, s, hash3(i, j, 8) * Math.PI * 2, 0.82 + 0.3 * hash3(i, j, 9), edge ? ePx - eMx : 0, edge ? ePz - eMz : 0);
  }
}
function eachShrub(x0, z0, x1, z1, cb) {
  for (let j = Math.floor(z0 / SSP); j <= Math.floor(z1 / SSP); j++) for (let i = Math.floor(x0 / SSP); i <= Math.floor(x1 / SSP); i++) {
    if (hash3(i, j, 21) > 0.72) continue;
    const x = (i + hash3(i, j, 22)) * SSP, z = (j + hash3(i, j, 23)) * SSP;
    const code = x < x0 || x >= x1 || z < z0 || z >= z1 || cleared(x, z) ? 0 : forestCode(x, z);
    if (!code) continue;
    const g = speciesAt(x, z) & 15;
    if (g && g < 13 && hash3(i, j, 28) > GENUS_SHRUB[g]) continue;
    // understory: hazel / hawthorn shrubs, and saplings of the stand (young beeches under the beeches, hornbeams,
    // spruces in conifer stands)
    const k = hash3(i, j, 27);
    const sap = g && g < 13 ? (GENUS_CONIFER[g] ? T_YOUNG : g === 1 ? T_BEECH : T_HORN) : code === 3 && k < 0.2 ? T_YOUNG : T_HORN;
    if (k < 0.3) cb(x, z, sap, sap === T_YOUNG ? 0.5 + 0.7 * hash3(i, j, 24) : 0.22 + 0.2 * hash3(i, j, 24), hash3(i, j, 25) * Math.PI * 2, 0.8 + 0.3 * hash3(i, j, 26));
    else cb(x, z, T_SHRUB, 0.6 + 0.8 * hash3(i, j, 24), hash3(i, j, 25) * Math.PI * 2, 0.8 + 0.3 * hash3(i, j, 26));
  }
  // the mantle of the woods' edges: hazel, hawthorn, dogwood and blackthorn bushes in a band along the outermost trees
  const MSP = 3.3;
  for (let j = Math.floor(z0 / MSP); j <= Math.floor(z1 / MSP); j++) for (let i = Math.floor(x0 / MSP); i <= Math.floor(x1 / MSP); i++) {
    if (hash3(i, j, 41) > 0.7) continue;
    const x = (i + hash3(i, j, 42)) * MSP, z = (j + hash3(i, j, 43)) * MSP;
    if (x < x0 || x >= x1 || z < z0 || z >= z1 || !forestCode(x, z) || cleared(x, z)) continue;
    if (forestCode(x + 6, z) && forestCode(x - 6, z) && forestCode(x, z + 6) && forestCode(x, z - 6)) continue;
    cb(x, z, T_SHRUB, 0.8 + 0.7 * hash3(i, j, 44), hash3(i, j, 45) * Math.PI * 2, 0.8 + 0.3 * hash3(i, j, 46));
  }
  // natural regeneration of the spruce and fir stands: thickets of young spruces (2-5 m, branched to the ground) in
  // the gaps, a fifth of the stand
  const RSP = 3.4;
  for (let j = Math.floor(z0 / RSP); j <= Math.floor(z1 / RSP); j++) for (let i = Math.floor(x0 / RSP); i <= Math.floor(x1 / RSP); i++) {
    if (hash3(i, j, 31) > 0.75) continue;
    const x = (i + hash3(i, j, 35)) * RSP, z = (j + hash3(i, j, 36)) * RSP;
    if (x < x0 || x >= x1 || z < z0 || z >= z1 || valueNoise2(x, z, 38, 43) < 0.6 || cleared(x, z)) continue;
    const code = forestCode(x, z);
    if (!code) continue;
    const g = speciesAt(x, z) & 15;
    if (!(g && g < 13 ? GENUS_CONIFER[g] && g !== 6 : code === 3)) continue;           // (not under the pines)
    cb(x, z, T_YOUNG, 0.45 + 0.75 * hash3(i, j, 32), hash3(i, j, 33) * Math.PI * 2, 0.85 + 0.25 * hash3(i, j, 34));
  }
}

function buildForest(scene, world, quality, { models, variants, varOf, impGeo, withSwitch, setInst }) {
  if (!GEO.forestBits) return { update() {}, count: () => 0, Q: null };
  const Q = FOREST_Q[quality.label] ?? { imp: 1500, near: 180, shrub: 95 };
  const impMat = models.map(({ t, imp }) => imp && windTree(withSwitch(autumnize(new THREE.MeshStandardMaterial({ map: imp.tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, color: 0xffffff }), t.leaf), Q.near, true, 'ffar', Q.imp)));
  const nearMats = new Map();
  const nearMat = (mat, r) => { const k = mat.uuid + r; if (!nearMats.has(k)) nearMats.set(k, windTree(withSwitch(mat, r, false, 'fnear'))); return nearMats.get(k); };
  const tiles = new Map();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  let live = 0;
  const instancedFrom = (list, g, mat, cast, leafy, tint) => {
    const im = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach((t, k) => {
      im.setMatrixAt(k, m4.compose(p.set(t.x, t.y, t.z), q.setFromAxisAngle(up, t.rot), sv.setScalar(t.s)));
      im.setColorAt(k, leafy ? c.setHex(tint).multiplyScalar(t.v) : c.setScalar(t.v));
    });
    im.computeBoundingSphere();
    im.castShadow = cast; im.receiveShadow = true; im.userData.noAO = true;
    if (cast) windShadows(im);
    return im;
  };
  const buildTile = (ti, tj) => {
    const x0 = ti * GT, z0 = tj * GT;
    const grp = new THREE.Group(), byType = new Map(), subs = new Map();
    let n = 0;
    eachForestTree(x0, z0, x0 + GT, z0 + GT, (x, z, ty, s, rot, v, ox, oz) => {
      const t = { x, y: heightAt(x, z) - 0.12, z, ty, s, rot, v, ox, oz };
      if (!byType.has(ty)) byType.set(ty, []);
      byType.get(ty).push(t);
      const sk = Math.floor(x / ST) + ',' + Math.floor(z / ST);
      if (!subs.has(sk)) subs.set(sk, { cx: (Math.floor(x / ST) + 0.5) * ST, cz: (Math.floor(z / ST) + 0.5) * ST, trees: [], grp: null });
      subs.get(sk).trees.push(t);
      n++;
    });
    for (const [ty, list] of byType) { const im = instancedFrom(list, impGeo[ty], impMat[ty], false, false); list.forEach((t, k) => { t.imp = [im, k]; }); grp.add(im); }
    grp.userData.ueSkip = 'forest';
    scene.add(grp);
    live += n;
    return { grp, subs, n, cx: x0 + GT / 2, cz: z0 + GT / 2 };
  };
  // near 3D models (and the understory) of a 70 m sub-tile
  const buildSub = (sub, lv) => {
    sub.lv = lv;
    const grp = new THREE.Group();
    const byType = new Map();
    for (const t of sub.trees) { const key = t.ty * 8 + varOf(t.ty, t.x, t.z); if (!byType.has(key)) byType.set(key, []); byType.get(key).push(t); }
    if (Q.shrub > 0) {
      const x0 = sub.cx - ST / 2, z0 = sub.cz - ST / 2, sh = [];
      eachShrub(x0, z0, x0 + ST, z0 + ST, (x, z, ty, s, rot, v) => sh.push({ x, y: heightAt(x, z) - 0.05, z, ty, s, rot, v, under: true }));
      for (const t of sh) { const key = 'u' + (t.ty * 8 + varOf(t.ty, t.x, t.z)); if (!byType.has(key)) byType.set(key, []); byType.get(key).push(t); }
    }
    sub.firs = [];
    for (const t of sub.trees) if (!t.spec) t.refs = [];                      // (V118: every near tree's instances, to hide it)
    for (const [key, list] of byType) {
      const ty = list[0].ty, va = typeof key === 'number' ? key & 7 : (+key.slice(1)) & 7;
      const r = list[0].under ? Q.shrub : Q.near;
      // the spruces near enough are drawn in detail (firs.js): their instances here are hidden meanwhile
      if (FIR_SPEC[ty]) for (const t of list) { if (!t.spec) firRecord(t, FIR_SPEC[ty]); t.refs = []; sub.firs.push(t); }
      for (const [g, mat] of variants[ty][va][lv ? 'lite' : 'parts']) {
        if (mat.userData.core) continue;
        const leafy = !mat.userData.bark;
        const im = instancedFrom(list, g, nearMat(mat, r), !list[0].under, leafy, TYPES[ty].tint ?? 0xffffff);
        grp.add(im);
        if (FIR_SPEC[ty]) list.forEach((t, k) => { t.refs.push([im, k]); if (t.pooled) im.setMatrixAt(k, ZERO); });
        else if (!list[0].under) list.forEach((t, k) => { t.refs.push([im, k]); });
      }
    }
    grp.userData.ueSkip = 'forest';
    scene.add(grp);
    return grp;
  };
  const dispose = (grp) => { scene.remove(grp); grp.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); };
  // trunk colliders on demand, from the same hash (no stored trees)
  const pool = [];
  world.addProvider((qx, qz, qr, out) => {
    let used = 0;
    const each = (x0, z0, x1, z1, cb) => { eachForestTree(x0, z0, x1, z1, cb); if (Q.shrub > 0) eachShrub(x0, z0, x1, z1, (x, z, ty, s) => { if (ty === T_YOUNG) cb(x, z, ty, s); }); };
    each(qx - qr - 1, qz - qr - 1, qx + qr + 1, qz + qr + 1, (x, z, ty, s) => {
      if (TREE_CLEAR.test && TREE_CLEAR.test(x, z)) return;                        // (V134: none inside a castle beyond)
      const tr = ty === T_YOUNG ? 0.12 : (TYPES[ty].trunkR ?? 0.28) * s + 0.05;   // (a young spruce's stem: you go round it)
      let b = pool[used];
      if (!b) { b = new world.Box(0, 0, 1, 1, 0, 0, 1, 'tree'); pool.push(b); }
      const y = heightAt(x, z);
      b.x = x; b.z = z; b.hw = b.hd = tr; b.rot = 0; b.y0 = y - 1; b.y1 = y + 10; b.sapling = ty === T_YOUNG; b.update();
      out.push(b); used++;
    });
  });
  const reach = Q.imp + GT * 0.72;
  let last = null;
  const hideAt = (im, k) => { im.setMatrixAt(k, ZERO); im.instanceMatrix.needsUpdate = true; };
  return {
    Q,
    impMat,
    count: () => live,
    // (V118) the trees standing within r of (x, z), as the near sub-tiles hold them (their records: x, y, z, ty, s, rot,
    // the way the open ground lies from an edge tree: ox, oz)
    treesNear(x, z, r, cb) {
      for (const t of tiles.values()) {
        if (Math.abs(t.cx - x) > GT / 2 + r || Math.abs(t.cz - z) > GT / 2 + r) continue;
        for (const s of t.subs.values()) {
          if (Math.abs(s.cx - x) > ST / 2 + r || Math.abs(s.cz - z) > ST / 2 + r) continue;
          for (const f of s.trees) if (!f.broken && (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z) < r * r) cb(f, s);
        }
      }
    },
    // (V118) a tree broken by the storm: gone from the forest (its instances hidden now, left out when its tiles are
    // made again); windthrow.js draws its stump and its top
    removeTree(f) {
      BROKEN.add(treeKey(f.x, f.z)); f.broken = true;
      for (const [im, k] of f.refs ?? []) hideAt(im, k);
      if (f.imp) hideAt(f.imp[0], f.imp[1]);
    },
    // (V118) a tree's near model: its parts [geometry, material] and the materials the forest draws them with
    modelOf(f) {
      const va = varOf(f.ty, f.x, f.z);
      return { parts: variants[f.ty][va].parts.filter(([, m]) => !m.userData.core), mat: (m, r = Q.near) => nearMat(m, r), type: TYPES[f.ty] };
    },
    // the spruces near (x, z) (firs.js)
    firSource(x, z, Rr, out) {
      for (const t of tiles.values()) {
        if (Math.abs(t.cx - x) > GT / 2 + Rr || Math.abs(t.cz - z) > GT / 2 + Rr) continue;
        for (const s of t.subs.values()) {
          if (!s.grp || !s.firs || Math.abs(s.cx - x) > ST / 2 + Rr || Math.abs(s.cz - z) > ST / 2 + Rr) continue;
          for (const f of s.firs) if (Math.abs(f.x - x) < Rr && Math.abs(f.z - z) < Rr) out.push(f);
        }
      }
    },
    update(cam) {
      // a jump (photo views, tests, respawn) builds everything at once; walking/driving spreads the work
      const jump = !last || Math.hypot(cam.x - last.x, cam.z - last.z) > 150;
      last = { x: cam.x, z: cam.z };
      const t0 = performance.now(), budget = jump ? 1e9 : 12;
      const ci = Math.floor(cam.x / GT), cj = Math.floor(cam.z / GT), R = Math.ceil(reach / GT);
      for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
        const ti = ci + di, tj = cj + dj, key = ti + ',' + tj;
        if (tiles.has(key) || Math.hypot((ti + 0.5) * GT - cam.x, (tj + 0.5) * GT - cam.z) > reach) continue;
        if (Math.max(Math.abs((ti + 0.5) * GT), Math.abs((tj + 0.5) * GT)) > GEO.worldExt + GT) continue;
        if (performance.now() - t0 > budget) continue;
        tiles.set(key, buildTile(ti, tj));
      }
      for (const [key, t] of tiles) {
        const d = Math.hypot(t.cx - cam.x, t.cz - cam.z);
        if (d > reach + 350) {
          dispose(t.grp); for (const s of t.subs.values()) { if (s.grp) dispose(s.grp); for (const f of s.firs ?? []) f.dead = true; }
          live -= t.n; tiles.delete(key); continue;
        }
        if (d > Q.near + GT) { for (const s of t.subs.values()) if (s.grp) { dispose(s.grp); s.grp = null; for (const f of s.firs ?? []) f.refs = []; } continue; }
        for (const s of t.subs.values()) {
          const ds = Math.hypot(s.cx - cam.x, s.cz - cam.z), inR = ds < Q.near + ST * 0.75;
          // the full trees within ~75 m (a sub-tile's centre), the lite ones beyond; a margin against flicker
          const lv = s.grp ? (s.lv === 0 ? (ds > 75 + ST * 0.5 + 12 ? 1 : 0) : (ds < 75 + ST * 0.5 - 12 ? 0 : 1)) : (ds < 75 + ST * 0.5 ? 0 : 1);
          if (s.grp && s.lv !== lv && performance.now() - t0 < budget + 10) { dispose(s.grp); for (const f of s.firs ?? []) f.refs = []; s.grp = buildSub(s, lv); }
          if (inR && !s.grp && performance.now() - t0 < budget + 10) s.grp = buildSub(s, lv);
          if (s.grp) s.grp.visible = inR;
        }
      }
    },
  };
}
export { addWind, eachForestTree, eachShrub, TYPES as TREE_TYPES };
