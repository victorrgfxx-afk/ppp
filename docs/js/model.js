// Starea aplicatiei: primeste liniile JSON de la interfata (ESP32 sau demo) si le transforma in
// marimi fizice (cu sursa cea mai buna disponibila), istoric, erori, informatii ECU.
// Fara DOM: ruleaza si in Node (teste).
import { BMW_BY_ID, defFor } from './bmw.js';
import { METRICS, sourceIndex } from './metrics.js';
import { PIDS, decodePid, supportedFromHex, boostCommanded70 } from './pids.js';
import { Emitter, Ring, hexToBytes } from './util.js';

const SLOW_REF = new Set([0x05, 0x0f, 0x46, 0x42, 0x33, 0x2c]);
const FRESH_B = 4000;
const FRESH_O = 3500;
const FRESH_O_SLOW = 9000;

export class Model extends Emitter {
  constructor({ calib, settings = {}, now } = {}) {
    super();
    this.calib = calib;
    // acelasi obiect ca setarile aplicatiei (modificarile din pagini se vad imediat)
    this.settings = settings;
    if (!settings.cyl) settings.cyl = 6;
    if (!Array.isArray(settings.userIds)) settings.userIds = [];
    if (!settings.adc) settings.adc = { role: 'none', a: null, b: null };
    this.now = now || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
    this.idx = sourceIndex();
    this.slowPids = new Set();
    this.reset();
    if (calib) calib.on('change', () => this._recomputeAll());
  }

  reset() {
    this.dev = null;
    this.st = { s: 'idle', link: '', obd: 'none', bmw: false, demo: false, kp: -1, p3: 0 };
    this.cfg = null;
    this.stat = { hz: 0, rq: 0, err: 0 };
    this.ecu = { ident: null, identErr: null, kb: null, kp: -1, obdsup: null, obdVia: 'none', vin: null };
    this.bmw = new Map(); // id -> {raw, ms, at}
    this.bmwUnsup = new Set();
    this.sizes = new Map(); // id -> octeti
    this.obd = new Map(); // pid -> {bytes, v, ms, at}
    this.obdUnsup = new Set();
    this.refs = new Map(); // pid -> Ring(ms dispozitiv, valoare)
    this.calQ = []; // esantioane BMW care asteapta urmatoarea valoare OBD (interpolare, nu extrapolare)
    this.metrics = new Map();
    for (const k of Object.keys(METRICS)) this.metrics.set(k, { v: null, at: 0, src: null, stale: true, hist: new Ring(9000) });
    this.dtc = { bmw: null, obd3: null, obd7: null, clrBmw: null, clrObd: null, at: 0 };
    this.ff = new Map();
    this.scan = { running: false, at: null, to: null, n: 0, found: new Map() };
    this.raws = [];
    this.logs = [];
    this.adc = null;
    this.lastMs = 0;
    this.lines = 0;
  }

  // ------------------------------------------------------------------ intrare
  handle(line) {
    if (!line || line[0] !== '{') return null;
    let m;
    try {
      m = JSON.parse(line);
    } catch {
      return null;
    }
    this.lines++;
    const at = this.now();
    if (typeof m.ms === 'number') {
      if (m.ms + 5000 < this.lastMs) {
        this.refs.clear(); // dispozitivul a repornit
        this.calQ = [];
      }
      this.lastMs = m.ms;
    }
    switch (m.t) {
      case 'hello':
        this.dev = { fw: m.fw, dev: m.dev, proto: m.proto, demo: !!m.demo };
        break;
      case 'cfg':
        this.cfg = m;
        break;
      case 'st': {
        const prev = this.st.s;
        this.st = m;
        if (m.s === 'connecting') {
          this.obdUnsup.clear();
          this.ecu.obdsup = null;
        }
        if (prev !== m.s) this.emit('state', m.s, prev);
        break;
      }
      case 'info':
        this._info(m);
        break;
      case 'poll':
        if (m.sz) for (const [id, n] of Object.entries(m.sz)) this.sizes.set(id, n);
        break;
      case 'bsz':
        this.sizes.set(m.id, m.sz);
        break;
      case 'b':
        this._bmw(m, at);
        break;
      case 'o':
        this._obd(m, at);
        break;
      case 'unsup':
        if (m.k === 'b') this.bmwUnsup.add(m.id);
        else this.obdUnsup.add(parseInt(m.id, 16));
        this.emit('unsup', m.k, m.id);
        break;
      case 'stat':
        this.stat = { hz: m.hz, rq: m.rq, err: m.err, ms: m.ms };
        break;
      case 'adc':
        this.adc = { mv: m.mv, ms: m.ms, at };
        this._update(this.idx.get('adc'), at);
        break;
      case 'dtc':
        this._dtc(m, at);
        break;
      case 'clr':
        if (m.src === 'bmw') this.dtc.clrBmw = { ...m, at };
        else this.dtc.clrObd = { ...m, at };
        break;
      case 'ff':
        this.ff.set(m.c, m);
        break;
      case 'raw':
        this.raws.push({ ...m, at });
        if (this.raws.length > 200) this.raws.shift();
        break;
      case 'scan':
        this.scan.at = m.at;
        this.scan.to = m.to;
        this.scan.n = m.n;
        break;
      case 'scanp':
        this.scan.found.set(m.id, { sz: m.sz, d: m.d });
        if (m.sz) this.sizes.set(m.id, m.sz);
        break;
      case 'scand':
        this.scan.running = false;
        this.scan.n = m.n;
        break;
      case 'log':
      case 'err':
        this.logs.push({ ...m, at, time: Date.now() });
        if (this.logs.length > 400) this.logs.shift();
        break;
      default:
        break;
    }
    if (m.t === 'st') this.scan.running = m.s === 'scanning';
    this.emit('msg', m);
    return m;
  }

  _info(m) {
    if (m.k === 'ident') {
      this.ecu.ident = m.d || null;
      this.ecu.identErr = m.err || null;
    } else if (m.k === 'kb') {
      this.ecu.kb = m.d;
      this.ecu.kp = m.kp;
    } else if (m.k === 'obdsup') {
      this.ecu.obdsup = m.d ? supportedFromHex(m.d) : null;
      this.ecu.obdVia = m.via;
    } else if (m.k === 'vin') {
      this.ecu.vin = m.v;
    }
  }

  _dtc(m, at) {
    const rec = { ...m, at };
    if (m.src === 'bmw') this.dtc.bmw = rec;
    else if (m.mode === 7) this.dtc.obd7 = rec;
    else this.dtc.obd3 = rec;
    this.dtc.at = at;
  }

  // ------------------------------------------------------------------ valori
  _bmw(m, at) {
    const affected = new Set();
    for (const [id, raw] of Object.entries(m.v || {})) {
      this.bmw.set(id, { raw, ms: m.ms, at });
      this.bmwUnsup.delete(id);
      const def = defFor(id, this.settings.userIds);
      const size = this.sizeOf(id, raw);
      if (this.calib) {
        if (def.pedal) this.calib.observeRange(id, raw);
        if (def.ref) this.calQ.push({ id, raw, size, def, ms: m.ms });
      }
      const s = this.idx.get(`b:${id}`);
      if (s) for (const k of s) affected.add(k);
      if (def.user) for (const k of this.idx.get('role') || []) affected.add(k);
    }
    if (this.calQ.length) this._drainCal();
    this._update(affected, at);
  }

  sizeOf(id, raw) {
    const n = this.sizes.get(id);
    if (n) return n;
    return raw > 0xff ? 2 : 2;
  }

  // Perechi (valoare bruta BMW, referinta OBD la acelasi moment) pentru calibrarea automata.
  // Referinta se interpoleaza doar intre doua citiri OBD care incadreaza esantionul BMW; pana vine
  // citirea de dupa, esantionul asteapta in coada (altfel, la accelerare, perechile ar fi decalate).
  _drainCal() {
    const keep = [];
    for (const q of this.calQ) {
      const y = this._refAt(q.def, q.ms);
      if (y === 'wait') {
        if (this.lastMs - q.ms < 10000) keep.push(q);
      } else if (y !== null) this.calib.addPair(q.id, q.raw, q.size, y, q.def);
    }
    this.calQ = keep.length > 800 ? keep.slice(-800) : keep;
  }

  _refAt(def, ms) {
    const vals = [];
    for (let i = 0; i < def.ref.pids.length; i++) {
      const pid = def.ref.pids[i];
      const ring = this.refs.get(pid);
      if (!ring) return this.obdUnsup.has(pid) ? null : 'wait';
      const r = ring.bracket(ms, SLOW_REF.has(pid) ? 6000 : 1400);
      if (r === 'wait') return 'wait';
      if (!r) return null;
      if (def.ref.tol && r.d > def.ref.tol[i]) return null; // referinta in schimbare rapida
      vals.push(r.v);
    }
    const ctx = { cyl: this.settings.cyl || 6 };
    if (def.ref.valid && !def.ref.valid(vals, ctx)) return null;
    const y = def.ref.calc(vals, ctx);
    return Number.isFinite(y) ? y : null;
  }

  _obd(m, at) {
    const pid = parseInt(m.p, 16);
    const bytes = hexToBytes(m.d);
    const v = decodePid(pid, bytes);
    this.obd.set(pid, { bytes, v, ms: m.ms, at });
    this.obdUnsup.delete(pid);
    if (v !== null) {
      let ring = this.refs.get(pid);
      if (!ring) this.refs.set(pid, (ring = new Ring(600)));
      ring.push(m.ms, v);
      if (this.calib && pid === 0x49) this.calib.observeRange('O49', v);
      if (this.calib && this.calQ.length) this._drainCal();
    }
    this._update(this.idx.get(`o:${pid}`), at);
  }

  // Valoarea unei surse (sau null daca lipseste / e veche / necalibrata).
  srcValue(s, at = this.now()) {
    if (s.b) {
      const e = this.bmw.get(s.b);
      if (!e || at - e.at > FRESH_B || !this.calib) return null;
      if (s.pedal) {
        const p = this.calib.pedal(s.b, e.raw);
        return p && (!s.confirmed || p.confirmed) ? p.v : null;
      }
      const v = this.calib.value(s.b, e.raw, this.sizeOf(s.b, e.raw), defFor(s.b, this.settings.userIds));
      return v === null ? null : v * (s.k ?? 1);
    }
    if (s.o !== undefined) {
      const e = this.obd.get(s.o);
      const fresh = this.slowPids.has(s.o) || SLOW_REF.has(s.o) ? FRESH_O_SLOW : FRESH_O;
      if (!e || at - e.at > fresh) return null;
      let v = e.v;
      if (s.cmd) v = s.o === 0x70 ? boostCommanded70(e.bytes) : null;
      if (v === null) return null;
      if (s.pedal) {
        const p = this.calib && this.calib.pedal('O49', v);
        return p ? p.v : null;
      }
      return v * (s.k ?? 1);
    }
    if (s.calc === 'airFromMaf') {
      const maf = this.obd.get(0x10);
      const rpm = this.obd.get(0x0c);
      if (!maf || !rpm || at - maf.at > FRESH_O || at - rpm.at > FRESH_O || !(rpm.v > 300)) return null;
      return (maf.v * 120000) / (rpm.v * (this.settings.cyl || 6));
    }
    if (s.role) {
      for (const u of this.settings.userIds || []) {
        if (u.role !== s.role) continue;
        const e = this.bmw.get(u.id);
        if (!e || at - e.at > FRESH_B || !this.calib) continue;
        const v = this.calib.value(u.id, e.raw, this.sizeOf(u.id, e.raw), defFor(u.id, this.settings.userIds));
        if (v !== null) return v;
      }
      return null;
    }
    if (s.adc || s.adcRaw) {
      if (!this.adc || at - this.adc.at > 5000) return null;
      if (s.adcRaw) return this.adc.mv;
      const c = this.settings.adc || {};
      if (c.role !== s.adc || !Number.isFinite(c.a) || !Number.isFinite(c.b)) return null;
      return c.a * this.adc.mv + c.b;
    }
    return null;
  }

  _evalMetric(key, at) {
    const def = METRICS[key];
    for (const s of def.src) {
      const v = this.srcValue(s, at);
      if (v !== null && Number.isFinite(v)) return { v, s };
    }
    return null;
  }

  _update(keys, at) {
    if (!keys || !keys.size) return;
    const changed = [];
    for (const k of keys) {
      const st = this.metrics.get(k);
      const r = this._evalMetric(k, at);
      if (r) {
        st.v = r.v;
        st.src = r.s;
        st.at = at;
        st.stale = false;
        st.hist.push(at, r.v);
        changed.push(k);
      }
    }
    if (changed.length) this.emit('metrics', changed);
  }

  _recomputeAll() {
    this._update(new Set(Object.keys(METRICS)), this.now());
  }

  // Marimea curenta (cu marcaj "veche" daca n-a mai venit de mult).
  metric(key) {
    const st = this.metrics.get(key);
    if (!st) return null;
    const age = this.now() - st.at;
    const stale = st.v === null || age > (st.src && st.src.o !== undefined && this.slowPids.has(st.src.o) ? 12000 : 6000);
    return { ...st, stale, age };
  }

  // Variatia unei marimi fata de acum `ms` milisecunde.
  delta(key, ms = 5000) {
    const st = this.metrics.get(key);
    if (!st || !st.hist.length) return null;
    const last = st.hist.last();
    const r = st.hist.interp(last[0] - ms, ms * 2);
    if (!r) return null;
    return last[1] - r.v;
  }

  // ------------------------------------------------------------------ rezumate
  bmwStatus(id) {
    if (this.bmwUnsup.has(id)) return 'unsup';
    const e = this.bmw.get(id);
    if (!e) return 'none';
    return this.now() - e.at > FRESH_B ? 'stale' : 'live';
  }

  obdStatus(pid) {
    if (this.obdUnsup.has(pid)) return 'unsup';
    if (this.ecu.obdsup && !this.ecu.obdsup.has(pid)) return 'unsup';
    const e = this.obd.get(pid);
    if (!e) return 'none';
    return this.now() - e.at > FRESH_O_SLOW ? 'stale' : 'live';
  }

  dtcCount() {
    let n = 0;
    if (this.dtc.bmw && this.dtc.bmw.list) n += this.dtc.bmw.list.length;
    if (this.dtc.obd3 && this.dtc.obd3.list) n += this.dtc.obd3.list.length;
    return n;
  }

  connected() {
    return ['connected', 'polling', 'scanning'].includes(this.st.s);
  }

  pidName(pid) {
    return (PIDS[pid] && PIDS[pid].name) || `PID ${pid.toString(16).toUpperCase()}`;
  }

  bmwName(id) {
    return defFor(id, this.settings.userIds).name;
  }

  isKnownBmw(id) {
    return !!BMW_BY_ID[id];
  }
}
