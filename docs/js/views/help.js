import { icon } from '../icons.js';

const WIRING = `<svg viewBox="0 0 860 450" role="img" aria-label="Schema de conectare ESP32 - L9637D - DDE" style="width:100%;height:auto;font-family:Inter,system-ui,sans-serif">
  <style>
    .wz-bx{fill:var(--card-a);stroke:var(--ink-3);stroke-width:1.4}
    .wz-chip{fill:var(--dark-b)}
    .wz-w{fill:none;stroke:var(--ink-1);stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}
    .wz-w2{fill:none;stroke:var(--ink-3);stroke-width:1.6;stroke-dasharray:5 4}
    .wz-t{font-size:13px;fill:var(--ink-1);font-weight:600}
    .wz-s{font-size:11.5px;fill:var(--ink-3)}
    .wz-pn{font-size:10.5px;fill:var(--on-dark-1);font-weight:600}
    .wz-jn{fill:var(--ink-1)}
  </style>
  <rect class="wz-bx" x="20" y="100" width="190" height="250" rx="18"/>
  <text class="wz-t" x="40" y="128">ESP32 DevKit</text><text class="wz-s" x="40" y="146">WROOM-32</text>
  <text class="wz-s" x="40" y="180">GPIO16 (RX)</text><text class="wz-s" x="40" y="244">3V3</text><text class="wz-s" x="40" y="276">GPIO17 (TX)</text>
  <text class="wz-s" x="40" y="308">GND</text><text class="wz-s" x="40" y="336">5V / VIN</text>
  <rect class="wz-chip" x="360" y="150" width="150" height="160" rx="12"/>
  <text class="wz-t" x="435" y="140" text-anchor="middle">L9637D</text>
  <text class="wz-pn" x="372" y="180">1 RX</text><text class="wz-pn" x="372" y="212" opacity=".55">2 LO</text><text class="wz-pn" x="372" y="244">3 VCC</text><text class="wz-pn" x="372" y="276">4 TX</text>
  <text class="wz-pn" x="498" y="180" text-anchor="end" opacity=".55">LI 8</text><text class="wz-pn" x="498" y="212" text-anchor="end">VS 7</text><text class="wz-pn" x="498" y="244" text-anchor="end">K 6</text><text class="wz-pn" x="498" y="276" text-anchor="end">GND 5</text>
  <path class="wz-w" d="M210 176 H360"/><path class="wz-w" d="M210 240 H360"/><path class="wz-w" d="M210 272 H360"/>
  <path class="wz-w" d="M210 304 H250 V380 H580 V272 H510"/>
  <path class="wz-w" d="M510 208 H600 V70 H720"/><path class="wz-w" d="M736 70 H760"/>
  <path d="M736 61 L722 70 L736 79 Z" class="wz-jn"/><path class="wz-w" d="M720 60 V80"/>
  <text class="wz-s" x="706" y="52">1N4007</text>
  <path class="wz-w" d="M600 120 H620"/><path class="wz-w" d="M620 108 V132 M628 108 V132"/><path class="wz-w" d="M628 120 H648"/>
  <path class="wz-w" d="M648 112 V128 M653 115 V125 M658 118 V122"/>
  <text class="wz-s" x="606" y="100">100 nF</text>
  <rect x="632" y="160" width="16" height="44" rx="3" fill="none" stroke="var(--ink-1)" stroke-width="1.6"/>
  <path class="wz-w" d="M640 160 V150 H600"/><path class="wz-w" d="M640 204 V240"/>
  <text class="wz-s" x="654" y="188">510 Ω</text>
  <path class="wz-w" d="M510 240 H700"/>
  <circle class="wz-jn" cx="600" cy="150" r="3.2"/><circle class="wz-jn" cx="600" cy="120" r="3.2"/><circle class="wz-jn" cx="640" cy="240" r="3.2"/>
  <rect class="wz-bx" x="700" y="210" width="140" height="80" rx="16"/>
  <text class="wz-t" x="716" y="238">DDE / OBD</text><text class="wz-s" x="716" y="257">linia K (OBD pin 7)</text><text class="wz-s" x="716" y="274">masă (OBD pin 4/5)</text>
  <rect class="wz-bx" x="760" y="40" width="80" height="60" rx="14"/>
  <text class="wz-t" x="774" y="66">+12 V</text><text class="wz-s" x="774" y="84">KL15 · 1 A</text>
  <path class="wz-w2" d="M580 380 H770 V290"/>
  <rect class="wz-bx" x="40" y="392" width="150" height="44" rx="12"/>
  <text class="wz-s" x="58" y="418">buck 12 V → 5 V</text>
  <path class="wz-w2" d="M115 350 V392"/>
</svg>`;

export default {
  id: 'ajutor',
  label: 'Ajutor',
  icon: 'help',
  section: 'tools',
  eyebrow: 'Montaj și depanare',
  title: 'Montaj corect din prima.',
  sub: 'Schema interfeței ESP32 + L9637D, pașii de punere în funcțiune și ce faci dacă ceva nu merge.',

  mount(root) {
    root.innerHTML = `<div class="grid">
      <article class="card s12"><div class="card-t">Schema de conectare</div><div style="margin-top:10px;color:var(--ink-1)">${WIRING}</div>
        <div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>L9637D</th><th>Se leagă la</th><th>Observații</th></tr></thead><tbody>
          <tr><td class="mono">1 RX</td><td>ESP32 GPIO16</td><td>ieșire spre microcontroler (nivel VCC = 3,3 V)</td></tr>
          <tr><td class="mono">2 LO</td><td>—</td><td>neconectat (linia L nu e folosită)</td></tr>
          <tr><td class="mono">3 VCC</td><td>ESP32 3V3</td><td>3,0–7 V: alimentat din 3,3 V nu mai trebuie adaptor de nivel</td></tr>
          <tr><td class="mono">4 TX</td><td>ESP32 GPIO17</td><td>intrare de la microcontroler</td></tr>
          <tr><td class="mono">5 GND</td><td>masă comună</td><td>ESP32, buck și masa mașinii</td></tr>
          <tr><td class="mono">6 K</td><td>linia K (OBD pin 7 / pinul K al DDE)</td><td>+ rezistor 510 Ω între K și VS (pull-up)</td></tr>
          <tr><td class="mono">7 VS</td><td>+12 V prin 1N4007</td><td>+ 100 nF la masă; siguranță 1 A pe +12 V</td></tr>
          <tr><td class="mono">8 LI</td><td>—</td><td>neconectat</td></tr>
        </tbody></table></div>
      </article>
      <article class="card s6"><div class="card-t">Punere în funcțiune</div>
        <ol class="prose" style="padding-left:18px">
          <li>Scrie firmware-ul pe ESP32 (pagina <a href="#/firmware">Firmware</a>).</li>
          <li>Montează interfața; alimentează ESP32 dintr-un convertor 12→5 V pe <b>contact (KL15)</b>, ca să nu descarce bateria.</li>
          <li>Pune contactul (motorul poate fi oprit). LED-ul albastru clipește scurt la 2 s = interfață pornită.</li>
          <li>Aici: <b>Conectare → Bluetooth → PatrolDDE</b>. Aplicația caută singură protocolul DDE și pornește citirea.</li>
          <li>Prima conectare poate dura până la ~30 s (se încearcă toate variantele); protocolul găsit se memorează.</li>
          <li>Valorile BMW se calibrează automat în primele minute de mers (vezi <a href="#/calibrare">Calibrare</a>). Până atunci vezi valorile OBD.</li>
        </ol>
      </article>
      <article class="card s6"><div class="card-t">Depanare</div>
        <div class="prose">
          <h3>Nu găsesc „PatrolDDE” la Bluetooth</h3>
          <p>Verifică alimentarea ESP32 (LED). Folosește Chrome/Edge (Android, Windows, macOS, Linux); pe iPhone, aplicația <b>Bluefy</b>. Pe Android activează Locația dacă sistemul o cere pentru Bluetooth.</p>
          <h3>„DDE nu răspunde”</h3>
          <p>Contactul trebuie pus. Măsoară: pinul 7 (VS) ≈ 12 V, linia K ≈ 11–12 V în repaus. Mesajele de autotest din <a href="#/jurnal">Jurnal</a> spun dacă linia e trasă la masă sau dacă lipsește ecoul (fire TX/RX inversate, VCC sau VS lipsă). În Laborator poți forța un profil sau mări P4 la 3–5 ms.</p>
          <h3>Valorile BMW apar „nesuportat”</h3>
          <p>Unele ID-uri diferă între versiunile DDE. Aplicația folosește automat OBD în locul lor. Cu Scannerul din Laborator găsești ID-urile pe care le are DDE-ul tău.</p>
          <h3>Ștergerea erorilor e refuzată (NRC 22)</h3>
          <p>Oprește motorul, lasă doar contactul pus și reîncearcă.</p>
          <h3>Temperatura uleiului lipsește</h3>
          <p>Multe DDE nu o trimit prin OBD (PID 5C). Variante: găsești ID-ul BMW cu Scannerul (comparând motor rece/cald) și îl adaugi cu rolul „temperatură ulei”, sau legi un senzor propriu la intrarea analogică (Calibrare).</p>
        </div>
      </article>
      <article class="card s6"><div class="card-t">Ce e verificat și ce verifici tu o dată</div>
        <div class="prose">
          <h3>Verificat automat (teste în proiect)</h3>
          <ul>
            <li>Protocoalele K-line: KWP2000* (BMW), ISO 14230 fast-init, ISO 9141-2 5-baud, ecoul L9637D, reîncercări, „response pending”.</li>
            <li>Citirea blocului BMW 2C 10 (cu împărțire automată), erorile BMW și OBD, ștergerea, freeze frame, VIN.</li>
            <li>Formulele OBD (SAE J1979) și calibrarea automată, cu firmware-ul real rulat în modul demo.</li>
          </ul>
          <h3>De confirmat pe mașina ta</h3>
          <ul>
            <li>Pinul K al DDE în cablajul swap-ului (merge la OBD pin 7 doar dacă a fost legat așa).</li>
            <li>Care ID-uri BMW există pe DDE5 (detecție automată la conectare).</li>
            <li>Disponibilitatea temperaturii uleiului (vezi mai sus).</li>
          </ul>
        </div>
      </article>
      <article class="card s6"><div class="card-t">Siguranță</div>
        <div class="prose">
          <ul>
            <li>Nu folosi Scannerul sau comenzile RAW în mers.</li>
            <li>Modul RAW expert (RAW!) poate modifica DDE-ul — evită-l dacă nu știi exact ce trimiți.</li>
            <li>Pune o siguranță (1 A) pe alimentarea de 12 V a interfeței.</li>
            <li>Interfața nu trimite nimic pe linia K până nu te conectezi din aplicație.</li>
          </ul>
        </div>
        <div class="note" style="margin-top:10px">${icon('help', 16)}<div>Codul sursă (firmware + aplicație), testele și documentația sunt în depozitul GitHub al proiectului.</div></div>
      </article>
    </div>`;
    return {};
  },
};
