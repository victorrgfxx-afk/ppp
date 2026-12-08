import * as THREE from 'three';
import { GEO, gridHeight, addFineZone, addHolePoly } from '../geo/data.js';
import { rng } from '../util.js';
import { PORTAL_PIN, DW } from './state.js';

// (V130) The portal on the hill (45°07'16.1"N 25°41'55.7"E): a gate of rough-hewn dark basalt on a round stepped dais,
// the dais on a paved terrace cut into the meadow's slope at the forest's edge - a retaining wall on the downhill side, a
// stair down it towards the village. Its opening, an ellipse 3.2 m wide and 4.6 m high standing on the dais, faces
// home; through it the same place shows in the other world (the post pass's mask: state.js), from either side. Far
// off it is a thin glowing slit; within ~70 m it opens over ~3 s with a crackle of light (onOpen: the sound); it closes
// slowly again beyond ~150 m. Stepping through it (the eye crossing the opening's plane inside the open ellipse) is
// reported to the caller ('enter' / 'leave'), who runs the loading and switches the world.
// Everything here is procedural: the stone, the runes and the cracks are drawn on canvases, the blocks built here.
// The frame used throughout: a across the opening (level, uDPortalU), y up from the dais's top, b along the opening's
// normal (uDPortalN: towards home, downhill).

// ------------------------------------------------------------------ the shape (m)
const EA = 1.6, EB = 2.3;                 // the opening's half-width and half-height; its bottom on the dais's top
const SLIT = 0.03;                        // the closed portal's half-width: a thin glowing slit
const STONE_IN = 0.03;                    // the stones' inner edge just inside the ellipse: the mask's soft rim lies on stone
const JOINT = 0.012;                      // half a joint between two blocks
const AO = 2.55;                          // the pillars' outer faces
const YS = EB;                            // the springing line (the ellipse's widest)
const YAPEX = 5.75, CREST = 0.72;         // the pointed arch's outer apex; the keystone's thorn above it
const PIL_IN = 1.12;                      // the pillars' solid part starts here (|a|): the opening there is ~0.75 m high
const STEP = 0.18;                        // the dais's three steps (8 m across)
const STEP_R = [4.0, 3.55, 3.1];
const TERRACE_R = 5.6, COPING = 0.42;     // the paved terrace round it; its coping stones
const RISE = 0.17, RUN = 0.32, STAIR_W = 2.6, CHEEK = 0.32;   // the stair down the retaining wall
const BRAZIER_A = 4.6;                    // two braziers on the terrace, either side of the gate
// the site: the platform moved from the pin downhill (towards home) and a little across, where the meadow's slope
// eases (~0.25 instead of ~0.45 m/m at the pin itself, right at the wood's edge): ~2 m less to cut into the hill
// behind and ~0.3 m less wall in front; the terrace a little over the natural ground's mean under it (less cut)
const SHIFT_N = 7, SHIFT_U = -3, LEVEL_UP = 0.2;
const R_CUT = TERRACE_R + 1.6, CUT_E = 9; // the ground cut to just under the paving out to here, then blended (9 m)
const APRON_E = 6;                        // the made ground at the stair's foot, blended (6 m)
const HOLE_R = 13.5;                      // no trees, no lot fences, grass within this
// the opening: when it opens and closes (distance of the eye to its centre), how fast
const OPEN_AT = 70, CLOSE_AT = 150, OPEN_S = 3, CLOSE_S = 8;
export const PORTAL_SHAPE = { EA, EB, SLIT, AO, YAPEX, STEP, STEP_R, TERRACE_R, RISE, RUN, STAIR_W };

const smooth01 = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);     // (smootherstep: the opening starts and ends gently)

// ------------------------------------------------------------------ the site
// the map's own projection (geo/build_geo.py ll_to_game: megafon.js): metres from the origin, turned by the street's
// bearing
function toGame(lat, lon) {
  const o = GEO.meta.origin, rad = Math.PI / 180, th = o.bearing * rad;
  const KX = 111320 * Math.cos(o.lat * rad), KY = 111132.954 - 559.822 * Math.cos(2 * o.lat * rad);
  const e = (lon - o.lon) * KX, n = (lat - o.lat) * KY, C = Math.cos(th), S = Math.sin(th);
  return { x: -e * C + n * S, z: e * S + n * C + (o.zShift ?? 0) };
}
const natural = (x, z) => (GEO.H ? gridHeight(GEO, x, z) : 141.3);

// The site, worked out once from the pin and the natural ground (preparePortalGround and the Portal share it):
// x, z the dais's centre (the opening's foot), y the terrace's paving, top the dais's top (the opening's bottom),
// n the opening's normal (level, towards home), u the level axis across it, c the opening's centre; the stair's steps
let SITE = null;
export function portalSite() {
  if (SITE) return SITE;
  const pin = GEO.meta ? toGame(PORTAL_PIN.lat, PORTAL_PIN.lon) : { x: -242.32, z: -1724.71 };
  const l = Math.hypot(pin.x, pin.z) || 1, nx = -pin.x / l, nz = -pin.z / l, ux = nz, uz = -nx;
  const x = pin.x + ux * SHIFT_U + nx * SHIFT_N, z = pin.z + uz * SHIFT_U + nz * SHIFT_N;
  const nat = (a, b) => natural(x + ux * a + nx * b, z + uz * a + nz * b);
  let s = 0, k = 0;
  for (let b = -TERRACE_R; b <= TERRACE_R; b += 0.5) for (let a = -TERRACE_R; a <= TERRACE_R; a += 0.5) if (a * a + b * b <= TERRACE_R * TERRACE_R) { s += nat(a, b); k++; }
  const y = Math.round((s / k + LEVEL_UP) * 100) / 100, top = Math.round((y + 3 * STEP) * 100) / 100;
  // the stair: from the landing at the wall's foot, as many steps as bring it down to the ground in front (the made
  // ground at its foot then one rise under its last step)
  const b0 = TERRACE_R + 0.3;
  let best = null;
  for (let n = 3; n <= 14; n++) {
    const foot = b0 + n * RUN, err = Math.abs(nat(0, foot + 0.6) - (y - (n + 1) * RISE));
    if (!best || err < best.err) best = { n, err, foot };
  }
  const stair = { n: best.n, b0, foot: best.foot, yFoot: Math.round((y - (best.n + 1) * RISE) * 100) / 100 };
  // the zone rebuilt at 1 m: the blends, and a cell (5 m) and more beyond them, where its height is the ground's own
  const zoneR = Math.max(R_CUT + CUT_E, stair.foot + 1.0 + STAIR_W / 2 + 0.4 + APRON_E) + 6.5;
  SITE = { pin: { x: pin.x, z: pin.z }, x, z, y, top, n: [nx, nz], u: [ux, uz], c: [x, top + EB, z], stair, zoneR, natural: nat(0, 0) };
  return SITE;
}

// the ground of the site (the fine zone's height; it must not ask heightAt): the meadow's own (the coarse grid), cut
// down to just under the terrace's paving round and behind it (blended up into the slope over 9 m), the made ground
// at the stair's foot (one rise under its last step, blended over 6 m); in front the slope runs on under the terrace -
// its retaining wall stands on it (the terrain itself has no step: the stone hides what is under it)
function siteGround(S, x, z) {
  let h = gridHeight(GEO, x, z);
  const dx = x - S.x, dz = z - S.z, a = dx * S.u[0] + dz * S.u[1], b = dx * S.n[0] + dz * S.n[1];
  const r = Math.hypot(a, b), yc = S.y - 0.12;
  if (h > yc && r < R_CUT + CUT_E) h = yc + (h - yc) * smooth01((r - R_CUT) / CUT_E);
  const st = S.stair, bb = Math.max(st.foot - 1.2, Math.min(st.foot + 1.0, b)), dc = Math.hypot(a, b - bb) - (STAIR_W / 2 + 0.4);
  if (dc < APRON_E) h += (st.yFoot - h) * (1 - smooth01(dc / APRON_E));
  return h;
}

// Before the terrain is built (geo/index.js, by prepareSonda): the site cleared of trees and lot fences and painted as
// grass, its ground rebuilt at 1 m (the cut behind the terrace, the made ground at the stair's foot)
let prepared = false;
export function preparePortalGround() {
  if (!GEO.H || prepared) return false;
  prepared = true;
  const S = portalSite();
  const P = [];
  for (let i = 0; i < 36; i++) { const t = i / 36 * Math.PI * 2; P.push([S.x + Math.cos(t) * HOLE_R, S.z + Math.sin(t) * HOLE_R]); }
  addHolePoly(P, { lawn: true, noFences: true });
  const R = S.zoneR;
  addFineZone({ x0: S.x - R, x1: S.x + R, z0: S.z - R, z1: S.z + R, test: (x, z) => (x - S.x) ** 2 + (z - S.z) ** 2 < R * R, h: (x, z) => siteGround(S, x, z) });
  return true;
}

// ------------------------------------------------------------------ textures (canvas, procedural)
const canvasOf = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function texOf(c, { srgb = true, repeat = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = aniso;
  return t;
}
// tileable value noise (lattice n x n) and its fractal sum over a W x W image that tiles with period W
function vnoise(T, n, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const x0 = ((xi % n) + n) % n, y0 = ((yi % n) + n) % n, x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = T[y0 * n + x0], b = T[y0 * n + x1], c = T[y1 * n + x0], d = T[y1 * n + x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbmImage(W, base, oct, R) {
  const out = new Float32Array(W * W);
  let amp = 1, norm = 0;
  for (let k = 0; k < oct; k++) {
    const n = base << k, T = new Float32Array(n * n), s = n / W;
    for (let i = 0; i < T.length; i++) T[i] = R();
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) out[y * W + x] += amp * vnoise(T, n, x * s, y * s);
    norm += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out;
}
// a tangent-space normal map from a height field (k: its slope's scale). The canvas's y runs down and the texture's v
// up (flipY): the green channel is the slope along -y
function normalCanvas(H, W, k, wrap = true) {
  const c = canvasOf(W), g = c.getContext('2d'), img = g.createImageData(W, W), d = img.data;
  const at = wrap ? (x, y) => H[((y + W) % W) * W + ((x + W) % W)] : (x, y) => H[Math.min(W - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * k, ny = (at(x, y + 1) - at(x, y - 1)) * k, l = Math.hypot(nx, ny, 1), i = (y * W + x) * 4;
    d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
const heightOf = (c) => { const W = c.width, d = c.getContext('2d').getImageData(0, 0, W, W).data, H = new Float32Array(W * W); for (let i = 0; i < H.length; i++) H[i] = d[i * 4] / 255; return H; };

// rough-hewn basalt (tiles every 1.3 m): near black with a cold violet cast, blotchy, vesicles and pale specks, chisel
// marks in patches, a few rust stains
function basaltTextures(R) {
  const W = 512, low = fbmImage(W, 4, 4, R), mid = fbmImage(W, 16, 3, R), fine = fbmImage(W, 64, 2, R), chis = fbmImage(W, 8, 2, R), rustN = fbmImage(W, 4, 3, R);
  const H = new Float32Array(W * W), c = canvasOf(W), g = c.getContext('2d'), img = g.createImageData(W, W), d = img.data;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    // the chisel's strokes: parallel grooves, their direction turning across the stone, only in some patches
    const ang = chis[i] * 6.0, gro = Math.abs(Math.sin((x * Math.cos(ang) + y * Math.sin(ang)) * 0.55)), patch = smooth01((mid[i] - 0.48) * 6);
    H[i] = 0.55 * low[i] + 0.3 * mid[i] + 0.18 * fine[i] - 0.05 * gro * patch;
    const v = 0.78 + 0.55 * (low[i] - 0.5) + 0.35 * (mid[i] - 0.5) + 0.3 * (fine[i] - 0.5) - 0.06 * gro * patch;
    const rust = smooth01((rustN[i] - 0.6) * 5) * 0.5;
    d[i * 4] = Math.min(255, (76 + 34 * rust) * v); d[i * 4 + 1] = Math.min(255, (72 + 8 * rust) * v); d[i * 4 + 2] = Math.min(255, (84 - 8 * rust) * v); d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // vesicles (pits) and pale feldspar specks
  const hc = canvasOf(W), hg = hc.getContext('2d'), hi = hg.createImageData(W, W);
  for (let i = 0; i < H.length; i++) { const v = Math.max(0, Math.min(255, H[i] * 255)); hi.data[i * 4] = hi.data[i * 4 + 1] = hi.data[i * 4 + 2] = v; hi.data[i * 4 + 3] = 255; }
  hg.putImageData(hi, 0, 0);
  for (let k = 0; k < 900; k++) {
    const x = R() * W, y = R() * W, r = 0.6 + R() * R() * 2.6;
    g.fillStyle = `rgba(14,12,18,${0.5 + R() * 0.4})`; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    hg.fillStyle = 'rgba(0,0,0,0.55)'; hg.beginPath(); hg.arc(x, y, r, 0, 6.283); hg.fill();
  }
  for (let k = 0; k < 1400; k++) { const v = 90 + R() * 60; g.fillStyle = `rgba(${v},${v - 4},${v + 8},${0.25 + R() * 0.35})`; g.fillRect(R() * W, R() * W, 1 + R(), 1 + R()); }
  return { map: texOf(c), normal: texOf(normalCanvas(heightOf(hc), W, 5.5), { srgb: false }) };
}

// the retaining wall's masonry (tiles every 2.4 m): courses of rough blocks, dry-laid, deep dark joints
function masonryTextures(R) {
  const W = 512, px = W / 2.4, mid = fbmImage(W, 16, 3, R), low = fbmImage(W, 4, 3, R);
  const courses = [];
  for (let y = 0; y < W;) { let h = Math.round((0.26 + R() * 0.2) * px); if (W - y - h < 0.24 * px) h = W - y; courses.push({ y0: y, y1: y + h, cuts: [] }); y += h; }
  for (const cs of courses) {
    let x = R() * W, tone = [];
    const x0 = x;
    while (x < x0 + W) { const l = (0.38 + R() * 0.62) * px; cs.cuts.push(x % W); tone.push(0.75 + R() * 0.45); x += l; }
    cs.tone = tone;
  }
  const H = new Float32Array(W * W), c = canvasOf(W), g = c.getContext('2d'), img = g.createImageData(W, W), d = img.data;
  for (const cs of courses) {
    const cuts = cs.cuts.slice().sort((p, q) => p - q);
    for (let y = cs.y0; y < cs.y1; y++) for (let x = 0; x < W; x++) {
      // the stone's own joints: the nearest cut either side (with wrap)
      let dl = W, dr = W, k = 0;
      for (let j = 0; j < cuts.length; j++) { const e = x - cuts[j], ew = ((e % W) + W) % W; if (ew < dl) { dl = ew; k = j; } const f = ((cuts[j] - x) % W + W) % W; if (f < dr) dr = f; }
      const i = y * W + x, dj = Math.min(dl, dr, y - cs.y0 + 0.5, cs.y1 - y - 0.5);
      const t = cs.tone[cs.cuts.indexOf(cuts[k])] ?? 1;
      const bulge = smooth01(dj / 7) * (0.75 + 0.25 * mid[i]);
      H[i] = bulge * 0.85 + 0.15 * low[i];
      const v = dj < 2 ? 0.22 : (0.6 + 0.4 * smooth01(dj / 5)) * t * (0.8 + 0.45 * (mid[i] - 0.5) + 0.3 * (low[i] - 0.5));
      d[i * 4] = 80 * v; d[i * 4 + 1] = 76 * v; d[i * 4 + 2] = 86 * v; d[i * 4 + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // lichen and dirt streaks down from the joints
  for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(${70 + R() * 30},${78 + R() * 30},${60 + R() * 20},${0.08 + R() * 0.12})`; g.beginPath(); g.ellipse(R() * W, R() * W, 2 + R() * 9, 1 + R() * 5, R() * 3, 0, 6.283); g.fill(); }
  return { map: texOf(c), normal: texOf(normalCanvas(H, W, 4.5), { srgb: false }) };
}

// the terrace's and the dais's paving, drawn over the site (12 m square, the dais's centre in the middle): rings of
// flagstones round the dais, the treads' curved slabs, and on the dais's top a carved sigil of the gate's own -
// circles, a seven-pointed star, a ring of runes, the eye at its heart. Albedo, normal (from the stones' height) and the
// sigil's glow (its own UVs: the dais's top only, 6.4 m)
const PAVE_S = 12, SIGIL_S = 6.4;
function paveTextures(R, glyphs) {
  const W = 1024, k = W / PAVE_S, cx = W / 2, cy = W / 2;
  const c = canvasOf(W), g = c.getContext('2d'), hc = canvasOf(W), h = hc.getContext('2d');
  g.fillStyle = '#18171b'; g.fillRect(0, 0, W, W); h.fillStyle = '#000'; h.fillRect(0, 0, W, W);
  const sector = (G, r0, r1, a0, a1) => { G.beginPath(); G.arc(cx, cy, r1 * k, a0, a1); G.arc(cx, cy, Math.max(0, r0) * k, a1, a0, true); G.closePath(); };
  const stones = (r0, r1, len) => {
    const n = Math.max(3, Math.round(2 * Math.PI * (r0 + r1) / 2 / len)), off = R() * 6.283;
    let a = off;
    for (let i = 0; i < n; i++) {
      const step = 2 * Math.PI / n * (0.75 + R() * 0.5), a1 = i === n - 1 ? off + 2 * Math.PI : a + step;
      const j = 0.009 / ((r0 + r1) / 2);   // the joint (half), as an angle
      const t = 0.72 + R() * 0.5, warm = (R() - 0.5) * 10;
      g.fillStyle = `rgb(${(92 + warm) * t},${88 * t},${(98 - warm) * t})`; sector(g, r0 + 0.012, r1 - 0.012, a + j, a1 - j); g.fill();
      const hv = 150 + R() * 70; h.fillStyle = `rgb(${hv},${hv},${hv})`; sector(h, r0 + 0.012, r1 - 0.012, a + j, a1 - j); h.fill();
      // a crack across some
      if (R() < 0.18) {
        const am = (a + a1) / 2 + (R() - 0.5) * (a1 - a) * 0.5, p = [];
        for (let s = 0; s <= 5; s++) { const rr = r0 + (r1 - r0) * s / 5, aa = am + (R() - 0.5) * 0.04; p.push([cx + Math.cos(aa) * rr * k, cy + Math.sin(aa) * rr * k]); }
        for (const G of [g, h]) { G.strokeStyle = G === g ? 'rgba(10,9,12,0.85)' : '#202020'; G.lineWidth = 1.6; G.beginPath(); G.moveTo(...p[0]); for (const q of p) G.lineTo(...q); G.stroke(); }
      }
      a = a1;
    }
  };
  // the terrace (out to the coping), the treads, the dais's top: an outer ring of slabs, the middle in four
  stones(STEP_R[0] - 0.05, 4.62, 0.95); stones(4.62, TERRACE_R + 0.1, 1.05);
  stones(STEP_R[1] - 0.04, STEP_R[0] + 0.01, 1.1); stones(STEP_R[2] - 0.04, STEP_R[1] + 0.01, 1.0);
  stones(2.05, STEP_R[2] + 0.01, 1.3); stones(-0.01, 2.05, 3.4);
  // grit, moss and grass in the joints of the terrace (none on the dais: kept)
  const J = g.getImageData(0, 0, W, W).data;
  for (let i = 0; i < 2600; i++) {
    const r = STEP_R[0] + R() * (TERRACE_R - STEP_R[0]), a = R() * 6.283, x = cx + Math.cos(a) * r * k, y = cy + Math.sin(a) * r * k;
    if (J[((y | 0) * W + (x | 0)) * 4] > 30) continue;                // (only in a joint)
    g.fillStyle = R() < 0.6 ? `rgba(${48 + R() * 30},${62 + R() * 34},${30 + R() * 14},0.9)` : `rgba(${70 + R() * 30},${62 + R() * 20},${44},0.8)`;
    g.beginPath(); g.arc(x, y, 1 + R() * 2.4, 0, 6.283); g.fill();
  }
  // the sigil, carved: circles, the seven-pointed star, a ring of runes, the eye; its glow drawn alike
  const e = canvasOf(W), eg = e.getContext('2d'), ek = W / SIGIL_S, ecx = W / 2, ecy = W / 2;
  eg.fillStyle = '#000'; eg.fillRect(0, 0, W, W);
  const sig = (G, K, X, Y, lw) => {
    G.lineCap = 'round'; G.lineJoin = 'round'; G.lineWidth = lw; G.fillStyle = G.strokeStyle;
    for (const r of [2.92, 2.62, 1.18]) { G.beginPath(); G.arc(X, Y, r * K, 0, 6.283); G.stroke(); }
    G.beginPath();
    for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 + i * 3 * 2 * Math.PI / 7, x = X + Math.cos(a) * 2.5 * K, y = Y + Math.sin(a) * 2.5 * K; if (i) G.lineTo(x, y); else G.moveTo(x, y); }
    G.stroke();
    // the eye: two arcs and its slit
    G.beginPath(); G.arc(X, Y + 0.62 * K, 1.0 * K, -Math.PI * 0.82, -Math.PI * 0.18); G.arc(X, Y - 0.62 * K, 1.0 * K, Math.PI * 0.18, Math.PI * 0.82); G.closePath(); G.stroke();
    G.beginPath(); G.ellipse(X, Y, 0.09 * K, 0.3 * K, 0, 0, 6.283); G.stroke();
    // the runes between the outer circles
    for (let i = 0; i < 21; i++) {
      const a = i / 21 * 6.283, rx = X + Math.cos(a) * 2.77 * K, ry = Y + Math.sin(a) * 2.77 * K;
      G.save(); G.translate(rx, ry); G.rotate(a + Math.PI / 2); drawGlyph(G, glyphs[i % glyphs.length], 0, 0, 0.24 * K); G.restore();
    }
  };
  g.strokeStyle = 'rgba(8,6,12,0.9)'; sig(g, k, cx, cy, 0.035 * k);
  h.strokeStyle = '#3a3a3a'; sig(h, k, cx, cy, 0.035 * k);
  eg.strokeStyle = 'rgba(255,255,255,0.55)'; eg.shadowColor = '#fff'; eg.shadowBlur = 14; sig(eg, ek, ecx, ecy, 0.05 * ek);
  eg.shadowBlur = 0; eg.strokeStyle = '#fff'; sig(eg, ek, ecx, ecy, 0.024 * ek);
  // the albedo's grain (a tileable noise, sampled at a few scales)
  const N = fbmImage(256, 8, 4, R), img = g.getImageData(0, 0, W, W), d = img.data;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, v = 0.78 + 0.32 * N[(y & 255) * 256 + (x & 255)] + 0.18 * (N[((y >> 2) & 255) * 256 + ((x >> 2) & 255)] - 0.5) + (R() - 0.5) * 0.1;
    d[i] *= v; d[i + 1] *= v; d[i + 2] *= v;
  }
  g.putImageData(img, 0, 0);
  h.filter = 'blur(1.5px)'; h.drawImage(hc, 0, 0); h.filter = 'none';
  const H = heightOf(hc);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) H[y * W + x] += 0.08 * N[(y & 255) * 256 + (x & 255)];
  return { map: texOf(c, { repeat: false }), normal: texOf(normalCanvas(H, W, 3.2, false), { srgb: false, repeat: false }), sigil: texOf(e, { repeat: false }) };
}

// The runes (original): strokes between the anchors of a 3 x 4 grid - a stem, branches off it, now and then a hook or
// a ring - as the gate's masons would cut them. A glyph is its list of strokes (anchor indices), drawn at any size.
function makeGlyphs(R, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const st = [], si = R() < 0.6 ? 1 : R() < 0.5 ? 0 : 2;
    st.push([[si, 0], [si, 3]]);
    const nb = 2 + Math.floor(R() * 3);
    for (let b = 0; b < nb; b++) {
      const j = Math.floor(R() * 4), ti = si === 1 ? (R() < 0.5 ? 0 : 2) : si === 0 ? 1 + Math.floor(R() * 2) : Math.floor(R() * 2);
      const tj = Math.max(0, Math.min(3, j + (R() < 0.5 ? -1 : 1)));
      const s = [[si, j], [ti, tj]];
      if (R() < 0.35) s.push([ti, Math.max(0, Math.min(3, tj + (R() < 0.5 ? -1 : 1)))]);
      st.push(s);
    }
    out.push({ st, ring: R() < 0.3 ? [Math.floor(R() * 3), Math.floor(R() * 4)] : null, dot: R() < 0.3 ? [si === 1 ? (R() < 0.5 ? 0 : 2) : 1, Math.floor(R() * 4)] : null });
  }
  return out;
}
function drawGlyph(G, gl, x, y, s) {
  const P = (i, j) => [x + (i - 1) * s * 0.3, y + (j - 1.5) * s * 0.26];
  G.beginPath();
  for (const s1 of gl.st) { G.moveTo(...P(...s1[0])); for (let i = 1; i < s1.length; i++) G.lineTo(...P(...s1[i])); }
  G.stroke();
  if (gl.ring) { const [rx, ry] = P(...gl.ring); G.beginPath(); G.arc(rx, ry, s * 0.09, 0, 6.283); G.stroke(); }
  if (gl.dot) { const [dx, dy] = P(...gl.dot); G.beginPath(); G.arc(dx, dy, s * 0.035, 0, 6.283); G.fill(); }
}
// the gate's own sigil, on the keystone: a ring, the eye with its slit, thorns over it, a crescent under it
function drawSigil(G, x, y, s) {
  G.beginPath(); G.arc(x, y, s * 0.42, 0, 6.283); G.stroke();
  G.beginPath(); G.arc(x, y + s * 0.22, s * 0.36, -Math.PI * 0.84, -Math.PI * 0.16); G.arc(x, y - s * 0.22, s * 0.36, Math.PI * 0.16, Math.PI * 0.84); G.closePath(); G.stroke();
  G.beginPath(); G.ellipse(x, y, s * 0.035, s * 0.13, 0, 0, 6.283); G.fill();
  G.beginPath();
  for (const a of [-0.5, 0, 0.5]) { G.moveTo(x + Math.sin(a) * s * 0.46, y - Math.cos(a) * s * 0.46); G.lineTo(x + Math.sin(a) * s * 0.62, y - Math.cos(a) * s * 0.62); }
  G.stroke();
  G.beginPath(); G.arc(x, y + s * 0.3, s * 0.2, Math.PI * 0.15, Math.PI * 0.85); G.stroke();
}

// The runes' atlas: 4 x 4 cells; red the runes' glow, green the cracks' (the shader colours them: the runes
// violet-crimson, the cracks ember). 0 the keystone's sigil; 1-11 runes (3, 7 and 10 cracked too); 12-15 cracks only
function runeAtlas(R, glyphs) {
  const W = 1024, cs = W / 4, c = canvasOf(W), g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, W);
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  const cracks = (x0, y0, w, n) => {
    const lines = [];
    const walk = (x, y, a, len, wd, depth) => {
      const p = [[x, y]], steps = 6 + Math.floor(R() * 5);
      for (let i = 0; i < steps; i++) {
        a += (R() - 0.5) * 1.0; x += Math.cos(a) * len / steps; y += Math.sin(a) * len / steps;
        x = Math.max(x0 + 6, Math.min(x0 + w - 6, x)); y = Math.max(y0 + 6, Math.min(y0 + w - 6, y)); p.push([x, y]);
        if (depth < 2 && R() < 0.25) walk(x, y, a + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.7), len * 0.45, wd * 0.6, depth + 1);
      }
      lines.push({ p, wd });
    };
    for (let i = 0; i < n; i++) { const a = R() * 6.283; walk(x0 + w * (0.3 + R() * 0.4), y0 + w * (0.3 + R() * 0.4), a, w * (0.45 + R() * 0.35), 4 + R() * 3, 0); }
    for (const pass of [0, 1]) for (const l of lines) {
      g.shadowBlur = pass ? 0 : 14; g.shadowColor = 'rgba(0,255,0,1)';
      g.strokeStyle = pass ? 'rgba(0,255,0,1)' : 'rgba(0,160,0,1)'; g.lineWidth = pass ? l.wd * 0.55 : l.wd * 1.6;
      g.beginPath(); g.moveTo(...l.p[0]); for (const q of l.p) g.lineTo(...q); g.stroke();
    }
  };
  for (let i = 0; i < 16; i++) {
    const x0 = (i % 4) * cs, y0 = Math.floor(i / 4) * cs, mx = x0 + cs / 2, my = y0 + cs / 2;
    if (i <= 11) {
      for (const pass of [0, 1]) {
        g.shadowBlur = pass ? 0 : 18; g.shadowColor = 'rgba(255,0,0,1)';
        g.strokeStyle = g.fillStyle = pass ? 'rgba(255,0,0,1)' : 'rgba(150,0,0,1)'; g.lineWidth = pass ? cs * 0.04 : cs * 0.075;
        if (i === 0) drawSigil(g, mx, my, cs * 0.92); else drawGlyph(g, glyphs[i - 1], mx, my, cs * 0.8);
      }
      if (i === 3 || i === 7 || i === 10) cracks(x0, y0, cs, 1);
    } else cracks(x0, y0, cs, 2 + (i & 1));
  }
  const t = texOf(c, { repeat: false, srgb: false });
  return t;
}
// a soft round spot (the motes, the glow)
function spotTexture() {
  const c = canvasOf(64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return texOf(c, { repeat: false, srgb: false, aniso: 1 });
}
// the halo round the gate: a soft ring (no glow in the middle: the view through the opening stays clear)
function haloTexture() {
  const c = canvasOf(128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.42, 'rgba(255,255,255,0.05)'); gr.addColorStop(0.62, 'rgba(255,255,255,0.55)');
  gr.addColorStop(0.75, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return texOf(c, { repeat: false, srgb: false, aniso: 1 });
}

// ------------------------------------------------------------------ shaders
// the stone: runes carved and glowing (their cell in the atlas per vertex: aRune = cell origin, size, strength;
// aRuneUv the glyph's own square, 0..1), the cracks' embers, the opening's energy on the stone round its rim and its
// light on the stones near it (a point at its centre: no light of the scene's - the game has many)
const RUNE_VERT_PARS = /* glsl */`
attribute vec4 aRune;
attribute vec2 aRuneUv;
varying vec4 vRune;
varying vec2 vRuneUv;
varying vec3 vPW;`;
const RUNE_VERT = /* glsl */`
vRune = aRune; vRuneUv = aRuneUv; vPW = (modelMatrix * vec4(transformed, 1.0)).xyz;`;
const PW_VERT_PARS = /* glsl */`
varying vec3 vPW;`;
const PW_VERT = /* glsl */`
vPW = (modelMatrix * vec4(transformed, 1.0)).xyz;`;
const PORTAL_FRAG_PARS = /* glsl */`
uniform float uPTime, uPOpen, uPCrackle, uPGlow;
uniform vec3 uDPortalC, uDPortalN, uDPortalU, uDPortalV;
uniform vec2 uDPortalR;
varying vec3 vPW;
// the runes' colour: violet to crimson and back, slowly, a wave of it going round the gate
vec3 dwRuneCol(float ang) { return mix(vec3(0.46, 0.1, 1.0), vec3(1.0, 0.06, 0.2), 0.5 + 0.5 * sin(uPTime * 0.42 + ang * 0.8)); }
float dwAng(vec3 rel) { return atan(dot(rel, uDPortalU), dot(rel, uDPortalV)); }
// the opening's light on a surface: a point at its centre (wrapped a little: its faces edge-on to it still catch some)
vec3 dwLight(vec3 alb, vec3 nV) {
  vec3 L = uDPortalC - vPW; float d2 = max(dot(L, L), 1e-4); L *= inversesqrt(d2);
  vec3 nW = inverseTransformDirection(nV, viewMatrix);
  float lit = clamp((dot(nW, L) + 0.3) / 1.3, 0.0, 1.0) * uPGlow / (1.0 + 0.4 * d2);
  return alb * dwRuneCol(dwAng(vPW - uDPortalC) + 1.3) * lit;
}`;
const RUNE_FRAG_PARS = /* glsl */`
uniform sampler2D uRunes;
varying vec4 vRune;
varying vec2 vRuneUv;`;
const RUNE_CARVE = /* glsl */`
vec2 dwLu = vRuneUv;
float dwIn = step(0.0, dwLu.x) * step(dwLu.x, 1.0) * step(0.0, dwLu.y) * step(dwLu.y, 1.0) * step(0.0001, vRune.z);
vec3 dwRune = texture2D(uRunes, vRune.xy + clamp(dwLu, 0.0, 1.0) * vRune.z).rgb * dwIn;
diffuseColor.rgb *= 1.0 - 0.6 * dwRune.r - 0.4 * dwRune.g;`;
const RUNE_GLOW = /* glsl */`
{
  vec3 rel = vPW - uDPortalC;
  float ang = dwAng(rel);
  float wave = 0.5 + 0.5 * sin(uPTime * 1.25 - ang * 2.0);
  vec3 rc = dwRuneCol(ang);
  float runeI = (0.45 + 1.35 * wave) * (0.4 + 0.6 * uPOpen) + 5.0 * uPCrackle;
  totalEmissiveRadiance += rc * dwRune.r * runeI * vRune.w * 2.4;
  float fl = 0.7 + 0.3 * sin(uPTime * 2.1 + vPW.x * 2.7 + vPW.z * 1.3) * sin(uPTime * 3.3 + vPW.y * 3.1);
  totalEmissiveRadiance += vec3(1.0, 0.3, 0.05) * dwRune.g * fl * (0.9 + 0.7 * uPOpen + 2.0 * uPCrackle) * vRune.w * 1.7;
  // the stone round the rim: the opening's energy on it (none while it is a slit: the stone lies far out of its ellipse)
  vec2 e = vec2(dot(rel, uDPortalU) / max(uDPortalR.x, 1e-3), dot(rel, uDPortalV) / max(uDPortalR.y, 1e-3));
  float pe = length(e);
  float rim = (1.0 - smoothstep(0.99, 1.24, pe)) * step(0.9, pe) * (1.0 - smoothstep(0.42, 0.8, abs(dot(rel, uDPortalN))));
  totalEmissiveRadiance += rc * rim * uPOpen * (0.5 + 0.5 * wave) * 1.1;
  totalEmissiveRadiance += dwLight(diffuseColor.rgb, normal);
}`;
const PAVE_GLOW = /* glsl */`
totalEmissiveRadiance += dwLight(diffuseColor.rgb, normal);`;

function stoneMaterial(T, U) {
  const m = new THREE.MeshStandardMaterial({ map: T.basalt.map, normalMap: T.basalt.normal, normalScale: new THREE.Vector2(1.15, 1.15), roughness: 0.84, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, portalUniforms(U), { uRunes: { value: T.runes } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + RUNE_VERT_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + RUNE_VERT);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PORTAL_FRAG_PARS + RUNE_FRAG_PARS)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + RUNE_CARVE)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + RUNE_GLOW);
  };
  m.customProgramCacheKey = () => 'dw-portal-stone';
  return m;
}
function paveMaterial(T, U) {
  const m = new THREE.MeshStandardMaterial({ map: T.pave.map, normalMap: T.pave.normal, roughness: 0.9, metalness: 0, emissiveMap: T.pave.sigil, emissive: 0x000000 });
  T.pave.sigil.channel = 1;                                           // (the sigil's own UVs: the dais's top)
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, portalUniforms(U));
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PW_VERT_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PW_VERT);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PORTAL_FRAG_PARS)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + PAVE_GLOW);
  };
  m.customProgramCacheKey = () => 'dw-portal-pave';
  return m;
}
const portalUniforms = (U) => ({ uPTime: U.uPTime, uPOpen: U.uPOpen, uPCrackle: U.uPCrackle, uPGlow: U.uPGlow,
  uDPortalC: DW.uniforms.uDPortalC, uDPortalN: DW.uniforms.uDPortalN, uDPortalU: DW.uniforms.uDPortalU, uDPortalV: DW.uniforms.uDPortalV, uDPortalR: DW.uniforms.uDPortalR });

const NOISE_GLSL = /* glsl */`
float dwHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float dwNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dwHash(i), dwHash(i + vec2(1.0, 0.0)), f.x), mix(dwHash(i + vec2(0.0, 1.0)), dwHash(i + vec2(1.0, 1.0)), f.x), f.y); }`;

// The energy ring on the opening's rim: a band in its plane (a hot core on the rim, flames licking inwards) and a thin
// curtain along the stone's inner faces, both drawn from the opening's live size (uDPortalR: the slit, opening, open)
const RING_VERT = /* glsl */`
uniform vec2 uDPortalR;
attribute vec3 aRing;              // the angle round the rim, the place across the band (or along the curtain), which
varying vec3 vR;
void main() {
  vec2 cs = vec2(sin(aRing.x), cos(aRing.x)), R = max(uDPortalR, vec2(1e-3));
  vec2 P = R * cs, nr = normalize(cs / R);
  vec3 p = aRing.z < 0.5 ? vec3(P + nr * aRing.y * 0.24, 0.0) : vec3(P - nr * 0.02, aRing.y * 0.47);
  p.y += ${EB.toFixed(2)};
  vR = aRing;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const RING_FRAG = /* glsl */`
uniform float uTime, uOpen, uCrackle, uGain;
varying vec3 vR;
${NOISE_GLSL}
void main() {
  float a = vR.x / 6.2831853, s = vR.y;
  float n1 = dwNoise(vec2(a * 46.0 + uTime * 0.7, uTime * 1.9)), n2 = dwNoise(vec2(a * 15.0 - uTime * 0.33, 7.0 + uTime * 0.8));
  float n3 = dwNoise(vec2(a * 120.0 - uTime * 2.4, uTime * 3.1));
  vec3 col = mix(vec3(0.5, 0.12, 1.0), vec3(1.0, 0.07, 0.24), smoothstep(0.25, 0.75, n2));
  float I;
  if (vR.z < 0.5) {
    // across the rim (s: -1 inside .. 0 the rim .. +0.25 out): the core, and tongues reaching in as far as the noise lets
    float reach = 0.25 + 0.75 * n1 * (0.6 + 0.8 * n2);
    float tongue = s < 0.0 ? smoothstep(-reach, 0.0, s) : 1.0 - smoothstep(0.0, 0.25, s);
    float core = exp(-s * s * 160.0);
    I = tongue * (0.55 + 0.6 * n3) * 1.4 + core * (1.6 + 1.2 * n1);
    col = mix(col, vec3(1.0, 0.72, 0.95), core * 0.55);
  } else {
    // along the stone's inner face (s: -1 back .. +1 front): brightest at the opening's plane
    I = (1.0 - smoothstep(0.2, 1.0, abs(s))) * (0.4 + 0.8 * n3 * n1) * 1.3;
  }
  // the crackle as it opens: flickering bright arcs
  I *= 0.35 + 0.65 * uOpen;
  I += uCrackle * step(0.72, n3) * (2.0 + 4.0 * dwHash(vec2(floor(uTime * 24.0), floor(a * 40.0))));
  gl_FragColor = vec4(col * I * uGain, 1.0);
}`;
// the motes: sparks swirling round the rim, in front of the stone and behind it, a few drifting through
const MOTE_VERT = /* glsl */`
uniform vec2 uDPortalR;
uniform float uTime, uOpen, uCrackle, uScale;
attribute vec4 aM;                 // phase round the rim, how far out (rim = 1), across the plane (-1..1), its seed
varying float vA;
varying float vC;
void main() {
  float sd = aM.w, dir = fract(sd * 13.1) > 0.5 ? 1.0 : -1.0;
  float phi = 6.2831853 * (aM.x + uTime * (0.03 + 0.07 * fract(sd * 7.3)) * dir);
  float e = aM.y + 0.06 * sin(uTime * 1.3 + sd * 40.0) + uCrackle * 0.9 * fract(sd * 5.7);
  vec2 R = vec2(max(uDPortalR.x, 0.25), uDPortalR.y);
  vec3 p = vec3(R.x * sin(phi) * e, ${EB.toFixed(2)} + R.y * cos(phi) * e, aM.z * 1.1 + 0.25 * sin(uTime * 0.7 + sd * 20.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = clamp((0.035 + 0.06 * fract(sd * 3.1)) * uScale / max(-mv.z, 0.1), 1.0, 24.0);
  gl_Position = projectionMatrix * mv;
  vA = uOpen * (0.45 + 0.55 * sin(uTime * (2.0 + 3.0 * fract(sd * 9.7)) + sd * 50.0)) * (1.0 + 2.0 * uCrackle);
  vC = fract(sd * 3.7);
}`;
const MOTE_FRAG = /* glsl */`
uniform sampler2D uSpot;
varying float vA;
varying float vC;
void main() {
  float s = texture2D(uSpot, gl_PointCoord).r;
  vec3 col = vC < 0.45 ? vec3(0.6, 0.2, 1.0) : vC < 0.85 ? vec3(1.0, 0.12, 0.3) : vec3(1.0, 0.55, 0.15);
  gl_FragColor = vec4(col * s * max(vA, 0.0) * 2.2, 1.0);
}`;
// the braziers' fire: a witch-fire, ember red at the root, crimson, violet at its tips
const FLAME_VERT = /* glsl */`
attribute float aPh;
varying vec2 vUv;
varying float vPh;
void main() { vUv = uv; vPh = aPh; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FLAME_FRAG = /* glsl */`
uniform float uTime, uGain;
varying vec2 vUv;
varying float vPh;
${NOISE_GLSL}
void main() {
  float t = uTime + vPh * 17.0;
  float n = dwNoise(vec2(vUv.x * 4.0 + vPh, vUv.y * 3.0 - t * 2.3)) * 0.6 + dwNoise(vec2(vUv.x * 9.0, vUv.y * 7.0 - t * 4.2)) * 0.4;
  float w = 1.0 - abs(vUv.x - 0.5) * 2.0 / max(1.0 - vUv.y * 0.85, 0.05);
  float f = clamp(w * 1.4 - vUv.y * 1.05 + (n - 0.5) * 0.9, 0.0, 1.0) * smoothstep(0.0, 0.12, vUv.y + 0.05);
  vec3 col = mix(vec3(1.0, 0.22, 0.04), vec3(1.0, 0.1, 0.3), smoothstep(0.15, 0.55, vUv.y));
  col = mix(col, vec3(0.55, 0.15, 1.0), smoothstep(0.5, 0.95, vUv.y));
  col = mix(col, vec3(1.0, 0.8, 0.55), smoothstep(0.55, 1.0, f) * (1.0 - vUv.y));
  gl_FragColor = vec4(col * f * f * uGain, 1.0);
}`;

// ------------------------------------------------------------------ geometry
// a triangle list with per-triangle (or given) normals, UVs, the runes' attributes (stone) or the sigil's UVs (paving)
const NOUV = [-1, -1], Z4 = [0, 0, 0, 0];
class Mesher {
  constructor(kind = '') { this.kind = kind; this.p = []; this.n = []; this.uv = []; this.ra = []; this.ru = []; this.u1 = []; }
  tri(A, B, C, ta, tb, tc, o = null, nA = null, nB = null, nC = null) {
    this.p.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]);
    if (nA) this.n.push(...nA, ...nB, ...nC);
    else {
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      for (let i = 0; i < 3; i++) this.n.push(nx / l, ny / l, nz / l);
    }
    this.uv.push(ta[0], ta[1], tb[0], tb[1], tc[0], tc[1]);
    if (this.kind === 'rune') {
      const c = o?.cell ?? Z4;
      for (let i = 0; i < 3; i++) this.ra.push(c[0], c[1], c[2], c[3]);
      const a = o?.ra ?? NOUV, b = o?.rb ?? NOUV, d = o?.rc ?? NOUV;
      this.ru.push(a[0], a[1], b[0], b[1], d[0], d[1]);
    } else if (this.kind === 'pave') {
      // (the sigil's UVs: the dais's top, local a, b over SIGIL_S)
      for (const P of [A, B, C]) this.u1.push(P[0] / SIGIL_S + 0.5, 0.5 - P[2] / SIGIL_S);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.kind === 'rune') { g.setAttribute('aRune', new THREE.Float32BufferAttribute(this.ra, 4)); g.setAttribute('aRuneUv', new THREE.Float32BufferAttribute(this.ru, 2)); }
    if (this.kind === 'pave') g.setAttribute('uv1', new THREE.Float32BufferAttribute(this.u1, 2));
    g.computeBoundingSphere();
    return g;
  }
}

// a polygon's signed area (CCW positive) and its inward offset (mitre limited: no spikes at its sharp corners)
const areaOf = (P) => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += (P[j][0] - P[i][0]) * (P[j][1] + P[i][1]); return s / 2; };
function inset(P, d) {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i + n - 1) % n], p1 = P[i], p2 = P[(i + 1) % n];
    let e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e2x = p2[0] - p1[0], e2y = p2[1] - p1[1];
    const l1 = Math.hypot(e1x, e1y) || 1, l2 = Math.hypot(e2x, e2y) || 1; e1x /= l1; e1y /= l1; e2x /= l2; e2y /= l2;
    let bx = -e1y - e2y, by = e1x + e2x;
    const bl = Math.hypot(bx, by);
    if (bl < 1e-6) { bx = -e1y; by = e1x; } else { bx /= bl; by /= bl; }
    const m = Math.min(d / Math.max(bx * -e1y + by * e1x, 0.2), d * 2.5);
    out.push([p1[0] + bx * m, p1[1] + by * m]);
  }
  return out;
}

// A rough-hewn block: the polygon P (p, q) extruded along d from d0 to d1, its edges chamfered, its two faces bulging
// a little and not quite flat (a mason's hewn faces); frame maps (p, q, d) to the local (a, y, b). rune: the glyph on
// its faces ({ cell, gs, at }: the atlas cell, the glyph's size, its centre (p, q)); T the texture's scale
const FRAME_ARCH = (p, q, d) => [p, q, d];                 // the gate's plane: p = a, q = y, d = b
const FRAME_FLAT = (p, q, d) => [p, d, -q];               // a slab: p = a, q = -b, d = y (up)
const FRAME_SIDE = (p, q, d) => [-d, q, p];               // along the stair: p = b, q = y, d = -a
function block(M, P0, d0, d1, R, o = {}) {
  let P = P0;
  if (areaOf(P) < 0) P = P.slice().reverse();
  const fr = o.frame ?? FRAME_ARCH, c = o.ch ?? 0.035, T = 1 / 1.3, ou = R() * 4, ov = R() * 4, n = P.length;
  const Pi = inset(P, c), jit = o.jit ?? 0.014;
  const F = Pi.map(([p, q]) => fr(p, q, d1 + (R() - 0.5) * jit)), F1 = P.map(([p, q]) => fr(p, q, d1 - c));
  const B1 = P.map(([p, q]) => fr(p, q, d0 + c)), B = Pi.map(([p, q]) => fr(p, q, d0 - (R() - 0.5) * jit));
  let ca = 0, cq = 0;
  for (const [p, q] of Pi) { ca += p; cq += q; }
  ca /= n; cq /= n;
  const bul = (o.bulge ?? 0.022) * (0.6 + 0.8 * R());
  const cf = fr(ca, cq, d1 + bul), cb = fr(ca, cq, d0 - bul);
  const PF = [...Pi.map(([p, q]) => [p, q]), [ca, cq]];            // (the caps' own (p, q): their UVs, their runes)
  const capUV = (k) => [PF[k][0] * T + ou, PF[k][1] * T + ov];
  const ru = o.rune, rf = (k, back) => (ru ? [((back ? -1 : 1) * (PF[k][0] - ru.at[0])) / ru.gs + 0.5, (PF[k][1] - ru.at[1]) / ru.gs + 0.5] : NOUV);
  const of = ru ? { cell: ru.cell } : null;
  let s = 0;
  const sl = [0];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]); sl.push(s); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, u0 = sl[i] * T + ou, u1 = sl[i + 1] * T + ou;
    if (of) { of.ra = rf(n, false); of.rb = rf(i, false); of.rc = rf(j, false); }
    M.tri(cf, F[i], F[j], capUV(n), capUV(i), capUV(j), of);
    if (of) { of.ra = rf(n, true); of.rb = rf(j, true); of.rc = rf(i, true); }
    M.tri(cb, B[j], B[i], capUV(n), capUV(j), capUV(i), of);
    const pu = (k) => [P[k][0] * T + ou, P[k][1] * T + ov];
    M.tri(F[i], F1[i], F1[j], capUV(i), pu(i), pu(j)); M.tri(F[i], F1[j], F[j], capUV(i), pu(j), capUV(j));
    M.tri(B1[i], B[i], B[j], pu(i), capUV(i), capUV(j)); M.tri(B1[i], B[j], B1[j], pu(i), capUV(j), pu(j));
    M.tri(F1[i], B1[i], B1[j], [u0, (d1 - c) * T + ov], [u0, (d0 + c) * T + ov], [u1, (d0 + c) * T + ov]);
    M.tri(F1[i], B1[j], F1[j], [u0, (d1 - c) * T + ov], [u1, (d0 + c) * T + ov], [u1, (d1 - c) * T + ov]);
  }
}

// round things on the dais: a wall (outward, smooth), a 45 deg chamfer ring, a level ring (up)
const ARC = (r, a, y) => [r * Math.sin(a), y, r * Math.cos(a)];
function wallRing(M, r, y0, y1, segs, T = 1 / 1.3, rune = null) {
  for (let i = 0; i < segs; i++) {
    const a0 = i / segs * 2 * Math.PI, a1 = (i + 1) / segs * 2 * Math.PI, n0 = [Math.sin(a0), 0, Math.cos(a0)], n1 = [Math.sin(a1), 0, Math.cos(a1)];
    const P00 = ARC(r, a0, y0), P10 = ARC(r, a1, y0), P01 = ARC(r, a0, y1), P11 = ARC(r, a1, y1);
    const s0 = r * a0 * T, s1 = r * a1 * T;
    let o = null;
    if (rune) {
      // (each slot's glyph centred on its own arc: the segment's four corners share it)
      const slot = Math.floor((i + 0.5) / segs * rune.n), sc = (slot + 0.5) / rune.n * 2 * Math.PI * r, ga = (s) => (s - sc) / rune.gs + 0.5, gy = (y) => (y - rune.y) / rune.gs + 0.5;
      const cell = rune.cells[slot % rune.cells.length];
      o = { cell, A: [ga(r * a0), gy(y0)], B: [ga(r * a1), gy(y0)], C: [ga(r * a1), gy(y1)], D: [ga(r * a0), gy(y1)] };
    }
    M.tri(P00, P10, P11, [s0, y0 * T], [s1, y0 * T], [s1, y1 * T], o && { cell: o.cell, ra: o.A, rb: o.B, rc: o.C }, n0, n1, n1);
    M.tri(P00, P11, P01, [s0, y0 * T], [s1, y1 * T], [s0, y1 * T], o && { cell: o.cell, ra: o.A, rb: o.C, rc: o.D }, n0, n1, n0);
  }
}
function chamferRing(M, r, y, c, segs, T = 1 / 1.3) {
  for (let i = 0; i < segs; i++) {
    const a0 = i / segs * 2 * Math.PI, a1 = (i + 1) / segs * 2 * Math.PI, k = Math.SQRT1_2;
    const L0 = ARC(r, a0, y - c), L1 = ARC(r, a1, y - c), T0 = ARC(r - c, a0, y), T1 = ARC(r - c, a1, y);
    const n0 = [Math.sin(a0) * k, k, Math.cos(a0) * k], n1 = [Math.sin(a1) * k, k, Math.cos(a1) * k];
    M.tri(L0, L1, T1, [r * a0 * T, 0], [r * a1 * T, 0], [r * a1 * T, c * T], null, n0, n1, n1);
    M.tri(L0, T1, T0, [r * a0 * T, 0], [r * a1 * T, c * T], [r * a0 * T, c * T], null, n0, n1, n0);
  }
}
const paveUV = (P) => [P[0] / PAVE_S + 0.5, 0.5 - P[2] / PAVE_S];
function levelRing(M, r0, r1, y, segs) {
  const up = [0, 1, 0];
  for (let i = 0; i < segs; i++) {
    const a0 = i / segs * 2 * Math.PI, a1 = (i + 1) / segs * 2 * Math.PI;
    const O0 = ARC(r1, a0, y), O1 = ARC(r1, a1, y), I0 = ARC(r0, a0, y), I1 = ARC(r0, a1, y);
    M.tri(O0, O1, I1, paveUV(O0), paveUV(O1), paveUV(I1), null, up, up, up);
    if (r0 > 0) M.tri(O0, I1, I0, paveUV(O0), paveUV(I1), paveUV(I0), null, up, up, up);
  }
}

// ------------------------------------------------------------------ the portal
export class Portal {
  constructor(scene, opts = {}) {
    this.scene = scene;
    const S = this.S = portalSite();
    this.onOpen = null;
    this.night = opts.night ?? 0.35;      // (0 day .. 1 night: the opening's light on the stones and the halo; main.js may set it)
    this._open = 0; this.state = 0; this.t = 0; this.crackle = 0; this.prevD = null;
    this._cam = new THREE.Vector3(); this._prev = new THREE.Vector3(); this._c = new THREE.Vector3(...S.c); this._x = new THREE.Vector3();
    const R = rng(13077);
    const grp = this.group = new THREE.Group();
    grp.name = 'portal';
    grp.position.set(S.x, S.top, S.z); grp.rotation.y = Math.atan2(S.n[0], S.n[1]);
    grp.updateMatrixWorld(true);
    // the textures, the materials
    const glyphs = makeGlyphs(R, 14);
    const T = this.tex = { basalt: basaltTextures(R), wall: masonryTextures(R), runes: runeAtlas(R, glyphs), spot: spotTexture(), halo: haloTexture() };
    T.pave = paveTextures(R, glyphs);
    const U = this.U = { uPTime: { value: 0 }, uPOpen: { value: 0 }, uPCrackle: { value: 0 }, uPGlow: { value: 0 } };
    const mats = this.mats = {
      stone: stoneMaterial(T, U), pave: paveMaterial(T, U),
      wall: new THREE.MeshStandardMaterial({ map: T.wall.map, normalMap: T.wall.normal, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.92, metalness: 0 }),
      iron: new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.55, metalness: 0.75 }),
      ember: new THREE.MeshStandardMaterial({ color: 0x120604, emissive: 0xff4a12, emissiveIntensity: 2, roughness: 1 }),
    };
    // the stone, the paving, the retaining wall
    const MS = new Mesher('rune'), MP = new Mesher('pave'), MW = new Mesher();
    const add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; grp.add(m); return m; };
    this._arch(MS, R);
    this._dais(MS, MP, MW, R);
    this._braziers(MS, add, R);
    this.stoneMesh = add(MS.geometry(), mats.stone);
    add(MP.geometry(), mats.pave, false);
    add(MW.geometry(), mats.wall);
    this._effects();
    scene.add(grp);
    this._frame();
  }

  // ---- the gate: two pillars of four courses (the lowest a plinth, its inner edge the ellipse's bottom: the
  // threshold), thirteen voussoirs over the opening under a pointed arch, the keystone with its thorn, the imposts
  _arch(M, R) {
    const ea = EA - STONE_IN, eb = EB - STONE_IN;
    const E = (th) => [ea * Math.sin(th), EB + eb * Math.cos(th)];
    const thOfY = (y) => Math.acos(Math.max(-1, Math.min(1, (y - EB) / eb)));
    const cell = (k, w = 1) => [(k % 4) * 0.25, 1 - (Math.floor(k / 4) + 1) * 0.25, 0.25, w];
    const mirror = (P) => P.map(([a, y]) => [-a, y]).reverse();
    // pillars
    const ys = [-0.1, 0.62, 1.2, 1.76, YS];
    for (const side of [1, -1]) {
      for (let k = 0; k < 4; k++) {
        const y0 = ys[k], y1 = ys[k + 1], plinth = k === 0;
        const ao = AO + (plinth ? 0.12 : (R() - 0.5) * 0.05), t0 = thOfY(Math.max(y0, EB - eb)), t1 = thOfY(y1), m = plinth ? 8 : 4;
        let P = [[ao, y0], [ao + (plinth ? 0 : (R() - 0.5) * 0.04), y1]];
        for (let i = 0; i <= m; i++) P.push(E(t1 + (t0 - t1) * i / m));
        if (plinth) P.push([0, y0]);
        P = inset(P, JOINT);
        if (side < 0) P = mirror(P);
        const d = plinth ? 0.66 : 0.55 + (R() - 0.5) * 0.04;
        // the courses' faces: a rune on the middle one, cracks on the others (embers in them)
        const cx = side * (AO * 0.62 + 0.45), cy = (y0 + y1) / 2 + 0.04;
        const rune = k === 2 ? { cell: cell(1 + ((k + (side > 0 ? 5 : 9)) % 11), 0.9), gs: 0.42, at: [cx, cy] }
          : { cell: cell(12 + ((k + (side > 0 ? 0 : 2)) % 4), 0.85), gs: 1.05, at: [side * (AO * 0.55 + 0.3), cy] };
        block(M, P, -d, d, R, { rune, ch: 0.04 });
      }
      // the impost: a band at the springing, standing out
      let P = [[AO - 0.3, 2.1], [AO + 0.2, 2.1], [AO + 0.2, 2.48], [AO - 0.3, 2.48]];
      if (side < 0) P = mirror(P);
      block(M, P, -0.68, 0.68, R, { ch: 0.03 });
    }
    // the voussoirs: equal along the ellipse (the keystone wider), their joints square to it, out to the pointed arch
    const NS = 600, cum = new Float32Array(NS + 1), thv = (i) => -Math.PI / 2 + Math.PI * i / NS;
    for (let i = 1; i <= NS; i++) { const a = E(thv(i - 1)), b = E(thv(i)); cum[i] = cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]); }
    const thAt = (s) => { let lo = 0, hi = NS; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] < s) lo = mid; else hi = mid; } return thv(lo) + (thv(hi) - thv(lo)) * (s - cum[lo]) / Math.max(cum[hi] - cum[lo], 1e-9); };
    const NV = 13, WK = 1.4, unit = cum[NS] / (NV - 1 + WK), edges = [0];
    for (let i = 0; i < NV; i++) edges.push(edges[i] + (i === (NV - 1) / 2 ? unit * WK : unit));
    const XC = (AO * AO - (YAPEX - YS) ** 2) / (2 * AO), RHO = AO - XC;     // the right arc's centre (XC, YS), its radius
    const arcPt = (side, psi) => [side * (XC + RHO * Math.cos(psi)), YS + RHO * Math.sin(psi)];
    const PSI_TOP = Math.atan2(YAPEX - YS, -XC);
    // where the joint at th meets the outer arc (its angle psi on that side's arc)
    const outer = (th) => {
      if (Math.abs(th) < 1e-6) return { side: 1, psi: PSI_TOP };
      const side = th > 0 ? 1 : -1, [ax, ay] = E(th), nx = Math.sin(th) / ea, ny = Math.cos(th) / eb, nl = Math.hypot(nx, ny);
      const dx = nx / nl, dy = ny / nl, px = ax - side * XC, py = ay - YS, bq = dx * px + dy * py, cq = px * px + py * py - RHO * RHO;
      const t = -bq + Math.sqrt(Math.max(0, bq * bq - cq)), qx = ax + dx * t, qy = ay + dy * t;
      return { side, psi: Math.atan2(qy - YS, side * qx - XC) };
    };
    for (let i = 0; i < NV; i++) {
      const ta = thAt(edges[i]), tb = thAt(edges[i + 1]), key = i === (NV - 1) / 2;
      const P = [];
      for (let k = 0; k <= 4; k++) P.push(E(ta + (tb - ta) * k / 4));
      const oa = outer(ta), ob = outer(tb);
      if (key) {
        // over the apex: the thorn
        const pTop = Math.atan2(YAPEX - 0.06 - YS, -XC + 0.2);
        for (let k = 0; k <= 3; k++) P.push(arcPt(1, ob.psi + (pTop - ob.psi) * k / 3));
        P.push([0, YAPEX + CREST]);
        for (let k = 3; k >= 0; k--) P.push(arcPt(-1, oa.psi + (pTop - oa.psi) * k / 3));
      } else {
        for (let k = 0; k <= 3; k++) P.push(arcPt(ob.side, ob.psi + (oa.psi - ob.psi) * k / 3));
      }
      const Pj = inset(P, JOINT);
      const mid = E((ta + tb) / 2), on = outer((ta + tb) / 2), op = arcPt(on.side, on.psi);
      const at = key ? [0, (mid[1] + YAPEX) / 2 + 0.02] : [(mid[0] + op[0]) / 2, (mid[1] + op[1]) / 2];
      const d = key ? 0.53 : 0.45 + (R() - 0.5) * 0.04;
      const rune = { cell: cell(key ? 0 : 1 + (i * 5) % 11, key ? 1.2 : 0.95), gs: key ? 0.66 : 0.42, at };
      block(M, Pj, -d, d, R, { rune, ch: 0.035 });
    }
  }

  // ---- the dais (three round steps, the top riser carved with a band of runes), the terrace's paving, its coping
  // stones, its retaining wall down into the slope, the stair down it towards home
  _dais(M, MP, MW, R) {
    const S = this.S, segs = 96, lv = [-2 * STEP, -STEP, 0], ch = 0.035, ty = -3 * STEP;
    const cell = (k, w = 1) => [(k % 4) * 0.25, 1 - (Math.floor(k / 4) + 1) * 0.25, 0.25, w];
    const runeCells = []; for (let k = 1; k <= 11; k++) runeCells.push(cell(k, 0.8));
    for (let k = 0; k < 3; k++) {
      const r = STEP_R[k], top = lv[k], bot = k === 0 ? ty - 0.08 : top - STEP;
      wallRing(M, r, bot, top - ch, segs, 1 / 1.3, k === 2 ? { n: 24, gs: 0.13, y: (bot + top - ch) / 2, cells: runeCells } : null);
      chamferRing(M, r, top, ch, segs);
      levelRing(MP, k < 2 ? STEP_R[k + 1] - 0.01 : 0, r - ch, top, segs);
    }
    // the terrace: its paving, the coping round it (but where the stair comes up), the wall under the coping
    levelRing(MP, STEP_R[0] - 0.02, TERRACE_R - COPING + 0.01, ty, segs);
    // (the lowest ground under the wall and the stair: the stone goes down past it)
    const W2 = (a, b) => [S.x + S.u[0] * a + S.n[0] * b, S.z + S.u[1] * a + S.n[1] * b];
    const g = (a, b) => (GEO.H ? siteGround(S, ...W2(a, b)) : S.y - 3) - S.top;
    let low = 0;
    for (let i = 0; i < 72; i++) { const t = i / 72 * 2 * Math.PI; low = Math.min(low, g(Math.sin(t) * TERRACE_R, Math.cos(t) * TERRACE_R)); }
    const st = S.stair, yBot = Math.min(low, g(0, st.foot), g(-STAIR_W / 2, st.foot), g(STAIR_W / 2, st.foot)) - 0.6;
    this.yBot = yBot;
    wallRing(MW, TERRACE_R - 0.04, yBot, ty - 0.29, 128, 1 / 2.4);
    // (round from the stair's gap back to it: the landing, a little wider, lies over the gap's radial edges)
    const r0 = TERRACE_R - COPING, r1 = TERRACE_R + 0.06, ag = Math.asin((STAIR_W / 2 + 0.12) / r1), KC = 38;
    for (let k = 0; k < KC; k++) {
      const a0 = ag + (2 * Math.PI - 2 * ag) * k / KC, a1 = ag + (2 * Math.PI - 2 * ag) * (k + 1) / KC;
      const j = JOINT / r1, P = [];
      for (let i = 0; i <= 3; i++) { const a = a0 + j + (a1 - a0 - 2 * j) * i / 3; P.push([Math.sin(a) * r1, -Math.cos(a) * r1]); }
      for (let i = 3; i >= 0; i--) { const a = a0 + j + (a1 - a0 - 2 * j) * i / 3; P.push([Math.sin(a) * r0, -Math.cos(a) * r0]); }
      block(M, P, ty - 0.3, ty + (R() - 0.5) * 0.012, R, { frame: FRAME_FLAT, ch: 0.03, bulge: 0.01, jit: 0.006 });
    }
    // the stair: its landing (flush with the paving, over the wall's line), the steps, the cheeks either side
    const hw = STAIR_W / 2, rect = (a0, a1, b0, b1) => [[a0, -b0], [a1, -b0], [a1, -b1], [a0, -b1]];
    block(M, rect(-hw - 0.14, hw + 0.14, TERRACE_R - COPING - 0.02, st.b0), yBot, ty + 0.005, R, { frame: FRAME_FLAT, ch: 0.03, bulge: 0.004, jit: 0.004 });
    for (let k = 1; k <= st.n; k++) {
      const b0 = st.b0 + (k - 1) * RUN - 0.04, b1 = st.b0 + k * RUN;
      block(M, rect(-hw, hw, b0, b1), yBot, ty - k * RISE, R, { frame: FRAME_FLAT, ch: 0.03, bulge: 0.006, jit: 0.006 });
    }
    const cb0 = TERRACE_R - 0.35, ce = st.foot + 0.05, ctop0 = ty + CHEEK, ctop1 = ty - st.n * RISE + CHEEK;
    for (const side of [1, -1]) {
      const P = [[cb0, yBot], [ce, yBot], [ce, ctop1], [st.b0, ctop0], [cb0, ctop0]];
      const a0 = side * hw, a1 = side * (hw + 0.34);
      block(M, P, -Math.max(a0, a1), -Math.min(a0, a1), R, { frame: FRAME_SIDE, ch: 0.035 });
      // a newel at the foot
      block(M, rect(side * hw - 0.04, side * (hw + 0.42), ce - 0.42, ce + 0.04), yBot, ctop1 + 0.3, R, { frame: FRAME_FLAT, ch: 0.05, bulge: 0.05 });
    }
  }

  // ---- two braziers on the terrace, either side of the gate: a stone pedestal, an iron bowl on three legs with thorns
  // round its rim, its embers and a witch-fire
  _braziers(MS, add, R) {
    const iron = [], ember = [], flame = [], ty = -3 * STEP;
    for (const side of [1, -1]) {
      const a = side * BRAZIER_A, y0 = ty + 0.5;
      block(MS, [[a - 0.28, -0.28], [a + 0.28, -0.28], [a + 0.28, 0.28], [a - 0.28, 0.28]], ty - 0.05, y0, R, { frame: FRAME_FLAT, ch: 0.04, bulge: 0.01 });
      const bowl = new THREE.LatheGeometry([[0.02, 0], [0.16, 0.02], [0.27, 0.1], [0.33, 0.22], [0.36, 0.27], [0.33, 0.28], [0.29, 0.2], [0.2, 0.12], [0.02, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
      bowl.translate(a, y0 + 0.36, 0); iron.push(bowl);
      for (let k = 0; k < 3; k++) {
        const t = k / 3 * Math.PI * 2 + 0.4, leg = new THREE.BoxGeometry(0.035, 0.42, 0.035);
        leg.rotateZ(0.2); leg.rotateY(t); leg.translate(a + Math.cos(t) * 0.17, y0 + 0.2, Math.sin(t) * 0.17); iron.push(leg);
      }
      for (let k = 0; k < 8; k++) {
        const t = k / 8 * Math.PI * 2, sp = new THREE.ConeGeometry(0.022, 0.16, 4);
        sp.translate(0, 0.08, 0); sp.rotateZ(-0.35); sp.rotateY(-t); sp.translate(a + Math.cos(t) * 0.35, y0 + 0.36 + 0.27, Math.sin(t) * 0.35); iron.push(sp);
      }
      const coals = new THREE.CircleGeometry(0.29, 12); coals.rotateX(-Math.PI / 2); coals.translate(a, y0 + 0.36 + 0.2, 0); ember.push(coals);
      for (let k = 0; k < 3; k++) {
        const q = new THREE.PlaneGeometry(0.62, 1.05); q.translate(0, 0.5, 0); q.rotateY(k * Math.PI / 3); q.translate(a, y0 + 0.36 + 0.18, 0);
        q.setAttribute('aPh', new THREE.Float32BufferAttribute(new Array(q.attributes.position.count).fill(side > 0 ? 0.13 : 0.71), 1));
        flame.push(q);
      }
    }
    const merge = (list) => { const g = mergeAll(list); g.computeBoundingSphere(); return g; };
    add(merge(iron), this.mats.iron);
    add(merge(ember), this.mats.ember, false);
    this.flameMat = new THREE.ShaderMaterial({ vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG, uniforms: { uTime: { value: 0 }, uGain: { value: 1.6 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.flames = new THREE.Mesh(merge(flame), this.flameMat);
    this.flames.renderOrder = 2;
    this.group.add(this.flames);
  }

  // ---- the opening's own effects: the energy ring on its rim, the motes round it, the halo
  _effects() {
    const segs = 192, rp = [], ri = [];
    let v = 0;
    for (const [kind, s0, s1] of [[0, -1, 0.25], [1, -1, 1]]) {
      for (let i = 0; i <= segs; i++) { const a = i / segs * Math.PI * 2; rp.push(a, s0, kind, a, s1, kind); }
      for (let i = 0; i < segs; i++) { const k = v + i * 2; ri.push(k, k + 1, k + 3, k, k + 3, k + 2); }
      v += (segs + 1) * 2;
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('aRing', new THREE.Float32BufferAttribute(rp, 3));
    rg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(rp.length), 3));   // (placed by the shader)
    rg.setIndex(ri);
    rg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, EB, 0), EB + 0.6);
    const D = DW.uniforms;
    this.ringU = { uDPortalR: D.uDPortalR, uTime: { value: 0 }, uOpen: { value: 0 }, uCrackle: { value: 0 }, uGain: { value: 1.8 } };
    this.ringMat = new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: this.ringU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.ring = new THREE.Mesh(rg, this.ringMat);
    this.ring.renderOrder = 3; this.ring.frustumCulled = true;
    this.group.add(this.ring);
    // the motes
    const R = rng(7130), NM = 260, mp = [];
    for (let i = 0; i < NM; i++) {
      const through = R() < 0.12;
      mp.push(R(), through ? 0.2 + R() * 0.7 : 0.98 + R() * R() * 0.6, through ? (R() - 0.5) * 2 : (R() < 0.5 ? -1 : 1) * (0.45 + R() * 0.55), R());
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('aM', new THREE.Float32BufferAttribute(mp, 4));
    mg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NM * 3), 3));
    mg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, EB, 0), EB * 1.6 + 1.5);
    this.moteU = { uDPortalR: D.uDPortalR, uTime: { value: 0 }, uOpen: { value: 0 }, uCrackle: { value: 0 }, uScale: { value: 500 }, uSpot: { value: this.tex.spot } };
    this.moteMat = new THREE.ShaderMaterial({ vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, uniforms: this.moteU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.motes = new THREE.Points(mg, this.moteMat);
    this.motes.renderOrder = 4;
    // (the points' size in pixels: the drawing buffer's height and the lens)
    const _sz = new THREE.Vector2();
    this.motes.onBeforeRender = (renderer, scene, camera) => { renderer.getDrawingBufferSize(_sz); this.moteU.uScale.value = camera.projectionMatrix.elements[5] * _sz.y * 0.5; };
    this.group.add(this.motes);
    // the halo: a soft ring of light round the gate (a sprite: it faces the eye)
    this.haloMat = new THREE.SpriteMaterial({ map: this.tex.halo, color: 0x9a3cff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    this.halo = new THREE.Sprite(this.haloMat);
    this.halo.position.set(0, EB + 0.2, 0); this.halo.scale.set(8.5, 10.5, 1); this.halo.renderOrder = 1;
    this.group.add(this.halo);
  }

  // the opening's frame and size in the shared uniforms (the post pass, the sky, the embers read them): every frame
  _frame() {
    const u = DW.uniforms, S = this.S;
    u.uDPortalC.value.set(S.c[0], S.c[1], S.c[2]);
    u.uDPortalN.value.set(S.n[0], 0, S.n[1]);
    u.uDPortalU.value.set(S.u[0], 0, S.u[1]);
    u.uDPortalV.value.set(0, 1, 0);
    u.uDPortalR.value.set(SLIT + (EA - SLIT) * ease(this._open), EB);
  }

  get site() { return this.S; }
  get openness() { return this._open; }

  // every frame: the opening (by the eye's distance), its effects, and whether the eye has just stepped through it
  // ('enter' from this world, 'leave' from the other; null otherwise)
  update(dt, camera) {
    dt = Math.min(Math.max(dt || 0, 0), 0.25);
    this.t += dt;
    const cam = camera.getWorldPosition(this._cam), C = this._c, S = this.S, dist = cam.distanceTo(C);
    // (V135: in the dream world this gate sleeps - it neither opens nor is stepped through: suppress)
    if (this.state <= 0 && dist < OPEN_AT && !this.suppress) { this.state = 1; this.crackle = 1; if (this.onOpen) this.onOpen(); }
    else if (this.state === 1 && (dist > CLOSE_AT || this.suppress)) this.state = -1;
    if (this.state === 1) this._open = Math.min(1, this._open + dt / OPEN_S);
    else if (this.state === -1) { this._open = Math.max(0, this._open - dt / CLOSE_S); if (this._open === 0) this.state = 0; }
    this.crackle = Math.max(0, this.crackle - dt / 1.8);
    this._frame();
    // the effects
    const o = this._open, t = this.t, flick = this.crackle > 0 ? this.crackle * (0.35 + 0.65 * ((Math.sin(t * 61) * Math.sin(t * 37.3) > 0) ? 1 : 0.25)) : 0;
    const U = this.U, night = Math.max(0, Math.min(1, this.night));
    U.uPTime.value = t; U.uPOpen.value = o; U.uPCrackle.value = flick; U.uPGlow.value = (0.9 + 2.2 * night) * (0.15 + 0.85 * o) + 3 * flick;
    const hue = 0.5 + 0.5 * Math.sin(t * 0.42), pulse = (0.5 + 0.5 * Math.sin(t * 1.25)) * (0.4 + 0.6 * o) + 3 * flick;
    this.mats.pave.emissive.setRGB(0.46 + 0.54 * hue, 0.1 - 0.04 * hue, 1.0 - 0.8 * hue).multiplyScalar(0.25 + 0.75 * pulse);
    this.mats.ember.emissiveIntensity = 1.6 + 0.6 * Math.sin(t * 5.3) * Math.sin(t * 3.1 + 1);
    this.flameMat.uniforms.uTime.value = t;
    this.ringU.uTime.value = t; this.ringU.uOpen.value = o; this.ringU.uCrackle.value = flick;
    this.moteU.uTime.value = t; this.moteU.uOpen.value = o; this.moteU.uCrackle.value = this.crackle;
    this.haloMat.opacity = (0.06 + 0.22 * night) * (0.15 + 0.85 * o) + 0.25 * flick;
    // (out of sight far off: the fire, the motes and the halo; the gate and its slit stay)
    this.flames.visible = dist < 350; this.motes.visible = o > 0.01 && dist < 220; this.halo.visible = dist < 900;
    // the step through: the eye's side of the opening's plane changed since the last frame, where it crossed it within
    // the open ellipse (a jump of more than 5 m - a teleport, a view from the menu - is no step)
    let ev = null;
    const d = this._x.copy(cam).sub(C).dot(DW.uniforms.uDPortalN.value);
    if (this.prevD !== null && (d >= 0) !== (this.prevD >= 0) && cam.distanceTo(this._prev) <= 5) {
      const X = this._x.copy(this._prev).lerp(cam, this.prevD / (this.prevD - d)).sub(C), Rr = DW.uniforms.uDPortalR.value;
      const ex = (X.x * S.u[0] + X.z * S.u[1]) / Rr.x, ey = X.y / Rr.y;
      if (o > 0.9 && ex * ex + ey * ey < 1 && !this.suppress) ev = DW.world === 0 ? 'enter' : 'leave';
    }
    this._prev.copy(cam); this.prevD = d;
    return ev;
  }

  // ---- for the collision world (collision.js Box arguments): the pillars solid; the terrace's rim and the stair's
  // steps solid only to those below them (a box's top is its stone's: who stands on it walks over it); the cheeks
  colliders() {
    const S = this.S, out = [], st = S.stair, ty = S.top - 3 * STEP, deep = S.top + this.yBot - 1;
    const W2 = (a, b) => [S.x + S.u[0] * a + S.n[0] * b, S.z + S.u[1] * a + S.n[1] * b];
    // (a box's rotation: its width along the local direction (ta, tb))
    const rotOf = (ta, tb) => { const wx = S.u[0] * ta + S.n[0] * tb, wz = S.u[1] * ta + S.n[1] * tb; return Math.atan2(-wz, wx); };
    const box = (a, b, hw, hd, ta, tb, y0, y1, tag = 'portal') => { const [x, z] = W2(a, b); out.push({ x, z, hw, hd, rot: rotOf(ta, tb), y0, y1, tag }); };
    // the pillars (from the opening's narrow foot out: its ellipse at |a| = 1.12 is ~0.75 m high)
    for (const s of [-1, 1]) box(s * (PIL_IN + AO + 0.12) / 2, 0, (AO + 0.12 - PIL_IN) / 2, 0.68, 1, 0, S.top - 1, S.top + YAPEX + CREST);
    // the terrace's rim: a ring of boxes inside the wall's face, but where the stair comes up
    const K = 36, hwk = TERRACE_R * Math.tan(Math.PI / K) + 0.05;
    for (let k = 0; k < K; k++) {
      const al = (k + 0.5) / K * 2 * Math.PI, r = TERRACE_R - 0.28, a = r * Math.sin(al), b = r * Math.cos(al);
      if (b > 0 && Math.abs(a) - hwk * Math.abs(Math.cos(al)) < STAIR_W / 2 + 0.1) continue;
      box(a, b, hwk, 0.28, Math.cos(al), -Math.sin(al), deep, ty);
    }
    // the steps (each as high as its tread), the cheeks (to their parapets' tops), the braziers
    for (let k = 1; k <= st.n; k++) box(0, st.b0 + (k - 0.5) * RUN, STAIR_W / 2, RUN / 2, 1, 0, deep, ty - k * RISE);
    const cb0 = TERRACE_R - 0.35, ce = st.foot + 0.05, top = (b) => ty + CHEEK - Math.max(0, b - st.b0) * RISE / RUN;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const b0 = cb0 + (ce - cb0) * i / 3, b1 = cb0 + (ce - cb0) * (i + 1) / 3;
        box(s * (STAIR_W / 2 + 0.17), (b0 + b1) / 2, (b1 - b0) / 2, 0.17, 0, 1, deep, top(b0));
      }
      box(s * (STAIR_W / 2 + 0.19), ce - 0.19, 0.23, 0.23, 1, 0, deep, ty - st.n * RISE + CHEEK + 0.3);
      box(s * BRAZIER_A, 0, 0.36, 0.36, 1, 0, deep, ty + 1.3);
    }
    return out;
  }
  // the walkable stone's height at (x, z) (null off it: the ground's own there): the dais's steps, the threshold under
  // the opening (the ellipse's bottom), the terrace, the stair
  groundAt(x, z) {
    const S = this.S, dx = x - S.x, dz = z - S.z, a = dx * S.u[0] + dz * S.u[1], b = dx * S.n[0] + dz * S.n[1], r2 = a * a + b * b;
    if (r2 <= STEP_R[0] * STEP_R[0]) {
      const ea = EA - STONE_IN, eb = EB - STONE_IN;
      if (Math.abs(b) < 0.66 && Math.abs(a) < PIL_IN) return S.top + EB - eb * Math.sqrt(Math.max(0, 1 - (a / ea) ** 2));
      return S.top - (r2 <= STEP_R[2] ** 2 ? 0 : r2 <= STEP_R[1] ** 2 ? STEP : 2 * STEP);
    }
    const ty = S.top - 3 * STEP;
    if (r2 <= (TERRACE_R + 0.06) ** 2) return ty;
    const st = S.stair;
    if (Math.abs(a) <= STAIR_W / 2 && b > 0 && b < st.foot) return b < st.b0 ? ty : ty - Math.min(st.n, Math.floor((b - st.b0) / RUN) + 1) * RISE;
    return null;
  }
  // the box over the walkable stone (a height region's: collision.js addRegion)
  get bbox() {
    const S = this.S, L = TERRACE_R + 0.3, F = S.stair.foot + 0.5, xs = [], zs = [];
    for (const [a, b] of [[-L, -L], [L, -L], [L, F], [-L, F]]) { xs.push(S.x + S.u[0] * a + S.n[0] * b); zs.push(S.z + S.u[1] * a + S.n[1] * b); }
    return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  }
  // all of it into a collision world (collision.js): the boxes, and the stone's height as a region over the ground's
  register(world) {
    for (const c of this.colliders()) world.addStatic(new world.Box(c.x, c.z, c.hw, c.hd, c.rot, c.y0, c.y1, c.tag));
    const bb = this.bbox;
    world.addRegion(bb.x0, bb.x1, bb.z0, bb.z1, 0, (x, z) => this.groundAt(x, z) ?? world.terrainFn(x, z));
  }

  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    for (const m of [...Object.values(this.mats), this.flameMat, this.ringMat, this.moteMat, this.haloMat]) m.dispose();
    const T = this.tex;
    for (const t of [T.basalt.map, T.basalt.normal, T.wall.map, T.wall.normal, T.runes, T.spot, T.halo, T.pave.map, T.pave.normal, T.pave.sigil]) t.dispose();
  }
}

// merge non-indexed copies of a few geometries (position, normal, uv; aPh where all have it)
function mergeAll(list) {
  const G = list.map(g => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'aPh']) {
    if (!G.every(g => g.attributes[name])) continue;
    const size = G[0].attributes[name].itemSize, arr = new Float32Array(G.reduce((s, g) => s + g.attributes[name].count * size, 0));
    let o = 0;
    for (const g of G) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
}
