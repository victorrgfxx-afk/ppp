// (V135) The dream world's sky. The sky dome (sky.js) mixes it in by the per-pixel mask (state.js):
//   col = mix(col, dvSky(d, uSunDir, uMoonDir, uNight, uTime, uNoise) / uBright, dwDream(cameraPosition, d, 1e9));
// Linear HDR radiance, as the dome's own before the exposure and ACES; the dream pass (dreampass.js) then softens it,
// warms it and lets it glow.
// By day: a pastel vault - golden cream low down, a peach-rose band above, a soft periwinkle overhead; a large gentle sun
// with a wide glow and its 22-degree halo in rainbow colours; a rainbow (its primary bow at 42 degrees round the point
// opposite the sun, the fainter secondary at 51, their colours in the true order); pink cotton clouds drifting, lit
// warm on the sun's side, lilac in their shade; ribbons of an aurora, faint. By night: deep indigo and violet, dense
// coloured stars twinkling, the aurora brighter, a huge pale moon in a halo.
// What it assumes: `noise` is the game's tiling RGB value noise (textures.js), t the dome's clock (s), night 0..1,
// sunDir/moonDir unit vectors. Every name it defines starts with `dvSky`.
export const DV_SKY_GLSL = /* glsl */`
float dvSkyHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
// a spectral colour for x in 0..1 (red .. violet)
vec3 dvSkySpectrum(float x) {
  vec3 c = clamp(vec3(abs(x * 6.0 - 3.0) - 1.0, 2.0 - abs(x * 6.0 - 2.0), 2.0 - abs(x * 6.0 - 4.0)), 0.0, 1.0);
  return mix(c, vec3(0.8, 0.3, 1.0), smoothstep(0.82, 1.0, x));
}
vec3 dvSky(vec3 d, vec3 sunDir, vec3 moonDir, float night, float t, sampler2D noise) {
  float y = d.y, hy = max(y, 0.0);
  float day = 1.0 - night;
  // the vault
  // (as bright as the day's own sky, not brighter: a pastel that the exposure keeps a colour)
  vec3 hor = mix(vec3(0.98, 0.82, 0.6), vec3(0.16, 0.08, 0.20), night);
  vec3 mid = mix(vec3(0.8, 0.62, 0.7), vec3(0.07, 0.04, 0.14), night);
  vec3 zen = mix(vec3(0.36, 0.45, 0.86), vec3(0.015, 0.012, 0.05), night);
  vec3 col = mix(hor, mid, smoothstep(0.0, 0.22, hy));
  col = mix(col, zen, smoothstep(0.18, 0.85, hy));
  col = mix(hor * 0.85, col, smoothstep(-0.12, 0.0, y));
  float mu = dot(d, sunDir), up = smoothstep(-0.08, 0.02, sunDir.y);
  // the sun: a large soft disc, its wide golden glow, its 22-degree halo in rainbow colours
  float ang = acos(clamp(mu, -1.0, 1.0));
  col += vec3(1.6, 1.25, 0.9) * smoothstep(0.035, 0.022, ang) * 6.0 * up;
  col += vec3(1.0, 0.72, 0.45) * (pow(max(mu, 0.0), 40.0) * 1.1 + pow(max(mu, 0.0), 6.0) * 0.35) * up;
  float hl = (ang - 0.384) / 0.022;
  col += dvSkySpectrum(clamp(0.5 + hl * 0.25, 0.0, 1.0)) * exp(-hl * hl) * 0.16 * up * day;
  // the rainbow round the point opposite the sun: the primary at 42 deg (red outside), the secondary at 51 (red inside)
  float aa = acos(clamp(dot(d, -sunDir), -1.0, 1.0));
  float b1 = (aa - 0.718) / 0.03, b2 = (aa - 0.89) / 0.045;
  float bow = smoothstep(-0.02, 0.06, y) * up * day;
  col += dvSkySpectrum(clamp(0.5 - b1 * 0.32, 0.0, 1.0)) * exp(-b1 * b1 * 0.5) * 0.3 * bow;
  col += dvSkySpectrum(clamp(0.5 + b2 * 0.3, 0.0, 1.0)) * exp(-b2 * b2 * 0.5) * 0.1 * bow;
  // night: dense coloured stars, twinkling; the huge pale moon and its halo
  if (night > 0.001) {
    vec3 sq = d * 210.0;
    float h = dvSkyHash(floor(sq));
    float tw = 0.6 + 0.4 * sin(t * (2.0 + 5.0 * fract(h * 77.0)) + h * 40.0);
    float star = step(0.992, h) * (1.0 - smoothstep(0.06, 0.4, length(fract(sq) - 0.5))) * (0.4 + 2.5 * fract(h * 531.7)) * tw;
    vec3 sc = mix(vec3(1.0, 0.8, 0.95), vec3(0.75, 0.9, 1.0), fract(h * 91.3));
    col += sc * star * 0.06 * night * smoothstep(0.03, 0.25, y);
    float mm = dot(d, moonDir), ma = acos(clamp(mm, -1.0, 1.0));
    float disc = smoothstep(0.04, 0.034, ma);
    float maria = 0.8 + 0.2 * texture2D(noise, (d - moonDir).xy * 6.0 + 0.3).r;
    col += vec3(1.0, 0.95, 1.05) * disc * 0.9 * maria * night;
    col += vec3(0.8, 0.7, 1.0) * (pow(max(mm, 0.0), 300.0) * 0.25 + pow(max(mm, 0.0), 12.0) * 0.05) * night;
  }
  // the clouds: pink cotton on a plane overhead, drifting, softly lit
  vec2 p = d.xz / (hy + 0.12) * 0.055 + vec2(t * 0.0022, t * 0.0011);
  float c = texture2D(noise, p).r * 0.55 + texture2D(noise, p * 2.2 + 0.31).g * 0.3 + texture2D(noise, p * 4.8 - 0.17).b * 0.15;
  float dens = smoothstep(0.46, 0.7, c) * smoothstep(0.0, 0.12, y);
  float c2 = texture2D(noise, p + normalize(sunDir.xz + 1e-4) * 0.012).r;
  float lit = clamp(0.55 + (c - c2) * 6.0, 0.0, 1.0);
  vec3 cloud = mix(mix(vec3(0.72, 0.56, 0.8), vec3(1.25, 1.0, 0.95), lit), mix(vec3(0.05, 0.04, 0.1), vec3(0.22, 0.16, 0.32), lit), night);
  cloud += vec3(1.0, 0.75, 0.5) * pow(max(mu, 0.0), 8.0) * 0.6 * up;
  col = mix(col, cloud, dens * 0.9);
  // the aurora: curtains of rose and teal light swaying round the sky, brighter by night
  float az = atan(d.z, d.x);
  float base = 0.2 + 0.06 * sin(az * 3.0 + t * 0.05) + 0.03 * sin(az * 7.0 - t * 0.08);
  float curt = exp(-pow((y - base) / 0.07, 2.0)) + 0.6 * exp(-pow((y - base - 0.12) / 0.12, 2.0)) * smoothstep(base, base + 0.05, y);
  float rays = 0.45 + 0.55 * texture2D(noise, vec2(az * 0.9 + t * 0.004, 0.37)).g;
  vec3 aur = mix(vec3(1.0, 0.35, 0.75), vec3(0.3, 1.0, 0.85), 0.5 + 0.5 * sin(az * 2.0 + t * 0.03));
  col += aur * curt * rays * mix(0.035, 0.12, night) * smoothstep(0.02, 0.1, y);
  return col;
}
`;
