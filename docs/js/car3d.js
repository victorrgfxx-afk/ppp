// Nissan Patrol 3D (stilizat dupa Y61, fara sigle) din cardul principal, desenat cu WebGL in aceeasi
// estetica "crom de studio" ca restul interfetei. Masina se roteste lent; o poti roti cu mouse-ul / degetul.
// La accelerare (pedala din DDE) rotile patineaza si scot flacari pixelate, fum si scantei.
// Fara date: tine apasat pe masina = "turatie". Fara WebGL: silueta SVG statica.
// Geometria e generata procedural (cutii rotunjite, profil lateral extrudat, corpuri de revolutie).

const TAU = Math.PI * 2;
export const MAT = { paint: 0, glass: 1, rubber: 2, chrome: 3, trim: 4, head: 5, tail: 6, amber: 7, void: 8 };

// metri; x = inainte, y = sus, z = dreapta. Ampatament 2,97 m si ecartament 1,60 m ca la Y61.
export const DIM = { XF: 1.55, XR: -1.42, ZW: 0.8, WR: 0.4, ARCH: 0.5, SILL: 0.5 };
export const BOX = [[-2.78, 0, -1.16], [2.48, 1.95, 1.16]];
export const WHEELS = [
  { x: DIM.XF, z: -DIM.ZW, rear: false },
  { x: DIM.XF, z: DIM.ZW, rear: false },
  { x: DIM.XR, z: -DIM.ZW, rear: true },
  { x: DIM.XR, z: DIM.ZW, rear: true },
];

// ---------- geometrie ----------
export class Mesh {
  constructor() {
    this.p = [];
    this.n = [];
    this.m = [];
    this.i = [];
  }
  get count() {
    return this.p.length / 3;
  }
  v(x, y, z, nx, ny, nz, m) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.m.push(m);
    return this.count - 1;
  }
  q(a, b, c, d) {
    this.i.push(a, b, c, a, c, d);
  }
  t(a, b, c) {
    this.i.push(a, b, c);
  }
}

const n2 = (x, y) => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const n3 = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const sstep = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Transforma pozitiile cu f si normalele cu cofactorul jacobianului (numeric): merge si pentru deformari.
export function deform(M, from, f) {
  const e = 1e-4;
  for (let k = from; k < M.count; k++) {
    const o = k * 3;
    const x = M.p[o];
    const y = M.p[o + 1];
    const z = M.p[o + 2];
    const P = f(x, y, z);
    const X = f(x + e, y, z);
    const Y = f(x, y + e, z);
    const Z = f(x, y, z + e);
    const a = [X[0] - P[0], X[1] - P[1], X[2] - P[2]];
    const b = [Y[0] - P[0], Y[1] - P[1], Y[2] - P[2]];
    const c = [Z[0] - P[0], Z[1] - P[1], Z[2] - P[2]];
    const bc = cross(b, c);
    const ca = cross(c, a);
    const ab = cross(a, b);
    const nx = M.n[o];
    const ny = M.n[o + 1];
    const nz = M.n[o + 2];
    const N = n3([bc[0] * nx + ca[0] * ny + ab[0] * nz, bc[1] * nx + ca[1] * ny + ab[1] * nz, bc[2] * nx + ca[2] * ny + ab[2] * nz]);
    M.p[o] = P[0];
    M.p[o + 1] = P[1];
    M.p[o + 2] = P[2];
    M.n[o] = N[0];
    M.n[o + 1] = N[1];
    M.n[o + 2] = N[2];
  }
}
const move = (dx, dy, dz) => (x, y, z) => [x + dx, y + dy, z + dz];
const rotZ = (a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return (x, y, z) => [x * c - y * s, x * s + y * c, z];
};
const chain = (...fs) => (x, y, z) => fs.reduce((p, f) => f(p[0], p[1], p[2]), [x, y, z]);

// Cutie cu muchii si colturi rotunjite (raza r), esantionata uniform pe unghi in zona rotunjita.
export function rbox(M, c, h, r, mat, seg = 3) {
  const from = M.count;
  r = Math.max(0, Math.min(r, h[0], h[1], h[2]));
  const ax = (H) => {
    const a = [];
    for (let k = seg; k >= 0; k--) a.push(-(H - r + r * Math.tan(((k / seg) * Math.PI) / 4)));
    for (let k = 0; k <= seg; k++) a.push(H - r + r * Math.tan(((k / seg) * Math.PI) / 4));
    return a;
  };
  const A = [ax(h[0]), ax(h[1]), ax(h[2])];
  for (let axis = 0; axis < 3; axis++) {
    for (const s of [-1, 1]) {
      const u = (axis + 1) % 3;
      const w = (axis + 2) % 3;
      const U = A[u];
      const W = A[w];
      const base = M.count;
      for (let i = 0; i < U.length; i++) {
        for (let j = 0; j < W.length; j++) {
          const q = [0, 0, 0];
          q[axis] = s * h[axis];
          q[u] = U[i];
          q[w] = W[j];
          const inner = q.map((v, k) => Math.max(-(h[k] - r), Math.min(h[k] - r, v)));
          let d = [q[0] - inner[0], q[1] - inner[1], q[2] - inner[2]];
          const l = Math.hypot(d[0], d[1], d[2]);
          if (l < 1e-9) {
            d = [0, 0, 0];
            d[axis] = s;
          } else d = [d[0] / l, d[1] / l, d[2] / l];
          M.v(c[0] + inner[0] + d[0] * r, c[1] + inner[1] + d[1] * r, c[2] + inner[2] + d[2] * r, d[0], d[1], d[2], mat);
        }
      }
      for (let i = 0; i < U.length - 1; i++) {
        for (let j = 0; j < W.length - 1; j++) {
          const a = base + i * W.length + j;
          M.q(a, a + W.length, a + W.length + 1, a + 1);
        }
      }
    }
  }
  return from;
}

// Triangulare "ear clipping" pentru un poligon simplu, sens trigonometric.
export function earcut(pts) {
  const idx = pts.map((_, i) => i);
  const tris = [];
  const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (idx.length > 3 && guard++ < 20000) {
    let cut = -1;
    for (let k = 0; k < idx.length && cut < 0; k++) {
      const i0 = idx[(k + idx.length - 1) % idx.length];
      const i1 = idx[k];
      const i2 = idx[(k + 1) % idx.length];
      const a = pts[i0];
      const b = pts[i1];
      const c = pts[i2];
      if (area(a, b, c) <= 1e-12) continue;
      let ok = true;
      for (const j of idx) {
        if (j === i0 || j === i1 || j === i2) continue;
        const p = pts[j];
        if ((p[0] === a[0] && p[1] === a[1]) || (p[0] === b[0] && p[1] === b[1]) || (p[0] === c[0] && p[1] === c[1])) continue;
        if (area(a, b, p) >= 0 && area(b, c, p) >= 0 && area(c, a, p) >= 0) {
          ok = false;
          break;
        }
      }
      if (ok) cut = k;
    }
    if (cut < 0) cut = 0; // poligon degenerat: taiem oricum, ca sa nu ramanem blocati
    tris.push(idx[(cut + idx.length - 1) % idx.length], idx[cut], idx[(cut + 1) % idx.length]);
    idx.splice(cut, 1);
  }
  if (idx.length === 3) tris.push(idx[0], idx[1], idx[2]);
  return tris;
}

// Rotunjeste colturile unui poligon: puncte [x, y, raza]; raza 0 = colt lasat ascutit.
export function fillet(pts) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const r = p[2] || 0;
    if (!r) {
      out.push([p[0], p[1]]);
      continue;
    }
    const a = pts[(i + n - 1) % n];
    const b = pts[(i + 1) % n];
    const u1 = n2(a[0] - p[0], a[1] - p[1]);
    const u2 = n2(b[0] - p[0], b[1] - p[1]);
    const half = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1]))) / 2;
    if (half < 1e-3 || half > Math.PI / 2 - 1e-3) {
      out.push([p[0], p[1]]);
      continue;
    }
    const t = r / Math.tan(half);
    const bis = n2(u1[0] + u2[0], u1[1] + u2[1]);
    const cd = r / Math.sin(half);
    const c = [p[0] + bis[0] * cd, p[1] + bis[1] * cd];
    const a1 = Math.atan2(p[1] + u1[1] * t - c[1], p[0] + u1[0] * t - c[0]);
    let d = Math.atan2(p[1] + u2[1] * t - c[1], p[0] + u2[0] * t - c[0]) - a1;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    const steps = Math.max(2, Math.ceil(Math.abs(d) / 0.22));
    for (let s = 0; s <= steps; s++) {
      const ang = a1 + (d * s) / steps;
      out.push([c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r]);
    }
  }
  return out;
}

// Arcada de roata in profilul lateral: de la spate la fata, pe deasupra rotii.
function arch(xc, yc, R, yb, n = 22) {
  const dx = Math.sqrt(R * R - (yb - yc) * (yb - yc));
  const a0 = Math.atan2(yb - yc, -dx);
  const a1 = Math.atan2(yb - yc, dx);
  const pts = [[xc - dx, yb, 0]];
  for (let k = 1; k < n; k++) {
    const a = a0 + ((a1 - a0) * k) / n;
    pts.push([xc + R * Math.cos(a), yc + R * Math.sin(a), 0]);
  }
  pts.push([xc + dx, yb, 0]);
  return pts;
}

// Extrudeaza un profil (x, y) pe z in [-W, W], cu muchiile perimetrului rotunjite (raza r).
export function extrude(M, poly, W, r, mat, seg = 3) {
  const from = M.count;
  const n = poly.length;
  r = Math.min(r, W);
  const info = poly.map((p, i) => {
    const a = poly[(i + n - 1) % n];
    const b = poly[(i + 1) % n];
    const e1 = n2(p[0] - a[0], p[1] - a[1]);
    const e2 = n2(b[0] - p[0], b[1] - p[1]);
    const m1 = [e1[1], -e1[0]];
    const m2 = [e2[1], -e2[0]];
    const dd = Math.max(0.2, 1 + m1[0] * m2[0] + m1[1] * m2[1]);
    return { m: [(m1[0] + m2[0]) / dd, (m1[1] + m2[1]) / dd], na: n2(m1[0] + m2[0], m1[1] + m2[1]) };
  });
  const ring = (theta, side) => {
    const st = Math.sin(theta);
    const ct = Math.cos(theta);
    const k = r * (1 - st);
    return poly.map((p, i) => M.v(p[0] - info[i].m[0] * k, p[1] - info[i].m[1] * k, side * (W - r + r * ct), info[i].na[0] * st, info[i].na[1] * st, side * ct, mat));
  };
  const rings = [];
  for (let k = 0; k <= seg; k++) rings.push(ring(((k / seg) * Math.PI) / 2, 1));
  for (let k = seg; k >= 0; k--) rings.push(ring(((k / seg) * Math.PI) / 2, -1));
  for (let R = 0; R < rings.length - 1; R++) {
    const A = rings[R];
    const B = rings[R + 1];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      M.q(A[i], B[i], B[j], A[j]);
    }
  }
  const inset = poly.map((p, i) => [p[0] - info[i].m[0] * r, p[1] - info[i].m[1] * r]);
  const tris = earcut(inset);
  for (const side of [1, -1]) {
    const base = M.count;
    for (const p of inset) M.v(p[0], p[1], side * W, 0, 0, side, mat);
    for (let t = 0; t < tris.length; t += 3) M.t(base + tris[t], base + tris[t + 1], base + tris[t + 2]);
  }
  return from;
}

// Corp de revolutie in jurul axei z: profil [r, z]; normala = tangenta rotita (spre exterior daca
// profilul e parcurs corect). Punctele duble marcheaza muchii ascutite.
export function lathe(M, prof, segs, mat, a0 = 0, a1 = TAU) {
  const from = M.count;
  const np = prof.length;
  const same = (a, b) => a && b && Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
  const nrm = prof.map((p, k) => {
    let a = prof[Math.max(0, k - 1)];
    let b = prof[Math.min(np - 1, k + 1)];
    if (same(p, prof[k + 1])) b = p;
    else if (same(p, prof[k - 1])) a = p;
    const v = n2(b[0] - a[0], b[1] - a[1]);
    return [v[1], -v[0]];
  });
  for (let j = 0; j <= segs; j++) {
    const a = a0 + ((a1 - a0) * j) / segs;
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let k = 0; k < np; k++) M.v(prof[k][0] * c, prof[k][0] * s, prof[k][1], nrm[k][0] * c, nrm[k][0] * s, nrm[k][1], mat);
  }
  for (let j = 0; j < segs; j++) {
    for (let k = 0; k < np - 1; k++) {
      const a = from + j * np + k;
      M.q(a, a + np, a + np + 1, a + 1);
    }
  }
  return from;
}

// Dreptunghi rotunjit 2D (sens trigonometric) cu normale: [x, y, nx, ny].
function rrect2(cx, cy, hx, hy, r, segs = 3) {
  const out = [];
  const corners = [
    [hx - r, hy - r, 0],
    [-(hx - r), hy - r, Math.PI / 2],
    [-(hx - r), -(hy - r), Math.PI],
    [hx - r, -(hy - r), 1.5 * Math.PI],
  ];
  for (const [ox, oy, a0] of corners) {
    for (let k = 0; k <= segs; k++) {
      const a = a0 + ((k / segs) * Math.PI) / 2;
      out.push([cx + ox + r * Math.cos(a), cy + oy + r * Math.sin(a), Math.cos(a), Math.sin(a)]);
    }
  }
  return out;
}

// Mătură o sectiune [rho, z, nrho, nz] de-a lungul unui arc in planul x-y (aripile late ale rotilor).
function sweepArc(M, cx, cy, a0, a1, steps, sec, side, mat) {
  const from = M.count;
  const ns = sec.length;
  for (let j = 0; j <= steps; j++) {
    const a = a0 + ((a1 - a0) * j) / steps;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    for (const [rho, z, nr, nz] of sec) M.v(cx + rho * ca, cy + rho * sa, side * z, nr * ca, nr * sa, side * nz, mat);
  }
  for (let j = 0; j < steps; j++) {
    for (let k = 0; k < ns; k++) {
      const a = from + j * ns + k;
      const b = from + j * ns + ((k + 1) % ns);
      M.q(a, b, b + ns, a + ns);
    }
  }
  let mr = 0;
  let mz = 0;
  for (const s of sec) {
    mr += s[0] / ns;
    mz += s[1] / ns;
  }
  const dir = Math.sign(a1 - a0);
  for (const [a, sg] of [
    [a0, -1],
    [a1, 1],
  ]) {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const tx = -sa * dir * sg;
    const ty = ca * dir * sg;
    const base = M.count;
    M.v(cx + mr * ca, cy + mr * sa, side * mz, tx, ty, 0, mat);
    for (const [rho, z] of sec) M.v(cx + rho * ca, cy + rho * sa, side * z, tx, ty, 0, mat);
    for (let k = 0; k < ns; k++) M.t(base, base + 1 + k, base + 1 + ((k + 1) % ns));
  }
}

function catmull(pts, sub) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < sub; k++) {
      const t = k / sub;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([0, 1, 2].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

// Tub de-a lungul unei curbe (snorkel), cu cadre transportate paralel.
function tube(M, pts, rad, sides, mat) {
  const P = catmull(pts, 6);
  const from = M.count;
  let N = null;
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)];
    const b = P[Math.min(P.length - 1, i + 1)];
    const T = n3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    if (!N) N = n3(cross(T, Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    else {
      const d = N[0] * T[0] + N[1] * T[1] + N[2] * T[2];
      N = n3([N[0] - T[0] * d, N[1] - T[1] * d, N[2] - T[2] * d]);
    }
    const B = cross(T, N);
    for (let k = 0; k <= sides; k++) {
      const ang = (k / sides) * TAU;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const nn = [N[0] * c + B[0] * s, N[1] * c + B[1] * s, N[2] * c + B[2] * s];
      M.v(P[i][0] + nn[0] * rad, P[i][1] + nn[1] * rad, P[i][2] + nn[2] * rad, nn[0], nn[1], nn[2], mat);
    }
  }
  const ring = sides + 1;
  for (let i = 0; i < P.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const a = from + i * ring + k;
      M.q(a, a + ring, a + ring + 1, a + 1);
    }
  }
}

// Cadru pe o muchie a profilului (de la A la B, sens trigonometric) la inaltimea y: centru + unghiul normalei.
function edgeAt(A, B, y, off) {
  const d = n2(B[0] - A[0], B[1] - A[1]);
  const nx = d[1];
  const ny = -d[0];
  const t = (y - A[1]) / d[1];
  return { c: [A[0] + d[0] * t + nx * off, y + ny * off], a: Math.atan2(ny, nx), dy: Math.abs(d[1]) };
}

const GH = { X0: -2.37, X1: 1.02, Y0: 1.08, XT: 0.6, XTR: -2.33, YT: 1.87, W: 0.9 };
// ingustarea habitaclului spre plafon (tumblehome)
export const ghScale = (y) => 1 - 0.115 * sstep(1.18, GH.YT, y);

export function buildBody() {
  const M = new Mesh();
  const { XF, XR, WR, ARCH, SILL } = DIM;
  let f;

  // caroseria de jos: profil lateral cu arcadele rotilor, capota si linia geamurilor
  const prof = fillet([[-2.43, 0.53, 0.1], ...arch(XR, WR, ARCH, SILL), ...arch(XF, WR, ARCH, SILL), [2.33, 0.53, 0.1], [2.34, 1.07, 0.1], [1.05, 1.17, 0.05], [0.97, 1.215, 0.09], [-2.36, 1.235, 0.1]]);
  extrude(M, prof, 0.95, 0.08, MAT.paint, 4);

  // habitaclul: parbriz inclinat, spate aproape vertical, colturi rotunjite
  const gh = M.count;
  const A = [GH.X1, GH.Y0];
  const B = [GH.XT, GH.YT];
  const C = [GH.XTR, GH.YT];
  const D = [GH.X0, GH.Y0];
  extrude(M, fillet([[D[0], D[1], 0], [A[0], A[1], 0], [B[0], B[1], 0.13], [C[0], C[1], 0.13]]), GH.W, 0.1, MAT.paint, 4);
  // banda de geamuri laterale (marginea din fata paralela cu parbrizul) + stalpii B/C negri
  const kx = (A[0] - B[0]) / (B[1] - A[1]);
  const xw = (y) => A[0] - kx * (y - A[1]) - 0.15;
  const band = fillet([[-2.18, 1.31, 0.035], [xw(1.31), 1.31, 0.035], [xw(1.76), 1.76, 0.035], [-2.18, 1.76, 0.035]]);
  for (const s of [1, -1]) {
    f = M.count;
    extrude(M, band, 0.005, 0.004, MAT.glass, 1);
    deform(M, f, move(0, 0, s * (GH.W + 0.002)));
    for (const x0 of [-0.09, -1.07]) {
      f = M.count;
      extrude(M, [[x0, 1.3], [x0 + 0.1, 1.3], [x0 + 0.1, 1.77], [x0, 1.77]], 0.006, 0.004, MAT.trim, 1);
      deform(M, f, move(0, 0, s * (GH.W + 0.006)));
    }
  }
  // parbriz si luneta, culcate pe fetele habitaclului
  let e = edgeAt(A, B, 1.51, 0.003);
  f = M.count;
  rbox(M, [0, 0, 0], [0.004, (1.77 - 1.25) / 2 / e.dy, 0.79], 0.003, MAT.glass, 1);
  deform(M, f, chain(rotZ(e.a), move(e.c[0], e.c[1], 0)));
  e = edgeAt(C, D, 1.55, 0.003);
  f = M.count;
  rbox(M, [0, 0, 0], [0.004, (1.76 - 1.34) / 2 / e.dy, 0.72], 0.003, MAT.glass, 1);
  deform(M, f, chain(rotZ(e.a), move(e.c[0], e.c[1], 0)));
  deform(M, gh, (x, y, z) => [x, y, z * ghScale(y)]);

  // bare de plafon
  for (const s of [1, -1]) {
    rbox(M, [-0.9, 1.912, s * 0.66], [1.2, 0.016, 0.02], 0.014, MAT.trim, 2);
    for (const x of [-2.05, -0.9, 0.25]) rbox(M, [x, 1.888, s * 0.66], [0.045, 0.02, 0.026], 0.012, MAT.trim, 1);
  }

  // priza de aer pe capota (intercooler la diesel)
  f = M.count;
  rbox(M, [0, 0, 0], [0.2, 0.03, 0.23], 0.03, MAT.paint, 3);
  deform(M, f, chain(rotZ(-0.078), move(1.63, 1.14, 0)));
  f = M.count;
  rbox(M, [0, 0, 0], [0.008, 0.016, 0.19], 0.006, MAT.void, 1);
  deform(M, f, chain(rotZ(-0.078), move(1.832, 1.128, 0)));

  // fata: grila cu lamele, faruri, semnalizari, bara, procatoare
  rbox(M, [2.343, 0.835, 0], [0.014, 0.113, 0.413], 0.02, MAT.chrome, 2);
  rbox(M, [2.35, 0.835, 0], [0.016, 0.1, 0.4], 0.012, MAT.trim, 2);
  for (const y of [0.77, 0.835, 0.9]) rbox(M, [2.368, y, 0], [0.006, 0.009, 0.385], 0.005, MAT.chrome, 1);
  for (const s of [1, -1]) {
    rbox(M, [2.342, 0.865, s * 0.64], [0.02, 0.075, 0.175], 0.025, MAT.head, 2);
    rbox(M, [2.338, 0.735, s * 0.66], [0.015, 0.022, 0.12], 0.012, MAT.amber, 1);
    rbox(M, [2.468, 0.55, s * 0.7], [0.008, 0.03, 0.065], 0.015, MAT.head, 1);
  }
  rbox(M, [2.38, 0.54, 0], [0.09, 0.125, 0.985], 0.07, MAT.trim, 3);
  rbox(M, [2.28, 0.37, 0], [0.14, 0.035, 0.55], 0.03, MAT.trim, 1);

  // spate: bara, stopuri inalte pe colturi, roata de rezerva pe usa (desenata separat), suport
  rbox(M, [-2.47, 0.54, 0], [0.1, 0.115, 0.975], 0.065, MAT.trim, 3);
  for (const s of [1, -1]) rbox(M, [-2.395, 0.975, s * 0.815], [0.025, 0.19, 0.085], 0.025, MAT.tail, 2);
  rbox(M, [-2.43, 1.06, 0.38], [0.04, 0.07, 0.07], 0.03, MAT.trim, 1);

  // aripi late pe arcade
  const sec = rrect2(0.5325, 0.9375, 0.0425, 0.0775, 0.028, 3);
  for (const x of [XF, XR]) for (const s of [1, -1]) sweepArc(M, x, WR, (5 * Math.PI) / 180, (175 * Math.PI) / 180, 30, sec, s, MAT.trim);
  // carenaj interior arcada (sa nu se vada prin caroserie)
  for (const x of [XF, XR]) {
    f = M.count;
    lathe(M, [
      [0.49, 0.93],
      [0.49, -0.93],
    ], 20, MAT.trim, 0.12, Math.PI - 0.12);
    deform(M, f, move(x, WR, 0));
  }

  // praguri, oglinzi, manere
  for (const s of [1, -1]) {
    rbox(M, [0.06, 0.43, s * 0.93], [0.88, 0.03, 0.09], 0.025, MAT.trim, 1);
    rbox(M, [0.86, 1.33, s * 1.045], [0.075, 0.08, 0.1], 0.04, MAT.trim, 2);
    rbox(M, [0.88, 1.29, s * 0.965], [0.04, 0.02, 0.04], 0.015, MAT.trim, 1);
    rbox(M, [0.787, 1.33, s * 1.05], [0.004, 0.058, 0.078], 0.004, MAT.chrome, 1);
    for (const x of [0.3, -0.7]) rbox(M, [x, 1.08, s * 0.952], [0.065, 0.013, 0.012], 0.01, MAT.trim, 1);
  }

  // snorkel pe stalpul A din dreapta
  tube(M, [
    [1.0, 0.98, 0.99],
    [0.995, 1.14, 0.99],
    [0.925, 1.29, 0.955],
    [0.774, 1.43, 0.914],
    [0.673, 1.62, 0.872],
    [0.577, 1.8, 0.844],
    [0.55, 1.845, 0.842],
  ], 0.042, 12, MAT.trim);
  rbox(M, [1.0, 0.985, 0.975], [0.07, 0.04, 0.03], 0.025, MAT.trim, 1);
  rbox(M, [0.54, 1.87, 0.842], [0.085, 0.045, 0.048], 0.03, MAT.trim, 2);
  rbox(M, [0.627, 1.87, 0.842], [0.005, 0.028, 0.032], 0.004, MAT.void, 1);

  // dedesubt: podea, punti rigide, diferentiale
  rbox(M, [-0.05, 0.485, 0], [2.2, 0.04, 0.6], 0.03, MAT.trim, 1);
  for (const x of [XF, XR]) {
    f = M.count;
    lathe(M, [
      [0.05, -0.7],
      [0.05, 0.7],
    ], 12, MAT.trim);
    deform(M, f, move(x, WR, 0));
  }
  rbox(M, [XF - 0.04, WR, 0.1], [0.13, 0.13, 0.12], 0.11, MAT.trim, 2);
  rbox(M, [XR, WR, 0], [0.15, 0.15, 0.13], 0.12, MAT.trim, 2);
  return M;
}

// Roata: anvelopa cu umeri rotunjiti (profilul de rulare e desenat in shader), janta cu 6 spite.
export function buildWheel() {
  const M = new Mesh();
  const tp = [
    [0.248, -0.122],
    [0.262, -0.134],
    [0.29, -0.142],
    [0.322, -0.148],
  ];
  for (let k = 0; k <= 6; k++) {
    const a = -Math.PI / 2 + ((k / 6) * Math.PI) / 2;
    tp.push([0.352 + 0.048 * Math.cos(a), -0.102 + 0.048 * Math.sin(a)]);
  }
  tp.push([0.4, -0.05], [0.4, 0], [0.4, 0.05]);
  for (let k = 0; k <= 6; k++) {
    const a = ((k / 6) * Math.PI) / 2;
    tp.push([0.352 + 0.048 * Math.cos(a), 0.102 + 0.048 * Math.sin(a)]);
  }
  tp.push([0.322, 0.148], [0.29, 0.142], [0.262, 0.134], [0.248, 0.122]);
  lathe(M, tp, 72, MAT.rubber);
  lathe(M, [
    [0.262, 0.112],
    [0.258, 0.127],
    [0.249, 0.135],
    [0.237, 0.133],
    [0.229, 0.12],
    [0.222, 0.1],
    [0.214, 0.086],
    [0.205, 0.08],
    [0.2, 0.05],
    [0.197, -0.1],
  ], 72, MAT.chrome);
  lathe(M, [
    [0.199, 0.03],
    [0.12, 0.03],
    [0.0, 0.03],
  ], 36, MAT.trim);
  lathe(M, [
    [0.094, 0.05],
    [0.092, 0.085],
    [0.082, 0.1],
    [0.062, 0.108],
    [0.032, 0.112],
    [0.0, 0.113],
  ], 36, MAT.chrome);
  for (let k = 0; k < 6; k++) {
    const f = M.count;
    rbox(M, [0.1375, 0, 0.066], [0.068, 0.026, 0.016], 0.012, MAT.chrome, 2);
    deform(M, f, rotZ((k * TAU) / 6));
  }
  return M;
}

// ---------- flacari, fum, scantei ----------
export const fireLevel = (pedal) => (Number.isFinite(pedal) ? Math.max(0, Math.min(1, (pedal - 18) / 52)) : 0);

const STRIDE = 11; // px py pz vx vy vz varsta viata marime tip seed
export class Fx {
  constructor(max) {
    this.max = max;
    this.n = 0;
    this.d = new Float32Array(max * STRIDE);
  }
  spawn(px, py, pz, vx, vy, vz, life, size, type) {
    if (this.n >= this.max) return;
    const o = this.n++ * STRIDE;
    const d = this.d;
    d[o] = px;
    d[o + 1] = py;
    d[o + 2] = pz;
    d[o + 3] = vx;
    d[o + 4] = vy;
    d[o + 5] = vz;
    d[o + 6] = 0;
    d[o + 7] = life;
    d[o + 8] = size;
    d[o + 9] = type;
    d[o + 10] = Math.random();
  }
  step(dt) {
    const d = this.d;
    let w = 0;
    for (let i = 0; i < this.n; i++) {
      const o = i * STRIDE;
      const age = d[o + 6] + dt;
      if (age >= d[o + 7]) continue;
      const type = d[o + 9];
      const k = Math.exp(-(type === 1 ? 1.2 : type === 2 ? 0.5 : 2.0) * dt);
      const g = type === 1 ? 0.7 : type === 2 ? -7.5 : 2.6; // flacara/fum urca, scanteile cad
      const vx = d[o + 3] * k;
      let vy = d[o + 4] * k + g * dt;
      const vz = d[o + 5] * k;
      let py = d[o + 1] + vy * dt;
      if (py < 0.02) {
        py = 0.02;
        vy = Math.abs(vy) * 0.35;
      }
      const ow = w * STRIDE;
      d[ow] = d[o] + vx * dt;
      d[ow + 1] = py;
      d[ow + 2] = d[o + 2] + vz * dt;
      d[ow + 3] = vx;
      d[ow + 4] = vy;
      d[ow + 5] = vz;
      d[ow + 6] = age;
      d[ow + 7] = d[o + 7];
      d[ow + 8] = d[o + 8];
      d[ow + 9] = type;
      d[ow + 10] = d[o + 10];
      w++;
    }
    this.n = w;
  }
}

const FLAME = [
  [1.0, 0.98, 0.84],
  [1.0, 0.86, 0.32],
  [1.0, 0.6, 0.15],
  [0.93, 0.32, 0.09],
  [0.68, 0.12, 0.05],
];
const OUTLINE = [0.33, 0.05, 0.03];

// ---------- matrici (coloana-majora) ----------
const I4 = () => {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
};
function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function tr(x, y, z) {
  const m = I4();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}
function ry(a) {
  const m = I4();
  const c = Math.cos(a);
  const s = Math.sin(a);
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}
function rz(a) {
  const m = I4();
  const c = Math.cos(a);
  const s = Math.sin(a);
  m[0] = c;
  m[1] = s;
  m[4] = -s;
  m[5] = c;
  return m;
}
function persp(fy, asp, near, far) {
  const t = 1 / Math.tan(fy / 2);
  const m = new Float32Array(16);
  m[0] = t / asp;
  m[5] = t;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}
function lookAt(e, c) {
  const z = n3([e[0] - c[0], e[1] - c[1], e[2] - c[2]]);
  const x = n3(cross([0, 1, 0], z));
  const y = cross(z, x);
  const m = new Float32Array(16);
  m[0] = x[0];
  m[1] = y[0];
  m[2] = z[0];
  m[4] = x[1];
  m[5] = y[1];
  m[6] = z[1];
  m[8] = x[2];
  m[9] = y[2];
  m[10] = z[2];
  m[12] = -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]);
  m[13] = -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]);
  m[14] = -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]);
  m[15] = 1;
  return m;
}
const xf = (m, p) => {
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w];
};

// ---------- shadere ----------
const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';

const CAR_VS = `
attribute vec3 aP; attribute vec3 aN; attribute float aM;
uniform mat4 uVP; uniform mat4 uModel;
varying vec3 vW; varying vec3 vN; varying vec3 vL; varying float vM;
void main() {
  vec4 w = uModel * vec4(aP, 1.0);
  vW = w.xyz;
  vN = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * aN;
  vL = aP; vM = aM;
  gl_Position = uVP * w;
}`;

const ENV = `
uniform float uDark;
vec3 env(vec3 d) {
  vec3 lo = mix(vec3(0.30, 0.32, 0.35), vec3(0.05, 0.05, 0.06), uDark);
  vec3 hi = mix(vec3(0.97, 0.975, 0.98), vec3(0.62, 0.64, 0.67), uDark);
  vec3 c = mix(lo, hi, smoothstep(-0.65, 0.75, d.y));
  float q = (d.y + 0.04) * 7.0;
  c *= 1.0 - 0.55 * exp(-q * q);
  float s1 = smoothstep(0.70, 0.92, d.y) * (1.0 - smoothstep(0.15, 0.55, abs(d.x)));
  float s2 = smoothstep(0.62, 0.90, dot(d, normalize(vec3(-0.85, 0.35, 0.45))));
  float s3 = smoothstep(0.78, 0.96, dot(d, normalize(vec3(0.9, 0.05, 0.42))));
  return c + vec3(1.0) * s1 * 0.9 + vec3(0.94, 0.96, 1.0) * s2 * 0.55 + vec3(1.0, 0.98, 0.95) * s3 * 0.45;
}`;

const CAR_FS = `${PREC}
uniform mat4 uView; uniform vec3 uEye; uniform float uSpin; uniform float uBody; uniform vec4 uFire[4];
varying vec3 vW; varying vec3 vN; varying vec3 vL; varying float vM;
${ENV}
float line(float d) { return 1.0 - smoothstep(0.003, 0.009, d); }
void main() {
  float m = floor(vM + 0.5);
  vec3 N = normalize(vN);
  vec3 V = normalize(uEye - vW);
  vec3 R = reflect(-V, N);
  vec3 Rv = normalize((uView * vec4(R, 0.0)).xyz);
  vec3 Nv = (uView * vec4(N, 0.0)).xyz;
  float fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
  vec3 L = normalize(vec3(-0.45, 0.85, 0.55));
  float dif = max(dot(Nv, L), 0.0);
  float sky = 0.5 + 0.5 * N.y;
  float ao = mix(0.5, 1.0, smoothstep(0.08, 0.95, vW.y));
  vec3 e = env(Rv);
  float sp = pow(max(dot(Rv, L), 0.0), 70.0);
  vec3 col;
  float glow = 0.9;
  if (m < 0.5) {
    vec3 base = mix(vec3(0.74, 0.75, 0.77), vec3(0.3, 0.31, 0.33), uDark);
    col = base * (0.16 + 0.5 * dif + 0.28 * sky) * ao;
    col = mix(col, e * mix(vec3(0.97), vec3(0.9), uDark), 0.5 + 0.45 * fr) + sp * 0.8;
    if (uBody > 0.5) {
      float ln = step(0.925, abs(vL.z)) * step(0.56, vL.y) * step(vL.y, 1.19) *
        line(min(min(abs(vL.x - 1.0), abs(vL.x + 0.04)), abs(vL.x + 0.92)));
      ln = max(ln, step(vL.x, -2.3) * step(0.62, vL.y) * step(abs(vL.z), 0.88) * line(abs(vL.z + 0.3)));
      ln = max(ln, step(1.08, vL.x) * step(vL.x, 2.2) * step(1.04, vL.y) * line(abs(abs(vL.z) - 0.835)));
      col *= 1.0 - 0.55 * ln;
    }
  } else if (m < 1.5) {
    col = vec3(0.02, 0.024, 0.03) + e * (0.14 + 0.72 * fr) + sp;
    glow = 0.4;
  } else if (m < 2.5) {
    float rho = length(vL.xy);
    float tread = step(0.392, rho) * step(abs(vL.z), 0.128);
    float blk = fract(atan(vL.y, vL.x) * 3.8197 + step(0.0, vL.z) * 0.5);
    float gv = tread * max(step(blk, 0.22), 1.0 - step(0.012, abs(vL.z))) * (1.0 - uSpin);
    vec3 base = mix(vec3(0.07, 0.072, 0.076), vec3(0.025), gv) * (1.0 + 0.25 * uDark);
    col = base * (0.35 + 0.65 * dif) * ao + e * (0.025 + 0.12 * fr) * (1.0 - gv);
  } else if (m < 3.5) {
    col = e * vec3(0.9, 0.91, 0.93) + sp * 1.2;
    glow = 0.5;
  } else if (m < 4.5) {
    col = vec3(0.07, 0.072, 0.078) * (0.35 + 0.65 * dif) * ao + e * (0.05 + 0.3 * fr) + sp * 0.12;
  } else if (m < 5.5) {
    col = mix(vec3(0.85, 0.88, 0.93), vec3(0.97, 0.98, 1.0), uDark) + e * 0.2 * fr + sp;
    glow = 0.2;
  } else if (m < 6.5) {
    col = vec3(0.62, 0.04, 0.05) * (0.55 + 0.45 * dif) + e * (0.1 + 0.5 * fr) + sp * 0.8;
  } else if (m < 7.5) {
    col = vec3(0.95, 0.52, 0.1) * (0.6 + 0.4 * dif) + e * (0.1 + 0.4 * fr) + sp * 0.6;
  } else {
    col = vec3(0.012);
    glow = 0.3;
  }
  vec3 fl = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 Lf = uFire[i].xyz - vW;
    float d2 = dot(Lf, Lf);
    fl += vec3(1.0, 0.45, 0.12) * uFire[i].w * max(dot(N, Lf * inversesqrt(d2 + 1e-4)), 0.0) / (1.0 + 7.0 * d2);
  }
  gl_FragColor = vec4(min(col + fl * glow, vec3(1.0)), 1.0);
}`;

const GROUND_VS = `
attribute vec2 aP; uniform mat4 uVP; varying vec2 vP;
void main() { vP = aP; gl_Position = uVP * vec4(aP.x, 0.0, aP.y, 1.0); }`;

const GROUND_FS = `${PREC}
uniform float uDark; uniform vec4 uFire[4]; varying vec2 vP;
float rr(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float tyre(vec2 w) { return 1.0 - smoothstep(0.25, 1.0, length((vP - w) / vec2(0.36, 0.17))); }
void main() {
  float a = (0.2 + 0.18 * uDark) * (1.0 - smoothstep(-0.35, 0.9, rr(vP - vec2(-0.05, 0.0), vec2(2.45, 0.95), 0.45)));
  a += (0.3 + 0.25 * uDark) * (tyre(vec2(${DIM.XF}, ${DIM.ZW})) + tyre(vec2(${DIM.XF}, -${DIM.ZW})) + tyre(vec2(${DIM.XR}, ${DIM.ZW})) + tyre(vec2(${DIM.XR}, -${DIM.ZW})));
  float g = 0.0;
  for (int i = 0; i < 4; i++) { vec2 d = vP - uFire[i].xz; g += uFire[i].w * exp(-dot(d, d) * 2.2); }
  g = clamp(g * 0.5, 0.0, 0.55);
  a = clamp(a, 0.0, 0.85);
  gl_FragColor = vec4(vec3(1.0, 0.45, 0.12) * g, a * (1.0 - g) + g);
}`;

const FX_VS = `
attribute vec3 aP; attribute vec4 aC; attribute float aS;
uniform mat4 uVP; uniform vec2 uRes; uniform float uCell; uniform float uK; uniform float uMax;
varying vec4 vC;
void main() {
  vec4 c = uVP * vec4(aP, 1.0);
  float outl = step(aS, 0.0);
  float n = max(1.0, floor(abs(aS) * uK / max(c.w, 0.05) / uCell + 0.5)) + 2.0 * outl;
  n = min(n, floor(uMax / uCell));
  vec2 s = (c.xy / c.w * 0.5 + 0.5) * uRes;
  vec2 ctr = (floor(s / uCell - n * 0.5 + 0.5) + n * 0.5) * uCell;
  gl_Position = vec4((ctr / uRes * 2.0 - 1.0) * c.w, c.z, c.w);
  gl_PointSize = n * uCell;
  vC = aC;
}`;

const FX_FS = `${PREC}
uniform float uCell; varying vec4 vC;
void main() {
  if (vC.a < 0.999) {
    vec2 q = mod(floor(gl_FragCoord.xy / uCell), 2.0);
    if (vC.a < (2.0 * q.x + 3.0 * q.y - 4.0 * q.x * q.y + 0.5) / 4.0) discard;
  }
  gl_FragColor = vec4(vC.rgb, 1.0);
}`;

// ---------- componenta ----------
const MAXFX = 900;

function softGl(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
  } catch {
    return false;
  }
}

export class Car3D {
  constructor(host) {
    this.host = host;
    this.dark = 0;
    this.input = { pedal: null, rpm: null, speed: null };
    this.az = -0.72;
    this.azV = 0;
    this.fire = 0;
    this.burst = 0;
    this.prevP = 0;
    this.wheelA = 0;
    this.spin = 0;
    this.pitch = 0;
    this.pitchV = 0;
    this.bounce = 0;
    this.rev = 0;
    this.hold = false;
    this.drag = null;
    this.idleT = 0;
    this.acc = WHEELS.map(() => [0, 0, 0]);
    this.lights = new Float32Array(16);
    this.fx = new Fx(MAXFX);
    this.buf = new Float32Array(MAXFX * 2 * 8);
    this.visible = true;
    this.raf = 0;
    this.last = 0;
    this.stat = 0;
    this.lost = false;
    this.frames = 0;
    this.ema = 0;
    const mm = (q) => typeof matchMedia !== 'undefined' && matchMedia(q).matches;
    this.reduce = mm('(prefers-reduced-motion: reduce)');
    this.coarse = mm('(pointer: coarse)');
    this.ok = this._init();
    if (!this.ok) this._fallback();
  }

  setDrive(d) {
    const num = (v) => (Number.isFinite(v) ? v : null);
    this.input = { pedal: num(d && d.pedal), rpm: num(d && d.rpm), speed: num(d && d.speed) };
    // in modurile care nu animeaza continuu, porneste bucla doar cand apar flacari
    if (this.ok && !this.raf && (this.input.pedal ?? 0) > 18) this._loop();
  }

  setDark(d) {
    this.dark = d ? 1 : 0;
    if (this.ok && !this.raf) this._loop();
  }

  _init() {
    const base = { alpha: true, premultipliedAlpha: true, depth: true, powerPreference: 'low-power' };
    let cv = document.createElement('canvas');
    let gl = cv.getContext('webgl', { ...base, antialias: true, failIfMajorPerformanceCaveat: true });
    // WebGL fara accelerare (randare pe procesor): mod "lite", ca sa nu incetineasca restul aplicatiei
    this.lite = !gl || softGl(gl);
    if (this.lite) {
      const x = gl && gl.getExtension('WEBGL_lose_context');
      if (x) x.loseContext();
      cv = document.createElement('canvas');
      gl = cv.getContext('webgl', { ...base, antialias: false }) || cv.getContext('experimental-webgl', { ...base, antialias: false });
    }
    if (!gl) return false;
    cv.setAttribute('aria-hidden', 'true');
    this.cv = cv;
    this.gl = gl;
    try {
      this._setup();
    } catch (e) {
      console.warn('car3d: WebGL indisponibil', e);
      return false;
    }
    this.host.appendChild(cv);
    this._fit();
    this._events();
    this._loop();
    return true;
  }

  _setup() {
    const gl = this.gl;
    const prog = (vs, fs, attrs) => {
      const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
        return s;
      };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, '');
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };
    this.pCar = prog(CAR_VS, CAR_FS, ['aP', 'aN', 'aM']);
    this.pGround = prog(GROUND_VS, GROUND_FS, ['aP']);
    this.pFx = prog(FX_VS, FX_FS, ['aP', 'aC', 'aS']);
    const upload = (M) => {
      const n = M.count;
      if (n > 65535) throw new Error('mesh prea mare');
      const v = new Float32Array(n * 7);
      for (let k = 0; k < n; k++) {
        v.set([M.p[k * 3], M.p[k * 3 + 1], M.p[k * 3 + 2], M.n[k * 3], M.n[k * 3 + 1], M.n[k * 3 + 2], M.m[k]], k * 7);
      }
      const vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(M.i), gl.STATIC_DRAW);
      return { vb, ib, n: M.i.length };
    };
    if (!Car3D.meshes) Car3D.meshes = { body: buildBody(), wheel: buildWheel() };
    this.body = upload(Car3D.meshes.body);
    this.wheel = upload(Car3D.meshes.wheel);
    this.ground = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ground);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-3.7, -2, 3.5, -2, 3.5, 2, -3.7, -2, 3.5, 2, -3.7, 2]), gl.STATIC_DRAW);
    this.fxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.buf.byteLength, gl.DYNAMIC_DRAW);
    const ps = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
    this.maxPS = ps ? ps[1] : 64;
  }

  _fallback() {
    this.host.insertAdjacentHTML(
      'beforeend',
      `<svg class="car-fallback" viewBox="0 0 520 220" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs><linearGradient id="cf1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f5f6"/><stop offset=".55" stop-color="#a9adb3"/><stop offset="1" stop-color="#5b5f66"/></linearGradient></defs>
        <ellipse cx="262" cy="198" rx="215" ry="9" fill="rgba(20,22,26,.18)"/>
        <path d="M44 150 46 112q2-9 12-10l96-6 40-50q4-6 13-6h236q9 0 10 10l7 100q1 12-10 12H56q-12 0-12-12Z" fill="url(#cf1)"/>
        <path d="M206 56h70v40h-104zM288 56h74v40h-74zM374 56h70q6 0 6 6v34h-76z" fill="#1d2024"/>
        <g fill="#24272c"><circle cx="128" cy="164" r="34"/><circle cx="392" cy="164" r="34"/></g>
        <g fill="#c9ccd1"><circle cx="128" cy="164" r="17"/><circle cx="392" cy="164" r="17"/></g>
      </svg>`,
    );
  }

  _events() {
    const cv = this.cv;
    this._down = (e) => {
      if (this.drag) return;
      this.drag = { id: e.pointerId, x0: e.clientX, x: e.clientX, t: performance.now(), v: 0, moved: false };
      if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
      clearTimeout(this._holdT);
      this._holdT = setTimeout(() => {
        if (this.drag && !this.drag.moved) this.hold = true;
      }, 200);
      if (!this.raf) this._loop();
    };
    this._move = (e) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      if (!d.moved && Math.abs(e.clientX - d.x0) > 6) {
        d.moved = true;
        this.hold = false;
        cv.classList.add('drag');
      }
      const now = performance.now();
      if (d.moved) {
        const dx = e.clientX - d.x;
        this.az += dx * 0.009;
        const dt = Math.max(1, now - d.t) / 1000;
        d.v = d.v * 0.6 + ((dx * 0.009) / dt) * 0.4;
      }
      d.x = e.clientX;
      d.t = now;
    };
    this._up = (e) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      if (d.moved && performance.now() - d.t < 120) this.azV = Math.max(-6, Math.min(6, d.v));
      this.drag = null;
      this.hold = false;
      this.idleT = 0;
      clearTimeout(this._holdT);
      cv.classList.remove('drag');
      if (this.onInteract) this.onInteract();
    };
    cv.addEventListener('pointerdown', this._down);
    cv.addEventListener('pointermove', this._move);
    cv.addEventListener('pointerup', this._up);
    cv.addEventListener('pointercancel', this._up);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    });
    cv.addEventListener('webglcontextrestored', () => {
      try {
        this._setup();
        this.lost = false;
        this._loop();
      } catch (err) {
        console.warn('car3d: nu pot reface contextul WebGL', err);
      }
    });
    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver((es) => {
        this.visible = es.some((x) => x.isIntersecting);
        if (this.visible) this._loop();
      });
      this.io.observe(cv);
    }
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => {
        this.sized = false;
        if (!this.raf) this._loop();
      });
      this.ro.observe(this.host);
    }
    this._vis = () => {
      if (!document.hidden) this._loop();
    };
    document.addEventListener('visibilitychange', this._vis);
  }

  _size() {
    const r = this.host.getBoundingClientRect();
    const dpr = Math.min(this.lite ? 1 : 2, window.devicePixelRatio || 1);
    let w = Math.max(1, Math.round(r.width * dpr));
    let h = Math.max(1, Math.round(r.height * dpr));
    const max = this.lite ? 1.2e5 : 1.5e6;
    if (w * h > max) {
      const k = Math.sqrt(max / (w * h));
      w = Math.round(w * k);
      h = Math.round(h * k);
    }
    this.pxPerCss = r.width > 0 ? w / r.width : 1;
    if (this.cv.width !== w || this.cv.height !== h) {
      this.cv.width = w;
      this.cv.height = h;
    }
    this.gl.viewport(0, 0, w, h);
    const asp = w / h;
    if (Math.abs(asp - (this.asp || 0)) > 1e-3) this._fit(asp);
    this.sized = true;
  }

  // Alege distanta camerei si centrarea pe verticala ca masina sa incapa la orice unghi.
  _fit(asp = 2) {
    this.asp = asp;
    this.fov = 0.42;
    this.el = 0.2;
    const tgt = [-0.15, 0.85, 0];
    const corners = [];
    for (const x of [BOX[0][0], BOX[1][0]]) for (const y of [BOX[0][1], BOX[1][1]]) for (const z of [BOX[0][2], BOX[1][2]]) corners.push([x, y, z]);
    const measure = (d) => {
      const P = persp(this.fov, asp, 0.5, 60);
      let mx = 0;
      let lo = 9;
      let hi = -9;
      for (let k = 0; k < 24; k++) {
        const az = (k / 24) * TAU;
        const eye = [tgt[0] + d * Math.cos(this.el) * Math.cos(az), tgt[1] + d * Math.sin(this.el), tgt[2] + d * Math.cos(this.el) * Math.sin(az)];
        const VP = mul(P, lookAt(eye, tgt));
        for (const c of corners) {
          const s = xf(VP, c);
          mx = Math.max(mx, Math.abs(s[0]));
          lo = Math.min(lo, s[1]);
          hi = Math.max(hi, s[1]);
        }
      }
      return { mx, lo, hi };
    };
    let a = 3;
    let b = 40;
    for (let i = 0; i < 32; i++) {
      const d = (a + b) / 2;
      const m = measure(d);
      if (m.mx <= 0.9 && (m.hi - m.lo) / 2 <= 0.8) b = d;
      else a = d;
    }
    const m = measure(b);
    this.dist = b;
    this.tgt = tgt;
    this.yoff = -(m.lo + m.hi) / 2;
  }

  _sim(dt) {
    const inp = this.input;
    this.rev += ((this.hold ? 1 : 0) - this.rev) * (1 - Math.exp(-dt * (this.hold ? 3 : 5)));
    const P = Math.max(inp.pedal ?? 0, this.rev * 100);
    if (dt > 0 && (P - this.prevP) / dt > 140 && P > 35) this.burst = 1;
    this.prevP = P;
    let target = fireLevel(P);
    if ((inp.rpm ?? 0) > 3600) target = Math.min(1, target + 0.15);
    if (this.reduce) target = 0;
    this.fire += (target - this.fire) * (1 - Math.exp(-dt * (target > this.fire ? 7 : 3.5)));
    this.burst *= Math.exp(-dt * 2.5);
    const I = Math.min(1.3, this.fire + 0.6 * this.burst);
    this.I = I;

    // roti: viteza reala sau patinare la accelerare (limitata ca sa nu para ca se rotesc invers)
    const cap = this.coarse ? 9 : 17;
    const om = Math.min(cap, Math.max(((inp.speed ?? 0) / 3.6) / DIM.WR, I * 30));
    this.wheelA += om * dt;
    this.spin = Math.max(0, Math.min(1, (om - 5) / 9));

    // caroseria se lasa pe spate la accelerare + vibratia motorului la relanti
    const pT = 0.022 * I;
    this.pitchV += ((pT - this.pitch) * 60 - this.pitchV * 9) * dt;
    this.pitch += this.pitchV * dt;
    const rpm = inp.rpm ?? (this.rev > 0.05 ? 800 + this.rev * 3200 : 0);
    this.bounce = !this.reduce && rpm > 300 ? (Math.random() - 0.5) * (0.0012 + 0.0018 * Math.min(1, rpm / 4000)) : 0;

    // camera: rotire lenta, inertie dupa tras, revine la rotirea automata
    if (!this.drag) {
      this.idleT += dt;
      const auto = this.reduce || this.lite ? 0 : 0.14 * Math.min(1, Math.max(0, (this.idleT - 2) / 2));
      this.azV += (auto - this.azV) * (1 - Math.exp(-dt * 1.6));
      this.az += this.azV * dt;
    }

    // particule: flacari din partea din spate-exterior a anvelopelor, fum si scantei
    const fx = this.fx;
    fx.step(dt);
    for (let w = 0; w < 4; w++) {
      const W = WHEELS[w];
      const side = Math.sign(W.z);
      const k = W.rear ? 1 : 0.5;
      const acc = this.acc[w];
      acc[0] += I * 110 * k * dt;
      acc[1] += I * 12 * k * dt;
      acc[2] += I * 5 * k * dt;
      const R = Math.random;
      while (acc[0] >= 1) {
        acc[0] -= 1;
        fx.spawn(W.x - 0.22 - R() * 0.16, 0.04 + R() * 0.2, W.z + side * (0.02 + R() * 0.15), -(1.2 + R() * 2.6), 0.5 + R() * 1.4, side * (0.5 + R() * 1.1), 0.3 + R() * 0.4, 0.13 + R() * 0.1, 0);
      }
      while (acc[1] >= 1) {
        acc[1] -= 1;
        fx.spawn(W.x - 0.3 - R() * 0.2, 0.1 + R() * 0.2, W.z + side * R() * 0.15, -(0.8 + R() * 1.2), 0.35 + R() * 0.6, side * (0.2 + R() * 0.5), 0.7 + R() * 0.5, 0.2 + R() * 0.14, 1);
      }
      while (acc[2] >= 1) {
        acc[2] -= 1;
        fx.spawn(W.x - 0.3, 0.05 + R() * 0.1, W.z + side * (0.05 + R() * 0.12), -(2.5 + R() * 3), 1.2 + R() * 2, side * (0.4 + R() * 1.4), 0.45 + R() * 0.45, 0.03, 2);
      }
      const L = this.lights;
      L[w * 4] = W.x - 0.35;
      L[w * 4 + 1] = 0.22;
      L[w * 4 + 2] = W.z + side * 0.12;
      L[w * 4 + 3] = I * k * (0.85 + 0.3 * Math.random());
    }
  }

  _fill() {
    const fx = this.fx;
    const d = fx.d;
    const out = this.buf;
    let n = 0;
    const put = (o, rgb, a, size) => {
      const b = n++ * 8;
      out[b] = d[o];
      out[b + 1] = d[o + 1];
      out[b + 2] = d[o + 2];
      out[b + 3] = rgb[0];
      out[b + 4] = rgb[1];
      out[b + 5] = rgb[2];
      out[b + 6] = a;
      out[b + 7] = size;
    };
    const smoke = this.dark ? [0.34, 0.35, 0.38] : [0.8, 0.81, 0.83];
    const smoke2 = this.dark ? [0.26, 0.27, 0.3] : [0.68, 0.69, 0.72];
    // ordinea conteaza (fara amestec): fum, contur, flacari de la vechi la noi, scantei
    for (let i = 0; i < fx.n; i++) {
      const o = i * STRIDE;
      if (d[o + 9] !== 1) continue;
      const t = d[o + 6] / d[o + 7];
      put(o, d[o + 10] < 0.5 ? smoke : smoke2, t < 0.5 ? 1 : Math.max(0, (1 - t) / 0.5) * 0.98, d[o + 8] * (0.7 + t * 0.9));
    }
    const fsize = (o) => {
      const t = d[o + 6] / d[o + 7];
      return d[o + 8] * (t < 0.15 ? 0.6 + (t / 0.15) * 0.4 : 1 - (t - 0.15) * 0.75);
    };
    for (let i = 0; i < fx.n; i++) {
      const o = i * STRIDE;
      if (d[o + 9] === 0) put(o, OUTLINE, 1, -fsize(o));
    }
    for (let i = 0; i < fx.n; i++) {
      const o = i * STRIDE;
      if (d[o + 9] !== 0) continue;
      const t = d[o + 6] / d[o + 7] + (d[o + 10] - 0.5) * 0.12;
      put(o, FLAME[t < 0.14 ? 0 : t < 0.32 ? 1 : t < 0.55 ? 2 : t < 0.78 ? 3 : 4], 1, fsize(o));
    }
    for (let i = 0; i < fx.n; i++) {
      const o = i * STRIDE;
      if (d[o + 9] === 2) put(o, d[o + 6] / d[o + 7] < 0.5 ? FLAME[0] : FLAME[2], 1, 0.03);
    }
    return n;
  }

  _frame(dt) {
    this._sim(dt);
    if (!this.sized || !this.ro) this._size();
    const gl = this.gl;
    const W = this.cv.width;
    const H = this.cv.height;
    const el = this.el;
    const tgt = this.tgt;
    const d = this.dist;
    const eye = [tgt[0] + d * Math.cos(el) * Math.cos(this.az), tgt[1] + d * Math.sin(el), tgt[2] + d * Math.cos(el) * Math.sin(this.az)];
    const V = lookAt(eye, tgt);
    const P = persp(this.fov, W / H, 0.5, 60);
    P[9] = -this.yoff;
    const VP = mul(P, V);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);

    // umbra si lumina flacarilor pe sol
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const g = this.pGround;
    gl.useProgram(g.p);
    gl.uniformMatrix4fv(g.u.uVP, false, VP);
    gl.uniform1f(g.u.uDark, this.dark);
    gl.uniform4fv(g.u.uFire, this.lights);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ground);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // masina
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    const c = this.pCar;
    gl.useProgram(c.p);
    gl.uniformMatrix4fv(c.u.uVP, false, VP);
    gl.uniformMatrix4fv(c.u.uView, false, V);
    gl.uniform3fv(c.u.uEye, eye);
    gl.uniform1f(c.u.uDark, this.dark);
    gl.uniform4fv(c.u.uFire, this.lights);
    gl.enableVertexAttribArray(1);
    gl.enableVertexAttribArray(2);
    const draw = (mesh, model, spin, body) => {
      gl.uniformMatrix4fv(c.u.uModel, false, model);
      gl.uniform1f(c.u.uSpin, spin);
      gl.uniform1f(c.u.uBody, body);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vb);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ib);
      gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_SHORT, 0);
    };
    const bodyM = mul(tr(DIM.XR, DIM.WR + this.bounce, 0), mul(rz(this.pitch), tr(-DIM.XR, -DIM.WR, 0)));
    draw(this.body, bodyM, 0, 1);
    for (const w of WHEELS) {
      const left = w.z < 0;
      draw(this.wheel, mul(tr(w.x, DIM.WR, w.z), left ? mul(ry(Math.PI), rz(this.wheelA)) : rz(-this.wheelA)), this.spin, 0);
    }
    draw(this.wheel, mul(bodyM, mul(tr(-2.565, 1.06, 0.38), ry(-Math.PI / 2))), 0, 0);

    // flacari pixelate: patrate aliniate pe o grila grosiera, ascunse corect in spatele masinii
    const n = this._fill();
    if (n) {
      gl.depthMask(false);
      const p = this.pFx;
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u.uVP, false, VP);
      gl.uniform2f(p.u.uRes, W, H);
      const cell = Math.max(2, Math.round(5 * (this.pxPerCss || 1)));
      gl.uniform1f(p.u.uCell, cell);
      gl.uniform1f(p.u.uK, (P[5] * H) / 2);
      gl.uniform1f(p.u.uMax, this.maxPS);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.buf.subarray(0, n * 8));
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 28);
      gl.drawArrays(gl.POINTS, 0, n);
      gl.depthMask(true);
    }

    this.stat += dt;
    if (this.stat > 0.5) {
      this.stat = 0;
      this.cv.dataset.fire = this.I.toFixed(2);
      this.cv.dataset.n = String(this.fx.n);
    }
  }

  _loop() {
    if (!this.ok || this.lost) return;
    cancelAnimationFrame(this.raf);
    const minDt = this.lite ? 48 : this.coarse ? 30 : 14;
    const step = (ts) => {
      if (!this.visible || document.hidden || !this.host.isConnected || this.lost) {
        this.last = 0;
        this.raf = 0;
        return;
      }
      if (this.last && ts - this.last < minDt) {
        this.raf = requestAnimationFrame(step);
        return;
      }
      const dt = this.last ? Math.min(0.1, (ts - this.last) / 1000) : 1 / 60;
      if (this.last && !this.lite) {
        // siguranta: daca nu tinem nici ~30 cadre/s, trecem pe randare redusa
        this.ema = this.ema ? this.ema * 0.95 + (ts - this.last) * 0.05 : ts - this.last;
        if (++this.frames > 120 && this.ema > minDt * 1.8 + 8) {
          this.lite = true;
          this.sized = false;
        }
      }
      this.last = ts;
      this._frame(dt);
      // cu "reduce motion": un singur cadru, plus cadre doar cat timp tragi de masina
      const busy = this.drag || this.hold || Math.abs(this.azV) > 0.01 || this.fx.n > 0 || this.I > 0.01 || (this.input.pedal ?? 0) > 18 || !this.drawn;
      this.drawn = true;
      if ((!this.reduce && !this.lite) || busy) this.raf = requestAnimationFrame(step);
      else {
        this.raf = 0;
        this.last = 0;
      }
    };
    this.raf = requestAnimationFrame(step);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    clearTimeout(this._holdT);
    if (this.io) this.io.disconnect();
    if (this.ro) this.ro.disconnect();
    if (this._vis) document.removeEventListener('visibilitychange', this._vis);
    const ext = this.gl && this.gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
  }
}
