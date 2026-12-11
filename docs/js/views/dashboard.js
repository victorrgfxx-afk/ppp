import { Car3D } from '../car3d.js';
import { Bars, Donut, LineChart, Ring, bucket } from '../charts.js';
import { icon } from '../icons.js';
import { srcLabel } from '../metrics.js';
import { fmt } from '../util.js';
import { linkState, mval, pct, refs, setBar, setVal } from './common.js';

const arrow = icon('arrow', 15, 1.9);

function stat(key, title, unit, dark = false, href = '#/live') {
  return `<article class="card stat s3 ${dark ? 'dark' : ''}" data-stat="${key}">
    <div class="card-h"><span class="card-t">${title}</span><a class="arrow-chip" href="${href}" aria-label="Detalii">${arrow}</a></div>
    <div class="big num"><span data-k="${key}-v">—</span><small data-k="${key}-u">${unit}</small></div>
    <div class="stat-foot"><div><span class="delta num" data-k="${key}-d">—</span> <span class="card-sub" data-k="${key}-s"></span></div><div class="bar"><i data-k="${key}-b"></i></div></div>
  </article>`;
}

const TEMPS = [
  ['coolant', 'Lichid răcire', -20, 120],
  ['oil', 'Ulei motor', -20, 140],
  ['fuelT', 'Motorină', -20, 90],
  ['iat', 'Aer admisie', -20, 90],
  ['ambient', 'Exterior', -30, 50],
];

const TILES = [
  ['speed', 'Viteză', 'gauge', 'km/h'],
  ['batt', 'Baterie', 'battery', 'V'],
  ['load', 'Sarcină', 'load', '%'],
  ['egr', 'EGR', 'egr', '%'],
  ['baro', 'Atmosferică', 'mountain', 'hPa'],
  ['railSp', 'Rail specificat', 'rail', 'bar'],
];

export default {
  id: 'panou',
  label: 'Panou',
  icon: 'grid',
  section: 'diag',
  eyebrow: 'Date live · DDE5 EDC16C31',
  title: 'Motorul tău, în timp real.',
  sub(ctx) {
    const s = linkState(ctx);
    const m = ctx.model;
    if (s === 'off') return 'Conectează interfața PatrolDDE prin Bluetooth sau USB — sau încearcă modul demo, cu firmware-ul real rulând în browser.';
    if (s === 'opening') return 'Deschid legătura cu interfața…';
    if (s === 'idle') return 'Interfața răspunde. Pune contactul și conectează DDE-ul.';
    if (s === 'connecting') return 'Caut DDE-ul pe K-line (KWP2000*, BMW-FAST, ISO 14230 / 9141). Prima detecție poate dura până la ~30 s.';
    if (s === 'error') return 'DDE nu răspunde. Verifică contactul, masa și linia K — detalii în Ajutor › Depanare.';
    if (s === 'lost') return 'Legătura cu DDE s-a pierdut — reconectez automat.';
    const nb = [...m.bmw.keys()].filter((id) => m.bmwStatus(id) === 'live').length;
    const no = [...m.obd.keys()].filter((p) => m.obdStatus(p) === 'live').length;
    if (s === 'polling') return `${m.st.link} · ${fmt(m.stat.hz || 0, 1)} citiri/s · ${nb} valori BMW + ${no} OBD`;
    return `Conectat: ${m.st.link}. Pornește citirea pentru date live.`;
  },

  mount(root, ctx) {
    const { model } = ctx;
    root.innerHTML = `<div class="grid">
      <article class="card hero s8">
        <div class="hero-stage" data-k="stage">
          <div class="hero-hint" data-k="hint" hidden>Trage ca să rotești · ține apăsat pentru turație</div>
          <div class="hero-tag"><span class="chip"><i data-k="dot"></i><span data-k="sttxt">Deconectat</span></span><span class="chip" data-k="srcchip" hidden></span></div>
        </div>
        <div class="hero-bar">
          <button class="pill" data-k="main"><span data-k="maintxt">Conectare</span><span class="go" data-k="mainic">${arrow}</span></button>
          <button class="pill dark" data-k="bpill" aria-label="Turbo actual față de specificat">
            <span class="ring-wrap" data-k="ring"><span class="num" data-k="ringtxt">—</span></span>
            <span class="pill-txt"><span class="num" data-k="bptxt">Turbo — / — bar</span><small>actual / specificat</small></span>
            <span class="go">${arrow}</span>
          </button>
        </div>
      </article>

      <article class="card pulse s4">
        <div class="card-h"><span class="eyebrow">Puls motor</span><a class="arrow-chip" href="#/grafice" aria-label="Grafice">${arrow}</a></div>
        <div class="big num" data-k="rpm">—</div>
        <div class="card-sub">rot/min · ultimele 60 s</div>
        <div data-k="line"></div>
        <div class="legend">
          <div class="legend-row"><span>Turbo actual</span><b class="num" data-k="l1">—</b><div class="bar"><i data-k="l1b"></i></div></div>
          <div class="legend-row"><span>Turbo specificat</span><b class="num" data-k="l2">—</b><div class="bar soft"><i data-k="l2b"></i></div></div>
          <div class="legend-row"><span>Sarcină motor</span><b class="num" data-k="l3">—</b><div class="bar"><i data-k="l3b"></i></div></div>
        </div>
      </article>

      ${stat('pedal', 'Pedală accelerație', '%')}
      ${stat('boost', 'Turbo actual vs specificat', 'bar', true, '#/grafice')}
      ${stat('maf', 'Debitmetru (MAF)', 'kg/h')}
      ${stat('oil', 'Temperatură ulei', '°C')}

      <article class="card bottom s4">
        <div class="card-h"><span class="card-t">Temperaturi</span><a class="arrow-chip" href="#/live" aria-label="Toate">${arrow}</a></div>
        <div class="rows">
          ${TEMPS.map(([k, n]) => `<div class="row"><span class="name">${n}</span><span class="val num"><span data-k="t-${k}">—</span> °C</span><div class="bar"><i data-k="t-${k}-b"></i></div></div>`).join('')}
        </div>
      </article>

      <article class="card bottom s4">
        <div class="card-h"><span class="card-t">Masă aer: reală vs specificată</span><a class="arrow-chip" href="#/grafice" aria-label="Grafic">${arrow}</a></div>
        <div class="donut-wrap">
          <div class="donut" data-k="donut"><div class="c"><div><b class="num" data-k="dv">—</b><span data-k="du">mg / cursă</span></div></div></div>
          <div class="keys">
            <div class="key"><i></i><span>Reală</span><b class="num" data-k="k1">—</b></div>
            <div class="key"><i style="background:var(--ink-4)"></i><span>Specificată</span><b class="num" data-k="k2">—</b></div>
            <div class="key"><i style="background:var(--bad)"></i><span>Abatere</span><b class="num" data-k="k3">—</b></div>
            <div class="key"><i style="background:transparent;border:1px solid var(--ink-4)"></i><span>Debit</span><b class="num" data-k="k4">—</b></div>
          </div>
        </div>
      </article>

      <article class="card dark bottom s4">
        <div class="card-h"><span class="card-t">Presiune rail</span><span class="muted num" data-k="railsp"></span></div>
        <div class="big num" style="font-size:34px;margin-top:10px"><span data-k="rail">—</span><small>bar</small></div>
        <div data-k="bars"></div>
      </article>

      ${TILES.map(([k, n, ic, u]) => `<article class="card tile s2"><span class="tic">${icon(ic, 16)}</span><span class="tl">${n}</span><span class="tv num"><span data-k="tile-${k}">—</span><small>${u}</small></span></article>`).join('')}
    </div>`;

    const r = refs(root);
    const car = new Car3D(r.stage);
    car.setDark(ctx.isDark());
    const offTheme = model.on('theme', (t) => car.setDark(t === 'dark'));
    if (car.ok && !localStorage.getItem('pdde.carHint')) {
      r.hint.hidden = false;
      car.onInteract = () => {
        r.hint.classList.add('off');
        localStorage.setItem('pdde.carHint', '1');
      };
    }
    const ring = new Ring(r.ring, { size: 38, stroke: 3.5 });
    const line = new LineChart(r.line, { w: 340, h: 128, labels: ['-60 s', '-45', '-30', '-15', 'acum'], dots: 6 });
    const donut = new Donut(r.donut, { size: 150, stroke: 14 });
    const bars = new Bars(r.bars, { w: 320, h: 150, n: 24, dark: true });

    r.main.addEventListener('click', async () => {
      const s = linkState(ctx);
      try {
        if (s === 'off') return ctx.connect();
        if (s === 'idle' || s === 'error') return await ctx.send(ctx.link.kind === 'demo' ? 'CONNECT S' : 'CONNECT A');
        if (s === 'polling' || s === 'lost') return await ctx.stopPoll();
        if (s === 'connected') return await ctx.startPoll();
      } catch (e) {
        ctx.toast(e.message, 'bad');
      }
    });
    r.bpill.addEventListener('click', () => ctx.go('grafice'));

    const update = () => {
      const s = linkState(ctx);
      const st = {
        off: ['Deconectat', '', 'Conectare', 'arrow'],
        opening: ['Deschid legătura…', 'busy', 'Aștept…', 'arrow'],
        idle: ['Interfață conectată', 'ok', 'Conectează DDE', 'arrow'],
        connecting: ['Caut DDE…', 'busy', 'Caut DDE…', 'refresh'],
        connected: ['DDE conectat', 'ok', 'Pornește citirea', 'play'],
        polling: ['Citire live', 'ok', 'Oprește citirea', 'stop'],
        scanning: ['Scanare ID-uri', 'busy', 'Scanare…', 'refresh'],
        lost: ['DDE pierdut — reconectez', 'warn', 'Oprește', 'stop'],
        error: ['DDE nu răspunde', 'bad', 'Reîncearcă', 'refresh'],
      }[s] || [s, '', 'Conectare', 'arrow'];
      r.dot.className = st[1];
      r.sttxt.textContent = st[0];
      r.maintxt.textContent = st[2];
      if (r.mainic.dataset.ic !== st[3]) {
        r.mainic.innerHTML = icon(st[3], 16, 2);
        r.mainic.dataset.ic = st[3];
      }
      r.main.disabled = s === 'connecting' || s === 'opening' || s === 'scanning';
      r.srcchip.hidden = !ctx.link;
      if (ctx.link) r.srcchip.textContent = model.st.demo ? 'DEMO — date simulate' : model.st.link || ctx.link.label;

      // turbo
      const ba = mval(model, 'boostAct');
      const bs = mval(model, 'boostSp');
      const baro = mval(model, 'baro');
      const rel = ctx.settings.boostRel && baro.v !== null ? baro.v / 1000 : 0;
      const bav = ba.v !== null ? ba.v - rel : null;
      const bsv = bs.v !== null ? bs.v - rel : null;
      const ratio = ba.v !== null && bs.v !== null && bs.v > 0 ? ba.v / bs.v : null;
      ring.set(ratio ?? 0);
      r.ringtxt.textContent = ratio !== null ? `${Math.round(ratio * 100)}` : '—';
      r.bptxt.textContent = `Turbo ${fmt(bav, 2)} / ${fmt(bsv, 2)} bar${rel ? ' rel.' : ''}`;
      car.setDrive({ pedal: mval(model, 'pedal').v, rpm: mval(model, 'rpm').v, speed: mval(model, 'speed').v });

      // puls
      setVal(r.rpm, model, 'rpm');
      const now = model.now();
      line.update(bucket(model.metrics.get('rpm').hist, now, 60000, 60), 0, null);
      r.l1.textContent = ba.v !== null ? `${fmt(bav, 2)} bar` : '—';
      r.l2.textContent = bs.v !== null ? `${fmt(bsv, 2)} bar` : '—';
      setBar(r.l1b, pct(ba.v, 0.9, 2.8));
      setBar(r.l2b, pct(bs.v, 0.9, 2.8));
      const ld = mval(model, 'load');
      r.l3.textContent = ld.v !== null ? `${fmt(ld.v, 0)} %` : '—';
      setBar(r.l3b, pct(ld.v, 0, 100));

      // pedala
      const pd = setVal(r['pedal-v'], model, 'pedal');
      const dp = model.delta('pedal', 5000);
      r['pedal-d'].textContent = dp === null ? '—' : `${dp >= 0 ? '↗' : '↘'} ${fmt(Math.abs(dp), 0)}%`;
      const pdSrc = pd.src;
      const confirmed = pdSrc && pdSrc.b ? ctx.calib.rng['0086'] && ctx.calib.rng['0086'].confirmed : ctx.calib.rng.O49 && ctx.calib.rng.O49.confirmed;
      const thr = mval(model, 'throttle');
      r['pedal-s'].textContent = pd.v === null ? (model.connected() ? 'interval necunoscut — apasă pedala o dată la fund' : 'în 5 s') : `${srcLabel(pdSrc)}${confirmed ? '' : ' · interval învățat automat'}${thr.v !== null ? ` · clapetă ${fmt(thr.v, 0)}%` : ''}`;
      setBar(r['pedal-b'], pct(pd.v, 0, 100));

      // turbo (card intunecat)
      r['boost-v'].textContent = bav === null ? '—' : fmt(bav, 2);
      r['boost-v'].classList.toggle('stale', ba.stale && ba.v !== null);
      r['boost-u'].textContent = bsv === null ? `bar${rel ? ' rel.' : ''}` : `/ ${fmt(bsv, 2)} bar${rel ? ' rel.' : ''}`;
      const dev = ratio === null ? null : (ratio - 1) * 100;
      const loaded = bs.v !== null && baro.v !== null ? bs.v - baro.v / 1000 > 0.25 : bs.v !== null && bs.v > 1.3;
      const sev = dev === null || !loaded ? '' : Math.abs(dev) < 6 ? 'ok' : Math.abs(dev) < 12 ? 'warn' : 'bad';
      r['boost-d'].className = `delta num ${sev}`;
      r['boost-d'].textContent = dev === null ? '—' : `${dev >= 0 ? '↗ +' : '↘ −'}${fmt(Math.abs(dev), 1)}%`;
      r['boost-s'].textContent =
        ba.v === null ? 'aștept date' : bs.v === null ? `specificat indisponibil · ${srcLabel(ba.src)}` : `abatere ${fmt((ba.v - bs.v) * 1000, 0)} mbar`;
      setBar(r['boost-b'], ratio === null ? pct(ba.v, 0.9, 2.8) : Math.min(100, ratio * 100));

      // debitmetru
      const maf = setVal(r['maf-v'], model, 'maf');
      const dm = model.delta('maf', 5000);
      r['maf-d'].textContent = dm === null ? '—' : `${dm >= 0 ? '↗' : '↘'} ${fmt(Math.abs(dm), 0)}`;
      const aa = mval(model, 'airAct');
      const as = mval(model, 'airSp');
      r['maf-s'].textContent = aa.v !== null ? `aer ${aa.txt}${as.v !== null ? ` / ${as.txt}` : ''} mg/cursă` : maf.v !== null ? srcLabel(maf.src) : '';
      setBar(r['maf-b'], pct(maf.v, 0, 900));

      // ulei
      const oil = setVal(r['oil-v'], model, 'oil');
      const dOil = model.delta('oil', 30000);
      r['oil-d'].textContent = dOil === null ? '—' : `${dOil >= 0 ? '↗' : '↘'} ${fmt(Math.abs(dOil), 0)}° / 30 s`;
      const cool = mval(model, 'coolant');
      r['oil-s'].textContent =
        oil.v === null ? (model.connected() ? 'nu vine prin OBD — vezi Calibrare' : '') : cool.v !== null ? `lichid răcire ${cool.txt} °C` : srcLabel(oil.src);
      setBar(r['oil-b'], pct(oil.v, -20, 140));

      // temperaturi
      for (const [k, , lo, hi] of TEMPS) {
        const m = setVal(r[`t-${k}`], model, k);
        setBar(r[`t-${k}-b`], pct(m.v, lo, hi));
      }

      // aer real vs specificat
      if (aa.v !== null && as.v !== null && as.v > 0) {
        const f = aa.v / as.v;
        donut.set(f <= 1 ? [f, 1 - f, 0] : [1 / f, 0, 1 - 1 / f]);
        r.dv.textContent = aa.txt;
        r.du.textContent = 'mg / cursă';
        r.k3.textContent = `${f >= 1 ? '+' : '−'}${fmt(Math.abs(f - 1) * 100, 1)}%`;
      } else if (maf.v !== null) {
        donut.set([Math.min(1, maf.v / 900), 0, 0]);
        r.dv.textContent = maf.txt;
        r.du.textContent = 'kg/h';
        r.k3.textContent = '—';
      } else {
        donut.set([0, 0, 0]);
        r.dv.textContent = '—';
        r.k3.textContent = '—';
      }
      r.k1.textContent = aa.v !== null ? `${aa.txt} mg` : '—';
      r.k2.textContent = as.v !== null ? `${as.txt} mg` : '—';
      r.k4.textContent = maf.v !== null ? `${maf.txt} kg/h` : '—';

      // rail
      setVal(r.rail, model, 'railAct');
      const rs = mval(model, 'railSp');
      r.railsp.textContent = rs.v !== null ? `specificat ${rs.txt} bar` : '';
      bars.update(bucket(model.metrics.get('railAct').hist, now, 48000, 24), bucket(model.metrics.get('railSp').hist, now, 48000, 24), 400, '-48 s');

      for (const [k] of TILES) setVal(r[`tile-${k}`], model, k);
    };

    return {
      update,
      destroy() {
        car.destroy();
        offTheme();
      },
    };
  },
};
