import { icon } from '../icons.js';
import { DEFAULTS, idb } from '../store.js';
import { esc } from '../util.js';
import { APP_VERSION } from '../version.js';

// Adresa depozitului, dedusa din adresa GitHub Pages (utilizator.github.io/depozit/).
function repoUrl() {
  const m = location.hostname.match(/^([\w-]+)\.github\.io$/i);
  if (!m) return null;
  const seg = location.pathname.split('/').filter(Boolean)[0];
  return `https://github.com/${m[1]}/${seg || `${m[1]}.github.io`}`;
}

const mb = (b) => `${(b / 1048576).toLocaleString('ro-RO', { maximumFractionDigits: 1 })} MB`;

export default {
  id: 'setari',
  label: 'Setări',
  icon: 'gear',
  section: 'tools',
  eyebrow: 'Preferințe',
  title: 'Aplicația, pe gustul tău.',
  sub: 'Aspect, vehicul, comportament la conectare și datele salvate în acest browser.',

  mount(root, ctx) {
    const { settings, calib } = ctx;
    const repo = repoUrl();
    root.innerHTML = `<div class="grid">
      <article class="card s6"><div class="card-t">Aspect</div>
        <div class="opt"><div><b>Temă</b><span>Automat urmează setarea telefonului / calculatorului.</span></div>
          <div class="seg" data-theme>${[
            ['light', 'Luminoasă'],
            ['dark', 'Întunecată'],
            ['auto', 'Automat'],
          ]
            .map(([v, l]) => `<button data-v="${v}" class="${settings.theme === v ? 'on' : ''}">${l}</button>`)
            .join('')}</div></div>
        <div class="opt"><div><b>Mod expert</b><span>Arată comenzile care pot scrie în DDE (RAW!) în Laborator.</span></div><span class="switch"><input type="checkbox" data-expert ${settings.expert ? 'checked' : ''}><i></i></span></div>
      </article>
      <article class="card s6"><div class="card-t">Vehicul</div>
        <div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px">
          <label class="field"><span>Nume</span><input class="input" data-vname maxlength="40" value="${esc(settings.vehicle.name)}"></label>
          <label class="field"><span>Motor / calculator</span><input class="input" data-vengine maxlength="60" value="${esc(settings.vehicle.engine)}"></label>
        </div>
        <p class="card-sub" style="margin-top:10px">Apare în bara laterală și în fișierele CSV exportate.</p>
      </article>
      <article class="card s6"><div class="card-t">Conectare</div>
        <div class="opt"><div><b>Citire live automată</b><span>Pornește citirea parametrilor imediat ce DDE răspunde.</span></div><span class="switch"><input type="checkbox" data-autopoll ${settings.autoPoll ? 'checked' : ''}><i></i></span></div>
        <div class="opt"><div><b>Citește erorile la conectare</b><span>O singură dată, ca să vezi imediat dacă DDE are coduri memorate.</span></div><span class="switch"><input type="checkbox" data-autodtc ${settings.autoDtc !== false ? 'checked' : ''}><i></i></span></div>
        <div class="opt"><div><b>Ecran mereu aprins</b><span>Cât timp citirea live rulează (dacă browserul permite).</span></div><span class="switch"><input type="checkbox" data-wake ${settings.wake ? 'checked' : ''}><i></i></span></div>
        <div class="opt"><div><b>Mod demo</b><span>Firmware-ul real, rulat în browser cu un simulator DDE. Bun de încercat fără mașină.</span></div><button class="btn sm" data-demo>${icon('demo', 14)} Pornește</button></div>
      </article>
      <article class="card s6"><div class="card-t">Date salvate în acest browser</div>
        <dl class="kv" data-store style="margin-top:14px"></dl>
        <div class="btns" style="margin-top:14px">
          <button class="btn sm" data-persist>${icon('save', 13)} Protejează datele</button>
          <button class="btn sm" data-export>${icon('save', 13)} Exportă setările</button>
          <button class="btn sm" data-import>${icon('file', 13)} Importă</button>
          <button class="btn sm danger" data-wipe>${icon('trash', 13)} Șterge tot</button>
        </div>
        <p class="card-sub" style="margin-top:10px">Exportul conține setările și calibrările BMW învățate (fără înregistrări — pe acelea le exporți din Jurnal, în CSV).</p>
      </article>
      <article class="card s6"><div class="card-t">Instalare ca aplicație</div>
        <div data-install style="margin-top:10px"></div>
      </article>
      <article class="card s6"><div class="card-t">Despre</div>
        <dl class="kv" style="margin-top:14px">
          <dt>Aplicație</dt><dd>Patrol DDE ${esc(APP_VERSION)}</dd>
          <dt>Firmware interfață</dt><dd data-fw>—</dd>
          <dt>Compatibil</dt><dd>Chrome / Edge pe Android, Windows, macOS, Linux, ChromeOS (Bluetooth și USB). iPhone: Bluetooth doar prin browserul Bluefy.</dd>
          <dt>Font</dt><dd>Inter (SIL Open Font License 1.1)</dd>
          ${repo ? `<dt>Cod sursă</dt><dd><a href="${esc(repo)}" target="_blank" rel="noopener">${esc(repo.replace('https://', ''))}</a></dd>` : ''}
        </dl>
        <p class="card-sub" style="margin-top:12px">Folosire pe propria răspundere. Nu e afiliată cu BMW, Bosch sau Nissan.</p>
      </article>
    </div>`;
    const $ = (s) => root.querySelector(s);

    root.querySelectorAll('[data-theme] button').forEach((b) =>
      b.addEventListener('click', () => {
        settings.theme = b.dataset.v;
        ctx.save();
        ctx.applyTheme();
        root.querySelectorAll('[data-theme] button').forEach((x) => x.classList.toggle('on', x === b));
      }),
    );
    $('[data-expert]').addEventListener('change', (e) => {
      settings.expert = e.target.checked;
      ctx.save();
    });
    const saveVehicle = () => {
      settings.vehicle.name = $('[data-vname]').value.trim() || DEFAULTS.vehicle.name;
      settings.vehicle.engine = $('[data-vengine]').value.trim() || DEFAULTS.vehicle.engine;
      ctx.save();
      const av = document.getElementById('veh-avatar');
      if (av) av.textContent = settings.vehicle.name[0].toUpperCase();
    };
    $('[data-vname]').addEventListener('change', saveVehicle);
    $('[data-vengine]').addEventListener('change', saveVehicle);
    $('[data-autopoll]').addEventListener('change', (e) => {
      settings.autoPoll = e.target.checked;
      ctx.save();
    });
    $('[data-autodtc]').addEventListener('change', (e) => {
      settings.autoDtc = e.target.checked;
      ctx.save();
    });
    $('[data-wake]').addEventListener('change', (e) => {
      settings.wake = e.target.checked;
      ctx.save();
    });
    $('[data-demo]').addEventListener('click', () => {
      ctx.connectKind('demo');
      ctx.go('panou');
    });

    // ---------------------------------------------------------- stocare
    const storeInfo = async () => {
      const el = $('[data-store]');
      if (!el) return;
      const rows = [];
      try {
        const ss = await idb.sessions();
        rows.push(['Înregistrări', `${ss.length} sesiuni, ${ss.reduce((a, s) => a + (s.rows || 0), 0).toLocaleString('ro-RO')} rânduri`]);
      } catch {
        rows.push(['Înregistrări', 'indisponibile (IndexedDB blocat)']);
      }
      const cal = calib.export();
      rows.push(['Calibrări BMW', `${Object.keys(cal.cal || {}).length} învățate`]);
      if (navigator.storage && navigator.storage.estimate) {
        try {
          const e = await navigator.storage.estimate();
          rows.push(['Spațiu folosit', `${mb(e.usage || 0)} din ${mb(e.quota || 0)}`]);
        } catch {
          /* */
        }
      }
      let persisted = null;
      if (navigator.storage && navigator.storage.persisted) {
        try {
          persisted = await navigator.storage.persisted();
        } catch {
          persisted = null;
        }
      }
      rows.push(['Protejate', persisted === null ? 'necunoscut' : persisted ? 'da — browserul nu le șterge singur' : 'nu — browserul le poate șterge dacă rămâne fără spațiu']);
      const pb = $('[data-persist]');
      if (pb) pb.hidden = persisted !== false;
      el.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    };
    storeInfo();
    $('[data-persist]').addEventListener('click', async () => {
      const ok = navigator.storage && navigator.storage.persist ? await navigator.storage.persist().catch(() => false) : false;
      ctx.toast(ok ? 'Datele sunt protejate.' : 'Browserul a refuzat (instalează aplicația sau folosește-o mai des, apoi reîncearcă).', ok ? '' : 'warn', 6000);
      storeInfo();
    });
    $('[data-export]').addEventListener('click', () => {
      const data = { app: 'patrol-dde', v: 1, at: new Date().toISOString(), settings, calib: calib.export() };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `patrol-dde-setari-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
    });
    $('[data-import]').addEventListener('click', () => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'application/json,.json';
      inp.addEventListener('change', async () => {
        const f = inp.files && inp.files[0];
        if (!f) return;
        try {
          const d = JSON.parse(await f.text());
          if (!d || d.app !== 'patrol-dde' || typeof d.settings !== 'object') throw new Error('nu e un fișier Patrol DDE');
          const s = d.settings;
          for (const k of Object.keys(DEFAULTS)) if (k in s) settings[k] = s[k];
          settings.vehicle = { ...DEFAULTS.vehicle, ...(s.vehicle || {}) };
          settings.adc = { ...DEFAULTS.adc, ...(s.adc || {}) };
          if (!Array.isArray(settings.userIds)) settings.userIds = [];
          ctx.save();
          if (d.calib) calib.import(d.calib);
          ctx.applyTheme();
          ctx.toast('Setări importate.');
          ctx.go('setari');
          ctx.replan();
        } catch (e) {
          ctx.toast(`Import eșuat: ${e.message}`, 'bad');
        }
      });
      inp.click();
    });
    $('[data-wipe]').addEventListener('click', async () => {
      const ok = await ctx.confirm('Șterg toate datele?', 'Se șterg setările, calibrările BMW învățate și toate înregistrările din acest browser. Nu se poate anula.', 'Șterge tot', true);
      if (!ok) return;
      try {
        if (ctx.rec.active) await ctx.rec.stop();
        for (const s of await idb.sessions()) await idb.remove(s.id);
      } catch {
        /* */
      }
      calib.resetAll();
      try {
        Object.keys(localStorage)
          .filter((k) => k.startsWith('pdde.'))
          .forEach((k) => localStorage.removeItem(k));
      } catch {
        /* */
      }
      location.reload();
    });

    // ---------------------------------------------------------- instalare (PWA)
    const installBox = () => {
      const el = $('[data-install]');
      if (!el) return;
      const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
      const sw = 'serviceWorker' in navigator && navigator.serviceWorker.controller;
      let html;
      if (standalone) html = `<div class="note">${icon('check', 16)}<div>Rulează ca aplicație instalată.</div></div>`;
      else if (ctx.installPrompt) html = `<p class="card-sub">Se deschide ca o aplicație separată, cu iconiță, și merge și fără internet.</p><div class="btns" style="margin-top:12px"><button class="btn dark" data-inst>${icon('plus', 14)} Instalează aplicația</button></div>`;
      else
        html = `<p class="card-sub">Chrome / Edge: meniul <b>⋮</b> → <b>Instalează aplicația</b> (pe Android: <b>Adaugă pe ecranul de pornire</b>). Aplicația merge apoi și fără internet.</p>`;
      const off = sw ? 'pregătită' : location.protocol === 'file:' ? 'indisponibilă (deschis ca fișier)' : /[?&]nosw/.test(location.search) ? 'dezactivată (?nosw)' : 'se pregătește… (reîncarcă o dată)';
      html += `<p class="card-sub" style="margin-top:12px">Funcționare offline: <b>${off}</b></p>`;
      el.innerHTML = html;
      const b = el.querySelector('[data-inst]');
      if (b)
        b.addEventListener('click', async () => {
          const p = ctx.installPrompt;
          ctx.installPrompt = null;
          try {
            await p.prompt();
            await p.userChoice;
          } catch {
            /* */
          }
          installBox();
        });
    };
    installBox();

    let lastFw = null;
    return {
      update() {
        const d = ctx.model.dev;
        const fw = d ? `${d.dev || 'PatrolDDE'} ${d.fw}${d.demo ? ' (demo)' : ''}` : ctx.link ? 'aștept răspuns…' : 'neconectată';
        if (fw !== lastFw) {
          lastFw = fw;
          const el = $('[data-fw]');
          if (el) el.textContent = fw;
        }
      },
    };
  },
};
