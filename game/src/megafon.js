import * as THREE from 'three';
import { GEO, heightAt } from './geo/data.js';

// (V129) A loudspeaker on the pole by the road through the wood, where the user put the pin (45.112388 N, 25.689594 E),
// ~3 km from home: a horn speaker high on the concrete pole, aimed at the road, and at hand height on the pole's road
// side a yellow box with a big red button - lit, pulsing, a sign over it - that plays the sound the user gave through
// the horn (assets/audio/megafon.mp3: their 30 s, loudness-normalised to -16 LUFS). Heard from where it is: louder in
// the horn's beam than behind it, falling off with the distance, its highs lost to the air far off, an echo off the
// hills; the horn's throat gives no deep bass. The pole is the village pole nearest the pin (geo/props.js put it there:
// off the road, its lamp arm over it); if none stands within 40 m, one of its own.
const PIN = { lat: 45.112388, lon: 25.689594 };

// the map's own projection (geo/build_geo.py ll_to_game): metres from the origin, turned by the street's bearing
function toGame(lat, lon) {
  const o = GEO.meta.origin, rad = Math.PI / 180, th = o.bearing * rad;
  const KX = 111320 * Math.cos(o.lat * rad), KY = 111132.954 - 559.822 * Math.cos(2 * o.lat * rad);
  const e = (lon - o.lon) * KX, n = (lat - o.lat) * KY, C = Math.cos(th), S = Math.sin(th);
  return { x: -e * C + n * S, z: e * S + n * C + (o.zShift ?? 0) };
}

// the sign over the button: the words as large as fit beside the horn (wide fonts, e.g. a fallback, are shrunk to fit)
function signTex() {
  const c = document.createElement('canvas'); c.width = 768; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c4161c'; g.fillRect(0, 0, 768, 256);
  g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(12, 12, 744, 232);
  // a speaker's horn, drawn
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(44, 100); g.lineTo(80, 100); g.lineTo(128, 62); g.lineTo(128, 194); g.lineTo(80, 156); g.lineTo(44, 156); g.closePath(); g.fill();
  g.lineWidth = 9; g.strokeStyle = '#fff';
  for (const r of [34, 58]) { g.beginPath(); g.arc(132, 128, r, -0.7, 0.7); g.stroke(); }
  const fit = (t, font, max, y) => { let px = max; do { g.font = font.replace('#', px); } while (g.measureText(t).width > 528 && (px -= 2) > 20); g.fillText(t, 214, y); };
  fit('MEGAFON', '800 #px "Arial Black", Arial, sans-serif', 104, 132);
  fit('APASĂ BUTONUL', '700 #px Arial, sans-serif', 58, 210);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export class Megafon {
  // scene, audio (audio.js), url: the sound's file
  constructor(scene, audio, url) {
    this.audio = audio; this.url = url;
    this.playing = false; this.loading = false; this.buf = null; this.t = 0;
    const pin = toGame(PIN.lat, PIN.lon);
    // the nearest of the village poles, as geo/props.js left them (moved off the road, some left out)
    let best = null;
    for (const run of GEO.poles ?? []) {
      const P = run.p;
      for (let i = 0; i < P.length; i++) {
        const d = Math.hypot(P[i][0] - pin.x, P[i][1] - pin.z);
        if (!best || d < best.d) best = { d, run, i };
      }
    }
    let x, z, road, own = false;
    if (best && best.d < 40) {
      const P = best.run.p, i = best.i, a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
      [x, z] = P[i];
      // (the street lies on the -side of the pole's left normal: props.js, its lamp arm over it)
      const side = best.run.s || -1;
      road = [-side * n[0], -side * n[1]];
    } else { x = pin.x; z = pin.z; road = [1, 0]; own = true; }
    this.pole = { x, z, d: best?.d ?? null, own };
    const y = heightAt(x, z);
    const grp = this.group = new THREE.Group();
    grp.position.set(x, y, z); grp.rotation.y = Math.atan2(-road[1], road[0]);   // (its +x towards the road)
    scene.add(grp);
    const metal = new THREE.MeshStandardMaterial({ color: 0x9a9ea3, roughness: 0.5, metalness: 0.6 });
    const add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; grp.add(m); return m; };
    // a pole of its own where the map has none (the village poles' concrete, 9.5 m)
    if (own) { const g = new THREE.CylinderGeometry(0.1, 0.16, 9.5, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 4.45, 0); add(g, new THREE.MeshStandardMaterial({ color: 0xa9a59c, roughness: 0.9 })); }
    // the pole's road face at a height (its square section tapers: 0.16 m to 0.10 m, corner to centre, over 9.5 m)
    const face = (h) => (0.16 - 0.06 * (h + 0.3) / 9.5) * Math.SQRT1_2;
    // ---- the box at hand height: yellow sheet steel on two straps, the button on its face, the sign over it
    const bh = 1.25, bf = face(bh), bx = bf + 0.02 + 0.05;
    for (const sy of [bh - 0.11, bh + 0.11]) {
      const w = 2 * face(sy) + 0.02;
      for (const [sx, sz, ex, ez] of [[face(sy) + 0.005, 0, 0.01, w], [-face(sy) - 0.005, 0, 0.01, w], [0, face(sy) + 0.005, w, 0.01], [0, -face(sy) - 0.005, w, 0.01]]) {
        const g = new THREE.BoxGeometry(ex, 0.025, ez); g.translate(sx, sy, sz); add(g, metal, false);
      }
    }
    add(new THREE.BoxGeometry(0.03, 0.26, 0.05).translate(bf + 0.015, bh, 0), metal);
    add(new THREE.BoxGeometry(0.1, 0.3, 0.22).translate(bx, bh, 0), new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.45, metalness: 0.2 }));
    // the button: a red mushroom head 12 cm across on its collar, lit from within (it pulses: update), a lit ring round it
    this.btnM = new THREE.MeshStandardMaterial({ color: 0xc8140c, emissive: 0xff2414, emissiveIntensity: 1.2, roughness: 0.3 });
    add(new THREE.CylinderGeometry(0.045, 0.05, 0.025, 24).rotateZ(-Math.PI / 2).translate(bx + 0.0625, bh, 0), new THREE.MeshStandardMaterial({ color: 0x202224, roughness: 0.5 }));
    const cap = new THREE.SphereGeometry(0.062, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2); cap.scale(1, 0.6, 1); cap.rotateZ(-Math.PI / 2); cap.translate(bx + 0.074, bh, 0);
    this.capMesh = add(cap, this.btnM);
    this.ringM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2c0, emissiveIntensity: 0.6, roughness: 0.4 });
    add(new THREE.TorusGeometry(0.072, 0.007, 8, 40).rotateY(Math.PI / 2).translate(bx + 0.052, bh, 0), this.ringM, false);
    // the amber lamp on the box: on while the horn plays
    this.lampM = new THREE.MeshStandardMaterial({ color: 0x5a3a08, emissive: 0xffa21c, emissiveIntensity: 0, roughness: 0.3 });
    add(new THREE.SphereGeometry(0.022, 16, 10).translate(bx, bh + 0.17, 0), this.lampM, false);
    // the sign, on the pole over the box (lit a little: read at night too)
    const sTex = signTex();
    add(new THREE.PlaneGeometry(0.48, 0.16).rotateY(Math.PI / 2).translate(face(bh + 0.4) + 0.012, bh + 0.4, 0), new THREE.MeshStandardMaterial({ map: sTex, emissive: 0xffffff, emissiveMap: sTex, emissiveIntensity: 0.35, roughness: 0.6 }), false);
    add(new THREE.BoxGeometry(0.01, 0.18, 0.5).translate(face(bh + 0.4) + 0.005, bh + 0.4, 0), metal, false);
    // ---- the horn up the pole: a re-entrant horn speaker (its mouth 42 cm across), its driver, a bracket; aimed at the
    // road and a little down; the cable down the pole to the box
    const hh = 6.2, hf = face(hh);
    const horn = new THREE.Group(); horn.position.set(hf + 0.16, hh, 0); horn.rotation.z = -0.17; grp.add(horn);
    const hornM = new THREE.MeshStandardMaterial({ color: 0xe2e0d8, roughness: 0.55, metalness: 0.15 });
    const cone = new THREE.CylinderGeometry(0.21, 0.05, 0.42, 32, 1, true); cone.rotateZ(-Math.PI / 2); cone.translate(0.27, 0, 0);
    const hm = new THREE.Mesh(cone, hornM); hm.castShadow = hm.receiveShadow = true; horn.add(hm);
    // its inside a shade darker and, down the throat, the driver's dark phase plug: from the road it reads as a horn,
    // not a white disc
    const hi = new THREE.Mesh(cone, new THREE.MeshStandardMaterial({ color: 0x8e8f8b, roughness: 0.7, metalness: 0.1, side: THREE.BackSide })); hi.receiveShadow = true; horn.add(hi);
    horn.add(new THREE.Mesh(new THREE.CircleGeometry(0.05, 24).rotateY(Math.PI / 2).translate(0.065, 0, 0), new THREE.MeshStandardMaterial({ color: 0x232426, roughness: 0.6 })));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.012, 8, 48).rotateY(Math.PI / 2).translate(0.48, 0, 0), hornM); horn.add(rim);
    const drv = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.13, 24).rotateZ(-Math.PI / 2).translate(0.0, 0, 0), new THREE.MeshStandardMaterial({ color: 0x3c3f44, roughness: 0.5, metalness: 0.4 }));
    drv.castShadow = true; horn.add(drv);
    add(new THREE.BoxGeometry(0.2, 0.04, 0.05).translate(hf + 0.08, hh - 0.05, 0), metal);
    add(new THREE.BoxGeometry(0.02, 0.2, 0.06).translate(hf + 0.01, hh - 0.05, 0), metal);
    // the cable: out of the box's side, up the pole's side face (clear of it as it tapers, under the straps), along
    // the bracket to the driver - not across the sign
    const zc = (h) => -(face(h) + 0.009);
    const cable = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx - 0.02, bh + 0.08, -0.113), new THREE.Vector3(0.03, bh + 0.1, zc(bh + 0.1)), new THREE.Vector3(0, bh + 0.3, zc(bh + 0.3)),
      new THREE.Vector3(0, hh - 0.3, zc(hh - 0.3)), new THREE.Vector3(0.05, hh - 0.1, zc(hh - 0.1)), new THREE.Vector3(hf + 0.13, hh - 0.075, -0.03),
    ], false, 'centripetal');
    add(new THREE.TubeGeometry(cable, 120, 0.007, 6, false), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.7 }), false);
    grp.updateMatrixWorld(true);
    // where the sound comes from and where it is aimed (world)
    this.mouth = new THREE.Vector3(0.48, 0, 0).applyMatrix4(horn.matrixWorld);
    this.axis = new THREE.Vector3(1, 0, 0).transformDirection(horn.matrixWorld);
    this.btn = new THREE.Vector3(bx + 0.074, bh, 0).applyMatrix4(grp.matrixWorld);
    this._f = new THREE.Vector3(); this._r = new THREE.Vector3();
  }

  // E at the button: plays the sound through the horn, or stops it (returns the prompt, or null when not at it)
  interact(cam, input, player) {
    const b = this.btn, dx = b.x - cam.position.x, dy = b.y - cam.position.y, dz = b.z - cam.position.z, d = Math.hypot(dx, dy, dz);
    if (d > 2.4) return null;
    const f = cam.getWorldDirection(this._f);
    if ((f.x * dx + f.y * dy + f.z * dz) / d < Math.cos(Math.atan2(0.3, d) + 0.15)) return null;
    if (this.loading) return 'Megafonul se pornește...';
    if (input.hit('KeyE')) { this.press(); if (!this.playing) this.play(); else this.stop(); }
    return this.playing ? 'E — oprește megafonul' : 'E — pornește megafonul';
  }
  press() { const a = this.audio; if (!a?.ctx) return; a.burst({ f: 1800, q: 2, dur: 0.03, gain: 0.25 }); a.burst({ f: 300, q: 0.8, dur: 0.08, gain: 0.3, type: 'lowpass', delay: 0.02 }); }

  async play() {
    const a = this.audio, ctx = a?.ctx; if (!ctx || this.playing || this.loading) return;
    if (!this.buf) {
      this.loading = true;
      try { const r = await fetch(this.url); if (!r.ok) throw new Error(r.status); this.buf = await ctx.decodeAudioData(await r.arrayBuffer()); }
      catch (e) { this.loading = false; this.onError?.('Megafonul nu a putut încărca sunetul'); return; }
      this.loading = false;
    }
    const src = ctx.createBufferSource(); src.buffer = this.buf;
    // the horn's voice: its throat passes no deep bass, a lift in the presence band, a little edge from the driver
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 140; hp.Q.value = 0.7;
    const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2400; pk.Q.value = 0.9; pk.gain.value = 4;
    const sat = ctx.createWaveShaper(); const n = 1024, cv = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(1.6 * x) / Math.tanh(1.6); } sat.curve = cv; sat.oversample = '2x';
    const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = 9000; air.Q.value = 0.5;
    const g = ctx.createGain(); g.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    // the hills' echo: 0.42 s later, darker, a sixth as loud
    const dl = ctx.createDelay(1); dl.delayTime.value = 0.42;
    const elp = ctx.createBiquadFilter(); elp.type = 'lowpass'; elp.frequency.value = 2500;
    const eg = ctx.createGain(); eg.gain.value = 0.16;
    src.connect(hp).connect(pk).connect(sat).connect(air).connect(g);
    (pan ? g.connect(pan) : g).connect(a.master);
    g.connect(dl).connect(elp).connect(eg).connect(a.master);
    src.onended = () => { if (this.src === src) this.stop(); };
    this.src = src; this.nodes = [src, hp, pk, sat, air, g, pan, dl, elp, eg].filter(Boolean); this.g = g; this.pan = pan; this.air = air;
    this.playing = true;
    this.mix(true);
    src.start();
  }
  stop() {
    if (!this.src) { this.playing = false; return; }
    const src = this.src; this.src = null; this.playing = false;
    try { src.onended = null; src.stop(); } catch (_) { /* already ended */ }
    const nodes = this.nodes; this.nodes = null;
    setTimeout(() => { for (const nd of nodes ?? []) { try { nd.disconnect(); } catch (_) { /* gone */ } } }, 600);   // (the echo's tail)
  }
  // the gain and the side by where you are: inverse distance from 8 m, the horn's beam (-10 dB behind it), the air's
  // loss of the highs over the distance
  mix(now = false) {
    const a = this.audio, ctx = a?.ctx, cam = this.cam; if (!ctx || !this.g || !cam) return;
    const m = this.mouth, dx = cam.position.x - m.x, dy = cam.position.y - m.y, dz = cam.position.z - m.z, d = Math.max(1, Math.hypot(dx, dy, dz));
    const front = (this.axis.x * dx + this.axis.y * dy + this.axis.z * dz) / d;
    const beam = 0.32 + 0.68 * ((1 + front) / 2) ** 1.5;
    const k = d > 700 ? 0 : Math.min(1, 8 / d) * beam * (this.muffle ?? 1);
    const t = ctx.currentTime, tc = now ? 0.01 : 0.08;
    this.g.gain.setTargetAtTime(0.85 * k, t, tc);
    if (this.pan) { const r = this._r.set(1, 0, 0).applyQuaternion(cam.quaternion); this.pan.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, -(r.x * dx + r.y * dy + r.z * dz) / d)), t, tc); }
    this.air.frequency.setTargetAtTime((2500 + 6500 * Math.exp(-d / 220)) * (this.muffle < 1 ? 0.35 : 1), t, 0.2);   // (through a car's or the bunker's walls: the highs go first)
  }
  // every frame: the button's glow (a slow pulse; quick while it plays), the lamp, the sound's mix
  update(dt, camera, opts = {}) {
    this.t += dt; this.cam = camera; this.muffle = opts.muffle ?? 1;
    const near = Math.hypot(camera.position.x - this.pole.x, camera.position.z - this.pole.z) < 400;
    if (near) {
      const p = this.playing ? 0.5 + 0.5 * Math.sin(this.t * 9) : 0.5 + 0.5 * Math.sin(this.t * 2.6);
      this.btnM.emissiveIntensity = 0.9 + 2.2 * p;
      this.ringM.emissiveIntensity = 0.35 + 0.6 * p;
      this.lampM.emissiveIntensity = this.playing ? (Math.sin(this.t * 6) > 0 ? 4 : 0.3) : 0;
    }
    if (this.playing) this.mix();
  }
}
