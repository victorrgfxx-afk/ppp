import * as THREE from 'three';
import { DW, DW_MASK_GLSL } from './state.js';
import { forestCode } from '../geo/data.js';

// (V131) The dark world's wraiths: hooded figures of pale teal-white light drifting slowly among the trees near the
// eye - no legs, the robe torn into tongues that fray into trailing wisps, a dark hollow under the hood with two
// faint points of light in it. Faint by day, plain at dusk and at night. Only in the forest (the map's own forest
// mask), 25-120 m from the eye; one that falls far behind fades and comes back somewhere ahead.
//
// One InstancedMesh, one draw call (~460 triangles a figure), a ShaderMaterial: the wisps move in its vertex shader;
// its fragments glow (premultiplied: the light adds, a little of what is behind is veiled, the face's hollow darkens
// it), and are drawn only where the eye looks into the dark world (the mask, state.js). No depth written.

const COUNT = { 'Scăzută': 6, 'Medie': 9, 'Înaltă': 12, 'Ultra': 16 };
const R_NEAR = 14, R_FAR = 70, R_LOSE = 90;      // (V131: near enough to be seen at the game's 70-degree view)   // (m) where they are placed, and how far out one is given up
const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const lag = (dt, tau) => 1 - Math.exp(-dt / tau);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function rngFrom(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

// The figure (local metres: y up from the wisps' tips, looking along +z): the robe a ring-swept surface - wider
// across the shoulders than deep, the hood set forward with its peak falling back - and two sleeves hanging forward.
function buildGeometry() {
  const pos = [], idx = [];
  const sheet = (rows, wrap) => {
    for (let j = 0; j + 1 < rows.length; j++) {
      const A = rows[j], B = rows[j + 1], n = A.length;
      for (let i = 0; i < (wrap ? n : n - 1); i++) { const i1 = (i + 1) % n; idx.push(A[i], A[i1], B[i1], A[i], B[i1], B[i]); }
    }
  };
  const vert = (x, y, z) => { pos.push(x, y, z); return pos.length / 3 - 1; };
  const PROF = [[0, 0.1], [0.3, 0.3], [0.7, 0.42], [1.05, 0.38], [1.35, 0.31], [1.58, 0.34], [1.72, 0.25], [1.84, 0.235], [1.98, 0.225], [2.1, 0.17], [2.18, 0.08], [2.22, 0]];
  const NS = 16, rows = [];
  for (const [y, r] of PROF) {
    const sh = Math.exp(-(((y - 1.5) / 0.3) ** 2));
    const sx = 1 + 0.14 * sh, sz = 1 - 0.12 * sh, dz = 0.05 * smooth((y - 1.7) / 0.2) - 0.08 * smooth((y - 2.05) / 0.17);
    const row = [];
    // (round the +y axis the right-handed way from the front: the faces look outward)
    for (let i = 0; i < NS; i++) { const th = i / NS * TAU; row.push(vert(r * Math.sin(th) * sx, y, r * Math.cos(th) * sz + dz)); }
    rows.push(row);
  }
  sheet(rows, true);
  for (const s of [1, -1]) {
    // a sleeve: shoulder → elbow → a flared cuff, open at its end
    const P = [new THREE.Vector3(0.3 * s, 1.58, 0.02), new THREE.Vector3(0.37 * s, 1.3, 0.22), new THREE.Vector3(0.3 * s, 1.06, 0.44)], R = [0.11, 0.1, 0.14];
    const srows = [];
    P.forEach((c, j) => {
      const T = P[Math.min(j + 1, 2)].clone().sub(P[Math.max(j - 1, 0)]).normalize();
      const N = new THREE.Vector3(0, 0, 1).addScaledVector(T, -T.z).normalize(), B = new THREE.Vector3().crossVectors(T, N), row = [];
      for (let i = 0; i < 6; i++) {
        const th = i / 6 * TAU, p = c.clone().addScaledVector(N, Math.cos(th) * R[j]).addScaledVector(B, Math.sin(th) * R[j]);
        row.push(vert(p.x, p.y, p.z));
      }
      srows.push(row);
    });
    sheet(srows, true);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const VERT = /* glsl */`
attribute vec4 aW;              // per figure: x its fade (0..1), y its own random number, z how fast it drifts (0..1)
uniform float uTime;
varying vec3 vWorld;
varying vec3 vNrm;
varying vec3 vLocal;
varying vec4 vW;
void main() {
  vec3 p = position;
  // the wisps: the robe's lower part streaming and curling, trailing behind as it drifts
  float low = 1.0 - smoothstep(0.0, 1.1, p.y), l2 = low * low;
  float ang = atan(p.x, p.z), t = uTime + aW.y * 37.0;
  p.x += sin(t * 1.3 + p.y * 3.1 + ang * 2.0) * 0.17 * l2;
  p.z += cos(t * 1.1 + p.y * 2.7 + ang * 3.0) * 0.14 * l2 - 0.45 * l2 * aW.z;
  p.y += sin(t * 0.9 + ang * 4.0) * 0.06 * l2;
  mat4 m = modelMatrix * instanceMatrix;
  vec4 wp = m * vec4(p, 1.0);
  vWorld = wp.xyz;
  vNrm = mat3(m) * normal;
  vLocal = position;
  vW = aW;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FRAG = /* glsl */`
${DW_MASK_GLSL}
uniform float uTime;
uniform float uVis;             // how plain they are: faint by day, full at night (and the exposure's opening)
varying vec3 vWorld;
varying vec3 vNrm;
varying vec3 vLocal;
varying vec4 vW;
void main() {
  vec3 dv = vWorld - cameraPosition;
  float dist = length(dv);
  vec3 V = dv / max(dist, 1e-4);
  if (dwDark(cameraPosition, V, dist) < 0.5) discard;
  // glowing most at its edges (seen through more of it there)
  float rim = pow(1.0 - abs(dot(normalize(vNrm), V)), 1.5);
  // the hem torn into tongues, each fraying out at its own height and thinning toward its edges
  float ang = atan(vLocal.x, vLocal.z) / 6.2832 + 0.5;
  float k = ang * 13.0, fr = fract(k);
  float hem = 0.12 + 0.55 * fract(sin(floor(k) * 12.9898 + vW.y * 78.233) * 43758.5453);
  float cloth = smoothstep(hem - 0.1, hem + 0.6, vLocal.y);
  float tongue = mix(1.0 - smoothstep(0.18, 0.5, abs(fr - 0.5)), 1.0, smoothstep(0.5, 1.2, vLocal.y));
  // streaks running down the cloth, drifting; a cold light in its chest
  float streak = 0.72 + 0.28 * sin(ang * 43.98 + vLocal.y * 1.7 - uTime * 0.5 + vW.y * 10.0);
  float core = exp(-pow((vLocal.y - 1.35) / 0.55, 2.0));
  // (V131: brighter and denser than first made - after the dark world's palette and at dusk they read as a smudge)
  vec3 col = mix(vec3(0.3, 0.62, 0.62), vec3(0.85, 1.0, 0.97), rim) * (2.6 + 2.0 * core);
  float a = (0.4 + 0.7 * rim + 0.2 * core) * cloth * tongue * streak;
  // the face: a dark hollow in the hood's front, two faint points of light deep in it
  vec2 fq = vec2(vLocal.x / 0.13, (vLocal.y - 1.93) / 0.14);
  float face = (1.0 - smoothstep(0.6, 1.0, length(fq))) * smoothstep(0.05, 0.15, vLocal.z);
  vec2 e = vec2(abs(fq.x) - 0.36, fq.y - 0.1);
  float eyes = exp(-dot(e, e) * 50.0) * face;
  float vis = uVis * vW.x * (0.88 + 0.12 * sin(uTime * 2.3 + vW.y * 40.0) * sin(uTime * 0.7 + vW.y * 13.0));
  // premultiplied: the glow adds; alpha veils what is behind (a little by the cloth, much by the face's hollow)
  gl_FragColor = vec4((col * a * (1.0 - face) + vec3(0.7, 1.0, 1.0) * eyes * 1.6) * vis, (a * 0.3 * (1.0 - face) + face * 0.75) * vis);
}`;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _cam = new THREE.Vector3(), _fwd = new THREE.Vector3();

export class Wraiths {
  // scene: where they drift; groundAt(x, z): the ground's height; quality: the settings' label (6..16 of them)
  constructor(scene, { groundAt, quality = 'Medie', seed = 11 } = {}) {
    this.scene = scene;
    this.ground = (x, z) => { const h = groundAt ? groundAt(x, z) : 0; return Number.isFinite(h) ? h : 0; };
    this.avoid = null;                          // (V134: where they do not drift - inside the castles' walls: main.js)
    this.forest = (x, z) => { if (this.avoid && this.avoid(x, z)) return false; try { return forestCode(x, z) !== 0; } catch { return false; } };
    this.rng = rngFrom(seed);
    const n = this.n = COUNT[quality] ?? COUNT['Medie'];
    this.geometry = buildGeometry();
    this.aW = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.aW.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('aW', this.aW);
    this.u = { ...DW.uniforms, uTime: { value: 0 }, uVis: { value: 1 } };
    this.material = new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    const mesh = this.mesh = new THREE.InstancedMesh(this.geometry, this.material, n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;                 // (they move every frame; a single small draw either way)
    mesh.visible = false;
    mesh.renderOrder = 4;
    mesh.raycast = () => {};
    mesh.userData.noAO = true;
    this.visBase = 1;
    // (the game's exposure opens ~2.8x at night: their light opened only by part of that, or they would blaze)
    mesh.onBeforeRender = (renderer) => { this.u.uVis.value = this.visBase * Math.sqrt(clamp(0.92 / Math.max(renderer.toneMappingExposure, 1e-3), 0.35, 1)); };
    scene.add(mesh);
    this.w = [];
    for (let i = 0; i < n; i++) {
      this.w.push({ alive: false, fade: 0, x: 0, z: 0, y: 0, heading: 0, yaw: 0, v: 0.6, hover: 0.7, seed: this.rng(), size: 1, check: 0, retry: 0 });
      _m.makeScale(0, 0, 0);
      mesh.setMatrixAt(i, _m);
    }
    this.t = 0; this.on = false; this.first = true;
  }
  // one place in the forest round the eye: ahead of it (within ~75 degrees each side) at 40-120 m, or anywhere at
  // 25-120 m when filling the wood at first; not too close to another
  spawn(w, cam, fwdYaw, anywhere) {
    const rng = this.rng, r0 = anywhere ? R_NEAR : 40;
    for (let k = 0; k < 10; k++) {
      const a = anywhere ? rng() * TAU : fwdYaw + (rng() - 0.5) * 2.6, r = r0 + (R_FAR - r0) * rng();
      const x = cam.x + Math.sin(a) * r, z = cam.z + Math.cos(a) * r;
      if (!this.forest(x, z) || this.w.some(o => o !== w && o.alive && Math.hypot(o.x - x, o.z - z) < 8)) continue;
      Object.assign(w, { alive: true, x, z, heading: rng() * TAU, v: 0.4 + 0.4 * rng(), hover: 0.4 + 0.6 * rng(), size: 0.92 + 0.2 * rng(), seed: rng(), check: 0 });
      w.yaw = w.heading;
      return true;
    }
    return false;
  }
  // every frame. active false: nothing drawn, nothing done. night 0..1 (day..night)
  update(dt, { camera, active, night = 0 } = {}) {
    if (!active || !camera) { if (this.on) { this.on = false; this.mesh.visible = false; } return; }
    this.on = true; this.mesh.visible = true;
    dt = clamp(dt || 0, 0, 0.1);
    const t = this.t += dt;
    this.u.uTime.value = t;
    this.visBase = 0.55 + 0.45 * smooth(night / 0.85);   // (V131: that world's day is dark too - under its black sun they still show)
    const cam = _cam.setFromMatrixPosition(camera.matrixWorld);
    _fwd.setFromMatrixColumn(camera.matrixWorld, 2).negate();
    const fwdYaw = Math.atan2(_fwd.x, _fwd.z), fl = Math.hypot(_fwd.x, _fwd.z) || 1;
    let budget = this.first ? this.n : 2;       // (spawn tries a frame: each up to 10 looks at the forest mask)
    const A = this.aW.array;
    this.w.forEach((w, i) => {
      if (w.alive) {
        // a slow wander; turning back where the forest ends ahead
        w.heading += (Math.sin(t * 0.21 + w.seed * 17) * 0.25 + Math.sin(t * 0.057 + w.seed * 5) * 0.12) * dt;
        w.check -= dt;
        if (w.check <= 0) {
          w.check = 0.5;
          if (!this.forest(w.x + Math.sin(w.heading) * 4, w.z + Math.cos(w.heading) * 4)) w.heading += Math.PI * (0.6 + 0.6 * this.rng());
        }
        w.x += Math.sin(w.heading) * w.v * dt; w.z += Math.cos(w.heading) * w.v * dt;
        const dx = w.x - cam.x, dz = w.z - cam.z, d = Math.hypot(dx, dz) || 1;
        // fallen far behind, or far out: let it go (it fades out) and bring it back ahead
        if (d > R_LOSE || (d > 70 && (dx * _fwd.x + dz * _fwd.z) / (d * fl) < -0.25)) w.alive = false;
        // facing where it drifts - and, near the eye, turning to watch it
        const watch = 1 - smooth((d - 12) / 18), toEye = Math.atan2(-dx, -dz);
        const yawT = w.heading + wrapA(toEye - w.heading) * watch;
        w.yaw = wrapA(w.yaw + wrapA(yawT - w.yaw) * lag(dt, 1.5));
      } else if (w.fade < 0.02) {
        w.retry -= dt;
        if (w.retry <= 0 && budget > 0) { budget--; if (!this.spawn(w, cam, fwdYaw, this.first)) w.retry = 1; else w.fade = 0; }
      }
      w.fade += ((w.alive ? 1 : 0) - w.fade) * lag(dt, w.alive ? 1.2 : 0.6);
      if (w.fade < 0.01 && !w.alive) { _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); A[i * 4] = 0; return; }
      // floating, bobbing slowly, leaning a little into its drift, swaying
      w.y = this.ground(w.x, w.z) + w.hover + 0.12 * Math.sin(t * 0.8 + w.seed * 10);
      _q.setFromEuler(_e.set(0.07, w.yaw, 0.04 * Math.sin(t * 0.6 + w.seed * 7), 'YXZ'));
      _m.compose(_p.set(w.x, w.y, w.z), _q, _s.setScalar(w.size * 1.25));   // (V131: a head taller than a man)
      this.mesh.setMatrixAt(i, _m);
      A[i * 4] = w.fade; A[i * 4 + 1] = w.seed; A[i * 4 + 2] = w.v / 0.8; A[i * 4 + 3] = 0;
    });
    this.first = false;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.aW.needsUpdate = true;
  }
  dispose() {
    this.scene.remove(this.mesh);
    this.geometry.dispose(); this.material.dispose(); this.mesh.dispose();
  }
}
