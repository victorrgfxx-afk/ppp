import * as THREE from 'three';
import { QUALITY, defaultQuality, W, setProfile } from './config.js';
import { loadTextures, TEX } from './textures.js';
import { buildMaterials, M } from './materials.js';
import { createSky, createLights, buildEnvironment, setSkyWeather } from './sky.js';
import { CloudVolume } from './clouds.js';
import { SnowRoofs, Icicles } from './snowroofs.js';
import { installCascadedShadows, SunCascades, WEATHER, WEATHER_ORDER, sunlightAt, HOURS, hourLabel, shareInstancedDepth, CLOUD_SH, cloudLevel } from './lighting.js';
import { RAIN, SNOW, STORM, UNDER_SNOW, wetScene, RainOcclusion, RainFX, SnowFX, SnowBlanket, SnowLee, snowRoads, Spray, FogGlow } from './rain.js';
import { Runoff, EaveStreams } from './runoff.js';
import { FloodWater } from './floodwater.js';
import { Bunker, FOOT, BK_LAYER } from './bunker.js';
import { System } from './system.js';
import { CCTV } from './cctv.js';
import { Megafon } from './megafon.js';
import { DW, setWorld, nwOnly } from './darkworld/state.js';
import { Portal } from './darkworld/portal.js';
import { DreamPortal } from './darkworld/dreamportal.js';
import { Dreamscape } from './darkworld/dreamscape.js';
import { DreamLife } from './darkworld/dreamlife.js';
import { DreamAudio } from './darkworld/dreamaudio.js';
import { PortalLoading } from './darkworld/loading.js';
import { Embers } from './darkworld/embers.js';
import { DarkAudio } from './darkworld/darkaudio.js';
import { Knights } from './darkworld/knights.js';
import { Dragons } from './darkworld/dragons.js';
import { Wraiths } from './darkworld/wraiths.js';
import { Medieval } from './darkworld/medieval.js';
import { Castles } from './darkworld/castles.js';
import { castleLit } from './darkworld/castlelight.js';
import { TREE_CLEAR } from './geo/trees.js';
import { dwRestyle } from './darkworld/restyle.js';
import { addHillClear } from './geo/hillwood.js';
import { SnowTrail } from './snowtrail.js';
import { SnowProbe, SnowPack } from './snowprobe.js';
import { MoonBeam, Flashlight, Headlights, Lightning } from './night.js';
import { Thunderstorm } from './storm.js';
import { Windthrow } from './windthrow.js';
import { LAMPS } from './geo/props.js';
import { Bear } from './bear.js';
import { Wildlife } from './wildlife.js';
import { Birds } from './birds.js';
import { Jets } from './jets.js';
import { SnowMission } from './mission.js';
import { ForestScene } from './forest.js';
import { Hikers } from './hikers.js';
import { laneAt, laneLength, CLIP } from './geo/urcus.js';
import { HILL_BOX } from './geo/drapel.js';
import { SCENE_SPOT } from './geo/hillwood.js';
import { CollisionWorld } from './collision.js';
import { buildWorld } from './world.js';
import { buildCar, paintMaterial, DAYLIGHT } from './cars.js';
import { buildATV } from './atv.js';
import { buildMaybach, MAYBACH_TUNE } from './maybach.js';
import { DOBLO_OPTS } from './doblo.js';
import { keepClear } from './geo/trees.js';
import { Vehicle, TRACTION, CAR_WIND } from './vehicle.js';
import { specFor } from './tunerdata.js';
import { WheelFX } from './wheelfx.js';
import { roadSurfAt } from './geo/roadbed.js';
import { FirDetail } from './geo/firs.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { HUD } from './hud.js';
import { createComposer, lensSpan, GOPRO_LENSES } from './post.js';
import { installLampLight, LampLight, LAMP_I0, lampSpread } from './lamps.js';
import { EYE, EYE_N, EyeState, Glasses } from './eye.js';
import { Net, clean } from './net.js';
import { RemotePlayers, seatPos } from './remote.js';
import { Mirrors } from './mirror.js';
import { Driver } from './driver.js';
import { prepareHands, prepareArms } from './hand.js';
import { Share } from './share.js';
import { Campfire } from './campfire.js';
import { SHED_LAMPS } from './geo/magazie.js';
import { inCommune } from './geo/data.js';
import { POWER, awake } from './power.js';
import { Tuner } from './tuner.js';
import { PerfMeter } from './perf.js';
import { WIND, damp, clamp, rng } from './util.js';
import { TWIND } from './treewind.js';
import { Glock } from './weapon.js';
import { LongGuns } from './longgun.js';
import { Cigar } from './cigar.js';
import { Range } from './range.js';
import { boxBox } from './collision.js';
import { Walker } from './npc.js';
import { buildDogs } from './dogs.js';
import { AIR_GLSL, AIR_H0, HAZE_H, hazeFor, visibilityOf } from './air.js';
import { SEASON, FOLIAGE, dormant } from './season.js';
import { loadGeoAll, buildGeoWorld, geoGround, GEO, footprintIndex, roadNameAt, sunDirection, moonDirection, profileAt, bridgeHeight, FAR, landHorizon, apparentEl } from './geo/index.js';

// The air between the eye and every point (air.js): molecules and haze, each with its own fall-off with height, per
// colour channel, integrated along the line of sight. scene.fog is a THREE.Fog used as the carrier of the haze's two
// numbers (near: its extinction at the street's level, 1/m; far: its scale height, m). Opaque surfaces put 1 + the
// haze's share into the alpha of the frame for the distance blur (post.js); wet ground writes its own value below 1.
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogW;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogW = transpose( mat3( viewMatrix ) ) * ( mvPosition.xyz - viewMatrix[ 3 ].xyz );\n#endif';
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
	uniform vec3 fogColor;
	uniform vec4 airSun;
	uniform vec3 airCool;
	uniform vec4 airFog;
	varying float vFogDepth;
	varying vec3 vFogW;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
${AIR_GLSL}
	// (V92) a fog is never even: patches some tens of metres across, wisps of ~10 m, a few thinner gaps, all drifting on
	// the air. Its density along the line of sight relative to its mean, from three points along it (the nearest 150 m:
	// further off the patches average out)
	float airFogHash( vec2 p ) { vec3 q = fract( vec3( mod( p, 4096.0 ).xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
	float airFogNoise( vec2 p ) {
		vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
		return mix( mix( airFogHash( i ), airFogHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( airFogHash( i + vec2( 0.0, 1.0 ) ), airFogHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
	}
	float airFogPatches( vec3 e, vec3 p ) {
		vec3 v = p - e; float d = length( v ), s = 0.0, k;
		if ( airFog.w > 1.0 ) {
			// (a squall, airFog.w = 10 + the gale's bearing: the sheets of rain its gusts drive along the wind, a few hundred
			// metres across and deep, sweeping past - the streaks' own pattern on the same air, rain.js: when one reaches
			// you, the rain round you thickens with it. Over the nearest 600 m)
			vec2 ax = vec2( cos( airFog.w - 10.0 ), sin( airFog.w - 10.0 ) ); k = min( 1.0, 600.0 / max( d, 1e-3 ) );
			for ( int i = 0; i < 4; i ++ ) {
				vec2 w = ( e + v * k * ( float( i ) + 0.5 ) / 4.0 ).xz - airFog.yz;
				s += smoothstep( 0.3, 0.7, airFogNoise( vec2( dot( w, ax ) / 160.0, dot( w, vec2( -ax.y, ax.x ) ) / 320.0 ) ) );
			}
			return mix( 1.0, 0.6 + 0.9 * s / 4.0, airFog.x * ( 1.0 - smoothstep( 600.0, 1400.0, d ) ) );
		}
		k = min( 1.0, 150.0 / max( d, 1e-3 ) );
		for ( int i = 0; i < 3; i ++ ) {
			vec2 w = ( e + v * k * ( float( i ) + 0.5 ) / 3.0 ).xz - airFog.yz;
			s += 0.65 * airFogNoise( w / 38.0 ) + 0.35 * airFogNoise( w / 11.0 + 7.3 );
		}
		return mix( 1.0, 0.45 + 1.1 * s / 3.0, airFog.x * ( 1.0 - smoothstep( 150.0, 450.0, d ) ) );
	}
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
	{
		#ifdef FOG_EXP2
			float airB = fogDensity, airH = ${HAZE_H.toFixed(1)};
		#else
			float airB = fogNear, airH = fogFar;
		#endif
		vec3 airT, airL; float airTau;
		if ( airFog.x > 0.0 ) airB *= airFogPatches( cameraPosition, vFogW );
		vec3 airV = vFogW - cameraPosition;
		float airMie = pow( max( dot( airV, airSun.xyz ) * inversesqrt( max( dot( airV, airV ), 1e-12 ) ), 0.0 ), 6.0 );
		airPath( cameraPosition, vFogW, airB, airH, fogColor * ( 1.0 - airCool * ( 1.0 - airToward( airV, airSun.xyz ) ) ) * ( 1.0 + airSun.w * airMie ), airT, airL, airTau );
		gl_FragColor.rgb = gl_FragColor.rgb * airT + airL;
		#ifdef OPAQUE
			gl_FragColor.a = 2.0 - exp( - airTau );
		#endif
	}
#endif`;
// The haze's light, as on the far relief (geo/terrain.js): brighter towards the sun (the aerosols scatter forward), and at
// a low sun golden only on the sun's side, the rest the day's paler blue (airCool: 1 - that colour / fogColor, per channel;
// applyWeather). One shared value in every built-in material's uniforms: three clones its own vector types, not plain
// objects, and every material's uniforms are uploaded at least once a frame.
const AIR_SUN = { x: 0, y: 1, z: 0, w: 0 }, AIR_COOL = { x: 0, y: 0, z: 0 };
// (V92) a fog's patches: how much (0 none), and how far the air has carried them (x, z)
const AIR_FOG = { x: 0, y: 0, z: 0, w: 0 };
for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u.fogColor) { u.airSun = { value: AIR_SUN }; u.airCool = { value: AIR_COOL }; u.airFog = { value: AIR_FOG }; } }
// one sun, several shadow maps (fine near, coarse far): patched into the light loop before any shader compiles
installCascadedShadows();
// (V101) the street lamps' light in the same loop (lamps.js)
installLampLight();
// Moment of the photos (late September, late morning): sun from the real SSE over Poiana Câmpina. The hour can be
// changed in the menu (O); local summer time is UTC+3. The snow modes are on 1 February 2026 (UTC+2): a low sun, 26 deg
// at 11:30, up from ~7:40 to 17:25, and that night's full moon (the "snow moon", 22:09 UTC) high over the snow.
const sunTime = (hour, winter) => winter ? new Date(Date.UTC(2026, 1, 1) + (hour - 2) * 3600e3) : new Date(Date.UTC(2026, 8, 26) + (hour - 3) * 3600e3);

// smooth 1-D value noise (0..1): the gusts of the wind
const vn1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), h = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }; return h(i) * (1 - u) + h(i + 1) * u; };

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('strada.' + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem('strada.' + k, JSON.stringify(v)); } catch (_) { /* ignore */ } },
};

// Camera poses matching the five reference photos (keys 1..5)
// (V113) how far away a parked car is drawn in two draws (cars.js buildCar: far): 60 m - a car ~5 % of the screen's
// height across at most, where its parts' colours, roughness and metal stand in for their textures and coats
const FAR_LOD = 60;
const PHOTO_VIEWS = [
  { x: 0.18, z: -1.14, yaw: 0.0, pitch: 0.04, label: 'Poza 1 — strada spre nord' },
  { x: 0.95, z: -1.6, yaw: -0.5, pitch: 0.18, label: 'Poza 2 — stâlpul și BMW-ul' },
  { x: 1.25, z: 1.9, yaw: -1.3, pitch: 0.12, label: 'Poza 3 — casa și tufa' },
  { x: 2.35, z: 3.0, yaw: -Math.PI / 2, pitch: 0.1, label: 'Poza 4 — fațada' },
  { x: 2.2, z: 3.9, yaw: -2.05, pitch: 0.06, label: 'Poza 5 — poarta' },
  { x: 2.35, z: 4.2, yaw: -2.8, pitch: 0.04, label: 'Poza 6 — straturile și Peugeot-ul' },
  { x: 0.3, z: 2.0, yaw: Math.PI, pitch: 0.02, label: 'Poza 7 — strada spre sud' },
  { x: 0.2, z: 2.6, yaw: 2.62, pitch: 0.03, label: 'Poza 8 — zidul gri de vizavi' },
  { x: -1.4, z: 1.2, yaw: -Math.PI / 2, pitch: 0.12, label: 'Poza 9 — toată fațada' },
  { x: 0.4, z: 0.8, yaw: -2.25, pitch: 0.08, label: 'Poza 10 — fațada și poarta' },
  { x: 4.3, z: 6.2, yaw: -1.27, pitch: 0.0, label: 'Poza 11 — intrarea în verandă' },
  { x: 5.15, z: 3.4, yaw: -Math.PI / 2, pitch: -0.14, label: 'Poza 12 — ușa și preșul' },
  { x: 5.2, z: 2.9, yaw: 0.06, pitch: 0.08, label: 'Poza 13 — prispa spre nord' },
  { x: 4.75, z: 5.9, yaw: -2.9, pitch: 0.04, label: 'Poza 14 — aleea spre grădină' },
  { x: 4.2, z: 13.6, yaw: -2.53, pitch: -0.42, label: 'Poza 15 — câinele negru în grădină' },
  { x: 4.15, z: 5.65, yaw: -0.82, pitch: -0.6, label: 'Poza 16 — câinele roșcat pe prispă' },
  // photos 17-19 were taken with the 2x lens: fov = its vertical field of view
  { x: 0.4, z: 17, yaw: Math.PI - 0.05, pitch: 0.14, fov: 40, label: 'Poza 17 — strada spre deal și râpa de lut' },
  { x: -0.2, z: -6.2, yaw: 0.36, pitch: 0.16, fov: 40, label: 'Poza 18 — stâlpul albastru și gardul verde' },
  { x: -1.0, z: -2.0, yaw: 0.0, pitch: 0.03, fov: 40, label: 'Poza 19 — spre intersecția cu STOP' },
  { x: -0.6, z: 2.6, yaw: 0.03, pitch: 0.05, label: 'Poza 20 — strada spre casa cu șindrilă' },
  { x: -2.0, z: 14.5, yaw: 0.3, pitch: 0.04, label: 'Poza 21 — poarta nr. 10' },
  { x: 2.3, z: 16.9, yaw: Math.PI / 2, pitch: 0.06, label: 'Poza 22 — casa nr. 111' },
  { x: 0.1, z: 11.2, yaw: Math.PI + 0.03, pitch: 0.05, label: 'Poza 23 — spre deal, garajul roșu' },
];

async function main() {
  const qKey = store.get('quality', defaultQuality());
  const Q = QUALITY[qKey] ?? QUALITY.medium;
  const sens = () => store.get('sens', 1) * 0.0022;

  const canvas = $('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, Q.pixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.localClippingEnabled = true;                // (V118: the storm's broken trees - their stumps and tops cut from the tree)
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const perf = new PerfMeter(renderer, $('fps'));
  perf.set(store.get('perf', false));

  const progress = (p, label) => { $('bar').style.width = Math.round(p * 80) + '%'; $('loadText').textContent = label; };
  await loadTextures('assets/textures/', progress, renderer.capabilities.getMaxAnisotropy(), { barkHalf: qKey === 'low' });
  buildMaterials();
  progress(0.8, 'Încarc harta reală: OSM, relief EU-DEM/Copernicus, Sentinel-2…');
  const gt = await loadGeoAll('assets/geo/');
  setProfile(profileAt);
  // playable area = the whole mapped square
  W.X_MIN = W.Z_MIN = -(GEO.worldExt - 60); W.X_MAX = W.Z_MAX = GEO.worldExt - 60;

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color(0.56, 0.60, 0.65);
  scene.fog = new THREE.Fog(fogColor, hazeFor(32000), HAZE_H);             // (near: the haze's extinction, far: its scale height: air.js)
  // the sky and the far relief (to 100 km) are drawn first, in a pass of their own (post.js FarPass), the map over them:
  // no background colour here (three.js would clear the frame with it)
  const farScene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.08, 26000);   // (the map's far corner)

  const sky = createSky();
  farScene.add(sky);
  const sunDir = sky.material.uniforms.uSunDir.value;
  // (V113) the volumetric cumulus (clouds.js): a band of their map a frame (~32 000 texels' marches, whatever the
  // screen's size: on every setting)
  const clouds = new CloudVolume(sky, CLOUD_SH), cloudEye = new THREE.Vector3();
  const cloudsNow = (all) => {
    const su = sky.material.uniforms;
    if (su.uCumulus.value <= 0 || su.uCover.value < 0.01) { su.uVol.value = 0; return; }   // (a deck, or a clear sky: no cumulus)
    CLOUD_SH.z = cloudLevel(su.uCover.value);
    clouds.update(renderer, cloudEye.setFromMatrixPosition(camera.matrixWorld), all || !clouds.ready);
    su.uVol.value = su.uCumulus.value;
  };
  // The golden hours (V78): the sun ~1 degree over the land's own horizon as the street sees it - the hills hide it well
  // before the level horizon would (to the west ~7 degrees high: on 26 September the street goes into the hill's shade at
  // ~18:22, the sun setting at 19:04) - so its light comes through ~7-9 air masses: amber, the shadows long, the shade
  // blue from the sky. The moment worked out for the day in play (the autumn's, or the snow's 1 February).
  const GOLD = { gam: 'Golden hour, dimineața', gpm: 'Golden hour, seara' }, goldMemo = {};
  const goldenTime = (k, winter) => {
    const key = k + (winter ? 'w' : '');
    if (goldMemo[key] !== undefined) return goldMemo[key];
    const eye = heightAt0() + 1.7, above = (h) => { const s = sunDirection(sunTime(h, winter)); return apparentEl(s.el) - landHorizon(0, eye, 0, s.dir); };
    // (from the night toward noon, in 5-minute steps, then to the minute)
    const am = k === 'gam', from = am ? 4 : 21, step = am ? 5 / 60 : -5 / 60;
    let h = from;
    while (Math.abs(h - 12.5) > 0.1 && above(h) < 1) h += step;
    for (let i = 0; i < 5 && above(h - step / 5) >= 1; i++) h -= step / 5;
    return (goldMemo[key] = Math.round(h * 60) / 60);
  };
  const heightAt0 = () => geoGround(0, 0);
  const isGold = (v) => v === 'gam' || v === 'gpm';
  let golden = isGold(store.get('hour')) ? store.get('hour') : null;
  let hour = golden ? goldenTime(golden, WEATHER[store.get('weather', 'senin')]?.winter) : HOURS.includes(store.get('hour', 11.5)) ? store.get('hour', 11.5) : 11.5;
  let sunInfo = sunDirection(sunTime(hour, WEATHER[store.get('weather', 'senin')]?.winter));
  sunDir.copy(sunInfo.dir);
  const { sun } = createLights(scene, sunDir);
  sun.shadow.mapSize.set(Q.shadowMap, Q.shadowMap);
  sun.shadow.radius = Q.shadowRadius;
  Object.assign(sun.shadow.camera, { left: -Q.shadowBox, right: Q.shadowBox, top: Q.shadowBox, bottom: -Q.shadowBox });
  sun.shadow.camera.updateProjectionMatrix();
  const hemi = scene.children.find(o => o.isHemisphereLight);
  const cascades = new SunCascades(scene, sun, sunDir, Q);
  // weather and hour: sky, sun, sky light, reflections, haze and exposure together (T / O or the menu switch them)
  let weatherKey = WEATHER[store.get('weather', 'senin')] ? store.get('weather', 'senin') : 'senin';
  const mul = (a, b) => a.map((v, i) => v * b[i]);
  let rainTarget = 0, rainLight = 1, night = 0, horror = 0, moonInfo = null, baseHemi = 0, baseEnv = 0;
  // (V101) the moon's light at the eye and its disk's brightness in the sky (eye.js); the day's ground light (for the
  // snowy night's); a new hour or weather for the eye
  let moonGlareE = 0, moonDiskL = 0, hemiDayG = [0.3, 0.3, 0.3], eyeFresh = true;
  let wetTarget = 0, fogMode = 0;                     // (V92: a fog's dampness on everything; the fog's patches and halos)
  // (the sun's - by night the moon's - light as the hour gives it, and how much of the disk the land lets through where
  // you are: the main loop)
  let sunBase = 0, sunOcc = 1, occTarget = 1, occStale = true;
  const occAt = new THREE.Vector3();
  let snowFall = 0, snowCover = 0, winter = false, setWinter = null;          // (setWinter: once the map is built)
  // the leaves: autumn colours (mid-October, as in the user's drone photos) or the summer's green (season.js; menu)
  let foliage = FOLIAGE[store.get('foliage', 'toamna')] !== undefined ? store.get('foliage', 'toamna') : 'toamna';
  // the camera's motion blur in play (post.js CinePass: the shutter of a film camera, 0.5 = 180 degrees); on Ultra a
  // light one by default
  let mblur = +store.get('mblur', qKey === 'ultra' ? 0.3 : 0) || 0;
  // the edges and the distance: smoothed over time (TAA, taa.js) or within the frame (SMAA); TAA but on the lowest setting
  let aa = store.get('aa', 'taa') === 'smaa' ? 'smaa' : 'taa';
  // the tone curve (the colours): ACES, the game's own (its light was tuned under it), AgX (a film's softer roll-off,
  // less saturated) or Khronos PBR Neutral (the hues kept); each with the exposure that keeps a scene's mean the same
  // (measured on the street at a low sun: ACES 64.6, AgX 71.4, Neutral 54.9 out of 255 at one exposure)
  const TONEMAPS = { aces: [THREE.ACESFilmicToneMapping, 1], agx: [THREE.AgXToneMapping, 0.9], neutral: [THREE.NeutralToneMapping, 1.18] };
  let tonemap = TONEMAPS[store.get('tonemap', 'aces')] ? store.get('tonemap', 'aces') : 'aces', baseExposure = 0.92;
  const exposeTo = (e) => { baseExposure = e; renderer.toneMapping = TONEMAPS[tonemap][0]; renderer.toneMappingExposure = e * TONEMAPS[tonemap][1]; };
  const lastCam = new THREE.Vector3(), lastQ = new THREE.Quaternion(), _kv = new THREE.Vector3(), _kb = new THREE.Vector4();
  let storm = 0, stormTarget = 0, baseFog = 0, gust = 1, windSpeed = 0;       // (a gale: the blizzard or the squall)
  // the gale's mean speed (m/s) and where it blows to (world angle); a squall's gusts come in bursts (rafale); blizzard:
  // the gale with the snow flying in it (STORM.uStorm: the flakes, the drift, the plastered snow)
  let galeBase = 15, galeAng = Math.atan2(-0.9986, 0.052), squall = false, blizzard = 0;
  // (V118) a severe storm (furtună): the squall's bursts stronger, its gust front as it comes (front: when it began)
  let severe = false, frontT = null;
  // the wind in the trees (treewind.js): the weather's breeze (m/s at the crowns) or the gale; the B key picks a speed
  // instead (the Beaufort scale's: calm, a light breeze, a moderate one, a strong one, a gale)
  const WIND_PICKS = [[0.5, 'calm (0,5 m/s, Beaufort 0–1): aproape nimic nu se mișcă'], [3, 'adiere (3 m/s, Beaufort 2): frunzele foșnesc, crenguțele tremură'],
    [7, 'vânt moderat (7 m/s, Beaufort 4): se mișcă ramurile mici'], [12, 'vânt tare (12 m/s, Beaufort 6): se mișcă ramurile mari, copacii se leagănă'],
    [20, 'vijelie (20 m/s, Beaufort 8): copacii se apleacă în rafale']];
  let breeze = 2.5, treeWind = 2.5, windPick = Math.round(store.get('wind', -1));
  if (!(windPick >= -1 && windPick < WIND_PICKS.length)) windPick = -1;
  let leafy = 0, leafyAt = -1;                          // (how much foliage is round you: the rustle's loudness)
  // shelter from the wind where you are (0 in the open .. 0.9 right behind a wall): what stands upwind within a few of
  // its heights takes most of the wind off (behind a wall or a house ~10 % of it gets through close by, about half ~4
  // heights back, all of it ~6 heights back); a trunk or a pole only by how wide it is across the wind; among the
  // trees of a forest it drops by up to ~60 %
  let shelter = 0;
  const shQ = [], shWind = new THREE.Vector2();
  const shelterAt = (x, y, z, wx, wz, self = null) => {
    const L = 16;
    world.query(x - wx * L / 2, z - wz * L / 2, L / 2 + 0.5, shQ);
    let best = 0, trees = 0;
    for (let i = 0; i < shQ.length; i++) {
      const b = shQ[i];
      if (b.y1 < y + 0.7 || b.y0 > y + 1.4 || b.tag === 'npc' || b === active?.box || b === self) continue;
      // the ray from (x, z) upwind, in the box's frame: where it enters the box
      const dx = x - b.x, dz = z - b.z, ox = dx * b.c - dz * b.s, oz = dx * b.s + dz * b.c;
      const rx = -wx * b.c + wz * b.s, rz = -wx * b.s - wz * b.c;
      let t0 = 0, t1 = L;
      for (const [o, r, h] of [[ox, rx, b.hw], [oz, rz, b.hd]]) {
        if (Math.abs(r) < 1e-6) { if (Math.abs(o) > h) { t0 = 1e9; break; } continue; }
        const ta = (-h - o) / r, tb = (h - o) / r;
        t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
      }
      if (b.tag === 'tree' && Math.hypot(b.x - x, b.z - z) < 9) trees++;
      if (t0 > t1) continue;
      const H = Math.min(6, b.y1 - y), across = b.hw * Math.abs(-wz * b.c - wx * b.s) + b.hd * Math.abs(-wz * b.s + wx * b.c);
      const reach = Math.max(2, 6 * H);
      best = Math.max(best, (1 - THREE.MathUtils.smoothstep(t0, 0.3 * reach, reach)) * THREE.MathUtils.smoothstep(across, 0.1, 0.9));
    }
    return Math.max(0.9 * best, Math.min(0.6, trees * 0.05));
  };
  let moonBeam = null, flashlight = null, headlights = null, bear = null, gradeU = null, vision = null;   // (made once the map is built)
  let gopro = false, bodycam = false;       // (V118: bodycam - the camera worn on the chest, H: the GoPro's rig with its own lens and picture)                        // (V104) the GoPro on the side of the head (M): its picture instead of the eyes'
  const mixA = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  // night palettes: a clear moonlit sky, or the low deck of a night storm
  const NIGHT = {
    clear: { zenith: [0.004, 0.007, 0.018], horizon: [0.014, 0.02, 0.034], cloudLit: [0.05, 0.056, 0.07], cloudDark: [0.012, 0.013, 0.017], fog: [0.012, 0.015, 0.024] },
    deck: { zenith: [0.007, 0.008, 0.011], horizon: [0.011, 0.012, 0.016], cloudLit: [0.03, 0.032, 0.039], cloudDark: [0.01, 0.011, 0.013], fog: [0.013, 0.014, 0.018] },
  };
  let freshSnow = 0;                                  // (V114: a new snowfall: the snow on every car again)
  const applyWeather = (key, h = hour) => {
    weatherKey = key; hour = h;
    const date = sunTime(hour, WEATHER[key].winter);
    sunInfo = sunDirection(date); moonInfo = moonDirection(date);
    const w = WEATHER[key], L = sunlightAt(sunInfo.el), d = L.day, warm = L.color.map(c => THREE.MathUtils.lerp(c, 1, d));
    night = 1 - THREE.MathUtils.smoothstep(sunInfo.el, -12, -3);           // 0 by day, 1 after nautical dusk
    const moonUp = THREE.MathUtils.smoothstep(moonInfo.el, -1, 5) * moonInfo.illum, overcast = w.cover > 0.6;
    rainTarget = w.rain ?? 0; wetTarget = Math.max(rainTarget, w.damp ?? 0); fogMode = w.fogPatches ?? 0; AIR_FOG.x = fogMode;
    snowFall = w.snow ?? 0; snowCover = w.snowCover ?? 0;
    if (snowFall > 0) freshSnow++;
    if (!!w.winter !== winter) { winter = !!w.winter; setWinter?.(winter); }
    SEASON.uAutumn.value = winter ? 0 : FOLIAGE[foliage];                       // (bare in the snow)
    horror = night > 0.5 && rainTarget > 0 ? 1 : 0;                         // a night storm: the bear is out
    rainLight = (0.3 + 0.7 * d) * (1 - 0.75 * night) * (w.rainLight ?? 1);       // (V118: under a storm's dark sky the drops are lit by little)
    // the light (and its cascaded shadows) comes from the moon at night
    sunDir.copy(night > 0.5 ? moonInfo.dir : sunInfo.dir);
    const N = overcast ? NIGHT.deck : NIGHT.clear, sunVis = THREE.MathUtils.smoothstep(sunInfo.el, -3, 1);
    // Night light, in the ratios of the real one (the frame's exposure stays where the lamps, the torch and the sky
    // were set). The full moon gives ~0.25 lux; here 0.48 on a surface facing it (moonlit grass ~20/255 on the screen,
    // a moonlit wall or snow ~100, the moon's shadows near black). The sky around it adds a fifth to a
    // quarter of that, as the daytime sky does to the sun (the same air scattering the same light): the moon's
    // shadows are deep. Under an overcast deck no direct light, the deck's diffuse glow only. The ground's light
    // bounced back into the image-based light was a fixed daytime 0.33 (5x the moon: the night's grass and leaves
    // glowed in colour, its shadows washed out): it is the ground's albedo (~0.2) times the light that reaches it.
    const moonSin = Math.max(0, Math.sin(moonInfo.el * Math.PI / 180)), moonKey = 0.48 * moonUp;
    const moonDir = moonKey * (overcast ? 0.06 : 1), skyAmb = moonKey * (overcast ? 0.3 : 0.22) * Math.max(moonSin, 0.3) + 0.004;
    // (V101: on snow ~0.8 of it comes back up - the bright snowy night - instead of the grass's ~0.2)
    const dayGround = 0.35 + 0.65 * d, nightGround = (w.snow || w.snowCover ? 0.8 : 0.2) * (moonDir * moonSin + skyAmb) / Math.PI / 0.32;
    const gk = THREE.MathUtils.lerp(dayGround, nightGround, night);
    // Golden hour (V78): at a low sun under a clear sky only the horizon on the sun's side glows (the light the haze
    // scatters forward, the colour of the sunlight that crosses ~10 air masses); away from it the sky stays pale blue, a
    // little warmed (a whole horizon warmed alike read as dusk all round). With the sun higher (day 1) both are the day's;
    // the glow fades out with the twilight, the sun 6 degrees down.
    const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], low = overcast ? 0 : 1 - d;
    const horizonSun = mixA(mul(w.horizon, warm), L.color.map(c => c * 1.6 * lum(w.horizon) / lum(L.color)), 0.85 * low * THREE.MathUtils.smoothstep(sunInfo.el, -6, 1));   // (~1.6 times brighter than the rest: forward scattering)
    const horizonAway = mixA(mul(w.horizon, warm), w.horizon, 0.8 * (overcast ? 0 : 1));
    // (V92: in a fog the sky is the fog's own grey, by night too - an 80 m layer of it lets ~12% of the sky through even
    // straight up: no moon, no gap in the deck; the far hills sink into it, not dark against a lighter sky)
    const Nz = fogMode ? N.fog : N.zenith, Nh = fogMode ? N.fog : N.horizon;
    setSkyWeather(sky, { ...w, envGround: (w.envGround ?? [0.33, 0.33, 0.31]).map(v => v * gk), sunColor: mul(w.sunColor, L.color).map(v => v * sunVis),
      zenith: mixA(w.zenith, Nz, night), horizon: mixA(horizonAway, Nh, night), horizonSun: mixA(horizonSun, Nh, night), sunLow: low * sunVis * (1 - night),
      cloudLit: mixA(mul(w.cloudLit, warm), fogMode ? N.fog : N.cloudLit, night), cloudDark: mixA(w.cloudDark, fogMode ? N.fog : N.cloudDark, night),
      bright: THREE.MathUtils.lerp(w.bright * (0.3 + 0.7 * d), 1, night) });
    const su = sky.material.uniforms;
    su.uNight.value = night; su.uMoonDir.value.copy(moonInfo.dir); su.uMoonCol.value.set(0.9, 0.93, 1).multiplyScalar(moonUp * (fogMode ? 0 : 1));
    su.uHole.value = night * (overcast ? 1 : 0) * (fogMode ? 0 : 1);          // the moon looks through a gap above the hill
    moonGlareE = fogMode ? 0 : moonKey; moonDiskL = 1.23 * moonUp * night;
    eyeFresh = true;                                    // (a new hour or weather: the eye takes it as it is)
    if (night > 0.5) { sun.color.setRGB(1, 0.94, 0.86); sun.intensity = moonDir; }   // (sunlight off the moon, a little redder, ~4100 K: the blue of a moonlit night is the eye's - vision.js)
    else { sun.color.fromArray(mul(w.sunColor, L.color)); sun.intensity = w.sun * L.intensity; }
    sunBase = sun.intensity; sun.intensity *= sunOcc; occStale = true;
    sun.shadow.intensity = w.shadow;
    hemi.color.fromArray(mixA(w.hemiSky, [0.16, 0.2, 0.32], night)); hemi.groundColor.fromArray(mixA(w.hemiGround, [0.03, 0.03, 0.035], night)); hemiDayG = w.hemiGround;
    hemi.intensity = baseHemi = THREE.MathUtils.lerp(w.hemi * (0.35 + 0.65 * d), skyAmb * 0.55 / 0.2, night);   // (the image-based light gives the rest)
    fogColor.fromArray(mixA(mul(w.fog, warm).map(v => v * (0.45 + 0.55 * d)), N.fog, night)); scene.fog.color.copy(fogColor);   // (FogExp2 keeps its own copy)
    // the haze away from the sun as the sky's horizon there (fog chunk above, geo/terrain.js), its glow towards the sun
    const fogAway = mixA(mixA(mul(w.fog, warm), w.fog, 0.8 * (overcast ? 0 : 1)).map(v => v * (0.45 + 0.55 * d)), N.fog, night);
    [AIR_COOL.x, AIR_COOL.y, AIR_COOL.z] = fogAway.map((v, i) => 1 - v / Math.max(fogColor.toArray()[i], 1e-4));
    FAR.uAirCool.value.set(AIR_COOL.x, AIR_COOL.y, AIR_COOL.z);
    AIR_SUN.x = sunDir.x; AIR_SUN.y = sunDir.y; AIR_SUN.z = sunDir.z; AIR_SUN.w = FAR.uSunHaze.value;
    scene.fog.near = baseFog = hazeFor(w.vis) * (horror ? 1.3 : 1);
    scene.fog.far = w.hazeH ?? HAZE_H;
    stormTarget = w.storm ?? 0;
    galeBase = w.gale ?? 15; squall = !!w.squall; breeze = w.breeze ?? 2.5;
    if (!!w.severe !== severe) frontT = null;
    severe = !!w.severe;
    if (w.galeFrom !== undefined) {                                           // (a compass bearing: where it comes from)
      const b = (w.galeFrom + 180) * Math.PI / 180, th = GEO.meta.origin.bearing * Math.PI / 180, e = Math.sin(b), nn = Math.cos(b);
      galeAng = Math.atan2(e * Math.sin(th) + nn * Math.cos(th), -e * Math.cos(th) + nn * Math.sin(th));
    } else galeAng = Math.atan2(-0.9986, 0.052);
    STORM.axis.set(Math.cos(galeAng), Math.sin(galeAng));
    exposeTo(THREE.MathUtils.lerp(w.exposure * (1 + 0.7 * (1 - d)), 2.6, night));   // like a camera: it opens up when the light is low
    cloudsNow(true);                                    // (the whole map at once: the image-based light has them too)
    scene.environment?.dispose();
    scene.environment = buildEnvironment(renderer, sky);
    scene.environmentIntensity = baseEnv = w.env * (0.35 + 0.65 * d);
    FAR.uAmb.value.fromArray(mixA(w.zenith, w.horizon, 0.6)).multiplyScalar(baseEnv * 1.6 * (1 - 0.85 * night)); FAR.uWinter.value = w.winter ? 1 : 0;
    // street lamps on at night; the moon's shaft on the hill of the cross; the bear's eyes catch the light
    M.lampGlass.emissive.setRGB(1, 0.78, 0.5); M.lampGlass.emissiveIntensity = 4 * (1 - THREE.MathUtils.smoothstep(sunInfo.el, -6, 1));
    // (the hill of the cross under a night deck gets the moon through its gap, as it would under a clear sky: no more;
    // with no deck the whole land has it and there is no shaft to see)
    moonBeam?.set(night > 0.5 && moonUp > 0.1 && overcast, moonInfo.dir, moonKey - moonDir, rainTarget > 0 ? 1 : 0.6, scene.fog.near);
    // what stands for daylight in an unlit tail lens and in the photo facades' own baked light: gone at night
    const dayK = (1 - night) * (0.35 + 0.65 * d);
    DAYLIGHT.k = dayK; for (const m of DAYLIGHT.tails) m.emissiveIntensity = 0.15 * dayK;
    M.facadePorch.emissiveIntensity = 0.42 * dayK; M.facadeVeranda.emissiveIntensity = 0.38 * dayK; M.kneeWall.emissiveIntensity = 0.18 * dayK;
    // the eye: cd/m2 per unit of the scene's light (the sun's ~3.8 is ~100 000 lux, the moon's 0.48 ~0.25 lux)
    if (vision) { vision.abs = Math.exp(THREE.MathUtils.lerp(Math.log(26000), Math.log(0.25 / 0.48), night)); vision.enabled = night > 0.02 && !gopro; }
    if (bear) bear.eyeMat.emissiveIntensity = 3 * night;                     // eyeshine in the dark
    if (gradeU) { gradeU.uVig.value = gopro ? (bodycam ? 0.16 : 0) : horror ? 0.5 : 0.28; gradeU.uGrain.value = gopro ? 0 : horror ? 0.075 : 0.035; }   // a darker, grainier frame in the storm
  };
  applyWeather(weatherKey);

  progress(0.85, 'Construiesc harta: relief, clădiri OSM, drumuri, Prahova, păduri…');
  await new Promise(r => setTimeout(r, 20));
  const world = new CollisionWorld();
  world.terrainFn = geoGround;
  world.streetZ = [GEO.meta.street.z0, GEO.meta.street.z1];
  // (V95) what the tyres roll on at (x, z): the home street's asphalt, its pavers to the east and its grass verge to the
  // west; out in the world a road's own surface (as mapped), or open ground - grass
  world.surfaceAt = (x, z, ref) => {
    if (z > world.streetZ[0] && z < world.streetZ[1] && x > W.WEST_FENCE - 0.4 && x < W.EAST_FENCE + 0.4) return Math.abs(x) < W.ROAD_HALF + 0.5 ? 'asphalt' : x > 0 ? 'paving' : 'grass';
    return roadSurfAt(x, z, ref) ?? 'grass';
  };
  const geoWorld = buildGeoWorld(scene, world, Q, renderer, gt, (label, ms) => console.log('[geo]', label, Math.round(ms), 'ms'));
  for (const m of geoWorld.far) farScene.add(m);
  FAR.uH0.value = GEO.meta.origin.h0;
  const built = buildWorld(scene, world, Q, { geo: true, street: world.streetZ, fronts: geoWorld.fronts, blocked: footprintIndex() });
  const snowRoofs = new SnowRoofs(scene);            // (V114: the snow on the roofs, with its depth and its cornices)
  const icicles = new Icicles(scene);                 // (V114: and the icicles under their eaves)
  const dogs = buildDogs(scene, world);

  // ---------- parked cars exactly as in the photos ----------
  progress(0.93, 'Parchez mașinile…');
  await new Promise(r => setTimeout(r, 20));
  const tCars = performance.now();
  const vehicles = [];
  const park = (model, paint, plate, x, z, h, opts) => {
    const car = buildCar(model, paint, plate);
    scene.add(car.group);
    const v = new Vehicle(car, world, x, z, h, opts);
    if (opts?.name) v.name = opts.name;   // the photographed make when the body is a stand-in
    v.setEngine(v.hyper || v.m.offroad ? null : specFor(v));   // (V95: its own engine and gearbox, by its data sheet)
    vehicles.push(v);
    return v;
  };
  park('bmw', paintMaterial(0x040405, { metallic: 0.0, rough: 0.25, dusty: 0.55 }), 'plateBMW', 2.32, -2.96, 0, { power: 1.25, vmax: 62 });
  // photos 17 and 23 (newer than 6-7): the Peugeot parked across the street by the maroon sheet fence,
  // and a silver hatchback with its door open where it used to stand
  // the user's Peugeot 508 at the gate (photos 6-7), tuned on request: 500 km/h (limiter), 0-100 in 2.0 s
  park('p508', paintMaterial(0x6a6f75, { metallic: 0.8, rough: 0.3, dusty: 0.1 }), 'plate508', 1.58, 13.7, Math.PI, { hyper: true, name: 'Peugeot 508 · 500 km/h' });
  park('aclass', paintMaterial(0xc4c7cb, { metallic: 0.85, rough: 0.28, dusty: 0.1 }), 'plateC', -1.9, 41.5, Math.PI, { name: 'Mercedes argintiu' });
  park('corsa', paintMaterial(0xa9adb1, { metallic: 0.85, rough: 0.35, dusty: 0.3 }), 'plateOpel', 1.55, -11.75, Math.PI, { power: 0.85, vmax: 48 });
  // photos 19-20 (newer than photo 1): the BMW 1 Series stands a few metres behind the Corsa, a silver sedan further on
  park('sedan', paintMaterial(0xbfc2c5, { metallic: 0.85, rough: 0.33 }), 'plateA', 1.75, -50, 0, {});
  park('hatch', paintMaterial(0xe9e9e7, { metallic: 0.15, rough: 0.28 }), 'plateB', -1.45, 58, 0, {});
  park('hatch', paintMaterial(0x6e1f1f, { metallic: 0.6, rough: 0.3 }), 'plateA', 1.72, 96, Math.PI, {});
  park('corsa', paintMaterial(0x2f4f7a, { metallic: 0.7, rough: 0.3 }), 'plateB', -1.35, -70, 0, {});
  // from the newer photos 17-19: Ford Focus + a dark hatch on the west side, BMW 1 Series facing north,
  // a dark-blue VW Golf IV by the brown board fence and a white Ford Kuga past the T junction
  // west side: parked half on the gravel shoulder, one behind the other (photos 18-20)
  park('focus', paintMaterial(0xe6e7e6, { metallic: 0.25, rough: 0.3, dusty: 0.2 }), 'plateFocus', -2.15, -31.9, Math.PI, { name: 'Ford Focus' });
  park('hatch', paintMaterial(0x34373c, { metallic: 0.6, rough: 0.3 }), 'plateC', -2.15, -37.2, Math.PI, {});
  park('sedan', paintMaterial(0xdadcdd, { metallic: 0.3, rough: 0.3 }), 'plateB', -2.1, -42.6, Math.PI, {});
  park('bmw1', paintMaterial(0x2a2d31, { metallic: 0.7, rough: 0.28, dusty: 0.15 }), 'plateBMW1', 1.72, -24.1, Math.PI, { power: 1.15, vmax: 58, name: 'BMW Seria 1' });
  park('hatch', paintMaterial(0x8e1c1f, { metallic: 0.5, rough: 0.3 }), 'plateA', 2.05, -109.5, Math.PI, {});   // red car by the STOP (photo 19)
  park('golf4', paintMaterial(0x16213d, { metallic: 0.55, rough: 0.3, dusty: 0.2 }), 'plateB', -1.6, 48.4, Math.PI, { name: 'VW Golf IV' });
  {
    const probe = new world.Box(0.9, -129.8, 1.05, 2.4, 0);
    if (!world.query(0.9, -129.8, 4, []).some(b => b.y1 > 0.45 && boxBox(probe, b))) park('kuga', paintMaterial(0xf1f1ef, { metallic: 0.3, rough: 0.3 }), 'plateA', 0.9, -129.8, 0, { name: 'Ford Kuga' });
  }
  // photo 33: the silver hatchback parked along the white wall of the sports ground on Strada Nicolae Grigorescu
  const grLm = geoWorld.landmarks?.find(l => l.type === 'grigorescu');
  if (grLm && grLm.car) park('hatch', paintMaterial(0xb9bcc0, { metallic: 0.85, rough: 0.32, dusty: 0.25 }), 'plateB', grLm.car.x, grLm.car.z, grLm.car.h, {});
  // photos 43-44 (Strada Măgurii): the two cars by the east kerb and the silver SUV on the gravel yard
  const magLm = geoWorld.landmarks?.find(l => l.type === 'magurii');
  if (magLm) {
    for (const c of magLm.cars || []) park(c.model, paintMaterial(c.paint, { metallic: 0.6, rough: 0.35, dusty: 0.2 }), 'plateA', c.x, c.z, c.h, {});
    if (magLm.suv) park('suv', paintMaterial(0xb7babd, { metallic: 0.85, rough: 0.3, dusty: 0.3 }), 'plateC', magLm.suv.x, magLm.suv.z, magLm.suv.h, {});
  }
  // the cars round the station square and along the side street (photos 49-50)
  const garaLm = geoWorld.landmarks?.find(l => l.type === 'gara');
  if (garaLm) for (const [k, c] of (garaLm.cars || []).entries()) park(c.model, paintMaterial(c.paint, { metallic: 0.6, rough: 0.35, dusty: 0.2 }), ['plateA', 'plateB', 'plateC'][k % 3], c.x, c.z, c.h, {});
  // the cars along Strada Gării by the water tower and in its yard (photos 51-53)
  const castelLm = geoWorld.landmarks?.find(l => l.type === 'castel');
  if (castelLm) for (const [k, c] of (castelLm.cars || []).entries()) park(c.model, paintMaterial(c.paint, { metallic: 0.55, rough: 0.38, dusty: 0.25 }), ['plateA', 'plateB', 'plateC'][k % 3], c.x, c.z, c.h, {});
  // the car parked by the monument's junction (photo 54)
  const monLm = geoWorld.landmarks?.find(l => l.type === 'monument');
  if (monLm) for (const c of monLm.cars || []) park(c.model, paintMaterial(c.paint, { metallic: 0.5, rough: 0.35, dusty: 0.2 }), 'plateB', c.x, c.z, c.h, {});
  // the user's grey-green SUV parked by the flag on the hill (photo 60)
  const drLm = geoWorld.landmarks?.find(l => l.type === 'drapel');
  // the grey Opel Astra parked at the foot of the bridge's abutment on Strada Gării (photo 62)
  const vdLm = geoWorld.landmarks?.find(l => l.type === 'vad');
  if (vdLm) for (const c of vdLm.cars || []) park(c.model, paintMaterial(c.paint, { metallic: 0.6, rough: 0.35, dusty: 0.3 }), 'plateC', c.x, c.z, c.h, {});
  // the dark blue saloon on the restaurant's lot by DN1 (photo 66)
  const ppLm = geoWorld.landmarks?.find(l => l.type === 'popas');
  if (ppLm) for (const c of ppLm.cars || []) park(c.model, paintMaterial(c.paint, { metallic: 0.65, rough: 0.3, dusty: 0.2 }), 'plateB', c.x, c.z, c.h, {});
  // photo 85: the red Fiat Doblò Cargo on the oil wells' pad (doblo.js)
  const soLm = geoWorld.landmarks?.find(l => l.type === 'sonda');
  if (soLm) for (const c of soLm.cars || []) park(c.model, paintMaterial(c.paint, { metallic: 0.2, rough: 0.33, dusty: c.dusty ?? 0.35 }), 'plateB', c.x, c.z, c.h, c.model === 'doblo' ? { ...DOBLO_OPTS } : {});
  // the campfire by the red Doblò (campfire.js): E lights it and puts it out (its light is in the scene from the start,
  // dark: the shaders are compiled with it once)
  const campfire = soLm?.fire ? new Campfire(scene, world, soLm.fire, (x, z) => geoGround(x, z), { shadows: qKey === 'ultra' ? 2 : qKey === 'high' ? 3 : 0 }) : null;
  let firePops = 0;
  // (V117) the shepherds' shed on the hill of the cross (geo/magazie.js): its lantern and its stove's fire (their light a
  // term of the shed's own shaders: set here every frame), the guns on its wall - looked at from inside, their name;
  // E, their real data
  const shedLm = geoWorld.landmarks?.find(l => l.type === 'magazie') ?? null;
  const _gunF = new THREE.Vector3();
  const shedGun = () => {
    if (!shedLm || !shedLm.inside(player.pos.x, player.pos.z)) return null;
    camera.getWorldDirection(_gunF);
    const C = camera.position, F = _gunF;
    let best = null, bd = 0.11;
    for (const g of shedLm.arms) {
      // (the view's ray against the gun's axis: the closest approach, within reach)
      const dx = g.dir[0], dz = g.dir[1], wx = C.x - g.x, wy = C.y - g.y, wz = C.z - g.z;
      const b = F.x * dx + F.z * dz, d = F.x * wx + F.y * wy + F.z * wz, e = dx * wx + dz * wz, den = 1 - b * b;
      if (den < 1e-4) continue;
      const s = Math.max(-g.half, Math.min(g.half, (e - b * d) / den));
      const qx = g.x + dx * s, qz = g.z + dz * s, tr = Math.max(0, F.x * (qx - C.x) + F.y * (g.y - C.y) + F.z * (qz - C.z));
      if (tr > 3.2) continue;
      const dist = Math.hypot(C.x + F.x * tr - qx, C.y + F.y * tr - g.y, C.z + F.z * tr - qz);
      if (dist < bd) { bd = dist; best = g; }
    }
    return best;
  };
  // the cars along Str. Uzinei, in the works' parking area and the lot behind the fence, the red Kangoo (photos 78-83)
  const uzCarLm = geoWorld.landmarks?.find(l => l.type === 'uzinei');
  if (uzCarLm) for (const [k, c] of (uzCarLm.cars || []).entries()) park(c.model, paintMaterial(c.paint, { metallic: c.model === 'van' || c.model === 'kangoo' ? 0.2 : 0.6, rough: 0.33, dusty: 0.2 }), ['plateA', 'plateB', 'plateC'][k % 3], c.x, c.z, c.h, {});
  const hillEgg = geoWorld.landmarks?.find(l => l.type === 'hillwood')?.egg ?? null;
  // (V120) the commune's transformer station in the wood on the hill of the cross (geo/releu.js): the control you look
  // at within reach - the main breaker, a phase's fuses, the public lighting's switch; E works it (power.js POWER)
  const relayLm = geoWorld.landmarks?.find(l => l.type === 'releu') ?? null;
  const _rlF = new THREE.Vector3(), _rlP = new THREE.Vector3();
  const relayNear = () => relayLm && !player.noclip && Math.hypot(player.pos.x - relayLm.box.x, player.pos.z - relayLm.box.z) < 2.6;
  const relayControl = () => {
    if (!relayNear()) return null;
    camera.getWorldDirection(_rlF);
    const C = camera.position;
    let best = null, bd = Infinity;
    for (const c of relayLm.controls) for (let k = 0; k <= 8; k++) {
      _rlP.lerpVectors(c.a, c.b, k / 8);
      const t = _rlF.dot(_rlP.clone().sub(C));
      if (t < 0.15 || t > 2.3) continue;
      const d = Math.hypot(C.x + _rlF.x * t - _rlP.x, C.y + _rlF.y * t - _rlP.y, C.z + _rlF.z * t - _rlP.z);
      if (d < c.r && d < bd) { bd = d; best = c; }
    }
    return best;
  };
  const RELAY_TXT = {
    IG: (on) => on ? 'E — oprește întreruptorul general (toată comuna Poiana Câmpina)' : 'E — pornește întreruptorul general',
    IP: (on) => on ? 'E — oprește iluminatul public al comunei' : 'E — pornește iluminatul public',
    ph: (k, on) => on ? 'E — scoate siguranțele fazei ' + k + ' (o treime din case)' : 'E — pune la loc siguranțele fazei ' + k,
  };
  const applyPower = () => {
    const s = relayLm.state;
    POWER.uPower.value.set(s.L1 ? 1 : 0, s.L2 ? 1 : 0, s.L3 ? 1 : 0, s.IG ? 1 : 0);
    POWER.ip = s.IP ? 1 : 0;
  };
  const relayUse = (c) => {
    const k = c.key, on = !relayLm.state[k], load = relayLm.state.IG;
    relayLm.set(k, on); applyPower();
    audio.relay(k === 'IG' ? 'breaker' : k === 'IP' ? 'ip' : 'fuse', on, load);
    const lit = M.lampGlass.emissiveIntensity > 0.4;
    if (k === 'IG') hud.toast(on ? 'Întreruptorul general pornit: comuna Poiana Câmpina are din nou curent' : 'Întreruptorul general oprit: toată comuna Poiana Câmpina a rămas fără curent - casele' + (lit ? ', felinarele' : '') + ' și tot ce e pe rețeaua postului', 6);
    else if (k === 'IP') hud.toast(on ? 'Iluminatul public pornit' + (relayLm.state.IG ? '' : ' (dar întreruptorul general e oprit)') : 'Iluminatul public oprit: felinarele comunei se sting' + (lit ? '' : ' (acum e zi: se vede la noapte)'), 5);
    else hud.toast((on ? 'Siguranțele fazei ' + k + ' puse la loc: casele de pe ' + k + ' au din nou curent' : 'Siguranțele fazei ' + k + ' scoase: casele racordate pe ' + k + ' (cam o treime, pe fiecare stradă) rămân fără curent')
      + (load ? '. În realitate siguranțele MPR nu se manevrează în sarcină - întâi se oprește întreruptorul general' : ''), 7);
  };
  let hillEggFound = false;
  if (drLm) for (const c of drLm.cars || []) park(c.model, paintMaterial(c.paint, { metallic: 0.7, rough: 0.3, dusty: 0.2 }), 'plateC', c.x, c.z, c.h, {});

  // more parked cars on the real streets around (right-hand side, never inside fences/buildings)
  {
    const rr = rng(77);
    const models = ['corsa', 'sedan', 'hatch', 'suv', 'p508', 'hatch', 'sedan'];
    const paints = [0xbfc2c5, 0x1d2024, 0xe9e9e7, 0x6e1f1f, 0x2f4f7a, 0x8a8f94, 0x3b4b3a, 0xd9d4c8];
    const plates = ['plateA', 'plateB', 'plateC'];
    const cand = GEO.roads.filter(r => ['residential', 'living_street', 'tertiary', 'unclassified'].includes(r.c) && r.s === 'asphalt' && !r.br && !r.hand && !r.own);
    // none within 60 m of a photo's camera (the photos show their own cars)
    const camPts = PHOTO_VIEWS.map(v => [v.x, v.z]);
    for (const l of geoWorld.landmarks || []) for (const val of Object.values(l)) for (const v of (Array.isArray(val) ? val : [val])) if (v && Array.isArray(v.from)) camPts.push(v.from);
    const nearView = (x, z) => camPts.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 60);
    let placed = 0;
    for (let tries = 0; tries < 2400 && placed < 56 && cand.length; tries++) {
      const r = cand[Math.floor(rr() * cand.length)];
      const k = Math.floor(rr() * (r.p.length / 2 - 1));
      const ax = r.p[2 * k], az = r.p[2 * k + 1], bx = r.p[2 * k + 2], bz = r.p[2 * k + 3];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 9) continue;
      const t = 0.2 + rr() * 0.6, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const d0 = Math.hypot(x, z);
      if ((placed < 24 ? d0 > 650 : d0 > GEO.worldExt - 300) || (Math.abs(x) < 8 && z > world.streetZ[0] - 10 && z < world.streetZ[1] + 10)) continue;
      const dx = (bx - ax) / L, dz = (bz - az) / L, off = r.w / 2 - 1.0;
      const px = x + dz * off, pz = z - dx * off, h = Math.atan2(-dx, -dz);
      if (bridgeHeight(px, pz) !== null || nearView(px, pz)) continue;   // not on or under a bridge, not in a photo
      const probe = new world.Box(px, pz, 1.05, 2.4, h), gy = world.groundHeight(px, pz);
      const hits = world.query(px, pz, 4, []).filter(b => b.y1 > gy + 0.45 && b.y0 < gy + 2.2 && boxBox(probe, b));
      // (V95) a place another parked car already has: left empty (the cars' boxes stood at the home street's height, so
      // on the hills this test did not see them: 4 pairs stood one in another). Its draws are still taken: every other
      // car stays where it was
      if (hits.length && hits.every(b => b.vehicle)) { rr(); rr(); rr(); placed++; continue; }
      if (hits.length) continue;
      const v = park(models[placed % models.length], paintMaterial(paints[Math.floor(rr() * paints.length)], { metallic: rr() * 0.8, rough: 0.3, dusty: rr() * 0.4 }), plates[placed % 3], px, pz, h, {});
      v.update(0.016, null);
      placed++;
    }
  }
  for (const v of vehicles) v.update(0.016, null);
  console.log('[geo]', 'mașini ' + vehicles.length, Math.round(performance.now() - tCars), 'ms');
  // the neighbour walking home with a yellow bag (photo 7)
  const walkers = [new Walker(scene, world, { x: -0.4, z0: 40, z1: 104 })];

  // ---------- player / input / audio / HUD ----------
  const player = new Player(camera, world);
  const input = new Input(canvas);
  const audio = new Audio();
  const hud = new HUD(world, built.houses, { geo: GEO, ortho: gt.ortho.image, orthoW: gt.orthoW?.image });
  const post = createComposer(renderer, scene, camera, Q, farScene);
  perf.inner = () => post.composer.renderTarget1;            // (V108: the frame meter shows the size the scene is drawn at)
  // (V108) the GoPro's full resolution asks ~1.5 GB of the graphics card for its buffers: if the card gives up while it
  // is on (the WebGL context lost), the page starts again and, for this tab, the GoPro steps down its own ladder - 4K
  // UHD, then 2.7K - rather than leave the screen black. (Once at 2.7K, or with no session storage: as before.)
  let goproLite = 0;
  try { goproLite = Math.min(2, +sessionStorage.getItem('strada.goproLite') || 0); } catch (_) {}
  post.goproLevel = goproLite;
  canvas.addEventListener('webglcontextlost', () => {
    if (!gopro || goproLite >= 2) return;
    try { sessionStorage.setItem('strada.goproLite', String(goproLite + 1)); location.reload(); } catch (_) {}
  });
  const mirrors = Q.ssr ? new Mirrors(renderer, scene, farScene) : null;   // (the mirrors' images: Medium and up)
  if (mirrors) mirrors.off = store.get('mirrors', 'real') !== 'real';
  const driver = new Driver();
  for (const v of vehicles) if (v.car.cabin?.pkg) prepareHands(v.car.cabin.pkg.tube);       // (the hands and arms, made while you walk: hand.js)
  prepareArms();
  const taaMover = { obj: null, min: new THREE.Vector3(), max: new THREE.Vector3() };
  vision = post.vision;
  gradeU = post.grade.uniforms;
  // night: the moon's shaft on the hill of the cross, the torch, the storm's lightning and the bear of the hill
  const crossAt = geoWorld.landmarks?.find(l => l.type === 'cross');
  if (crossAt) moonBeam = new MoonBeam(scene, crossAt, TEX.noise);
  // the Glock 18 on the cross's slab (weapon.js): E takes it
  const glock = crossAt ? new Glock(scene, world, audio, crossAt) : null;
  // (V119) the shed's long guns in your hands (longgun.js): taken off its rack, the Glock's effects and targets shared
  const longGuns = new LongGuns(scene, world, audio, glock);
  // (V121) the cigar (cigar.js, Tab): lit with a lighter, smoked, burning down in real time; its smoke on the air - the
  // wind at your head (the trees', B, brought down to ~1.7 m: x0.6 by the log profile over grass, less in shelter)
  const cigar = new Cigar(scene, audio);
  const cigWind = new THREE.Vector2(), cigTorchDir = new THREE.Vector3();
  const cigEnv = { ground: (x, z) => world.groundHeight(x, z), light: { sunDir: new THREE.Vector3(), sunCol: new THREE.Vector3(), amb: new THREE.Vector3(), night: 0, torch: 0, torchPos: null, torchDir: cigTorchDir } };
  const cigEl = document.createElement('div');
  cigEl.style.cssText = 'position:fixed;right:18px;bottom:38px;z-index:5;font:600 13px/1.2 ui-monospace,Menlo,Consolas,monospace;color:#eee;text-shadow:0 0 3px #000;pointer-events:none;display:none';
  document.body.appendChild(cigEl);
  if (shedLm) longGuns.setRack(shedLm);
  // (their rounds left: bottom right, not with the body camera - it has none)
  const ammoEl = document.createElement('div');
  ammoEl.style.cssText = 'position:fixed;right:18px;bottom:16px;z-index:5;font:600 14px/1.2 ui-monospace,Menlo,Consolas,monospace;color:#eee;text-shadow:0 0 3px #000;pointer-events:none;display:none';
  document.body.appendChild(ammoEl);
  // the range on the meadow by it (range.js, V89): pop-up targets and steel plates; what a round does there, to the HUD
  const range = crossAt ? new Range(scene, world, audio, crossAt) : null;
  if (glock && range) { glock.targets = range; range.onEvent = (e) => glock.onRange(e); }
  // no GPS signal on the hill of the cross: the hill (its meadows and wood, geo/drapel.js) and the whole lane over it
  // (urcus.js: the walkers' clip, the Maybach), wherever it is more than 150 m from a house (the last houses of Strada
  // Măgurii stand ~280 m below the cross); a 10 m raster. Driving in, the navigation - the car's, your phone's, the
  // minimap - loses it after ~1 s; driving out, it finds it again after ~3 s
  const noSignalZone = (() => {
    const H = HILL_BOX, R = 60, NEAR = 150, S = 10, pts = [];
    for (let s = 0, n = laneLength(); s <= n; s += 5) { const p = laneAt(s); pts.push([p.x, p.z]); }
    let x0 = H.x0, x1 = H.x1, z0 = H.z0, z1 = H.z1;
    for (const [x, z] of pts) { x0 = Math.min(x0, x - R); x1 = Math.max(x1, x + R); z0 = Math.min(z0, z - R); z1 = Math.max(z1, z + R); }
    const nx = Math.ceil((x1 - x0) / S) + 1, nz = Math.ceil((z1 - z0) / S) + 1, M = new Uint8Array(nx * nz);
    const stamp = (x, z, r, v) => {
      for (let j = Math.max(0, Math.floor((z - r - z0) / S)); j <= Math.min(nz - 1, Math.ceil((z + r - z0) / S)); j++)
        for (let i = Math.max(0, Math.floor((x - r - x0) / S)); i <= Math.min(nx - 1, Math.ceil((x + r - x0) / S)); i++)
          if (Math.hypot(x0 + i * S - x, z0 + j * S - z) < r) M[j * nx + i] = v;
    };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * S, z = z0 + j * S; if (x >= H.x0 && x <= H.x1 && z >= H.z0 && z <= H.z1) M[j * nx + i] = 1; }
    for (const [x, z] of pts) stamp(x, z, R, 1);
    for (const b of GEO.buildings) {
      let bx = 0, bz = 0; for (let i = 0; i < b.p.length; i += 2) { bx += b.p[i]; bz += b.p[i + 1]; }
      bx /= b.p.length / 2; bz /= b.p.length / 2;
      if (bx > x0 - NEAR && bx < x1 + NEAR && bz > z0 - NEAR && bz < z1 + NEAR) stamp(bx, bz, NEAR, 0);
    }
    // (only the ground joined to the cross: no stray corner of the hill's box beyond the houses)
    if (crossAt) {
      const q = [Math.round((crossAt.z - z0) / S) * nx + Math.round((crossAt.x - x0) / S)];
      for (let k = 0; k < q.length; k++) {
        const c = q[k]; if (M[c] !== 1) continue; M[c] = 2;
        const i = c % nx; if (i > 0) q.push(c - 1); if (i < nx - 1) q.push(c + 1); if (c >= nx) q.push(c - nx); if (c < nx * (nz - 1)) q.push(c + nx);
      }
    }
    return (x, z) => { const i = Math.round((x - x0) / S), j = Math.round((z - z0) / S); return i >= 0 && j >= 0 && i < nx && j < nz && M[j * nx + i] === 2; };
  })();
  let noSignal = false, signalT = 0;
  // the ATV of the hill of the cross (atv.js): on open, nearly level ground a few metres from the cross's slab, its
  // nose away from it; built for the snow (knobby tyres, 4x4), the blizzard's ride
  let atv = null;
  if (crossAt) {
    const q = [];
    let best = null;
    for (let k = 0; k < 64 && !best; k++) {
      const r = 8 + (k >> 4) * 3, a = (k % 16) / 16 * Math.PI * 2 + (k >> 4) * 0.2;
      const x = crossAt.x + Math.cos(a) * r, z = crossAt.z + Math.sin(a) * r, y = world.groundHeight(x, z);
      const slope = Math.max(...[[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].map(([dx, dz]) => Math.abs(world.groundHeight(x + dx, z + dz) - y) / 1.4));
      if (slope > 0.18) continue;
      if (world.query(x, z, 3, q).some(b => b.y1 > y + 0.3 && b.y0 < y + 2 && Math.hypot(b.x - x, b.z - z) < 2.3 + Math.max(b.hw, b.hd))) continue;
      best = { x, z, a };
    }
    if (best) {
      const car = buildATV(0xa3201a);
      scene.add(car.group);
      atv = new Vehicle(car, world, best.x, best.z, Math.atan2(-Math.cos(best.a), -Math.sin(best.a)), { power: 1.25, vmax: 22 });
      atv.name = car.model.name;
      vehicles.push(atv);
      atv.update(0.016, null);
    }
  }
  // the black Mercedes-Maybach GLS 600 (maybach.js), past the scene of the clip IMG_0725 on the lane over the hill of the
  // cross: where the walkers' climb ends (they stop at s 907-918 m at the top of the rise), a little way down the other
  // side towards the cross, parked at the right-hand edge of the asphalt (the verge drops away steeply to the meadow
  // there; the narrow lane leaves 2.5 m to pass), facing on down towards the cross. The spot: level across (the lane's
  // own grade is fine), the fewest trunks near; then kept clear of the wood's trees, bushes and deadwood
  let maybach = null;
  {
    const q = [];
    let best = null;
    for (let s = 890; s >= 852; s -= 1.5) for (const o of [-1.2, -1.35, -1.5]) {
      const p = laneAt(s, o), h = Math.atan2(p.hx, p.hz), c = Math.cos(h), sn = Math.sin(h);
      // the ground under the four wheels: left and right, behind and ahead
      const [lb, rb, la, ra] = [[-0.86, -1.6], [0.86, -1.6], [-0.86, 1.6], [0.86, 1.6]].map(([a, b]) => world.groundHeight(p.x + c * a - sn * b, p.z - sn * a - c * b));
      const roll = Math.abs(lb + la - rb - ra) / 2 / 1.72, pitch = Math.abs(lb + rb - la - ra) / 2 / 3.2, twist = Math.abs(lb - rb - la + ra);
      if (roll > 0.06 || pitch > 0.16 || twist > 0.12) continue;
      const gy = world.groundHeight(p.x, p.z), probe = new world.Box(p.x, p.z, 1.15, 2.75, h);
      const hits = world.query(p.x, p.z, 5, q).filter(b => b.y1 > gy + 0.3 && b.y0 < gy + 2.2 && !b.vehicle && boxBox(probe, b));
      if (hits.some(b => b.tag !== 'tree')) continue;                          // (walls, fences, poles, rocks: never)
      const score = roll * 3 + pitch + twist + hits.length * 0.15 + Math.abs(s - 876) * 0.004;
      if (!best || score < best.score) best = { x: p.x, z: p.z, h, s, o, score };
    }
    if (best) {
      keepClear(best.x, best.z, 3.6);
      const car = buildMaybach();
      scene.add(car.group);
      maybach = new Vehicle(car, world, best.x, best.z, best.h, { tune: MAYBACH_TUNE, susp: { f: 1.1, zeta: 0.32, droop: 0.1, bump: 0.08 } });   // (its air springs: soft)
      maybach.name = 'Mercedes-Maybach GLS 600'; maybach._spot = { s: best.s, o: best.o };
      vehicles.push(maybach);
      maybach.update(0.016, null);
    }
  }
  // (V126) Postul 7: an old civil-defence post under the meadow a few metres from the Maybach (bunker.js) - its hatch on
  // the flattest ground round the car clear of the lane, the trees and anything standing (the hill is steep: ~1 in 3
  // over most of it), its concrete collar level with the highest ground round it (on a slope it stands out on the low
  // side, as such exits do); the post itself away from the car, deep enough for ~0.6 m of earth over its slab everywhere
  let bunker = null;
  if (maybach) {
    const q = [], mx = maybach.x, mz = maybach.z, s0 = maybach._spot?.s ?? 876;
    const lane = []; for (let s = s0 - 60; s <= s0 + 60; s += 2) { const p = laneAt(s, 0); lane.push([p.x, p.z]); }
    const laneD = (x, z) => Math.min(...lane.map(([a, b]) => Math.hypot(x - a, z - b)));
    let best = null;
    for (let r = 6; r <= 22; r += 1) for (let k = 0; k < 64; k++) {
      const a = k / 64 * Math.PI * 2, x = mx + Math.cos(a) * r, z = mz + Math.sin(a) * r, gy = world.groundHeight(x, z);
      const sl = Math.max(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => Math.abs(world.groundHeight(x + dx, z + dz) - gy)));
      if (sl > 0.2) continue;
      const ld = laneD(x, z);
      if (ld < 4.5) continue;
      if (world.query(x, z, 3, q).some(b => b.y1 > gy + 0.1 && b.y0 < gy + 2.5 && Math.hypot(b.x - x, b.z - z) < 3 + b.r)) continue;
      const score = sl * 8 + Math.abs(r - 10) * 0.05 + Math.abs(ld - 7) * 0.05;
      if (!best || score < best.score) best = { x, z, score };
    }
    if (best) {
      const rot = Math.atan2(best.x - mx, best.z - mz);                  // (its +z away from the car and the lane)
      const c = Math.cos(rot), sn = Math.sin(rot), at = (lx, lz) => world.groundHeight(best.x + c * lx + sn * lz, best.z - sn * lx + c * lz);
      let top = -Infinity, low = Infinity;
      for (const lx of [-0.7, 0, 0.7]) for (const lz of [-0.7, 0, 0.7]) { const g = at(lx, lz); top = Math.max(top, g); low = Math.min(low, g); }
      // (V128) over the whole of it - the airlock and the operations room (bunker.js FOOT) - ~0.6 m of earth over its
      // 0.3 m slab
      let minG = top;
      for (let lz = FOOT.z0; lz <= FOOT.z1; lz += 0.75) for (let lx = FOOT.x0; lx <= FOOT.x1; lx += 0.75) minG = Math.min(minG, at(lx, lz));
      const depth = Math.max(FOOT.h + 1.2, top - minG + FOOT.h + 0.9);
      keepClear(best.x, best.z, 3.2); addHillClear(best.x, best.z, 1.2);
      bunker = new Bunker(scene, world, audio, { x: best.x, z: best.z, y: top, base: top - low, rot, depth });
      world.unders.push((x, z, ref) => bunker.groundAt(x, z, ref));
    }
  }
  // (V129) the loudspeaker on the pole by the road through the wood, at the user's pin: its button plays their sound
  const megafon = new Megafon(scene, audio, 'assets/audio/megafon.mp3');
  megafon.onError = (m) => hud.toast(m, 5);
  // (V130) the portal on the hill (45°07'16.1"N 25°41'55.7"E) and the world beyond it: the same map, 1:1, in a dark
  // fantasy style (darkworld/). One scene drawn once: which world a pixel shows is decided per pixel by whether the eye
  // looks at it through the opening (state.js). Its arch and opening (portal.js), the look (post.js's dark pass, the
  // sky's), the embers and ash in that world's air (embers.js), its sound (darkaudio.js), the short loading as you
  // step through (loading.js)
  const portal = new Portal(scene);
  portal.register(world);                              // (its pillars and walls solid, its terrace, dais and stair walked on)
  const embers = new Embers(scene, Q.label);
  // (V131) that world's own people and beasts, there only (darkworld/state.js dwOnly): knights marching on the map's
  // roads and two on guard at the portal, dragons over the land (a low pass now and then, its roar and its fire),
  // wraiths drifting in the woods
  const groundAt = (x, z) => world.groundHeight(x, z);
  const knights = new Knights(scene, { audio, groundAt, quality: Q.label });
  const dragons = new Dragons(scene, { audio, groundAt, quality: Q.label });
  const wraiths = new Wraiths(scene, { groundAt, quality: Q.label });
  // (V133) the hand-built street round the house restyled too (its materials are the shared ones, materials.js): the
  // asphalt cobbled, the pavers flagged, the curbs stone, the plaster half-timbered or stone, the roofs slate
  dwRestyle(M.asphalt, 'cobble'); dwRestyle(M.pavers, 'flag'); dwRestyle(M.curb, 'stone');
  dwRestyle(M.stuccoWhite, 'timber'); dwRestyle(M.stuccoGray, 'stone'); dwRestyle(M.roofPhoto, 'slate');
  for (const k of ['stuccoGrayLight', 'stuccoTan', 'facadeVeranda', 'facadePorch']) dwRestyle(M[k], 'timber');
  for (const k of ['roofMetalRed', 'roofMetalGray', 'roofMetalBrown']) dwRestyle(M[k], 'slate');
  nwOnly(M.marking);                                   // (the street's painted lines)
  // (V133) and its houses changed: turrets on the larger ones, torches on the corners (restyle.js: their skins)
  const medieval = new Medieval(scene, { groundAt, quality: Q.label });
  // (V134) and its castles: a great one on the hill of the cross (clear of the cross, the shed, the relay, the post and
  // the Maybach), others on the land's heights; solid there only
  const castles = new Castles(scene, {
    groundAt, world, audio, quality: Q.label, cross: crossAt ? { x: crossAt.x, z: crossAt.z } : null,
    portal: { x: DW.uniforms.uDPortalC.value.x, z: DW.uniforms.uDPortalC.value.z },
    keepOut: [crossAt && { x: crossAt.x, z: crossAt.z, r: 16 }, shedLm && { x: shedLm.x, z: shedLm.z, r: 22 }, relayLm && { x: relayLm.x, z: relayLm.z, r: 26 },
      bunker && { x: bunker.x, z: bunker.z, r: 16 }, maybach && { x: maybach.x, z: maybach.z, r: 10 }].filter(Boolean),
  });
  // (V134) and one goes into them: their floors, stairs, walks and roofs walked on (collision.js: the ground under one
  // who is up there or in there), their guards at the gates and in the great hall (knights.js), the knights lit as the
  // keep's stone is indoors - by its fires (castlelight.js)
  world.unders.push((x, z, ref) => castles.floorAt(x, z, ref));
  knights.setGuards(castles.guards);
  wraiths.avoid = (x, z) => castles.inside(x, z);
  TREE_CLEAR.test = (x, z) => DW.world === 1 && castles.inside(x, z);     // (the trees inside their walls: not there beyond)
  castleLit(knights._body); castleLit(knights._clothMat);
  const darkAudio = new DarkAudio(audio);
  const dreamAudio = new DreamAudio(audio);           // (V135: the dream world's sound - dreamaudio.js)
  const portalLoading = new PortalLoading();
  portal.onOpen = () => { if (audio.ctx) { darkAudio.attach(); darkAudio.opening(); } };
  // its place in the menu's views: 24 m in front of the opening, looking at it (portal.js sets the opening's frame)
  if (!PHOTO_VIEWS.some(v => v.portal)) {
    const C = DW.uniforms.uDPortalC.value, n = DW.uniforms.uDPortalN.value, L = Math.hypot(n.x, n.z) || 1;
    PHOTO_VIEWS.push({ portal: true, x: C.x + n.x / L * 24, z: C.z + n.z / L * 24, yaw: Math.atan2(n.x / L, n.z / L), pitch: 0.05, label: 'Portal — portalul spre lumea de dincolo' });
  }
  let darkFlashT = 6 + Math.random() * 10, darkFlash = 0, portalHint = false;
  const portalQueue = [];                              // (a step back through it while the loading card is up waits its turn)
  const _pf = new THREE.Frustum(), _pm = new THREE.Matrix4(), _psph = new THREE.Sphere();
  // can the opening be seen: open, in the view's frustum, near enough to cover a few pixels (beyond ~1.5 km it is
  // smaller than two)
  const portalInView = (cam) => {
    const R = DW.uniforms.uDPortalR.value;
    if (R.x <= 0.05) return false;
    _psph.center.copy(DW.uniforms.uDPortalC.value); _psph.radius = Math.max(R.x, R.y) + 2;
    if (_psph.center.distanceTo(cam.position) > 1500) return false;
    cam.updateMatrixWorld();
    _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    return _pf.setFromProjectionMatrix(_pm).intersectsSphere(_psph);
  };
  // stepping through: the whoosh, the loading (the switch itself and the warm-up are its work), a word after
  const crossPortal = async (toDark) => {
    if (audio.ctx) { darkAudio.attach(); darkAudio.whoosh(toDark); }
    await portalLoading.run({ toDark, work: [
      async () => { setWorld(toDark ? 1 : 0); post.setDark(true); setModernShadows(!toDark); castles.setWorld(toDark ? 1 : 0); dreamPortal.setWorld(DW.world); dreamscape.setWorld(DW.world); dreamLife.setWorld(DW.world); portal.suppress = false; },
      async () => { if (audio.ctx) { darkAudio.attach(); darkAudio.setWorld(toDark ? 1 : 0); } },
      // (the embers' and the pass's shaders compiled now, not as a hitch on the first frame after the card)
      async () => { embers.update(0, camera, true); if (renderer.compileAsync) await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 1500))]); },
    ] });
    hud.toast(toDark ? 'Ai trecut în lumea de dincolo: aceeași hartă, altă lume. Te întorci prin același portal.' : 'Te-ai întors în lumea ta.', 6);
  };
  // (V135) the dream portal on the Prahova's bank at the end of Strada Gării (darkworld/dreamportal.js): the dream
  // world beyond it (the same map dreamed: the dream pass, its sky, its land's skin, its creatures and buildings)
  const dreamPortal = new DreamPortal(scene, { groundAt: (x, z) => world.groundHeight(x, z) });
  dreamPortal.register(world);
  // its buildings and air (dreamscape.js): crystal spires on the houses, floating islands, giant mushrooms, lanterns
  const dreamscape = new Dreamscape(scene, { groundAt, quality: Q.label });
  // and its creatures (dreamlife.js): sky whales, jellyfish of light, koi in the air, butterflies, spirit stags
  const dreamLife = new DreamLife(scene, { groundAt, land: dreamscape, quality: Q.label });
  dreamPortal.onOpen = () => { if (audio.ctx) { dreamAudio.attach(); dreamAudio.opening(); } };
  const dreamQueue = [];
  let dreamHint = false;
  if (!PHOTO_VIEWS.some(v => v.dream)) {
    const S = dreamPortal.site;
    PHOTO_VIEWS.push({ dream: true, x: S.x + S.n[0] * 24, z: S.z + S.n[1] * 24, yaw: Math.atan2(S.n[0], S.n[1]), pitch: 0.06, label: 'Portalul de vis — pe malul Prahovei, la capătul străzii' });
  }
  const _vsph = new THREE.Sphere();
  const dreamInView = (cam) => {
    const R = DW.uniforms.uVPortalR.value;
    if (R.x <= 0.05) return false;
    _vsph.center.copy(DW.uniforms.uVPortalC.value); _vsph.radius = R.x + 3;
    if (_vsph.center.distanceTo(cam.position) > 1500) return false;
    cam.updateMatrixWorld();
    _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    return _pf.setFromProjectionMatrix(_pm).intersectsSphere(_vsph);
  };
  // stepping through it: the loading in the dream's colours, the switch (today's things gone there as in the dark
  // world - their shadows and colliders with them; the dark gate asleep there), a word after
  const crossDream = async (toDream) => {
    if (audio.ctx) { dreamAudio.attach(); dreamAudio.whoosh(toDream); }
    await portalLoading.run({ toDark: toDream, theme: 'dream', work: [
      async () => { setWorld(toDream ? 2 : 0); post.setDream(true); post.setDark(false); setModernShadows(!toDream); castles.setWorld(0); dreamPortal.setWorld(DW.world); dreamscape.setWorld(DW.world); dreamLife.setWorld(DW.world); portal.suppress = toDream; },
      async () => { if (audio.ctx) { darkAudio.attach(); darkAudio.setWorld(0); dreamAudio.attach(); dreamAudio.setWorld(DW.world); } },
      async () => { if (renderer.compileAsync) await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 1500))]); },
    ] });
    hud.toast(toDream ? 'Ai intrat în Țara Viselor: aceeași vale, visată. Te trezești trecând înapoi prin același portal.' : 'Te-ai trezit: ești din nou acasă, pe malul Prahovei.', 6);
  };
  // multiplayer (alpha): the friend in this world (net.js: the room; remote.js: their figure, their car, their name)
  const mp = new Net(), others = new RemotePlayers(scene, vehicles);
  // (V94) the autotuner on the veranda's steps, and the tunes the cars were left with (tuner.js)
  const tuner = new Tuner({ scene, world, audio, store, vehicles, onClose: () => { if (started && !paused) { input.enabled = true; input.requestLock(); } if (tuner.wrote) hud.toast(tuner.wrote, 6); } });
  // (V128) the post's system, VEGHE (system.js): what it reaches - the commune's network (netsim.js: a game), its
  // cameras (cctv.js), its power (the transformer station's breakers), the weather station and the anti-hail launcher,
  // the cars round the hill; the assistant (Claude, on claude.ai) and the web (the Claude desktop app's browser)
  const carAlarms = [];
  const remoteHorn = (v, dur = 0.6) => {
    const ctx = audio.ctx; if (!ctx) return;
    const d = Math.hypot(v.x - camera.position.x, v.z - camera.position.z), k = Math.min(1, 12 / Math.max(d, 1)) * (bunker?.inside ? 0.25 : 1);
    const t0 = ctx.currentTime, g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.09 * k, t0 + 0.02); g.gain.setValueAtTime(0.09 * k, t0 + dur); g.gain.linearRampToValueAtTime(0, t0 + dur + 0.05);
    for (const f of [415, 500]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(lp); o.start(t0); o.stop(t0 + dur + 0.1); }
    lp.connect(g).connect(audio.master);
  };
  // (their pictures as sharp as the quality allows: 960 x 540 from High up, 1280 x 720 on Ultra)
  const CCTV_RES = { low: [480, 270], medium: [640, 360], high: [960, 540], ultra: [1280, 720] }[qKey] ?? [640, 360];
  const cctv = new CCTV(renderer, scene, farScene, { w: CCTV_RES[0], h: CCTV_RES[1] });
  // the cameras: the post's own (its rooms - they see the post's layer alone, by their own exposure -, the hatch from a
  // tree, the Maybach) and the commune's: one at each place the photos show, on a pole ~3.4 m up, looking a little down
  let camsMade = false;
  const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const makeCams = () => {
    if (camsMade || !bunker) return;
    camsMade = true;
    scene.traverse(o => { if (o.isLight) o.layers.enable(BK_LAYER); });   // (the same lights for the rooms' cameras: no new shader variants)
    for (const c of bunker.cams()) {
      const cam = cctv.add({ ...c, own: true, host: 'cam-' + slug(c.name.split('·').pop()), model: 'Dome 4MP (interior)', ir: false, layers: 1 << BK_LAYER, far: false, exposure: 1.1 });
      cam.pre = () => { cam._vis = bunker.rooms.visible; bunker.rooms.visible = true; };
      cam.post = () => { bunker.rooms.visible = cam._vis; };
    }
    const a = bunker.toW(2.5, 0, -5.5);
    cctv.add({ name: 'Trapa postului', ip: '10.7.0.24', host: 'cam-trapa', own: true, model: 'Bullet 4MP IR', x: a.x, z: a.z, y: bunker.gy + 3.2, yaw: Math.atan2(-(bunker.x - a.x), -(bunker.z - a.z)), pitch: -0.45, fov: 55 });
    const mv = PHOTO_VIEWS.find(p => p.maybach);
    if (mv) cctv.add({ name: 'Maybach-ul de pe deal', ip: '10.7.0.25', host: 'cam-maybach', own: true, model: 'Dome PTZ 25× IR', ptz: true, x: mv.x, z: mv.z, y: world.groundHeight(mv.x, mv.z) + 3.0, yaw: mv.yaw, pitch: (mv.pitch ?? 0) - 0.12, fov: 58 });
    const groups = ['cross', 'up', 'br', 'gr', 'co', 'etu', 'pit', 'mag', 'gara', 'castel', 'mon', 'tc', 'hala', 'triaj', 'drapel', 'vad', 'breaza', 'pastravaria', 'popas'];
    const seen = new Set(), pick = [];
    for (const v of PHOTO_VIEWS) {
      if (v.clip || v.maybach) continue;
      const g = groups.find(k => v[k]), n = +(/Poza (\d+)/.exec(v.label)?.[1] ?? 0);
      if (g ? seen.has(g) : ![1, 7, 17, 19, 23].includes(n)) continue;
      if (g) seen.add(g);
      pick.push(v);
    }
    pick.slice(0, 24).forEach((v, k) => {
      let name = (v.label.split(' — ')[1] ?? v.label).trim(); name = name[0].toUpperCase() + name.slice(1); if (name.length > 34) name = name.slice(0, 33) + '…';
      const ptz = k % 3 === 1;
      cctv.add({ name, ip: `10.7.30.${11 + k}`, host: 'cam-' + slug(name).slice(0, 18), model: ptz ? 'Dome PTZ 25× IR' : k % 2 ? 'Bullet 8MP IR' : 'Bullet 4MP IR', ptz,
        x: v.x, z: v.z, y: world.groundHeight(v.x, v.z) + 3.4, yaw: v.yaw, pitch: (v.pitch ?? 0) - 0.08, fov: Math.min(70, Math.max(45, v.fov ?? 60)) });
    });
  };
  const p2d = (n) => String(n).padStart(2, '0');
  let mapBase = null;
  const veghe = new System({ audio, store, cctv, onClose: () => { if (started && !paused) { input.enabled = true; input.requestLock(); } },
    hooks: {
      hour: () => hour, date: () => { const d = sunTime(hour, winter); return `${p2d(d.getUTCDate())}.${p2d(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`; },
      weather: () => weatherKey, weatherLabel: () => WEATHER[weatherKey]?.label ?? weatherKey, storm: () => weatherKey === 'furtuna',
      setWeather: (k) => setWeather(k), notify: (m) => hud.toast(m, 5),
      strike: () => { const a = crossLm ? { x: crossLm.x + 25, z: crossLm.z } : bunker ? { x: bunker.x + 30, z: bunker.z } : null; if (a) thunder.spawn({ camera }, a); },
      power: () => relayLm ? { ...relayLm.state } : { IG: true, IP: true, L1: true, L2: true, L3: true },
      setPower: (k, on) => { if (!relayLm || !!relayLm.state[k] === !!on) return; relayLm.set(k, on); applyPower(); hud.toast(k === 'IG' ? (on ? 'Comuna are din nou curent' : 'Toată comuna Poiana Câmpina a rămas fără curent') : k === 'IP' ? (on ? 'Felinarele comunei se aprind' : 'Felinarele comunei se sting') : `Faza ${k}: ${on ? 'din nou curent' : 'fără curent (o treime din case)'}`, 5); },
      feed: () => bunker ? { source: bunker.source, ups: bunker.ups, fuel: bunker.fuel, mains: bunker.mains } : { source: 'retea', ups: 100, fuel: 100, mains: true },
      cars: () => { const c = bunker ?? camera.position; const n = new Map(); return vehicles.filter(v => !v.remote && v !== active).map(v => ({ v, d: Math.hypot(v.x - c.x, v.z - c.z) })).filter(e => e.d < 900).sort((a, b) => a.d - b.d).slice(0, 12).map(({ v, d }) => { const base = v.name.toLowerCase().replace(/\(.*?\)/g, ' ').split(/[^a-z0-9]+/).filter(Boolean).reduce((a, w) => (!a ? w : a.length + w.length < 16 ? a + '-' + w : a), ''), i = (n.get(base) ?? 0) + 1; n.set(base, i); return { id: base + (i > 1 ? '-' + i : ''), name: v.name, dist: Math.round(d), v }; }); },
      carAct: (v, what) => { if (what === 'lights') v.setLights(!v.lightsOn); else if (what === 'horn') remoteHorn(v); else carAlarms.push({ v, t: 0, was: v.lightsOn, next: 0 }); },
      // the weather station's readings: the game's own weather (the date is late September, or early February in the
      // snow), a day's warming to ~15:00, the rain's and the cloud's cooling
      meteo: () => {
        const w = WEATHER[weatherKey] ?? {}, rain = RAIN.uRain.value, snw = SNOW.uSnowFall.value, cov = w.cover ?? 0, day = Math.sin((hour - 9) / 24 * Math.PI * 2);
        const temp = (winter ? -1 : 14) + (winter ? 4 : 7) * day * (1 - 0.6 * cov) - 3 * rain;
        return { label: w.label ?? weatherKey, temp: temp.toFixed(1), hum: Math.round(Math.min(100, 55 + 40 * Math.max(rain, snw) + 18 * cov + (weatherKey === 'ceata' ? 40 : 0) - 10 * day)),
          pres: Math.round(1016 - 14 * storm - 4 * cov), wind: windSpeed.toFixed(1), gust: (windSpeed * (1.3 + 0.4 * storm)).toFixed(1),
          rain: (rain * (storm > 0.5 ? 40 : 8)).toFixed(1), cloud: Math.round(100 * cov), vis: w.vis >= 10000 ? `${Math.round(w.vis / 1000)} km` : `${w.vis ?? '?'} m` };
      },
      // the situation table's map: the commune's roads round the post (3 km across), what the system knows on it
      map: (g, W, H, mk = {}) => {
        const c = bunker ?? { x: 0, z: 0 }, R = 1500, k = Math.min(W, H) / (2 * R), P = (x, z) => [W / 2 + (x - c.x) * k, H / 2 + (z - c.z) * k];
        // (the grid and the roads drawn once, kept: the table redraws twice a second)
        if (mapBase?.width !== W || mapBase?.height !== H) {
          mapBase = document.createElement('canvas'); mapBase.width = W; mapBase.height = H;
          const b = mapBase.getContext('2d');
          b.fillStyle = '#061019'; b.fillRect(0, 0, W, H);
          b.strokeStyle = '#0c1d2b'; b.lineWidth = 1;
          for (let x = -R * 2; x <= R * 2; x += 250) { const [a] = P(c.x + x, 0); b.beginPath(); b.moveTo(a, 0); b.lineTo(a, H); b.stroke(); }
          for (let z = -R; z <= R; z += 250) { const [, y] = P(0, c.z + z); b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke(); }
          for (const r of GEO.roads ?? []) {
            const big = ['primary', 'secondary', 'tertiary', 'trunk'].includes(r.c);
            b.strokeStyle = big ? '#3f74a8' : '#1f3a55'; b.lineWidth = big ? 3 : 1.5;
            b.beginPath(); for (let i = 0; i < r.p.length; i += 2) { const [x, y] = P(r.p[i], r.p[i + 1]); if (i) b.lineTo(x, y); else b.moveTo(x, y); } b.stroke();
          }
        }
        g.drawImage(mapBase, 0, 0);
        for (const cm of mk.cams ?? []) { const [a, b] = P(cm.x, cm.z); g.fillStyle = cm.live ? '#22c55e' : '#475569'; g.beginPath(); g.arc(a, b, 5, 0, 7); g.fill(); }
        const mark = (x, z, col, label) => { const [a, b] = P(x, z); g.fillStyle = col; g.beginPath(); g.arc(a, b, 8, 0, 7); g.fill(); g.fillStyle = '#e2ecf6'; g.font = '600 17px "Segoe UI", Arial, sans-serif'; g.fillText(label, a + 12, b + 6); };
        if (crossLm) mark(crossLm.x, crossLm.z, '#94a3b8', 'crucea');
        if (relayLm) mark(relayLm.box.x, relayLm.box.z, relayLm.state.IG ? '#f59e0b' : '#ef4444', 'PTA 20 kV');
        if (maybach) mark(maybach.x, maybach.z, '#e2e8f0', 'Maybach');
        if (bunker) mark(bunker.x, bunker.z, '#3b82f6', 'Postul 7');
        g.fillStyle = '#e8f0f8'; g.font = '700 20px "Segoe UI", Arial, sans-serif'; g.fillText('POIANA CÂMPINA · HARTA OPERAȚIUNILOR', 18, 32);
        g.fillStyle = '#7f93a8'; g.font = '15px "Segoe UI", Arial, sans-serif'; g.fillText('camere: ● live  ● blocate', 18, 56);
        g.fillStyle = '#cfe0f1'; g.fillRect(18, H - 26, 500 * k, 3); g.fillText('500 m', 22 + 500 * k, H - 20);
      },
      camRender: (i) => cctv.render(i, { night, exposure: renderer.toneMappingExposure, time: t }),
    } });
  const openSystem = (app) => { makeCams(); input.enabled = false; input.keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); veghe.show(app); };
  let wallT = 0, wallK = 0;
  let tunerStop = 0;
  const openTuner = () => { input.enabled = false; input.keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); tuner.openFor(active); };
  flashlight = new Flashlight(scene);
  headlights = new Headlights(scene);
  // the forest scene of the user's two clips, live in the clearing of the wood by the cross (+z of its stage points back
  // towards the cross); its carpet of dry leaves is always there
  const forest = new ForestScene(scene, { x: SCENE_SPOT.x, z: SCENE_SPOT.z, y: geoGround(SCENE_SPOT.x, SCENE_SPOT.z), yaw: 1.178, ground: geoGround, world });
  // the user's clip IMG_0725 on the lane up to the cross: the barefoot man and the three walkers ahead of him (16:11, clear)
  const hikers = new Hikers(scene, (x, z) => world.groundHeight(x, z), world, renderer);
  // (V133) today's things are of this world only (state.js nwOnly): the cars, the people in today's clothes, and (geo:
  // index.js) the power lines and the road markings; beyond the portal their shadows and colliders go with them (setModernShadows)
  const modernMeshes = [], modernSeen = new Set();
  const modernize = (root) => root?.traverse((o) => {
    if (!o.isMesh || modernSeen.has(o)) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) nwOnly(m);
    modernSeen.add(o); modernMeshes.push([o, o.castShadow]);
  });
  for (const v of vehicles) modernize(v.car?.group);
  for (const w of walkers) modernize(w.root);
  modernize(hikers.stage);
  scene.traverse((o) => { if (o.isMesh && !modernSeen.has(o) && o.material?.userData?.nwOnly) { modernSeen.add(o); modernMeshes.push([o, o.castShadow]); } });
  // (and their colliders: beyond the portal one does not walk into a pole or a car that is not there - ghost boxes)
  const modernBoxes = [...world.all.filter(b => b.tag === 'pole' || b.tag === 'tower'), ...vehicles.map(v => v.box).filter(Boolean)].map(b => [b, !!b.ghost]);
  const setModernShadows = (on) => {
    for (const [o, c] of modernMeshes) o.castShadow = on && c;
    for (const [b, g] of modernBoxes) b.ghost = on ? g : true;
  };
  const lightning = new Lightning((delay, km) => audio.thunder(delay, km));
  // (V118) the severe storm's lightning (storm.js) and the edge trees it breaks (windthrow.js)
  const thunder = new Thunderstorm(scene, audio);
  const windthrow = geoWorld.forest?.treesNear ? new Windthrow(scene, geoWorld.forest, world, audio) : null;
  const hurt = document.createElement('div');
  hurt.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;z-index:5;background:radial-gradient(ellipse at center, rgba(110,0,0,0) 25%, rgba(150,0,0,0.88) 100%)';
  document.body.appendChild(hurt);
  const hurtFlash = () => { hurt.style.transition = 'none'; hurt.style.opacity = '1'; requestAnimationFrame(() => requestAnimationFrame(() => { hurt.style.transition = 'opacity 1.8s'; hurt.style.opacity = '0'; })); };
  if (crossAt) bear = new Bear(scene, world, crossAt, {
    roar: (d) => { audio.bear(true, d); if (d < 45) hud.toast('Un urs! Fugi — sau urcă într-o mașină!', 3); },
    growl: (d) => audio.bear(false, d),
    attack: (ux, uz) => {
      if (mode !== 'foot') return;
      player.pos.x += ux * 3.2; player.pos.z += uz * 3.2;               // thrown back
      shake = 0.7; hurtFlash(); audio.hit();
      hud.toast('Ursul te-a doborât! Ridică-te și fugi!', 3.5);
    },
  });
  // the animals of the woods and the birds (wildlife.js, birds.js)
  const wildlife = new Wildlife(scene, world, { audio, quality: Q.label });
  const birds = new Birds(scene, world, { audio });
  // (V100) fighter jets now and then (jets.js); a snow night as a mission: its opening lines, its cold look, frost,
  // your breath (mission.js)
  const jets = new Jets(scene, { audio });
  const mission = new SnowMission({ scene, post, audio, gun: glock?.model?.group, origin: GEO.meta.origin });
  // multiplayer: one game runs all of these for both of you, the other draws them as they are there (share.js)
  const share = new Share({ wildlife, birds, bear, walkers, lightning, forest, hikers, dogs, campfire });
  walkers.forEach((w, i) => { w.onHit = (car, push) => share.knocked(mp, i, car, push); });
  applyWeather(weatherKey);

  let mode = 'foot';       // 'foot' | 'car'
  let active = null;       // vehicle being driven
  let camMode = store.get('camMode', 'chase');
  let glassCar = null, wipedCar = null;
  const glassQ = new THREE.Quaternion(), glassSun = new THREE.Vector3(), glassSunC = new THREE.Color(), glassSky = new THREE.Color();
  let photoFov = null;      // zoomed photo views keep the lens' field of view until you walk away
  const orbit = { yaw: 0, pitch: 0.18, idle: 0 };
  const cockpitLook = { yaw: 0, pitch: 0 };
  // (V94) the driver's seat: the eyes ride the car's body through a seat and a spine - what is slower than ~3 Hz (the
  // car's own bounce, a hill, a flight) reaches them whole, a sharp jolt (a landing, a ledge) softened
  const drvSeat = { car: null, y: 0, vy: 0, p: 0, vp: 0, uy: 0, up: 0 };
  let paused = true, started = false, hornOn = false;
  let riding = null;       // a friend's car you ride in as the passenger (multiplayer)
  const rideLook = { yaw: 0, pitch: 0 };
  let shake = 0;
  let riverT = 0, riverK = 0;                // the river's rush where you are (geo/water.js), looked up twice a second

  // The field of view (V62). 'natural' (the default): the angle the picture really takes up in your own field of view,
  // the screen's height seen from where your eyes are, so everything shows at its true angular size, as through a
  // window (the way simulators work it out: 2 atan(height / 2 distance)). A flat screen fills only part of the eye's
  // ~200 deg (~135 deg high); the rest is seen by turning the head - the mouse. 'binocular': the ~120 deg both eyes see
  // at once, squeezed onto the screen (everything looks smaller and farther). 'joc': the former 70 deg (vertical).
  const screenGuess = () => {
    const w = screen.width, h = screen.height, mm = 0.265;      // a CSS pixel (mm): a computer at its usual scaling
    const diag = Math.hypot(w, h) * mm / 25.4;
    return { diag: Math.round(diag * 2) / 2, dist: diag < 17 ? 50 : 65 };
  };
  let fovMode = store.get('fov', 'natural'), scr = { ...screenGuess(), ...store.get('screen', {}) };
  let efov = store.get('efov', 'off');                   // (the enhanced field of view, V99: post.js LensPass)
  // (V99) 'cod': Call of Duty's slider - the horizontal angle on a 16:9 screen (Modern Warfare 4: 95 by default, "Horizontal
  // 95, Vertical 63", at most 135); the height follows it, a wider screen sees more to the sides (Hor+)
  let codFov = Math.min(135, Math.max(60, store.get('codFov', 95)));
  const baseFov = () => {
    if (fovMode === 'joc') return 70;
    if (fovMode === 'cod') return 2 * Math.atan(Math.tan(codFov * Math.PI / 360) * 9 / 16) * 180 / Math.PI;
    if (fovMode === 'binocular') return 2 * Math.atan(Math.tan(60 * Math.PI / 180) / (innerWidth / innerHeight)) * 180 / Math.PI;
    const mm = scr.diag * 25.4 / Math.hypot(screen.width, screen.height);                 // (one CSS pixel on this screen)
    return Math.min(100, 2 * Math.atan(innerHeight * mm / 2 / (scr.dist * 10)) * 180 / Math.PI);
  };
  const fovLabel = () => {
    const v = baseFov(), hz = 2 * Math.atan(Math.tan(v * Math.PI / 360) * innerWidth / innerHeight) * 180 / Math.PI;
    return `${Math.round(hz)}° × ${Math.round(v)}°`;
  };
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    post.setSize(innerWidth, innerHeight);
  };
  addEventListener('resize', resize);
  resize();

  // precompile shaders to avoid hitches
  progress(0.97, 'Compilez shaderele…');
  await new Promise(r => setTimeout(r, 20));
  player.update(0, input, null, 0);
  // rain: every lit material learns to get wet (before compiling, so switching to rain recompiles nothing)
  wetScene(scene);
  const rainFX = new RainFX(scene, qKey === 'low' ? 1600 : qKey === 'medium' ? 2800 : 4000), rainOcc = new RainOcclusion(), spray = new Spray(scene, TEX.noise), snowFX = new SnowFX(scene);
  const wheelFX = new WheelFX(scene, TEX.noise, world);                // (V95: skid marks, tyre smoke, a dirt road's dust)
  // left out of the rain's height map: the sky, the falling rain and snow, and the far forests' canopy shell (a lid at
  // crown height over the whole stand, roads through the wood included; near the camera the real trees stand in for it)
  // the lying snow: a blanket over the ground near the camera, shaped from the height maps and the roads (rain.js)
  const lowQ = qKey === 'low' || qKey === 'medium';
  const blanket = new SnowBlanket(scene, lowQ ? 192 : 384);
  rainOcc.roads = snowRoads(GEO.roads);
  const runoff = new Runoff(rainOcc), eaves = new EaveStreams(scene, runoff);
  // (V125) the surface of the water that gathers, at its own level (drawn after TAA's resolve)
  const flood = new FloodWater(runoff, { fog: scene.fog, air: { sun: AIR_SUN, cool: AIR_COOL, fog: AIR_FOG }, env: rainFX.env, envOn: rainFX.envOn, envK: rainFX.envK,
    wind: rainFX.wind, windOff: rainFX.windOff, lamps: post.ssr?.material.uniforms });
  // (V125) the water that gathers (runoff.js): the storm's rain so far (m), what the open ground has soaked up (m), how
  // deep the hollows may still stand after it (m), the time since the water was last stepped (s)
  const pond = { P: 0, Fe: 0, left: 0, acc: 0 };
  // your footprints and the tyre tracks in it (snowtrail.js), and the snow's flight seen from upwind: nothing it
  // cannot blow through lets it pass (rain.js)
  const trail = new SnowTrail(lowQ ? 1024 : 2048, 24), snowLee = new SnowLee(lowQ ? 512 : 1024, lowQ ? 256 : 512);
  // (the prints: in the snow, and in the mud where the ground is wet earth - V92; rain.js shows each where it belongs)
  const printing = () => SNOW.uSnow.value > 0.05 || (RAIN.uWet.value > 0.12 && SNOW.uSnow.value < 0.01);
  // (V115) the deep snow: how far your feet go into it and where you stand - read off the GPU round your feet
  // (snowprobe.js); a print goes as deep as your foot (press: of the depth's three quarters, all of it in fresh snow)
  const snowPack = new SnowPack(), snowProbe = new SnowProbe(snowPack), _sG = {}, _sS = {}, _sB = {}, _sW = {};
  const pressOf = (s) => s && s.d0 > 0.005 ? THREE.MathUtils.clamp(s.sink / (0.75 * s.d0), 0.02, 1) : 1;
  // (V116) what the snow lies on: a road, the street's pavement or the paved yard at home - there it packs and its
  // drifts set hard - or else grass (a meadow, a lawn, a garden, a field, the wood's floor, the hill of the cross),
  // where it stays loose to the ground and you go through it (snowprobe.js)
  const pavedYard = (x, z) => x > W.EAST_FENCE && x < 14.3 && z > -5.8 && z < 9 && !(x > 4.4 && x < 5.4 && z > -5.4 && z < -2.35);
  const onGrass = (x, z, y) => world.surfaceAt(x, z, y) === 'grass' && !pavedYard(x, z);
  let snowGrass = false;
  player.snowGround = (x, z, gh) => { const s = snowProbe.at(x, z, _sG); return s && Math.abs(s.base - gh) < 0.7 ? s.support : null; };
  player.onStep = (foot, hs) => { if (printing()) { const s = snowProbe.at(player.pos.x, player.pos.z, _sS); trail.step(player.pos, player.yaw, foot, hs > 4, s ? s.d0 : SNOW.uSnowDepth.value, undefined, pressOf(s)); } };
  player.onLand = () => { if (printing()) trail.land(player.pos, player.yaw, pressOf(snowProbe.at(player.pos.x, player.pos.z, _sS))); };
  // the spruces near you in detail: the branches you push through, the snow that falls off them (geo/firs.js)
  const firs = new FirDetail(scene, { cap: { 'Scăzută': 12, 'Medie': 24, 'Înaltă': 40 }[Q.label] ?? 56, audio });
  firs.addSource(geoWorld.trees.firSource);
  if (built.forest) {
    const yard = [...built.forest.firRecords('spruce', { key: 'yard14', H: 14, crown: 2.9, low: 1.0, seed: 11 }),
      ...built.forest.firRecords('spruceB', { key: 'yard10', H: 10, crown: 2.2, low: 1.0, seed: 12 })];
    firs.addSource((x, z, Rr, out) => { for (const r of yard) if (Math.abs(r.x - x) < Rr && Math.abs(r.z - z) < Rr) out.push(r); });
  }
  const occHide = [sky, rainFX.group, flood.mesh, ...(bunker ? [bunker.group] : []), eaves.group, snowFX.group, blanket.mesh, blanket.fine, firs.fall.clumps, firs.fall.powder, ...(geoWorld.canopy?.meshes ?? [])];
  // what falls or flies too fast for the anti-aliasing to follow: drawn after it (taa.js)
  const fogGlow = new FogGlow(scene);                 // (V92: the lamps' halos in a fog)
  post.taa?.setFX(scene, [flood.mesh, rainFX.group, snowFX.group, spray.mesh, wheelFX.mesh, eaves.group, firs.fall.powder, others.tags, campfire?.fx, fogGlow.mesh, cigar.fx]);
  // ...and every light effect that writes no depth (the moon's shaft over the hill, glows, the tyre spray): none of
  // them keeps the rain or the snow off the ground under it; in winter the bare broadleaf crowns neither (leafTex below)
  const occSkip = (o) => { const m = o.material; return !!m && !Array.isArray(m) && (m.depthWrite === false || m.userData.rainThrough || (winter && leafTex.includes(m.map))); };
  // the flying snow blows through leaves, needles, a crown's dense core, the snow on the branches, chain-link and
  // lattice (all cut out of cards), and through lines and glows; it does not through the rest. (The ground and the
  // water are left out too: the map keeps nothing that low anyway.)
  const softMat = (m) => m.depthWrite === false || m.alphaTest > 0 || m.userData.core || m.userData.leeSkip || (winter && leafTex.includes(m.map));
  const leeMatSkip = (m) => softMat(m) || m.userData.ue?.kind === 'terrain' || m.userData.ue?.kind === 'water';
  const leeSkip = (o) => o.isLine || o.isPoints || o.isSprite || o.userData.ue?.kind === 'far' ||
    (o.isMesh && !!o.material && (Array.isArray(o.material) ? o.material.every(leeMatSkip) : leeMatSkip(o.material)));
  // ...and the lying snow neither lies on them in a layer nor piles up against them (rain.js RainOcclusion: the shape
  // is baked from what is solid: never a sapling's or a shrub's branches)
  const softSkip = (o) => o.isLine || o.isPoints || o.isSprite || (o.isMesh && !!o.material && (Array.isArray(o.material) ? o.material.every(softMat) : softMat(o.material)));
  // winter (the snow modes): the broadleaves stand bare - every leaf texture shows twigs (one image swap reaches every
  // material and clone that uses it), and the far billboards and forest roof go bare too (geo/trees.js, canopy.js)
  const leafTex = [TEX.leaves, TEX.leavesSmall, TEX.leavesDense, TEX.leavesPinnate, TEX.leavesAutumn, TEX.leavesBeech, TEX.leavesHornbeam, TEX.leavesOak].filter(Boolean);
  const summerImg = new Map(leafTex.map(t => [t, t.image])), flowersImg = TEX.flowers.image;
  // (each texture's GPU copy is let go first: one already uploaded kept drawing its leaves after the image swap -
  // measured in the snow modes, the near broadleaves stayed green - while a fresh upload takes the new image)
  // (the twigs bring their own mip chain, which keeps the fine shoots from ~10 m on - textures.js coverageMips; the
  // window boxes' and the flower strip's plants are dried up, the staghorn sumacs' fronds gone)
  setWinter = (on) => {
    for (const t of leafTex) {
      t.image = on ? TEX.twigs.image : summerImg.get(t); t.mipmaps = on ? TEX.twigs.mipmaps : []; t.generateMipmaps = !on;
      t.dispose(); t.needsUpdate = true;
    }
    TEX.flowers.image = on ? TEX.flowersDry : flowersImg; TEX.flowers.dispose(); TEX.flowers.needsUpdate = true;
    M.sumac.visible = !on;
    SEASON.uDormant.value = on ? 1 : 0;
    geoWorld.setWinter(on);
  };
  // the grass and the low plants turn dormant in winter where the snow leaves them showing (season.js)
  for (const m of UNDER_SNOW) dormant(m);
  for (const gm of built.grass) dormant(gm.material);
  if (winter) setWinter(true);
  // a game started in the snow finds it already lying (a few cm while it snows, 25 cm the clear day after) and falling
  if (snowCover > 0 || snowFall > 0) SNOW.uSnow.value = 1;
  SNOW.uSnowDepth.value = snowCover > 0 ? 0.25 : snowFall > 0 ? 0.05 : 0;
  SNOW.uSnowFall.value = snowFall;
  storm = stormTarget; blizzard = snowFall > 0 ? storm : 0;
  if (blizzard > 0) { SNOW.uSnowDepth.value = 0.2; SNOW.uSnowPlaster.value = 0.7; }                     // (and a blizzard already blowing)
  else if (snowCover > 0) SNOW.uSnowPlaster.value = 0.5;                                               // (the trunks white on one side)
  snowPack.start(blizzard > 0 ? 'gale' : snowFall > 0 ? 'fall' : 'cover', SNOW.uSnowDepth.value);     // (V115: powder, wind-packed, settled)
  let offRoad = false;                                                  // (in deep snow off the roads: the car's wheels held back)
  let fxClock = 0;                                                      // (the wheel effects' own clock: wheelfx.js)
  for (const l of built.lamps ?? []) l.commune = inCommune(l.x, l.z);   // (V120: on the commune's power, or not)
  const allLamps = [...LAMPS, ...(built.lamps ?? [])];                 // street lamp heads (map + Strada Gării)
  // (V101) the nearest of them light everything round (lamps.js); the eye's own state (eye.js)
  const lampLight = new LampLight(allLamps), eyeState = new EyeState();
  EYE.on.value = store.get('eye', 'on') === 'off' ? 0 : 1;
  // (V102) the tactical glasses (Y): on unless taken off
  const glasses = new Glasses();
  glasses.want = store.get('glasses', 'on') !== 'off'; glasses.worn = glasses.want ? 1 : 0; EYE.glasses.value = glasses.worn;
  const glassesUi = () => { for (const x of ['', '2']) if ($('glasses' + x)) $('glasses' + x).value = glasses.want ? 'on' : 'off'; };
  const wearGlasses = (on) => { glasses.wear(on); store.set('glasses', on ? 'on' : 'off'); glassesUi(); };
  // (V104) the GoPro on a side mount of the helmet: the lens 13 cm right of the head's middle (the head's half breadth
  // ~7.5 cm, the shell, the mount, the camera's lens off its inner face), 4 cm over the eyes, 5 cm behind them; it turns
  // and bobs with the head. Its cover glass takes the drops and the fog the glasses did (the V102 logic: the same rain
  // on the same face); the eyes' own effects go (no squint, no tears, no corona, no rods' night vision). (V105: nothing
  // laid over its picture.)
  const GOPRO_AT = new THREE.Vector3(0.13, 0.04, 0.05), _gpOff = new THREE.Vector3();
  // (V118) the body camera's burned-in line, as body-worn cameras stamp their footage: the date and the time to the
  // second (the scene's day, your hour, running on), the time zone, the camera's serial - top right, white with a dark
  // edge (no maker's name)
  const osd = document.createElement('div');
  osd.style.cssText = 'position:fixed;top:54px;right:16px;z-index:5;font:600 15px/1.3 ui-monospace,Menlo,Consolas,monospace;color:#f2f2f2;text-shadow:0 0 2px #000,0 0 2px #000,1px 1px 0 #000;letter-spacing:0.5px;text-align:right;pointer-events:none;display:none;white-space:pre';
  document.body.appendChild(osd);
  let osdAt = 0, osdT0 = 0;
  const bodyOsd = (on) => { osd.style.display = on ? 'block' : 'none'; osdAt = -1; osdT0 = performance.now() / 1000; BODY.lastYaw = null; };
  // (V118) where the body camera is and how it moves: on the chest, ~37 cm under the eyes and a few cm before them, its
  // view the way the body faces - the torso follows the aim with a little lag and overshoot (a spring at ~2.5 Hz). The
  // body's own motion is in it, which the head takes out of the eyes' view: the centre of mass rises and falls ~5 cm a
  // step and sways ~4 cm side to side a stride (Saunders, Inman & Eberhart 1953), the chest turns a few degrees each
  // way with the stride and rocks side to side, each heel strike jolts it (a damped ~7 Hz shake) - about twice as much
  // running, the chest leaning forward. Turning fast, its sensor's rows read one after another skew the picture
  // (post.js uRS: ~25 ms from the top row to the bottom)
  const BODY = { yaw: 0, yv: 0, pitch: 0, pv: 0, jolt: 0, jv: 0, lastPh: 0, lastYaw: null };
  // (V127) how far under the eyes it sits: high on the chest, under the collarbone (it was 37 cm, mid-chest: the
  // pistol held up to aim was at the top edge of its picture or above it)
  const BODY_DROP = 0.2;
  // a damped spring (angular frequency w, damping ratio z < 1) solved exactly over h: its offset d and speed v after it
  const damped = (d, v, w, z, h) => {
    const wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * h), c = Math.cos(wd * h), s = Math.sin(wd * h);
    return [e * (d * c + (v + z * w * d) / wd * s), e * (v * c - (z * w * v + w * w * d) / wd * s)];
  };
  const bodyPose = (dt) => {
    const B = BODY, lu = post.lens.material.uniforms;
    if (mode !== 'foot' || riding || player.noclip) {
      // (in a car or riding: on your chest where you sit, looking the way you look)
      _gpOff.set(0, -BODY_DROP, -0.05).applyQuaternion(camera.quaternion); camera.position.add(_gpOff);
      lu.uRS.value = 0; B.lastYaw = null;
      return;
    }
    const ph = player.bobPhase, a = player.bobAmt, run = player.running ? 1 : 0, h = Math.min(dt, 0.1);
    if (B.lastYaw === null) { B.yaw = player.yaw; B.pitch = player.pitch; B.yv = B.pv = 0; B.jolt = B.jv = 0; B.shots = longGuns.shotN; B.lastYaw = B.yaw; }
    // (V124) the springs solved exactly over the frame, the same at any frame rate. Stepped as they were (V118-V123),
    // the heel strike's ~7 Hz shake grew without bound under ~27 fps (one step of ~1/25 s past what that can hold: 7 Hz
    // x 2 pi x 0.04 s = 1.76) - and the body camera draws three views, so it ran that slow: on foot its picture blew up
    const w = 16, z = 0.62;
    let dy = player.yaw - B.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    let r = damped(-dy, B.yv, w, z, h); B.yaw = player.yaw + r[0]; B.yv = r[1];
    r = damped(B.pitch - player.pitch, B.pv, w, z, h); B.pitch = player.pitch + r[0]; B.pv = r[1];
    if (Math.floor(ph / Math.PI) !== Math.floor(B.lastPh / Math.PI) && player.onGround && a > 0.05) B.jv -= (0.6 + 1.6 * run) * a;
    if (longGuns.shotN !== B.shots) { B.shots = longGuns.shotN; B.jv -= 1.6 * (longGuns.S?.p ?? 7) / 7.4; B.yv += (Math.random() - 0.5) * 0.6; }
    B.lastPh = ph;
    r = damped(B.jolt, B.jv, 2 * Math.PI * 7, 0.3, h); B.jolt = r[0]; B.jv = r[1];
    const yawRate = -Math.atan2(Math.sin(B.yaw - B.lastYaw), Math.cos(B.yaw - B.lastYaw)) / Math.max(dt, 1e-3);
    B.lastYaw = B.yaw;
    lu.uRS.value = Math.max(-0.2, Math.min(0.2, yawRate * 0.025 / (post.lens.rig?.K1 ?? 1.2)));
    // (the full ~5 cm already walking: bobAmt is speed / 6 m/s, the chest's rise and fall is there at any pace)
    const k = Math.min(1, a * 2.4) * (1 + 0.6 * run), yawOsc = Math.sin(ph) * 0.045 * k, rollOsc = Math.sin(ph + 0.6) * 0.03 * k;
    const pitchOsc = Math.sin(2 * ph) * 0.012 * k + 0.02 * B.jolt, lean = run * 0.06 * a;
    const fx = -Math.sin(B.yaw), fz = -Math.cos(B.yaw), rx = Math.cos(B.yaw), rz = -Math.sin(B.yaw);
    const bob = Math.abs(Math.sin(ph)) * 0.05 * k - 0.025 * k, side = Math.cos(ph) * 0.022 * k;
    camera.position.set(player.pos.x + fx * 0.06 + rx * side,
      player.pos.y + player.eyeCur - BODY_DROP * (player.eyeCur / player.eye) + bob + 0.006 * B.jolt - player.landShake * 1.5,
      player.pos.z + fz * 0.06 + rz * side);
    camera.rotation.set(B.pitch * 0.92 - lean + pitchOsc, B.yaw + yawOsc, rollOsc - B.yv * 0.012, 'YXZ');
  };
  let goproGlasses = true, goproTick = 0;
  const setGoPro = (on, body = false) => {
    gopro = on; bodycam = on && body;
    bodyOsd(bodycam);
    EYE.cam.value = on ? 1 : 0;
    if (on) { goproGlasses = glasses.want; glasses.want = true; glasses.worn = 1; }
    else glasses.want = goproGlasses;
    glasses.drops.length = 0; glasses.fog = glasses.fogB = 0;                 // (a clean lens, a clean pair of glasses)
    // (V113) the eye's own frame - its vignette and grain, the rods' vision at night - off at once with the GoPro on, back
    // with it off: they waited for the next change of the weather or the hour (V104-V112), the GoPro's picture dimmed
    // toward its edges meanwhile
    if (gradeU) { gradeU.uVig.value = on ? (bodycam ? 0.16 : 0) : horror ? 0.5 : 0.28; gradeU.uGrain.value = on ? 0 : horror ? 0.075 : 0.035; }
    if (vision) vision.enabled = night > 0.02 && !on;
    post.setGoPro(on, bodycam);
    if (!on) post.setLens(efov === 'on', baseFov());
    audio.setMic(on, 0);
  };
  const eyeLights = [], _eyeV = new THREE.Vector3(), _eyeLook = new THREE.Vector3();
  const eyeTick = (dt) => {
    const pe = post.eye, cp = camera.position;
    pe.abs = vision?.abs ?? 26000;
    if (eyeFresh) { pe.fresh = true; eyeFresh = false; }
    // where the eye's focus rests when there is little to focus on: the dark, a white-out (Leibowitz & Owens)
    // (in the dark - eye.js scales it by how dark it is where you look - and in a white-out)
    pe.rest = THREE.MathUtils.smoothstep(night, 0.5, 1); pe.restW = Math.min(1.5, 1.5 * storm * SNOW.uSnowFall.value);
    eyeLights.length = 0;
    for (const l of lampLight.list) {
      if (eyeLights.length >= EYE_N - 2) break;
      const d = _eyeV.subVectors(l, cp).length();
      if (d < 0.6) continue;
      const sp = lampSpread((l.y - cp.y) / d);                   // (a lamp looks down: how much of it comes this way)
      if (sp <= 0) continue;
      const E = LAMP_I0 * lampLight.level * sp / (d * d);
      if (E > 2e-3) eyeLights.push({ dir: _eyeV.clone().divideScalar(d), dist: d, E, color: [1, 0.78, 0.5], test: 0, disk: 3.2 * lampLight.level, radius: 0.2 / d });
    }
    if (moonGlareE > 0 && night > 0.3) eyeLights.push({ dir: moonInfo.dir, dist: 0, E: moonGlareE, color: [0.9, 0.93, 1], test: 1, disk: moonDiskL, radius: 0.0045 });
    const su = sky.material.uniforms, sd = su.uDisk.value * su.uCumulus.value, c = su.uSunColor.value, cl = 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z;
    if (night < 0.5 && sd > 0.01 && cl > 1e-3) eyeLights.push({ dir: sunInfo.dir, dist: 0, E: sunBase, color: [c.x / cl, c.y / cl, c.z / cl], test: 1, disk: cl * 60 * sd, radius: 0.0045 });
    pe.setLights(eyeLights);
    camera.getWorldDirection(_eyeLook);
    // (V102) the glasses: the snow and the rain on them, their fog; then, without them, the squint and the tears
    const inCar = mode === 'car' || !!riding;
    glasses.update({ dt, snow: SNOW.uSnowFall.value, rain: RAIN.uRain.value, storm, gale: windSpeed, windDir: STORM.uWind.value, look: _eyeLook, vel: player.vel,
      outdoors: !inCar, inCar, winter, breath: mission.puffLeft > 0, still: Math.hypot(player.vel.x, player.vel.z) < 1.2 });
    EYE.glasses.value = glasses.worn;
    pe.setGlasses(glasses, THREE.MathUtils.lerp(0.0025, 0.0065, night));
    const es = eyeState.update({ dt, storm, snow: SNOW.uSnowFall.value, gale: windSpeed, windDir: STORM.uWind.value, look: _eyeLook,
      outdoors: !inCar, shelter, on: EYE.on.value > 0.5 && !gopro, glasses: glasses.worn });
    pe.squint = es.squint; pe.tear = es.tear; pe.wind = Math.min(1, windSpeed / 15);
  };
  let snowLamps = [];                                                   // (the 6 nearest, for the snow swirling in their light)
  let fogLamps = [];                                                    // (in a fog, the 12 nearest within ~120 m: their halos)
  // the texture units (V85): a lit material gets every shadow-casting light's map besides its own textures, and past the
  // graphics card's limit (most give WebGL 16 in a fragment shader) its shader does not link and nothing of it is drawn -
  // at Înaltă the ground's material went past it and the whole map vanished on real cards (the software renderer of the
  // tests gives 32). The heaviest have 10 or 11 of their own (the ground: terrain.js; the houses'), so the shadows are
  // fitted to the card, the least needed given up first: the campfire's, the moon beam's, then the sun's far cascades.
  // A shader the card still will not link (seen once in a while in the frame loop) gives up one more. (Before the
  // shaders are first compiled, just below: not compiled twice)
  const shadowCuts = [() => campfire?.light, () => moonBeam?.light, () => cascades.list.length > 1 ? 'far' : null];
  let shadowCut = 0, gpuCheck = 0;
  const shadowMaps = () => { let n = 0; scene.traverse(o => { if (o.isLight && o.castShadow) n++; }); return n; };
  const cutShadow = (why) => {
    while (shadowCut < shadowCuts.length) {
      const l = shadowCuts[shadowCut++]();
      if (l === 'far') { cascades.setEnabled(false); console.warn('[gpu] ' + why + ': the sun\'s far shadow cascades off'); return true; }
      if (l?.castShadow) { l.castShadow = false; if (l === campfire?.light) campfire.shadowEvery = 0; console.warn('[gpu] ' + why + ': the ' + (l === campfire?.light ? 'campfire\'s' : 'moon beam\'s') + ' shadow off'); return true; }
    }
    return false;
  };
  const OWN_TEX = 11, maxTex = renderer.capabilities.maxTextures;
  while (shadowMaps() + OWN_TEX > maxTex && cutShadow(maxTex + ' texture units')) { /* (one at a time) */ }
  shareInstancedDepth(scene);
  renderer.compile(scene, camera);
  post.lens.aim(camera);
  post.composer.render(0);
  // from now on the scene's world matrices are updated once per frame, just before it is drawn (the passes that draw
  // it again in the same frame, like the ambient occlusion's, would only redo the same work)
  scene.matrixWorldAutoUpdate = false;
  $('loader').classList.add('done');
  $('start').classList.add('on');
  $('quality').value = qKey;
  $('sens').value = store.get('sens', 1);
  const torchForNight = () => {
    if (night > 0.5 && !flashlight.on && mode === 'foot') { flashlight.set(true); hud.toast('E noapte: lanterna e aprinsă (L o stinge)', 3); }
    if (night < 0.5 && flashlight.on) flashlight.set(false);
  };
  // the hours offered, in their order through the day: the golden ones at their time on the day in play
  const hourOptions = () => [...HOURS.map(h => [h, h, hourLabel(h)]), ...Object.entries(GOLD).map(([k, label]) => { const h = goldenTime(k, !!WEATHER[weatherKey].winter); return [k, h, `${label} (${hourLabel(h)})`]; })]
    .sort((a, b) => a[1] - b[1]);
  const showHours = () => { for (const id of ['hour', 'hour2']) { $(id).innerHTML = hourOptions().map(([v, , l]) => `<option value="${v}">${l}</option>`).join(''); $(id).value = golden ?? hour; } };
  const setWeather = (key) => {
    const season = !!WEATHER[key].winter !== !!WEATHER[weatherKey].winter;
    applyWeather(key, golden ? goldenTime(golden, !!WEATHER[key].winter) : hour); store.set('weather', key); $('weather').value = key; $('weather2').value = key;
    if (season) showHours();
    torchForNight(); mp.worldChanged(weatherKey, hour);
  };
  const setHour = (h) => {
    golden = isGold(h) ? h : null;
    applyWeather(weatherKey, golden ? goldenTime(golden, !!WEATHER[weatherKey].winter) : h); store.set('hour', golden ?? hour);
    for (const id of ['hour', 'hour2']) $(id).value = golden ?? hour;
    torchForNight(); mp.worldChanged(weatherKey, hour);
  };
  // (the friend's, when they set it later than you: net.js)
  mp.world.k = weatherKey; mp.world.h = hour;
  mp.onWorld = (k, h) => {
    const was = weatherKey + hour;
    if (WEATHER[k] && k !== weatherKey) setWeather(k);
    if (typeof h === 'number' && h >= 0 && h < 24 && h !== hour) setHour(Object.keys(GOLD).find(k => goldenTime(k, !!WEATHER[weatherKey].winter) === h) ?? h);
    if (weatherKey + hour !== was) hud.toast('Vremea și ora comune cu prietenul: ' + WEATHER[weatherKey].label + ', ' + hourLabel(hour), 3);
  };
  torchForNight();                                              // (a game started at night)
  for (const id of ['weather', 'weather2']) {
    $(id).innerHTML = WEATHER_ORDER.map(k => `<option value="${k}">${WEATHER[k].label}</option>`).join('');
    $(id).value = weatherKey;
    $(id).addEventListener('change', (e) => setWeather(e.target.value));
  }
  showHours();
  for (const id of ['hour', 'hour2']) $(id).addEventListener('change', (e) => setHour(isGold(e.target.value) ? e.target.value : parseFloat(e.target.value)));

  // ---------- UI wiring ----------
  const begin = () => {
    audio.start();
    darkAudio.attach();                                 // (V130: its bus and reverb made now, not as a hitch later)
    dreamAudio.attach();
    input.enabled = true;
    input.requestLock();
    paused = false; started = true;
    if (!mp.room && mp.status === 'oprit') mp.start(mpCode, mpNick);     // (the room asks for nothing before the first join)
    $('start').classList.remove('on');
    $('pause').classList.remove('on');
    $('hud').classList.add('on');
  };
  $('play').addEventListener('click', begin);
  $('resume').addEventListener('click', begin);
  $('quality').addEventListener('change', (e) => { store.set('quality', e.target.value); location.reload(); });
  $('quality2').addEventListener('change', (e) => { store.set('quality', e.target.value); location.reload(); });
  $('sens').addEventListener('input', (e) => store.set('sens', parseFloat(e.target.value)));
  // the field of view: the mode, and for 'natural' the screen's diagonal and how far your eyes are from it
  const fovUi = () => {
    for (const id of ['fovMode', 'fovMode2']) {
      const el = $(id); if (!el) continue;
      el.querySelector('option[value="natural"]').textContent = `Natural, ca ochiul (${fovLabel()})`;
      el.value = fovMode;
    }
    // the enhanced field of view (post.js): how wide the view gets at the screen's edges with it
    const tx = Math.tan(baseFov() * Math.PI / 360) * innerWidth / innerHeight, hz = 2 * Math.atan(tx) * 180 / Math.PI;
    for (const id of ['efov', 'efov2']) {
      const el = $(id); if (!el) continue;
      el.querySelector('option[value="on"]').textContent = `Pornit (${Math.round(hz)}° → ${Math.round(lensSpan(tx))}° la margini)`;
      el.value = efov;
    }
    for (const sfx of ['', '2']) { if ($('scrDiag' + sfx)) { $('scrDiag' + sfx).value = scr.diag; $('scrDist' + sfx).value = scr.dist; $('scrRow' + sfx).style.display = fovMode === 'natural' ? '' : 'none'; } }
    for (const sfx of ['', '2']) {
      if (!$('codRow' + sfx)) continue;
      $('codRow' + sfx).style.display = fovMode === 'cod' ? '' : 'none';
      $('codFov' + sfx).value = codFov; $('codFovV' + sfx).textContent = codFov + '°';
    }
  };
  for (const sfx of ['', '2']) {
    $('fovMode' + sfx)?.addEventListener('change', (e) => { fovMode = e.target.value; store.set('fov', fovMode); fovUi(); if (efov === 'on') post.setLens(true, baseFov()); });
    $('codFov' + sfx)?.addEventListener('input', (e) => {
      const v = Math.round(parseFloat(e.target.value)); if (!(v >= 60 && v <= 135)) return;
      codFov = v; store.set('codFov', codFov); fovUi(); if (efov === 'on') post.setLens(true, baseFov());
    });
    for (const k of ['Diag', 'Dist']) $('scr' + k + sfx)?.addEventListener('change', (e) => {
      const v = parseFloat(e.target.value); if (!(v > 0)) return;
      scr = { ...scr, [k === 'Diag' ? 'diag' : 'dist']: v }; store.set('screen', { diag: scr.diag, dist: scr.dist }); fovUi();
    });
  }
  addEventListener('resize', fovUi);
  fovUi();
  for (const sfx of ['', '2']) {
    const el = $('foliage' + sfx); if (!el) continue;
    el.value = foliage;
    el.addEventListener('change', (e) => {
      foliage = e.target.value; store.set('foliage', foliage); SEASON.uAutumn.value = winter ? 0 : FOLIAGE[foliage];
      for (const s2 of ['', '2']) if ($('foliage' + s2)) $('foliage' + s2).value = foliage;
    });
  }
  for (const sfx of ['', '2']) {
    const el = $('tonemap' + sfx); if (!el) continue;
    el.value = tonemap;
    el.addEventListener('change', (e) => {
      tonemap = TONEMAPS[e.target.value] ? e.target.value : 'aces'; store.set('tonemap', tonemap); exposeTo(baseExposure);
      for (const s2 of ['', '2']) if ($('tonemap' + s2)) $('tonemap' + s2).value = tonemap;
    });
  }
  // multiplayer: the room's code (the same for both of you) and, outside claude.ai, your name
  let mpCode = store.get('mpCode', 'prieteni'), mpNick = store.get('mpNick', '');
  for (const sfx of ['', '2']) {
    const c = $('mpCode' + sfx), n = $('mpNick' + sfx); if (!c) continue;
    c.value = mpCode; n.value = mpNick;
    c.addEventListener('change', (e) => {
      mpCode = e.target.value.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 32) || 'prieteni'; store.set('mpCode', mpCode);
      for (const s2 of ['', '2']) if ($('mpCode' + s2)) $('mpCode' + s2).value = mpCode;
      if (started) mp.start(mpCode, mpNick);
    });
    n.addEventListener('change', (e) => {
      mpNick = e.target.value.trim().slice(0, 24); store.set('mpNick', mpNick);
      for (const s2 of ['', '2']) if ($('mpNick' + s2)) $('mpNick' + s2).value = mpNick;
      mp.publish({ n: clean(mpNick, 24) });
    });
    for (const el of [c, n]) el.addEventListener('keydown', (e) => e.stopPropagation());
  }
  post.setTAA(aa === 'taa');
  // the enhanced field of view (as Modern Warfare 4's "Enhanced FOV"): the lens on or off, both menus alike
  post.setLens(efov === 'on', baseFov());
  // (V102) the tactical glasses (eye.js) - both menus alike
  for (const sfx of ['', '2']) {
    const el = $('glasses' + sfx); if (!el) continue;
    el.value = glasses.want ? 'on' : 'off';
    el.addEventListener('change', (e) => wearGlasses(e.target.value !== 'off'));
  }
  // (V101) without glasses in a blizzard: the squint and the tears (eye.js) - both menus alike
  for (const sfx of ['', '2']) {
    const el = $('eye' + sfx); if (!el) continue;
    el.value = EYE.on.value > 0.5 ? 'on' : 'off';
    el.addEventListener('change', (e) => { EYE.on.value = e.target.value === 'off' ? 0 : 1; store.set('eye', e.target.value === 'off' ? 'off' : 'on'); for (const x of ['', '2']) if ($('eye' + x)) $('eye' + x).value = e.target.value; });
  }
  for (const sfx of ['', '2']) {
    $('efov' + sfx)?.addEventListener('change', (e) => {
      efov = e.target.value === 'on' ? 'on' : 'off'; store.set('efov', efov); post.setLens(efov === 'on', baseFov()); fovUi();
    });
  }
  for (const sfx of ['', '2']) {
    const el = $('aa' + sfx); if (!el) continue;
    el.value = aa; el.disabled = !post.taa;
    el.addEventListener('change', (e) => {
      aa = e.target.value === 'smaa' ? 'smaa' : 'taa'; store.set('aa', aa); post.setTAA(aa === 'taa');
      for (const s2 of ['', '2']) if ($('aa' + s2)) $('aa' + s2).value = aa;
    });
  }
  for (const sfx of ['', '2']) {
    const el = $('mblur' + sfx); if (!el) continue;
    el.value = String(mblur);
    el.addEventListener('change', (e) => {
      mblur = +e.target.value || 0; store.set('mblur', mblur);
      for (const s2 of ['', '2']) if ($('mblur' + s2)) $('mblur' + s2).value = String(mblur);
    });
  }
  for (const sfx of ['', '2']) {
    const el = $('mirrors' + sfx); if (!el) continue;
    el.value = store.get('mirrors', 'real');
    el.addEventListener('change', (e) => {
      store.set('mirrors', e.target.value); if (mirrors) mirrors.off = e.target.value !== 'real';
      for (const s2 of ['', '2']) if ($('mirrors' + s2)) $('mirrors' + s2).value = e.target.value;
    });
  }
  $('mute').addEventListener('click', () => { audio.setMuted(!audio.muted); $('mute').textContent = audio.muted ? 'Sunet: oprit' : 'Sunet: pornit'; });
  $('menuBtn').addEventListener('click', () => pause());
  const pause = () => {
    if (!started) return;
    paused = true; input.enabled = false;
    $('quality2').value = qKey;
    $('pause').classList.add('on');
    if (document.pointerLockElement) document.exitPointerLock();
  };
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && started && !paused && !tuner.open && !veghe.open && !input.mouse.dragging) pause();
  });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && started && !paused) { if (tuner.open) tuner.close(); else if (veghe.open) veghe.close(); else pause(); } });   // (Esc shuts the system first)
  // photo 24: the cross on the hill, seen from ~11 m south-south-east, looking north-north-west (sun behind the camera),
  // ~20 deg off the arms' normal (the right arm looks 21% longer)
  const crossLm = geoWorld.landmarks?.find(l => l.type === 'cross');
  if (crossLm && !PHOTO_VIEWS.some(v => v.cross)) {
    const fx = Math.cos((-8.37 + 47.98) * Math.PI / 180), fz = Math.cos((-8.37 - 42.02) * Math.PI / 180);   // bearing -8.4 deg
    PHOTO_VIEWS.push({ cross: true, x: crossLm.x - fx * 11, z: crossLm.z - fz * 11, yaw: Math.atan2(-fx, -fz), pitch: 0.3, label: 'Poza 24 — crucea de pe deal' });
  }
  // photos 25-29 (the user's Street View screenshots): the railway underpass of DJ100E by Strada Gării
  const up = geoWorld.landmarks?.find(l => l.type === 'underpass');
  if (up && !PHOTO_VIEWS.some(v => v.up)) {
    const { U, W } = up;
    const look = (from, to, pitch, label) => {
      const dx = to[0] - from[0], dz = to[1] - from[1];
      PHOTO_VIEWS.push({ up: true, x: from[0], z: from[1], yaw: Math.atan2(-dx, -dz), pitch, label });
    };
    look([-594.5, -155.0], [-560, -155.6], 0.03, 'Poza 25 — Strada Gării de la pasaj');
    look(W(U.A + 8, -0.6), W(-4, 0.4), 0.06, 'Poza 26 — pasajul CF, intrarea dinspre Strada Gării');
    look(W(U.A + 4, -9), W(U.wt, U.l1 + 1.5), 0.1, 'Poza 27 — colțul pasajului și borna DJ 100E');
    const shop = GEO.buildings.find(b => b.o && b.o.shop === 'oana');
    if (shop) {
      let sx = 0, sz = 0; const n = shop.p.length / 2; for (let i = 0; i < shop.p.length; i += 2) { sx += shop.p[i] / n; sz += shop.p[i + 1] / n; }
      look([-565.5, -213.5], [sx, sz], 0.07, 'Poza 28 — magazinul SHOPPING Oana');
    }
    look([-567.0, -213.0], W(-U.wt, -2.5), 0.05, 'Poza 29 — DJ100E spre pasaj, după pod');
  }
  // photos 30-32 (the user's Street View screenshots at 45.12914 N 25.71874 E): the DJ100E bridge over the Prahova
  const brLm = geoWorld.landmarks?.find(l => l.type === 'bridge');
  if (brLm && !PHOTO_VIEWS.some(v => v.br)) {
    const view = (s, o, dir, pitch, label) => {
      const [x, z] = brLm.W(s, o), d = dir === 'east' ? brLm.W(s + 1, o) : dir === 'west' ? brLm.W(s - 1, o) : [x + dir[0], z + dir[1]];
      PHOTO_VIEWS.push({ br: true, x, z, yaw: Math.atan2(-(d[0] - x), -(d[1] - z)), pitch, fov: 75, label });
    };
    view(67, -1.9, 'east', -0.07, 'Poza 30 — podul peste Prahova, spre Câmpina');
    view(67, -1.9, 'west', -0.07, 'Poza 31 — podul peste Prahova, spre Poiana Câmpina');
    view(61, -5.3, [0.89, 0.46], -0.2, 'Poza 32 — Prahova în amonte de pod: canalul și pragul');
  }
  // photos 33-35 (Street View at 45.1293068 N 25.7207781 E): Strada Nicolae Grigorescu after the bridge
  if (grLm && !PHOTO_VIEWS.some(v => v.gr)) {
    // the screenshots are zoomed in: ~55 deg vertical field of view
    const view = (from, to, pitch, label) => PHOTO_VIEWS.push({ gr: true, x: from[0], z: from[1], yaw: Math.atan2(-(to[0] - from[0]), -(to[1] - from[1])), pitch, fov: 55, label });
    const bh = grLm.backhoe;
    view(grLm.W(12, 1.9), bh ? [bh.x, bh.z] : [-955, 118], 0.02, 'Poza 33 — intersecția cu Strada Plevnei și baza sportivă');
    view(grLm.W(grLm.gateS - 13, 1.9), grLm.W(grLm.gateS + 24, 2.5), -0.02, 'Poza 34 — poarta Seva Parc');
    view(grLm.W(grLm.S[19] + 6, 1.9), grLm.W(grLm.S[19] + 75, 2.5), -0.03, 'Poza 35 — Parcul Curiacul');
  }
  // photos 36-37 (Street View at 45.1398295 N 25.7098525 E): DN1 (E60) at the Cornu roundabout
  const coLm = geoWorld.landmarks?.find(l => l.type === 'cornu');
  if (coLm && !PHOTO_VIEWS.some(v => v.co)) {
    const view = (from, to, pitch, label) => PHOTO_VIEWS.push({ co: true, x: from[0], z: from[1], yaw: Math.atan2(-(to[0] - from[0]), -(to[1] - from[1])), pitch, fov: 58, label });
    const s36 = coLm.sAtX(368), s37 = coLm.sAtX(497);
    view(coLm.lane(s36, 1.9), coLm.lane(s36 + 90, 0.6), -0.02, 'Poza 36 — DN1 spre sensul giratoriu de la Cornu');
    view(coLm.lane(s37, 1.9), [coLm.ring.x + 4, coLm.ring.z - 3], -0.03, 'Poza 37 — intrarea în sensul giratoriu, benzinăria Rompetrol');
  }
  // photos 38-39 (Street View, November 2023, plus code 4MXW+GH3 Cornu de Jos): the Etu Oil & Gas station on DN1
  const etuLm = geoWorld.landmarks?.find(l => l.type === 'etu');
  if (etuLm && !PHOTO_VIEWS.some(v => v.etu)) {
    const view = (from, to, pitch, label) => PHOTO_VIEWS.push({ etu: true, x: from[0], z: from[1], yaw: Math.atan2(-(to[0] - from[0]), -(to[1] - from[1])), pitch, fov: 58, label });
    // on the northbound carriageway, right lane, where the entry lane leaves it (photo 38: the totem ~20 m ahead)
    const d = etuLm.dn, e0 = etuLm.entry[0];
    let bi = 0, bd = Infinity; for (let i = 0; i < d.length; i++) { const dd = Math.hypot(d[i][0] - e0[0], d[i][1] - e0[1]); if (dd < bd) { bd = dd; bi = i; } }
    const a = d[Math.max(0, bi - 1)], b = d[bi], ul = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / ul, uz = (b[1] - a[1]) / ul;
    const side = ((etuLm.totem.x - e0[0]) * -uz + (etuLm.totem.z - e0[1]) * ux) > 0 ? 1 : -1;
    const cam = [e0[0] - ux * 2 - uz * side * 1.9, e0[1] - uz * 2 + ux * side * 1.9];
    view(cam, [cam[0] + ux * 80 - uz * side * 0.5, cam[1] + uz * 80 + ux * side * 0.5], -0.12, 'Poza 38 — DN1 la benzinăria Etu (Cornu de Jos)');
    // on the deceleration lane south of the island's nose: totem on the left, canopy on the right (photo 39)
    const lat = 7.6 / 2 + 1.6, c39 = [e0[0] - ux * 12 - uz * side * lat, e0[1] - uz * 12 + ux * side * lat];
    const st = etuLm.station || { x: etuLm.entry[etuLm.entry.length - 1][0], z: etuLm.entry[etuLm.entry.length - 1][1] };
    view(c39, [(etuLm.totem.x + st.x) / 2, (etuLm.totem.z + st.z) / 2], -0.06, 'Poza 39 — benzinăria Etu: insula cu totemul și copertina');
  }
  // photos 40-41 (45.1229934 N, 25.7157007 E): Strada Pițigaia at the lane's mouth, both looking up the street
  const pitLm = geoWorld.landmarks?.find(l => l.type === 'pitigaia');
  if (pitLm && !PHOTO_VIEWS.some(v => v.pit)) {
    const view = (from, to, pitch, fov, label) => PHOTO_VIEWS.push({ pit: true, x: from[0], z: from[1], yaw: Math.atan2(-(to[0] - from[0]), -(to[1] - from[1])), pitch, fov, label });
    // in the middle of the concrete, the iron fence of no. 857 on the right (photo 40)
    view(pitLm.W(-1, -0.4), pitLm.W(-75, -0.2), 0.12, 42, 'Poza 40 — Strada Pițigaia: spre deal, gardul de fier de la nr. 857');
    // at the photos' coordinate (GPS, +-5 m), on the concrete by the lane's mouth: ditch, mesh fence and the old house
    // on the left (photo 41)
    view(pitLm.W(pitLm.pinS, Math.min(pitLm.pinO, 1.4)), pitLm.W(-60, 6.5), 0.06, 50, 'Poza 41 — Strada Pițigaia: șanțul, gardul de plasă și casa veche');
  }
  // photos 42-45: the wayside shrine at Aleea Croitorului, Strada Măgurii at the mouth of Strada Tulburii
  if (magLm && !PHOTO_VIEWS.some(v => v.mag)) {
    const view = (from, to, pitch, fov, label) => PHOTO_VIEWS.push({ mag: true, x: from[0], z: from[1], yaw: Math.atan2(-(to[0] - from[0]), -(to[1] - from[1])), pitch, fov, label });
    if (magLm.camA) view(magLm.camA.from, magLm.camA.to, -0.03, 55, 'Poza 42 — DJ100E la Aleea Croitorului: troița, oglinda');
    if (magLm.W) {
      // the Street View car on the west half going south-west (43, 44) and on the east half going north-east (45)
      view(magLm.W(-80, 1.2), magLm.W(-30, 0.6), -0.03, 55, 'Poza 43 — Strada Măgurii: canalul și mașinile parcate');
      view(magLm.W(-40, 1.2), magLm.W(3, -1.5), -0.03, 55, 'Poza 44 — Strada Măgurii spre Strada Tulburii');
      view(magLm.W(49, -1.2), magLm.W(8, 0), -0.05, 55, 'Poza 45 — Strada Măgurii la vale, gardul maro');
    }
  }
  // photos 46-50: Strada Gării by Parcul Triumf and the stadium gate, under the railway, the station square
  if (garaLm && !PHOTO_VIEWS.some(v => v.gara)) {
    const view = (from, to, pitch, fov, label) => PHOTO_VIEWS.push({ gara: true, x: from[0], z: from[1], yaw: Math.atan2(-(to[0] - from[0]), -(to[1] - from[1])), pitch, fov, label });
    const { A, B, C } = garaLm;
    // the five photos are taken with the phone's ultra-wide lens (~90 deg across, fov 59 on a 16:9 screen); the
    // camera positions come from the distances and bearings of known objects in the frames
    // heading north-west in the right lane (the park's side)
    if (A) {
      // 27 m before the park's sign; at the photos' coordinate, turning right into the stadium's paved mouth
      view(A.W(A.corner + 26, A.pk * 1.9), A.W(A.corner - 30, A.pk * 1.2), 0.02, 59, 'Poza 46 — Strada Gării: Parcul Triumf, locul de joacă');
      view(A.W(A.sg + 10, A.pk * 1.9), A.W(A.sg - 30, A.pk * 19.5), 0.0, 59, 'Poza 47 — Strada Gării: poarta Stadionului Fortuna');
    }
    // at the photo's coordinate, in the right lane
    if (B) view(B.W(414, -B.rs * 1.9), B.W(330, -B.rs * 1.9), 0.03, 59, 'Poza 48 — Strada Gării sub calea ferată: zidul și locomotiva');
    if (C) {
      // ~10 m before the junction with the loop, towards the island's big spruce
      view(C.W(77, C.ne * 1.2), [-157, -106.5], 0.03, 59, 'Poza 49 — Gara Câmpina: scuarul cu brazi');
      // at the photos' coordinate: beside the island, cars parked on both sides
      view(C.W(46, C.ne * 0.4), C.W(8, 0), 0.03, 59, 'Poza 50 — Gara Câmpina: pe lângă insula cu brazi, mașini parcate');
    }
  }
  // photos 51-53: Strada Gării by the station's water tower (ultra-wide lens, fov 59): along the street, then turning
  // left into the yard
  if (castelLm?.views && !PHOTO_VIEWS.some(v => v.castel)) {
    const view = (v, pitch, label) => PHOTO_VIEWS.push({ castel: true, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch, fov: 59, label });
    view(castelLm.views.a, 0.06, 'Poza 51 — Strada Gării: castelul de apă al gării');
    view(castelLm.views.b, 0.08, 'Poza 52 — Strada Gării: postul de transformare și castelul de apă');
    view(castelLm.views.c, 0.05, 'Poza 53 — Strada Gării: curtea și clădirea în dungi');
  }
  // photo 54: the monument at the DJ100E junction, from the east arm of Strada Centru (ultra-wide lens, fov 59)
  if (monLm?.view && !PHOTO_VIEWS.some(v => v.mon)) {
    const v = monLm.view;
    PHOTO_VIEWS.push({ mon: true, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch: 0.06, fov: 59, label: 'Poza 54 — Strada Centru: monumentul de la intersecție' });
  }
  // photo 55: down Strada Toma Cantacuzino between the guardrails (ultra-wide lens, fov 59)
  const tcLm = geoWorld.landmarks?.find(l => l.type === 'cantacuzino');
  if (tcLm?.view && !PHOTO_VIEWS.some(v => v.tc)) {
    const v = tcLm.view;
    PHOTO_VIEWS.push({ tc: true, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch: -0.07, fov: 59, label: 'Poza 55 — Strada Toma Cantacuzino: coborârea cu parapete' });
  }
  // photos 56-57: the old yard with the stripped hall, then the fork with the concrete tank (main lens, fov 32)
  const haLm = geoWorld.landmarks?.find(l => l.type === 'hala');
  if (haLm?.views && !PHOTO_VIEWS.some(v => v.hala)) {
    const view = (v, pitch, label) => PHOTO_VIEWS.push({ hala: true, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch, fov: 32, label });
    view(haLm.views.a, 0.04, 'Poza 56 — Strada Toma Cantacuzino: poarta curții și hala dezafectată');
    view(haLm.views.b, 0.0, 'Poza 57 — Strada Toma Cantacuzino: bifurcația de lângă rezervor');
  }
  // photos 58-59: the bend into Strada Gării, then along the railway yard (main lens, fov 32)
  const trLm = geoWorld.landmarks?.find(l => l.type === 'triaj');
  if (trLm?.views && !PHOTO_VIEWS.some(v => v.triaj)) {
    const view = (v, pitch, label) => PHOTO_VIEWS.push({ triaj: true, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch, fov: 32, label });
    view(trLm.views.a, 0.02, 'Poza 58 — Strada Toma Cantacuzino: cotul spre calea ferată');
    view(trLm.views.b, 0.0, 'Poza 59 — Strada Gării: de-a lungul triajului');
  }
  // photo 60: the flag by the cross, the cross edge-on beyond it (pose resected on the hill's skyline: 15.8 deg up, 54.4 deg fov)
  if (drLm?.view && !PHOTO_VIEWS.some(v => v.drapel)) {
    const v = drLm.view;
    PHOTO_VIEWS.push({ drapel: true, x: v.from[0], z: v.from[1], yaw: v.yaw, pitch: v.pitch, fov: v.fov, label: 'Poza 60 — drapelul de lângă crucea de pe deal' });
  }
  // photos 61-62 (Street View at 45.1425988 N 25.6948875 E): the DJ101R bridge, on its approach and from Strada Gării
  // under it (photo 62 resected on the abutment; photo 61 matched on where the railings start; ~7° down both)
  if (vdLm?.views && !PHOTO_VIEWS.some(v => v.vad)) {
    const view = (v, pitch, fov, label) => PHOTO_VIEWS.push({ vad: true, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch, fov, label });
    view(vdLm.views.a, -0.13, 69.6, 'Poza 61 — pe Podul Vadului (DJ101R), spre Prahova');
    if (vdLm.views.b) view(vdLm.views.b, -0.13, 72.8, 'Poza 62 — Strada Gării pe sub Podul Vadului');
  }
  // photo 63 (phone photo from a car, 45.1435469 N 25.6988803 E): the fork off Podul Vadului onto DN1 at Breaza
  const bzLm = geoWorld.landmarks?.find(l => l.type === 'breaza');
  if (bzLm?.view && !PHOTO_VIEWS.some(v => v.breaza)) {
    const v = bzLm.view;
    PHOTO_VIEWS.push({ breaza: true, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch: -0.02, fov: 67.3, label: 'Poza 63 — ieșirea de pe Podul Vadului în DN1, la Breaza' });
  }
  // photo 64 (Street View, 2024, 45.1516650 N 25.6953293 E): DN1 northbound at the Păstrăvăria Cornu welcome sign
  const psLm = geoWorld.landmarks?.find(l => l.type === 'pastravaria');
  if (psLm?.view && !PHOTO_VIEWS.some(v => v.pastravaria)) {
    const v = psLm.view;
    PHOTO_VIEWS.push({ pastravaria: true, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch: v.pitch, fov: v.fov, label: 'Poza 64 — DN1 la Păstrăvăria Cornu' });
    // photo 65 (Street View, November 2023): further on towards Cornu de Sus, through the wood
    const w = psLm.view65;
    if (w) PHOTO_VIEWS.push({ x: w.from[0], z: w.from[1], yaw: Math.atan2(-(w.to[0] - w.from[0]), -(w.to[1] - w.from[1])), pitch: w.pitch, fov: w.fov, label: 'Poza 65 — DN1 prin pădure, spre Cornu de Sus' });
  }
  // photo 66 (Street View, November 2023): DN1 northbound at the roadside restaurant, ~1.3 km past the sign
  const ppView = geoWorld.landmarks?.find(l => l.type === 'popas')?.view;
  if (ppView && !PHOTO_VIEWS.some(v => v.popas)) {
    const v = ppView;
    PHOTO_VIEWS.push({ popas: true, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch: v.pitch, fov: v.fov, label: 'Poza 66 — DN1 la restaurantul de lângă drum' });
  }
  // photo 67 (Street View, 2021, zoomed in): DN1 northbound at the red footbridge by the exit to Breaza
  const paView = geoWorld.landmarks?.find(l => l.type === 'pasarela')?.view;
  if (paView && !PHOTO_VIEWS.some(v => v.pasarela)) {
    const v = paView;
    PHOTO_VIEWS.push({ pasarela: true, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch: v.pitch, fov: v.fov, label: 'Poza 67 — DN1 la pasarela de la ieșirea spre Breaza' });
  }
  // photos 68-71 (Street View, September 2022): Strada Mihai Viteazul, from the gated house down to the junction by the footbridge
  const mvLm = geoWorld.landmarks?.find(l => l.type === 'viteazul');
  if (mvLm?.views && !PHOTO_VIEWS.some(v => v.viteazul)) {
    for (const v of mvLm.views) PHOTO_VIEWS.push({ viteazul: v.n, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch: v.pitch, fov: v.fov, label: v.label });
  }
  // photo 72 (Street View, June 2022): the exit's last metres before the junction, the footbridge's east flight
  const v72 = geoWorld.landmarks?.find(l => l.type === 'pasarela')?.view72;
  if (v72 && !PHOTO_VIEWS.some(v => v.pasarela72)) PHOTO_VIEWS.push({ pasarela72: true, x: v72.from[0], z: v72.from[1], yaw: Math.atan2(-(v72.to[0] - v72.from[0]), -(v72.to[1] - v72.from[1])), pitch: v72.pitch, fov: v72.fov, label: 'Poza 72 — ieșirea spre Breaza, scara pasarelei' });
  // photos 73-76 (Street View, June 2022): the painted church by the cemetery, its gate tower, the school yard
  const biLm = geoWorld.landmarks?.find(l => l.type === 'biserica');
  if (biLm?.views && !PHOTO_VIEWS.some(v => v.biserica)) {
    for (const v of biLm.views) PHOTO_VIEWS.push({ biserica: v.n, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch: v.pitch, fov: v.fov, label: v.label });
  }
  // photos 78-83 (Street View, October 2024 / June 2022): Str. Uzinei from the Primăria up to the STOP junction, Strada Bisericii
  const uzLm = geoWorld.landmarks?.find(l => l.type === 'uzinei');
  if (uzLm?.views && !PHOTO_VIEWS.some(v => v.uzinei)) {
    for (const v of uzLm.views) PHOTO_VIEWS.push({ uzinei: v.n, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch: v.pitch, fov: v.fov, label: v.label });
  }
  // photos 84-86 (the user's, summer morning): the oil wells in the wood (ultra-wide lens, fov 59), the gravel road to
  // them (main lens, from the car)
  if (soLm?.views && !PHOTO_VIEWS.some(v => v.sonda)) {
    for (const v of soLm.views) PHOTO_VIEWS.push({ sonda: v.n, x: v.from[0], z: v.from[1], yaw: Math.atan2(-(v.to[0] - v.from[0]), -(v.to[1] - v.from[1])), pitch: v.pitch, fov: v.fov, label: v.label });
  }
  // the user's clip IMG_0725 (an iPhone's 3x lens, 27.5 deg on its long side): the lane through the wood above the meadow,
  // 1 km from Strada Măgurii, the man 15 m ahead, the three ~80 m on (fitted to their places in its first frame,
  // geo/urcus.js); it also sets the clip's hour and sky and its moment (hikers.js)
  if (!PHOTO_VIEWS.some(v => v.clip)) {
    const c = laneAt(...CLIP.cam), m = laneAt(...CLIP.man), y = world.groundHeight(c.x, c.z) + CLIP.eye, ym = world.groundHeight(m.x, m.z);
    PHOTO_VIEWS.push({ clip: true, x: c.x, z: c.z, yaw: Math.atan2(-(m.x - c.x), -(m.z - c.z)) - 0.003, pitch: Math.atan2(ym - y, Math.hypot(m.x - c.x, m.z - c.z)) + 4.15 * Math.PI / 180, fov: 27.5, label: 'Clipul IMG_0725 — ulița prin pădure, 16:11' });
  }
  // the ATV of the hill of the cross: standing beside it (F to get on)
  if (atv && !PHOTO_VIEWS.some(v => v.atv)) {
    const d = atv.doorPos(-1), bx = d.x + Math.sin(atv.h) * 2.2, bz = d.z + Math.cos(atv.h) * 2.2;
    PHOTO_VIEWS.push({ atv: true, x: bx, z: bz, yaw: Math.atan2(-(atv.x - bx), -(atv.z - bz)), pitch: -0.12, fov: 70, label: 'ATV — ATV-ul de pe dealul crucii (F: urcă)' });
  }
  // the Maybach past the clip's scene: seen from the lane ahead of it, three-quarters from the front (F to get in)
  if (maybach && !PHOTO_VIEWS.some(v => v.maybach)) {
    const fx = -Math.sin(maybach.h), fz = -Math.cos(maybach.h), lx = -Math.cos(maybach.h), lz = Math.sin(maybach.h);
    const bx = maybach.x + fx * 7 + lx * 3.2, bz = maybach.z + fz * 7 + lz * 3.2, by = world.groundHeight(bx, bz) + 1.6;
    PHOTO_VIEWS.push({ maybach: true, x: bx, z: bz, yaw: Math.atan2(-(maybach.x - bx), -(maybach.z - bz)), pitch: Math.atan2(world.groundHeight(maybach.x, maybach.z) + 0.8 - by, Math.hypot(maybach.x - bx, maybach.z - bz)), fov: 60, label: 'Maybach — Mercedes-Maybach GLS 600 negru, după scena drumeților (F: urcă)' });
  }
  $('views').innerHTML = PHOTO_VIEWS.map((v, i) => `<button data-view="${i}">${i + 1}. ${v.label.split('—')[1]}</button>`).join('');
  $('views').addEventListener('click', (e) => {
    const i = e.target.dataset.view; if (i === undefined) return;
    gotoView(+i); begin();
  });

  const gotoView = (i) => {
    const v = PHOTO_VIEWS[i];
    if (mode === 'car') exitCar(true);
    player.setPose(v.x, v.z, v.yaw, v.pitch);
    photoFov = v.fov ? { fov: v.fov, x: v.x, z: v.z } : null;
    camera.fov = v.fov ?? baseFov(); camera.updateProjectionMatrix();
    hud.toast(v.label);
    if (v.clip) { setHour(CLIP_HOUR); setWeather('senin'); hikers.atClip(); }
  };

  const nearestCar = () => {
    let best = null, bd = 2.6;
    for (const v of vehicles) {
      if (v.remote) continue;                               // (a friend drives it: J rides along)
      if (Math.abs(v.car.group.position.y - player.pos.y) > 2.5) continue;   // (V95: not the one on the bridge overhead, nor the one under it)
      for (const side of [-1, 1]) {
        const d = v.doorPos(side);
        const dist = Math.hypot(d.x - player.pos.x, d.z - player.pos.z);
        if (dist < bd) { bd = dist; best = v; }
      }
    }
    return best;
  };
  const enterCar = (v) => {
    mode = 'car'; active = v; tunerStop = 0;
    v.brushed = freshSnow;                                             // (V114: the snow off it, till it snows again: cars.js cap)
    noSignal = noSignalZone(v.x, v.z); signalT = 0;                      // (the navigation starts up where you are)
    if ((night > 0.5 || storm > 0.3) && !v.lightsOn) v.setLights(true);   // (headlights on at night and in a gale)
    audio.door();
    orbit.yaw = 0; orbit.pitch = 0.18;
    cockpitLook.yaw = 0; cockpitLook.pitch = 0;
    hud.toast(v.name + ' — W/S accelerație/frână, A/D volan, Space frână de mână, V cameră, F coboară');
  };
  const exitCar = (force = false) => {
    if (!active) return;
    if (!force && Math.abs(active.speed) > 3) { hud.toast('Oprește mașina ca să cobori'); return; }
    // (V95) out at the car's own level: under a bridge you were put on its deck, getting out (the ground asked for
    // without a height is the highest there)
    const yCar = active.car.group.position.y + 1;
    for (const side of [-1, 1]) {
      const d = active.doorPos(side);
      player.setPose(d.x, d.z, active.h, 0, yCar);
      player.collide();
      if (Math.hypot(player.pos.x - d.x, player.pos.z - d.z) < 0.3) break;
    }
    player.pos.y = world.groundHeight(player.pos.x, player.pos.z, yCar);
    audio.door();
    active.vx *= 0.2; active.vz *= 0.2;
    active.car.glass.opacity = 0.86;
    active.car.cabin?.update(active, false);
    if (active.car.rider) active.car.rider.visible = false;
    mode = 'foot'; active = null;
  };

  // ---------- the forest scene ----------
  // It happens only at 23:30 under an overcast sky, live in the clearing by the cross (forest.js): you walk up to it.
  // K (or the menu's button) takes you to the edge of the clearing, then too.
  const SCENE_HOUR = 23.5, SCENE_WEATHER = 'innorat';
  const sceneTime = () => hour === SCENE_HOUR && weatherKey === SCENE_WEATHER;
  // the clip on the lane up to the cross: at its hour, on a clear afternoon
  const CLIP_HOUR = 16 + 11 / 60;
  const clipTime = () => hour === CLIP_HOUR && weatherKey === 'senin';
  const forestSound = (n, d) => {
    const k = Math.min(1, Math.max(0.04, 5 / Math.max(d, 1)));            // fainter with the distance
    if (n === 'shriek') audio.shriek(k); else if (n === 'thud') audio.thud(k); else if (n === 'growl') audio.bear(false, d); else audio.rustle(n === 'rustle-big' ? 9 : 4, k);
  };
  // ---------- multiplayer: riding along, going to the friend ----------
  const ride = (car, who) => {
    if (mode === 'car') exitCar(true);
    if (player.noclip) player.setNoclip(false);
    riding = car; rideLook.yaw = 0; rideLook.pitch = 0;
    car.car.glass.opacity = 0.12;
    audio.door();
    hud.toast(`Ești pasager lângă ${who} — mouse: privești, F: cobori`, 4);
  };
  const unride = (msg) => {
    const car = riding; if (!car) return;
    riding = null;
    car.car.glass.opacity = 0.86;
    const d = car.doorPos(1);
    player.setPose(d.x, d.z, car.h, 0); player.collide();
    player.pos.y = world.groundHeight(player.pos.x, player.pos.z);
    audio.door();
    if (msg) hud.toast(msg, 3);
  };
  // J: to the nearest friend - into their car beside them if they drive, else next to them, facing them
  const joinFriend = () => {
    const fr = others.list(mp, pos0())[0];
    if (!fr) { hud.toast(mp.room ? 'Niciun prieten în joc acum (camera „' + mp.code + '”)' : 'Multiplayer oprit (Meniu)', 3); return; }
    const st = fr.r.now, car = st.v ? others.byKey.get(st.v) : null;
    if (st.f === 1 && car && car.remote === fr.r.peer) { if (riding !== car) ride(car, fr.name); return; }
    if (riding) unride(null);
    if (mode === 'car') exitCar(true);
    if (player.noclip) player.setNoclip(false);
    let x = st.p[0] - Math.sin(st.a[0]) * 2, z = st.p[2] - Math.cos(st.a[0]) * 2, yaw = st.a[0] + Math.PI;
    if (car) { const d = car.doorPos(-1); x = d.x - Math.sin(car.h + Math.PI / 2) * 1.2; z = d.z - Math.cos(car.h + Math.PI / 2) * 1.2; yaw = Math.atan2(-(car.x - x), -(car.z - z)); }
    player.setPose(x, z, yaw, 0); player.collide();
    hud.toast('Lângă ' + fr.name, 2);
  };
  // who came, who left (a line in the corner)
  const mpSeen = new Map();
  let mpStatusT = 0;

  const goToForest = () => {
    if (!sceneTime()) { hud.toast('Scena din pădure are loc doar la ora 23:30, pe vreme înnorată (O schimbă ora, T vremea)', 4.5); return; }
    if (!forest.arm()) { hud.toast('Scena din pădure se pregătește (câteva secunde)…', 3); return; }
    if (mode === 'car') exitCar(true);
    if (player.noclip) player.setNoclip(false);
    const v = forest.viewpoint();
    player.setPose(v.x, v.z, v.yaw, -0.05);
    if (!flashlight.on) flashlight.set(true);
    hud.toast('Luminișul din pădurea de lângă cruce, 23:30. Apropie-te…', 4);
  };
  for (const id of ['cineBtn', 'cineBtn2']) $(id).addEventListener('click', () => { begin(); goToForest(); });

  // ---------- main loop ----------
  const clock = new THREE.Timer();
  let roadName = null;
  const pos0 = () => (mode === 'car' && active ? active.car.group.position : player.pos);
  // how far one sees (Koschmieder: 2 % contrast) in the weather's haze, without its gusts
  const visibility = () => visibilityOf(baseFog);
  geoWorld.update(camera.position, visibility());
  let t = 0, frameNo = 0;
  const focus = new THREE.Vector3();
  const tmpV = new THREE.Vector3();
  let lastFrameAt = 0;
  renderer.setAnimationLoop(() => {
    perf.begin();
    // (V113) the real time between frames: the GoPro's drawing scale follows it (post.js goproFrame)
    { const now = performance.now(); if (lastFrameAt) post.goproFrame(now - lastFrameAt); lastFrameAt = now; }
    if (++gpuCheck % 150 === 75) {
      const bad = renderer.info.programs.find(p => p.diagnostics && !p.diagnostics.runnable && !p.gaveUp);
      if (bad) { bad.gaveUp = true; cutShadow('a shader the card would not link (' + (bad.name || 'unnamed') + ')'); }
    }
    clock.update();
    const dt = Math.min(0.05, clock.getDelta());
    t += dt;
    WIND.time.value = t;
    geoWorld.tick(t, camera.position);                     // the landmarks' moving parts (the oil wells' pumping units)
    if (shedLm) {
      // the lantern (~2000 K, a steady flame that breathes a little) and the stove's glow through its draught slots: lit
      // night and day (a shepherd keeps them going in winter), their light counting most in the dark; off far away
      const near = Math.hypot(camera.position.x - shedLm.x, camera.position.z - shedLm.z) < 140 ? 1 : 0;
      const fl = 0.88 + 0.07 * Math.sin(t * 8.3 + Math.sin(t * 2.1) * 1.6) + 0.04 * Math.sin(t * 21.7 + 0.7);
      const fi = 0.82 + 0.12 * Math.sin(t * 3.7 + Math.sin(t * 1.3)) + 0.06 * Math.sin(t * 11.3);
      SHED_LAMPS.uLampColor.value[0].set(1, 0.66, 0.34).multiplyScalar(3.2 * fl * (0.7 + 0.3 * night) * near);
      SHED_LAMPS.uLampColor.value[1].set(1, 0.42, 0.14).multiplyScalar(1.5 * fi * (0.35 + 0.65 * night) * near);
      shedLm.glow.lamp.emissiveIntensity = near * (0.25 + 0.35 * night) * fl;
      shedLm.glow.flame.color.setRGB(1, 0.77, 0.42).multiplyScalar(near * (1.8 + 1.6 * night) * fl);
      shedLm.glow.fire.emissiveIntensity = near * (1.2 + 1.8 * night) * fi;
    }
    if (campfire) {
      campfire.update(dt, camera.position, { night, rain: RAIN.uRain.value, wind: STORM.uWind.value, heat: post.heat, camera });
      if (campfire.pops !== firePops) { firePops = campfire.pops; audio.firePop(campfire.audible(camera.position)); }    // (the wood popping, with its sparks)
    }
    // the far relief (terrain.js FAR) in the map's light and haze
    // the sun (by night the moon) behind the land's own horizon where you are (geo/index.js landHorizon: the hills, the
    // far relief, the Earth's curve): its direct light gone, the sky's left - in the valley the street goes into the
    // western hill's shade while the sun still lights the hills to the east (the far relief keeps its light); worked
    // out again every 20 m, the disk (0.53 deg) going behind the ridge over half a degree
    if (occStale || camera.position.distanceToSquared(occAt) > 400) {
      occAt.copy(camera.position);
      const el = apparentEl(night > 0.5 ? moonInfo.el : sunInfo.el), hz = landHorizon(occAt.x, occAt.y, occAt.z, sunDir);
      occTarget = THREE.MathUtils.smoothstep(el - hz, -0.27, 0.27);
      if (occStale) sunOcc = occTarget;
      occStale = false;
    }
    sunOcc += (occTarget - sunOcc) * Math.min(1, dt * 2);
    sun.intensity = sunBase * sunOcc;
    FAR.uSunDir.value.copy(sunDir); FAR.uSunCol.value.copy(sun.color).multiplyScalar(sunBase);
    FAR.uSky.value.copy(hemi.color).multiplyScalar(hemi.intensity); FAR.uGround.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity);
    FAR.uFogCol.value.copy(scene.fog.color); FAR.uFogDensity.value = scene.fog.near; FAR.uFogH.value = scene.fog.far; FAR.uSnow.value = SNOW.uSnow.value;
    // the wind: a breeze, or in a blizzard the crivăț from the north-east, ~15 m/s gusting between ~8 and ~22 m/s (to
    // ~80 km/h) and veering a little; in a squall (rafale) ~6-9 m/s between bursts that come every half minute or so,
    // rise in a couple of seconds to ~20-23 m/s (~80 km/h) and blow for 5-10 s, veering with them, the heaviest rain
    // riding in on them. The air's travel is summed up frame by frame (the flakes and the drops ride it, rain.js)
    storm = damp(storm, stormTarget, 0.5, dt);
    blizzard = damp(blizzard, snowFall > 0 ? stormTarget : 0, 0.5, dt);
    let burst = 0;
    if (squall) {
      burst = THREE.MathUtils.smoothstep(vn1(t * 0.085 + 9), 0.42, 0.8);
      // (V118) a severe storm: its bursts to ~30 m/s (~110 km/h, galeBase 14), and as it comes the gust front - a few
      // seconds in, the wind jumps to the bursts' strength and blows so for ~15 s (the outflow of the storm's
      // downdraught running ahead of its rain)
      if (severe) {
        frontT ??= t;
        burst = Math.max(burst, THREE.MathUtils.smoothstep(t - frontT, 4, 7) * (1 - THREE.MathUtils.smoothstep(t - frontT, 18, 25)));
      }
      gust = 0.55 + (severe ? 1.55 : 1.25) * burst + 0.2 * vn1(t * 1.2 + 7) + 0.12 * vn1(t * 3.1 + 2);
    } else gust = 0.55 + 0.6 * vn1(t * 0.35) + 0.3 * vn1(t * 1.4 + 17);
    {
      const ang = galeAng + (vn1(t * 0.12 + 5) - 0.5) * 0.5 * storm + (squall ? (vn1(t * 0.3 + 11) - 0.5) * 0.5 * burst : 0);   // (blizzard: world -z = south-west)
      windSpeed = (1 - storm) * 0.55 * (0.6 + 0.8 * vn1(t * 0.2 + 3)) + storm * galeBase * gust;
      STORM.uWind.value.set(Math.cos(ang) * windSpeed, Math.sin(ang) * windSpeed);
      STORM.uWindOff.value.addScaledVector(STORM.uWind.value, dt);
      AIR_FOG.y += STORM.uWind.value.x * dt; AIR_FOG.z += STORM.uWind.value.y * dt;     // (the fog's patches drift on the air)
      // (or in a squall the sheets of rain its gusts drive along: the fog chunk above, and the streaks on the same air)
      AIR_FOG.x = fogMode || (squall ? 0.85 * storm : 0); AIR_FOG.w = fogMode ? 0 : 10 + galeAng;
      RAIN.uAirOff.value.set(AIR_FOG.y, AIR_FOG.z);
      STORM.uStorm.value = blizzard; STORM.gust = storm > 0.01 ? gust : 1; STORM.gale = squall ? storm : 0; STORM.burst = burst;
      // the trees: the breeze (its own slow ups and downs) or the gale with its gusts; the gusts running through the
      // woods are the shader's (twGust), carried along by the wind (uTwOff)
      const want = windPick >= 0 ? WIND_PICKS[windPick][0] : (1 - storm) * breeze * (0.8 + 0.4 * vn1(t * 0.03 + 21)) + storm * galeBase * Math.min(gust, 1.8);
      treeWind = damp(treeWind, want, 1.5, dt);
      TWIND.uTwSpeed.value = treeWind;
      TWIND.uTwDir.value.set(Math.cos(ang), Math.sin(ang));
      TWIND.uTwOff.value.addScaledVector(TWIND.uTwDir.value, treeWind * dt);
      // the clouds' shadows drift with the wind at the clouds' height, a few times the breeze's (lighting.js CLOUD_SH)
      const cloudV = 4 + 1.6 * treeWind;
      CLOUD_SH.x += Math.cos(ang) * cloudV * dt; CLOUD_SH.y += Math.sin(ang) * cloudV * dt;
      TWIND.uTwCam.value.copy(camera.position);
      WIND.strength.value = clamp(0.4 + 0.24 * treeWind, 0.4, 3.4);      // (the grass, the weeds, the hedges: materials.js addWind)
      if (baseFog) scene.fog.near = baseFog * (1 + storm * (gust - 1) * 0.6);   // (white curtains with every gust)
    }
    sky.material.uniforms.uTime.value = t;
    cloudsNow(false);
    snowRoofs.update(camera.position);
    icicles.update(camera.position, snowRoofs.group.visible, THREE.MathUtils.smoothstep(SNOW.uSnowDepth.value, 0.08, 0.25));
    // the clouds' shadows: only separate cumulus in sunshine cast them (an overcast deck's light is all diffuse); not on
    // the lowest setting (a computed cloud field in every lit pixel)
    CLOUD_SH.z = cloudLevel(sky.material.uniforms.uCover.value);
    CLOUD_SH.w = Q.label === 'Scăzută' ? 0 : 0.85 * sky.material.uniforms.uCumulus.value * THREE.MathUtils.smoothstep(sunDir.y, 0.03, 0.15);

    let prompt = '';
    if (!paused) {
      if (input.hit('KeyK')) goToForest();
      if (input.hit('KeyP')) screenshot();
      if (input.hit('KeyY')) { wearGlasses(!glasses.want); hud.toast(glasses.want ? 'Ochelari tactici puși (Y îi scoate)' : 'Ochelari tactici scoși (Y îi pune la loc, șterși)', 2.5); }
      // (V118) the body camera on your chest (H): on, or back to the eyes (from the GoPro: over to it)
      if (mode !== 'car' && input.hit('KeyH')) {                 // (in a car H is the horn: the camera stays as it is)
        const on = !(gopro && bodycam);
        setGoPro(on, true);
        hud.toast(on ? 'Cameră de corp pe piept: lentilă de 160°, imagine de cameră de corp (H o oprește)' : 'Camera de corp oprită: vezi cu ochii tăi', 3);
      }
      if (input.hit('KeyM')) {
        setGoPro(!gopro || bodycam);
        const lensName = GOPRO_LENSES[post.goproLens].name;
        hud.toast(!gopro ? 'GoPro oprită: vezi cu ochii tăi' : `GoPro pe cască, pe partea dreaptă: ${lensName}${goproLite ? (goproLite > 1 ? ', cel mult 2.7K: placa video n-a ținut 4K' : ', cel mult 4K: placa video n-a ținut 5.3K') : ''} (M o oprește, „,” schimbă lentila)`, 3);
      }
      // (V113) the GoPro's lens: Max HyperView 177°, 158° (as V105-V112), Wide 133°
      if (gopro && input.hit('Comma')) hud.toast('GoPro: lentila ' + post.setGoProLens(post.goproLens + 1).name + ' (rezoluție adaptivă după FPS)', 2.5);
      if (input.hit('KeyG')) { perf.set(!perf.on); store.set('perf', perf.on); hud.toast(perf.on ? 'Contor de performanță: FPS, timpul CPU și GPU al unui cadru, desenări (G îl ascunde)' : 'Contor de performanță ascuns', 3); }
      if (input.hit('KeyT')) { setWeather(WEATHER_ORDER[(WEATHER_ORDER.indexOf(weatherKey) + 1) % WEATHER_ORDER.length]); hud.toast('Vremea: ' + WEATHER[weatherKey].label); }
      // B: the wind - after the weather, or a speed of the Beaufort scale
      if (input.hit('KeyB')) {
        windPick = windPick + 1 >= WIND_PICKS.length ? -1 : windPick + 1;
        store.set('wind', windPick);
        hud.toast('Vântul: ' + (windPick < 0 ? `după vreme (acum ~${Math.round(treeWind)} m/s)` : WIND_PICKS[windPick][1]), 3.5);
      }
      if (input.hit('KeyO')) {
        const opts = hourOptions(), i = opts.findIndex(([v]) => v === (golden ?? hour));
        setHour(opts[(i + 1) % opts.length][0]);
        hud.toast(night > 0.5 ? `Ora ${hourLabel(hour)} · noapte, lună plină la ${Math.round(moonInfo.el)}°${horror ? ' · furtună: ursul a ieșit pe dealul crucii' : ''}` : `Ora ${hourLabel(hour)}${golden ? ' · ' + GOLD[golden] : ''} · soarele la ${Math.round(sunInfo.el)}° deasupra orizontului${sunOcc < 0.5 ? ', după deal' : ''}`, 3.5);
      }
      // J: to the friend (multiplayer)
      if (input.hit('KeyJ')) joinFriend();
      // N: noclip, free flight to look around the map quickly (from a car too: you step out first)
      if (input.hit('KeyN')) {
        if (riding) unride(null);
        if (mode === 'car') exitCar(true);
        if (mode === 'foot') {
          player.setNoclip(!player.noclip);
          hud.toast(player.noclip ? 'Noclip pornit — zbori liber: Space sus, C jos, Shift rapid (N oprește)' : 'Noclip oprit');
        }
      }
      if (mode === 'foot' && riding) {
        // a passenger in the friend's car: the view from the seat beside them (set once their car has moved, below)
        prompt = 'F — coboară';
        if (input.hit('KeyF') || input.hit('KeyE')) unride(null);
        else if (riding.remote === null || riding.remote === undefined) unride('Prietenul a coborât din mașină');
      } else if (mode === 'foot') {
        for (let i = 0; i < PHOTO_VIEWS.length; i++) if (input.hit('Digit' + ((i + 1) % 10))) { if (riding) unride(null); gotoView(i); }
        if (input.hit('KeyL')) { flashlight.set(!flashlight.on); hud.toast(flashlight.on ? 'Lanterna aprinsă' : 'Lanterna stinsă'); }
        if (!bunker?.climbUpdate(dt, player, camera)) player.update(dt, input, audio, sens());   // (V126: on the post's ladder, it moves you)
        // (V115) where your feet go deep into the snow your body ploughs it aside: it takes your shape (snowtrail.js)
        if (!player.noclip && printing()) {
          const s = snowProbe.at(player.pos.x, player.pos.z, _sB), flat = !!(player.sl || player.sup);
          if (s && (s.sink > 0.28 || (flat && s.sink > 0.08))) trail.body(player.pos, player.yaw, s.sink, pressOf(s), flat);
          else trail.bodyAt.p = null;
        }
        // a dog right next to you wins over a car parked beyond the fence (nothing to use while flying)
        const dog = player.noclip ? null : dogs.nearest(player.pos.x, player.pos.z);
        const near = dog || player.noclip ? null : nearestCar();
        const fire = !dog && !player.noclip && campfire?.near(player.pos.x, player.pos.z);
        const sg = !dog && !fire && !player.noclip ? shedGun() : null;
        let rc = null;
        const gunP = player.noclip ? null : glock?.pickup(camera, input);
        let tunP = null, bkP = null, mgP = null, csP = null;
        if (gunP === '') hud.toast('Ai luat Glock 18-ul: clic stânga trage, clic dreapta ochește, R reîncarcă, X automat / foc cu foc, Q îl pui deoparte. Modul shooter: Shift de două ori - sprint tactic, C din fugă - alunecare (de două ori: pe spate), V cu clic dreapta (sau Z) - Tac-Stance, V - lovitură, I - inspectezi. Poligonul e pe pajiștea de lângă cruce', 9);
        else if (gunP) prompt = gunP;
        else if ((tunP = player.noclip ? null : tuner.pickup(camera, input, dog)) === '') hud.toast('Ai luat autotunerul. Urcă la volanul oricărei mașini, oprește-o și apasă U: laptopul îi citește ECU-ul, îi modifici hărțile și i le scrii înapoi', 8);
        else if (tunP) prompt = tunP;
        else if ((bkP = player.noclip || !bunker ? null : bunker.interact(camera, input, player, openSystem)) !== null) { if (bkP) prompt = bkP; }
        else if ((mgP = player.noclip ? null : megafon.interact(camera, input, player)) !== null) { if (mgP) prompt = mgP; }
        else if ((csP = player.noclip ? null : castles.interact(camera, input, player)) !== null) { if (csP) prompt = csP; }   // (V134: the keep's door, the portcullis)
        else if (player.sup && player.sup.up < 0) prompt = 'Space / C — te ridici';
        else if (dog) {
          prompt = 'E — mângâie câinele';
          if (input.hit('KeyE') || input.hit('KeyF')) { dogs.pet(dog); share.petted(mp, dogs.dogs.indexOf(dog)); hud.toast('Câinele dă fericit din coadă'); }
        } else if (fire) {
          prompt = campfire.lit ? 'E — stinge focul' : 'E — aprinde focul';
          if (input.hit('KeyE') || input.hit('KeyF')) {
            if (campfire.lit) audio.fireOut(campfire.audible(camera.position));
            campfire.set(!campfire.lit); share.lit(mp, campfire.lit);
            hud.toast(campfire.lit ? (RAIN.uRain.value > 0.3 ? 'Focul se aprinde greu în ploaie, dar prinde' : 'Focul prinde: întâi surcelele, apoi lemnele') : 'Ai stins focul: jarul mai mocnește o vreme');
          }
        } else if (sg) {
          // (V119) E takes it off the wall (or puts the one in your hands back on its hooks), F its data
          const gi = shedLm.arms.indexOf(sg), mine = longGuns.held === gi;
          prompt = (mine ? 'E — pune ' + sg.name + ' înapoi pe perete' : 'E — ia ' + sg.name) + ' · ' + sg.cal + ' · F — datele';
          if (input.hit('KeyE')) { if (mine) longGuns.putBack(); else { longGuns.take(gi); if (glock) glock.want = false; hud.toast(sg.name + ' în mâini: clic dreapta ochești, clic stânga tragi, R reîncarci, Q o pui pe umăr (și scoți Glock-ul)', 5); } }
          else if (input.hit('KeyF')) hud.toast(sg.info, 10);
        } else if ((rc = relayControl())) {
          prompt = (rc.key === 'IG' || rc.key === 'IP' ? RELAY_TXT[rc.key](relayLm.state[rc.key]) : RELAY_TXT.ph(rc.key, relayLm.state[rc.key])) + ' · F — despre post';
          if (input.hit('KeyE')) relayUse(rc);
          else if (input.hit('KeyF')) hud.toast('Post de transformare aerian PTA 20/0,4 kV, 100 kVA, pe un stâlp: linia de 20 kV sus, siguranțele de medie tensiune și descărcătoarele, transformatorul, iar jos cutia de distribuție (poliester armat cu fibră de sticlă, IP 54): întreruptorul general de 160 A, contorul, siguranțele MPR ale plecărilor, câte una pe fază, și blocul iluminatului public. O casă e racordată monofazat, pe una din cele 3 faze', 12);
        } else if (relayNear()) {
          prompt = 'Uită-te la o manetă: întreruptorul general, siguranțele L1 / L2 / L3, iluminatul public';
        } else if (near) {
          prompt = 'F — urcă în ' + near.name;
          if (input.hit('KeyF') || input.hit('KeyE')) enterCar(near);
        }
      } else {
        const ax = input.axis();
        const ctl = tuner.open ? { throttle: 0, steer: 0, handbrake: true } : { throttle: -ax.y, steer: ax.x, handbrake: input.down('Space') };
        // (V94) the autotuner, from the driver's seat of a car standing still
        // (its prompt for the first seconds of a stop, not at every red light for as long as it lasts)
        tunerStop = active && Math.abs(active.speed) < 0.5 ? tunerStop + dt : 0;
        if (tuner.owned && active && !tuner.open && tunerStop > 0) { if (tunerStop < 7) prompt = 'U — autotuner: citește și modifică ECU-ul'; if (input.hit('KeyU')) openTuner(); }
        else if (input.hit('KeyU') && !tuner.open) hud.toast(tuner.owned ? 'Oprește mașina ca să conectezi autotunerul' : 'Nu ai autotunerul: e pe scara casei, lângă câine', 3);
        if (input.hit('KeyF') || input.hit('KeyE')) exitCar();
        if (input.hit('KeyL')) active?.setLights(!active.lightsOn);
        if (input.hit('KeyV')) { camMode = camMode === 'chase' ? 'cockpit' : 'chase'; store.set('camMode', camMode); }
        hornOn = input.down('KeyH');
        active?.update(dt, ctl);
        // the instruments: the needles follow the speed and the revs; the dials lit with the headlights, or at night
        if (active) {
          const lost = noSignalZone(active.x, active.z);
          if (lost !== noSignal) { signalT += dt; if (signalT > (lost ? 1 : 3)) { noSignal = lost; signalT = 0; } } else signalT = 0;
        }
        active?.car.cabin?.update(active, true, active.lightsOn || night > 0.5 ? 1 : 0, noSignal);
        if (active && active.impact > 2.5) { audio.crash(active.impact); shake = Math.min(0.35, active.impact * 0.03); }
        // (V93) back on the ground after a jump: the thump and the jolt, by how fast it came down
        if (active && active.landing > 1.2) { wheelFX.land(active, active.landing, { wet: RAIN.uWet.value, snow: SNOW.uSnow.value }); audio.carLand(active.landing); shake = Math.max(shake, Math.min(0.3, active.landing * 0.035)); }
        if (active) active.landing = 0;
      }
      // the pistol in your hands (on foot only: put away in a car, while riding or flying)
      longGuns.update({ dt, camera, input, player, foot: mode === 'foot' && !riding && !player.noclip, bodycam });
      glock?.update({ dt, camera, input, player, foot: mode === 'foot' && !riding && !player.noclip, snow: SNOW.uSnow.value, bodycam });
      // (V119) a long gun in your hands keeps the Glock in its holster; slung (Q), the Glock comes out
      if (longGuns.held >= 0 && longGuns.want) { if (glock) glock.want = false; player.armed = true; player.gunBusy = player.gunBusy || longGuns.busy; }
      ammoEl.style.display = longGuns.held >= 0 && longGuns.want && !bodycam ? 'block' : 'none';
      if (longGuns.held >= 0) ammoEl.textContent = longGuns.hudText ?? '';
      // (V121) the cigar: Tab takes it out (a new one when it is finished) and puts it up before you or down at your
      // side; up, the guns are put away (Q brings a gun out and the cigar down)
      const onFoot = mode === 'foot' && !riding && !player.noclip;
      if (onFoot && input.hit('Tab')) {
        const r = cigar.toggle();
        if (cigar.raised) { if (glock) glock.want = false; if (longGuns.held >= 0) longGuns.want = false; }
        if (r === 'new') hud.toast('Ai scos un trabuc din cutie și i-ai tăiat capul. Ține clic stânga: prăjești vârful la flacără; apoi ține și clic dreapta - tragi până se aprinde', 7);
      }
      if (cigar.raised && ((glock?.want && glock.owned) || (longGuns.held >= 0 && longGuns.want))) cigar.raised = false;
      {
        const ws = treeWind * 0.6 * (1 - shelter) * (0.85 + 0.3 * vn1(t * 0.9 + 3));
        cigWind.set(TWIND.uTwDir.value.x * ws, TWIND.uTwDir.value.y * ws);
      }
      cigar.update(dt, { input, player, camera, foot: onFoot, wind: cigWind, rain: RAIN.uRain.value, hud, bodycam });
      cigEl.style.display = cigar.has && (cigar.raised || cigar.lit) && !bodycam ? 'block' : 'none';
      if (cigar.has) cigEl.textContent = cigar.status;
      tuner.update(dt);
      // (V128) the post: the hatch, the door, its power (the commune's transformer station - its main switch and phase L2
      // - else the UPS and the generator), its lights, the system's screens; the system; the cars' alarms it set off
      if (bunker) bunker.update(dt, { camera, player, mains: relayLm ? !!(relayLm.state.IG && relayLm.state.L2) : true, draw: (n, g, w, h) => veghe.drawScreen(n, g, w, h), clock: veghe.clock() });
      if (bunker?.built && !camsMade) { makeCams(); veghe.setup(); }
      veghe.update(dt);
      megafon.update(dt, camera, { muffle: bunker?.inside ? 0.04 : mode === 'car' ? 0.5 : 1 });
      // (V130) the portal and the world beyond it: its opening (real time), a step through it, the dark pass on while
      // that world can show (no cost otherwise), its embers, its lightning (crimson, with thunder after the distance's
      // delay), its sound
      DW.uniforms.uDTime.value = t;
      portal.night = night;
      const pev = portal.update(dt, camera);
      if (pev) portalQueue.push(pev);
      if (portalQueue.length && !portalLoading.active) { portalQueue.shift(); crossPortal(DW.world === 0); }   // (each step through it turns the world over)
      const vev = dreamPortal.update(dt, camera, night);
      if (vev) dreamQueue.push(vev);
      if (dreamQueue.length && !portalLoading.active) { dreamQueue.shift(); crossDream(DW.world === 0); }
      if (!dreamHint && DW.world !== 1 && Math.hypot(camera.position.x - DW.uniforms.uVPortalC.value.x, camera.position.z - DW.uniforms.uVPortalC.value.z) < 30) {
        dreamHint = true;
        hud.toast('Portalul de vis: treci prin el ca să intri în Țara Viselor', 6);
      }
      if (DW.world === 1 && !paused && (darkFlashT -= dt) <= 0) {
        darkFlashT = 7 + Math.random() * 18; darkFlash = 1;
        const km = 0.6 + Math.random() * 2.4;
        audio.thunder(km * 1000 / 343, km);
      }
      darkFlash = Math.max(0, darkFlash - dt * 2.2);
      DW.uniforms.uDFlash.value = darkFlash > 0 ? darkFlash * (0.65 + 0.35 * Math.sin(t * 47)) : 0;
      if (audio.ctx) { darkAudio.attach(); darkAudio.update(dt, { camera, portal: { pos: DW.uniforms.uDPortalC.value, normal: DW.uniforms.uDPortalN.value, openness: portal.openness }, world: DW.world === 1 ? 1 : 0 }); }   // (V135: the dream world is not the dark one)
      if (audio.ctx) dreamAudio.update(dt, { camera, portal: { pos: DW.uniforms.uVPortalC.value, openness: dreamPortal.openness }, world: DW.world, whales: dreamLife.whales.list });
      if (!portalHint && Math.hypot(camera.position.x - DW.uniforms.uDPortalC.value.x, camera.position.z - DW.uniforms.uDPortalC.value.z) < 30) {
        portalHint = true;
        hud.toast('Portalul: treci prin deschiderea lui ca să intri în lumea de dincolo', 6);
      }
      // the video wall: its eight cameras drawn in turn (each about once a second) while the post's rooms can be seen
      if (camsMade && bunker.rooms?.visible && (wallT += dt) > 0.13) {
        wallT = 0;
        const L = veghe.wallList(); bunker.setWall(L);
        const live = L.filter(Boolean);
        if (live.length) cctv.render(live[wallK++ % live.length].i, { night, exposure: renderer.toneMappingExposure, time: t });
      }
      for (let i = carAlarms.length - 1; i >= 0; i--) {
        const a = carAlarms[i]; a.t += dt;
        if (a.t >= a.next) { a.next += 0.5; a.v.setLights(!a.v.lightsOn); remoteHorn(a.v, 0.3); }
        if (a.t > 10) { a.v.setLights(a.was); carAlarms.splice(i, 1); }
      }
      range?.update(dt, camera);
      // parked cars (and cars pushed by collisions) settle
      for (const v of vehicles) if (v !== active && !v.remote) v.update(dt, null);   // (a friend's car moves as they drive it: remote.js)
    }
    // the villager: walked here, unless a friend's game runs the world (share.js); hosting it, even with the menu open
    if ((!paused || share.role === 'host') && share.role !== 'guest') for (const w of walkers) w.update(dt);
    dogs.update(dt, t, camera.position, share.heads());

    // camera for driving
    const fov0 = baseFov();
    let fov = fov0;
    if (mode === 'car' && active) {
      const m = input.consumeMouse();
      const sp = Math.abs(active.speed);
      if (camMode === 'chase' && !gopro) {
        if (m.x || m.y) { orbit.yaw -= m.x * sens(); orbit.pitch = clamp(orbit.pitch + m.y * sens(), -0.1, 0.9); orbit.idle = 0; }
        else { orbit.idle += dt; if (orbit.idle > 1.5) { orbit.yaw = damp(orbit.yaw, 0, 2, dt); orbit.pitch = damp(orbit.pitch, 0.18, 2, dt); } }
        const cy = active.h + orbit.yaw;
        const [cd, ch] = active.m.chase ?? [6.3, 1.3];        // (an ATV: closer, lower)
        const dist = cd + sp * 0.03;
        const g = active.car.group.position;
        const want = tmpV.set(g.x + Math.sin(cy) * dist * Math.cos(orbit.pitch), g.y + ch + Math.sin(orbit.pitch) * dist, g.z + Math.cos(cy) * dist * Math.cos(orbit.pitch));
        const minY = world.groundHeight(want.x, want.z, g.y) + 0.4;
        want.y = Math.max(want.y, minY);
        const ck = 10 + sp * 0.25;                      // stiffer follow at speed: no 15 m lag at 500 km/h
        camera.position.x = damp(camera.position.x, want.x, ck, dt);
        camera.position.y = damp(camera.position.y, want.y, ck, dt);
        camera.position.z = damp(camera.position.z, want.z, ck, dt);
        focus.set(g.x - Math.sin(active.h) * 1.5, g.y + (active.m.atv ? 0.95 : 1.05), g.z - Math.cos(active.h) * 1.5);
        if (active.car.rider) active.car.rider.visible = true;
        camera.lookAt(focus);
        fov = fov0 / 70 * (62 + Math.min(14, sp * 0.3) + Math.max(0, Math.min(14, (sp - 50) * 0.16)));   // (the chase camera widens with speed)
        active.car.glass.opacity = 0.86;
      } else {
        cockpitLook.yaw = clamp(cockpitLook.yaw - m.x * sens(), -2.2, 2.2);
        cockpitLook.pitch = clamp(cockpitLook.pitch - m.y * sens(), -0.8, 0.6);
        if (!m.x && !m.y) cockpitLook.yaw = damp(cockpitLook.yaw, 0, 0.8, dt);
        camera.position.copy(active.headPos());
        {
          const uy = active.car.group.position.y, up = active.car.group.rotation.x;
          if (drvSeat.car !== active || Math.abs(drvSeat.y - uy) > 1) { drvSeat.car = active; drvSeat.y = drvSeat.uy = uy; drvSeat.p = drvSeat.up = up; drvSeat.vy = drvSeat.vp = 0; }
          if (dt > 0) {
            const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, w2 = 19 * 19, c = 2 * 0.8 * 19, duy = (uy - drvSeat.uy) / dt, dup = (up - drvSeat.up) / dt;
            for (let i = 1; i <= n; i++) {
              drvSeat.vy += (w2 * (drvSeat.uy + (uy - drvSeat.uy) * i / n - drvSeat.y) + c * (duy - drvSeat.vy)) * h; drvSeat.y += drvSeat.vy * h;
              drvSeat.vp += (w2 * (drvSeat.up + (up - drvSeat.up) * i / n - drvSeat.p) + c * (dup - drvSeat.vp)) * h; drvSeat.p += drvSeat.vp * h;
            }
            drvSeat.uy = uy; drvSeat.up = up;
            drvSeat.y = clamp(drvSeat.y, uy - 0.1, uy + 0.1); drvSeat.p = clamp(drvSeat.p, up - 0.08, up + 0.08);
          }
          camera.position.y += drvSeat.y - uy;
        }
        active.car.glass.opacity = 0.12;
        if (active.car.rider) active.car.rider.visible = false;
        // (on an ATV the rider watches the trail just ahead: the bars in the lower edge of the view)
        camera.rotation.set(cockpitLook.pitch - (active.m.atv ? 0.28 : 0.06) + active.pitch + drvSeat.p, active.h + cockpitLook.yaw, -active.roll * 0.6, 'YXZ');
        fov = fov0;                                              // (the driver's own eyes)
      }
    } else {
      if (photoFov && Math.hypot(player.pos.x - photoFov.x, player.pos.z - photoFov.z) > 0.25) photoFov = null;
      fov = photoFov ? photoFov.fov + player.fovKick : fov0 * (1 + player.fovKick / 70) * (glock?.fovMul ?? 1) * longGuns.fovMul;
    }
    // (V100) the jets: heard from where they were, and close and low the shudder of their roar (or a boom's); the snow
    // night's mission (its lines, its look, the frost, the breath)
    {
      const rh = renderer.domElement.height;
      const jr = jets.update(paused ? 0 : dt, { cam: camera, light: 1 - night, cover: WEATHER[weatherKey].cover, rain: rainTarget, snow: snowFall, winter, paused, height: rh, snowHush: SNOW.uSnow.value });
      if (jr > 0.01) {
        const a = jr * jr;
        camera.rotation.x += (vn1(t * 23) - 0.5) * 0.007 * a; camera.rotation.y += (vn1(t * 19 + 4) - 0.5) * 0.007 * a;
        camera.position.y += (vn1(t * 31 + 9) - 0.5) * 0.014 * a;
      }
      const running = mode === 'foot' && !riding && (input.down('ShiftLeft') || input.down('ShiftRight'));
      mission.update(paused ? 0 : dt, { snow: snowFall, night, weather: weatherKey, date: new Date(Date.UTC(2026, 1, 1) + hour * 3600e3),
        wind: Math.max(windSpeed, treeWind), windFrom: weatherKey === 'viscol' ? 45 : null, vis: WEATHER[weatherKey].vis ?? 10000,
        cam: camera, outside: mode === 'foot' && !riding, running, winter, height: rh, windX: STORM.uWind.value.x, windZ: STORM.uWind.value.y,
        light: flashlight?.on ? 0.6 : 0.1 + 0.8 * (1 - night) });
    }
    if (shake > 0) {
      camera.position.x += (Math.random() - 0.5) * shake * 0.2;
      camera.position.y += (Math.random() - 0.5) * shake * 0.2;
      shake = damp(shake, 0, 5, dt);
    }
    // a gale buffets you: the view shudders with the gusts (on foot more than behind the wheel)
    if (storm > 0.05) {
      const k = storm * gust * (mode === 'car' ? 0.4 : 1) * (1 - 0.85 * shelter);
      camera.rotation.z += (vn1(t * 6.1) - 0.5) * 0.012 * k; camera.rotation.x += (vn1(t * 4.7 + 9) - 0.5) * 0.008 * k;
    }
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = damp(camera.fov, fov, 6, dt); camera.updateProjectionMatrix(); }

    // who the world minds: you and the friends in the room (share.js); the world runs here (alone, or for them too: even
    // with your menu open), or comes from the friend's game that runs it
    const camYaw = mode === 'car' && active ? (camMode === 'chase' ? active.h + orbit.yaw : active.h + cockpitLook.yaw) : riding ? riding.h + rideLook.yaw : player.yaw;
    const people = share.people({ x: pos0().x, y: pos0().y, z: pos0().z, yaw: camYaw, car: mode === 'car' || !!riding, run: mode === 'foot' && !riding && (input.down('ShiftLeft') || input.down('ShiftRight')),
      torch: flashlight.on, me: true, peer: mp.myPeer }, mp);
    share.setRole(mp.role, mp);
    const worldRuns = share.role !== 'guest' && (!paused || share.role === 'host');
    const seeCam = gopro ? post.viewCam : camera;          // (V113: with the GoPro, its whole frame)
    const forestCtx = { ok: sceneTime(), px: pos0().x, pz: pos0().z, people, camera: seeCam, sound: forestSound }, hikersCtx = { ok: clipTime(), px: pos0().x, pz: pos0().z, people, camera: seeCam };
    if (share.role === 'guest') share.scenes(dt, forestCtx, hikersCtx, mp);
    else if (worldRuns) { forest.update(dt, forestCtx); hikers.update(dt, hikersCtx); }
    sky.position.copy(camera.position);
    sky.material.uniforms.uDip.value = Math.sqrt(2 * Math.max(0, camera.position.y + AIR_H0) / FAR.uREff.value);
    // grass only near the camera (distance culling per 16 m chunk)
    // the 8 nearest street lamps, for their reflections in a wet road
    if (post.ssr && (frameNo & 7) === 4) {
      const cp = camera.position, near = [];
      for (const l of allLamps) { if (l.commune && !POWER.lamps) continue; const d = (l.x - cp.x) ** 2 + (l.z - cp.z) ** 2; if (d < 150 * 150) near.push([d, l]); }
      near.sort((a, b) => a[0] - b[0]);
      post.ssr.setLamps(near.slice(0, 8).map(e => e[1]), M.lampGlass.emissiveIntensity);
    }
    if ((frameNo++ & 7) === 0) {
      const buried = SNOW.uSnow.value >= 0.45;          // the grass under the snow
      for (const gm of built.grass) gm.visible = Math.abs(gm.userData.cz - camera.position.z) < 56 && Math.abs(camera.position.x) < 60 && !buried;
      for (const m of UNDER_SNOW) m.visible = !buried;
      geoWorld.update(camera.position, visibility());
      shareInstancedDepth(scene);                         // (the trees and ground cover streamed in since)
      forest.near(camera.position);
      wetScene(scene);                                    // the materials streamed in since: rain and snow on them too
      roadName = roadNameAt(pos0().x, pos0().z);
      offRoad = SNOW.uSnowDepth.value > 0.03 && !rainOcc.onRoad(pos0().x, pos0().z);
      if ((SNOW.uSnowFall.value > 0.01 || RAIN.uRain.value > 0.01) && M.lampGlass.emissiveIntensity > 0.2) {
        const cp = camera.position;
        snowLamps = allLamps.filter(l => !(l.commune && !POWER.lamps) && Math.abs(l.x - cp.x) < 45 && Math.abs(l.z - cp.z) < 45).sort((a, b) => ((a.x - cp.x) ** 2 + (a.z - cp.z) ** 2) - ((b.x - cp.x) ** 2 + (b.z - cp.z) ** 2)).slice(0, 6);
      } else snowLamps = [];
      if (fogMode && M.lampGlass.emissiveIntensity > 0.2) {
        const cp = camera.position, near = [];
        for (const l of allLamps) { if (l.commune && !POWER.lamps) continue; const d = (l.x - cp.x) ** 2 + (l.z - cp.z) ** 2; if (d < 120 * 120) near.push([d, l]); }
        fogLamps = near.sort((a, b) => a[0] - b[0]).slice(0, 12).map(e => e[1]);
      } else fogLamps = [];
      // the easter egg in the wood of the hill of the cross
      const egg = hillEgg && !hillEggFound ? hillEgg : null;
      if (egg && Math.hypot(pos0().x - egg.x, pos0().z - egg.z) < egg.r) { hillEggFound = true; hud.toast('Easter egg: ai găsit scheletul din pădurea de pe dealul crucii!', 6); }
      for (const v of vehicles) {
        const d = Math.hypot(v.x - camera.position.x, v.z - camera.position.z);
        v.car.group.visible = v === active || d < 320;
        if (v.car.cabin) v.car.cabin.group.visible = v === active || d < 16;    // (a cabin shows only through the glass of a car close by)
        // (V113) past FAR_LOD m, a car with its lamps off is two draws, not ~13 (cars.js): back within 5 m less of it
        v.car.setFar?.(v !== active && !v.lightsOn && !v.brake && d > FAR_LOD - (v.car.far.visible ? 5 : 0));
        // (V114) the snow lying on it, while it lies and until you drive it (you brush it off before you set off)
        if (v.car.cap) v.car.cap.visible = snowRoofs.group.visible && v !== active && v !== riding && v.brushed !== freshSnow && d < 150;
      }
    }

    // multiplayer: this player to the friend (net.js), the friend into this world (remote.js)
    {
      const g = active?.car.group.position;
      const meNow = mode === 'car' && active ? { f: 1, p: [g.x, g.y, g.z], a: [active.h, 0], v: active.mpKey,
        c: [active.x, active.z, active.h, active.pitch, active.roll, active.steer, active.spin % (2 * Math.PI), active.speed, active.lightsOn ? 1 : 0, active.brake ? 1 : 0, active.rpm || 0, active.throttle || 0, hornOn ? 1 : 0] }
        : riding ? { f: 2, p: [riding.x, riding.car.group.position.y, riding.z], a: [riding.h + rideLook.yaw, rideLook.pitch], v: riding.mpKey }
          : { f: 0, p: [player.pos.x, player.pos.y, player.pos.z], a: [player.yaw, player.pitch] };
      if (flashlight.on) meNow.o = 1;
      mp.update(dt, started ? meNow : null, (budget) => share.encode(budget));
      share.events(mp);
      // (both got in at the wheel of the same car at once: it goes to the one whose label sorts first)
      for (const c of others.update(dt, mp, { active, riding, fov: camera.fov })) if (mp.myPeer && c.peer < mp.myPeer && c.car === active) { exitCar(true); hud.toast('Prietenul tău a urcat primul la volan', 3); }
      const movedCars = others.moved(active);
      if (movedCars) mp.carsMoved(movedCars);
      if (riding) {
        const m = paused ? { x: 0, y: 0 } : input.consumeMouse();
        rideLook.yaw = clamp(rideLook.yaw - m.x * sens(), -2.4, 2.4); rideLook.pitch = clamp(rideLook.pitch - m.y * sens(), -0.8, 0.6);
        seatPos(riding, camera.position);
        camera.rotation.set(rideLook.pitch - 0.06 + riding.pitch + riding.car.group.rotation.x, riding.h + rideLook.yaw, -riding.roll * 0.6, 'YXZ');
        player.pos.set(riding.x, riding.car.group.position.y, riding.z);
        if (riding.car.cabin) riding.car.cabin.group.visible = true;
      }
      // who came and who left
      for (const r of mp.remotes.values()) if (r.now && !mpSeen.has(r.peer)) { mpSeen.set(r.peer, mp.nameOf(r)); hud.toast(mp.nameOf(r) + ' a intrat în joc — J te duce la el', 4); }
      for (const [peer, name] of mpSeen) if (!mp.remotes.has(peer)) { mpSeen.delete(peer); hud.toast(name + ' a ieșit din joc', 3); }
      if ((mpStatusT -= dt) <= 0) {
        mpStatusT = 0.5;
        const fr = others.list(mp, pos0());
        const txt = !mp.room ? (mp.status === 'oprit' ? 'pornește la „Joacă”' : mp.status)
          : mp.status.startsWith('întrerupt') ? mp.status
          : (mp.room.connected && !mp.room.connected() ? 'se conectează… · ' : '') + (mp.kind === 'local' ? (mp.note ? mp.note + ' · doar filele acestui browser · ' : 'local (doar filele acestui browser) · ') : '') + (fr.length ? fr.map(f => `${f.name} la ${f.d < 1000 ? Math.round(f.d) + ' m' : (f.d / 1000).toFixed(1) + ' km'}`).join(', ') : 'singur în camera „' + mp.code + '”');
        for (const sfx of ['', '2']) { const el = $('mpStatus' + sfx); if (el && el.textContent !== txt) el.textContent = txt; }
      }
    }

    // HUD
    const pos = mode === 'car' && active ? active.car.group.position : player.pos;
    const yaw = mode === 'car' && active ? (camMode === 'chase' ? active.h + orbit.yaw : active.h + cockpitLook.yaw) : player.yaw;
    const dHome = Math.hypot(pos.x - 6, pos.z - 0);
    // (V121) the cigar's hint when nothing else asks for your attention
    if (!prompt && mode === 'foot' && !riding) prompt = cigar.prompt;
    hud.update(dt, {
      prompt, driving: mode === 'car', noSignal: mode === 'car' && noSignal, kmh: active ? active.speed * 3.6 : 0, gear: active ? (active.reverse ? 'R' : active.gear) : 1, carName: active ? active.name + (active.tune ? ' · ' + active.tune.label : '') : '',
      x: pos.x, z: pos.z, yaw,
      cars: vehicles.map(v => ({ x: v.x, z: v.z, h: v.h, active: v === active || v === riding })),
      friends: others.list(mp, pos),
      location: (crossLm && Math.hypot(pos.x - crossLm.x, pos.z - crossLm.z) < 45 ? 'Crucea de pe deal · ' : brLm && brLm.surface(pos.x, pos.z) !== null && pos.y > brLm.surface(pos.x, pos.z) - 2.5 ? 'Podul peste Prahova · ' : roadName ? roadName + ' · ' : '') + (dHome < 14 ? 'Acasă · nr. 123H' : `acasă ${dHome < 1000 ? Math.round(dHome) + ' m' : (dHome / 1000).toFixed(1) + ' km'}`) +
        (SNOW.uSnowDepth.value >= 0.01 ? ` · zăpadă ${Math.round(SNOW.uSnowDepth.value * 100)} cm, ${snowPack.label(mode === 'foot' && snowGrass)}` : '') + (storm > 0.3 ? ` · vânt ${Math.round(windSpeed * (1 - shelter) * 3.6)} km/h` + (shelter > 0.4 ? ' (la adăpost)' : '') : ''),
    });
    if ((riverT -= dt) <= 0) {
      riverT = 0.5; riverK = geoWorld.water?.sound(camera.position) ?? 0;
      geoWorld.water?.setSun(Math.min(1, sun.intensity / 3.8) * sun.shadow.intensity * (1 - night));   // (the caustics: only in sunshine)
    }
    // (the foliage round you, for the leaves' rustle: the trunks within ~22 m, looked up twice a second)
    if (t - leafyAt > 0.5) {
      leafyAt = t; const near = [];
      for (const pr of world.providers) pr(camera.position.x, camera.position.z, 22, near);
      let nt = 0; for (const b of near) if (b.tag === 'tree') nt++;
      leafy = Math.min(1, nt / 18);
    }
    audio.update(dt, { windU: treeWind, leaves: leafy, bare: winter, river: riverK, rain: RAIN.uRain.value, storm, gust, shelter, brook: eaves.brook, pour: eaves.pour, snow: SNOW.uSnowFall.value, snowCover: SNOW.uSnow.value, night, horror, mission: mission.k, snowHush: SNOW.uSnow.value, driving: mode === 'car' && !tuner.open, rpm: active?.rpm ?? 0, throttle: active?.throttle ?? 0, slip: active?.lastLat ?? 0, skid: active?.skid ?? 0, loose: !!active && (active.surf === 'gravel' || active.surf === 'dirt' || active.surf === 'grass'), wet: RAIN.uWet.value, horn: hornOn, speed: active ? Math.abs(active.speed) : 0, friend: others.engine(camera.position), fire: campfire ? campfire.audible(camera.position) : 0, hum: relayLm ? Math.max(0, 1 - camera.position.distanceTo(relayLm.hum) / 30) ** 2 : 0 });
    // free camera for automated tests / screenshots (window.__game.cam = {x, y, z, yaw, pitch, fov?})
    const fc = window.__game?.cam;
    if (fc) {
      camera.position.set(fc.x, fc.y, fc.z); camera.rotation.set(fc.pitch, fc.yaw, 0, 'YXZ'); sky.position.copy(camera.position); geoWorld.update(camera.position, visibility());
      if (fc.fov && camera.fov !== fc.fov) { camera.fov = fc.fov; camera.updateProjectionMatrix(); }   // (a lens of its own)
    }
    // the sun's shadow cascades follow the view, ahead of the camera, texel-snapped
    const camGround = world.groundHeight(camera.position.x, camera.position.z);
    cascades.update(camera, camGround);
    // rain: it starts / stops in ~2 s, the surfaces soak in ~10 s and dry in ~1 min; where it lands comes from the
    // height map seen from above (crowns, roofs, car roofs), refreshed as you move
    RAIN.uRain.value = damp(RAIN.uRain.value, rainTarget * (squall ? 0.6 + 0.4 * STORM.burst : 1), 1.2, dt);   // (a squall's rain: heaviest in the bursts)
    RAIN.uWet.value = RAIN.uWet.value < wetTarget ? Math.min(wetTarget, RAIN.uWet.value + dt / 10) : Math.max(wetTarget, RAIN.uWet.value - dt / 60);
    RAIN.uRainTime.value = t;
    // snow: it starts / stops in ~3 s; while it snows the cover builds up in ~1 min and then gets deeper by ~8 cm a
    // minute, up to 60 cm (a time-lapse: a heavy snowfall brings 2-8 cm an hour); the clear day after keeps at least
    // 25 cm; any other weather melts it, ~1 cm/s (a downpour 2.5 cm/s), then the last of the cover in ~40 s (~15 s).
    // The wheels and feet feel it.
    SNOW.uSnowFall.value = damp(SNOW.uSnowFall.value, snowFall, 0.8, dt);
    const sc = SNOW.uSnow.value, dep = SNOW.uSnowDepth;
    if (snowFall > 0) dep.value = Math.min(0.6, dep.value + dt * SNOW.uSnowFall.value * sc * 0.08 / 60 * (1 + 0.5 * storm));
    else if (snowCover > 0) dep.value = Math.min(Math.max(dep.value, 0.25), dep.value + dt * 0.1);
    else dep.value = Math.max(0, dep.value - dt * (rainTarget > 0 ? 0.025 : 0.01));
    snowPack.update(dt, dep.value, snowFall > 0, blizzard);              // (V115: how hard it is - snowprobe.js)
    // the snow sticks to the windward faces (trunks, poles, walls): a blizzard plasters them in ~1.5 min, a snowfall
    // with its breeze streaks them, and the clear day after finds the trunks of a wood white on one side; it stays
    // until the snow melts
    const plTo = blizzard > 0.3 ? 1 : snowFall > 0 ? 0.35 : snowCover > 0 ? 0.5 : 0;
    SNOW.uSnowPlaster.value = SNOW.uSnow.value < 0.3 ? Math.max(0, SNOW.uSnowPlaster.value - dt / 40) : Math.max(SNOW.uSnowPlaster.value, Math.min(plTo, SNOW.uSnowPlaster.value + dt / 90));
    SNOW.uSnow.value = snowCover > 0 ? Math.min(1, sc + dt / 4) : snowFall > 0 ? Math.min(1, sc + dt * SNOW.uSnowFall.value / 60) : dep.value > 0.03 ? sc : Math.max(0, sc - dt / (rainTarget > 0 ? 15 : 40));
    SNOW.uSnowLight.value = rainLight;
    TRACTION.mu = 1 - 0.68 * Math.min(1, SNOW.uSnow.value * 1.4);   // ~0.3 on snow (packed snow 0.2-0.3, dry asphalt 0.8-1)
    TRACTION.sink = offRoad ? dep.value : 0;                            // (deep snow off the roads holds the wheels back)
    TRACTION.wet = RAIN.uWet.value;                                     // (V95: wet ground holds less - vehicle.js, SURF)
    // a gale pushes the car and you, less in the lee of what stands upwind (shelter, above)
    if (storm > 0.05) {
      if ((frameNo % 3) === 0) {
        const w = STORM.uWind.value, wl = Math.hypot(w.x, w.y) || 1, p = mode === 'car' && active ? { x: active.x, y: active.car.group.position.y, z: active.z } : pos0();
        shelter = damp(shelter, shelterAt(p.x, p.y ?? player.pos.y, p.z, w.x / wl, w.y / wl), 6, dt * 3);
      }
    } else shelter = 0;
    shWind.copy(STORM.uWind.value).multiplyScalar(1 - shelter);
    TRACTION.wind = storm > 0.05 ? shWind : null;
    // (V118) the gale on the cars' bodies (vehicle.js suspend): the ones within ~220 m of you, each with the shelter of
    // what stands upwind of it (worked out twice a second)
    CAR_WIND.u = storm > 0.05 ? STORM.uWind.value : null;
    if (storm > 0.05 && (frameNo % 30) === 0) {
      const w = STORM.uWind.value, wl = Math.hypot(w.x, w.y) || 1;
      for (const v of vehicles) {
        v.windFar = Math.hypot(v.x - camera.position.x, v.z - camera.position.z) > 220;
        if (!v.windFar && v !== active) v.shelter = shelterAt(v.x, v.car.group.position.y, v.z, w.x / wl, w.y / wl, v.box);
      }
    }
    // (V115) wading: the snow you push into just ahead, as far as your feet go into it - breaking trail (in your own
    // trench or on a hard drift the going is easy). Pandolf, Haisman & Goldman 1976: walking in soft snow costs 2.5x,
    // 3.3x, 4.1x the effort on a road with the feet 15, 25, 35 cm in (on a line: eta = 1.3 + 0.08 per cm); at the same
    // effort the pace goes as 1/sqrt(eta) (the cost of walking in Pandolf's equation: ~ eta v^2), firm snow's the 1
    {
      const v = player.vel, hs = Math.hypot(v.x, v.z), fx = hs > 0.3 ? v.x / hs : -Math.sin(player.yaw), fz = hs > 0.3 ? v.z / hs : -Math.cos(player.yaw);
      const s = mode === 'foot' ? snowProbe.at(player.pos.x + fx * 0.35, player.pos.z + fz * 0.35, _sW) : null;
      player.slow = damp(player.slow ?? 1, Math.sqrt(1.3 / (1.3 + 8 * (s ? Math.max(0, s.top - s.support) : 0))), 6, dt);
    }
    player.snowK = SNOW.uSnow.value; player.wetK = RAIN.uWet.value;        // (a slide: far on snow, further on wet grass)
    // (V125) the water that gathers: the rain as it falls (40-80 mm/h by the weather); how deep the hollows have filled so
    // far (new ground coming into the box starts so: ~6x the rain, what a hollow gathers off the ground round it); what
    // the open ground has soaked up (modified Horton, as the shader: f = f0 - k F, not under fc); after the rain the
    // puddles dry - sped up, ~6 mm a minute (real ones take hours)
    const fdt = paused ? 0 : dt, rainNow = (weatherKey === 'furtuna' ? 80 : weatherKey === 'rafale' ? 60 : 40) * RAIN.uRain.value / 3.6e6;
    const raining = rainNow > 0.5 / 3.6e6;
    pond.P = raining ? pond.P + rainNow * fdt : Math.max(0, pond.P - 1e-4 * fdt);
    { const f = Math.max(3.3 / 3.6e6, 51 / 3.6e6 - 4 / 3600 * pond.Fe); pond.Fe += Math.max(0, Math.min(rainNow, f) - 3.3 / 3.6e6) * fdt; }
    pond.left = raining ? Math.max(pond.left, Math.min(0.35, 6 * pond.P)) : Math.max(0, pond.left - 1e-4 * fdt);
    const wetNow = RAIN.uWet.value > 0.001 || RAIN.uRain.value > 0.002 || pond.left > 0.001;
    let occNew = false;
    if (wetNow || SNOW.uSnow.value > 0.001 || SNOW.uSnowFall.value > 0.002 || lampLight.level > 0.01) occNew = rainOcc.update(renderer, scene, camera.position, camGround, occHide, occSkip, SNOW.uSnowDepth.value > 0.005 || snowFall > 0, softSkip, wetNow);
    // the water running off everything (runoff.js): ~100 mm/h in a downpour, ~250 mm/h in a squall's bursts (a summer
    // thunderstorm's), its catchment taken ~3x the box around you (what runs in from further up the street); the
    // hollows fill as the ground soaks
    if (wetNow && SNOW.uSnow.value < 0.3) {
      if (occNew) {
        // (the cars here, the nearest first: the water runs under them)
        const bx = RAIN.uOccBox.value.x, bz = RAIN.uOccBox.value.y, cp = camera.position;
        runoff.setCars(vehicles.filter(v => Math.abs(v.x - bx) < 52 && Math.abs(v.z - bz) < 52).sort((a, b) => ((a.x - cp.x) ** 2 + (a.z - cp.z) ** 2) - ((b.x - cp.x) ** 2 + (b.z - cp.z) ** 2)));
        runoff.refresh(renderer);
      }
      const mmh = squall ? 250 : 100;
      pond.acc += fdt;
      if (!lowQ || (frameNo & 1) === 0 || occNew) {   // (every other frame on the low settings)
        runoff.step(renderer, { rate: RAIN.uRain.value * mmh / 3.6e6 * 3, rain: rainNow, dt: Math.min(pond.acc, 0.16), capT: raining ? Math.min(0.35, 6 * pond.P) : pond.left, dry: raining ? 0 : 1e-4, feAvg: pond.Fe });
        pond.acc = 0;
      }
    } else { runoff.off(); pond.acc = 0; }
    flood.update(!!post.taa?.enabled && wetNow && SNOW.uSnow.value < 0.3);
    // what keeps the flying snow off, or in a squall the driven rain
    const driven = STORM.gale > 0.05 && RAIN.uRain.value > 0.002;
    if ((SNOW.uSnowFall.value > 0.002 || STORM.uStorm.value > 0.002 || driven) && rainOcc.snow) snowLee.update(renderer, scene, camera.position, occHide, leeSkip, rainOcc.snow.low.texture, dt, driven && SNOW.uSnowFall.value < 0.002 ? 7 : 1);
    else snowLee.off();
    // night: lightning in the storm, the moon's shaft, the torch, the bear on the hill
    // (and in a squall by day: a flash under the deck, less to it in the daylight)
    // (V118) in a severe storm its own lightning (storm.js): the bolts, the sky lit toward each flash, the thunder from
    // the channel's shape; and the edge trees its gusts break (windthrow.js)
    let flash;
    if (severe) {
      lightning.update(dt, false);
      renderer.getDrawingBufferSize(thunder.res);
      flash = thunder.update(dt, { on: storm, camera, vis: visibility(), paused: paused && share.role === 'solo' }) * (0.6 + 0.4 * night);
      sky.material.uniforms.uFlashDir.value.copy(thunder.dir); sky.material.uniforms.uFlashLoc.value = 1;
    } else {
      thunder.update(dt, { on: 0, camera, vis: 2000, paused: true });
      flash = lightning.update(dt, (horror === 1 || squall) && (!paused || share.role !== 'solo')) * (horror === 1 ? 1 : 0.3 + 0.7 * night);
      sky.material.uniforms.uFlashLoc.value = 0;
    }
    windthrow?.update(paused ? 0 : dt, { on: severe ? storm : 0, crown: treeWind, dir: TWIND.uTwDir.value, cam: camera.position, autumn: foliage === 'toamna' && !winter });
    sky.material.uniforms.uFlash.value = flash;
    hemi.intensity = baseHemi + flash * 2.2; scene.environmentIntensity = baseEnv + flash * 1.4;
    // (V101) the ground's light at night as the snow lies: ~4x the grass's (0.8 of the moon's and the sky's light back
    // up against 0.2), as it builds up
    if (night > 0.001) { const gs = 1 + 3 * SNOW.uSnow.value, nk = night; hemi.groundColor.setRGB(hemiDayG[0] + (0.03 * gs - hemiDayG[0]) * nk, hemiDayG[1] + (0.03 * gs - hemiDayG[1]) * nk, hemiDayG[2] + (0.035 * gs - hemiDayG[2]) * nk); }
    moonBeam?.update(t, camera);
    if (forest.live && moonBeam?.on && (frameNo & 1)) moonBeam.light.shadow.needsUpdate = true;   // (they move in the moonlight)
    if (mode === 'car' && flashlight.on) flashlight.set(false);
    flashlight.update(camera);
    rainFX.update(camera, rainLight + flash * 0.6, flashlight.info, moonBeam?.info, headlights.info, snowLamps, M.lampGlass.emissiveIntensity / 4,
      weatherKey === 'furtuna' ? 80 : weatherKey === 'rafale' ? 60 : 40, night, flash);   // (a downpour ~40 mm/h, a squall's ~60: the drops' sizes, so their speeds, fixed per weather - how many fall goes with the rain)
    eaves.update(renderer, camera, dt, t, rainFX.wind.value, rainLight + flash * 0.6);
    fogGlow.update(camera, fogLamps, M.lampGlass.emissiveIntensity / 4, scene.fog.near * AIR_FOG.x * Math.exp(-Math.max(0, camera.position.y) / scene.fog.far));
    headlights.set(mode === 'car' && !!active?.lightsOn); headlights.update(active);
    snowFX.update(camera, rainLight, flashlight.info, headlights.info, snowLamps, M.lampGlass.emissiveIntensity / 4);
    // (V101) the street lamps' light (lamps.js) and the eye (eye.js): its lights, its squint and its tears
    // (V120) the houses' windows lit at night (how dark it is, how many are still up at this hour), the commune's lamps
    // on its power (power.js); the box's lamp and the light it throws inside it at night
    POWER.uWin.value.set(M.lampGlass.emissiveIntensity / 4, awake(hour));
    M.lampGlassC.emissive.copy(M.lampGlass.emissive); M.lampGlassC.emissiveIntensity = POWER.lamps ? M.lampGlass.emissiveIntensity : 0;
    lampLight.cut = !POWER.lamps;
    if (relayLm) { const k = 0.25 * M.lampGlass.emissiveIntensity / 4; for (const m of relayLm.glow.inside) m.emissive.setRGB(1, 0.86, 0.64).multiplyScalar(k); }
    lampLight.update(camera.position, M.lampGlass.emissiveIntensity / 4);
    if (post.eye) eyeTick(dt);
    // the car you are in (at the wheel, or riding with the friend): no flakes, drops or leaves inside it (rain.js)
    const inCar = mode === 'car' && active ? active : riding;
    if (inCar) {
      SNOW.uSnowCar.value.set(inCar.x, inCar.z, inCar.h, 1); SNOW.uSnowCarSize.value.set(inCar.car.half.w, inCar.car.half.l);
      SNOW.uSnowCarY.value.set(inCar.car.group.position.y, inCar.m.roofH ??= Math.max(...inCar.m.roof.map(p => p[1])));
    } else SNOW.uSnowCar.value.w = 0;
    // the prints: the car's tyres (yours on foot come with each step: player.onStep), the villager's steps; they fill in
    // while it snows (in ~2.5 min, a blizzard's drift in ~1); in the mud the rain slowly smooths them out (~10 min)
    if (printing()) {
      if (mode === 'car' && active) trail.car(active, SNOW.uSnowDepth.value);
      others.prints(trail, SNOW.uSnowDepth.value);                      // (a friend's steps and tyres: remote.js)
      for (const w of walkers) {
        const k = Math.floor(w.phase / Math.PI);
        if (w.down <= 0 && k !== w.stepK) { if (w.stepK !== undefined) trail.step({ x: w.x, z: w.z }, w.h + Math.PI, k & 1 ? 1 : -1, false, SNOW.uSnowDepth.value, w.feet ??= {}); w.stepK = k; }
      }
    }
    trail.update(renderer, camera.position, dt, SNOW.uSnow.value > 0.01 ? SNOW.uSnowFall.value * (1 + 1.5 * storm) / 150 : RAIN.uRain.value / 600);
    blanket.update(camera);
    // (V115) the snow round your feet, read off the GPU for the frames to come (snowprobe.js)
    if (mode === 'foot' && !riding && !player.noclip && blanket.mesh.visible) {
      snowGrass = onGrass(player.pos.x, player.pos.z, player.pos.y);
      snowProbe.request(renderer, player.pos.x, player.pos.z, player.pos.y, snowGrass ? 1 : 0);
    } else snowProbe.off();
    // who pushes through the spruces: you on foot (a 1.75 m capsule) or the car you drive (its front and back)
    const firBodies = [];
    if (mode === 'car' && active) {
      const fx = -Math.sin(active.h), fz = -Math.cos(active.h), gy = active.car.group.position.y, r = active.car.half.w + 0.25;
      for (const k of [1.3, -1.3]) firBodies.push({ id: k, x: active.x + fx * k, z: active.z + fz * k, y0: gy, y1: gy + 1.5, r, speed: Math.abs(active.speed), car: true, impact: active.impact });
    } else firBodies.push({ id: 0, x: player.pos.x, z: player.pos.z, y0: player.pos.y, y1: player.pos.y + 1.75, r: 0.3, speed: Math.hypot(player.vel.x, player.vel.z) });
    firs.update(dt, camera.position, firBodies);
    // the wheels throw up spray on a wet road, powder off a snowy one
    spray.update(dt, mode === 'car' && active ? active : null, mode === 'car' && active ? active.car.group.position.y : 0, Math.max(RAIN.uWet.value, SNOW.uSnow.value > 0.4 ? 0.85 : 0), rainLight + flash * 0.6, camera.position);
    // (V95) and the marks, the smoke and the dust of tyres that slide, a dirt road's dust (wheelfx.js)
    wheelFX.update(dt, mode === 'car' && active ? active : null, { wet: RAIN.uWet.value, snow: SNOW.uSnow.value, light: rainLight + flash * 0.6, cam: camera.position, t: fxClock += dt });
    // reflections in wet ground only when there is any (or a still puddle near: the oil wells' pad)
    if (post.ssr) post.ssr.enabled = (RAIN.uWet.value > 0.01 || pond.left > 0.001 || geoWorld.mirrorNear(camera.position)) && !window.__game?.noSSR;
    {
      const pp = pos0(), cx = camera.position.x, cz = camera.position.z;
      const st = { people, px: pp.x, pz: pp.z, camX: cx, camZ: cz, camera: gopro ? post.viewCam : camera, night, winter, horror: horror > 0.5, day: 1 - night, rain: RAIN.uRain.value, snow: SNOW.uSnowFall.value };
      if (share.role === 'guest') share.follow(dt, t, st, mp);
      else if (worldRuns) {
        bear?.update(dt, t, { active: horror === 1, people, px: pp.x, pz: pp.z, camX: cx, camZ: cz });
        wildlife.update(dt, t, st);
        birds.update(dt, t, st);
      }
    }
    post.grade.uniforms.uTime.value = t;
    // you at the wheel (driver.js): hands on the wheel as it turns, arms, legs; the head only seen from outside
    driver.attach(mode === 'car' && active?.car.cabin ? active : null);
    driver.update(camMode !== 'cockpit');
    scene.updateMatrixWorld();
    // the windscreen's inside (interior.js) only from a seat in the car, the dash it mirrors lit as the light outside
    // falls on it (the sun or the moon in the car's frame, the sky's light, as the far land has it: geo/terrain.js)
    const seat = mode === 'car' && active && camMode === 'cockpit' ? active : riding;
    {
      if (glassCar !== seat) { if (glassCar?.car.cabin?.screen) glassCar.car.cabin.screen.visible = false; glassCar = seat; }
      const cab = seat?.car.cabin;
      if (cab?.screen) {
        cab.screen.visible = true;
        glassSun.copy(sunDir).applyQuaternion(cab.group.getWorldQuaternion(glassQ).invert());
        glassSky.copy(hemi.color).multiplyScalar(hemi.intensity).add(FAR.uAmb.value);
        cab.lightGlass(glassSun, glassSunC.copy(sun.color).multiplyScalar(sun.intensity * sun.shadow.intensity), glassSky);
      }
    }
    post.shield.update(paused ? 0 : dt, { on: mode === 'car' && !!active && camMode === 'cockpit', rate: (weatherKey === 'furtuna' ? 80 : weatherKey === 'rafale' ? 60 : 40) * RAIN.uRain.value, car: active, camera, pupil: rainFX.pupil.value });
    // (the parked wipers give way to the sweeping ones the rain pass draws: cars.js, windshield.js)
    const wiping = post.shield.enabled ? active : null;
    if (wipedCar !== wiping) { if (wipedCar?.car.wipers) wipedCar.car.wipers.visible = true; if (wiping?.car.wipers) wiping.car.wipers.visible = false; wipedCar = wiping; }
    // the camera's motion blur (a recording that sets the lens itself marks it manual); a jump of the camera - a view
    // picked, into or out of a car, another camera mode - is a cut, not a smear
    if (!post.cine.manual) {
      // (V104: with the GoPro, its own shutter - auto exposure: ~1/1000 s by day, toward 1/120 s in the dark)
      // (V113: the side views are not smeared - the GoPro's own shutter at most 0.1 of a frame, or the middle would part
      // from them at the seam as the head turns)
      const shutter = gopro ? Math.max(mblur, Math.min(0.1, 0.03 + 0.32 * THREE.MathUtils.smoothstep(night, 0.3, 0.9))) : mblur, on = shutter > 0 && !paused;
      if (post.cine.enabled !== on) post.cine.enabled = on;
      if (on) {
        const cut = camera.position.distanceTo(lastCam) > 6 || 2 * Math.acos(Math.min(1, Math.abs(camera.quaternion.dot(lastQ)))) > 0.6;
        // (in a car: nothing up to its far end, inside its outline on the screen, smears - it moves with the camera)
        let keep = 0, keepBox = null;
        if (mode === 'car' && active && !window.__game?.cam) {
          const grp = active.car.group; grp.updateMatrixWorld();
          keep = camera.position.distanceTo(grp.position) + 2.6;
          let x0 = 1, y0 = 1, x1 = 0, y1 = 0, behind = false;
          for (let i = 0; i < 8; i++) {
            _kv.set(i & 1 ? 1.15 : -1.15, i & 2 ? 1.8 : -0.1, i & 4 ? 2.7 : -2.7).applyMatrix4(grp.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
            if (_kv.z > -0.05) { behind = true; break; }
            _kv.applyMatrix4(camera.projectionMatrix);
            x0 = Math.min(x0, _kv.x * 0.5 + 0.5); x1 = Math.max(x1, _kv.x * 0.5 + 0.5); y0 = Math.min(y0, _kv.y * 0.5 + 0.5); y1 = Math.max(y1, _kv.y * 0.5 + 0.5);
          }
          keepBox = behind ? _kb.set(0, 0, 1, 1) : _kb.set(x0, y0, x1, y1);
        }
        post.cine.params = { shutter, cut, keep: gopro && mode === 'foot' && !riding ? Math.max(keep, 0.8) : keep, keepBox };   // (the pistol in your hands rides with the head)
      }
      lastCam.copy(camera.position); lastQ.copy(camera.quaternion);
    }
    // the sun's shafts: by the share of its light that comes straight (the weather's), above the horizon, by day
    if (post.shafts) {
      camera.updateMatrixWorld(); post.shafts.set(sunDir, (1 - night) * sun.shadow.intensity * THREE.MathUtils.smoothstep(sunInfo.el, -1, 2), 0.85, sun.color);
      post.shafts.cloudMap = sky.material.uniforms.uVolMap.value; post.shafts.cloudK = sky.material.uniforms.uVol.value;   // (V113: through their gaps)
    }
    // the pistol in your hands, last: where the camera has ended up this frame (for the body camera, after it has
    // moved the camera onto the chest - below - so the gun sits where the chest sees it, not up at the eyes)
    if (!bodycam) { glock?.draw(camera, player); longGuns.draw(camera, player); }
    // (V121) the cigar in your hand and its smoke, lit as smoke is: by the sky, by the sun mostly forward, the torch
    {
      const L = cigEnv.light, day = 1 - night, cover = WEATHER[weatherKey]?.cover ?? 0;
      L.night = night; L.sunDir.copy(sunInfo.dir);
      L.amb.set(0.5, 0.53, 0.58).multiplyScalar((0.06 + 0.94 * day) * (0.8 + 0.2 * (1 - cover)));
      L.sunCol.set(1, 0.95, 0.88).multiplyScalar(day * sunOcc * (1 - 0.85 * cover) * THREE.MathUtils.smoothstep(sunInfo.el, -2, 8));
      L.torch = flashlight?.on ? 0.55 : 0; L.torchPos = camera.position; camera.getWorldDirection(cigTorchDir);
      cigar.draw(camera, dt, cigEnv);
    }
    // (V104) then the GoPro: the camera to its lens, on the side of the head (the pistol stays where the eyes hold it);
    // its sensor's noise, the microphone
    if (gopro) {
      camera.updateMatrixWorld();
      if (bodycam) bodyPose(dt);
      else { _gpOff.copy(GOPRO_AT).applyQuaternion(camera.quaternion); camera.position.add(_gpOff); }
      camera.updateMatrixWorld();
      if (bodycam) { glock?.draw(camera, player); longGuns.draw(camera, player); }
      if (bodycam && t - osdAt > 0.25) {
        osdAt = t;
        const sec = Math.floor(hour * 3600 + performance.now() / 1000 - osdT0), p2 = (n) => String(n).padStart(2, '0');
        osd.textContent = (winter ? '2026-02-01' : '2026-09-26') + ' T' + p2(Math.floor(sec / 3600) % 24) + ':' + p2(Math.floor(sec / 60) % 60) + ':' + p2(sec % 60) + (winter ? ' +0200' : ' +0300') + '\nCAM 07  X4471A92';
      }
      const lu = post.lens.material.uniforms;
      lu.uTime.value = t; lu.uNoise.value = 0.006 + 0.07 * THREE.MathUtils.smoothstep(night, 0.2, 0.9) * (flashlight?.on ? 0.6 : 1);
      goproTick += dt;
      if (goproTick > 0.1) {
        const outside = mode === 'foot' && !riding, wx = STORM.uWind.value.x, wz = STORM.uWind.value.y;
        const air = outside ? Math.hypot(wx - player.vel.x, wz - player.vel.z) : riding ? Math.abs(riding.speed ?? 0) : 0;
        audio.setMic(true, Math.min(1.5, air / 14));
        goproTick = 0;
      }
    }
    // (the car you drive moves with the camera: the anti-aliasing follows it by its own motion; so does the pistol)
    if (post.taa) {
      const mv = mode === 'car' && active ? active : riding;
      if (mv) {
        const hw = mv.car.half.w + 0.3, hl = mv.car.half.l + 0.3;
        taaMover.obj = mv.car.group; taaMover.min.set(-hw, -0.4, -hl); taaMover.max.set(hw, 2.6, hl);
        post.taa.mover = taaMover;
      } else if (cigar.vm.visible) {
        taaMover.obj = cigar.vm; taaMover.min.set(-0.45, -0.5, -0.9); taaMover.max.set(0.45, 0.3, 0.3);
        post.taa.mover = taaMover;
      } else if (longGuns.vm.visible) {
        taaMover.obj = longGuns.vm; taaMover.min.set(-0.5, -0.6, -1.3); taaMover.max.set(0.5, 0.4, 0.5);
        post.taa.mover = taaMover;
      } else if (glock?.vm.visible) {
        taaMover.obj = glock.vm; taaMover.min.set(-0.6, -0.75, -0.8); taaMover.max.set(0.6, 0.35, 0.35);
        post.taa.mover = taaMover;
      } else post.taa.mover = null;
    }
    // the mirrors show what is behind (mirror.js): from a seat in the car, one of them each frame
    // (one mirror every other frame, to 200 m: farther, a mirror shows the far relief and the sky)
    if (mirrors) { mirrors.attach(seat, !mirrors.off); if (frameNo & 1) mirrors.update(camera, 200); }
    // (V130) the dark world's pass on while that world can show - and until play starts: its shaders (the pass's, the
    // embers') compiled while loading, not as a hitch when the opening first comes into view (in this world, with the
    // opening out of view, the picture is the same)
    {
      const dv = DW.world !== 2 && (DW.world === 1 || frameNo < 6 || portalInView(gopro ? post.viewCam : camera));
      post.setDark(dv || (portalLoading.active && DW.world !== 2));
      // (V135) the dream pass likewise: in the dream world, or with its portal in view (and its shaders warm at start)
      const vv = DW.world !== 1 && (DW.world === 2 || frameNo < 6 || dreamInView(gopro ? post.viewCam : camera));
      post.setDream(vv || (portalLoading.active && DW.world !== 1), night);
      embers.update(paused ? 0 : dt, camera, dv);
      const dwc = { camera, active: dv, world: DW.world, night, t }, ddt = paused ? 0 : dt;
      knights.update(ddt, dwc); dragons.update(ddt, dwc); wraiths.update(ddt, dwc); medieval.update(ddt, dwc); castles.update(ddt, dwc);
      const vc = gopro ? post.viewCam : camera, vpx = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(vc.fov || 70) / 2));
      dreamscape.update(ddt, { camera, active: vv, t, px: vpx });
      dreamLife.update(ddt, { camera, active: vv, t, night });
    }
    post.lens.aim(camera);
    post.composer.render(dt);
    perf.end();
    input.endFrame();
  });

  function screenshot() {
    if (window.top !== window) { hud.toast('Captura de ecran (P) merge când rulezi jocul local'); return; }
    scene.updateMatrixWorld();
    post.lens.aim(camera);
    post.composer.render(0);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = 'strada-' + Date.now() + '.png';
    a.click();
    hud.toast('Captură salvată');
  }

  // automated test hooks (used by tools/test.mjs)
  window.__game = { pond, flood, bunker, veghe, cctv, megafon, portal, dreamPortal, dreamscape, dreamLife, dreamAudio, crossDream, embers, darkAudio, portalLoading, DW, setWorld, crossPortal, knights, dragons, wraiths, medieval, castles, setModernShadows, modernMeshes, modernBoxes, cigar, cigWind, POWER, relayLm, relayUse, thunder, windthrow, longGuns, clouds, sky, snowRoofs, icicles, lampLight, eyeState, glasses, wearGlasses, EYE, jets, mission, tuner, TRACTION, wheelFX, audio, geo: geoWorld.info, geoWorld, mirrors, driver, get sun() { return sunInfo; }, get sunOcc() { return sunOcc; }, get golden() { return golden; }, goldenTime, get moon() { return moonInfo; }, get night() { return night; }, get horror() { return horror; }, bear, wildlife, birds, share, lightning, maybach, moonBeam, flashlight, cascades, forest, sceneTime, goToForest, hikers, RAIN, SNOW, STORM, rainOcc, runoff, eaves, firs, trail, snowLee, blanket, snowProbe, snowPack, leeSkip, get shelter() { return shelter; }, shelterAt, get windSpeed() { return windSpeed; }, get gust() { return gust; }, get treeWind() { return treeWind; }, glock, range, setWind: (i) => { windPick = i; if (i >= 0) treeWind = WIND_PICKS[i][0]; }, get time() { return t; }, set time(v) { t = v; }, setWeather, setHour, get weather() { return weatherKey; }, get hour() { return hour; }, post, dogs, walkers, player, vehicles, camera, renderer, scene, farScene, views: PHOTO_VIEWS, gotoView, enterCar, campfire, mp, others, joinFriend, get riding() { return riding; }, exitCar: () => exitCar(true), begin, get mode() { return mode; }, input, world, TEX, M };
}

main().catch((e) => {
  console.error(e);
  $('loadText').textContent = 'Eroare: ' + e.message;
  $('loader').classList.add('err');
});
