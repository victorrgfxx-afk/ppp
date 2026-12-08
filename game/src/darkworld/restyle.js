import { DW, DW_MASK_GLSL, DW_MASK_KEYS } from './state.js';

// (V133) The world beyond restyled where it shows (the same per-pixel test, state.js): the village's surfaces as an
// older, darker place's - plastered walls between oak beams (half-timbering), coursed stone, slate roofs in rows,
// cobbled roads and flagged pavements. Procedural, in world metres (no textures): drawn on the material's own geometry,
// so every house keeps its 1:1 shape and only its skin changes. Windows stay (a facade's window mask leaves them).
// Kinds: 'timber', 'stone' (walls: along the wall x height), 'slate' (roofs: along the eave x height), 'cobble',
// 'flag' (level ground: world x, z).
const PATTERNS = /* glsl */`
float rsH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rsN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rsH(i), rsH(i + vec2(1.0, 0.0)), f.x), mix(rsH(i + vec2(0.0, 1.0)), rsH(i + vec2(1.0, 1.0)), f.x), f.y); }
// 1 inside a band of half-width w round x = 0, its edge anti-aliased by the pixel's footprint
float rsBand(float x, float w) { float aa = fwidth(x) * 0.8 + 1e-4; return 1.0 - smoothstep(w - aa, w + aa, abs(x)); }
// plaster panels between dark oak: the sill and the plate every storey (2.8 m), a mid rail, posts every 1.4 m, a
// brace across every other panel below the rail
vec3 rsTimber(vec2 uv, out float rough) {
  const float H = 2.8, P = 1.4, RAIL = 1.05;
  float vy = mod(uv.y, H), ux = mod(uv.x, P);
  float beam = max(max(rsBand(vy, 0.09), rsBand(vy - H, 0.09)), rsBand(vy - RAIL, 0.055));
  beam = max(beam, max(rsBand(ux, 0.07), rsBand(ux - P, 0.07)));
  if (mod(floor(uv.x / P) + floor(uv.y / H), 2.0) < 1.0 && vy < RAIL) beam = max(beam, rsBand((ux - vy / RAIL * P) * 0.6, 0.05));
  float n = rsN(uv * 5.0) * 0.6 + rsN(uv * 21.0) * 0.4;
  vec3 plaster = mix(vec3(0.72, 0.67, 0.56), vec3(0.56, 0.5, 0.41), n);
  plaster *= 0.9 + 0.1 * smoothstep(0.0, 0.25, min(min(vy, H - vy), min(ux, P - ux)));     // (grime by the beams)
  vec3 wood = mix(vec3(0.13, 0.085, 0.06), vec3(0.22, 0.15, 0.095), rsN(vec2(uv.x * 2.0, uv.y * 17.0)));
  rough = mix(0.95, 0.82, beam);
  return mix(plaster, wood, beam);
}
// coursed rubble stone: courses 0.38 m high of blocks ~0.85 m long, each course shifted, dark mortar between
vec3 rsStone(vec2 uv, out float rough) {
  const vec2 B = vec2(0.85, 0.38);
  float row = floor(uv.y / B.y), off = rsH(vec2(row, 3.1)) * B.x;
  float cx = floor((uv.x + off) / B.x);
  vec2 f = vec2(fract((uv.x + off) / B.x) * B.x, fract(uv.y / B.y) * B.y);
  float e = min(min(f.x, B.x - f.x), min(f.y, B.y - f.y)), aa = fwidth(uv.x) + fwidth(uv.y) + 1e-4;
  float mort = 1.0 - smoothstep(0.022 - aa, 0.022 + aa, e);
  float h = rsH(vec2(cx, row));
  vec3 st = mix(vec3(0.36, 0.35, 0.33), vec3(0.55, 0.52, 0.47), h) * (0.82 + 0.3 * rsN(uv * 8.0));
  rough = mix(0.9, 0.98, mort);
  return mix(st, vec3(0.16, 0.15, 0.14), mort);
}
// slates in rows up the roof (by height: the rows run level along it), each row's joints shifted by half a slate,
// the lower edge of every row a dark line (the next row's shadow)
vec3 rsSlate(vec2 uv, out float rough) {
  const vec2 B = vec2(0.32, 0.16);
  float row = floor(uv.y / B.y), off = mod(row, 2.0) * 0.5 * B.x;
  float cx = floor((uv.x + off) / B.x);
  float fy = fract(uv.y / B.y), fx = fract((uv.x + off) / B.x);
  float aay = fwidth(uv.y / B.y) * 1.5 + 1e-4, aax = fwidth(uv.x / B.x) * 1.5 + 1e-4;
  float edge = 1.0 - smoothstep(0.0, 0.08 + aay, fy);
  float side = 1.0 - smoothstep(0.0, 0.035 + aax, min(fx, 1.0 - fx));
  float h = rsH(vec2(cx, row));
  vec3 sl = mix(vec3(0.15, 0.16, 0.19), vec3(0.27, 0.28, 0.32), h) * (0.85 + 0.25 * rsN(uv * vec2(3.0, 24.0)));
  rough = 0.72;
  return sl * (1.0 - 0.65 * max(edge, side * 0.7));
}
// cobbles: rounded stones ~0.3 m across (cells round jittered points), dark gaps between
vec3 rsCobble(vec2 p0, out float rough) {
  vec2 p = p0 / 0.3, i = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), o = vec2(rsH(i + g), rsH(i + g + 17.3)) * 0.8 + 0.1;
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; id = rsH(i + g + 3.7); } else if (d < d2) d2 = d;
  }
  float aa = fwidth(p.x) * 1.5 + 0.02;
  float mort = 1.0 - smoothstep(0.05, 0.05 + aa, d2 - d1);
  vec3 st = mix(vec3(0.27, 0.26, 0.25), vec3(0.45, 0.42, 0.38), id) * (0.85 + 0.2 * rsN(p * 3.0)) * (1.0 - 0.25 * d1);
  rough = mix(0.8, 0.96, mort);
  return mix(st, vec3(0.11, 0.1, 0.09), mort);
}
// (V135) the dream world's skins: pastel plaster whose hue drifts slowly across the town (rose, peach, mint, lilac,
// butter, sky), white bands at every storey; roofs of scalloped pearly tiles whose colour turns with the angle they
// are seen at; golden cobbles; pale marble flags with rosy veins
vec3 rvPastel(vec3 w) {
  float h = fract(rsN(w.xz * 0.03) * 0.8 + rsN(w.xz * 0.071 + 7.0) * 0.45);
  // (a painted wall's albedo: pastel, not white - ~0.5-0.7, like real light paints; rose, coral, mint, lilac, sky
  // and pink, the colours that stay colours under the dream's golden light)
  vec3 c0 = vec3(0.78, 0.45, 0.56), c1 = vec3(0.8, 0.52, 0.42), c2 = vec3(0.42, 0.7, 0.56), c3 = vec3(0.58, 0.48, 0.78), c4 = vec3(0.42, 0.6, 0.8), c5 = vec3(0.76, 0.5, 0.72);
  float k = h * 6.0;
  vec3 c = mix(c0, c1, smoothstep(0.0, 1.0, k));
  c = mix(c, c2, smoothstep(1.0, 2.0, k)); c = mix(c, c3, smoothstep(2.0, 3.0, k));
  c = mix(c, c4, smoothstep(3.0, 4.0, k)); c = mix(c, c5, smoothstep(4.0, 5.0, k)); c = mix(c, c0, smoothstep(5.0, 6.0, k));
  return c;
}
vec3 rvWall(vec2 uv, vec3 w, out float rough) {
  float vy = mod(uv.y, 2.8);
  float band = max(rsBand(vy - 0.06, 0.06), rsBand(vy - 2.74, 0.045));
  float n = rsN(uv * 2.6) * 0.55 + rsN(uv * 11.0) * 0.45;
  vec3 c = rvPastel(w) * (0.9 + 0.12 * n) * (0.94 + 0.08 * smoothstep(0.0, 2.8, vy));
  rough = mix(0.82, 0.45, band);
  return mix(c, vec3(0.84, 0.81, 0.77), band);
}
vec3 rvRoof(vec2 uv, vec3 wn, vec3 w, out float rough) {
  const vec2 B = vec2(0.36, 0.22);
  float row = floor(uv.y / B.y), off = mod(row, 2.0) * 0.5;
  vec2 f = vec2(fract(uv.x / B.x + off) - 0.5, fract(uv.y / B.y));
  float sc = length(vec2(f.x, (1.0 - f.y) * 0.8));
  float aa = fwidth(sc) + 1e-3, edge = smoothstep(0.46 - aa, 0.5 + aa, sc);
  float vd = abs(dot(normalize(cameraPosition - w), wn));
  float id = rsH(vec2(floor(uv.x / B.x + off), row));
  vec3 irid = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + vd * 1.3 + id * 0.25 + rsN(w.xz * 0.05) * 0.4));
  vec3 c = mix(vec3(0.68, 0.62, 0.78), irid * 0.45 + 0.3, 0.6) * (1.0 - 0.38 * edge);
  rough = mix(0.32, 0.7, edge);
  return c;
}
vec3 rvCobble(vec2 p, out float rough) {
  float r0;
  vec3 c = rsCobble(p, r0);
  float l = dot(c, vec3(0.333));
  rough = 0.62;
  return mix(vec3(0.44, 0.33, 0.17), vec3(0.76, 0.62, 0.36), smoothstep(0.08, 0.42, l)) * (0.85 + 0.25 * rsH(floor(p / 0.3)));
}
vec3 rvFlag(vec2 p, out float rough) {
  float r0;
  vec3 st = rsStone(p * vec2(0.6, 0.65), r0);
  float mort = 1.0 - smoothstep(0.1, 0.2, dot(st, vec3(0.333)));
  float vein = smoothstep(0.62, 0.7, rsN(p * 1.7 + rsN(p * 5.0) * 1.5));
  vec3 c = mix(vec3(0.8, 0.77, 0.75), vec3(0.8, 0.64, 0.7), vein * 0.6) * (0.92 + 0.08 * rsN(p * 9.0));
  rough = 0.4;
  return mix(c, vec3(0.66, 0.57, 0.53), mort);
}
`;

// (V134: stone's level faces - a wall's top, a step's tread, a sill - flagged, not its courses smeared across them;
// 'flagL': a hall's floor of large flags, ~1.5 x 0.6 m)
const BODY = {
  timber: 'rsTimber(ruv, rr)', stone: '(abs(wn.y) > 0.7 ? rsStone(vRsW.xz * vec2(0.62, 0.9), rr) : rsStone(ruv, rr))', slate: 'rsSlate(ruv, rr)',
  cobble: 'rsCobble(vRsW.xz, rr)', flag: 'rsStone(vRsW.xz * vec2(1.0, 2.2), rr)', flagL: 'rsStone(vRsW.xz * vec2(0.55, 0.62), rr)',
};

// the dream world's skin for each kind
const DBODY = {
  timber: 'rvWall(ruv, vRsW, rr)', stone: '(abs(wn.y) > 0.7 ? rvFlag(vRsW.xz, rr) : rvWall(ruv, vRsW, rr))', slate: 'rvRoof(ruv, wn, vRsW, rr)',
  cobble: 'rvCobble(vRsW.xz, rr)', flag: 'rvFlag(vRsW.xz, rr)', flagL: 'rvFlag(vRsW.xz * 0.8, rr)',
};

const done = new WeakSet();
// restyle a built-in (standard) material for the dark world; wallMask: the facade shader's own mask (windows kept)
export function dwRestyle(material, kind, { wallMask = false } = {}) {
  if (!material || done.has(material) || !BODY[kind]) return material;
  done.add(material);
  const prev = material.onBeforeCompile, key0 = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    for (const k of DW_MASK_KEYS) sh.uniforms[k] = DW.uniforms[k];
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRsW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  #ifdef USE_INSTANCING
    vRsW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #else
    vRsW = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRsW;\n' + DW_MASK_GLSL + PATTERNS)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  {
    vec3 rsv = vRsW - cameraPosition; float rsd = length(rsv); vec3 rsdir = rsv / max(rsd, 1e-4);
    float rsK = dwDark(cameraPosition, rsdir, rsd)${wallMask ? ' * wallMask' : ''};
    float rsV = dwDream(cameraPosition, rsdir, rsd)${wallMask ? ' * wallMask' : ''};
    if (rsK > 0.0 || rsV > 0.0) {
      vec3 wn = normalize(cross(dFdx(vRsW), dFdy(vRsW)));
      vec2 t2 = vec2(-wn.z, wn.x);
      t2 = dot(t2, t2) > 1e-6 ? normalize(t2) : vec2(1.0, 0.0);
      vec2 ruv = vec2(dot(vRsW.xz, t2), vRsW.y);
      if (rsK > 0.0) {
        float rr = 0.9;
        vec3 rc = ${BODY[kind]};
        diffuseColor.rgb = mix(diffuseColor.rgb, rc, rsK);
        roughnessFactor = mix(roughnessFactor, rr, rsK);
        metalnessFactor = mix(metalnessFactor, 0.0, rsK);
      }
      if (rsV > 0.0) {
        float rr = 0.8;
        vec3 rc = ${DBODY[kind]};
        diffuseColor.rgb = mix(diffuseColor.rgb, rc, rsV);
        roughnessFactor = mix(roughnessFactor, rr, rsV);
        metalnessFactor = mix(metalnessFactor, ${kind === 'slate' ? '0.25' : '0.0'}, rsV);
      }
    }
  }`);
  };
  material.customProgramCacheKey = () => key0 + '|rs2-' + kind + (wallMask ? 'm' : '');
  material.needsUpdate = true;
  return material;
}
