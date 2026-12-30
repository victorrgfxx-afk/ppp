# Poiana Câmpina în Unreal: ghid pentru Claude

Harta reală 1:1 a Poienii Câmpina (16 × 16 km), adusă dintr-un joc de browser (V137) în Unreal Engine 5.4 - 5.9. Răspunde în română, scurt. Pașii pentru om sunt în `CITESTE-MA.txt`.

## Unde sunt lucrurile

| Ce | Unde |
|---|---|
| Harta (nivelul) | `/Game/Poiana/Harta/Poiana_Campina` |
| Forme folosite o dată sau de câteva ori | `/Game/Poiana/Piese/...`, `/Game/Poiana/Teren` |
| Mașini, copaci, plante, stâlpi, oameni | `/Game/Poiana/Modele/...` |
| Tipurile de Foliage (`FT_...`) | `/Game/Poiana/Vegetatie` |
| Materiale `MI_...`; materialele de bază `M_Poiana...` | `/Game/Poiana/Materiale`; `.../Materiale/Baza` |
| Texturi `T_...` | `/Game/Poiana/Texturi` |
| Ce a venit din joc, **nu se modifică** | `Sursa/` (rețeta: `Sursa/poiana.json`) |
| Importul și meniul „Poiana” | `Content/Python/poiana_import.py` |
| Starea importului, jurnalul, raportul | `Saved/Poiana/stare.json`, `jurnal.txt`, `raport.txt` |

Copacii, tufele, iarba și stâlpii sunt instanțe Foliage, nu actori. Restul sunt `StaticMeshActor`, cu nume românești fără diacritice, pe foldere în Outliner. Roțile, volanul și interiorul fiecărei mașini sunt legate de caroserie.

## Coordonate

- Centimetri. `+X` spre NV, `+Y` spre NE de-a lungul Străzii Gării (spre Prahova), `+Z` în sus. `(0, 0, 0)` e strada din fața casei nr. 123H.
- Din joc (metri, `y` în sus): `X = 100·x`, `Y = 100·z`, `Z = 100·y`.
- Din GPS, cu `t = 42,02°`, `e = (lon − 25,71109) · 111320 · cos(45,13403°)` și `n = (lat − 45,13403) · 111135,6`:
  `X = 100 · (−e·cos t + n·sin t)`, `Y = 100 · (e·sin t + n·cos t − 14,6)`. Înălțimea: o rază în jos până la pământ.

## Comenzi (consola Python a editorului)

```python
import poiana_import
poiana_import.deschide()             # deschide harta, cu privirea în locul primei poze
poiana_import.noapte(); poiana_import.zi()
poiana_import.raport()               # ce a intrat, ce lipsește
poiana_import.mers_pe_jos()          # Play cu personajul din șablonul First Person, după ce e în proiect
poiana_import.importa('aproape')     # 1 km în jurul casei; 'tot' = toată harta; 'copaci' = și toți copacii
```

`importa` durează mult și lucrează în fundal, pas cu pas: pornește-l doar la cererea omului și urmărește `jurnal.txt`. Pașii făcuți nu se repetă.

## Reguli

- **Salvează înainte de orice schimbare în masă**, apoi după ea. Nu tot ce faci are Undo.
- **Măsoară, nu ghici**: mărimile vin din surse reale. Ușa, strada și mașinile din jur sunt la scară, compară cu ele.
- **Lucrurile noi** le pui în `/Game/Poiana_Nou` și în folderul `Nou` din Outliner, **fără** eticheta `Poiana`. Un pachet nou din joc șterge și reface tot ce are etichetele `Poiana_...` și rescrie `/Game/Poiana`.
- Ca să schimbi o piesă folosită în mai multe locuri doar într-unul, dubleaz-o întâi în `/Game/Poiana_Nou`.
- Nu spune că merge până nu ai văzut rezultatul în viewport și nu ai pornit Play.
- Fără logouri de mărci. **Fără uz comercial**: relieful (FABDEM) și culoarea solului (Sentinel-2 cloudless) sunt CC BY-NC-SA 4.0; harta e OpenStreetMap (ODbL).

## Materiale

Schimbă parametrii din `MI_...`, nu materialele de bază:

- `Imagine`, `Culoare` (se înmulțesc), `Relief` + `PutereRelief`, `ORM` (verde = rugozitate, albastru = metal), `Rugozitate`, `Metal`, `Lumina` + `ImagineLumina`.
- Fațade: `DoarPeretii = 1` colorează doar pereții, nu și ramele. Frunze și plase: `Prag`. Sticlă: `Opacitate`. Mașini: `Lac`, `LacRugozitate` (din 5.9).
- Pământul (`M_Poiana_Teren`): iarbă, pământ și pietriș aproape, culoarea din satelit departe; `Toamna` de la 0 (vară) la 0,5 (octombrie).

## Lumina

Folderul `Cerul`: `Soarele` (10 lux ziua, 1,5 noaptea), `Atmosfera`, `Lumina cerului`, `Pâcla depărtării`, `Norii`, `Imaginea` (expunerea). Felinarele au eticheta `Poiana_felinar`. Lumen și umbre virtuale, din `Config/DefaultEngine.ini`.

## Un export nou din joc

În folderul jocului, după `npm install`:

```bash
node tools/export-3d.mjs ../poiana-3d
python tools/unreal/pachet.py ../poiana-3d ../PoianaCampina-Unreal     # cere numpy și Pillow
```

Apoi copiezi `Sursa/` și `Content/Python/` peste cele din proiect. La import, tot ce are etichetele `Poiana_...` se reface.
