// (V130) The dark world's sky. The sky dome (sky.js) mixes it in by the per-pixel mask (state.js):
//   col = mix(col, dwSky(d, uSunDir, uMoonDir, uNight, uTime, uNoise), dwDark(cameraPosition, d, 1e9));
// It returns linear HDR radiance - what the dome itself gives before the exposure, ACES and sRGB - and it is dark on
// purpose: the late post pass (darkpass.js) maps the picture's brightness onto the dark world's palette, so what
// matters here is the shape of the light (a smouldering crimson horizon under a black-violet vault, storm clouds lit
// from below, the black sun's corona, the blood moon), not its exact colour.
//
// What it assumes of the shader it goes into (declared BEFORE it):
//   - DW_MASK_GLSL (state.js) - not used inside, but the includer needs it for the mask anyway;
//   - `uniform float uDFlash;` - the dark world's lightning, 0..1 (DW.uniforms, shared by reference).
// It declares no uniforms of its own and calls nothing of the includer's: every name it defines starts with `dwSky`.
// `noise` is the game's tiling RGB value noise (textures.js genCloudNoise: R, G, B independent fbm bands, repeat
// wrap); `t` is the dome's own clock (seconds); `night` 0..1 as the dome has it; sunDir, moonDir unit vectors.
// Cost: 8 noise fetches (horizon, clouds, their warp, the fires, the flash), +2 within ~25 deg of the black sun (its
// flames), +1 on the moon's face at night; a few dozen ALU ops.
export const DW_SKY_GLSL = /* glsl */`
float dwSkyHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
mat2 dwSkyRot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// a unit vector across the direction a (any one: for the disks' own coordinates)
vec3 dwSkyAcross(vec3 a) { return normalize(cross(a, abs(a.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))); }

vec3 dwSky(vec3 d, vec3 sunDir, vec3 moonDir, float night, float t, sampler2D noise) {
  float y = d.y, hy = max(y, 0.0);
  // the horizon's glow by azimuth: brighter where the land burns (sampled round a circle: no seam)
  float az = atan(d.z, d.x);
  float burn = texture2D(noise, vec2(cos(az), sin(az)) * 0.37 + 0.21).b;
  burn = 0.55 + 0.9 * smoothstep(0.38, 0.68, burn);
  // the vault (V131: purple - the user's wish): black-violet overhead, a glowing mauve-purple low down; under the
  // horizon the haze over the land
  vec3 col = mix(vec3(0.20, 0.05, 0.30) * burn, vec3(0.06, 0.015, 0.09), smoothstep(0.0, 0.2, hy));
  col = mix(col, vec3(0.012, 0.005, 0.028), smoothstep(0.14, 0.72, hy));
  col = mix(vec3(0.06, 0.018, 0.085) * burn, col, smoothstep(-0.1, 0.0, y));

  // a few faint stars in the gaps (the clouds cover them below)
  vec3 sq = d * 150.0;
  float sh = dwSkyHash(floor(sq));
  float star = step(0.9966, sh) * (1.0 - smoothstep(0.06, 0.36, length(fract(sq) - 0.5))) * (0.35 + 2.2 * fract(sh * 531.7));
  col += vec3(1.0, 0.8, 0.84) * star * mix(0.01, 0.045, night) * smoothstep(0.06, 0.3, y);

  // the storm deck on a virtual plane overhead, turning slowly round the zenith - its middle faster than its edge,
  // so the noise draws out into spiral arms - and churning in itself (a warp of its own coordinates)
  float tt = t * 0.006;
  vec2 p = d.xz / (hy + 0.11);
  vec2 q = dwSkyRot(1.15 / (1.0 + 0.35 * length(p)) + tt * 0.8) * p * 0.06;
  vec2 wq = q * 0.45 + vec2(tt * 0.33, -tt * 0.21);
  q += (vec2(texture2D(noise, wq).r, texture2D(noise, wq + 0.43).g) - 0.5) * 0.75;
  float c = texture2D(noise, q).r * 0.55 + texture2D(noise, q * 2.3 + 0.3).g * 0.3 + texture2D(noise, q * 5.1 - tt * 2.0).b * 0.15;
  float mu = dot(d, sunDir), mm = dot(d, moonDir);
  float sunUp = smoothstep(-0.05, -0.02, sunDir.y);          // (the black sun from a sun just under the horizon up)
  float dens = smoothstep(0.37, 0.55, c);
  // the deck parts round the black sun and round the moon (a ragged hole: the noise moves its rim)
  float rag = (c - 0.5) * 0.02;
  dens *= 1.0 - 0.9 * sunUp * smoothstep(0.988, 0.9975, mu + rag);
  dens *= 1.0 - 0.75 * step(0.001, night) * smoothstep(0.990, 0.9985, mm + rag);
  float thick = smoothstep(0.47, 0.75, c);
  // lit from below in purple (V131; crimson before): the land's fires, brighter low over the horizon and under some patches (a town
  // burning), the thick cores dark, the ragged edges catching most of the glow
  float low = 1.0 - smoothstep(0.0, 0.5, hy);
  float fire = smoothstep(0.45, 0.72, texture2D(noise, q * 0.31 + 0.17).b);
  vec3 under = vec3(0.26, 0.07, 0.40) * (0.22 + 0.78 * low) * (0.5 + 1.0 * fire) * mix(1.0, burn, low);
  vec3 cloud = mix(under, vec3(0.008, 0.004, 0.014), thick * 0.88);
  cloud += vec3(0.22, 0.06, 0.32) * dens * (1.0 - dens) * 2.0 * (0.25 + 0.75 * low);
  // the blood moon reddens the cloud round it
  cloud += vec3(0.32, 0.03, 0.02) * pow(max(mm, 0.0), 40.0) * (1.0 - thick) * 0.5 * night;
  // lightning (uDFlash): the deck lit from within, most where this flash is (a patch picked anew every ~2.5 s)
  float fp = texture2D(noise, q * 0.23 + floor(t * 0.41) * vec2(0.173, 0.291)).r;
  float fl = uDFlash * (0.15 + 1.5 * smoothstep(0.46, 0.62, fp));
  cloud += vec3(0.75, 0.5, 1.0) * fl * (0.1 + 0.6 * dens * (1.0 - thick) + 0.25 * thick) * 0.4;
  col += vec3(0.25, 0.1, 0.4) * uDFlash * 0.06;
  col = mix(col, cloud, dens * smoothstep(-0.02, 0.1, y));

  // the blood moon: large (~7 deg across), deep red, its maria dark, its limb darker; veiled by the thinner cloud
  if (night > 0.001 && mm > 0.0) {
    const float RM = 0.062;
    vec3 me = dwSkyAcross(moonDir), mr = d - moonDir * mm;
    vec2 mp = vec2(dot(mr, me), dot(mr, cross(me, moonDir))) / RM;     // (1 on its limb)
    float r = length(mp);
    float disk = 1.0 - smoothstep(0.975, 1.0, r);
    float limb = sqrt(max(1.0 - r * r, 0.0));
    float maria = 0.42 + 0.58 * smoothstep(0.36, 0.62, texture2D(noise, mp * 0.21 + 0.31).r);
    vec3 face = vec3(2.2, 0.16, 0.07) * (0.35 + 0.65 * limb) * maria;
    col = mix(col, face, disk * night * (1.0 - 0.45 * dens * thick));
    float g = max(mm, 0.0);
    col += vec3(0.9, 0.05, 0.03) * (0.5 * pow(g, 700.0) + 0.12 * pow(g, 60.0) + 0.04 * pow(g, 8.0)) * night;
  }

  // the black sun: a black disk (~3.4 deg across) where the sun is, its corona burning round it - a thin white-gold
  // ring hugging the disk, then flames of orange to crimson, longer and shorter round it, writhing slowly
  if (sunUp > 0.0 && mu > 0.0) {
    const float RS = 0.03;
    vec3 se = dwSkyAcross(sunDir), sr = d - sunDir * mu;
    float sa = length(sr) / RS;                                          // (1 on the disk's rim)
    if (sa < 14.0) {
      // (the direction round the disk as a point on a circle: the flames' noise has no seam)
      vec2 cs = vec2(dot(sr, se), dot(sr, cross(se, sunDir))) / max(length(sr), 1e-6);
      float f1 = texture2D(noise, cs * 0.3 + vec2(t * 0.009, 0.0)).g;
      float f2 = texture2D(noise, cs * 0.9 + vec2(0.0, t * 0.021)).r;
      float flame = smoothstep(0.36, 0.68, f1 * 0.6 + f2 * 0.4);
      float x = max(sa - 1.0, 0.0);
      float flick = 0.88 + 0.12 * sin(t * 7.0 + f2 * 9.0);
      vec3 cor = vec3(5.0, 2.1, 0.7) * exp(-x * 22.0) * flick
               + vec3(2.2, 0.42, 0.08) * exp(-x / (0.08 + 0.9 * flame * flame)) * flick
               + vec3(0.55, 0.08, 0.3) * exp(-x / (0.5 + 1.2 * flame))
               + vec3(0.15, 0.03, 0.14) * exp(-x * 0.3);
      col += cor * sunUp;
      col = mix(col, vec3(0.0), (1.0 - smoothstep(0.985, 1.0, sa)) * sunUp);
    }
  }
  // (the eye opens up ~2.8x at night - exposure 2.6 against 0.92: the sky ~0.6x as bright on the screen as by day)
  return col * mix(1.0, 0.2, night);
}
`;
