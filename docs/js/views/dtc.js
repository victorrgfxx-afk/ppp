import { bmwStatus, nrcText, obdCode, obdText, searchUrl } from '../dtc.js';
import { icon } from '../icons.js';
import { asciiOf, esc, hexToBytes, timeStr } from '../util.js';

function errLine(rec) {
  if (!rec) return '';
  if (rec.nrc) return `ECU a refuzat cererea: ${nrcText(rec.nrc)}.`;
  if (rec.err) return `Fără răspuns (${rec.err}).`;
  return '';
}

export default {
  id: 'erori',
  label: 'Erori',
  icon: 'alert',
  badge: true,
  section: 'diag',
  eyebrow: 'Coduri de eroare',
  title: 'Citește și șterge erorile.',
  sub: 'Memoria de erori BMW a DDE (cu stare și freeze frame) și codurile OBD standard: memorate (mod 03) și în așteptare (mod 07).',

  mount(root, ctx) {
    const { model } = ctx;
    root.innerHTML = `<div class="grid">
      <article class="card s12">
        <div class="card-h" style="flex-wrap:wrap">
          <div><div class="card-t">Memoria de erori</div><div class="card-sub" data-when>Necitită încă.</div></div>
          <div class="btns">
            <button class="btn dark" data-read>${icon('refresh', 15)} Citește erorile</button>
            <button class="btn danger" data-clear>${icon('trash', 15)} Șterge erorile</button>
          </div>
        </div>
        <div class="note" style="margin-top:14px">${icon('help', 16)}<div>Șterge erorile cu <b>motorul oprit și contactul pus</b>. Dacă defectul există încă, codul revine (imediat sau după un ciclu de mers). Ștergerea resetează și valorile de adaptare a emisiilor (monitorii OBD).</div></div>
      </article>
      <article class="card s6"><div class="card-h"><span class="card-t">BMW DDE</span><span class="badge" data-nb>0</span></div><div data-bmw class="empty"><b>Nicio citire</b>Apasă „Citește erorile”.</div></article>
      <article class="card s6"><div class="card-h"><span class="card-t">OBD standard</span><span class="badge" data-no>0</span></div><div data-obd class="empty"><b>Nicio citire</b>Apasă „Citește erorile”.</div></article>
    </div>`;
    const $ = (s) => root.querySelector(s);
    let reading = false;
    let readT = null;
    let seen = 0;

    const read = async () => {
      try {
        reading = true;
        seen = model.dtc.at;
        clearTimeout(readT);
        readT = setTimeout(() => (reading = false), 12000);
        await ctx.send('DTC');
      } catch (e) {
        reading = false;
        ctx.toast(e.message, 'bad');
      }
      update();
    };
    $('[data-read]').addEventListener('click', read);
    $('[data-clear]').addEventListener('click', async () => {
      const v = await ctx.modal({
        title: 'Ștergere erori',
        body: `<p>Motorul trebuie să fie <b>oprit</b>, contactul <b>pus</b>. Ce ștergem?</p>
          <div class="seg" data-which><button data-v="A" class="on">BMW + OBD</button><button data-v="B">Doar BMW</button><button data-v="O">Doar OBD</button></div>`,
        actions: [
          { label: 'Renunță', value: null },
          { label: 'Șterge', kind: 'danger dark', value: (box) => box.querySelector('[data-which] .on').dataset.v },
        ],
        onMount: (box) =>
          box.querySelectorAll('[data-which] button').forEach((b) =>
            b.addEventListener('click', () => box.querySelectorAll('[data-which] button').forEach((x) => x.classList.toggle('on', x === b))),
          ),
      });
      if (!v) return;
      try {
        await ctx.send(`CLEAR ${v}`);
        setTimeout(read, 1800);
      } catch (e) {
        ctx.toast(e.message, 'bad');
      }
    });

    root.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-ff]');
      if (!b) return;
      const code = b.dataset.ff;
      try {
        model.ff.delete(code);
        await ctx.send(`FF ${code}`);
        const t0 = Date.now();
        while (!model.ff.has(code) && Date.now() - t0 < 6000) await new Promise((r) => setTimeout(r, 100));
        const f = model.ff.get(code);
        const bytes = f && f.d ? hexToBytes(f.d) : [];
        ctx.modal({
          title: `Freeze frame ${code}`,
          body: f
            ? f.d
              ? `<p>Condițiile din momentul apariției erorii, așa cum le-a memorat DDE (răspuns brut la serviciul 17). Formatul exact al câmpurilor nu e public — octeții sunt afișați integral.</p>
                <div class="term" style="height:auto;max-height:240px">${bytes.map((x, i) => `${String(i).padStart(2, '0')}: ${x.toString(16).toUpperCase().padStart(2, '0')}  (${x})`).join('\n')}</div>
                <p class="muted" style="margin-top:10px">ASCII: <span class="mono">${esc(asciiOf(bytes))}</span></p>`
              : `<p>${esc(errLine(f) || 'Fără date.')}</p>`
            : '<p>Nu a venit niciun răspuns.</p>',
        });
      } catch (err) {
        ctx.toast(err.message, 'bad');
      }
    });

    const update = () => {
      const d = model.dtc;
      if (d.at && d.at !== seen && d.obd7) reading = false;
      $('[data-read]').disabled = reading || !model.connected();
      $('[data-clear]').disabled = reading || !model.connected();
      $('[data-when]').textContent = reading
        ? 'Citesc…'
        : d.at
          ? `Citită la ${timeStr(new Date(Date.now() - (model.now() - d.at)))}`
          : model.connected()
            ? 'Necitită încă.'
            : 'Conectează-te la DDE ca să citești erorile.';

      // BMW
      const b = d.bmw;
      const bEl = $('[data-bmw]');
      let html;
      if (!b) html = bEl.dataset.h || '<b>Nicio citire</b>Apasă „Citește erorile”.';
      else if (!b.list) html = `<b>Fără listă</b>${esc(errLine(b))}`;
      else if (!b.list.length) html = '<b>Nicio eroare memorată</b>Memoria BMW a DDE e goală.';
      else {
        html = b.list
          .map((x) => {
            const s = bmwStatus(x.s);
            return `<div class="dtc"><span class="dtc-code ${s.present ? 'on' : ''}">${esc(x.c)}</span>
              <div><div class="dtc-t">Cod BMW DDE ${esc(x.c)}</div><div class="dtc-s">${esc(s.text)}${s.mil ? ' · martor aprins' : ''} · stare 0x${s.hex}</div></div>
              <div class="btns"><button class="btn sm" data-ff="${esc(x.c)}">Freeze frame</button><a class="btn sm" target="_blank" rel="noopener" href="${searchUrl(`BMW DDE fault code ${x.c} M57`)}">${icon('ext', 13)} Caută</a></div></div>`;
          })
          .join('');
        html += `<p class="card-sub" style="margin-top:12px">Textele codurilor BMW nu sunt publice; interpretarea stării e cea din ISO 14230 (orientativă). ${b.n > b.list.length ? `ECU raportează ${b.n} coduri, afișate ${b.list.length}.` : ''}</p>`;
      }
      if (bEl.dataset.h !== html) {
        bEl.innerHTML = html;
        bEl.dataset.h = html;
        bEl.className = b && b.list && b.list.length ? '' : 'empty';
      }
      $('[data-nb]').textContent = String(b && b.list ? b.list.length : 0);

      // OBD
      const oEl = $('[data-obd]');
      const o3 = d.obd3;
      const o7 = d.obd7;
      let oh;
      const row = (c, pending) => {
        const code = obdCode(c);
        const t = obdText(code);
        return `<div class="dtc"><span class="dtc-code ${pending ? '' : 'on'}">${code}</span><div><div class="dtc-t">${esc(t.text || code)}</div><div class="dtc-s">${pending ? 'în așteptare (mod 07)' : 'memorat (mod 03)'}${t.exact ? '' : ' · descriere generală'}</div></div>
          <a class="btn sm" target="_blank" rel="noopener" href="${searchUrl(`${code} BMW M57 diesel`)}">${icon('ext', 13)} Caută</a></div>`;
      };
      if (!o3 && !o7) oh = '<b>Nicio citire</b>Apasă „Citește erorile”.';
      else {
        const l3 = (o3 && o3.list) || [];
        const l7 = ((o7 && o7.list) || []).filter((c) => !l3.includes(c));
        if (!l3.length && !l7.length) oh = o3 && !o3.list ? `<b>OBD indisponibil</b>${esc(errLine(o3))}` : '<b>Niciun cod OBD</b>Nici memorat, nici în așteptare.';
        else oh = l3.map((c) => row(c, false)).join('') + l7.map((c) => row(c, true)).join('');
      }
      if (oEl.dataset.h !== oh) {
        oEl.innerHTML = oh;
        oEl.dataset.h = oh;
        oEl.className = oh.startsWith('<b>') ? 'empty' : '';
      }
      $('[data-no]').textContent = String(((o3 && o3.list) || []).length);
    };
    return { update };
  },
};
