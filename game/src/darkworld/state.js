import * as THREE from 'three';

// (V130) The portal on the hill (45°07'16.1"N 25°41'55.7"E) and the world beyond it: the same map, 1:1, in a dark
// fantasy style. Both worlds are one scene drawn once: which world a pixel shows is decided per pixel, by whether the
// eye looks at it through the portal's opening - in the normal world the dark one shows only through the opening, in
// the dark world everywhere but through it. Every shader that has to know shares these uniforms (by reference) and
// the GLSL below: the post pass (darkpass.js), the sky (sky.js), the embers (embers.js), the portal's own effects.
export const PORTAL_PIN = { lat: 45 + 7 / 60 + 16.1 / 3600, lon: 25 + 41 / 60 + 55.7 / 3600 };

export const DW = {
  world: 0,                                   // 0: the normal world, 1: the dark world (the one you are in)
  uniforms: {
    uDWorld: { value: 0 },                    // = DW.world, for the shaders
    uDPortalC: { value: new THREE.Vector3() },             // the opening's centre (world, m)
    uDPortalN: { value: new THREE.Vector3(0, 0, 1) },      // the unit normal of its plane
    uDPortalU: { value: new THREE.Vector3(1, 0, 0) },      // the unit axis across it (in its plane, level)
    uDPortalV: { value: new THREE.Vector3(0, 1, 0) },      // the unit axis up it (in its plane)
    uDPortalR: { value: new THREE.Vector2(0, 0) },         // its half-width and half-height (m); 0, 0 while closed
    uDTime: { value: 0 },                     // seconds, for the effects' motion
    uDFlash: { value: 0 },                    // the dark world's lightning, 0..1 (its sky and the land lit by it)
  },
};

// The mask. A ray from the eye C along the unit direction dir, to a surface at distance dist along it (a huge
// number - 1e9 - for the sky and the far relief): does it cross the portal's opening on its way?
export const DW_MASK_GLSL = /* glsl */`
uniform float uDWorld;
uniform vec3 uDPortalC;
uniform vec3 uDPortalN;
uniform vec3 uDPortalU;
uniform vec3 uDPortalV;
uniform vec2 uDPortalR;
// where the ray crosses the portal's plane between the eye and the surface: xy = the opening's ellipse coordinates
// there (length 1 on its rim), z = 1 if it crosses the plane in that stretch, else 0 (then xy = 0)
vec3 dwCross(vec3 C, vec3 dir, float dist) {
  float dn = dot(dir, uDPortalN);
  if (abs(dn) < 1e-6 || uDPortalR.x <= 0.0 || uDPortalR.y <= 0.0) return vec3(0.0);
  float t = dot(uDPortalC - C, uDPortalN) / dn;
  if (t <= 0.0 || t >= dist) return vec3(0.0);
  vec3 X = C + dir * t - uDPortalC;
  return vec3(dot(X, uDPortalU) / uDPortalR.x, dot(X, uDPortalV) / uDPortalR.y, 1.0);
}
// how much of the other world shows along the ray: 1 through the opening, 0 elsewhere (soft over the rim's last 3 %)
float dwThrough(vec3 C, vec3 dir, float dist) {
  vec3 c = dwCross(C, dir, dist);
  return c.z * (1.0 - smoothstep(0.97, 1.0, length(c.xy)));
}
// 1 where the ray shows the dark world, 0 where it shows the normal one
float dwDark(vec3 C, vec3 dir, float dist) {
  float t = dwThrough(C, dir, dist);
  return mix(t, 1.0 - t, uDWorld);
}
`;

// the same test on the CPU (crossing, sound, tests): 1 where the dark world shows along the ray, else 0 (hard edge)
const _X = new THREE.Vector3();
export function dwDarkCPU(C, dir, dist) {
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

// switch worlds (the uniforms follow)
export function setWorld(w) { DW.world = w ? 1 : 0; DW.uniforms.uDWorld.value = DW.world; }
