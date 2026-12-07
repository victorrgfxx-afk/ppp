// (V130) All the sound of the portal on the hill and of the dark world beyond it, made here: no files, no network.
// It lives inside the game's own graph (audio.js) and only adds to it:
//
//   audio.master ──┬── dryLP ── dry ─────────────────────────────────────────┬──► audio.micHP → micPk → comp → out
//                  └── wetLP ──► revIn ──► hall (convolver) ──► wet ──► fx ──┘
//   the dark bed (wind, drone, bell, choir) ──► bedDry ──► fx       └► bedWet ──► revIn
//   the portal (hum, sizzle, crackle, opening) ──► air ──► dist ──► pan ──► fx       dist ──► send ──► revIn
//   the crossing (whoosh) ──► fx
//
// - The dark bus. In the normal world it is a plain wire: dryLP sits exactly at Nyquist, where a biquad low-pass is
//   exactly 1 (the spec's own special case), dry is 1 and wet is 0 - what the game plays reaches micHP bit for bit as
//   before. In the dark world the highs go dull (dryLP down to ~3 kHz, by its detune: an even glide on the ear) and a
//   long, dark hall opens under everything (wet ~0.35); both glide over ~1.5 s.
// - fx carries everything this module plays itself. It goes round audio.master, so it follows the game's mute here.
// - Groups that are silent for long (the bed and the hall in the normal world, the portal far away, the bell between
//   its tolls) are disconnected, so the browser does not spend a convolver and some sixty oscillators and filters on
//   silence; and what slow LFOs sweep runs at k-rate (see kRate()).

const TAU_BUS = 0.45;        // s: the bus' glide between the worlds (setTargetAtTime: ~95 % in 1.35 s)
const TAU_BED = 0.6;         // s: the dark bed's fade in and out (~95 % in 1.8 s)
const DARK_CUT = 3000;       // Hz: where the dark world's highs go
const DARK_WET = 0.35;       // the dark hall's level in the dark world
const HALL_S = 4.8, HALL_RT60 = 5.0;   // s: the hall's impulse response, and its decay to -60 dB for the lows (broadband,
                                       // measured: ~4.4 s - the highs die sooner; cut at 4.8 s, the lows are 58 dB down)
const P_REF = 4, P_FAR = 120, P_FADE = 40;   // m: the hum is full within P_REF, 1/d beyond, gone at P_FAR (eased over the last P_FADE)
const LOOK = 0.12;           // s: how far ahead the crackle is scheduled (more than a slow frame)

// levels (calibrated offline: see the report - the bed ~-27 dBFS RMS, the hum ~-28 dBFS RMS at 5 m, the crossing
// peaking ~-4 dBFS, all before the game's compressor)
const L = {
  wind: 0.62, drone: 0.055, bellDry: 0.11, bellWet: 0.2, pad: 0.06, bedSend: 0.3,
  hum: 0.18, sizzle: 0.24, crackle: 1.2, portalSend: 0.45,
  suck: 0.9, whistle: 0.1, sub: 0.52, growl: 0.12, thump: 0.6, hit: 0.2, boomSend: 0.6,
  air: 1.3, shimmer: 0.05, push: 0.24,
  swell: 2.2, rise: 0.08, bloom: 0.25,
};

// the dark choir's chords (three voices each, low and close, gliding from one to the next): D minor and its shadows
const CHORDS = [
  [146.83, 174.61, 220.00],   // D minor
  [146.83, 174.61, 233.08],   // B flat over D
  [146.83, 196.00, 233.08],   // G minor over D
  [138.59, 164.81, 220.00],   // A: its C sharp and E, no root
  [146.83, 155.56, 196.00],   // D, E flat, G: the Neapolitan's rub against the drone
  [138.59, 164.81, 196.00],   // C sharp diminished: unresolved
];

// a far, big church bell (nominal D4): [ratio to the nominal, amplitude, decay time constant s]. Hum, prime, tierce
// (the minor third that makes a bell sound like a bell - and a sad one), quint, nominal and up; three of them split in
// two close modes, as real bells are (the slow "wah" as they beat), the low ones ringing longest
const BELL_F = 293.66;
const BELL = [
  [0.25, 0.4, 3.4], [0.2507, 0.28, 3.1], [0.5, 0.5, 2.6], [0.5021, 0.3, 2.4], [0.597, 0.55, 2.0], [0.749, 0.2, 1.6],
  [1.0, 0.55, 1.4], [1.0031, 0.25, 1.3], [1.252, 0.22, 1.0], [1.502, 0.18, 0.8], [2.013, 0.12, 0.55], [2.53, 0.07, 0.4],
];

function gainNode(ctx, v) { const g = ctx.createGain(); g.gain.value = v; return g; }
function filter(ctx, type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// A node whose parameters only move slowly (an LFO of a few Hz at most, a glide, a per-frame target): its params to
// k-rate, read once per 128-frame render quantum. A biquad left a-rate with a modulated input recomputes its
// coefficients (sin, cos, pow) for every sample, an oscillator its exp2(detune) - for a sweep of 0.05 Hz, or a 5 Hz
// vibrato of a few cents, the steps every ~3 ms are inaudible, and the cost drops several times. (Browsers without
// automationRate, or a param that refuses it: left as it is.)
function kRate(node) {
  for (const k of ['frequency', 'detune', 'Q', 'gain']) {
    const p = node[k];
    if (p && 'automationRate' in p) { try { p.automationRate = 'k-rate'; } catch { /* (stays a-rate) */ } }
  }
  return node;
}

// Glide an AudioParam to v from now. Going back to the normal world (exact), land on v exactly after 10 time
// constants: setTargetAtTime only approaches its target, and the normal world must end up bit-exact, not just close.
function glide(p, v, now, tau, exact) {
  p.cancelScheduledValues(now);
  p.setTargetAtTime(v, now, tau);
  if (exact) p.setValueAtTime(v, now + tau * 10);
}

// The dark world's hall: a long cave / cathedral tail made from noise. Each side its own noise (the two ears hear
// different reflections: a wide, enveloping tail); an exponential decay (rt60: -60 dB, for the lows); the highs dying
// first (a low-pass that closes along the tail, ~3 kHz to ~330 Hz: stone and air swallow them); a gentle high-pass (no
// rumble piling up); a short gap before it (the nearest walls are far) and a soft onset (it blooms, it does not slap);
// a fade over its last 0.3 s (no click where it is cut). Scaled so that a low-mid sound comes out as loud as it went
// in (the expected |H(f)|^2 of the noise under its envelope, 1); `wet` sets its level. A fixed seed: the same hall
// every time and in every test.
function makeHall(ctx, seconds, rt60) {
  const sr = ctx.sampleRate, n = Math.floor(seconds * sr), buf = ctx.createBuffer(2, n, sr);
  const pre = Math.floor(0.02 * sr), bloom = 0.08 * sr, fade = Math.floor(0.3 * sr);
  const k = Math.exp(-6.907755 / (rt60 * sr)), hp = 1 / (1 + 2 * Math.PI * 70 / sr);
  let s = 0x2545f491;
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let env = 1, lp = 0, hx = 0, hy = 0, a = 0, e2 = 0;
    for (let i = pre; i < n; i++) {
      const j = i - pre;
      if ((j & 127) === 0) a = 1 - Math.exp(-2 * Math.PI * (330 + 2700 * Math.exp(-j / (1.2 * sr))) / sr);
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;          // xorshift32
      const w = s / 2147483648;                             // white, -1..1
      lp += a * (w - lp);
      hy = hp * (hy + lp - hx); hx = lp;
      let g = env; env *= k;
      if (j < bloom) { const u = j / bloom; g *= u * u * (3 - 2 * u); }
      if (i >= n - fade) g *= (n - i) / fade;
      d[i] = hy * g; e2 += w * w * g * g;
    }
    const sc = 1 / Math.sqrt(e2 || 1);
    for (let i = pre; i < n; i++) d[i] *= sc;
  }
  return buf;
}

// a soft saturation (the boom's growl): made once
let TANH = null;
function tanhCurve() {
  if (!TANH) { TANH = new Float32Array(1024); for (let i = 0; i < 1024; i++) TANH[i] = Math.tanh((i / 511.5 - 1) * 3); }
  return TANH;
}

export class DarkAudio {
  constructor(audio) {
    this.audio = audio;
    this.ctx = null;             // set by attach(), once audio.ctx exists
    this.world = 0;              // 0: the normal world, 1: the dark one
    this._rnd = Math.random;     // (the offline tests swap in a seeded one)
  }

  // Build everything and splice the dark bus in between audio.master and audio.micHP. Only once audio.ctx exists
  // (audio.start(), the player's first click); calling it again, or before that, does nothing. Best called right
  // after audio.start(), while nothing plays yet: re-routing master is a graph change, and a sound playing across it
  // could lose (or double) one render quantum (~3 ms).
  attach() {
    if (this.ctx) return;
    const a = this.audio;
    if (!a || !a.ctx || !a.master || !a.micHP) return;
    const ctx = this.ctx = a.ctx;
    this._nyq = ctx.sampleRate / 2;
    this._darkCents = 1200 * Math.log2(DARK_CUT / this._nyq);
    this._noise = a.noise || this._makeNoise();
    this._hasPan = typeof ctx.createStereoPanner === 'function';
    this._hallOn = false; this._bedOn = false; this._pOn = false;
    this._sleepAt = 0; this._nextBell = 0; this._nextChord = 0; this._chordI = 0;
    this._openT0 = -1e9; this._openEnd = -1e9;
    this._muteV = a.muted ? 0 : 1;
    this._lastG = -1; this._lastPan = 2; this._lastCut = -1; this._lastHum = -1; this._lastSiz = -1;
    this._buildBus();
    this._buildBed();
    this._buildPortal();
    if (this.world) this._toWorld(1, ctx.currentTime, true);     // (setWorld(1) came before the context did)
    // the game's mute button sits in the pause menu, where update() is not called: follow audio.setMuted at once
    if (typeof a.setMuted === 'function') {
      const setMuted = a.setMuted;
      a.setMuted = (m) => { setMuted.call(a, m); this._syncMute(); };
    }
  }

  // Per frame. dt: s (unused: the audio clock rules); camera: the three.js camera (its matrixWorld); portal: { pos,
  // normal, openness 0..1 }; world: 0|1 - a change switches the worlds (setWorld). A few setTargetAtTime calls, the
  // crackle's bursts a little ahead, now and then the bell or the choir's chord; no objects, arrays or closures are
  // made (only the engine's own boxing of the doubles crossing into the browser, e.g. ctx.currentTime: ~24 B).
  update(dt, { camera, portal, world } = {}) {
    if (!this.ctx) { this.attach(); if (!this.ctx) return; }
    const now = this.ctx.currentTime;
    if (world !== undefined && (world ? 1 : 0) !== this.world) this.setWorld(world);
    this._syncMute();
    this._updatePortal(now, camera, portal);
    if (this.world) {
      // the dark world's slow events: a far bell every 20-40 s, the choir's chord moving every 12-22 s
      if (now >= this._nextBell) { this._toll(now + 0.03); this._nextBell = now + 20 + 20 * this._rnd(); }
      if (now >= this._nextChord) { this._chord(now, 1.6); this._nextChord = now + 12 + 10 * this._rnd(); }
    }
    if (this._bell.on && now > this._bell.off) { this._bell.lp.disconnect(); this._bell.on = false; }
    if (!this.world && now > this._sleepAt) {
      // long back in the normal world, the bed and the hall silent: let them sleep
      this._setBed(false); this._setHall(false);
    }
  }

  // Switch the worlds (0: normal, 1: dark): the bus glides (~1.5 s), the bed fades (~2 s). update() calls it when
  // its `world` changes, so calling it directly is optional.
  setWorld(w) {
    w = w ? 1 : 0;
    if (w === this.world) return;
    this.world = w;
    if (this.ctx) this._toWorld(w, this.ctx.currentTime, false);
  }

  // The portal starting to open (from a slit to full over ~3 s): a rising swell and a gathering crackle, heard from
  // where the portal was last placed by update(). Ignored while one is still playing.
  opening() {
    if (!this.ctx) return;
    const ctx = this.ctx, now = ctx.currentTime, t = now + 0.02;
    if (now < this._openEnd) return;
    this._openT0 = t; this._openEnd = t + 3.4;
    this._setPortal(true);
    if (this._lastG < 0) { this._pDist.gain.setValueAtTime(0.8, now); this._lastG = 0.8; }   // (never placed: as if near, ahead)
    const out = gainNode(ctx, 1); out.connect(this._pIn);
    // the swell: a band of noise rising from the depths and narrowing to a whistle as it climbs, swelling the way a
    // reversed echo does, full as the opening reaches its size
    const n = this._shot(0.7), bp = filter(ctx, 'bandpass', 160, 1.2), g = ctx.createGain();
    bp.frequency.setValueAtTime(160, t); bp.frequency.exponentialRampToValueAtTime(1900, t + 2.9);
    bp.Q.setValueAtTime(1.2, t); bp.Q.linearRampToValueAtTime(5, t + 2.9);
    g.gain.setValueAtTime(L.swell * 0.03, t); g.gain.exponentialRampToValueAtTime(L.swell, t + 2.75); g.gain.linearRampToValueAtTime(0, t + 3.3);
    n.connect(bp); bp.connect(g); g.connect(out); n.start(t, this._rnd() * 1.5); n.stop(t + 3.4);
    // its tone: two saws a hair apart gliding up two octaves (A1 to A3: the hum's own note, coming up), behind a
    // low-pass that opens with them
    const lp = filter(ctx, 'lowpass', 300, 4), tg = ctx.createGain();
    lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(2200, t + 2.8);
    tg.gain.setValueAtTime(L.rise * 0.03, t); tg.gain.exponentialRampToValueAtTime(L.rise, t + 2.7); tg.gain.linearRampToValueAtTime(0, t + 3.2);
    for (const f of [55, 55.6]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 4, t + 2.8);
      o.connect(lp); o.start(t); o.stop(t + 3.3);
    }
    lp.connect(tg); tg.connect(out);
    // the bloom: as it stands open, a soft low "whumm"
    const b = ctx.createOscillator(), bg = ctx.createGain(), tb = t + 2.7;
    b.frequency.setValueAtTime(82, tb); b.frequency.exponentialRampToValueAtTime(48, tb + 0.7);
    bg.gain.setValueAtTime(0, tb); bg.gain.linearRampToValueAtTime(L.bloom, tb + 0.06); bg.gain.setTargetAtTime(0, tb + 0.06, 0.18);
    b.connect(bg); bg.connect(out); b.start(tb); b.stop(t + 3.9);
    b.onended = () => out.disconnect();          // (the last to end lets the whole one-shot go)
    // (the crackle: update() thickens the portal's own crackle over these 3 s)
  }

  // The crossing (~1.5 s), on the dry way to the microphone (not darkened). toDark: a reverse swell sucking in, then
  // a deep boom and a sub drop; back: a bright, airy release.
  whoosh(toDark) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + 0.02, out = gainNode(ctx, 1);
    out.connect(this.fx);
    // the portal's own sound drawn into the crossing for a moment, then back (no hum piled on the boom)
    const duck = this._pIn.gain;
    duck.cancelScheduledValues(t); duck.setTargetAtTime(0.35, t, toDark ? 0.25 : 0.06); duck.setTargetAtTime(1, t + (toDark ? 1.0 : 0.5), 0.35);
    if (toDark) {
      const T = 0.72;                            // the suck runs up to the crossing; the boom is the crossing
      // the suck: two bands of noise (left and right, different noise) swelling up as a reversed echo does, rising,
      // closing in to the middle, cut dead at the crossing
      for (let s = -1; s <= 1; s += 2) {
        const src = this._shot(s < 0 ? 0.8 : 1.12), bp = filter(ctx, 'bandpass', 250, 1.3), g = ctx.createGain(), p = this._panner(0);
        bp.frequency.setValueAtTime(250, t); bp.frequency.exponentialRampToValueAtTime(3200, t + T);
        g.gain.setValueAtTime(L.suck * 0.012, t); g.gain.exponentialRampToValueAtTime(L.suck, t + T); g.gain.linearRampToValueAtTime(0, t + T + 0.025);
        if (p.pan) { p.pan.setValueAtTime(s * 0.9, t); p.pan.linearRampToValueAtTime(0, t + T); }
        src.connect(bp); bp.connect(g); g.connect(p); p.connect(out); src.start(t, this._rnd() * 1.2); src.stop(t + T + 0.05);
      }
      // the air drawn in after it, a thin whistle climbing faster at the end
      const ws = this._shot(1), wf = filter(ctx, 'bandpass', 500, 9), wg = ctx.createGain();
      wf.frequency.setValueAtTime(500, t); wf.frequency.exponentialRampToValueAtTime(2600, t + T);
      wg.gain.setValueAtTime(L.whistle * 0.02, t); wg.gain.exponentialRampToValueAtTime(L.whistle, t + T); wg.gain.linearRampToValueAtTime(0, t + T + 0.02);
      ws.connect(wf); wf.connect(wg); wg.connect(out); ws.start(t, this._rnd()); ws.stop(t + T + 0.05);
      // the boom - the crossing itself: a sine falling from 70 to 24 Hz (felt more than heard); its growl for the
      // speakers that cannot play that (a saturated saw falling with it, low-passed); the thump of the air slammed (low
      // noise); a dull mid crack for its first instant. The thump and the growl also go into the hall: in the dark
      // world, opening round you as you arrive, the boom rings on
      const tb = t + T, toHall = gainNode(ctx, L.boomSend);
      toHall.connect(this.revIn); this._setHall(true); this._sleepAt = Math.max(this._sleepAt, tb + 6);
      const sub = ctx.createOscillator(), sg = ctx.createGain();
      sub.frequency.setValueAtTime(70, tb); sub.frequency.exponentialRampToValueAtTime(24, tb + 1.0);
      sg.gain.setValueAtTime(0, tb); sg.gain.linearRampToValueAtTime(L.sub, tb + 0.008); sg.gain.setTargetAtTime(0, tb + 0.008, 0.3);
      sub.connect(sg); sg.connect(out); sub.start(tb); sub.stop(tb + 1.7);
      const gr = ctx.createOscillator(), sh = ctx.createWaveShaper(), gl = filter(ctx, 'lowpass', 420, 2), gg = ctx.createGain();
      gr.type = 'sawtooth'; gr.frequency.setValueAtTime(110, tb); gr.frequency.exponentialRampToValueAtTime(40, tb + 0.8);
      sh.curve = tanhCurve();
      gg.gain.setValueAtTime(0, tb); gg.gain.linearRampToValueAtTime(L.growl, tb + 0.01); gg.gain.setTargetAtTime(0, tb + 0.01, 0.16);
      gr.connect(sh); sh.connect(gl); gl.connect(gg); gg.connect(out); gg.connect(toHall); gr.start(tb); gr.stop(tb + 1.2);
      const th = this._shot(0.5), tf = filter(ctx, 'lowpass', 170, 1), tgn = ctx.createGain();
      tgn.gain.setValueAtTime(0, tb); tgn.gain.linearRampToValueAtTime(L.thump, tb + 0.004); tgn.gain.setTargetAtTime(0, tb + 0.004, 0.11);
      th.connect(tf); tf.connect(tgn); tgn.connect(out); tgn.connect(toHall); th.start(tb, this._rnd()); th.stop(tb + 0.9);
      const hi = this._shot(1), hf = filter(ctx, 'bandpass', 800, 0.9), hg = ctx.createGain();
      hg.gain.setValueAtTime(0, tb); hg.gain.linearRampToValueAtTime(L.hit, tb + 0.002); hg.gain.setTargetAtTime(0, tb + 0.002, 0.025);
      hi.connect(hf); hf.connect(hg); hg.connect(out); hi.start(tb, this._rnd()); hi.stop(tb + 0.3);
      sub.onended = () => { out.disconnect(); toHall.disconnect(); };     // (the last to end lets it all go)
    } else {
      // the release: a breath of bright air let go - two bands of noise (left and right) opening upward and spreading
      // out from the middle; a shimmer of high partials (E major: bright, open, after the dark); a soft low push (the
      // pressure let go)
      for (let s = -1; s <= 1; s += 2) {
        const src = this._shot(s < 0 ? 1.15 : 1.4), hp = filter(ctx, 'highpass', 900, 0), bp = filter(ctx, 'bandpass', 1500, 0.7);
        const g = ctx.createGain(), p = this._panner(0);
        bp.frequency.setValueAtTime(1500, t); bp.frequency.exponentialRampToValueAtTime(7000, t + 1.1);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(L.air, t + 0.16); g.gain.setTargetAtTime(0, t + 0.16, 0.32);
        if (p.pan) { p.pan.setValueAtTime(s * 0.1, t); p.pan.linearRampToValueAtTime(s * 0.8, t + 1.2); }
        src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(p); p.connect(out); src.start(t, this._rnd() * 1.2); src.stop(t + 1.8);
      }
      const SH = [1318.5, 1975.5, 2637.0, 3322.4];
      let last = null;
      for (let i = 0; i < SH.length; i++) {
        const o = ctx.createOscillator(), g = ctx.createGain(), p = this._panner(i & 1 ? 0.5 : -0.5), ts = t + 0.05 + 0.05 * i;
        o.frequency.value = SH[i] * (0.997 + 0.006 * this._rnd());
        g.gain.setValueAtTime(0, ts); g.gain.linearRampToValueAtTime(L.shimmer * (1 - 0.15 * i), ts + 0.03); g.gain.setTargetAtTime(0, ts + 0.03, 0.38);
        o.connect(g); g.connect(p); p.connect(out); o.start(ts); o.stop(ts + 2.3);
        last = o;
      }
      const pu = ctx.createOscillator(), pg = ctx.createGain();
      pu.frequency.setValueAtTime(90, t); pu.frequency.exponentialRampToValueAtTime(55, t + 0.25);
      pg.gain.setValueAtTime(0, t); pg.gain.linearRampToValueAtTime(L.push, t + 0.01); pg.gain.setTargetAtTime(0, t + 0.01, 0.08);
      pu.connect(pg); pg.connect(out); pu.start(t); pu.stop(t + 0.6);
      last.onended = () => out.disconnect();
    }
  }

  // ---------------------------------------------------------------- the build

  _buildBus() {
    const ctx = this.ctx, a = this.audio;
    // the dry way: in the normal world the low-pass is at Nyquist (exactly 1) and dry is 1; the dark world pulls its
    // detune down (an even glide in pitch, and frequency itself never has to come back exactly)
    const dryLP = this.dryLP = kRate(filter(ctx, 'lowpass', this._nyq, -3));
    const dry = this.dry = gainNode(ctx, 1);
    // the wet way: dulled before the hall too, then the hall, then its level (0 in the normal world)
    const wetLP = this.wetLP = filter(ctx, 'lowpass', 2200, -3);
    this.revIn = gainNode(ctx, 1);
    const hall = this.hall = ctx.createConvolver();
    hall.normalize = false; hall.buffer = makeHall(ctx, HALL_S, HALL_RT60);
    this.wet = gainNode(ctx, 0);
    this.fx = gainNode(ctx, this._muteV);
    // the new way first, then the old one undone (see attach())
    a.master.connect(dryLP); dryLP.connect(dry); dry.connect(a.micHP);
    a.master.connect(wetLP); wetLP.connect(this.revIn);
    hall.connect(this.wet); this.wet.connect(this.fx); this.fx.connect(a.micHP);
    try { a.master.disconnect(a.micHP); } catch { /* (it was not wired straight to micHP: nothing to undo) */ }
  }

  _buildBed() {
    const ctx = this.ctx;
    // two ways out, faded together with the world: the bed itself, and what of it goes into the hall
    this.bedDry = gainNode(ctx, 0); this.bedWet = gainNode(ctx, 0);
    const mix = gainNode(ctx, 1), send = gainNode(ctx, L.bedSend);
    mix.connect(this.bedDry); mix.connect(send); send.connect(this.bedWet);
    const wind = gainNode(ctx, 1); wind.connect(mix);
    this._bedParts = { wind };                   // (each part's way out, kept to tune them one by one)

    // the wind: a hollow howl - noise through two narrow, resonant band-passes (a gale over the mouth of a cave), each
    // swept by two slow LFOs of unrelated rates (the sweep never quite repeats), each gusting in level, one to each side
    for (const [rate, off, f, q, d1, r1, d2, r2, gr, pan] of [
      [0.55, 0.0, 430, 8, 150, 0.043, 90, 0.071, 0.11, -0.45],
      [0.47, 0.9, 700, 10, 210, 0.057, 120, 0.031, 0.083, 0.45]]) {
      const n = this._loop(rate, off), bp = kRate(filter(ctx, 'bandpass', f, q)), g = gainNode(ctx, L.wind), p = this._panner(pan);
      this._lfo(r1, d1, bp.frequency); this._lfo(r2, d2, bp.frequency); this._lfo(gr, L.wind * 0.45, g.gain);
      n.connect(bp); bp.connect(g); g.connect(p); p.connect(wind);
    }

    // the drone, on D, deep: a sub an octave under it; two saws a hair apart, one to each side (beating every ~3 s, the
    // sound slowly turning between the ears); two soft triangles on the fifth (beating a little faster); all under a
    // low-pass that breathes very slowly; and now and then a minor second over it (E flat against D: a rough flutter)
    // that swells in and fades again - the unease
    const dr = gainNode(ctx, L.drone), dlp = kRate(filter(ctx, 'lowpass', 230, 3));
    this._lfo(0.021, 110, dlp.frequency);
    dlp.connect(dr); dr.connect(mix);
    const sub = this._osc('sine', 36.71), sg = gainNode(ctx, 0.4); sub.connect(sg); sg.connect(dr);
    for (const [type, f, lvl, pan] of [['sawtooth', 73.42, 0.5, -0.3], ['sawtooth', 73.75, 0.5, 0.3], ['triangle', 109.84, 0.35, -0.15], ['triangle', 110.27, 0.35, 0.15]]) {
      const o = this._osc(type, f), g = gainNode(ctx, lvl), p = this._panner(pan);
      o.connect(g); g.connect(p); p.connect(dlp);
    }
    const ten = this._osc('sine', 77.78), tg = gainNode(ctx, 0.07);
    this._lfo(0.017, 0.07, tg.gain); ten.connect(tg); tg.connect(dr);
    this._bedParts.drone = dr;

    // the bell: its partials are made once and run at 0; each toll strikes their gains (_toll()) - and connects them,
    // for as long as it rings (update() lets them go ~16 s on: no oscillators spent on the silence between tolls). Far
    // away: a soft attack, its highs taken by the air, and most of it heard through the hall
    const bLP = filter(ctx, 'lowpass', 1500, -3), bPan = this._panner(0);
    const bDry = gainNode(ctx, L.bellDry), bWet = gainNode(ctx, L.bellWet);
    this._bell = { parts: [], lp: bLP, pan: bPan, on: false, off: 0 };
    for (const [r, amp, tau] of BELL) {
      const o = this._osc('sine', BELL_F * r), g = gainNode(ctx, 0);
      o.connect(g); g.connect(bLP); this._bell.parts.push({ g, amp, tau });
    }
    bPan.connect(bDry); bDry.connect(mix); bPan.connect(bWet); bWet.connect(this.bedWet);
    this._bedParts.bell = bPan;

    // the choir: far off and faint - three voices, each two saws a few cents apart (one heard left, one right) with a
    // slow vibrato that differs between the sides, through two vowel formants (an open "oh"; fixed: an LFO on a
    // biquad's frequency would cost a coefficient computation per sample); the chord moves every 12-22 s (_chord()),
    // gliding, and the whole swells and ebbs very slowly
    const side = [gainNode(ctx, 1), gainNode(ctx, 1)], vib = [gainNode(ctx, 7), gainNode(ctx, 7)];
    this._osc('sine', 4.7).connect(vib[0]); this._osc('sine', 5.3).connect(vib[1]);
    this._pad = [];
    for (let v = 0; v < 3; v++) {
      const pair = [];
      for (let s = 0; s < 2; s++) {
        const o = kRate(this._osc('sawtooth', CHORDS[0][v]));
        o.detune.value = s ? 6 : -6; vib[s].connect(o.detune); o.connect(side[s]); pair.push(o);
      }
      this._pad.push(pair);
    }
    const pad = gainNode(ctx, L.pad);
    this._lfo(0.029, L.pad * 0.6, pad.gain);
    for (let s = 0; s < 2; s++) {
      const f1 = filter(ctx, 'bandpass', 560, 5), f2 = filter(ctx, 'bandpass', 1050, 7), g2 = gainNode(ctx, 0.6), p = this._panner(s ? 0.55 : -0.55);
      side[s].connect(f1); side[s].connect(f2); f1.connect(p); f2.connect(g2); g2.connect(p); p.connect(pad);
    }
    pad.connect(mix);
    this._bedParts.pad = pad;
  }

  _buildPortal() {
    const ctx = this.ctx;
    // the way out: all the portal makes → the air (a low-pass closing with distance) → the distance law → its side
    // (left/right) → fx; and, after the distance law, a send into the hall (it rings there in the dark world)
    this._pIn = gainNode(ctx, 1);
    this._pAir = kRate(filter(ctx, 'lowpass', Math.min(18000, this._nyq), -3));
    this._pDist = gainNode(ctx, 0);              // (0 until update() places it)
    this._pPan = this._panner(0);
    this._pSend = gainNode(ctx, L.portalSend);
    this._pIn.connect(this._pAir); this._pAir.connect(this._pDist); this._pDist.connect(this._pPan); this._pDist.connect(this._pSend);

    // the hum: a low pulsing drone on A (the dark drone's fifth) - two saws a hair apart and a sine an octave up,
    // under a resonant low-pass, its level throbbing 2.6 times a second and swelling slower; over it a thin, high,
    // wavering sine. All scaled by the openness (_humG)
    this._humG = gainNode(ctx, 0);
    const hlp = filter(ctx, 'lowpass', 320, 6), pulse = gainNode(ctx, 0.55);
    this._lfo(2.6, 0.4, pulse.gain); this._lfo(0.37, 0.1, pulse.gain);
    for (const [type, f] of [['sawtooth', 55], ['sawtooth', 55.31], ['sine', 110.4]]) {
      const o = this._osc(type, f), g = gainNode(ctx, 0.5); o.connect(g); g.connect(hlp);
    }
    hlp.connect(pulse); pulse.connect(this._humG);
    const sing = kRate(this._osc('sine', 659.3)), sgn = gainNode(ctx, 0.025);
    this._lfo(0.23, 18, sing.detune); sing.connect(sgn); sgn.connect(this._humG);
    this._humG.connect(this._pIn);

    // the sizzle: a thin hiss of energy throbbing with the hum (its LFO starts with the hum's: in step)
    const sz = this._loop(1, 0.37), szf = filter(ctx, 'bandpass', 5200, 0.8), szp = gainNode(ctx, 0.6);
    this._lfo(2.6, 0.4, szp.gain);
    this._sizG = gainNode(ctx, 0);
    sz.connect(szf); szf.connect(szp); szp.connect(this._sizG); this._sizG.connect(this._pIn);

    // the crackle: two voices, each noise through a band-pass whose centre is set per burst, gated by short bursts
    // scheduled a little ahead by update() (_crackle())
    this._crOut = gainNode(ctx, L.crackle); this._crOut.connect(this._pIn);
    this._cr = [];
    for (const [rate, off, lo, span, q] of [[1, 0.8, 1800, 3500, 2.5], [1.37, 1.4, 3500, 4500, 3.5]]) {
      const n = this._loop(rate, off), f = kRate(filter(ctx, 'bandpass', lo, q)), g = gainNode(ctx, 0);
      n.connect(f); f.connect(g); g.connect(this._crOut);
      this._cr.push({ f, g, lo, span, next: 0 });
    }
  }

  // ---------------------------------------------------------------- per frame

  _updatePortal(now, camera, portal) {
    const e = camera && camera.matrixWorld && camera.matrixWorld.elements, P = portal && portal.pos;
    let d = Infinity, px = 0, pz = 0;
    if (e && P) { px = P.x - e[12]; pz = P.z - e[14]; const py = P.y - e[13]; d = Math.sqrt(px * px + py * py + pz * pz); }
    if (d !== d) d = Infinity;                   // (NaN: nowhere)
    // awake within ~130 m (or while it opens), asleep beyond ~140 m (between: as it was - no flapping)
    const opening = now < this._openEnd;
    if (!this._pOn && (opening || d < P_FAR + 10)) this._setPortal(true);
    else if (this._pOn && !opening && d > P_FAR + 20) this._setPortal(false);
    if (!this._pOn) return;

    // its level by distance: full within P_REF, 1/d beyond, eased out to nothing by P_FAR
    if (d < Infinity) {
      let g = d > P_REF ? P_REF / d : 1;
      if (d >= P_FAR) g = 0;
      else if (d > P_FAR - P_FADE) { const k = (P_FAR - d) / P_FADE; g *= k * k * (3 - 2 * k); }
      if (Math.abs(g - this._lastG) > 0.004 * this._lastG + 1e-5) { this._pDist.gain.setTargetAtTime(g, now, 0.06); this._lastG = g; }
      // its side: the bearing against the camera's right, level (as storm.js does it), narrowing up close - the
      // opening is wider than you are; stepping through it, it is all round you
      const dl = Math.sqrt(px * px + pz * pz), rl = Math.sqrt(e[0] * e[0] + e[2] * e[2]) || 1;
      let pan = dl > 0.01 ? (px * e[0] + pz * e[2]) / (dl * rl) : 0;
      pan *= 0.7 * clamp((d - 1.5) / 3, 0, 1);
      if (this._hasPan && Math.abs(pan - this._lastPan) > 0.01) { this._pPan.pan.setTargetAtTime(pan, now, 0.05); this._lastPan = pan; }
      // the air: the farther, the duller; behind you a little duller still (the head's shadow)
      const fl = Math.sqrt(e[8] * e[8] + e[10] * e[10]) || 1, front = dl > 0.01 ? -(px * e[8] + pz * e[10]) / (dl * fl) : 1;
      const cut = clamp(19000 * Math.exp(-d / 40) * (front < 0 ? 1 + 0.4 * front : 1), 700, this._nyq);
      if (Math.abs(cut - this._lastCut) > 0.03 * this._lastCut) { this._pAir.frequency.setTargetAtTime(cut, now, 0.08); this._lastCut = cut; }
    }

    // its openness: a slit hums faintly and barely crackles; open, the whole of it
    let o = portal ? +portal.openness : 0;
    o = o === o ? clamp(o, 0, 1) : 0;
    const hum = L.hum * (0.12 + 0.88 * o), siz = L.sizzle * (0.05 + 0.95 * o * o);
    if (Math.abs(hum - this._lastHum) > 0.004) { this._humG.gain.setTargetAtTime(hum, now, 0.1); this._lastHum = hum; }
    if (Math.abs(siz - this._lastSiz) > 0.004) { this._sizG.gain.setTargetAtTime(siz, now, 0.1); this._lastSiz = siz; }
    // opening (opening()): the crackle gathers over ~3 s, then settles back to the portal's own
    let boost = 0;
    if (opening) { const s = (now - this._openT0) / 2.9; boost = s < 0 ? 0 : s < 1 ? s * s : Math.max(0, 1 - (s - 1) * 4); }
    if (d < P_FAR) this._crackle(now, 1.2 + 18 * o + 45 * boost, (0.3 + 0.7 * o) * (1 + 0.3 * boost));
  }

  // the crackle's bursts, up to LOOK s ahead: each a few ms of band-passed noise (1-40 ms, the short ones the most),
  // its own pitch and strength, the gaps random (a Poisson process at `rate` a second per voice)
  _crackle(now, rate, amp) {
    const rnd = this._rnd;
    for (let i = 0; i < this._cr.length; i++) {
      const v = this._cr[i];
      if (v.next < now) v.next = now + 0.005 + 0.05 * rnd();
      while (v.next < now + LOOK) {
        const t = v.next, r = rnd(), dur = 0.003 + 0.035 * r * r, q = rnd(), a = amp * (0.25 + 0.75 * q * q);
        v.f.frequency.setValueAtTime(v.lo + v.span * rnd(), t);
        v.g.gain.setValueAtTime(0, t);
        v.g.gain.linearRampToValueAtTime(a, t + 0.0012);
        v.g.gain.setTargetAtTime(0, t + 0.0012, dur * 0.35);
        v.next = t + dur - Math.log(1 - 0.999 * rnd()) / rate;
      }
    }
  }

  // a toll of the far bell at t: from a random side, a little different in strength each time
  _toll(t) {
    const b = this._bell, k = 0.75 + 0.25 * this._rnd();
    if (!b.on) { b.lp.connect(b.pan); b.on = true; }
    b.off = t + 16;                              // (by then its longest partial is down 40+ dB, under the hall's tail)
    if (b.pan.pan) b.pan.pan.setValueAtTime(this._rnd() * 1.2 - 0.6, t);
    for (let i = 0; i < b.parts.length; i++) {
      const p = b.parts[i], g = p.g.gain;
      g.setValueAtTime(0, t);                    // (the last toll, 20+ s ago, is down by 50+ dB: no click)
      g.linearRampToValueAtTime(p.amp * k, t + 0.015);
      g.setTargetAtTime(0, t + 0.015, p.tau);
    }
  }

  // the choir to another of its chords (never the same one twice), gliding over ~tau
  _chord(t, tau) {
    let c = this._chordI;
    while (c === this._chordI) c = Math.floor(this._rnd() * CHORDS.length) % CHORDS.length;
    this._chordI = c;
    for (let v = 0; v < 3; v++) for (let s = 0; s < 2; s++) this._pad[v][s].frequency.setTargetAtTime(CHORDS[c][v], t, tau);
  }

  // ---------------------------------------------------------------- the worlds, the mute, sleep

  // the game's mute zeroes audio.master; what this module plays itself goes round master, so it follows here
  _syncMute() {
    const m = this.audio.muted ? 0 : 1;
    if (m !== this._muteV) { this._muteV = m; this.fx.gain.setTargetAtTime(m, this.ctx.currentTime, 0.02); }
  }

  _toWorld(w, now, instant) {
    const tb = instant ? 0.005 : TAU_BUS, tf = instant ? 0.005 : TAU_BED;
    if (w) {
      this._setHall(true); this._setBed(true);
      this._nextBell = now + 5 + 7 * this._rnd();         // the first toll soon after you arrive, then every 20-40 s
      this._chord(now, 0.01); this._nextChord = now + 12 + 10 * this._rnd();
    } else this._sleepAt = Math.max(this._sleepAt, now + 10);   // (by then the bed and the hall have died away)
    glide(this.dryLP.detune, w ? this._darkCents : 0, now, tb, !w);
    glide(this.wet.gain, w ? DARK_WET : 0, now, tb, !w);
    glide(this.bedDry.gain, w, now, tf, !w);
    glide(this.bedWet.gain, w, now, tf, !w);
  }

  _setHall(on) {
    if (on === this._hallOn) return;
    this._hallOn = on;
    if (on) this.revIn.connect(this.hall); else this.revIn.disconnect(this.hall);
  }

  _setBed(on) {
    if (on === this._bedOn) return;
    this._bedOn = on;
    if (on) { this.bedDry.connect(this.fx); this.bedWet.connect(this.revIn); } else { this.bedDry.disconnect(); this.bedWet.disconnect(); }
  }

  _setPortal(on) {
    if (on === this._pOn) return;
    this._pOn = on;
    if (on) { this._pPan.connect(this.fx); this._pSend.connect(this.revIn); } else { this._pPan.disconnect(); this._pSend.disconnect(); }
  }

  // ---------------------------------------------------------------- small makers

  _osc(type, f) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; }
  // a slow (or not so slow) sine added onto an AudioParam: ± depth around its own value
  _lfo(f, depth, param) { const g = gainNode(this.ctx, depth); this._osc('sine', f).connect(g); g.connect(param); return g; }
  // the game's noise, looping for ever (the beds' sources: made once)
  _loop(rate, offset) {
    const s = this.ctx.createBufferSource(); s.buffer = this._noise; s.loop = true; s.playbackRate.value = rate;
    s.start(this.ctx.currentTime, offset); return s;
  }
  // the game's noise for a one-shot (looping, so any start offset and length will do)
  _shot(rate) { const s = this.ctx.createBufferSource(); s.buffer = this._noise; s.loop = true; s.playbackRate.value = rate; return s; }
  _panner(v) {
    if (!this._hasPan) return gainNode(this.ctx, 1);
    const p = this.ctx.createStereoPanner(); p.pan.value = v; return p;
  }
  // (a noise like the game's, should its own be missing)
  _makeNoise() {
    const ctx = this.ctx, len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = w * 0.5 + b * 3; }
    return buf;
  }
}
