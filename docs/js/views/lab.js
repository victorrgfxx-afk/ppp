import { icon } from '../icons.js';
import { nrcText } from '../dtc.js';
import { esc, hexToBytes, timeStr } from '../util.js';
import { addUserId } from './calib.js';

export default {
  id: 'laborator',
  label: 'Laborator',
  icon: 'flask',
  section: 'tools',
  eyebrow: 'Unelte avansate',
  title: 'Sub capotă, la nivel de octet.',
  sub: 'Comenzi brute KWP2000, scanner de ID-uri pentru blocul BMW, setări de protocol K-line și traficul complet cu interfața.',

  mount(root, ctx) {
    const { model, settings } = ctx;
    const cfg = model.cfg || { kf: -1, p4: 0, p3: 0, echo: 1, can: 0, aux: 1, adc: 0, profiles: [] };
    root.innerHTML = `<div class="grid">
      <article class="card s6"><div class="card-t">Comandă brută (RAW)</div>
        <p class="card-sub" style="margin:6px 0 10px">Octeții serviciului, fără antet/checksum (îi pune interfața). Implicit sunt permise doar serviciile de citire și ștergere erori; scrierea/rutinele cer modul expert.</p>
        <div style="display:flex;gap:8px"><input class="input mono" data-raw placeholder="ex. 1A 80" value="1A 80"><button class="btn dark" data-send>Trimite</button></div>
        <div class="opt"><div><b>Pe legătura OBD</b><span>Trimite pe sesiunea OBD (utilă când OBD e o sesiune separată).</span></div><span class="switch"><input type="checkbox" data-viaobd><i></i></span></div>
        <div class="opt"><div><b>Mod expert (RAW!)</b><span>Permite orice serviciu — poți modifica DDE-ul. Doar dacă știi exact ce faci.</span></div><span class="switch"><input type="checkbox" data-expert ${settings.expert ? 'checked' : ''}><i></i></span></div>
        <div data-rawout style="margin-top:6px"></div>
      </article>
      <article class="card s6"><div class="card-t">Scanner ID-uri BMW (2C 10)</div>
        <p class="card-sub" style="margin:6px 0 10px">Întreabă DDE-ul, ID cu ID, ce valori are (doar citire). Util pentru a găsi de ex. temperatura uleiului: compară valorile cu motorul rece și apoi cald. ~0,1–0,6 s / ID.</p>
        <div style="display:flex;gap:8px;align-items:end;flex-wrap:wrap">
          <label class="field"><span>De la</span><input class="input mono" data-from value="0000" maxlength="4" style="width:90px"></label>
          <label class="field"><span>Până la</span><input class="input mono" data-to value="00FF" maxlength="4" style="width:90px"></label>
          <button class="btn dark" data-scan>${icon('scan', 15)} Scanează</button>
        </div>
        <div class="progress" style="margin-top:14px"><i data-sprog></i></div>
        <div class="card-sub" data-sst style="margin-top:6px"></div>
        <div data-sres style="margin-top:8px;max-height:320px;overflow:auto"></div>
      </article>
      <article class="card s6"><div class="card-t">Protocol</div>
        <p class="card-sub" style="margin:6px 0 4px">Implicit totul e automat. Schimbă doar dacă detecția nu merge.</p>
        <div class="opt"><div><b>Profil K-line</b><span>Forțează un protocol (altfel le încearcă pe toate).</span></div><select class="input" data-kf style="width:auto;max-width:230px"><option value="-1">automat</option>${(cfg.profiles || []).map((p, i) => `<option value="${i}" ${cfg.kf === i ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div>
        <div class="opt"><div><b>P4 (ms între octeți)</b><span>0 = cadru continuu. Mărește (2–5) dacă ECU pierde octeți.</span></div><input class="input" data-p4 type="number" min="0" max="20" value="${cfg.p4}" style="width:90px"></div>
        <div class="opt"><div><b>P3 (ms între cereri)</b><span>0 = optimizat automat (8 / 25 / 55 ms).</span></div><input class="input" data-p3 type="number" min="0" max="250" value="${cfg.p3}" style="width:90px"></div>
        <div class="opt"><div><b>Ecou K-line</b><span>L9637D întoarce fiecare octet trimis — lasă pornit.</span></div><span class="switch"><input type="checkbox" data-echo ${cfg.echo ? 'checked' : ''}><i></i></span></div>
        <div class="opt"><div><b>Sesiune OBD separată</b><span>Dacă DDE nu răspunde la OBD pe legătura BMW.</span></div><span class="switch"><input type="checkbox" data-aux ${cfg.aux ? 'checked' : ''}><i></i></span></div>
        <div class="opt"><div><b>CAN (SN65HVD230)</b><span>Doar dacă ai transceiver CAN pe GPIO26/27.</span></div><select class="input" data-can style="width:auto"><option value="0" ${cfg.can === 0 ? 'selected' : ''}>oprit</option><option value="1" ${cfg.can === 1 ? 'selected' : ''}>dacă K-line eșuează</option><option value="2" ${cfg.can === 2 ? 'selected' : ''}>doar CAN</option></select></div>
        <div class="btns" style="margin-top:12px"><button class="btn dark" data-apply>${icon('save', 14)} Aplică</button><button class="btn" data-reconnect>${icon('refresh', 14)} Reconectează DDE</button></div>
      </article>
      <article class="card s6"><div class="card-h"><span class="card-t">Trafic</span><div class="btns"><label class="opt" style="padding:0;border:0;gap:8px"><span class="card-sub">valori live</span><span class="switch"><input type="checkbox" data-showlive><i></i></span></label><button class="btn sm" data-clr>Golește</button></div></div>
        <div class="term" data-term style="margin-top:10px"></div>
        <div style="display:flex;gap:8px;margin-top:10px"><input class="input mono" data-cmd placeholder="comandă (ex. STATUS, INFO, CFG p3=25)"><button class="btn" data-cmdsend>${icon('term', 15)}</button></div>
      </article>
    </div>`;
    const $ = (s) => root.querySelector(s);
    const doRaw = async () => {
      const hex = $('[data-raw]').value.trim();
      const expert = $('[data-expert]').checked;
      const obd = $('[data-viaobd]').checked;
      if (!/^[0-9a-f\s]+$/i.test(hex) || hex.replace(/\s/g, '').length % 2) return ctx.toast('Hex invalid.', 'warn');
      if (expert && !(await ctx.confirm('Mod expert', 'Comanda poate modifica DDE-ul (codare, rutine, resetări). Continui pe propria răspundere?', 'Trimite', true))) return;
      ctx.send(`${obd ? 'RAWO' : expert ? 'RAW!' : 'RAW'} ${hex}`).catch((e) => ctx.toast(e.message, 'bad'));
    };
    $('[data-send]').addEventListener('click', doRaw);
    $('[data-raw]').addEventListener('keydown', (e) => e.key === 'Enter' && doRaw());
    $('[data-expert]').addEventListener('change', (e) => {
      settings.expert = e.target.checked;
      ctx.save();
    });
    $('[data-scan]').addEventListener('click', () => {
      const f = $('[data-from]').value.trim();
      const t = $('[data-to]').value.trim();
      if (!/^[0-9a-f]{1,4}$/i.test(f) || !/^[0-9a-f]{1,4}$/i.test(t)) return ctx.toast('Interval invalid (hex, max 4 cifre).', 'warn');
      model.scan.found.clear();
      model.scan.from = f.toUpperCase();
      ctx.send(`SCAN ${f} ${t}`).catch((e) => ctx.toast(e.message, 'bad'));
    });
    $('[data-apply]').addEventListener('click', () => {
      const v = (s) => $(s).value;
      const c = `CFG kf=${v('[data-kf]')} p4=${+v('[data-p4]') || 0} p3=${+v('[data-p3]') || 0} echo=${$('[data-echo]').checked ? 1 : 0} aux=${$('[data-aux]').checked ? 1 : 0} can=${v('[data-can]')}`;
      ctx.send(c).then(() => ctx.toast('Setări trimise (se aplică la următoarea conectare).')).catch((e) => ctx.toast(e.message, 'bad'));
    });
    $('[data-reconnect]').addEventListener('click', () => ctx.send(ctx.link && ctx.link.kind === 'demo' ? 'CONNECT S' : 'CONNECT A').catch((e) => ctx.toast(e.message, 'bad')));
    const sendCmd = () => {
      const c = $('[data-cmd]').value.trim();
      if (!c) return;
      ctx.send(c).catch((e) => ctx.toast(e.message, 'bad'));
      $('[data-cmd]').value = '';
    };
    $('[data-cmdsend]').addEventListener('click', sendCmd);
    $('[data-cmd]').addEventListener('keydown', (e) => e.key === 'Enter' && sendCmd());
    $('[data-clr]').addEventListener('click', () => {
      ctx.term.length = 0;
      termDirty = true;
    });
    root.addEventListener('click', (e) => {
      const a = e.target.closest('[data-adduid]');
      if (a) addUserId(ctx, a.dataset.adduid);
    });

    let termDirty = true;
    const off = model.on('term', () => (termDirty = true));
    let lastRaw = -1;
    let lastScan = '';
    const update = () => {
      if (termDirty) {
        termDirty = false;
        const live = $('[data-showlive]').checked;
        const rows = ctx.term.filter((l) => live || l.dir !== 'rx' || !/^\{"t":"(b|o|adc|stat)"/.test(l.text)).slice(-220);
        const el = $('[data-term]');
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 30;
        el.innerHTML = rows
          .map((l) => {
            const cls = l.dir === 'tx' ? 'tx' : l.dir === 'dm' ? 'dm' : /"t":"err"/.test(l.text) ? 'er' : /"l":"w"/.test(l.text) ? 'wa' : '';
            return `<span class="${cls}">${timeStr(new Date(l.time))} ${l.dir === 'tx' ? '→' : '←'} ${esc(l.text)}</span>`;
          })
          .join('\n');
        if (atBottom) el.scrollTop = el.scrollHeight;
      }
      if (model.raws.length !== lastRaw) {
        lastRaw = model.raws.length;
        $('[data-rawout]').innerHTML = model.raws
          .slice(-6)
          .reverse()
          .map((r) => {
            const b = r.r ? hexToBytes(r.r) : [];
            const neg = b[0] === 0x7f ? ` — refuz: ${nrcText(b[2].toString(16).toUpperCase().padStart(2, '0'))}` : '';
            return `<div style="padding:8px 0;border-bottom:1px solid var(--line-soft)"><div class="mono">→ ${esc(r.q.replace(/(..)/g, '$1 ').trim())}</div><div class="mono" style="color:${r.e || neg ? 'var(--bad)' : 'var(--ink-1)'}">← ${esc(r.r ? r.r.replace(/(..)/g, '$1 ').trim() : r.e)}${esc(neg)}</div></div>`;
          })
          .join('');
      }
      const sc = model.scan;
      const key = `${sc.running}|${sc.at}|${sc.n}|${sc.found.size}`;
      if (key !== lastScan) {
        lastScan = key;
        const from = parseInt(sc.from || '0', 16);
        const at = sc.at ? parseInt(sc.at, 16) : from;
        const to = sc.to ? parseInt(sc.to, 16) : from + 1;
        $('[data-sprog]').style.width = `${sc.running || sc.at ? Math.min(100, ((at - from + 1) / Math.max(1, to - from + 1)) * 100) : 0}%`;
        $('[data-sst]').textContent = sc.running ? `Scanez… ${sc.at || ''} · găsite ${sc.found.size}` : sc.at ? `Gata — ${sc.found.size} ID-uri găsite.` : '';
        $('[data-scan]').disabled = sc.running || !model.connected();
        $('[data-sres]').innerHTML = sc.found.size
          ? `<table class="tbl"><thead><tr><th>ID</th><th>Octeți</th><th class="r">Valoare</th><th>Denumire</th><th></th></tr></thead><tbody>${[...sc.found]
              .map(([id, f]) => {
                const b = hexToBytes(f.d);
                const v = b.reduce((a, x) => a * 256 + x, 0);
                return `<tr><td class="mono">${id}</td><td class="mono">${esc(f.d)}</td><td class="r mono">${v}</td><td>${model.isKnownBmw(id) ? esc(model.bmwName(id)) : '<span class="muted">necunoscut</span>'}</td><td class="r">${model.isKnownBmw(id) ? '' : `<button class="btn sm" data-adduid="${id}">${icon('plus', 13)}</button>`}</td></tr>`;
              })
              .join('')}</tbody></table>`
          : '';
      }
    };
    return {
      update,
      destroy() {
        off();
      },
    };
  },
};
