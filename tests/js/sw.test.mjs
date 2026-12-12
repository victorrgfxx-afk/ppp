// Lista de fisiere pastrate offline de service worker trebuie sa fie completa si corecta.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const DOCS = fileURLToPath(new URL('../../docs/', import.meta.url));

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) {
      if (relative(DOCS, p) === 'miu') continue; // aplicatia Piaggio MIU: verificata de tests/js-miu
      walk(p, out);
    }
    else out.push(relative(DOCS, p).split('\\').join('/'));
  }
  return out;
}

test('service worker: toate fisierele aplicatiei sunt in cache-ul offline', () => {
  const sw = readFileSync(join(DOCS, 'sw.js'), 'utf8');
  const list = JSON.parse(
    sw
      .match(/const FILES = (\[[\s\S]*?\]);/)[1]
      .replace(/'/g, '"')
      .replace(/,\s*\]/, ']'),
  );
  const app = walk(DOCS).filter((f) => !f.startsWith('firmware/') && !['sw.js', '.nojekyll'].includes(f) && !f.endsWith('.txt') && !f.endsWith('.md'));
  for (const f of app) assert.ok(list.includes(f), `lipseste din sw.js: ${f}`);
  for (const f of list) if (f !== './') assert.ok(existsSync(join(DOCS, f)), `inexistent: ${f}`);
  assert.equal(new Set(list).size, list.length, 'duplicate');
});

test('index.html si manifest: referinte valide', () => {
  const html = readFileSync(join(DOCS, 'index.html'), 'utf8');
  for (const m of html.matchAll(/(?:href|src)="([^"#:]+)"/g)) assert.ok(existsSync(join(DOCS, m[1])), `index.html -> ${m[1]}`);
  const man = JSON.parse(readFileSync(join(DOCS, 'manifest.webmanifest'), 'utf8'));
  for (const i of man.icons) assert.ok(existsSync(join(DOCS, i.src)), i.src);
  assert.ok(man.icons.some((i) => i.purpose === 'maskable'));
  const fw = JSON.parse(readFileSync(join(DOCS, 'firmware/manifest.json'), 'utf8'));
  assert.equal(fw.builds[0].chipFamily, 'ESP32');
  assert.equal(fw.builds[0].parts[0].offset, 0);
});

test('toate importurile JS exista (fara pas de build)', () => {
  const js = walk(DOCS).filter((f) => f.endsWith('.js') && f !== 'sw.js');
  for (const f of js) {
    const src = readFileSync(join(DOCS, f), 'utf8');
    for (const m of src.matchAll(/^import [^'"]*['"](\.[^'"]+)['"]/gm)) {
      const target = join(DOCS, f, '..', m[1]);
      assert.ok(existsSync(target), `${f} -> ${m[1]}`);
    }
  }
});
