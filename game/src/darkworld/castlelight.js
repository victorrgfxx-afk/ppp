import * as THREE from 'three';

// (V134) The light inside a castle's keep (castles.js). Its halls, stairs and chambers are closed stone: the sun does
// not reach them (lighting.js: the sun's term is scaled by 1 - clIn), the sky only faintly through the slits and the
// door, and what lights them is fire - the torches in their sconces, the braziers, the chandelier's candles, the
// hearth - each a point of warm light falling off with distance (its flicker set on the CPU, castles.js).
// One keep at a time is lit (the nearest: one can be inside only one), its frame and its fires in shared uniforms; the
// patch goes on the castles' own materials and on the knights' (the guards inside). Outside the keep the fires still
// light what they are near (the gate's torches at night); the sky and the sun there are left as they were.
export const CL_N = 24;
export const CL = {
  uL: { value: Array.from({ length: CL_N }, () => new THREE.Vector4()) },   // world position, strength (0: off)
  uC: { value: new THREE.Color(1.0, 0.56, 0.24) },                           // the flames' colour (~1800 K)
  uInv: { value: new THREE.Matrix4() },                                      // world -> the keep's frame (x across, z toward the gate)
  uBox: { value: new THREE.Vector4(0, 0, 1, -1) },                           // indoors: |x| < .x, |z| < .y, .z < height < .w
  uHole: { value: new THREE.Vector4(0, 0, 0, 0) },                           // the top stair's opening in the roof (local x0, x1, z0, z1)
  uHoleY: { value: 0 },                                                      // (from this height up: below it the stair under it is indoors)
  uFront: { value: 1e9 },                                                    // the doorway: past this local z what faces out is lit as outside
  uAmb: { value: new THREE.Color(0, 0, 0) },                                 // the fires' light bounced round the rooms
};

const PARS = /* glsl */`
#define CL_INDOOR
uniform vec4 clL[${CL_N}];
uniform vec3 clC;
uniform mat4 clInv;
uniform vec4 clBox;
uniform vec4 clHole;
uniform float clHoleY;
uniform float clFront;
uniform vec3 clAmb;
varying vec3 vClW;
`;
// before the lights: is this point inside the keep (its stone, its floors, its stairs - not the roof, not the stair's
// opening in it, not the outer faces)
const PRE = /* glsl */`
float clIn = 0.0;
{
  vec3 clP = (clInv * vec4(vClW, 1.0)).xyz;
  if (abs(clP.x) < clBox.x && abs(clP.z) < clBox.y && vClW.y > clBox.z && vClW.y < clBox.w &&
      !(vClW.y > clHoleY && clP.x > clHole.x && clP.x < clHole.y && clP.z > clHole.z && clP.z < clHole.w)) clIn = 1.0;
  // in the doorway what faces out (the shut door's leaves, seen from outside) has the sky's light, as an alcove has
  if (clIn > 0.5 && clP.z > clFront && (clInv * vec4(inverseTransformDirection(normal, viewMatrix), 0.0)).z > 0.3) clIn = 0.0;
}
`;
// before the sky's light is applied: most of it shut out indoors; the fires' light added (three's own direct term)
const LIGHT = /* glsl */`
{
  irradiance *= mix(1.0, 0.035, clIn); iblIrradiance *= mix(1.0, 0.035, clIn); radiance *= mix(1.0, 0.06, clIn);
  irradiance += clAmb * clIn;
  for (int i = 0; i < ${CL_N}; i++) {
    vec4 L = clL[i];
    if (L.w <= 0.0) continue;
    vec3 lw = L.xyz - vClW; float d2 = max(dot(lw, lw), 0.06);
    if (d2 > 1600.0) continue;
    IncidentLight clI;
    clI.direction = normalize(mat3(viewMatrix) * lw);
    clI.color = clC * (L.w / d2) * (1.0 - smoothstep(600.0, 1600.0, d2));
    clI.visible = true;
    RE_Direct(clI, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  }
}
`;

const done = new WeakSet();
export function castleLit(material) {
  if (!material || done.has(material)) return material;
  done.add(material);
  const prev = material.onBeforeCompile, key0 = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    sh.uniforms.clL = CL.uL; sh.uniforms.clC = CL.uC; sh.uniforms.clInv = CL.uInv; sh.uniforms.clBox = CL.uBox;
    sh.uniforms.clHole = CL.uHole; sh.uniforms.clHoleY = CL.uHoleY; sh.uniforms.clFront = CL.uFront; sh.uniforms.clAmb = CL.uAmb;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vClW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  #ifdef USE_INSTANCING
    vClW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #else
    vClW = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <lights_fragment_begin>', PRE + '#include <lights_fragment_begin>')
      .replace('#include <lights_fragment_end>', LIGHT + '#include <lights_fragment_end>');
  };
  material.customProgramCacheKey = () => key0 + '|cl3';
  material.needsUpdate = true;
  return material;
}
