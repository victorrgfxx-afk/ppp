import { BMW, defFor } from '../bmw.js';
import { Spark, bucket } from '../charts.js';
import { icon } from '../icons.js';
import { GROUPS, METRICS, srcLabel } from '../metrics.js';
import { PIDS, pidHex } from '../pids.js';
import { srcChip } from '../ui.js';
import { esc, fmt } from '../util.js';
import { setVal } from './common.js';

function srcText(ctx, s) {
  if (!s) return '';
  if (s.b || s.role) {
    const id = s.b || (ctx.settings.userIds.find((u) => u.role === s.role) || {}).id;
    const c = id && ctx.calib.get(id);
    const how = s.pedal ? 'interval învățat' : c ? { auto: 'calibrat automat', manual: 'calibrare manuală', inherit: 'scala valorii actuale', derived: 'scală presupusă (familie)' }[c.src] : '';
    return `${id} ${how ? `· ${how}` : ''}`;
  }
  if (s.o !== undefined) return `PID ${pidHex(s.o)}${s.pedal ? ' · normalizat' : ''}`;
  if (s.calc) return 'din MAF și turație';
  if (s.adc || s.adcRaw) return 'intrare ADC';
  return '';
}

export default {
  id: 'live',
  label: 'Parametri live',
  tab: 'Live',
  icon: 'activity',
  section: 'diag',
  eyebrow: 'Toți parametrii',
  title: 'Fiecare valoare, cu sursa ei.',
  sub: 'BMW = bloc DDE (2C 10) calibrat; OBD = PID standard; ADC = senzor propriu pe ESP32. Atinge pictograma de grafic ca să fixezi un parametru în Grafice.',

  mount(root, ctx) {
    const { model, settings } = ctx;
    settings.pins = settings.pins || [];
    const groups = Object.entries(GROUPS)
      .map(([g, title]) => {
        const keys = Object.keys(METRICS).filter((k) => METRICS[k].group === g);
        return `<article class="card live-group s6"><div class="card-h"><span class="card-t">${title}</span></div>
        ${keys
          .map(
            (k) => `<div class="live-row" data-row="${k}">
              <div class="n">${esc(METRICS[k].name)}<small data-src="${k}"></small></div>
              <div class="v num"><span data-v="${k}">—</span><small>${esc(METRICS[k].unit)}</small></div>
              <div data-sp="${k}"></div>
              <button class="pin ${settings.pins.includes(k) ? 'on' : ''}" data-pin="${k}" aria-label="Fixează în Grafice" title="Fixează în Grafice">${icon('chart', 15)}</button>
            </div>`,
          )
          .join('')}</article>`;
      })
      .join('');
    root.innerHTML = `<div class="grid">${groups}
      <article class="card s12"><div class="card-h"><span class="card-t">Bloc BMW (2C 10) — valori brute</span><span class="card-sub" data-bsum></span></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Simbol</th><th>Denumire</th><th class="r">Brut</th><th class="r">Valoare</th><th>Calibrare</th><th>Stare</th></tr></thead><tbody data-btab></tbody></table></div>
      </article>
      <article class="card s12"><div class="card-h"><span class="card-t">PID-uri OBD (mod 01)</span><span class="card-sub" data-osum></span></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>PID</th><th>Denumire</th><th class="r">Valoare</th><th>Octeți</th><th>Stare</th></tr></thead><tbody data-otab></tbody></table></div>
      </article></div>`;

    const sparks = {};
    root.querySelectorAll('[data-sp]').forEach((e) => (sparks[e.dataset.sp] = new Spark(e)));
    root.querySelectorAll('[data-pin]').forEach((b) =>
      b.addEventListener('click', () => {
        const k = b.dataset.pin;
        const i = settings.pins.indexOf(k);
        if (i >= 0) settings.pins.splice(i, 1);
        else settings.pins.push(k);
        b.classList.toggle('on', i < 0);
        ctx.save();
        ctx.toast(i < 0 ? `${METRICS[k].name}: fixat în Grafice` : 'Scos din Grafice');
      }),
    );
    const hl = (location.hash.split('?')[1] || '').trim();
    if (hl) {
      const row = root.querySelector(`[data-row="${hl}"]`);
      if (row) {
        setTimeout(() => row.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
        row.style.background = 'var(--line-soft)';
        setTimeout(() => (row.style.background = ''), 2500);
      }
    }

    const btab = root.querySelector('[data-btab]');
    const otab = root.querySelector('[data-otab]');
    let tableT = 0;

    const stTxt = (s) => ({ live: '<span class="chip"><i class="ok"></i>live</span>', stale: '<span class="chip"><i class="warn"></i>vechi</span>', unsup: '<span class="chip"><i class="bad"></i>nesuportat</span>', none: '<span class="chip"><i></i>—</span>' })[s];

    const update = () => {
      const now = model.now();
      for (const k of Object.keys(METRICS)) {
        const m = setVal(root.querySelector(`[data-v="${k}"]`), model, k);
        const se = root.querySelector(`[data-src="${k}"]`);
        const html = m.src ? `${srcChip(srcLabel(m.src))} ${esc(srcText(ctx, m.src))}` : '<span class="muted">indisponibil</span>';
        if (se.dataset.h !== html) {
          se.innerHTML = html;
          se.dataset.h = html;
        }
        sparks[k].update(bucket(model.metrics.get(k).hist, now, 60000, 40));
      }
      if (now - tableT < 700) return;
      tableT = now;
      const ids = [...new Set([...BMW.map((d) => d.id), ...settings.userIds.map((u) => u.id)])];
      btab.innerHTML = ids
        .map((id) => {
          const e = model.bmw.get(id);
          const d = BMW.find((x) => x.id === id);
          const u = settings.userIds.find((x) => x.id === id);
          const def = defFor(id, settings.userIds);
          const c = ctx.calib.get(id, def);
          const pr = ctx.calib.progress(id, def);
          const val = e ? (d && d.pedal ? ctx.calib.pedal(id, e.raw) : null) : null;
          const v = e && c ? ctx.calib.value(id, e.raw, model.sizeOf(id, e.raw), def) : val ? val.v : null;
          const cal = c
            ? `${{ auto: 'auto', manual: 'manual', inherit: `de la ${c.from}`, derived: `presupus (${c.from})` }[c.src]}`
            : d && d.pedal
              ? ctx.calib.rng[id]
                ? 'interval'
                : '—'
              : d && d.ref
                ? `învăț ${pr.n}/${pr.need}`
                : '—';
          return `<tr><td class="mono">${id}</td><td class="mono">${esc(d ? d.sym : u ? 'utilizator' : '')}</td><td>${esc(model.bmwName(id))}</td><td class="r mono">${e ? e.raw : '—'}</td><td class="r num">${v === null || v === undefined ? '—' : `${fmt(v, def.dec || (d ? d.dec : 1))} ${esc(def.unit || '')}`}</td><td>${cal}</td><td>${stTxt(model.bmwStatus(id))}</td></tr>`;
        })
        .join('');
      const live = ids.filter((id) => model.bmwStatus(id) === 'live').length;
      root.querySelector('[data-bsum]').textContent = `${live} live · ${ids.filter((id) => model.bmwStatus(id) === 'unsup').length} nesuportate`;
      const pids = [...new Set([...Object.keys(PIDS).map(Number), ...model.obd.keys()])].sort((a, b) => a - b);
      const shown = pids.filter((p) => model.obd.has(p) || (model.ecu.obdsup && model.ecu.obdsup.has(p)));
      otab.innerHTML =
        (shown.length ? shown : pids.slice(0, 0))
          .map((p) => {
            const e = model.obd.get(p);
            const d = PIDS[p];
            return `<tr><td class="mono">${pidHex(p)}</td><td>${esc(model.pidName(p))}</td><td class="r num">${e && e.v !== null ? `${fmt(e.v, d ? d.dec : 0)} ${esc(d ? d.unit : '')}` : '—'}</td><td class="mono">${e ? e.bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ') : ''}</td><td>${stTxt(model.obdStatus(p))}</td></tr>`;
          })
          .join('') || '<tr><td colspan="5" class="muted">Lista PID-urilor suportate apare după conectare.</td></tr>';
      root.querySelector('[data-osum]').textContent = model.ecu.obdsup ? `${model.ecu.obdsup.size} PID-uri raportate de ECU` : '';
    };
    return { update };
  },
};
