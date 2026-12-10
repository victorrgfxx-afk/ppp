import { BMW, ROLES } from '../bmw.js';
import { icon } from '../icons.js';
import { download } from '../recorder.js';
import { esc, fmt } from '../util.js';

const fmtCoef = (c) => {
  if (!c) return '—';
  const a = Math.abs(c.a) < 0.01 ? c.a.toPrecision(4) : fmt(c.a, 4);
  return `${c.signed ? 's' : ''}x × ${a} ${c.b >= 0 ? '+' : '−'} ${fmt(Math.abs(c.b), 2)}`;
};

export default {
  id: 'calibrare',
  label: 'Calibrare',
  icon: 'sliders',
  section: 'tools',
  eyebrow: 'Scalare valori',
  title: 'Valori reale, nu numere brute.',
  sub: 'Scala valorilor BMW nu e publică. Aplicația o învață singură comparând cu valorile OBD citite în același timp; acceptă doar potriviri aproape perfecte (r² ≥ 0,995) și le verifică permanent.',

  mount(root, ctx) {
    const { calib, settings, model } = ctx;
    const withRef = BMW.filter((d) => d.ref || d.inherit || d.family);
    root.innerHTML = `<div class="grid">
      <article class="card s6"><div class="card-t">Motor</div>
        <div class="opt"><div><b>Număr de cilindri</b><span>Pentru masa de aer pe cursă calculată din debitmetru (M57 = 6, M47 = 4).</span></div>
          <div class="seg" data-cyl>${[6, 4].map((n) => `<button data-v="${n}" class="${settings.cyl === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        <div class="opt"><div><b>Presiune turbo relativă</b><span>Afișează turbo fără presiunea atmosferică (0 = fără suprapresiune).</span></div><span class="switch"><input type="checkbox" data-rel ${settings.boostRel ? 'checked' : ''}><i></i></span></div>
      </article>
      <article class="card s6"><div class="card-t">Pedală accelerație</div>
        <p class="card-sub" style="margin:6px 0 10px">Cu motorul <b>oprit</b> și contactul pus: apasă „Învață”, apasă pedala de 2–3 ori până la capăt, apoi „Confirmă”.</p>
        <div data-pedal></div>
        <div class="btns" style="margin-top:12px"><button class="btn" data-learn>${icon('refresh', 14)} Învață</button><button class="btn dark" data-confirm>${icon('check', 14)} Confirmă intervalul</button></div>
      </article>
      <article class="card s12"><div class="card-h"><span class="card-t">Valori BMW (2C 10)</span>
        <div class="btns"><button class="btn sm" data-exp>${icon('save', 13)} Export</button><button class="btn sm" data-imp>${icon('file', 13)} Import</button><button class="btn sm danger" data-resetall>${icon('trash', 13)} Resetează tot</button></div></div>
        <div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><thead><tr><th>ID</th><th>Valoare</th><th>Referință</th><th>Stare</th><th>Formulă</th><th></th></tr></thead><tbody data-tab></tbody></table></div>
        <p class="card-sub" style="margin-top:10px">„de la …” = aceeași scală ca valoarea actuală (ex. turbo specificat ← turbo actual). „presupus” = scala altui senzor din aceeași familie (ex. toate temperaturile) — verifică o dată cu un termometru.</p>
      </article>
      <article class="card s6"><div class="card-t">Intrare analogică ESP32 (opțional)</div>
        <p class="card-sub" style="margin:6px 0 10px">Pentru un senzor propriu (ex. temperatură ulei) legat la GPIO34 printr-un divizor — <b>nu</b> pe firul senzorului DDE. Introdu două puncte cunoscute (mV → valoare).</p>
        <div class="opt"><div><b>Rol</b><span>Ce măsoară senzorul.</span></div><select class="input" data-adcrole style="width:auto">${[
          ['none', 'neutilizat'],
          ['oil', 'temperatură ulei (°C)'],
          ['egt', 'temperatură gaze (°C)'],
        ]
          .map(([v, l]) => `<option value="${v}" ${settings.adc.role === v ? 'selected' : ''}>${l}</option>`)
          .join('')}</select></div>
        <div class="grid" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:10px">
          <label class="field"><span>mV 1</span><input class="input" data-m1 inputmode="decimal" value="${settings.adc.pts ? settings.adc.pts[0][0] : ''}"></label>
          <label class="field"><span>valoare 1</span><input class="input" data-v1 inputmode="decimal" value="${settings.adc.pts ? settings.adc.pts[0][1] : ''}"></label>
          <label class="field"><span>mV 2</span><input class="input" data-m2 inputmode="decimal" value="${settings.adc.pts ? settings.adc.pts[1][0] : ''}"></label>
          <label class="field"><span>valoare 2</span><input class="input" data-v2 inputmode="decimal" value="${settings.adc.pts ? settings.adc.pts[1][1] : ''}"></label>
        </div>
        <div class="btns" style="margin-top:12px;align-items:center"><button class="btn dark" data-adcsave>${icon('save', 14)} Salvează</button><span class="card-sub" data-adcnow></span></div>
      </article>
      <article class="card s6"><div class="card-h"><span class="card-t">ID-uri proprii</span><button class="btn sm" data-add>${icon('plus', 13)} Adaugă</button></div>
        <p class="card-sub" style="margin:6px 0 6px">ID-uri găsite cu Scannerul (Laborator) pe care vrei să le citești mereu — de exemplu temperatura uleiului, dacă DDE-ul tău o are.</p>
        <div data-user></div>
      </article>
    </div>`;
    const $ = (s) => root.querySelector(s);

    root.querySelectorAll('[data-cyl] button').forEach((b) =>
      b.addEventListener('click', () => {
        settings.cyl = +b.dataset.v;
        model.settings.cyl = settings.cyl;
        ctx.save();
        root.querySelectorAll('[data-cyl] button').forEach((x) => x.classList.toggle('on', x === b));
      }),
    );
    $('[data-rel]').addEventListener('change', (e) => {
      settings.boostRel = e.target.checked;
      ctx.save();
    });

    const pedalId = () => (model.bmwStatus('0086') === 'live' ? '0086' : 'O49');
    $('[data-learn]').addEventListener('click', () => {
      const id = pedalId();
      const raw = id === '0086' ? model.bmw.get('0086') && model.bmw.get('0086').raw : model.obd.get(0x49) && model.obd.get(0x49).v;
      if (raw === undefined || raw === null) return ctx.toast('Nu vin date de la pedală — pornește citirea live.', 'warn');
      calib.learnRange(id, raw);
      ctx.toast('Apasă pedala de câteva ori până la capăt, apoi „Confirmă”.');
    });
    $('[data-confirm]').addEventListener('click', () => {
      const ok = calib.confirmRange(pedalId());
      ctx.toast(ok ? 'Interval pedală salvat.' : 'Intervalul e prea mic — apasă pedala până la capăt.', ok ? '' : 'warn');
    });

    $('[data-exp]').addEventListener('click', () => download(`patrol-dde-calibrare-${Date.now()}.json`, JSON.stringify({ calib: calib.export(), userIds: settings.userIds, adc: settings.adc, cyl: settings.cyl }, null, 2), 'application/json'));
    $('[data-imp]').addEventListener('click', () => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'application/json,.json';
      inp.onchange = async () => {
        try {
          const o = JSON.parse(await inp.files[0].text());
          calib.import(o.calib || o);
          if (Array.isArray(o.userIds)) settings.userIds = o.userIds;
          if (o.adc) settings.adc = o.adc;
          if (o.cyl) settings.cyl = o.cyl;
          model.settings = settings;
          ctx.save();
          ctx.toast('Calibrare importată.');
          ctx.replan();
        } catch (e) {
          ctx.toast(`Fișier invalid: ${e.message}`, 'bad');
        }
      };
      inp.click();
    });
    $('[data-resetall]').addEventListener('click', async () => {
      if (await ctx.confirm('Resetezi toate calibrările?', 'Aplicația le va reînvăța automat din valorile OBD.', 'Resetează', true)) calib.resetAll();
    });

    root.addEventListener('click', async (e) => {
      const rs = e.target.closest('[data-reset]');
      const mn = e.target.closest('[data-man]');
      const del = e.target.closest('[data-udel]');
      if (rs) calib.reset(rs.dataset.reset);
      if (del) {
        settings.userIds = settings.userIds.filter((u) => u.id !== del.dataset.udel);
        ctx.save();
        ctx.replan();
      }
      if (mn) {
        const id = mn.dataset.man;
        const e2 = model.bmw.get(id);
        const v = await ctx.modal({
          title: `Calibrare manuală ${id}`,
          body: `<p>Două perechi cunoscute „valoare brută → valoare reală” (ex. de la INPA sau un instrument). Valoarea brută curentă: <b class="mono">${e2 ? e2.raw : '—'}</b>.</p>
            <div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
              <label class="field"><span>brut 1</span><input class="input" data-x1 inputmode="decimal"></label><label class="field"><span>real 1</span><input class="input" data-y1 inputmode="decimal"></label>
              <label class="field"><span>brut 2</span><input class="input" data-x2 inputmode="decimal"></label><label class="field"><span>real 2</span><input class="input" data-y2 inputmode="decimal"></label>
            </div>
            <label class="opt"><div><b>Valoare cu semn</b><span>Pentru valori care pot fi negative.</span></div><span class="switch"><input type="checkbox" data-sg><i></i></span></label>`,
          actions: [
            { label: 'Renunță', value: null },
            {
              label: 'Salvează',
              kind: 'dark',
              value: (box) => ['x1', 'y1', 'x2', 'y2'].map((k) => parseFloat(box.querySelector(`[data-${k}]`).value.replace(',', '.'))).concat(box.querySelector('[data-sg]').checked),
            },
          ],
        });
        if (!v) return;
        try {
          calib.setTwoPoint(id, v[0], v[1], v[2], v[3], v[4]);
          ctx.toast('Calibrare salvată.');
        } catch (err) {
          ctx.toast(err.message, 'bad');
        }
      }
    });

    $('[data-adcrole]').addEventListener('change', (e) => {
      settings.adc.role = e.target.value;
      ctx.save();
      ctx.replan();
    });
    $('[data-adcsave]').addEventListener('click', () => {
      const n = (k) => parseFloat($(`[data-${k}]`).value.replace(',', '.'));
      const [m1, v1, m2, v2] = ['m1', 'v1', 'm2', 'v2'].map(n);
      if (![m1, v1, m2, v2].every(Number.isFinite) || m1 === m2) return ctx.toast('Completează două puncte diferite.', 'warn');
      const a = (v2 - v1) / (m2 - m1);
      settings.adc = { ...settings.adc, a, b: v1 - a * m1, pts: [[m1, v1], [m2, v2]] };
      model.settings.adc = settings.adc;
      ctx.save();
      ctx.replan();
      ctx.toast('Calibrare ADC salvată.');
    });
    $('[data-add]').addEventListener('click', () => addUserId(ctx));

    let last = '';
    const update = () => {
      const rows = withRef
        .map((d) => {
          const c = calib.get(d.id);
          const p = calib.progress(d.id);
          const st = model.bmwStatus(d.id);
          let state;
          if (st === 'unsup') state = '<span class="chip"><i class="bad"></i>nesuportat de DDE</span>';
          else if (c) state = `<span class="chip"><i class="ok"></i>${{ auto: `automat · r² ${c.r2}`, manual: 'manual', inherit: `de la ${c.from}`, derived: `presupus (${c.from})` }[c.src]}</span>`;
          else if (d.ref) {
            const why = p.last ? { interval: 'aștept variație', distributie: 'aștept valori diverse', r2: `r² ${p.last.r2 ? p.last.r2.toFixed(4) : '—'}` }[p.last.why] : 'colectez';
            state = `<div style="min-width:150px"><div class="progress"><i style="width:${(p.pct * 100).toFixed(0)}%"></i></div><span class="card-sub">${p.n}/${p.need} puncte · interval ${fmt(p.span, 0)}/${fmt(p.minSpan, 0)} · zone ${p.bins}/6 · ${why}</span></div>`;
          } else state = '<span class="muted">așteaptă sursa</span>';
          const ref = d.ref ? `OBD ${d.ref.pids.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' + ')}` : d.inherit ? `scala ${d.inherit}` : d.family ? `familie ${d.family === 'temp' ? 'temperaturi' : 'presiuni'}` : '';
          return `<tr><td class="mono">${d.id}</td><td>${esc(d.name)}<div class="card-sub mono">${esc(d.sym)} · ${esc(d.unit)}</div></td><td>${ref}</td><td>${state}</td><td class="mono">${fmtCoef(c)}</td>
            <td class="r"><div class="btns" style="justify-content:flex-end"><button class="btn sm" data-man="${d.id}">Manual</button>${calib.cal[d.id] ? `<button class="btn sm" data-reset="${d.id}">Reset</button>` : ''}</div></td></tr>`;
        })
        .join('');
      const id = pedalId();
      const rg = calib.rng[id];
      const ped = `<dl class="kv"><dt>Sursă</dt><dd>${id === '0086' ? 'BMW 0086 (IFPWG)' : 'OBD 49 (senzor D)'}</dd><dt>Interval brut</dt><dd class="mono">${rg ? `${fmt(rg.min, id === 'O49' ? 1 : 0)} … ${fmt(rg.max, id === 'O49' ? 1 : 0)}` : '—'}</dd><dt>Stare</dt><dd>${rg ? (rg.confirmed ? 'confirmat' : rg.learning ? 'învăț…' : 'învățat automat (neconfirmat)') : 'necunoscut'}</dd></dl>`;
      const mv = model.adc ? `acum ${model.adc.mv} mV` : 'ADC: fără date (pornește citirea live)';
      const users = settings.userIds.length
        ? `<table class="tbl"><tbody>${settings.userIds
            .map((u) => `<tr><td class="mono">${esc(u.id)}</td><td>${esc(u.name || '')}<div class="card-sub">${esc((ROLES[u.role] || ROLES.none).name)}</div></td><td class="mono">${model.bmw.get(u.id) ? model.bmw.get(u.id).raw : '—'}</td><td class="r"><button class="btn sm" data-man="${esc(u.id)}">Manual</button> <button class="btn sm danger" data-udel="${esc(u.id)}">${icon('trash', 13)}</button></td></tr>`)
            .join('')}</tbody></table>`
        : '<div class="empty" style="padding:18px">Niciun ID propriu.</div>';
      const html = rows + '§' + ped + '§' + mv + '§' + users;
      if (html === last) return;
      last = html;
      const [a, b, c, d] = html.split('§');
      $('[data-tab]').innerHTML = a;
      $('[data-pedal]').innerHTML = b;
      $('[data-adcnow]').textContent = c;
      $('[data-user]').innerHTML = d;
    };
    return { update };
  },
};

export async function addUserId(ctx, id = '', name = '') {
  const v = await ctx.modal({
    title: 'Adaugă ID BMW',
    body: `<div class="grid" style="grid-template-columns:120px 1fr;gap:10px">
        <label class="field"><span>ID (hex)</span><input class="input mono" data-id maxlength="4" value="${esc(id)}" placeholder="ex. 0F2A"></label>
        <label class="field"><span>Denumire</span><input class="input" data-nm value="${esc(name)}" placeholder="ex. temperatură ulei"></label>
      </div>
      <label class="field" style="margin-top:10px"><span>Rol</span><select class="input" data-role>${Object.entries(ROLES)
        .map(([k, r]) => `<option value="${k}">${esc(r.name)}</option>`)
        .join('')}</select></label>
      <p class="card-sub" style="margin-top:10px">Rolul „temperatură ulei” preia scala celorlalte temperaturi (presupus) și apare pe Panou. Verifică valoarea cu motorul rece (≈ lichid de răcire).</p>`,
    actions: [
      { label: 'Renunță', value: null },
      {
        label: 'Adaugă',
        kind: 'dark',
        validate: (box) => /^[0-9a-f]{4}$/i.test(box.querySelector('[data-id]').value.trim()),
        value: (box) => ({ id: box.querySelector('[data-id]').value.trim().toUpperCase(), name: box.querySelector('[data-nm]').value.trim(), role: box.querySelector('[data-role]').value }),
      },
    ],
  });
  if (!v) return;
  ctx.settings.userIds = ctx.settings.userIds.filter((u) => u.id !== v.id).concat(v);
  ctx.model.settings.userIds = ctx.settings.userIds;
  ctx.save();
  ctx.replan();
  ctx.toast(`ID ${v.id} adăugat la citire.`);
}
