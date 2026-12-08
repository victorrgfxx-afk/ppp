import * as THREE from 'three';
import { DW, DREAM_PIN } from './state.js';
import { addHolePoly } from '../geo/data.js';

// (V135) The dream portal: on the Prahova's bank, at the end of Strada Gării (past its junction with Strada Cireșului
// and the riverside track, the water a few metres behind it), facing up the street - who walks down it to the river
// walks into it. A ring of white marble and gold standing on a round marble dais of two steps, a vine of light wound
// round it with glowing flowers, a golden crescent and star at its crown, two slender columns with glowing orbs
// either side; a soft golden halo behind it, petals turning round it, motes rising. Closed it is a thin bright line;
// within ~60 m it blooms open over ~2.2 s (onOpen: the chime); it closes slowly beyond ~140 m. Through its opening
// (from this world) the dream world shows - the same map dreamed (state.js: dwDream; the dream pass draws its rim);
// stepped through (the eye crossing its plane inside the open circle) it reports 'enter' or 'leave' (main.js runs the
// loading and switches the world). It belongs to this world and the dream one: in the dark world it is not there
// (hidden, its stone not solid, its dais not walked on).

const RO = 2.5;                         // (m) the opening's radius
const RING_R = 2.72, TUBE = 0.2;        // the ring: its middle radius and its tube's
const DAIS_R = [3.6, 4.4], STEP = 0.21; // the dais: the inner disc and the outer step's radii, each step's rise
const COL_A = 3.35;                     // the columns' distance either side of the opening's middle
const OPEN_AT = 60, CLOSE_AT = 140, OPEN_S = 2.2, CLOSE_S = 6;
const ease = (x) => x * x * (3 - 2 * x);

// before the terrain is built (geo/index.js): no trees, fences or garden on the dais's spot - a lawn
export function prepareDreamGround() {
  const P = [];
  for (let i = 0; i < 28; i++) { const t = i / 28 * Math.PI * 2; P.push([DREAM_PIN.x + Math.cos(t) * 9, DREAM_PIN.z + Math.sin(t) * 9]); }
  addHolePoly(P, { lawn: true, noFences: true });
}

// the petals and motes: a vortex round the ring, all in the vertex shader (per instance: phase, radius, speed, size)
const SWIRL_VERT = /* glsl */`
attribute vec4 aP;               // phase (0..1), radius factor, speed, size
uniform float uTime, uOpen, uKind;
uniform vec3 uC, uU, uV, uN;
varying float vA; varying vec2 vUv; varying float vK;
void main() {
  vUv = uv; vK = aP.x;
  float t = uTime * aP.z * (0.6 + 0.6 * uOpen);
  vec3 p;
  if (uKind < 0.5) {
    // petals: round the ring, spiralling in and out, drifting along its axis
    float a = aP.x * 6.2832 + t * 0.35;
    float r = ${RING_R.toFixed(2)} * (0.75 + 0.55 * aP.y) + 0.35 * sin(t * 0.7 + aP.x * 31.0);
    p = uC + (uU * cos(a) + uV * sin(a)) * r + uN * (sin(t * 0.5 + aP.x * 17.0) * 1.3);
    vA = (0.35 + 0.65 * uOpen) * (0.6 + 0.4 * sin(t * 2.0 + aP.x * 40.0));
  } else {
    // motes: rising from the dais in a slow column, fading out up high
    float h = fract(aP.x + t * 0.06);
    float a = aP.x * 91.0 + t * 0.2;
    float r = 0.6 + 3.4 * aP.y;
    p = uC + vec3(0.0, -${RO.toFixed(2)} + h * 8.0, 0.0) + (uU * cos(a) + uN * sin(a)) * r;
    vA = (0.25 + 0.75 * uOpen) * sin(h * 3.1416);
  }
  // a camera-facing quad (its corners from the uv), turning slowly
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float s = aP.w, ca = cos(t + aP.x * 9.0), sa = sin(t + aP.x * 9.0);
  vec2 c = (uv - 0.5) * s;
  c = vec2(c.x * ca - c.y * sa, c.x * sa + c.y * ca) * (uKind < 0.5 ? vec2(1.0, 0.62) : vec2(1.0));
  vec3 wp = p + right * c.x + up * c.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;
const SWIRL_FRAG = /* glsl */`
uniform float uKind;
varying float vA; varying vec2 vUv; varying float vK;
void main() {
  vec2 q = vUv - 0.5;
  float d = length(q * vec2(1.0, uKind < 0.5 ? 1.25 : 1.0));
  float a = (1.0 - smoothstep(0.18, 0.5, d)) * vA;
  if (a < 0.01) discard;
  vec3 c = uKind < 0.5 ? mix(vec3(1.0, 0.72, 0.86), vec3(1.0, 0.95, 0.85), fract(vK * 7.3)) : vec3(1.0, 0.86, 0.5);
  gl_FragColor = vec4(c * a * 1.6, a);
}`;

// the halo: a soft disc of golden light behind the ring, both sides
const HALO_FRAG = /* glsl */`
uniform float uOpen, uTime;
varying vec2 vUv;
void main() {
  vec2 q = (vUv - 0.5) * 2.0;
  float r = length(q);
  float a = exp(-r * r * 3.2) * (0.25 + 0.75 * uOpen) * (0.85 + 0.15 * sin(uTime * 1.3));
  float ring = exp(-pow((r - 0.5) * 9.0, 2.0)) * 0.5 * uOpen;
  vec3 c = mix(vec3(1.0, 0.78, 0.45), vec3(1.0, 0.93, 0.8), exp(-r * 4.0));
  gl_FragColor = vec4(c * (a + ring) * 0.55, (a + ring) * 0.55);
}`;
const HALO_VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export class DreamPortal {
  // groundAt(x, z): the terrain's height (world.groundHeight without a ref)
  constructor(scene, { groundAt } = {}) {
    this.scene = scene;
    const g = groundAt || (() => 0), x = DREAM_PIN.x, z = DREAM_PIN.z;
    // its frame: facing up the street (the normal toward -z), across it along x
    const n = [0, -1], u = [1, 0];
    let hi = -1e9, lo = 1e9;
    for (let r = 0; r <= DAIS_R[1] + 0.3; r += 0.6) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, h = g(x + Math.cos(a) * r, z + Math.sin(a) * r); hi = Math.max(hi, h); lo = Math.min(lo, h); }
    const base = hi + 0.04, top = base + 2 * STEP;
    this.S = { x, z, n, u, base, top, lo, c: [x, top + RO + 0.02, z] };
    this.onOpen = null; this.suppress = false;
    this.state = 0; this._open = 0; this.t = 0; this.prevD = null;
    this._cam = new THREE.Vector3(); this._prev = new THREE.Vector3(); this._x = new THREE.Vector3(); this._c = new THREE.Vector3(...this.S.c);
    this.group = new THREE.Group();
    this.group.name = 'dream-portal';
    this._build();
    scene.add(this.group);
    this._frame();
  }

  _build() {
    const S = this.S, G = this.group, C = new THREE.Vector3(...S.c);
    const marble = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.32, metalness: 0.0 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xe8c068, roughness: 0.28, metalness: 0.85, emissive: 0x5a3a08, emissiveIntensity: 0.6 });
    const vine = new THREE.MeshStandardMaterial({ color: 0x9fd08a, roughness: 0.6, emissive: 0x3a8a3a, emissiveIntensity: 0.5 });
    const bloom = new THREE.MeshBasicMaterial({ color: 0xffd6ec });
    const core = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });
    const orb = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
    this.mats = { marble, gold, vine, bloom, core, orb };
    const add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; m.userData.noAO = true; G.add(m); return m; };
    // the dais: an outer step and the inner disc, their skirt down into the ground
    const skirt = S.top - S.lo + 0.6;
    const d1 = add(new THREE.CylinderGeometry(DAIS_R[1], DAIS_R[1] + 0.05, skirt - STEP, 48), marble); d1.position.set(S.x, S.top - STEP - (skirt - STEP) / 2, S.z);
    const d2 = add(new THREE.CylinderGeometry(DAIS_R[0], DAIS_R[0], STEP + 0.02, 48), marble); d2.position.set(S.x, S.top - (STEP + 0.02) / 2, S.z);
    const inl = add(new THREE.TorusGeometry(DAIS_R[0] - 0.25, 0.035, 6, 64), gold, false); inl.rotation.x = Math.PI / 2; inl.position.set(S.x, S.top + 0.005, S.z);
    const inl2 = add(new THREE.TorusGeometry(DAIS_R[1] - 0.2, 0.03, 6, 64), gold, false); inl2.rotation.x = Math.PI / 2; inl2.position.set(S.x, S.top - STEP + 0.005, S.z);
    // the ring, in the plane across the street (its axis along the normal: -z)
    const ring = add(new THREE.TorusGeometry(RING_R, TUBE, 20, 96), marble); ring.position.copy(C);
    const band = add(new THREE.TorusGeometry(RING_R, TUBE * 1.04, 6, 96, Math.PI * 2), gold, false); band.position.copy(C); band.scale.set(1, 1, 0.35);
    // the vine of light: a helix wound round the ring's tube, leaves and glowing flowers along it
    const pts = [], TURNS = 11, NV = 600;
    for (let i = 0; i <= NV; i++) {
      const f = i / NV * Math.PI * 2, th = f * TURNS, rr = TUBE + 0.06;
      const R = RING_R + rr * Math.cos(th);
      pts.push(new THREE.Vector3(C.x + Math.cos(f) * R, C.y + Math.sin(f) * R, C.z + rr * Math.sin(th)));
    }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 900, 0.03, 5, true), vine, false);
    const petal = new THREE.Shape(); petal.moveTo(0, 0); petal.quadraticCurveTo(0.07, 0.06, 0, 0.16); petal.quadraticCurveTo(-0.07, 0.06, 0, 0);
    const flowerGeo = [];
    for (let k = 0; k < 5; k++) { const pg = new THREE.ShapeGeometry(petal); pg.rotateZ(k / 5 * Math.PI * 2); flowerGeo.push(pg); }
    const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.08, 0.1, 0, 0.24); leafShape.quadraticCurveTo(-0.08, 0.1, 0, 0);
    for (let i = 0; i < 44; i++) {
      const f = (i + 0.5) / 44 * Math.PI * 2, th = f * TURNS, rr = TUBE + 0.07, R = RING_R + rr * Math.cos(th);
      const P = new THREE.Vector3(C.x + Math.cos(f) * R, C.y + Math.sin(f) * R, C.z + rr * Math.sin(th));
      const out = new THREE.Vector3(Math.cos(f) * Math.cos(th), Math.sin(f) * Math.cos(th), Math.sin(th));
      if (i % 2 === 0) {
        for (const pg of flowerGeo) { const m = add(pg.clone(), bloom, false); m.position.copy(P).addScaledVector(out, 0.02); m.lookAt(P.clone().addScaledVector(out, 1)); m.scale.setScalar(0.9 + 0.3 * Math.sin(i * 7.1)); }
        const cm = add(new THREE.SphereGeometry(0.045, 8, 6), core, false); cm.position.copy(P).addScaledVector(out, 0.04);
      } else {
        const lm = add(new THREE.ShapeGeometry(leafShape), vine, false); lm.position.copy(P); lm.lookAt(P.clone().addScaledVector(out, 1)); lm.rotateZ(f + i);
      }
    }
    for (const pg of flowerGeo) pg.dispose();
    // the crown: a golden crescent and a star over the ring's top
    const cres = new THREE.Shape(); cres.absarc(0, 0, 0.42, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.absarc(0.17, 0.08, 0.36, 0, Math.PI * 2, true); cres.holes.push(hole);
    const cr = add(new THREE.ExtrudeGeometry(cres, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 32 }), gold);
    cr.position.set(C.x - 0.05, C.y + RING_R + TUBE + 0.55, C.z - 0.03);
    const star = new THREE.Shape();
    for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k / 10 * Math.PI * 2, r = k % 2 ? 0.08 : 0.2; if (k === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r); else star.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    const st = add(new THREE.ExtrudeGeometry(star, { depth: 0.04, bevelEnabled: false }), core, false);
    st.position.set(C.x + 0.34, C.y + RING_R + TUBE + 0.9, C.z - 0.02);
    // the columns: slender, fluted by their many sides, a gold capital, a glowing orb on each
    this.orbs = [];
    for (const s of [-1, 1]) {
      const cx = S.x + S.u[0] * s * COL_A, cz = S.z + S.u[1] * s * COL_A, h = RO * 2 + 0.9;
      const col = add(new THREE.CylinderGeometry(0.17, 0.21, h, 16), marble); col.position.set(cx, S.top + h / 2, cz);
      const cap = add(new THREE.CylinderGeometry(0.3, 0.2, 0.22, 16), gold); cap.position.set(cx, S.top + h + 0.11, cz);
      const bse = add(new THREE.CylinderGeometry(0.3, 0.34, 0.2, 16), gold); bse.position.set(cx, S.top + 0.1, cz);
      const ob = add(new THREE.SphereGeometry(0.26, 20, 14), orb, false); ob.position.set(cx, S.top + h + 0.5, cz);
      this.orbs.push(ob);
    }
    // the halo behind the ring (in its plane, a little behind it, both sides)
    this.haloU = { uOpen: { value: 0 }, uTime: { value: 0 } };
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(RING_R * 4.4, RING_R * 4.4), new THREE.ShaderMaterial({
      uniforms: this.haloU, vertexShader: HALO_VERT, fragmentShader: HALO_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
    halo.position.copy(C).add(new THREE.Vector3(0, 0, 0.35)); halo.renderOrder = 3; halo.userData.noAO = true;
    G.add(halo); this.halo = halo;
    // the petals and the motes
    this.swirlU = { uTime: { value: 0 }, uOpen: { value: 0 }, uC: { value: C.clone() }, uU: { value: new THREE.Vector3(1, 0, 0) }, uV: { value: new THREE.Vector3(0, 1, 0) }, uN: { value: new THREE.Vector3(0, 0, -1) } };
    const swirl = (n, kind, size) => {
      const geo = new THREE.InstancedBufferGeometry();
      const q = new THREE.PlaneGeometry(1, 1);
      geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
      const a = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { a[i * 4] = Math.random(); a[i * 4 + 1] = Math.random(); a[i * 4 + 2] = 0.6 + Math.random() * 0.8; a[i * 4 + 3] = size * (0.6 + Math.random() * 0.8); }
      geo.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4));
      geo.instanceCount = n;
      const mat = new THREE.ShaderMaterial({ uniforms: { ...this.swirlU, uKind: { value: kind } }, vertexShader: SWIRL_VERT, fragmentShader: SWIRL_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 4; m.userData.noAO = true;
      G.add(m);
      return m;
    };
    this.petals = swirl(90, 0, 0.16); this.motes = swirl(70, 1, 0.07);
  }

  // the opening's frame and size in the shared uniforms (the dream pass, the sky, the masks read them): every frame
  _frame() {
    const u = DW.uniforms, S = this.S, r = this.suppress ? 0 : RO * Math.max(0.035, ease(this._open));
    u.uVPortalC.value.set(S.c[0], S.c[1], S.c[2]);
    u.uVPortalN.value.set(S.n[0], 0, S.n[1]);
    u.uVPortalU.value.set(S.u[0], 0, S.u[1]);
    u.uVPortalV.value.set(0, 1, 0);
    u.uVPortalR.value.set(r, r);
  }

  get site() { return this.S; }
  get openness() { return this._open; }

  // every frame: the opening (by the eye's distance), its effects, and whether the eye has just stepped through it
  // ('enter' from this world, 'leave' from the dream one; null otherwise). night 0..1
  update(dt, camera, night = 0) {
    dt = Math.min(Math.max(dt || 0, 0), 0.25);
    this.t += dt;
    // (not in the dark world: hidden, closed)
    this.suppress = DW.world === 1;
    this.group.visible = !this.suppress;
    const cam = camera.getWorldPosition(this._cam), C = this._c, dist = cam.distanceTo(C);
    if (this.state <= 0 && dist < OPEN_AT && !this.suppress) { this.state = 1; if (this.onOpen) this.onOpen(); }
    else if (this.state === 1 && (dist > CLOSE_AT || this.suppress)) this.state = -1;
    if (this.state === 1) this._open = Math.min(1, this._open + dt / OPEN_S);
    else if (this.state === -1) { this._open = Math.max(0, this._open - dt / CLOSE_S); if (this._open === 0) this.state = 0; }
    this._frame();
    const o = this._open, t = this.t;
    this.haloU.uOpen.value = o; this.haloU.uTime.value = t;
    this.swirlU.uTime.value = t; this.swirlU.uOpen.value = o;
    for (const m of [this.petals, this.motes]) { m.material.uniforms.uTime.value = t; m.material.uniforms.uOpen.value = o; }
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.7);
    this.mats.gold.emissiveIntensity = 0.45 + 0.6 * o * pulse + 0.5 * night;
    this.mats.vine.emissiveIntensity = 0.4 + 0.8 * o * (0.5 + 0.5 * Math.sin(t * 2.3 + 1)) + 0.6 * night;
    for (const [i, ob] of this.orbs.entries()) ob.scale.setScalar(1 + 0.08 * Math.sin(t * 2.1 + i * 2));
    this.petals.visible = this.motes.visible = dist < 260;
    this.halo.visible = dist < 900;
    // the step through: the eye's side of the opening's plane changed since the last frame, where it crossed it inside
    // the open circle (a jump of more than 5 m - a teleport - is no step)
    let ev = null;
    const N = DW.uniforms.uVPortalN.value, d = this._x.copy(cam).sub(C).dot(N);
    if (!this.suppress && this.prevD !== null && (d >= 0) !== (this.prevD >= 0) && cam.distanceTo(this._prev) <= 5) {
      const X = this._x.copy(this._prev).lerp(cam, this.prevD / (this.prevD - d)).sub(C), r = DW.uniforms.uVPortalR.value.x;
      const ex = (X.x * this.S.u[0] + X.z * this.S.u[1]) / r, ey = X.y / r;
      if (o > 0.9 && ex * ex + ey * ey < 1) ev = DW.world === 0 ? 'enter' : 'leave';
    }
    this._prev.copy(cam); this.prevD = d;
    return ev;
  }

  // the dais walked on: the inner disc, the outer step (null off it)
  floorAt(x, z) {
    const S = this.S, r = Math.hypot(x - S.x, z - S.z);
    if (r <= DAIS_R[0]) return S.top;
    if (r <= DAIS_R[1]) return S.top - STEP;
    return null;
  }
  // into a collision world: the ring's sides and the columns solid (ghosts in the dark world), the dais walked on
  register(world) {
    const S = this.S, boxes = [];
    for (const s of [-1, 1]) {
      // the ring beside the opening (its tube from the opening's edge out), the column
      boxes.push(world.addStatic(new world.Box(S.x + s * (RO + 0.3), S.z, 0.32, 0.3, 0, S.top - 0.5, S.top + RO * 2 + 0.6, 'dream-portal')));
      boxes.push(world.addStatic(new world.Box(S.x + s * COL_A, S.z, 0.3, 0.3, 0, S.top - 0.5, S.top + RO * 2 + 2, 'dream-portal')));
    }
    // the ring's crown over the opening (only the tall reach it; nothing to walk into but its sides)
    this.boxes = boxes;
    const R = DAIS_R[1] + 0.1;
    world.addRegion(S.x - R, S.x + R, S.z - R, S.z + R, 0, (x, z) => (DW.world !== 1 ? this.floorAt(x, z) : null) ?? world.terrainFn(x, z));
  }
  setWorld(w) { for (const b of this.boxes || []) b.ghost = w === 1; }
}
