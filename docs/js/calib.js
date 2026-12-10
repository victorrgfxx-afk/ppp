// Calibrare automata a valorilor BMW (2C 10): scala bruta -> unitate fizica, invatata prin regresie
// liniara fata de valorile OBD standard citite in acelasi timp. Accepta o scala doar daca potrivirea
// e aproape perfecta (r^2 >= 0.995, interval acoperit, multe puncte), apoi o verifica in continuare.
import { BMW_BY_ID, FAMILIES } from './bmw.js';
import { Emitter, clamp } from './util.js';

export function toSigned(raw, size) {
  const bits = 8 * size;
  const lim = 2 ** (bits - 1);
  return raw >= lim ? raw - 2 ** bits : raw;
}

export function linfit(xs, ys) {
  const n = xs.length;
  if (n < 2) return null;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) return null;
  const a = sxy / sxx;
  const b = my - a * mx;
  return { a, b, ...fitStats(xs, ys, a, b, my, syy) };
}

function fitStats(xs, ys, a, b, my, syy) {
  let sse = 0;
  for (let i = 0; i < xs.length; i++) {
    const e = ys[i] - (a * xs[i] + b);
    sse += e * e;
  }
  return { r2: 1 - sse / syy, rmse: Math.sqrt(sse / xs.length), n: xs.length, my };
}

const NICE = (() => {
  const s = [];
  for (let k = -6; k <= 3; k++) for (const m of [1, 2, 2.5, 4, 5]) s.push(m * 10 ** k);
  for (let k = 1; k <= 16; k++) s.push(1 / 2 ** k);
  return s;
})();
const NICE_B = [0, -40, -50, -100, -273.15, -273, -1000];

// Scale "rotunde" langa potrivirea gasita (ex. 0,1 in loc de 0,0982 si -273,15 in loc de -279,8).
// O scala rotunda se pastreaza doar daca explica datele aproape la fel de bine: eroarea medie poate
// creste cel mult cu cuantizarea referintei OBD (q, ex. 1 grad sau 10 hPa). Altfel ramane potrivirea libera.
export function refine(xs, ys, fit, span, q = 0) {
  let mx = 0;
  for (const x of xs) mx += x;
  mx /= xs.length;
  let syy = 0;
  for (const y of ys) syy += (y - fit.my) ** 2;
  const lim = fit.rmse * 1.25 + 0.6 * q + 1e-12;
  const sgn = Math.sign(fit.a);
  const abs = Math.abs(fit.a);
  let best = null;
  const better = (c) => !best || (c.niceB !== best.niceB ? c.niceB : c.rmse < best.rmse);
  for (const n of NICE) {
    if (Math.abs(abs / n - 1) > 0.03) continue;
    const a = sgn * n;
    const b0 = fit.my - a * mx;
    // deplasarea: prima valoare "rotunda" acceptabila, in ordinea din NICE_B (determinist:
    // -273,15 inaintea lui -273); altfel cea mai buna deplasare libera pentru aceasta panta
    let pick = null;
    for (const nb of NICE_B) {
      if (Math.abs(nb - b0) > Math.max(2 * q, 0.01 * span)) continue;
      const st = fitStats(xs, ys, a, nb, fit.my, syy);
      if (st.rmse <= lim) {
        pick = { a, b: nb, ...st, niceB: true, snapped: true };
        break;
      }
    }
    if (!pick) {
      const st = fitStats(xs, ys, a, b0, fit.my, syy);
      if (st.rmse <= lim) pick = { a, b: b0, ...st, niceB: false, snapped: true };
    }
    if (pick && better(pick)) best = pick;
  }
  return best || fit;
}

const MIN_PAIRS = 40;
const MAX_PAIRS = 800;

export class Calibrator extends Emitter {
  // persist: {load() -> obj|null, save(obj)} (localStorage in browser, memorie in teste)
  constructor(persist = null) {
    super();
    this.persist = persist;
    const s = (persist && persist.load()) || {};
    this.cal = s.cal || {};
    this.rng = s.rng || {};
    this.acc = new Map();
    this.val = new Map();
    this._saveT = null;
  }

  _save(now = false) {
    if (!this.persist) return;
    const doIt = () => this.persist.save({ cal: this.cal, rng: this.rng });
    clearTimeout(this._saveT);
    if (now) doIt();
    else this._saveT = setTimeout(doIt, 1500);
  }

  // Calibrarea efectiva pentru un ID: proprie, mostenita (specificat <- actual) sau derivata din familie.
  get(id, def = BMW_BY_ID[id]) {
    const own = this.cal[id];
    if (own) return own;
    if (def && def.inherit && this.cal[def.inherit]) return { ...this.cal[def.inherit], src: 'inherit', from: def.inherit };
    if (def && def.family && FAMILIES[def.family]) {
      for (const m of FAMILIES[def.family]) {
        const c = this.cal[m];
        if (c && m !== id && (c.src === 'auto' || c.src === 'manual')) return { ...c, src: 'derived', from: m };
      }
    }
    return null;
  }

  value(id, raw, size, def = BMW_BY_ID[id]) {
    const c = this.get(id, def);
    if (!c) return null;
    const x = c.signed ? toSigned(raw, size) : raw;
    return c.a * x + c.b;
  }

  // O pereche (valoare bruta BMW, valoare de referinta OBD in unitatea tinta).
  addPair(id, raw, size, y, def = BMW_BY_ID[id]) {
    if (!Number.isFinite(y) || !Number.isFinite(raw)) return;
    const own = this.cal[id];
    if (own) {
      if (own.src === 'auto') this._validate(id, raw, size, y, own);
      return;
    }
    let acc = this.acc.get(id);
    if (!acc || acc.size !== size) {
      acc = { x: [], y: [], size, tries: 0 };
      this.acc.set(id, acc);
    }
    acc.x.push(raw);
    acc.y.push(y);
    if (acc.x.length > MAX_PAIRS) {
      acc.x.splice(0, 100);
      acc.y.splice(0, 100);
    }
    if (acc.x.length >= MIN_PAIRS && acc.x.length % 10 === 0) this._tryFit(id, acc, def);
  }

  progress(id, def = BMW_BY_ID[id]) {
    const c = this.get(id, def);
    const acc = this.acc.get(id);
    const n = acc ? acc.x.length : 0;
    let span = 0;
    if (acc && n) span = Math.max(...acc.y) - Math.min(...acc.y);
    const minSpan = (def && def.minSpan) || 0;
    let bins = 0;
    if (acc && n && span > 0) {
      const lo = Math.min(...acc.y);
      const cnt = new Array(10).fill(0);
      for (const y of acc.y) cnt[Math.min(9, Math.floor(((y - lo) / span) * 10))]++;
      bins = cnt.filter((k) => k >= 2).length;
    }
    // 0..1: puncte, interval si distributie - toate trei trebuie indeplinite
    const pct = n ? Math.min(n / MIN_PAIRS, minSpan ? span / minSpan : 1, bins / 6, 1) : 0;
    return { cal: c, n, span, minSpan, bins, pct, need: MIN_PAIRS, last: acc ? acc.last : null };
  }

  _tryFit(id, acc, def) {
    acc.tries++;
    const ys = acc.y;
    let ymin = Infinity;
    let ymax = -Infinity;
    for (const y of ys) {
      if (y < ymin) ymin = y;
      if (y > ymax) ymax = y;
    }
    const span = ymax - ymin;
    const minSpan = (def && def.minSpan) || 0;
    if (span <= 0 || span < minSpan) {
      acc.last = { why: 'interval' };
      return;
    }
    const bins = new Array(10).fill(0);
    for (const y of ys) bins[Math.min(9, Math.floor(((y - ymin) / span) * 10))]++;
    if (bins.filter((c) => c >= 2).length < 6) {
      acc.last = { why: 'distributie' };
      return;
    }
    const q = (def && def.ref && def.ref.q) || 0;
    const tryInterp = (signed) => {
      const xs = signed ? acc.x.map((x) => toSigned(x, acc.size)) : acc.x;
      const f = linfit(xs, ys);
      if (!f) return null;
      return { ...refine(xs, ys, f, span, q), signed, freeR2: f.r2 };
    };
    const lim = 2 ** (8 * acc.size - 1);
    const cands = [tryInterp(false)];
    if (acc.x.some((x) => x >= lim)) cands.push(tryInterp(true));
    const best = cands.filter(Boolean).sort((p, q) => q.freeR2 - p.freeR2)[0];
    if (!best) return;
    const r2min = (def && def.r2) || 0.995;
    acc.last = { why: 'r2', r2: best.freeR2 };
    if (best.freeR2 < r2min || best.rmse > 0.03 * span || !Number.isFinite(best.a) || best.a === 0) return;
    this.cal[id] = {
      a: best.a, b: best.b, signed: best.signed, src: 'auto', r2: +best.r2.toFixed(5), snapped: !!best.snapped,
      rmse: best.rmse, n: best.n, span, t: Date.now(),
    };
    this.acc.delete(id);
    this.val.delete(id);
    this._save(true);
    this.emit('change', id, 'auto');
  }

  _validate(id, raw, size, y, c) {
    const x = c.signed ? toSigned(raw, size) : raw;
    const e = Math.abs(c.a * x + c.b - y);
    const v = this.val.get(id) || { ema: e, n: 0 };
    v.ema = v.n ? v.ema * 0.95 + e * 0.05 : e;
    v.n++;
    this.val.set(id, v);
    const lim = Math.max(4 * (c.rmse || 0), 0.04 * (c.span || 1));
    if (v.n > 60 && v.ema > lim) {
      delete this.cal[id];
      this.val.delete(id);
      this._save(true);
      this.emit('change', id, 'invalid');
    }
  }

  setManual(id, a, b, signed = false) {
    if (!Number.isFinite(a) || !Number.isFinite(b) || a === 0) throw new Error('coeficienți invalizi');
    this.cal[id] = { a, b, signed: !!signed, src: 'manual', t: Date.now() };
    this.acc.delete(id);
    this._save(true);
    this.emit('change', id, 'manual');
  }

  setTwoPoint(id, x1, y1, x2, y2, signed = false) {
    if (x1 === x2) throw new Error('cele două valori brute trebuie să difere');
    const a = (y2 - y1) / (x2 - x1);
    this.setManual(id, a, y1 - a * x1, signed);
  }

  reset(id) {
    delete this.cal[id];
    delete this.rng[id];
    this.acc.delete(id);
    this.val.delete(id);
    this._save(true);
    this.emit('change', id, 'reset');
  }

  resetAll() {
    this.cal = {};
    this.rng = {};
    this.acc.clear();
    this.val.clear();
    this._save(true);
    this.emit('change', '*', 'reset');
  }

  // ---- pedala: interval invatat (minim = picior ridicat, maxim = apasat la fund)
  observeRange(id, raw) {
    let r = this.rng[id];
    if (!r) {
      r = this.rng[id] = { min: raw, max: raw, confirmed: false };
      this._save();
      return;
    }
    if (r.locked) return;
    if (raw < r.min || raw > r.max) {
      r.min = Math.min(r.min, raw);
      r.max = Math.max(r.max, raw);
      this._save();
    }
  }

  // Pedala in % din cursa: din intervalul invatat (confirmat de utilizator sau observat).
  pedal(id, raw) {
    const r = this.rng[id];
    if (!r) return null;
    let span = r.max - r.min;
    if (!r.confirmed) {
      if (id === 'O49') {
        // PID 49 = % din tensiunea de referinta (SAE J1979): intre repaus si apasat complet sunt tipic
        // 60-65 de puncte (ex. 15% -> 80%). Pana la o apasare completa nu presupunem o cursa mai mica,
        // ca sa nu afisam 100% la o apasare partiala.
        span = Math.max(span, 60);
      } else if (span <= 0 || span < 0.5 * Math.abs(r.max)) return null; // BMW: scala necunoscuta
    }
    if (span <= 0) return null;
    return { v: clamp(((raw - r.min) / span) * 100, 0, 100), confirmed: !!r.confirmed };
  }

  learnRange(id, raw) {
    this.rng[id] = { min: raw, max: raw, confirmed: false, learning: true };
    this._save();
  }

  confirmRange(id) {
    const r = this.rng[id];
    if (!r || r.max <= r.min) return false;
    r.confirmed = true;
    r.learning = false;
    this._save(true);
    this.emit('change', id, 'range');
    return true;
  }

  export() {
    return JSON.parse(JSON.stringify({ cal: this.cal, rng: this.rng }));
  }

  import(obj) {
    this.cal = (obj && obj.cal) || {};
    this.rng = (obj && obj.rng) || {};
    this.acc.clear();
    this.val.clear();
    this._save(true);
    this.emit('change', '*', 'import');
  }
}
