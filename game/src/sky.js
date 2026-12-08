import * as THREE from 'three';
import { TEX } from './textures.js';
import { DW, DW_MASK_GLSL } from './darkworld/state.js';
import { DW_SKY_GLSL } from './darkworld/darksky.js';
import { DV_SKY_GLSL } from './darkworld/dreamsky.js';

// The sky dome: a blue gradient with the sun's aureole and a cloud layer that is either an even grey deck with a few
// thinner patches (overcast, like the user's late-September photos) or separate cumulus heaps lit from the sun's side
// (the sunny Street View captures). The weather presets are in lighting.js.
const vert = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  // just inside the far plane: exactly w/w gets clipped by rounding with a long view distance
  gl_Position = vec4(p.xy, p.w * 0.99995, p.w);
}`;

const frag = /* glsl */`
${DW_MASK_GLSL}
uniform float uDTime;
uniform float uDFlash;
${DW_SKY_GLSL}
${DV_SKY_GLSL}
uniform sampler2D uNoise;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uHorizonSun;   // the horizon on the sun's side (golden at a low sun; uHorizon: the rest)
uniform float uSunLow;      // how low the sun is under a clear sky (0 high or overcast, 1 at the horizon)
uniform vec3 uCloudLit;
uniform vec3 uCloudDark;
uniform float uTime;
uniform float uCover;
uniform float uCumulus;
uniform float uBright;
uniform float uDisk;
uniform float uEnvPass;
uniform float uEnvDesat;
uniform float uDip;       // how far below level the real horizon lies from the eye (the Earth's curve; radians)
uniform vec3 uGround;
uniform float uNight;
uniform float uHole;
uniform float uFlash;
uniform vec3 uFlashDir;          // (V118) where a storm's flash is: the cloud lit most round it (uFlashLoc 1)
uniform float uFlashLoc;
uniform vec3 uMoonDir;
uniform vec3 uMoonCol;
uniform sampler2D uVolMap;  // (V113) the volumetric cumulus, drawn into a map of the sky (clouds.js)
uniform float uVol;         // how much they take the 2D layer's place (the cumulus weathers; 0 on the lowest setting)
varying vec3 vDir;
float skyHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }

float fbm3(vec2 q, float t) {
  return texture2D(uNoise, q).r * 0.55 + texture2D(uNoise, q * 2.3 + 0.3).g * 0.3 + texture2D(uNoise, q * 5.1 - t).b * 0.15;
}

void main() {
  vec3 d = normalize(vDir);
  // the sky reaches down to the real horizon, which the Earth's curve sets below level: ~0.6 deg from the street
  // (405 m), ~1.1 deg from 1300 m (an aircraft's view); beneath it the ground (the env map: none)
  float y = d.y + uDip * (1.0 - uEnvPass);
  float mu = max(dot(d, uSunDir), 0.0);
  // the horizon's colour by azimuth, the sun's side and the rest (as the haze: air.js airToward); the sun's side golden
  // in a band along the horizon ~5-10 deg deep (the longest path through the haze), above it the sky's pale blue
  float toward = pow(max(0.5 + 0.5 * dot(d.xz, uSunDir.xz) * inversesqrt(max(dot(d.xz, d.xz) * dot(uSunDir.xz, uSunDir.xz), 1e-12)), 0.0), 2.5);
  vec3 hor = mix(uHorizon, uHorizonSun, toward * exp(-max(y, 0.0) * 9.0));
  vec3 sky = mix(hor, uZenith, pow(clamp(y, 0.0, 1.0), mix(0.55, 0.42, uCumulus)));
  // at a low sun the air around it scatters its reddened light: the sky's colour there times the sunlight's hue (to a
  // power growing towards the sun), brightness kept - blue through neutral to gold (orange added to the blue, or blended
  // with it, reads as mauve)
  vec3 lw = vec3(0.2126, 0.7152, 0.0722), hue = max(uSunColor / max(max(uSunColor.r, uSunColor.g), max(uSunColor.b, 1e-4)), vec3(1e-3));
  float k = uSunLow * pow(mu, 3.0), l0 = dot(sky, lw);
  sky *= pow(hue, vec3(k));
  sky *= l0 / max(dot(sky, lw), 1e-5) * (1.0 + 0.3 * k);
  // the bright aureole around the sun (forward scattering), the disk itself only in the visible sky
  sky += uSunColor * (mix(0.8 * pow(mu, 32.0), 0.22 * pow(mu, 5.0) + 0.6 * pow(mu, 90.0), uCumulus));
  sky += uSunColor * smoothstep(0.999955, 0.99999, mu) * 60.0 * uDisk * uCumulus;

  // clouds on a virtual plane: an even grey deck (overcast) or separate cumulus heaps lit from the sun's side
  float t = uTime * 0.0035;
  vec2 uv = d.xz / (max(y, 0.0) + 0.12);
  vec2 q = uv * mix(0.09, 0.055, uCumulus) + vec2(t, t * 0.4);
  // cumulus get ragged, crisp edges from a fine octave
  float c = fbm3(q, t) + (texture2D(uNoise, q * 9.7 + 0.71).g - 0.5) * 0.14 * uCumulus;
  float big = texture2D(uNoise, uv * 0.018 + vec2(t * 0.3, 0.0)).b;
  float cov = uCover + (big - 0.5) * 0.5;
  float soft = mix(0.4, 0.09, uCumulus);
  float dens = smoothstep(1.0 - cov - soft * 0.45, 1.0 - cov + soft * 0.55, c) * smoothstep(0.0, 0.05, uCover);   // (a clear sky: none)
  // a hole in the deck where the full moon looks through (night storm over the hill of the cross), 5-9 deg from it;
  // its rim ragged by +-2 deg of noise in the moon's own frame (a drawn circle read as a dark ring around the moon)
  float mm = max(dot(d, uMoonDir), 0.0);
  vec3 mr = d - uMoonDir * mm, me = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0)));
  vec2 mp = vec2(dot(mr, me), dot(mr, cross(me, uMoonDir)));         // (on the sky's plane at the moon, ~rad)
  float rag = texture2D(uNoise, mp * 1.3 + t * 2.0 + 0.17).r * 0.7 + texture2D(uNoise, mp * 3.4 + 0.53).g * 0.3;
  dens *= 1.0 - uHole * (1.0 - smoothstep(0.087, 0.157, length(mp) + (rag - 0.5) * 0.12));
  float thick = smoothstep(0.35, 0.95, c * dens);
  // cumulus: a step towards the sun through the density field tells the lit side from the shaded one
  vec2 ts = normalize(uSunDir.xz + vec2(1e-4)) * 0.03;
  float c2 = fbm3(q + ts, t);
  float lit = mix(1.0 - thick * 0.85, clamp(0.62 + (c - c2) * 5.0 - thick * 0.45, 0.0, 1.0), uCumulus);
  vec3 cloud = mix(uCloudDark, uCloudLit, lit);
  cloud += uSunColor * pow(mu, 8.0) * (1.0 - thick) * 0.6;
  // night: stars, the moon's disk (0.52 deg, with darker maria) and its halo, clouds silvered around it, lightning
  if (uNight > 0.001) {
    vec3 sq = d * 150.0, sc = floor(sq);
    float h = skyHash(sc);
    float star = step(0.9962, h) * (1.0 - smoothstep(0.08, 0.42, length(fract(sq) - 0.5))) * (0.4 + 3.0 * fract(h * 931.7));
    sky += vec3(0.85, 0.9, 1.0) * star * 0.05 * uNight * smoothstep(0.05, 0.3, y);
    vec3 lc = (d - uMoonDir * mm) / 0.00455;
    float maria = 0.78 + 0.22 * texture2D(uNoise, lc.xy * 0.35 + lc.z * 0.2 + 0.31).r;
    sky += uMoonCol * smoothstep(0.9999844, 0.9999881, mm) * 1.5 * maria * uNight;
    sky += uMoonCol * (0.12 * pow(mm, 1800.0) + 0.015 * pow(mm, 40.0)) * uNight;
    cloud += uMoonCol * pow(mm, 30.0) * (1.0 - thick) * 0.12 * uNight;
  }
  // (V118) a storm's flash lights the cloud round where it is (in the cloud, or where a bolt leaves its base) and
  // the rest of the deck less: the light spreads through it
  float fl = uFlash * mix(1.0, 0.22 + 2.6 * pow(max(dot(d, uFlashDir), 0.0), 7.0), uFlashLoc);
  cloud += vec3(0.75, 0.8, 1.0) * fl * (0.5 + thick);
  float fade = smoothstep(-0.02, 0.2, y);
  vec3 col = mix(sky, cloud, dens * fade);
  // (V113) the volumetric cumulus over the sky behind them: what they let through of it, plus the light they scatter
  // (the map: equidistant azimuthal, the zenith in its middle, the horizon on its rim)
  if (uVol > 0.0) {
    vec4 vc = vec4(0.0, 0.0, 0.0, 1.0);
    if (d.y > 0.0) vc = texture2D(uVolMap, 0.5 + 0.5 * (acos(min(d.y, 1.0)) / 1.5707963) * d.xz / max(length(d.xz), 1e-6));
    col = mix(col, sky * vc.a + vc.rgb + vec3(0.75, 0.8, 1.0) * fl * (1.0 - vc.a), uVol);
  }
  col = mix(col, hor * 1.02, (1.0 - smoothstep(0.0, 0.16, y)) * 0.65);
  // for the image-based light: in sun the shade is also lit by the sunlit ground, walls and leaves around it, which
  // the bare sky lacks, so its blue is partly neutralised there
  col = mix(col, vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), uEnvDesat * uEnvPass);
  // below horizon: the ground bounce (used by reflections / env map)
  col = mix(uGround, col, smoothstep(-0.06, 0.005, y));
  // (V130) the dark world's sky where the eye looks into that world (darkworld/state.js) - its own radiance, not
  // this weather's brightness; never in the environment map's pass (the scene's light stays this world's). (At night
  // main.js points uSunDir at the moon - the key light then - so the black sun is told the sun is down: the blood
  // moon shows there, not the sun's corona.)
  if (uEnvPass < 0.5) col = mix(col, dwSky(d, uNight > 0.5 ? vec3(0.0, -1.0, 0.0) : uSunDir, uMoonDir, uNight, uTime, uNoise) / max(uBright, 1e-3), dwDark(cameraPosition, d, 1e9));
  // (V135) the dream world's sky where the eye looks into it (darkworld/dreamsky.js)
  if (uEnvPass < 0.5) col = mix(col, dvSky(d, uNight > 0.5 ? vec3(0.0, -1.0, 0.0) : uSunDir, uMoonDir, uNight, uTime, uNoise) / max(uBright, 1e-3), dwDream(cameraPosition, d, 1e9));
  gl_FragColor = vec4(col * uBright, 1.0);
}`;

export function createSky() {
  const v3 = () => ({ value: new THREE.Vector3() });
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag,
    uniforms: {
      uNoise: { value: TEX.noise },
      uSunDir: { value: new THREE.Vector3(-0.45, 0.62, 0.64).normalize() },
      uSunColor: v3(), uZenith: v3(), uHorizon: v3(), uHorizonSun: v3(), uCloudLit: v3(), uCloudDark: v3(),
      uTime: { value: 0 },
      uCover: { value: 0.72 },
      uCumulus: { value: 0 },
      uBright: { value: 1.12 },
      uDisk: { value: 1 },
      uEnvPass: { value: 0 }, uDip: { value: 0 }, uSunLow: { value: 0 },
      uEnvDesat: { value: 0 },
      uGround: { value: new THREE.Vector3(0.33, 0.33, 0.31) },
      uNight: { value: 0 }, uHole: { value: 0 }, uFlash: { value: 0 }, uFlashDir: { value: new THREE.Vector3(0, 0.3, -1).normalize() }, uFlashLoc: { value: 0 },
      uMoonDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonCol: { value: new THREE.Vector3(0.9, 0.92, 1) },
      uVolMap: { value: null }, uVol: { value: 0 },
      ...DW.uniforms,                                  // (V130: the same objects - darkworld/state.js)
    },
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
  mesh.scale.setScalar(2000);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.userData.noAO = true;
  return mesh;
}

// Sky uniforms of a weather preset (see lighting.js WEATHER).
export function setSkyWeather(sky, w) {
  const u = sky.material.uniforms;
  u.uSunColor.value.fromArray(w.sunColor); u.uZenith.value.fromArray(w.zenith); u.uHorizon.value.fromArray(w.horizon); u.uHorizonSun.value.fromArray(w.horizonSun ?? w.horizon);
  u.uCloudLit.value.fromArray(w.cloudLit); u.uCloudDark.value.fromArray(w.cloudDark);
  u.uCover.value = w.cover; u.uCumulus.value = w.cumulus; u.uBright.value = w.bright;
  u.uEnvDesat.value = w.envDesat ?? 0; u.uSunLow.value = w.sunLow ?? 0; u.uGround.value.fromArray(w.envGround ?? [0.33, 0.33, 0.31]);
}

export function createLights(scene, sunDir) {
  const hemi = new THREE.HemisphereLight(0xdfe6ee, 0x4f4a42, 0.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dd, 1.7);
  sun.position.copy(sunDir).multiplyScalar(80);
  sun.castShadow = true;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  const s = sun.shadow.camera;
  s.left = -45; s.right = 45; s.top = 45; s.bottom = -45; s.near = 1; s.far = 220;
  scene.add(sun, sun.target);
  return { hemi, sun };
}

// Pre-filtered environment from the sky (IBL for all PBR materials).
export function buildEnvironment(renderer, sky) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const s = sky.clone();
  s.position.set(0, 0, 0);                             // (the dome follows the camera: rebuilt later, it is far away)
  s.scale.setScalar(100);
  envScene.add(s);
  const u = sky.material.uniforms, disk = u.uDisk.value;
  u.uDisk.value = 0;                                   // the sun's specular comes from the light, not from the env map
  u.uEnvPass.value = 1;
  const rt = pmrem.fromScene(envScene, 0, 0.1, 500);
  u.uDisk.value = disk; u.uEnvPass.value = 0;
  pmrem.dispose();
  return rt.texture;
}
