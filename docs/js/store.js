// Setari (localStorage) si inregistrari (IndexedDB).

const KEY = 'pdde.settings.v1';
const CAL_KEY = 'pdde.cal.v1';

export const DEFAULTS = {
  theme: 'light',
  cyl: 6,
  boostRel: false,
  userIds: [],
  adc: { role: 'none', a: null, b: null, pts: null },
  lastLink: null,
  autoPoll: true,
  autoDtc: true,
  wake: true,
  charts: ['rpm', 'boost', 'air', 'rail', 'pedal'],
  vehicle: { name: 'Nissan Patrol', engine: 'M57 · DDE5 EDC16C31' },
  expert: false,
  csvSep: ',',
  recRate: 5,
};

function ls() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadSettings() {
  const s = ls();
  let v = {};
  try {
    v = JSON.parse((s && s.getItem(KEY)) || '{}') || {};
  } catch {
    v = {};
  }
  return { ...structuredClone(DEFAULTS), ...v, adc: { ...DEFAULTS.adc, ...(v.adc || {}) }, vehicle: { ...DEFAULTS.vehicle, ...(v.vehicle || {}) } };
}

export function saveSettings(obj) {
  const s = ls();
  if (s) s.setItem(KEY, JSON.stringify(obj));
}

export const calPersist = {
  load() {
    const s = ls();
    try {
      return JSON.parse((s && s.getItem(CAL_KEY)) || 'null');
    } catch {
      return null;
    }
  },
  save(obj) {
    const s = ls();
    if (s) s.setItem(CAL_KEY, JSON.stringify(obj));
  },
};

// ------------------------------------------------------------------ IndexedDB
const DB = 'pdde';
let dbp = null;

function db() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB indisponibil'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('sessions')) d.createObjectStore('sessions', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('chunks')) {
        const c = d.createObjectStore('chunks', { keyPath: ['sid', 'i'] });
        c.createIndex('sid', 'sid');
      }
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return dbp;
}

function tx(stores, mode, fn) {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        const t = d.transaction(stores, mode);
        let out;
        t.oncomplete = () => resolve(out);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
        out = fn(t);
      }),
  );
}

const req = (r) => new Promise((res, rej) => ((r.onsuccess = () => res(r.result)), (r.onerror = () => rej(r.error))));

export const idb = {
  putSession: (meta) => tx(['sessions'], 'readwrite', (t) => t.objectStore('sessions').put(meta)),
  putChunk: (sid, i, rows) => tx(['chunks'], 'readwrite', (t) => t.objectStore('chunks').put({ sid, i, rows })),
  async sessions() {
    const d = await db();
    const all = await req(d.transaction('sessions').objectStore('sessions').getAll());
    return all.sort((a, b) => b.start - a.start);
  },
  async rows(sid) {
    const d = await db();
    const chunks = await req(d.transaction('chunks').objectStore('chunks').index('sid').getAll(sid));
    chunks.sort((a, b) => a.i - b.i);
    return chunks.flatMap((c) => c.rows);
  },
  async remove(sid) {
    const d = await db();
    const keys = await req(d.transaction('chunks').objectStore('chunks').index('sid').getAllKeys(sid));
    await tx(['sessions', 'chunks'], 'readwrite', (t) => {
      t.objectStore('sessions').delete(sid);
      for (const k of keys) t.objectStore('chunks').delete(k);
    });
  },
};
