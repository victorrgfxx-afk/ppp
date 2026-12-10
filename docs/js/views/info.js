import { icon } from '../icons.js';
import { PIDS, pidHex } from '../pids.js';
import { asciiOf, esc, hexToBytes } from '../util.js';

function bcd(bytes) {
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default {
  id: 'info',
  label: 'Info ECU',
  icon: 'chip',
  section: 'diag',
  eyebrow: 'Identificare',
  title: 'Cine e calculatorul tău.',
  sub: 'Identificarea DDE (serviciul BMW 1A 80), protocolul găsit, PID-urile OBD suportate și VIN-ul (dacă ECU îl raportează).',

  mount(root, ctx) {
    const { model } = ctx;
    root.innerHTML = `<div class="grid">
      <article class="card s6"><div class="card-h"><span class="card-t">Legătură</span><button class="btn sm dark" data-read>${icon('refresh', 14)} Citește</button></div><dl class="kv" data-link style="margin-top:14px"></dl></article>
      <article class="card s6"><div class="card-h"><span class="card-t">Identificare DDE (1A 80)</span></div><div data-ident style="margin-top:14px"></div></article>
      <article class="card s12"><div class="card-h"><span class="card-t">PID-uri OBD suportate</span><span class="card-sub" data-pc></span></div><div data-pids style="margin-top:12px"></div></article>
    </div>`;
    const $ = (s) => root.querySelector(s);
    $('[data-read]').addEventListener('click', () => ctx.send('INFO').catch((e) => ctx.toast(e.message, 'bad')));
    if (model.connected() && !model.ecu.ident) ctx.send('INFO').catch(() => {});

    let last = '';
    const update = () => {
      const m = model;
      const L = ctx.link;
      const prof = m.cfg && m.st.kp >= 0 ? m.cfg.profiles[m.st.kp] : null;
      const kv = [
        ['Interfață', L ? `${{ ble: 'Bluetooth', serial: 'USB', demo: 'Demo (WebAssembly)' }[L.kind]} — ${esc(L.label || '')}` : 'neconectată'],
        ['Firmware', m.dev ? `${esc(m.dev.dev)} ${esc(m.dev.fw)} (protocol ${m.dev.proto})` : '—'],
        ['Stare', esc(m.st.s)],
        ['Legătură DDE', esc(m.st.link || '—')],
        ['Profil K-line', prof ? esc(prof) : m.st.kp >= 0 ? `#${m.st.kp}` : '—'],
        ['P3 (pauză între cereri)', m.st.p3 ? `${m.st.p3} ms` : '—'],
        ['Octeți cheie (KB1 KB2)', m.ecu.kb ? `<span class="mono">${esc(m.ecu.kb)}</span>` : '—'],
        ['OBD', { main: 'pe aceeași legătură', aux: 'sesiune separată ISO 14230-4 / 9141-2', none: 'indisponibil' }[m.st.obd] || '—'],
        ['Valori BMW (2C 10)', m.st.bmw ? 'disponibile' : 'nu (legătură doar OBD)'],
        ['VIN', m.ecu.vin ? `<span class="mono">${esc(m.ecu.vin)}</span>` : '—'],
        ['Citiri / erori', `${m.stat.rq || 0} / ${m.stat.err || 0}`],
      ];
      let id = '<div class="empty"><b>Necitit</b>Conectează-te și apasă „Citește”.</div>';
      if (m.ecu.identErr) id = `<div class="note bad">${icon('alert', 16)}<div>Identificarea nu a răspuns (${esc(m.ecu.identErr)}).</div></div>`;
      else if (m.ecu.ident) {
        const b = hexToBytes(m.ecu.ident);
        const d = b.slice(2);
        const part = bcd(d.slice(0, 6)).replace(/^0+/, '');
        id = `<dl class="kv">
            <dt>Răspuns</dt><dd class="mono" style="word-break:break-all">${esc(m.ecu.ident)}</dd>
            <dt>ASCII</dt><dd class="mono">${esc(asciiOf(d))}</dd>
            <dt>Nr. piesă (BCD, presupus)</dt><dd class="mono">${esc(part || '—')}</dd>
          </dl>
          <p class="card-sub" style="margin-top:12px">Structura exactă a câmpurilor de identificare BMW nu e publică; răspunsul e afișat complet, ca să-l poți compara cu eticheta calculatorului sau cu INPA.</p>`;
      }
      const sup = m.ecu.obdsup;
      const pids = sup ? [...sup].filter((p) => p % 32 !== 0).sort((a, b) => a - b) : [];
      const html = `${kv.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}|${id}|${pids
        .map((p) => `<span class="chip" style="margin:0 6px 6px 0" title="${esc(PIDS[p] ? PIDS[p].name : '')}"><b class="mono">${pidHex(p)}</b>&nbsp;${esc(PIDS[p] ? PIDS[p].name : 'nedecodat de aplicație')}</span>`)
        .join('')}`;
      if (html === last) return;
      last = html;
      const [a, bb, c] = html.split('|');
      $('[data-link]').innerHTML = a;
      $('[data-ident]').innerHTML = bb;
      $('[data-pids]').innerHTML = c || '<div class="empty"><b>Necunoscut</b>Lista apare după conectare.</div>';
      $('[data-pc]').textContent = sup ? `${pids.length} PID-uri` : '';
    };
    return { update };
  },
};
