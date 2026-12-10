// Teste unitare pentru logica aplicatiei (ruleaza cu: node --test tests/js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BMW, BMW_BY_ID, defFor } from '../../docs/js/bmw.js';
import { Calibrator, linfit, refine, toSigned } from '../../docs/js/calib.js';
import { bmwStatus, nrcText, obdCode, obdText } from '../../docs/js/dtc.js';
import { METRICS } from '../../docs/js/metrics.js';
import { Model } from '../../docs/js/model.js';
import { boostCommanded70, decodePid, supportedFromHex } from '../../docs/js/pids.js';
import { planPoll } from '../../docs/js/planner.js';
import { toCsv } from '../../docs/js/recorder.js';
import { DEFAULTS } from '../../docs/js/store.js';
import { Ring } from '../../docs/js/util.js';

const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} ${a} != ${b} (±${eps})`);

// ------------------------------------------------------------------ OBD (SAE J1979)
test('formule PID mod 01', () => {
  close(decodePid(0x0c, [0x1a, 0xf8]), 1726, 1e-9, 'rpm'); // (256*26+248)/4
  assert.equal(decodePid(0x05, [0x7b]), 83); // 123-40
  assert.equal(decodePid(0x0b, [0xc8]), 200);
  close(decodePid(0x10, [0x01, 0x2c]), 3.0, 1e-9, 'MAF g/s');
  assert.equal(decodePid(0x23, [0x27, 0x10]), 100000); // 10000*10 kPa = 1000 bar
  close(decodePid(0x42, [0x36, 0xb0]), 14.0, 1e-9, 'V');
  close(decodePid(0x49, [0xff]), 100, 1e-9);
  assert.equal(decodePid(0x5c, [0x87]), 95);
  close(decodePid(0x5d, [0x69, 0x00]), 0, 1e-9, 'avans'); // 26880/128-210
  close(decodePid(0x5e, [0x00, 0xc8]), 10, 1e-9, 'L/h');
  assert.equal(decodePid(0x62, [0xaf]), 50);
  // PID 70: A=03 (ambele valori), comandat 0x1000*0.03125 = 128 kPa, actual 0x0FA0*0.03125 = 125 kPa
  const p70 = [0x03, 0x10, 0x00, 0x0f, 0xa0, 0, 0, 0, 0];
  assert.equal(decodePid(0x70, p70), 125);
  assert.equal(boostCommanded70(p70), 128);
  assert.equal(decodePid(0x70, [0x01, 0x10, 0x00, 0x0f, 0xa0, 0, 0, 0, 0]), null); // actual nesuportat
  close(decodePid(0x66, [0x01, 0x00, 0x64, 0, 0]), 3.125, 1e-9, 'MAF A');
  assert.equal(decodePid(0x0c, [0x1a]), null); // prea scurt
  assert.equal(decodePid(0x99, [1, 2]), null); // necunoscut
});

test('bitmap PID-uri suportate', () => {
  const s = supportedFromHex('183B0013');
  for (const p of [0x04, 0x05, 0x0b, 0x0c, 0x0d, 0x0f, 0x10, 0x1c, 0x1f, 0x20]) assert.ok(s.has(p), `0x${p.toString(16)}`);
  assert.ok(!s.has(0x01) && !s.has(0x11));
  assert.equal(supportedFromHex('').size, 0);
});

// ------------------------------------------------------------------ erori
test('coduri OBD si stare BMW', () => {
  assert.equal(obdCode('0133'), 'P0133');
  assert.equal(obdCode('0299'), 'P0299');
  assert.equal(obdCode('1234'), 'P1234');
  assert.equal(obdCode('4123'), 'C0123');
  assert.equal(obdCode('8123'), 'B0123');
  assert.equal(obdCode('C401'), 'U0401');
  assert.equal(obdCode('E0FF'), 'U20FF');
  assert.ok(obdText('P0299').exact);
  assert.ok(!obdText('P1234').exact);
  assert.match(obdText('U0100').text, /comunica/i);
  const st = bmwStatus(0xe1); // 1110 0001: MIL, prezenta acum
  assert.equal(st.present, true);
  assert.equal(st.mil, true);
  assert.equal(bmwStatus(0x24).present, false); // 01 = memorata
  assert.match(bmwStatus(0x24).text, /memorat/);
  assert.match(nrcText('78'), /întârziat/);
  assert.match(nrcText('22'), /condiții/);
  assert.match(nrcText('7E'), /0x7E/);
});

// ------------------------------------------------------------------ interpolare
test('Ring.bracket nu extrapoleaza', () => {
  const r = new Ring(10);
  r.push(100, 10);
  r.push(200, 20);
  assert.deepEqual(r.bracket(150, 1000), { v: 15, d: 10 });
  assert.equal(r.bracket(250, 1000), 'wait'); // dupa ultimul esantion: asteapta
  assert.equal(r.bracket(50, 1000), null); // inainte de primul: imposibil
  assert.equal(r.bracket(150, 50), null); // esantioane prea departate
  assert.ok(r.interp(250, 1000).edge); // interp() vechi tine valoarea (folosit doar la afisare)
});

// ------------------------------------------------------------------ calibrare
const memPersist = () => {
  let d = null;
  return { load: () => d, save: (o) => (d = JSON.parse(JSON.stringify(o))) };
};
const feed = (c, id, def, n, f) => {
  for (let i = 0; i < n; i++) {
    const [raw, y] = f(i, n);
    c.addPair(id, raw, 2, y, def);
  }
};

test('linfit exact', () => {
  const f = linfit([0, 1, 2, 3], [1, 3, 5, 7]);
  close(f.a, 2, 1e-12);
  close(f.b, 1, 1e-12);
  close(f.r2, 1, 1e-12);
});

test('refine: scale rotunde cu referinta cuantizata (trunchiata)', () => {
  // temperatura: brut = (C + 273,15) * 20, referinta OBD = grade intregi (trunchiere)
  const xs = [];
  const ys = [];
  for (let i = 0; i < 200; i++) {
    const c = 20 + (70 * i) / 199;
    xs.push(Math.round((c + 273.15) * 20));
    ys.push(Math.floor(c));
  }
  const f = linfit(xs, ys);
  const r = refine(xs, ys, f, 70, 1);
  assert.equal(r.a, 0.05);
  assert.equal(r.b, -273.15);
  // referinta rotunjita (fara deplasare): -273 si -273,15 se potrivesc amandoua -> alegere determinista
  const ys1 = xs.map((x) => Math.round(x / 20 - 273.15) + 0.1);
  const r1 = refine(xs, ys1, linfit(xs, ys1), 70, 1);
  assert.deepEqual([r1.a, r1.b], [0.05, -273.15]);
  // panta "nerotunda": ramane potrivirea libera
  const ys2 = xs.map((x) => 0.0371 * x + 12.3);
  const f2 = linfit(xs, ys2);
  const r2 = refine(xs, ys2, f2, 100, 0);
  close(r2.a, 0.0371, 1e-9);
  close(r2.b, 12.3, 1e-6);
});

test('calibrare automata: accepta, invata semnul, respinge date slabe', () => {
  const def = { id: 'T1', ref: { q: 1 }, minSpan: 15 };
  // 1) temperatura cu valori negative pe 16 biti cu semn (scala 0,1 °C)
  const c = new Calibrator(memPersist());
  const ev = [];
  c.on('change', (id, why) => ev.push(`${id}:${why}`));
  feed(c, 'T1', def, 60, (i, n) => {
    const t = -30 + (90 * i) / (n - 1);
    return [Math.round(t * 10) & 0xffff, Math.round(t)];
  });
  const k = c.get('T1', def);
  assert.ok(k, 'calibrat');
  assert.equal(k.signed, true);
  assert.equal(k.a, 0.1);
  assert.equal(k.b, 0);
  close(c.value('T1', 0xfed4, 2, def), -30, 1e-9); // 0xFED4 = -300
  assert.deepEqual(ev, ['T1:auto']);
  assert.equal(toSigned(0xfed4, 2), -300);

  // 2) prea putine puncte / interval prea mic / distributie proasta -> nimic
  const c2 = new Calibrator(memPersist());
  feed(c2, 'T1', def, 39, (i) => [1000 + i * 10, 0.1 * (1000 + i * 10)]);
  assert.equal(c2.get('T1', def), null, '<40 puncte');
  const c3 = new Calibrator(memPersist());
  feed(c3, 'T1', def, 80, (i) => [5000 + i, 500 + i * 0.1]); // interval 8 < 15
  assert.equal(c3.get('T1', def), null, 'interval mic');
  assert.equal(c3.acc.get('T1').last.why, 'interval');
  const c4 = new Calibrator(memPersist());
  feed(c4, 'T1', def, 80, (i) => (i < 78 ? [1000, 100] : [3000, 300])); // doua grupuri
  assert.equal(c4.get('T1', def), null, 'distributie');
});

test('calibrare: invalidare la deriva, mostenire, familie, export/import', () => {
  const p = memPersist();
  const c = new Calibrator(p);
  const d91 = BMW_BY_ID['0091'];
  feed(c, '0091', d91, 60, (i, n) => {
    const hpa = 1000 + (1400 * i) / (n - 1);
    return [Math.round(hpa * 10), Math.floor(hpa / 10) * 10];
  });
  assert.deepEqual([c.get('0091').a, c.get('0091').b], [0.1, 0]);
  // specificat <- actual
  const sp = c.get('00C6');
  assert.equal(sp.src, 'inherit');
  assert.equal(sp.from, '0091');
  // presiunea atmosferica (fara variatie) primeste scala familiei
  assert.equal(c.get('008B').src, 'derived');
  // persistenta + import intr-o instanta noua
  const c2 = new Calibrator(memPersist());
  c2.import(c.export());
  assert.equal(c2.get('0091').a, 0.1);
  // deriva: valorile reale sunt acum 20% mai mari -> invalidare
  const ev = [];
  c.on('change', (id, why) => ev.push(why));
  feed(c, '0091', d91, 120, (i) => {
    const hpa = 1000 + (i % 40) * 30;
    return [Math.round((hpa * 10) / 1.2), hpa];
  });
  assert.deepEqual(ev.slice(0, 2), ['invalid', 'auto'], 'invalidata, apoi reinvatata');
  close(c.get('0091').a, 0.12, 1e-9, 'scala noua');
});

test('pedala: cursa presupusa pentru PID 49 pana la apasarea completa', () => {
  const c = new Calibrator(memPersist());
  c.observeRange('O49', 15);
  c.observeRange('O49', 45); // apasare partiala
  close(c.pedal('O49', 45).v, 50, 1e-9); // (45-15)/60, nu 100%
  c.observeRange('O49', 80); // apasare completa
  close(c.pedal('O49', 80).v, 100, 1e-9);
  close(c.pedal('O49', 47.5).v, 50, 1e-9);
  // BMW: scala necunoscuta -> doar interval plauzibil sau confirmat
  c.observeRange('0086', 1000);
  c.observeRange('0086', 1200);
  assert.equal(c.pedal('0086', 1100), null);
  c.confirmRange('0086');
  close(c.pedal('0086', 1100).v, 50, 1e-9);
});

// ------------------------------------------------------------------ catalog si metrici
test('catalogul BMW si metricile sunt coerente', () => {
  const ids = new Set();
  for (const d of BMW) {
    assert.match(d.id, /^[0-9A-F]{4}$/);
    assert.ok(!ids.has(d.id), `duplicat ${d.id}`);
    ids.add(d.id);
    if (d.inherit) assert.ok(BMW_BY_ID[d.inherit] && BMW_BY_ID[d.inherit].ref, `${d.id} mosteneste ${d.inherit}`);
    if (d.ref) {
      assert.ok(d.ref.pids.length && d.ref.pids.every((p) => Number.isInteger(p)));
      assert.ok(typeof d.ref.calc === 'function');
      assert.ok(d.ref.q > 0, `${d.id}: q`);
    }
  }
  for (const [k, m] of Object.entries(METRICS)) {
    assert.ok(m.name && m.src && m.src.length, k);
    for (const s of m.src) if (s.b) assert.ok(BMW_BY_ID[s.b], `${k}: ${s.b}`);
  }
  assert.equal(defFor('ABCD', [{ id: 'ABCD', role: 'oil' }]).family, 'temp');
});

test('planificator: OBD rapid doar fara echivalent BMW calibrat', () => {
  const calib = new Calibrator(memPersist());
  const model = new Model({ calib, settings: structuredClone(DEFAULTS) });
  model.st.bmw = true;
  model.ecu.obdsup = supportedFromHex('183B0013A019A00144C00010');
  let p = planPoll(model);
  assert.ok(p.O.includes(0x0b) && p.O.includes(0x10) && p.O.includes(0x0c));
  assert.ok(!p.O.includes(0x11), 'PID nesuportat filtrat');
  assert.match(p.spec, /^POLL B=0091,00C6,/);
  calib.setManual('0091', 0.1, 0);
  calib.setManual('00DF', 0.05, 0);
  calib.setManual('0080', 0.1, 0);
  calib.setManual('0081', 0.1, 0);
  calib.setManual('00E5', 0.1, 0);
  p = planPoll(model, { adc: true });
  assert.deepEqual(p.O, [0x0c, 0x49]);
  assert.ok(p.o.includes(0x0b) && p.o.includes(0x05));
  assert.match(p.spec, / A=1$/);
  // fara bloc BMW (ECU nu raspunde la 2C 10): toate referintele OBD revin rapide
  model.st.bmw = false;
  p = planPoll(model);
  assert.ok(p.O.includes(0x0b) && p.O.includes(0x23));
});

test('CSV: separator Excel RO cu virgula zecimala', () => {
  const csv = toCsv({ cols: ['t_ms', 'rpm', 'boostAct'] }, [
    [0, 780, 1.02],
    [200, 1500.5, null],
  ], ';');
  assert.equal(csv, 't_ms;rpm [rot/min];boostAct [bar]\r\n0;780;1,02\r\n200;1500,5;');
});
