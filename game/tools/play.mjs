// The game driven by a script, frame by frame: its clock is taken over, so nothing moves between two step() calls and a
// run sees the same frames on a slow machine as on a fast one. This is how the game has been tested since V130.
//
// Run directly, it plays a short round in one load (home, a walk with the real keys down the street to the Prahova's
// bank, the hill of the cross, the BMW driven, the night), saves a picture of each and fails on any error, missing file
// or shader that does not compile:
//   python3 tools/server.py --no-browser   (or PORNESTE-JOCUL.bat; port 8765, or PORT=...)
//   node tools/play.mjs [outDir] [--quality low|medium|high|ultra] [--offline]     (--offline: refuses the internet)
//
// Or from a test of your own:
//   import { openGame } from './play.mjs';
//   const g = await openGame({ quality: 'low', hour: 22 });
//   await g.ev('P.setPose(0, 40, Math.PI, 0.05); fast(60); step(6);');     // (a function's body, run in the page)
//   await g.shot('shots/street.jpg');
//   await g.close();
// In ev: G = window.__game (everything main.js exposes), P the player, I the input; step(n) n frames drawn, fast(n) n
// frames lived but not drawn (quick), look(x, y, z) turns the eyes to a point, walkTo(x, z) walks there with the real
// keys, wait(ms) real time.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { browser, url } from './browser.mjs';

const HELPERS = `
const G = window.__game, P = G.player, I = G.input;
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const step = (n = 1) => { for (let i = 0; i < n; i++) for (let t = 0, m = 0; t < 50 && !m; t++) m = window.__clock.step(1000 / 60); };
const fast = (n = 1) => { const r = G.renderer.render; G.renderer.render = () => {}; try { step(n); } finally { G.renderer.render = r; } };
const look = (x, y, z) => { const dx = x - P.pos.x, dz = z - P.pos.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(y - (P.pos.y + 1.65), Math.hypot(dx, dz)); };
const walkTo = (x, z, max = 900) => {
  I.keys.add('KeyW'); let f = 0;
  const r = G.renderer.render; G.renderer.render = () => {};
  try { for (; f < max; f++) { const dx = x - P.pos.x, dz = z - P.pos.z; if (Math.hypot(dx, dz) < 0.3) break; P.yaw = Math.atan2(-dx, -dz); step(1); } }
  finally { I.keys.delete('KeyW'); G.renderer.render = r; }
  return f;
};
`;

export async function openGame({ quality = 'low', weather = 'senin', hour = 15, width = 1280, height = 720, offline = false, query = '', log = console.log } = {}) {
  const b = await chromium.launch(browser());
  const page = await b.newPage({ viewport: { width, height } });
  page.setDefaultTimeout(1200000);
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 500)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('[console] ' + m.text().slice(0, 500)); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`[${r.status()}] ${r.url()}`); });
  if (offline) await page.route((u) => /^(https?|wss?):$/.test(u.protocol) && !['127.0.0.1', 'localhost'].includes(u.hostname), (r) => { outside.push(r.request().url()); return r.abort(); });
  await page.addInitScript((s) => {
    for (const [k, v] of Object.entries(s)) localStorage.setItem('strada.' + k, JSON.stringify(v));
    // the page's clock: the real one until hold(), then only what step() adds
    const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), later = new Map(), held = [];
    let t = null;
    performance.now = () => t ?? now();
    window.requestAnimationFrame = (cb) => {
      if (t !== null) return held.push(cb);
      const id = raf((s) => { later.delete(id); cb(s); });
      later.set(id, cb);
      return id;
    };
    window.__clock = {
      hold() { t = now(); for (const [id, cb] of later) { cancelAnimationFrame(id); held.push(cb); } later.clear(); },
      step(ms) { t += ms; const q = held.splice(0); for (const cb of q) cb(t); return q.length; },
    };
  }, { quality, weather, hour });
  const t0 = Date.now();
  await page.goto(url('index.html' + query));            // (query: '?export', the world as separate things: src/export/)
  await page.waitForFunction(() => window.__game || document.getElementById('loader').classList.contains('err'), null, { polling: 500 });
  if (!(await page.evaluate(() => !!window.__game))) throw new Error('jocul nu s-a încărcat: ' + (await page.textContent('#loadText')) + '\n' + errors.join('\n'));
  await page.evaluate(() => { window.__clock.hold(); window.__game.begin(); });
  log(`încărcat în ${((Date.now() - t0) / 1000).toFixed(0)} s (${quality})`);
  const ev = (code) => page.evaluate(new Function('return (async () => {' + HELPERS + code + '\n})()'));
  // the canvas read in the same task as the frame (it is not kept after it)
  const shot = async (file) => {
    const d = await ev("step(1); return document.getElementById('c').toDataURL('image/jpeg', 0.92);");
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    fs.writeFileSync(file, Buffer.from(d.split(',')[1], 'base64'));
    log('salvat ' + file);
  };
  const badShaders = () => ev('return G.renderer.info.programs.filter(p => p.diagnostics && !p.diagnostics.runnable).map(p => p.name);');
  return { page, ev, shot, errors, outside, badShaders, close: () => b.close() };
}

// ---- run directly: a short round of the game ----
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), q = args.indexOf('--quality');
  const out = args.find((a, i) => !a.startsWith('--') && (q < 0 || i !== q + 1)) ?? 'shots';
  const g = await openGame({ quality: q >= 0 ? args[q + 1] : 'low', offline: args.includes('--offline') });
  const fails = [];
  const ok = (what, pass, more = '') => { console.log(`${pass ? 'OK    ' : 'GREȘIT'} ${what}${more ? '  ' + more : ''}`); if (!pass) fails.push(what); };
  await g.ev('G.gotoView(0); fast(30); step(4);');
  await g.shot(`${out}/1-acasa.jpg`);
  // the street's middle walked to its end above the Prahova, with the keys
  const w = await g.ev('P.setPose(0, 40, Math.PI, 0); fast(30); const f = walkTo(0, 150, 3200); return { x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1), f };');
  ok('mergi pe Strada Gării până spre malul Prahovei', Math.hypot(w.x, w.z - 150) < 1.5, JSON.stringify(w));
  await g.ev('fast(20); step(4);');
  await g.shot(`${out}/2-spre-prahova.jpg`);
  // the hill of the cross
  await g.ev("const k = G.views.findIndex(v => /cruc/i.test(v.label)); G.gotoView(k >= 0 ? k : 1); fast(60); step(6);");
  await g.shot(`${out}/3-dealul-crucii.jpg`);
  // the BMW, parked right behind the pole (photo 2): the wheel to the left round it, down the street, the handbrake, out
  const d = await g.ev(`G.gotoView(0); const c = G.vehicles[0], x0 = c.x, z0 = c.z; G.enterCar(c); const m = G.mode; let top = 0;
    const go = (keys, n) => { for (const k of keys) I.keys.add(k); for (let i = 0; i < n; i += 5) { fast(5); top = Math.max(top, c.speed); } for (const k of keys) I.keys.delete(k); };
    go(['KeyW', 'KeyA'], 70); go(['KeyW', 'KeyD'], 45); go(['KeyW'], 90); go(['Space'], 90);
    const r = { mode: m, name: c.name, metri: +Math.hypot(c.x - x0, c.z - z0).toFixed(1), kmh: Math.round(top * 3.6), laOprire: +(c.speed * 3.6).toFixed(1) };
    G.exitCar(); fast(30); return { ...r, after: G.mode };`);
  ok('urci la volan, ocolești stâlpul, oprești și cobori', d.mode === 'car' && d.metri > 8 && Math.abs(d.laOprire) < 1 && d.after === 'foot', JSON.stringify(d));
  // the night
  await g.ev('G.setHour(22); G.gotoView(0); fast(60); step(6);');
  await g.shot(`${out}/4-noaptea.jpg`);
  const bad = await g.badShaders(), n = await g.ev('return G.renderer.info.programs.length;');
  ok(`shadere: ${n} compilate`, bad.length === 0, bad.join(', '));
  ok('nicio eroare, niciun fișier lipsă', g.errors.length === 0, '\n' + g.errors.slice(0, 12).join('\n'));
  if (args.includes('--offline')) ok('fără internet: nicio cerere în afară', g.outside.length === 0, g.outside.slice(0, 5).join(' '));
  await g.close();
  console.log(fails.length ? `\n${fails.length} verificări picate` : '\ntoate verificările au trecut');
  process.exit(fails.length ? 1 : 0);
}
