import * as THREE from 'three';
import { DW, DW_MASK_GLSL } from './state.js';

// (V130) The dark world's air: embers rising slowly - glowing orange to red, flickering, cooling as they climb - and
// grey ash flakes falling, tumbling, both drifting on a slow wind. One field of each in a box round the camera (the
// particles' places wrapped round it in the shader: they stay put in the world as the eye moves, and they wrap at the
// box's faces, where they have faded out - nothing pops). They show only where the eye sees the dark world (the mask,
// state.js, per fragment): all round in that world, only through the portal's opening from this one.

const COUNT = { 'Scăzută': 300, 'Medie': 600, 'Înaltă': 900, 'Ultra': 1200 };
const BOX = new THREE.Vector3(60, 30, 60);
// (and ~45 % of each field in a smaller box round the eye: a uniform 60 m box leaves only a handful near it, every one
// a pixel; this one divides the drift's wrap below as the big one does)
const BOX_NEAR = new THREE.Vector3(20, 10, 20);
// Every particle moves at its own speed, k/10 of the field's drift (k = 6..14, whole): the drift can then wrap at 10
// boxes - every particle lands exactly on a copy of its own place - and its numbers stay small however long one plays.
const WRAP = 10;

const VERT = /* glsl */`
${DW_MASK_GLSL}
attribute vec4 aSeed;           // xyz: its place in the box (0..1); w: its own random number
uniform vec3 uBox;              // the box's size (m)
uniform vec3 uBoxNear;          // the near box's (m)
uniform vec3 uDrift;            // how far the field has drifted (m): the wind, the rise or the fall
uniform float uTime;
uniform float uSize;            // the sprite's size (m)
uniform float uPxH;             // the viewport's height (px)
uniform float uAsh;             // 0: embers, 1: ash
varying vec3 vWorld;
varying float vSize;            // the sprite's size as drawn (m)
varying float vBright;          // embers: its glow (flicker, cooling); ash: its opacity
varying float vPx;              // the sprite's size as drawn (px)
varying vec4 vRnd;
void main() {
  vec4 rnd = fract(aSeed.w * vec4(7.13, 13.71, 31.37, 57.91) + aSeed.xyzx * vec4(3.1, 5.7, 1.3, 9.1));
  float speed = (6.0 + floor(rnd.x * 9.0)) / 10.0;
  vec3 box = aSeed.w < 0.45 ? uBoxNear : uBox;
  vec3 p = aSeed.xyz * box + uDrift * speed;
  // each its own slow eddy
  float t = uTime;
  p += vec3(sin(t * (0.3 + 0.5 * rnd.y) + rnd.z * 6.283), 0.4 * sin(t * (0.5 + 0.6 * rnd.z) + rnd.w * 6.283),
            cos(t * (0.25 + 0.45 * rnd.w) + rnd.y * 6.283)) * (0.4 + 0.9 * rnd.y);
  // the copy of it nearest the eye
  vec3 rel = mod(p - cameraPosition + 0.5 * box, box) - 0.5 * box;
  vec3 wp = cameraPosition + rel;
  vec3 b = abs(rel) / (0.5 * box);
  float fade = 1.0 - smoothstep(0.7, 1.0, max(b.x, max(b.y, b.z)));
  // its height in the box: embers glow up from below and cool as they climb; ash fades in at the top
  float h = rel.y / box.y + 0.5;
  float life = uAsh > 0.5 ? 1.0 : smoothstep(0.0, 0.12, h) * (1.0 - smoothstep(0.5, 0.95, h));
  float fl = uAsh > 0.5 ? 1.0 : 0.55 + 0.45 * sin(t * (5.0 + 9.0 * rnd.w) + rnd.y * 40.0) * sin(t * (1.7 + 2.9 * rnd.z) + rnd.x * 20.0);
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  gl_Position = projectionMatrix * mv;
  float pxPerM = projectionMatrix[1][1] * 0.5 * uPxH / max(-mv.z, 0.05);
  float want = uSize * (0.6 + 0.8 * rnd.z) * pxPerM;
  // (under 1.5 px a sprite flickers in and out of the pixels: kept at 1.5, its light thinned by the area instead)
  float px = clamp(want, 1.5, 64.0);
  // (and none right at the eye: a blur filling the view)
  vBright = fade * life * fl * min(1.0, want * want / (px * px)) * smoothstep(0.8, 2.5, -mv.z);
  // (this world: a particle whose ray is nowhere near the opening is not drawn at all)
  vec3 dv = wp - cameraPosition;
  float dist = length(dv);
  vec3 cr = dwCross(cameraPosition, dv / max(dist, 1e-4), dist);
  if (vBright < 0.003 || -mv.z < 0.05 || (uDWorld < 0.5 && (cr.z < 0.5 || dot(cr.xy, cr.xy) > 1.4))) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); px = 0.0; }
  gl_PointSize = px;
  vPx = px;
  vSize = px / pxPerM;
  vWorld = wp;
  vRnd = rnd;
}`;

// (the fragment's own point on the sprite - a square facing the eye - for the mask: a particle on the rim is cut by it)
const MASK = /* glsl */`
bool dwHidden(vec2 pc) {
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 dv = vWorld + (right * pc.x - up * pc.y) * vSize - cameraPosition;
  float dist = length(dv);
  return dwDark(cameraPosition, dv / max(dist, 1e-4), dist) < 0.5;
}`;

const EMBER_FRAG = /* glsl */`
${DW_MASK_GLSL}
uniform float uGain;
varying vec3 vWorld;
varying float vSize;
varying float vBright;
varying float vPx;
varying vec4 vRnd;
${MASK}
void main() {
  vec2 pc = gl_PointCoord - 0.5;
  float r2 = dot(pc, pc) * 4.0;
  if (r2 > 1.0 || dwHidden(pc)) discard;
  // an orange to deep red core in a small glow (linear radiance: the tone mapping comes later). Saturated and not
  // too bright - ACES would bleach a brighter one to white, the dark palette then to ash. (A sprite of a few pixels
  // gets a broad core: a narrow one would fall between its pixels' centres and vanish.)
  vec3 hot = mix(vec3(1.0, 0.14, 0.02), vec3(1.0, 0.42, 0.08), clamp(vRnd.y * 0.8 + vBright * 0.3, 0.0, 1.0));
  float sharp = mix(2.5, 14.0, smoothstep(3.0, 14.0, vPx));
  float k = exp(-r2 * sharp) * 1.6 + exp(-r2 * 3.0) * (1.0 - r2) * 0.35;
  gl_FragColor = vec4(hot * k * vBright * uGain, 1.0);
}`;

const ASH_FRAG = /* glsl */`
${DW_MASK_GLSL}
uniform float uTime;
uniform vec3 uAshCol;
varying vec3 vWorld;
varying float vSize;
varying float vBright;
varying float vPx;
varying vec4 vRnd;
${MASK}
void main() {
  vec2 pc = gl_PointCoord - 0.5;
  // a ragged flake, tumbling: turned in the sprite, its width swinging as it turns over
  float a = vRnd.x * 6.283 + uTime * (0.6 + 1.4 * vRnd.y);
  vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * pc * 2.0;
  q.x /= 0.35 + 0.65 * abs(sin(uTime * (1.1 + 1.9 * vRnd.z) + vRnd.w * 6.283));
  float rr = length(q) * (1.0 + 0.18 * sin(atan(q.y, q.x) * 3.0 + vRnd.y * 6.283));
  if (rr > 1.0 || dwHidden(pc)) discard;
  gl_FragColor = vec4(uAshCol * (0.65 + 0.5 * vRnd.z), (1.0 - smoothstep(0.65, 1.0, rr)) * 0.85 * vBright);
}`;

const _vp = new THREE.Vector4();

export class Embers {
  constructor(scene, qualityLabel) {
    this.scene = scene;
    const n = COUNT[qualityLabel] ?? COUNT['Medie'];
    const nEmber = Math.round(n * 0.55), nAsh = n - nEmber;
    this.t = 0;
    this.drift = { ember: new THREE.Vector3(), ash: new THREE.Vector3() };
    // the viewport's height (px), for sizes in metres: read as each is drawn (the composer's buffers, the GoPro's
    // side views and any other camera alike)
    const pxH = { value: 1080 };
    const common = { ...DW.uniforms, uBox: { value: BOX.clone() }, uBoxNear: { value: BOX_NEAR.clone() }, uTime: { value: 0 }, uPxH: pxH };
    this.u = common;
    // the ash's colour by day (unlit: dimmed as the game's exposure opens at night, or it would glow in the dark)
    this.ashColor = new THREE.Color(0.11, 0.104, 0.106);
    const make = (count, seed, ash) => {
      const g = new THREE.BufferGeometry();
      const s = new Float32Array(count * 4);
      let a = seed >>> 0;
      const rnd = () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
      for (let i = 0; i < s.length; i++) s[i] = rnd();
      // (the draw count comes from `position`: its values are not used - the places are worked out in the shader)
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      g.setAttribute('aSeed', new THREE.BufferAttribute(s, 4));
      const m = new THREE.ShaderMaterial({
        uniforms: ash
          ? { ...common, uDrift: { value: this.drift.ash }, uSize: { value: 0.12 }, uAsh: { value: 1 }, uAshCol: { value: this.ashColor.clone() } }
          : { ...common, uDrift: { value: this.drift.ember }, uSize: { value: 0.16 }, uAsh: { value: 0 }, uGain: { value: 2.2 } },
        vertexShader: VERT, fragmentShader: ash ? ASH_FRAG : EMBER_FRAG,
        transparent: true, depthWrite: false, depthTest: true,
        blending: ash ? THREE.NormalBlending : THREE.AdditiveBlending,
      });
      const p = new THREE.Points(g, m);
      p.frustumCulled = false;
      p.visible = false;
      p.renderOrder = ash ? 5 : 6;
      p.raycast = () => {};                              // (nothing to hit: their places are in the shader)
      p.onBeforeRender = (renderer) => {
        pxH.value = renderer.getCurrentViewport(_vp).w;
        if (ash) m.uniforms.uAshCol.value.copy(this.ashColor).multiplyScalar(THREE.MathUtils.clamp(0.92 / Math.max(renderer.toneMappingExposure, 1e-3), 0.25, 1));
      };
      p.userData.noAO = true;
      scene.add(p);
      return p;
    };
    this.embers = make(nEmber, 0x5eed1, false);
    this.ash = make(nAsh, 0x5eed2, true);
  }
  // every frame: active false hides both (no draw, no cost); the camera is the shaders' own (cameraPosition)
  update(dt, camera, active) {
    const on = !!active;
    this.embers.visible = this.ash.visible = on;
    if (!on) return;
    dt = Math.min(Math.max(dt || 0, 0), 0.1);
    const t = this.t += dt;
    // a slow wind, veering a little, in lulls and breaths
    const ang = 0.6 + 0.35 * Math.sin(t * 0.031) + 0.2 * Math.sin(t * 0.017 + 1.3);
    const v = 0.9 + 0.45 * Math.sin(t * 0.07) * Math.sin(t * 0.023 + 0.4);
    const wx = Math.cos(ang) * v, wz = Math.sin(ang) * v;
    const step = (d, vx, vy, vz) => {
      d.x = THREE.MathUtils.euclideanModulo(d.x + vx * dt, BOX.x * WRAP);
      d.y = THREE.MathUtils.euclideanModulo(d.y + vy * dt, BOX.y * WRAP);
      d.z = THREE.MathUtils.euclideanModulo(d.z + vz * dt, BOX.z * WRAP);
    };
    step(this.drift.ember, wx, 0.55, wz);                // (rising on the fires' warm air)
    step(this.drift.ash, wx * 1.15, -0.42, wz * 1.15);   // (falling, light: carried a little further)
    this.u.uTime.value = t;
  }
  dispose() {
    for (const p of [this.embers, this.ash]) { this.scene.remove(p); p.geometry.dispose(); p.material.dispose(); }
  }
}
