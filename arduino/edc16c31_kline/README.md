# ESP32 + L9637D: diagnoză K-line pentru BMW EDC16C31 (DDE6)

Ce face sketch-ul:
- caută singur protocolul: **BMW-FAST 115200** → **KWP2000 fast-init 10400** (adresa 0x12) → **OBD ISO 14230-4**;
- citește **date live** (OBD mod 01: turație, temperaturi, MAP, MAF, presiune rampă, EGR, pedală, tensiune etc.,
  doar PID-urile pe care ECU-ul spune că le suportă);
- **citește erorile**: BMW KWP2000 `18 02 FF FF` (coduri interne BMW) sau OBD `03`/`07` (coduri Pxxxx);
- **șterge erorile**: BMW `14 FF FF` (cu fallback `14 FF 00`) sau OBD `04`, cu confirmare;
- face identificarea ECU (`1A 80`), trimite cereri brute (`raw`), are test de hardware (`test`) și log de cadre (`log on`).

## Hardware

| Componentă | Note |
|---|---|
| ESP32 DevKit (ESP32 clasic) | UART2: RX=GPIO16, TX=GPIO17 (se schimbă din `#define`) |
| L9637D (SO-8) | transceiver ISO 9141 / K-line |
| Level shifter BSS138 3.3V↔5V | **obligatoriu**: L9637D lucrează la 5V, iar pinii ESP32 nu suportă 5V |
| Rezistor 510 Ω | pull-up pe linia K către VS (cerință ISO 9141 pentru tester) |
| 2× 100 nF | decuplare VCC și VS |
| 1N4007 (opțional) | protecție la polaritate inversă pe 12V |
| Buck 12V→5V | doar în mașină (pe banc, ESP32 poate fi alimentat din USB) |

### Cablaj

```
 ESP32            Level shifter BSS138        L9637D               ECU / priză OBD
 3V3  ──────────── LV
 5V   ──────────── HV ─────────────────────── 3  VCC
 GPIO17 (TX) ───── LV1 ⇄ HV1 ──────────────── 4  TX
 GPIO16 (RX) ───── LV2 ⇄ HV2 ──────────────── 1  RX
 GND  ──────────── GND ────────────────────── 5  GND ───────────────── GND  (OBD 4 + 5)
                                              7  VS ──┬──|◄── 1N4007 ── +12V (OBD 16)
                                                     [510Ω]
                                              6  K  ──┴──────────────── K-line (OBD 7)
                                              2  LO, 8 LI: neconectate (linia L nu se folosește)
```

Pinii L9637D (1 RX, 2 LO, 3 VCC, 4 TX, 5 GND, 6 K, 7 VS, 8 LI) sunt cei din datasheet-ul ST
pentru capsula SO-8. Verifică-i în [datasheet-ul oficial](https://www.st.com/en/automotive-analog-and-power/l9637.html)
înainte să lipești (eu nu am putut descărca PDF-ul din mediul în care am scris codul).

**În mașină:** contact pus (KL15), motor oprit pentru ștergere. Priza OBD: pinul 7 = K-line,
16 = +12V, 4/5 = masă (SAE J1962).
- La E36/E38/E39/E46/E52/E53/E83/E85/E86 trebuie punte între pinii OBD 7 și 8 ca să ajungi la toate
  ECU-urile (conform documentației EdiabasLib).
- Mașinile din seria E fabricate cam după 2007 folosesc D-CAN (pinii OBD 6/14). Acolo K-line poate să nu
  ajungă la DDE și ai nevoie de un transceiver CAN (de exemplu SN65HVD230 + TWAI pe ESP32), pe care
  sketch-ul acesta nu îl acoperă.

**Pe banc:** DDE-ul are nevoie de +12V permanent (KL30), +12V contact (KL15), masă și K-line. Ia pinii
din schema exactă a calculatorului tău (ISTA → schema DDE sau diagrama de bench a sculei de tuning).
Nu îi dau aici, pentru că nu i-am putut verifica pentru conectorul tău. Masa ESP32-ului trebuie să
fie comună cu masa ECU-ului.

## Instalare

1. Arduino IDE → Boards Manager → **esp32 by Espressif Systems** (2.0.x sau 3.x).
2. Placa **ESP32 Dev Module**, deschide `edc16c31_kline.ino` (cele 5 fișiere stau în același folder).
3. Upload, apoi Serial Monitor la **115200**, cu terminatorul de linie „Newline".

Pentru ESP32-C3/S3 setează `KLINE_UART 1` și pinii doriți (C3 are doar UART0/1).

## Folosire

```
test        # 1. FĂRĂ ECU: verifică ecoul L9637D la 10400 și 115200 -> ambele trebuie "OK"
scan        # 2. găsește protocolul
id          #    identificare DDE
dtc         #    erori
clr         #    ștergere (cere "clr da")
pids        #    PID-uri suportate
live        #    date live; orice tastă + Enter oprește
log on      #    vezi cadrele brute (util la depanare)
raw 21 01   #    cereri proprii (doar citire); serviciile de scriere/reset cer "rawx"
```

Codurile BMW (`cod 0x4A0E`) sunt coduri interne DDE. Textul lor îl găsești în ISTA/INPA, după numărul
hex sau zecimal. Octetul `stare` e afișat brut.

## Depanare

| Simptom | Cauză probabilă |
|---|---|
| `test` → fără ecou | L9637D nealimentat (12V pe VS, 5V pe VCC), RX/level shifter, lipsește pull-up-ul de 510 Ω |
| `test` OK la 10400, eșuează la 115200 | fronturile sunt prea lente la 115200 (cablu lung, pull-up). BMW-FAST nu va merge, dar KWP/OBD la 10400 da |
| `scan` → nimic | contact nepus, masă necomună, pin K greșit, altă adresă (`addr xx`); trimite-mi ieșirea cu `log on` |
| fast init eșuează mereu | compilează cu `#define FASTINIT_GPIO 1` (metoda alternativă de wake-up) |
| `pids` → NRC 0x11 în modul BMW/KWP | ECU-ul nu acceptă OBD pe adresare fizică: `proto obd` |

## Ce este verificat și ce nu

**Verificat aici (pe PC, fără hardware):** `test/run_tests.sh` compilează sketch-ul real (`.ino`) cu un
API Arduino simulat (gcc și clang, cu ASan/UBSan) și îl rulează contra unui ECU simulat care
respectă temporizările ISO 14230 (W5 ≥ 300 ms, wake-up 25/25 ms, P2, P3 ≥ 55 ms, P4 ≥ 5 ms, sesiune
care expiră după 5 s), ecoul L9637D, NRC 0x78, cadre lungi BMW-FAST (lungime pe 1 și pe 2 octeți),
checksum greșit și răspunsuri pe mai multe cadre. Rezultat: 93 de verificări unitare și 52 cap-coadă
pentru fiecare dintre cele două metode de fast init trec toate.

**Neverificat:**
- compilarea cu toolchain-ul ESP32 (rețeaua mediului meu blochează descărcarea lui). O faci tu în Arduino IDE;
- comunicarea cu un EDC16C31 real;
- pe ce protocol răspunde DDE-ul tău (de aceea `scan` le încearcă pe toate trei);
- dacă L9637D-ul tău merge la 115200 (`test` îți spune).

**Nu e inclus:** blocurile de valori specifice BMW (de exemplu presiunea de turbo cerută/reală, corecțiile
injectoarelor). Pentru ele trebuie identificatorii din SGBD-ul DDE (EDIABAS), pe care nu îi inventez.
Cu `raw` le poți explora.

## Surse

- EdiabasLib (uholeschak/ediabaslib): `EdInterfaceObd.cs` și `EdInterfaceBase.cs`, pentru formatul
  cadrelor BMW-FAST (`0x80|len`, octet de lungime, lungime pe 2 octeți), checksum-ul ca sumă modulo 256
  și tratarea NRC 0x78. Din aceeași documentație vine puntea dintre pinii OBD 7 și 8 la modelele vechi.
- ISO 14230-2/-3/-4 (KWP2000: fast init, temporizări, servicii 0x10–0x3E, coduri NRC) și SAE J1979
  (formulele PID-urilor și modurile 03/04/07).
- Pagina de produs ST L9637: https://www.st.com/en/automotive-analog-and-power/l9637.html
