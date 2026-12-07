import * as THREE from 'three';

// Sun lighting: cascaded shadows and the weather presets.
//
// Cascades without touching any material: every shadow-casting directional light is one cascade of the same sun
// (the first one lights, the others have intensity 0 and only carry a shadow map). The patched light loop picks,
// per pixel, the finest cascade whose map covers it (blending across a border band) and applies that one shadow to
// the sun. So the street keeps its 2 cm shadow texels and the houses and trees 300 m away still cast shadows.

const DIR_START = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )';
const DIR_CASCADED = /* glsl */`#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	// (V98) the clouds' shadows: of the sun's light only, on everything it lights, near and far (CLOUD_SH below)
	float cloudK = 1.0;
	if ( cloudSh.w > 0.0 ) {
		mat3 cloudR = transpose( mat3( viewMatrix ) );
		cloudK = cloudShade( cloudR * ( geometryPosition - viewMatrix[ 3 ].xyz ), cloudR * directionalLights[ 0 ].direction, length( geometryPosition ) );
	}
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	#define CSM_SHADOW
	DirectionalLightShadow directionalLightShadow;
	float csmShadow = 0.0;
	float csmLeft = 1.0;
	float csmW;
	vec3 csmP;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLightShadow = directionalLightShadows[ i ];
		csmP = vDirectionalShadowCoord[ i ].xyz / vDirectionalShadowCoord[ i ].w;
		csmW = csmLeft * smoothstep( 0.0, 0.08, min( min( csmP.x, 1.0 - csmP.x ), min( csmP.y, 1.0 - csmP.y ) ) ) * step( csmP.z, 1.0 );
		if ( csmW > 0.001 ) csmShadow += csmW * getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );
		csmLeft -= csmW;
	}
	#pragma unroll_loop_end
	csmShadow += max( csmLeft, 0.0 );
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if UNROLLED_LOOP_INDEX == 0
		directLight.color *= cloudK;
		#ifdef CL_INDOOR
		directLight.color *= 1.0 - clIn;    // (V134) none of it inside a castle's keep (darkworld/castlelight.js)
		#endif
		#endif
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directLight.color *= receiveShadow ? csmShadow : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
`;

// The clouds' shadows (V98). Under fair-weather cumulus the clouds' shadows lie on the land as patches some hundreds of
// metres across that drift with the wind at the clouds' height - on the hills far off, the one sign of the sky over
// them. Per pixel the sun's ray is followed up to a deck 1.5 km over the street and a cloud field is read there:
// three octaves of value noise (850 m, ~390 m, ~170 m), cut at the weather's cover. A cumulus is optically thick: it
// takes nearly all of the direct sun (85 % here, its thinner edges less), never the sky's light - so it is the sun's
// light that is scaled in the light loop, and the shade already there stays as it was. World-anchored, it lies alike
// on the street, the houses, the woods and the far hills, and drifts over them. No texture (the ground's shader is at
// the 16 units WebGL guarantees): the field is computed. Faded out past 6-7.8 km (the far relief beyond is lit by
// its own shader). x, y: how far the wind has carried the field (m); z: the noise level the clouds start at (from the
// cover); w: how much of the sun a cloud takes (0: off - an overcast deck, the night, the lowest setting).
export const CLOUD_SH = { x: 0, y: 0, z: 0.55, w: 0 };
const CLOUD_GLSL = /* glsl */`
uniform vec4 cloudSh;
float cloudHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float cloudNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( cloudHash( i ), cloudHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( cloudHash( i + vec2( 0.0, 1.0 ) ), cloudHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
// w: the point (world), s: towards the sun, d: its distance from the eye
float cloudShade( vec3 w, vec3 s, float d ) {
	vec2 p = ( w.xz + s.xz * ( ( 1500.0 - w.y ) / max( s.y, 0.08 ) ) - cloudSh.xy ) / 850.0;
	float n = 0.55 * cloudNoise( p ) + 0.3 * cloudNoise( p * 2.17 + 5.3 ) + 0.15 * cloudNoise( p * 4.93 + 11.1 );
	return 1.0 - cloudSh.w * smoothstep( cloudSh.z - 0.045, cloudSh.z + 0.045, n ) * ( 1.0 - smoothstep( 6000.0, 7800.0, d ) );
}`;
// the noise level the clouds start at for a cover (0-1): about 0.8 of the cover in shade (thin clouds cast little); a
// clear sky (cover 0) none at all - over 0.95 the field never reaches (V114: down to 0.3 as before)
export const cloudLevel = (cover) => cover >= 0.3 ? 0.66 - 0.27 * cover : 0.95 - (0.95 - 0.579) * cover / 0.3;

// Must run before the first material is compiled. Returns false (and leaves three.js alone) if the chunk changed.
export function installCascadedShadows() {
  const src = THREE.ShaderChunk.lights_fragment_begin;
  const a = src.indexOf(DIR_START), b = src.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )', a);
  if (a < 0 || b < 0) { console.warn('cascaded shadows: unknown lights_fragment_begin, using one shadow map'); return false; }
  THREE.ShaderChunk.lights_fragment_begin = src.slice(0, a) + DIR_CASCADED + src.slice(b);
  THREE.ShaderChunk.lights_pars_begin += CLOUD_GLSL;
  // one shared value in every lit built-in material (as the haze's, main.js: three copies plain objects by reference);
  // a shader material of its own that has the light loop but not this value reads zeros: no clouds' shade
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u.directionalLights) u.cloudSh = { value: CLOUD_SH }; }
  return true;
}

const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _c = new THREE.Vector3(), _f = new THREE.Vector3();

// The sun's shadow cascades. `sun` is the lighting light (near cascade); the far ones are added after it, in order
// (the shader takes the shadow maps in the order of the lights in the scene: finest first).
export class SunCascades {
  constructor(scene, sun, sunDir, q) {
    this.sunDir = sunDir;
    this.list = [{ light: sun, half: q.shadowBox, ahead: 0.45, depth: 100, every: 1 }];
    for (const c of q.cascades ?? []) {
      const l = new THREE.DirectionalLight(0xffffff, 0);
      l.castShadow = true;
      l.shadow.mapSize.set(c.map, c.map);
      l.shadow.bias = c.bias; l.shadow.normalBias = c.normalBias; l.shadow.radius = c.radius ?? 1;
      Object.assign(l.shadow.camera, { left: -c.half, right: c.half, top: c.half, bottom: -c.half, near: 1, far: c.depth + 300 });
      l.shadow.camera.updateProjectionMatrix();
      l.shadow.autoUpdate = false;
      l.shadow.needsUpdate = true;   // a map from the first frame: three r186 binds an unusable empty texture to a null one in an array
      scene.add(l, l.target);
      this.list.push({ light: l, half: c.half, ahead: c.ahead ?? 0.7, depth: c.depth, every: c.every ?? 2 });
    }
    this.frame = 0;
  }

  // centre each cascade ahead of the camera on the ground, snapped to whole shadow texels (no shimmer when moving)
  update(camera, groundY) {
    this.frame++;
    camera.getWorldDirection(_f); _f.y = 0;
    if (_f.lengthSq() < 1e-6) _f.set(0, 0, -1); else _f.normalize();
    _m.lookAt(this.sunDir, _c.set(0, 0, 0), THREE.Object3D.DEFAULT_UP);
    _x.setFromMatrixColumn(_m, 0); _y.setFromMatrixColumn(_m, 1); _z.copy(this.sunDir);
    for (let i = 0; i < this.list.length; i++) {
      const c = this.list[i], l = c.light;
      if (i > 0 && (this.frame + i) % c.every !== 0) continue;        // (staggered: not all far maps in one frame)
      _c.copy(camera.position).addScaledVector(_f, c.half * c.ahead);
      _c.y = groundY;
      const texel = (2 * c.half) / l.shadow.mapSize.x;
      const px = _c.dot(_x), py = _c.dot(_y);
      _c.addScaledVector(_x, Math.round(px / texel) * texel - px).addScaledVector(_y, Math.round(py / texel) * texel - py);
      l.target.position.copy(_c);
      l.position.copy(_c).addScaledVector(_z, c.depth);
      if (i > 0) l.shadow.needsUpdate = true;
    }
  }

  setSunDir(d) { this.sunDir.copy(d); }
  setEnabled(on) { for (let i = 1; i < this.list.length; i++) this.list[i].light.castShadow = on; }
}

// Instanced shadow casters get a depth material of their own (the same as three.js's): with one for every caster,
// three.js re-picks the shader program each time an instanced caster follows a plain one, and back, ~50 times a
// frame. Not for casters whose material needs its own depth variant (alpha-tested leaves: three.js makes those).
const _instDepth = new THREE.MeshDepthMaterial(), _instDepthCol = new THREE.MeshDepthMaterial();
const ownVariant = (m) => (m.displacementMap && m.displacementScale !== 0) || (m.alphaMap && m.alphaTest > 0) || (m.map && m.alphaTest > 0) ||
  m.alphaToCoverage === true || (m.clipShadows === true && Array.isArray(m.clippingPlanes) && m.clippingPlanes.length > 0);
export function shareInstancedDepth(root) {
  root.traverse((o) => {
    if (!o.isInstancedMesh || !o.castShadow || o.customDepthMaterial !== undefined || [o.material].flat().some(ownVariant)) return;
    o.customDepthMaterial = o.instanceColor ? _instDepthCol : _instDepth;
  });
}

// ------------------------------------------------------------------ weather
// Each preset: the sky shader's uniforms, the sun / sky lights, the image-based light, fog and exposure.
// "senin" is a clear sky: deep blue, not a cloud, hard sun shadows (V114, the user: when it is clear, clear - with the
// volumetric cumulus of V113 its old cover, 0.4, was a third of the sky in clouds); "noros" has the cumulus of the
// sunny Street View captures; "innorat" is the grey late-September deck of the user's own photos 1-23.
// breeze: the wind at the crowns between gales (m/s; the trees, treewind.js: a still grey day ~2, a sunny autumn day ~2.5,
// cumulus weather a little gustier ~3.5, a downpour ~5; a squall's or a blizzard's gale is `gale`, these only under it)
// vis: the meteorological visibility at the street's level (m; Koschmieder, 2 % contrast; the air itself: air.js): a
// clear autumn day ~32 km (aerosol optical depth ~0.13-0.15 over the hills), partly cloudy ~26 km, the grey, humid
// September deck ~18 km, the clean cold air after a snowfall ~75 km, rain ~2 km, a squall ~1.6 km, snow ~3 km, a
// blizzard ~330 m. hazeH: how the haze thins with height (m): the aerosols' ~1.2 km on fair days (the default);
// rain, snow and a blizzard fill the whole column between the clouds and the ground
export const WEATHER = {
  senin: {
    label: 'Senin', breeze: 2.5, cover: 0, cumulus: 1, zenith: [0.03, 0.115, 0.43], horizon: [0.46, 0.6, 0.78], bright: 1,
    cloudLit: [1.25, 1.22, 1.18], cloudDark: [0.46, 0.52, 0.62],
    sun: 3.8, sunColor: [1, 0.94, 0.84], hemi: 0.4, hemiSky: [0.8, 0.85, 0.95], hemiGround: [0.45, 0.4, 0.32],
    env: 1.4, envDesat: 0.7, envGround: [0.4, 0.37, 0.3], fog: [0.6, 0.69, 0.8], vis: 32000, exposure: 0.95, shadow: 1,
  },
  noros: {
    label: 'Parțial noros', breeze: 3.5, cover: 0.56, cumulus: 1, zenith: [0.06, 0.17, 0.48], horizon: [0.56, 0.64, 0.75], bright: 1,
    cloudLit: [1.15, 1.13, 1.1], cloudDark: [0.42, 0.46, 0.53],
    sun: 3.3, sunColor: [1, 0.94, 0.85], hemi: 0.45, hemiSky: [0.8, 0.84, 0.92], hemiGround: [0.42, 0.38, 0.31],
    env: 1.3, envDesat: 0.5, envGround: [0.38, 0.36, 0.3], fog: [0.6, 0.66, 0.74], vis: 26000, exposure: 0.95, shadow: 0.95,
  },
  innorat: {
    label: 'Înnorat', breeze: 2, cover: 0.72, cumulus: 0, zenith: [0.32, 0.42, 0.58], horizon: [0.6, 0.64, 0.69], bright: 1.12,
    cloudLit: [0.86, 0.87, 0.89], cloudDark: [0.5, 0.53, 0.58],
    sun: 1.7, sunColor: [1, 0.945, 0.867], hemi: 0.35, hemiSky: [0.875, 0.902, 0.933], hemiGround: [0.31, 0.29, 0.26],
    env: 0.75, fog: [0.56, 0.6, 0.65], vis: 18000, exposure: 0.92, shadow: 1,
  },
};
// torrential rain (rain.js): a low, dark, even deck; the sun only a faint glow; heavy haze, visibility ~1.5 km
WEATHER.ploaie = {
  label: 'Ploaie torențială', breeze: 5, cover: 0.97, cumulus: 0, zenith: [0.2, 0.215, 0.235], horizon: [0.36, 0.38, 0.4], bright: 0.95,
  cloudLit: [0.47, 0.49, 0.52], cloudDark: [0.22, 0.235, 0.255],
  sun: 0.35, sunColor: [0.85, 0.88, 0.95], hemi: 0.5, hemiSky: [0.62, 0.66, 0.72], hemiGround: [0.2, 0.2, 0.19],
  env: 0.9, envGround: [0.2, 0.2, 0.19], fog: [0.33, 0.35, 0.38], vis: 2030, hazeH: 4000, exposure: 1.3, shadow: 0.45, rain: 1,
};
// a summer squall (ploaie în rafale): the gust front of a thunderstorm come over the hills from the west-north-west. A
// wind of ~8 m/s with squalls every half minute or so to ~22 m/s (~80 km/h) drives the heaviest rain almost level, in
// sheets that sweep across the street; the water runs off everything (runoff.js). A low, torn, greenish-grey deck,
// the light gone dull, visibility closing in with every squall, lightning (main.js)
WEATHER.rafale = {
  label: 'Ploaie în rafale', breeze: 7, cover: 1, cumulus: 0, zenith: [0.15, 0.165, 0.17], horizon: [0.31, 0.34, 0.34], bright: 0.85,
  cloudLit: [0.39, 0.42, 0.42], cloudDark: [0.15, 0.165, 0.17],
  sun: 0.25, sunColor: [0.82, 0.88, 0.9], hemi: 0.5, hemiSky: [0.58, 0.64, 0.66], hemiGround: [0.18, 0.19, 0.17],
  env: 0.8, envGround: [0.18, 0.19, 0.17], fog: [0.25, 0.28, 0.29], vis: 1640, hazeH: 4000, exposure: 1.15, shadow: 0.35, rain: 1,
  storm: 1, gale: 11, galeFrom: 295, squall: true,
};
// (V118) a severe thunderstorm (furtună): the squall's machinery (bursts, driven rain, sheets of it) at full strength,
// under the storm's own cell. Under the thickest storm clouds the light at midday falls under ~200 lux, against
// ~1,000-2,000 for an ordinary overcast midday (Wikipedia, Daylight): ~6-10 times darker than the grey deck, which the
// eye's and the camera's exposure only partly make up. A wind of ~14 m/s from the west with bursts to ~30 m/s (~110
// km/h), the heaviest rain, visibility ~1.2 km closing in further in the bursts, lightning all the time - mostly in
// the cloud, every few seconds a bolt to the ground (storm.js) - the thunder by its channel's own geometry; edge trees
// broken in the strongest gusts (windthrow.js), the cars rocking on their springs (vehicle.js)
WEATHER.furtuna = {
  label: 'Furtună', breeze: 9, cover: 1, cumulus: 0, zenith: [0.042, 0.047, 0.05], horizon: [0.095, 0.108, 0.108], bright: 0.7,
  cloudLit: [0.105, 0.115, 0.118], cloudDark: [0.032, 0.036, 0.04],
  // (the sun gone: its light and its glow through the deck ~1/80 of a clear day's; the drops lit by the dark sky - rainLight)
  sun: 0.4, sunColor: [0.1, 0.108, 0.112], hemi: 0.45, hemiSky: [0.52, 0.58, 0.6], hemiGround: [0.12, 0.13, 0.12],
  env: 1.0, envGround: [0.12, 0.13, 0.12], fog: [0.085, 0.097, 0.1], vis: 1200, hazeH: 4000, exposure: 1.2, shadow: 0.2, rain: 1,
  storm: 1, gale: 14, galeFrom: 280, squall: true, severe: true, rainLight: 0.3,
};
// snowing (rain.js: falling flakes, a cover that builds up): an even, bright grey deck, soft light thrown back by the
// snow, a white haze (visibility ~2 km)
WEATHER.ninsoare = {
  label: 'Ninsoare', breeze: 2.5, cover: 0.96, cumulus: 0, zenith: [0.46, 0.49, 0.54], horizon: [0.7, 0.72, 0.75], bright: 1.05,
  cloudLit: [0.8, 0.82, 0.85], cloudDark: [0.52, 0.55, 0.6],
  sun: 0.7, sunColor: [0.93, 0.95, 1], hemi: 0.62, hemiSky: [0.8, 0.84, 0.9], hemiGround: [0.62, 0.64, 0.67],
  env: 1.0, envGround: [0.62, 0.64, 0.68], fog: [0.69, 0.71, 0.74], vis: 2930, hazeH: 4000, exposure: 0.95, shadow: 0.35, snow: 1, winter: true,
};
// the day after: deep blue sky, low winter sun, the snow lies everywhere and throws the light back up
WEATHER.zapada = {
  label: 'Zăpadă, senin', breeze: 1.5, cover: 0, cumulus: 1, zenith: [0.025, 0.1, 0.42], horizon: [0.52, 0.64, 0.82], bright: 1,
  cloudLit: [1.25, 1.24, 1.22], cloudDark: [0.5, 0.56, 0.66],
  sun: 3.6, sunColor: [1, 0.95, 0.88], hemi: 0.5, hemiSky: [0.78, 0.84, 0.96], hemiGround: [0.74, 0.76, 0.8],
  env: 1.45, envDesat: 0.6, envGround: [0.72, 0.74, 0.78], fog: [0.64, 0.72, 0.84], vis: 75000, exposure: 0.82, shadow: 1, snowCover: 1, winter: true,
};
// a blizzard (viscol): a gale of ~15 m/s gusting to ~75 km/h drives the snow almost level and lifts it off the ground;
// a white-out under a bright, even deck, no shadows, visibility ~250 m that closes in with every gust (main.js)
WEATHER.viscol = {
  label: 'Viscol', breeze: 8, cover: 1, cumulus: 0, zenith: [0.62, 0.65, 0.69], horizon: [0.76, 0.78, 0.8], bright: 1.05,
  cloudLit: [0.82, 0.84, 0.86], cloudDark: [0.64, 0.66, 0.7],
  sun: 0.25, sunColor: [0.93, 0.95, 1], hemi: 0.72, hemiSky: [0.84, 0.87, 0.92], hemiGround: [0.7, 0.72, 0.76],
  env: 1.0, envGround: [0.7, 0.72, 0.76], fog: [0.67, 0.7, 0.74], vis: 330, hazeH: 4000, exposure: 0.92, shadow: 0.12, snow: 1, storm: 1, winter: true,
};
// fog (ceață, V92): the radiation fog of an autumn morning, settled in the valley in still air (~1 m/s). Visibility
// ~150 m at the street (WMO: fog is under 1 km; the British forecasters call it fog for the public under ~180 m),
// thinning upward over ~80 m: the hill of the cross stands in a lighter veil, the ridges above it nearly clear. A bright,
// even grey, the sun no more than a pale disc, hardly a shadow; everything damp (damp: the surfaces' wetness), the
// fog's patches drifting through it on the air (fogPatches: main.js, the fog chunk); the lamps and headlights haloed
WEATHER.ceata = {
  label: 'Ceață', breeze: 0.8, cover: 1, cumulus: 0, zenith: [0.58, 0.595, 0.61], horizon: [0.6, 0.61, 0.62], bright: 1,
  cloudLit: [0.62, 0.63, 0.64], cloudDark: [0.54, 0.55, 0.57],
  sun: 0.55, sunColor: [1, 0.97, 0.92], hemi: 0.6, hemiSky: [0.86, 0.88, 0.9], hemiGround: [0.38, 0.37, 0.35],
  env: 1.0, envGround: [0.42, 0.42, 0.4], fog: [0.6, 0.61, 0.62], vis: 150, hazeH: 80, exposure: 0.92, shadow: 0.15,
  damp: 0.35, fogPatches: 1,
};
export const WEATHER_ORDER = ['senin', 'noros', 'innorat', 'ceata', 'ploaie', 'rafale', 'furtuna', 'ninsoare', 'viscol', 'zapada'];

// ------------------------------------------------------------------ time of day
// Direct sunlight through the atmosphere: Kasten-Young air mass and per-channel optical depths (Rayleigh at
// ~680/550/440 nm plus a light aerosol load), relative to the sun at 38 deg (the photos' late-September late morning).
const airMass = (el) => 1 / (Math.sin(el * Math.PI / 180) + 0.50572 * Math.pow(el + 6.07995, -1.6364));
const TAU = [0.045 + 0.09, 0.097 + 0.1, 0.235 + 0.11];
const T38 = TAU.map(t => Math.exp(-t * airMass(38)));
export function sunlightAt(elDeg) {
  const m = airMass(Math.max(elDeg, 0.3));
  const rel = TAU.map((t, i) => Math.exp(-t * m) / T38[i]);
  const k = Math.max(...rel);
  const up = THREE.MathUtils.smoothstep(elDeg, -0.8, 2.5);          // the disk sinks behind the horizon
  return { color: rel.map(v => v / k), intensity: Math.min(1.15, rel[1]) * up, day: THREE.MathUtils.smoothstep(elDeg, -4, 22) };
}
// the hours offered (local summer time, UTC+3): the photos were taken around 11:30; the night of 26 September 2026 has
// a full moon (16:49 UTC)
export const HOURS = [8, 10, 11.5, 13, 15, 16 + 11 / 60, 17, 18.5, 20, 22, 23.5];   // 16:11 the clip on the lane to the cross; 20:00 dusk; 22:00 and 23:30 under the full moon
export const hourLabel = (h) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
