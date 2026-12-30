// (V137) The whole world for Blender and Unreal Engine, without a window:
//   node tools/export-3d.mjs [outDir]            (default: ../poiana-3d next to the game's folder)
// It serves the game itself, opens it with ?export (tools/browser.mjs picks the browser), and receives the files that
// src/export/scene3d.js writes. On a PC the same is one button: EXPORTA-3D.bat. Then tools/blender/poiana.py makes the
// .blend files from outDir.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { browser } from './browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--')) ?? path.join(root, '..', 'poiana-3d'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const inside = (dir, rel) => { const f = path.resolve(dir, '.' + path.sep + rel); return f === dir || f.startsWith(dir + path.sep) ? f : null; };
let bytes = 0, files = 0;
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]), end = (code) => { res.writeHead(code); res.end(); };
  if (req.method === 'PUT') {
    const f = url.startsWith('/__3d/') && inside(out, url.slice(6)); if (!f || f === out) return end(403);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    const w = fs.createWriteStream(f);
    req.pipe(w); w.on('finish', () => { files++; bytes += w.bytesWritten; end(200); }); w.on('error', () => end(500));
    return;
  }
  const f = inside(root, url === '/' ? 'index.html' : url.slice(1)); if (!f) return end(403);
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) return end(404);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
fs.mkdirSync(out, { recursive: true });
if (fs.readdirSync(out).length) console.log('atenție: folderul nu e gol, fișierele cu același nume se înlocuiesc: ' + out);

const b = await chromium.launch(browser(['--js-flags=--max-old-space-size=8192', '--disable-accelerated-2d-canvas'])), page = await b.newPage({ viewport: { width: 640, height: 360 } });
page.setDefaultTimeout(0);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { const t = m.text(); if (t.startsWith('[3d]')) console.log(t.slice(5)); else if (m.type() === 'error') errors.push(t); });
await page.addInitScript(() => { for (const [k, v] of Object.entries({ quality: 'low', weather: 'senin', hour: 11.5 })) localStorage.setItem('strada.' + k, JSON.stringify(v)); });
const t0 = Date.now(), s = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?export`);
await page.waitForFunction(() => window.__game || document.getElementById('loader').classList.contains('err'));
if (!(await page.evaluate(() => !!window.__game))) { console.log(await page.textContent('#loadText'), errors.join('\n')); process.exit(1); }
console.log(`jocul s-a încărcat în ${s()}; export în ${out}`);
const r = await page.evaluate(async () => {
  for (let n = 0; n < 4; n++) await new Promise(r => requestAnimationFrame(r));   // (the sun, the season: set in the first frames)
  window.__game.renderer.setAnimationLoop(null);        // (nothing drawn meanwhile)
  const m = await import('./src/export/scene3d.js'), { manifest, left } = await m.exportScene(window.__game, m.httpSink());
  return { total: manifest.total, left };
});
await b.close(); server.close();
console.log(`${files} fișiere, ${(bytes / 1e6).toFixed(0)} MB, ${s()}\n${JSON.stringify(r.total)}\nlăsate în joc: ${r.left.join('; ')}`);
if (errors.length) { console.log('erori în pagină:\n  ' + errors.slice(0, 20).join('\n  ')); process.exitCode = 1; }
