// (V135) The dream world's sound, made here (Web Audio: no files, no network), into the game's master (so it
// follows the game's mute):
//
//   the pad (four voices gliding through slow chords) ──┐
//   the music box (chimes, now and then a phrase) ──────┤
//   the whales' song (spatial: distance, bearing) ──────┼──► dry ────────────────────────► out ──► audio.master
//   the dream portal's hum (spatial) ───────────────────┤
//   the opening's harp, the crossing's swell ───────────┘──► send ──► hall (convolver) ──► wet ──┘
//
// - In the dream world: the pad (F lydian colours: Fmaj9, Am11, Dm9, B flat maj9 - each chord's voices gliding into
//   the next over ~3 s), a music box (sparse high chimes from the chord's pentatonic, a bell's inharmonic partials,
//   panned about), and the sky whales' calls from wherever the nearest one swims (moans, whoops and groans; quieter
//   with the distance, panned by its bearing, wet).
// - From either side: the dream portal's hum near it (a soft glass chord with a slow shimmer, panned by its
//   bearing); its opening (a harp's arpeggio rising); a step through it (a swell of air sweeping up or down, a harp's
//   glissando, a chord blooming).
// - What is not heard is not running: the pad's oscillators are stopped a while after the dream is left, the hum's
//   when the portal is far; the chimes and the calls are one-shot nodes.

const CHORDS = [
  [87.31, 261.63, 329.63, 392.0],     // F2  C4 E4 G4   (Fmaj9)
  [110.0, 261.63, 293.66, 392.0],     // A2  C4 D4 G4   (Am11)
  [73.42, 220.0, 261.63, 329.63],     // D2  A3 C4 E4   (Dm9)
  [116.54, 261.63, 293.66, 349.23],   // Bb2 C4 D4 F4   (B flat maj9)
];
const CHIME = [698.46, 783.99, 880.0, 1046.5, 1174.66, 1396.91, 1567.98, 1760.0, 2093.0];   // F5 .. C7 (pentatonic)
const BELL = [[1, 1, 1.8], [2.0, 0.3, 0.9], [2.76, 0.25, 0.6], [5.4, 0.08, 0.25]];            // [ratio, amp, decay s]
const HARP = [349.23, 440.0, 523.25, 659.25, 783.99, 880.0, 1046.5, 1318.5, 1396.91];       // F4 A4 C5 E5 G5 A5 C6 E6 F6
const L = { pad: 0.065, chime: 0.07, whale: 0.3, hum: 0.06, harp: 0.09, swell: 0.7, bloom: 0.035, dry: 0.75, send: 0.55, wet: 0.6 };
const HUM_FAR = 70;

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export class DreamAudio {
  constructor(audio) {
    this.audio = audio;
    this.ctx = null;
    this.world = 0;
    this._rnd = Math.random;
  }
  attach() {
    if (this.ctx) return;
    const a = this.audio;
    if (!a || !a.ctx || !a.master) return;
    const ctx = this.ctx = a.ctx;
    this.out = this._g(1); this.out.connect(a.master);
    this.dry = this._g(L.dry); this.dry.connect(this.out);
    this.send = this._g(L.send);
    this.hall = ctx.createConvolver(); this.hall.buffer = this._impulse(3.6);
    this.wet = this._g(L.wet);
    this.send.connect(this.hall); this.hall.connect(this.wet); this.wet.connect(this.out);
    this.bus = this._g(1); this.bus.connect(this.dry); this.bus.connect(this.send);
    this.noise = a.noise || this._noise();
    this.pad = null; this.padOff = 0; this.chordI = 0; this.nextChord = 0;
    this.nextChime = 0; this.nextPhrase = 0; this.nextWhale = 0;
    this.hum = null; this.humFar = 0;
    if (this.world === 2) this._padOn(ctx.currentTime);
  }
  setWorld(w) {
    w = w === 2 ? 2 : 0;
    if (w === this.world) return;
    this.world = w;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (w === 2) { this._padOn(now); this.nextChime = now + 2; this.nextPhrase = now + 12; this.nextWhale = now + 6 + 6 * this._rnd(); }
    else if (this.pad) { this.pad.g.gain.setTargetAtTime(0, now, 1.2); this.padOff = now + 8; }
  }
  // per frame: camera (its matrixWorld), portal { pos, openness } (the dream portal), world (DW.world), whales: the
  // creatures' list (each its p: Vector3)
  update(dt, { camera, portal, world, whales } = {}) {
    if (!this.ctx) { this.attach(); if (!this.ctx) return; }
    const now = this.ctx.currentTime;
    if (world !== undefined) this.setWorld(world);
    const e = camera && camera.matrixWorld.elements;
    const cx = e ? e[12] : 0, cy = e ? e[13] : 0, cz = e ? e[14] : 0;
    // the bearing's pan: the source's direction against the camera's right
    const pan = (x, y, z) => { if (!e) return 0; const dx = x - cx, dy = y - cy, dz = z - cz, d = Math.hypot(dx, dy, dz) || 1; return clamp((dx * e[0] + dy * e[1] + dz * e[2]) / d, -1, 1); };
    if (this.world === 2) {
      if (!this.pad) this._padOn(now);
      if (now >= this.nextChord) { this._chord(now); this.nextChord = now + 11 + 5 * this._rnd(); }
      if (now >= this.nextChime) { this._chime(now + 0.02, CHIME[Math.floor(this._rnd() * CHIME.length)], 0.4 + 0.6 * this._rnd(), (this._rnd() - 0.5) * 1.4); this.nextChime = now + 0.7 + 2.3 * this._rnd(); }
      if (now >= this.nextPhrase) { this._phrase(now + 0.05); this.nextPhrase = now + 18 + 22 * this._rnd(); }
      if (now >= this.nextWhale && whales && whales.length) {
        let best = null, bd = 1e9;
        for (const w of whales) { const d = Math.hypot(w.p.x - cx, w.p.y - cy, w.p.z - cz); if (d < bd) { bd = d; best = w; } }
        if (best && bd < 900) this._whale(now + 0.05, Math.min(1, 180 / Math.max(bd, 1)), pan(best.p.x, best.p.y, best.p.z));
        this.nextWhale = now + 12 + 18 * this._rnd();
      }
    } else if (this.pad && now > this.padOff) this._padStop();
    // the portal's hum, from either side
    if (portal && portal.pos && this.world !== 1) {
      const p = portal.pos, d = Math.hypot(p.x - cx, p.y - cy, p.z - cz), o = clamp(portal.openness ?? 0, 0, 1);
      const k = d < HUM_FAR ? o * Math.min(1, 4 / Math.max(d, 1)) * (1 - clamp((d - HUM_FAR + 20) / 20, 0, 1)) : 0;
      if (k > 0.001) {
        if (!this.hum) this._humOn(now);
        this.hum.g.gain.setTargetAtTime(L.hum * k, now, 0.15);
        if (this.hum.pan) this.hum.pan.pan.setTargetAtTime(pan(p.x, p.y, p.z) * 0.8, now, 0.1);
        this.humFar = now + 3;
      } else if (this.hum) {
        this.hum.g.gain.setTargetAtTime(0, now, 0.3);
        if (now > this.humFar) this._humStop();
      }
    }
  }
  // the dream portal starting to open: a harp's arpeggio, rising
  opening() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.03;
    HARP.forEach((f, i) => this._pluck(t + i * 0.09, f, L.harp * (0.7 + 0.3 * i / HARP.length), (i / (HARP.length - 1) - 0.5) * 0.8));
  }
  // a step through it: a swell of air sweeping up (into the dream) or down (waking), a glissando, a chord blooming
  whoosh(toDream) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + 0.02;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(toDream ? 300 : 5000, t); bp.frequency.exponentialRampToValueAtTime(toDream ? 5000 : 300, t + 1.7);
    const g = this._g(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(L.swell, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 2.2);
    src.connect(bp); bp.connect(g); g.connect(this.bus);
    src.start(t); src.stop(t + 2.3);
    src.onended = () => { src.disconnect(); bp.disconnect(); g.disconnect(); };
    const notes = toDream ? HARP : [...HARP].reverse();
    notes.forEach((f, i) => this._pluck(t + 0.25 + i * 0.06, f, L.harp * 0.8, (i / (notes.length - 1) - 0.5) * (toDream ? 0.8 : -0.8)));
    // the chord blooming (Fmaj9: F3 A3 C4 E4 G4)
    for (const f of [174.61, 220.0, 261.63, 329.63, 392.0]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const og = this._g(0); og.gain.setValueAtTime(0, t + 0.6); og.gain.linearRampToValueAtTime(L.bloom, t + 1.6); og.gain.setTargetAtTime(0, t + 2.2, 0.8);
      o.connect(og); og.connect(this.bus); o.start(t + 0.6); o.stop(t + 6.5);
      o.onended = () => { o.disconnect(); og.disconnect(); };
    }
  }

  // ---- the pieces ----
  _g(v) { const g = this.ctx.createGain(); g.gain.value = v; return g; }
  _padOn(now) {
    if (this.pad) { this.pad.g.gain.cancelScheduledValues(now); this.pad.g.gain.setTargetAtTime(L.pad, now, 1.5); this.padOff = Infinity; return; }
    const ctx = this.ctx, g = this._g(0), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.5;
    const lfo = ctx.createOscillator(), lfoG = this._g(500); lfo.frequency.value = 0.05; lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
    const ch = CHORDS[this.chordI], voices = [];
    for (let i = 0; i < 4; i++) {
      const vg = this._g(i === 0 ? 0.5 : 0.28);
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
      o1.type = 'triangle'; o2.type = 'sine';
      o1.frequency.value = ch[i]; o2.frequency.value = ch[i]; o1.detune.value = -5; o2.detune.value = 6;
      o1.connect(vg); o2.connect(vg); vg.connect(lp); o1.start(); o2.start();
      voices.push([o1, o2, vg]);
    }
    lp.connect(g); g.connect(this.bus);
    g.gain.setValueAtTime(0, now); g.gain.setTargetAtTime(L.pad, now, 1.5);
    this.pad = { g, lp, lfo, lfoG, voices }; this.padOff = Infinity;
    this.nextChord = now + 9;
  }
  _padStop() {
    const P = this.pad; if (!P) return;
    for (const [o1, o2, vg] of P.voices) { o1.stop(); o2.stop(); o1.disconnect(); o2.disconnect(); vg.disconnect(); }
    P.lfo.stop(); P.lfo.disconnect(); P.lfoG.disconnect(); P.lp.disconnect(); P.g.disconnect();
    this.pad = null;
  }
  _chord(now) {
    if (!this.pad) return;
    this.chordI = (this.chordI + 1) % CHORDS.length;
    const ch = CHORDS[this.chordI];
    this.pad.voices.forEach(([o1, o2], i) => { o1.frequency.setTargetAtTime(ch[i], now, 1.0); o2.frequency.setTargetAtTime(ch[i], now, 1.0); });
  }
  // a music box's note: a bell's partials, quick to strike, slow to die
  _chime(t, f, vel, panV) {
    const ctx = this.ctx, g = this._g(L.chime * vel);
    let node = g;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = panV; g.connect(p); node = p; }
    node.connect(this.bus);
    let end = 0;
    for (const [r, a, d] of BELL) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * r;
      const og = this._g(0); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(a, t + 0.004); og.gain.setTargetAtTime(0, t + 0.004, d / 3);
      o.connect(og); og.connect(g); o.start(t); o.stop(t + d * 2.2); end = Math.max(end, d * 2.2);
      o.onended = () => { o.disconnect(); og.disconnect(); };
    }
    setTimeout(() => { g.disconnect(); if (node !== g) node.disconnect(); }, (end + 0.3) * 1000 + (t - ctx.currentTime) * 1000);
  }
  _phrase(t) {
    const n = 3 + Math.floor(this._rnd() * 3), s = Math.floor(this._rnd() * (CHIME.length - n));
    for (let i = 0; i < n; i++) this._chime(t + i * 0.22, CHIME[s + i], 0.6 + 0.3 * this._rnd(), (this._rnd() - 0.5) * 0.6);
  }
  // a harp's string: a plucked sine and its octave, dying fast
  _pluck(t, f, amp, panV) {
    const ctx = this.ctx, g = this._g(0);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.006); g.gain.setTargetAtTime(0, t + 0.006, 0.45);
    let node = g;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = panV; g.connect(p); node = p; }
    node.connect(this.bus);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = this._g(0.25);
    o1.type = 'sine'; o2.type = 'triangle'; o1.frequency.value = f; o2.frequency.value = f * 2;
    o1.connect(g); o2.connect(g2); g2.connect(g);
    o1.start(t); o2.start(t); o1.stop(t + 2.4); o2.stop(t + 2.4);
    o1.onended = () => { o1.disconnect(); o2.disconnect(); g2.disconnect(); g.disconnect(); if (node !== g) node.disconnect(); };
  }
  // a whale's call: a moan (falling and rising), a whoop (rising quick) or a groan (low), wet, from its bearing
  _whale(t, k, panV) {
    const ctx = this.ctx, r = this._rnd();
    const kind = r < 0.5 ? 'moan' : r < 0.8 ? 'whoop' : 'groan';
    const [f0, f1, f2, dur] = kind === 'moan' ? [150 + 40 * this._rnd(), 320 + 60 * this._rnd(), 210, 3.6] : kind === 'whoop' ? [180, 520 + 80 * this._rnd(), 480, 1.4] : [95, 70, 62, 2.6];
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = this._g(0.3);
    o.type = 'sine'; o2.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur * 0.55); o.frequency.linearRampToValueAtTime(f2, t + dur);
    o2.frequency.setValueAtTime(f0 * 2, t); o2.frequency.linearRampToValueAtTime(f1 * 2, t + dur * 0.55); o2.frequency.linearRampToValueAtTime(f2 * 2, t + dur);
    const vib = ctx.createOscillator(), vg = this._g(f1 * 0.025); vib.frequency.value = 4.5; vib.connect(vg); vg.connect(o.frequency);
    const bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 1100; bp.Q.value = 0.7;
    const g = this._g(0);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(L.whale * k, t + Math.min(0.7, dur * 0.3)); g.gain.setValueAtTime(L.whale * k, t + dur * 0.75); g.gain.linearRampToValueAtTime(0, t + dur + 0.8);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bp);
    let node = bp;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = panV * 0.85; bp.connect(p); node = p; }
    // (mostly into the hall: the song of something far up in the air)
    const dg = this._g(0.45); node.connect(dg); dg.connect(this.dry); node.connect(this.send);
    const end = t + dur + 1;
    for (const n of [o, o2, vib]) { n.start(t); n.stop(end); }
    o.onended = () => { for (const n of [o, o2, vib, vg, g2, g, bp, dg]) n.disconnect(); if (node !== bp) node.disconnect(); };
  }
  // the portal's hum: a soft glass chord (F5 A5 C6) with a slow shimmer, and a breath of bright air
  _humOn(now) {
    const ctx = this.ctx, g = this._g(0);
    let node = g, pan = null;
    if (ctx.createStereoPanner) { pan = ctx.createStereoPanner(); g.connect(pan); node = pan; }
    node.connect(this.bus);
    const nodes = [];
    [698.46, 880.0, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = (i - 1) * 4;
      const og = this._g(0.33), trem = ctx.createOscillator(), tg = this._g(0.15);
      trem.frequency.value = 0.3 + 0.17 * i; trem.connect(tg); tg.connect(og.gain);
      o.connect(og); og.connect(g); o.start(); trem.start();
      nodes.push(o, og, trem, tg);
    });
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true; src.playbackRate.value = 1.2;
    const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 6000; hp.Q.value = 0.9;
    const ng = this._g(0.08); src.connect(hp); hp.connect(ng); ng.connect(g); src.start();
    nodes.push(src, hp, ng);
    this.hum = { g, pan, nodes };
  }
  _humStop() {
    const H = this.hum; if (!H) return;
    for (const n of H.nodes) { if (n.stop) n.stop(); n.disconnect(); }
    H.g.disconnect(); if (H.pan) H.pan.disconnect();
    this.hum = null;
  }
  // the hall: a stereo tail of noise dying away (3.6 s), its highs dying sooner
  _impulse(sec) {
    const ctx = this.ctx, n = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n, a = 0.05 + 0.6 * x;                          // (the low-pass closing as it dies)
        lp += (Math.random() * 2 - 1 - lp) * (1 - a);
        d[i] = lp * Math.pow(1 - x, 2.2) * Math.exp(-x * 2.5) * (i < ctx.sampleRate * 0.012 ? i / (ctx.sampleRate * 0.012) : 1);
      }
    }
    return buf;
  }
  _noise() {
    const ctx = this.ctx, n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
}
