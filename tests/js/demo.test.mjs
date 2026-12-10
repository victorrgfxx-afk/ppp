// Test cap-coada: firmware-ul real (WebAssembly) cu simulatorul DDE + modelul aplicatiei.
// Verifica: conectare, citire live, calibrare automata exacta, erori (citire/stergere/freeze frame),
// identificare. Ruleaza pe ceas virtual (~3 minute simulate in cateva secunde).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { obdCode } from '../../docs/js/dtc.js';
import { startDemo } from './harness.mjs';

// Scalele reale ale simulatorului (ecusim.cpp): valoare = a * brut + b
const EXPECT = {
  '0091': [0.1, 0], // presiune turbo hPa*10
  '00DF': [0.05, 0], // rail bar*20
  '0080': [0.1, 0], // debit aer kg/h*10
  '0081': [0.1, 0], // masa aer mg*10
  '00E5': [0.1, 0], // viteza km/h*10
  '0095': [0.05, -273.15], // temperaturi (C+273,15)*20
  '0005': [0.05, -273.15],
  '00AE': [0.05, -273.15],
};

test('demo: conectare, live, calibrare automata exacta, erori', async () => {
  const d = await startDemo();
  const { model, calib } = d;
  assert.equal(model.dev.fw, '1.0.0');
  assert.equal(model.st.s, 'polling');
  assert.ok(model.ecu.obdsup && model.ecu.obdsup.has(0x0c));

  const why = [];
  calib.on('change', (id, w) => why.push(`${id}:${w}`));
  d.run(180000);

  // 1) calibrari exacte, fara invalidari
  for (const [id, [a, b]] of Object.entries(EXPECT)) {
    const c = calib.get(id);
    assert.ok(c, `${id} calibrat`);
    assert.equal(c.src, 'auto', id);
    assert.equal(c.a, a, `${id} a`);
    assert.equal(c.b, b, `${id} b`);
  }
  assert.ok(!why.some((w) => w.endsWith(':invalid')), why.join(' '));
  assert.equal(calib.get('00C6').src, 'inherit'); // turbo specificat <- actual
  assert.equal(calib.get('00E1').src, 'inherit'); // rail specificat <- actual

  // 2) dupa calibrare, OBD rapid ramane doar turatia + pedala -> rata mare
  assert.match(d.spec, / O=0C,49 /);
  assert.ok(model.stat.hz >= 6, `rata ${model.stat.hz}`);

  // 3) toate valorile cerute sunt disponibile, din sursa cea mai buna
  const need = ['rpm', 'pedal', 'boostAct', 'boostSp', 'maf', 'airAct', 'airSp', 'railAct', 'railSp', 'oil', 'coolant', 'iat', 'fuelT', 'speed', 'batt', 'load', 'egr', 'baro'];
  for (const k of need) {
    const m = model.metric(k);
    assert.ok(m && m.v !== null && Number.isFinite(m.v), `${k} lipseste`);
  }
  assert.ok(model.metric('boostSp').src.b === '00C6', 'turbo specificat din blocul BMW');
  assert.ok(model.metric('boostAct').src.b === '0091', 'turbo actual din blocul BMW');
  // valoarea BMW calibrata = valoarea OBD a aceluiasi senzor (in limita cuantizarii OBD de 1 kPa)
  const bmwBoost = model.metric('boostAct').v; // bar
  const obdBoost = model.obd.get(0x0b).v / 100; // kPa -> bar
  assert.ok(Math.abs(bmwBoost - obdBoost) < 0.15, `turbo ${bmwBoost} vs ${obdBoost}`);
  const oil = model.metric('oil');
  assert.equal(oil.src.o, 0x5c);
  assert.ok(oil.v > 20 && oil.v < 100);

  // 4) erori: citire, freeze frame, stergere
  d.send('DTC');
  d.run(2000);
  assert.deepEqual(model.dtc.bmw.list.map((x) => x.c), ['4232', '481E']);
  assert.deepEqual(model.dtc.obd3.list.map(obdCode), ['P0299', 'P0401']);
  assert.equal(model.dtcCount(), 4);
  d.send('FF 4232');
  d.run(1000);
  assert.ok(model.ff.get('4232'), 'freeze frame');
  d.send('CLEAR A');
  d.run(3000);
  assert.equal(model.dtc.clrBmw.ok, true);
  assert.equal(model.dtc.clrObd.ok, true);
  d.send('DTC');
  d.run(2000);
  assert.equal(model.dtcCount(), 0);

  // 5) identificare + polling reluat dupa comenzile de diagnoza
  d.send('INFO');
  d.run(2000);
  assert.match(model.ecu.ident, /^5A80/);
  d.run(3000);
  assert.equal(model.st.s, 'polling');
  assert.ok(!d.lines.some((l) => /"t":"err"/.test(l)), d.lines.filter((l) => /"t":"err"/.test(l)).join('\n'));
  assert.equal(d.core.dropped(), 0);
});

test('demo: calibrarea salvata se refoloseste la reconectare', async () => {
  const d = await startDemo();
  d.run(120000);
  const saved = d.calibState();
  assert.ok(saved && saved.cal['0091'], 'salvata');
  const d2 = await startDemo({ calibState: saved });
  // imediat dupa conectare: turbo din BMW fara sa mai astepte invatarea
  d2.run(3000);
  assert.equal(d2.calib.get('0091').a, 0.1);
  const m = d2.model.metric('boostAct');
  assert.ok(m && m.v !== null && m.src.b === '0091');
  assert.match(d2.spec, / O=0C,49 /);
});
