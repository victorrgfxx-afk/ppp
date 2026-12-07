import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { DW, DW_MASK_GLSL } from './state.js';

// (V130) The dark world's look: a late pass over the finished picture (after the tone mapping, the sharpening and the
// grade - display-referred, sRGB-encoded colour - right before the lens pass). Per pixel the mask (state.js) says
// which world the eye sees there: the normal world's pixels go through untouched, the dark world's get its look -
// the same 1:1 land, a little pixelated, mapped onto a dark-fantasy palette, inked at its silhouettes, sunk in a cold
// violet ground mist and a crimson-violet distance haze, under a strong vignette. Where the eye looks through the
// portal's opening (from either world) its rim swirls and glows. One full-screen quad, at most 8 texture fetches a
// pixel (1 in the normal world away from the opening), plus a 1-fetch copy of the scene's depth while it is on.

const VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// (the scene's depth as the scene pass leaves it: the full-screen passes after it draw over that buffer's depth)
const DEPTH_COPY = /* glsl */`uniform sampler2D tDepth; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tDepth, vUv).r, 0.0, 0.0, 1.0); }`;

const FRAG = /* glsl */`
uniform sampler2D tDiffuse;     // the picture so far (display-referred, sRGB-encoded)
uniform sampler2D tDepth;       // the scene's depth (0..1), copied right after the scene pass
uniform float uHasDepth;        // 0: no depth this frame (the lowest setting) - every pixel taken at infinity
uniform vec2 uRes;              // the buffers' size (px)
uniform float uBlock;           // the pixel blocks' size (px)
uniform mat4 uInvProj;          // the camera's inverse projection (the scene's own: no jitter left)
uniform mat3 uCamRot;           // its rotation (view to world)
uniform mat4 uProjRot;          // its projection times the view's rotation (world offsets from the eye to clip space)
uniform vec3 uCamPos;           // the eye (world)
uniform float uLight;           // how bright the air's own colours are (1 by day; less as the exposure opens at night)
uniform float uDTime;
uniform float uDFlash;
${DW_MASK_GLSL}
varying vec2 vUv;

const vec3 LW = vec3(0.2126, 0.7152, 0.0722);
const float FAR = 1e9;
const float LEVELS = 20.0;      // the palette's steps
const float RIM_DEPTH = 0.75;   // (m) in front of the opening's plane the rim's halo still lands (the frame's face)
const float MIST_H = 8.0;       // (m) the ground mist's scale height
const float MIST_RHO = 0.0045;  // (1/m) its density at the ground the eye stands on
const vec3 MIST_COL = vec3(0.30, 0.29, 0.43);
const vec3 FOG_COL = vec3(0.17, 0.075, 0.24);          // (V131: toward the purple sky; crimson-violet before)
const vec3 INK = vec3(0.022, 0.012, 0.03);

// the eye's ray through a point of the buffer (world, unit length)
vec3 rayDir(vec2 uv) {
  vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, -1.0, 1.0);
  return normalize(uCamRot * (v.xyz / v.w));
}
// how far along it the surface the depth d holds is (m); FAR for the sky and the far relief (drawn by another
// camera before the scene: their depth stays cleared)
float rayDist(vec2 uv, float d) {
  if (d >= 0.999999) return FAR;
  vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return length(v.xyz / v.w);
}
float depthAt(vec2 uv) { return uHasDepth > 0.5 ? textureLod(tDepth, uv, 0.0).r : 1.0; }

// ordered dither: the 4x4 Bayer matrix (0..15/16) from whole coordinates
float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}

// the palette: brightness to colour (display-referred) - near-black violet shadows, deep plum, cold slate and teal in
// the middle (a cold land under the warm sky), ashen bone in the highlights, ember orange for the brightest lights
vec3 ramp(float x) {
  vec3 c = mix(vec3(0.024, 0.016, 0.039), vec3(0.078, 0.047, 0.110), clamp(x / 0.08, 0.0, 1.0));
  c = mix(c, vec3(0.157, 0.086, 0.180), clamp((x - 0.08) / 0.08, 0.0, 1.0));
  c = mix(c, vec3(0.196, 0.180, 0.259), clamp((x - 0.16) / 0.10, 0.0, 1.0));
  c = mix(c, vec3(0.212, 0.275, 0.322), clamp((x - 0.26) / 0.10, 0.0, 1.0));
  c = mix(c, vec3(0.282, 0.384, 0.416), clamp((x - 0.36) / 0.12, 0.0, 1.0));
  c = mix(c, vec3(0.439, 0.486, 0.486), clamp((x - 0.48) / 0.12, 0.0, 1.0));
  c = mix(c, vec3(0.596, 0.588, 0.541), clamp((x - 0.60) / 0.14, 0.0, 1.0));
  c = mix(c, vec3(0.773, 0.729, 0.627), clamp((x - 0.74) / 0.12, 0.0, 1.0));
  c = mix(c, vec3(0.910, 0.765, 0.573), clamp((x - 0.86) / 0.09, 0.0, 1.0));
  c = mix(c, vec3(1.000, 0.588, 0.275), clamp((x - 0.95) / 0.05, 0.0, 1.0));
  return c;
}

// the dark world's look at a buffer position (px): everything per block of uBlock x uBlock pixels
vec3 darkLook(vec2 pix) {
  float B = uBlock;
  vec2 blk = floor(pix / B);
  vec2 mid = blk * B + floor(B * 0.5);            // (a texel corner: the linear filter averages the 2x2 round it)
  vec2 cuv = mid / uRes, duv = (mid + 0.5) / uRes;
  vec3 c = max(textureLod(tDiffuse, cuv, 0.0).rgb, 0.0);
  float dC = depthAt(duv);
  bool sky = dC >= 0.999999;
  vec3 dir = rayDir(duv);
  float D = rayDist(duv, dC);

  // the palette: the brightness (a saturated colour counts a little brighter than its luma; the darkest a little
  // lifted at night, where everything is dark) stepped and dithered per block, then mapped; then a share of the
  // original hue at that brightness - the warm reds and oranges most (fire, embers, the blood moon, the sky's
  // crimson, the roofs), the rest ~30 % (the greens dark but still green)
  float luma = dot(c, LW), mx = max(c.r, max(c.g, c.b));
  float L = clamp(mix(luma, mx, 0.25), 0.0, 1.0);
  L = pow(L, mix(0.8, 1.0, clamp((uLight - 0.25) / 0.75, 0.0, 1.0)));
  vec3 col = ramp(floor(L * LEVELS + bayer4(blk)) / LEVELS);
  float warm = clamp((c.r - max(c.g * 0.6, c.b)) / max(c.r, 0.02), 0.0, 1.0);
  vec3 tint = min(c / max(luma, 0.02), vec3(4.0));
  col = mix(col, tint * dot(col, LW), mix(0.3, 0.85, warm * sqrt(warm)));
  // the warm lights - fire, embers, lamps, the corona, the lightning in the crimson cloud - glow through it: most of
  // their own colour kept (the palette would turn them to ash)
  col = mix(col, c, warm * smoothstep(0.4, 0.85, mx) * 0.75);

  // ink where the depth breaks: the blocks' 1/z (1 - depth is affine in it) is flat over any plane, so its
  // Laplacian is ~0 even on the ground seen edge-on; it dips where this block stands in front of its neighbours -
  // the silhouettes and the outer edges, one block wide, on the near side; relative, so near and far alike
  if (!sky && uHasDepth > 0.5) {
    vec2 ox = vec2(B / uRes.x, 0.0), oy = vec2(0.0, B / uRes.y);
    float eC = 1.0 - dC;
    float eN = (1.0 - depthAt(duv - ox)) + (1.0 - depthAt(duv + ox)) + (1.0 - depthAt(duv - oy)) + (1.0 - depthAt(duv + oy));
    float ink = smoothstep(0.1, 0.3, (4.0 * eC - eN) / max(eC, 1e-12));
    col = mix(col, INK, ink * 0.92);
  }

  // the air: a low, cold violet ground mist - an exponential layer over the ground the eye stands on, integrated
  // along the ray, so it lies thicker in the hollows below and thins up the slopes, in slow drifting wisps - and a
  // haze toward deep crimson-violet with the distance; the sky and the far relief only in a band over the horizon
  float mist = 0.0, fog;
  if (sky) {
    // (with no depth at all the land counts as sky too: below the horizon only a moderate haze over it)
    fog = (1.0 - smoothstep(0.0, 0.2, dir.y)) * (uHasDepth > 0.5 ? 0.9 : mix(0.35, 0.9, smoothstep(-0.12, 0.0, dir.y)));
  } else {
    vec3 P = uCamPos + dir * D;
    float k = clamp(dir.y * D / MIST_H, -8.0, 80.0);
    float f = abs(k) < 1e-3 ? 1.0 - 0.5 * k : (1.0 - exp(-k)) / k;
    float wisp = mix(0.35 + 1.3 * vnoise(P.xz * 0.035 + uDTime * vec2(0.045, 0.02)), 1.0, smoothstep(90.0, 500.0, D));
    // (far off the haze takes over: the land fades into the crimson horizon, not into a grey band)
    mist = (1.0 - exp(-MIST_RHO * exp(-1.7 / MIST_H) * wisp * D * f)) * 0.8 * (1.0 - 0.6 * smoothstep(700.0, 3000.0, D));
    fog = 1.0 - exp(-pow(D / 1500.0, 1.4));
  }
  // (the mist far off takes the horizon's crimson: no grey band between the land and the sky)
  col = mix(col, mix(MIST_COL, FOG_COL * 1.15, smoothstep(250.0, 1800.0, D)) * uLight, mist);
  col = mix(col, FOG_COL * uLight, fog);
  // lightning: a crimson-white flash over the sky and the far land, faint on what is near
  // (mostly multiplied: what is lit already - the cloud the flash is in - flares, the gaps stay dark)
  col = col * (1.0 + uDFlash * (sky ? 1.1 : 0.15 + 0.6 * fog)) + vec3(1.0, 0.55, 0.6) * uDFlash * (sky ? 0.05 : 0.02 + 0.05 * fog);
  // a strong vignette, toward violet-black
  vec2 vq = (cuv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float vr = length(vq) / length(vec2(uRes.x / uRes.y, 1.0) * 0.5);
  col *= mix(vec3(0.16, 0.1, 0.2), vec3(1.0), 1.0 - smoothstep(0.3, 1.08, vr));
  return col;
}

// the opening's rim, as seen from either world (e: its ellipse coordinates, r = |e|): an emissive violet-crimson glow
// flickering inside the rim (0.82..1), a hot line on it, a fainter halo outside it (1..1.06, on the stone frame)
vec3 rimGlow(vec2 e, float r) {
  float a = atan(e.y, e.x), t = uDTime;
  float fl = 0.8 + 0.12 * sin(t * 9.0 + 2.0 * sin(t * 2.3)) + 0.08 * sin(t * 21.0 + a * 3.0);
  float fil = 0.5 + 0.5 * sin(a * 9.0 + r * 24.0 - t * 2.6 + 1.4 * sin(a * 2.0 + t * 0.7));
  vec3 hue = mix(vec3(0.58, 0.2, 1.0), vec3(1.0, 0.1, 0.26), 0.5 + 0.5 * sin(a * 2.0 - t * 0.8 + sin(a * 5.0 + t * 1.3)));
  float inner = r < 1.0 ? pow(smoothstep(0.82, 1.0, r), 1.6) * (0.3 + 0.5 * fil) : 0.0;
  float halo = r >= 1.0 ? (1.0 - smoothstep(1.0, 1.06, r)) * 0.5 + exp(-(r - 1.0) * 22.0) * 0.16 : 0.0;
  float line = exp(-abs(r - 0.99) * 60.0);
  return (hue * (inner + halo) + mix(hue, vec3(1.0, 0.9, 1.0), 0.5) * line * 0.9) * fl;
}

void main() {
  vec3 dir = rayDir(vUv);
  // (in the normal world a ray that does not even come near the opening keeps its pixel: one fetch)
  vec3 c0 = dwCross(uCamPos, dir, FAR);
  if (uDWorld < 0.5 && (c0.z < 0.5 || dot(c0.xy, c0.xy) > 1.3)) { gl_FragColor = textureLod(tDiffuse, vUv, 0.0); return; }
  float dist = rayDist(vUv, depthAt(vUv));
  float dark = dwDark(uCamPos, dir, dist);
  // the rim's effects reach the frame's face a little in front of the opening's plane
  vec3 cr = dwCross(uCamPos, dir, dist + RIM_DEPTH);
  float r = length(cr.xy);
  bool rim = cr.z > 0.5 && r > 0.8 && r < 1.2;
  // the swirl: near the rim the picture is read from a point turned round the opening's middle, in its plane (so,
  // on the screen, round its projected centre) - a wave travelling round it, strongest at the rim, none inside 0.8
  vec2 suv = vUv;
  if (rim && r < 1.05) {
    float w = smoothstep(0.8, 1.0, r) * (1.0 - smoothstep(1.0, 1.05, r));
    float a = atan(cr.y, cr.x), t = uDTime;
    float th = w * (0.13 * sin(a * 3.0 - t * 1.9) + 0.07 * sin(a * 5.0 + t * 1.3 + r * 9.0) + 0.05 * sin(t * 0.7));
    float rs = 1.0 + w * 0.03 * sin(a * 7.0 - t * 3.1);
    vec2 e2 = mat2(cos(th), sin(th), -sin(th), cos(th)) * cr.xy * rs;
    vec3 X = uDPortalC - uCamPos + uDPortalU * (e2.x * uDPortalR.x) + uDPortalV * (e2.y * uDPortalR.y);
    vec4 cp = uProjRot * vec4(X, 1.0);
    if (cp.w > 1e-4) suv = clamp(cp.xy / cp.w * 0.5 + 0.5, 0.0, 1.0);
  }
  vec3 col = vec3(0.0);
  float alpha = 1.0;
  if (dark < 1.0) { vec4 b = textureLod(tDiffuse, suv, 0.0); col = b.rgb; alpha = b.a; }
  if (dark > 0.0) col = mix(col, darkLook(suv * uRes), dark);
  if (rim) col = 1.0 - (1.0 - clamp(col, 0.0, 1.0)) * (1.0 - clamp(rimGlow(cr.xy, r), 0.0, 1.0));
  gl_FragColor = vec4(col, alpha);
}`;

const _rot = new THREE.Matrix4();

export class DarkPass extends Pass {
  // camera: the scene's camera (its projection and place are read every frame); tap: { tex, hooks } - the scene
  // pass's depth (post.js DepthTap), or null (no depth: every pixel taken at infinity)
  constructor(camera, tap = null) {
    super();
    this.camera = camera;
    this.tap = tap || null;
    this.needsSwap = true;
    // (one channel, as taa.js and cinepass.js keep theirs: 4 bytes a pixel)
    this.depth = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.copyMat = new THREE.ShaderMaterial({ uniforms: { tDepth: { value: null } }, vertexShader: VERT, fragmentShader: DEPTH_COPY, depthTest: false, depthWrite: false });
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        ...DW.uniforms,                                  // (the same objects: the mask, the time, the lightning)
        tDiffuse: { value: null }, tDepth: { value: this.depth.texture }, uHasDepth: { value: 0 },
        uRes: { value: new THREE.Vector2(1, 1) }, uBlock: { value: 3 },
        uInvProj: { value: new THREE.Matrix4() }, uCamRot: { value: new THREE.Matrix3() }, uProjRot: { value: new THREE.Matrix4() },
        uCamPos: { value: new THREE.Vector3() }, uLight: { value: 1 },
      },
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
    this.fresh = false;                                  // (the depth copied this frame)
    this.hook = (renderer, rb) => this.keepDepth(renderer, rb);
    this.enabled = false;
  }
  // on, it takes the scene's depth every frame (the tap's hook); off, the game pays nothing
  get enabled() { return this._on === true; }
  set enabled(on) {
    this._on = !!on;
    if (!this.hook) return;                              // (Pass's constructor sets it before the rest exists)
    if (this._on) this.tap?.hooks.add(this.hook);
    else { this.tap?.hooks.delete(this.hook); this.fresh = false; }
  }
  setActive(on) { this.enabled = on; }
  keepDepth(renderer, rb) {
    if (!rb.depthTexture) return;
    if (this.depth.width !== rb.width || this.depth.height !== rb.height) this.depth.setSize(rb.width, rb.height);
    this.copyMat.uniforms.tDepth.value = rb.depthTexture;
    const prev = renderer.getRenderTarget();
    this.quad.material = this.copyMat;
    renderer.setRenderTarget(this.depth);
    this.quad.render(renderer);
    renderer.setRenderTarget(prev);
    this.quad.material = this.material;
    this.fresh = true;
  }
  setSize(w, h) { this.depth.setSize(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.material.uniforms, cam = this.camera, w = readBuffer.width, h = readBuffer.height;
    u.tDiffuse.value = readBuffer.texture;
    u.uHasDepth.value = this.fresh && this.depth.width === w && this.depth.height === h ? 1 : 0;
    u.uRes.value.set(w, h);
    // (3 px at 1080p: a hint of pixels, not chunky)
    u.uBlock.value = Math.max(2, Math.round(h / 360));
    u.uInvProj.value.copy(cam.projectionMatrixInverse);
    u.uCamRot.value.setFromMatrix4(cam.matrixWorld);
    u.uProjRot.value.multiplyMatrices(cam.projectionMatrix, _rot.extractRotation(cam.matrixWorld).transpose());
    u.uCamPos.value.setFromMatrixPosition(cam.matrixWorld);
    // (the game's exposure opens from 0.92 by day to 2.6 at night: the mist and the haze dim with it, or they would
    // glow in the dark)
    u.uLight.value = THREE.MathUtils.clamp(0.92 / Math.max(renderer.toneMappingExposure, 1e-3), 0.25, 1);
    this.quad.material = this.material;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
    this.fresh = false;                                  // (the next frame needs its own copy)
  }
  dispose() {
    this.tap?.hooks.delete(this.hook);
    this.depth.dispose(); this.material.dispose(); this.copyMat.dispose(); this.quad.dispose();
  }
}
