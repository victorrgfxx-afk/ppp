// (V130) The short loading as you step through the portal (portal.js reports the step, main.js runs this): a burst of
// violet-crimson light fills the screen (0.25 s); under it a dark card - the world's name, a line of its lore, a row
// of runes lit one by one as the real work is done (the caller's async functions, run in order: the world's switch,
// the sound, the shaders' warm-up) - stays at least ~1.35 s, then fades (0.4 s): ~2 s in all with quick work. The
// runes never run ahead of the work; with quick work they light at the minimum time's pace. Pure DOM and CSS (one
// <style>), the system's serif faces only, over the HUD (5), the menus (10) and the game's own loader (20).

const FLASH_MS = 250, CARD_MS = 1350, FADE_MS = 400, RUNES = 13;
const TEXT = {
  dark: { kicker: 'PRIN PORTAL', title: 'TĂRÂMUL DE DINCOLO', lore: 'Aceeași hartă. Aceeași vale. Altă lume.' },
  home: { kicker: 'PRIN PORTAL', title: 'ÎNTOARCEREA', lore: 'Poarta se închide în urma ta. Ești din nou acasă.' },
  // (V135) the dream portal on the Prahova's bank
  dream: { kicker: 'ADORMI PE MALUL PRAHOVEI', title: 'ȚARA VISELOR', lore: 'Aceeași vale, visată. Nimic nu e ce pare.' },
  wake: { kicker: 'TE TREZEȘTI', title: 'ÎNAPOI ACASĂ', lore: 'Visul se destramă încet. Malul e din nou al tău.' },
};

const CSS = `
.dwl { position: fixed; inset: 0; z-index: 30; pointer-events: none; overflow: hidden; font-family: Georgia, 'Times New Roman', serif; color: #efe3f7; }
.dwl-card { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: clamp(10px, 2.2vh, 22px);
  padding: 0 clamp(16px, 5vw, 64px); text-align: center; opacity: 0;
  background: radial-gradient(ellipse 60% 50% at 50% 46%, rgba(92, 24, 132, 0.55), rgba(20, 4, 30, 0) 70%),
    radial-gradient(ellipse 80% 45% at 50% 108%, rgba(150, 12, 48, 0.5), rgba(30, 0, 10, 0) 70%),
    radial-gradient(ellipse 120% 90% at 50% 50%, #0d0614 40%, #030105 100%);
  animation: dwl-in 0.2s ease-out 0.08s forwards; }
.dwl-card::before { content: ''; position: absolute; inset: -20%; opacity: 0.55; mix-blend-mode: screen;
  background: radial-gradient(circle at 30% 40%, rgba(120, 40, 190, 0.22), transparent 38%), radial-gradient(circle at 72% 62%, rgba(190, 20, 70, 0.18), transparent 34%);
  animation: dwl-drift 6s ease-in-out infinite alternate; }
.dwl-card > * { position: relative; }
.dwl-kicker { font-size: clamp(11px, 1.25vw, 16px); letter-spacing: 0.55em; padding-left: 0.55em; color: #b993cf; opacity: 0.85; }
.dwl-rule { width: clamp(150px, 38vw, 560px); height: 1px; background: linear-gradient(90deg, transparent, rgba(196, 96, 255, 0.85), rgba(255, 60, 120, 0.85), transparent); }
.dwl-rule::after { content: ''; position: absolute; left: 50%; top: 50%; width: 7px; height: 7px; transform: translate(-50%, -50%) rotate(45deg);
  background: #12061a; border: 1px solid rgba(225, 120, 255, 0.95); box-shadow: 0 0 10px rgba(190, 70, 255, 0.9); }
.dwl-title { margin: 0; font-weight: normal; font-size: clamp(30px, 6.4vw, 92px); line-height: 1.08; letter-spacing: 0.16em; padding-left: 0.16em;
  color: #f6ecff; text-shadow: 0 0 14px rgba(178, 70, 255, 0.85), 0 0 38px rgba(220, 30, 90, 0.55), 0 2px 0 rgba(0, 0, 0, 0.6); }
.dwl-lore { margin: 0; font-style: italic; font-variant: small-caps; font-size: clamp(15px, 2.1vw, 28px); letter-spacing: 0.06em; color: #cdb9d9; max-width: 34em; }
.dwl-runes { display: flex; gap: clamp(5px, 0.9vw, 12px); margin-top: clamp(8px, 2.6vh, 30px); }
.dwl-runes svg { width: clamp(15px, 2.3vw, 32px); height: auto; overflow: visible; }
.dwl-runes path { fill: none; stroke: rgba(150, 118, 178, 0.3); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; transition: stroke 0.25s, opacity 0.25s; }
.dwl-runes svg.lit path { stroke: #ffe1f6; filter: drop-shadow(0 0 2px #d054ff) drop-shadow(0 0 6px #ff2266); }
.dwl-flash { position: absolute; inset: -30%; opacity: 0;
  background: radial-gradient(circle at 50% 50%, #fff6fd 0%, #ff7fe0 9%, #d81e86 24%, #7a1aa8 44%, rgba(40, 0, 60, 0.9) 70%, rgba(8, 0, 12, 0.95) 100%);
  animation: dwl-burst 0.62s ease-out forwards; }
.dwl.out { transition: opacity ${FADE_MS}ms ease-in; opacity: 0; }
@keyframes dwl-burst { 0% { opacity: 0; transform: scale(0.35); } 20% { opacity: 1; } 40% { opacity: 1; transform: scale(1.25); } 100% { opacity: 0; transform: scale(1.7); } }
@keyframes dwl-in { to { opacity: 1; } }
@keyframes dwl-drift { from { transform: translate(-3%, -2%) scale(1); } to { transform: translate(3%, 2%) scale(1.08); } }
/* (V135) the dream's card: honey, rose and pearl, a soft blur, stars for runes */
.dwl.dream { color: #fff6e6; }
.dwl.dream .dwl-card { background: radial-gradient(ellipse 60% 50% at 50% 46%, rgba(255, 214, 150, 0.6), rgba(255, 200, 220, 0) 70%),
    radial-gradient(ellipse 80% 50% at 50% 105%, rgba(255, 170, 210, 0.55), rgba(255, 190, 230, 0) 70%),
    radial-gradient(ellipse 120% 90% at 50% 50%, #f3d9b4 30%, #b89ac8 100%); backdrop-filter: blur(6px); }
.dwl.dream .dwl-card::before { opacity: 0.7; background: radial-gradient(circle at 30% 40%, rgba(255, 255, 220, 0.4), transparent 40%), radial-gradient(circle at 72% 62%, rgba(255, 190, 240, 0.35), transparent 36%); }
.dwl.dream .dwl-kicker { color: #8a5a7a; }
.dwl.dream .dwl-rule { background: linear-gradient(90deg, transparent, rgba(255, 200, 120, 0.95), rgba(255, 150, 200, 0.95), transparent); }
.dwl.dream .dwl-rule::after { background: #fff4dc; border-color: rgba(255, 190, 120, 0.95); box-shadow: 0 0 12px rgba(255, 210, 140, 0.95); border-radius: 50%; transform: translate(-50%, -50%); }
.dwl.dream .dwl-title { color: #fffaf0; text-shadow: 0 0 16px rgba(255, 200, 120, 0.95), 0 0 40px rgba(255, 150, 210, 0.7), 0 2px 0 rgba(120, 70, 90, 0.35); }
.dwl.dream .dwl-lore { color: #6e4a66; }
.dwl.dream .dwl-runes path { stroke: rgba(150, 110, 140, 0.35); }
.dwl.dream .dwl-runes svg.lit path { stroke: #fffbe8; filter: drop-shadow(0 0 3px #ffd07a) drop-shadow(0 0 7px #ff9ad0); }
.dwl.dream .dwl-flash { background: radial-gradient(circle at 50% 50%, #ffffff 0%, #fff1c8 12%, #ffd0e8 30%, #e8c8ff 52%, rgba(250, 230, 210, 0.95) 75%, rgba(245, 225, 205, 0.98) 100%);
  animation-duration: 0.9s; }
@media (max-width: 520px) { .dwl-title { letter-spacing: 0.1em; padding-left: 0.1em; } .dwl-kicker { letter-spacing: 0.4em; } }
@media (prefers-reduced-motion: reduce) { .dwl-card::before { animation: none; } .dwl-flash { animation-duration: 0.4s; } }
`;

// the runes (original, as on the gate: portal.js): strokes between the anchors of a 3 x 4 grid - a stem and its
// branches - from a fixed seed, so they are the same each time
function runePaths(n) {
  let s = 1307;
  const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const P = (i, j) => `${5 + i * 10} ${4 + j * 10.67}`;
  const out = [];
  for (let k = 0; k < n; k++) {
    const si = R() < 0.6 ? 1 : R() < 0.5 ? 0 : 2;
    let d = `M${P(si, 0)} L${P(si, 3)}`;
    const nb = 2 + Math.floor(R() * 2);
    for (let b = 0; b < nb; b++) {
      const j = Math.floor(R() * 4), ti = si === 1 ? (R() < 0.5 ? 0 : 2) : si === 0 ? 1 + Math.floor(R() * 2) : Math.floor(R() * 2);
      const tj = Math.max(0, Math.min(3, j + (R() < 0.5 ? -1 : 1)));
      d += ` M${P(si, j)} L${P(ti, tj)}`;
      if (R() < 0.35) d += ` L${P(ti, Math.max(0, Math.min(3, tj + (R() < 0.5 ? -1 : 1))))}`;
    }
    out.push(d);
  }
  return out;
}

function injectStyle() {
  if (document.getElementById('dwl-style')) return;
  const st = document.createElement('style');
  st.id = 'dwl-style'; st.textContent = CSS;
  document.head.appendChild(st);
}
const wait = (ms) => new Promise(r => setTimeout(r, ms));

export class PortalLoading {
  constructor(root = document.body) {
    this.root = root;
    this._p = null;
  }
  get active() { return !!this._p; }

  // toDark: into the other world (else back); work: async functions run in order while the card shows. Resolves when
  // the card has gone. (A second call while one runs gets the running one's promise.)
  // theme: 'dream' for the dream portal's (V135)
  async run({ toDark = true, work = [], theme = 'dark' } = {}) {
    if (this._p) return this._p;
    this._p = this._run(!!toDark, work, theme);
    try { return await this._p; } finally { this._p = null; }
  }

  async _run(toDark, work, theme) {
    injectStyle();
    const dream = theme === 'dream';
    const tx = dream ? (toDark ? TEXT.dream : TEXT.wake) : toDark ? TEXT.dark : TEXT.home;
    const el = document.createElement('div');
    el.className = dream ? 'dwl dream' : 'dwl';
    el.setAttribute('role', 'status'); el.setAttribute('aria-label', tx.title);
    const card = document.createElement('div');
    card.className = 'dwl-card';
    const add = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; card.appendChild(e); return e; };
    add('div', 'dwl-kicker', tx.kicker);
    add('div', 'dwl-rule');
    add('h1', 'dwl-title', tx.title);
    add('p', 'dwl-lore', tx.lore);
    const bar = add('div', 'dwl-runes'), runes = [];
    for (const d of dream ? Array.from({ length: RUNES }, (_, k) => k % 2 ? 'M15 8 L17 18 L27 20 L17 22 L15 32 L13 22 L3 20 L13 18 Z' : 'M15 12 L16.4 18.6 L23 20 L16.4 21.4 L15 28 L13.6 21.4 L7 20 L13.6 18.6 Z') : runePaths(RUNES)) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 30 40');
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d); svg.appendChild(p); bar.appendChild(svg); runes.push(svg);
    }
    const flash = document.createElement('div');
    flash.className = 'dwl-flash';
    el.append(card, flash);
    this.root.appendChild(el);
    // the runes lit: the work's real progress, paced by the card's minimum time
    let done = 0, lit = 0, raf = 0, t1 = 0;
    const show = (f) => { const k = Math.round(Math.min(1, f) * RUNES); while (lit < k) runes[lit++].classList.add('lit'); };
    const tick = () => { show(Math.min(work.length ? done / work.length : 1, (performance.now() - t1) / CARD_MS)); raf = requestAnimationFrame(tick); };
    try {
      // the burst covers the screen; under it (and the card) the work begins - the world switched out of sight
      await wait(FLASH_MS);
      t1 = performance.now(); tick();
      for (const fn of work) {
        try { await fn(); } catch (e) { console.warn('[portal] loading:', e); }
        done++;
      }
      const rest = CARD_MS - (performance.now() - t1);
      if (rest > 0) await wait(rest);
      cancelAnimationFrame(raf); show(1);
      await wait(140);
      el.classList.add('out');
      await wait(FADE_MS);
    } finally {
      cancelAnimationFrame(raf);
      el.remove();
    }
  }
}
