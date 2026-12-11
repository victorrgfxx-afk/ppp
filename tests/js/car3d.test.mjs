// Masina 3D din panou: geometria generata trebuie sa fie valida pentru WebGL1 (indici pe 16 biti),
// fara NaN, cu normale unitare, in cutia declarata; particulele si pragul flacarilor se comporta corect.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBody, buildWheel, earcut, fillet, Fx, fireLevel, BOX, MAT, DIM, ghScale } from '../../docs/js/car3d.js';

function check(M, name) {
  const n = M.count;
  assert.ok(n > 1000 && n < 65536, `${name}: ${n} varfuri (WebGL1 cu indici pe 16 biti)`);
  assert.equal(M.n.length, M.p.length);
  assert.equal(M.m.length, n);
  assert.equal(M.i.length % 3, 0);
  for (const i of M.i) assert.ok(Number.isInteger(i) && i >= 0 && i < n, `${name}: index ${i}`);
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < 3; j++) assert.ok(Number.isFinite(M.p[k * 3 + j]), `${name}: pozitie NaN`);
    const l = Math.hypot(M.n[k * 3], M.n[k * 3 + 1], M.n[k * 3 + 2]);
    assert.ok(Math.abs(l - 1) < 1e-3, `${name}: normala ${l}`);
    assert.ok(Object.values(MAT).includes(M.m[k]), `${name}: material ${M.m[k]}`);
  }
}

test('caroseria: valida si in cutia folosita la incadrare', () => {
  const M = buildBody();
  check(M, 'caroserie');
  for (let k = 0; k < M.count; k++) {
    for (let j = 0; j < 3; j++) {
      const v = M.p[k * 3 + j];
      assert.ok(v >= BOX[0][j] - 1e-6 && v <= BOX[1][j] + 1e-6, `varf in afara cutiei pe axa ${j}: ${v}`);
    }
  }
  // simetrie stanga-dreapta (in afara de snorkel si roata de rezerva): volum de materiale prezent
  const mats = new Set(M.m);
  for (const m of ['paint', 'glass', 'chrome', 'trim', 'head', 'tail', 'amber']) assert.ok(mats.has(MAT[m]), `lipseste ${m}`);
});

test('roata: raza si latimea anvelopei, normale spre exterior pe banda de rulare', () => {
  const M = buildWheel();
  check(M, 'roata');
  let maxR = 0;
  let out = 0;
  let tread = 0;
  for (let k = 0; k < M.count; k++) {
    const x = M.p[k * 3];
    const y = M.p[k * 3 + 1];
    const z = M.p[k * 3 + 2];
    const r = Math.hypot(x, y);
    maxR = Math.max(maxR, r);
    assert.ok(Math.abs(z) <= 0.15 + 1e-9);
    if (M.m[k] === MAT.rubber && r > 0.395 && Math.abs(z) <= 0.05 + 1e-9) {
      tread++;
      if ((x * M.n[k * 3] + y * M.n[k * 3 + 1]) / r > 0.99) out++;
    }
  }
  assert.ok(Math.abs(maxR - DIM.WR) < 1e-6, `raza ${maxR}`);
  assert.ok(tread > 100 && out === tread, `normale banda: ${out}/${tread}`);
});

test('profil: fillet + earcut acopera exact aria poligonului', () => {
  const poly = fillet([
    [0, 0, 0.2],
    [2, 0, 0.2],
    [2, 1, 0.2],
    [1, 1.6, 0],
    [0, 1, 0.2],
  ]);
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  area /= 2;
  assert.ok(area > 0, 'sens trigonometric');
  const t = earcut(poly);
  assert.equal(t.length, (poly.length - 2) * 3);
  let sum = 0;
  for (let k = 0; k < t.length; k += 3) {
    const [a, b, c] = [poly[t[k]], poly[t[k + 1]], poly[t[k + 2]]];
    const s = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    assert.ok(s > -1e-12, 'triunghi inversat');
    sum += s;
  }
  assert.ok(Math.abs(sum - area) < 1e-9, `arie ${sum} vs ${area}`);
});

test('habitaclul se ingusteaza spre plafon', () => {
  assert.equal(ghScale(1.0), 1);
  assert.ok(ghScale(1.87) < 0.9 && ghScale(1.87) > 0.85);
});

test('flacari: prag pe pedala', () => {
  assert.equal(fireLevel(null), 0);
  assert.equal(fireLevel(0), 0);
  assert.equal(fireLevel(18), 0);
  assert.ok(fireLevel(40) > 0.3 && fireLevel(40) < 0.6);
  assert.equal(fireLevel(70), 1);
  assert.equal(fireLevel(100), 1);
});

test('particule: urca, scanteile cad si raman deasupra solului, mor la final de viata', () => {
  const fx = new Fx(10);
  fx.spawn(0, 0.1, 0, -1, 0.5, 0, 0.5, 0.1, 0); // flacara
  fx.spawn(0, 0.1, 0, -1, 0.5, 0, 1.2, 0.2, 1); // fum
  fx.spawn(0, 0.1, 0, -2, 1, 0, 0.9, 0.03, 2); // scanteie
  for (let i = 0; i < 12; i++) fx.step(1 / 30);
  assert.equal(fx.n, 3);
  const y = (i) => fx.d[i * 11 + 1];
  assert.ok(y(0) > 0.1 && y(1) > 0.1, 'flacara si fumul urca');
  for (let i = 0; i < 30; i++) fx.step(1 / 30);
  for (let i = 0; i < fx.n; i++) assert.ok(y(i) >= 0.02 - 1e-6, 'nimic sub sol');
  for (let i = 0; i < 40; i++) fx.step(1 / 30);
  assert.equal(fx.n, 0, 'toate au murit');
  for (let i = 0; i < 20; i++) fx.spawn(0, 0, 0, 0, 0, 0, 1, 0.1, 0);
  assert.equal(fx.n, 10, 'plafonat la capacitate');
});
