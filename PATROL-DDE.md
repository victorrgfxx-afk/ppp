# Patrol DDE — diagnoză pentru BMW DDE5 (Bosch EDC16C31) montat pe Nissan Patrol

Interfață **ESP32 + L9637D** pe linia K și o **aplicație web** (PWA, găzduită pe GitHub Pages) pentru date
live și pentru citirea/ștergerea erorilor. Aplicația se conectează la interfață prin Bluetooth LE
sau prin cablu USB.

> Proiect independent. Nu e afiliat cu BMW, Bosch sau Nissan. Numele lor apar doar ca să spunem cu ce e compatibil.

## Ce face

**Date live**, fiecare cu sursa afișată (ID BMW sau PID OBD):

| Grup | Valori |
|---|---|
| Motor | turație, pedală accelerație, clapetă admisie, sarcină, cuplu, avans injecție |
| Turbo și aer | presiune turbo **actuală vs specificată**, debitmetru (kg/h), masă aer pe cursă reală vs specificată, EGR, presiune atmosferică |
| Combustibil | presiune rail actuală vs specificată, consum instantaneu |
| Temperaturi | **ulei motor**, lichid de răcire, motorină, aer admisie, exterior, gaze de evacuare |
| Altele | viteză, tensiune baterie, presiune diferențială DPF, intrare analogică proprie (de ex. un senzor NTC de ulei) |

**Erori:** citire și ștergere, atât BMW (KWP2000\*, cu starea fiecărui cod) cât și OBD (P/C/B/U), plus
freeze frame și identificarea DDE (VIN și numărul de piesă). Erorile se citesc automat la conectare.

**Aplicația mai are:**
- grafice;
- jurnal și înregistrare CSV (cu `;` și virgulă zecimală, pentru Excel în română);
- calibrare automată a valorilor BMW față de OBD;
- un Laborator: scanner de ID-uri, comenzi RAW, profiluri de protocol;
- instalare firmware din browser;
- funcționare offline;
- temă deschisă și închisă.

În panou, un **Patrol 3D** se rotește încet. Îl poți roti trăgând de el. La accelerare roțile scot
**flăcări pixelate**. Fără mașină conectată, ține apăsat pe el ca să „turezi”.

**Modul demo** rulează chiar firmware-ul real, compilat în WebAssembly, cu un simulator DDE. Așa poți
încerca aplicația fără interfață.

## Piese

| Piesă | Rol |
|---|---|
| ESP32 DevKit (ESP32-WROOM-32) | microcontrolerul (Bluetooth LE + USB) |
| L9637D (SO-8) | transceiver pentru linia K |
| rezistor 510 Ω | pull-up pe linia K (între K și VS) |
| diodă 1N4007 | protecție la inversarea polarității pe +12 V |
| condensator 100 nF | decuplare VS |
| convertor buck 12→5 V (≥ 500 mA) | alimentarea ESP32 din contact (KL15) |
| siguranță 1 A | pe +12 V |
| opțional: SN65HVD230 | CAN, doar dacă DDE-ul nu răspunde pe linia K |
| opțional: senzor NTC + divizor | temperatura uleiului, dacă DDE-ul nu o dă (intrarea GPIO34, max 3,3 V) |

## Conexiuni

| L9637D | Se leagă la | Observații |
|---|---|---|
| 1 RX | ESP32 **GPIO16** | ieșire spre microcontroler (nivel 3,3 V) |
| 2 LO | — | neconectat |
| 3 VCC | ESP32 **3V3** | fiind alimentat din 3,3 V, nu e nevoie de adaptor de nivel |
| 4 TX | ESP32 **GPIO17** | intrare de la microcontroler |
| 5 GND | masă comună | ESP32, buck și masa mașinii (OBD pin 4/5) |
| 6 K | linia K (**OBD pin 7** / pinul K al DDE) | plus rezistor 510 Ω între K și VS |
| 7 VS | +12 V prin 1N4007 | plus 100 nF la masă; siguranță 1 A pe +12 V |
| 8 LI | — | neconectat |

- **ESP32:** alimentat din convertorul 12→5 V, pe pinul 5V/VIN, de pe contact (KL15). Așa nu descarcă bateria
  cu mașina oprită.
- **Pinii UART:** dacă placa ta folosește alți pini (de exemplu un modul WROVER, unde GPIO16/17 sunt ocupați),
  îi schimbi în `firmware/PatrolDDE/config.h`.
- **Linia K la swap:** în cablajele BMW, linia de diagnoză a DDE ajunge la pinul 7 al mufei OBD. La un swap
  depinde cum a fost făcut cablajul. Verifică pe schema swap-ului firul de diagnoză (TxD) al DDE și leagă
  interfața la el.

Schema desenată e și în aplicație, la pagina **Ajutor**.

## Firmware

Ai trei variante. Toate pornesc de la aceleași surse, `firmware/PatrolDDE/`.

1. **Din browser**, pe pagina **Firmware** a aplicației publicate.
   - Merge în Chrome sau Edge pe calculator, cu ESP32 legat prin USB.
   - Folosește ESP Web Tools, încărcat de pe unpkg.com, deci are nevoie de internet.
2. **Arduino IDE:**
   1. Preferences → Additional boards manager URLs:
      `https://espressif.github.io/arduino-esp32/package_esp32_index.json`
   2. Boards Manager → **esp32 by Espressif Systems**, versiunea **3.2.0** (cea compilată în CI).
   3. Library Manager → **NimBLE-Arduino** **2.6.0**.
   4. Placa **ESP32 Dev Module**, schema de partiții implicită.
   5. Deschide `firmware/PatrolDDE/PatrolDDE.ino`, apoi Upload.
3. **arduino-cli**, exact ca în CI. Fiecare comandă separat:

```bash
arduino-cli core install esp32:esp32@3.2.0 --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
```

```bash
arduino-cli lib install "NimBLE-Arduino@2.6.0"
```

```bash
arduino-cli compile --fqbn esp32:esp32:esp32 --upload -p /dev/ttyUSB0 firmware/PatrolDDE
```

Firmware-ul ocupă **662 KB din 1,31 MB** de program și **39 KB din 320 KB** de RAM.

## Publicarea aplicației pe GitHub Pages

Workflow-ul `.github/workflows/patrol-dde.yml` face trei lucruri:
- rulează toate testele;
- compilează firmware-ul;
- publică aplicația împreună cu firmware-ul compilat (`PatrolDDE.merged.bin`), pentru instalarea din browser.

Publicarea pornește **doar de pe ramura `main`**. O singură dată:

1. Unește ramura de lucru în `main` (pull request → Merge).
2. În depozit: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Dacă workflow-ul rulase înainte de pasul 2, repornește-l din tab-ul **Actions** (Re-run jobs).
   Altfel pornește singur la următorul push în `main`.

Aplicația va fi la `https://victorrgfxx-afk.github.io/ppp/`. O poți instala ca aplicație din meniul
browserului: Instalează / Adaugă pe ecranul de start.

## Punere în funcțiune

1. Scrie firmware-ul pe ESP32.
2. Montează interfața și pune contactul. Motorul poate fi oprit.
   - LED-ul albastru clipește scurt la 2 s: interfața e pornită.
3. În aplicație: **Conectare → Bluetooth → PatrolDDE**. Aplicația găsește singură protocolul și pornește citirea.
   - **Browsere:** Chrome sau Edge pe Android, Windows, macOS și Linux; pe iPhone, aplicația Bluefy.
   - **Prima conectare** poate dura până la ~30 s, pentru că se încearcă toate variantele:
     KWP2000\* BMW, ISO 14230 fast-init, ISO 9141-2 5-baud. Protocolul găsit se memorează.
4. Valorile BMW se calibrează automat față de OBD în primele minute de mers (pagina Calibrare).
   Până atunci vezi valorile OBD.

## Depanare

- **Nu apare „PatrolDDE” la Bluetooth:** verifică alimentarea (LED-ul). Pe Android activează Locația, dacă
  sistemul o cere pentru Bluetooth.
- **„DDE nu răspunde”:**
  - contactul trebuie să fie pus;
  - măsoară pinul 7 (VS) al L9637D, care trebuie să aibă ≈ 12 V, și linia K, ≈ 11–12 V în repaus;
  - în **Jurnal**, autotestul arată dacă linia e trasă la masă sau dacă lipsește ecoul
    (TX/RX inversate, VCC sau VS lipsă);
  - în **Laborator** poți forța un profil sau poți mări P4 la 3–5 ms.
- **Valori BMW „nesuportat”:** unele ID-uri diferă între versiunile de DDE. Aplicația ia automat valoarea
  din OBD. Cu Scannerul din Laborator găsești ID-urile pe care le are DDE-ul tău.
- **Ștergerea erorilor refuzată (NRC 22):** oprește motorul, lasă doar contactul pus și reîncearcă.
- **Lipsește temperatura uleiului:** multe DDE nu o dau prin OBD (PID 5C). Ai două variante:
  - găsești ID-ul BMW cu Scannerul, comparând motorul rece cu cel cald;
  - legi un senzor propriu la intrarea analogică.

## Ce e verificat și ce verifici tu o dată

**Verificat automat** (în CI la fiecare push):
- **Teste host C++:** 170 de verificări pe codul firmware-ului. Acoperă:
  - KWP2000\* BMW, ISO 14230 fast-init și ISO 9141-2 5-baud;
  - ecoul L9637D, reîncercările și „response pending” (NRC 0x78);
  - blocul BMW `2C 10`, cu împărțire automată;
  - erorile BMW și OBD, ștergerea, freeze frame, VIN.
- **Teste JavaScript:** 23 de teste. Acoperă:
  - formulele OBD (SAE J1979);
  - calibrarea automată;
  - planificatorul de citire și exportul CSV;
  - lista de fișiere pentru funcționarea offline;
  - geometria mașinii 3D.
  
  Includ un test complet în care firmware-ul real, compilat în WebAssembly, discută cu simulatorul DDE.
- **Compilarea firmware-ului** pentru ESP32: arduino-cli, nucleu esp32 3.2.0, NimBLE-Arduino 2.6.0.

**De confirmat pe mașina ta:**
- unde ajunge linia K a DDE în cablajul swap-ului;
- ce ID-uri BMW are DDE-ul tău (se detectează automat la conectare);
- dacă DDE-ul dă temperatura uleiului.

## Siguranță

- Nu folosi Scannerul sau comenzile RAW în mers.
- Modul RAW expert (`RAW!`) poate modifica DDE-ul. Folosește-l doar dacă știi exact ce trimiți.
- Pune siguranța de 1 A pe alimentarea de 12 V a interfeței.
- Interfața nu trimite nimic pe linia K până nu te conectezi din aplicație.

## Pentru dezvoltare

Teste locale. Ai nevoie de `make`, `clang`, `lld` și Node 22:

```bash
make -C tests/host run
```

```bash
bash tools/wasm/build.sh
```

```bash
node --test "tests/js/*.test.mjs"
```

Aplicația local, în modul demo:

```bash
python3 -m http.server 8000 -d docs
```

Apoi deschide `http://localhost:8000/?demo`.

Structura:
- `firmware/PatrolDDE/` — sketch-ul Arduino:
  - linia K: `kline.*`;
  - CAN opțional: `cantp.*`;
  - logica de diagnoză: `diag.*`;
  - simulatorul DDE pentru demo și teste: `ecusim.*`;
  - Bluetooth și UART: `platform_esp32.*`.
- `docs/` — aplicația web, fără pas de build:
  - module ES în `docs/js`;
  - pagini în `docs/js/views`;
  - mașina 3D în `docs/js/car3d.js`.
- `tools/wasm/` — compilarea firmware-ului în WebAssembly pentru modul demo.
- `tests/` — testele host (C++) și JavaScript.
