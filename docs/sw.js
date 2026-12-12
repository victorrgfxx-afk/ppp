// Service worker: aplicatia merge si fara internet (in masina, fara semnal).
// La fiecare publicare, GitHub Actions inlocuieste __BUILD__ cu commit-ul, deci browserul
// descarca versiunea noua; aplicatia o activeaza doar cand nu e conectata la masina.
const BUILD = '__BUILD__';
const CACHE = `pdde-${BUILD}`;

// Lista e verificata de tests/js/sw.test.mjs (orice fisier nou din aplicatie trebuie adaugat aici).
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'fonts/InterVariable.woff2',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'js/app.js',
  'js/car3d.js',
  'js/bmw.js',
  'js/calib.js',
  'js/charts.js',
  'js/demo-core.js',
  'js/dtc.js',
  'js/icons.js',
  'js/link.js',
  'js/metrics.js',
  'js/model.js',
  'js/pids.js',
  'js/planner.js',
  'js/recorder.js',
  'js/store.js',
  'js/ui.js',
  'js/util.js',
  'js/version.js',
  'js/views/calib.js',
  'js/views/charts.js',
  'js/views/common.js',
  'js/views/dashboard.js',
  'js/views/dtc.js',
  'js/views/firmware.js',
  'js/views/help.js',
  'js/views/index.js',
  'js/views/info.js',
  'js/views/lab.js',
  'js/views/live.js',
  'js/views/log.js',
  'js/views/settings.js',
  'wasm/patrol_dde.wasm',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('pdde-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'skip') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // ESP Web Tools (unpkg) etc.: direct la retea
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;
  const rel = url.pathname.slice(scope.pathname.length);
  if (rel.startsWith('firmware/')) return; // firmware-ul: mereu proaspat, de pe server
  if (rel.startsWith('miu/')) return; // aplicatia Piaggio MIU (/miu/) are propriul service worker

  if (req.mode === 'navigate') {
    e.respondWith(
      caches
        .open(CACHE)
        .then((c) => c.match('index.html'))
        .then((r) => r || fetch(req)),
    );
    return;
  }
  e.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(req, { ignoreSearch: true }).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok && res.type === 'basic') c.put(req, res.clone());
            return res;
          }),
      ),
    ),
  );
});
