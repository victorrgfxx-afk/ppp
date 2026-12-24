# Poiana Câmpina: ghidul proiectului

Joc first-person în browser, pe harta reală 1:1 a Poienii Câmpina (16 × 16 km). Three.js r186 din `vendor/`, module ES, **fără build**. Versiunea curentă: **V135**.

## Pornire

| Unde | Cum |
|---|---|
| Windows | dublu-click pe `PORNESTE-JOCUL.bat` (nu cere nimic instalat) |
| Mac, Linux | `./porneste-jocul.command` (cere Python 3) |
| Terminal, fără browser | `python3 tools/server.py --no-browser` sau `powershell -ExecutionPolicy Bypass -File tools\server.ps1 -NoBrowser` |

- Adresa: `http://127.0.0.1:8765/`. Din `file://` nu merge (browserul blochează modulele ES).
- Serverul nu lasă nimic în cache: modifici un fișier din `src/`, reîncarci pagina, se vede.
- Merg doar pe claude.ai: asistentul AI, vocea și dictarea din laptopul buncărului, multiplayerul prin internet. Local, multiplayerul merge între două file ale aceluiași browser.

## Cum lucrăm

- Răspunsuri în română, scurte. Textele din joc: română, cu diacritice. Comentariile din cod: engleză.
- **Măsoară, nu ghici.** Dimensiunile, pozițiile și comportamentul vin din surse reale (harta, pozele, fișe tehnice), trecute în README.
- **Nu spune că merge până nu ai rulat jocul complet** și nu te-ai uitat la capturi.
- Totul e procedural: forme, sunete și texturi făcute în cod. Excepții: `assets/` (datele hărții, texturile din pozele proprietarului, un sunet al lui).
- Fără logouri de mărci.
- Fiecare versiune: comentarii marcate `(V136)` lângă codul nou și o intrare în README, **deasupra** celei precedente: ce face, de unde vin cifrele, ce s-a testat, limitele spuse cinstit.

**`README.md` are ~3.100 de rânduri (480 KB): nu-l citi întreg.** Caută: `grep -n "(V134)\*\*" README.md`, apoi citește doar intrarea.

## Coordonate

- Metri. `+z` de-a lungul Străzii Gării spre NE (spre Prahova), `+x` spre NV, `y` în sus; `y = 0` e strada din fața casei (nr. 123H).
- Originea: 45,13403° N, 25,71109° E, axa la 42,02° (`GEO.meta.origin`). Din GPS în joc: `toGame(lat, lon)` din `src/darkworld/portal.js`.
- Privirea spre `(dx, dz)`: `yaw = Math.atan2(-dx, -dz)`; `pitch` pozitiv = în sus.
- Pământul: `world.groundHeight(x, z)`.

## Harta codului

| Ce | Unde |
|---|---|
| Asamblarea tuturor, tastele, bucla jocului | `src/main.js` (aici se leagă orice lucru nou) |
| Calitățile grafice, dimensiunile străzii | `src/config.js` |
| Datele hărții, relief, drumuri, case, copaci, râu | `src/geo/data.js`, `terrain.js`, `roadbed.js`, `roads.js`, `buildings.js`, `trees.js`, `water.js`; ordinea: `src/geo/index.js` |
| Locuri refăcute după poze | câte un fișier în `src/geo/` (`gara.js`, `biserica.js`, `sonda.js`, `vad.js`…); antetul spune poza și coordonatele |
| Casa și strada din poze | `src/hero.js`, `src/world.js`, `src/materials.js`, `src/textures.js` |
| Mers, coliziuni | `src/player.js`, `src/collision.js` |
| Mașini | `src/cars.js`, `carmodels.js`, `vehicle.js` (fizica), `interior.js`, `tuner.js` |
| Cer, lumină, vreme | `src/sky.js`, `clouds.js`, `lighting.js` (`WEATHER`), `rain.js`, `runoff.js`, `storm.js`, `air.js` |
| Imaginea finală (lanțul de pași) | `src/post.js`, `taa.js`, `eye.js`; ordinea e în `createComposer` |
| Buncărul, laptopul, camerele | `src/bunker.js`, `system.js`, `netsim.js`, `cctv.js` |
| Lumea întunecată și lumea de vis | `src/darkworld/` |
| Sunetul | `src/audio.js`, `darkworld/darkaudio.js`, `darkworld/dreamaudio.js` |

Primul comentariu din fiecare fișier spune ce face și de ce.

## Cele trei lumi (`src/darkworld/state.js`)

O singură scenă, desenată o dată; lumea se alege **pe pixel**. `DW.world`: 0 acasă, 1 întunecată (portalul de pe deal), 2 vis (portalul de pe malul Prahovei).

- Un material care ține de o singură lume: `nwOnly(m)` acasă, `dwOnly(m)` întunecată, `dvOnly(m)` vis. În shaderele proprii: `DW_MASK_GLSL` și uniformele din `DW.uniforms`.
- Ce e de azi (mașini, stâlpi, oameni) primește `nwOnly`; fără el ar apărea și dincolo.
- Umbrele **nu** sunt mascate: comută `castShadow` odată cu lumea (vezi `setModernShadows`, `castles.setWorld`). La fel coliziunile: `box.ghost = true` unde lucrul nu există.
- Testează exact numărul lumii (`DW.world === 1`), nu `if (DW.world)`: visul este 2.

## Adaugi ceva nou

1. Un modul în `src/` (sau `src/geo/` pentru un loc de pe hartă), cu o clasă care primește `scene` și `{ groundAt, world, quality }`.
2. În `main.js`: importul, construcția, `update(dt, …)` în buclă, numele în `window.__game` (pentru teste).
3. Solid: `world.addStatic(new world.Box(x, z, jumLățime, jumAdâncime, rot, yJos, ySus, 'eticheta'))`. Podea sau rampă: `world.addRegion(x0, x1, z0, z1, h, fn)`. Sub pământ sau la etaj: `world.unders.push(fn)`.
4. O acțiune pe E: `interact(camera, input, player)` în lanțul din buclă, lângă `castles.interact`.
5. Un loc de unde se vede: o intrare în `PHOTO_VIEWS`.

## Capcane

- `onBeforeCompile`: cheamă hook-ul de dinainte **și** schimbă `customProgramCacheKey`; altfel două materiale diferite împart același shader.
- După încărcare `scene.matrixWorldAutoUpdate = false`: matricele se refac o dată pe cadru, înainte de desenare.
- Fiecare lumină cu umbră ocupă o textură în toate materialele, iar multe plăci au 16. Peste limită jocul stinge singur umbre (`cutShadow` în `main.js`).
- Memoria: Chrome închide pagina când heap-ul JavaScript trece de ~4 GB. Vârfurile multe se scriu direct în `Float32Array`, nu în liste (V129).
- Multe obiecte la fel: `InstancedMesh`. Fără obiecte noi create în fiecare cadru. **G** în joc arată FPS, timpii CPU și GPU, desenările.
- Un blur are ponderi care adună 1; altfel albește imaginea (V135).

## Teste

```bash
npm install                             # o dată: playwright-core, eslint
python3 tools/server.py --no-browser    # sau PORNESTE-JOCUL.bat, într-o altă fereastră
node tools/play.mjs shots               # cele trei lumi, trecute mergând prin portaluri; capturi; erori
node tools/smoke-test.mjs shots high    # punctele pozelor și un drum cu BMW-ul
node tools/cars-test.mjs                # urcat și coborât din mașini
npm run lint                            # nume nedeclarate sau folosite prea devreme
```

- `tools/browser.mjs` alege browserul: `CHROME=<cale>`, altfel Edge pe Windows și Chrome în rest. Fără placă video încărcarea durează minute, nu secunde.
- `tools/play.mjs` exportă `openGame()`: jocul condus cadru cu cadru dintr-un script, pentru orice test nou.
- În consola browserului: `__game.setHour(22)`, `__game.setWeather('furtuna')`, `__game.gotoView(0)`, `__game.player.setPose(x, z, yaw, pitch)`. Vremea: `WEATHER_ORDER` din `src/lighting.js`.

## Restul

- **Datele hărții** se refac cu scripturile din `geo/` (descarcă ~300 MB): vezi „Refacerea datelor” în README. Pentru joc nu e nevoie.
- **Unreal Engine 5**: `tools/export-unreal.bat`, apoi `unreal/README.md`.
- **Licențe**: relieful (FABDEM) și culoarea solului (Sentinel-2 cloudless) sunt CC BY-NC-SA: **fără uz comercial**, cu menționarea surselor. Restul surselor: tabelul de la începutul README-ului.
