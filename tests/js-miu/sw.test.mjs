// Aplicatia Piaggio MIU (docs/miu): lista offline a service worker-ului, referintele din index.html si
// manifest, importurile JS si coexistenta cu Patrol DDE (publicat la radacina aceluiasi domeniu).
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const DOCS = fileURLToPath(new URL('../../docs/', import.meta.url));
const MIU = join(DOCS, 'miu');

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(relative(MIU, p).split('\\').join('/'));
  }
  return out;
}

const swFiles = (src) =>
  JSON.parse(
    src
      .match(/const FILES = (\[[\s\S]*?\]);/)[1]
      .replace(/'/g, '"')
      .replace(/,\s*\]/, ']'),
  );

test('service worker MIU: toate fisierele aplicatiei sunt in cache-ul offline', () => {
  const sw = readFileSync(join(MIU, 'sw.js'), 'utf8');
  const list = swFiles(sw);
  const app = walk(MIU).filter((f) => !f.startsWith('firmware/') && f !== 'sw.js' && !f.endsWith('.txt') && !f.endsWith('.md'));
  for (const f of app) assert.ok(list.includes(f), `lipseste din miu/sw.js: ${f}`);
  for (const f of list) if (f !== './') assert.ok(existsSync(join(MIU, f)), `inexistent: ${f}`);
  assert.equal(new Set(list).size, list.length, 'duplicate');
  // cache separat de Patrol DDE (care sterge doar cache-urile pdde-)
  assert.match(sw, /const CACHE = `pmiu-\$\{BUILD\}`/);
  assert.match(sw, /k\.startsWith\('pmiu-'\)/);
  assert.match(sw, /clients\.claim\(\)/);
  assert.match(sw, /rel\.startsWith\('firmware\/'\)\) return/);
});

test('Patrol DDE: service worker-ul de la radacina nu raspunde pentru /miu/', () => {
  const sw = readFileSync(join(DOCS, 'sw.js'), 'utf8');
  assert.match(sw, /rel\.startsWith\('miu\/'\)\) return/);
  // bypass-ul e inaintea raspunsului pentru navigare (altfel /miu/ ar primi index.html-ul Patrol)
  assert.ok(sw.indexOf("rel.startsWith('miu/')") < sw.indexOf("req.mode === 'navigate'"));
  assert.ok(!swFiles(sw).some((f) => f.startsWith('miu/')), 'Patrol nu pune fisierele MIU in cache-ul lui');
});

test('index.html si manifest MIU: referinte valide, chei proprii', () => {
  const html = readFileSync(join(MIU, 'index.html'), 'utf8');
  for (const m of html.matchAll(/(?:href|src)="([^"#:]+)"/g)) assert.ok(existsSync(join(MIU, m[1])), `index.html -> ${m[1]}`);
  assert.ok(html.includes("localStorage.getItem('pmiu.settings.v1')"), 'tema citita din setarile MIU');
  assert.ok(!/Patrol|DDE|BMW|pdde/.test(html), 'fara texte Patrol in pagina MIU');
  for (const id of ['side', 'nav', 'cta', 'view', 'tabbar', 'toasts', 'crumb', 'eyebrow', 'title', 'subtitle', 'veh-name', 'veh-engine', 'dev-name', 'rate-v']) assert.ok(html.includes(`id="${id}"`), `lipseste #${id}`);
  const man = JSON.parse(readFileSync(join(MIU, 'manifest.webmanifest'), 'utf8'));
  for (const i of man.icons) assert.ok(existsSync(join(MIU, i.src)), i.src);
  assert.ok(man.icons.some((i) => i.purpose === 'maskable'));
  assert.equal(man.scope, './');
  assert.equal(man.start_url, './');
  const fw = JSON.parse(readFileSync(join(MIU, 'firmware/manifest.json'), 'utf8'));
  assert.equal(fw.name, 'PiaggioMIU');
  assert.equal(fw.builds[0].chipFamily, 'ESP32');
  assert.equal(fw.builds[0].parts[0].offset, 0);
  assert.equal(fw.builds[0].parts[0].path, 'PiaggioMIU.merged.bin');
});

test('toate importurile JS MIU exista (fara pas de build)', () => {
  const js = walk(MIU).filter((f) => f.endsWith('.js') && f !== 'sw.js');
  for (const f of js) {
    const src = readFileSync(join(MIU, f), 'utf8');
    for (const m of src.matchAll(/^import [^'"]*['"](\.[^'"]+)['"]/gm)) {
      const target = join(MIU, f, '..', m[1]);
      assert.ok(existsSync(target), `${f} -> ${m[1]}`);
      assert.ok(target.startsWith(MIU), `${f} importa din afara aplicatiei MIU: ${m[1]}`);
    }
  }
});

test('paginile MIU: id-uri unice, fiecare cu mount()', async () => {
  // modulul de pagini importa DOM doar in mount(), deci se poate incarca in Node
  const { VIEWS } = await import(new URL('../../docs/miu/js/views/index.js', import.meta.url));
  const ids = VIEWS.map((v) => v.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const v of VIEWS) {
    assert.equal(typeof v.mount, 'function', v.id);
    assert.ok(v.label && v.icon && v.title, v.id);
  }
  for (const id of ['panou', 'live', 'grafice', 'erori', 'invatare', 'info', 'jurnal', 'laborator', 'firmware', 'ajutor', 'setari']) assert.ok(ids.includes(id), id);
});

test('linkurile interne #/pagina din paginile MIU duc la pagini existente', async () => {
  const { VIEWS } = await import(new URL('../../docs/miu/js/views/index.js', import.meta.url));
  const ids = new Set(VIEWS.map((v) => v.id));
  for (const f of walk(MIU).filter((x) => x.startsWith('js/') && x.endsWith('.js'))) {
    const src = readFileSync(join(MIU, f), 'utf8');
    for (const m of src.matchAll(/#\/([a-z]+)/g)) assert.ok(ids.has(m[1]), `${f}: #/${m[1]}`);
  }
});
