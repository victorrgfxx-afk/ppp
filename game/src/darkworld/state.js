import * as THREE from 'three';

// (V130) The portal on the hill (45°07'16.1"N 25°41'55.7"E) and the world beyond it: the same map, 1:1, in a dark
// fantasy style. Both worlds are one scene drawn once: which world a pixel shows is decided per pixel, by whether the
// eye looks at it through the portal's opening - in the normal world the dark one shows only through the opening, in
// the dark world everywhere but through it. Every shader that has to know shares these uniforms (by reference) and
// the GLSL below: the post pass (darkpass.js), the sky (sky.js), the embers (embers.js), the portal's own effects.
export const PORTAL_PIN = { lat: 45 + 7 / 60 + 16.1 / 3600, lon: 25 + 41 / 60 + 55.7 / 3600 };

// (V135) a second portal and a third world: on the Prahova's bank past the end of Strada Gării, the dream world (the
// same map dreamed: dreamworld/). Each portal joins this world to one other only: the dark one does not exist in the
// dream world, nor the dream one in the dark world.
export const DREAM_PIN = { x: 0, z: 186 };    // (game metres: the street's axis, on the bank between the riverside track and the water)

export const DW = {
  world: 0,                                   // 0: the normal world, 1: the dark world, 2: the dream world (the one you are in)
  uniforms: {
    uDWorld: { value: 0 },                    // = DW.world, for the shaders
    uDPortalC: { value: new THREE.Vector3() },             // the opening's centre (world, m)
    uDPortalN: { value: new THREE.Vector3(0, 0, 1) },      // the unit normal of its plane
    uDPortalU: { value: new THREE.Vector3(1, 0, 0) },      // the unit axis across it (in its plane, level)
    uDPortalV: { value: new THREE.Vector3(0, 1, 0) },      // the unit axis up it (in its plane)
    uDPortalR: { value: new THREE.Vector2(0, 0) },         // its half-width and half-height (m); 0, 0 while closed
    uDTime: { value: 0 },                     // seconds, for the effects' motion
    uDFlash: { value: 0 },                    // the dark world's lightning, 0..1 (its sky and the land lit by it)
    uVPortalC: { value: new THREE.Vector3() },             // (V135) the dream portal's opening: centre, normal, axes, radii
    uVPortalN: { value: new THREE.Vector3(0, 0, 1) },
    uVPortalU: { value: new THREE.Vector3(1, 0, 0) },
    uVPortalV: { value: new THREE.Vector3(0, 1, 0) },
    uVPortalR: { value: new THREE.Vector2(0, 0) },
  },
};
// (the mask's uniforms, for a material's onBeforeCompile: sh.uniforms[k] = DW.uniforms[k] for each)
export const DW_MASK_KEYS = ['uDWorld', 'uDPortalC', 'uDPortalN', 'uDPortalU', 'uDPortalV', 'uDPortalR', 'uVPortalC', 'uVPortalN', 'uVPortalU', 'uVPortalV', 'uVPortalR'];

// The mask. A ray from the eye C along the unit direction dir, to a surface at distance dist along it (a huge
// number - 1e9 - for the sky and the far relief): does it cross the portal's opening on its way?
export const DW_MASK_GLSL = /* glsl */`
#ifndef DW_MASK
#define DW_MASK
uniform float uDWorld;
uniform vec3 uDPortalC;
uniform vec3 uDPortalN;
uniform vec3 uDPortalU;
uniform vec3 uDPortalV;
uniform vec2 uDPortalR;
uniform vec3 uVPortalC;
uniform vec3 uVPortalN;
uniform vec3 uVPortalU;
uniform vec3 uVPortalV;
uniform vec2 uVPortalR;
// where the ray crosses a portal's plane between the eye and the surface: xy = the opening's ellipse coordinates
// there (length 1 on its rim), z = 1 if it crosses the plane in that stretch, else 0 (then xy = 0)
vec3 dwCrossAt(vec3 C, vec3 dir, float dist, vec3 PC, vec3 PN, vec3 PU, vec3 PV, vec2 PR) {
  float dn = dot(dir, PN);
  if (abs(dn) < 1e-6 || PR.x <= 0.0 || PR.y <= 0.0) return vec3(0.0);
  float t = dot(PC - C, PN) / dn;
  if (t <= 0.0 || t >= dist) return vec3(0.0);
  vec3 X = C + dir * t - PC;
  return vec3(dot(X, PU) / PR.x, dot(X, PV) / PR.y, 1.0);
}
// the dark portal's crossing, and the dream portal's (V135)
vec3 dwCross(vec3 C, vec3 dir, float dist) { return dwCrossAt(C, dir, dist, uDPortalC, uDPortalN, uDPortalU, uDPortalV, uDPortalR); }
vec3 dvCross(vec3 C, vec3 dir, float dist) { return dwCrossAt(C, dir, dist, uVPortalC, uVPortalN, uVPortalU, uVPortalV, uVPortalR); }
// how much of the other world shows along the ray: 1 through the opening, 0 elsewhere (soft over the rim's last 3 %)
float dwThrough(vec3 C, vec3 dir, float dist) {
  vec3 c = dwCross(C, dir, dist);
  return c.z * (1.0 - smoothstep(0.97, 1.0, length(c.xy)));
}
float dvThrough(vec3 C, vec3 dir, float dist) {
  vec3 c = dvCross(C, dir, dist);
  return c.z * (1.0 - smoothstep(0.97, 1.0, length(c.xy)));
}
// 1 where the ray shows the dark world: from this world through its portal, in that world everywhere but through it,
// in the dream world nowhere
float dwDark(vec3 C, vec3 dir, float dist) {
  if (uDWorld > 1.5) return 0.0;
  float t = dwThrough(C, dir, dist);
  return mix(t, 1.0 - t, uDWorld);
}
// (V135) 1 where the ray shows the dream world: from this world through its portal, in it everywhere but through it
float dwDream(vec3 C, vec3 dir, float dist) {
  if (uDWorld > 0.5 && uDWorld < 1.5) return 0.0;
  float t = dvThrough(C, dir, dist);
  return uDWorld < 0.5 ? t : 1.0 - t;
}
// 1 where it shows this (the normal) world
float dwNormal(vec3 C, vec3 dir, float dist) { return clamp(1.0 - dwDark(C, dir, dist) - dwDream(C, dir, dist), 0.0, 1.0); }
#endif
`;

// the same test on the CPU (crossing, sound, tests): 1 where the dark world shows along the ray, else 0 (hard edge)
const _X = new THREE.Vector3();
export function dwDarkCPU(C, dir, dist) {
  if (DW.world === 2) return 0;
  const u = DW.uniforms, N = u.uDPortalN.value, R = u.uDPortalR.value;
  let through = 0;
  const dn = dir.dot(N);
  if (Math.abs(dn) > 1e-6 && R.x > 0 && R.y > 0) {
    const t = _X.copy(u.uDPortalC.value).sub(C).dot(N) / dn;
    if (t > 0 && t < dist) {
      _X.copy(dir).multiplyScalar(t).add(C).sub(u.uDPortalC.value);
      const ex = _X.dot(u.uDPortalU.value) / R.x, ey = _X.dot(u.uDPortalV.value) / R.y;
      through = Math.hypot(ex, ey) < 1 ? 1 : 0;
    }
  }
  return DW.world ? 1 - through : through;
}
// (V135) the same for the dream world: 1 where it shows along the ray
export function dwDreamCPU(C, dir, dist) {
  if (DW.world === 1) return 0;
  const u = DW.uniforms, N = u.uVPortalN.value, R = u.uVPortalR.value;
  let through = 0;
  const dn = dir.dot(N);
  if (Math.abs(dn) > 1e-6 && R.x > 0 && R.y > 0) {
    const t = _X.copy(u.uVPortalC.value).sub(C).dot(N) / dn;
    if (t > 0 && t < dist) {
      _X.copy(dir).multiplyScalar(t).add(C).sub(u.uVPortalC.value);
      const ex = _X.dot(u.uVPortalU.value) / R.x, ey = _X.dot(u.uVPortalV.value) / R.y;
      through = Math.hypot(ex, ey) < 1 ? 1 : 0;
    }
  }
  return DW.world === 2 ? 1 - through : through;
}

// switch worlds (the uniforms follow)
export function setWorld(w) { DW.world = w === 2 ? 2 : w ? 1 : 0; DW.uniforms.uDWorld.value = DW.world; }

// (V131) Make a material belong to the dark world: what it draws shows only where the eye looks into that world (the
// same per-pixel test as everything else: in the dark world everywhere but through the opening, in this one only
// through it). Works for plain, instanced and skinned meshes of the built-in materials; chains a hook the material
// already has and keeps programs apart. Shadows are not masked: switch castShadow with the world (DW.world).
export function dwOnly(material) {
  const prev = material.onBeforeCompile, key0 = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    for (const k of DW_MASK_KEYS) sh.uniforms[k] = DW.uniforms[k];
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDwW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  #ifdef USE_INSTANCING
    vDwW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #else
    vDwW = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDwW;\n' + DW_MASK_GLSL)
      .replace('void main() {', `void main() {
  { vec3 dwv = vDwW - cameraPosition; float dwd = length(dwv); if (dwDark(cameraPosition, dwv / max(dwd, 1e-4), dwd) < 0.5) discard; }`);
  };
  material.customProgramCacheKey = () => key0 + '|dwOnly';
  material.needsUpdate = true;
  return material;
}

// (V135) A material of the dream world only (its buildings, its creatures): what it draws shows only where the eye looks
// into that world (in it everywhere but through its portal, in this one only through it). As dwOnly otherwise.
export function dvOnly(material) {
  const prev = material.onBeforeCompile, key0 = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    for (const k of DW_MASK_KEYS) sh.uniforms[k] = DW.uniforms[k];
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDvW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  #ifdef USE_INSTANCING
    vDvW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #else
    vDvW = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDvW;\n' + DW_MASK_GLSL)
      .replace('void main() {', `void main() {
  { vec3 dvv = vDvW - cameraPosition; float dvd = length(dvv); if (dwDream(cameraPosition, dvv / max(dvd, 1e-4), dvd) < 0.5) discard; }`);
  };
  material.customProgramCacheKey = () => key0 + '|dvOnly';
  material.needsUpdate = true;
  return material;
}

// (V133) The other way round: a material of this world only - what it draws shows where the eye looks into this world
// and not into the dark one (cars, poles and wires, street lamps, road markings, people in today's clothes). Its
// shadows: switch castShadow with the world (see main.js: modern things).
export function nwOnly(material) {
  if (material.userData.nwOnly) return material;
  const prev = material.onBeforeCompile, key0 = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    for (const k of DW_MASK_KEYS) sh.uniforms[k] = DW.uniforms[k];
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vNwW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  #ifdef USE_INSTANCING
    vNwW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #else
    vNwW = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vNwW;\n' + DW_MASK_GLSL)
      .replace('void main() {', `void main() {
  { vec3 nwv = vNwW - cameraPosition; float nwd = length(nwv); if (dwNormal(cameraPosition, nwv / max(nwd, 1e-4), nwd) < 0.5) discard; }`);
  };
  material.customProgramCacheKey = () => key0 + '|nwOnly2';
  material.userData.nwOnly = true;
  material.needsUpdate = true;
  return material;
}
