// The game driven by a script, frame by frame: its clock is taken over, so nothing moves between two step() calls and a
// run sees the same frames on a slow machine as on a fast one. This is how the game has been tested since V130.
//
// Run directly, it checks the three worlds in one load (home; the dream portal, walked through both ways; the portal on
// the hill, likewise), saves a picture of each and fails on any error, missing file or shader that does not compile:
//   python3 tools/server.py --no-browser   (or PORNESTE-JOCUL.bat; port 8765, or PORT=...)
//   node tools/play.mjs [outDir] [--quality low|medium|high|ultra] [--offline]     (--offline: refuses the internet)
//
// Or from a test of your own:
//   import { openGame } from './play.mjs';
//   const g = await openGame({ quality: 'low', hour: 22 });
//   await g.ev('P.setPose(0, 40, Math.PI, 0.05); fast(60); step(6);');     // (a function's body, run in the page)
//   await g.shot('shots/street.jpg');
//   await g.close();
// In ev: G = window.__game (everything main.js exposes), P the player, I the input, DW the worlds; step(n) n frames
// drawn, fast(n) n frames lived but not drawn (quick), look(x, y, z) turns the eyes to a point, walkTo(x, z) walks there
// with the real keys, wait(ms) real time, settle() until a portal's loading card has gone.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { browser, url } from './browser.mjs';

const HELPERS = `
const G = window.__game, P = G.player, I = G.input, DW = G.DW;
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const step = (n = 1) => { for (let i = 0; i < n; i++) for (let t = 0, m = 0; t < 50 && !m; t++) m = window.__clock.step(1000 / 60); };
const fast = (n = 1) => { const r = G.renderer.render; G.renderer.render = () => {}; try { step(n); } finally { G.renderer.render = r; } };
const look = (x, y, z) => { const dx = x - P.pos.x, dz = z - P.pos.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(y - (P.pos.y + 1.65), Math.hypot(dx, dz)); };
const walkTo = (x, z, max = 900) => {
  I.keys.add('KeyW'); let f = 0;
  const r = G.renderer.render; G.renderer.render = () => {};
  try { for (; f < max && !G.portalLoading.active; f++) { const dx = x - P.pos.x, dz = z - P.pos.z; if (Math.hypot(dx, dz) < 0.3) break; P.yaw = Math.atan2(-dx, -dz); step(1); } }
  finally { I.keys.delete('KeyW'); G.renderer.render = r; }
  return f;
};
const settle = async () => { for (let k = 0; k < 600 && G.portalLoading.active; k++) { await wait(50); step(1); } fast(5); };
`;

export async function openGame({ quality = 'low', weather = 'senin', hour = 15, width = 1280, height = 720, offline = false, log = console.log } = {}) {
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
  await page.goto(url());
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

// ---- run directly: the three worlds ----
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), q = args.indexOf('--quality');
  const out = args.find((a, i) => !a.startsWith('--') && (q < 0 || i !== q + 1)) ?? 'shots';
  const g = await openGame({ quality: q >= 0 ? args[q + 1] : 'low', offline: args.includes('--offline') });
  const fails = [];
  const ok = (what, pass, more = '') => { console.log(`${pass ? 'OK    ' : 'GREȘIT'} ${what}${more ? '  ' + more : ''}`); if (!pass) fails.push(what); };
  await g.ev('G.gotoView(0); fast(30); step(4);');
  await g.shot(`${out}/1-acasa.jpg`);
  // a portal walked through and back: its opening's centre C and level normal N, from the side one comes from
  const cross = async (name, C, N, world, file) => {
    const go = (side) => g.ev(`const c = DW.uniforms.${C}.value, n = DW.uniforms.${N}.value, L = Math.hypot(n.x, n.z), nx = n.x / L * ${side}, nz = n.z / L * ${side};
      P.setPose(c.x + nx * 7, c.z + nz * 7, Math.atan2(nx, nz), 0); fast(260);
      const f = walkTo(c.x - nx * 4, c.z - nz * 4); await settle(); return { world: DW.world, f };`);
    const a = await go(1);
    ok(`${name}: intri mergând`, a.world === world, JSON.stringify(a));
    await g.ev(`const c = DW.uniforms.${C}.value, n = DW.uniforms.${N}.value; P.setPose(c.x + n.x * 26, c.z + n.z * 26, 0, 0); fast(40); look(c.x, c.y + 1, c.z); step(6);`);
    await g.shot(`${out}/${file}`);
    const b = await go(-1);
    ok(`${name}: te întorci acasă`, b.world === 0, JSON.stringify(b));
  };
  await cross('portalul de vis', 'uVPortalC', 'uVPortalN', 2, '2-tara-viselor.jpg');
  await cross('portalul de pe deal', 'uDPortalC', 'uDPortalN', 1, '3-lumea-de-dincolo.jpg');
  const bad = await g.badShaders(), n = await g.ev('return G.renderer.info.programs.length;');
  ok(`shadere: ${n} compilate`, bad.length === 0, bad.join(', '));
  ok('nicio eroare, niciun fișier lipsă', g.errors.length === 0, '\n' + g.errors.slice(0, 12).join('\n'));
  if (args.includes('--offline')) ok('fără internet: nicio cerere în afară', g.outside.length === 0, g.outside.slice(0, 5).join(' '));
  await g.close();
  console.log(fails.length ? `\n${fails.length} verificări picate` : '\ntoate verificările au trecut');
  process.exit(fails.length ? 1 : 0);
}
