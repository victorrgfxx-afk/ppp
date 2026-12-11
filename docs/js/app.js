// Controlerul aplicatiei: navigare, conectare (BLE / USB / demo), citire ciclica, starea globala.
import { Calibrator } from './calib.js';
import { icon } from './icons.js';
import { BleLink, DemoLink, SerialLink } from './link.js';
import { METRICS } from './metrics.js';
import { Model } from './model.js';
import { planPoll } from './planner.js';
import { Recorder } from './recorder.js';
import { calPersist, loadSettings, saveSettings } from './store.js';
import { $, $$, closeModal, confirmBox, h, modal, setText, toast } from './ui.js';
import { debounce, esc, fmt } from './util.js';
import { VIEWS } from './views/index.js';

const settings = loadSettings();
const calib = new Calibrator(calPersist);
const model = new Model({ calib, settings });
const rec = new Recorder(model);

const ctx = {
  settings,
  calib,
  model,
  rec,
  link: null,
  pollWanted: false,
  lastSpec: '',
  save: () => saveSettings(settings),
  send,
  connect: chooseAndConnect,
  connectKind: connect,
  disconnect,
  startPoll,
  stopPoll,
  go: (r) => (location.hash = `#/${r}`),
  toast,
  modal,
  confirm: confirmBox,
  replan: () => replan(),
  isDark: () => document.documentElement.dataset.theme === 'dark',
};
window.pdde = ctx; // pentru depanare din consola

// jurnal de trafic pentru terminalul din Laborator
ctx.term = [];
const termPush = (dir, text) => {
  ctx.term.push({ dir, text, time: Date.now() });
  if (ctx.term.length > 600) ctx.term.splice(0, 100);
  model.emit('term');
};
model.on('tx', (cmd) => termPush('tx', cmd));
model.on('rawline', (l) => termPush('dm', l));

// ------------------------------------------------------------------ legatura
async function send(cmd) {
  if (!ctx.link || ctx.link.state !== 'open') throw new Error('Interfața nu e conectată.');
  model.emit('tx', cmd);
  return ctx.link.send(cmd);
}

function chooseAndConnect() {
  const ble = BleLink.supported();
  const ser = SerialLink.supported();
  const choice = (kind, ic, title, sub, ok) =>
    `<button class="choice" data-k="${kind}" ${ok ? '' : 'disabled'}><span class="ic">${icon(ic, 20)}</span><span><b>${title}</b><span>${sub}</span></span></button>`;
  modal({
    title: 'Conectare la interfață',
    body: `<p>Alege cum vorbește aplicația cu ESP32-ul din mașină.</p>
      ${choice('ble', 'bt', 'Bluetooth', ble ? 'Fără fir, de pe telefon sau laptop (PatrolDDE).' : 'Browserul nu are Web Bluetooth: folosește Chrome sau Edge (Android, Windows, macOS, Linux). Pe iPhone: aplicația Bluefy.', ble)}
      ${choice('serial', 'usb', 'Cablu USB', ser ? 'ESP32 legat la calculator (Chrome / Edge pe desktop).' : 'Browserul nu are Web Serial: folosește Chrome sau Edge pe calculator.', ser)}
      ${choice('demo', 'demo', 'Mod demo', 'Firmware-ul real rulează în browser cu un simulator DDE. Fără mașină.', DemoLink.supported())}`,
    actions: [],
    onMount: (box) =>
      $$('.choice', box).forEach((b) =>
        b.addEventListener('click', () => {
          closeModal();
          connect(b.dataset.k);
        }),
      ),
  });
}

let helloTimer = null;
let retryTimer = null;

async function connect(kind) {
  if (ctx.link) await disconnect(true);
  const L = kind === 'ble' ? new BleLink() : kind === 'serial' ? new SerialLink() : new DemoLink();
  ctx.link = L;
  model.reset();
  dtcAuto = false;
  L.on('line', (line) => {
    if (line[0] === '{') {
      termPush('rx', line);
      model.handle(line);
    } else model.emit('rawline', line);
  });
  L.on('state', (s, info) => onLinkState(L, s, info));
  try {
    await L.open();
  } catch (e) {
    if (ctx.link === L) ctx.link = null;
    if (!/selectat/.test(e.message)) toast(`Conectare eșuată: ${e.message}`, 'bad');
    chrome();
    return;
  }
  settings.lastLink = kind;
  ctx.save();
  ctx.pollWanted = settings.autoPoll;
  greet(kind === 'serial' ? 3 : 1);
}

// HELLO (repetat pe USB: ESP32 poate reporni la deschiderea portului)
function greet(tries) {
  clearTimeout(helloTimer);
  const t0 = model.lines;
  send('HELLO').catch(() => {});
  if (tries > 1)
    helloTimer = setTimeout(() => {
      if (!model.dev && model.lines === t0) greet(tries - 1);
    }, 1600);
}

function onLinkState(L, s, info) {
  if (L !== ctx.link) return;
  if (s === 'open' && info && info.reconnected) {
    toast('Bluetooth reconectat.');
    greet(1);
  } else if (s === 'reconnecting') {
    toast('Legătura Bluetooth s-a pierdut — reconectez…', 'warn');
  } else if (s === 'closed') {
    if (info && info.lost) toast('Interfața s-a deconectat.', 'warn');
    ctx.link = null;
    model.st = { ...model.st, s: 'idle' };
    releaseWake();
  }
  chrome();
}

async function disconnect(silent = false) {
  clearTimeout(retryTimer);
  ctx.pollWanted = false;
  const L = ctx.link;
  if (!L) return;
  try {
    if (L.state === 'open') await L.send('DISCONNECT').catch(() => {});
    await L.close();
  } catch {
    /* */
  }
  ctx.link = null;
  releaseWake();
  if (!silent) toast('Deconectat.');
  chrome();
  if (!silent) setTimeout(applyUpdate, 500);
}

function startPoll() {
  ctx.pollWanted = true;
  const p = planPoll(model, { adc: settings.adc && settings.adc.role !== 'none' });
  model.slowPids = new Set(p.o);
  ctx.lastSpec = p.spec;
  return send(p.spec);
}

function stopPoll() {
  ctx.pollWanted = false;
  clearTimeout(retryTimer);
  return send('STOP');
}

const replan = debounce(() => {
  if (!ctx.link || model.st.s !== 'polling' || !ctx.pollWanted) return;
  const p = planPoll(model, { adc: settings.adc && settings.adc.role !== 'none' });
  if (p.spec !== ctx.lastSpec) {
    model.slowPids = new Set(p.o);
    ctx.lastSpec = p.spec;
    send(p.spec).catch(() => {});
  }
}, 2000);

// raspunsuri la mesajele interfetei
model.on('msg', (m) => {
  if (m.t === 'hello') {
    clearTimeout(helloTimer);
  } else if (m.t === 'st') {
    onDeviceState(m);
  } else if (m.t === 'info' && m.k === 'obdsup') {
    if (ctx.pollWanted && model.st.s === 'connected') startPoll().catch(() => {});
  } else if (m.t === 'err') {
    toast(`${m.c}: ${m.m}`, 'warn');
  } else if (m.t === 'log' && (m.l === 'w' || m.l === 'e')) {
    toast(m.m, m.l === 'e' ? 'bad' : 'warn', 6000);
  } else if (m.t === 'clr') {
    toast(m.ok ? `Erori ${m.src === 'bmw' ? 'BMW' : 'OBD'} șterse.` : `Ștergere ${m.src.toUpperCase()} refuzată${m.nrc ? ` (NRC ${m.nrc})` : m.err ? ` (${m.err})` : ''}.`, m.ok ? '' : 'bad');
  }
  dirty = true;
});

let lastHelloSt = false;
let dtcAuto = false; // erorile se citesc o data, automat, la fiecare conectare
function onDeviceState(m) {
  const s = m.s;
  if (s === 'polling' && !dtcAuto && settings.autoDtc !== false) {
    dtcAuto = true;
    setTimeout(() => {
      if (ctx.link && model.connected()) send('DTC').catch(() => {});
    }, 2500);
  }
  if (s === 'connecting') lastHelloSt = true;
  if (!lastHelloSt && model.dev) {
    // prima stare dupa HELLO: decidem ce facem
    lastHelloSt = true;
    if (s === 'idle' || s === 'error') send(ctx.link && ctx.link.kind === 'demo' ? 'CONNECT S' : 'CONNECT A').catch(() => {});
    else if ((s === 'connected' || s === 'polling') && ctx.pollWanted) startPoll().catch(() => {});
  }
  if (s === 'error') {
    toast('DDE nu răspunde. Verifică contactul (KL15), cablajul K-line și masa. Reîncerc în 20 s.', 'bad', 8000);
    clearTimeout(retryTimer);
    if (ctx.pollWanted) retryTimer = setTimeout(() => ctx.link && send('CONNECT A').catch(() => {}), 20000);
  }
  if (s === 'polling') acquireWake();
  else if (s !== 'scanning') releaseWake();
}
model.on('state', () => (dirty = true));
calib.on('change', (id, why) => {
  if (why === 'auto') {
    const n = model.bmwName(id);
    toast(`Calibrat automat: ${n}`);
  } else if (why === 'invalid') toast(`Calibrarea pentru ${model.bmwName(id)} nu mai corespunde — reînvăț.`, 'warn');
  replan();
});
model.on('unsup', () => replan());

// HELLO trimis -> resetam detectia primei stari
model.on('tx', (cmd) => {
  if (cmd === 'HELLO') lastHelloSt = false;
});

// ------------------------------------------------------------------ ecran mereu aprins
let wake = null;
async function acquireWake() {
  if (!settings.wake || wake || !('wakeLock' in navigator) || document.hidden) return;
  try {
    wake = await navigator.wakeLock.request('screen');
    wake.addEventListener('release', () => (wake = null));
  } catch {
    wake = null;
  }
}
function releaseWake() {
  if (wake) wake.release().catch(() => {});
  wake = null;
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && model.st.s === 'polling') acquireWake();
});

// ------------------------------------------------------------------ navigare
let current = null;
let currentView = null;
let dirty = true;

function buildNav() {
  const nav = $('#nav');
  const sec = (label, items) =>
    `<div class="nav-label">${label}</div>${items
      .map((v) => `<a href="#/${v.id}" data-r="${v.id}"><span class="ic">${icon(v.icon, 17)}</span><span class="lbl">${v.label}</span>${v.badge ? '<span class="badge" data-badge></span>' : ''}</a>`)
      .join('')}`;
  nav.innerHTML = sec('Diagnoză', VIEWS.filter((v) => v.section === 'diag')) + '<div class="nav-sep"></div>' + sec('Unelte', VIEWS.filter((v) => v.section === 'tools'));
  const tabs = ['panou', 'live', 'erori', 'grafice'];
  $('#tabbar').innerHTML =
    tabs
      .map((id) => VIEWS.find((v) => v.id === id))
      .map((v) => `<a href="#/${v.id}" data-r="${v.id}"><span class="ic">${icon(v.icon, 18)}</span>${v.tab || v.label}${v.badge ? '<i class="dot" hidden></i>' : ''}</a>`)
      .join('') + `<a href="#" id="tab-more"><span class="ic">${icon('menu', 18)}</span>Meniu</a>`;
  $('#tab-more').addEventListener('click', (e) => {
    e.preventDefault();
    $('#side').classList.add('open');
  });
}

function route() {
  const id = (location.hash.match(/^#\/([\w-]+)/) || [])[1] || 'panou';
  const v = VIEWS.find((x) => x.id === id) || VIEWS[0];
  if (current && current.destroy) current.destroy();
  currentView = v;
  $$('[data-r]').forEach((a) => a.classList.toggle('active', a.dataset.r === v.id));
  setText($('#crumb'), v.label);
  setText($('#eyebrow'), v.eyebrow);
  setText($('#title'), v.title);
  document.title = `${v.label} — Patrol DDE`;
  const root = $('#view');
  root.innerHTML = '';
  current = v.mount(root, ctx) || {};
  $('#side').classList.remove('open');
  dirty = true;
  tick(true);
  window.scrollTo({ top: 0 });
}

// ------------------------------------------------------------------ elemente comune (bara laterala)
function linkLabel() {
  const L = ctx.link;
  if (!L) return { name: 'Nicio interfață', sub: 'Bluetooth · USB · Demo', ic: 'link' };
  const kind = { ble: 'Bluetooth', serial: 'USB', demo: 'Demo' }[L.kind];
  const fw = model.dev ? `FW ${model.dev.fw}` : L.state === 'open' ? 'aștept răspuns…' : L.state;
  return { name: L.kind === 'demo' ? 'Simulator DDE' : L.label || 'PatrolDDE', sub: `${fw} · ${kind}`, ic: { ble: 'bt', serial: 'usb', demo: 'demo' }[L.kind] };
}

function chrome() {
  const s = model.st.s;
  const linkOpen = ctx.link && ctx.link.state === 'open';
  const st = !ctx.link
    ? ['deconectat', '']
    : ctx.link.state !== 'open'
      ? [ctx.link.state === 'reconnecting' ? 'reconectare' : 'deschid…', 'busy']
      : {
          idle: ['interfață ok', 'on'],
          connecting: ['caut DDE…', 'busy'],
          connected: ['DDE conectat', 'on'],
          polling: ['citire live', 'on'],
          scanning: ['scanare', 'busy'],
          lost: ['DDE pierdut', 'busy'],
          error: ['DDE nu răspunde', 'err'],
        }[s] || [s, ''];
  setText($('#cta-txt'), linkOpen || (ctx.link && ctx.link.state !== 'closed') ? 'Deconectare' : 'Conectare');
  $('#cta-ic').innerHTML = icon(linkOpen ? 'x' : 'plus', 16, 2);
  setText($('#cta-state'), st[0]);
  $('#cta-dot').className = st[1];
  const hz = s === 'polling' ? model.stat.hz : 0;
  setText($('#rate-v'), fmt(hz || 0, 1));
  const ll = linkLabel();
  setText($('#dev-name'), ll.name);
  setText($('#dev-sub'), ll.sub);
  if ($('#dev-ic').dataset.ic !== ll.ic) {
    $('#dev-ic').innerHTML = icon(ll.ic, 16);
    $('#dev-ic').dataset.ic = ll.ic;
  }
  const n = model.dtcCount();
  $$('[data-badge]').forEach((b) => {
    b.textContent = n ? String(n) : '';
    b.hidden = !n;
    b.className = `badge ${n ? 'dark' : ''}`;
    b.closest('a').classList.toggle('has-badge', !!n);
  });
  $$('#tabbar .dot').forEach((d) => (d.hidden = !n));
  $('#rec-btn').innerHTML = icon('record', 18);
  $('#rec-btn').style.color = rec.active ? 'var(--bad)' : '';
  $('#rec-btn').title = rec.active ? 'Oprește înregistrarea' : 'Pornește înregistrarea';
  if (currentView) setText($('#subtitle'), typeof currentView.sub === 'function' ? currentView.sub(ctx) : currentView.sub || '');
  setText($('#veh-name'), settings.vehicle.name);
  setText($('#veh-engine'), settings.vehicle.engine);
}

let lastFull = 0;
function tick(force = false) {
  const now = performance.now();
  if (!force && !dirty && now - lastFull < 1000) return;
  if (document.hidden && !force) return;
  dirty = false;
  lastFull = now;
  chrome();
  if (current && current.update) {
    try {
      current.update();
    } catch (e) {
      console.error(e);
    }
  }
}
setInterval(() => tick(false), 120);

// ------------------------------------------------------------------ cautare rapida (Ctrl+K)
function palette() {
  closeModal();
  const items = [
    ...VIEWS.map((v) => ({ t: v.label, s: 'pagină', run: () => ctx.go(v.id) })),
    ...Object.entries(METRICS).map(([k, m]) => ({ t: m.name, s: 'parametru', run: () => ctx.go(`live?${k}`) })),
    { t: 'Conectare…', s: 'acțiune', run: () => chooseAndConnect() },
    { t: 'Mod demo', s: 'acțiune', run: () => connect('demo') },
    { t: 'Citește erorile', s: 'acțiune', run: () => (ctx.go('erori'), send('DTC').catch((e) => toast(e.message, 'bad'))) },
    { t: 'Pornește citirea live', s: 'acțiune', run: () => startPoll().catch((e) => toast(e.message, 'bad')) },
  ];
  const scrim = h('<div class="scrim"></div>');
  const box = h(`<div class="palette" role="dialog" aria-label="Căutare"><input placeholder="Caută parametri, pagini, acțiuni…" aria-label="Caută"><ul></ul></div>`);
  document.body.append(scrim, box);
  const input = $('input', box);
  const ul = $('ul', box);
  let sel = 0;
  let list = items;
  const close = () => {
    scrim.remove();
    box.remove();
  };
  const render = () => {
    const q = input.value.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
    list = items.filter((i) => !q || i.t.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').includes(q)).slice(0, 12);
    sel = Math.min(sel, list.length - 1);
    ul.innerHTML = list.map((i, k) => `<li class="${k === sel ? 'sel' : ''}" data-k="${k}"><span>${esc(i.t)}</span><small>${i.s}</small></li>`).join('');
  };
  input.addEventListener('input', () => ((sel = 0), render()));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') sel = Math.min(list.length - 1, sel + 1);
    else if (e.key === 'ArrowUp') sel = Math.max(0, sel - 1);
    else if (e.key === 'Enter' && list[sel]) {
      close();
      list[sel].run();
      return;
    } else if (e.key === 'Escape') return close();
    else return;
    e.preventDefault();
    render();
  });
  ul.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    close();
    list[+li.dataset.k].run();
  });
  scrim.addEventListener('click', close);
  render();
  input.focus();
}

// ------------------------------------------------------------------ offline, actualizari, instalare
let swWaiting = null;
function applyUpdate() {
  // versiunea noua se activeaza doar cand nu suntem legati la masina si nu inregistram
  if (swWaiting && !ctx.link && !rec.active && !document.querySelector('.modal')) {
    swWaiting.postMessage('skip');
    swWaiting = null;
  }
}
ctx.applyUpdate = applyUpdate;

function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:' || /[?&]nosw/.test(location.search)) return;
  let hasCtl = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hasCtl) {
      hasCtl = true; // prima instalare: nimic de reincarcat
      return;
    }
    if (!reloading) {
      reloading = true;
      location.reload();
    }
  });
  navigator.serviceWorker
    .register('sw.js')
    .then((reg) => {
      const watch = (w) => {
        if (!w) return;
        const check = () => {
          if (w.state !== 'installed' || !navigator.serviceWorker.controller) return;
          swWaiting = w;
          if (ctx.link) toast('Versiune nouă a aplicației descărcată — se aplică după deconectare.');
          applyUpdate();
        };
        if (w.state === 'installed') check();
        else w.addEventListener('statechange', check);
      };
      watch(reg.waiting);
      reg.addEventListener('updatefound', () => watch(reg.installing));
      setInterval(() => reg.update().catch(() => {}), 3600 * 1000);
    })
    .catch((e) => console.warn('sw', e));
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); // butonul de instalare e in Setari
  ctx.installPrompt = e;
});
window.addEventListener('appinstalled', () => (ctx.installPrompt = null));

// ------------------------------------------------------------------ pornire
function applyTheme() {
  let t = settings.theme;
  if (t === 'auto') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  $('#theme-btn').innerHTML = icon(t === 'dark' ? 'sun' : 'moon', 18);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'dark' ? '#121315' : '#e5e6e8');
  model.emit('theme', t);
}
ctx.applyTheme = applyTheme;

function init() {
  buildNav();
  $('#menu-btn').innerHTML = icon('menu', 18);
  $('#search-btn').innerHTML = icon('search', 18);
  $('#side-close').innerHTML = icon('menu', 18);
  $('#veh-chev').innerHTML = icon('chevron', 16);
  $('#rate-ic').innerHTML = icon('bolt', 16);
  $('#veh-avatar').textContent = (settings.vehicle.name || 'P')[0].toUpperCase();
  applyTheme();
  $('#cta').addEventListener('click', () => (ctx.link ? disconnect() : chooseAndConnect()));
  $('#menu-btn').addEventListener('click', () => $('#side').classList.add('open'));
  $('#side-close').addEventListener('click', () => {
    if (matchMedia('(max-width: 899px)').matches) $('#side').classList.remove('open');
  });
  $('#vehicle').addEventListener('click', () => ctx.go('setari'));
  $('#device').addEventListener('click', () => (ctx.link ? ctx.go('info') : chooseAndConnect()));
  $('#search-btn').addEventListener('click', palette);
  $('#theme-btn').addEventListener('click', () => {
    settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    ctx.save();
    applyTheme();
  });
  $('#rec-btn').addEventListener('click', async () => {
    if (rec.active) {
      const m = await rec.stop();
      toast(`Înregistrare salvată (${m.rows} rânduri) — vezi Jurnal.`);
    } else {
      if (model.st.s !== 'polling') toast('Pornește citirea live ca înregistrarea să aibă date.', 'warn');
      await rec.start(settings.recRate || 5);
      toast('Înregistrare pornită.');
    }
    chrome();
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      palette();
    }
  });
  document.addEventListener('click', (e) => {
    const side = $('#side');
    if (side.classList.contains('open') && !side.contains(e.target) && !e.target.closest('#menu-btn, #tab-more')) side.classList.remove('open');
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => settings.theme === 'auto' && applyTheme());
  window.addEventListener('hashchange', route);
  route();
  registerSW();
  if (/[?&]demo\b/.test(location.search)) connect('demo');
}

init();
