# Strada Gării · Poiana Câmpina — joc open‑world first‑person (versiunea cu harta reală)

Strada, casa și curtea din cele 21 de fotografii, reconstruite 3D și jucabile în browser (stil GTA: mers liber, fugă, sărit, urci în orice mașină parcată și conduci) — **așezate în zona reală de 16 × 16 km** din jurul punctului 45,13403° N, 25,71109° E, construită din date cartografice deschise.

> Branch‑ul `claude/realistic-first-person-gta-game-aq1h6w` rămâne harta inițială (doar din poze). Branch‑ul acesta (`…-geo`) e copia cu harta reală.

## Harta reală: surse și ce e exact

| Ce | Sursă (date deschise) | Cum e folosit |
|---|---|---|
| Clădiri (23 595: Poiana Câmpina, Câmpina, Breaza și satele din jur), străzi (3662), gări, peroane, poduri, linia CF 300 electrificată, liniile de 110 kV (187 de turnuri), râuri, lacuri, păduri, livezi, terenuri | OpenStreetMap (© contribuitorii OSM, ODbL) | amprentele exacte ale caselor, extrudate cu numărul de niveluri din OSM; drumuri cu lățimea din benzi/clasă și materialul din `surface` |
| Clădirile pe care OSM nu le are (20 961 pe toată harta: 12 818 case, 8 116 magazii și garaje, 27 de hale) | Microsoft Global ML Building Footprints (ODbL; amprente trasate de o rețea neuronală pe imaginile aeriene Bing) | amprentele lor, mutate pe OSM cu decalajul măsurat între cele două imagini (~2,6 m, pe fiecare kilometru); nivelurile deduse din suprafață; vezi V112 |
| Relief: ±3 km în jurul străzii (grilă 5 m, 1201 × 1201) și toată harta ±8 km (grilă 10 m, 1601 × 1601) | FABDEM V1‑2 (Hawker et al. 2022, Univ. Bristol, CC BY‑NC‑SA 4.0): Copernicus GLO‑30 cu pădurile și clădirile scoase, adică solul gol | teren, profilul real al Străzii Gării, săpături/umpluturi sub drumuri și calea ferată; cele două grile se îmbină exact la marginea de ±3 km. Înainte era EU‑DEM/SRTM (Terrain Tiles AWS), care e model de suprafață: măsurat pe hartă, stătea cu mediana de 6,9 m mai sus în păduri (pe coroane) și 1,9 m în teren deschis; în teste pe albiile râurilor din OSM, fundul văii cade la 14 m de râu cu FABDEM față de 22 m înainte. Verificat pe toată harta (la 50 m) cu GEDTM30 (OpenGeoHub 2025, alt model de sol gol, făcut independent): în teren deschis diferența mediană e −0,24 m, cu 2,0 m abatere pătratică; în păduri e 4,7 m, unde ambele ghicesc solul de sub coronament. Pe vârfurile cotate din OSM, cele două modele sunt la 1,4–6,5 m unul de altul |
| Pădurile: unde sunt, foioase/rășinoase, densitatea coronamentului | Copernicus HRL Forest Type 2018 și Tree Cover Density 2018, Copernicus CLC+ Backbone 2021 (toate 10 m, EEA/CLMS, date deschise) | o celulă de 5 m e pădure când cel puțin două din trei hărți independente (cele două Copernicus și harta genurilor de mai jos) spun asta; ele coincid pe 92 % din celule. OSM avea doar ~60 % din pădurile reale de aici |
| Speciile arborilor (genul, pe celule de 10 m) | National 10 m Forest Tree‑Genus and Stand‑Composition Map of Romania (Keskes & Niță 2026, Univ. Transilvania Brașov, Zenodo 21786853, CC BY 4.0, an de referință 2025) | genul care conduce arboretul (fag, gorun/stejar, carpen, molid, brad, pin, plop, salcâm, salcie, tei) și dacă arboretul e pur (≥ 80 %) sau doar dominat (50–80 %) |
| Relief până la 20 km (dealurile și munții de la orizont) | Copernicus GLO‑30 (4 plăci de 1°, 2″) | inelul îndepărtat, dincolo de harta jucabilă |
| Culoarea solului | Sentinel‑2 cloudless 2023 by EOX (CC BY‑NC‑SA 4.0) | colorează textura de iarbă/pământ/pietriș; unde e verde în imagine se pun copaci în curți |
| Râul Prahova | OSM (albia ca poligon, axul cu lățime 20 m) + DEM | nivelul apei scade monoton în aval (≈ 0,93 %: 496,7 → 353,4 m pe 15,5 km), prundiș în albie |
| Soarele | calcul astronomic | 26 sept., 11:30: elevație 38,7°, azimut 148° (SSE) |

**Aliniere**: axa Străzii Gării (way 16947629) are azimutul 42,02° și e dreaptă de la intersecția din SV până la capătul spre râu, exact ca în poze. Casa din poze este **Strada Gării nr. 123H**. În OpenStreetMap apare ca nr. **123** (way 264516816; OSM și Nominatim nu au litera H), iar aceasta e exact amprenta pe care e pusă casa (fața la 5,6–6,1 m de ax, ca veranda măsurată pe poze; grădina din sud, gardul vișiniu și vecinii se potrivesc cu pozele 1, 6, 7). Capătul „sud” al străzii din poze e spre NE: malul înalt al Prahovei cu râpa de lut (poza 7) e terasa de ~55 m de peste râu, la 450–600 m.

**Ce e dedus, nu măsurat**: culorile pereților și acoperișurilor caselor care nu apar în poze (OSM nu le are), forma acoperișului (în patru ape din descompunerea amprentei, în două ape la unele case), ferestrele (textură), gardurile de pe celelalte străzi și stâlpii de iluminat (generați de‑a lungul străzilor), pozițiile exacte ale copacilor (pădurile și speciile vin din hărțile de 10 m de mai sus; copacii din livezi, curți și câmp din poligoanele OSM, verdele din Sentinel‑2 și densitatea coronamentului), înălțimea caselor cu tag implicit `height=4` (luată din numărul de niveluri), tipul și numărul de niveluri ale clădirilor din amprentele Microsoft (din suprafață: magazie sub 30 m², hală peste 700 m², etaj la o parte din casele mari, ca în pozele cu drona). Vecinii din poze (casa albă, casa din lemn închis, casa cu coș, casele de după zidul gri și gardul vișiniu) au amprenta din OSM și aspectul din poze; două dintre ele sunt mutate 3 m mai departe de stradă, ca în poze.

**Detaliu pe zone** (ca să rămână jucabil pe 256 km²): relieful are 5 m în jurul străzii și 10 m în rest; copacii sunt compleți până la 1,6 km, apoi tot mai rari (pădurile de dincolo de 3 km păstrează ~15 % din arbori, restul e culoarea reală a pădurii din Sentinel‑2); clădirile, drumurile și gardurile sunt îmbinate în bucăți de 750 m lângă stradă și de 2 km în rest, ascunse după 6,8 km (ceața le acoperă oricum), iar stâlpii, gardurile și marcajele după 1,6 km. Pe 931 000 de copaci, doar cei de lângă tine (150–260 m) sunt modele 3D, restul sunt imagini pre-randate.

**Refacerea datelor**: `python3 geo/fetch_raw.py` și `python3 geo/fetch_world.py` (descarcă ~300 MB în `geo/raw`: OSM pe 64 de bucăți, relief FABDEM și Copernicus, Sentinel‑2, hărțile de 10 m ale pădurilor) apoi `python3 geo/build_geo.py` (~2,5 min) → `assets/geo/` și `python3 geo/ml_footprints.py` (~25 s; casele pe care OSM nu le are, din placa Microsoft de 15 MB, salvată în `geo/raw`) → `assets/geo/ml_buildings.json`. `geo/debug_map.py` desenează o hartă de control; `node tools/geo-test.mjs` face capturi automate.

## Pornire

Nu are nevoie de build și nu descarcă nimic la rulare.

* **Windows:** dublu-click pe `PORNESTE-JOCUL.bat`. Nu trebuie instalat nimic: serverul local e un script PowerShell (`tools/server.ps1`), care merge cu versiunea din orice Windows 10 sau 11 și nu cere drepturi de administrator.
* **Mac:** dublu-click pe `porneste-jocul.command`. **Linux:** `./porneste-jocul.command`. Folosesc `tools/server.py` (Python 3).
* **Din terminal:** `python3 tools/server.py`, apoi deschide `http://127.0.0.1:8765/` → **Joacă**. (Direct din `file://` nu merge — browserele blochează modulele ES.)

Serverul răspunde doar calculatorului tău și nu lasă browserul să țină fișiere vechi: ce modifici în `src/` se vede la reîncărcarea paginii. Ghidul scurt al proiectului, pentru cine continuă (și pentru Claude Code), e `CLAUDE.md`.

Local nu merg asistentul AI, vocea și dictarea din laptopul buncărului și nici multiplayerul prin internet: acestea folosesc claude.ai. Multiplayerul merge local între două file ale aceluiași browser.

## Control

| Tastă | Pe jos | În mașină |
|---|---|---|
| W A S D / săgeți | mers | accelerație / frână‑marșarier / volan |
| Mouse | privire | rotește camera |
| Shift | fugă (cu Glock-ul, de două ori: sprint tactic) | – |
| Space | săritură | frână de mână (drift) |
| C / Ctrl | ghemuit (cu Glock-ul, din fugă: alunecare) | – |
| F / E | urcă în mașina de lângă tine | coboară |
| E | lângă focul de tabără de la sonde (lângă Fiatul roșu): îl aprinzi / îl stingi | – |
| V | cu Glock-ul: lovitură cu pistolul / Tac-Stance (mai jos) | cameră spate ↔ interior (cockpit) |
| L / H | – | faruri / claxon |
| U | – | autotunerul (pe loc): laptopul citește, modifică și scrie ECU-ul mașinii — Stage 1 (V94), Stage 2 și 3 cu kitul lor de piese (V96), limitatorul de viteză scos (V97) |
| E / F | pe scara verandei, lângă câine: iei autotunerul (laptopul și interfața OBD) | – |
| 1 – 9, 0 | te duce exact în punctul din care a fost făcută fiecare poză (toate 14 sunt și în lista din ecranul de start) | |
| P / Esc | captură ecran / meniu (calitate grafică, vremea, ora, sunet) | |
| T / O | vremea (senin, parțial noros, înnorat, ceață, ploaie torențială, ploaie în rafale, furtună, ninsoare, viscol, zăpadă cu senin) / ora (8:00 – 23:30, cu noaptea cu lună plină) | la fel |
| B | vântul: după vreme, calm, adiere, vânt moderat, vânt tare, vijelie (copacii, iarba și foșnetul frunzelor) | la fel |
| E / F | lângă crucea de pe deal: iei Glock 18-ul de pe placa de beton | – |
| E / F | în magazia ciobanilor de pe deal, privind o armă de pe perete: E o iei (sau o pui la loc pe cârligele ei), F îi vezi datele reale | – |
| Tab · clic stânga / dreapta | trabucul: Tab îl scoți (rezerve nelimitate), îl ridici sau îl lași jos; ține clic stânga — bricheta (prăjești vârful), plus clic dreapta — tragi până se aprinde; apoi clic dreapta — un fum (V121) | – |
| E / F | la postul de transformare din pădurea de pe Dealul Crucii, privind o manetă: E oprești / pornești întreruptorul general, scoți / pui la loc siguranțele fazei L1, L2 sau L3, oprești / pornești iluminatul public; F datele postului (V120) | – |
| E / F | la trapa din iarbă de lângă Maybach, pe Dealul Crucii (Postul 7, V126): E deschide trapa și te coboară sau te urcă pe scară, F închide trapa; jos, privind lucrurile, E aprinde lumina, deschide sau închide ușa etanșă și deschide laptopul lui CORB (Esc îl închide) | – |
| Clic dreapta / stânga, R, Q | cu o armă lungă: ochești prin cătarea ei (luneta PSL-ului mărește de 4 ori), tragi (AKM și M4 automat, PSL foc cu foc, 870 cu pompă), reîncarci, o pui pe umăr și scoți Glock-ul | – |
| Clic stânga / clic dreapta | cu Glock-ul: tragi (pe automat, rafală cât ții apăsat) / ochești prin cătare | – |
| R / X / Q | cu Glock-ul: reîncarci / automat ↔ foc cu foc / îl pui deoparte și îl scoți | – |
| Shift de două ori | cu Glock-ul scos: sprint tactic (~4,5 s, apoi fugă obișnuită) | – |
| C / Ctrl din fugă | cu Glock-ul scos: alunecare; apăsat de două ori: alunecare lungă, pe spate (Space / C / Shift te ridică). În alunecare: Shift o anulează și fugi mai departe, Space sari din ea | – |
| V / Z | cu Glock-ul: V lovești cu pistolul; V cu clic dreapta ținut, sau Z: Tac-Stance (arma înclinată ~45°) | – |
| I | cu Glock-ul: inspectezi arma | – |
| L | lanterna (noaptea se aprinde singură) | faruri |
| G | contorul de performanță: FPS, timpul CPU și GPU al unui cadru, desenări, triunghiuri, rezoluția | la fel |
| K | te duce la marginea luminișului din pădurea de lângă cruce, unde se petrece scena (doar la 23:30, pe vreme înnorată) | la fel (cobori întâi) |
| M | GoPro pe cască, pe partea dreaptă: obiectiv fisheye Max HyperView de 177° pe diagonală (157° × 91°), cu rezoluție adaptivă după FPS (V104–V113); **,** (virgula) schimbă lentila: 177°, 158° (cea din V105–V112), 133° | la fel, din capul șoferului |
| H | camera de corp, pe piept (bodycam): lentilă de 160°, imaginea și mișcarea unei camere purtate pe corp, data și ora imprimate (V118) | claxon |

## Lumina: vremea, ora și umbrele

* **Vremea** (tasta **T** sau meniul): *senin*: cer albastru adânc, fără niciun nor (V114), soare puternic și umbre clare. *Parțial noros*: cumulus ca în capturile Street View, luminați din partea soarelui, umbre puțin mai moi. *Înnorat*: plafonul gri de sfârșit de septembrie din pozele tale 1–23, identic cu lumina de până acum. Fiecare vreme schimbă împreună cerul, soarele, lumina cerului, reflexiile, ceața și expunerea. La soare, umbra primește și lumina reflectată de solul, zidurile și frunzele luminate din jur (nu doar albastrul cerului), ca să nu iasă albastră și neagră.
* **Ora** (tasta **O** sau meniul): soarele e pus din poziția reală pentru 26 septembrie la Poiana Câmpina (formulele NOAA), de la 8:00 (8° deasupra orizontului) la 18:30 (6°); în listă e și 16:11, ora clipului IMG_0725 (28°). Pozele sunt făcute pe la 11:30 (39°). Culoarea și puterea soarelui vin din drumul luminii prin atmosferă (masa de aer Kasten–Young, împrăștiere Rayleigh și aerosoli): la amiază e alb-gălbui, spre apus portocaliu. Cerul, norii și ceața se încălzesc și se întunecă odată cu el.
* **Golden hour (V78)** (`src/main.js`, `src/geo/index.js`, `src/sky.js`, `src/air.js`): în lista orelor (tasta **O** sau meniul) sunt două ore noi, *Golden hour, dimineața* și *Golden hour, seara*, cu ora lor reală alături.
  * **Ora e calculată, nu aleasă la ochi.** Golden hour înseamnă soarele jos, la câteva grade deasupra orizontului. Aici orizontul nu e plat: spre est dealul de la ~0,7 km se ridică la ~3,7°, spre vest dealurile de la 1,5–1,9 km la 6–7°. Jocul caută minutul în care soarele, cu refracția atmosferei inclusă (formula Saemundsson), stă la 1° deasupra orizontului real văzut de pe stradă. Orizontul e citit din relieful hărții, apoi din cel până la 20 km și din inelul până la 100 km, cu curbura Pământului. Rezultatul, pe 26 septembrie: **7:40** dimineața și **18:15** seara. Cu zăpadă (1 februarie): 7:58 și 16:34.
  * **Soarele apune după deal, nu după linia ochilor.** La orice oră, lumina directă se stinge când soarele (discul are 0,27° rază) coboară sub orizontul real din direcția lui. Pe 26 septembrie, la 18:30 și la 19:00 strada e deja în umbra dealului, deși soarele e încă deasupra orizontului matematic. Relieful îndepărtat rămâne luminat cât timp soarele îl atinge. Noaptea, luna e tratată la fel.
  * **Cerul și ceața sunt aurii doar spre soare.** Pâcla împrăștie lumina mai ales înainte (Mie), deci la soare jos orizontul se aprinde galben-portocaliu doar pe partea soarelui, în culoarea luminii care a traversat ~10 mase de aer. Pe partea opusă cerul rămâne albastru-pal. Înainte, tot orizontul se încălzea la fel și cerul arăta ca la amurg în toate direcțiile. Banda aurie stă lipită de orizont (~5–10°), iar în jurul soarelui cerul e lumina lui înroșită, împrăștiată de aer: albastrul e înmulțit cu nuanța luminii solare, nu amestecat cu portocaliu. Amestecul dădea mov-lavandă (pixeli cu roșu ≈ verde < albastru); acum cerul trece din albastru prin alb-pal în auriu. Același lucru se aplică ceții de pe hartă și reliefului până la 300 km: dinspre soare sunt aurii și luminoase, dinspre partea opusă albăstrui. Ziua, cu soarele sus, ambele părți au culoarea de dinainte, deci restul orelor nu se schimbă.
* **Cât de departe se vede (V59)**: ca în realitate, după vreme și după relieful real până la 100 km.
  * **Vizibilitatea** e cea meteorologică: distanța la care un obiect închis la culoare abia se mai deosebește de cer (contrast 2 %, legea lui Koschmieder: V = 3,9 / coeficientul de extincție al aerului). Senin ~55 km, parțial noros ~40 km, înnorat ~21 km, zăpadă cu senin (aer rece și curat) ~70 km, ploaie ~2 km, rafale ~1,6 km, ninsoare ~3 km, viscol ~330 m (și mai puțin în rafale). Înainte, pe senin, vizibilitatea era ~25 km și nimic nu se desena după 17 km.
  * **Relieful până la 100 km** (`geo/build_horizon.py` → `assets/geo/horizon.json` și `horizon.jpg`): înălțimile Terrain Tiles (AWS, ~110 m) și culoarea Sentinel‑2 cloudless 2023 (EOX), pe ±100 km în jurul satului, într-o proiecție azimutală echidistantă din centrul hărții (fiecare punct la distanța și în direcția lui reală; la ±20 km se potrivește cu harta cu ~60 m). Din jocul de la 20 km în afară se întinde un inel de relief cu celule care cresc cu distanța (~250 m la 20 km, ~1,2 km la 100 km).
  * **Curbura Pământului**, cu refracția obișnuită (raza efectivă 6371 km / 0,87): față de privirea ta, munții de la 40 km coboară cu ~105 m, cei de la 100 km cu ~680 m (până la 8 km harta rămâne plană, diferența e sub 5 m), deci ies din orizont cât ies și în realitate. Din dealul crucii (517 m) se văd spre NNV Bucegii și Baiul (~2000 m, la 32–38 km, cam la 2° deasupra orizontului) și spre N–NE culmile de pe Valea Doftanei (1200–1400 m, la 20–30 km).
  * **Perspectiva aeriană**: cu cât e mai departe, cu atât relieful e mai albăstrui și mai șters, după aceeași extincție ca restul lumii, iar spre soare ceața se luminează (împrăștierea Mie înainte). Pe zăpadă munții de peste ~900–1400 m sunt albi.
  * **Tehnic**: cerul și relieful îndepărtat se desenează într-o trecere separată (`post.js` FarPass, cu planul apropiat la 30 m și cel îndepărtat la 260 km), apoi lumea hărții peste ele; astfel adâncimea rămâne precisă și aproape, și la 100 km. Obiectele (case, copaci, stâlpi) se taie după vizibilitate: pe senin până la marginea hărții, pe ploaie la ~2 km, pe viscol la 1,2 km, adică abia când ceața le-ar fi ascuns oricum. Relieful de la 8–20 km se ascunde când vizibilitatea scade sub 6 km, inelul de 20–100 km sub 14 km.
  * **Exportul Unreal** include și relieful îndepărtat.
* **Aerul dintre tine și ce vezi, ca pentru ochi (V62)** (`src/air.js`, `src/post.js` AerialBlurPass, `geo/build_horizon.py`):
  * **Departele e difuz, ca în realitate**: munții și dealurile îndepărtate nu mai sunt clare și tăiate, ci albăstrui, șterse și moi la contur, cu atât mai mult cu cât e mai mult aer până la ele.
  * **Aerul e calculat fizic, pe culori**: moleculele (împrăștiere Rayleigh: 5,8 / 13,5 / 33,1 × 10⁻⁶ pe metru la 680 / 550 / 440 nm, deci albastrul se pierde de ~5,7 ori mai repede decât roșul; scade cu înălțimea pe 8 km) și pâcla (aerosolii: la fel pe toate culorile, din vizibilitatea vremii; scade cu înălțimea pe ~1,2 km, deci văile sunt mai încețoșate decât culmile). Grosimea optică pe raza privirii e integrată exact între înălțimea ochiului și cea a punctului. Din lumina obiectului rămâne e^(−τ), iar aerul adaugă lumina pe care o împrăștie spre tine: albicioasă din pâclă, albăstruie din molecule. Același model e folosit pentru harta jocului și pentru relieful până la orizont.
  * **Vizibilitățile** (Koschmieder, V = 3,912 / extincția la 550 nm), refăcute după măsurători: pe senin ~32 km (grosimea optică a aerosolilor la Măgurele, lângă București, e în medie 0,23 la 500 nm, AERONET 2012–2015; la deal, departe de oraș, mai puțin), parțial noros ~26 km, înnorat ~18 km, zăpadă cu senin ~75 km, ploaie ~2 km, rafale ~1,6 km, ninsoare ~2,9 km, viscol ~330 m. La precipitații pâcla umple toată coloana de aer (4 km), nu doar stratul de jos. Valorile din V59 erau prea optimiste pe senin (55 km).
  * **Neclaritatea depărtării**: pâcla împrăștie lumina mai ales înainte, la unghiuri mici, așa că o parte din lumina venită de departe intră în ochi ușor deviată și contururile se înmoaie (funcția de împrăștiere a punctului în atmosferă: Narasimhan & Nayar, 2003, și studiile Monte Carlo care au urmat). O trecere de post‑procesare estompează fiecare pixel după grosimea optică a pâclei din fața lui (~1,2 mrad pe unitate de τ, cel mult 20 mrad, pe o piramidă de 5 niveluri). Ce e aproape rămâne clar.
  * **Unghiul de vedere al ochiului** (meniul: „Unghi de vedere”). *Natural* (implicit): unghiul real sub care vezi ecranul, 2·atan(înălțimea ecranului / 2 / distanța până la el). Diagonala ecranului (″) și distanța (cm) se pot scrie în meniu; altfel sunt ghicite (calculator ~65 cm, laptop ~50 cm, tabletă ~40 cm, telefon ~32 cm). Așa un deal din joc are pe ecran exact mărimea pe care ar avea-o în realitate. *Câmpul ambilor ochi*: 120° pe orizontală. *Larg, ca în jocuri*: 70° pe verticală, ca până acum. *Ca în Call of Duty* (V99): un slider 60–135°, unghiul orizontal pe un ecran 16:9, ca valoarea FOV din CoD (implicit 95°). Lângă el, *FOV îmbunătățit* (V99): o lentilă care arată mai mult spre margini, cu centrul neschimbat (vezi mai jos).
  * **Relieful până la orizontul geometric, fără limita de 100 km**: un al doilea inel, pe ±300 km (Terrain Tiles z8, ~600 m, și Sentinel‑2 cloudless z8: `assets/geo/horizon2.json` și `horizon2.jpg`, relief între −86 și 2374 m), cu curbura Pământului și refracția. Planul îndepărtat al camerei e la 430 km. Ce se vede de fapt la 150–300 km hotărăște aerul, ca în realitate: doar crestele înalte, ca niște siluete albastre foarte palide, în zilele cele mai curate. Inelul se desenează doar când vizibilitatea trece de 25 km.
  * **Reparat: relieful de la 20 km în colo lipsea.** Din V59, cele două inele de relief (20–100 km și 100–300 km) aveau triunghiurile orientate cu fața în jos. Placa video le arunca, așa că munții de dincolo de 20 km (Bucegii, Baiul, Ciucașul) nu apăreau, iar în locul lor se vedea cerul de sub orizont, ca o bandă bej (cel mai clar de sus). Acum sunt orientate în sus și se văd.
  * **Cerul coboară până la orizontul real**: din cauza curburii Pământului, orizontul e sub linia ochilor (~0,6° de pe stradă, ~1,1° de la 1300 m). Cerul se desenează acum până acolo, nu doar până la 0°.
* **Ploaie torențială** (a patra vreme din **T**): plafon jos și întunecat, ceață (vizibilitate ~2 km), suprafețe ude și zgomot de ploaie.
  * **Picăturile** cad în trei straturi în jurul tău (cele din fața ochilor, cele din stradă și „perdeaua” de mai departe), cu vânt în rafale, și rămân pe loc în lume când te miști. Au mărimi diferite: cele mari (~3 mm) cad cu ~8 m/s, cele mici (~1 mm) cu ~4 m/s. Din V122 fiecare e un strop, nu o linie: o lentilă mică de apă, care arată cerul în partea de jos și pământul în cea de sus, desenată peste imagine cât acoperă din fiecare pixel (vezi V122). Se văd bine pe fundal întunecat (copaci, ziduri) și aproape deloc pe cer, ca în realitate. Rafalele de vânt trec prin ploaie „perdele” mai dese.
  * **Picăturile, după fizica ploii (V63)** (`src/rain.js`):
    * mărimile vin din distribuția Marshall–Palmer, N(D) = 8000·e^(−ΛD) pe m³ pe mm, cu Λ = 4,1·R^(−0,21) pe mm: la 40 mm/h cele mai multe au 0,5–1,5 mm și puține trec de 3 mm (peste ~5,5 mm se rup);
    * fiecare cade cu viteza ei terminală (Atlas, Srivastava și Sekhon, 1973: v = 9,65 − 10,3·e^(−0,6·D) m/s, adică ~4 m/s la 1 mm, ~6,5 la 2 mm, ~8 la 3 mm);
    * urma e drumul făcut într-o jumătate de cadru (~8 ms la 60 fps; până în V122, ~45 ms, cât ochiul „ține” imaginea, deci linii lungi), așa că cele mari și rapide lasă stropi puțin mai alungiți;
    * picăturile de peste ~1 mm oscilează în cădere (modul 2, f = √(8σ/ρa³)/2π: ~120 Hz la 2 mm, ~65 Hz la 3 mm), așa că pe dâra lor apar câteva „mărgele” mai luminoase (Garg și Nayar, „Vision and Rain”, 2007);
    * cele mai aproape sau mai departe decât locul unde e focalizat ochiul (pe ce privești) sunt neclare, cu cercul de difuzie al pupilei (ochiul jocului, V101: pupila ~2–7 mm după lumină): o pată lată și slabă, mai ales la cele din fața ochilor;
    * noaptea, sub felinare și în farurile mașinii, ploaia strălucește: o picătură cu lumina în spatele ei, aproape pe direcția privirii, o trimite înainte spre ochi (apa împrăștie lumina mai ales înainte).
  * **Parbrizul în ploaie (V63)** (`src/windshield.js`; în mașină, din scaunul șoferului, tasta **V**; nu pe ATV). Picăturile sunt calculate pe sticla reală a mașinii (un plan prin parbriz, în metri), deci rămân pe ea când te uiți în jur.
    * **Câte cad**: din distribuția Marshall–Palmer și viteza picăturilor spre sticlă (căderea lor pe panta parbrizului plus viteza mașinii). Pe parbrizul Maybach-ului (34° față de orizontală), la 40 mm/h, cad ~7 000 de picături pe m² pe secundă cu mașina oprită și ~36 000 la 70 km/h. Fiecare stă pe sticlă ca o calotă cu raza ~0,63·D (o semisferă cu aceeași apă).
    * **Se unesc**: unde s-a strâns apa unei picături de 2–4,5 mm se face una mare, cu altele de 0,8–2 mm între ele, iar cele mici înghițite dispar. Unde s-a strâns apa unei picături de 3,5 mm pe ~2,6 cm, aceasta e destul de grea să alunece: coboară sacadat, pe un drum șerpuit, și lasă în urmă un șir de mărgele mici. Peste ~50 km/h aerul le împinge în sus pe parbriz.
    * **Fiecare picătură e o lentilă**: prin ea vezi ce e în spate, mic și răsturnat, întunecat la margine (lumina de peste ~49° se reflectă total înapoi). Ochiul e pus pe drum, deci picăturile sunt neclare, cât lățimea pupilei: cele mici sunt o pânză fină, cele mari pete moi.
    * **Ștergătoarele**: două, în tandem, ca la o mașină cu volanul pe stânga, pe cursa aproape sinusoidală a mecanismului. Viteza o aleg după cât de repede se umple sticla: rapid (55 de curse pe minut), lent (38) sau intermitent, la câteva secunde. Normele cer cel puțin 45 de curse pe minut pe treapta rapidă și cel puțin 20 pe cea lentă (FMVSS 104). Lamelele, negre în contra luminii, împing o pană de apă și lasă sticla curată, cu o peliculă subțire care se usucă într-o fracțiune de secundă. Colțurile de sus, unde nu ajung, rămân pline de apă.
  * **Nu plouă prin copaci, acoperișuri sau mașini**: o hartă de înălțimi văzută de sus, pe ±48 m în jurul tău, dă pentru fiecare punct prima suprafață pe care cade ploaia (coroana, acoperișul, capota, tablierul podului sau solul). Picăturile se opresc acolo, stropii sar de pe ea, iar ce e cu peste ~0,5 m dedesubt rămâne adăpostit: sub coroane și sub streșini solul e doar umed, fără bălți, fără inele și fără apă care curge. Harta se reface când te muți 6 m (și la fiecare ~0,5 s, pentru mașini). Învelișul simplificat al pădurilor îndepărtate și efectele de lumină (raza lunii, stropii) nu mai contează ca adăpost: până la V49, drumurile prin pădure (de pildă DN1 spre Cornu) și dealul crucii noaptea rămâneau uscate în ploaie.
  * **Drumul ud oglindește lumea** (reflexii în spațiul ecranului, la „Medie” și peste): casele, mașinile, copacii și felinarele se văd în bălți și în asfaltul ud, cu factorul Fresnel al apei (aproape nimic privind în jos, mult spre orizont). În bălți reflexia e clară; pe pelicula de pe asfalt, micile valuri o trag în dungi verticale, ca pe un drum ud real. Noaptea, cele 8 felinare cele mai apropiate lasă în asfaltul ud dâre lungi de lumină: imaginea lor în oglindă, întinsă pe verticală cât de aspru e luciul apei.
  * **Pe asfalt și pe pavele**: unde drumul e aproape plan (sub ~2%) se adună bălți. Unde panta trece de ~3%, apa curge la vale ca o peliculă, cu valuri mici trase pe direcția pantei și cu atât mai repede cu cât drumul e mai înclinat. Panta e luată din geometria reală a drumului.
  * **Picăturile se văd pe asfalt**: pe orice suprafață dură și deschisă, solul „fierbe” de stropi mici de ~4 cm, ~140 deodată pe metru pătrat (o ploaie de ~50 mm/h aduce ~3000 de picături pe m² pe secundă). În bălți fiecare picătură face un inel care se lărgește. Mai sar și coroane de apă de pe sol, de pe acoperișuri și de pe mașini.
  * **Mașina ridică apă**: când conduci pe drum ud, roțile aruncă în urmă un val de stropi și ceață, cu atât mai mare cu cât mergi mai repede.
  * **Apa curge de pe tot** (V57, la ambele ploi). Pe ±48 m în jurul tău, placa video calculează unde se adună și pe unde curge apa, cu celule de ~19 cm. Pornește de la suprafețele solide văzute de sus: solul, drumurile, bordurile, acoperișurile, capotele, dar nu frunzele.
    * Apa stă unde terenul face o adâncitură, umplută până la nivelul la care ar da pe dinafară (algoritmul Planchon–Darboux): cel mult ~2,5 cm pe asfalt, ~2 cm pe pământ, ~1 cm pe acoperiș.
    * Restul curge spre vecinii mai joși, împărțit după pantă (direcții multiple de curgere, Quinn/Freeman), celulă cu celulă la vale. Se stabilizează în câteva secunde și urmează schimbările: rafale, mașini care pleacă.
    * Adâncimea și viteza vin din formula lui Manning: o peliculă de 1–3 mm pe asfalt, șuvoaie de centimetri de-a lungul bordurilor.
    * Suprafața unui șuvoi stă la nivel peste rigolă, așa că apa se întinde peste ce e mai jos în jur: ~1 m pe asfaltul cu 2% pantă spre bordură, aproape deloc pe un mal abrupt. Pe strada din poza 1, rigola de est duce 2–10 litri pe secundă, iar apa stă pe o fâșie de ~1,2 m, adâncă de 2–4 cm (strada e aproape plană, deci curge încet).
    * Din fiecare celulă curge ploaia care cade pe ea: toată de pe acoperișuri și mașini, ~92% de pe drumuri, ~25% de pe pământ (restul intră în sol). Sub coroane ajunge mai puțină.
    * Gardurile, stâlpii, trunchiurile și balustradele (tot ce e mai subțire de ~40 cm) nu opresc apa, care trece pe sub și printre ele. Casele și mașinile o opresc și o ocolesc.
    * Pe drum apa se vede curgând: valuri mici purtate de curent, cu creste de-a curmezișul șuvoiului, și pâlcuri de spumă purtate de apă unde curge repede. Sub câțiva milimetri de apă dispare granulația asfaltului și suprafața devine netedă, ca o oglindă tulburată de valuri. Apa de pe drum e tulbure, cenușiu-maronie, mai deschisă decât asfaltul ud de sub ea. Cea care se scurge de pe pământ e maronie, cu noroi. Pe toată apa cad inele de picături și se reflectă lumea.
    * Pe pământ și în iarbă se vede apă doar unde se adună (pârâiașe, bălți). Pelicula subțire intră printre fire și în sol.
    * **De pe streșini curge apa** în șuvoaie care se rup în picături pe măsură ce cad, iar vântul le împinge. Jos fac stropi. Sunt găsite din calcul: oriunde apa trece peste o margine de la peste ~1,9 m (o streașină). Nu sunt desenate de pe acoperișul mașinilor, unde caroseria se lărgește dedesubt.
    * Se aude susurul apei din rigolă când ești lângă ea și plescăitul șuvoaielor de pe streșini din jur.
* **Ploaie în rafale** (după *Ploaie torențială* în **T**): o furtună de vară, cu frontul de rafale al unei celule orajoase venit peste dealuri dinspre vest-nord-vest.
  * Vântul bate cu ~6–9 m/s între rafale. Cam la fiecare jumătate de minut vine o rafală care crește în câteva secunde la ~20–23 m/s (~80 km/h), ține 5–10 s și rotește direcția. Ploaia cea mai deasă vine odată cu rafala, iar vizibilitatea scade.
  * **Ploaia e împinsă de vânt**: în rafală vine aproape orizontal, la ~23° față de sol la 21 m/s, iar în acalmie la ~45°. Fiecare picătură are mica ei abatere din turbulență. Ploaia vine în perdele, benzi mai dese și mai rare purtate de aer, care trec peste stradă.
  * **Ploaia nu trece prin nimic**: aceeași hartă ca la viscol, privită din direcția din care zboară picăturile. În spatele caselor, zidurilor și mașinilor, de-a lungul zborului, nu cad picături și nu sar stropi. Sub streașina dinspre vânt ploaia intră.
  * **Pereții bătuți de vânt se udă de sus până jos** și pe ei curg șiroaie. Pereții dinspre partea adăpostită rămân mai uscați.
  * **Ceață de stropi**: picăturile care se sparg pe asfalt fac o ceață joasă, pe care rafalele o mătură în valuri de-a lungul străzii.
  * Copacii se apleacă și se zbat în rafale, iar fulgerele luminează plafonul și sunt urmate de tunete. Viteza vântului apare lângă hartă. Din V92 vântul nu te mai împinge: în rafale ți se zgâlțâie doar camera.
  * Totul se udă: solul, tencuiala și asfaltul se închid la culoare, iar suprafețele devin lucioase. Ploaia începe în ~2 s, suprafețele se udă în ~10 s și se usucă în ~1 min după ce se oprește.
* **Râurile și lacurile (V63)** (`src/geo/water.js`): Prahova, Câmpinița, pâraiele și iazurile, refăcute.
  * **Adâncimea**: fiecare colț al apei știe cât de adâncă e apa peste albia săpată (până la ~1,5 m în canalul Prahovei, câțiva centimetri la marginile cu prundiș). Nivelul și curentul se potrivesc de la o celulă la alta, deci suprafața nu mai are trepte și cusături.
  * **Curentul**: Prahova curge pe linia ei din OSM (nivelul scade ~0,9 % în aval), mai repede unde e mai adâncă (Manning: v ~ h^(2/3)): ~1,5 m/s la mijlocul canalului, ~0,5 m/s la margini. Pâraiele curg pe panta lor, iazurile stau. Valurile sunt purtate de curent (o hartă de curgere în două faze, ca să nu se întindă), mai puternice unde apa curge repede peste prundiș.
  * **Valuri staționare**: unde curge repede apar valuri care stau pe loc față de mal, de-a curmezișul curentului. Sunt valuri de gravitație care urcă exact cât de repede coboară apa, deci distanța dintre ele e 2πv²/g (~1,4 m la 1,5 m/s).
  * **Prin apă se vede fundul**: bolovani rotunjiți de 10–25 cm, cu pietriș de 3–6 cm între ei, deplasați de refracție (Snell, n = 1,33). Apa tulbure îi întunecă pe culori, după legea Beer–Lambert (roșul se pierde cel mai repede), iar culoarea aluviunilor crește cu adâncimea. La soare, valurile concentrează lumina pe fund într-o rețea mișcătoare (caustice), care se stinge cu adâncimea.
  * **Suprafața**: reflexie Fresnel (~2 % privind în jos, aproape totul la unghi razant), cu cerul, malurile, copacii și podurile oglindite până la ~170 m. Valurile prea mici ca să le mai deosebești de la distanță fac reflexia mai difuză, nu dispar. Spuma apare în dungi doar unde curge repede peste prundiș, plus o linie subțire unde apa atinge pietrele. În ploaie apar inelele picăturilor.
  * **La podul DJ100E** albia e doar canalul de apă mică (10–14 m). Apa se oprește acum pe o linie netedă de-a lungul lui și se subțiază spre mal, în loc să fie tăiată în pătrate de 5 m.
  * **Sunetul**: lângă Prahova se aude vuietul apei (zgomot filtrat pe la 1,1 kHz plus un huruit grav), din ce în ce mai tare pe ultimii ~190 m.
* **După pozele tale cu drona (V64)**: șase cadre din 18 octombrie 2026: strada de lângă Prahova, gara Câmpina cu halele, biserica și crucea de pe șa.
  * **Frunzele de toamnă** (`src/season.js`; setarea **Frunze** din meniu: *de toamnă* sau *verzi, de vară*). Fiecare foios se colorează când îi vine rândul: cei mai timpurii cu ~2 săptămâni înaintea celor târzii, iar în coroană pe pete. Culoarea depinde de gen: fagul arămiu și galben-portocaliu, carpenul și alunul galben, stejarul ultimul și doar oliv-maroniu, nucul și plopii galbeni, salcâmul galben-verzui, cireșii și perii portocaliu-roșcat. Rășinoasele rămân verzi. O frunză galbenă reflectă cam de 2 ori lumina uneia verzi (dispare clorofila care absorbea roșul și albastrul, rămân carotenoidele), una portocalie ~1,5×. Ca în poze, cam un sfert din foioase sunt în plină culoare, tot atâtea se îngălbenesc, restul sunt oliv sau încă verzi. Se aplică la copacii de aproape, la siluetele de departe, la pădurea generată și la coronamentul de la orizont. Iarba de pe pășuni se usucă pe pete spre oliv și pai, iar gazonul din curți rămâne mai verde. Ziua jocului rămâne 26 septembrie (soarele și luna plină reală), deci frunzele sunt o setare, nu urmează data.
  * **Acoperișurile**: proporțiile sunt numărate pe poza 3 (~50 de acoperișuri; pozele 1 și 5 arată la fel): tablă zincată ondulată sau cutată ~35 %, țiglă metalică sau tablă fălțuită maro ~18 %, roșie ~12 %, vișinie ~10 %, antracit ~4 %, verde ~4 %, tablă veche ruginită ~10 %, țiglă ceramică ~6 %. Tabla ondulată are textura ei: undele la 83 mm, florile de zinc și rugina pe pete și în dâre pe văile tablei; rugina e aspră și mată, zincul e metal mat. Magaziile au mai ales tablă goală, jumătate ruginită. Halele au tablă cutată gri-deschis cu benzi de luminatoare din policarbonat (pozele 5–6).
  * **Anexele din curți** (`src/geo/anexe.js`): în poze, aproape fiecare casă are în spate o magazie, o bucătărie de vară sau un garaj, des două, iar OSM are puține. Acum în spatele caselor din hartă (spre partea opusă străzii) stau 1–2 anexe de 2,5–4,5 × 3–6 m, cu acoperiș de tablă. Stau departe de alte clădiri, drumuri, calea ferată, ape, păduri și locurile lucrate după poze; pomii hărții de pe locul lor sunt scoși. Poziția lor e generată, nu măsurată.
  * **Vagoanele din gară** (`src/geo/wagons.js`): pe fiecare linie de garaj din OSM stau garnituri de 3–14 vagoane cuplate, cu goluri între garnituri și departe de macazuri: cisterne de 88 m³ (gri, negre, albe, verde-crud, câteva roșcate; 15,5 m peste tampoane, cazan de 3 m), vagoane deschise maro-ruginiu tip Eaos și câteva vagoane acoperite. Liniile principale și linia cu locomotiva din poza 48 rămân libere. Vagoanele sunt obstacole solide.
  * **Prahova la ape mici**: albia activă (terasa joasă până la ~1,2–1,8 m peste nivelul apei, la cel mult ~75 m de firul râului) e acum prundiș, și de aproape și de departe. Până acum era verde-pal, pentru că imaginea Sentinel-2 de vară amestecă acolo pietrișul cu apa și sălciile. Unde apa ar sta sub ~10 cm peste pietriș, prundișul rămâne descoperit, iar râul curge doar pe canale, ca în poza 1.
  * **Ce nu e ca în poze**: grădinile (straturi, vie, pomi deși) și gardurile dintre loturi nu sunt în date, așa că loturile au mai multă iarbă decât în realitate. Pădurea văzută de departe e mai „granulată” decât coroanele rotunde din poze.
* **Lumina în aer, mișcarea și culorile (V65)**:
  * **Razele de soare** (`src/shafts.js`, pe Înaltă și Ultra): când soarele e în cadru sau aproape, lumina lui trece printre trunchiuri, coroane, acoperișuri și zăbrelele crucii și se vede în aer ca raze. Se adaugă doar ce fac obstacolele: cerul și perspectiva aeriană conțin deja lumina împrăștiată pe un drum liber spre soare. Deci pe un câmp deschis sau pe zăpadă nu apare niciun văl, iar pe un obiect la un pas de tine nu se pictează raze, fiindcă în fața lui nu e destul aer de luminat. Razele au culoarea soarelui și se sting sub plafonul înnorat, noaptea și în viscol. Tehnic: împrăștiere volumetrică în spațiul ecranului (Mitchell, GPU Gems 3, cap. 13), la jumătate de rezoluție, în două treceri de 48 de eșantioane. Contribuția e ponderată cu cât din drumul fiecărui pixel spre soare e blocat și cu aerul din fața lui (1 − e^(−z/25 m)). Măsurat (media cadrului, fără raze / cu raze): câmp cu zăpadă la amiază 170 / 171, pădure de iarnă cu soarele în față 147 / ~157, pădure de toamnă la 17:00 66 / ~73.
  * **Estomparea de mișcare** (setarea **Estompare de mișcare**: *Oprită*, *Ușoară*, *Cinematică*; implicit Ușoară pe Ultra, oprită în rest): imaginea se estompează după cât s-a mișcat camera într-o parte din durata cadrului (Ușoară 0,3, Cinematică 0,5, adică obturatorul de 180° al filmelor). Se calculează din adâncimea fiecărui pixel și din camera cadrului anterior. Mașina ta, cabina și ce e în conturul ei rămân clare. La o teleportare sau la schimbarea camerei (salt de peste 6 m sau 0,6 rad) cadrul nu se estompează.
  * **Culori** (setare): curba care duce lumina scenei la ecran. *Contrast (ACES)* e cea implicită, de până acum. *Naturale, de film (AgX)* nu arde luminile puternice spre galben. *Fidele (Khronos Neutral)* păstrează cel mai bine nuanțele. Fiecare are expunerea ei, ca imaginea să rămână la fel de luminoasă.
  * **Reparații**:
    * noaptea, pe ploaie, luna se vedea pe dealul crucii printr-o gaură perfect rotundă în nori, adică un inel negru în jurul ei; acum spărtura are margini neregulate, de nori (±2° de zgomot în jurul lunii);
    * iarna, frunzele copacilor rămâneau uneori verzi, fiindcă placa video păstra textura de vară; acum textura se reîncarcă;
    * efectul de cinema din filmări (profunzimea câmpului, estomparea) citea o adâncime ștearsă de trecerile anterioare, deci nu făcea nimic; acum adâncimea e copiată imediat după desenarea scenei.
  * **Verificare**: 10 combinații de vreme și oră (senin 11:30, 18:30 și 23:30; ploaie 15:00 și 22:00; rafale 11:30 și 16:11; ninsoare 11:30; viscol 20:00; zăpadă cu senin 13:00), fiecare în 5 locuri (strada, satul de sus, crucea, pădurea, sondele), plus o secundă la volan: zero erori și zero avertismente în consolă, niciun cadru negru sau ars. Pe zăpadă mașina face 2,3 m în prima secundă față de 7,2 m pe uscat, cum e gândită aderența (~0,3).
  * **Limite**: razele se fac din ce e pe ecran, deci un obstacol din afara cadrului nu aruncă raze și ele se sting când soarele iese din cadru. Privind spre un soare jos peste o culme, aerul de deasupra pantei primește o strălucire caldă, ca în contre-jour.
* **Noaptea, zăpada, culorile și ploaia, după cele reale (V66)**:
  * **Noaptea are lumina în rapoartele reale.**
    * Luna plină dă ~0,25 lx și e sursa principală.
    * Cerul din jurul ei adaugă o cincime până la un sfert din lumina ei, ca cerul de zi față de soare. De aceea umbrele lunii sunt adânci.
    * Sub plafonul înnorat nu e lumină directă, doar strălucirea difuză a norilor.
    * Lumina lunii are culoarea soarelui, puțin mai roșie (~4100 K). Albastrul nopții vine din ochi, nu din lumină (mai jos).
  * **Bugul principal al nopții.** Jumătatea de jos a luminii de mediu (lumina pe care o întoarce solul) era fixă la valoarea de zi, 0,33, adică de ~5 ori cât luna.
    * Efectul: noaptea, iarba și frunzele străluceau în culori, iar umbrele erau spălate.
    * Acum valoarea e albedoul solului (~0,2) înmulțit cu lumina care ajunge efectiv la el.
    * Măsurat separat pe fiecare sursă, pe strada casei la 23:30: lumina de mediu dădea aproape toată imaginea, luna singură aproape nimic.
  * **Dealul crucii** nu mai primește pe cer senin de 9 ori lumina lunii din restul hărții. Raza de lună rămâne doar sub plafonul de furtună, prin spărtura din nori, și doar cât lumina lunii pe cer senin.
  * **Ochiul noaptea** (`src/vision.js`).
    * Sub ~5 cd/m² conurile cedează locul bastonașelor, care nu văd culori (zona mezopică CIE 191:2010, între 0,005 și 5 cd/m²).
    * Pentru fiecare pixel se calculează cât din imagine o văd bastonașele și luminanța lor, din CIE XYZ (Larson, Rushmeier & Piatko 1997; Jensen et al. 2000).
    * Rezultatul se afișează ca un gri deplasat spre albastrul vederii nocturne (Thompson, Shirley & Ferwerda 2002).
    * Ce luminează doar luna devine gri-albăstrui, iar roșul se închide aproape de negru (efectul Purkinje). Ce e luminat puternic, ca lanterna sau becurile, își păstrează culoarea.
  * **Surse false de lumină, oprite noaptea:**
    * stopurile tuturor mașinilor parcate (aveau o emisie roșie permanentă);
    * fațadele construite din poze (aveau lumina pozei adăugată și noaptea).
  * **Lanterna și farurile.** Lanterna are 30 cd (avea 12, abia mai mult decât luna din jur) și face o pată clară pe asfalt. Farurile au 80.
  * **Măsurat la 23:30, senin** (media cadrului, sRGB 0–255):
    * strada casei: 36 → ~22;
    * iarba de pe dealul crucii: (30, 28, 15), oliv → (15, 17, 22), gri-albăstrui;
    * drumul luminat de lună: ~35, cu umbrele copacilor pe el;
    * umbrele lunii: 2–4.
  * **Zăpada.**
    * Coroanele golașe nu mai au un nor de puncte negre în jur. Fiecare carton de rămurele are acum mip-uri care păstrează acoperirea (după Castaño, „Computing alpha mipmaps”, 2010), iar rămurelele nu mai pornesc dintr-un nod gros: de departe coroana e o pânză fină.
    * Zăpada de pe crengile molizilor urmează arcul crengii, intră sub ace și are bulgări de 2–6 cm. De aproape nu mai e o placă albă plată cu margine zimțată.
    * Crucea și stâlpii de înaltă tensiune sunt zăbrele prin care zăpada și ploaia cad liber. Soclul crucii are betonul lui, nu pe cel al drumurilor, care se transformă în zloată. Acum soclul e alb, cu umbrele zăbrelelor pe el.
    * Zăpada de pe geamurile mașinilor e opacă și în pete, ca pe caroserie, nu o peliculă albă străvezie prin care se vedeau volanul și scaunele. Mașina condusă își păstrează geamurile curate.
    * Iarna, florile din jardiniere și din strat sunt uscate, oțetarii (Rhus typhina, pozele 7, 19, 22–23) n-au frunze, iar iarba și plantele joase sunt în repaus (pai, oliv-brun) unde zăpada le lasă la vedere.
  * **Culorile, verificate pe pozele tale.** Am folosit raportul liniar asfalt/cer, care nu depinde de expunerea camerei.
    * În pozele 1 și 7 raportul era 0,29 și 0,32; în joc ieșea 0,28 și 0,42.
    * Acum asfaltul are albedo ~0,17 (asfaltul îmbătrânit are 0,10–0,18, iar cel nou 0,05).
    * Betonul și bordurile au un gri-bej cald, ca trotuarul din poza 7.
    * Scoarța generică are ~0,06 (avea 0,03, aproape de cărbune).
    * Restul măsurătorilor e în intervalele reale: tencuiala albă 0,64, zăpada ~0,9, iarba ~0,07, frunzele 0,10–0,18, molidul 0,02–0,04 (în poza 1 molidul e la fel de închis).
  * **Ploaia.** O suprafață poroasă udă se închide mai mult pe canalele de culoare mai închise (Ångström 1925; Lekner & Dorf 1988: A_ud = A / (n² − (n² − 1)·A), cu n = 1,33). De aceea materialele ude par mai saturate, ca în realitate: cărămida mai roșie, pământul mai brun. Întunecarea medie rămâne la ~0,45–0,65 din albedoul uscat, cât s-a măsurat pentru pământ, beton și asfalt îmbibate.
  * **Limite.**
    * Felinarele stradale strălucesc, se reflectă în asfaltul ud și luminează ploaia și ninsoarea, dar nu luminează suprafețele.
    * Vederea de noapte se calculează per pixel, fără adaptare locală. O suprafață închisă sub lanternă poate ieși la fel de gri ca una deschisă sub lună.
    * De foarte aproape (sub ~2 m), crengile molizilor sunt cartoane plate.
    * Sub pădurea de foioase golașe, la începutul ninsorii, solul rămâne în mare parte brun, cu pete de zăpadă. O primă corecție (să treacă mai multă zăpadă printre crengi) n-a schimbat nimic în imagine, deci n-am păstrat-o: cauza e în altă parte.
* **Ninsoare** și **Zăpadă, senin** (ultimele două vremi din **T**): iarna, pe 1 februarie 2026. Soarele e jos (26° la 11:30, răsare pe la 7:40 și apune la 17:25), iar noaptea e lună plină sus pe cer („luna zăpezii”, 22:09 UTC): 49° la 22:00, verificat cu aceeași teorie a lunii.
  * **Ninsoarea**: plafon gri-alb, ceață (vizibilitate ~2 km) și ~56 000 de fulgi în două straturi în jurul tău (aproape și mai departe). Fulgii cad încet (0,75–1,35 m/s, cât cade zăpada reală), plutesc fiecare în felul lui și sunt purtați de rafale. Rămân pe loc în lume când te miști și nu cad sub copaci, streșini sau poduri (aceeași hartă de sus ca la ploaie). Lanterna îi luminează noaptea.
  * **Zăpada se așază și se adună în timp**: în ~1 minut de ninsoare devin albe toate suprafețele orientate în sus și sub cerul liber (acoperișuri, sol, ziduri, garduri, capote, crengi). Apoi stratul crește cu ~8 cm pe minut, până la 60 cm. În realitate o ninsoare grea aduce 2–8 cm pe oră, deci jocul accelerează timpul. Adâncimea apare lângă hartă („zăpadă 25 cm”). *Zăpadă, senin* e a doua zi: are cel puțin 25 cm, cerul e albastru adânc și soarele de iarnă face umbre lungi. Pereții verticali și locurile de sub streșini, coroane și mașini rămân fără zăpadă. Pe zăpada proaspătă sclipesc cristale la soare. La altă vreme zăpada se topește cu ~1 cm/s (în ploaie cu 2,5 cm/s), iar ultimul strat alb dispare în ~40 s (~15 s în ploaie).
  * **Zăpada are volum și relief**: în jurul tău, pe ±48 m, e un strat real cu un vârf la fiecare 40 cm, nu doar o culoare.
    * O hartă de înălțimi văzută de sus (ce acoperă solul) și una văzută de jos (solul de sub orice) arată unde e cer liber până la pământ. Acolo zăpada se așază pe sol, trotuare, borduri și trepte. Sub streșini, mașini, poduri și molizi nu ajunge, iar spre ele stratul se subțiază.
    * Nu e plată: se fac troiene în spatele gardurilor, zidurilor, mașinilor și tufelor, pe ~3 m, unde vântul lasă zăpada pe care o cară. Pe partea dinspre vânt zăpada e spulberată. Mai sunt valuri de vânt (creste la ~3 m una de alta, lungi de ~10 m), movile rotunjite peste ce e îngropat (smocuri, pietre, tufe mici) și cocoloașe de câțiva centimetri. Cu cât stratul e mai gros, cu atât umple și rotunjește treptele și bordurile.
    * Gardurile, soclurile și bordurile se îngroapă treptat: la 5 cm se văd, la 45 cm dispar.
    * Pe drumurile din OSM roțile tasează zăpada: rămâne asfalt ud cu zloată, iar pe margini se ridică un mal care coboară spre asfalt pe ~1 m. Mașina pe care o conduci dă zăpada la o parte.
    * Mai departe de 48 m continuă doar stratul alb de pe suprafețe.
  * **Brazii de lângă tine sunt detaliați**, iarna și vara. Cei mai apropiați 40 de molizi și brazi (24 la „Medie”, 12 la „Scăzută”), pe o rază de ~46 m, nu mai sunt carduri în etaje:
    * au trunchi și ramuri adevărate, în verticile la ~42 cm (creșterea unui an), câte 5–6 ramuri plus câteva mai mici între ele. Ramurile coboară spre mijloc și își ridică vârful, ca la molid;
    * pe fiecare ramură e un „spray” de ace, cu încă unul înclinat dedesubt pentru volum. Ramurile din partea de jos și din mijlocul coroanei au și „pieptenele” de rămurele atârnate al molidului;
    * molizii crescuți în pădure au pe trunchi, sub coroană, cioturi de ramuri uscate.
    * Textura de ace e desenată ac cu ac (1–2 cm, verde închis, cu vârfurile noi mai deschise).
    * Iarna, pe fiecare ramură stă o pernă de zăpadă cu cocoloașe, mai groasă la mijlocul ramurii, uneori ruptă în două. Crește odată cu stratul și e plină de la ~20 cm.
    * Brazii de departe sunt redesenați o dată iarna, din modelul detaliat cu zăpadă pe ramuri.
  * **Prin pădurea de molid crește tineret**: desișuri de molizi tineri de 2–5 m, cu ramuri până la pământ, pe ~o cincime din arboret, unde în realitate se regenerează pădurea. Pe tulpina lor nu treci, o ocolești, dar printre ramuri da. Mașina trece peste ei.
  * **Când intri într-un brad, ramurile se dau la o parte** în jurul tău, pe jos sau cu mașina. Când ieși, revin și se leagănă ca un arc amortizat (~1,7 Hz). Auzi foșnetul acelor.
    * Zăpada de pe ramurile pe care le miști cade pe tine și în jur: ~70% pulbere și restul bulgări de 2–7 cm. Cade întâi de jos, apoi de mai sus, pe măsură ce scuturătura urcă pe brad.
    * Pulberea încetinește imediat la ~0,7 m/s și se împrăștie. Bulgării cad liber și se sparg în pulbere când ajung jos. Se aude o bufnitură moale și foșnetul pulberii.
    * Ramurile scuturate rămân fără zăpadă. Cât ninge, se acoperă din nou în ~1,5 minute.
    * Dacă lovești cu mașina trunchiul unui brad, se scutură tot, cu toată zăpada.
    * Din când în când, o ramură își lasă singură încărcătura să cadă.
  * Sub pădurile înalte (coroane la peste 10 m) ajunge totuși la sol cam jumătate din zăpadă.
  * **Iarna, foioasele stau goale**: stejarii, fagii, carpenii, salcâmii, pomii și tufele au doar crengi și rămurele, cu zăpadă pe ele. Copacii îndepărtați și pădurile de pe dealuri trec la crengi gri-maronii, iar molizii și pinii rămân verzi. Iarba nu se mai vede sub zăpadă, iar sub foioasele goale ninge până la sol.
  * **Mașina alunecă**: pe zăpadă aderența scade la ~1/3 din cea pe asfalt uscat (pe zăpadă bătătorită μ ≈ 0,2–0,3, pe asfalt uscat 0,8–1). Accelerația și frânarea rămân sub ~0,33 g (la 508-ul hyper ~0,46 g). Frânarea de la 50 km/h ține 27,8 m în loc de 9,8 m, iar 0–50 km/h ia 4,7 s în loc de 3,4 s (testat pe modelul mașinii). Mașina nu poate vira mai strâns decât țin cauciucurile (~0,34 g lateral față de ~1,7 g pe uscat) și iese din curbă dacă intri prea repede. La ploaie condusul rămâne ca înainte. În afara drumului zăpada adâncă ține mașina în loc: la 45 cm ajunge la 30 km/h abia în ~16 s și nu trece de ~37 km/h. Tot acolo, pe jos, mergi mai încet: la 50 cm, de 2 ori mai încet.
  * Pașii scârțâie în zăpadă, păsările tac cât ninge (și sunt mai rare cât stă zăpada), iar cauciucurile aproape nu mai scârțâie în viraje.
  * **Urme în zăpadă.** Fiecare pas lasă urma bocancului: o talpă de ~29 cm, cu toc și cu crampoane.
    * Zăpada proaspătă e presată până la ~un sfert din grosime, cu pereți puțin surpați și o bordură împinsă în jur (cel mult ~6 cm).
    * Din zăpada de peste ~20 cm picioarele nu se mai ridică de tot: între urme rămâne un șanț târât.
    * **Zăpada adâncă (V115–V116):** în pudră te afunzi trei sferturi din grosime, iar corpul face o tranșee cât tine, cu pereți opaci. Pe iarbă (pajiști, grădini, Dealul Crucii) zăpada rămâne mereu afânată și intri în ea. Pe drumuri, pe trotuar și în curtea pavată, zăpada întărită de vânt te ține și te urci pe troiene. Cât de tare e zăpada acolo depinde de vreme și de istoria ei: ninsoare, viscol, ziua de după.
    * Când alergi, urmele sunt mai lungi. Când aterizezi dintr-o săritură, rămân amândouă tălpile.
    * Și trecătorul de pe Strada Gării lasă urme.
    * **Roțile mașinii lasă făgașe** cu modelul anvelopei, care stă pe loc. În zăpada mai adâncă decât garda la sol (~17 cm), burta mașinii ară un șanț lat între ele.
    * Pe stratul subțire și pe drumuri, urmele apar ca zăpadă bătătorită, mai închisă, prin care se vede pământul sau asfaltul ud.
    * Cât ninge, urmele se umplu la loc: în ~2,5 minute, iar pe viscol în ~1 minut.
    * Harta urmelor acoperă ±24 m în jurul tău, cu 2,3 cm pe pixel (4,7 cm pe grafica scăzută și medie).
    * Ca să se vadă forma urmelor, cu umbrele lor, zăpada din fața ta (12,8 × 12,8 m) are un vârf la fiecare 3,3 cm. Marginea acestei zone urmează exact triunghiurile stratului mare, ca să nu apară crăpături.
  * **Zăpada e opacă și rotunjită.**
    * Unde zăpada acoperă doar în parte (la început, pe drumuri, sub coroane), stă în fulgi și pete albe, cu pământul între ele. Nu mai e o peliculă albă prin care se vede ce e dedesubt.
    * Un strat adevărat (~10 cm și peste) acoperă orice pantă până la ~60°.
    * Forma stratului se calculează doar din ce e solid: pământ, borduri, ziduri, mașini, pietre. Pe crengile puieților și ale tufelor zăpada nu mai stă în strat și nu mai face vârfuri ascuțite.
    * Troienele din spatele obstacolelor sunt cozi lungi și rotunde: urcă până la creastă la ~1,5 m și se sting la ~5 m.
    * Toată forma e netezită pe ~±1 m și citită cu o interpolare cubică. Movilele, malurile și troienele ies rotunde, fără muchii și colțuri.
    * Sub crengile joase ajunge totuși puțină zăpadă, în pete.
    * Zăpada lipită pe partea dinspre vânt e o crustă în dungi și pete.
      * Pe scoarța copacilor se prinde cel mai bine: după ninsoare și în ziua senină de după, trunchiurile din pădure sunt albe pe o parte, ca în pozele de iarnă.
      * Pe un gard vopsit sau pe un zid se prinde doar pe viscol adevărat.
  * **Pădurea de iarnă.**
    * Pinii negri nu mai au în coroană bila de umplutură care iarna arăta ca o acadea cu căciulă de zăpadă. Coroana e din smocuri de ace, mai dese, ca la un pin adevărat.
    * Pe ramurile tuturor coniferelor stă mai multă zăpadă.
    * Molizii își păstrează forma și încărcătura: zăpada care cade singură e doar o pulbere de pe vârful unei ramuri. Ramurile scuturate de tine se încarcă la loc după ~3 minute (~1,5 minute cât ninge).
  * **Zăpada arată mai real.**
    * Cristalele sclipesc doar unde le bate soarele sau luna și doar sub unghiul potrivit. Sclipirile se mută când te miști și dispar în umbră.
    * Lumina pătrunde puțin în zăpadă și iese alături. De aceea, partea umbrită a fiecărei movile și pereții urmelor sunt ușor luminați, albăstrui.
    * Vântul lasă riduri scurte, la 15–30 cm, cu panta lină spre vânt și cea abruptă în partea opusă, întrerupte și pe petice. Sunt clare după viscol și abia se văd după o ninsoare liniștită.
    * Zgomotul care dă forma troienelor, a movilelor și a ridurilor rămâne corect și la kilometri de centrul hărții. Înainte se netezea pe dealul crucii, din cauza preciziei calculelor.
* **Viscol** (între *Ninsoare* și *Zăpadă, senin* în **T**): o furtună de zăpadă. Bate crivățul, dinspre nord-est (vântul care aduce viscolele în Muntenia; aici în lungul Străzii Gării), cu ~15 m/s și are rafale între ~8 și ~22 m/s (până la ~80 km/h). Direcția se rotește puțin, iar viteza apare lângă hartă („vânt 60 km/h”).
  * **Fulgii zboară aproape orizontal**, ca dâre de mișcare (cât parcurg în ~1/50 s), în trei straturi în plus față de ninsoare: unul chiar la fața ta, unul des aproape și unul mai departe. Sunt aruncați de turbulență în sus și în jos.
  * **Viscolul nu trece prin nimic.** O hartă de adâncime privește exact din direcția din care zboară fulgii (vântul plus căderea lor, ~4° sub orizontală la 15 m/s). Ea vede tot ce le stă în cale: case, ziduri, garduri pline, mașini, trunchiuri, stâlpi, stânci.
    * Un fulg aflat în spatele unui obstacol, de-a lungul zborului lui, nu apare. La fel unul aflat în interiorul unei case sau sub un acoperiș cu partea deschisă spre adăpost.
    * În spatele obstacolelor, vârtejurile aduc zăpada înapoi abia după 3–14 m, și doar sub cerul liber.
    * Prin frunze, ace, gardul de sârmă, grilaje și zăpada de pe crengi vântul trece.
    * Relieful nu contează, pentru că aerul urmează dealurile.
    * Harta se reface când te muți cu 3 m sau când rafalele rotesc zborul cu 1,5°.
    * În mașina pe care o conduci nu intră niciun fulg.
    * Pe ninsoare liniștită e la fel, dar zăpada cade aproape vertical.
  * **La adăpost vântul scade.** Se caută în direcția din care bate vântul ce stă între el și tine.
    * În spatele unui zid sau al unei case trece ~10% din rafală aproape de obstacol și jumătate la ~4 înălțimi de el. La ~6 înălțimi bate din nou din plin.
    * Un trunchi sau un stâlp te adăpostește doar cât e de lat. În pădure vântul scade cu până la ~60%.
    * Același adăpost oprește zgâlțâiala camerei și împingerea laterală a mașinii.
    * Vuietul se aude înăbușit, iar sâsâitul zăpezii dispare.
    * Lângă hartă scrie vântul de unde ești, cu „(la adăpost)” când e cazul. Măsurat: 0 în stradă, 0,9 în spatele casei și al mașinii.
  * **Zăpada de pe jos e spulberată**: șuvițe care curg pe suprafața zăpezii (nu peste acoperișuri), mai încet decât vântul de sus, în panglici șerpuite. Majoritatea curge sub genunchi, puțină ajunge la înălțimea capului. Șuvițele se opresc în ziduri, garduri și mașini și nu ajung sub ele.
  * **Vizibilitatea scade la ~250 m** și se închide cu fiecare rafală ca o perdea albă, apoi se deschide la loc. Lumina e plată, fără umbre, sub un plafon alb-cenușiu.
  * **Zăpada se lipește pe partea dinspre vânt** a trunchiurilor, stâlpilor, zidurilor, gardurilor și geamurilor, în dungi. Rămâne și după viscol, până se topește.
  * Troienele din spatele obstacolelor și valurile de vânt de pe zăpadă devin de ~2 ori mai mari. Stratul crește cu ~12 cm pe minut.
  * Copacii se clatină mult mai tare. Brazii își scutură singuri zăpada de pe ramuri la câteva secunde, în rafale.
  * **Se aude vuietul vântului**, care crește și scade cu rafalele și șuieră la vârfuri, plus sâsâitul zăpezii purtate de vânt.
  * **Te simți în furtună**: camera e zgâlțâită de rafale (mai puțin în mașină). Din V92 vântul nu te mai împinge și nu te mai încetinește: mergi cum vrei, în orice direcție.
  * **Mașina e împinsă lateral** (~0,9 m/s² la 20 m/s, forța laterală ½·ρ·v²·A·C) și se abate de pe bandă dacă nu corectezi din volan.
  * **Farurile mașinii luminează acum cu adevărat** (tasta **L** în mașină; se aprind singure noaptea și în viscol): un fascicul cald pe drum, în care fulgii se aprind. Noaptea, fulgii se învârt luminați în jurul celor mai apropiate 6 felinare și în conul lanternei.
* **Noaptea, cu lună plină** (orele 22:00 și 23:30; la 20:00 e amurg): noaptea de 26 septembrie 2026 chiar are lună plină (16:49 UTC). Luna e pusă exact unde e pe cer (32° deasupra orizontului spre est-sud-est la 22:00, 44° spre sud-est la 23:30), verificat cu PyEphem la 0,1°. Cerul are stele, discul lunii are mări și halo, felinarele sunt aprinse, iar lanterna (**L**) aruncă umbre.
  * **Lumina aparte a lunii cade doar pe dealul crucii** (deasupra Străzii Măgurii): o rază rece, argintie, pe ~110 m în jurul crucii, din direcția reală a lunii. Crucea și copacii aruncă umbre lungi în ea. Când e înnorat sau plouă, norii se deschid exact în dreptul lunii și raza coboară ca o coloană de lumină prin ploaie, cu picăturile strălucind în ea. În rest, noaptea e întunecată.
* **Noaptea pe furtună (ploaie torențială + 22:00 sau 23:30): modul horror.** Fulgere la 6–22 s, cu tunet care vine după cât a parcurs sunetul; un fond sonor jos și neliniștitor; cadru mai întunecat și cu mai mult grăunte; fără păsări.
  * **Pe dealul crucii umblă un urs brun** de Carpați, de ~2 m, sculptat cu blană adevărată (ca și câinii), cu cocoașa de umeri, gheare și colți. Se plimbă și adulmecă prin pădure în jurul crucii. Te observă de la ~30 m (de la ~44 m dacă ai lanterna aprinsă), se oprește, rage și atacă în galop.
  * Dacă te prinde pe jos, te doboară și apoi se retrage. Într-o mașină nu te poate atinge: stă în fața ei și mârâie.
  * Ursul apare doar în combinația noapte + ploaie.
* **Scena din pădure**: cele două clipuri tale, jucate în joc, nu ca film: tu rămâi la control, te miști și te uiți
  unde vrei și o luminezi cu lanterna ta. Are loc în pădurea de pe dealul crucii de deasupra Străzii Măgurii (pinul
  45,1182321 N 25,7049276 E e chiar la marginea pădurii, așa că luminișul e la 28 m de el, în primul loc plat din pădure,
  acoperit cu frunze uscate).
  * **Doar la ora 23:30, pe vreme înnorată.** Atunci, cei doi bărbați așteaptă în luminiș. Când ajungi la 16 m, creatura
    palidă iese din întuneric în fugă și urlă cu brațele sus; cel în maiou negru o prinde pe la spate, cel în tricou crem
    îi prinde brațul și o trântesc pe frunze, unde o țin la pământ. Apoi cel în maiou trece la picioarele ei, o ridică de
    picioare și atârnă cu capul în jos, zbătându-se; o aruncă, iar ea fuge în patru labe în întuneric, printre trunchiuri
    și în partea opusă ție, cu amândoi după ea.
  * Totul merge continuu (în clipuri sunt două cadre: a doua parte e întoarsă față–spate ca să continue exact de unde
    rămâne prima). Drumurile pe care fug sunt găsite pe loc, ocolind trunchiurile, buștenii și pietrele. Nu treci prin
    ei. Sunetele (urletul răgușit, trântitul, foșnetul) se aud mai încet de departe. După ce nu-i mai vezi, au dispărut;
    scena se poate întâmpla din nou după ce te-ai îndepărtat 60 m. La altă oră sau pe altă vreme nu se întâmplă nimic.
  * **K** (sau butonul „Scena din pădure” din meniu) te duce la marginea luminișului, la 19 m, cu cea mai liberă privire
    printre copaci; la altă oră sau vreme doar îți spune când are loc.
  * Cele trei personaje sunt sculptate procedural (forme cu distanță semnată → plasă de ~42 000 de vârfuri fiecare) și
    au schelet cu 19 oase; brațele și picioarele ajung unde trebuie prin cinematică inversă (mâinile pe umerii, brațele
    și gleznele creaturii), iar picioarele calcă singure pe panta reală a luminișului. Frunzele zboară cu fizică (gravitație,
    frecare cu aerul, rotire).
  * Personajele se construiesc pe alt fir de execuție (un worker) din momentul în care ora e 23:30 și e înnorat, deci
    jocul nu se oprește deloc: durează câteva secunde, cât timp mergi spre luminiș. Unde browserul nu permite worker, se
    construiesc câte ~5 ms între cadre. Nu se adaugă nicio lumină nouă, deci niciun shader nu se reface.
* **Scena din clipul tău IMG_0725** (`src/geo/urcus.js`, `src/geo/urcus_mask.js`, `src/hikers.js`): pe ulița asfaltată
  care trece dealul de la Strada Măgurii (OSM way 198810461), la ~1 km de intersecție, unde străbate pădura de deasupra
  poienii. Pinul tău (45,1146323 N, 25,6952029 E) e chiar pe marginea drumului de acolo. Clipul e filmat mergând spre
  nord-est (spre intersecție, ușor la deal), cu soarele de la 16:11 aproape în spate. De aceea tufele și coroanele
  galbene apar luminate din față.
  * **Drumul pus pe ortofoto**: pe porțiunea s = 860–1225 m, linia OSM e cu până la 3,3 m la sud-est de asfalt. Am trasat
    centrul benzii gri din ortofoto Esri (z18) din 5 în 5 m, iar ulița e mutată pe el. Lățimea e de 4,5 m.
  * **Potrivit pe primul cadru** (obiectivul 3x, ~27,5° pe latura lungă), direct cu camera și relieful jocului, pe
    cadrul de 2160 × 3840:
    * omul e la 15 m (940 px înălțime);
    * blocul de beton e pe marginea dreaptă, unde începe desișul (eroare 10 px);
    * cei trei drumeți merg alăturați la ~75 m: unul pe marginea dreaptă a asfaltului, doi pe malul din dreapta, la
      1,3–2,3 m de asfalt, printre tufe (capetele lor la ≤ 4 px de cele din clip).
  * **Relieful uliței, corectat după clip**: ulița merge pe un versant abrupt, unde o celulă de 30 m a modelului de teren
    cuprinde ~10 m diferență de nivel. Pe relieful nou (FABDEM), drumeții ieșeau cu 330 px prea jos în cadru. Copernicus
    GLO‑30 și GEDTM30 dau același profil ca FABDEM, deci e limita grilei de 30 m, nu a unui singur model. Potrivit în
    camera jocului, ulița din fața camerei e cu 1,75 m mai sus la bloc (s = 1021) și cu 6,75 m mai sus la drumeți
    (s = 983) decât în model. Groapa de după ei (s = 930–980), pe care clipul nu o vede, e umplută la o pantă dreaptă.
    Corecția e întreagă pe 25 m de o parte și de alta a drumului și se stinge pe următorii 60 m (`CLIP_LANE` în
    `geo/build_geo.py`).
  * **Locul**: pe dreapta e un acostament cosit, apoi desișul (pâlcul întunecat de lângă drum de pe ortofoto). Desișul e
    ținut sub linia privirii spre șoldurile celor trei, iar printre tufe e lăsată poteca lor. În clip nu se vede nicio
    linie electrică, așa că am scos stâlpii generați automat pe porțiunea asta.
  * **Pădurea** e trasată pe ortofoto pe 700 × 700 m, în celule de 5 m. Pădurea de la sud de drum lipsea din joc și
    acum există.
  * **Speciile pădurii** sunt cele din clip: fag care trece în portocaliu și galben, carpen galben, mesteacăn, stejar
    încă verde, câțiva fagi încă verzi. Unde harta genurilor dă stejarul ca specie principală, stejarii sunt mai mulți.
    **Fără conifere**: clipul nu arată niciuna, iar hărțile de 10 m (CLC+ 2021: niciun pixel de rășinoase pe 420 m;
    harta genurilor 2025: arborete de fag și stejar) confirmă. Coroanele verde-închis de pe ortofoto, pe care le
    luasem drept molizi, sunt stejari încă verzi și desișuri cu mure. Spre 250–420 m de loc, amestecul revine la cel
    al hărții.
  * **Scena** (doar la **16:11, pe senin**; ora e în lista tastei **O**):
    * bărbatul cărunt, desculț, în tricou alb și pantaloni scurți kaki, cu rucsac negru cu buzunar roșu, își duce
      bocancii în mâna dreaptă;
    * înainte merg alăturați trei drumeți: tricou bleumarin cu rucsac albastru, tricou albastru-deschis, tricou alb cu
      șapcă.
    Vin pe uliță de la cotul de sub poiană, iau poteca de pe mal pe lângă desiș și revin pe asfalt. Urcă până în vârful
    pantei, unde se opresc și se uită spre poiană. Tălpile nu alunecă și nu treci prin ei. După ce te îndepărtezi 250 m,
    scena se reia.
  * Vederea „Clipul IMG_0725” din listă te pune exact unde a fost filmat, cu câmpul vizual al obiectivului 3x, la ora
    și în momentul din clip.
  * Cei patru se construiesc în worker din momentul în care e 16:11 pe senin.
  * Aproximat:
    * poteca de pe mal: nu e pe hartă; e dedusă din clip;
    * speciile și înălțimea copacilor;
    * fețele oamenilor (procedurale).
    În joc e 26 septembrie, iar clipul e din octombrie, așa că doar pădurea din jurul locului e îngălbenită.
* **Umbre în cascadă**: soarele are mai multe hărți de umbră. Una fină în jurul tău (texel de ~2 cm la „Înaltă”), una largă de ±260 m (±150 și ±600 m la „Ultra”) și trecere lină între ele. Așa, casele, stâlpii și copacii aruncă umbră până departe, nu doar în primii 45 m. Hărțile stau în fața camerei și sunt aliniate la texel, ca umbrele să nu „tremure” când mergi. La „Scăzută” rămâne o singură hartă.

Jocul se joacă pe calculator, cu tastatură și mouse. Versiunea pentru telefon (joystick-ul virtual și butoanele de pe ecran) a fost scoasă în V123; pe un ecran doar tactil, ecranul de start spune asta.

## Ce e „1:1” și ce e aproximat

* **Texturi reale din poze** (`tools/extract_textures.py`): fațada prispei și a verandei (fereastra albă, pălăria roșie, jaluzelele, ușa), peretele bej cu aerisirile, tabla acoperișului, ecranul de iederă al gardului (tăiat exact între bare, ca barele 3D să cadă peste cele din poză), placajul de piatră, zidul de piatră al vecinului, betonul, cornierul ruginit de la bordură și asfaltul (rectificat de sus din poza 1).
* **Dimensiuni**: estimate din poze folosind repere cu mărime cunoscută (lățimea Opel Corsa C = 1,65 m, BMW E90 = 4,52 m, înălțimea camerei ≈ 1,5 m, lățimea ușii). Poziția casei, a gardului, a stâlpului, a BMW‑ului și a Opel‑ului „PH 13 KLI”, a SUV‑ului, a gropii de canal și a marcajelor sunt puse după poze; eroarea e de ordinul zecilor de centimetri, nu măsurători cu ruleta.
* **Partea de sud** (pozele 6–10): Peugeot 508 gri „PH 77 XXS”, straturile cu plante (yucca, urechea‑ursului, arbuști) cu bordură de beton, zidul gri de vizavi cu tencuială reală din poză, soclu de piatră, coamă de țiglă, poarta mare de lemn și portița nr. 10 cu cutia poștală, platforma de beton, gardul vișiniu cu oțetarul, stâlpii cu lămpi LED pe partea de est, trecătorul cu sacoșa galbenă și dealul de la capăt cu râpa de lut.
* **Curtea** (pozele 11–14): prispa adâncă de ~2,5 m cu stâlpii de lemn și căpriorii la vedere, ușa verandei cu plasă, cele două trepte cu gresie și preșul „HELLO”, vaza de Horezu, ghiveciul pe suport de răchită, peretele cu placaj tip cărămidă și ușa de la capătul prispei, coșurile suspendate, setul de ratan, uscătorul de rufe, stratul cu bordură de beton, țevile galbene de gaz spre firida de lângă gard și grădina din sud cu gazon, bancă, masă cu față de masă, umbrelă și spalier.
* **Restul străzii și tot satul** vin din harta reală (secțiunea de mai sus): fiecare casă pe amprenta ei din OpenStreetMap, pe relieful real.
* **Câinii** (pozele 15–16): ciobănescul belgian negru (Groenendael) culcat pe gazon lângă stâlpii verzi ai sârmei de rufe, cu tufa de trandafiri și smocul de păiuș albastru din poză, și câinele mic roșcat cu urechi mari, stând la soare pe prispă lângă ușa verandei. Corpurile sunt sculptate din forme netede (câmp de distanțe, rețea „surface nets”), blana e din straturi de fire (lungă și culcată la ciobănesc, scurtă la cel roșcat); respiră și gâfâie, dau din coadă, întorc capul după tine, iar cu **E** îi mângâi. Tastele de vizualizare 15 și 16 sunt în lista din ecranul de start.
* **Strada din pozele 17–21**: acoperișurile sunt orientate după perspectiva din poze (coama perpendiculară pe stradă la casa albă cu coș, la casa înaltă cu șindrilă și la casa piersicie cu două etaje; coamă de-a lungul străzii cu fronton spre stradă la casa ocru de după poarta nr. 10), cu țiglă metalică maro unde apare în poze și tablă zincată deschisă la casa cu șindrilă, la anexa ei și la clădirea joasă de după gardul verde; fațadă din șindrilă de lemn gri-maronie; pe partea de vest: gardul vișiniu cu stâlpi turcoaz și poarta din plasă, stâlpul rotund cu baza vopsită albastru deschis, gardul verde-mentă pe soclu de piatră, apoi tabla vișinie; spre deal: tabla vișinie continuă până la gardul de scânduri maro din fața șopronului, STOP la colțul cu aleea (poza 17) și la intersecția în T (poza 19); scumpia (oțetarul) din fața casei cu șindrilă; râpa de lut de pe deal mutată la stânga axei, ca în poza 17. Mașinile sunt așezate ca în pozele 19–20 (mai noi decât poza 1, deci SUV-ul și hatchback-ul alb din poza 1 nu mai sunt pe dreapta): BMW Seria 1 (PH 71 GRK) la câțiva metri după Corsa, Ford Focus (PH 22 PXZ) urmat de încă două mașini pe acostamentul din stânga, un Golf IV albastru închis lângă gardul maro, o mașină roșie lângă STOP și un SUV alb după intersecție. Pozele 17–19 sunt făcute cu zoom 2x, așa că vederile lor folosesc același unghi de câmp (revine la normal când pleci din loc). Pozele 17–21 sunt în lista din ecranul de start (tastele 1–0 rămân pentru primele 10). Ce nu se poate verifica: numerele complete ale mașinilor acoperite în poze (Golf, Kuga) sunt generice, iar Golf-ul break BV 79 BNA din poza 21 nu e pus, pentru că ar sta exact în punctul de vizualizare 9.
* **Pozele 22–23**: casa nr. 111 (OSM way 264515510) e acum casa veche din poza 22: parter, tencuială gri decorativă cu model de puncte și romburi, acoperiș în patru ape din tablă ruginie; în față gard maro din șipci pe soclu de beton, poarta dublă și portița din cadru de oțel maro cu panou presat jos (plăcuțele 111 și vechiul 12), arbuștii cu flori mov și cireșul din dreapta porții; tabla vișinie începe după casă. Pe partea casei tale, după gardul vișiniu al vecinului: garajul vechi din lemn cu uși din tablă roșie, apoi gardul cu stâlpi placați cu piatră și panouri negre de oțel, cu buxuși și yucca pe spațiul verde; casa nr. 122 din spatele lui are țiglă metalică maro. Râpa de lut de pe deal are acum două zone golașe, câte una de fiecare parte a axei străzii, cu pădure între ele (pozele 17, 23). Mașinile ca în poza 23: Golf-ul și un hatchback argintiu (modelul exact, un Mercedes, nu există în joc) pe partea opusă, lângă tabla vișinie; Peugeot-ul „PH 77 XXS” a rămas la poarta ta, ca în pozele 6–7.
* **Crucea de pe deal (poza 24)**: la coordonatele trimise (45,1184046° N, 25,7037585° E), pe culmea de deasupra Străzii Măgurii, la ~526 m altitudine (120 m peste strada ta) și 1,9 km SV de casă; mutată 5 m de pe aleea pe care OSM o trece chiar prin punct. Nu are date publice (nu e în OSM și nici în lista crucilor înalte din România), așa că dimensiunile sunt măsurate din perspectiva pozei: ~10 m peste placă, brațe de ~6,2 m la 2/3 din înălțime, grinzi cu zăbrele de 0,8 m (4 țevi de colț, rigle la fiecare panou, diagonale în X pe toate fețele), 4 picioare înclinate, tiranți ruginii între brațe și coloană, placă de beton de ~6,2 × 6,2 m așezată în pantă. Orientarea: brațele sunt pe direcția 101,6°/281,6°, măsurată din poza 60, care o vede exact din profil de la ~95 m est (rezecție pe silueta dealului, vezi mai jos). Poza 24 e făcută spre NNV (~352°, umbra crucii cade în spate, soarele e în spatele fotografului), la ~20° de normala brațelor: brațul drept apare cu 21% mai lung. În jur e poiană fără copaci și fără stâlpi, ca în poză; tasta de vizualizare 24 e în lista din ecranul de start. **Relieful din spatele crucii**: în poza 24, în dreapta crucii, terenul coboară spre vale chiar de la marginea plăcii, iar în stânga urcă un deal împădurit. FABDEM, Copernicus GLO‑30 și GEDTM30 au acolo o cocoașă de 3–4 m la 30–60 m în spatele crucii (umărul dealului sau tufele pe care modelele de sol gol nu le scot), care ar ascunde valea. Pe sectorul în care poza vede valea (azimut 344–30°, până la 80 m, cu trecere până la 140 m), relieful față de cruce e luat din vechiul EU‑DEM, care are panta (`CROSS_BROW` în `geo/build_geo.py`). Dealul din stânga și locul din care e făcută poza 60 rămân pe FABDEM. Culmea e plană pe ~11 m în jurul plăcii: în poza 24, camera, aflată la 11 m, vede placa de sus, iar FABDEM cobora ~1,6 m până acolo.
* **Pădurile** (165 km², 64 % din hartă; înainte 107 km² din OSM): sunt luate din hărți de 10 m, nu din poligoanele OSM. Pe ortofoto se vede că OSM nu avea păduri întregi (de exemplu ~900 ha de pădure la sud de Breaza, la ~5 km NV de stradă, erau pajiște în joc). O celulă de 5 m e pădure când cel puțin două din trei hărți independente spun asta: Copernicus HRL Forest Type 2018, Copernicus CLC+ Backbone 2021 și harta națională a genurilor 2025. Se scot petele sub 0,1 ha și se umplu golurile sub 0,05 ha.
  * **Speciile** vin din harta genurilor (Keskes & Niță 2026): **fag 71 %** din suprafața pădurilor, **stejar/gorun 25 %**, salcâm 2,2 %, carpen 0,8 % ca specie principală, molid 0,35 %, pin 0,34 %, apoi plop, salcie și alte foioase. Rășinoasele sunt sub 1 %. Și cele două hărți Copernicus dau 0,5–0,7 % rășinoase, așa că petele de „amestec și pin negru” puse înainte peste tot erau greșite. Pe dealul de peste Prahova (pozele 7, 17, 23) datele dau 2–12 % rășinoase, ca în poze.
  * **Compoziția arboretului**: genul hărții are 88 % din arbori într-un arboret pur și 62 % într-unul dominat. Restul sunt însoțitori: genurile care conduc arboretele din jur (pe ~300 m) plus carpenul, care însoțește fagul și gorunul de deal aici (habitatele 91V0 „păduri dacice de fag” și 91Y0 „păduri dacice de stejar și carpen”), deși rar conduce un arboret. În medie, pe toată harta, ies ~54 % fag, ~24 % stejar, ~15 % carpen, ~5 % alte foioase (paltin, frasin, cireș, tei; desenate ca un carpen), ~1,4 % salcâm și ~0,4 % rășinoase. Ponderile însoțitorilor sunt o estimare, harta dă doar genul principal.
  * **Densitatea**: arboretele rare sunt rărite după densitatea coronamentului din Copernicus (2018). Sub ~80 % acoperire rămân proporțional mai puțini arbori.
  * **Subarboretul** (alun, păducel, corn) e rar sub fag, care face cea mai deasă umbră, și bogat sub stejar și salcâm. Puieții sunt din specia arboretului (fag tânăr sub fag, molid sub rășinoase).
  * **Tufărișurile** din afara pădurilor (CLC+ 2021 „plante lemnoase joase”, 94 ha: păducel, porumbar, măceș și arbori tineri pe pășunile vechi) au tufe de 3,5–6 m. Arborii izolați din câmp sunt puși doar unde densitatea coronamentului arată copaci (≥ 30 %).
  * **Arăturile**: textura de pământ arat e pusă doar unde CLC+ 2021 vede teren arabil (462 ha). Terenul marcat „agricol” în OSM (2 793 ha) e doar 15 % arat; ~40 % e fâneață sau pășune (iarbă în joc) și ~40 % are copaci.
  * **Livezile din OSM**: OSM are 4 096 ha de livezi și vii pe hartă, dar 80 % din suprafața lor e pădure după cel puțin două din cele trei hărți de 10 m (HRL 81 %, CLC+ 79 %, harta genurilor 69 %; densitate medie 64 %). Pe ortofoto, punctele verificate sunt pădure închisă, fără rânduri de pomi. Acolo rămâne doar pădurea. Înainte, pădurea și rândurile de pruni erau puse una peste alta. Pomii de livadă (32 500) rămân doar pe restul de 20 %.
  * **Salcâmul**: fâșia de pădure dintre DN1 și Prahova de la giratoriul Cornu (poza 37) nu e în harta genurilor, dar HRL și CLC+ o văd ca pădure de foioase (densitate 59–77 %), iar ortofoto o arată ca arboret tânăr. Primește genul celui mai apropiat arboret cartat, aici salcâm (la 140 m). O fotografie KartaView din iulie 2016 de pe DN1 confirmă fâșia: arbori cu coroane aerisite, înfrunziți până jos la margine. Salcâmul are acum frunze compuse (foliole eliptice pe rahis, verde‑gălbui) în locul frunzelor mici ale pomilor fructiferi, care îl făceau să pară uscat. La liziere are o formă mai joasă, ramificată de la ~2,5 m.
  * **Pomii fructiferi și sălciile** au acum o textură de frunze de două ori mai deasă (acoperire 20 % față de 10 %). În pozele tale de pe stradă (1, 7, 17, 23), pomii din curți au coroane pline, iar în joc păreau desfrunziți.
  * **Pomii din curți și de pe mal** sunt aceiași ca în V46 (același șir aleator, așezat cu pădurile din OSM, ca la potrivirea pozelor). Doar cei care cad în pădurile noi sunt scoși. Curțile și malurile pe care OSM le avea sub pădure, dar hărțile de 10 m le văd deschise, primesc pomi doar unde densitatea coronamentului arată copaci (≥ 10 % în curți, ≥ 30 % pe mal). La fel, gardurile și stâlpii sunt cei din V46.
  * **Limite**: harta genurilor e o clasificare din satelit (Sentinel‑2 + date de amenajament), cu erori mai mari la liziere și în arboretele amestecate. Nu deosebește gorunul de stejar (gen *Quercus*) și nu dă procentele însoțitorilor, care sunt estimate ca mai sus. 11,7 % din pădure (fâșii, pâlcuri și liziere din afara fondului forestier) nu apare în harta genurilor. Aceste celule iau genul celui mai apropiat arboret cartat, aproape toate de la sub 100 m (10,8 % din pădure); malurile râurilor iau salcie și plop. Regula e testată ascunzând o bandă de 30 m la marginea arboretelor cartate (golurile reale sunt tot la margini): ghicește genul în 76 % din cazuri. Genul cel mai des întâlnit pe o rază de 50–200 m ajunge la 73–76 %, dar pierde genurile rare, ca salcâmul și plopul (recall mediu pe genuri 0,16–0,21 față de 0,41). Locurile trasate de mână pe ortofoto (dealul crucii, pădurea din clipul IMG_0725) își păstrează conturul trasat.
  * **Copacii** nu mai sunt stocați: se generează în jurul tău dintr-un hash al celulei de 5,2 m (aceeași pădure de fiecare dată), deși (~330 de arbori/ha). Sunt fag cu scoarță cenușie, stejar, carpen, salcâm, plop, salcie, molid și pin negru. La liziere sunt foioase cu crengi până jos și molizi cu ramuri până la pământ, ca pădurea să arate ca un zid verde, nu ca un șir de stâlpi. Vârsta arboretelor variază pe suprafețe mari (arborete tinere și bătrâne). Aproape (140 m la „Înaltă”) sunt modele 3D cu umbre, cu subarboret și puieți (70 m), iar trunchiurile au coliziune. Până la ~1,1 km sunt imagini pre-randate. Mai departe pădurea e un „acoperiș” de coroane la înălțimea arboretului, colorat după Sentinel‑2, care coboară la liziere, drumuri și poieni. Solul pădurii e frunziș uscat pe pământ închis, cu puțin mușchi.
* **Asfaltul pe teren**: drumurile sunt benzi trase pe teren, iar terenul are celule de 5 m (1 m în zonele refăcute). Un audit pe toate drumurile din raza de 3 km a arătat unde iese terenul prin asfalt. Exista și în V46 (5 778 de segmente cu peste 6 cm) și nu venea din FABDEM. Două cauze:
  * de-a lungul drumului, vârfurile la 3,5 m tăiau cocoașele și marginile de debleu. Acum un pas se înjumătățește, până la ~0,4 m, unde terenul de la mijloc trece cu peste 1 cm de coardă;
  * peste lățime, o celulă de 5 m intra în profilul plat al drumului. Acum asfaltul urmează terenul (cel mult 30 cm peste nivelul axului) pe partea unde marginea intră cel mult 30 cm în teren; roțile rulează oricum pe teren. Unde marginea dă de un taluz mai înalt, partea aceea rămâne plată și taluzul o acoperă, ca înainte.

  La pasajul CF (pozele 25–29), zidurile, taluzurile și colțul din piatră sunt construite după poze peste marginile drumului din OSM, așa că acolo drumul rămâne ca înainte. Rezultat (V48 → V49): segmente cu teren peste asfalt cu peste 1 cm de la 11 693 la 2 824, cu peste 6 cm de la 5 749 la 1 873, la mijlocul drumului cu peste 3 cm de la 297 la 11. Cele rămase sunt la marginea taluzurilor înalte (drumuri adâncite, ziduri de sprijin, colțul de la pasaj).
* **Toate drumurile verificate, unul câte unul (V79)** (`src/geo/roadbed.js`, `src/geo/roads.js`, `tools/roads-audit.mjs`):
  * **Auditul.** `tools/roads-audit.mjs` reconstruiește fiecare din cele 3 669 de drumuri (950 km, 2,2 milioane de triunghiuri) exact cum le desenează jocul și măsoară, pe fiecare:
    * unde iese terenul prin asfalt și unde plutește marginea;
    * panta și cocoașele profilului;
    * suprapunerile cu alte drumuri;
    * ce stă pe carosabil: case, stâlpi, copaci, tufe, garduri;
    * cum arată de departe, la fiecare nivel de detaliu al terenului.

    Locurile cele mai grave le-am verificat apoi și la vedere, înainte și după.
  * **Ce era greșit și cum e acum:**
    * **Iarbă prin asfalt, în dinți de fierăstrău** (DN1, străzile pe coastă). Celulele de 5 m și 10 m ale terenului intrau în drum. Acum drumul se planifică înaintea terenului, iar nodurile grilei din jur se mută:
      * sub drum, terenul e umplut până chiar sub asfalt;
      * pe marginea dinspre vale, e adus la nivelul ei;
      * unde ieșea peste asfalt, e coborât (debleu).

      Lângă case terenul nu coboară sub soclu; acolo drumul urcă puțin, cel mult 40 cm, ca marginea unei străzi spre curte. Unde panta e prea abruptă pentru celulele de 10 m, de la marginea drumului coboară un taluz făcut din terenul însuși, cu același material și aceleași culori.
    * **De departe** (de la ~300 m), iarba acoperea bucăți întregi de drum. Nivelurile de detaliu ale terenului sunt acum coborâte la fel sub drumuri.
    * **Profilul urma zgomotul modelului de teren:** trepte de jumătate de metru la câțiva metri distanță, până la 40 % pe un drum județean. Acum e nivelat ca un drum construit:
      * media se face pe 8–25 m, după clasa drumului;
      * abaterea față de teren e de cel mult 0,3–1,2 m, iar lângă case de 10–25 cm;
      * capetele, intersecțiile și zonele refăcute de mână rămân pe teren.
    * **Intersecții:** drumul mic stătea până la 0,5 m peste sau sub cel mare, iar acostamentele de pietriș treceau peste asfaltul vecin. Acum drumul mic se racordează la nivelul celui mare, cu o trecere pe 10 m, iar acostamentele intră sub asfalt.
    * **DN1:** cele două sensuri se suprapuneau, cu marcaje și dungi de pietriș în mijlocul benzii. Axele erau la 6–7 m, iar fiecare sens avea 8 m; unde OSM pune „4 benzi”, chiar 15 m. Acum fiecare sens are 2 benzi, ca în pozele de la Etu, iar sensurile se despart cu 0,6 m (128 de drumuri mutate).
    * **Erori de date:** o stradă cu „21 de benzi” (55 m) are acum 5,6 m, iar cele 96 de drumuri care treceau de marginea hărții sunt tăiate la ea.
    * **Case pe drum (384):** unde linia OSM trece prin colțul unei case, drumul se mută sau se îngustează pe lângă perete (540 de drumuri), de exemplu pe Strada Cireșului, lângă start. Au rămas 27, unde drumul trece chiar prin clădire (pasaje sub blocuri, copertina benzinăriei); acolo e lăsat ca în OSM.
    * **Pe carosabil stăteau** 510 stâlpi de iluminat și electrici, 52 de stâlpi ai liniilor cartate, 384 de copaci și 685 de tufe de pădure. Stâlpii sunt mutați pe margine, iar copacii și tufele nu mai cresc pe drum.
    * **Mașinile și jucătorul calcă pe suprafața drumului,** nu pe terenul de sub el.
  * **Rezultatul**, măsurat de același audit:

    | Problemă | Înainte | Acum |
    | --- | --- | --- |
    | Teren peste asfalt (> 2 cm) | 89 906 m² | 2 329 m² |
    | Teren peste acostament | 17 694 m² | 902 m² |
    | Drum acoperit de teren la 300–600 m | 105 689 m² | 2 910 m² |
    | Drum acoperit la 1–2 km | 293 517 m² | 15 760 m² |
    | Drum acoperit, harta mare (> 3 km) | 774 572 m² | 15 761 m² |
    | Trepte de peste 5 cm la intersecții | 8 982 m² | 3 378 m² |
    | Acostament peste asfaltul altui drum | 4 880 m² | 962 m² |
    | Drumuri cu salt de pantă > 15 % pe 4 m | 482 | 230 (mai ales poteci și drumuri de câmp, care urmează terenul) |
    | Case / stâlpi / copaci și tufe pe carosabil | 384 / 562 / 1 069 | 27 / 14 / 0 |

  * **Costul:** ~4 s în plus la încărcare, pe mașina de test fără placă video. Cea mai mare parte o ia aducerea terenului sub drumuri (~3 s), iar planificarea drumurilor se făcea și înainte, doar mai târziu. Taluzurile adaugă 318 000 de triunghiuri, față de 2,2 milioane cât au drumurile, și apar doar unde golul trece de 10 cm.
* **Fără stâlpi în mijlocul drumului (V80)** (`src/geo/roadbed.js` postSpot, `src/geo/props.js`, `src/geo/grigorescu.js`):
  * **Stâlpii generați:** de iluminat și electrici de pe străzi, stâlpii liniilor cartate și pilonii de 110 kV.
    * Un stâlp care cade pe un drum e mutat pe marginea lui, ca în V79.
    * Dacă nici acolo nu are loc, e scos, iar firele se întind direct până la stâlpul următor. Asta se întâmplă când stâlpul cade în mijlocul unei intersecții, cu drumuri de jur împrejur, sau în spațiul îngust dintre cele două sensuri ale unui drum cu benzi despărțite, cum e DN1.
    * Au fost scoși 38. Niciun stâlp generat nu mai stă pe carosabil sau între sensuri.
  * **Felinarele-glob de pe promenada de la baza sportivă (Grigorescu):** cele trei care cădeau pe drumul de serviciu și pe alee nu mai sunt puse.
  * **Drumurile refăcute după poze sunt respectate.** În V79, despărțirea sensurilor DN1 și ocolirea caselor mutaseră și carosabilele măsurate manual (Cornu, Etu, Păstrăvăria, Măgurii, Pițigaia), iar lămpile solare de la Cornu ajunseseră pe carosabil.
    * 52 de drumuri, cu secțiunea stabilită de module (lățime, borduri, refugii), rămân acum exact cum le-au făcut acestea.
    * Alte 10, mutate de module doar pe porțiuni (de exemplu Strada Gării la pod), își păstrează porțiunile acelea; în rest sunt reparate ca oricare drum.
  * **Rezultat:** pe carosabil mai stau doar 3 stâlpi, toți lămpi solare de la Cornu, pe refugiul și insulele din poza 37.
* **Clădirile, încă o dată după toate pozele (V81)** (`src/geo/buildings.js`, `src/geo/geotex.js`, `geo/build_geo.py` OVERRIDES, `geo/sync_overrides.py`, `src/config.js`):
  * **Cum am lucrat:** am refăcut toate cele 20 de poze care mai există în proiect (1–10, 15–24) la rezoluția lor întreagă, cu decupaje pe fiecare casă. Am randat jocul din aceleași puncte, cu unghiul de vedere al telefonului (obiectivul 1×: ~67° pe înălțimea pozei; 2×: ~37°), și am pus pozele una lângă alta.
  * **Ce au toate casele din poze și lipsea din joc** (acum pe toate clădirile cu acoperiș înclinat din jurul străzii):
    * **Streașina adevărată:** scândura frontală (sacul) pe marginea acoperișului și pe frontoane, plus lambriul de dedesubt, de la perete până la margine. Culorile sunt numărate pe poze: scânduri băițuite maro închis ~50 %, brad lăcuit ~15 %, alb ~15 %, tabla acoperișului îndoită peste margine ~20 %.
    * **Jgheaburi și burlane** cu cotul de sub streașină: zincate ~40 %, maro ~30 %, albe ~10 %. Casele vechi (~20 %, ca nr. 111 din poza 22) nu au.
    * **Streașina mai adâncă:** 0,5–0,8 m, cât se vede în poze (înainte 0,45 m peste tot).
    * **Coșurile** au capul de cărămidă în trepte și placa de beton (pozele 1, 18).
    * **Ramele ferestrelor:** maro, ca lemnul, la cam o treime din case (pozele 2, 3–6, 17). Restul au PVC alb, ca până acum.
    * **Frontoanele** caselor mai noi, la ~un sfert din ele, sunt îmbrăcate în scânduri (pozele 21, 23).
  * **Cât costă:** detaliile se pun pe casele dintr-o rază în jurul străzii, după calitate: 600 m la Scăzută, 1,2 km la Medie, 2 km la Înaltă și 3 km la Ultra. Casele fotografiate le au oricum. Am măsurat la Medie: ~88 de mii de triunghiuri în plus (~12 MB), adică sub 0,5 % din cele 23,6 milioane ale scenei. Jgheaburile și burlanele nu se mai desenează de la 600 m, unde nu se mai văd, iar scândurile de la 1,5 km.
  * **Casă cu casă, după poze:**
    * **Casa albă de vizavi (pozele 1–2):** streașină cu lambriu maro, ferestre cu rame maro, burlan zincat, țeava galbenă de gaz pe fațadă (înainte era doar pe varianta fără hartă), acoperiș în patru ape la ~22°.
    * **Casa albă cu acoperiș mare de tablă deschisă (poza 1, dreapta):** acum e albă, cu acoperiș deschis la culoare în patru ape și burlan alb.
    * **Casa înaltă cu coș de cărămidă (pozele 1, 18, 20):** fronton spre stradă la ~38°, streașină de 0,8 m cu lambriu alb, jgheab închis la culoare. Coșul e pe panta de sud, spre spate, nu pe coamă.
    * **Casa cu șindrilă (pozele 1, 19, 20):** acoperiș aproape plat (~15°), streașină de 0,9 m cu lambriu maro, fronton din scânduri.
    * **Clădirea de tablă din spatele gardului mentă (pozele 18–20):** conturul din OSM are 17 × 20 m. Cu acoperiș în două ape, avea spre stradă un fronton de 20 m, înalt de 3 m, ca o hală, pe care pozele nu-l arată. Acum e joasă (streașina la 2,7 m), în patru ape la 14°, cu tablă pe margini și jgheab maro.
    * **Casa de la poarta nr. 10 (pozele 8, 21):** acoperișul de țiglă metalică ciocolatie coboară la 2,7 m, ca în poză (înainte zidul galben era cât un etaj în plus), la ~35°, cu frontoane din scânduri maro. Galbenul e mai stins.
    * **Casa nr. 111 (poza 22):** tencuiala decorativă e gri închis, nu gri deschis, iar tabla veche e maro-ruginie, nu roz. Fără jgheab, cu lambriu închis la culoare. Măsurat pe randare, din același punct: acoperișul iese #796663 față de #807772 în poză (înainte #866c65), iar peretele #4c514d față de #424347 (înainte #6a6f6a).
    * **Casa nr. 122 (pozele 6, 23):** fronton spre stradă cu lambriu de brad lăcuit, țiglă metalică maro, ~35°.
    * **Casa crem cu țiglă antracit (poza 23, dreapta):** fronton spre stradă, scânduri închise la culoare.
    * **Casa piersicie de la capătul străzii (poza 17):** acoperiș abrupt (~42°) de țiglă metalică ciocolatie, nu roșie și aproape plat. Rame și burlane maro, piersiciul mai prăfuit.
  * **Culorile noi** (piersiciu prăfuit, galben muștar stins, gri închis decorativ, țiglă ciocolatie, tablă veche ruginie) sunt potrivite comparând pozele cu randările jocului din aceleași puncte. Paleta veche rămâne pentru casele din celelalte poze, care sunt potrivite deja pe ele.
  * **`geo/sync_overrides.py`** copiază tabelul cu aspectul caselor fotografiate (`OVERRIDES` din `build_geo.py`) în `assets/geo/geo.json`, fără refacerea hărții (aceea cere descărcările brute OSM/DEM). Scriptul se oprește dacă s-ar schimba ceva ce harta are deja încorporat: mutarea conturului, tipul clădirii, forma acoperișului.
  * **Ce n-am schimbat și de ce:**
    * **Pozițiile caselor rămân cele din OSM** (cu mutările făcute anterior după poze). Am încercat să le triangulez din pozele 1, 18 și 20, dar camerele sunt prea aproape una de alta (~9 m) față de case (15–40 m). La câteva grade de eroare de direcție, intersecțiile ieșeau în stradă sau la 20 m distanță, deci nu sunt o măsurătoare.
    * Pentru casa piersicie, mărimea ferestrei din poza 17 o pune la 45–55 m de cameră, iar jocul o are la ~40 m. E un indiciu, nu o măsurătoare sigură, așa că n-am mutat-o. Nici corpul ei din față, mai jos, cu acoperiș separat, nu e făcut: amprenta din OSM e un singur dreptunghi.
    * **Vederile 6 și 18** (tastele pozelor) nu stau exact unde a fost făcută poza. Vederea 6 e în curte, în spatele porții, iar 18 e rotită cu ~10° spre stânga, așa că strada nu intră în cadru. Le-am lăsat așa; e o problemă de cameră, nu de clădiri.
  * **Pozele 11–14 și 25–86 nu mai sunt în proiect** (doar descrierile lor, din versiunile trecute). Dacă le trimiți din nou, le iau și pe ele la fel.
* **Pasajul CF de pe DJ100E, lângă Strada Gării (pozele 25–29, capturile tale de Street View de la 45,12956° N, 25,71549° E)**: DEM‑ul de 25 m netezește rambleul căii ferate, așa că pe ~400 m în jurul pasajului rambleul e refăcut din gabaritul de pe indicator (3 m; tablierul la 3,4 m deasupra drumului, grosime ~1 m, liniile la ~4,4 m peste carosabil), cu pante de 1:1,5 și fără să atingă străzile. În jurul deschiderii terenul e refăcut la 1 m (celulele de 5 m sunt decupate), ca să existe pereți verticali: culee din piatră sub tablier, aripi din piatră evazate spre drum, cu vârful coborând spre capete și taluz înierbat deasupra, tablier de beton cu rigidizări galbene, grindă cu dungi alb‑negru, indicatorul „3 m” pe ambele fețe și balustradă zincată; pe partea de nord‑vest trotuar cu bordură vopsită alb‑negru, balustradă galbenă și brâu alb pe perete. Drumul prin pasaj e nivelat între capete (DEM‑ul lăsa o cocoașă). Tot din capturi: zidul jos din piatră care rotunjește colțul și borna „21 DJ 100E”, tuiele de pe taluzuri, stâlpii înalți de iluminat cu ghivece de mușcate pe Strada Gării, trecerile de pietoni, trotuarul înălțat cu zid de piatră, balustradă și mușcate spre pasaj, magazinul „SHOPPING Oana” (amprenta OSM tăiată în corpul cu fronton și acoperiș de țiglă metalică roșie și aripa joasă cu copertină roșie) și Blocul 19 cu acoperiș de țiglă. Fără gardurile generate în zonă. Capturile nu sunt incluse în proiect (sunt imagini Google); le-am folosit doar ca referință vizuală.
* **Podul DJ100E peste Prahova, între Poiana Câmpina și Câmpina (pozele 30–32, capturile tale de Street View de la 45,1291427° N, 25,7187383° E)**: podul din OSM (way 17505165, 173 m) are acum tablier propriu (`src/geo/bridge.js`), ușor bombat (0,75 m) între culee: carosabil de 7,5 m cu linie continuă, pe partea de amonte parapet de beton cu blocuri înalte de 1,25 m și crestături de 0,45 m (talpă înclinată spre drum) și trotuar înălțat de 1,8 m, pe partea de aval parapet vopsit în blocuri galben/negru, pasarelă de 1,1 m și stâlpi zincați cu braț curbat, care poartă și cele 4 conductoare de joasă tensiune (legate la câte un stâlp de beton pe fiecare mal); balustrade cu stâlpi pătrați la 2,4 m, bare verticale la 13 cm și panouri alternativ galben decolorat și negru / ruginit. Dedesubt: 5 grinzi prefabricate pe deschidere, pile‑lamelă cu capete rotunjite la ~27 m (una pe zona mediană a DN1, care trece pe sub pod cu cele două căi) și culee. Pe imaginile aeriene (folosite doar pentru măsurători, nu sunt incluse) am poziționat canalul betonat de pe malul vestic, de la priza de lângă prag, pe sub pod, până la vărsarea în râu (în trepte, cu apă), pragul de beton de ~190 m amonte (cu spumă unde deversează firul apei) și poiana dintre canal și stadion; în jurul podului albia de ape mici e îngustată la ~10 m, restul e prundiș, ca în poza 32. Aproximat: poziția pilelor (nu apar pe nicio imagine), secțiunea exactă a canalului și a pragului. Tot acum: sub orice pod mașinile și pietonii rămân pe drumul de jos (înainte „săreau” pe tablier), coliziunile mașinilor cu zidurile, pilele și gardurile de pe hartă țin cont de cota lor (sub cota 0 erau ignorate), iar atingerea razantă a unui zid/parapet frânează prin frecare (μ 0,5), nu mai oprește mașina pe loc.
* **Strada Nicolae Grigorescu (DJ100E) în Câmpina, după pod (pozele 33–35, capturile tale de Street View de la 45,1293068° N, 25,7207781° E)** (`src/geo/grigorescu.js`): înainte, toată zona era pădure. Acum, după OSM și imaginile aeriene (folosite doar pentru măsurători), acolo sunt: **baza sportivă** (terenul mic de fotbal cu gazon sintetic, linii și porți, două perechi de terenuri de tenis din zgură cu linii și fileu, perechea din mijloc sub un dom alb gonflabil), fiecare teren nivelat ca terasă la media colțurilor (DEM‑ul de 25–30 m le înclina cu 6–7 m) și înconjurat de zid alb de sprijin, plasă verde de vânt și plasă de sârmă, cu stâlpi de nocturnă zăbreliți la colțuri; **triunghiul cu iarbă** dintre Str. Nicolae Grigorescu și Str. Plevnei, cu buldoexcavatorul galben, indicatorul turistic maro (textul nu se citește în captură, am pus cele două muzee memoriale din Câmpina) și mașina argintie parcată lângă zid; **trotuarul** cu bordură pe partea dinspre baza sportivă și parc, stâlpii de beton cu rețeaua de joasă tensiune, lămpile stradale, bordura și zidul jos de la piciorul versantului împădurit; **poarta Seva Parc** (stâlpi și arc alb cu inscripția, canaturi cu model de ramuri, panou lateral), gardul închis la culoare și șirul de tuia înalte; **Parcul Curiacul** de lângă Lacul Curiacul: peluză, gard decorativ cu model de dreptunghiuri, tuia, lămpi‑glob și bănci pe alee, coșul de gunoi verde de la bordură; copacii parcului rămân. Aproximat: nivelul exact al teraselor, pozițiile stâlpilor, lămpilor și tuiilor.
* **DN1 (E60) la sensul giratoriu de la Cornu (pozele 36–37, capturile tale de Street View de la 45,1398295° N, 25,7098525° E)** (`src/geo/cornu.js`): în OSM cele două sensuri ale DN1 dinspre Câmpina sunt desenate prea aproape (linia benzilor spre giratoriu trece prin mijlocul zonei hașurate), așa că, după imaginea aeriană (folosită doar pentru măsurători), benzile sunt mutate la secțiunea reală: zona hașurată cu bordură și trotuar din dale roșii spre drumul de serviciu, cele două benzi, refugiul de 2,5 m din dale roșii care începe în dreptul restaurantului și se lărgește în insula de separare de la giratoriu, sensul spre Câmpina și parapetul de beton (profil New Jersey) pe margine. La giratoriu: insula centrală (gazon, inel de pavele, panoul cu săgeți roșu‑alb, indicatorul „ocolire pe dreapta”, stâlpii roșu‑alb), insulele de separare din dale roșii pe toate brațele, indicatoarele „cedează trecerea” + „sens giratoriu”, săgețile de pe benzi și linia de cedare, lămpile solare; benzinăria Rompetrol (clădirea din OSM era de fapt copertina: acum copertină pe stâlpi, pompe, totem cu prețuri), terasa restaurantului cu steagul DORNA și molizii, panoul publicitar alb de pe partea cealaltă. Aproximat: forma exactă a insulelor pe brațele fără poze; prețurile de pe totem nu se citesc în captură, așa că panourile de prețuri sunt goale.
* **Benzinăria Etu Oil & Gas de pe DN1, la Cornu de Jos (pozele 38–39, capturile tale de Street View, Plus Code 4MXW+GH3 = 45,14876° N, 25,69642° E)** (`src/geo/etu.js`): în OSM fiecare sens al DN1 are aici `lanes=4`; în poze sunt 2 benzi pe sens, așa că fiecare cale are acum 7,6 m, cu parapet New Jersey cu catadioptri roșii pe mijloc, indicatorul „80” și „ocolire pe dreapta”. **Banda de decelerare** din asfalt de-a lungul DN1, cu săgeata de viraj (în OSM ambele intrări porneau din axul drumului, cea nordică marcată beton), din care se desprinde intrarea în curte; **insula cu iarbă** și bordură dintre ea și benzinărie, cu **totemul Etu** (logo, cele 5 prețuri din captura din noiembrie 2023: Diesel 7,58, Super Diesel 8,09, Benzină Standard 6,95, TOP Premium 7,50, GPL Auto 3,60, pictogramele de servicii), tufele tunse și indicatoarele albastre „înainte” de la capătul insulei; **curtea din pavele** cu săgeți roșii; **copertina** (clădirea din OSM era de fapt copertina: acum acoperiș pe stâlpi cu banda roșie și siglele Etu, panouri solare deasupra, 3 insule de pompe, magazinul cu vitrină și perete albastru dedesubt); pavilionul de sticlă cu dom; **clădirea de birouri** albă, pe 3 niveluri, cu benzi albastre, și șirul de molizi din fața ei. Curtea (după imaginea aeriană, folosită doar pentru măsurători) nu mai e pădure: iarbă și spațiu deschis, iar pajiștea de la sud își păstrează copacii răzleți. Aproximat: poziția totemului, a indicatorului „80” (nodul din OSM e pe o îmbinare de segmente; l-am pus unde apare în poza 38) și a molizilor, forma exactă a copertinei și a magazinului, parcările (acum iarbă). Tot acum, pe toată harta: marcajele nu se mai întrerup unde două segmente OSM ale aceluiași drum se continuă cap la cap (doar la intersecțiile reale).
* **Strada Pițigaia (DC117), la gura ulicioarei spre est (pozele 40–41, pozele tale de la 45,1229934° N, 25,7157007° E)** (`src/geo/pitigaia.js`): ambele poze privesc în sus pe stradă, spre sud-vest (drumul urcă ~11 %). Pe imaginea aeriană (folosită doar pentru măsurători) carosabilul e cu ~2 m spre sud-est față de linia din OSM și are ~5 m lățime, așa că tronsonul de ~155 m (plus primii 24 m ai ulicioarei) e mutat acolo, împreună cu stâlpii și gardurile de pe margini. Drumul e refăcut din **dale de beton turnat** pe două rânduri, cu rosturi umplute cu bitum la 4,3–5,7 m, fisuri, reparații și margini ciupite (în OSM scrie asfalt). Gura ulicioarei e lărgită, fără borduri. **Pe dreapta (poza 40):** fâșie de iarbă, trotuar de beton de 1 m (ridicat cu 7 cm), gardul de fier cu vârfuri de suliță al casei nr. 857 (acoperiș de tablă ruginită) pe soclu de beton, cu poartă, portiță și plăcuța cu numărul. Numărul e cel din OSM, fiindcă în poză nu se citește sigur. Mai sunt dulapul galben al regulatorului de gaz cu țevile, gardul de scânduri închis la culoare, tufele din spate, pomul cu trunchiul văruit și firul de branșament de la stâlp la un catarg din curte. **Pe stânga (poza 41):** șanțul cu buruieni (adânc de 36 cm, terenul refăcut la 1 m), podețul de beton cu tub la intrare, gardul din panouri de plasă zincată cu poartă dublă, lotul năpădit de buruieni cu casa veche cu țiglă (nr. 892) și șopronul de lemn cu tablă ruginită, plus cutia albă de contor pe stâlpiș. Acoperișurile caselor din jur sunt colorate după imaginea aeriană. Aproximat: pozițiile porților, ale cutiilor și ale șopronului, înălțimea buruienilor. Oamenii din poze nu sunt modelați.
* **Strada Măgurii (pozele 42–45, capturile tale de Street View: prima de la 45,1270483° N, 25,7122588° E, celelalte din septembrie 2022 de la Plus Code 4PG7+624 = 45,12551° N, 25,71258° E)** (`src/geo/magurii.js`). **Poza 42, DJ100E la Aleea Croitorului:** troița de pe colț (soclu, stâlpi de lemn, icoana pictată, acoperiș de tablă în două ape cu cruciuliță), stâlpul de beton cu oglinda convexă, plăcuța străzii și semnul de parcare, panoul cu săgeți roșu‑alb, bordurile vopsite în alb pe colțul rotunjit, capacele de canal, iar vizavi poarta albă din lamele, panourile verzi de plasă și țeava galbenă de gaz. **Pozele 43–45, Strada Măgurii la gura Străzii Tulburii:** pe imaginea aeriană (folosită doar pentru măsurători) carosabilul e cu ~2,3 m spre est față de linia din OSM, așa că tronsonul de ~185 m e mutat acolo, împreună cu stâlpii și gardurile de pe margini; capătul Străzii Tulburii urmează intersecția. Asfaltul e vechi, cu fisuri colmatate cu bitum și petice; bordurile sunt vopsite în alb și gri, iar trotuarele sunt înguste. La nord de intersecție: pe vest fâșia de asfalt crăpat, **canalul de beton cu apă** (terenul refăcut la 1 m sub el), stâlpii ruginiți cu vârful îndoit, sârmele și plasa împletită spre pajiște; pe est zidul scund cu gardul verde din bare, apoi gardul viu. Canalul intră sub intersecție printr‑un tub cu balustradă verde din țeavă, lângă curtea cu pietriș și stivele de piatră. La colțul de după Strada Tulburii e gardul verde din tablă. La sud (drumul urcă ~10 %): pe vest trotuarul, gardul verde din tablă cutată, poarta și gardul din lamele gri, casa albă cu acoperiș roșu (nr. 704); pe est **bordura din blocuri de piatră**, șanțul de pământ cu buruieni, podețul de beton spre poartă și **gardul maro din tablă trapezoidală**. Mașinile din poze sunt parcate la locurile lor: hatchback‑ul gri și sedanul închis la culoare lângă bordura de est, SUV‑ul argintiu pe pietriș. Acoperișurile caselor din jur sunt colorate după imaginea aeriană și după poze. Aproximat: poziția troiței și a semnelor (pozele nu au o coordonată pentru fiecare), textul de pe plăcuța străzii (se citește doar că e o plăcuță albastră; am scris numele aleii de pe colț, din OSM), locul exact al porților, stivelor și mașinilor.
* **Strada Gării: Parcul Triumf, Stadionul Fortuna, zidul de sub calea ferată și gara (pozele 46–50, din mașină: 46–47 la 45,12911° N, 25,71685° E; 48 la 45,12988° N, 25,71492° E; 49–50 la gara Poiana Câmpina, 45,13241° N, 25,71193° E)** (`src/geo/gara.js`). **Pozele 46–47:** pe dreapta, trotuarul cu bordură și gardul scund de plasă cu stâlpi albi al Parcului Triumf, panoul alb „PARC TRIUMF POIANA CÂMPINA” pe doi stâlpi, plopul înalt și brazii tineri, locul de joacă (covor de cauciuc, balansoare portocalii, căluți pe arc, bănci, coș roșu) și felinarele cu glob alb; pe stânga, șantierul împrejmuit cu plasă verde de ~2 m, panoul albastru al proiectului (textul nu se poate citi în poză, așa că e redat doar ca benzi), discul alb pe stâlp, plopii și trunchiul retezat. La poarta Stadionului Fortuna: turnul cu patru stâlpi de beton (~10 m, capete de cărămidă și lămpi mici), poarta albă din bare, zidul de piatră cu grilaje mici spre nord-vest, care se apropie de drum (pe imaginea aeriană platforma are ~22 m lângă poartă și ~13 m la capăt), copacii cu trunchiul văruit, brazii din spatele zidului, platforma asfaltată cu separatorul îngust cu borduri și stația de autobuz la capătul zidului. **Poza 48:** terasamentul căii ferate se termină în zidul de sprijin din piatră cu graffiti (terenul e refăcut ca treaptă verticală: jos la nivelul trotuarului, sus la nivelul căii ferate), cu o locomotivă albastru-alb pe linia de garare de lângă zid (terenul de sus rămâne la cota liniei, ca șinele să nu se miște); pe stânga pinii cu trunchiul văruit pe fâșia de iarbă, bordurile vopsite alb-negru pe ambele părți, trotuarele; pe dreapta șirul de tuia, copacii mari și stâlpii înalți de iluminat. **Pozele 49–50:** clădirea gării cu etaj, din cărămidă roșie cu acoperiș de țiglă, gardul de tablă gri, insula cu borduri dintre Strada Gării și bucla stației de maxi-taxi, cu brazii înalți pe pozițiile copacilor din OSM, semnele de sens interzis și de acces interzis, stâlpii de iluminat, catargul LED cu două brațe la bordura parcării dintre insulă și strada laterală, mașinile parcate în parcare, în fața insulei și de-a lungul ei, bradul mare din fața gării (poza 50 e făcută chiar la coordonată, pe lângă insulă, cu mașini parcate pe ambele părți). **Unde stă camera:** pozele sunt făcute cu obiectivul ultra-wide al telefonului (~90° pe lățime, cât cadrul jocului la fov 59), așa că pozițiile vederilor 46–50 sunt calculate din distanțele și unghiurile unor repere cunoscute din cadru (panoul, turnul, locomotiva, bradul, stâlpul LED): 46 la ~27 m înainte de panoul parcului, 47 chiar la coordonată, cu mașina virând spre platforma stadionului, 48 la coordonată, 49 la ~10 m înainte de intersecția cu bucla, 50 la coordonată. Aproximat: poziția exactă a panourilor, a stâlpilor și a mașinilor, modelul locomotivei (e o formă generică, nu un model anume), textul panoului de proiect.
* **Strada Gării la castelul de apă al gării (pozele 51–53, la 45,13282° N, 25,71127° E, din mașină spre nord-vest, apoi la intrarea în curte)** (`src/geo/castel.js`). Clădirile nu sunt în OSM, așa că amprentele sunt măsurate pe imaginea aeriană Bing (z19, doar pentru măsurători), iar înălțimile și detaliile din poze. **Castelul de apă:** puț octogonal din cărămidă roșie (~7,6 m) cu ferestre în arc pe două niveluri, brâu și consolă, casa rezervorului octogonală din scânduri suprapuse vopsite gri-verde, decolorate, cu trapă și ferestruici, streașină și acoperiș piramidal de tablă gri cu jgheab și burlan (~18 m în total), lângă el clădirea de cărămidă cu acoperiș maro. **Postul de transformare** de la marginea drumului: tencuială crem, rugoasă, două uși duble de tablă gri, găuri de aerisire, placa groasă de beton cu streașină. **Gardurile:** tablă cutată gri spre sud-est (cu cutiuța albă), tablă perforată între post și castel, plăci de beton prefabricate spre nord-vest. **Curtea** cu pietriș, semnul de acces interzis și **clădirea cu trei etaje** cu benzi de cărămidă roșie și tencuială crem, etajul de sus din cărămidă cu grilaje mici, ușa cu grilaj, aparatele de aer condiționat. Pe partea cealaltă: fâșia de pietriș pentru parcare cu blocurile de beton vopsite și bradul argintiu mare. Mașinile din poze sunt parcate pe ambele părți (Opel Corsa vișiniu, Renault albastru, Skoda și VW închise, cele de lângă gardul de beton). Aproximat: înălțimea exactă a castelului și a clădirii cu dungi (estimate din poze), clădirea de cărămidă de lângă castel (se vede doar acoperișul pe imaginea aeriană), numărul de ferestre, poziția exactă a mașinilor.
* **Intersecția DJ100E cu Strada Dimitrie Gusti și brațul de est al Străzii Centru, cu monumentul (poza 54, la 45,12858° N, 25,71276° E, din mașină, pe Strada Centru dinspre sud-est)** (`src/geo/monument.js`). OSM desenează intersecția ca un triunghi de bretele cu sens unic, cu iarbă la mijloc; pe imaginea aeriană Bing (z19, doar pentru măsurători) triunghiul e asfaltat, cu o insulă rotundă de ~3,6 m rază în jurul monumentului, iar carosabilul DJ100E trece pe lângă ea spre nord-vest (vârful din mijloc al axului e mutat cu 1,6 m, ca banda să nu treacă prin insulă). În joc: asfaltul pe tot triunghiul, insula cu bordură, iarbă, gardul scund negru și tufe tunse, coloana înaltă de piatră (soclu în două trepte, fus pătrat de ~5,6 m, cornișă, piesa închisă la culoare din vârf și placa), insulița cu indicatorul văzut din spate, gardul negru cu panouri arcuite din stânga, stâlpii de iluminat cu braț și mașina albă parcată la bordură. Aproximat: forma exactă și inscripțiile monumentului (în OSM apare doar ca „monument”, iar în poză se vede de departe, în contra-lumină), fața indicatorului (se vede doar spatele), poziția exactă a stâlpilor.
* **Strada Toma Cantacuzino, coborârea cu parapete prin pădure (poza 55, la 45,13278° N, 25,70670° E, din mașină, la vale spre nord-est)** (`src/geo/cantacuzino.js`). La coordonata din poză, imaginea aeriană Bing (z19, doar pentru măsurători) și OSM arată case chiar la marginea drumului, pe dreapta; cadrul din poză (pădure deasă pe ambele părți, fără case) se potrivește cu porțiunea imediat de dedesubt, unde drumul intră în pădure (~50 m mai jos), așa că vederea e pusă acolo. În joc: parapete metalice tip W pe ambele părți (lisă zincată, patinată, pe stâlpi la 2 m, capete coborâte în pământ, cu coliziune), linie continuă pe mijloc pe toată porțiunea (`solidAt` în `roads.js`), copaci și tufe dese chiar în spatele parapetelor, fără gardurile generate; jos, casele unde drumul cotește. Aproximat: capetele exacte ale parapetelor, speciile și poziția fiecărui copac, locul exact al pozei.
* **Strada Toma Cantacuzino, curtea veche cu hala dezafectată și bifurcația cu rezervorul (pozele 56–57, la 45,13451° N, 25,70569° E, din mașină, spre nord-vest, la vale)** (`src/geo/hala.js`). Nimic din pozele acestea nu apare în OSM. Hala (două travei, ~51 × 31,5 m, perpendiculară pe drum), rezervorul rotund (raza exterioară ~5,3 m, măsurată pe marginea umbrei lui), rampa de beton și grămada de pietriș sunt măsurate pe imaginea aeriană Bing (z19, doar pentru măsurători). Pozele sunt făcute cu obiectivul principal (1×), deci vederile au fov 32. Camerele sunt puse din perspectivă: în poza 56 hala, de la blocul alb până la colțul îndepărtat, ocupă ~32° din cadru, iar în poza 57 rezervorul pare cât ar fi la ~50 m. Modelul de teren urcă ~7 m sub hală, dar în poză zidurile ei stau la același nivel, așa că amprenta halei e nivelată în pantă. În joc: gardul din plasă cu trei fire de sârmă ghimpată (stâlpi de beton cu capete îndoite spre nord-vest de poartă, țevi spre sud-est), poarta în două canaturi în capul rampei și bordura joasă de pe o latură, portalul zăbrelit din spatele gardului (~12 m, ~9 m înălțime, după picioarele lui din poză), stâlpii de beton cu linia lor; hala, cu ziduri de 2,4 m din cărămidă silico-calcară albă, stâlpi zăbreliți, ferme, grinzi și pane fără acoperiș, plus blocul alb de la capătul dinspre drum. La bifurcație: rezervorul din beton turnat (~7,5 m), cu stuf și buruieni în jur, grămada de pietriș din fața lui, bordura de beton a bretelei, parapetul scurt pe timpanul de beton, gardul curții pe soclu de boltari de-a lungul bretelei, cu magazia în spate, stâlpul cu semnul de avertizare și desișul din dreapta. Drumul nu are marcaje aici, ca în poze. Zidul alb și stâlpul generate procedural în fața rampei au fost scoase. Aproximat: poziția exactă a portalului și a porții, înălțimea rezervorului, detaliile structurii halei, magazia; mașinile din poze erau în mers, așa că nu sunt puse.
* **Capătul Străzii Toma Cantacuzino și Strada Gării la triaj (pozele 58–59, la 45,13531° N, 25,70545° E, din mașină, spre gară)** (`src/geo/triaj.js`). Poza 58: cotul la stânga spre calea ferată, cu clădirea veche din interiorul curbei (OSM 1475571528: tencuială nisipie pătată, streașina la ~3 m, acoperiș metalic închis cu pantă mică și o supraînălțare cu jaluzele), gardul de șipci gri și nucul mare din fața ei (coroana se vede pe imaginea aeriană Bing, z19, doar pentru măsurători), cele două parapete și desișul din exteriorul curbei. Poza 59: Strada Gării spre nord-vest de-a lungul liniilor: gardul viu înalt de tuia în spatele unui gard cu stâlpi de beton și al unui acostament cu pietriș, pe stânga; parapetul pe zidul jos de piatră spre triaj, stâlpul de lemn cu contrafișă care duce linia peste drum și stâlpul cu proiectoare din triaj, pe dreapta. Asfaltul fără marcaje pe ambele străzi, ca în poze. Distanțele sunt din perspectivă (obiectiv principal, 1×; mașinile din față dau scara). Aproximat: poziția exactă a stâlpului de lemn și a proiectorului, forma supraînălțării, speciile din desiș, mașinile din poze (erau în mers, nu sunt puse).
* **Drapelul de lângă crucea de pe deal (poza 60, la 45,1184398° N, 25,7042024° E, lângă mașină)** (`src/geo/drapel.js`, `src/geo/drapel_mask.js`). Camera e găsită prin rezecție pe poză: silueta dealului împădurit (trasată pe ~100 de coloane) comparată cu solul gol (FABDEM) plus ~20 m de arbori, și vârful și baza crucii (pixelii 646,1106 / 650,1283). Am rezolvat poziția, direcția, înclinarea și distanța focală: silueta se potrivește la 0,24° (medie pătratică), crucea la 2–3 px. Poza iese aceeași, în limita a 3 m, pentru arbori de 14–22 m. Pe vechiul relief (EU‑DEM) potrivirea era de 0,37°, iar fără refacere, pe relieful nou, ar fi ieșit 1,0°. Camera stă la ~95 m est de cruce (coordonata pozei e deplasată ~70 m), privește spre vest (282°), e înclinată în sus 15,8° și are un câmp vizual vertical de 54,4° (cadru decupat). Crucea se vede exact din profil, deci brațele ei sunt pe 101,6°/281,6°. Plafonul mașinii e la 3° sub orizont, ca în poză (0,23 m sub ochi), deci terenul coboară ~0,35 m până la ea. Catargul, cu grosimea de 17 px la plafon (țeavă de ~11 cm), stă la ~9,75 m, chiar după botul mașinii. Marginea de sus a cadrului e acolo la ~10,7 m, iar lancea continuă deasupra, deci catargul are ~11,5 m. Tricolorul (~3 × 2 m) atârnă moale spre dreapta, în spatele catargului, până la ~7 m. SUV-ul gri-verzui are spatele la ~4 m (lățimea lui acoperă jumătate din cadru). Pădurea: dealul din spate (OSM way 86204340, `leaf_cycle=deciduous`, fără `leaf_type`) avea pini și amestec puși aleator de build; toate pădurile marcate `deciduous` sunt acum de foioase (505 ha din 2587, în `build_geo.py` și în `forest.json`). Acoperirea pădurii de pe deal e trasată din ortofoto Bing (z17). Pâlcurile de porumbar și păducel și arborii mici de pe pajiște (134 de pâlcuri, 1161 de plante) sunt detectate pe ortofoto la 1 m (z19). Drumurile de pământ (niciunul nu e în OSM, iar ortofoto e mai vechi decât ele) sunt luate din poză, prin proiectarea pixelilor pe relief. Primul e drumul foarte denivelat pe care ai urcat cu mașina: pornește din alee chiar la sud de cruce și ajunge la catarg (stânga-jos în poză, la 8,7 m, 12,4 m, 68 m, 81 m și 96 m, și intră în alee la 120 m). Al doilea e drumul de după cruce, care duce spre pădure: pleacă din alee la 120 m, urcă movila chiar în stânga crucii și cotește ușor la dreapta la marginea pădurii (−1,1° lângă cruce, +2,3° la copaci), apoi intră în pădure. Amândouă au denivelările în teren, nu doar în textură: făgașe de ~10 cm la 1,56 m una de alta (ecartamentul unei mașini), cocoașă cu iarbă la mijloc, valuri de 2–7 m diferite sub fiecare roată și gropi. Pe ele mașina se înclină lateral de 9–18 ori mai mult decât pe alee (ruliu cumulat pe segment: 35–70° față de 4°). Locul de parcare de lângă catarg e bătătorit, cu panta din poză (5,5 %). Relieful FABDEM de 30 m cobora acolo ~0,95 m de la cameră până la mașină. Aproximat: înălțimea catargului și a coronamentului, mărimea și faldurile steagului, speciile din pâlcuri. Ortofoto e mai vechi decât crucea.
* **Pădurea și pajiștile de pe dealul crucii, de aproape** (`src/geo/hillwood.js`). Sunt generate doar pe dealul din pozele 24 și 60, în dale de 16 m în jurul jucătorului, la fel de fiecare dată:
  * **Pajiștile** (terenul deschis trasat din ortofoto) au iarbă deasă: iarbă scurtă verde și uscată, fân până la genunchi cu spice (sfârșit de vară, galben pe movile, ca în poza 60) și flori de pajiște în pâlcuri (coada-șoricelului, sunătoare, albăstrițe). Iarba e călcată mai scurtă lângă cruce, catarg și mașină, lipsește din făgașe și crește pe cocoașa dintre ele. Are trei inele de detaliu, de la ~26 m la ~110 m la calitatea Înaltă.
  * **Pădurea** (fag, carpen, stejar) are pe jos frunzișul de anul trecut, crenguțe și ramuri, pâlcuri de ferigi la umbră, iarbă rară care se îndesește spre margine și mure la margine.
  * **Lemnul mort** e pus unde e firesc: 516 trunchiuri căzute, mai dese în arboretele bătrâne și pe pante. Cad mai ales la vale, cum le doboară vântul, iar unele au turta de rădăcini smulsă din pământ. Au mușchi pe partea de sus și cioturi de ramuri.
  * **Bolovanii** sunt unde terenul e abrupt, pentru că gresia de fliș a dealurilor subcarpatice iese la suprafață pe pante: 863 de bolovani, unii grupați în aflorimente, cu mușchi și licheni, câțiva și pe malurile cele mai abrupte ale pajiștii. Arborii generați nu cresc prin trunchiuri sau bolovani. Trunchiurile și bolovanii mari au coliziune.
  * **Easter egg:** în pădure, lângă capătul drumului care urcă de la cruce, e un schelet întins lângă un fag căzut, iar pe un bolovan sunt aliniate cranii. Când ajungi la el, apare un mesaj.
* **Podul Vadului – DJ101R (pozele 61–62, capturile tale de Street View de la 45,1425988° N, 25,6948875° E)** (`src/geo/vad.js`). Podul are 330 m (OSM way 17505067). Trece peste Strada Gării, cele două linii CF 300, un drum de pietriș, un drum de câmp și Prahova, până la DN1.
  * **Strada Gării e mutată pe asfaltul real.** În OSM e desenată cu 3–5 m prea la vest pe tot tronsonul de sub pod (măsurat pe ortofoto Bing, folosit doar pentru măsurători; casele din OSM se potrivesc cu ortofoto). Tronsonul e mutat cu 4,6 m spre est, de la ~70 m nord de pod până la ~100 m sud de intersecție, cu trecere lină la capete. Intersecția rămâne un singur punct, iar ulița spre vest o urmează. Gardurile și stâlpii de pe margine se mută cu drumul, iar patul drumului e refăcut sub asfalt.
  * **Camera din poza 62 e găsită prin rezecție** pe 5 colțuri ale culeei (eroare medie 2,8 px). Stă pe Strada Gării, la ~10 m după intersecție, pe marginea de vest, privește spre 334,6°, e înclinată ~7° în jos și are un câmp vertical de ~73°. Tot din rezecție reies două lucruri. Fața culeei e înclinată: jos e cu ~2,5 m mai spre stradă decât sus. Zidurile întoarse încep cu ~8,6 m înainte de piciorul culeei.
  * **Culeea de vest**: fața înclinată stă la ~0,8 m de marginea Străzii Gării. Zidurile laterale sunt la marginea tablierului, cu cornișa albă deasupra. În fața fiecăruia e un sfert de con pavat cu beton (1:1), cu vârful unde încep parapetele. Taluzul e pavat la fel și cu 8 m înainte. Scara coboară în diagonală pe taluzul de sud, cu mâna curentă neagră pe ambele părți: în poza 62 e banda de pe muchia pavajului, iar în poza 61 mâna curentă coboară spre cameră.
  * **Stâlpul cu drapelul** e prins de zidul de sud, la ~1 m de fața culeei, de la nivelul intradosului până la ~5,4 m peste tablier.
  * **Tablierul**: 7,5 m de asfalt cu linie continuă, trotuare înălțate după borduri, cornișe albe și grinzi exterioare albe, intradosul închis la culoare. Pe tablier coliziunea e de pod: mașina merge pe el, iar pe Strada Gării trece pe dedesubt.
  * **Parapetele** (2025–26, poza 62) au bare albastre și rame alternativ albastre și albe, cu plăci galbene peste trotuare unde încep. Pe rampă sunt parapete din tablă ondulată pe ambele părți. Cel de nord intră în parapetul podului. Cel de sud se oprește la scară.
  * **Profilul**: creasta tablierului e la 7,04 m peste Strada Gării (poza 62), iar capătul rampei cu 0,1 m mai jos. Pe vechiul relief asta însemna 26,95 m. Pe FABDEM strada e cu 1,3 m mai jos, așa că și podul coboară cu ea (altfel ar fi stat la 8,3 m peste stradă). Tablierul rămâne la ~6,5 m peste calea ferată. Pe FABDEM, strada se lasă sub pod, așa că banda ei de asfalt e desenată la pas de 1 m, ca terenul de 1 m de sub ea. Cu pasul obișnuit de 3,5 m, coardele intrau 2–4 cm sub teren și iarba ieșea prin asfalt în fața camerei din poza 62 (în V47). De la ~85 m coboară ~6,7 % odată cu valea, până la intersecția cu DN1 (12,2 m). Pilele sunt cadre cu doi stâlpi, la ~20 m, puse în afara drumurilor, a liniilor și a râului.
  * **Pe Strada Gării**:
    * indicatorul de 30 km/h e la bordură, la ~4,5 m după intersecție, cu fața spre cei care vin din sud;
    * teiul e în spatele lui, pe singurul loc de pe raza din poză care nu e pe asfalt și nici în casă;
    * gardul de șipci vechi e în fața curții;
    * casa are pereți ocru deschis și acoperiș de tablă gri (poza 61);
    * locul fără garduri de lângă con e acolo unde e parcat Astra gri;
    * colțul de vest al intersecției e asfaltat.
  * **Aproximat**:
    * înălțimea tablierului e scoasă din proporțiile pozei 62;
    * panta rampei și a podului spre Prahova e din umbra tablierului pe ortofoto;
    * pilele (niciuna nu se vede);
    * rampa rămâne pe linia OSM (pe ortofoto pare cu 1–3 m mai la nord, dar un tablier înalt e deplasat pe ortofoto de perspectivă);
    * poziția exactă a scării și a teiului;
    * poza 61 e din 2023, cu parapete galben‑negru; am păstrat culorile din 2026.
* **Ieșirea de pe Podul Vadului în DN1, la intrarea în Breaza (poza 63, poza ta din mașină la 45,1435469° N, 25,6988803° E)** (`src/geo/breaza.js`). Drumul de pe pod se desparte la capătul lui:
  * **Ramurile**: ramura spre DN1 (OSM 148233510, sens unic, STOP la DN1) ține dreapta, iar cea dinspre DN1 (148506882) vine pe stânga. Pe ortofoto ramura dinspre DN1 e cu ~2 m mai la nord-vest la mijloc, așa că e curbată acolo. Cu ea, monumentul cade pe axul insulei, ca în poză.
  * **Camera** e găsită din poză: la ~2 m înainte de despărțire, pe banda din dreapta (parapetele podului sunt în spate, nu apar în cadru), privește spre 63,6°. Unghiurile obiectelor sunt măsurate pe poză (obiectiv de telefon ~26 mm, 53° pe lățime): monumentul e la 1,2° dreapta, STOP‑ul la 7,6° dreapta (pe nodul lui din OSM), panoul la 14,2° stânga, BREAZA la 18,4° dreapta. Distanțele sunt din mărimi: panoul la ~34 m, BREAZA la ~31 m, monumentul la ~35 m.
  * **Între ramuri**: ~30 m de zonă hașurată (asfalt, linii de margine, dungi oblice), apoi insula îngustă cu bordură și iarbă uscată.
  * **Monumentul „BREAZA”**, chiar după vârful insulei. Forma e luată din cele 3 capturi Street View trimise (aprilie 2022), iar mărimea și poziția din poza 63 (~34 m, 1° dreapta; pata întunecată de pe ortofoto):
    * soclu-pană din lespezi de piatră, lung de ~2,4 m, înalt de 0,71 m în spate, coborând la 0,15 m în față;
    * cadru verde de oțel în A, înalt de 3 m, cu triunghi verde din tablă ondulată în vârf;
    * literele albe „BREAZA” (0,74 m înălțime, 2,5 m lățime) spre ramura noastră, iar pe partea cealaltă un rând verde puțin mai mare;
    * trei steaguri: UE, România și unul deschis la culoare. Din poza 63 se vede partea verde, aproape din profil; de aici rezultă orientarea planului (50°).
    * Pinii din spatele monumentului sunt dincolo de DN1 (coroanele întunecate de pe ortofoto). Pinii tineri pe care îi pusesem în colțul triunghiului dinspre DN1 i-am scos: în Street View acolo e doar iarbă până la DN1.
  * **Bordurile** insulei și ale triunghiului cu panoul sunt vopsite alb‑negru din metru în metru, ca în poze. Tăblița „BREAZA” are chenar roșu subțire, ca în poza 63.
  * **În stânga**: rampa care coboară din DN1 și triunghiul cu iarbă cu panoul Lac Verde („Primul teren privat de GOLF din România”, 0754 093 291, „24 … de ÎNCÂNTARE”, golfer), cu lampă deasupra. Pădurea de dincolo de rampă rămâne.
  * **În dreapta**: stâlpul ruginit cu felinar, cu tăblița „BREAZA” și un anunț deasupra. Un cablu merge de la el la stâlpul dublu de la STOP. La STOP sunt plăcuțele albastre „Ploiești →” / „← Brașov” și indicatorul „accesul interzis vehiculelor cu tracțiune animală” cu plăcuța lui.
  * **Terenul**: bordurile la iarba de pe ambele părți. Pe insule, pe iarba dintre ramuri și pe câmpul de lângă legătura spre DN1 nu sunt copaci, garduri sau stâlpi, ca în poză. Grila de 5 m avea la despărțire o groapă de ~1 m și ridica marginea ramurii curbate cu până la 0,45 m, așa că terenul e refăcut la 1 m: fiecare drum are patul drept pe lățime, cu profilul în lung netezit din grilă. Primii 12 m sunt la un singur nivel, iar drumurile se despart treptat până la 40 m. Astfel rampa coboară cu cel mult ~10% (înainte cobora 1 m pe 6 m lângă ramura curbată, iar taluzul ieșea prin asfaltul ei). Drumul de pietriș care pleacă spre sud din nod (OSM 303232125, platforma deschisă la culoare de pe ortofoto) e ținut cu 2 cm sub asfalt la nod. Ramurile n-au acostamente de pietriș: au borduri și hașură.
  * **Aproximat**: pozițiile obiectelor sunt din unghiurile și mărimile din poză, deci au o eroare de câțiva metri. Culorile și inscripțiile care nu se citesc (al treilea steag, anunțul, plăcuța indicatorului) sunt generice. Capturile Street View sunt din 2022; unde diferă de poza ta (de exemplu, panoul era atunci gol), am păstrat starea din poză. Casa albă cu cadrul mare de panou din spatele stâlpului BREAZA nu e adăugată: nu i-am putut stabili poziția sigur. Mașina albastră trecea pe acolo, nu e parcată.
* **DN1 la panoul Păstrăvăriei Cornu (poza 64, captura ta Street View din 2024, la 45,1516650° N, 25,6953293° E)** (`src/geo/pastravaria.js`). E pe sensul spre Breaza, la ~320 m nord de benzinăria Etu:
  * **Drumul**: OSM dă fiecărui sens 4 benzi (15 m), iar sensurile se suprapuneau. În captură sunt 2 benzi pe sens, cu parapet de beton New Jersey la mijloc și ochi roșii reflectorizanți. Măsurat pe captură (camera Street View e la 2,5 m; o bandă are 3,5 m) și pe ortofoto:
    * între liniile de margine ale sensului nostru sunt 7,4 m, pe axa OSM;
    * parapetul e la 4,5 m vest de ea, iar sensul opus e mutat cu 1 m spre vest, cu racord pe câte 25 m la capete;
    * acostamentul asfaltat, mai deschis la culoare, are ~3,9 m în dreapta și ~1,5 m pe partea cealaltă.
  * **Camera** e pe mijlocul benzii din dreapta, rotită 2,4° spre dreapta. Unghiul de vedere al capturii (48,6° pe verticală) reiese din mărimile și pozițiile panoului, parapetului și panoului mic.
  * **Panoul „Păstrăvăria Cornu — restaurant & pensiune — Bine ați venit / Welcome”**: 2,4 × 4,7 m, pe o bază de piatră de 0,3 m, cu două panouri solare și două proiectoare deasupra. E la ~13 m în față, chiar pe marginea acostamentului, cu fața spre trafic. Benzile desenului sunt în proporțiile din captură: pini, numele în arc, păstrăvul, urarea, rândurile mici și banda cu motiv popular.
  * **Mai departe**: un panou mai mic al păstrăvăriei (~2,2 × 2,9 m, la ~44 m) și semnul „oprirea interzisă”, la ~58 m.
  * **În dreapta**: bordura joasă și închisă la culoare a câmpului, un rând de copaci tineri și tufe.
  * **Iarba uscată** e pe margini și pe câmp (luminișul de pe ortofoto); acolo nu e pădure. În stânga e iarbă până la tufăriș.
  * **Aproximat**:
    * vegetația e verde, nu de toamnă;
    * rândurile mici de pe panou (urarea în alte limbi) și pozele de pe panoul mic nu se citesc, deci sunt generice;
    * în joc, ochiul e la 1,6 m, nu la 2,5 m ca în Street View.
* **DN1 mai departe, prin pădure, spre Cornu de Sus (poza 65, captura ta Street View din noiembrie 2023, „continuarea” pozei 64)** (tot în `src/geo/pastravaria.js`). Captura n-are coordonate, așa că locul e ales după ortofoto: porțiunea unde pădurea coboară până la drum pe dreapta începe la ~300 m după panou. Camera e pusă la 120 m în ea; locul exact de-a lungul celor ~700 m de pădure nu se știe.
  * **Același profil transversal** ca în poza 64:
    * 7,3 m între liniile de margine;
    * parapetul la ~0,5 m de linia din stânga;
    * în dreapta o fâșie îngustă de asfalt, apoi pietriș, apoi tufăriș.

    Pe ortofoto, parapetul e aici la mijloc între axele OSM, care sunt la 7,3 m una de alta. De aceea fiecare sens e mutat cu 0,85 m spre exterior, cu racord față de porțiunea pozei 64. Parapetul continuă ~2,35 km de la panou, până după restaurantul din poza 66 (pe ortofoto zona mediană e neîntreruptă).
  * **Profilul în lung**: modelul de relief urmărește aici coroanele pădurii, iar DN1 urca și cobora cu 4–9 m în 100–200 m. În captură drumul urcă lin și uniform pe fundul văii. Profilul e acum anvelopa convexă de jos a înălțimilor de pe axă, netezită, pe ~870 m. Terenul de lângă drum îl urmează (partea pădurii urcă 1,5 m în 45 m) și se racordează apoi la modelul de relief.
  * **Pe margini**: iarbă uscată și tufăriș des, cu câțiva copaci mai înalți printre tufe. În dreapta, la ~50 m în față, e o bornă albă cu capac roșu.
  * **Aproximat**: locul exact de-a lungul pădurii, vegetația (verde, nu de toamnă) și forma bornei (în captură are doar câțiva pixeli). Mașinile din captură (Skoda argintie, camionul de pe sensul opus) erau în trafic, deci nu apar în joc.
* **DN1 la restaurantul de lângă drum (poza 66, captura ta Street View din noiembrie 2023, cu 45,1657080° N, 25,6905560° E)** (`src/geo/popas.js`). E pe sensul spre Breaza, la ~1,3 km după panoul Păstrăvăriei.
  * **Camera**: coordonata cade pe banda noastră, chiar în dreptul capătului de sud al restaurantului, dar în captură restaurantul e la ~45 m în față. Deci captura e făcută cu ~50 m înainte, iar camera e pusă unde o arată poza. Direcția (13° spre dreapta față de drum) și înclinarea reies din punctul de fugă al liniilor. Unghiul de vedere e 54° pe verticală, iar linia dintre benzi e la 1,4 m în stânga camerei.
  * **Drumul**: același profil transversal ca în pozele 64–65 (7,4 m între liniile de margine, parapetul la 4,5 m de linia dintre benzi). În dreptul parcării, linia de margine din dreapta e întreruptă: segmente de 1 m, goluri de 0,85 m, măsurate pe captură. Perechea următoare de căi OSM (spre nord) are tot 2 benzi pe sens și parapet.
  * **Sensurile după pădurea din poza 65**: axele OSM sunt aici la doar 7–7,9 m una de alta, așa că parapetul pus la mijloc ar fi călcat pe banda din stânga. Pe ortofoto Esri, parapetul e la 3–5,2 m în stânga axei noastre, măsurat din 50 în 50 m. Fiecare sens e acum la 4,5 m de el, ca în poza 66. În dreptul restaurantului, axa noastră rămâne practic pe cea din OSM (±0,1 m).
  * **Profilul în lung**: relieful urmărea din nou coroanele pădurii: o cocoașă de 9 m în spatele camerei și una de 4 m în față, unde captura arată drumul plan. Profilul e anvelopa convexă de jos a înălțimilor de pe axă (în grila de 10 m, de la capătul porțiunii din poza 65 până la ~250 m după pasarela din poza 67). E fixat orizontal pe 165 m prin dreptul parcării, la cota reală de acolo (teren deschis, fără coroane). Terenul din jur se mută odată cu drumul și se racordează la relief.
  * **Parcarea**: pietriș de la asfalt până la un zid scund de piatră cenușie (0,6 m), la 17–27 m de drum. Ortofotourile (mai vechi) au încă două case pe locul ei; în joc nu mai sunt.
  * **Restaurantul**: conturul din OSM are 40 m de-a lungul drumului, dar captura arată lângă drum doar capătul lui de sud. E o casă albă cu etaj (streașina la 4,85 m), cu acoperiș de tablă maro în două ape, cu coama perpendiculară pe drum (la 7,15 m). Spre drum are o aripă mai îngustă, sub un acoperiș propriu, mai jos, cu reclama Coca‑Cola la etaj. Partea dinspre răsărit și cea din spate sunt mai retrase, în spatele tuielor.
  * **Detalii**: terasa acoperită pe stâlpi de lemn închis, cu vitrine în umbră, umbrela albă mare, umbrela albastră strânsă, două steaguri roșii tip „pană”, felinarul alb cu două globuri, lada frigorifică albă, tabla de meniu și ghivecele. Lângă drum sunt panoul roșu de meniu pe stâlp și stâlpul alb de beton, mai încolo.
  * **În dreapta**: sedanul albastru-închis parcat cu botul la zid (poți urca în el), un șir de tuia înalte în spatele zidului și lângă terasă, două căsuțe roșii printre ele, un molid mare și pădurea de foioase din spate.
  * **Aproximat**:
    * forma exactă a acoperișurilor (captura are casa la ~45 m, la rezoluție mică);
    * rândurile de pe panoul de meniu nu se citesc, deci sunt generice;
    * vegetația e verde, nu de toamnă, iar cerul e cel din joc;
    * dubița albă și mașinile din trafic nu sunt în joc;
    * în joc, ochiul e la 1,6 m, nu la 2,5 m ca în Street View.
* **DN1 la pasarela roșie de la ieșirea spre Breaza (poza 67, captura ta Street View din 2021, cu 45,1721232° N, 25,6883978° E)** (`src/geo/pasarela.js`). E pe sensul spre Breaza, la ~700 m după restaurant.
  * **Camera**: captura e mărită și făcută cu ~130 m înainte de pasarelă. Unghiul de vedere (33,5° pe verticală) reiese din segmentele liniei dintre benzi: 3 m la fiecare 12 m, ca în poza 66. Coordonata cade pe drumul de ieșire, la ~65 m în fața camerei. Camera e la 0,84 m în dreapta liniei dintre benzi, rotită 1,4° spre dreapta.
  * **Drumul**: de la restaurant încolo, carosabilul e mai îngust (6,6 m între liniile de margine), cu parapetul la 3,85 m de linia dintre benzi, măsurat pe captură. Cele 2 benzi pe sens și parapetul (poziționat după ortofoto Esri) continuă până la următoarea intersecție, la ~1,5 km după pasarelă.
  * **Profilul în lung**: relieful urca aici 9 m în 100 m (coroanele pădurii). Drumul e acum drept de la restaurant la pasarelă (1,3%) și e pus cu 2,4 m sub ieșire, cât are zidul dintre ele în captură. Apoi urcă ~2,5% până la ~250 m după pasarelă, unde se racordează la relief.
  * **Ieșirea spre Breaza (DC1)**: se desparte de marginea DN1 la ~10 m în fața camerei și urcă pe o treaptă ținută de un zid de beton (0,7 m unde începe, ~2,8 m la pasarelă), cu parapet metalic deasupra, până la intersecția de pe deal. Drumul de întoarcere coboară înapoi în DN1 după pasarelă.
    * Grila de relief de 10 m nu poate ține un zid între două drumuri aflate la 0,5 m unul de altul. De aceea treapta e construită peste teren (se poate merge și conduce pe ea), iar sub DN1 terenul rămâne plat.
    * Ieșirea e mutată cu ~2 m spre exterior față de OSM, cum arată poza.
  * **Pasarela**: arc metalic vopsit roșu, ~22 m între capete, cu partea de jos a tablierului la 5,9 m deasupra DN1 și arcul la 10,7 m.
    * Pe laterale are bannere albe cu roșu, decolorate, iar la capete balustrade din zăbrele.
    * La vest: un pilon alb de beton și o scară dreaptă care coboară spre sud.
    * La est: un pilon subțire pe treaptă și o incintă înaltă (maro închis, apoi panouri gri-deschis) la capătul tablierului.
    * Se poate urca pe scară și traversa.
  * **Terenul de sub sensul opus**: după porțiunea nivelată, grila de 10 m era plată doar până la 8 m în stânga axului. Banda exterioară a sensului spre Câmpina stătea pe malul văii: marginea ei ajungea cu până la 1,3 m sub ax, iar mașinile se înclinau 13°. Acum terenul e plat pe toată lățimea ambelor sensuri până la capătul porțiunii (~1,4 km după pasarelă). Lângă calea ferată, care vine până la 27 m de ax, zona nivelată e cu 3 m mai îngustă.
  * **În jur**: parapetul metalic de pe marginea exterioară a sensului opus, cu un parapet de beton în fața pilonului; malurile albe de marnă de pe dealul din față (zonele albe din captură proiectate pe relief, fără copaci); pădurea de foioase de pe ambele părți.
  * **Aproximat**:
    * textul de pe bannere nu se citește, deci e generic;
    * forma exactă a malurilor (proiecția din captură pe un relief de 10 m);
    * vegetația e verde, nu de toamnă, iar cerul e cel din joc;
    * mașina roșie din trafic nu e în joc;
    * în joc, ochiul e la 1,6 m, nu la 2,5 m ca în Street View.
* **Strada Mihai Viteazul, de la intersecția de lângă pasarelă până la casa cu poarta aurie (pozele 68–72, capturile tale Street View din iunie și septembrie 2022, cu 45,1726527° N, 25,6893172° E)** (`src/geo/viteazul.js`, scara de est în `src/geo/pasarela.js`). Drumul urcă de pe ieșirea din poza 67 spre Breaza.
  * **Camerele**: pozele 69–71 sunt de pe mașina Google care cobora spre DN1, cu privirea întoarsă în sus pe stradă. Poza 68 e privirea spre poartă, iar poza 72 e de pe ieșire, chiar înainte de intersecție. Distanța focală a capturilor (~870 px) reiese din poartă, din bordură și din panta drumului. Coordonata ta e poziția din poza 69, dar cade cu ~4 m la nord de carosabil (GPS-ul sub copaci), așa că acolo camera e pusă pe banda de nord.
  * **Drumul**: după ortofoto (doar pentru măsurători), în dreptul caselor are liniile de margine la 6,2 m una de alta, iar linia din mijloc e cu 0,95 m la sud de linia din hartă. Mai jos, spre intersecție, se îngustează la 4,1 m între linii (măsurat din poze, cu camera la 2,5 m). Linia din mijloc e continuă, iar în curbele de lângă intersecție e dublă.
    * La nord e o rigolă de beton cu podețe la intrările în curți și o balustradă neagră.
    * La sud: bordură, peluză, apoi un taluz abrupt cu iederă și salcâmi, care la intersecție se termină cu un zid jos de piatră.
    * Terenul de aici e refăcut la 1 m, pentru că grila de 10 m nu poate ține o rigolă, o bordură sau un taluz. Zonele fine de teren merg acum și în grila mare.
  * **Poarta (poza 68)**: stâlpi placați cu piatră, la 3,6 m unul de altul și înalți de 1,9 m, cu capace de beton. Între ei: poarta dublă și portița aurii, cu bare și volute, și cutia poștală neagră.
    * Aleea coboară spre casa principală (două niveluri, acoperiș de țiglă) între ziduri albe; pe zidul de est stau rame ruginite.
    * În stânga: peluza cu căminul, gardul închis la culoare din șipci și trandafirul de lângă stâlp.
    * Mai departe: casa veche din lemn cu acoperiș ruginit, dovlecii în câmp, copacul uscat, stâlpii de curent și firele.
  * **Scara de est a pasarelei (poza 72)**: coboară spre sud de la un podest din fața incintei maro, pe treaptă, lângă ieșire. Are balustrade galbene și vanguri brun-roșcate; se poate urca.
    * Lângă ea: parapetul spre intersecție, stâlpul de iluminat cu indicatorul rotund de interzicere, placa albă și plăcuța albastră a străzii, plopii din dreapta.
  * **Aproximat**:
    * textul de pe plăcuța albă nu se citește;
    * forma exactă a caselor vine din hartă (culorile din poze și din ortofoto);
    * vegetația e generică;
    * profilul în lung al străzii vine din relieful de 30 m, netezit;
    * în joc, ochiul e la 1,6 m, nu la 2,5 m ca în Street View.
* **Unreal Engine 5** (`unreal/README.md`): exportul întregii lumi pentru UE 5.5+ și importul automat.
  * `tools/export-unreal.bat` (Windows, cu Node.js și Edge) sau `node tools/export-unreal.mjs`: construiește jocul la calitate Ultra și scrie ~800 MB în `unreal-export/`:
    * 329 de tile-uri glTF de 1 km, cu terenul exact și lumea statică (14,3 milioane de triunghiuri);
    * 653 de materiale PBR și 285 de texturi;
    * 4,1 milioane de copaci (plus 1,4 milioane de arbuști), mașinile parcate;
    * camerele celor 83 de poze, soarele și originea geografică.
  * Toate fișierele glTF trec validatorul Khronos fără erori. `tools/verify-unreal-export.html` refacă vederile pozelor doar din export.
  * `unreal/import_poiana.py` rulează în Unreal Editor și face:
    * calibrarea importului glTF;
    * texturile și materialele master construite nod cu nod: PBR, frunziș cu vânt, sticlă, vopsea clear coat, shaderul terenului în HLSL, apa;
    * tile-urile Nanite cu coliziune exactă, copacii ca HISM, mașinile;
    * CineCamera pentru fiecare poză;
    * soarele real, atmosfera, norii volumetrici și Lumen.
* **Biserica pictată „Adormirea Maicii Domnului”, cimitirul și curtea școlii „Inv. Ion Mateescu” (pozele 73–76, capturile tale Street View din iunie 2022, cu 45,1313834° N, 25,7076591° E)** (`src/geo/biserica.js`).
  * **Camerele** sunt calculate din direcțiile spre repere cunoscute (clopotnița porții, turnul bisericii, colțul școlii, stâlpii portocalii ai aleii), cu distanța focală a capturilor (~870 px) și camerele 74–75 legate de drumurile de lângă cimitir.
  * **Incinta** (măsurată pe ortofoto, doar pentru măsurători): patrulater de ~47 × 70 m cu zid de piatră de 2,8 m și copertină. Are o ușiță în zidul de vest și clădirea lungă a parohiei, cu acoperiș de tablă și perete de lemn, lipită de zidul de vest.
  * **Clopotnița de la poartă** (poza 76):
    * corp alb cu arcadă prin care se poate trece;
    * icoana Maicii Domnului pictată deasupra;
    * streașina de șindrilă;
    * clopotnița deschisă, cu stâlpi albi;
    * acoperișul înalt de șindrilă, piramidal, cu cruce.
  * **Biserica**: pereții pictați (sfinți în chenare arcuite pe fond albastru, pe două registre) pe soclu. Are absidele laterale și absida altarului, acoperișurile mari de șindrilă și turnul alb peste naos, cu ferestre, acoperiș piramidal și cruce. Conturul din OSM (decalat cu ~8 m) e înlocuit.
  * **Cimitirul** între incintă și cele două drumuri: ~1070 de morminte în rânduri (rame de beton, cruci de marmură albă, plăci de granit negru, cruci și grilaje de fier), cu alei, gard de plasă pe soclu spre drum și cei doi brazi triangulați din pozele 74 și 76.
  * **Curtea școlii** (pozele 73, 76): gardul de plasă pe soclu cu indicatorul albastru „P PARCARE”, stâlpii portocalii ai aleii, asfaltul cu locurile de parcare marcate, casa albă cu frontonul de lemn de lângă alee. Școala primește culorile din poze (tencuială ca piatra, acoperiș maro, două niveluri).
  * **Aproximat**:
    * frescele sunt o compoziție generică, nu copia picturii reale;
    * mormintele sunt așezate procedural pe rândurile din ortofoto, nu fiecare în parte, și nu au coliziune;
    * interiorul bisericii nu e modelat;
    * cerul e cel din joc.
* **Str. Uzinei (în OSM „Strada Dimitrie Gusti”), de la Primărie până la intersecția cu STOP, și Strada Bisericii (pozele 77–83, capturile tale Street View din octombrie 2024 și iunie 2022, „4PH6+MJX Poiana Câmpina”)** (`src/geo/uzinei.js`).
  * **Camerele**: fiecare hartă din capturi a fost suprapusă pe ortofoto Google (~300 de puncte comune pe hartă). Centrul discului albastru dă poziția, săgeata dă direcția.
    * Pozițiile din hărți ies decalate sistematic cu 1,5–3,5 m spre sud-vest; camerele sunt puse pe banda pe care o arată poza (bordura, mașinile parcate, zidul).
    * Poza 77 (fără hartă) e mai jos de Primărie, la ~s 380, privind în sus spre uzină: se recunosc insula vopsită din stânga, gardul pe soclu de piatră și magazinul cu etajul vitrat din dreapta. Codul plus dat cade la ~65 m de acolo, în dreptul Primăriei.
  * **Drumul** (măsurat pe ortofoto, doar pentru măsurători): linia din hartă e cu 2–3 m pe lângă asfalt.
    * Carosabilul are 7,2 m sub intersecție și ~9 m în dreptul halelor.
    * Pe partea uzinei e o bordură vopsită alb-negru, cu goluri la porțile curții, și un trotuar de beton.
    * Pe partea caselor: zidul de sprijin (2,6 m, cu treaptă de beton la bază) sub clădirea cu turn, gardurile de scânduri și de bare, gardul zincat pe soclu de piatră al parcării.
    * Sub Primărie: insula mediană vopsită, banda de acces și gardul pe soclu.
    * Terenul e refăcut la 1 m: trotuarele, treapta, pământul de deasupra zidurilor. Profilul în lung vine din relieful de 30 m netezit (pantă de până la ~13% între s 60 și s 150).
  * **Clădirile PetroUtilaj** (măsurate pe ortofoto, înlocuiesc conturul OSM):
    * hala lungă cu ferestre pătrate cu gratii și acoperiș într-o apă cu luminator (poza 81);
    * hala dinaintea ei, în trepte;
    * biroul cu trei niveluri, cu benzi de ferestre verzi și sigla pe fațadă, cu coșul metalic la colț și iedera roșie pe gard (poza 78);
    * anexa cu copertină și clădirea cu ferestre în bandă (poza 78);
    * hala lungă cu acoperiș ruginit din spatele parcării, cu banda de ferestre verzi (poza 79).
  * **Clădirea cu turn de deasupra zidului** (pozele 80–81): corp cu două niveluri, acoperiș roșu cu lucarne, turn pătrat cu fereastră rotundă și acoperiș piramidal.
  * **Intersecția (poza 83)**: indicatorul STOP, stâlpul de iluminat, stâlpul cu postul de transformare, Kangoo-ul roșu.
  * **Strada Bisericii (poza 82)**, refăcută pe ortofoto: bordura vopsită, zebra, zidul de sprijin cu spalierul de viță, trotuarul și gardul alb din șipci, linia de margine întreruptă.
  * **Mașinile**, ca în poze: BMW-ul negru și hatchback-ul roșu la bordură, mașinile din parcarea uzinei și din parcarea din spatele gardului, Peugeot-ul argintiu, Transporterul alb, Kangoo-ul roșu (modele noi: Renault Kangoo și VW Transporter).
  * **Aproximat**:
    * forma caselor de pe partea de sud-vest vine din hartă;
    * acoperișurile halelor sunt deduse din ortofoto și din pozele din stradă;
    * vegetația e generică (fără culorile de toamnă);
    * cerul e cel din joc;
    * în joc, ochiul e la 1,6 m, nu la 2,5 m ca în Street View.
  * Mașinile generate la întâmplare nu mai apar la mai puțin de 60 m de camerele pozelor (în poze sunt doar mașinile reale).
* **Sondele din pădure și drumul de pietriș spre ele (pozele 84–86, pozele tale, „45.1044027, 25.7210507”)** (`src/geo/sonda.js`).
  * **Locul**: drumul de pietriș din OSM (way 338364635) se termină la coordonată; de acolo un drumeag duce ~30 m spre sud, în luminișul de pe culme (în relief, o terasă aproape plană; platforma e nivelată). Unitățile nu sunt în OSM: mijlocul liniei lor e pus pe petele deschise din ortofoto (Esri, z18), ~35 m la sud de capătul drumului.
  * **Așezarea, din poze**:
    * ambele balansiere se văd din profil, cu capetele de cal spre exterior, pe aceeași linie (azimut ~195°): Vulcanul la nord-nord-est, unitatea ruginită la sud-sud-vest;
    * în poza 85 soarele (sus, ~50–55°, dimineața) e în mijlocul cadrului, deci camera privește spre ~130°; de aici iese direcția liniei;
    * scara vine din dubiță (Fiat Doblò, 1,82 m înălțime): orizontul, apoi înălțimea pivoților deasupra lui. Pivotul Vulcanului e la ~7,5 m, al unității ruginite la ~6,2 m; ~17–18 m între ei;
    * dulapurile sunt între garduri; stâlpul cu proiector e la ~2 m în spatele lor (în poza 85 apare în stânga dulapului înalt, în poza 84 în dreapta lui).
  * **Unitățile** (balansiere convenționale), animate cum lucrează mecanismul real (patrulater articulat):
    * manivela învârte contragreutățile, bielele trag coada balansierului;
    * capul de cal e un arc de cerc cu centrul în pivot, așa că dispozitivul de suspendare cu cabluri atârnă mereu vertical, de la înălțimea pivotului, și urcă și coboară tija lustruită prin presetupă;
    * Vulcanul face ~6 curse pe minut, cealaltă ~7.
  * **Vulcanul**: postament albastru cu scară verticală și cușcă de protecție până la platforma cu balustradă din jurul lagărului; balansier albastru cu sigla „Vulcan”; biele, manivele și contragreutăți galbene; carcasa galbenă a curelelor coboară spre motor.
  * **Unitatea ruginită**: balansierul și capul de cal ruginite, cutia galbenă de la coadă, bielele albastre, roata de curea galbenă cu spițe (neacoperită), capul de erupție cu presetupa, robinetele și conducta.
  * **Restul**:
    * gardurile din plasă sudată, cu stâlpi albaștri și indicatoare de securitate;
    * dulapurile electrice albe (unul pe picioare), cutia gri, stâlpul de beton perforat cu proiector;
    * dalele vechi crăpate, pietrișul cu buruieni și pete umede;
    * fâșia de iarbă uscată de la garduri, iarba înaltă cu morcov sălbatic în garduri și în pajiștea de la sud;
    * dubița roșie, Fiat Doblò Cargo (V67).
  * **Balta** e o oglindă pe orice vreme: reflexiile din ecran (până acum doar pe ploaie) pornesc când ești la mai puțin de 70 m de ea. Sub zăpadă dispare.
  * **Drumul prin pădure (poza 86)**:
    * pietriș gri-maroniu de ~3,6 m, cu două făgașe și frunze uscate pe margini;
    * harta pădurilor lăsa în jurul lui un culoar de iarbă de ~15 m; acum pădurea (fagi, carpeni, stejari crescuți în masiv, cu trunchi drept) vine până la 3 m de axul drumului, iar solul de pe margini e acoperit de frunzele de anul trecut;
    * stâlpii de sat generați de-a lungul lui au dispărut: nu e nicio casă și nicio linie electrică cartată acolo, iar în poză nu apar.
  * **Remodelate în V59, piesă cu piesă, după cum sunt construite cele reale**:
    * **reductorul**: flanșa de îmbinare a carcasei la înălțimea arborilor, cu șuruburi, aerisitorul și capacul de vizitare de pe dom;
    * **motorul**: carcasă cu nervuri de răcire pe lungime, capota ventilatorului, cutia de borne și cablul care coboară în pământ (spre dulapuri);
    * **frâna**: tamburul de pe arborele de intrare, banda și tija până la maneta de la capătul sasiului;
    * **balansierul**: rigidizări pe inima profilului I la ~0,7 m, plăcile peste lagărul central și șuruburile lor; **balansierul egalizator** cu lagărul de coadă și lagărele bielelor;
    * **capul de cal**: flanșele canalului de cablu de pe față și cele două cabluri așezate în canal, cu ancora de sus;
    * **manivelele**: găurile pentru bolțul bielei (pentru reglarea cursei), contragreutățile în două bucăți pe fiecare parte, prinse cu șuruburi, și rulmentul bielei pe bolț; **bielele** sunt acum profile I, nu bare pline;
    * **capul de erupție**: prevenitorul de tijă sub presetupă, cu mânerele T ale bacurilor, manometrul pe teu și clapeta de reținere pe conductă;
    * **gardurile**: capace pe stâlpi, stâlpi de colț mai groși cu contrafișe, fundații de beton și câte o **poartă dublă** spre platformă (stâlpi grei, două canaturi cu ramă și plasă, balamale, zăvor vertical și lacăt);
    * **dulapurile electrice**: soclu, ramele ușilor, balamale, mâner, fante de aerisire, iar sub cel de pe picioare tuburile de cabluri care intră în pământ;
    * **stâlpul de beton perforat**: tălpile se îngustează spre vârf (0,22 → 0,12 m), ca la stâlpii vibrați reali (înainte erau puse greșit, pe lat), cu capac; proiectorul e un LED subțire, cu radiator cu nervuri, sticla înclinată în jos, braț și cablu pe stâlp până la tubul de la bază;
    * **dalele**: au acum grosime (~10 cm, ies ~6 cm din pietriș) și muchii ciobite;
    * **balta**: are pe margine o fâșie de mâl mai închis și mai maroniu.
  * **Remediat în V67** (`src/doblo.js`, `src/geo/sonda.js`, `src/shafts.js`, `src/geo/terrain.js`, `src/geo/trees.js`):
    * **Dubița roșie e un Fiat Doblò Cargo**, prima generație (tip 223), după facelift-ul din 2005, nu un Kangoo.
      * Dimensiunile reale: 4253 × 1722 × 1818 mm, ampatament 2583 mm (Wikipedia; fișe tehnice). Forma e luată din pozele laterale, din față și din spate ale modelului (Wikimedia Commons) și din poza ta 85.
      * Ce o face Doblò: spatele orb, cu ușă culisantă și panouri presate; șina ușii culisante pe aripa din spate, la nivelul umărului; benzile negre de protecție și mânerele negre; oglinzile mari, negre, pe două brațe; stopurile înalte (roșu, alb, roșu) în ornamentele negre din colțuri; ușile din spate 60/40; a treia lampă de frână; barele din plastic nevopsit; farurile mari ale facelift-ului, cu două reflectoare; grila neagră cu sigla Fiat; antena de pe plafon; bușonul de rezervor pe stânga.
      * Cabina e după poza ta de la volan: bord gri, cu cele patru fante de dezaburire, cutia deschisă de deasupra și cozorocul ceasurilor. În spatele scaunelor e peretele despărțitor.
      * Vopseaua e roșul Fiat, oxidat și mat, ca pe capota din poză.
      * Se conduce ca 1.3 Multijet: ~16 s până la 100 km/h, ~155 km/h.
    * **Ecranul negru de pe platformă.** Privind spre soare, sclipirea lui pe un geam depășea plafonul formatului de 16 biți al imaginii.
      * Razele de soare (V65) citeau imaginea înainte de filtrul care curăță astfel de pixeli. Razele și apoi strălucirea (bloom) întindeau valoarea pe tot cadrul, care ieșea negru.
      * Acum masca razelor curăță pixelul la intrare. Bugul putea apărea oriunde pe hartă, nu doar aici; e reparat peste tot.
    * **Fanta albă din iarbă**, din spatele unităților. Unde terenul e refăcut la 1 m (platforma, pasajele de sub calea ferată, terasele terenului de sport), un colț interior al zonei rămânea la înălțimea fină, iar vecinii lui la cea grosieră. Prin crăpătura dintre ele se vedea cerul. Acum colțurile împărțite cu o celulă păstrată sunt exact nodul ei, deci terenul e etanș.
    * **Drumul de pietriș ascuns sub iarbă** la intrarea pe platformă. Zona nivelată se termina exact unde se termina racordul cu terenul, iar celulele tăiate de marginea ei aveau iarba mai sus decât înălțimea folosită pentru drum. Acum zona trece cu o celulă dincolo de racord.
    * **Tufe și puieți pe drum** (poza 86). Subarboretul generat (alun, păducel, puieți de fag și carpen) și tufele de la marginea pădurii nu țineau cont de drum: creșteau pe pietriș și îți atârnau în față. Acum drumul și primul metru de lângă el rămân libere. Arbuștii și puieții puși pe margini stau la 3,4–5,5 m de ax și sunt mai mici.
    * **Capătul drumului.** Drumul din OSM se termina după cotitură și făcea un ac de păr cu drumeagul spre platformă. Acum cotitura e rotunjită, ca urma unui camion.
    * **Culorile, după pozele 84–86.** Dalele vechi erau mai închise decât pietrișul; în poze sunt mai deschise. Acum betonul are albedo ~0,33, pietrișul platformei și al drumului ~0,22 (înainte ~0,13).
    * **Marginea platformei** nu mai e un covor ridicat: pietrișul coboară spre iarbă și se rărește în ea pe ~1,4 m.
    * **Balta** are contur neregulat. De sus nu mai e o pată neagră: fundul mâlos se vede prin apă (~0,09), iar din unghiuri joase domină reflexia.
    * **Aproximat**: fața dubiței nu se vede în pozele tale; am pus facelift-ul (2006–2009). Varianta de dinainte diferă doar la faruri, grilă și bare.
  * **Aproximat**:
    * pozițiile exacte se pot abate cu 1–3 m: camerele, liniile și distanțele sunt reconstituite din poze, cu o eroare de câțiva metri;
    * modelele sunt făcute după poze, nu după planurile fabricantului;
    * cerul e cel din joc;
    * în joc, ochiul e la 1,6 m (în poza 86 era la ~1,25 m, din mașină).
* **Focul de tabără de lângă Fiatul roșu, la sonde (V82)** (`src/campfire.js`, `src/geo/sonda.js` FIRE, `src/main.js`, `src/share.js`, `src/audio.js`, `src/post.js`):
  * **Unde:** pe pietrișul platformei, la ~6 m vest de Doblò, departe de ușile lui, de baltă și de gardurile sondelor. Lângă foc e o buturugă de stat, iar lângă dubiță câțiva bușteni despicați, stivuiți.
  * **Tasta E** (la mai puțin de 2 m de foc) îl aprinde și îl stinge. Mesajul de pe ecran arată ce se întâmplă. Nu poți intra în foc (are coliziune). Peste buturugă și peste stivă poți păși.
  * **Stins:**
    * un cerc de 12 pietre de râu, afumate pe partea dinspre foc;
    * pietrișul ars în jur, cu marginea zdrențuită;
    * cenușă și jar;
    * patru lemne sprijinite în cort peste două puse de-a curmezișul, carbonizate unde le-a prins focul.
  * **Aprins:**
    * **Cum prinde:** întâi surcelele, apoi lemnele, în câteva secunde.
    * **Flăcările:** șapte limbi pe lemne, desenate dintr-o singură comandă (cu fața mereu spre tine). Fiecare e calculată din zgomot în shader: o lacrimă care se îngustează în sus, ruptă în limbi, cu fâșii care se desprind la vârf. Sunt roșu închis pe margini, portocalii, apoi galbene, aproape albe în miezul de jos. Rămân portocalii și în plină zi, iar noaptea strălucesc.
    * **Jarul și lemnele:** crăpăturile cărbunelui de pe lemne (crapă în solzi, ca lemnul ars) și jarul de dedesubt ard roșu, pulsând.
    * **Scânteile:** urcă și sunt purtate de vânt. Când pocnește lemnul (un nod, un buzunar de rășină) țâșnesc în rafală, odată cu pocnetul.
    * **Fumul:** fâșii de fum care se rotesc și se răresc. Ziua e gri, noaptea întunecat, luminat cald doar jos, de la flăcări.
    * **Aerul tremură** deasupra focului: o trecere scurtă după netezirea temporală, pornită doar când focul e aproape și în cadru.
    * **Lumina:** caldă (~1900 K), pâlpâie odată cu flăcările pe pietriș, pe dubiță și pe copaci. La calitatea Înaltă și Ultra aruncă și umbre: ale pietrelor, ale buturugii, ale stivei și ale dubiței.
    * **Sunetul:** vuietul moale al flăcărilor și trosnetele lemnului.
  * **Stingerea:** focul sfârâie, flăcările scad, jarul mai arde cam un minut și iese un fum mai gros și mai alb, ca dintr-un foc abia stins.
  * **Ploaia** îl ține mic. Ziua lumina lui abia se vede în soare, ca în realitate.
  * **Cu un prieten (multiplayer):** dacă aprinde sau stinge unul focul, se aprinde sau se stinge și la celălalt. Cine intră mai târziu îl găsește cum e.
  * **Cât costă:**
    * Flăcările, scânteile și fumul sunt câteva desenări, doar când focul e aprins și ești la mai puțin de 250 m.
    * Lumina e în scenă de la început, stinsă, ca shaderele să nu se recompileze când o aprinzi.
    * Umbrele ei se reface la fiecare al doilea cadru (Ultra) sau al treilea (Înaltă), doar noaptea și doar la mai puțin de 60 m.
* **Pădurea și scoarța copacilor (V83)** (`src/barktex.js`, `src/textures.js`, `src/materials.js` mossy, `src/geo/trees.js`, `src/geo/firs.js`, `src/geo/hillwood.js` litterTexture, `src/campfire.js`):
  * **Scoarța, specie cu specie, pornind din relief:** fiecare textură începe ca o hartă de înălțime (crăpături, plăci, solzi). Din ea ies și culoarea, și relieful (normal map), iar fundul crăpăturilor e umbrit. O placă de textură acoperă 0,55 m pe circumferință și 1,2 m pe înălțime, deci un trunchi gros repetă scoarța de mai multe ori în jur, nu o întinde. Rezoluția e 512 × 1024 (înainte 256 × 512).
    * **fag:** netedă, gri-argintie, cu cruste de licheni, riduri fine și „sprâncenele” rămase sub ramurile căzute;
    * **carpen:** netedă, cu dungi argintii verticale;
    * **gorun:** plăci lungi și neregulate, gri (~5 cm late, ~30 cm lungi), între brazde verticale adânci și închise, de ~2 cm, care se despart și se reunesc. Rupturile de-a curmezișul plăcilor sunt mult mai înguste. De la câțiva metri, trunchiul se vede brăzdat vertical. Ici-colo, licheni pe plăci;
    * **salcâm:** creste adânci, împletite, maro-cenușii;
    * **mesteacăn:** albă, cu lenticele orizontale, coajă care se desprinde în fâșii și pete închise mici;
    * **molid:** solzi mărunți, cenușii-roșcați;
    * **pin negru** (cel plantat pe dealurile din jurul Câmpinei): plăci lungi, cenușiu-închise, cu suprafața care se exfoliază mai deschisă, între brazde adânci, aproape negre;
    * **scoarța generică** (copacii de pe străzi, crengile, buștenii): crăpături oblice care se repetă fără cusătură.
  * **Mușchi și alge verzi** pe partea de nord (cea umbrită și umedă), până la 1–3 m, și de jur împrejur la baza trunchiului. Apar întâi în crăpături, unde rămân la fel de umbrite ca adâncitura (un verde închis, nu unul deschis care să „umple” brazda). Cel mai mult pe fag și carpen, mai puțin pe gorun, puțin pe salcâm, mesteacăn și pin. Partea de sud rămâne curată.
  * **Umbra coroanelor pe trunchi:** sub coroane, un trunchi vede mai puțin cer, cel mai puțin la bază. Lumina difuză (de la cer și din jur) pe scoarță e acum ~75 % la bază și ~95 % la 15 m. Soarele trece în continuare doar prin umbrele calculate. Am încercat și 40 %, dar trunchiurile ieșeau mai închise decât frunzele de pe jos, ceea ce în pădure nu se întâmplă.
  * **Luminozitatea fiecărei scoarțe** (albedo mediu, măsurat pe texturi): mesteacăn ~0,60, fag ~0,31, carpen ~0,20, gorun ~0,07, salcâm ~0,08, molid ~0,08, pin negru ~0,06. Ordinea e cea din pădure: mesteacănul cel mai deschis, apoi fagul gri-argintiu și carpenul; gorunul, salcâmul, molidul și pinul negru, mult mai închise. Înainte, în joc, aproape toate trunchiurile ieșeau gri-deschise, aproape albe.
  * **Molizii și pinii** au scoarța lor (înainte o aveau pe cea generică), la scara corectă pe circumferință (înainte era întinsă). Molizii detaliați din apropiere și alunul din subarboret își păstrează mușchiul: copia materialului îl pierdea.
  * **Buștenii de lângă focul de tabără** (V82) au acum scoarță de gorun, cu o nuanță neutră. Nuanța caldă de dinainte compensa vechea scoarță generică, prea închisă, și cu cea nouă ieșeau portocalii.
  * **Frunzele moarte de pe jos, la mărimea lor reală:** fag 5–9 cm, carpen mai mici, gorun 8–12 cm (lobate), ~9000 pe fiecare pată de 2,6–5 m. Unele sunt răsucite (o jumătate în umbră), toate au nervura de la mijloc, iar printre ele sunt crenguțe și cupe de jir. Înainte o frunză avea 10–40 cm.
  * **Cât costă:**
    * Texturile se generează la încărcare, pe procesor: ~3,4 s măsurat în mediul meu de test (pe alt calculator durează altfel).
    * În memoria plăcii video: ~43 MB pentru cele 8 scoarțe (culoare + relief, cu mipmap-uri), față de ~8 MB înainte. La calitatea Scăzută sunt la jumătate de rezoluție (~11 MB).
    * Mușchiul și umbra coroanelor sunt câteva instrucțiuni în plus în shaderul scoarței, fără texturi noi.
* **Copacii în vânt (V84)** (`src/treewind.js`, `src/geo/broadgen.js`, `src/geo/trees.js`, `src/geo/firs.js`, `src/vegetation.js`, `src/materials.js` addWind, `src/main.js`, `src/lighting.js`, `src/audio.js`):
  * **Înainte** se mișcau doar frunzele, cu o oscilație simplă, iar trunchiurile și crengile stăteau fixe: frunzele „pluteau” pe lângă crengi, umbrele nu se mișcau, iar direcția vântului nu conta.
  * **Acum tot copacul ia vântul, ca în realitate**, pe trei niveluri, ca în jocurile mari (Crysis, SpeedTree):
    * **Trunchiul** se îndoaie în direcția vântului ca o grindă prinsă la bază (deplasarea crește cu pătratul înălțimii) și își păstrează lungimea: fiecare punct se rotește în jurul bazei, nu alunecă. Cât se îndoaie depinde de presiunea vântului pe coroană (~viteza la puterea 1,4, pentru că frunzele și crenguțele se strâng în vânt puternic). În jurul poziției aplecate se leagănă cu frecvența proprie a copacului, ~4,5 / înălțime Hz: ~0,2 Hz un copac de 20 m, ~1 Hz un puiet de 5 m. Se leagănă mai mult în lungul vântului decât de-a curmezișul, într-o elipsă.
    * **Crengile** se leagănă fiecare cu faza ei (0,75–1,35 Hz): împinse în direcția vântului, cu un balans în sus și în jos. Se mișcă mai mult crengile lungi și vârfurile. Frunzele de pe o creangă merg cu ea, deci rămân pe creangă. Tufele, fiind scurte și mai rigide, se mișcă mai puțin.
    * **Frunzele** fâlfâie (3–7 Hz, fiecare colț al unui mănunchi cu faza lui), deja de la o adiere. Acele de molid și de pin tremură mai puțin.
  * **Rafalele călătoresc prin pădure:** vântul are un câmp de rafale (~55 m în lungul vântului, ~30 m de-a curmezișul) purtat chiar de vânt (ipoteza turbulenței „înghețate” a lui Taylor). Vezi rafala cum trece peste pădure, coroanele aplecându-se una după alta. Aceleași rafale trec și prin iarbă, buruieni, ferigi și garduri vii, care acum se apleacă în direcția vântului (înainte se legănau în direcții la întâmplare).
  * **Umbrele se mișcă odată cu copacii:** trunchiurile, crengile și frunzele își mișcă și umbra, la soare și la lumina focului de tabără.
  * **Cât de tare bate** (viteza la nivelul coroanelor, după scara Beaufort):
    * după vreme: senin ~2,5 m/s, parțial noros ~3,5, înnorat ~2, ploaie torențială ~5, ninsoare ~2,5, zăpadă cu senin ~1,5, cu urcări și coborâri lente. În ploaia cu rafale și în viscol bate vijelia vremii respective, cu rafalele ei;
    * **tasta B** alege viteza: calm (0,5 m/s), adiere (3 m/s: frunzele foșnesc), vânt moderat (7 m/s: se mișcă ramurile mici), vânt tare (12 m/s: se mișcă ramurile mari, copacii se leagănă), vijelie (20 m/s: copacii se apleacă în rafale). Încă o apăsare revine la „după vreme”. Alegerea se păstrează.
    * Ce vezi, pe scara Beaufort: la 2 m/s frunzele abia se mișcă; la 3–5 m/s frunzele și crenguțele sunt în mișcare continuă; la 6–8 m/s se mișcă ramurile mici; la 11–14 m/s ramurile mari; peste 14 m/s copacii întregi; la 20 m/s coroanele se zbat și se apleacă mult în rafale.
  * **Foșnetul frunzelor:** printre copaci se aude frunzișul în vânt, tot mai tare și mai ascuțit pe măsură ce se întețește, în valuri, odată cu rafalele. Iarna, cu crengile goale, se aude mult mai încet. Vuietul vântului crește și el cu viteza.
  * **Toți copacii:** foioasele din hartă și din păduri (fag, carpen, gorun, salcâm, mesteacăn, tufele din subarboret), molizii (și cei detaliați din apropiere, cu același vânt, ca să nu sară când se schimbă modelul), pinii, copacii și tufele de pe stradă, iar de departe și copacii-imagine (doar trunchiul se îndoaie).
  * **Cât costă:** totul se calculează în shaderul de vârfuri, fără texturi noi și fără treceri de randare noi. Numărat la calitatea Medie, în pădure: copacii încărcați în jurul tău au ~12 milioane de vârfuri care trec prin codul de vânt, din care ~8 milioane aruncă umbre (înainte ca placa video să le taie pe cele din afara câmpului vizual). Ca să rămână ieftin:
    * leagănul crengilor se calculează doar până la ~140 m, iar fâlfâitul frunzelor doar până la ~70 m (mai departe se vede doar îndoirea trunchiului);
    * zgomotul rafalelor folosește un hash fără funcții trigonometrice;
    * iarba folosește o singură octavă de rafală.
    * cât scade FPS-ul pe o placă video reală n-am putut măsura aici: testele rulează cu randare software.
* **Autotuner: Stage 1 la orice mașină, de pe laptop (V94)** (`src/tuner.js`, `src/tunerdata.js`, `src/vehicle.js`, `src/main.js`):
  * **Unde e:** pe treapta de jos a scării de la ușa verandei, lângă câinele roșcat: un laptop deschis, cu ecranul aprins, interfața OBD, cablul USB și cablul lung cu mufa de 16 pini, încolăcit. Te uiți la el și apeși **E** (dacă te uiți la câine, E îl mângâie pe el). Rămâne al tău și după ce reîncarci jocul.
  * **Cum îl folosești:** la volanul oricărei mașini, pe loc, apeși **U** (pe telefon: butonul „Tuner”). Motorul se oprește, contactul rămâne pus, iar laptopul pornește cu ecranul lui de încărcare (driverul interfeței, protocoalele, tensiunea la mufă). Apoi, în ordine:
    1. **Identifici ECU-ul**: motorul mașinii, puterea și cuplul de serie, tipul de ECU, VIN-ul, versiunea de software.
    2. **Citești ECU-ul**: o copie a fișierului original rămâne salvată pe laptop (bară de progres, adrese și octeți care curg).
    3. **Editorul de hărți**: hărțile motorului ca tabele colorate (rânduri: sarcină, coloane: turație). Butonul „Presetare Stage 1” le ridică pe toate împreună; le poți schimba și de mână (alegi celule, + / −). În dreapta, curbele de putere și cuplu, de serie și cu fișierul tău, și avertismentele (fum, detonație, turbină la limită, avarie).
    4. **Scrii în ECU**: ștergere, scriere, verificare. Cât durează scrierea, laptopul nu se poate închide.
    5. **Revii la original** oricând: se scrie înapoi fișierul citit la început.
  * **Ca la o mașină adevărată:** farurile aprinse blochează citirea și scrierea până le stingi (consumatorii trag tensiunea bateriei în jos, iar o scriere întreruptă lasă ECU-ul fără program); tensiunea se vede tot timpul; originalul se păstrează înainte de orice modificare.
  * **Ce e real — cifrele fiecărui motor.** Puterea și cuplul de serie și cele de după Stage 1 sunt cele listate de vânzătorii de fișiere de tuning pentru motorul respectiv (sunt cifrele lor, nu măsurători pe stand făcute de noi):

    | Mașina din joc | Motorul | Serie | Stage 1 | Câștig |
    |---|---|---|---|---|
    | BMW Seria 3 (E90) | 320d 2.0 turbodiesel (N47) | 177 CP · 350 Nm | 209 CP · 419 Nm | +18 % · +20 % |
    | BMW Seria 1 | 118d 2.0 turbodiesel (N47) | 143 · 300 | 183 · 400 | +28 % · +33 % |
    | Peugeot 508 (cele parcate) | 2.0 HDi 163 | 163 · 340 | 191 · 400 | +17 % · +18 % |
    | Ford Focus | 1.6 TDCi 109 | 109 · 240 | 141 · 315 | +29 % · +31 % |
    | Ford Kuga / SUV | 2.0 TDCi 140 | 140 · 320 | 175 · 400 | +25 % · +25 % |
    | VW Golf IV | 1.9 TDI 90 (ALH) | 90 · 210 | 122 · 267 | +36 % · +27 % |
    | VW Transporter | T5 2.0 TDI 140 | 140 · 340 | 180 · 410 | +29 % · +21 % |
    | Mercedes argintiu | A 180 CDI (W169) | 109 · 250 | 139 · 310 | +28 % · +24 % |
    | Renault Kangoo | 1.5 dCi 90 | 90 · 200 | 108 · 243 | +20 % · +22 % |
    | Fiat Doblò Cargo | 1.3 Multijet 90 | 90 · 200 | 112 · 247 | +24 % · +24 % |
    | Dacia Sandero | 0.9 TCe 90 (benzină turbo) | 90 · 140 | 107 · 175 | +19 % · +25 % |
    | Opel Corsa C | 1.2 16V (benzină aspirat) | 75 · 110 | 82 · 125 | +9 % · +14 % |
    | Dacia Logan | 1.4 MPI (benzină aspirat) | 75 · 112 | 82 · 122 | +9 % · +9 % |
    | Mercedes-Maybach GLS 600 | 4.0 V8 biturbo (M177) | 557 · 730 | ~613 · ~803 | ~+10 % (estimare) |
    | ATV 4x4 (500 cc) | 495 cm³ monocilindru | 38 · 39 | ~41 · ~42 | ~+7 % (estimare) |
    | Peugeot 508 · 500 km/h | preparatul din joc (1400 W/kg) | ~2855 CP la 1500 kg | ~3141 CP | ~+10 % (estimare) |

    * Cifrele se încadrează în regula generală din ghidurile de tuning: turbodiesel ~20–35 % putere și ~25–40 % cuplu, benzină turbo ~15–35 %, benzină aspirat ~5–15 %.
    * „Stage 1” înseamnă doar software, cu piesele de serie. Nu există un standard al termenului.
    * Unde scrie „estimare”, nu am găsit o cifră publicată pentru motorul acela: am luat capătul de jos al regulii (turbo benzină ~10 %, aspirat ~7 %).
    * Tipul de ECU afișat e cel din listele vânzătorilor; unde listele nu se potrivesc între ele, laptopul nu afișează niciun tip.
    * VIN-ul și versiunea de software sunt inventate (codul de producător al mărcii, plus caractere generate din numele mașinii).
  * **Ce e model — hărțile.** Un fișier real are mii de hărți, altele la fiecare ECU. Aici fiecare fel de motor le are pe cele din care se face un Stage 1, construite din curba de cuplu a mașinii, astfel încât cu hărțile de serie modelul dă exact cifrele de serie:
    * **diesel:** dorința șoferului, limitatoarele de cuplu pe trepte, presiunea turbo, limitatorul de fum, presiunea de rampă, avansul injecției, limita de presiune;
    * **benzină turbo:** dorința șoferului, limitatoarele de cuplu, presiunea turbo, avansul aprinderii, lambda la sarcină mare, limita de presiune;
    * **benzină aspirat:** clapeta la pedală, limitatoarele de cuplu, avansul aprinderii, lambda;
    * mașinile cu limitator electronic de viteză (Maybach 250 km/h, Peugeot-ul de 500 km/h) au și harta lui.
  * **Modelul de motor** dă cuplul la sarcină plină, pe fiecare coloană de turație:
    * diesel: aerul pe cursă urmează presiunea (cm³ × mbar × 0,00101 mg; turbina de serie dă cel mult +30 % la mijlocul turațiilor și +14 % la capăt); limitatorul de fum dă cantitatea permisă pentru aerul acela; se injectează minimul dintre ea și ce cer dorința șoferului și limitatoarele (0,734 mg pe Nm și pe cursă, la toți cilindrii: randament 40 %, 42,8 MJ/kg); sub λ 1,3 motorina arde mai prost, sub 1,15 face fum, nu cuplu;
    * benzină turbo: cuplul urmează aerul (presiunea), avansul (0,9 % pe grad până la limita de detonație, care se apropie când crește presiunea) și lambda (optim lângă 0,875);
    * benzină aspirat: clapeta, avansul și lambda;
    * de aceea o singură hartă ridicată face ce ar face și pe mașină. Verificat pe 320d: limitatorul și dorința șoferului +20 % → 199 CP · 364 Nm (îl ține limitatorul de fum); doar presiunea sau doar fumul → nimic; fum fără aer → avertisment de fum; presiune peste limita de protecție → avarie, puterea tăiată; totul +60 % → 226 CP · 475 Nm, cu turbina la limită și fum.
    * presetarea Stage 1 ridică hărțile împreună până la cifrele din tabel (verificat pentru toate cele 16 motoare: abatere de cel mult 0,5 CP și 1 Nm, fără avertismente).
  * **Ce face în joc:** tracțiunea crește cu media dintre câștigul de cuplu și cel de putere; viteza maximă cu rădăcina cubică a câștigului de putere (rezistența aerului crește cu cubul vitezei); limitatorul electronic se mută unde spune harta lui, cel mult până unde ajunge puterea. HUD-ul arată „· Stage 1” lângă numele mașinii. Reglajele rămân după reîncărcare. Măsurat în joc, de pe loc, cu accelerația la podea, pe DN1:

    | Mașina | 0–100 km/h serie → Stage 1 | viteza după 30 s |
    |---|---|---|
    | BMW 320d | 7,9 → 6,3 s | 134 → 145 km/h |
    | Dacia Sandero 0.9 TCe | 11,4 → 8,6 s | 117 → 129 |
    | Opel Corsa 1.2 | 15,2 → 12,7 s | 108 → 113 |
    | VW Golf IV 1.9 TDI | 11,4 → 7,6 s | 117 → 133 |
    | VW Transporter | 11,4 → 8,2 s | 117 → 131 |
    | Peugeot 508 2.0 HDi | 11,0 → 8,7 s | 119 → 129 |
    | Dacia Logan 1.4 | 11,0 → 9,6 s | 119 → 124 |
    | Maybach GLS 600 | 4,9 → 4,5 s (0–200: 18,7 → 16,7 s) | limitator 250 → 289 km/h, cu harta lui ridicată |

  * **Limite, spuse cinstit:**
    * curbele din grafic sunt calculate din hărți, nu măsurate pe stand;
    * în joc 0–100 scade mai mult decât pe o mașină reală (acolo pornirea e limitată de aderență și se pierde timp la schimbarea treptelor, lucruri care aici nu sunt modelate); tracțiunea în treaptă crește cât cuplul, ca în realitate;
    * la Peugeot-ul de 500 km/h Stage 1 nu se simte sub ~360 km/h: până acolo îl limitează aderența (1,43 g), nu puterea. Se simte peste, și la limitator (500 → până la ~599 km/h dacă îi ridici harta);
    * interfața e un desen original („ECU LAB”, „FLASH OBD”), nu copia unui program sau a unui aparat real.
  * **Surse:** ghiduri generale: [Blackcircles](https://www.blackcircles.com/news/car-engine-remapping-guide), [DailyDriven](https://dailydriven.ro/en/ecu-stage-1-remapping-chip-tuning-guide-benefits-and-costs-1596166), [HP Academy](https://www.hpacademy.com/blog/what-is-a-stage-1-tune/); reguli la scriere: [ECUTools](https://ecutools.eu/publications/general-rules-and-safety-precautions-for-working-with-a-vehicle-when-reflashing-ecus), [MG Flasher](https://mgflasher.atlassian.net/wiki/spaces/MGFLASHER/pages/28737557/Vehicle+requirements+and+preparation+for+flashing); cifre pe motoare: [320d](https://chiptuningreseller.com/chip-tuning/cars/bmw/3-serie/e9x-2005-2010/320d/787), [118d](https://chiptuningreseller.com/chip-tuning/cars/bmw/1-serie/e8x-lci-2007-2011/118d/691), [508 2.0 HDi](https://chiptuningreseller.com/chip-tuning/cars/peugeot/508/ph1-2011-2014/20-hdi/3895), [Focus 1.6 TDCi](https://chiptuningreseller.com/chip-tuning/cars/ford/focus/364-ii-2004-2010/1917-16-tdci/1917), [Kuga 2.0 TDCi](https://ndautorepairs.co.uk/remapping/ford-kuga-2008-2013-2-0-tdci-140hp/), [Golf IV 1.9 TDI](https://chiptuningreseller.com/chip-tuning/cars/volkswagen/golf/golf-iv-1997-2003/19-tdi/5057), [T5 2.0 TDI](https://lessandmore.file-service.com/tuning-specs/volkswagen/transporter-multivan/t5-2009-2015/20-tdi-cr-140hp), [A 180 CDI](https://byteflash.co.uk/tuning-files/mercedes/a/w169-2004-2012/180-cdi-109hp/), [Kangoo 1.5 dCi](https://chiptuningreseller.com/chip-tuning/cars/renault/kangoo-express-van-van/881-2013/4248-15-dci/4248), [Doblò 1.3 Multijet](https://chiptuningreseller.com/chip-tuning/cars/fiat/doblo/2015-2020/13-multijet/19306), [Sandero 0.9 TCe](https://ndautorepairs.co.uk/remapping/dacia-sandero-2016-2020-0-9-tce-90hp/), [Corsa 1.2](https://lessandmore.file-service.com/tuning-specs/opel/corsa/c-2000-2006/12i-16v-75hp), [Logan 1.4](https://activemotion-performance.file-service.com/en/tuning-specs/dacia/logan/2004-2012/14i-75hp), [GLS 600](https://chiptuningreseller.com/chip-tuning/cars/mercedes-benz/gls/5502-2023/22767-600-maybach-euro-6d-isc-fcm-2023/22767), [CFORCE 520](https://www.cfmoto.com.au/model/cforce-520).
* **Țara Viselor: o a treia lume, prin portalul de pe malul Prahovei (V135)** (`src/darkworld/` nou: `dreamportal.js`, `dreampass.js`, `dreamsky.js`, `dreamscape.js`, `dreamlife.js`, `dreamaudio.js`; `src/darkworld/state.js`, `restyle.js`, `portal.js`, `loading.js`, `src/geo/trees.js`, `src/geo/canopy.js`, `src/geo/index.js`, `src/sky.js`, `src/post.js`, `src/main.js`):
  * **Unde e portalul:** pe malul Prahovei, imediat după capătul Străzii Gării. Locul e ales din datele hărții, nu ghicit:
    * strada se termină la ~149 m de casă, drumeagul de pe mal e la ~170 m;
    * malul e uscat și neted până la ~192 m, iar apa începe la ~196 m;
    * acolo nu sunt case, pădure sau garduri;
    * portalul stă la 186 m, cu fața spre stradă: îl vezi drept în față când cobori strada.
  * **Cum arată:**
    * un inel de marmură albă cu o bandă de aur, înfășurat de o viță cu flori care strălucesc;
    * deasupra, o semilună de aur cu o stea;
    * două coloane cu globuri de lumină, pe un podium de marmură cu trepte și incrustații aurii;
    * petale și scântei se rotesc în jurul lui;
    * prin deschidere se vede deja Țara Viselor (aurie ziua, violetă noaptea), iar marginea ei strălucește și se rotește.
    * Se deschide când ajungi la ~60 m, cu un arpegiu de harpă, și se închide când te depărtezi la peste ~140 m.
  * **Trecerea:**
    * treci prin el mergând, fără niciun buton;
    * apare un ecran de încărcare în culorile visului: „ADORMI PE MALUL PRAHOVEI — ȚARA VISELOR”;
    * te întorci prin același portal: „TE TREZEȘTI — ÎNAPOI ACASĂ”;
    * cât ești în vis, portalul întunecat de pe deal doarme. Lumile nu se amestecă: în lumea întunecată nu se vede visul, iar în vis nu se vede lumea întunecată.
  * **Efectul de vis** (un pas peste imagine, doar unde se vede visul):
    * **blur de vis:** imaginea se înmoaie cu o copie încețoșată a ei, puțin în centru și tot mai mult spre margini, unde se topește; ce e cu adevărat luminos (cerul, soarele pe un perete, luminile) strălucește;
    * **tentă de galben:** albastrul e ținut în frâu și umbrele sunt încălzite, iar culorile rămân vii (cerul primește puțin mai puțin din ea);
    * **lumina:** o ceață aurie cu distanța; marginile se pierd într-o strălucire aurie (nu în negru); o pată de lumină care trece încet; câteva sclipiri moi în patru raze, care apar și se sting;
    * **halucinații:**
      * imaginea tremură ușor (mai tare spre margini) și „respiră”;
      * culorile alunecă încet, diferit în fiecare parte a ecranului;
      * ce e luminos lasă dâre (cadrele de dinainte persistă o clipă);
      * o a doua imagine, slabă, plutește în jurul primeia (vedere dublă);
      * marginile au o franjă de culoare;
      * la fiecare 14–30 s, o undă trece prin tot ecranul;
      * la fiecare 22–44 s, un val de culoare traversează imaginea în ~4,5 s și întoarce nuanțele pe unde trece.
  * **Cerul de vis:**
    * **ziua:** pastel, crem auriu la orizont, piersică-roz mai sus și albastru-lavandă la zenit;
    * un soare mare și blând, cu haloul de 22° în culorile curcubeului;
    * un curcubeu adevărat, în partea opusă soarelui: arcul principal la 42°, al doilea la 51°, cu culorile în ordinea reală;
    * nori roz ca vata și o auroră slabă;
    * **noaptea:** indigo și violet, stele colorate care sclipesc, o lună uriașă cu halou și aurora mai vie.
  * **Harta, visată:** aceleași forme 1:1, cu alte suprafețe:
    * case în tencuieli pastel cu brâie albe la fiecare etaj, iar nuanța se schimbă încet de la un capăt la altul al satului;
    * acoperișuri din solzi de sidef irizat;
    * drumuri din piatră aurie și trotuare din marmură cu vinișoare roz;
    * pomii sunt înfloriți: roz, alb, auriu, liliachiu; la fel și pădurile de pe dealuri, până la marginea hărții (V135b: întâi rămăseseră verzi, iar pe „Scăzută” verdele lor ieșea în petice printre copacii înfloriți);
    * lucrurile moderne (mașini, stâlpi, cabluri, marcaje) nu sunt acolo, ca în lumea întunecată.
  * **Clădiri de vis:**
    * turnuri de cristal pe casele mai mari din jurul tău: o spirală de sidef răsucită, un inel de aur și un cristal care plutește și se rotește deasupra (roz, turcoaz, auriu, liliachiu);
    * șase insule plutitoare peste vale, fiecare cu iarbă și stâncă dedesubt, cu un pavilion cu cupolă de aur sau un pom înflorit, o cascadă de lumină care cade de pe margine și stânci mici care se rotesc în jur;
    * ciuperci uriașe pe pajiști (nu pe drumuri, în case sau în apă), cu pălării pastel cu pete care strălucesc și lamele luminoase dedesubt;
    * sute de lampioane care se înalță încet de peste tot;
    * polen auriu care sclipește în aer și petale de trandafir care cad.
  * **Creaturi fictive:**
    * **balene de cer:** 4–6, după calitate, plus un pui lângă mama lui. Înoată în bucle mari peste vale, mereu la ~50–80 m peste cel mai înalt teren de sub bucla lor. Prima trece pe deasupra râului, lângă portal, și e primul lucru pe care îl vezi dincolo de el. Seamănă cu balena cu cocoașă: aripioare lungi și albe, pliuri pe gât, burta de sidef. Au pete pe flancuri care pulsează și strălucesc mai tare noaptea, și le auzi cântecul;
    * **meduze de lumină:** urcă încet prin aer în jurul tău; clopotul pulsează, tentaculele unduiesc;
    * **pești koi zburători:** în bancuri, deasupra acoperișurilor (kohaku, showa, ogon, tancho), cu cozi lungi ca un văl;
    * **fluturi luminoși** deasupra ierbii din jurul tău;
    * **cerbi-spirit:** cerbi din lumină, cu coarne de cristal, care pasc pe pajiști și se plimbă încet. Dacă te apropii la ~13 m, fug și se topesc în aer; turma apare apoi în altă parte.
  * **Sunetul** (Web Audio, generat în joc, fără fișiere):
    * un pad de acorduri lente (fa lidian: Fmaj9, Am11, Dm9, Si♭maj9) care alunecă dintr-unul în altul;
    * o cutie muzicală cu clopoței rari și, din când în când, o frază;
    * cântecul balenelor, din direcția celei mai apropiate, mai încet cu distanța și cu ecou;
    * zumzetul de sticlă al portalului;
    * harpa la deschidere și glissando-ul la trecere.
    * Nivelurile, măsurate offline: padul ~-31 dBFS RMS, o balenă apropiată ~-26 dBFS RMS, trecerea cu vârfuri pe la ~-9 dBFS.
  * **Reglat pe măsurători, nu după ochi:**
    * am citit pixelii aceleiași imagini cu pasul de vis pornit și oprit și am găsit că estomparea lui amplifica lumina de 1,26–1,52 ori, pentru că ponderile ei nu adunau 1;
    * după normalizare, imaginea cu pasul pornit păstrează culorile și adâncimea; cerul nu mai iese alb ars;
    * pereții pastel au albedo ~0,5–0,8, ca vopselele deschise reale, nu alb pur.
  * **Testat în jocul complet** (trecere reală, mergând prin portal; capturi de zi și de noapte):
    * intrarea și ieșirea funcționează;
    * portalul întunecat funcționează în continuare, iar lumea întunecată arată ca înainte;
    * 472 de programe de shader se compilează toate, fără nicio eroare;
    * în vis se desenează mai puțin decât acasă (~1.735 de apeluri de desenare pe cadru, față de ~2.156), pentru că lucrurile moderne lipsesc acolo;
    * acasă, creaturile și clădirile de vis nu mai lucrează deloc.
  * **Limite, spuse cinstit:**
    * creaturile sunt de atmosferă: nu te ating și nu le poți atinge, doar cerbii fug de tine;
    * insulele plutitoare și buclele balenelor sunt mereu în aceleași locuri;
    * testele sunt făcute pe randare software (SwiftShader); pe o placă video reală totul merge mult mai repede.
* **Castele în lumea de dincolo, și intri în ele (V134)** (`src/darkworld/castles.js` și `src/darkworld/castlelight.js` noi; `src/darkworld/knights.js`, `src/darkworld/wraiths.js`, `src/darkworld/restyle.js`, `src/geo/trees.js`, `src/lighting.js`, `src/main.js`):
  * **Unde sunt:**
    * **castelul mare de pe Dealul Crucii:** pe locul cel mai înalt și mai neted de lângă cruce, departe de pădure, de cruce, de magazie, de releu, de buncăr și de Maybach; poarta e spre cruce;
    * **celelalte castele (4–10, după calitate):** pe înălțimile cele mai proeminente ale hărții, departe de case, de drumuri, de păduri și unul de altul; sunt mereu în aceleași locuri, iar cam o treime sunt ruine.
  * **Cum arată:**
    * ziduri crenelate, așezate pe teren denivelat, cu drumul de strajă la același nivel peste tot;
    * turnuri rotunde la colțuri, cu acoperiș conic de ardezie sau cu creneluri;
    * o poartă între două turnuri, cu grilaj;
    * un donjon cu turnulețe pe colțuri, ferestre-fantă și stindardul albastru al ordinului, cu soarele auriu;
    * dincolo, castelele aruncă umbre.
  * **În castelul mare se intră peste tot (total funcțional):**
    * **Poarta:**
      * grilajul de fier e ridicat; **E** îl coboară (cade în ~1 s, cu zgomot de lanțuri și o bufnitură) și **E** îl ridică la loc (~4 s, tras pe lanțuri);
      * coborât, nu poți trece;
      * doi cavaleri păzesc poarta, iar pe turnurile porții ard torțe.
    * **Spre donjon:**
      * podeaua sălii e ridicată peste pământ, ca la donjoanele vechi;
      * din curte, o scară de piatră cu parapet urcă de-a lungul fațadei până la ușă;
      * ușa dublă de stejar, ferecată, e deschisă; **E** o închide și **E** o deschide.
    * **Sala tronului (parterul, înalt de 8 m):**
      * tronul stă pe un podium cu trei trepte, sub stindardul ordinului;
      * două mangaluri aprinse și un covor roșu de la ușă până la tron;
      * două mese lungi, cu bănci, farfurii și pocale aurite și lumânări;
      * torțe între stindardele de pe pereți și un candelabru cu lumânări;
      * patru cavaleri de gardă, doi la ușă și doi lângă tron, care întorc capul după tine.
    * **Scările prin ziduri:** ca la donjoanele adevărate, scările urcă prin grosimea zidurilor laterale (3,2 m), luminate de torțe și de ferestre-fantă:
      * din sală, la etajul 1;
      * prin celălalt zid, la etajul 2;
      * iar prin primul zid, pe acoperiș.
    * **Etajul 1, armurăria:**
      * rastele cu spade și sulițe;
      * armuri pe suporturi și scuturi pe pereți;
      * o masă cu o hartă, butoaie și lăzi.
    * **Etajul 2, camera stăpânului:**
      * pat cu baldachin albastru și un cufăr la picioarele lui;
      * cămin cu foc;
      * birou cu lumânare și carte, un dulap și un covor.
    * **Acoperișul:**
      * creneluri de jur împrejur;
      * patru turnulețe cu acoperiș conic, la colțuri;
      * steagul ordinului pe catarg și priveliștea peste tot ținutul.
    * **Zidurile:**
      * din curte, două scări de piatră urcă pe ziduri;
      * drumul de strajă înconjoară toată incinta, în spatele crenelurilor, cu un parapet scund spre curte;
      * trece prin camerele turnurilor de la colțuri, prin turnurile porții și pe deasupra porții.
  * **Lumina dinăuntru:**
    * în donjon nu intră soarele, iar cerul se vede doar slab, prin ferestrele-fantă și prin ușă;
    * interiorul e luminat de focuri: torțe, mangaluri, candelabru și cămin;
    * fiecare foc are lumina lui caldă, care scade cu distanța și pâlpâie;
    * flăcările sunt desenate ca lumină, nu ca obiecte solide;
    * cavalerii dinăuntru sunt luminați la fel.
  * **Castelele mici (cele care nu sunt ruine):**
    * donjon cu scară exterioară și ușă;
    * trei niveluri: sala, camera gărzii și cămara;
    * scări prin ziduri până pe acoperiș;
    * drum de strajă cu scară din curte;
    * grilaj la poartă și doi paznici.
  * **Doar dincolo:**
    * toate acestea sunt solide și se calcă pe ele numai în lumea de dincolo;
    * în lumea ta castelele nu există: nu se văd și nu te opresc;
    * copacii de pe hartă care ar sta în interiorul zidurilor nu sunt dincolo (nici nu se văd, nici nu te opresc), iar în lumea ta rămân toți la locul lor;
    * stafiile nu intră în castele.
  * **Testat în jocul complet, cu jucătorul real** (tastele ținute apăsat, cu coliziunile și podelele jocului):
    * **turul donjonului mare:** 17 puncte de la curte până pe acoperiș: scara exterioară, ușa, sala, cele trei scări prin ziduri, etajele și acoperișul; înălțimea a fost exactă la fiecare punct (sala 141,77 m, etajele 149,77 m și 156,77 m, acoperișul 163,77 m);
    * **turul zidurilor:** scara din curte, drumul de strajă, camera unui turn, zidul următor (154,51 m), totul trecut;
    * **ușa:** închisă, te oprește; deschisă, treci;
    * **grilajul:** coborât, rămâi afară; ridicat, treci;
    * **castelul mic:** turul donjonului și al zidurilor, trecute;
    * 401 programe de shader, fără erori;
    * capturi: poarta cu gărzi și torțe, de zi și de noapte; curtea și donjonul; sala tronului de la ușă, tronul de aproape, sala spre ușă; scara din zid; armurăria; camera stăpânului; acoperișul; drumul de strajă și camera turnului; grilajul coborât; castelul mic.
  * **Limite, spuse cinstit:**
    * lumina focurilor nu face umbre: trece prin mobilă, iar pereții și podelele sunt despărțite doar după orientarea lor;
    * gărzile stau pe loc (întorc doar capul) și nu te opresc;
    * camerele turnurilor de pe ziduri sunt luminate ca afară (au uși deschise de ambele părți), iar acoperișurile conice ale turnurilor nu se urcă;
    * castelele mici au încăperile mai simplu mobilate;
    * în curți crește iarba dealului; podeaua sălii e ridicată deasupra ei.
* **Lumea de dincolo, un sat medieval întunecat: suprafețe vechi, case schimbate, nimic modern (V133)** (`src/darkworld/restyle.js` și `src/darkworld/medieval.js` noi; `src/darkworld/state.js` (`nwOnly`), `src/geo/buildings.js`, `src/geo/index.js`, `src/poles.js`, `src/main.js`):
  * **Aceeași hartă 1:1, altă „piele”:** fiecare casă își păstrează forma exactă; se schimbă doar suprafața, numai unde privirea intră în lumea de dincolo (același test pe fiecare pixel, `dwRestyle`). Modele procedurale în metri reali, fără texturi:
    * **pereții:** paiantă (tencuială între bârne de stejar: tălpi și cosoroabe la fiecare etaj, o riglă la mijloc, stâlpi la 1,4 m, contrafișe) sau zidărie din piatră în asize, după tipul casei; ferestrele rămân;
    * **acoperișurile înclinate:** ardezie în rânduri decalate;
    * **drumurile:** asfaltul devine caldarâm, iar betonul și pavelele devin dale de piatră.
  * **Nimic modern dincolo** (`nwOnly`, inversul lui `dwOnly`):
    * dispar mașinile, oamenii în haine de azi, stâlpii de curent și de iluminat (cu brațe, izolatori, cutii și lămpi), firele, stâlpii de înaltă tensiune, conducta de gaz și marcajele drumurilor;
    * umbrele lor se sting când treci prin portal (3.000 de obiecte), iar coliziunile lor (13.952: stâlpi, stâlpi de înaltă tensiune, mașini) devin „fantome”, ca să nu te lovești de un stâlp care nu se vede; verificat la trecerea în ambele sensuri (toate dezactivate dincolo, toate înapoi la întoarcere);
    * în lumea ta, toate rămân neschimbate (verificat).
  * **Casele schimbate și ca formă** (`medieval.js`), aproape de tine, doar dincolo:
    * pe un colț al caselor mari (de la 95 m² în sus, pe o rază de 280 m): un turn rotund de piatră, ridicat cu 2,2 m peste streașină, cu un brâu de console, un acoperiș conic de ardezie, o săgeată în vârf și flamura albastră a ordinului;
    * pe colțurile caselor din jur (pe o rază de 120 m): torțe de fier care ard și pâlpâie;
    * după calitate: 24–72 de turnuri și 150 de torțe, fiecare tip desenat o singură dată (obiecte instanțiate).
  * **Testat în jocul complet:**
    * trecere reală prin portal, 396 de programe de shader, fără erori;
    * capturi: strada casei dincolo (caldarâm, fără mașini, stâlpi, fire sau marcaje), o casă cu paiantă și ardezie, aceeași stradă în lumea ta, neschimbată;
    * paznicii noi, cu armură gri.
* **Cerul de dincolo, mov; cavalerii, cavaleri adevărați (V132)** (`src/darkworld/darksky.js`, `src/darkworld/darkpass.js`, `src/darkworld/knights.js`):
  * **Cerul, cu tentă de mov** (cum ai cerut):
    * bolta e mov-violet aprins jos, la orizont, și negru-violet sus;
    * norii sunt luminați de jos în mov (înainte, purpuriu);
    * fulgerele sunt alb-violet;
    * flăcările exterioare ale coroanei soarelui negru sunt magenta, iar inelul interior rămâne alb-auriu;
    * ceața din depărtare bate și ea spre mov.
  * **Cavalerii: normali, nu răufăcători, cu armură gri și mai multe detalii:**
    * oțel gri lustruit; metalicitatea e mai mică, ca să rămână gri în orice lumină, nu o oglindă a unui cer întunecat;
    * platoșă canelată, cu marginea plăcii de jos și nituri; za sub poale și la gât; cotiere și genunchiere cu aripioare, fără țepi; mănuși cu lame la degete; încălțări de plăci cu lame, fără vârfuri ascuțite;
    * coif bascinet cu viziera coborâtă: o fantă întunecată pentru ochi și găuri de respirat, nu ochi aprinși; fără coarne sau creastă; un panaș alb-albastru;
    * tunică și mantie albastre, cu tivul drept și o bandă aurie; blazonul ordinului e un soare auriu întreg (înainte, un soare negru frânt);
    * o sabie în teacă la șold, iar spada mare are mărul aurit;
    * la apropiere, conducătorul ridică spada în salut.
* **Lumea de dincolo prinde viață: cavaleri, dragoni, stafii (V131)** (`src/darkworld/` nou: `knights.js`, `dragons.js`, `wraiths.js`; `state.js` (`dwOnly`), `src/main.js`):
  * **Doar acolo:**
    * fiecare creatură se vede numai unde privirea intră în lumea de dincolo, prin același test pe fiecare pixel (`dwOnly`, care merge pe obiecte simple, instanțiate și cu schelet);
    * din lumea ta le vezi doar prin portal;
    * umbrele lor apar doar în lumea lor.
  * **Cavalerii negri:**
    * armură de plăci înnegrită, coifuri cu coarne și fanta în T care arde roșu;
    * tunici purpurii cu un blazon original: un soare negru frânt;
    * spade mari, halebarde, scuturi;
    * desenați toți cu 10 apeluri de desen (obiecte instanțiate), ~1.700 de triunghiuri fiecare.
  * **Patrulele:**
    * 2–4 cavaleri în șir, pe marginea drumurilor reale ale hărții: urmează intersecțiile și se întorc la capetele de drum;
    * apar la 40–160 m, unde nu te uiți;
    * după calitate, sunt 6–16 cavaleri.
    * Dacă te apropii sub 12 m, se opresc, se întorc spre tine, iar conducătorul ridică spada; după ~5 s își reiau marșul.
  * **Paznicii portalului:**
    * doi cavaleri de partea cealaltă a deschiderii, cu fața spre ea și spadele înfipte în piatră;
    * își întorc coiful după tine;
    * din lumea ta îi vezi prin portal când urci pe dais.
  * **Dragonii:**
    * 2–3 dragoni din solzi de obsidian, cu cusături de jăratic pe burtă și pe gât, coarne, ochi aprinși, aripi de liliac cu degete osoase și coadă lungă;
    * fiecare e un singur obiect cu schelet: 26 de oase, ~4.300 de triunghiuri, totul procedural;
    * zboară în cercuri largi, la 300–900 m de tine și 125–300 m deasupra solului, se înclină în viraje și bat din aripi.
    * O dată la 35–75 s, unul coboară în picaj (primul la 12–20 s după ce intri în lumea de dincolo): trece la 30–60 m în lateral și 32–48 m deasupra solului, răcnește și scuipă foc 2–3 s. Nu coboară niciodată sub 30 m.
  * **Stafiile:**
    * 6–16 figuri cu glugă, palide, fără picioare, cu poalele destrămate în fâșii;
    * plutesc încet prin păduri, la 14–70 m de tine;
    * se văd puțin ziua și bine la apus și noaptea.
  * **Sunetul (procedural):** doar în lumea de dincolo, toate din locul lor, cu ecoul ei:
    * cavalerii: pașii, armura și sunetul spadei (−9,5 dBFS la 3 m);
    * dragonii: bătaia aripilor, răcnetul (−6 dBFS la 60 m, se aude slab până la 1,5 km) și focul.
  * **Testat în jocul complet** (Chromium headless, calitate Medie):
    * se încarcă fără erori; toate programele de shader se compilează (331);
    * din lumea ta, de pe dais, la 4 m: prin portal se văd cei doi paznici de dincolo, cu fanta roșie aprinsă (de pe scară, de mai jos, rămân sub marginea elipsei);
    * dincolo: paznicii lângă portal, prin care se vede lumea ta;
    * o patrulă de 12 cavaleri pe strada casei;
    * un dragon prins în picaj la 76 m, la 64 m deasupra solului, cu focul aprins;
    * stafiile sunt 9 în pădurea de lângă portal; noaptea se văd doar ca niște umbre palide printre copaci, deci sunt un efect discret.
  * **Limite, spuse cinstit:**
    * mersul cavalerilor e un ciclu simplu: tălpile alunecă puțin, iar pe pante abrupte piciorul din deal intră câțiva cm în pământ;
    * cavalerii nu se ciocnesc de clădiri și nu se pot ataca;
    * focul dragonilor nu luminează scena (nicio lumină dinamică în plus);
    * de la 150–250 m, dragonii se văd doar ca siluete.
* **Portalul de pe deal și lumea de dincolo: aceeași hartă, 1:1, în stil dark fantasy, puțin pixelată (V130)** (`src/darkworld/` nou: `state.js`, `portal.js`, `loading.js`, `darkpass.js`, `darksky.js`, `embers.js`, `darkaudio.js`; `src/post.js`, `src/sky.js`, `src/geo/index.js`, `src/main.js`):
  * **Unde:**
    * la pinul tău, 45°07'16.1"N 25°41'55.7"E (45.121139, 25.698806), care cade în joc la (−242,3; −1724,7);
    * locul e o pajiște în pantă la marginea pădurii, la ~1,7 km de casă și ~450 m de cel mai apropiat drum;
    * daisul stă la 7,6 m de pin, mai jos pe pantă, spre casă, unde panta se îndulcește de la ~0,45 la ~0,25 m/m;
    * din meniu, „Portal” te duce la 24 m în fața lui.
  * **Portalul:**
    * o terasă de piatră săpată în deal (raza de 5,6 m), un dais de 8 m cu 3 trepte și o scară de 11 trepte pe zidul de sprijin, spre sat;
    * o arcadă din blocuri de bazalt cu rune care pulsează violet-purpuriu și crăpături de jăratic, plus două brazere cu flăcări;
    * deschiderea e o elipsă de 3,2 × 4,6 m, cu un inel de energie pe margine și scântei care se rotesc în jur;
    * totul e procedural: ~8.100 de triunghiuri, 9 apeluri de desen, nicio lumină nouă;
    * piatra e solidă și se poate urca pe ea: 55 de coliziuni și o zonă de teren pentru terasă, dais și scară.
  * **Deschis în timp real:**
    * de departe e o fantă luminoasă;
    * când te apropii sub ~70 m, se deschide în ~3 s, cu sunetul ei;
    * rămâne deschis cât ești aproape și se închide încet peste ~150 m.
  * **Prin deschidere se vede lumea de dincolo, live:** același loc, din același punct, cu tot ce se mișcă (copacii în vânt, mașinile, oamenii), dar în stilul ei. Nu e o imagine: e aceeași lume.
  * **Cum e făcut (o singură randare):**
    * ambele lumi sunt aceeași scenă, desenată o singură dată;
    * pentru fiecare pixel, un test analitic decide în care lume e: dacă raza de la ochi la ce se vede trece prin elipsa deschiderii înainte de suprafață;
    * în lumea ta, lumea de dincolo se vede doar prin deschidere; dincolo, peste tot în afară de deschidere, prin care se vede lumea ta;
    * același test e folosit de pasul final de post-procesare, de cer și de particule (`darkworld/state.js`);
    * pasul e oprit, deci nu costă nimic, cât deschiderea nu e în cadru.
  * **Stilul lumii de dincolo:**
    * puțin pixelat: blocuri de ~3 px la 1080p (înălțimea ecranului / 360);
    * paleta: umbre violet-negru, apoi prună, gri-albăstrui rece, os cenușiu și jăratic pentru luminile cele mai puternice;
    * ~30 % din nuanța reală rămâne, ca focul, luna și frunzele să se recunoască; luminozitatea are 14–20 de trepte, cu dithering Bayer 4×4;
    * contururi de cerneală pe marginile obiectelor;
    * ceață violetă rece în văi, ceață purpurie în depărtare, vignetă puternică;
    * cerul: un soare negru cu coroană arzătoare, exact unde e soarele, și nori de furtună care se rotesc, luminați de jos în purpuriu; noaptea, o lună roșie ca sângele;
    * fulgere purpurii la 7–25 s, cu tunetul după întârzierea distanței;
    * jăratic care urcă și cenușă care cade în jurul tău: 300–1.200 de particule, după calitate, doar în lumea aceea.
  * **Trecerea:**
    * treci prin deschidere pe jos, din orice parte;
    * vine un ecran scurt de încărcare (~2,1 s): o explozie de lumină, „TĂRÂMUL DE DINCOLO” (înapoi: „ÎNTOARCEREA”) și „Aceeași hartă. Aceeași vale. Altă lume.”;
    * runele de pe ecran se aprind pe măsură ce se face lucrul real: schimbarea lumii, sunetul, compilarea shaderelor;
    * te întorci prin același portal; dacă treci înapoi chiar în timpul ecranului, trecerea așteaptă și nu se pierde.
  * **Sunetul (procedural, fără fișiere):**
    * în lumea ta, totul e identic (bit cu bit);
    * dincolo, sunetele jocului se întunecă (−11 dB la 4–8 kHz, −25 dB la 8–16 kHz) și răsună într-o sală de 4,4 s;
    * peste ele: un vânt care urlă, o dronă joasă, clopote îndepărtate la 20–40 s și un cor slab;
    * portalul zumzăie din locul lui (−28 dBFS la 5 m, se pierde spre 100 m), cu pârâituri;
    * deschiderea are sunetul ei; trecerea are un vârtej care te trage și o bubuitură spre dincolo, sau o eliberare luminoasă la întoarcere.
  * **Tot jocul merge și dincolo:** camera de corp și GoPro-ul (cu vederile laterale), oglinzile, mașinile, armele, megafonul, buncărul.
  * **Testat în jocul complet** (Chromium headless, calitate Medie):
    * se încarcă fără nicio eroare; toate programele de shader se compilează (348);
    * „Portal” din meniu te duce în fața lui, iar deschiderea se deschide în timp real (18 % la sosire, apoi complet în ~3 s), la 3,2 × 4,6 m;
    * pe jos, trecerea dă un singur „enter”, exact la planul deschiderii: ecranul „TĂRÂMUL DE DINCOLO”, apoi lumea schimbată în ~2,1 s, cu un mesaj;
    * înapoi: „ÎNTOARCEREA” și lumea ta;
    * capturi:
      * din lumea ta: portalul și, prin el, lumea de dincolo;
      * din lumea de dincolo: portalul și, prin el, lumea ta, în culorile ei;
      * valea și strada casei în lumea de dincolo;
      * luna roșie, noaptea;
    * un defect găsit de test și reparat: noaptea, cerul de dincolo arăta soarele negru în locul lunii, pentru că jocul folosește luna drept „soare” noaptea.
  * **Limite, spuse cinstit:**
    * blocurile de pixeli sunt fixe pe ecran: tremură ușor la mișcare, ca la jocurile 3D pixel-art;
    * pe calitatea „Scăzută” nu există buffer de adâncime, așa că obiectele aflate în fața deschiderii nu se ordonează corect față de ea;
    * reflexiile și lumina ambientală rămân ale lumii tale (stilul le întunecă);
    * costul în lumea de dincolo, estimat: ~0,3–0,6 ms pe cadru la 1080p pentru imagine și până la ~15 % dintr-un nucleu pentru sunet (reverbul).
  * **Echipa:** agenți cu roluri de studio, fiecare cu modulul lui, testat separat:
    * grafică și tehnică artistică: pasul, cerul, particulele;
    * mediu și gameplay: portalul, terenul, trecerea, ecranul de încărcare;
    * sunet;
    * integrarea în joc și testele complete le-am făcut eu.
* **Jocul se deschide din nou: memoria de la încărcare, mutată din heap-ul JavaScript (V129)** (`src/geo/data.js`, `src/geo/roads.js`, `src/geo/pitigaia.js`):
  * **De ce cădea** (fața tristă din Chrome, panoul gri din aplicație):
    * Chrome îi dă heap-ului JavaScript (V8) cel mult jumătate din RAM, plafonat la 4 GB pe 64 de biți (codul V8: `Heap::OldGenerationSizeFromPhysicalMemory`, `kDefaultMaxHeapSize`);
    * la construcția hărții, vârfurile (25,5 milioane, cu poziții, normale, UV și culori: 220 de milioane de numere) se strângeau în liste JS obișnuite, adică în heap, câte 8 octeți fiecare (1,7 GB), plus copiile de la fiecare creștere;
    * vârful heap-ului ajungea la 3,25 GB pe „Medie” (și mai mult pe „Înaltă”, implicită pe procesoarele cu 8+ nuclee). Când trecea de limită, Chrome închidea pagina.
  * **Ce s-a schimbat:**
    * vârfurile se scriu direct în buffere `Float32Array` care cresc prin dublare (4 octeți pe număr, în afara heap-ului);
    * drumurile (panglicile) se scriu direct în `Float32Array` de mărimea exactă;
    * buclele rulate de milioane de ori (punct în poligon, distanța la drum) nu mai creează obiecte la fiecare pas.
  * **Măsurat** (Chromium headless, aceeași hartă; heap-ul V8 citit prin CDP `Runtime.getHeapUsage` în timpul încărcării):
    * vârful heap-ului V8 pe „Medie”: **3.248 MB → 566 MB**; pe „Înaltă”: **3.365 MB → 579 MB**; pe „Ultra” (doar codul nou): 692 MB;
    * buffer-ele geometriei (1,7–2,5 GB, după calitate) nu intră în limita heap-ului;
    * cu limita de 2 GB (ca pe un PC cu 4 GB RAM): **codul vechi cade** („Target crashed”, după 45 s), **codul nou se încarcă**;
    * memoria procesului paginii, la vârf: 3.704 → 3.433 MB.
  * **Aceeași hartă:** toate plasele hărții (4.372 pe „Medie”, 4.400 pe „Înaltă”), comparate bit cu bit (poziții, normale, UV, culori): identice.
* **Megafonul de pe stâlpul din pădure, cu butonul lui (V129)** (`src/megafon.js` și `assets/audio/megafon.mp3` noi; `src/main.js`):
  * **Unde:**
    * pe drumul prin pădure, la ~3 km de casă, la pinul tău (45.112388 N, 25.689594 E);
    * pinul cade în joc la (−355,9; −2931,4), cu proiecția hărții (`geo/build_geo.py`), și cel mai apropiat stâlp de beton al satului e la 10,7 m de el; pe acela stă megafonul;
    * dacă harta n-ar avea niciun stâlp la mai puțin de 40 m, jocul ar pune unul al lui, la fel ca ale satului (beton, 9,5 m).
  * **Butonul, pe fața stâlpului dinspre drum, la 1,25 m:**
    * o cutie galbenă de tablă (10 × 30 × 22 cm), prinsă pe stâlp cu două bride;
    * pe ea, un buton ciupercă roșu de 12 cm, luminat din interior, cu un inel luminos în jur; pulsează încet și, cât cântă megafonul, repede;
    * o lampă portocalie pe cutie, care clipește cât cântă;
    * deasupra, plăcuța roșie „MEGAFON · APASĂ BUTONUL”, ușor luminată, ca să se citească și noaptea.
  * **Megafonul, la 6,2 m pe stâlp:**
    * o pâlnie de 42 cm cu driverul ei, pe o consolă, îndreptată spre drum și puțin în jos;
    * cablul coboară pe stâlp până la cutie.
  * **Cum îl folosești:**
    * de aproape (sub 2,4 m), cu privirea pe buton: „E — pornește megafonul”;
    * a doua apăsare pe E îl oprește; altfel se oprește singur la sfârșitul sunetului (30 s).
  * **Sunetul:**
    * fișierul tău (AAC, 30 s), convertit în MP3 de 192 kbps și normalizat la −16 LUFS (ffmpeg `loudnorm`, EBU R128), ca să nu fie nici șoaptă, nici zgomot;
    * în joc trece printr-o „voce de pâlnie”: fără bas sub 140 Hz (gâtul pâlniei nu-l redă), +4 dB pe 2,4 kHz, puțină saturație din driver;
    * se aude de unde e:
      * scade cu distanța (1/d de la 8 m) și tace peste 700 m;
      * în spatele pâlniei e cu ~10 dB mai încet decât în fața ei;
      * departe, aerul îi taie înaltele;
      * vine din stânga sau din dreapta, după cum stai;
      * are un ecou de la dealuri, la 0,42 s;
    * din mașină se aude mai încet și înfundat (fără înalte), din buncăr aproape deloc.
  * **Testat în joc** (Chromium headless, Web Audio pornit, sunetul cântând):
    * stâlpul găsit la 10,7 m de pin; E arată „E — pornește megafonul”, pornește sunetul (30,0 s, stereo, 44,1 kHz), a doua apăsare îl oprește;
    * câștigul: 0,60 lângă buton; 0,35 la 20 m în fața pâlniei și 0,10 la 20 m în spatele ei (−10,7 dB); 0,05 la 120 m, unde aerul taie înaltele de la 8,9 kHz la 6,2 kHz;
    * întors cu umărul spre stâlp, sunetul trece într-o parte (balans 0,85).
* **Postul 7 devine un centru de operațiuni modern, cu sistemul VEGHE (V128)** (`src/bunker.js`, `src/system.js`, `src/netsim.js`, `src/cctv.js`, `src/main.js`; scos: `src/laptop.js`):
  * **Intrarea:**
    * rămâne cea din V126: trapa de lângă Maybach (E), puțul cu scară și sasul;
    * ușa etanșă e acum din oțel vopsit, cu cititor de card și lampă de stare.
  * **Sala (6,8 × 7 m, 2,9 m înălțime):**
    * **Podeaua:** pardoseală tehnică din plăci de 600 × 600 mm. Plăcile din fața rackurilor sunt perforate (culoarul rece, pe unde vine aerul de la răcitoare).
    * **Rackurile:**
      * două rânduri de rackuri de 19", 42U (600 × 1070 × 2000 mm), cu fața spre culoar și spatele la 30 cm de perete (culoarul cald);
      * înăuntru: servere de 1U și 2U cu sertarele de discuri, rafturi de stocare, servere GPU, switch-uri și patch panel-uri cu cablurile lor;
      * fiecare LED de disc și de port clipește după activitatea lui: 2.008 LED-uri, desenate ca o singură plasă instanțiată.
    * **Echipamentele:**
      * un răcitor în fiecare rând;
      * UPS de 60 kVA cu dulapul lui de baterii Li-ion; ecranele lor arată starea reală;
      * un generator diesel în spatele peretelui.
    * **Restul:**
      * jgheaburi de cabluri deasupra rackurilor, cu cupru albastru și fibră galbenă;
      * stingere cu gaz inert: două butelii IG-541, cu duzele în tavan;
      * lumini LED liniare de 4000 K, care se aprind când cobori.
  * **Curentul:**
    * postul se alimentează din faza L2 a postului de transformare din pădure;
    * dacă tai curentul comunei, UPS-ul ține sarcina ~9 s, cât pornește generatorul; între timp ard doar luminile de urgență, iar girofarul portocaliu se rotește;
    * revenirea pe rețea se face după ~4 s;
    * se aud ventilatoarele serverelor, răcitoarele, dieselul și bipurile UPS-ului.
  * **Consola, peretele video și masa:**
    * **Consola:** un birou în trei părți, cu trei monitoare de 27" care arată sistemul live: panoul, harta rețelei și terminalul.
    * **Peretele video:**
      * deasupra consolei sunt opt ecrane de 49" cu camere live, desenate pe rând (fiecare cam o dată pe secundă);
      * peste imagine apar numele, ora și REC/IR.
    * **Masa de situație:** în mijlocul sălii, cu harta comunei (drumurile și camerele, verzi cele preluate).
  * **Sistemul VEGHE (E la consolă, Esc iese):**
    * o interfață de operațiuni pe tot ecranul, nu un desktop vechi: bara de stare sus, aplicațiile în stânga, asistentul în dreapta;
    * aplicațiile: Panou, Terminal, Rețea, Camere, Energie, Meteo · NOR, Vehicule, Web și Jurnal.
  * **Hacking ca la un test de intruziune, nu cu parole de pe bilețele:**
    * **Pașii:**
      * găsești gazdele (`scan`);
      * le sondezi porturile (`probe`);
      * cauți slăbiciunile versiunilor lor (`vulns`);
      * intri (`breach`), apoi le comanzi (`act`).

      Se face în terminal (Tab completează, ↑↓ istoricul, Ctrl+C oprește) sau din harta rețelei, cu bara de progres.
    * **Țintele:**
      * nodul SCADA al postului de transformare (curentul comunei, pe faze);
      * controlerul felinarelor;
      * lansatorul antigrindină (furtună, ploaie, senin, trăsnet);
      * stația meteo;
      * camerele comunei;
      * unitățile telematice ale mașinilor (faruri, claxon, alarmă).
    * **Progresul:** ce ai preluat se păstrează între sesiuni.
    * **Spus cinstit:** serviciile, protocoalele și slăbiciunile (ID-uri NX-....) sunt inventate pentru joc. Se joacă la fel ca în realitate, dar nu te învață nimic ce ar merge pe un sistem real.
  * **Camere, mai multe și mai precise:**
    * **Câte și unde:** 29 de camere:
      * sala, consola și sasul postului;
      * trapa și Maybach-ul;
      * câte una la fiecare loc din comună pe care îl arată fotografiile (gara, castelul, podul, DN1...), pe stâlp, la ~3,4 m.
    * **Imaginea:**
      * după calitatea grafică: 480 × 270 pe Low, 640 × 360 pe Medium, 960 × 540 pe High și 1280 × 720 pe Ultra (în V126: 320 × 180);
      * culorile sunt cele din imaginea jocului: curba ACES a jocului, expunerea lui și codarea sRGB făcută de placa video. V126 le aproxima.
    * **Ce pot:**
      * noaptea trec pe infraroșu, alb-negru;
      * cele PTZ se rotesc și fac zoom 1–8×: tragi cu mausul și folosești rotița;
      * orice cameră poate fi pusă pe un ecran al peretelui video.
    * **Accesul:** camerele comunei sunt blocate până le preiei (una câte una sau „Preia toate camerele”).
  * **Asistentul AI:**
    * **Ce e:** Claude însuși, prin capabilitatea `sample` a artefactului, cu funcțiile sistemului ca unelte: scanează, intră în dispozitive, taie curentul, aduce furtuna, deschide camere.
    * **Cum vorbiți:**
      * răspunde în română;
      * îți poate citi răspunsurile cu voce (`tts`);
      * îi poți vorbi (`dictation`, în Chrome sau Edge, pe claude.ai).
    * **Când merge:**
      * când jocul e deschis de pe linkul lui de pe claude.ai; la prima întrebare îți cere acordul;
      * consumă din utilizarea ta de Claude;
      * local spune clar că nu e disponibil.
  * **Internetul:**
    * **Cum merge:**
      * aplicația Web și asistentul deschid pagini reale prin navigatorul integrat al aplicației desktop Claude (serverul MCP local al aplicației: `navigate`, apoi `get_page_text`);
      * merge doar în aplicația desktop și doar pentru proprietarul jocului.
    * **În browser sau local:** pagina jocului nu are voie să iasă pe internet, așa că aplicația Web spune asta, în loc să mimeze ceva.
    * **Neverificat:** n-am putut testa de aici apelurile către navigator, pentru că forma exactă a argumentelor nu se poate citi la serverele locale.
  * **Verificat:**
    * **Interfața**, pe o pagină de test cu datele jocului simulate:
      * toate aplicațiile;
      * comenzile din terminal;
      * preluarea dispozitivelor din hartă;
      * PTZ-ul;
      * calea asistentului cu unelte, printr-un `sample` simulat: scanare → preluarea nodului SCADA → tăierea curentului.
    * **În joc (capturi):**
      * sala, din ambele capete;
      * rackurile, de aproape;
      * consola și sasul;
      * peretele video plin, cu fiecare imagine sub numele ei;
      * imaginile reale ale camerelor citite din sistem: sala, consola, trapa, Maybach-ul.

      Pe drum am găsit și corectat:
      * un nume nedefinit, din cauza căruia sala nu se construia;
      * ordinea în oglindă a ecranelor de pe perete;
      * harta de pe masă, întoarsă invers;
      * reflexele albe de pe ecrane.

      Fișierele noi trec ESLint fără nicio eroare.
* **Camera de corp: mai sus pe piept, arma la vedere, fără pixeli (V127)** (`src/main.js`, `src/weapon.js`, `src/post.js`):
  * **Montura:** camera stă acum sus pe piept, sub claviculă, la 20 cm sub ochi. Înainte stătea la 37 cm, la mijlocul pieptului, iar pistolul ridicat la ochire ajungea la marginea de sus a imaginii sau ieșea din ea.
  * **Arma:**
    * **Problema:** pistolul era desenat cu „lentila” ochilor, strâns pe lățime cum se desenează armele în jocurile la persoana întâi, și era ancorat la ochi. Camera de la piept îl vedea de jos, uriaș, cu mâinile intrând din colțul de sus.
    * **Acum:** cu camera de corp pornită, arma se așază după ce camera s-a mutat pe piept, la mărimea ei reală, la fel ca pușca lungă. Mâinile în mănuși și pistolul apar în centrul de jos al imaginii, iar la ochire urcă în cadru, ca într-o filmare reală de cameră de corp.
    * **GoPro-ul de pe cască (M)** rămâne neschimbat.
  * **Fără pixeli:**
    * am scos simularea codorului video: blocurile de 8×8 din zonele întunecate și treptele grosiere de culoare, care pe ecran arătau a pixelizare;
    * rezoluția dinamică a camerei de corp nu mai coboară sub 0,67 dintr-un pixel de ecran. Înainte cobora până la 0,42.
  * **Verificat în joc:** pistolul ținut la șold și la ochire, apoi pușca la ochire, fiecare cu 24 de cadre randate înaintea capturii.
* **Postul 7: un adăpost de protecție civilă sub fânețea de lângă Maybach și laptopul unui hacker (V126)** (`src/bunker.js`, `src/laptop.js`, `src/main.js`, `src/collision.js`, `src/geo/terrain.js`, `src/geo/hillwood.js`):
  * **Povestea (inventată):** pe dealul crucii, la ~14 m de Maybach, în iarbă, e trapa de oțel a ieșirii de salvare a „Postului 7”. E un punct de comandă al Protecției Civile, construit în 1983 și sigilat în 1990.
    * Cineva care își zice CORB l-a găsit. A tras curent de la postul de transformare din pădure, iar prin vechea linie telefonică a postului a ajuns la tot ce e „pe fir” în comună.
    * A scris un program, NOR, care comandă lansatorul antigrindină de pe deal. Cu el a făcut furtunile din iulie.
    * Pe 18 iulie a dispărut. Laptopul lui a rămas pornit pe birou.
    * Restul se află din jurnal, din mailuri și din folderele criptate.
  * **Cum intri:**
    * lângă trapă, **E** o deschide: se ridică pe balamale în ~1,1 s, cu scârțâit și bufnitură;
    * încă un **E** te coboară pe scară, cu un clinchet la fiecare treaptă (una la 28 cm); **F** închide trapa de sus;
    * jos, privind lucrurile, **E** acționează:
      * ușa etanșă (o deschide sau o închide);
      * comutatorul de lângă ușă (tuburile pornesc cu starterul: clipesc, apoi se aprind, iar unul pâlpâie din când în când);
      * laptopul de pe birou;
    * la piciorul scării, **E** te urcă înapoi afară.
  * **Construit după regulile reale ale adăposturilor** (ISU Călărași, „Protecția populației, salariaților și bunurilor materiale prin adăpostire”):
    * **ieșirea de salvare:** puț de beton armat de 1,00 × 1,00 m, cu scară de pisică și capac sus, care se deschide în afară;
    * **sasul:** încăperea tampon dintre afară și adăpost. Aici are 2,4 m² pe lângă piciorul scării (regula: minimum 2 m²). Ușa metalică etanșă se deschide spre sas, ca presiunea dinspre afară s-o apese în toc;
    * **golul de trecere:** 0,80 × 1,80 m, cât cere regula;
    * **dotarea:**
      * filtroventilație cu ventilator și manivelă, cu conducta ei până la clapeta ermetică a prizei de aer;
      * lampă pe baterii;
      * telefon de campanie și stație radio;
      * rezervă de apă (bidoane de 20 l);
      * paturi, scaun, găleată cu capac, stingător;
      * afișul cu regulile de comportare din adăpost, cu textul regulilor reale (Primăria Sectorului 3): ordine, fără fumat, ușile etanșe nu se deschid, masca pregătită, primul ajutor, dispozițiile șefului de adăpost, nimic inflamabil;
      * inscripțiile („POSTUL 7 · PROTECȚIA CIVILĂ · ADĂPOST”, „IEȘIRE DE SALVARE” cu săgeata în sus), date cu vopsea neagră prin șablon. Triunghiul albastru pe fond portocaliu care marchează azi adăposturile e stabilit prin HG 630/2005, deci după ce postul a fost sigilat;
    * **încăperea:** 5,2 × 4,0 m (20,8 m²). La 1,00 m² util de persoană (Primăria Sectorului 3, „Reguli de comportare pe timpul adăpostirii”) ar încăpea 20 de oameni. Fișa postului spune 12.
  * **Cum arată:**
    * **betonul** e turnat în cofraj de scânduri (fibra și rosturile lor se văd în el), cu găurile tiranților la 60 cm;
    * **pereții:** jos vopsea în ulei gri-verzui cu brâu închis, scorojită unde a intrat umezeala; sus var, căzut pe alocuri; scurgeri ruginii din fisurile tavanului și săruri albe la baza pereților;
    * **lucrurile postului:** biroul, telefonul de campanie, stația radio, filtroventilația cu tubulatura și clapetele ei, paturile suprapuse, rafturile cu conserve și bidoane, un calendar din 1987;
    * **ce a adus CORB:** bateriile și invertorul, rackul cu LED-uri care clipesc, tabla cu poze și sfoară roșie, laptopul;
    * **pe o pantă**, gulerul de beton al trapei e la nivelul celui mai înalt punct al solului din jur, iar pe partea de jos iese din pământ (aici ~17 cm), ca la ieșirile reale de pe pante.
  * **Lumina are doar sursele ei:**
    * două tuburi fluorescente de 36 W, plus ecranul laptopului și LED-urile;
    * cerul intră doar pe puț, cât se vede deschiderea lui din fiecare punct (factorul de formă);
    * soarele intră doar unde bate drept în jos prin puț;
    * felinarele străzii și lumina cerului din restul jocului nu ajung jos.
  * **Sunetul:** balasturile tuburilor bâzâie la 100 Hz, ventilatorul suflă, picură apa, iar trapa, ușa, comutatorul și treptele scării au fiecare sunetul lor.
  * **Curentul:** postul ia curent din postul de transformare din pădure (aceleași manete ca pe stâlp: întreruptorul general și faza L2).
    * Fără curent, tuburile se sting și se aprinde lampa roșie de pe baterii.
    * Laptopul și rackul trec pe bateriile lui CORB: șase baterii vechi de mașină, 12 V și 60 Ah, adică 4,3 kWh pe etichetă. Îmbătrânite (două din șase cedează), mai țin ~40%, iar plumbul nu se descarcă sub jumătate. Rămân ~0,9 kWh, adică cele ~9 ore din jurnal la ~100 W.
    * Cu curent, un încărcător de 20 A le umple din nou în ~4 ore.
    * Descărcate de tot, laptopul se stinge.
  * **Laptopul** (`src/laptop.js`): un sistem de birou original, fără numele sau sigla vreunui producător.
    * **Ce are:** ecran de blocare, desktop cu iconițe, bară de activități cu meniu Start, ceas și starea bateriilor.
    * **Ferestrele** se mută, se redimensionează, se minimizează, se maximizează și se închid.
    * **Programele:** explorator de fișiere, Notițe (ce scrii rămâne salvat), vizualizator de imagini, Terminal, Mail și un joc de mine.
    * **Ecranul laptopului din bunker** arată o imagine simplificată a desktopului, cu ferestrele deschise, redesenată de două ori pe secundă.
    * **Folderele:**
      * Documente: jurnalul lui CORB, fișa postului, inventarul din 1987, lista de făcut;
      * Imagini: harta comunei, desenată din drumurile reale ale hărții, și radarul din 14 iulie;
      * NOR și PERSONAL, criptate. Parolele sunt de găsit: una e pe un bilețel din bunker, cealaltă reiese din jurnal și din mailuri.
    * **Ce poate face, totul cu efect în joc:**
      * **NOR**, lansatorul antigrindină:
        * însămânțează norul: furtună în ~16 s;
        * poate aduce ploaie sau îl poate risipi: cer senin în ~20 s;
        * în furtună, trage racheta cu fir, care aduce trăsnetul lângă cruce;
        * are 18 rachete și se reîncarcă cu una la două minute;
      * **REȚEA**, postul de transformare: întreruptorul general, iluminatul public, fazele L1, L2 și L3 (casele și felinarele se sting cum ar face-o de la manete);
      * **AUTO**, mașinile din jurul dealului: faruri, claxon, alarmă;
      * **Camere**, imagini live din comună, inclusiv trapa și Maybach-ul, randate din joc;
      * **Terminal**: `help`, `ls`/`dir`, `cd`, `cat`/`type`, `unlock`, `scan`, `connect`, `power`, `nor`, `car`, `ntp` (mută ceasul comunei, deci ora din joc), `cam`, `ping`, `ipconfig`, `whoami`.
  * **Ce e real și ce e ficțiune:**
    * **antigrindina:** România chiar are un sistem antigrindină cu rachete cu iodură de argint, iar eficiența lui nu e demonstrată (presa de specialitate, 2023–2025). Ideea că rachetele ar putea „face” furtuni la comandă e ficțiune;
    * **racheta cu fir** e o tehnică reală de cercetare: o rachetă care trage după ea un fir legat la pământ declanșează trăsnetul în furtună (de exemplu ICLRT, Camp Blanding, Florida);
    * **restul e inventat:** comenzile fără parolă, linia telefonică și „hack-urile”. Nu descriu niciun sistem real și niciun atac real.
  * **Tehnic:**
    * **podeaua de sub pământ:** `collision.js` (`world.unders`) răspunde cu podeaua postului doar cui e deja jos, după înălțimea lui;
    * **gaura din teren** are exact mărimea puțului (`terrain.js`, `discard` în shader);
    * **fânul** e cosit în jurul trapei (`hillwood.js`);
    * **locul ales:** cel mai plat din jurul mașinii (pantă ~7%), la cel puțin 4,5 m de drum, fără copaci sau altceva deasupra. Jumătate din terenul din jurul mașinii are pante de peste 38%;
    * **adâncimea:** cât să rămână ~0,6 m de pământ peste placă peste tot; podeaua e la ~4 m sub capac;
    * **încăperile** sunt construite abia când ajungi la 70 m de ele și desenate doar când se pot vedea.
  * **Verificat în joc** (SwiftShader, pas cu pas):
    * **locul:** trapa a ieșit la 14 m de Maybach, pe o pantă de 7%, la 4,7 m de drum. Gulerul iese 17 cm din pământ pe partea de jos, iar podeaua e la 4,04 m sub capac;
    * **trapa și scara:**
      * **E** deschide trapa, iar promptul devine „E — coboară pe scară · F — închide trapa”;
      * coborârea durează 4,6 s și te lasă pe podea, cu fața spre ușă; urcarea durează la fel și te scoate pe pajiște;
      * **F** închide trapa, iar încăperile nu se mai desenează;
    * **comutatorul** aprinde tuburile (după clipitul starterului, amândouă rămân aprinse);
    * **laptopul** se deschide cu E: ecranul de blocare, desktopul, ferestrele;
    * **în terminal:**
      * `unlock NOR` cu parolă greșită e refuzat; cu cea bună deschide folderul;
      * `scan` listează camerele și mașinile (Maybach-ul la 14 m);
      * `power off L2` lasă postul fără curent: tuburile se sting, lampa roșie pulsează, bateriile scad; `power on L2` readuce curentul;
      * `nor seed`: după 16 s vremea devine furtună;
      * `car … lights` aprinde farurile Maybach-ului;
      * `ntp 21:30` mută ora jocului la 21:30;
    * **Camere** arată imaginea live a Maybach-ului;
    * **consola:** nicio eroare nouă.
  * **Limite, spuse cinstit:**
    * **intrarea:** postul are doar ieșirea de salvare, sasul și o încăpere. Un adăpost real are și o intrare principală (regula numește ieșirea de salvare „al doilea acces”), iar unul public peste 100 m² are și grup sanitar;
    * **lumina:** e un model aproximativ. Cerul intră prin factorul de formă al deschiderii, ricoșeurile de pe pereți nu sunt calculate (lumina reflectată e o constantă), iar tuburile sunt câte trei puncte de lumină;
    * **„hack-urile”** sunt joc: comenzile nu seamănă cu niciun sistem real;
    * **prima deschidere a trapei** compilează shaderele încăperilor, deci poate da o scurtă sacadare.
  * **Surse:**
    * [ISU Călărași, „Protecția populației, salariaților și bunurilor materiale prin adăpostire”](https://primariacalarasi.ro/storage/2020/12/Protectia-populatiei-salariatilor-si-bunurilor-materiale-prin-adapostire.pdf): sasul, golurile de trecere, ieșirea de salvare, dotarea;
    * [Primăria Sectorului 3, „Reguli de comportare pe timpul adăpostirii”](https://www.primarie3.ro/images/uploads/formulare/Reguli_comportare_adapostire.pdf): 1 m² de persoană, regulile, dotarea, marcarea (HG 630/2005);
    * [playtech.ro](https://playtech.ro/2026/cum-afli-daca-blocul-tau-are-adapost-de-protectie-civila-semnul-pe-care-trebuie-sa-il-cauti/) și [bzi.ro](https://www.bzi.ro/ce-inseamna-triunghiul-albastru-intr-un-patrat-portocaliu-semnul-care-apare-pe-mii-de-blocuri-din-romania-4647952): triunghiul albastru pe fond portocaliu;
    * [puterea.ro](https://www.puterea.ro/?p=576297): sistemul antigrindină și lipsa unei dovezi că funcționează;
    * [SAE 1999-01-2413, „Rocket-Triggered Lightning Experiments at Camp Blanding, Florida”](https://saemobilus.sae.org/papers/rocket-triggered-lightning-experiments-camp-blanding-florida-1999-01-2413): trăsnetul declanșat cu racheta și firul.
* **Apa care se strânge în furtună: fizică reală și suprafață proprie (V125)** (`src/runoff.js`, `src/floodwater.js`, `src/rain.js`, `src/taa.js`, `src/main.js`):
  * **Ce s-a schimbat:** apa de ploaie nu mai e doar un strat desenat pe asfalt. E calculată ca apă adevărată, pe o rețea de celule de ~19 cm pe 96 × 96 m în jurul tău. Ea:
    * cade pe fiecare celulă după cât de deschisă e spre cer;
    * se infiltrează în pământ;
    * curge la vale;
    * umple gropile, rigolele de lângă borduri și adânciturile, atât cât le permite forma terenului.
  * Într-o furtună lungă, apa poate ajunge la 30 cm și mai mult acolo unde terenul o ține. Unde e mai adâncă de ~5 mm, are suprafața ei, desenată la nivelul ei real. Roțile, bordurile, stâlpii și bocancii stau în apă, iar marginea bălții e exact linia unde nivelul apei întâlnește pământul.
  * **Fizica apei:**
    * **Ecuațiile de ape puțin adânci**, în forma „local inertial” din LISFLOOD-FP (Bates, Horritt și Fewtrell 2010), cu ponderarea lui de Almeida et al. (2012), care o ține stabilă pe suprafețe netede (Ozdemir et al. 2013, HESS 17:4015, ec. 4; Shaw et al. 2021, GMD 14:3577, ec. 19).
    * **Volumul se păstrează exact:** nicio celulă nu dă mai multă apă decât are.
    * **Frecarea (Manning)** după EPA SWMM 5.2, tabelul A.6: asfalt 0,013, iarbă 0,15, acoperiș 0,012.
    * **Infiltrarea (Horton)**: f = max(fc, f0 − k·F), cu f0 = 51 mm/h, fc = 3,3 mm/h și k = 4/h. Asfaltul, acoperișurile și mașinile nu absorb nimic.
    * **Obstacole:** apa curge pe sub mașini (care stau pe roți) și prin garduri, și ocolește casele, bordurile și treptele.
    * **Adânciturile mici** (nou): făgașele, lăsările și peticele unui drum, denivelările unei peluze, prea mici pentru rețeaua de 19 cm.
      * Sunt cât spune EPA SWMM 5.2 la „depression storage” (tabelul A.5, după ASCE 1992): pe suprafețe impermeabile țin 0,05–0,10 inch (1,3–2,5 mm), pe peluze 0,10–0,20 inch (2,5–5 mm).
      * Le-am făcut pete de un metru-doi, adânci de cel mult 5 cm pe drum și 4,8 cm pe peluză. Umplute până la buză, pe o pantă de 1,5%, țin 1,84 mm și 3,8 mm (umplere exactă „priority flood”, Barnes, Lehman și Mulla 2014).
      * Pe drum, atunci, 1/8 din suprafață stă sub cel puțin 3 mm de apă și 1/13 sub cel puțin un centimetru.
      * Pe drum, petele au exact tiparul bălților desenate înainte, așa că apa se strânge acum fizic exact acolo unde erau ele. În afara zonei calculate, bălțile desenate rămân ca înainte.
  * **Ce duce apa cu ea (nou):** mâl fin și argilă, în g/m³.
    * **Transport:** ies dintr-o celulă exact cu apa care pleacă din ea.
    * **Ridicare:** impactul picăturilor și curgerea le ridică de pe suprafața pe care stă sau curge apa.
    * **Depunere:** se depun cu viteza Stokes, w = g(ρs − ρ)d²/(18μ):
      * 2,3·10⁻⁴ m/s pentru mâl de 16 µm, deci o baltă de 5 cm se limpezește de el în câteva minute;
      * 3,6·10⁻⁶ m/s pentru argilă de 2 µm, care rămâne tulbure ore întregi.
    * **Cât dă fiecare suprafață (estimări):**
      * drumul sau curtea: ~100 g/m³, mediana apei de ploaie urbane din programul NURP al EPA (1983): 100 mg/l de suspensii;
      * acoperișul: o cincime din asta;
      * pământul (peluze, grădini, câmp): ~0,7 kg/m³.
    * Unde apa se infiltrează sau se usucă, mâlul rămâne pe loc, așa că balta care rămâne e mai tulbure.
  * **Grafica apei** (`src/floodwater.js`): o plasă peste toată zona, cu un vârf la fiecare a doua celulă, la nivelul apei. E desenată după ce TAA a rezolvat imaginea, ca să poată citi imaginea și adâncimea scenei:
    * **oglinda:** Fresnel pentru apă (n = 1,333, F0 = 0,02). Reflexia vine din imagine, pe raza reflectată (screen-space), iar unde raza iese din cadru, din harta de lumină a cerului. Felinarele se întind în ea în dâre, după valuri;
    * **ce e sub apă:** refractat după Snell, deci fundul pare mai aproape și mai puțin adânc și tremură cu valurile;
    * **cât de tulbure e și cum strălucește apa:** modelul de apă mică al lui Lee et al. (1998, Applied Optics 37:6329, ec. 3, 7, 16, 21), potrivit pe transfer radiativ (Hydrolight) pentru adâncime, fund și turbiditate:
      * lumina fundului slăbește la coborâre și la urcare;
      * lumina proprie a apei crește cu adâncimea;
      * deasupra apei se aplică Rrs = 0,518·rrs/(1 − 1,562·rrs), din același articol;
      * din lumina fundului, doar partea neîmprăștiată deloc rămâne clară; restul se vede încețoșat;
    * **ce pune culoarea în apă:**
      * mineralele împrăștie ~0,5 m²/g la 555 nm, aproape la fel pe toate culorile (Babin et al. 2003, Limnol. Oceanogr. 48:843);
      * 1,9% din lumina împrăștiată se întoarce înapoi: funcția de fază cu care și-a potrivit Lee modelul. Pentru sedimentele lui Kopelevich e 3,7%;
      * fierul din ele absoarbe albastrul: 0,03–0,1 m²/g la 443 nm, scăzând exponențial spre roșu (Babin și Stramski 2004, Limnol. Oceanogr. 49:756);
      * apa însăși absoarbe roșul: 0,34 /m la 650 nm, 0,057 la 550 și 0,0092 la 450 (Pope și Fry 1997, datele de la OMLC);
    * **Rezultatul:**
      * apa de pe acoperiș e limpede;
      * cea de pe drum (~100 mg/l) arată fundul unei bălți de câțiva centimetri încețoșat și gri-maroniu;
      * cea scursă de pe pământ (~0,7 g/l) e maro-ocru și devine opacă după câțiva centimetri;
    * **pe suprafață:** inelele picăturilor, valurile mici și spuma purtate de curent unde apa curge, și undele unei rafale de vânt care trec peste bălți. Când devin mai fine decât un pixel, se transformă în neclaritatea oglinzii;
    * **ceața** dintre apă și tine e aceeași ca peste tot (chunk-ul de ceață din `main.js`);
    * **stropii** picăturilor sar de pe suprafața apei, nu de pe fundul ei;
    * **ce o ascunde:** se compară înălțimile, nu adâncimile. Adâncimea scenei e desenată cu proiecția deplasată de TAA cu o fracțiune de pixel, iar la o privire razantă peste sol asta o mută mai mult decât grosimea unei pânze de apă. Testul clasic ascundea toată apa subțire (verificat în joc), iar înălțimea solului aproape nu se schimbă pe acea fracțiune. Pentru o suprafață orizontală, cele două teste sunt echivalente;
    * **în adânciturile mici** apa e desenată la nivelul drumului desenat, cu adâncimea ei din model;
    * **pământul de sub apă** e desenat doar ca fund îmbibat, fără oglindă proprie, ca să nu apară o reflexie dublă;
    * **fără TAA**, suprafețele desenează apa singure, ca înainte.
  * **Teste pe GPU** (într-o pagină de test, aceleași shadere ca în joc, comparate cu o copie pe CPU și cu soluții exacte):
    * **volumul:** un bol închis, 10 min de ploaie la 80 mm/h: apa strânsă e egală cu ploaia căzută (eroare relativă −1,8·10⁻⁵, precizia float32), fără adâncimi negative;
    * **pânza de pe drum** (pantă 2%, asfalt): 1,045 / 1,549 / 2,200 mm la 5 / 10 / 18 m, față de 1,043 / 1,547 / 2,198 mm după Manning;
    * **o groapă de 10 cm** într-o pantă de 1%: se umple până la buză (9,28 cm) și dă pe dinafară;
    * **Horton** pe iarbă, 20 min: s-au infiltrat 8,782 mm peste fc, față de 8,78 mm calculat analitic;
    * **sedimentul purtat:** într-un bol care se clatină, masa se păstrează (eroare 3,8·10⁻⁷) și nu apar concentrații în afara celor de la pornire;
    * **depunerea Stokes**, 120 s în apă de 5 cm: mâlul 575,77 g/m³ față de 575,80 exact, argila 991,36 față de 991,40;
    * **spălarea drumului** la 80 mm/h, în regim stabil: mâlul 127,7 g/m³ și argila 48,8 g/m³ în trei puncte, egale cu soluția exactă (R + w)·C = E;
    * **nivelul suprafeței desenate** peste groapă: plat la −6,34 cm pe toată balta, malul de sus acoperit (apa intră sub el), marginea de jos se estompează, iar uscatul nu se desenează;
    * **adânciturile mici** de pe drum (5 cm la cel mai adânc, pantă 1,5%, 10 min de ploaie la 80 mm/h și apoi 10 min de scurgere): modelul ține 1,34 mm, față de 1,14 mm la umplerea exactă până la buză. Sub cel puțin 3 mm stă 10,1% din suprafață, față de 8,6%. Diferența e pelicula care încă se scurge.
  * **Verificat în joc** (furtună, ziua):
    * o baltă de control de câțiva centimetri, pusă direct în model pe stradă: reflectă mașina și stâlpii, marcajele de pe fund se văd prin apă, iar mașina din față o acoperă corect;
    * cât țin adânciturile mici, după pantă (umplere exactă, ca mai sus): pe drum 10 mm pe teren plat, 2,8 mm la 1%, 1,3 mm la 2% și 0,8 mm la 3%; pe peluză 11,5 / 5,0 / 3,0 / 2,0 mm. Pe o stradă în pantă rămâne deci puțină apă, ca în realitate. Bălțile mari se adună pe locurile plate: curți, drumuri drepte, peluze, rigole.
  * **Limite, spuse cinstit:**
    * rețeaua are ~19 cm: o groapă mai mică decât o celulă nu ține apă proprie (o arată tot desenul procedural al asfaltului);
    * coeficienții de spălare și eroziune sunt estimări în intervalele citate, nu măsurători pe strada din joc;
    * bălțile se usucă în minute, nu în ore, ca să se vadă în joc;
    * reflexia din imagine nu vede ce e în afara ecranului: acolo arată cerul.
* **Camera de corp merge și pe jos, la orice număr de cadre pe secundă (V124)** (`src/main.js`):
  * **Problema:** pe jos, camera de corp (H) simulează mișcarea pieptului: trunchiul urmează privirea cu un arc (~2,5 Hz) și fiecare pas zdruncină camera (o vibrație amortizată de ~7 Hz). Arcurile erau calculate pas cu pas, cu pasul cadrului. Metoda asta rămâne stabilă doar cât timp ω·Δt e destul de mic. La 7 Hz, sub ~27 de cadre pe secundă (Δt = 1/25 s: 2π·7·0,04 = 1,76), vibrația creștea la nesfârșit. Camera de corp desenează trei vederi (lentila de 160°), deci tocmai ea mergea atât de încet. În mașină calculul acesta nu se face, de aceea acolo mergea.
  * **Reprodus în joc**, cu codul vechi, la 20 de cadre pe secundă, mergând înainte: după 1 s camera ajunsese la 2,8 km sub pământ, cu înclinarea −9 385 rad, iar după 8 s la 10^91. Ecranul rămânea negru, doar cu textul camerei.
  * **Reparat:** cele trei arcuri (rotirea trunchiului, înclinarea, zdruncinul pasului) sunt rezolvate exact pe fiecare cadru, cu soluția analitică a oscilatorului amortizat, aceeași pe care o folosește deja arma (`weapon.js`). Mișcarea e aceeași la 10, 20, 60 sau 144 de cadre pe secundă: după 1 s, starea e identică la toate. Vechiul calcul era și imprecis la 60 de cadre pe secundă (~2,4× la 50 ms după un pas).
  * **Mai e o reparație mică:** când porneai camera, primul cadru simula un recul fals (contorul de focuri nu era citit la pornire).
* **Versiunea pentru telefon, abandonată (V123)** (`index.html`, `src/input.js`, `src/main.js`, `src/player.js`, `src/weapon.js`, `src/config.js`, `src/tuner.js`, `tools/smoke-test.mjs`):
  * **Scos:**
    * joystick-ul virtual și privirea cu degetul;
    * toate butoanele de pe ecran (Cam, Claxon, F, Jos, Fugi, Sari, Zbor, Tuner, Trabuc; cele ale armei și ale trabucului);
    * așezarea hărții mici și a contorului de muniție pentru ecranele tactile;
    * calitatea „Scăzută” aleasă automat pe telefon;
    * mesajele cu numele butoanelor tactile.
  * **Ce rămâne:** jocul pe calculator, neschimbat: tastatura, mouse-ul cu cursorul blocat și privirea trăgând cu mouse-ul când browserul nu-l blochează.
  * **Pe un ecran doar tactil** (fără mouse), ecranul de start spune că jocul se joacă pe calculator.
  * Ce scriu intrările mai vechi despre telefon (butoane, joystick) nu mai e valabil.
* **Stropi reali în loc de linii (V122)** (`src/rain.js`, `src/taa.js`, `src/main.js`):
  * **Ce s-a schimbat:** ploaia nu mai e un fir de linii albe adunate peste imagine. Fiecare picătură e o lentilă de apă care cade: pe ecran, un strop scurt și transparent, mai luminos la capătul de jos.
  * **Optica stropului** (Garg și Nayar, „Photometric Model of a Rain Drop”, Columbia, 2004):
    * o picătură e o lentilă-bilă (n = 1,333): o rază care intră la distanța ρ de centru iese întoarsă cu 2·(arcsin ρ − arcsin(ρ/n)), până la 83° la margine, deci vede ~165° din jur, ca un fisheye;
    * imaginea din ea e răsturnată: partea de jos arată cerul (luminos), partea de sus pământul, iar mijlocul ce e în spatele ei, micșorat;
    * la margine reflectă (Fresnel pentru apă, nepolarizat), iar marginea de sus oglindește cerul;
    * de aceea un strop e de obicei mai luminos decât fundalul („typically brighter than their backgrounds”) și aproape dispare pe cer.
  * **Forma:** stropii mici sunt sfere, cei mari se turtesc dedesubt (Beard și Chuang, 1987: raportul axelor ~0,93 la 2 mm, ~0,71 la 5 mm). Picăturile de ploaie nu au formă de lacrimă (Rousseau și alții, 2006).
  * **Cât de lungă e urma:**
    * Acum e drumul din jumătate de cadru (~8 ms la 60 fps, ca obturatorul de 180° din film; cel mult 1/60 s, cel puțin 1/250 s): ~5 cm la 6,5 m/s.
    * Înainte erau 45 ms, cât retina „ține” o imagine (60–90 ms, după Rousseau și alții, 2006). Numai că ochiul care privește ecranul adaugă propria persistență peste, așa că pe monitor ieșeau linii de ~2× prea lungi.
  * **Cum e desenat:**
    * pentru fiecare pixel se calculează exact cât din expunere a stat stropul peste el;
    * stropul e amestecat peste imagine, nu adunat ca lumină (ca la Wang și alții, Microsoft Research, 2006);
    * stropii mai aproape sau mai departe de locul unde e focalizat ochiul sunt neclari, cu cercul de difuzie al pupilei;
    * la stropii din fața ochilor, fiecare pixel e calculat ca lentila care e: refractă chiar cadrul jocului (desenat înainte de ploaie, din TAA), iar unde razele ies din câmpul vizual, harta de lumină a cerului;
    * mai departe, unde un strop e sub un pixel, se folosește media lui: cerul și pământul de pe margine, cu capătul de jos al urmei mai luminos (acolo l-a acoperit doar partea de jos a stropului, care arată cerul).
  * **Trei straturi**, la „Înaltă”:
    * perdeaua de departe, până la 34 m: 60 000;
    * stropii din stradă, până la 9 m: 30 000;
    * cei din fața ochilor, până la 2,6 m: 6 000.

    La „Medie” și „Scăzută” sunt mai puțini, fiecare mai vizibil.
  * **Cât de vizibili sunt:** o ploaie reală de 40 mm/h are ~640 de picături de peste 1 mm în fiecare metru cub (Marshall–Palmer). Jocul desenează de la ~1/15 (în fața ochilor) până la ~1/1300 (în perdea) din ele, deci fiecare strop desenat „ține locul” mai multora și e mai vizibil decât unul singur.
    * La ploaie mai tare se vede mai multă apă în aer, cât conținutul de apă, care crește ca R^0,88: ×1,43 la 60 mm/h (rafale), ×1,84 la 80 mm/h (furtună).
    * În rafale, stropii zboară mai repede și lumina lor se întinde pe o urmă mai lungă. Urmele lor sunt păstrate cam la fel de luminoase ca ale unui strop care cade drept (compensare pentru stropii pe care nu-i putem desena, adunați de vânt în „perdele”).
  * **Testat** (Chromium fără ecran, la 1600 × 1000):
    * ziua, la casa din poza 3: stropi scurți, de mărimi diferite, în loc de linii; pe cer aproape dispar, ca în realitate;
    * în rafale: dâre oblice, purtate de vânt;
    * noaptea: stropii din fasciculul lanternei strălucesc; sub felinar, privind în sus, scânteiază în raze din punctul de fugă, mai tare lângă bec (lumina trecută prin ei, spre ochi);
    * testul „macro” (unghi de ~8°, 1/2500 s, fără neclaritatea pupilei): fiecare strop e o lentilă, cu mijlocul arătând ce e în spate;
    * cu SMAA în loc de TAA: stropii se desenează doar cu lumina cerului, fără erori;
    * ESLint fără erori; testul mașinilor: toate mașinile, ambele camere, 0 erori de pagină.
  * **Limite, spuse cinstit:**
    * reflexiile interne (din care se face curcubeul) nu sunt modelate: după Garg și Nayar contează doar la marginea stropului;
    * harta de lumină a cerului nu are case și copaci; unde razele unui strop ies din cadru, le ține locul marginea cadrului (sau cerul, deasupra);
    * sunt ~96 000 de stropi la „Înaltă”, față de 40 000 de linii înainte, dar fiecare acoperă de ~5× mai puțini pixeli; costul pe placa video nu l-am putut măsura aici, fiindcă browserul de test randează pe procesor.
  * **Surse:** [Garg și Nayar, „Photometric Model of a Rain Drop” (Columbia, 2004)](https://www.cs.columbia.edu/CAVE/publications/pdfs/Garg_TR04.pdf); [Rousseau, Jolivet, Ghazanfarpour, „Realistic real-time rain rendering” (Computers & Graphics, 2006)](https://faculty.digipen.edu/~gherron/references/References/Modeling/Realistic-real-time-rain-rendering.pdf); [Wang și alții, „Real-Time Rendering of Realistic Rain” (Microsoft Research, 2006)](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/RealTimeRain_MSTR.pdf); Beard și Chuang, „A New Model for the Equilibrium Shape of Raindrops” (J. Atmos. Sci., 1987); Marshall și Palmer (1948); Atlas, Srivastava și Sekhon (1973).
* **Trabucul (V121)** (`src/cigar.js` nou; `src/handgeo.js`, `src/audio.js`, `src/main.js`, `src/input.js`, `index.html`):
  * **Tab:** scoți un trabuc din cutie, cu rezerve nelimitate. Capul i se taie cu ghilotina (se aude). Tab îl ridică în fața ta sau îl lasă jos, pe lângă corp, unde arde mai departe și fumul urcă de lângă șold. Când s-a terminat, Tab aruncă mucul (cade pe jos) și scoți altul.
  * **Trabucul:** un robusto, 5 × 50 (127 × 19,8 mm), cu foaia de înveliș înfășurată în spirală, nervuri și pete, și o bandă roșu-aurie fără nicio marcă. Îl ții între arătător și mijlociu, în mănușa tactică a jocului (mâna sculptată din `handgeo.js`, care acum poate îndoi fiecare deget).
  * **Îl aprinzi cum spun ghidurile:**
    * Ține clic stânga: mâna stângă vine cu bricheta sub vârf. Prăjești vârful fără să atingi flacăra, rotindu-l între degete. Se înnegrește și începe să mocnească pe margine (~3,5 s; mai greu în vânt tare).
    * Ține și clic dreapta: tragi cu flacăra la vârf și, după 2–3 fumuri, s-a aprins.
  * **Fumatul:** clic dreapta duce trabucul la buze. Jarul se aprinde mai tare și se aude cum pârâie tutunul. Ții fumul o secundă (fumul de trabuc nu se inhalează), apoi îl sufli.
  * **Arde în timp real:**
    * un fum ia ~0,6 mm pe secundă, iar mocnitul dintre fumuri ~0,6 mm pe minut;
    * la un fum pe minut ține cam o oră (Holt's: 45–50 min pentru un robusto; magazinele: 45–60);
    * dacă nu tragi din el, se stinge în ~2–3 minute, ca un trabuc adevărat, care nu are acceleranți: îl reaprinzi;
    * ploaia îl stinge mai repede;
    * scrumul crește pe vârf și cade singur la 2–3 cm (sau când sari ori alergi), apoi se sfărâmă pe jos;
    * jos în dreapta vezi câți milimetri au mai rămas și câte minute mai ține.
  * **Fumul, în aerul lumii** (rămâne în urmă când mergi, iar vântul îl ia):
    * **Din vârf:** albăstrui-cenușiu. Particulele lui proaspete au ~0,27 μm, cam lungimea de undă a albastrului, deci împrăștie mai ales albastrul (Rayleigh).
      * Urcă din jar cu ~0,3 m/s, încetinind pe măsură ce se amestecă.
      * Primii centimetri sunt un fir neted, apoi se ondulează și se rupe în fuioare.
    * **Expirat:** alb-cenușiu. Particulele au crescut în umezeala gurii și împrăștie toate culorile (Mie).
      * E suflat ca un jet de ~1,5 m/s, care se oprește într-o jumătate de secundă și se deschide într-un nor.
    * **Vântul:** e vântul din copaci (cel pe care îl schimbi cu B), coborât la înălțimea capului după profilul logaritmic: ×0,6 de la 10 m la 1,7 m, peste iarbă.
      * Lângă un zid sau printre copaci e mai slab.
      * Are vârtejurile aerului de lângă sol: turbulență de ~1/ln(z/z₀), adică ~30–35 % (formula din Eurocodul 1, EN 1991-1-4).
      * Firul de fum se culcă în vânt de la ~1 m/s. Ca să rămână întreg și pe vânt, particulele lui se întind pe drumul făcut de jar și de aer în fiecare cadru.
    * **Mersul:** fumul rămâne în urmă, iar o parte e trasă după tine, în dâra corpului.
    * **Lumina:** fumul e luminat de cer și strălucește când soarele e în spatele lui (împrăștie spre înainte). Se vede în fasciculul lanternei, iar noaptea se înroșește lângă jar.
  * **Sunetele:** clicul brichetei și flacăra ei, pârâitul tutunului când tragi și suflarea.
  * **Pe telefon:** butonul „Trabuc” (Tab), iar cât îl ții ridicat, „Brichetă” și „Trage”.
  * **Testat:**
    * lint;
    * un banc de lucru (doar mâna, trabucul și fumul) pentru priză, brichetă și fum:
      * manșeta mănușii iese din cadru;
      * la prăjire trabucul se rotește între degete, mâna stă pe loc;
      * la tras, trabucul și jarul rămân în cadru;
      * firul de fum rămâne întreg și pe vânt, și la mers;
    * în joc, pe pajiștea crucii:
      * Tab, prăjirea (~3,5 s), aprinderea din fumuri;
      * vânt calm (0,27 m/s la cap);
      * vânt de 7 m/s în coroane (3,8 m/s la cap): cu fața în vânt fumul trece pe lângă tine, din lateral e culcat la orizontală;
      * mers cu spatele: dâra rămâne în aer;
      * expirația;
      * noaptea: fumul în lanternă, inelul jarului la tras;
    * timpul real:
      * 1,71 mm într-un minut cu un fum, adică ~58 min la un fum pe minut;
      * s-a stins singur la ~2,6 min după ultimul fum;
    * `tools/cars-test.mjs`: la prima rulare a apărut o eroare de pagină veche, fără legătură cu trabucul: a doua cerere de blocare a mouse-ului, refuzată de browser fără clic, rămânea neprinsă. Am reparat-o în `src/input.js`.
  * **Limite, spuse cinstit:**
    * Nu-l duci în mașină (acolo rămâne în buzunar, dar arde mai departe).
    * Nu se vede în camera de corp (H).
    * Prietenul din multiplayer nu-ți vede trabucul.
    * Fumul e simulat ca particule în vânt, nu ca un fluid adevărat.
  * **Surse:**
    * durata: [Holt's](https://holts.com/clubhouse/node/1173), [Neptune](https://neptunecigar.com/tips/smoking-time) (dă și 20–30 min, mai puțin decât ceilalți);
    * stingerea și ritmul: [Holt's: trabucul care se stinge](https://www.holts.com/clubhouse/node/1184), [un fum pe minut](https://www.humidordiscount.com/humidor-cigar-faq/how-often-should-you-draw-on-a-cigar);
    * aprinderea: [Famous Smoke](https://www.famous-smoke.com/cigaradvisor/whats-the-proper-way-to-light-a-cigar), [Art of Manliness](https://artofmanliness.com/articles/how-to-light-a-cigar);
    * culorile fumului: [Indiana Public Media, „A Moment of Science”](https://indianapublicmedia.org/amomentofscience/why-cigarette-smoke-is-blue-or-white/);
    * firul neted care devine turbulent: [UIUC Physics Q&A](https://van.physics.illinois.edu/qa/listing.php?id=2179);
    * vântul la sol: [profilul logaritmic](https://en.wikipedia.org/wiki/Log_wind_profile), EN 1991-1-4 (intensitatea turbulenței).
* **Curentul comunei: ferestrele luminate noaptea, pe cartiere, și postul de transformare din pădurea de pe Dealul Crucii (V120)** (`src/power.js`, `src/geo/releu.js` și `assets/geo/poiana.json` noi; `src/geo/buildings.js`, `src/geo/data.js`, `src/geo/props.js`, `src/geo/index.js`, `src/geo/landmarks.js`, `src/materials.js`, `src/lamps.js`, `src/poles.js`, `src/fences.js`, `src/hero.js`, `src/audio.js`, `src/main.js`):
  * **Limita reală a comunei:**
    * Conturul Poienii Câmpina este relația OSM 14701879 (`admin_level` 8), luată prin Nominatim: 234 de puncte și 15,45 km².
    * Casa, crucea și magazia sunt în ea. Din cele 23 596 de clădiri OSM ale hărții, 1444 sunt în comună.
    * Felinarele și casele din comună sunt pe rețeaua postului. Cele din Câmpina și Breaza nu sunt și rămân aprinse orice ai face.
  * **Ferestrele noaptea:**
    * Se aprinde doar sticla ferestrelor, recunoscută în textura fațadei după cât de netedă e suprafața. Lumina e caldă (becuri, perdele) sau mai albă, cu intensitate diferită de la o fereastră la alta.
    * **Pe cartiere:** harta e împărțită în zone de ~320 m. Fiecare zonă are proporția ei de case în care e cineva treaz, de la ~10 % la ~70 %. Blocurile au mai multe ferestre aprinse, halele foarte puține.
    * **Pe ore:** aprinse cel mai mult seara (19–22), mai puține după miezul nopții (~10–20 % la 2–4), câteva iar înainte de zori. Așa arată curba consumului casnic: vârf seara, minim noaptea, o creștere dimineața ([EIA](https://www.eia.gov/todayinenergy/detail.php?id=42915), [Trotta 2020](https://vbn.aau.dk/ws/portalfiles/portal/403410424/Trotta_G._2020_._An_empirical_analysis_of_domestic_electricity_load_profiles_Who_consumes_how_much_and_when.pdf)).
    * Casele de pe strada ta (cele făcute de mână după poze) au și ele ferestrele luminate, după aceleași reguli. Până acum nu aveau deloc.
  * **Fazele:**
    * Rețeaua de joasă tensiune a unui sat pleacă din post pe 3 faze și nul (0,4 kV, schema TN‑C).
    * O casă e racordată **monofazat** (230 V, sub 11 kVA), pe una dintre faze. Casele unei străzi sunt împărțite pe cele trei faze.
    * Fiecare casă din comună are faza ei, L1, L2 sau L3. Cu o fază scoasă, se sting cam o treime din case, ici și colo pe fiecare stradă.
    * Iluminatul public e pe circuitul lui (blocul BMPT‑IP, pe o plecare a cutiei): îl oprești separat. Se stinge și cu întreruptorul general.
  * **Postul de transformare (PTA 20/0,4 kV)**, ascuns în pădure la ~13 m de drumul de pământ care urcă pe lângă cruce în pădure, la ~235 m de cruce. Îl găsești după linia de 20 kV care trece pe deasupra drumului și după bâzâitul transformatorului.
    * **Sus:** linia de 20 kV se termină pe consola de sus, pe izolatoare de întindere. Sub ea sunt siguranțele de medie tensiune și descărcătoarele.
    * **La mijloc:** transformatorul de 100 kVA (ST 123 dă ~845 kg pentru el) stă pe platforma lui. E etanș, cu nervuri pe laturi, izolatoarele de MT și JT pe capac și plăcuța pe față.
    * **Jos, la înălțimea omului:** cutia de distribuție, făcută după ST 35‑JT (2024):
      * poliester armat cu fibră de sticlă, IP 54;
      * trei compartimente, fiecare cu ușa lui: alimentare, măsură, distribuție;
      * uși încastrate, pe balamale în 3 puncte, deschise la 120°;
      * pe ea: inelele de ridicare, antena GPRS, fantele de aerisire, șurubul de împământare și cutia intermediară pentru cabluri;
      * înăuntru: **întreruptorul general** automat tripolar de 160 A (cât cere un trafo de 100 kVA), contorul în spatele vizorului, **siguranțele MPR** de 250 A ale plecărilor (câte una pe fază) și schema monofilară pe ușă;
      * **o lampă care se aprinde când e deschisă o ușă.** E alimentată înaintea întreruptorului general, deci rămâne aprinsă și cu el oprit.
    * **Lângă cutie:** blocul iluminatului public, cu fotocelula.
    * **Linia:** trece drumul și coboară dealul pe stâlpi de beton, pe un culoar tăiat prin pădure. Pomii sunt scoși doar în jurul postului și sub linie.
  * **Ce poți face (E pe maneta pe care o privești, F despre post):**
    * **Întreruptorul general:** oprit, toată comuna rămâne fără curent (case și felinare). Indicatorul trece din roșu (I) în verde (O).
    * **Siguranțele fazei L1, L2 sau L3:** le scoți (rămân în cutie, culcate pe fundul ei) sau le pui la loc. Se sting sau se aprind casele de pe faza aceea.
    * **Iluminatul public:** felinarele comunei se sting. Odată cu ele dispare și lumina lor pe drum, din ceață, din ploaie și din reflexii.
    * Se aud: pocnetul întreruptorului, siguranțele scoase din fălci și scânteia arcului când le manevrezi în sarcină. În realitate, siguranțele MPR nu se manevrează în sarcină, iar jocul îți spune asta.
    * Rămân aprinse, ca în realitate: lanternele solare de pe garduri și de la poarta casei tale (nu sunt legate la rețea) și felinarele de pe strada ta de dincolo de limita comunei, spre Câmpina.
    * Bâzâitul transformatorului se aude de la ~30 m: 100 Hz, de două ori frecvența rețelei de 50 Hz, plus armonicele. Tăria lui depinde de tensiunea aplicată, nu de consum, așa că bâzâie și cu întreruptorul general oprit.
  * **Testat:**
    * lint;
    * conturul comunei regenerat din OSM și verificat: 15,45 km², 1444 de clădiri OSM înăuntru, iar casa, crucea și postul sunt în comună;
    * locul postului, ales singur la încărcare: (−533,7; −1804,7), la 235 m de cruce și 13 m de drum;
    * capturi ziua, de pe drum (11–14 m) și de la 4 m, și noaptea de aproape, cu întreruptorul oprit și siguranțele L1 scoase (stau pe fundul cutiei);
    * fiecare manetă: promptul corect privind-o, iar E o comută (starea și uniformele curentului se schimbă);
    * noaptea, același cadru deasupra comunei, numărând pixelii ferestrelor aprinse: 146 cu tot curentul, 97 cu L1 scos (−34 %, o treime), 0 cu întreruptorul general oprit. Cu iluminatul public oprit, felinarele dispar (pixelii luminoși scad de la 807 la 314), iar ferestrele rămân;
    * capturi de noapte la nivelul străzii: Strada Ion Mateescu și strada ta;
    * bâzâitul: 0,0225 la 11,6 m de transformator, cât dă formula;
    * `tools/cars-test.mjs`.
  * **Limite, spuse cinstit:**
    * **Postul e o invenție a jocului.** Pe deal nu e cartografiată nicio linie electrică. E construit ca unul real, dar nu e cel care alimentează comuna în realitate (comuna are mai multe posturi).
    * Fazele caselor sunt trase la sorți, nu cele reale.
    * Cartierele sunt o grilă de ~320 m, nu cartierele reale ale comunei.
    * Starea curentului nu se transmite prietenului din multiplayer și nu se păstrează după reîncărcarea paginii.
  * **Surse:**
    * [ST 35‑JT 2024 — Cutii de distribuție JT pentru PTA (Distribuție Energie Electrică România)](https://distributie-energie.ro/wp-content/uploads/2024/11/ST-35-JT-CD-pentru-PTA-Ed.U1-Rev.2-2024.pdf)
    * [ST 123 — Posturi de transformare aeriene PTA 20/0,4 kV (Electrica, 2010)](https://www.distributie-energie.ro/wp-content/uploads/2019/10/ST123m-Post-trafo-aerian.pdf)
    * branșamente monofazate: [ETN ST 15 033](https://www.distributie-energie.ro/wp-content/uploads/2023/12/ETN-ST-15-033-Bransamente-mf.-cond.-concentrice.pdf) și [UTCluj](https://biblioteca.utcluj.ro/files/carti-online-cu-coperta/443-8%20c.pdf) (monofazat sub 11 kVA)
    * conturul comunei: OpenStreetMap, relația 14701879 (ODbL)
    * bâzâitul transformatorului: [Mains hum](https://en.wikipedia.org/wiki/Mains_hum) („double that of the local power-line frequency … 100 Hz in areas with 50 Hz power”, „a function of the applied voltage”)
* **Armele din magazie, în mâini (V119)** (`src/longgun.js` nou; `src/geo/magazie.js`, `src/weapon.js`, `src/audio.js`, `src/main.js`):
  * **Le iei de pe perete:** cu E, privind arma. Fiecare are acum modelul ei separat în magazie: când o iei, cârligele rămân goale, iar cu E o pui la loc.
  * **Ținute cu aceleași mănuși și brațe ca Glock-ul:**
    * Mâna dreaptă e mâna de pe mânerul Glock-ului, mutată pe mânerul fiecărei arme. Înclinarea mânerului e măsurată pe model: AKM 11°, M4 23°.
    * Mâna stângă cuprinde apărătoarea de mână, sau mânerul vertical la M4.
    * Umărul drept e unde stă patul armei, iar coatele cad în jos și în afară, nu întinse în față ca la pistol.
  * **Ochirea prin cătarea proprie:**
    * Ochiul stă pe linia cătării, la distanța măsurată de la obraz: AKM cu cătarea și înălțătorul (~47 mm deasupra țevii), M4 cu punctul colimatorului holografic, PSL prin luneta de 4×, 870 pe bila de alamă.
    * Cu camera de corp, arma ridicată se vede de dedesubt, de la piept, iar luneta nu mai mărește.
  * **Cum trage fiecare** (datele producătorilor):
    * AKM: 600 de lovituri pe minut, 715 m/s;
    * M4: ~800 pe minut, 905 m/s;
    * PSL: foc cu foc, 830 m/s, 10 cartușe;
    * 870: 9 alice la ~400 m/s, pompa trasă după fiecare foc (~0,45 s), 4 + 1 cartușe.
  * **Reculul:** este impulsul glonțului plus al gazelor, care ies cu ~1,5 × viteza glonțului, împărțit la masa armei: ~7,5 J la AKM, ~5 J la M4, ~16 J la PSL, ~30 J la 870. Arma sare înapoi în umăr cu țeava în sus, privirea urcă, iar camera de corp tresare cu pieptul.
  * **Focul și efectele:** gloanțele, impacturile și țintele sunt cele ale Glock-ului. Flacăra de la gura țevii luminează scurt tot ce e în jur. Tubul zboară spre dreapta. Sunetul fiecărei arme: detunătura, pocnetul supersonic al glonțului și ecourile văii.
  * **Reîncărcarea** (R): încărcătorul se schimbă în ~2,3–2,9 s, cu trasul închizătorului când e gol. La 870, cartuș cu cartuș.
  * **Testat:**
    * lint;
    * capturi cu AKM: la șold (după trei corecturi: modelul era rotit, umerii erau cei ai pistolului, mâna stângă stătea cu manșeta în sus), ochit, și prin camera de corp;
    * o rafală de 0,67 s: 6 lovituri, cât cere cadența de 600 pe minut;
    * luneta PSL de 4×; pompa și încărcarea la 870; armele care se pun singure înapoi pe perete;
    * `tools/cars-test.mjs`.
  * **Limite, spuse cinstit:**
    * Mâinile nu fac încă gestul de schimbare a încărcătorului: arma se înclină în timp ce încărcătorul se schimbă.
    * Tuburile sunt cele de 9 mm ale Glock-ului.
    * Cu camera de corp nu se văd brațele, doar mănușile: de pe piept, modelul lor s-ar vedea terminându-se la umeri.
* **Furtuna și camera de corp (V118)** (`src/storm.js` și `src/windthrow.js` noi; `src/lighting.js`, `src/sky.js`, `src/treewind.js`, `src/geo/trees.js`, `src/vehicle.js`, `src/audio.js`, `src/post.js`, `src/main.js`):
  * **Furtuna** (tasta T sau meniul: „Furtună”), cu ce se întâmplă într-o furtună puternică:
    * **Cerul.** Sub norii cei mai groși, lumina la amiază scade sub ~200 lux. O zi obișnuită înnorată are 1.000–2.000 lux, deci furtuna e de 6–10 ori mai întunecată. Soarele nu mai trece prin nori: în prima încercare, strălucirea lui prin nori făcea cerul alb-cenușiu. Picăturile sunt luminate doar de cerul întunecat, nu mai apar ca dungi albe.
    * **Vântul.** Bate ~14 m/s din vest, cu rafale până la ~30 m/s (~110 km/h). Furtuna începe cu frontul de rafală: după câteva secunde, vântul sare la forța rafalelor și ține așa ~15 s. Este curentul descendent al furtunii, care o ia înaintea ploii.
    * **Fulgerele.** Cad cam o dată la 3 s în jurul tău și cam unul din patru lovește pământul. Pe toată întinderea ei, o furtună severă face peste 60 de fulgere pe minut, cele mai multe în nor.
      * Canalul unui fulger la pământ e zimțat la toate scările: meandre de sute de metri și zigzaguri de câțiva metri. Are ramificațiile lăsate de liderul în trepte.
      * Un fulger are în medie 3–4 descărcări: 3,4 în măsurătorile din Suedia, 3,67 într-un studiu pe 1.174 de fulgere filmate. Ele vin la ~48 ms una de alta. Cam o treime dintre descărcările de după prima țin canalul aprins o zecime de secundă (curent continuu).
      * Prima descărcare aprinde și ramificațiile, următoarele doar canalul principal.
      * Prin ploaie, canalul se vede tot mai slab cu distanța; de departe rămâne doar strălucirea lui.
      * Se luminează baza norului de unde iese canalul, cerul în direcția fulgerului și toată scena. Se vede și ziua, sub cerul întunecat.
    * **Tunetul.** Fiecare bucată de canal își trimite unda în același moment, iar undele ajung la tine eșalonate după distanță, la 343 m/s.
      * De aici vine lungimea bubuitului, rar peste 30–40 s (OMM).
      * De aici vin și pocniturile: o bucată de canal perpendiculară pe direcția ta ajunge toată odată.
      * Un fulger apropiat pocnește, unul departe doar bubuie. Peste ~20 km nu se mai aude.
      * Tunetul vine din partea în care a căzut fulgerul (stânga sau dreapta).
    * **Copacii rupți la marginea pădurii.**
      * **Care se rup:** doar copacii de la marginea pădurii care au terenul deschis spre vânt. Ei iau vântul câmpului pe toată coroana.
      * **De ce cei cu defecte:** un trunchi sănătos se rupe la ~42 m/s, indiferent de mărime sau specie (Virot et al., Phys. Rev. E 2016), cu variații de ±10 % între copaci. Coroanele prind ~32 m/s în rafalele cele mai mari, deci cedează doar copacii cu defecte. Cam unul din opt are putregai, crăpături sau o rană veche și păstrează doar 55–80 % din rezistență. Fiecare se rupe prima dată când rafala de la el îi depășește limita. Rafalele sunt aceleași în care se văd coroanele aplecându-se (`gustAt`, același câmp ca în shader).
      * **Unde se rupe:** trunchiul cedează jos, la defect (12–42 % din înălțime), altfel la 25–50 %.
      * **Căderea:** vârful se răstoarnă în jurul fibrelor din partea opusă vântului, care țin ca o balama, și cade în 2–4 s. Se oprește pe sol sau, cel mai des, sprijinit în coroana vecinului, la cel puțin ~40° (copac agățat).
      * **Ce rămâne:** cioata cu așchii de lemn proaspăt. Auzi pocnetul și trosnetul, apoi izbitura, cu întârzierea sunetului. Frunzele smulse zboară în vânt.
      * **În test:** lângă magazie s-au rupt 3–5 copaci la frontul de rafală, pe o rază de 170 m.
    * **Mașinile.** Vântul împinge lateral fiecare caroserie cu ½·ρ·U²·A, unde A ≈ 0,8 × lungimea × înălțimea, cu un coeficient lateral ~1.
      * La înălțimea mașinii vântul are ~0,6 din viteza de la 10 m (profilul logaritmic, la ~1 m). Fiecare mașină primește rafalele locului ei și mai puțin vânt dacă e adăpostită de ce stă în calea lui.
      * Mașina se înclină pe arcuri, în timp real.
      * Măsurat: până la ~0,9° în rafalele de 31 m/s, pentru o mașină cu latura în vânt și neadăpostită. Pe strada de acasă, unde gardurile și casele țin vântul, sub 0,1°.
  * **Camera de corp** (tasta H; în mașină H rămâne claxonul): camera purtată pe piept de un polițist, după cum arată filmările reale.
    * **Unde stă:** pe stern, ~37 cm sub ochi și câțiva cm în fața lor.
    * **Lentila:** 160°, câmpul unei camere de corp actuale (Axon Body 4, cifra producătorului), luat pe diagonală, cu distorsiunea în butoi a acestor lentile.
    * **Imaginea:**
      * Umbrele sunt ridicate, iar luminile se aplatizează spre un alb plat (procesarea WDR).
      * În zonele întunecate și plate se văd blocuri de 8×8 pixeli care se schimbă de la un cadru la altul (compresia la câțiva Mb/s).
      * Pașii de culoare din întuneric sunt mai grosieri, apar zgomot de senzor și culori despărțite spre margini.
    * **Imaginea la întoarceri:** senzorul își citește rândurile de sus în jos în ~25 ms, deci obiectele verticale se înclină cât te întorci repede (rolling shutter).
    * **Mișcarea:**
      * Pieptul urmează privirea cu puțină întârziere și depășire (un arc de ~2,5 Hz).
      * Capul își stabilizează imaginea; pieptul nu. Centrul de greutate urcă și coboară ~5 cm la fiecare pas și se leagănă ~4 cm stânga-dreapta la fiecare doi pași (Saunders, Inman & Eberhart, 1953).
      * Pieptul se rotește câteva grade în fiecare parte și se înclină stânga-dreapta. La contactul fiecărui călcâi camera tresare: o vibrație amortizată de ~7 Hz.
      * Alergând, mișcarea e cam dublă, iar pieptul se apleacă în față.
    * **Ștampila:** în colțul din dreapta sus, data și ora la secundă (ziua scenei, ora ta), fusul orar și seria camerei. E albă cu contur negru, ca pe filmările camerelor de corp, fără numele producătorului.
    * **Restul:** folosește montajul GoPro-ului (V113), deci și rezoluția adaptivă. Ai una sau alta: H pentru camera de corp, M pentru GoPro.
  * **Testat:**
    * lint;
    * capturi cu cerul de furtună: întâi prea alb, apoi corectat; fulgerul la 2,6 km, cu canalul și ramificațiile lui; copacii rupți; camera de corp pe stradă;
    * măsurători: balansul mașinilor, amplitudinile camerei de corp la mers (5 cm vertical după corectură);
    * o eroare găsită și reparată: în SwiftShader, `fwidth` într-o ramură a shaderului lentilei bloca pagina; acum shaderul e fără ramuri;
    * `tools/cars-test.mjs`.
  * **Limite, spuse cinstit:**
    * Copacii de la marginea pădurii au ramuri până jos, așa că cioata se vede greu din câmp. Se vede vârful aplecat în pădure.
    * Fulgerele nu sunt aceleași pentru doi jucători: fiecare joc le are pe ale lui.
    * Armele lungi din magazie urmează în versiunea următoare.
  * **Surse:** [Daylight (Wikipedia)](https://en.wikipedia.org/wiki/Daylight), [descărcările unui fulger, Suedia (AGU 1994)](https://earthref.org/ERR/59502), [1.174 de fulgere filmate (NHESS 2021)](https://nhess.copernicus.org/articles/21/1909/2021/), [ratele de fulgere ale furtunilor severe (NWS Melbourne)](https://www.weather.gov/media/mlb/research/tli_svr.pdf), [tunetul (OMM, Atlasul norilor)](https://cloudatlas.wmo.int/en/thunder.html), [tunetul (NWS)](https://www.weather.gov/safety/lightning-science-thunder), [copacii se rup la ~42 m/s (Virot et al. 2016, Physics World)](https://physicsworld.com/a/trees-break-at-fixed-wind-speed-irrespective-of-size-or-species/), [ForestGALES (Forest Research)](https://www.forestresearch.gov.uk/tools-and-resources/fthr/forestgales/forestgales-technical-support), [Axon Body 4](https://www.axon.com/uk/products/axon-body-4).
* **Magazia ciobanilor de pe Dealul Crucii, cu armele pe perete (V117)** (`src/geo/magazie.js` și `src/arms.js` noi; `src/geo/hillwood.js`, `src/geo/index.js`, `src/geo/landmarks.js`, `src/main.js`):
  * **Unde:** la coordonatele trimise (45,11564° N, 25,70305° E), pe pajiștea deschisă de la ~300 m SV de cruce. Magazia nu apare în nicio sursă pe care o am: nu e în OSM, nici în amprentele ML, nici pe ortofoto Esri (mai vechi decât ea). Am construit-o deci la locul exact, cum se fac magaziile de cioban pe dealurile de aici.
  * **Cum e făcută:**
    * 6 × 4 m, schelet de grinzi pe o temelie de piatră uscată, pereți din scânduri verticale de 2,5 cm cu șipci pe rosturi: gri-argintii afară (mai închise jos, unde sare ploaia), maronii pe dinăuntru;
    * acoperiș în două ape, la 30°, din tablă ondulată ruginită pe porțiuni (undele de 76 mm, adânci de 18 mm, sunt în geometrie, nu doar în textură), pe căpriori și șipci, cu streașină de 40 cm; burlanul sobei iese prin tablă și trece cu 0,6 m peste coamă, cu căciulă;
    * terenul coboară acolo 14 % spre SSE (din relief), așa că latura lungă stă pe curba de nivel, pe o terasă săpată în pantă, cu ușa la vale și spre soare;
    * ușa de scânduri (traverse și contrafișă în Z, balamale lungi de fier, lacătul deschis) e deschisă spre afară, cu o lespede de piatră ca treaptă; două ferestre cu câte 4 ochiuri;
    * înăuntru: soba de tablă cu ceaunul și lemnele de lângă ea, priciul cu saltea de paie, blană de oaie și o cergă vărgată, masa și banca sub fereastră (pâine, brânză, cană emailată, cuțit), bâta ciobanului, o găleată și felinarul de vânt agățat de grindă, cu flacăra vizibilă prin sticlă;
    * afară: stiva de lemne lângă fronton, acoperită cu o tablă cu pietre pe ea, butucul cu toporul înfipt, butoiul de tablă sub colțul streașinii.
  * **Peretele cu arme**, în spate, cum îl vezi din ușă: un panou de scânduri cu cârlige de fier pe care stau
    * AKM (AK-47 modernizat), 7,62×39 mm;
    * M4 (în jocuri i se spune M4A4), cu șină quad, colimator holografic și mâner vertical, 5,56×45 mm NATO;
    * PSL, pușca de lunetist făcută la Cugir, cu luneta LPS-4, 7,62×54R;
    * Remington 870, calibrul 12, cu patru cartușe în suportul de pe lateral.

    Dedesubt, pe raft: încărcătoare de AK și de M4, o cutie de muniție, o cutie de cartușe de vânătoare; sub raft, încă o cutie și o ladă de muniție.
  * **Armele au formele reale.** Am suprapus profilul fiecăreia peste o fotografie din Wikimedia Commons, scalată în milimetri (după lungimea reală a armei; la M4, după pasul de 10 mm al fantelor șinei Picatinny), și am citit cotele pe o grilă de 10 mm. Așa am găsit ce era greșit în prima variantă: patul AK-ului era cu ~4,5 cm prea jos, mânerul și încărcătorul lui cu 7–8 cm prea în față, încărcătorul M4-ului cu ~5 cm prea lung, luneta PSL-ului cu ~14 cm prea lungă. Acum siluetele se suprapun pe poze. Încărcătorul de AK e un arc de cerc (razele 148 și 204 mm, 60°), ca cel real.
  * **Te uiți la o armă din magazie:** apare numele și calibrul ei; cu **E** vezi datele reale, de pildă AKM: 880 mm, țeava de 415 mm, 3,3 kg gol, 600 de lovituri pe minut, 715 m/s, bătaia eficace 300 m.
  * **Lumina înăuntru:** lumina cerului intră doar pe ușă și pe ferestre. Fiecare punct primește atâta cât „vede” din ele: mai puțin în colțuri, sus sub acoperișul afumat și pe fețele întoarse de la ușă. Felinarul și focul din sobă pâlpâie și luminează doar suprafețele magaziei, deci lumina lor nu trece prin pereți pe zăpada de afară și nu costă nimic în restul lumii. Noaptea, felinarul luminează rastelul cald, din lateral.
  * **Zăpada** se așază pe acoperiș ca pe celelalte case, cu streașină de zăpadă și țurțuri (tabla ruginită ține ~60 % din grosime). Înăuntru nu ninge și nu plouă, iar pereții te adăpostesc de vânt (intră doar pe ușa deschisă, când bate din față).
  * **Testat:** lint; suprapunerea siluetelor pe cele 4 fotografii; randări ziua (din față, din SV, din spate, interiorul, rastelul de aproape), noaptea și pe zăpadă; mesajul și tasta E la AK; `tools/cars-test.mjs`.
  * **Limite, spuse cinstit:** nu am o poză cu magazia, deci forma, mărimea și interiorul sunt cele tipice, nu ale ei; dacă îmi trimiți o poză, o refac după ea. Armele sunt decor: încă nu le poți lua.
  * **Surse:** fotografiile după care sunt trasate armele: [AKM, Armémuseum](https://commons.wikimedia.org/wiki/File:AKM_automatkarbin_Ryssland_-_7,62x39mm_-_Arm%C3%A9museum_rightside_noBG.png) (CC BY-SA 4.0), [M4 cu RAS, PEO Soldier](https://commons.wikimedia.org/wiki/File:PEO_M4_Carbine_RAS_noBG.png) (CC BY-SA 4.0), [PSL](https://commons.wikimedia.org/wiki/File:Psl_sniper_rifle.jpeg) (CC BY-SA 3.0), [Remington 870 Wingmaster](https://commons.wikimedia.org/wiki/File:Remington_870_Wmaster.jpg); datele: Wikipedia, [AKM](https://en.wikipedia.org/wiki/AKM), [M4](https://en.wikipedia.org/wiki/M4_carbine), [PSL](https://en.wikipedia.org/wiki/PSL_(rifle)), [Remington 870](https://en.wikipedia.org/wiki/Remington_Model_870); șina Picatinny: MIL-STD-1913 (fantele la 10 mm).
* **Pe iarbă zăpada rămâne afânată, mai ales pe Dealul Crucii (V116)** (`src/snowprobe.js`, `src/main.js`):
  * **Ce era greșit în V115:** după viscol sau pe *Zăpadă, senin*, zăpada se întărea peste tot, inclusiv pe pajiști și pe Dealul Crucii. Acolo călcai deasupra, în loc să intri în ea.
  * **Acum contează și pe ce stă zăpada:**
    * **pe iarbă** (pajiști, gazon, grădini, câmpuri, pădure și tot Dealul Crucii) zăpada nu se întărește, oricum ar fi fost vremea. Firele de iarbă o țin deasupra pământului, iar căldura solului de sub ele face la bază chiciură de adâncime, fragilă și slab legată. O eventuală crustă se rupe sub bocanc. Te afunzi ~trei sferturi din grosime, ca în zăpada proaspătă, iar corpul face tranșeea. Asta e valabil și pentru troienele de pe iarbă;
    * **pe suprafețe dure** (drumuri și ulițe, inclusiv cele de pământ de pe deal, trotuarul străzii tale și curtea pavată de acasă) zăpada se întărește după vreme, ca în V115. După viscol calci deasupra și te urci pe troiene.
    * În HUD, pe iarbă apare *afânată pe iarbă*.
  * **Cum se știe ce e sub zăpadă:** suprafața pe care o folosesc și roțile mașinii (`world.surfaceAt`): drumurile cu suprafața lor (asfalt, beton, pavaj, piatră, pietriș, pământ), asfaltul și trotuarul străzii tale, iar în rest iarbă. Curtea pavată de acasă e marcată separat.
  * **Măsurat** (Scăzută, 60 cm de zăpadă, aceeași zăpadă întărită după viscol peste tot):

    | unde | zăpada | te afunzi |
    |---|---|---|
    | pajiștea de lângă cruce | 97 cm | 72–73 cm (~75 %), cu tranșee |
    | drumul de pământ de pe deal | 12–13 cm | 2 cm |
    | troianul din curtea cu iarbă de lângă casă | 2,17 m | 1,63 m (75 %) |
    | troianul din curtea pavată de acasă | 1,15 m | 2 cm: urci pe el, picioarele ajung la 1,35 m |

  * **Testat:** lint; mers automat pe pajiștea de lângă cruce și pe drumul de pământ de lângă ea, apoi în curtea pavată, până pe troian; `tools/cars-test.mjs`.
  * **Limite, spuse cinstit:** în afara străzii tale, jocul nu are hartă pentru curțile pavate sau betonate ale altor case. Acolo totul în afara drumurilor e considerat iarbă, deci zăpada e afânată.
  * **Surse:** [ICSSG (Fierz et al., UNESCO 2009)](https://cryosphericsciences.org/wp-content/uploads/2019/02/snowclass_2009-11-23-tagged-highres.pdf), chiciura de adâncime (DH): „usually fragile”, „may be very poorly bonded”, „very fragile snow”; [Domine, Barrere și Morin, *Biogeosciences* 13, 2016](https://bg.copernicus.org/articles/13/6471/2016/): în tufe de 20–40 cm, zăpada e mai puțin densă și chiciura de adâncime crește până la înălțimea lor.
* **Zăpada adâncă: în pudră te afunzi și ea ia forma corpului, pe troienele întărite de vânt te urci; zăpada nu mai e transparentă (V115)** (`src/snowprobe.js` nou; `src/snowtrail.js`, `src/player.js`, `src/main.js`, `src/rain.js`):
  * **Ce era:**
    * jucătorul călca mereu pe pământ, oricât de groasă era zăpada;
    * după un viscol, la 60 cm de zăpadă, troienele de lângă garduri și case ajung la 2,3 m (măsurat cu sonda de mai jos), deci ochiul (1,6 m) ajungea cu 0,7 m sub suprafață;
    * stratul de zăpadă avea o singură față, cea de sus. Din interior nu se desena, așa că prin el se vedeau gardul și pământul.
  * **Cât de tare e zăpada depinde de vreme** (`src/snowprobe.js`):
    * **Cât se afundă piciorul:** bocancul apasă cu ~30 kPa (80 kg pe o talpă de 29 × 10,5 cm). Coboară până când zăpada de sub el e tasată la ~400 kg/m³, adică un strat cu densitatea ρ se strânge la ρ/400 din grosime.
    * **Ninsoare** (aer calm): zăpadă proaspătă, ~100 kg/m³. Te afunzi trei sferturi din grosime, exact cât presau urmele și până acum.
    * **Viscol:** vântul rupe cristalele și le îndesă. Cât bate, zăpada are ~280 kg/m³ în câmp (te afunzi ~30 %) și 350 pe troiene (~13 %).
    * **După viscol:** zăpada se întărește la ~380 kg/m³ în câmp și 400 pe troiene. Calci pe ea și rămâne doar urma bocancului, de câțiva centimetri.
    * **Zăpadă, senin:** zăpada așezată are 250 kg/m³, deci în câmp te afunzi ~37 %. Troienele au fost făcute de vânt, sunt plăci de vânt, și te urci pe ele.
    * **Ninsoare peste un strat vechi întărit:** te afunzi doar prin zăpada nouă.
    * **În timp:** zăpada proaspătă se așază în ~5 minute de senin. Totul merge în timp accelerat, ca ninsoarea.
    * Starea zăpezii apare în HUD, lângă grosime: *pufoasă*, *bătută de vânt*, *întărită de vânt*, *așezată*, *proaspătă peste strat vechi*.
  * **Unde stai:**
    * o sondă pe placa video calculează zăpada în 9 × 9 puncte, la 20 cm unul de altul, în jurul picioarelor. Folosește exact codul GLSL cu care se desenează zăpada (forma troienelor și urmele);
    * rezultatul se citește înapoi asincron, fără să oprească placa video, cu un cadru-două întârziere;
    * piciorul stă unde se oprește în zăpadă: jos prin pudră, sus pe troianul întărit.
  * **Zăpada ia forma corpului:**
    * unde picioarele intră mai mult de ~28 cm, corpul ară zăpada și face o tranșee cât tine: ~28 cm la gambe, ~46 cm la șolduri (măsurat la jumătatea peretelui);
    * tranșeea e îngustă jos, la tălpi, și largă sus, cu buza surpată și rotunjită. Pereții coboară pe 26 cm (~80° la un metru adâncime); în pudra foarte adâncă se surpă, pe până la 50 cm;
    * stând pe loc, în jurul tău rămâne groapa, mai lată decât adâncă. Alunecând sau întins pe spate, rămâne un jgheab cât umerii și cât lungimea ta;
    * camera stă mereu deasupra fundului gropii, deci zăpada din jur se vede mereu din afară, ca pereți albi și opaci. În pudra de 2,3 m ești îngropat până la gât (ochiul e cu ~12 cm sub suprafața din jur) și vezi doar pereții gropii;
    * un perete vertical, desenat pe rețeaua stratului (un vârf la 3,3–6,7 cm), ieșea ca un pieptene de zimți. De aceea pereții au pantă.
  * **Opacă și când camera intră totuși în zăpadă** (zbor liber, camera din spatele mașinii într-un troian): stratul are acum ambele fețe și din interior se vede alb, nu prin el. Umbra lui e calculată ca înainte.
  * **Mersul:**
    * încetinești după cât de adânc trebuie să-ți faci drum prin zăpada din fața ta. Mersul prin zăpadă moale costă de 2,5 / 3,3 / 4,1 ori efortul de pe drum, cu urma adâncă de 15 / 25 / 35 cm (Pandolf, Haisman și Goldman, 1976). La același efort, pasul scade ca 1/√η (ecuația Pandolf);
    * în pudră de 80 cm mergi cu ~46 % din pas, iar în troianul de 2,2 m cu ~31 %. În propria tranșee și pe zăpada întărită mergi aproape normal (90–96 %).
    * alunecarea (C din fugă, cu pistolul) care intră în pudră se oprește mai repede: 3,9 m în 0,78 s, față de 5,8 m în 1,12 s pe zăpada întărită. Direct din pudră nici nu poți fugi destul de repede ca s-o pornești (3,2 m/s, din cei 4,6 necesari).
  * **Măsurat** (Scăzută, 60 cm de zăpadă după viscol, același drum până în troianul de lângă casă, mers automat cu tasta W):

    | | înainte (V114) | acum |
    |---|---|---|
    | troian de 2,3 m, zăpadă întărită | picioarele pe pământ, ochiul 0,7 m sub zăpadă: se văd prin ea gardul și pământul | picioarele urcă de la 0,94 la 2,41 m și se afundă 2–4 cm; ochiul rămâne 1,53–1,59 m deasupra zăpezii |
    | același troian, pudră | la fel | picioarele coboară până la un sfert din grosime deasupra solului (0,4–0,8 m), tranșee cât corpul, ochiul 1,6 m deasupra fundului ei |
    | Zăpadă, senin, apoi troianul | la fel | în câmp te afunzi 18–26 cm (61–69 % din pas), pe troian 2 cm (91–96 %) |

  * **Cât costă:**
    * un apel de desenare în plus (sonda, 243 de pixeli) și o citire asincronă pe cadru;
    * urmele corpului intră în același apel cu restul urmelor;
    * stratul cu două fețe, măsurat în aceeași scenă: cadrul a durat 614–717 ms cu o față și 636–674 ms cu două, în randarea software. Diferența e sub zgomotul măsurătorii.
  * **Testat:**
    * lint;
    * mersul automat de mai sus, prin pudră, prin zăpada întărită și prin zăpada așezată, cu înălțimea picioarelor, a zăpezii și a ochiului măsurate pe drum;
    * randări din aceleași puncte înainte și după;
    * camera forțată în troian (zbor liber): se vede albă și opacă;
    * alunecarea pe zăpada întărită și în pudră, de pe același drum;
    * zăpada trecută prin ninsoare → senin → viscol → senin → ninsoare peste;
    * `tools/cars-test.mjs`.
  * **Limite, spuse cinstit:**
    * densitățile sunt aceleași pe toată strada (după vreme și după istoria ei), nu strat cu strat ca într-un profil real. Troienele se deosebesc doar prin formă: sunt locurile unde vântul a pus mai multă zăpadă decât media;
    * timpul e accelerat: zăpada se întărește în ~1,5 minute după viscol, nu într-o zi;
    * sonda citește cu un cadru-două întârziere. După o teleportare sau la coborârea din mașină într-un troian întărit, stai o clipă pe pământ și apoi urci;
    * trecătorii de pe Strada Gării merg tot pe pământ, iar urmele lor se presează ca în zăpada proaspătă;
    * pe Scăzută (un vârf la 6,7 cm), buza tranșeelor foarte adânci are pe alocuri mici zimți.
  * **Surse:**
    * [Clasificarea internațională a zăpezii de pe sol (Fierz et al., UNESCO 2009)](https://cryosphericsciences.org/wp-content/uploads/2019/02/snowclass_2009-11-23-tagged-highres.pdf): duritatea (Tabelul 1.4), afundarea piciorului (*foot penetration*, 2.8), zăpada bătută de vânt (RGwp, „hardness increases with wind speed”) și plăcile de vânt („usually found on lee slopes”);
    * [densitățile după Paterson, *The Physics of Glaciers* (Science Learning Hub)](https://www.sciencelearn.org.nz/resources/1391-snow-and-ice-density): zăpadă nouă 50–70, așezată 200–300, bătută de vânt 350–400 kg/m³;
    * [Sugiura, Yang și Ohata 2011, *Annals of Glaciology* 52(58)](https://www.cambridge.org/core/journals/annals-of-glaciology/article/rapid-change-of-tundra-snow-hardness-in-alaska/F466A4E800575E1AC4BCBE0B5F7EBB0F): 278 kg/m³ cât bate vântul, 371–380 după; duritatea minimă 5 kPa în timpul viscolului și 148 kPa după;
    * [Sommer, Lehning și Fierz 2018, *Frontiers in Earth Science* 6](https://www.frontiersin.org/articles/10.3389/feart.2018.00004): zăpada de câteva ore are 30–100 kg/m³ și vântul o întărește;
    * [coeficienții de teren pentru zăpadă moale (ecuația Pandolf)](https://en.wikipedia.org/wiki/Pandolf_equation); măsurătorile pe zăpadă: Pandolf, Haisman și Goldman, *Ergonomics* 19, 1976.
* **Zăpada cu grosime: pe acoperișuri, cu cornișe peste jgheaburi, țurțuri la streașini și perne de zăpadă pe mașini; senin înseamnă senin (V114)** (`src/snowroofs.js` nou; `src/geo/buildings.js`, `src/cars.js`, `src/main.js`, `src/lighting.js`, `src/sky.js`, `src/export/unreal.js`):
  * **Senin înseamnă senin** (`src/lighting.js`, `src/sky.js`, `src/main.js`): cu norii volumetrici din V113, *Senin* păstrase acoperirea veche (0,4), adică o treime din cer în nori, iar *Zăpadă, senin* 0,25. Acum ambele au cerul complet senin: niciun nor, nici volumetric, nici în stratul vechi, și nicio umbră de nor pe pământ. Pragul câmpului de nori pentru acoperire 0 e 0,95, pe care câmpul nu-l atinge niciodată. Pe cer senin harta norilor nu se mai calculează deloc. *Parțial noros* își păstrează cumulusul, iar vremurile înnorate, plafonul. Verificat în același cadru: *Senin* fără niciun nor, *Parțial noros* cu cumulus.
  * **Ce era:** sub zăpadă, acoperișurile și mașinile erau doar albite de shaderul zăpezii. Albul se oprea fix la marginea țiglei, fără grosime, iar jgheabul rămânea la vedere. Țurțuri nu existau.
  * **Pe acoperișuri (`src/snowroofs.js`):**
    * fiecare acoperiș în patru sau în două ape își lasă cadrul la construire (`ROOF_FRAMES`: centrul, axele, streașinile, înălțimile, 47 358 de dreptunghiuri de acoperiș pe toată harta);
    * peste fiecare stă acum un strat de zăpadă: planurile acoperișului ridicate cu adâncimea zăpezii de pe sol (până la 42 cm), înmulțită cu cât ține acoperișul. Tabla netedă ține între 40 și 85 % (alunecă de pe ea când o încălzește soarele), țigla și tabla-țiglă între 85 și 100 %;
    * la streașini zăpada nu se mai oprește la margine: trece peste jgheab (care iese 13 cm), se lasă puțin peste buza lui și se rotunjește într-o cornișă. La 25 cm de zăpadă iese ~23 cm dincolo de marginea acoperișului. Pe muchiile frontoanelor are o margine rotunjită mai mică. Nicio cornișă nu e dreaptă: are mici neregularități;
    * streașinile care stau peste acoperișul altei aripi a aceleiași case nu primesc cornișă;
    * stratul crește și se topește odată cu zăpada de pe sol. Geometria se face o singură dată, în celule de 128 m, pe măsură ce ajungi în ele: un apel de desenare pe celulă, pe ~330 m în jurul tău (~142 000 de triunghiuri în jurul străzii tale).
  * **Țurțurii:**
    * atârnă de buza jgheaburilor la streașinile din ~60 m în jurul tău, în grupuri: nicio streașină nu e plină de la un capăt la altul;
    * au 6–55 cm, câțiva până la ~80 cm. Sunt mai mulți și mai lungi pe streașinile spre sud, unde soarele topește zăpada, și câțiva pe orice parte, pentru că o casă încălzită topește zăpada de dedesubt (apa ajunge la streașina rece și îngheață);
    * cresc odată cu zăpada de pe acoperiș. Sunt lucioși și pe jumătate transparenți;
    * fiecare are 50 de triunghiuri, desenați grupat: un apel pe celulă de 40 m.
  * **Pe mașini (`src/cars.js`):**
    * după o ninsoare, o mașină parcată e o pernă de zăpadă: pe plafon, capotă, portbagaj și parbrize. Un parbriz la ~30° ține zăpada, o portieră sau un geam lateral nu;
    * forma se face o dată pe model, din caroseria lui: suprafața de sus e eșantionată pe o grilă de 7 cm. Zăpada stă unde suprafața e destul de orizontală (mai subțire pe pantă), are 85 % din adâncimea de pe sol și se rotunjește spre zero pe ultimii ~21 cm până la margine;
    * se vede pe mașinile parcate din 150 m în jurul tău. Când urci la volan, o cureți (dispare) până la următoarea ninsoare.
  * **Cât costă** (Scăzută, 1280 × 720, același cadru cu și fără ele): pe strada ta 1148 → 1170 de apeluri de desenare (+1,9 %) și 3,94 → 4,12 milioane de triunghiuri (+4,6 %). Pe Zarzărului 1042 → 1061 (+1,8 %) și 3,6 → 3,8 milioane (+5,6 %).
  * **Testat:**
    * lint;
    * randări cu și fără elementele noi, în același cadru: Zarzărului de pe stradă, o streașină văzută de sus (jgheabul acoperit de cornișă, țurțurii sub el), mașinile de pe strada ta, ninsoarea;
    * costul de mai sus;
    * `tools/cars-test.mjs`.
  * **Limite, spuse cinstit:**
    * stratul și țurțurii sunt pe acoperișurile caselor în patru și în două ape. Acoperișurile plate, magaziile și garajele cu o singură pantă și clădirile din poze construite separat (gara, castelul de apă...) au în continuare doar acoperișul albit;
    * pe garduri și pervazuri zăpada e tot doar albire;
    * în browserul de test fără placă video, calitatea Înaltă a căzut uneori la încărcare din lipsă de memorie, și înainte de această schimbare. De aceea testele de aici sunt pe Scăzută; elementele noi sunt aceleași pe toate calitățile.
  * **Surse:** cum se fac țurțurii și gheața la streașină: [PNNL, Building America Solution Center](https://basc.pnnl.gov/images/ice-dams-form-when-warmth-attic-causes-roof-snow-melt-and-flow-roof-eaves-where-it-refreezes), [NRC Canada, Building Digest 89](https://web.mit.edu/parmstr/Public/NRCan/CanBldgDigests/cbd089_e.html) (streașina nu e încălzită de căldura din casă), [NDSU Extension](https://www.ag.ndsu.edu/news/newsreleases/2023/january/reduce-ice-dam-and-icicle-damage); cornișele de zăpadă care se curbează peste marginea acoperișului: [UFC 3-330-01A](https://buildingcriteria1.tpub.com/ufc_3_330_01a/ufc_3_330_01a0010.htm).
* **GoPro mult mai largă și mai fluidă, nori volumetrici, LOD pentru mașini (V113)** (`src/post.js`, `src/clouds.js`, `src/sky.js`, `src/shafts.js`, `src/cars.js`, `src/main.js`):
  * **Ce ai cerut:** GoPro să meargă mult mai fluid (aveai puține FPS-uri), să fie mult mai largă și încă un update mare la grafică, luând exemplu de la GTA 6.
  * **GoPro, cum era:** până în V112, un singur cadru dreptunghiular foarte larg (140° × 81°), desenat la cel mult 5.3K ca mijlocul imaginii să rămână 1:1. Un obiectiv dreptunghiular nu poate trece de ~150°: marginile cer tot mai mulți pixeli. Costul era de ~7 ori pixelii vederii normale.
  * **GoPro, cum e acum (`src/post.js`):**
    * lentila e cea mai largă a unei GoPro reale, Max HyperView: 177° pe diagonala cadrului 16:9, adică 157° × 91°. Proiecția e θ = K1·(r + C·r³), cu C = −0,0468, iar K1 e ales astfel încât diagonala să dea exact 177°;
    * imaginea e desenată din trei vederi: una la mijloc, până la 50° în stânga și în dreapta, și două laterale, rotite la ±61°. Lentila le îmbină pe 46°–50°. Umbrele se calculează o singură dată pentru toate trei. Fiecare vedere laterală are TAA-ul, tonemapping-ul și gradarea ei;
    * fiecare vedere e desenată doar cu pixelii de care are nevoie lentila, nu cu un cadru uriaș, deci rezoluția nu mai explodează la margini;
    * **rezoluție adaptivă (DRS):** 7 trepte, de la 42 % la 100 %, pornind de la 67 %. Ținta e timpul de cadru al vederii normale, dar nu sub 16,7 ms. Coboară o treaptă peste 1,15 × țintă și urcă sub 1,08 ×. O treaptă care n-a ajutat e anulată, deci pe un procesor încărcat (nu pe placa video) rezoluția nu scade degeaba;
    * **cât stai pe loc,** vederile laterale se desenează pe rând, câte una pe cadru. Cea de la cadrul trecut e rotită în lentilă cu cât ți-ai mișcat capul între timp, iar o rotație în jurul lentilei nu deplasează nimic aproape față de ce e departe. Imediat ce camera se mișcă peste 1,5 cm pe cadru (mers, mașină), le desenează pe amândouă la fiecare cadru;
    * **o eroare veche, reparată:** din V104, vinieta și grăunții vederii normale rămâneau aplicate și peste imaginea GoPro, care avea deja vinieta ei. Mijlocul ieșea cu ~15 % mai întunecat.
  * **LOD pentru mașini (`src/cars.js`, `src/main.js`):**
    * o mașină parcată se desena din ~13 apeluri (caroseria pe materiale, geamurile de două ori, roțile, aripile, umbra de contact). În vederea laterală stângă a GoPro, mașinile de la ~150 m făceau 963 din 1915 apeluri;
    * acum, peste 60 m (și înapoi sub 55 m), o mașină cu luminile stinse se desenează din 2 apeluri: vopseaua ei, plus o geometrie cu restul pieselor într-un singur material, cu culoarea, rugozitatea și metalul fiecărei piese în vârfuri;
    * folosește aceleași buffere ca mașina întreagă, deci aproape nu ocupă memorie în plus;
    * între 25 și 60 m, cele două versiuni sunt practic identice, chiar mărite de 3 ori: s-au pierdut doar textul plăcuței și interiorul, care la 60 m au 2–3 pixeli;
    * ajută și vederea normală (Înaltă, cu umbrele): pe Zarzărului 2969 → 1976 de apeluri pe cadru (−33 %), pe strada ta 3021 → 2170 (−28 %).
  * **Măsurat** (browserul de test fără placă video, Scăzută, 1280 × 720, aceleași poziții):

    | | V112 | V113 |
    |---|---|---|
    | GoPro, timp pe cadru | 14,2 s | 7,2 s în mers, 5,6 s pe loc |
    | GoPro, apeluri de desenare pe cadru | 3142 | 3613 în mers, 2603 pe loc |
    | apeluri pe cadru GoPro, fără → cu LOD (Zarzărului / strada ta) | | 4610 → 3420 / 4552 → 3585 |
    | vederea normală, același browser | | 11,0 s; GoPro e acum mai ieftină decât ea |

    Placa video schimbă cifrele absolute, nu proporțiile pixelilor. Browserul de test nu poate măsura rezoluția adaptivă, pentru că un cadru durează secunde. Pentru teste există `post.setGoProScale(i)`.
  * **Nori volumetrici, ca în jocurile mari (`src/clouds.js`, `src/sky.js`):**
    * **analiza Digital Foundry a trailerelor GTA 6** pune la baza imaginii iluminarea globală, reflexiile pe sticlă și umbrele filtrate. Cerul cu cumulus volumetrici e ce se vede în aproape fiecare cadru de afară. Tehnica e cea din jocurile AAA: Horizon Zero Dawn (Schneider 2015) și Frostbite (Hillaire 2016). Din GTA 6 s-a luat doar tehnica, nu imaginea;
    * **forma:** stratul de nori e de la 1500 m deasupra străzii, exact puntea de unde se citesc umbrele norilor pe pământ (V98). Câmpul de zgomot e același, purtat de același vânt, deci fiecare nor stă deasupra umbrei lui. Peste fiecare nor din câmp se ridică un dom, mai înalt deasupra miezului (până la ~900 m), cu bază plată și cu „conopida” săpată de un zgomot de detaliu. Pe parțial noros sunt cumulus mediocris (din V114 vremea senină e fără nori);
    * **lumina:** soarele (noaptea, luna) e urmărit în 4 pași prin nor (Beer–Lambert). Împrăștierea multiplă dintr-un nor gros e aproximată prin octave (Hillaire 2016, Wrenninge 2013). Faza Henyey–Greenstein cu doi lobi dă marginile argintii spre soare. De sus vine lumina cerului, de jos cea a pământului. Norii foarte îndepărtați intră în pâcla orizontului;
    * **cât costă:** norii sunt desenați într-o hartă a cerului de 1024 × 1024, câte o bandă pe cadru (32 768 de texeli, 56 de pași fiecare). Harta e completă la fiecare 32 de cadre, iar fiecare trecere se amestecă cu ce era (34 %), deci zgomotul eșantionării se netezește. Măsurat: +2,2 % din timpul cadrului (13,58 s față de 13,29 s, pe parțial noros, cel mai acoperit), adică ~0,3 ms la 60 FPS, pe orice calitate;
    * **unde se văd:** în toate vederile, inclusiv GoPro, și în reflexiile mașinilor și geamurilor, pentru că lumina de mediu e construită din același cer;
    * **apus:** nori întunecați cu margini aurii. **Noapte:** luminați de lună. Pe *Înnorat* și în ploaie rămâne plafonul de până acum, care era deja după pozele tale;
    * **razele de soare** (`src/shafts.js`, Înaltă/Ultra): până acum un nor nu oprea razele, pentru că cerul din spatele lui conta ca liber. Acum un cumulus contează ca obstacol, în măsura în care nu lasă lumina să treacă (citit din aceeași hartă). Razele ies din golurile dintre nori. Efectul e discret: pe parțial noros, ~5 % din luminozitate în jurul soarelui.
  * **Testat:**
    * lint;
    * randări cu norii vechi și cu cei noi din același cadru: senin la prânz, parțial noros, apus spre soare, noapte;
    * GoPro pe strada ta și pe Zarzărului;
    * cusătura dintre vederi cu capul rotit cu 1,7° pe cadru: sub un pixel;
    * razele printre nori, pe dealul cu steagul, cu harta norilor înghețată între cele două cadre: diferența arată raze radiale dinspre soare prin zona acoperită de nori;
    * mașini la 25–60 m, aproape vs. departe;
    * apeluri de desenare pe vedere, cu și fără LOD;
    * timpul de cadru cu și fără nori;
    * `tools/cars-test.mjs`.
  * **Limite, spuse cinstit:**
    * vederea laterală care stă un cadru cât ești pe loc arată lucrurile care se mișcă (o mașină care trece) cu un cadru în urmă, la cusătură;
    * norii au rezoluția hărții (~5–9 pixeli pe grad), deci sunt puțin mai moi decât restul imaginii;
    * cât de des sunt norii vine din vremea aleasă, aceeași care dădea umbrele.
  * **Surse:** GoPro, [Max Lens Mod 2.0: Max HyperView, 177°](https://gopro.com/en/us/shop/mounts-accessories/max-lens-mod-2/ADWAL-002.html); Digital Foundry despre trailerul 2 GTA 6 ([LibertyCity](https://libertycity.net/news/gta-6/8997-digital-foundry-analyzes-gta-6s-second.html), [GameSpot](https://www.gamespot.com/articles/gta-6-trailer-2-was-only-30fps-and-it-may-be-too-much-for-switch-2/1100-6531393/)); Schneider & Vos, [The Real-time Volumetric Cloudscapes of Horizon Zero Dawn](https://www.advances.realtimerendering.com/s2015/The%20Real-time%20Volumetric%20Cloudscapes%20of%20Horizon%20-%20Zero%20Dawn%20-%20ARTR.pdf) (SIGGRAPH 2015); Hillaire, [Physically Based Sky, Atmosphere and Cloud Rendering in Frostbite](https://media.contentapi.ea.com/content/dam/eacom/frostbite/files/s2016_pbs_frostbite_sky_clouds.pdf) (SIGGRAPH 2016); Mitchell, „Volumetric Light Scattering as a Post-Process” (GPU Gems 3, cap. 13).
* **Toate casele din împrejurimi, cu anexele, curțile și gardurile lor (V112)** (`geo/ml_footprints.py`, `assets/geo/ml_buildings.json`, `src/geo/amprente.js`, `src/geo/anexe.js`, `src/geo/data.js`, `src/geo/index.js`, `src/geo/gara.js`):
  * **Problema:** OSM nu are o mare parte din case. Pe Strada Zarzărului are 11, iar poza ta cu drona (163818) arată peste 30, cu magaziile, bucătăriile de vară și garajele lor.
  * **Sursa:** Microsoft Global ML Building Footprints (ODbL): amprente de clădiri trasate de o rețea neuronală pe imaginile aeriene Bing. O singură placă (quadkey 120320322) acoperă toată harta (±8 km).
  * **Cum (`geo/ml_footprints.py`):**
    * amprentele sunt proiectate exact ca ale hărții;
    * între cele două imagini aeriene e un decalaj de ~2,6 m, măsurat pe 15 030 de clădiri pe care le au amândouă. Variază pe hartă (2,70/−0,84 m lângă strada ta, 2,58/−0,70 m pe toată harta), așa că se ia mediana pe fiecare kilometru;
    * rămân doar cele pe care OSM nu le are (sub un sfert suprapus). O suprapunere mai mică, de exemplu o anexă lipită de o casă din OSM, se taie, cu 0,3 m spațiu;
    * nu rămân cele de pe șine și peroane (un șir de vagoane-cisternă arată ca un acoperiș lung), de pe mijlocul drumurilor (camioane, autobuze), din apă și cele sub 12 m²;
    * rezultă 20 961 de clădiri: 12 818 case, 8 116 magazii și garaje (sub 30 m²), 27 de hale (peste 700 m²);
    * setul nu are înălțimi, deci tipul vine din suprafață (estimat, nu măsurat): o treime din casele de 75–140 m² primesc etaj, iar peste 140 m², 55 %.
  * **În joc (`src/geo/amprente.js`):**
    * se pun după ce drumurile sunt planificate, deci niciun drum nu se mută din cauza lor;
    * rămân doar cele care stau la cel puțin 0,3 m de drumurile planificate și în afara locurilor refăcute din poze (piața gării, curțile, podurile), a loturilor străzii tale, a apei și a clădirilor existente;
    * înălțimea solului se citește din teren, după ce locurile și-au nivelat terenul. Copacii hărții din interiorul lor și pădurea de sub ele (4 m în jur) se scot;
    * intră în joc 20 107 (727 cădeau pe drumuri, 95 peste clădiri, 23 în locuri refăcute, 9 în loturile tale);
    * sunt construite ca și casele din OSM: pereți cu ferestre, acoperiș în patru sau în două ape, coș la cam jumătate din ele, iar în raza de detaliu a calității alese, streșini, jgheaburi și burlane.
  * **Anexele:** unde în spatele casei stă deja o anexă reală, nu se mai generează una. Restul curților își păstrează magaziile generate (V64).
  * **Curțile, pe toată harta:**
    * pomii, tufele, nucii și brazii din curți erau, în V111, doar pe 600 m în jurul gării. Acum sunt la fiecare casă: 4–6 pe ±3 km, 2–3 mai departe, în total 81 819 de plante;
    * gardurile țin tot frontul lotului, de-a lungul străzii, până la jumătatea distanței până la casa vecină, nu doar fața casei: 31 610 de garduri;
    * în locul golului de 3,2 m lăsat pentru poartă e acum o poartă, din tablă vopsită, fier forjat sau scânduri, după gard: 13 651 de porți;
    * gardul și spatele curții se iau după cea mai apropiată stradă, nu după o potecă sau după calea ferată.
  * **Strada laterală din piața gării** (V111): o casă reală din amprente stătea exact unde o prelungisem. Acum strada se oprește înaintea ei, iar parcarea de jos e tăiată după colțul casei.
  * **Încărcarea:** locurile refăcute (găurile din pădure și din garduri) și magaziile sunt căutate acum pe o grilă, nu una câte una. Cu 46 % mai multe clădiri și 40 % mai mulți copaci, harta se încarcă la fel de repede: 53,5 s față de 52,7 s în V111, în browserul de test fără placă video (casele noi iau 1,1 s, curțile de pe toată harta 3,6 s).
  * **Cât costă la desenare** (Scăzută, 1288 × 724, aceleași 6 vederi, înainte → după): desenări +3–14 %, triunghiuri +2–15 %. Pe strada ta, 1643 → 1693 de desenări și 4,24 → 4,31 milioane de triunghiuri. Pe Zarzărului, la nivelul ochilor, 1698 → 1760 și 3,92 → 4,13 milioane. Cel mai mult crește în cartierul cel mai des, văzut de sus: 872 → 993 și 3,21 → 3,69 milioane.
  * **Testat:**
    * lint;
    * randări înainte și după din aceleași unghiuri cu drona: Strada Zarzărului, piața gării, două cartiere;
    * vederi de la nivelul ochilor pe Zarzărului și într-un cartier;
    * desenări și triunghiuri pe cadru față de V111;
    * fără shader căzut și fără eroare WebGL;
    * `tools/cars-test.mjs`.
* **Toate pozele, încă o dată: piața gării după poza ta cu drona de deasupra ei, acoperișul gării, curțile și gardurile (V111)** (`src/geo/gara.js`, `src/geo/buildings.js`, `src/textures.js`, `src/geo/anexe.js`, `src/geo/data.js`, `src/geo/trees.js`, `src/geo/urcus.js`):
  * **Cum:**
    * am reluat cele 20 de poze din `reference/` (strada ta, casele, câinii, crucea; refăcute clădire cu clădire în V81) și cele 4 noi cu drona (27 sep 2026);
    * am randat jocul din aceleași unghiuri cu drona;
    * cel mai departe de poze ieșeau piața gării (iarbă unde e asfalt, altă insulă, fără parcare) și curțile (peluze goale unde în poze sunt pomi, tufe și grădini).
  * **Planul pieței, citit din poza de deasupra ei (16:46, camera la ~100 m):**
    * poza e așezată pe acoperișul gării: streașina pe amprenta din OSM (~19 px/m acolo, ~17,4 px/m la sol);
    * planul e citit în coordonatele jocului: la mijloc (insula, stația de taxi, parcarea) ține cam 1 m;
    * spre margini, înclinarea camerei mută cu câțiva metri, așa că acolo decid casele din hartă: strada laterală le ocolește.
  * **Ce e nou în piață:**
    * **asfaltul:** între gară și insulă era iarbă. Acum e asfalt până la parcare, cu trotuarul gării din pavele (bordură de 15 cm) și chioșcul albastru pe el. Liniile Străzii Gării nu mai trec prin piață, pentru că în poză nu sunt;
    * **stația de taxi:** cinci locuri de-a lungul trotuarului (al patrulea hașurat cu X) și două lungi lângă insulă, cu linii albe și „TAXI” scris în fiecare;
    * **insula:** e mai îngustă (10–13 m) și rotită cu ~10° față de gară, ca în poză. Are cei doi brazi argintii la capete și patru copaci rotunzi pe margini. În mijloc e cercul alb de beton (Ø 5 m). Stâlpul de lângă taxiuri își întinde brațul peste locuri, iar al doilea stă în vârful insulei, unde rămân indicatoarele din poza 49;
    * **parcarea dinspre nord-est:** 12 mașini cu botul spre fâșia verde, la ~2,45 m una de alta. Între a zecea și a unsprezecea e golul cu stâlpul de beton. Pe fâșie stau doi brazi tineri. Mai sunt parcarea mică din capătul de nord (4 mașini) și cea din sud, cu containerul;
    * **strada laterală** din spatele fâșiei (nu e în OSM): 4,6 m de asfalt, linii de margine întrerupte, rigolă de beton cu grătar și gardul verde din plasă al grădinilor;
    * **mașinile:** 34 parcate în jur, cu culorile din poză;
    * **lângă aripa de sud-est:** copertina verde din policarbonat și magazia ruginită.
  * **Acoperișul gării:**
    * era țiglă roșie aprinsă. În poză e tablă fălțuită cu vopseaua roșu-maronie decolorată în roz prăfuit (somon în soare), ruginită pe pete, de-a lungul falțurilor și la îmbinări;
    * are acum o textură nouă cu vopsea mată și nemetalică. Panta din umbră nu mai iese aproape neagră;
    * cele 12 coșuri de cărămidă, cu căciulă, stau unde le arată poza, fiecare la ~1 m peste acoperiș în locul lui.
  * **Bordurile:** bordura insulei vechi se vedea doar dinspre interior (fața era întoarsă). Bordurile noi privesc în afară.
  * **Curțile:**
    * în pozele cu drona, fiecare curte are 2–3 pomi fructiferi, uneori un nuc sau un brad tânăr, tufe și gard viu;
    * harta (din pixeli de satelit de 10 m) dădea cel mult un copac pe curte;
    * acum, pe 600 m în jurul gării, sunt 1252 de plante noi (4–6 pe curte), în spatele și pe lângă case. Stau la distanță de case, magazii, drumuri, șine și de copacii existenți;
    * **gardurile de la stradă:** în poze fiecare casă are unul (tablă vopsită, scânduri vechi, șipci, fier forjat pe soclu, plasă, rar zid tencuit), iar harta nu le avea. Acum sunt 376, cu poarta de 3,2 m lăsată în dreptul casei. Stau la 0,6–1,2 m de marginea drumului cel mai apropiat, pe fața casei și puțin peste ea, fără să treacă peste alt gard, peste o casă sau peste un drum;
    * **Strada Zarzărului** (poza 163818, de-a lungul ei spre gară) e asfaltată, cu petice, nu cu pietriș cum o are harta;
    * loturile străzii tale (refăcute din poze) și locurile refăcute din poze rămân cum erau.
  * **Copacii ceruți de un loc:**
    * pe calitățile Scăzută și Medie, copacii se răresc la 35 % și 65 %, iar cei de pe marginea drumului se scot. Fac excepție copacii marcați ca necesari locului;
    * marca se pierdea la prima reconstrucție a listei de copaci de către alt loc. Așa pățeau copacii de pe ulița din clipul IMG_0725, de la prima cotitură, și ar fi pățit și brazii de pe insulă;
    * acum marca ține după poziția copacului și nu se mai pierde.
  * **Testat:**
    * lint;
    * randări din aceleași unghiuri cu drona, înainte și după: de sus, larg spre gară, pe Strada Zarzărului, peste curți;
    * vederi de la nivelul ochilor în piață;
    * fără shader căzut și fără eroare WebGL;
    * `tools/cars-test.mjs`.
* **Zăpada pe Dealul Crucii și terenul cu GoPro (V110)** (`src/rain.js`, `src/geo/terrain.js`):
  * **Problema:** pe Dealul Crucii, pe zăpadă, pătratul din jurul tău rămânea. Pajiștea de lângă tine n-avea stratul de zăpadă, doar albul de suprafață, iar marginea stratului fin se vedea ca o linie dreaptă.
  * **Cauza, măsurată înainte de orice modificare:**
    * Terenul e făcut din bucăți de 600 m. Fiecare are mai multe niveluri de detaliu (celule de 5, 10, 25 și 50 m), alese după distanța de la cameră.
    * Hărțile zăpezii se desenează de la 600 m deasupra ta, așa că three.js alegea pentru ele terenul grosier: celule de 10 m pe Înaltă și de 25 m pe Scăzută. Tu vedeai terenul fin, de 5–10 m.
    * Pe stradă, terenul e plat și diferența nu se vede. Pe deal, solul pe care se așază zăpada ieșea sub solul desenat: median 1,6 m, până la 3 m.
    * La 190 din 239 de puncte din jurul tău era mai jos decât grosimea zăpezii (25 cm), deci stratul era îngropat în deal.
  * **Corectura:** hărțile zăpezii și ale ploii folosesc acum aceleași niveluri de detaliu ca vederea ta. În același loc, medianul a scăzut de la −1,6 m la −5 cm. Linia a dispărut, iar stratul acoperă din nou pajiștea.
  * **Tot de aici, în modul GoPro:** obiectivul desenează imaginea mai largă cu un zoom sub 1 (0,065 la GoPro). Three.js lua zoom-ul drept obiectiv grand-angular și alegea terenul cel mai grosier: pe deal, toate cele 16 bucăți din jur ajungeau la nivelul 3 (celule de 50 m), inclusiv cea de sub tine. Acum nivelul depinde doar de distanță, iar sub tine e nivelul fin (5 m).
  * **Testat:**
    * pe deal, aceeași vedere înainte (cu linie) și după (fără);
    * vederea de sus, cu straturile colorate;
    * nivelul terenului cu GoPro: 3 înainte, 0 după;
    * fără shader căzut și fără eroare WebGL;
    * `tools/cars-test.mjs`;
    * GoPro la Înaltă: scara, bufferele, redimensionarea, oprirea.
* **Zăpada: fără pătratul din jurul tău (V109)** (`src/rain.js`):
  * **Problema:** pe zăpadă (ninsoare, viscol, zăpadă cu senin), când mergeai, pe zăpadă apărea o linie întunecată în pătrat în jurul tău. Apărea și dispărea la câțiva pași.
  * **Cauza, verificată înainte de orice modificare:**
    * Zăpada așezată are două straturi:
      * unul fin lângă tine: un pătrat de 12,8 m, cu un vârf la 3,3 cm, pentru urme;
      * unul mare: ±48 m, cu un vârf la 0,4 m. Sub stratul fin, cel mare coboară din drum.
    * Stratul mare stă pe harta zăpezii, care se mută în pași de 3 m. Dar 3 m nu se împarte exact la 0,4 m (sunt 7,5 celule). La fiecare al doilea pas, rețeaua stratului mare ajungea decalată cu 0,2 m față de grila lumii, pe care stă marginea stratului fin.
    * Atunci, chiar lângă marginea stratului fin, stratul mare cobora pe o fâșie de ~20 cm. Se deschidea un șanț în care se vedea solul, de jur împrejurul pătratului de 12,8 m din jurul tău.
    * **Dovada:** aceeași margine, de la înălțimea ochilor. Cu rețeaua decalată apare linia întunecată, cu rețeaua aliniată nu apare nimic. Cu fiecare strat colorat separat, linia cade exact pe granița dintre ele.
  * **Corectura:** stratul mare își așază mereu rețeaua pe grila de 0,4 m a lumii, oriunde ar fi harta. Asta spunea deja și comentariul lui („pe grila lumii, ca să nu plutească”). E un singur rând în shader.
  * **Exclus pe drum, cu capturi:**
    * căderea fulgilor se estompează în cerc, nu în pătrat;
    * umbrele pe cascade, urmele de pași și ochelarii nu fac pătratul;
    * benzile drepte de pe asfalt sunt modelul zloatei de pe tot drumul.
  * **Testat:**
    * aceeași margine, cu rețeaua decalată: înainte cu linie, după fără;
    * cazul aliniat, la Înaltă și Scăzută;
    * fără shader căzut și fără eroare WebGL;
    * `tools/cars-test.mjs`.
* **GoPro la rezoluție maximă (V108)** (`src/post.js`, `src/main.js`, `src/perf.js`, `src/cinepass.js`):
  * **Ce s-a schimbat:** mijlocul imaginii GoPro e acum 1:1 cu ecranul, fără niciun pixel mărit.
    * Fisheye-ul se face dintr-o imagine plată desenată mai mare decât ecranul. În V105–V107 era de 1,1–1,6 ori mai mare, deci mijlocul ajungea mărit de ~1,6–2,4 ori.
    * Acum se desenează cât cere 1:1: de ~2,6 ori pe fiecare latură. La 1920×1080 asta înseamnă intern 4994×2809.
    * Se aplică pe orice calitate și pe pixelii nativi ai ecranului: raportul de pixeli e al dispozitivului, nu al calității. Pe un ecran 2× cu calitatea Înaltă trece de la 1,25 la 2.
  * **Plafonul:** cel mai mare cadru al unei GoPro, 5.3K = 5312×2988 px (15,9 MP), plus limitele plăcii video.
    * Pe 1080p și 1200p plafonul nu se atinge.
    * Pe 1440p imaginea internă e exact 5312×2988, iar mijlocul e mărit doar de 1,25×. Pe 4K e tot 5.3K, cu mijlocul mărit de 1,88×.
  * **Marginile, fără sclipiri:** la 1:1, acolo unde fisheye-ul comprimă lumea, un pixel de pe ecran acoperă până la ~7 texeli.
    * Pixelul îi adună acum pe toți, ca pixelul unui senzor: până la 8 eșantioane pe lungimea amprentei lui (raza) și două rânduri pe lățime unde e lată. Roșul și albastrul vin fiecare din locul lor (aberația laterală).
    * Înainte erau 4 eșantioane fixe, care lăsau detaliul comprimat să sclipească la rotirea capului.
    * Mijlocul păstrează Catmull-Rom și accentuarea GoPro. Accentuarea scade de la −0,20 la −0,12, pentru că nu mai are de compensat mărirea. Trecerea dintre cele două e lină.
  * **Măsurat:** pe un banc de test cu un tipar procedural cu detalii fine, comparat cu pixelul ideal al camerei (media a 36 de puncte pe aria fiecărui pixel), la 800×500. Eroarea RMS (×1000) față de ideal:

    | zona | V107 | V108 |
    |---|---|---|
    | centru (r < 0,35) | 13,05 | 5,22 |
    | mijloc (0,35–0,7) | 12,97 | 3,67 |
    | spre margine (0,7–0,9) | 2,70 | 0,87 |

    * În V107, la jumătatea razei, eroarea sărea brusc de la 11,1 la 4,4 între două inele vecine. Era un inel vizibil unde se schimba filtrul. În V108 eroarea scade lin.
    * Fără accentuare, filtrul nou bate filtrul vechi și la aceeași rezoluție (centru 2,17 față de 3,15).
    * În joc, decupajele din același cadru arată ce cifrele spun: în V107 pixeli măriți și „purici” de accentuare, în V108 acele de brad, stâlpii și frunzișul fin.
  * **Corectat pe drum:** dimensiunile bufferelor ieșeau fracționare (2080,84×1300,53) și erau tăiate la 2080×1300, iar grila de texeli a obiectivului se decala cu până la un texel. Compozitorul primește acum dimensiuni întregi, în pixeli de dispozitiv.
  * **Memorie:** la 5.3K, bufferele cer în jur de 1,5 GB pe placa video (estimare).
    * Adâncimea liniară a motion blur-ului ocupa 16 octeți pe pixel. Acum ocupă 4: un singur canal, cum o ține și TAA, pentru că se citește doar `.r`.
    * Dacă placa cedează (contextul WebGL pierdut cu GoPro pornită), jocul repornește și, pentru tabul curent, coboară pe treptele GoPro: 4K UHD (3840×2160), apoi 2.7K (2704×1520). Mesajul spune la ce rezoluție a rămas.
    * La 2.7K nu mai repornește, deci nu poate intra în buclă.
  * **Redimensionare și meniu:** la schimbarea mărimii ferestrei, scara se recalculează. Obiectivul din meniu (FOV extins) așteaptă cât e pornită GoPro și revine după.
  * **Panoul FPS (G)** arată și rezoluția internă, de exemplu „1920×1080 px · intern 4994×2809”.
  * **Costul, spus cinstit:** sunt de ~3 ori mai mulți pixeli decât în V107 și de ~7 ori mai mulți decât fără GoPro. Pe o placă video slabă, FPS-ul scade pe măsură. Calitatea Medie sau Scăzută păstrează rezoluția și scade costul fiecărui pixel.
  * **Testat:**
    * banc de fidelitate (tabelul de mai sus) și decupaje înainte/după din același cadru;
    * în joc, la Înaltă și Scăzută: scara, raportul de pixeli și bufferele; redimensionarea la 2:1 și înapoi; oprirea, cu și fără obiectivul din meniu;
    * ecran 2× (1,25 → 2 → 1,25);
    * plafoanele 5.3K / 4K / 2.7K;
    * pierderea contextului de trei ori la rând: 4K, apoi 2.7K, apoi fără repornire;
    * fără shader căzut și fără eroare WebGL; `tools/cars-test.mjs`.
  * **Surse:**
    * 5.3K 16:9 = 5312×2988: [CineD, GoPro HERO11 Black](https://www.cined.com/camera-database/?camera=Hero11-Black);
    * HERO10 Black filmează 5.3K la 60 fps: [Digital Production](https://digitalproduction.com/2021/09/20/hero10-black-hardware/);
    * 4K 16:9 = 3840×2160 și 2.7K 16:9 = 2704×1520: [tabelul modurilor HERO8 Black](https://havecamerawilltravel.com/action/gopro-hero8-black-video-modes/), [manualul GoPro HERO5 Black](https://www.manualsdir.com/manuals/814934/gopro-hero-5-black.html?page=22).
* **GoPro: fără negru, marginea lentilei transparentă (V107)** (`src/post.js`, `src/main.js`):
  * **Ce s-a schimbat:** nu mai e nimic întunecat: fără colțuri negre, fără linie pe margini, fără vignetare. Spre marginile cadrului și în colțuri imaginea se înmoaie treptat, culorile se despart puțin (dispersia sticlei) și peste ea stă un luciu fin, ca marginea unei lentile prin care vezi.
  * **Colțurile:** pe 16:9, colțurile cadrului sunt la ~79° de axă, dincolo de ce poate desena imaginea plată (~74°). Acolo marginea ei e întinsă, iar efectul transparent o înmoaie, cum arată și marginea unui fisheye real, foarte comprimată.
  * **Testat:** lint; aceeași scenă cu ochii și cu GoPro, ziua și noaptea, la Înaltă și Scăzută, fără shader căzut și fără eroare WebGL; `tools/cars-test.mjs`.
* **GoPro: marginea întunecată, fină (V106)** (`src/post.js`):
  * **Ce s-a schimbat:** banda întunecată din V105 era prea lată. Acum doar colțurile cadrului, unde se termină cercul imaginii obiectivului, sunt mici și întunecate (transparente acolo unde încep), iar pe restul marginii e o linie fină, semitransparentă, puțin mai lată pe partea căștii.
  * **De ce 140° în loc de 150°:** la 150°, colțurile cadrului cad la ~85° de axă, unde o imagine plată nu mai poate da nimic, așa că banda trebuia să acopere o zonă mare. La 140° pe orizontală (81° pe verticală, cu aceeași curbă: θ = 1,2817·r − 0,06·r³), imaginea plată acoperă până la ~74° de axă, deci tot cadrul în afară de colțuri: ~9% din lățime și ~16% din înălțime, pe 16:9. Tot e mult mai larg decât Wide-ul de 118°.
  * **Testat:** lint; aceeași scenă cu ochii și cu GoPro, ziua și noaptea, la Înaltă și Scăzută, fără shader căzut și fără eroare WebGL; `tools/cars-test.mjs`.
* **GoPro mult mai larg, cu banda întunecată pe margini (V105, tasta M)** (`src/post.js`, `src/main.js`):
  * **Fără suprapunere:** dispar LIVE, timpul, „1080p · 60 · W” și bateria. Rămâne doar imaginea camerei.
  * **Mult mai larg:** 150° pe orizontală (față de 118° la Wide-ul din V104), 87° pe verticală și ~166° pe diagonală, cu aceeași formă a curbei fisheye (θ = 1,369·r − 0,06·r³). E spre cel mai larg mod GoPro: Max HyperView, cu Max Lens Mod 2.0, de 177°.
  * **Banda întunecată de pe margini:** acolo se termină cercul imaginii al obiectivului: întâi transparentă, apoi tot mai închisă spre margini, aproape neagră în colțuri, puțin mai lată pe partea căștii (stânga).
  * **De ce nu 177° întregi:** o singură imagine plată nu poate hrăni un fisheye până la ~90° de axă fără ca mijlocul să se încețoșeze (tangenta crește la infinit). Lumea e desenată plat până la ~73° de axă, adică 97% din semilățime; mai departe, sub banda întunecată, marginea imaginii e întinsă. Ca mijlocul să rămână cam la fel de clar ca la V104, imaginea e desenată de până la 1,5× mai mare pe Înaltă (1,6× pe Ultra, 1,25× pe Medie, 1,1× pe Scăzută), deci modul GoPro cere mai mult de la placa video.
  * **Testat:** lint; aceeași scenă cu ochii și cu GoPro, ziua și noaptea, la Înaltă/Medie/Scăzută, fără shader căzut și fără eroare WebGL; `tools/cars-test.mjs`.
  * **Surse:** [GoPro: Max Lens Mod 2.0 (Max HyperView, 177°)](https://gopro.com/en/ee/shop/mounts-accessories/max-lens-mod-2/ADWAL-002.html), [GoPro: HERO10 Black, câmpul vizual al obiectivelor](https://community.gopro.com/s/article/HERO10-Black-Digital-Lenses-FOV-Informations?language=en_US).
* **GoPro pe cască, montată lateral (V104, tasta M)** (`src/main.js`, `src/post.js`, `src/eye.js`, `src/audio.js`):
  * **Ce vezi:** imaginea unei camere GoPro prinse pe partea dreaptă a căștii, ca transmisă în direct. Obiectivul stă la 13 cm în dreapta mijlocului capului (jumătatea lățimii capului ~7,5 cm, carcasa, suportul, obiectivul decalat în corpul camerei), 4 cm deasupra ochilor și 5 cm în spatele lor: se rotește și se clatină odată cu capul, iar pistolul rămâne unde îl țin ochii, deci camera îl vede din lateral, mai spre stânga. În mașină arată din capul șoferului (în locul camerei din spate).
  * **Obiectivul:** „Wide”, fără HyperSmooth: 118° pe orizontală, 69° pe verticală, 133° pe diagonală, în 16:9 (tabelul GoPro pentru HERO10 Black). Proiecția fisheye: unghiul față de axă θ = 1,0893·r − 0,0595·r³ (r în semilățimi de cadru), potrivită pe toate trei cifrele (dă 118,0° / 69,0° / 132,9°). Lumea e desenată plat cât să-i acopere colțurile (~127° × 97°) și mai mare cât permite calitatea, apoi curbată pe ecran în pasul de lentilă din V99.
  * **Ce adaugă camera:** culoarea ei (saturație +16%, contrast +6%) și sharpening-ul ridicat, aberația cromatică laterală spre margini, lumina care scade spre colțuri, zgomotul senzorului (mic ziua, mare noaptea, când câștigul crește), expunerea automată (scurtă ziua; noaptea ~1/120 s, deci mișcarea camerei se întinde, iar ce merge cu tine, mașina sau arma, nu), marginea căștii neclară în stânga cadrului (la 5–6 cm de obiectiv).
  * **Ce dispare:** efectele ochiului: mijitul și lacrimile, coroana ciliară și haloul, vederea de noapte a bastonașelor (un senzor vede culori, cu zgomot). Picăturile și aburul de pe ochelari (V102) cad acum pe geamul camerei, după aceeași logică (ploaia din față, ceața când intri într-o mașină caldă), fără ramă.
  * **Sunetul:** microfonul camerei: basul mai subțire (~150 Hz), prezența ridicată și vântul care bate în orificiul lui, cât aer trece peste el.
  * **Transmisia:** LIVE cu timpul scurs, bateria (~80 de minute) și „1080p · 60 · W”, generic, fără sigla producătorului.
  * **Limite, spuse cinstit:** rolling shutter-ul și stabilizarea HyperSmooth nu sunt simulate (cifrele câmpului vizual sunt cele fără stabilizare); proiecția e potrivită pe cele trei unghiuri publicate, nu calibrată pe o cameră anume; poziția pe cască e cea tipică unui suport lateral, nu măsurată; sunetul microfonului e o aproximare.
  * **Testat:** lint; aceeași scenă cu ochii și cu GoPro, ziua și noaptea, la Înaltă/Medie/Scăzută, fără shader căzut și fără eroare WebGL (pornită și oprită, revine curat la vederea normală); GoPro în BMW, din capul șoferului; `tools/cars-test.mjs`.
  * **Surse:** [GoPro: HERO10 Black – Digital Lenses FOV Information](https://community.gopro.com/s/article/HERO10-Black-Digital-Lenses-FOV-Informations?language=en_US), [modelul generic de cameră fisheye (Kannala & Brandt)](https://users.aalto.fi/~kannalj1/publications/icpr2004.pdf).
* **Mașinile, ca originalele (V103)** (`src/carmodels.js`, `src/carparts.js`, `tools/car-viewer.html`, `tools/car-shots.mjs` noi; `src/cars.js`, `src/interior.js`, `src/main.js`):
  * **Ce s-a schimbat:** fiecare model are acum caroseria lui, nu o formă generică întinsă la dimensiuni: profilul lateral, planul (cât de lată e mașina pe toată lungimea), secțiunea (cât de drepte îi sunt flancurile, unde e umărul, cât se strânge sera), bombajul capotei și al capacului portbagajului, geamurile laterale reale decupate în seră (cu stâlpii negri sau cromați acolo unde îi are originalul), farurile, grila, stopurile, plăcuțele și tăieturile ușilor puse pe tablă ca decaluri care urmează curbura (cu relief și margine neagră), jante 3D după model, ecartamentele reale și pasaje de roată închise.
  * **Metoda:** cotele din fișele tehnice (lungime, lățime, înălțime, ampatament, ecartamente, anvelope); profilul, planul și vederile față/spate trasate la scară din planșe cu 3–4 vederi, calibrate pe ampatament (lungimea iese la ≤ 0,4% de cea oficială) și aduse la înălțimea oficială acolo unde planșa e desenată mai înaltă sau mai joasă (Logan +1,2%, Focus +1,8%, Corsa −1%, Sandero −3%); detaliile din poze Wikimedia Commons. Fiecare model e randat ortografic la scara planșei (`tools/car-shots.mjs`, `tools/car-viewer.html`) și suprapus peste ea: lateral, față, spate.
  * **Modelele:**

    | Model | L × l × H (mm), ampatament, ecartamente | Profilul, din |
    |---|---|---|
    | BMW Seria 3 E90 (înainte de 2008) | 4520 × 1817 × 1421, 2760, 1500 / 1513 | planșă cu 4 vederi |
    | Peugeot 508 (înainte de 2014) | 4792 × 1853 × 1456, 2817, 1581 / 1554 | poză perpendiculară, corectată de perspectivă; planul din planșa Peugeot |
    | VW Golf IV, 5 uși | 4149 × 1735 × 1439, 2511, 1513 / 1494 | desen vectorial (Commons) și planșa VW |
    | Mercedes A-Class W176 | 4292 × 1780 × 1433, 2699, 1553 / 1552 | planșă cu 4 vederi |
    | Dacia Sandero I | 4020 × 1746 × 1534, 2589, 1469 / 1456 | planșa Dacia |
    | BMW Seria 1 E87 (2007) | 4227 × 1751 × 1430, 2660, 1484 / 1497 | planșa BMW și o poză laterală |
    | Dacia Logan I (înainte de 2008) | 4247 × 1740 × 1534, 2630, 1480 / 1470 | planșa Dacia |
    | Opel Corsa C, 5 uși (2003) | 3839 × 1646 × 1440, 2491, 1429 / 1420 | planșă cu 3 vederi |
    | Ford Focus II, 5 uși (2008) | 4357 × 1840 × 1497, 2640, 1535 / 1531 | planșa Ford; ușile din poza break-ului (aceleași uși) |
    | Renault Kangoo II | 4213 × 1829 × ~1750 (fără bare), 2697, 1533 / 1521 | planșa Renault |
    | VW Transporter T5 (2009) | 4892 × 1904 × 1970, 3000, 1628 / 1628 | poza laterală a unui Multivan lung, adusă la ampatamentul scurt |
    | Ford Kuga II | 4524 × 1838 × 1701, 2690, 1563 / 1565 | fără planșă: pe cote, după poze |

  * **Detaliile care le fac recognoscibile:** E90: inelele din faruri, „rinichii” cromați, frântura Hofmeister, stopurile în L; 508: grila trapezoidală cu barele cromate, ramele cromate ale geamurilor; Golf IV: cele două reflectoare rotunde sub același geam, benzile negre de protecție; A-Class: grila mare cu cele două lame, linia geamurilor care urcă spre spate; Sandero și Logan: farurile mari, grila Logan-ului în V cromat, stopurile înalte care trec pe aripi; Seria 1: inelele, rinichii, stopurile pe aripi; Corsa C: parbrizul foarte înclinat, geamul fix din spatele ușii, bara cromată a facelift-ului, stopurile înalte pe stâlpii hayonului; Focus: farurile trase spre grila subțire cu bara cromată, priza mare trapezoidală, spoilerul, stopurile pe stâlpi; Kangoo: treapta liniei geamurilor după stâlpul B, geamul ușii glisante; T5: grila lată cu barele cromate, stâlpii negri, banda cromată; Kuga: linia geamurilor care se ridică în geamul mic din spate, pragurile negre.
  * **În joc:** Mercedesul argintiu e acum A-Class W176 (după poza 23), iar BMW-ul Seria 1, Golf-ul IV, Focus-ul și Kuga au caroseriile lor (înainte erau „hatch” și „SUV” generice). Numele rămân aceleași, deci autotunerul le recunoaște ca înainte.
  * **Limite, spuse cinstit:** pentru Kuga II nu am găsit nicio planșă la scară: profilul e pus pe cotele oficiale și format după poze (cu ±3 cm); la T5 poza e a unui ampatament lung, iar partea din spate e mutată cu 400 mm, acolo unde le adaugă VW; la Focus geamurile din spate vin din poza unui break, care are aceleași uși, cu perspectiva corectată; fața Focus-ului facelift e după poze, nu după o planșă; grilele, farurile și stopurile sunt decaluri cu relief mic, nu piese 3D complete; siglele sunt forme generice (inel, scut), nu mărcile; SUV-ul argintiu nenumit rămâne deocamdată cel generic (Tiguan III nu e făcut: nu există o vedere laterală la scară); la Mercedes autotunerul are încă datele motorului W169.
  * **Testat:** lint; `tools/cars-test.mjs` (toate mașinile, ambele camere, 0 erori de pagină); Înaltă/Medie/Scăzută fără shader căzut și fără eroare WebGL; fiecare model suprapus pe planșa lui (lateral, față, spate).
  * **Surse:** planșe: [E90](https://www.the-blueprints.com/blueprints/cars/bmwcars/16550/view/bmw_3-series_sedan_e90_2005/), [E87](https://www.the-blueprints.com/blueprints/cars/bmwcars/21245/view/bmw_1-series_5-door_e87_2007/), [Peugeot 508](https://www.the-blueprints.com/blueprints/cars/peugeot/42901/view/peugeot_508_2010/), [Golf IV](https://www.the-blueprints.com/blueprints/cars/vw/1167/view/volkswagen_golf_mk_4_35-door/), [A-Class W176](https://www.the-blueprints.com/blueprints/cars/mercedes/58300/view/mercedes-benz_a-class_2013/), [Sandero](https://www.the-blueprints.com/blueprints/cars/dacia/30236/view/dacia_sandero_2008/), [Logan](https://www.the-blueprints.com/blueprints/cars/dacia/5006/view/dacia_logan_2005/), [Corsa C 5 uși](https://www.the-blueprints.com/blueprints/cars/opel/3499/view/opel_corsa_5-door_2005/), [Focus II](https://www.the-blueprints.com/blueprints/cars/ford/5679/view/ford_focus_2005/), [Kangoo II](https://www.the-blueprints.com/blueprints/cars/renault/33793/view/renault_kangoo_2009/); poze: [Corsa C 5 uși](https://commons.wikimedia.org/wiki/File:Opel_Corsa_C_5-door.png), [Corsa C față](https://commons.wikimedia.org/wiki/File:Opel_Corsa_1.2_16V_ECOTEC_%28C%29_%E2%80%93_Frontansicht%2C_1._April_2011%2C_Mettmann.jpg), [Focus break, lateral](https://commons.wikimedia.org/wiki/File:Ford_Focus_X_Road_%28side%29.JPG), [Focus facelift, spate](https://commons.wikimedia.org/wiki/File:Ford_Focus_2.0_Titanium_%28II%2C_Facelift%29_%E2%80%93_Heckansicht%2C_18._Mai_2012%2C_Mettmann.jpg), [Focus facelift, 5 uși](https://commons.wikimedia.org/wiki/File:2009_Ford_Focus_%28LV%29_TDCi_5-door_hatchback_%282015-07-10%29_01.jpg), [Escape 2013, lateral](https://commons.wikimedia.org/wiki/File:Side_of_2013_Ford_Escape_%286615495831%29.jpg), [T5 Multivan, lateral](https://commons.wikimedia.org/wiki/File:VW_Multivan_Highline_%28T5%2C_Facelift%29_%E2%80%93_Seitenansicht%2C_11._September_2011%2C_Velbert.jpg); cote: [Logan 1.6](https://auto-data.net/en/dacia-logan-i-1.6-8v-87hp-15893), [Corsa C](https://www.auto-data.net/en/compare&carId1=2103&carId2=&carId3=), [Focus II](https://www.carexpert.com.au/ford/focus/2008/exterior-and-dimensions), [Kangoo II](https://auto-data.net/en/renault-kangoo-ii-1.6-8v-87hp-33903), [T5](https://www.parkers.co.uk/vans-pickups/volkswagen/transporter/2010-dimensions/), [Kuga II](https://cars-data.com/en/ford/kuga/2013/2-0-tdci-140hp-2wd-titanium--72090/specs).
* **Ochelari tactici, fără clipit (V102)** (`src/eye.js`, `src/main.js`, `index.html`):
  * **Clipitul a dispărut**, și cel reflex de la fulgul din ochi. Fără ochelari, în viscol, cu fața în vânt, rămân doar mijitul și lăcrimarea ușoară (meniul: „Fără ochelari, în viscol”).
  * **Ochelari tactici (tasta Y îi pune și îi scoate; în meniu: „Ochelari tactici”, implicit puși):** balistici, din policarbonat (n = 1,586, Abbe 30), cu lentile transparente (~89% din lumină trece; ochiul se adaptează, deci imaginea nu pare mai întunecată). Puși la loc, sunt șterși.
  * **De ce se văd neclar:** tot ce e pe lentilă stă la ~1,8 cm de ochi (ochelarii obișnuiți stau la 12–14 mm de cornee, cei înfășurați ceva mai departe), mult mai aproape decât poate focaliza ochiul. O picătură de rază r ia din conul de raze al pupilei o parte (r/R)², pe un disc moale de rază unghiulară R = √(r² + p²) / 1,8 cm (p raza pupilei). Ziua, cu pupila mică, e o pată neclară; noaptea, cu pupila mare, e un văl larg, abia vizibil.
  * **Ninsoarea și ploaia pe lentile:** fulgii se așază (mai mulți cu fața în vânt și când mergi spre ei), se topesc în picături în câteva secunde (lentila e încălzită de față) și se usucă în ~jumătate de minut. Ploaia lasă direct picături. Cel mult 24 deodată.
  * **Noaptea, printr-o picătură:** lumina felinarului pe care o prinde picătura se împrăștie larg (o picătură e o lentilă foarte puternică): un halou moale în jurul luminii. O urmă de deget de pe lentilă se aprinde în jurul luminilor puternice.
  * **Aburirea:** aer cald și umed pe o lentilă mai rece decât punctul lui de rouă. Iarna, când urci într-o mașină caldă, se aburesc toți și se curăță în ~10 s. Când stai pe loc în frig, respirația aburește puțin marginea de jos.
  * **Rama:** partea de sus (la ~36–45° deasupra privirii) și brațele (după ~78° în lateral), foarte neclare, se văd doar la un unghi de vedere larg. O ramă de 3 mm ia toată pupila mică de zi și cam jumătate din cea de noapte.
  * **Reparat:** neclaritatea lacrimilor (V101) amesteca imaginea cu lumina de peste alb în loc de imaginea însăși (o întuneca); acum folosește cadrul neclarificat.
  * **Limite, spuse cinstit:** picăturile sunt discuri neclare, fără refracția exactă prin fiecare; unghiul în care o picătură împrăștie lumina (~10–20°) e estimat; rama e o bandă, nu un model 3D al ochelarilor; lentila nu reflectă ce e în spatele tău.
  * **Surse:** [lentila transparentă 89% (Wiley X Saber Advanced)](https://narescue.com/wiley-x-saber-advanced-ballistic-clear-smoke-lens.html) și [Oakley SI](https://oakleysi.com/en-ca/product/W0OO9281PPE); [policarbonatul: n 1,586, Abbe 30 (Zeiss)](https://www.zeiss.com/content/dam/Vision/Vision/en_us/PDF/ECP/fact-sheets/Access%20Fact%20Sheets.pdf); [distanța lentilă–cornee, 12–14 mm](https://wikiwand.com/en/articles/Vertex_distance); [de ce se aburesc ochelarii în frig](https://quickanddirtytips.com/qdtarchive/why-do-glasses-get-foggy-in-cold-weather); [nu ne vedem clipitul (Volkmann et al. 1980)](https://doi.org/10.1126/science.7355270).
* **Ochiul liber în ninsoare și o lume luminată unitar (V101)** (`src/eye.js`, `src/lamps.js` noi; `src/rain.js`, `src/vision.js`, `src/post.js`, `src/main.js`, `src/mission.js`, `index.html`):
  * **Felinarele luminează în sfârșit lumea.** Până acum capul unui felinar strălucea, ninsoarea din jurul lui era luminată și asfaltul ud îl oglindea, dar nu lumina nimic: niciun cerc de lumină pe drum, pe zăpadă, pe garduri, pe case sau pe mașini. Acum cele mai apropiate 8 felinare (din 7.109 de pe hartă) luminează tot ce luminează și soarele, în aceeași buclă de lumină PBR: luciu pe drumul ud, sclipiri pe zăpada proaspătă, mâna și pistolul tău sub felinar. Lumina are forma unui corp de iluminat stradal: mai puternică la 60–70° de verticală (ca să lumineze și drumul dintre stâlpi), tăiată spre orizontală, scade cu pătratul distanței. Umbrele (casa, mașina, zidul, coroana cu frunze) vin din harta înălțimilor pe care ploaia o ține deja în jurul tău (±48 m, ~19 cm/texel): cinci puncte pe drumul spre felinar. Fulgii și picăturile de lângă felinar sunt luminate de *același* felinar (lumina lui, mult mai multă înainte, spre ochi, când felinarul e în spatele lor). Nivelurile sunt relative la lună (felinarul dă ~6× lumina lunii pline sub el; în realitate clasele EN 13201 P pun 5–15 lx pe o stradă de cartier, de 20–60 de ori luna: expunerea de noapte a jocului e pentru lună și lanternă, iar ochiul se adaptează, vezi mai jos).
  * **Pupila și focalizarea ochiului:** diametrul pupilei urmează lumina la care e adaptat ochiul (media logaritmică a luminanței spre centrul privirii, în cd/m²): d = 5 − 3·tanh(0,4·log₁₀ L) mm (formula lui Le Grand, folosită de Pokorny & Smith): ~7 mm noaptea, ~5 mm sub un felinar, ~2,3 mm ziua; se strânge în ~0,3 s, se deschide în ~1,5 s. Ochiul focalizează pe ce e sub cruce (din adâncime), în ~0,35 s; când nu are pe ce (întuneric, viscol alb) alunecă spre „focusul de repaus” (în medie 1,5 dioptrii, Leibowitz & Owens: miopia de noapte și de câmp gol).
  * **Fulgii nefocalizați, ca prin ochi:** un fulg mai aproape sau mai departe decât punctul focalizat e neclar cu un cerc de difuzie de diametru unghiular b = A·|1/z − 1/z₀| (A pupila, în metri, z în metri): discul fulgului întins peste el, cu aceeași lumină. Fulgii de lângă față au marginile moi (un fulg de 2 cm la 15 cm: 2,5° de neclaritate peste cei ~9° ai lui), iar noaptea, cu ochiul în repaus, ninsoarea din depărtare devine o pâclă moale. Fulgii trec acum până la 12 cm de ochi (înainte dispăreau sub 35 cm).
  * **Strălucirea (glare), după ecuația CIE:** mediile ochiului împrăștie puțin din lumina oricărui lucru luminos peste câmpul din jur. Ecuația generală CIE a strălucirii (CIE 146:2002) dă cât: Ψ(θ) = 10/θ³ + (5/θ² + 0,1·p/θ)·(1 + (A/62,5)⁴) + 0,0025·p (sr⁻¹, θ în grade, 0,1–100°; aici vârsta 25 de ani, ochi căprui p = 0,5). Folosită de două ori: (1) pe cadrul însuși, o piramidă de neclarități ponderată cu energia ecuației în fiecare bandă de unghiuri, cu energia păstrată (ce se împrăștie se ia de unde a venit) – doar din lumina de peste albul ecranului: restul îl împrăștie oricum ochiul celui care se uită la ecran; a înlocuit bloom-ul cu prag; (2) pentru felinare, lună și soare, calculată exact pe pixel din iluminarea lor la ochi și direcție, cât se văd (adâncimea din cadru: o casă, o creangă le ascund; discul lor pe cer: un nor, dealurile).
  * **Coroana ciliară și haloul lenticular:** în jurul unei lumini văzute în întuneric, acele fine care pornesc din ea (difracția pe particulele din cristalin), același model în jurul fiecărei lumini (e al ochiului, fix în privire), ușor neliniștit (pupila nu stă pe loc); și haloul colorat de ~3° (albastru înăuntru ~2,5°, roșu în afară ~3,5°, din fibrele de la marginea cristalinului care lucrează ca o rețea de difracție) – doar cu pupila mare, noaptea.
  * **Adaptarea ochiului noaptea:** cadrul se înmulțește cu (L_ref / L_a)^0,3, între 0,55 și 1,6: L_a e luminanța la care e adaptat ochiul *plus vălul strălucirii felinarelor peste centrul privirii* (ca pragul de creștere din iluminatul rutier: un felinar în câmpul vizual te face să vezi mai puțin întunericul din jur). Din întuneric spre o stradă cu felinare și zăpadă imaginea coboară cu până la ~1 treaptă (și strălucirea odată cu ea); spre o pădure întunecată se deschide puțin.
  * **În viscol (opțiunea „Ochiul în viscol” din meniu):** cu fața în vânt mijești: pleoapele vin de sus și de jos, neclare, cu genele (la 1 cm de ochi, doar umbre moi pe care vântul le mișcă), iar o lumină văzută prin fantă se întinde în dâre verticale (difracție pe marginile pleoapelor și pe gene). Din când în când un fulg îți intră în ochi (cu fața în viscol sau privind în sus în ninsoare): ochiul se închide reflex (~0,06 s, ~0,05 s închis, ~0,22 s deschidere; o clipire voluntară durează 0,57 s, Kwon et al. 2013), apoi lăcrimează: imaginea se încețoșează, se unduiește și strălucirile cresc 1–2 secunde. Vântul rece singur umezește puțin ochii. Clipirile obișnuite nu sunt desenate: creierul le suprimă, nu-ți vezi propriile clipiri (Volkmann, Riggs & Moore 1980).
  * **Coeziune:** zăpada întoarce noaptea ~0,8 din lumina lunii și a cerului, nu 0,2 ca iarba (albedo 80–90%, NSIDC): umbrele și dedesubturile nu mai sunt negre pe o noapte cu zăpadă; textul misiunii dispare dacă misiunea se termină (se oprește ninsoarea, vine ziua) înainte să fie scris tot.
  * **Testat:** pe Înaltă/Medie/Scăzută fără shader căzut și fără eroare WebGL sau de pagină; lint; cars-test. Măsurat în joc: noaptea pupila 6,5–6,8 mm și adaptarea la 0,02–0,04 cd/m²; ziua 2,2–2,7 mm (privind spre soare, 23.000 cd/m²: 2,2 mm). Capturi înainte/după: noaptea cu ninsoare, felinarul în cadru, viscolul cu mijit, fulgul în ochi și lacrimile, ziua (fără diferență vizibilă de claritate), soarele privit, noaptea senină, ploaia noaptea.
  * **Limite, spuse cinstit:** felinarele din joc sunt mai slabe decât cele reale (de ~7×), ca să încapă în expunerea de noapte, așa că lumina lor pare mai puțin colorată (sub ~0,1 cd/m² ochiul vede mai mult cu bastonașele, vision.js); umbrele lor vin dintr-o hartă de înălțimi (un pridvor sub streașină e mai întunecat decât ar fi); lumina felinarelor nu se reflectă de pe zăpadă pe dedesubturi (doar a lunii); strălucirea nu e calculată prin transformată Fourier ca la Ritschel et al. 2009, ci cu ecuația CIE plus un model procedural al acelor coroanei; n-am putut citi integral lucrările clasice (Simpson 1953, Spencer et al. 1995): raza haloului e din rezumate și comentarii.
  * **Surse:** [ecuația generală CIE a strălucirii, tipărită de Bará & Bao-Varela 2023](https://arxiv.org/abs/2212.09103) și [colecția CIE 2002 despre glare](https://cie.co.at/publications/cie-collection-glare-2002); [formulele pupilei (Le Grand / Pokorny & Smith, Moon & Spencer, de Groot & Gebhard), Psychtoolbox](https://github.com/Psychtoolbox-3/Psychtoolbox-3/blob/beta/Psychtoolbox/PsychColorimetricData/PupilDiameterFromLum.m) și [recenzia Watson & Yellott 2012](https://humansystems.arc.nasa.gov/publications/watson_formula_pupilsize.pdf); [focusul de repaus, 1,5 D în medie (Leibowitz & Owens)](https://nap.nationalacademies.org/read/916/chapter/4); [neclaritatea de defocalizare](https://en.wikipedia.org/wiki/Defocus_aberration); [Spencer, Shirley, Zimmerman & Greenberg 1995](https://en-cg-web.coecis.cornell.edu/pubs/1995/SSZG95.html); [coroana ciliară, van den Berg et al.](https://iovs.arvojournals.org/article.aspx?articleid=2182537); [coroana ciliară și haloul lenticular, JCRS](https://www.ovid.com/jnls/jcrs/fulltext/10.1016/s0886-3350(00)00851-8~ciliary-corona-and-lenticular-halo); [dârele când mijești: difracția pe gene și pleoape](https://en.wikipedia.org/wiki/Diffraction_spike); [cinematica clipirii, Kwon et al. 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC4043155/); [suprimarea vizuală la clipire, Volkmann et al. 1980](https://doi.org/10.1126/science.7355270); [lăcrimarea în vânt rece](https://www.allaboutvision.com/conditions/symptoms/why-do-eyes-water-in-cold-weather/); [clasele P din EN 13201-2 (Fotios & Robbins 2020)](https://eprints.whiterose.ac.uk/158459/10/1477153520911193.pdf); [albedoul zăpezii, NSIDC](https://nsidc.org/learn/parts-cryosphere/snow/why-snow-matters).
* **Avioane de luptă pe cer și nopțile cu zăpadă ca o misiune (V100)** (`src/jets.js`, `src/mission.js`, `src/audio.js`, `src/post.js`, `src/main.js`):
  * **Avioanele, ca în realitate:** Forțele Aeriene Române zboară F-16, de la Borcea-Fetești (Escadrila 53), Câmpia Turzii (48) și Mihail Kogălniceanu (571). Antrenamentele la joasă înălțime se anunță: 150–2.000 m deasupra solului, în toată țara, cu avertismentul că „pot genera zgomote puternice”. În joc, prima trecere vine după 1–3 minute, apoi câte una la fiecare 3–9 minute:
    * **trecere joasă** (pe vreme senină, ziua sau noaptea): o pereche, la 180–500 m peste cel mai înalt deal de pe traseu, cu ~830 km/h, pe o linie care trece la câteva sute de metri de tine; uneori cabrează pe postcombustie după ce te depășesc;
    * **tranzit la 9–11 km** (zile senine): două puncte care trag dâre de condensare (la −40…−55 °C apa din gazele de evacuare îngheață: criteriul Schmidt–Appleman), scurte toamna, lungi și lățite iarna. Rar, un zbor supersonic: bubuitura ajunge ca o dublă lovitură (unda N) de 1–2 psf (48–96 Pa, NASA), cu zăngănitul unui geam;
    * **deasupra norilor** (înnorat, ploaie, ninsoare): nu se văd, doar se aud, ca un vuiet care se rostogolește pe cer.
  * **Avionul:** o formă generică de F-16 (15 m lungime, 9,5 m anvergură, delta tăiat la 40°, o derivă, cabină-bulă, priză sub bot, griurile tipului), fără însemne. Noaptea are luminile de poziție, roșu pe aripa stângă, verde pe dreapta și alb în spate (14 CFR §25.1385), plus stroboscopul anticoliziune alb (~1 Hz: 40–100 de sclipiri pe minut, 14 CFR §25.1401). Postcombustia e o flacără galben-portocalie, cu diamante de șoc.
  * **Sunetul, cu fizica reală:**
    * îl auzi de unde ERA avionul când sunetul a plecat: |P − V·s − L| = c·s, rezolvat exact. Vuietul vine din urma lui și atinge maximul după ce a trecut;
    * frecvența e deplasată Doppler după viteza cu care se apropia pe acea linie;
    * e mai puternic în spate (zgomotul jetului are maximul la ~130° de bot: Plotkin, Lee & Downing, pe un F-16C);
    * 103 dB la 305 m la putere militară (AFRL, F-16 cu F100-PW-220, motorul avioanelor românești), +7 dB pe postcombustie;
    * scade cu 6 dB la fiecare dublare a distanței, iar aerul îi ia înaltele (ISO 9613-1: ~30 dB/km la 4 kHz);
    * în mixul jocului volumul urmează intensitatea percepută: se dublează la fiecare +10 dB (Stevens);
    * peste ~93 dB se simte: imaginea tremură (până la maximum pe la 112 dB), iar bubuitura supersonică dă o zguduitură scurtă.
  * **Măsurat pe o trecere simulată** (230 m/s, cel mai aproape la 653 m): în clipa trecerii auzi doar 79 dB, fiindcă sunetul acela a plecat din față, unde e mai slab. Maximul de 103 dB vine la +3,5 s, când avionul e deja la 1,1 km; ecranul tremură de la +2,3 s la +4,7 s. Testul unitar al ecuației: întârzierea de 1,218 s deasupra capului e exact soluția analitică (reziduu ~10⁻¹²); Doppler 3,13× la apropiere și 0,60× la depărtare; un avion supersonic e tăcut până te prinde conul Mach. Peste nori, la 2,2 km: 63 dB, la 17 s după trecere.
  * **Nopțile cu ninsoare sau viscol, ca o misiune:** atmosfera misiunilor de iarnă din shootere (în „Cliffhanger” din Call of Duty: Modern Warfare 2, furtuna te ascunde și te orbește pe măsură ce crește, chiciura se depune pe arme și pe lentila lunetei: Kotaku, 2009). Nu e copiat nimic dintr-un joc, doar starea:
    * **textul de început**, tastat literă cu literă, cu sunet de mașină de scris. Datele sunt reale din joc: originea hărții (45°08′03″ N, 25°42′40″ E, 405 m), data zăpezii (duminică, 1 februarie 2026), ora, vântul și vizibilitatea. De exemplu: „OPERAȚIUNEA „CRIVĂȚ” · Strada Gării, Poiana Câmpina · Duminică, 1 februarie 2026 · 23:30 · Vânt 15 m/s din NE · vizibilitate 330 m”. La ninsoare se numește „NOAPTE ALBĂ”;
    * **un aspect rece și dur**: culorile stinse, umbrele oțel-albastre, contrast mai mare, vinieta mai strânsă;
    * **chiciura**, care se depune în colțurile imaginii (ca pe o lentilă în vânt) și pe pistolul din mână (strat mat alb-albăstrui, mai gros pe fețele de sus, cu cristale fine). Crește în ~2 minute afară și de ~4 ori mai repede în viscol; se topește în mașină;
    * **respirația vizibilă**: sub ~7 °C apa din respirație condensează (punctul de rouă). Un abur la fiecare respirație, ~15 pe minut stând, mai des alergând, luminat de lună sau de lanternă (iarna, pe jos, ziua și noaptea);
    * **liniștea zăpezii proaspete**, care absoarbe sunetul (coeficient 0,5–0,9): murmurul orașului scade cu 60%, sub vânt apare o dronă joasă, iar avioanele trec deasupra norilor.
  * **Testat:**
    * trecerile joasă, înaltă (cu dâre), de noapte (luminile și postcombustia), peste nori și supersonică;
    * capturi pe zi și pe noapte; misiunea pornită și oprită pe aceeași vedere; chiciura pe armă măsurată la inspectare (+12% pe închizător);
    * Înaltă, Medie, Scăzută: niciun shader care să nu compileze, nicio eroare WebGL sau de pagină; lint, `tools/cars-test.mjs`.
  * **Reparat pe parcurs, înainte de commit:**
    * pornirea jocului (arma trimisă greșit la chiciură);
    * nivelul sonor calibrat la 103 dB, nu 107;
    * luminile de poziție, care erau inversate;
    * flacăra postcombustiei, care era invizibilă;
    * aburul respirației, care ieșea ca niște pătrate gri: acum e lumină adăugată pe quad-uri, fără limita de mărime a punctelor.
  * **Limite, spuse cinstit:**
    * programul real al zborurilor peste Poiana Câmpina nu e public, așa că frecvența e aleasă de joc;
    * sunetele sunt sintetizate, nu înregistrări;
    * avionul e o formă generică, fără însemne;
    * temperatura nu e afișată, pentru că jocul nu o modelează;
    * chiciura de pe armă se vede discret pe zăpadă însorită (arma reflecta deja cerul alb).
  * **Surse:** F-16 în România: [Romania Insider (escadrile și baze)](https://www.romania-insider.com/romania-f16-squadrons-march-2025), [Romania Insider (zboruri la joasă înălțime)](https://www.romania-insider.com/romania-f16-training-flights-march-2025); zgomotul F-16: [tabelul AFRL (Lmax la 1.000 ft)](https://zoek.officielebekendmakingen.nl/blg-437128.pdf), [Plotkin, Lee & Downing, directivitatea F-16C](https://www.ioa.org.uk/system/files/proceedings/kj_plotkin_ra_lee_jm_downing_an_empirical_model_for_the_in-flight_noise_directivity_of_an_f-16c.pdf); bubuitura: [NASA, Sonic Booms (FS-016)](https://www.nasa.gov/centers/dryden/pdf/120274main_FS-016-DFRC.pdf); luminile: [14 CFR §25.1385](https://www.ecfr.gov/current/title-14/section-25.1385), [14 CFR §25.1401](https://www.ecfr.gov/current/title-14/section-25.1401); „Cliffhanger”: [Kotaku (2009)](https://kotaku.com/modern-warfare-2-iterations-of-nuance-5283607); respirația vizibilă: [Wonderopolis](https://wonderopolis.org/wonder/why-do-you-see-your-breath-when-it-s-cold); zăpada care absoarbe sunetul: [Acentech](https://www.acentech.com/resources/the-quiet-snow/), [AccuWeather](https://www.accuweather.com/en/weather-news/why-does-it-become-so-quiet-after-a-fresh-snowfall/352439).
* **FOV îmbunătățit, ca „Enhanced FOV” din Call of Duty: Modern Warfare 4 (V99)** (`src/post.js`, `src/main.js`, `index.html`, `src/windshield.js`, `src/campfire.js`):
  * **Ce e în CoD:** o setare nouă, doar pe PC, în *Grafică › Vedere*, lângă sliderul de FOV. Folosește „efecte de lentilă fizic corecte” ca să mărească unghiul spre marginile monitorului fără să schimbe imaginea din centru. E un comutator, oprit implicit. Sliderul de FOV din MW4 e implicit 95, adică „Horizontal 95, Vertical 63”, cu maximum 135.
  * **Ce am făcut:**
    * *Unghi de vedere › Ca în Call of Duty (reglabil)*: un slider FOV de 60–135°, implicit 95°. E unghiul orizontal pe un ecran 16:9, ca valoarea din CoD: la 95° unghiul vertical e 63°, exact ca în MW4. Pe un ecran mai lat se vede mai mult în lături.
    * *FOV îmbunătățit › Pornit*: proiecția Pannini (Sharpless, Postle & German 2010; Unity HDRP o oferă ca efect). Verticalele rămân drepte și verticale, iar centrul e exact ca imaginea plată (aceeași mărime). Marginile sunt strânse, așa că pe același ecran încape mai mult, fără întinderea de la margini: la 110° o minge de lângă margine e desenată plat de 3× mai lată decât în centru.
    * Puterea lentilei (d, de la 0 = plat la 1 = Pannini clasic) se alege la fiecare cadru, cât de mare permite o supradimensionare a scenei de cel mult 1,4×. Scena e desenată mai larg (zoom 1/m), iar ultimul pass trimite fiecare pixel al ecranului la direcția lui din imaginea desenată.
  * **Cât se vede în plus** (ecran 16:9):

    | FOV (CoD) | 60° | 95° | 110° | 120° | 135° |
    |---|---|---|---|---|---|
    | la margini, cu lentila | 64° | 114° | 127° | 135° | 147° |

    La ochire (Glock, zoom) efectul scade singur: la 30° pe verticală aproape nu se mai vede. Pe vederea *Natural* (pe un monitor obișnuit ~44° orizontal) lentila adaugă doar ~2°: efectul e făcut pentru unghiuri largi, ca în CoD.
  * **Centrul rămâne clar:** cu lentila, scena e desenată mai mare decât ecranul (Înaltă 1,25×, Ultra 1,4×, Medie 1,1×, Scăzută 1×), apoi e reeșantionată cu Catmull-Rom și accentuată cât e mărit centrul. Detaliul măsurat în centru: 0,0398, față de 0,0403 fără lentilă (deviația Laplacianului).
  * **Măsurat:**
    * centrul are aceeași mărime și aceeași poziție (diferența pornit/oprit în centru e 0,056 RMSE, față de 0,130 la o deplasare de numai 4 px);
    * la margini se văd case, acoperișuri și copaci care fără lentilă erau tăiați (capturi la 95° și 135°);
    * la 135°, mașina parcată din dreapta nu mai e întinsă.
  * **Cost:** pixelii desenați cresc cu pătratul scării: ~1,56× pe Înaltă, ~1,96× pe Ultra, ~1,21× pe Medie. Asta înseamnă mai puține FPS acolo unde placa video e limitată de pixeli. Oprită, nu schimbă nimic.
  * **Testat:** Înaltă, Medie și Scăzută (niciun shader care să nu compileze, nicio eroare WebGL); FOV 30, 95 și 135°; fereastra redimensionată (scena urmează scara); camera din spatele mașinii; comutatorul din meniu (setarea se salvează); lint, `tools/cars-test.mjs`. Am reparat și un caz-limită: la 135° lentila maximă ar fi cerut peste 90° pe o parte, deci acolo puterea ei scade singură.
  * **Limite, spuse cinstit:**
    * Activision nu a publicat modelul lentilei din MW4; aici e proiecția Pannini, varianta documentată pentru exact acest scop;
    * arma (Glock) e desenată și ea prin lentilă: spre margine apare puțin strânsă;
    * n-am putut cronometra FPS-ul pe o placă video reală (testele rulează pe randare software).
  * **Surse:** Enhanced FOV: [Gfinity](https://www.gfinityesports.com/article/call-of-duty-mw4-what-is-enhanced-fov), [Dexerto](https://www.dexerto.com/wikis/modern-warfare-4/best-fov-settings/); sliderul MW4 (95 implicit, „Horizontal 95, Vertical 63”, maximum 135): [Allthings.how](https://allthings.how/?p=287575); proiecția: [Sharpless, Postle & German, „Pannini: A New Projection for Rendering Wide Angle Perspective Images” (Eurographics 2010)](https://diglib.eg.org/handle/10.2312/COMPAESTH.COMPAESTH10.009-016), [Unity HDRP, Panini Projection](https://docs.unity3d.com/Packages/com.unity.render-pipelines.high-definition@15.0/manual/Post-Processing-Panini-Projection.html), [Paul Bourke (parametrul d)](https://paulbourke.net/dome/fish2pannini).
* **Dealurile din zare fără dungi „de zebră”, imagine mai clară, umbrele norilor (V98)** (`src/post.js`, `src/lighting.js`, `src/main.js`, `src/geo/trees.js`):
  * **De unde veneau dungile:** din umbrirea ambientală (AO, tehnica GTAO). Ea calculează panta fiecărui pixel din bufferul de adâncime. Bufferul are 24 de biți și planul apropiat la 0,08 m, deci adâncimea e salvată în trepte de z² / (0,08 · 2²⁴): 3 cm la 200 m, 0,75 m la 1 km, 3 m la 2 km. Pe un deal aflat la 1–3 km, o treaptă e cam cât adâncimea pe care o acoperă un pixel. Panta calculată sare atunci între „plat” și „abrupt” la fiecare treaptă, iar AO-ul desena treptele: benzi întunecate de-a lungul curbelor de nivel.
  * **Reparația:** AO-ul se stinge treptat după raportul dintre treaptă și pixel. La 1080p și 60° asta înseamnă între ~100 și ~260 m. La zoom și la rezoluții mai mari se stinge mai aproape, pentru că acolo apar dungile mai devreme. Dincolo nu mai e calculat deloc, deci pe Înaltă și Ultra placa video lucrează mai puțin când privești peisajul. La acea distanță raza AO-ului (0,55 m) e oricum sub un pixel.
  * **Verificat:** bufferul de AO pe aceeași vedere, înainte și după: pe dealuri dungile au dispărut, iar AO-ul de aproape (case, garduri) a rămas. În cadrul final, dealurile arată acum ca fără AO: diferența față de cadrul fără AO a scăzut de la 0,031 la 0,022 RMSE (restul e granulația filmului). Pe Ultra, la amiază și la 17:36 (soare jos), nu apar nici dungi, nici „acnee” de umbră pe dealurile din cascada de 600 m.
  * **Imagine mai clară (CAS):** anti-aliasing-ul temporal (TAA) netezește și textura fină. Acum, după el, rulează *contrast adaptive sharpening* (AMD FidelityFX CAS, licență MIT): fiecare pixel e accentuat după cât de departe e vecinătatea lui de saturare, deci textura (scoarță, asfalt, frunziș) devine mai clară, iar muchiile deja tari nu capătă halou. Rulează după curba de ton și înainte de granulație, ca granulația să nu fie accentuată, și doar cu TAA (cu SMAA, nu). Pe o zonă din stradă, detaliul local (deviația Laplacianului) a crescut de la 0,0276 la 0,0382 (+38 %), fără halouri la zoom 4×. Costă o singură trecere de 9 citiri pe pixel.
  * **Umbrele norilor:** pe vreme cu cumuluși (*Senin*, *Parțial noros*, *Zăpadă, senin*), norii își aruncă umbrele pe pământ ca pete de câteva sute de metri, care trec cu vântul peste stradă, case, păduri și dealurile din zare. Cum funcționează:
    * pentru fiecare pixel, raza soarelui e urmărită până la un strat de nori la 1,5 km;
    * acolo e citit un câmp de nori calculat (trei octave de zgomot: 850, ~390 și ~170 m), tăiat după cât e de acoperit cerul pe vremea aleasă.
    * Un cumulus e gros optic și oprește aproape toată lumina directă (aici 85 %). Pe o zi senină, lumina directă e ~85–90 % din toată lumina, restul vine de la cer. De aceea e scăzută doar lumina soarelui, direct în bucla de lumini: ce era deja în umbră rămâne cum era.
    * Umbrele sunt ancorate în lume (nu se mută cu jucătorul) și plutesc cu vântul de la înălțimea norilor (4 m/s plus 1,6 × briza).
    * Dispar la cer acoperit (acolo toată lumina e difuză), noaptea și pe setarea Scăzută. Spre marginea hărții (6–7,8 km) se sting, pentru că relieful de dincolo are shaderul lui.
    * Nu folosesc nicio textură nouă: shaderul pământului e deja la cele 16 unități de textură pe care WebGL le garantează (vezi V85).
    * Imaginile-impostor ale copacilor (copacii îndepărtați) se „coc” mereu în soare plin, ca umbra unui nor trecător să nu rămână pictată în ele.
  * **Testat:** Înaltă, Ultra, Medie și Scăzută: niciun shader care să nu compileze, nicio eroare WebGL. Pe Scăzută nu rulează AO, CAS sau umbrele norilor. Durata unui cadru cu umbrele norilor pornite e aceeași ca fără ele (17 ms și 17 ms, la aceeași vedere). Lint și `tools/cars-test.mjs` trec.
  * **Limite, spuse cinstit:**
    * norii de pe cer sunt o boltă fără poziție, iar umbrele vin dintr-un câmp calculat cu aceeași acoperire, deci un nor anume de pe cer nu își are umbra exact sub el;
    * relieful de dincolo de 8 km nu primește umbre de nori;
    * testele au rulat pe randare software (fără placă video), așa că pe hardware real n-am cronometrat milisecundele.
  * **Surse:** precizia bufferului de adâncime: [Reed, „Depth Precision Visualized” (NVIDIA)](https://developer.nvidia.com/content/depth-precision-visualized); GTAO: [Jimenez et al. 2016 (Activision)](https://research.activision.com/publications/archives/practical-real-time-strategies-for-accurate-indirect-occlusion); stingerea AO-ului cu distanța în motoarele de joc: [Unreal Engine, PostProcessSettings (ambient_occlusion_fade_out_distance)](https://docs.unrealengine.com/4.27/en-US/PythonAPI/class/PostProcessSettings.html); CAS: [AMD GPUOpen, FidelityFX CAS](https://gpuopen.com/fidelityfx-cas/); lumina directă față de cea difuză pe cer senin: [PVEducation](https://www.pveducation.org/node/44), [ftexploring](https://ftexploring.com/solar-energy/direct-and-diffuse-radiation.htm).
* **Scoaterea limitatorului de viteză (V97)** (`src/tuner.js`, `src/tunerdata.js`):
  * **Cum:** în laptop, *Editor › Limitator de viteză › Scoate limitatorul de viteză*, apoi *Scrie în ECU*. Pe bord apare „fără limitator”, iar „Pune limitatorul la loc” revine la valoarea de fabrică. Merge împreună cu oricare Stage (de exemplu „Stage 3 · fără limitator”), iar presetările nu schimbă ce ai ales la limitator. Este opțiunea „Vmax off” din tuningul real.
  * **La ce mașini contează:** doar la cele care au limitator electronic. Maybach GLS 600 e limitat la 250 km/h; fără limitator merge cât îl lasă puterea și aerul. Peugeot-ul tău e limitat la 500 km/h. Celelalte mașini nu au limitator: viteza lor maximă vine din putere, aer și treptele cutiei, iar laptopul spune asta. La ele, viteza maximă crește doar cu Stage 1–3.
  * **Măsurat** pe un teren plat de test:

    | mașina | cu limitator | fără limitator | Stage 3 fără limitator |
    |---|---|---|---|
    | Mercedes-Maybach GLS 600 | 250 km/h | 280 km/h | 324 km/h |
    | Peugeot 508 (al tău) | 500 km/h | 580 km/h | 640 km/h |

  * **Testat** cu clicuri în laptop pe Maybach: limitatorul scos, scris, verificat pe bord și în meniu, apoi pus la loc (250 km/h). Pe Golf, laptopul spune că mașina nu are limitator.
  * **În realitate:** anvelopele au un indice de viteză (de exemplu W = 270 km/h, Y = 300 km/h) și nu sunt făcute să meargă peste el. Laptopul o spune când scoți limitatorul.
* **Stage 2 și Stage 3 în autotuner (V96)** (`src/tunerdata.js`, `src/tuner.js`, `src/vehicle.js`):
  * **Ce sunt, ca în realitate:** Stage 1 e doar fișierul. Stage 2 e un fișier făcut pentru piese care scot restricțiile: intercooler mai mare, downpipe, admisie. Stage 3 adaugă turbina mărită (hibridă), injectoarele pentru cantitatea în plus și un ambreiaj care duce cuplul. La un motor aspirat: galerie 4-1, evacuare, admisie, apoi arbori cu came și chiulasă prelucrată.
  * **Cum le faci:** în laptop, *Meniu › Kit de piese › Montează kitul Stage 2 / Stage 3* (în joc se face pe loc; într-un atelier durează ore sau zile), apoi *Editor › Stage 2 / Stage 3 › Scrie în ECU*. Butonul unei etape e activ doar cu kitul ei montat. Kitul rămâne pe mașină și după reîncărcare; pe bord apare „Stage 2” sau „Stage 3”.
  * **Ce schimbă piesele în modelul motorului:**
    * kitul Stage 2 lasă turbina de serie să dea cu 6 % (jos) până la 14 % (sus) mai mult aer; la turbo benzină, 1,5° în plus până la detonație;
    * turbina hibridă dă până la ~80 % mai mult aer sus și intră în presiune puțin mai târziu jos;
    * injectoarele de serie dau cel mult 1,4× cantitatea de serie, cele mărite 1,85× (la benzină: 1,38× și 1,9×);
    * ambreiajul de serie duce ~1,42× cuplul de serie, cel întărit ~1,9×. Peste limită patinează: împinge doar cât duce, iar turația urcă.
  * **Același fișier pe mai puține piese** e ținut la limitele lor, cu avertismentele modelului (turbină, injectoare, fum, presiune pe rampă), iar eticheta arată „Stage 3 · fără kit”. De exemplu, Stage 3 pe 320d cu piese de serie dă 237 CP în loc de 273.
  * **Cifrele etapelor.** „Listat” = publicat de vânzătorii de fișiere; „estimare” = calculat după regula care reiese din listările care au etapa respectivă:
    * Stage 2 dă cam +6 % putere și +5 % cuplu peste Stage 1 (pe 320d și pe Golf IV TDI listate: +4…7 % și +3…6 %);
    * Stage 3 dă cam +55 % putere și +45 % cuplu peste serie (pe Golf IV TDI listate: +50…70 % și +42…45 %);
    * la motoarele aspirate, estimarea e Stage 1 plus aerul adus de piese.

    | mașina | serie | Stage 1 | Stage 2 | Stage 3 |
    |---|---|---|---|---|
    | BMW 320d (N47) | 177 / 350 | 209 / 419 | 222 / 442 | 274 / 508 (est.) |
    | BMW 118d (N47) | 143 / 300 | 183 / 400 | 194 / 420 (est.) | 222 / 435 (est.) |
    | VW Golf IV 1.9 TDI (ALH) | 90 / 210 | 122 / 267 | 125 / 280 | 150 / 320 |
    | Ford Focus 1.6 TDCi | 109 / 240 | 141 / 315 | 149 / 331 (est.) | 169 / 348 (est.) |
    | Ford Kuga 2.0 TDCi | 140 / 320 | 175 / 400 | 186 / 420 (est.) | 217 / 464 (est.) |
    | Mercedes A 180 CDI | 109 / 250 | 139 / 310 | 147 / 326 (est.) | 169 / 363 (est.) |
    | Renault Kangoo 1.5 dCi | 90 / 200 | 108 / 243 | 114 / 255 (est.) | 140 / 290 (est.) |
    | VW T5 2.0 TDI | 140 / 340 | 180 / 410 | 191 / 431 (est.) | 217 / 493 (est.) |
    | Fiat Doblò 1.3 Multijet | 90 / 200 | 112 / 247 | 119 / 259 (est.) | 140 / 290 (est.) |
    | Peugeot 508 2.0 HDi | 163 / 340 | 191 / 400 | 202 / 420 (est.) | 253 / 493 (est.) |
    | Dacia Sandero 0.9 TCe | 90 / 140 | 107 / 175 | 113 / 184 (est.) | 140 / 203 (est.) |
    | Opel Corsa C 1.2 | 75 / 110 | 82 / 125 | 89 / 130 (est.) | 98 / 133 (est.) |
    | Dacia Logan 1.4 MPI | 75 / 112 | 82 / 122 | 89 / 126 (est.) | 98 / 126 (est.) |

    (CP / Nm; toate presetările ajung la cifra lor în ±1,5 %; Maybach-ul, ATV-ul și Peugeot-ul tău de 500 km/h au toate etapele estimate.)
  * **Măsurat în joc** (pe un teren plat de test, 0–100 km/h / viteză maximă):

    | mașina | serie | Stage 1 | Stage 2 | Stage 3 |
    |---|---|---|---|---|
    | BMW 320d | 7,98 s / 227 | 7,03 s / 243 | 6,77 s / 248 | 6,11 s / 265 |
    | Ford Kuga 4×4 | 10,52 s / 187 | 8,38 s / 204 | 7,93 s / 209 | 6,98 s / 219 |
    | VW Golf IV TDI | 12,56 s / 179 | 9,69 s / 201 | 9,43 s / 203 | 8,33 s / 213 |
    | Dacia Sandero TCe | 11,79 s / 175 | 9,63 s / 187 | 9,21 s / 191 | 8,17 s / 204 |
    | Opel Corsa 1.2 | 13,14 s / 170 | 11,69 s / 177 | 10,98 s / 182 | 10,53 s / 188 |

  * **Testat:**
    * toate cele 15 motoare, Stage 1–3, fiecare cu kitul lui și fără;
    * ambreiajul: 320d cu Stage 3 în treapta a 3-a de la 60 km/h. Cu ambreiajul întărit nu patinează; pe cel de serie (497 Nm) patinează puțin; pe unul de 350 Nm patinează de tot și accelerația scade de la 3,43 la 2,70 m/s²;
    * laptopul, cu clicuri, pe Ford Kuga: identificare, citire, kit Stage 3, presetare Stage 3 (140 → 217 CP, 320 → 468 Nm), scriere. Pe bord apare „Ford Kuga · Stage 3”, iar după reîncărcarea jocului rămân Stage 3, kitul și ambreiajul întărit;
    * ecranele, pe desktop și pe telefon.
  * **Atenție, în realitate:** pe drum public, piesele care schimbă evacuarea sau emisiile trebuie omologate (RAR). Fără filtru de particule sau catalizator mașina nu trece inspecția, de aceea kitul din joc le păstrează.
  * **Surse:**
    * ce cuprinde fiecare etapă: [Viezu](https://viezu.com/blog/stage-tuning-and-ecu-remapping-explained/), [Vudu Performance](https://vuduperformance.com/blogs/drivers-information-hub/remap-stages-explained);
    * cifrele listate: chiptuningreseller.com pentru [320d E90](https://chiptuningreseller.com/chip-tuning/cars/bmw/3-serie/e9x-2005-2010/320d/787) și [Golf IV 1.9 TDI 90](https://chiptuningreseller.com/chip-tuning/cars/volkswagen/golf/golf-iv-1997-2003/19-tdi/5057);
    * regula pentru Stage 3: Golf IV 1.9 TDI [130 CP](https://chiptuningreseller.com/chip-tuning/cars/volkswagen/golf/golf-iv-1997-2003/19-tdi/5061) și [150 CP](https://chiptuningreseller.com/chip-tuning/cars/volkswagen/golf/golf-iv-1997-2003/19-tdi/5062);
    * Stage 3 pe Golf ALH: [ghidul VP37](https://www.scribd.com/doc/254128942/VP37-ecu-Guide) (~150 CP / 320 Nm), confirmat de cifrele la roată ale [TuneZilla](https://store.ngpracing.com/products/tunezilla-ecu-software-tune-vw-mk4-alh-1-9l-tdi) (134 CP la roată, cu injectoare și ambreiaj).
    * Pentru celelalte motoare, baza de date listează doar Stage 1.
* **Fizica mașinilor refăcută pe date reale, efecte la condus, drumuri fără fisuri (V95)** (`src/vehicle.js`, `src/tunerdata.js`, `src/wheelfx.js`, `src/geo/roads.js`, `src/geo/roadbed.js`, `src/main.js`, `src/audio.js`, `src/tuner.js`, `src/npc.js`, `src/player.js`, `src/hud.js`):
  * **Erorile găsite (audit automat) și ce era:**
    * **coliziunile stăteau la nivelul străzii de acasă** (y −1…1,6 m) oriunde ar fi fost mașina: pe dealuri și în văi 54 din 119 mașini lăsau celelalte mașini și oamenii să treacă prin ele. Acum cutia urmează mașina (și pietonul). 4 mașini parcate la întâmplare stăteau una în alta (testul de parcare nu le vedea): scoase, rămân 115;
    * **în viraj o mașină obișnuită ținea 2,5–4,4 g** (nicio limită de aderență pe uscat); acum 0,72–0,9 g, cât ține clasa ei;
    * **frâna de mână frâna proporțional cu viteza**: ~3,7 g la 108 km/h. Acum e puntea spate blocată (~0,38 g) și coada iese în viraj;
    * **panta trăgea doar ATV-ul**; acum toate mașinile (în urcare, în coborâre), iar oprită pe pantă mașina stă pe loc;
    * **suprafața nu conta** (doar zăpada), iar prima versiune a citirii ei nu rula deloc (o comparație cu NaN: totul era „asfalt”; prins de test);
    * **toate mașinile accelerau la fel** (aceeași formulă, câte un coeficient), schimbau treptele după viteză și motorul nu urca niciodată în turație;
    * **la 875 de îmbinări de drumuri** asfaltul avea o fisură (o pană deschisă pe exteriorul curbei: linie neagră peste asfalt și marcaje, terenul de dedesubt la vedere) în care cădeau roțile — 201 mai adânci de 10 cm, cea mai adâncă 1,32 m;
    * **ieșind din mașină sub un pod** ajungeai sus, pe pod; o mașină de pe pod se putea „lua” de dedesubt;
    * **la ciocniri toate mașinile cântăreau la fel** (o Corsa arunca o dubă cât o arunca duba pe ea).
  * **Motor și cutie de viteze pentru fiecare mașină** (`vehicle.js`, `tunerdata.js`): curba de cuplu a motorului ei (cea folosită de autotuner), 5 sau 6 trepte, masa, roțile motoare. Treapta de sus e aleasă astfel încât viteza maximă reală să cadă la 97% din turația puterii maxime; rezistența aerului, astfel încât puterea motorului să țină exact acea viteză. **Accelerația nu e potrivită pe nimic**: iese din cuplu, trepte, masă și aderență. Ambreiajul patinează la plecare, roțile motoare trag cât le ține greutatea de pe ele (față / spate / 4×4), cutia schimbă singură după cât apeși (2000–2500 rpm ușor, ~94% din limitator la podea, kickdown peste mai multe trepte), motorul frânează când ridici piciorul, marșarier („R” în bord). Frânele: ~1 g pe uscat, cu ABS.
  * **Măsurat** pe un teren plat de test, la 120 de cadre pe secundă (tabelul complet: 0–100 km/h, viteză maximă; fabrică = fișa tehnică):

    | mașina | 0–100 fabrică | 0–100 joc | v. max fabrică | v. max joc |
    |---|---|---|---|---|
    | BMW 320d (E90) | 7,9 s | 7,98 s | 228 | 227,8 |
    | BMW 118d | 9,0 s | 8,93 s | 210 | 209,8 |
    | Ford Kuga 2.0 TDCi 4×4 | 10,6 s | 10,52 s | 188 | 187,9 |
    | Ford Focus 1.6 TDCi | 10,9 s | 11,1 s | 188 | 187,8 |
    | Mercedes A 180 CDI | 10,8 s | 11,26 s | 186 | 185,9 |
    | Dacia Sandero 0.9 TCe | 11,1 s | 11,79 s | 175 | 174,9 |
    | VW Golf IV 1.9 TDI 90 | 12,0 s | 12,56 s | 180 | 179,7 |
    | VW T5 2.0 TDI 140 | 12,3 s | 12,55 s | 170 | 169,9 |
    | Opel Corsa C 1.2 | 13,0 s | 13,14 s | 170 | 169,9 |
    | Dacia Logan 1.4 MPI | 13,0 s | 14,58 s | 162 | 161,9 |
    | Renault Kangoo 1.5 dCi 90 | 15,0 s | 13,9 s | 158 | 157,9 |
    | Fiat Doblò 1.3 Multijet 90 | 14,9 s | 13,32 s | 156 | 156,0 |
    | Peugeot 508 2.0 HDi 163 | 8,6 s | 9,07 s | 225 | 223,5 |

    * 10 din 13 sunt la ±0,7 s de cifra de fabrică; Logan-ul iese mai lent cu 1,6 s, Doblò și Kangoo mai rapide cu 1,1–1,6 s (curba de cuplu și treptele sunt modelate, nu ale lor exacte);
    * frânare 100–0 km/h pe asfalt uscat: 37 m la toate; doar cu frâna de mână: ~100 m; viraj: 0,72–0,9 g după clasă (berlină sport 0,9, compactă 0,82, dubă 0,72, ATV 0,62 — valori tipice clasei, nu măsurători ale fiecărui model);
    * Peugeot-ul tău (500 km/h) și Maybach-ul își păstrează modelele lor (2,02 s / 4,93 s până la 100), ATV-ul tracțiunea lui pe curea.
  * **Suprafața de sub roți** (asfalt, beton, pavele, piatră cubică, pietriș, pământ, iarbă; uscat sau ud — ploaia udă drumul treptat): aderența și rezistența la rulare ale fiecăreia. Golf-ul, frânare 100–0 / viraj:

    | | uscat | ud |
    |---|---|---|
    | asfalt | 37 m / 0,82 g | 52 m / 0,58 g |
    | beton | 37 m / 0,82 g | 46 m / 0,66 g |
    | pavele / piatră cubică | 41 / 45 m | – |
    | pietriș | 54 m / 0,56 g | 71 m / 0,41 g |
    | pământ | 46 m / 0,65 g | 58 m / 0,49 g |
    | iarbă | 79 m / 0,33 g | 97 m / 0,23 g |

    * pe zăpadă (aderență ~0,3): 110 m; BMW-ul cu tracțiune spate ajunge la 100 km/h în 19,5 s, Kuga 4×4 în 12,2 s;
    * ATV-ul cu anvelope de teren pierde mai puțin pe pietriș și iarbă.
  * **Panta**, pe cele mai abrupte bucăți de drum din hartă (până la 25%, piatră cubică): oprită, mașina stă (și parcată); pleacă în rampă; lăsată liber, coboară; frâna de mână o oprește.
  * **Ciocniri:** lovitura se împarte după mase (Corsa de 985 kg în T5-ul de 1925 kg la 50 km/h: duba pleacă cu 30 km/h; invers, Corsa cu 57). În 58 de încercări (zid subțire și gros, 30–500 km/h, 10–144 cadre/s; mașină în mașină la 50–300 km/h) nimic nu trece prin zid și energia nu crește niciodată.
  * **Același rezultat la orice FPS:** Golf-ul la 20, 30, 60, 144 și 240 de cadre pe secundă: 0–100 în 12,55–12,65 s, frânare 36,9–37,5 m.
  * **Drumurile:** unde două drumuri din hartă se continuă unul pe altul (966 de îmbinări), capetele lor au acum aceeași secțiune transversală (pe bisectoarea cotului, cu lățimea păstrată); capătul unui pod rămâne cum a fost construit, drumul de acces se aliniază la el. Fisuri: 875 → 183 (cele rămase, mai ales pe poteci, au cel mult 6 cm). Pe DN1, la 130 km/h, Golf-ul: aplecare maximă 7,5° → 1,8°, ruliu 5,2° → 1,5°.
  * **Podurile:** cobori din mașină la nivelul ei (sub pod rămâi sub pod); o mașină de pe pod nu mai poate fi „luată” de dedesubt (testat la 4 poduri).
  * **Efecte la condus** (`wheelfx.js`):
    * urme negre de cauciuc pe drumurile pavate, de lățimea anvelopei, roată cu roată (spatele la frâna de mână, roțile motoare când patinează, fața când împinge în afara virajului, toate când mașina merge într-o parte); mai slabe pe ud; dispar după ~3 minute;
    * fum de cauciuc acolo; praf pe drumurile de pietriș și pământ (doar pe uscat), bulgări de pământ pe iarbă, praf la aterizări dure;
    * sunetul anvelopelor urmează cât alunecă: un viraj la limită scârțâie ușor, frâna de mână și patinarea urlă; pe pietriș și pământ un hârșâit, pe ud un șuierat, pe zăpadă nimic.
    * Testat cu tastele reale: pe DN1, frână de mână la 81 km/h: 174 de segmente de urmă, fum, mașina rotită 45°; pe pietriș la 42 km/h: 244 de nori de praf.
  * **Teste de anduranță** (toate fără valori invalide):
    * 3 trasee (DN1 4,4 km, drum secundar 1,85 km, terțiar 2,28 km), 4 mașini, 30–200 km/h: toate cursele terminate; la viteze legale niciun zbor (singurul, scurt, la 90 km/h pe terțiar, e la o îmbinare de mai jos);
    * pe jos: 36 de plimbări de 8 s din puncte la întâmplare (mers, alergat, sărituri, întoarceri; 17.280 de cadre): niciodată sub pământ, niciun salt, niciodată blocat;
    * autotunerul pe noul motor: Stage 1 la 320d: 0–100 7,98 → 7,03 s, v. max 228 → 243 km/h; Golf 12,56 → 9,69 s; Corsa 13,14 → 11,69 s; Sandero 11,79 → 9,62 s; înapoi la original: exact cifrele de serie.
  * **Ce rămâne:** la 12 îmbinări dintre străzile construite de mână (repere potrivite după poze) și drumurile obișnuite nivelul diferă cu peste 10 cm (o parte sunt scări și poteci); de pildă la capătul Str. Uzinei spre intersecție, o treaptă de ~14 cm. Le las așa: sunt reglate după poze.
  * **Surse:** coeficienți de frecare anvelopă–drum: [Engineering ToolBox](https://www.engineeringtoolbox.com/friction-coefficients-d_778.html), [HPWizard](https://hpwizard.com/tire-friction-coefficient.html), [Engineers Edge](https://www.engineersedge.com/mechanics_machines/tire_traction_breakaway_13634.htm) (pavele, piatră cubică și iarbă udă: interpolate, n-am găsit cifre); fișele tehnice (masă, viteză maximă, 0–100): [auto-data.net](https://www.auto-data.net/en/peugeot-508-i-phase-i-2010-2.0-hdi-163hp-fap-17653) (Peugeot 508 2.0 HDi 163: 1480 kg, 225 km/h, 8,6 s) și, pentru celelalte, [auto-data.net](https://www.auto-data.net) și [cars-data.com](https://www.cars-data.com) (agregatoare, nu broșurile producătorilor).
* **Fizica mașinilor, stabilizată (V94)** (`src/vehicle.js`, `src/geo/roads.js`, `src/geo/roadbed.js`, `src/main.js`):
  * **Ce era:** cu suspensia din V93, pe DN1 la 130 km/h ținuți (4,4 km, pe banda ei), mașina zbura de 14 ori, se apleca până la 21° înainte și 24° în lateral și primea șocuri de zeci de g. Cauza nu era doar suspensia: profilul drumurilor păstra treptele modelului de teren.
  * **Drumurile, nivelate ca o rețea** (`roads.js`, `roadbed.js`):
    * capătul unui drum care continuă în altul se nivelează peste îmbinare (înainte fiecare bucată revenea la terenul brut la ambele capete: o cocoașă de 0,8 m pe DN1);
    * o intersecție ia nivelul drumului principal, iar celelalte coboară sau urcă lin spre ea;
    * ridicarea marginilor după teren, racordările de la intersecții și ridicările peste terenul „ținut” de case sunt netede în lungul drumului;
    * drumurile cărora un reper le-a setat lățimea sau acostamentele (30 % din DN1) nu erau nivelate deloc: aveau trepte de 0,6 m pe 6 m. Acum sunt, ținute mai aproape de teren (cel mult 0,5 m).
    * Rupturi de pantă pe kilometru, măsurate pe bandă (sub −3 % / −6 % / −10 %): DN1 9,4 / 4,4 / 1,6 → 1,7 / 0,35 / 0,09; drum județean 16,8 / 6,7 / 3,0 → 5,4 / 0,8 / 0,03; comunal 15,2 / 6,0 / 1,8 → 4,0 / 0,3 / 0,02; străzi 24,3 / 9,3 / 3,2 → 15,7 / 3,2 / 0,6.
    * Prețul, din auditul drumurilor: asfalt cu teren peste el 2331 → 2592 m² (din 4,12 km²), margini de drum cu terenul la peste 12 cm sub ele 79,9 → 86,6 km. Clădirile atinse de drumuri au rămas 29.
  * **Suspensia** (`vehicle.js`):
    * are ceasul ei: pași de cel mult 1/240 s, oricât ar dura cadrul, cu solul de sub roți dus uniform de la un pas la altul (la 20 de cadre pe secundă tampoanele, de zece ori mai tari decât arcul, nu mai erau stabile);
    * amortizoarele sunt mai moi la comprimare decât la destindere (~1 : 2,5) și cedează la viteze mari (cel mult 1,2, respectiv 2 × sarcina roții);
    * tampoanele sunt progresive și dau înapoi sub jumătate din ce au luat; o roată împinge cu cel mult 8 × sarcina ei;
    * dincolo de tampoane colțul mașinii e ținut pe sol și oprit acolo, nu aruncat: de la o treaptă prea înaltă ia cel mult 2 m/s;
    * în aer rotirea se stinge puțin (1,2 pe secundă; aerul singur ar da ~0,15 la 130 km/h: e un ajutor, ales);
    * Peugeot-ul rapid e apăsat de aripi cu pătratul vitezei (1,6 g la 500 km/h), sarcină dusă de suspensie la înălțimea de mers;
    * mașina nu se mai dă peste cap: la ~30° față de solul de sub ea nu se mai rotește în sensul acela (modelul nu are plafon pe care să aterizeze);
    * o mașină prinsă între două obstacole mai apropiate decât lățimea ei (doi copaci, un gard și un zid) stă la mijloc: înainte era aruncată 0,9 m de la unul la altul în fiecare cadru (defect vechi de coliziune);
    * din interior, ochii șoferului stau pe un scaun: ce e mai lent de ~3 Hz ajunge întreg, o izbitură ajunge înmuiată.
    * **V94.1:** tocmai acest filtru strica urcarea în mașini cu camera din interior (o ciocnire de nume în cod: vezi „Test automat”). Reparat și acoperit de un test cu taste reale, în ambele camere.
  * **Măsurat**, aceeași cursă pe DN1 (4,4 km, pe bandă), Peugeot-ul:

    | | V93 | V94 |
    |---|---|---|
    | 130 km/h: zboruri | 14 | 0 |
    | 130 km/h: aplecare înainte / lateral (max) | 21° / 24° | 2,8° / 1,7° |
    | 130 km/h: săltare (max) | – | 6 cm |
    | 250 km/h: zboruri | – | 1 (0,72 s, 64 cm, la 227 km/h) |
    | 250 km/h: înclinare laterală (max) | – | 5,1° |

    * la 20, 60 și 144 de cadre pe secundă rezultatele sunt aceleași (130 km/h: 0 zboruri, aplecare 1,8–2,8°, săltare 6–7 cm);
    * 5 mașini lăsate să cadă de la 0,5 și 1,5 m, la 20–144 cadre pe secundă: aceeași săritură înapoi (0–13 cm), în repaus după 1,1–2,6 s, niciun rezultat stricat;
    * peste câmp, la 80–300 km/h, din 6 locuri, cu și fără obstacole: niciun rezultat stricat, toate mașinile ajung în repaus;
    * cele 118 mașini parcate: 5 s, nicio mișcare.
  * **Culmea de pe DN1, acum** (cocoașa din date a dispărut, culmea reală a rămas): la 130 km/h mașina rămâne pe roți; la 170 km/h zboară 0,3 s (10 cm); la 200 km/h 0,6 s (29 cm); la 250 km/h 0,75 s (91 cm), cu aterizare dură. Tabelul din V93 de mai jos descrie cocoașa de dinainte.
  * **Ce rămâne:** peste ~200 km/h mașina tot zboară pe culmile adevărate și aterizează dur (suspensia de serie are 13–19 cm de cursă); la câteva îmbinări de drumuri banda are trepte de ~6 cm; pe drumurile mici rămân rupturi de pantă.
* **Suspensie reală: mașina nu mai e lipită de asfalt (V93)** (`src/vehicle.js`, `src/cars.js`, `src/atv.js`, `src/audio.js`, `src/main.js`):
  * **Ce era:** mașina era pusă în fiecare cadru exact la înălțimea solului de sub roți, fără viteză verticală, deci lipită de drum la orice viteză. Măsurat pe o culme de pe DN1: la 100, 150, 200 și 300 km/h rămânea la ±12 cm de sol.
  * **Acum fiecare roată are arc și amortizor**, iar caroseria e un corp rigid care urcă, coboară, se apleacă înainte-înapoi și în lateral, cu inerția unei mașini de ~1,6 t (rază de girație ~0,48 din ampatament la tangaj, ~0,38 din ecartament la ruliu):
    * o mașină obișnuită oscilează la ~1,4 Hz, cu ~35% din amortizarea critică;
    * Peugeot-ul sport e mai tare (~1,9 Hz);
    * Maybach-ul are perne de aer moi (~1,1 Hz);
    * ATV-ul are cursă lungă.
  * **Peste culmi:**
    * mașina se desprinde de asfalt când drumul fuge de sub ea mai repede decât o trage gravitația înapoi: pe o culme rotundă când v²/R > g, la o rupere bruscă de pantă Δ când v·Δ > √(g · cursa suspensiei);
    * zboară pe arcul ei, cu botul puțin în jos (roțile din spate împing ultimele);
    * aterizează pe arcuri, cu tampoanele de la capătul cursei, cu o bufnitură și o zguduitură pe măsura vitezei cu care cade.
  * **Măsurat pe culmea de pe DN1** (la ~490 m de stradă: panta de +4,8% se rupe în jos), cu viteza ținută constant:

    | viteză | zbor | înălțime | aterizare |
    |---|---|---|---|
    | 50 km/h | rămâne pe roți | – | – |
    | 90 km/h | rămâne pe roți (se ușurează) | – | – |
    | 100 km/h | 0,45 s | ~34 cm | 3,0 m/s |
    | 130 km/h | 0,8 s | ~65 cm | 3,9 m/s |
    | 160 km/h | 1,1 s | ~1,5 m | 6,4 m/s |
    | 200 km/h | 0,85 s | ~77 cm | 4,6 m/s |

    În aer botul coboară cu ~9–12°.

  * **Roțile în aer** nu mai trag, nu frânează și nu virează. Aderența fiecărei roți e pe măsura încărcării ei: mai mică pe culme, deloc în aer. În aer roțile atârnă la capătul cursei, iar pe drum rămân pe sol când arcurile lucrează.
  * **Bordurile:**
    * anvelopa urcă pe bordură pe rotunjimea ei (5 puncte pe lungime, 4 pe lățime), nu dintr-o treaptă;
    * amortizoarele au supape care le limitează forța la viteze mari;
    * măsurat: bordura de 13 cm din stradă, luată la 20 km/h, înclină mașina ~4° fără s-o arunce.
  * **Umbra de contact** rămâne pe sol și se estompează când mașina se ridică.
  * **Mașinile parcate stau pe loc** (măsurat: 118 mașini, 5 s, nicio mișcare). ATV-ul parcat pe deal nu mai alunecă la vale: cobora ~7 mm/s, un defect vechi.
  * **Cocoașe din date:** pe câteva drumuri din hartă panta se rupe brusc. Acolo mașina sare puțin chiar și la 50–70 km/h, cum ar sări și o mașină reală pe o asemenea cocoașă.
* **Mâna cu pistolul se mișcă continuu, fără opriri (V93)** (`src/weapon.js`):
  * **Animațiile** (reîncărcările, armarea, lovitura, inspecția) trec prin cheile lor pe o singură curbă netedă (spline cubic monoton, Fritsch–Carlson). Mișcarea nu se mai oprește la fiecare cheie, ci doar acolo unde își schimbă sensul, fără să depășească vreo cheie.
  * **Mâna stângă** merge și ea pe o curbă prin pozițiile ei: de pe mâner la încărcător, la centură și înapoi. Încărcătorul rămâne în mână tot drumul.
  * **Tranzițiile** (ochirea, Tac-Stance, fuga, sprintul tactic, pistolul strâns lângă un perete) pornesc și se opresc lin, pe arcuri critice, fără smucitura de la început. La ochire, cea mai bruscă schimbare de viteză a scăzut de la 91 la 35 m/s².
  * **Legănarea la mers** nu mai are un „colț” la fiecare pas (era |sin|, acum sin²): de la 3,8 la 0,7 m/s².
  * **O inspecție întreruptă** (fugi, ochești, tragi sau reîncarci) nu mai sare înapoi într-un singur cadru (~5 cm și ~30°). Se stinge lin în ~0,25 s, cu mâna stângă cu tot. Măsurat: cel mult 1,9 cm și 2,6° pe cadru.
* **Grafică: smocuri de iarbă și frunze prin care trece lumina (V93)** (`src/geo/hillwood.js`, `src/materials.js`):
  * **Iarba înaltă de pe dealul crucii:**
    * era desenată pe cartonașe cu firele întinse uniform pe toată lățimea, așa că de aproape și de departe se vedeau rânduri de blocuri dreptunghiulare;
    * acum fiecare cartonaș e un smoc: firele sunt mai înalte și mai dese la mijloc, mai scurte și mai rare spre margini, răsfirate în afară, și nu ating marginile.
  * **Frunzele lasă lumina să treacă:**
    * în contra-lumină (soarele dincolo de o coroană, un felinar dincolo de un gard viu) frunzele se aprind verde-gălbui, în loc să rămână la fel de închise ca văzute din față;
    * clorofila absoarbe mult roșu și albastru și lasă verdele (frunzele au vârful verde la ~550 nm), așa că lumina care trece are culoarea frunzei, puțin mai galbenă;
    * e lumina soarelui așa cum ajunge la frunză, cu umbrele deja puse: coroanele strălucesc pe margini și prin goluri, nu în interiorul umbrit;
    * acele de brad și de pin lasă să treacă mult mai puțin;
    * măsurat pe strada din poza 1, la 16:00, privind spre soare: frunzișul din cadru e în medie cu ~3–4 niveluri mai luminos (din 255).
  * **Testat în joc** (randare software, 960×540, calitatea Medie): pozele înainte/după pentru iarbă și frunze, săritura pe DN1 văzută din spatele mașinii, măsurătorile de mai sus. Cât costă pe o placă video reală n-am putut măsura.
  * **Surse:**
    * [Gausman & Allen 1973, Plant Physiology](https://pmc.ncbi.nlm.nih.gov/articles/PMC366438/): parametrii optici ai frunzelor la 30 de specii („550 nm (green reflectance peak), 650 nm (chlorophyll absorption band)”);
    * [Woolley 1971, Plant Physiology](https://pmc.ncbi.nlm.nih.gov/articles/PMC396745/): reflectanța și transmitanța măsurate ale frunzelor;
    * spline-ul monoton: Fritsch & Carlson, *Monotone Piecewise Cubic Interpolation*, SIAM J. Numer. Anal. 17 (1980).
* **Ploaia în rafale mai realistă, urme în noroi și ceață (V92)** (`src/rain.js`, `src/main.js`, `src/player.js`, `src/snowtrail.js`, `src/materials.js`, `src/geo/terrain.js`, `src/lighting.js`):
  * **Stropii picăturilor, ca în filmările de mare viteză:**
    * **coroana:** picătura care atinge solul ridică o foiță subțire de apă, în inel, de 1,4–3,8 cm (cu o treime mai mare pe apă). Are buza „mărgelată”, din care se rup picăturile, și dispare în ~30 ms. Văzută de sus e o elipsă, din lateral o bandă, mai luminoasă pe margini, unde foița se vede din profil;
    * **picăturile din coroană:** 6, aruncate jos (17–43°), cu 1/6–1/3 din viteza picăturii. Cad la 5–40 cm. Studiile de eroziune prin stropire măsoară o viteză a stropilor de ~1/3 din viteza picăturii;
    * **pe apă** (bălți, apă care curge): coroana e mai mare și ține mai mult. Craterul care se închide aruncă un jet subțire de 2–4 cm (jetul Worthington), între ~18 și ~90 ms, iar din vârful lui se rupe o picătură;
    * **pe pământ:** doar 3 picături, tulburi. **În iarbă** aproape nimic, pentru că picătura se sparge în fire. Nici suprafața ierbii nu mai „fierbe” cu pete gri, ca asfaltul;
    * mărimea picăturilor urmează distribuția Marshall–Palmer, iar viteza la impact pe cea a lui Atlas (1973);
    * **câți:** până la ~18 000 de stropi pe secundă în cei ~7 m din jurul tău pe Înaltă și Ultra (~12 700 pe Medie, ~7 300 pe Scăzută), mai deși aproape de tine;
    * la câțiva metri un strop e sub un pixel. Se desenează ca un punct estompat, cât lumina lui reală, nu dispare;
    * **ce era înainte:** o singură coroană de 4–11 cm, care ținea ~0,3 s.
  * **Rafalele aruncă ploaia în valuri:**
    * **fronturi de rafală** purtate de aer, adânci de câteva zeci de metri și mai late de-a curmezișul vântului. În ele aerul și ploaia merg cu ~30% mai repede decât vântul din jur, între ele cu ~25% mai încet;
    * picăturile chiar zboară așa: în front mai culcat, fiecare dusă cu atât mai departe cu cât cade de mai mult timp. Nu doar desenul lor se înclină;
    * **perdele de ploaie** de câteva sute de metri trec peste câmpuri, purtate de vânt: ceața ploii e mai deasă în ele. Sunt aceleași fronturi, la scară mare: când una ajunge la tine, ploaia din jur se îndesește;
    * **ceața de stropi** de pe asfalt e smulsă mai tare în rafale, în vălătuci moi. Înainte se vedeau marginile drepte ale „plăcilor” ei, unde intrau în asfalt;
    * **reparat, ploaia care pâlpâia:** benzile mai dese și mai rare ale ploii se orientau după direcția de moment a vântului, care se rotește la fiecare rafală. Cu cât jucai mai mult, cu atât se roteau mai repede, până pâlpâiau. Acum stau pe direcția medie a vântului.
  * **Vântul nu te mai împinge** și nu te mai încetinește, nici în viscol (era același cod). Mergi cum vrei. Rafalele încă îți zgâlțâie privirea, iar mașina e încă împinsă lateral.
  * **Urme în noroi:** pe pământul ud rămân urmele pașilor tăi, ale sătenilor și ale prietenilor, plus urmele roților mașinii:
    * **unde:** câmpuri, poteci, straturile din grădini și solul pădurii. În iarbă puțin, pe pietriș aproape deloc, pe asfalt deloc;
    * **cum arată:** aceeași hartă ca urmele din zăpadă. Talpa e apăsată ~2,5 cm, mai închisă și mai netedă (pământ presat și îmbibat), cu crestăturile tălpii și cu marginea de noroi împinsă în sus;
    * **cu apă:** în ploaie, apa stă în urmele adânci;
    * **cât țin:** ploaia le netezește încet (~10 min). Se fac și pe ceață, când pământul e reavăn;
    * **claritate:** pe Medie harta are 4,7 cm pe pixel, deci urmele ies estompate. Pe Înaltă și Ultra are 2,3 cm.
  * **Ceață** (nouă în **T**, după *Înnorat*): ceața de radiație a unei dimineți de toamnă, așezată în vale, în aer aproape liniștit (~1 m/s):
    * **vizibilitatea:** ~150 m în stradă. OMM numește ceață orice vizibilitate sub 1 km, iar prognozele britanice pentru public vorbesc de ceață sub ~180 m;
    * **în sus se subțiază**, pe ~80 m. Pe dealul crucii (~120 m mai sus) vizibilitatea e de ~670 m;
    * **nu e uniformă:** petice de câteva zeci de metri și fâșii de ~10 m, purtate încet de aer;
    * **lumina:** un gri luminos și egal. Soarele e doar un disc palid, aproape fără umbre. Cerul e chiar ceața, ziua și noaptea: dealurile se pierd în ea, fără siluete, iar luna nu se vede. Totul e reavăn;
    * **noaptea:** felinarele au aure moi și largi, din lumina pe care picăturile ceții o împrăștie spre tine de-a lungul privirii. Strălucirea scade cam ca 1/unghi față de felinar și se stinge cu distanța: 12 felinare pe ~120 m în jurul tău.
  * **Testat în joc** (randare software, 960×540, calitatea Medie):
    * shaderele noi compilează fără erori;
    * **pe drumul de pe deal, în rafale:**
      * coroanele și picăturile lor se văd la mărimea reală, iar ceața de stropi e moale;
      * harta de adăpost confirmă că nimic din fața ta nu e tăiat greșit;
      * în trei cadre la câte 0,5 s distanță, un front aduce o perdea de dâre lungi, culcate de vânt, iar după el ploaia se rărește;
    * **pe un câmp ud** (~300 m de stradă):
      * o plimbare de 6,3 m are 8 pași, iar urmele lor se văd pe câmp;
      * 5 pași puși direct apar în hartă cu apăsarea de 0,68–0,98 în centrul tălpii;
      * de la înălțimea ochilor se vede un șir de urme, alternativ stânga–dreapta;
    * ceața: coeficient de extincție 0,026/m la stradă (150 m vizibilitate), cu contrastul verificat pe mașini și stâlpi la 4–12 m;
    * cât costă pe o placă video reală n-am putut măsura (testele rulează cu randare software).
  * **Surse:**
    * [OMM, Atlasul norilor: ceață și pâclă](https://cloudatlas.wmo.int/en/fog-compared-with-mist.html) (ceață: vizibilitate sub 1 km) și [ceața de radiație](https://cloudatlas.wmo.int/en/radiation-fog.html) (solul se răcește prin radiație, de obicei noaptea);
    * [Royal Meteorological Society: ceață sau pâclă](https://www.rmets.org/metmatters/fog-mist-difference) („for the general public, forecasters frequently use the term fog … less than 180 m”);
    * [MIT News: filmări de mare viteză ale unei picături care cade în apă](https://news.mit.edu/2025/high-speed-videos-show-what-happens-when-droplet-splashes-pool-0221) (craterul, coroana, picăturile secundare aruncate din coroană);
    * [Sun et al. 2021, Frontiers in Earth Science: eroziunea prin stropire](https://www.frontiersin.org/articles/10.3389/feart.2021.739804/full) („the splash velocity is about 1/3 of single raindrop terminal velocity”);
    * jetul Worthington: A. M. Worthington, *A Study of Splashes* (1908).
* **Țintele ies din pământ (V91)** (`src/range.js`):
  * **Când iei pistolul:** siluetele ies pe verticală din pământ, una după alta, fiecare cu motorul ridicătorului ei (~0,8 s). Cadrele plăcilor de oțel ies și ele, cu plăcile atârnate (~1 s).
  * **Când pistolul nu mai e în mână:** intră la loc în pământ (siluetele în ~0,6 s, plăcile în ~0,8 s).
  * **O țintă doborâtă** se smucește pe spate (~26° într-o zecime de secundă) și cade în pământ tot mai repede (~0,35 s). Cât ai pistolul în mână, iese din nou după 3,5 s.
  * **Ce s-a schimbat față de V90:** până acum se ridicau rotindu-se din iarbă și cădeau pe spate. Ridicătoarele sunt tot în pământ, iar fanta lor e acoperită de iarba cosită.
* **Țintele poligonului se activează doar cu pistolul în mână (V90)** (`src/range.js`, `src/weapon.js`):
  * **Până iei pistolul:** pajiștea de lângă cruce arată ca înainte. Țintele stau culcate în iarba cosită (din V91: în pământ), iar ridicătoarele lor sunt îngropate în pământ, ca la poligoanele cu ținte în șanț. Nu se văd, nu te opresc și nu pot fi lovite.
  * **Când iei pistolul** (sau îl scoți cu Q): țintele se ridică una după alta, la ~0,12 s una de alta, fiecare cu motorul ei; se aude fiecare. Siluetele se ridică în ~0,8 s, cadrele plăcilor de oțel în ~1 s.
  * **Când nu mai e în mână:** când îl pui deoparte (Q), urci în mașină sau zbori (N), se culcă la loc: siluetele în ~0,6 s, plăcile în ~0,8 s. O țintă doborâtă rămâne jos și nu se mai ridică.
  * **Ridicătoarele vizibile au dispărut:** cutiile de oțel ale siluetelor nu mai sunt pe iarbă. Balamaua e la rădăcina ierbii, iar silueta stă cu ~10 cm mai jos decât înainte (capul la ~1 m).
  * **Măsurat în joc:**
    * înainte să iei pistolul, toate cele 9 ținte sunt culcate și ascunse;
    * după ce îl iei, siluetele sunt sus între 1,1 și 1,7 s, iar toate țintele în ~2,3 s;
    * cu Q se culcă toate în ~1,1 s și rămân jos cât timp pistolul e pus deoparte;
    * scos din nou, se ridică iar;
    * în zbor se culcă și se ridică la loc când aterizezi;
    * o țintă doborâtă cât ai pistolul în mână se ridică singură după 3,5 s.
* **Modul shooter: mecanicile Call of Duty-urilor noi, adaptate, cât ai Glock-ul scos (V89)** (`src/player.js`, `src/weapon.js`, `src/range.js`, `src/audio.js`, `src/geo/hillwood.js`, `src/main.js`, `index.html`):
  * **Când e activ:** cât ții pistolul scos. Cu Q îl pui deoparte și revii la mersul de dinainte (C = ghemuit, Shift = fugă).
  * **Sprintul tactic** (din MW 2019, implicit în MWII, MWIII și BO6; în BO7 și MW4 a devenit atu):
    * Shift apăsat a doua oară în 0,3 s, mergând înainte;
    * ~7,6 m/s față de 6,2 m/s la fuga obișnuită, cel mult ~4,5 s; apoi treci la fuga obișnuită. Respirația revine în ~6 s, și cât fugi normal (ca în MWIII);
    * pistolul stă ridicat lângă cap, în mâna dreaptă, cu țeava în sus. Mâna stângă se ia de pe armă și se balansează, în afara ecranului;
    * ca în jocuri, tragi mai târziu ieșind din el decât din fuga obișnuită: 267 ms față de 117 ms (măsurat).
  * **Alunecarea** (C sau Ctrl din fugă; în jocuri pornește tot doar din sprint):
    * pe șold, ~0,9 s (pe ud ~1 s, pe zăpadă ~1,4 s), frânată de frecare: ~0,45 g pe iarbă și asfalt, ~0,32 g pe ud, ~0,14 g pe zăpadă. Panta te împinge mai departe la vale și te oprește mai repede la deal;
    * camera coboară la ~0,85 m și se înclină ~4°, iar arma se înclină și ea. Simți asperitățile terenului în cameră;
    * măsurat pe pajiștea de lângă cruce: din fuga de 6,2 m/s pornești cu 6,8 m/s și aluneci 4,2 m în 0,92 s, ieșind cu 3,1 m/s. Pe iarbă udă aluneci 5,1 m în 1,0 s, pe zăpadă 7,7 m în 1,4 s, iar la vale (panta de ~5% a pajiștii) 4,8 m;
    * poți trage și ochi din ea. Dacă ochești în alunecare, intri singur în Tac-Stance (ca în MWIII);
    * **anularea alunecării** (slide cancel, MWIII, MW4): Shift în timpul ei. Te ridici și fugi mai departe; Shift de două ori te ridică direct în sprint tactic, fiindcă alunecarea nu-i consumă respirația;
    * **săritura din alunecare:** Space, după primele 0,15 s (și MW4 a mărit întârzierea asta). Viteza se păstrează.
  * **Alunecarea pe spate** (Supine Slide, nou în MW4: „double-tap the slide”):
    * C apăsat de două ori din fugă. Alunecarea e mai lungă (~1,35 s) și mai joasă și se termină pe spate, cu ochii la ~0,42 m;
    * pe spate poți privi de jur împrejur, ochi și trage. Ochirea e mai lentă, ca în MW4;
    * Space, C sau Shift te ridică în ~0,6 s;
    * măsurat: 4,9 m în 1,3 s, cu ochii coborând la ~0,5 m, apoi culcat la 0,42 m. După 0,1 s de ochire, arma e la jumătatea drumului spre cătare, față de trei sferturi în picioare. Te ridici în 0,62 s.
  * **Tac-Stance** (MWIII):
    * V cât ții clic dreapta (combinația implicită din MWIII pe PC) sau Z oricând;
    * arma se înclină ~45° spre mijloc, puțin mai jos și mai departe decât la ochire;
    * dispersia e la jumătate față de tragerea de la șold. Mergi aproape ca de la șold (−12%, față de −40% la ochire);
    * ieși din ea când dai drumul la clic dreapta (dacă ai intrat cu V), când fugi, sau cu Z.
  * **Lovitura cu pistolul** (V, fără ochire; tasta implicită de corp la corp în CoD pe PC):
    * pistolul pleacă din dreapta spre stânga, iar mâna stângă se ia de pe el;
    * lovitura vine la 0,17 s, cu rază de ~1,25 m: o țintă cade, un zid, un copac sau o mașină dau o bufnitură.
  * **Inspectarea armei** (I, tasta din MWII):
    * ~3,5 s: arma întoarsă pe partea stângă, apoi un press check (închizătorul tras ~1 cm ca să vezi cartușul din cameră), apoi partea dreaptă;
    * ochitul, focul, fuga, alunecarea sau reîncărcarea o întrerup.
  * **Fără fugă cu arma la ochi:** ochirea sau trăgaciul ținut opresc fuga, ca în jocuri.
  * **Poligonul de pe pajiștea de lângă cruce** (`src/range.js`):
    * **Unde:** o linie de tragere (o grindă de lemn pe iarbă) la 9 m de cruce, spre nord-nord-vest (340°), în sus pe pajiște:
      * terenul urcă ~5%, iar marginea pădurii e la ~75 m, ca parapet;
      * e departe de drumeagul de peste deal, care trece pe lângă cruce prin est;
      * e departe și de luminișul scenei de noapte (~115 m spre vest-nord-vest).
      * culoarul e cosit (iarba de ~10–20 cm, fără flori), ca la un poligon adevărat; în rest pajiștea rămâne cu iarba ei înaltă.
    * **6 ținte pop-up la 7–28 m**, staggered ca să nu se acopere una pe alta:
      * siluete E-type din plastic oliv, ca ale armatei, ~50 × 100 cm, pe ridicătoare îngropate în pământ (din V90: se ridică doar cu pistolul în mână, mai jos);
      * cad pe spate după un glonț în cap sau trei în corp (gâtul se socotește la cap, ca în jocuri);
      * după 3,5 s motorul le ridică la loc;
      * găurile rămân în plastic;
      * nu treci prin ele cât stau ridicate.
    * **3 plăci de oțel AR500**, albe, de 20, 25 și 30 cm, la 15, 25 și 35 m:
      * atârnă în lanțuri de o bară pe doi stâlpi de lemn, iar cadrul stă tot pe un ridicător;
      * fiecare glonț le leagănă după impulsul lui (9,5 g × 295 m/s ≈ 2,8 N·s), cu momentul de inerție al discului: placa de 30 cm (7 kg), lovită de la 35 m, se leagănă ~15°;
      * sună „ding” după zborul glonțului și drumul sunetului înapoi, cu modurile unui disc liber de oțel de 10 mm (~816 Hz × (25 cm/diametru)², apoi 1,73×, 2,33×, 3,9×, 4,1×), ~1–2 s;
      * plumbul lasă stropi gri pe ele.
    * Gloanțele ajung la ținte când trebuie (după timpul de zbor). Hitmarkerul și sunetul vin în acel moment, nu la apăsarea trăgaciului.
  * **HUD-ul, ca în jocurile noi:**
    * **hitmarker:** patru linii scurte pe diagonale, albe la lovitură, roșii la eliminare, mai mari pentru cap. Fiecare are sunetul lui: un „tic” la lovitură, unul mai greu la eliminare, cu un clinchet la cap;
    * **punctaj lângă cruce:** +100 ELIMINARE, +50 LOVITURĂ ÎN CAP, +50 DE LA DISTANȚĂ (de la ~22 m), +50 UN GLONȚ, O ELIMINARE, DUBLĂ / TRIPLĂ ELIMINARE (în 3 s);
    * **medalii** sus, **kill feed** pe stânga („TU ▸ GLOCK 18 ▸ ȚINTA 3 · 18 m · în cap”);
    * **sub punct:** „MUNIȚIE PUȚINĂ”, „[R] REÎNCARCĂ”, „FĂRĂ MUNIȚIE”;
    * **statistica poligonului** sub muniție: doborâte, precizie, în cap, XP.
  * **Pe telefon:**
    * butoane noi Tac, Lovește și Inspect. Butoanele armei stau acum pe două coloane, lângă cele principale, cu Foc și Ochește jos, sub degetul mare. Înainte stăteau deasupra celor principale și, pe un telefon ținut orizontal, ajungeau peste „Meniu”;
    * contorul de muniție urcă sus, în dreapta, sub „Meniu”: jos, în dreapta, stătea sub butoane;
    * Fugi de două ori: sprint tactic;
    * Jos din fugă: alunecare; de două ori: pe spate.
  * **Ce n-am pus, și de ce:**
    * omnimovement-ul din BO6 și BO7 (sprint, alunecare și plonjon în orice direcție): fuga de aici merge oricum în orice direcție, dar plonjonul cere tot corpul animat;
    * wall jump-ul din BO7 și cățăratul peste obstacole din MW4 (mantle): cer detectarea marginilor fiecărui obiect din lume;
    * atuurile și seriile de eliminări.
  * **Surse:**
    * [Call of Duty: ghidul de mișcare din BO6](https://callofduty.com/guides/blackops6/training/call-of-duty-guides-black-ops-6-multiplayer-training-movement);
    * [Call of Duty Wiki: Tactical Sprint](https://callofduty.fandom.com/wiki/Tactical_Sprint);
    * [GameWith: Tac Stance în MW3](https://gamewith.net/cod-mw3/42432) și [ONE Esports: Tac Stance](https://www.oneesports.gg/call-of-duty/tactical-stance-how-to-use-mw3-wz/) (ADS + V);
    * [Twinfinite: Tac Stance la ochire în alunecare](https://twinfinite.net/call-of-duty/how-to-turn-off-tac-stance-in-modern-warfare-3-mw3/);
    * [Gfinity: inspectarea armei în MWII](https://www.gfinityesports.com/guides/modern-warfare-2-how-to-inspect-weapon) (tasta I);
    * [Dexerto: mișcarea din MW4](https://www.dexerto.com/wikis/modern-warfare-4/movement-changes/) (Supine Slide, fără omnimovement);
    * [MP1st: MW4 scoate sprintul tactic implicit](https://mp1st.com/news/modern-warfare-4-beta-feedback-remove-tactical-sprint-default-increased-ttk) și [Destructoid: patch-ul betei MW4](https://www.destructoid.com/mw4-beta-weekend-2-patch-notes/);
    * [Insider Gaming: slide cancel în MW4](https://insider-gaming.com/modern-warfare-4-will-not-feature-omnimovement-but-does-have-slide-canceling/);
    * [Dexerto: atuul Tac Sprinter din BO7](https://www.dexerto.com/wikis/black-ops-7-guides-walkthrough-tips/equipment/tac-sprinter/);
    * [SteelSeries: tastele din BO6](https://steelseries.com/blog/best-pc-keybinds-for-black-ops-6-multiplayer-1187) (Shift: sprint / sprint tactic, V: corp la corp).
    * Culorile hitmarkerului (alb lovitură, roșu eliminare) sunt convenția larg folosită; n-am găsit o confirmare oficială de la Activision pentru fiecare joc.
* **Mâna și arma nu mai tremură când rotești privirea (V88)** (`src/weapon.js`):
  * **Cauza, măsurată:** legănarea armei (arma rămâne puțin în urma privirii când o rotești) folosea direct pasul privirii din fiecare cadru. Mișcările mouse-ului sau ale degetului ajung însă neregulat în cadre: două într-unul, trei sau niciunul în următorul, iar cadrele nu durează nici ele exact la fel. Arma și mâinile tremurau astfel de la un cadru la altul. La o rotire rapidă se loveau și de o limită dură, apoi reveneau brusc.
    * Măsurat la o rotire a privirii stânga–dreapta și sus–jos (până la ~4 rad/s), la 60 FPS: capătul armei tremura ~0,35° cu mouse-ul și ~0,43° pe touch (până la 1,1–1,3° într-un cadru), adică 7–8 pixeli la 1080p. Mâna tremura ~0,11–0,14°.
  * **Acum:** legănarea e o mișcare cu inerție:
    * pornește de la viteza de rotire a privirii, netezită pe ~50 ms, ca neregularitățile intrării să nu mai conteze;
    * arma rămâne în urmă cât ~55 ms din rotire, cel mult ~0,11 rad, atinși treptat, nu printr-un opritor;
    * o urmărește un arc amortizat critic, fără oscilații, calculat exact, deci identic la orice FPS.
  * **Măsurat după:**
    * tremuratul capătului armei e ~0,12° cu mouse-ul, pe touch și cu o intrare perfect lină, deci intrarea nu mai contează; restul vine doar din durata inegală a cadrelor din test;
    * tremuratul mâinii a scăzut de la ~0,11–0,14° la ~0,04°;
    * amplitudinea legănării e aceeași la 30, 60 și 144 FPS (5,8–5,9°), cu ~25% mai calmă decât înainte.
* **Mâinile refăcute, în mănuși tactice ca în clipul tău (V87)** (`src/handgeo.js`, `src/hand.js`, `src/weapon.js`):
  * **Umflătura de la încheietură, scoasă la cauză:**
    * capătul rotunjit al antebrațului ieșea prin dosul palmei, ca o bilă. Antebrațul, pus de cinematica brațului de la umăr, intra în mână cu 44° (stânga) și 62° (dreapta) abatere față de încheietura sculptată, iar la ochire, la alergare și la reîncărcare cu până la 107°;
    * acum antebrațul e întors spre axa manșetei mănușii, până la cel mult ~13° abatere: încheietura se îndoaie în manșetă. Cotul și umărul se mută după el, în afara ecranului;
    * mâna stângă e rotită pe încărcător (−107°) și pe închizător (+26°), ca încheietura ei să stea în linie cu brațul;
    * măsurat în toate pozițiile (stând, ochind, alergând, lângă zid, pe toată reîncărcarea): îndoirea maximă e ~13°.
  * **Mănușa e sculptată peste mână, nu doar vopsită:**
    * material sintetic negru, căptușit (~1,7 mm peste mână), fără unghii;
    * pernuțe de cauciuc mulat pe dosul primelor două falange ale fiecărui deget, perforate, ca în clip;
    * o bandă de cauciuc moletat peste cele patru încheieturi ale degetelor;
    * manșeta: un tub căptușit în jurul încheieturii, lung de ~5 cm, cu capătul drept (nu rotund: antebrațul iese din el) și tiv la margine. Are o clapă cu arici lată de 2,9 cm, mai groasă cu 2,6 mm, cu cusătură de jur împrejur;
    * un inel metalic (D-ring), cusut pe manșeta mănușii drepte, pe partea degetului mic, ca în clip;
    * tricot cu dungi pe degetul mare și pe lateralele degetelor, un panou de plasă pe dosul palmei spre degetul mic, cusături pe dosul palmei, în jurul pernuțelor, al benzii și la manșetă.
  * **Materialele:**
    * țesătura: neagră-cărbune (tonul reglat după clip, în lumina zilei din joc), cu fibre fine, câteva puncte care prind lumina și un luciu moale la margini;
    * cauciucul pernuțelor: gri închis, mai neted, cu găurile mai închise;
    * tricotul are dungi de 1,5 mm, iar ariciul e mat și scămoșat;
    * modelele sunt reliefuri de câteva zecimi de milimetru. Acolo unde ar fi mai fine decât pixelii, se estompează, ca să nu facă moar.
  * **Antebrațele** rămân goale (tricou), ca în clip, și ies din manșete. Mâinile de la volan au rămas cum erau, fără mănuși.
* **Glock-ul ca în clipul tău (V86)** (`src/weapon.js`, `src/hand.js`): clipul tău a fost măsurat cadru cu cadru (60 de cadre pe secundă), iar arma îl urmează.
  * **Cum e ținută:** în mijlocul ecranului, puțin sub linia privirii, cu ambele mâini, înclinată câteva grade spre dreapta, ca în Call of Duty-urile moderne. Spatele închizătorului stă unde e și în clip (~54 % din lățime, ~61 % din înălțime). Când alergi, arma rămâne vizibilă jos, înclinată (înainte ieșea din ecran).
  * **Reîncărcarea (R), după clip:**
    * arma urcă în dreapta mijlocului, întoarsă pe o parte, cu țeava în sus și spre stânga și partea stângă spre tine (~0,18 s);
    * mâna stângă prinde baza încărcătorului și îl trage afară de-a lungul mânerului (0,28–0,43 s), coboară cu el, îl pune la centură și ia unul plin;
    * revine, îl introduce și îl împinge până intră (1,15–1,28 s), iar arma tresare;
    * mâna stângă se întoarce pe mâner (~1,5 s), iar arma e din nou în centru la 1,8 s;
    * **pe gol** (~2,15 s): încărcătorul gol cade singur (rămâne pe jos), apoi la fel, plus armarea închizătorului.
  * **Reculul, măsurat pe clip:**
    * cadrul focului arată închizătorul în spate și tubul care zboară;
    * apoi arma sare în mâini, rotită în jurul mâinilor, nu al țevii: ~12–15° în sus, puțin spre stânga și răsucită, și ~3 cm spre tine;
    * atinge vârful la ~32 ms și dispare în ~90 ms, ca în clip; mișcarea e aceeași la orice FPS;
    * ochind, reculul e de ~2,5 ori mai mic;
    * în rafală, fiecare cartuș o ridică mai puțin (mâinile o țin apăsat), dar arma tremură vizibil, iar privirea urcă.
  * **Mănuși tactice negre** (refăcute în V87, vezi mai sus):
    * material textil mat, cu țesătură fină;
    * pernuțe peste încheieturile degetelor, cute mai închise și vârfurile degetelor acoperite;
    * manșeta peste încheietura mâinii, din același material;
    * antebrațele rămân goale (tricou).
  * **Tubul și fumul, la orice câmp vizual (reparat):** în modul de câmp vizual „natural” (îngust, implicit), tubul aruncat și fumul de la țeavă apăreau de câteva ori mai mari decât arma (de ~4 ori la 14°), iar tubul ieșea din ecran într-un cadru. Arma se desenează cu lentila ei, dar ele nu. Acum tubul zboară prin aceeași lentilă ca arma cât timp îl vezi, apoi cade în lume la mărimea lui reală. Fumul are și el mărimea potrivită. Verificat: la 14° și la 55° tubul, fumul și flacăra arată la fel lângă armă.
  * **Flacăra:** în clip e un pistol fără amortizor, cu flacără mare la țeavă la fiecare foc. Glock-ul tău are amortizor, care stinge flacăra. Doar primul foc după o pauză (peste ~2 s) face o scurtă flacără portocalie în jurul capătului amortizorului, timp de 2 cadre: aerul rămas în amortizor arde gazele (efectul real, numit „first round pop”). Următoarele cartușe lasă doar un mic fum.
* **Harta care nu se desena la calitatea Înaltă și Ultra (reparat în V85)** (`src/campfire.js`, `src/geo/terrain.js`, `src/main.js`):
  * **Ce se vedea:** la calitatea Înaltă (implicită pe calculatoarele cu 8 sau mai multe fire de execuție) și la Ultra, harta nu apărea: lipseau terenul, drumurile, casele și mașinile, deși te puteai mișca.
  * **Cauza 1 (din V82):** focul de tabără are la aceste calități o umbră proprie (o lumină punctiformă), desenată doar noaptea, când arde. Ziua harta ei de umbră nu exista încă, iar three.js r186 pune în locul ei o textură goală de alt tip. Placa video respinge atunci orice desen al materialelor luminate („Mismatch between texture format and sampler type”), adică aproape tot. Măsurat în test, la Înaltă: sute de desenări respinse pe cadru (asfalt, borduri, pietriș, metal, iederă…); la Medie, zero. Acum umbra focului are o hartă desenată din primul cadru, ca soarele, raza lunii și lanterna. După reparație: zero desenări respinse.
  * **Cauza 2:** materialul terenului avea nevoie de 17 texturi simultan la Înaltă: 12 proprii plus câte una pentru fiecare lumină cu umbră. Majoritatea plăcilor video dau WebGL doar 16, iar peste această limită shaderul nu se leagă și terenul nu se desenează. În testele mele, randarea software dă 32, de aceea problema nu apărea acolo. Am reprodus-o emulând o placă de 16 unități: versiunea publicată nu putea lega shaderul terenului.
    * **Reparat:** cele trei texturi de detaliu ale terenului (iarba, pământul, pietrișul) sunt acum straturile unei singure texturi-tablou, deci terenul are 10 texturi proprii. La Înaltă ajunge la 15, sub limită.
    * **Plasă de siguranță:** la pornire, jocul citește limita reală a plăcii video și, dacă tot s-ar depăși, renunță întâi la umbra focului de tabără, apoi la cea a razei lunii, apoi la cascadele îndepărtate ale umbrei soarelui. Dacă totuși un shader nu se leagă pe placa ta, renunță la încă o umbră și reîncearcă.
* **Glock 18 cu amortizor, în bandă albă de iarnă (V85)** (`src/glock.js`, `src/weapon.js`, `src/hand.js`, `src/handgeo.js`, `src/driver.js`, `src/input.js`, `src/player.js`, `src/audio.js`, `src/main.js`):
  * **Unde e:** pe placa de beton a crucii de pe deal, în partea dreaptă, între două picioare ale crucii. Stă culcat pe o parte, cu trei încărcătoare de rezervă alături. Când ajungi lângă el (sub ~2 m), apare „E — ia Glock 18-ul…”; cu E îl iei, împreună cu încărcătoarele.
  * **Modelul**, la dimensiunile reale ale lui Glock 18 (cadrul Gen 3):
    * închizător de 186 mm, țeavă de 114 mm cu capătul filetat, mânerul înclinat la 22°, lat de 32 mm;
    * amortizor de 9 mm (34 mm diametru, 170 mm lungime) și încărcătorul lung de 33 de cartușe, care iese ~9,5 cm sub mâner;
    * maneta selectorului de foc în spatele închizătorului, pe stânga (specifică lui Glock 18), fereastra de evacuare pe dreapta, striațiile din spate;
    * ochitoarele Glock: înălțătorul cu crestătură (3,8 mm) și conturul alb în „U”, cătarea (3,4 mm) cu punctul alb. Când ochești, punctul cătării stă în „U”, cu vârful cătării la nivelul înălțătorului.
  * **Banda albă, ca un camuflaj de zăpadă:** mânerul, cadrul, amortizorul, încărcătoarele și jumătatea din față a închizătorului sunt înfășurate în bandă textilă albă de 25 mm, cu ușoară suprapunere. Se văd țesătura, marginea ridicată a fiecărei spire, cu umbra ei fină, cutele benzii și puțină murdărie de la mâini. Ochitoarele, fereastra de evacuare și comenzile au rămas neacoperite, ca la o armă reală înfășurată pentru iarnă.
  * **Funcționează ca un Glock 18:**
    * **clic stânga** trage. În modul automat trage rafală cât ții apăsat, 1200 de cartușe pe minut (cadența reală a lui G18, exact 3 cadre pe cartuș la 60 FPS; restul se poartă de la un cadru la altul); în modul foc cu foc, un cartuș la fiecare apăsare;
    * **X** comută selectorul (AUTOMAT / FOC CU FOC). Maneta de pe închizător se mișcă și ea, cu un mic gest al armei;
    * încap 33 de cartușe în încărcător plus unul pe țeavă, iar rezerva e de 99. După ultimul cartuș, închizătorul rămâne blocat în spate, ca la arma reală;
    * cartușele: 9 mm subsonic (147 grain, ~295 m/s, muniția folosită cu amortizor). Fiecare glonț își zboară traiectoria, cu gravitația, cadru cu cadru, până la ce întâlnește:
      * pământul: un nor de praf și o urmă;
      * zidurile și casele: un nor de tencuială și o gaură;
      * trunchiurile: scoarță;
      * mașinile și oțelul crucii: scântei;
      * zăpada: un nor alb;
    * sunetul impactului vine de acolo, cu întârzierea zborului glonțului și a sunetului înapoi (343 m/s);
    * tubul fiecărui cartuș iese pe dreapta, se rostogolește, ricoșează pe jos (se aude) și rămâne acolo ~40 s;
    * la fiecare foc: închizătorul zboară înapoi (~12 ms) și revine (~30 ms), deci un ciclu complet în cele 50 ms dintre două cartușe, vizibil pe 2–3 cadre. Arma sare în mâini (din V86 ca în clipul tău, vezi mai sus), iar privirea urcă și revine parțial. Amortizorul scoate un mic fum. Rafala se împrăștie mai mult cu cât trage mai mult, iar în mers sau în săritură e mai puțin precisă.
  * **Ochirea (clic dreapta):** arma vine în fața ochiului, cu cocoașa înălțătorului pe linia privirii. Imaginea se strânge cu ~20 %, mergi mai încet, iar recul și împrăștierea scad. Când nu ochești, apare o cruce de țintire (4 linii) care se deschide după cât de împrăștiat trage.
  * **Reîncărcarea (R), în stilul Call of Duty 4 Modern Warfare:**
    * **cu cartuș pe țeavă** (~1,8 s): din V86, ca în clipul tău (vezi mai sus): mâna stângă scoate încărcătorul și îl pune la centură, apoi aduce unul plin;
    * **pe gol** (~2,15 s): încărcătorul gol cade (rămâne pe jos, cu sunet), mâna stângă aduce unul plin, apoi arma se întoarce cu partea de sus spre tine, iar mâna stângă prinde închizătorul pe deasupra, îl trage și îi dă drumul, ca să intre primul cartuș pe țeavă;
    * **prima oară când îl iei**, mâna stângă armează închizătorul;
    * pe gol, clic stânga face „clic” și pornește singur reîncărcarea, dacă mai ai încărcătoare.
  * **Mâinile și brațele tale** (aceleași mâini și antebrațe musculoase ca la volan, V75–V76; din V86 în mănuși tactice negre), sculptate acum într-o priză reală de pistol, cu ambele degete mari înainte:
    * **dreapta** ține mânerul sus, cu pielea dintre degetul mare și arătător sub coada cadrului. Arătătorul intră în apărătoare, cu buricul pe trăgaci, iar degetul mare stă înainte pe partea stângă a cadrului, sub închizător;
    * **stânga** acoperă vârfurile degetelor drepte. Degetele ei înconjoară fața mânerului peste cele ale dreptei, cu arătătorul sub apărătoarea trăgaciului, iar degetul ei mare stă înainte pe lateral, sub cel drept;
    * pentru încărcător și pentru armare, mâna stângă se deschide și ia altă formă;
    * pozele degetelor au fost potrivite numeric pe model, la milimetru, apoi verificate din patru unghiuri;
    * brațele urmează mâinile prin cinematică inversă (umăr, cot, încheietură);
    * arma se leagănă în mers, rămâne puțin în urmă când întorci privirea și „respiră” când stai.
  * **Q** pune arma deoparte și o scoate din nou. Când alergi (Shift), arma e ținută în jos și nu trage; lângă un zid, se ridică spre tine ca să nu treacă prin el; în mașină dispare.
  * **Cum se vede arma pe orice ecran:** câmpul vizual „natural” al jocului poate fi îngust (~25–35°), iar un pistol la 30 cm de ochi ar umple ecranul. Arma și mâinile se desenează, ca în toate jocurile cu armă la persoana întâi, cu un câmp vizual al lor (~55°), fără să se schimbe locul lor în lume. Netezirea marginilor (TAA) le urmărește propria mișcare, așa că nu lasă dâre.
  * **Ce nu face:** gloanțele trec prin oameni și animale, care nu sunt ținte. Focul nu se vede la celălalt jucător în multiplayer. FPS-ul pe o placă video reală nu l-am măsurat.
* **Peugeot 508 de la poartă, reglat la cerere pentru 500 km/h**: model de putere constantă (1400 W/kg, aderență limitată la 1,43 g), rezistență aerodinamică pentru o viteză naturală de 580 km/h și limitator electronic la 500 km/h; cutie cu 8 trepte (schimbă la 70, 125, 185, 250, 320, 390, 450 km/h), frâne de 1,4 g. Virajul: aderență de 3,2 g plus apăsare aerodinamică ce crește cu pătratul vitezei (+1,6 g la 500 km/h), deci raza minimă e ~24 m la 100 km/h, ~90 m la 200, ~190 m la 300 și ~410 m la 500 km/h (înainte: 45 / 180 / 410 / 1130 m); direcția e progresivă (virajul complet se atinge în 0,16 s la viteze mici și 0,35 s peste 300 km/h, revine la centru în 0,15 s), ca o apăsare scurtă să dea doar o corecție fină; virajul strâns costă puțină viteză (frecarea anvelopelor), iar mașina se înclină puțin (suspensie rigidă). Măsurat în joc (pas fix de 60 Hz, pe DN1): vezi tabelul din mesajul de livrare. La viteză mare fizica face sub‑pași de ≤ 0,8 m (nu trece prin ziduri), camera urmărește mai strâns și unghiul de vedere se lărgește până la ~90°. Celelalte mașini au rămas neschimbate. Locuri drepte pentru viteză: DN1 spre vest de Câmpina (~1,8 km drept în hartă) și Strada Pietriș (1,2 km).
* **ATV-ul de pe dealul crucii (V59)** (`src/atv.js`): un ATV 4×4 de 500 cm³, roșu, parcat pe un loc aproape plan la 8–17 m de cruce (în lista de locuri: „ATV — ATV-ul de pe dealul crucii”; **F** urcă, **V** schimbă între camera din spate și privirea pilotului, pilotul se vede doar din spate).
  * **Modelul**: cadru din țeavă, motor cu aripioare de răcire, carcasa variatorului CVT, scut sub motor, toba de eșapament, suspensie independentă cu brațe duble și amortizoare cu arc, aripi cu căptușeală neagră, podele cu striații, far și stopuri, portbagaje față și spate, bara de protecție cu troliu, cârma cu mânere, apărători de mâini și manete (se rotește cu roțile), anvelope de teren cu crampoane (22 × 2 rânduri), jante; pilotul are geacă, pantaloni, cizme, mănuși și cască cu vizor.
  * **Pe zăpadă**: aderența scade mult mai puțin decât la mașini (crampoane, tracțiune 4×4), se afundă de ~3 ori mai puțin (anvelope late, cu presiune mică pe sol), urcă pantele cu forța gravitației luată din panta reală (încetinește la urcare, accelerează la coborâre), viteza maximă ~80 km/h. Lasă urme în zăpadă după ecartamentul și lățimea roților lui și ridică pulbere de zăpadă din roți.
  * Pe **viscol** (tasta **T**) se merge cum ai cerut: din dealul crucii, cu vizibilitate de câteva sute de metri.
* **Mercedes-Maybach GLS 600 negru (V61)** (`src/maybach.js`): pe ulița de peste dealul crucii (OSM way 198810461), imediat după scena din clipul IMG_0725. Drumeții se opresc în vârful pantei, la 907–918 m de Strada Măgurii; mașina e parcată ~35 m mai încolo, la 875 m, pe coborârea spre cruce, cu fața spre ea. Stă pe marginea dreaptă a asfaltului, pentru că acostamentul cade acolo abrupt spre poiană; pe ulița de 4,5 m mai rămân 2,5 m de trecut. Locul e ales automat între 852 și 890 m: fără înclinare laterală (panta drumului în lung e normală pentru o mașină parcată), cu cât mai puține trunchiuri. Pe ~3,6 m în jurul ei pădurea nu mai pune copaci, tufe sau lemn mort. În lista de locuri: „Maybach”; **F** urcă.
  * **E facelift-ul din 2023**, vândut ca GLS 600 (actualizarea din iulie 2026 se numește GLS 680), la dimensiunile reale: 5,205 m lungime, 2,03 m lățime, 1,838 m înălțime, 3,135 m între axe.
  * **Fața**: grila Maybach cu ramă cromată, bare verticale fine cromate și inscripția MAYBACH; steaua în picioare pe capotă; farurile MULTIBEAM LED (lumina de zi pe margine, modulele LED, semnalizarea); prizele de aer cu modelul Maybach în ramă cromată; scutul de jos cromat.
  * **Lateral**: crom în jurul geamurilor, emblema Maybach pe stâlpul C, mânere cromate, treptele electrice strânse sub prag, ornament cromat pe prag; jante forjate de 22″ cu 20 de spițe subțiri, pe anvelope 285/45 R22 față și 325/40 R22 spate. Anvelopele au flancuri reale, iar janta se vede adâncită în ele.
  * **Spatele**: stopurile facelift-ului, cu trei blocuri orizontale de lumină; ornamentul cromat dintre ele, steaua, evacuările integrate în bară cu rame cromate, ornamentul cromat al difuzorului, eleronul cu a treia lampă de frână.
  * Vopsea negru obsidian metalizat; interior bej din piele nappa, cu lemn, cele două ecrane MBUX sub o singură sticlă și cele două scaune separate din spate, cu consola dintre ele (V68: `src/interior.js`).
  * **Merge ca cel real**: V8 biturbo de 4,0 l, 410 kW (557 CP) plus EQ Boost pe 48 V, ~2,8 t, tracțiune 4MATIC, cutie 9G-TRONIC cu 9 trepte. Verificat în simulare, cu același cod ca în joc:
    * 0–100 km/h în 4,92 s (oficial 4,9 s), 0–200 km/h în 18 s;
    * viteza limitată la 250 km/h;
    * frânare 100–0 în 35,7 m;
    * aderență laterală de 0,86 g;
    * în viraj caroseria se înclină doar ~1°, ca pe suspensia pneumatică E-ACTIVE BODY CONTROL.
  * **Surse**: comunicatul Mercedes-Benz din aprilie 2023 (grila cu bare verticale cromate și inscripția Maybach, prizele cu modelul Maybach și ramă cromată, noua jantă forjată de 23″ opțională) și datele tehnice X167 (dimensiuni, 557 CP, 0–100 în 4,9 s, 250 km/h).
* **Pădurile, refăcute (V60)** (`src/geo/broadgen.js`, `src/geo/forestfloor.js`, `src/textures.js`):
  * **Copacii foioși cresc dintr-un schelet de ramuri**, nu mai sunt un stâlp sub o minge de frunze:
    * trunchiul se subțiază treptat, e puțin strâmb și se lățește la bază (la fag cu contraforți);
    * la fag și la carpen trunchiul urcă prin coroană; la stejar și la salcâm se desface la baza coroanei în câteva crengi groase;
    * ramurile principale ies în spirală (137,5°), mai lungi unde coroana e mai lată, cu unghiul speciei (la fag urcătoare, la stejar întinse), și se curbează în sus spre lumină; din ele pornesc ramuri secundare;
    * frunzișul stă în ciorchini la capetele ramurilor, deci coroana are goluri și cer printre crengi;
    * copacii crescuți în pădure păstrează pe trunchi cioturile ramurilor de jos uscate;
    * fiecare specie are 3 variante.
  * **Scoarța fiecărei specii**:
    * fagul: netedă, gri-argintie, cu pete de licheni, riduri fine orizontale și „ochii” lăsați de ramurile căzute;
    * carpenul: gri mai închis, cu trunchiul canelat ca un mușchi încordat;
    * gorunul: gros, brăzdat vertical, cu muchiile rupte în cruce;
    * salcâmul: o rețea de creste împletite, roșcată în crăpături;
    * mesteacănul: alb, cu lenticele negre.
  * **Frunzele fiecărei specii**, desenate frunză cu frunză pe lăstari, alternativ, ca pe crenguța reală:
    * fagul: ovale, cu marginea ondulată și 7–9 perechi de nervuri;
    * carpenul: ascuțite, dublu dințate, cu ~12 perechi de nervuri pliate;
    * gorunul: lobate, strânse la vârful lăstarului;
    * câteva frunze încep să se îngălbenească (sfârșit de septembrie).
  * **Solul pădurii, în toate pădurile din jurul tău** (până acum doar pe dealul crucii):
    * covor de frunze moarte, sub molizi ace închise la culoare, crenguțe și ramuri căzute;
    * stratul de ierburi după lumina care ajunge jos: aproape nimic sub fag, rogozuri și ierburi sub stejar și salcâm;
    * ferigi la umbră și pe versanții reci, mure în luminișuri și la margini, puieți ai speciei arboretului;
    * **lemn mort ca într-o pădure gospodărită din Carpați**: cioate tăiate (cu tăietura netedă), trunchiuri căzute, mai des așezate de-a curmezișul pantei și cu mușchi pe partea de sus, iar din loc în loc câte un copac uscat în picioare, cu vârful rupt și ciuperci iască pe el;
    * **bolovani** de gresie unde panta e mare.
    * Trunchiurile căzute, cioatele mari, copacii uscați și bolovanii mari te opresc (și pe animale).
    * Culoarea solului de sub păduri nu mai e luată din satelit (acolo se văd coroanele): e cea a frunzelor moarte.
  * **Lizierele**: copacii de margine au crengi și frunze până jos, iar pe o fâșie de la margine cresc alun, păducel, corn și porumbar.
  * **Performanță**: în jurul tău, pe o rază de ~75–110 m, copacii sunt modelele întregi; mai departe se desenează varianta ușoară (aceeași coroană, mai puține crengi), apoi imaginile pre-randate, ca înainte.
* **Animalele pădurii (V60)** (`src/beasts.js`, `src/gait.js`, `src/wildlife.js`):
  * **Speciile**, la mărimea celor din Carpați:
    * vulpea roșcată: ~38 cm la greabăn, ~6 kg; gâtul și pieptul albe, „ciorapi” negri, coada stufoasă cu vârful alb;
    * lupul cenușiu: ~75 cm, ~40 kg; gri-maroniu, cu șa închisă pe spate, burta și picioarele deschise;
    * mistrețul: ~85 cm, ~90 kg; negru-cafeniu, cu creasta de peri pe greabăn, râtul cu disc și colți. **Purceii din anul acesta** sunt mai mici și maro-roșcați: la sfârșit de septembrie și-au pierdut deja dungile;
    * ursul brun: ~1,05 m la cocoașă, ~2 m lungime.
  * **Cum sunt făcute**:
    * fiecare animal e un singur corp sculptat, legat de un schelet de 19 oase: coloană, gât, cap, coada în două, iar fiecare picior în trei (umăr sau șold, cot sau genunchi, încheietură sau jaret). De aceea se îndoaie ca un corp viu, fără îmbinări rigide;
    * blana e în straturi de fire care stau lipite de piele când se mișcă; de la distanță, unde un fir e mai subțire decât un pixel, blana ia culoarea medie, fără „pistrui”.
  * **Mersul** se schimbă cu viteza, după mărimea animalului:
    * la pas, picioarele cad în ordinea reală: spate-stânga, față-stânga, spate-dreapta, față-dreapta;
    * la trap, în perechi diagonale (lupii trap în ritmul lor de ore întregi);
    * la galop, cu spatele care se strânge și se întinde;
    * picioarele se îndoaie din genunchi și din încheietură când se ridică.
  * **Comportamentul**, cum îl au în realitate:
    * vulpea își face rondul pe la margini; te observă de la ~45 m (mult mai de departe dacă ești în mașină), se oprește, se uită la tine și o ia la fugă spre pădure;
    * mistreții umblă în grup, cu râtul în frunze, grohăind; la ~40 m scroafa se oprește și adulmecă, apoi fuge toată turma în aceeași direcție, cu pufnetul de alarmă și guițatul purceilor;
    * lupii merg în șir, fiecare pe urmele celui din față; sunt cei mai sfioși: te observă de la ~85 m, se întorc și dispar. Noaptea, când stau, urlă în cor;
    * ursul umblă încet și caută de mâncare. Dacă te apropii pe jos la ~30 m, rămâne pe loc, pufnește și se îndepărtează la pas mare (mai repede decât mergi tu). Dacă alergi după el și ajungi sub ~18 m, face un atac de intimidare (se oprește la câțiva metri), apoi fuge și nu mai atacă așa o bună bucată de vreme, cum fac aproape întotdeauna urșii. De mașini nu se atinge: fuge;
    * un animal speriat rămâne cu frica în oase vreo două minute: te observă de mai departe și nu se mai oprește să se uite, fuge direct. Cine se retrage și e ajuns din urmă trece la fugă; când te-a pierdut, își vede de drum în partea opusă ție.
  * **Când și unde apar**:
    * apar doar unde harta are pădure (vulpea și pe pajiștile de lângă ea), la 70–180 m de tine, în spatele tău sau între copaci, și pleacă când te depărtezi;
    * mistreții, lupii și ursul sunt mai activi la amurg și noaptea, vulpea la orice oră;
    * în modurile cu zăpadă urșii hibernează;
    * ursul de pe dealul crucii din noaptea cu furtună a rămas cum era.
  * **Sunetele sunt sintetizate**: urletul în cor al lupilor, lătratul răgușit al vulpii, grohăitul, pufnetul și guițatul mistreților.
* **Păsările (V60)** (`src/birds.js`), ziua, nu pe ploaie:
  * șorecarul comun rotește în cercuri largi deasupra lizierelor și pajiștilor, la 40–120 m, cu aripile în V și câteva bătăi din când în când, și se aude „piii-ău”;
  * ciorile grive (gri cu negru, cioara obișnuită la noi) trec în stol de la pădure la câmp, coboară pe pajiști, merg și ciugulesc, și își iau zborul când te apropii;
  * gaițele sar din coroană în coroană (toamna ascund ghinda) și țipă la tine;
  * pițigoii trec în cârduri mici prin coroanele de la margine, cu zborul lor în salturi;
  * în pădure se aude din când în când o ciocănitoare pestriță bătând în trunchi.
* **Mașinile** sunt modelate parametric după profilele reale (E90, Corsa C, SUV, Logan, Sandero) — nu sunt modele comerciale scanate.
* **Interioarele tuturor mașinilor (V68)** (`src/interior.js`): fiecare model are habitaclul lui, construit pe aceeași caroserie și după fotografii ale interioarelor reale (BMW E90, Opel Corsa C, Peugeot 508, Renault Kangoo II, VW T5 — Wikimedia Commons — și poza ta 86, din Doblò). **V** în mașină trece pe privirea șoferului.
  * **Măsurat de la ochii șoferului**, ca la proiectarea unei mașini: punctul H al scaunului la 0,64 m sub ochi și 0,17 m în spate, centrul volanului ~0,57 m în față și ~0,27 m mai jos, înclinat 23–35° (mai culcat la dube), ceasurile la ~0,8 m, văzute prin partea de sus a volanului. Înălțimea ochilor vine din podeaua și plafonul fiecărui model: 1,13 m în BMW, 1,15 m în 508, 1,19 m în Corsa, 1,22–1,23 m în Logan/Sandero, 1,33 m în SUV, 1,36 m în Kangoo, 1,47 m în Doblò, 1,55 m în T5, 1,56 m în Maybach.
  * **Căptușeala caroseriei** (plafon, stâlpi, panourile ușilor) stă la 3–8 cm în interiorul tablei, cu garniturile negre în jurul geamurilor. Soarele intră doar prin geamuri, care nu mai aruncă umbră; plafonul și ușile umbresc interiorul. Prin geam, de afară, nu se mai vede prin mașină până de partea cealaltă.
  * **Planșa de bord**, în două tonuri, merge de la baza parbrizului până la genunchi și sub ea până la perete. Are fantele de dezaburire, gurile de aer laterale (rotunde sau dreptunghiulare, după model), torpedoul și ornamentul: nuc la BMW, aluminiu periat la 508, lemn la Maybach.
  * **Ceasurile mărcii** sunt pictate (scale, cifre, zona roșie, inele cromate, afișaje) și stau sub capota lor:
    * BMW: iluminare portocalie;
    * Corsa: cadrane argintii și afișajul de pe bord;
    * Kangoo și Sandero: trei cadrane;
    * 508 și T5: afișajul din mijloc;
    * Maybach: cele două ecrane MBUX sub aceeași sticlă.

    **Acele sunt reale**: urmăresc viteza și turația când conduci. Cadranele se aprind ziua doar cu acele; noaptea sau cu farurile aprinse se luminează tot.
  * **Navigația (V69)**: 508, SUV-ul și Maybach-ul (pe ecranul din dreapta al MBUX) o au pe ecranul lor. În celelalte mașini (BMW, Corsa, Logan, Sandero, Kangoo, T5, Doblò) apare telefonul tău cu navigația, prins pe gura de aer din mijloc, doar cât conduci tu mașina. Cu motorul oprit ecranul e negru.
  * **Fără semnal pe dealul Crucii (V69)**: pe tot dealul (crucea, pajiștile, pădurea, steagul) și pe toată ulița peste deal (1,3 km, cu locul scenei drumeților și Maybach-ul), oriunde ești la peste 150 m de o casă (ultimele case de pe Strada Măgurii sunt la ~280 m sub cruce). Cu orice mașină:
    * navigația arată **NO SIGNAL**, cu harta înghețată și întunecată în spate;
    * minimapa din colț arată purici și **NO SIGNAL**;
    * semnalul se pierde la ~1 s după ce intri în zonă și revine la ~3 s după ce ieși, ca la un GPS real;
    * dacă urci în mașină direct pe deal, navigația pornește deja fără semnal.
  * **Volanul** are spițele mărcii, airbagul cu sigla, coloana și manetele, și se rotește cu roțile.
  * **Consola centrală**: guri de aer, radio, butoanele climei, ecranul (508, SUV, Maybach). Maneta de viteze e manuală, automată (BMW, SUV) sau pe planșă (Kangoo, Doblò, T5). Mai are frâna de mână și cotiera.
  * **Scaunele sunt modelate**: pernă, laterale, spătar și tetieră pe tije. Bancheta din spate e așezată automat cât de în spate încape sub plafon, cu tetiere înalte sau joase după cât loc e. Mai sunt centurile pe stâlpii B, tapițeriile ușilor (cotieră, mâner, buzunar, difuzor, comenzile geamurilor), mocheta, pedalele, oglinda retrovizoare, parasolarele și plafoniera.
  * **Costul**: interiorul unui model se construiește o singură dată și e folosit de toate mașinile de același model. Se desenează doar la mașinile până la 16 m (prin geamurile fumurii nu se vede mai departe). Umbrele scaunelor și ale bordului le are doar mașina pe care o conduci; la celelalte doar plafonul și ușile umbresc interiorul.
    Măsurat în testul automat, pe aceeași mașină de test, V67 față de V68:
    * cele 117 mașini parcate se construiesc în 3,4 s în loc de 2,5 s, adică ~1 s în plus la încărcare;
    * în vederea 1, desenările scad de la 1 236 la 1 182, pentru că interiorul vechi se desena la toate mașinile vizibile;
    * triunghiurile cresc cu 0,8 % (5,03 → 5,07 milioane).
  * **Ce e aproximat**:
    * culoarea iluminării bordului e verificată doar la BMW (portocaliu); la celelalte e albă-neutră;
    * butoanele mici, cusăturile și grafica ecranelor sunt pictate, nu modelate.
* **Interioarele corectate și parbrizul real (V73)** (`src/interior.js`, `src/cars.js`):
  * **Stâlpii și parbrizul nu mai sunt ondulați.** Profilele caroseriei erau unite între puncte cu o curbă care încetinea la fiecare punct, așa că marginile parbrizului și ale stâlpilor ieșeau în valuri. Acum curba e o spline monotonă (Fritsch–Carlson): trece prin aceleași puncte, fără colțuri și fără să depășească valorile dintre ele. Se vede și pe capotă, care e mai netedă.
  * **Stâlpii A au panoul lor**: un ornament mulat de la marginea parbrizului până la geamul ușii, bombat ~2 cm spre interior, de la bord până în plafon. Înainte erau un tub subțire în fața unei benzi negre largi.
  * **Căptușeala** stă la 2,2 cm în interiorul tablei pe laterale și pe stâlpi și la ~6 cm sub plafon, deci garniturile negre de la geamuri sunt înguste. Ornamentul negru de afară (colțul de lângă oglindă, de sub stâlpi) e negru și pe dinăuntru.
  * **Parbrizul văzut din scaun** e un strat la 4 mm în interiorul sticlei, peste toată suprafața ei:
    * **banda ceramică neagră** de pe margini, ca la orice parbriz real: plină pe 6,5 cm sus, 8 cm jos și 3,2 cm pe laterale, apoi puncte într-o rețea hexagonală de 4,2 mm care se micșorează spre interior pe ~3,5 cm. Mai are pata din spatele piciorului oglinzii. Punctele mai mici decât un pixel se văd ca media lor, deci nu sclipesc;
    * **nuanța sticlei laminate**, puțin verzuie. Împreună cu geamul caroseriei lasă să treacă ~80–85 % din lumină;
    * **reflexia bordului** în sticlă: unghiul parbrizului trimite privirea în jos, pe planșă. Reflexia e cât de luminată e planșa: cu soarele care intră prin parbriz și cerul văzut prin el, după Fresnel pentru cele două fețe ale sticlei. Pe ea se văd fantele de dezaburire. În rest se reflectă habitaclul, slab;
    * se desenează doar când ești în scaun (V, sau pasager la prieten), în 2 desenări; din afară parbrizul rămâne cum era.
  * **Oglinzile exterioare** erau o cutie vopsită întoarsă cu fața spre ușă. Acum carcasa e lată și joasă, pe un picior negru la colțul ușii. Sticla e pe spatele carcasei, întoarsă ~11° spre șofer: din scaun vezi oglinda, nu carcasa.
  * **Parasolarele** sunt căptușite, cu colțuri rotunde, lungi cât încap sub plafon (de la piciorul oglinzii până la ~5 cm de stâlp). Au tija balamalei care intră în plafon la capătul dinspre ușă și clema de la capătul dinspre oglindă.
  * **Fără frunze în mașină**: o mașină parcată lângă un tufiș sau sub un copac avea frunzele lui în habitaclu, pe ușă și pe bord (se vedea la Peugeot-ul de la poartă). Acum frunzele nu se desenează în interiorul caroseriei mașinii în care ești, la volan sau ca pasager la prieten, cum nu apar nici picăturile și fulgii. Pe dinafară mașina rămâne în tufiș.
* **Oglinzile, ștergătoarele, praful de pe parbriz și tu la volan (V74)** (`src/mirror.js`, `src/driver.js`, `src/interior.js`, `src/cars.js`):
  * **Oglinzile arată ce e în spate.** Din scaun, retrovizoarea și cele două oglinzi laterale arată lumea cum o reflectă sticla lor spre ochii tăi: scena e randată din ochiul tău oglindit în planul sticlei, prin dreptunghiul sticlei (un tronc de piramidă asimetric cu sticla drept ecran, Kooima 2008). Planul apropiat e chiar sticla, deci carcasa și parbrizul nu intră în imagine. În retrovizoare se văd tetierele din spate, stâlpii și luneta, apoi drumul. Oglinda din dreapta e convexă, ca la mașinile europene (ECE R46), deci arată mai larg. Retrovizoarea reflectă ~80 % din lumină, cele laterale ~50 %.
    * **Costul și setarea.** Se randează câte o oglindă la două cadre, până la 200 m în spate; dincolo se vede relieful îndepărtat și cerul. Retrovizoarea primește jumătate din aceste randări, deci la 60 FPS are 15 imagini pe secundă, iar fiecare oglindă laterală 7,5. Merge pe Medie și mai sus. Măsurat în cockpitul Corsei, pe strada casei: o oglindă desenează ~390 de obiecte, adică în medie ~+8 % desenări pe cadru: 2 177 → 2 371 pe Medie, 2 460 → 2 662 pe Înaltă. Timpul cadrului crește cu ~7 % (în randarea software de test). O oglindă la fiecare cadru ar fi însemnat +16 % (2 460 → 2 852), așa că am ales una la două cadre. Din meniu, **Oglinzi: Simple** le întoarce la reflexia cerului, fără cost.
  * **Oglinzile sunt reglate ca de un șofer**, din poziția ochilor fiecărui model. Normala sticlei e la jumătatea unghiului dintre ochi și direcția spre care trebuie să privească: în oglinzile laterale, înapoi, la orizont, cu flancul mașinii la marginea dinăuntru; în retrovizoare, mijlocul lunetei.
  * **Ștergătoarele parcate** stau la baza parbrizului la toate modelele (Doblò le avea deja): brațul, lamela și capacul pivotului, exact unde le pornește trecerea de ploaie (`src/windshield.js` și `src/cars.js` folosesc aceeași geometrie a sticlei). Din scaun li se vede marginea de sus peste banda neagră. Când plouă și le vezi din scaun mișcându-se, cele parcate dispar, ca să nu fie două perechi.
  * **Pelicula de praf de pe parbriz.** Un parbriz real împrăștie ~1 % din lumina care trece prin el (praf, urme de ștergător; „haze” în sensul ASTM D1003). Lumina soarelui e împrăștiată înainte (funcție de fază Henyey–Greenstein, g = 0,7), deci când conduci spre un soare jos parbrizul se voalează, cu arcurile ștergătoarelor în el. Zonele șterse sunt mai curate, colțurile pe unde lamelele nu trec sunt mai murdare. Cu soarele în spate nu se vede nimic.
  * **Picăturile stau pe geam, nu peste ce e în fața lui.** Până acum, ploaia de pe parbriz se desena și peste retrovizoare, parasolare și marginea de sus a volanului. Acum, după trecerea scenei, partea dinăuntru a parbrizului e desenată peste adâncimea scenei: unde ceva din mașină e mai aproape de ochi decât sticla, picăturile și ștergătoarele nu se mai desenează. Merge pe Medie și mai sus, unde există adâncimea scenei.
  * **Tu la volan.** În mașina pe care o conduci stă un șofer cu dimensiunile unui adult (umăr–cot 0,31 m, cot–încheietură 0,29 m, șold–genunchi 0,46 m, genunchi–gleznă 0,45 m), așezat după cotele modelului: ochii, punctul H al scaunului, volanul, pedalele.
    * Mâinile țin volanul puțin deasupra spițelor („9 și 3”), cu dosul palmei pe partea din afară și degetul mare peste partea dinspre tine. Se rotesc cu volanul până la ~60° și de acolo alunecă pe el, ca la o mână reală.
    * Brațele ajung la ele de la umeri, cu coatele în jos și în afară (cinematică inversă pe două segmente, la fiecare cadru).
    * Piciorul drept e pe accelerație, stângul lângă pedale.
    * Privind în jos îți vezi brațele, genunchii și picioarele. Din spatele mașinii (V) se vede șoferul întreg, cu cap, prin geamuri.
* **Mâinile pe volan, sculptate anatomic (V75)** (`src/handgeo.js`, `src/hand.js`, `src/driver.js`):
  * **O mână reală, nu forme lipite.** Mâna e sculptată ca personajele din pădure: oase, încheieturi și carne ca distanțe îmbinate lin, transformate într-o suprafață netedă (~20 000 de vârfuri pe mână). Are dimensiunile mâinii unui bărbat adult (lungime ~19 cm, lățime ~8,8 cm) și falange în proporțiile obișnuite (~1 : 0,6 : 0,4). Are încheieturile degetelor care ies peste articulațiile îndoite, perne sub vârfuri, unghii cu marginea liberă albă, mușchiul de la baza degetului mare, pielea dintre degetul mare și arătător și tendoanele de pe dosul palmei.
  * **Prinderea e calculată, nu desenată.** Palma stă pe partea din afară a volanului, iar volanul trece în diagonală prin palmă, de la baza arătătorului la podul palmei, ca un mâner. Fiecare os al fiecărui deget se îndoaie exact cât îl lasă volanul, până se sprijină pe el (carnea apăsată 1,5 mm). Degetele învelesc volanul prin față, iar vârfurile lor ies pe partea dinăuntru. Degetul mare stă de-a lungul volanului, pe spate, spre vârf, cum se învață la școala de șoferi.
  * **Încheietura e naturală.** Mâna e orientată după direcția reală a antebrațului, măsurată în toate mașinile. Încheietura e îndoită ~20° pe spate și ~15° spre degetul mic, ca la orice mână care strânge un mâner. Antebrațul intră drept în mânecă, iar mâneca se termină la încheietură.
  * **Pielea.** Culoarea pielii e ușor neuniformă, mai roșiatică pe încheieturi și mai închisă în pliuri, acolo unde carnea se strânge. Unghiile sunt mai deschise și lucioase. Pielea are un luciu cald, moale, în lumina razantă.
  * **Fără sacadări.** Mâna se sculptează o singură dată, într-un fir de lucru separat (worker), cât timp mergi spre mașină (~1 s). Apoi se așază pe volanul fiecărei mașini în ~1 ms; stânga e oglinda dreptei.
* **Brațe musculoase, într-un tricou (V76)** (`src/armgeo.js`, `src/driver.js`, `src/hand.js`):
  * **Brațele unui bărbat antrenat**, sculptate ca mâinile. Brațul are ~0,31 m de la umăr la cot și ~39 cm circumferință pe biceps. Antebrațul are ~0,29 m și ~32 cm în partea cea mai groasă.
    * **Brațul de sus:** deltoidul pe umăr, coborând în V pe exterior, bicepsul în față, peste brahial, cu tendonul în plica cotului. În spate e tricepsul: capul lung și cel lateral (potcoava), care se aplatizează în tendon deasupra cotului.
    * **Cotul:** olecranul în spate și cele două epicondile.
    * **Antebrațul:** brahioradialul și extensorii lungi umflați pe partea degetului mare, flexorii în față, extensorii în spate, creasta ulnei. De la jumătate în jos rămân doar tendoanele, până la ovalul încheieturii, care continuă în mână.
    * **Vene:** câteva vene ies ~1 mm din piele pe antebraț și pe biceps.
  * **Tricoul.** Șoferul poartă acum un tricou închis la culoare, cu mânecă scurtă până la jumătatea brațului și tiv, în loc de geacă.
  * **Brațele se mișcă, nu se rup.** Fiecare braț e legat de cinci oase: brațul de sus și de patru ori antebrațul. Fiecare os al antebrațului e răsucit cu o treime mai mult spre încheietură, cum se rotește radiusul în jurul ulnei. Așa cotul se îndoaie cum cere cinematica (119–173° când virezi, ~135° drept înainte) și antebrațul se răsucește până la mâna de pe volan fără să se strângă ca un ambalaj de bomboană.
  * **Pielea** are aceeași culoare ca mâinile, mai deschisă pe interiorul brațului, mai roșiatică pe cot și mai închisă în pliurile dintre mușchi. Venele sunt cu o nuanță mai albăstrui.
  * **Fără sacadări.** Brațul se sculptează o singură dată, în fundal, la încărcarea jocului (~1,1 s), apoi se oglindește pentru brațul stâng.
* **Ramele parbrizului nu mai blochează drumul (V77)** (`src/cars.js`, `src/interior.js`):
  * **Problema, măsurată.** Am tras raze din ochiul șoferului prin cadrul parbrizului: stâlpul A din stânga acoperea 12–20° din câmpul vizual (Corsa 13,5°, BMW 20,5°, Maybach 14,8°), iar cel din dreapta 7–10°. La mașinile reale stâlpul A acoperă ~6–8° din scaunul șoferului, iar regulamentul ECE R125 permite cel mult 6° pentru ambii ochi. Ai noștri erau de două ori prea lați.
  * **Trei cauze, toate corectate:**
    * **Stâlpul din caroserie era prea lat** (~13 cm între sticle). Acum parbrizul ajunge la 95 % din lățimea acoperișului, nu la 84 %, iar geamul ușii urcă până la 4,5 cm sub marginea parbrizului, nu 7. Stâlpul are acum ~7 cm, cât unul real. Colțurile de sus se rotunjesc în marginea acoperișului.
    * **Tapițeria stâlpului ieșea în cabină** până la 4,6 cm, iar pielea interioară a stâlpului era trasă 4–5 cm înăuntru (regula plafonului, care atârnă sub acoperiș). Acum tapițeria are 1,2–2,6 cm, iar pielea interioară 1,6 cm.
    * **Banda neagră de pe marginile parbrizului era de ~2 ori prea lată.** Pe laterale are acum 1,2 cm plină plus 2,2 cm de puncte, sus 5 cm.
  * **Rezultatul, măsurat la nivelul ochilor:**

    | Model | Stâlpul stâng, înainte → acum |
    | --- | --- |
    | Corsa | 13,5° → 5,8° |
    | Maybach | 14,8° → 6,3° |
    | Kangoo | 12° → 5° |
    | Transporter | 14° → 6° |
    | Peugeot 508 | 16,8° → 8,5° |
    | BMW | 20,5° → 10° (parbriz foarte înclinat, scaun jos) |

    Stâlpul din dreapta a scăzut la 3–5°. Ștergătoarele, ploaia de pe parbriz și parasolarele urmează noua margine a sticlei.

## Multiplayer (alpha, V71–V72): tu și un prieten în aceeași lume

**Cum intrați:**
1. Proprietarul artefactului (tu) îl invită pe prieten: în claude.ai, butonul **Share** al artefactului → invită-l prin
   adresa lui de email. Prietenul trebuie să aibă cont claude.ai și să fie conectat.
2. Amândoi deschideți jocul în pagina artefactului din claude.ai, nu ca pagină separată și nu dintr-o copie locală.
   În meniu, la **Multiplayer · camera**, scrieți același cod (implicit „prieteni”), apoi **Joacă**.
3. Când intră prietenul, apare un mesaj: „… a intrat în joc — J te duce la el”.

Rândul Multiplayer din meniu arată starea: prietenul și cât de departe e, „singur în camera …” cât timp nu e nimeni,
sau „claude.ai nu a deschis camera” când pagina nu are acces (link public, cont deconectat, jocul deschis în afara
paginii artefactului, sau un invitat din afara contului tău pe care claude.ai nu îl admite).

Doar persoanele cărora le e partajat artefactul pot intra în cameră: tu și cei invitați. Cine are doar linkul public
poate juca, dar singur, fără să se poată conecta. Nu trece nimic printr-un server al nostru și nu se salvează nimic.

**Ce vezi:**
- prietenul, ca un om care merge sau aleargă, cu geaca în culoarea lui;
- numele lui deasupra, vizibil și prin pereți;
- un punct pe minimapă, la marginea ei când e departe, în direcția lui;
- mașina condusă de el se mișcă și la tine. E aceeași mașină: nu poți urca la volanul ei. Dacă urcați amândoi deodată,
  ea rămâne unuia singur;
- **J**: te duce lângă prieten, sau pe locul din dreapta în mașina lui, dacă el conduce (**F** cobori);
- vremea și ora sunt comune: le stabilește cine le schimbă ultimul. Până atunci rămân ale celui care a intrat primul;
- mașinile mutate (conduse sau împinse) rămân unde le-a lăsat cel care le-a mutat, și pentru cine intră mai târziu;
- aceeași lume vie, în timp real (V72): fiecare animal pe care îl vezi îl vede și prietenul, în același loc și făcând
  același lucru. Asta include vulpea, mistreții, lupii și ursul din pădure, ursul de pe dealul crucii în nopțile cu
  furtună, șorecarii, ciorile, gaițele, pițigoii și trecătorul de pe stradă. Fulgerele cad în aceeași clipă la amândoi.
  Scena din pădure de la 23:30 și clipul cu drumeții de la 16:11 se joacă în același moment pentru amândoi;
- animalele se feresc de cel mai apropiat dintre voi: dacă prietenul se apropie de o vulpe, ea fuge de el și o vezi și
  tu fugind. Ursul de pe deal îl poate doborî și pe prieten. Câinii din curte se uită la cine e mai aproape. Un câine
  mângâiat de prieten dă din coadă și la tine;
- lanterna prietenului (fasciculul ei în aer, noaptea), motorul și claxonul mașinii lui, mai încet cu distanța.

**Lumea comună** (`src/share.js`). Lumea o ține un singur joc: al celui care a intrat primul în cameră. El mișcă
animalele, păsările, ursul, trecătorul, fulgerele și scenele pentru amândoi. Animalele lui apar în jurul fiecăruia
dintre voi, niciodată în fața vreunuia. Le trimite odată cu jucătorul lui, de ~15 ori pe secundă, iar jocul celuilalt
le desenează unde sunt la el, cu aceleași 120 ms de interpolare ca la jucători. Dacă cel care ține lumea iese (sau îi
adoarme fila, în fundal, 3 s), celălalt joc preia lumea exact cum era și o duce mai departe. Totul încape în limita de
4 KiB a platformei: dacă ar fi prea mult, primele care nu se mai trimit sunt păsările cele mai depărtate de voi.

**Cum funcționează** (`src/net.js`, `src/remote.js`). Fiecare joc își trimite starea jucătorului de ~15 ori pe
secundă: pieton, șofer sau pasager, poziția, privirea, mașina (poziție, înclinare, volan, roți, faruri, frână). Starea
merge ca *presence* în camera artefactului, prin capabilitatea `room` din claude.ai. Celălalt joc o desenează cu
120 ms în urmă, între cele două actualizări din jurul acelui moment (interpolare de stări), deci mișcarea e lină
oricât ar varia rețeaua. Mașinile au aceeași cheie în ambele jocuri: numele și ordinea lor pe hartă. Într-o copie
locală (`python3 -m http.server`), filele aceluiași browser se găsesc între ele printr-un `BroadcastChannel`, pentru
încercări.

**Limite (alpha):**
- personajele nu se ciocnesc între ele (nici cu mașinile);
- lanterna prietenului se vede (fasciculul), dar nu luminează pământul la tine: încă o lumină în scenă ar refacea
  shaderele tuturor materialelor;
- picăturile de ploaie, fulgii, frunzele în vânt și praful de zăpadă de pe brazi sunt ale fiecărui joc (aceeași vreme,
  alte picături).

**Testat** cu două jocuri în același browser, prin canalul local, cadru cu cadru:
- se văd unul pe altul, cu numele deasupra; **J** te duce la 2,00 m de prieten;
- mersul: prietenul apare unde e (diferență de 1 cm);
- mașina condusă de prieten: aceeași poziție la amândoi, iar tu nu poți urca la volanul ei. În mers o vezi cu 7–12 cm
  în urmă (cele 120 ms). Oprită, poziția e identică la amândoi;
- **J** te urcă pe locul din dreapta în mașina în mers, iar camera stă pe scaunul pasagerului. **F** te coboară, iar
  mașina rămâne parcată în același loc la amândoi;
- ploaia pusă de unul apare și la celălalt;
- cine iese dispare la celălalt; starea trimisă are ~230 de octeți din cei 4096 permiși; 0 erori în pagini;
- `net.js` și cu o cameră claude.ai simulată (18/18 verificări): o intrare eșuată temporar se reîncearcă, o cameră
  pierdută se redeschide, „revoked” e definitiv, iar fără camere numite se folosește camera comună.

**Lumea comună testată** (V72, tot două jocuri în același browser, cadru cu cadru):
- cine intră primul ține lumea, iar celălalt o urmează;
- animalele: același id, același număr și aceeași stare la amândoi. Poziția diferă cât merg ele în 120 ms: sub
  0,6 m la lupi și vulpe, 1–1,8 m la ciori și șorecari, care zboară cu 11–14 m/s;
- prietenul se apropie la 12 m de vulpe: la gazdă vulpea fuge de el, iar el o vede fugind la fel;
- trecătorul de pe stradă: aceeași poziție, cu 13 cm de întârziere;
- ursul de pe deal, noaptea, în furtună: același loc și aceeași stare la amândoi, din alertă până la atac. Când
  ajunge la prieten, acesta e trântit 3,2 m în jocul lui și primește mesajul „Ursul te-a doborât!”;
- fulgerele gazdei cad și la prieten, cu tunetul de la aceeași distanță;
- scena din pădure, pornită de prieten, rulează la amândoi cu 0,1 s diferență. Drumeții de la 16:11, la fel;
- lanterna prietenului: fasciculul se vede când o aprinde și dispare când o stinge;
- gazda iese: celălalt preia aceleași animale (aceleași id-uri) și le duce mai departe;
- starea gazdei, cu toată lumea în ea, are ~820 de octeți din 4096; 0 erori în pagini.

Canalul real din claude.ai nu l-am putut încerca eu: e nevoie de două conturi conectate. Primul test cu el e al vostru.

## Grafică

Three.js r186 (inclus în `vendor/`, merge offline): materiale PBR cu hărți de normale generate din poze, iluminare de cer înnorat (IBL din cerul procedural), umbre soft, umbrele norilor care trec peste peisaj (V98, de la Medie în sus), ambient occlusion (GTAO) pe Înaltă/Ultra, stins cu distanța (V98: fără dungi pe dealurile din zare), felinarele care luminează strada, cu umbre (V101), strălucirea ochiului după ecuația CIE, cu coroana ciliară și haloul lenticular, pupila și focalizarea ochiului, adaptarea lui noaptea (V101; a înlocuit bloom-ul), ochelari tactici cu fulgi și picături pe lentile (V102, Y), anti-aliasing temporal (TAA; SMAA pe Scăzută) urmat de accentuare adaptivă (CAS, V98), FOV îmbunătățit cu lentilă Pannini, ca în Call of Duty (V99, opțional), gradare „fotografică” (vignetă, grain), iarbă 3D și frunziș care se mișcă în vânt. Sunetul (vânt, păsări, pași pe asfalt/pietriș/iarbă/gresie, motor, derapaj, claxon, impact) e sintetizat procedural.

Calitatea implicită e aleasă automat după procesor (Înaltă de la 8 nuclee în sus, altfel Medie) și se poate schimba din meniu.

### Depărtarea netedă (V70)

Departe, jocul arăta „ascuțit” și fals: pădurea de pe dealuri era un purici de pixeli colorați, firele de curent se
rupeau în puncte, iarba de la câteva zeci de metri fâșâia. Cauza nu era lipsa de ceață sau de blur, ci **aliasing-ul**:
fiecare pixel lua un singur eșantion, din centrul lui. Un lucru mai mic decât un pixel (o crenguță la 300 m, un cablu
de 2 cm la 100 m, un fir de iarbă la 40 m) ori cădea pe acel punct și apărea întreg, ori nu și lipsea, iar asta se
schimba de la un cadru la altul. Ochiul și obiectivul unui aparat adună lumina de pe toată suprafața, deci văd
amestecul (o pădure ca o masă de coroane, un cablu ca o linie fină).

**Anti-aliasing temporal (TAA, `src/taa.js`)**, după Karis 2014 (*High Quality Temporal Supersampling*), Salvi 2016
și Pedersen 2016:
- la fiecare cadru proiecția (și a reliefului îndepărtat) se mută cu o fracțiune de pixel, după șirul Halton (2,3), 8 poziții;
- cadrul nou e reeșantionat în centrele pixelilor cu un filtru gaussian (aproximarea Blackman-Harris) pe vecinii 3×3;
- rezultatul de dinainte e luat de unde era punctul acestui pixel cu un cadru în urmă. Punctul se află din adâncimea
  lui, proiectată prin camera de atunci. Mașina pe care o conduci urmează propria mișcare, deci cabina și mașina din
  fața camerei nu se întind. Cerul și relieful îndepărtat urmează direcția. Citirea se face cu filtru Catmull-Rom, ca
  imaginea să nu se înmoaie de la cadru la cadru;
- istoria e tăiată la gama de culori a vecinătății de acum (variance clipping în YCoCg), deci ce s-a mișcat sau a apărut nu lasă fantome;
- în rezultat intră ~10 % din cadrul nou (tot cadrul nou unde istoria e în afara ecranului sau după o tăietură de cadru).

Ploaia, zăpada, stropii de la roți, apa de pe streașini și pudra de zăpadă de pe molizi se mișcă prea repede ca să fie
urmărite. De aceea se desenează după TAA, peste rezultat, cu adâncimea scenei. Reflexiile din ud și umbrirea de contact
(AO) sunt calculate înainte, deci se netezesc și ele.

Frunzele și iarba se leagănă în vânt, iar reproiectarea nu știe de mișcarea asta. Fără o corecție, coroana unui copac
din apropiere ar lăsa o dâră. Materialele care se leagănă își marchează pixelii (alfa negativ, doar în trecerea
principală a scenei). Acolo TAA păstrează mai puțin din cadrele trecute, cât să rămână cel mult ~1 px de urmă. Un vârf de
coroană se mișcă cel mult ~0,24 m la 3,5 rad/s, deci ponderea cadrului nou e 7/distanța (m) × tăria vântului, între 10 %
și 50 %. Lângă tine frunzele rămân clare, iar de la ~70 m în colo se netezesc complet.

**Verificat pe o margine de test** (alb pe negru, înclinată, 256×128, `_taatest.html`), față de aceeași margine randată
la 16×16 poziții în fiecare pixel și mediată (referința):

| | treptele (abaterea de la linia dreaptă) | deplasarea marginii | lățimea (σ) |
|---|---|---|---|
| fără AA | 0,29 px | — | 0,29 px (trepte) |
| referința 16×16 | 0,06 px | 0 | 0,41 px |
| TAA, cameră fixă | **0,03 px** | 0,06 px | 0,51 px |
| TAA, 0,5 px/cadru | 0,14 px | 0,01 px | 0,66 px |
| TAA, 2 px/cadru | 0,03 px | 0,11 px | 0,52 px |

Cu semnul deplasării inversat, toate cifrele ies mai rele (0,8 px deplasare), deci convenția e cea corectă. Ponderea
pentru culorile foarte luminoase e 1/(1 + L/4): cu 1/(1 + L), cum e în articolul lui Karis, marginea alb-negru se muta
cu 0,2 px spre alb, iar un cablu închis pe cer apărea mai gros și mai negru decât e.

**Trecerile de detaliu, fără margini:**
- copacii trec de la modelul 3D la imagine (la 110–260 m, după calitate) printr-o dizolvare pe ±5 m, nu dintr-odată.
  În zonă se desenează amândouă formele, iar fiecare pixel arată una sau alta după un prag care se schimbă la fiecare
  cadru (zgomot cu gradient întrețesut, Jimenez 2014). TAA-ul transformă asta într-o trecere lină;
- pe pajiștile dealului Crucii, fânul se desenează până la 45–140 m. Mai departe, solul are culoarea fânului: media
  texturii firelor, în lumină liniară, înmulțită cu nuanța locului (mai uscat pe petice, pai unde e călcat) și cu cât
  se întunecă fânul văzut de departe. Firele se umbresc unele pe altele și li se văd bazele, deci factorul e 0,71 / 0,63
  / 0,64 pe R/G/B, măsurat pe randare. Înainte solul avea verdele închis al ortofotografiei de vară, deci iarba se
  termina într-o linie;
- fiecare inel de iarbă se rărește pe ultimii ~20 m până la desimea inelului următor, smoc cu smoc, fiecare la o
  distanță a lui; ultimul inel se rărește până la zero.

**Verificat în joc** (1280 px, Înaltă, pași de 60 cadre/s), înainte și după, pe 7 vederi: strada casei (Poza 1),
steagul de pe deal (Poza 60), valea de la Cruce, satul văzut de sus, aceeași stradă în ploaie, mașina din spate și din
cabină. Pădurea de pe dealuri
devine o masă de coroane, nu mai e purici. Firele de curent sunt linii continue, iar munții din depărtare nu mai
fâșâie. Coroana din apropiere rămâne clară în vânt. Cabina rămâne clară în mers: ceasurile și navigația se citesc.
Ploaia și reflexiile din ud arată la fel, iar consola nu are nicio eroare. Pe pajiștea de la steag, solul de dincolo de
fân a ieșit întâi prea verde, (115, 123, 66) față de fânul (102, 104, 57). După măsurare l-am calibrat la (95, 97, 56),
cu fânul la (97, 98, 54).

**Cost**: măsurat doar în randarea software de test (Chromium + SwiftShader, strada casei, alternând de două ori):
11,0 s pe cadru cu SMAA și 11,7 s cu TAA, adică +6 %, la un zgomot de ±4 % între repetări. TAA ia locul SMAA-ului, tot
cu trei treceri pe ecran. Harta culorii pajiștilor se calculează o dată, la încărcare (376×326 celule, 0,34 s).
Testul automat (`tools/geo-test.mjs`) dă 0 erori și avertismente, iar mersul cu mașina trece.

Din meniu, **Netezire**: Temporală (TAA, implicit) sau Doar margini (SMAA, ca înainte). Pe Scăzută rămâne SMAA, fiindcă
acolo scena nu are adâncimea de care are nevoie TAA. (V98) Cu TAA, imaginea e apoi accentuată adaptiv (CAS); cu SMAA, nu.

### Performanță

Optimizat **fără să se schimbe imaginea**: aceleași triunghiuri, materiale, umbre și efecte, doar fără munca făcută de
două ori. Verificat cadru cu cadru (cadre deterministe, aceeași oră, aceeași ploaie) pe 6 scene (zi, ploaie, noapte cu
ploaie, horror pe deal, pădure, DN1): 5 identice pixel cu pixel, la ploaie 4 pixeli din 360 000 diferă cu 1/255.

- umbrele (soarele / luna, lanterna) se randau de două ori pe cadru: a doua oară în trecerea de normale a AO-ului;
- matricele celor ~7 500 de obiecte se recalculau la fiecare trecere: acum o dată pe cadru;
- o mașină parcată avea 33 de obiecte (≈36 de desenări): caroseria cu toate detaliile e o singură plasă, cu o desenare
  pe material, iar volanul, aripile interioare, cele 4 anvelope, jante și discuri sunt unite (≈17 desenări);
- three.js își reevalua programul de shader de 140–180 de ori pe cadru (geamurile văzute pe ambele fețe, umbrele
  obiectelor instanțiate): acum ~9;
- cele 120 de mașini parcate nu mai recalculează la fiecare cadru înălțimea terenului de sub roți, iar coliziunile,
  numele străzii și minimapa nu mai produc gunoi de memorie (2,4 → 1,25 MB pe cadru).

Măsurat în Chromium (aceeași mașină, Înaltă): timpul CPU al unui cadru scade cu 46–50 % (strada casei 72 → 39 ms,
DN1 48 → 24 ms, noaptea cu ploaie 76 → 39 ms, în randare software), desenările de la ~4 100 la ~2 900.

**G** arată contorul: FPS, cât durează un cadru, timpul CPU (jocul și apelurile WebGL) și timpul GPU (prin
`EXT_disjoint_timer_query_webgl2`, în Chrome/Edge pe desktop; „n/d” unde browserul nu-l oferă), desenările,
triunghiurile și rezoluția la care se randează. Pentru 60 FPS ambele trebuie să încapă în ~16,7 ms: dacă GPU-ul e
peste, limita e placa video la rezoluția aleasă (Înaltă randează la 1,25× rezoluția ecranului, Ultra la 2×).

**Scena se desenează o singură dată pe cadru (V56).** Pe Înaltă/Ultra, ambient occlusion-ul (GTAO) își randa toată
scena a doua oară, ca să-și facă harta de normale și adâncime. Acum folosește adâncimea pe care randarea scenei tocmai
a desenat-o și deduce normalele din ea, deci nu mai desenează nimic. Măsurat pe 4 scene (strada casei, spre sat,
crucea, pădurea): desenările camerei scad de la ~2 300 la ~1 370 pe cadru (−40 %), triunghiurile de la 5,75 la
4,01 milioane (−30 %). Timpul CPU în care cadrul e trimis la placa video scade cu ~22 % (55 → 43 ms în randarea
software de test, la două repetări). Imaginea e practic aceeași: iarba și frunzișul primesc și ele umbrire de
contact (înainte erau scoase din AO), deci sunt cu puțin mai umbrite. Pe Medie/Scăzută nu e AO, deci nu se schimbă
nimic.

Testat și **nelansat**: „doar ce vezi”, adică desenarea strictă a ce intră în unghiul de vedere. Three.js deja nu
desenează obiectele din afara privirii, iar pentru plasele mari unite (case, terenul, pădurile), tăierea lor în celule
a scăzut triunghiurile cu ~7 %, dar a crescut desenările cu ~4 %. Timpul cadrului a rămas același, deci n-a meritat.

## Structură

```
index.html            UI + importmap
src/main.js           bucla jocului, camere, intrare/ieșire din mașină
src/hero.js           casa din poze (fațadă, prispă, verandă, foișor, poartă, țevi de gaz)
src/world.js          stradă, vecini, stâlpi, fire, mașini parcate, vegetație
src/cars.js           caroserii parametrice   src/vehicle.js  fizica mașinii
src/maybach.js        Mercedes-Maybach GLS 600   src/doblo.js  Fiat Doblò Cargo (dubița de la sonde)
src/tuner.js          autotunerul: laptopul și interfața OBD de pe scară, ecranele laptopului (pornire, citire, editor de hărți, scriere)
src/tunerdata.js      motoarele mașinilor (serie și Stage 1), hărțile lor și modelul de motor care le transformă în putere și cuplu
src/interior.js       interioarele mașinilor: bord, ceasuri cu ace, volan, scaune, uși, căptușeală, parbrizul văzut din scaun
src/mirror.js         oglinzile: retrovizoarea și oglinzile laterale arată ce e în spate (randate din ochiul oglindit)
src/driver.js         tu la volan: mâinile pe volan, brațele, picioarele pe pedale
src/handgeo.js        mâinile sculptate: oase, încheieturi, carne, unghii, prinderea pe volan (fără three.js)
src/hand.js           mâinile ca obiecte 3D: sculptate în fundal, așezate pe volanul fiecărei mașini, pielea
src/armgeo.js         brațele sculptate: mușchii, venele, mâneca tricoului, legate de oasele brațului
src/handworker.js     sculptează mâna și brațul într-un fir de lucru separat
src/npc.js            trecătorul (animație de mers, poate fi lovit și se ridică)
src/player.js         mersul la persoana I     src/collision.js coliziuni 2D + relief
src/textures.js       texturi foto + procedurale   src/post.js  post‑procesare
src/perf.js           contorul de performanță (G): FPS, timp CPU / GPU, desenări
src/net.js            multiplayer: camera din claude.ai (sau filele unui browser), starea trimisă și interpolată
src/remote.js         prietenul în lume: omul care merge, mașina condusă de el, numele, locul de pasager, lanterna
src/share.js          lumea comună: animalele, păsările, ursul, trecătorul, fulgerele, scenele - ținute de un joc pentru amândoi
src/taa.js            anti-aliasing-ul temporal: deplasarea sub-pixel, reproiecția, istoria; ploaia și zăpada desenate după el
src/rain.js           ploaia și zăpada: suprafețe ude / acoperite, fulgii, viscolul și harta lui văzută din vânt, stratul de zăpadă
src/snowtrail.js      urmele de pași și de roți în zăpadă (harta lor, ștampilele, umplerea cât ninge)
src/castgeo.js        personajele (pădurea, clipul IMG_0725): geometria (sculptate SDF, ponderile scheletului), fără three.js
src/castworker.js     le construiește într-un worker, ca jocul să nu se oprească
src/cast.js           plasele cu schelet și pozarea (cinematică inversă)
src/forest.js         scena din pădure, live: coregrafia, drumurile printre copaci, frunzele, cine apare și dispare
src/hikers.js         scena din clipul IMG_0725: omul desculț și cei trei pe ulița prin pădure (16:11, senin)
src/geo/urcus.js      locul clipului IMG_0725: ulița pe ortofoto, desișul, blocul, poteca, pădurea și speciile ei
src/geo/urcus_mask.js pădurea din jurul lui, trasată pe ortofoto (foioase / amestec / conifere, celule de 5 m)
src/geo/amprente.js   casele pe care OSM nu le are (amprentele Microsoft), puse după ce drumurile sunt planificate
src/geo/anexe.js      magaziile din spatele caselor, pomii și tufele din curți, gardurile și porțile de la stradă
geo/ml_footprints.py  amprentele din placa Microsoft: mutate pe OSM, alese, descompuse în dreptunghiuri de acoperiș
tools/extract_textures.py   extrage și rectifică texturile din reference/*.jpg
tools/smoke-test.mjs        test automat în Chromium headless (capturi din cele 5 puncte)
tools/play.mjs              jocul condus de un script, cadru cu cadru; rulat direct, verifică cele trei lumi
tools/browser.mjs           alege browserul pentru teste pe orice calculator (CHROME=<cale>, PORT=<port>)
tools/server.ps1, server.py serverul local (PORNESTE-JOCUL.bat, porneste-jocul.command)
CLAUDE.md                   ghidul scurt al proiectului
```

## Test automat

```bash
npm install
python3 tools/server.py --no-browser &      # pe Windows: PORNESTE-JOCUL.bat, într-o altă fereastră
node tools/smoke-test.mjs shots high
node tools/play.mjs shots                   # cele trei lumi: prin fiecare portal, mergând, dus și întors
```

Încarcă jocul, verifică erorile din consolă, face capturi din cele 10 unghiuri ale pozelor și conduce BMW‑ul câțiva metri.

```bash
node tools/cars-test.mjs                                    # PORT=8765 implicit; CHROME=calea către un Chromium
npm run lint
```

* `cars-test.mjs` (V94.1) urcă în mașini ca un jucător: pe jos, la ușa șoferului, cu tasta F reală, în ambele camere (V), câteva cadre, un pic de accelerație, apoi coboară. Orice eroare aruncată de un cadru pică testul. (V95) Include și BMW-ul 320d (motor și cutie proprii); fiecare rulare pornește de unde a fost parcată mașina (320d stă la 56 cm de un stâlp: prima rulare îl împingea până la el, iar a doua nu mai avea loc să plece).
* Lintul caută un nume folosit înainte de declararea lui din aceeași funcție și nume nedeclarate. Asta era greșeala din V94: filtrul pentru ochii șoferului folosea `seat`, iar mai jos în aceeași funcție exista deja o `const seat`. În camera din interior fiecare cadru dădea eroare, tastele apăsate nu se mai „consumau”, așa că F te urca și, în cadrul următor, te cobora la loc. Testele din V94 rulaseră doar cu camera din spate.
