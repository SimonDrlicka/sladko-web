# Ako vzniká mapa

Záväzný postup pre všetko, čo sa týka ciest, domov, terénu a zelene: Sládkovičovo, Košúty, Galanta, Gáň aj každá ďalšia obec. Kto mení mapu, začína tu.

## 1. Princíp

Mapa sa nemodeluje ručne v 3D programe a nesťahuje sa hotová z Google. Skladá sa z troch vrstiev, vždy v tomto poradí:

1. **OpenStreetMap** dáva geometriu: osi ciest, pôdorysy domov, čísla domov, koľaje, vodu, využitie územia.
2. **Ortofotomapa** dáva to, čo v OSM nie je: šírku a odtieň vozovky, farby striech, výšky z tieňov, stromy, spevnené dvory, farbu zeme.
3. **Ručné úpravy** podľa ortofota a Street View riešia miesta, ktoré ľudia poznajú: námestie, hlavnú ulicu, kostol, stanicu, mosty.

Python skripty v `tools/pipeline` to raz offline zabalia do súborov v `src/assets/data`. Hra z nich v prehliadači generuje 3D geometriu, textúry aj kolízie.

```
OSM (osm.json) ─┐
                ├─> tools/pipeline ─> town.json, galanta.json, ground_*.webp, fields*.webp ─> src/world ─> 3D svet
ortofoto (tiles)┘                                                          src/world/<miesto>.ts ─┘ ručné miesta
```

## 2. Pravidlá

- **Najprv skutočnosť, potom odhad.** Čo je v OSM alebo na snímke, to sa nevymýšľa. Odhad (plot, okná, omietka) sa robí až tam, kde dáta nie sú.
- **Chyba sa opravuje tam, kde vznikla.** Ak sa opakuje na viacerých miestach, patrí do skriptu. Ak je jedna, patrí do `fix.json` alebo do ručného miesta. Zhodnotenie je v kapitole 9.
- **Street View je len na pozeranie.** Do hry ani do repozitára nejde žiadny jeho obrázok ani výrez.
- **Žiadne skutočné značky a mená súkromných osôb.** Názvy obchodov, púmp a firiem sú paródie.
- **Cintoríny a pomníky** stoja na svojich miestach, bez mien, bez hrania a bez žartov.
- **Poradie starých uzlov, ciest a domov sa nemení.** Odkazujú naň misie aj uložené hry. Nové veci idú vždy na koniec.
- **Uvádzajú sa zdroje:** © prispievatelia OpenStreetMap (ODbL) a ortofotomozaika © GKÚ Bratislava, NLC (CC BY 4.0). Sú v `README.md` aj v hre v časti O hre.
- **Dlaždice sa sťahujú šetrne:** 3 vlákna, pauza 0,25 s, stiahnuté sa neberie znova. Robí to `dlazdice.py`.

## 3. Súradnice

- Počiatok je `lat 48.2030, lon 17.6420`, jednotka je meter. **Pre žiadnu obec sa nemení.**
- `x = (lon − 17.6420) · cos(48.2030°) · 111320` na východ, `y = (lat − 48.2030) · 111132` na sever. Prevod robia `xy()` a `ll()` v `geo_common.py`.
- V three.js platí `X = x`, `Z = −y`. Skripty a dáta majú y na sever, kód hry má z na juh. Pri ručných miestach si vždy prečítaj komentár na začiatku súboru, väčšina používa `[x, sever]`.
- V JSON sú body v centimetroch, stromy v decimetroch. Na metre ich prevádza `Town.load()` v `src/core/data.ts`.
- Svet sa delí na bloky 200 × 200 m.
- Územie hry je v `src/core/area.ts` (`AREA`). Od `x = 3400` na východ sú dáta z `galanta.json`.

## 4. Zdroje

**OSM** cez Overpass. Dotazy sú v `kosuty/osm.txt` a `galanta/osm.txt`, pre inú obec sa v nich vymení len výrez. Výrez mesta bol `48.1780,17.5900,48.2290,17.6900`.

```bash
curl -o osm.json --data-urlencode data@../../tools/pipeline/galanta/osm.txt https://overpass-api.de/api/interpreter
```

**Ortofoto** sú dlaždice `https://ofmozaika.tiles.freemap.sk/{z}/{x}/{y}.jpg`.

| Zoom | Na čo |
|---|---|
| 16 | celý región, farba zeme v diaľke |
| 18 | obce a okolie ciest, z neho sa číta väčšina vecí |
| 20 | hroby a drobnosti |

```bash
cd work && python3 ../tools/pipeline/dlazdice.py 18 4400,-3000,9250,800
```

Obdĺžnik je `x0,y0,x1,y1` v metroch, y na sever.

**Textúry povrchov** sú z ambientCG (CC0): sťahuje ich `get.py`, balí `pack.py`, listy stromov robí `leaves.py`.

LIDAR ani kataster sa nepoužili. Terén je preto rovný okrem brehov, priekop, hrádzí a nadjazdov.

## 5. Kroky

Knižnice: numpy, opencv, shapely, scipy, Pillow. Pracuje sa v priečinku `work/`, ktorý git ignoruje. Každý krok zapíše medzivýsledok (`A.pkl`, `C.pkl`…) a ďalší z neho číta.

| Krok | Čo robí | Mesto | Košúty | Galanta a Gáň |
|---|---|---|---|---|
| A | graf ciest, šírka vozovky zo snímky, spevnené plochy, chodníky | `roadmeas.py`, `stepA.py` | `kA` | `gA` |
| B | čiary, priechody, značky, koľaje, voda, využitie územia, múry, zastávky, vedenia | `stepB.py` | `kB` | `gB` |
| C | domy: krídla, strana do ulice, spoločné steny, farba strechy, výška z tieňa | `stepC.py` | `kC` | `gC` |
| D | stromy zo snímky, overené tieňom | `stepD.py`, `stepD2.py`, `stepD3.py` | `kD` | `gD` |
| E | ploty, brány, živé ploty, stĺpy | `stepE.py` | `kE` | `gE` |
| F | podklad zeme bez striech, tieňov a korún | `stepF.py` | `kF` | `gF` |
| G | typ domu a strechy, zabalenie do JSON | `stepG.py` | `kG` | `gG` |
| H | brehy, priekopy, hrádze, voda | `stepH.py` | v `merge.py` | v `gG` |
| I | spevnené dvory a parkoviská (klasifikátor `hard1.py`, `hard3.py`) | `hard3.py` | `kI` | `gI` |
| J | hroby, len poloha a tvar | `graves1.py` až `graves3.py` | `kJ` | – |
| K | plodiny na poliach a smer riadkov | `fields.py` | `kK` | `gK` |
| L, M | záverečné opravy: nájazdy brán, medzery medzi plochami, ploty pri asfalte | – | `kL`, `kM` | `gL` |
| N | **nadjazdy:** výšky, násypy, piliere | – | – | `gN` |
| Z | kopírovanie do `src/assets/data` | ručne | ručne | `gZ` |

Iba mesto má navyše `stepI.py` s `mainstreet.py` (ručne prečítaná Fučíkova), `shad.py` a `roofs.py` (spresnené výšky a strechy).

**Spustenie**

```bash
cd work/galanta && PY=python3 sh ../../tools/pipeline/galanta/vsetko.sh
cd work/kosuty  && sh ../../tools/pipeline/kosuty/vsetko.sh
```

Oba skripty majú v hlavičke vypísané, aké vstupy potrebujú. Poradie pre Galantu je `A B C D E G I L N F K Z`. Mesto spúšťací skript nemá, jeho kroky sa púšťali ručne, niektoré opakovane, a tabuľka je logické poradie.

**Čo je dobré vedieť o metódach**

- **Výška domu** = dĺžka tieňa × 0,65. Smer tieňa na snímke je `(-0.16, 0.987)`.
- **Tvar strechy:** jas snímky sa porovná s modelom osvetlenej sedlovej a valbovej strechy (slnko: azimut 170,8°, výška 34°).
- **Šírka cesty** sa meria priečnymi rezmi snímky. Kde rez nevyjde, použije sa predvolená šírka podľa triedy cesty.
- **Strom** sa uzná, len keď má na správnom mieste tieň. Z tieňa je aj jeho výška.
- **Hlavná ulica** sa zapisuje ako vzdialenosť `s` pozdĺž osi a odstup `o` od nej, nie ako x a y.
- **Ručné opravy domov** sú vo `fix.json` podľa OSM ID, nikdy podľa poradia v zozname.

## 6. Nadjazdy

Hra má v každom bode jednu výšku zeme. Most nad cestou alebo traťou preto **nestačí nakresliť**, musí prejsť krokom N, inak ostane ležať na zemi a križuje sa so spodnou cestou.

1. V OSM nájdi úsek s `bridge=yes`, ktorý vedie nad cestou alebo traťou, a cesty, ktoré naň nadväzujú.
2. Pridaj ho do zoznamu `KDE` v `gN.py`:
   - `cesty` sú OSM čísla ciest za sebou v smere osi, `most` je samotný most,
   - `W` je polovica šírky vozovky, `H` výška mostovky,
   - `konce` hovorí, kde začína nábeh a aký dlhý je zjazd,
   - `rozp` je vzdialenosť pilierov, `stlpy` ich odstup od osi, `chodnik=1` pridá chodník,
   - `do` pripojí vetvu k inému nadjazdu.
3. Skontroluj výrez, ktorý vyrobí `gN.py --obr`.

V hre z toho vychádza:

- `src/core/nad.ts` sú výšky. Kto sa pýta na výšku bez vlastného `y`, dostane **spodnú** úroveň. Čokoľvek, čo sa po mape hýbe, musí `y` posielať: `town.height(x, z, y)`, `surfAt(x, z, y)`, `town.nearest(…, y)`, `town.route(…, y0, y1)`.
- `src/world/nadjazd.ts` je stavba: násyp, nosníky, piliere, zábradlie, zvodidlá, kolízie.

## 7. Dáta

| Súbor | Obsah |
|---|---|
| `town.json` | Sládkovičovo a Košúty |
| `galanta.json` | Galanta, Nebojsa, Gáň; pri štarte ho pripojí `join()` v `data.ts` |
| `ground_<názov>.webp` | farba zeme po územiach |
| `fields.webp`, `fields_g.webp` | plodiny a smer riadkov |

Najdôležitejšie kľúče v JSON: `nodes` a `edges` (graf ciest), `surf` (spevnené plochy), `marks` (čiary), `b` (domy), `trees`, `fences`, `gates`, `rails`, `lu` (využitie územia), `wat`, `slope`, `deck` (voda a brehy), `hard` (dvory), `nad` (nadjazdy).

- Cesta: `[uzol A, uzol B, trieda, príznaky, šírka v cm, názov, rýchlosť, body]`. Trieda 0 je hlavná cesta, 4 poľná. Príznaky: 1 jednosmerka, 2 kruháč, 4 vjazd, 8 most, 16 poľná cesta.
- Dom: na pozícii 11 je obrys, 13 krídla, 14 OSM ID, 15 diery.
- `galanta.json` má v `old` počty uzlov, ciest, domov a názvov z `town.json`, na ktoré nadväzuje. **Ak sa tieto počty v `town.json` zmenia, treba Galantu vyrobiť znova.**

## 8. Z dát na 3D

- `src/core/data.ts`: načítanie, bloky, výšky, hľadanie najbližšej cesty, navigácia.
- `src/world/ground.ts` a `src/gfx/mat.ts`: zem, vozovky, čiary, obrubníky. Farba je z ortofota, detail z textúr.
- `src/world/buildings.ts`: `layout()` navrhne dom, `building()` ho postaví. Náhoda má základ v OSM ID, takže dom je vždy rovnaký.
- `src/world/facade.ts`: okná, dvere a ploty kreslené do atlasu.
- `src/world/trees.ts`, `grass.ts`, `fields.ts`: stromy, tráva, plodiny.
- `src/world/street.ts`, `streets.ts`, `roadside.ts`: značky, stĺpy, drobnosti ulíc, zvodidlá.
- `src/world/surf.ts`: aký povrch je pod kolesom, podľa neho sa riadi fyzika, chodci aj tráva.
- `src/world/world.ts`: zjednodušené domy sú vždy, detail sa načítava do 330 m od hráča.
- `src/phys/phys.ts`: kolízie z tých istých dát po blokoch.

**Ručné miesta**

- Mesto: `landmarks.ts`, `works.ts`, `market.ts`, `lots.ts`, `fuel.ts`, `thermal.ts`, `kemp.ts`, `mlyn.ts`, `cemetery.ts`
- Košúty: `kosuty.ts`
- Galanta a Gáň: `galanta.ts`, `galmesto.ts`, `galkraj.ts`, vymyslené kanály v `kanal.ts`

Pomôcky v `landmarks.ts`: `bat(x, sever)` nájde dom, `reshape()` mu zmení obrys, `split()` ho rozdelí. Steny, strechu a okná určuje objekt `Style`.

## 9. Kde opraviť chybu

| Čo je zle | Kde to opraviť |
|---|---|
| jeden dom má zlú strechu, výšku alebo krídla | `fix.json` podľa OSM ID, alebo `Style` v ručnom mieste |
| známa budova alebo miesto nevyzerá ako v skutočnosti | ručné miesto v `src/world` |
| rovnaká chyba na viacerých miestach | príslušný krok v `tools/pipeline`, potom ho pustiť znova aj s nasledujúcimi |
| cesta vedie inokade než v skutočnosti | najprv overiť OSM; ak je chyba tam, stiahnuť nový výrez alebo opraviť krok A |
| most leží na zemi | krok N, kapitola 6 |
| zlá farba zeme | krok F |

Kvôli jednej drobnosti sa celá pipeline nepúšťa. `town.json` ani `galanta.json` sa neprepisujú ručne, lebo ďalšie spustenie skriptov by opravu zmazalo.

## 10. Overenie

1. Spusti `npm run dev` a otvor hru s `?dev`. V konzole prehliadača je potom `__g`.
2. `__g.view(x, y, z, cx, cy, cz, uhol)` postaví kameru na miesto a smer záberu zo Street View. `__g.unview()` ju vráti.
3. `__g.top(x, z, výška)` ukáže pohľad zhora s mriežkou súradníc na porovnanie s ortofotom.
4. Porovnaj vedľa seba skutočnosť a hru: polohu, šírku, výšku, farbu, čo je vpredu a čo vzadu.
5. Prejdi miesto autom oboma smermi, pri mostoch hore aj dole.
6. Skontroluj misie a preteky, ktoré tadiaľ vedú, a mapu v rohu.
7. Spusti `npx tsc --noEmit` a `npm run build`.

## 11. Nová obec

Vzorom je `tools/pipeline/galanta`, je novší než Košúty a výsledok dáva do samostatného súboru.

1. Stiahni OSM výrez a dlaždice v zoomoch 16 a 18. Počiatok súradníc nemeň.
2. Skopíruj `galanta/` a v `g_common.py` uprav územie: `WB` (celé), `REG18` (podrobné časti) a `X0,Y0,X1,Y1`. Prejdi aj výrezy a súradnice zapísané priamo v ostatných krokoch, hlavne `REG` v kroku F, zoznam `KDE` v kroku N a `fix.json`.
3. Spusti `vsetko.sh`.
4. V hre doplň:
   - `AREA`, `obec()` a `eastChunks()` v `src/core/area.ts`,
   - `REG` a `regOf` v `src/world/ground.ts`,
   - `KNOWN` v `src/core/data.ts`, aby sa do prečítaného územia nedoplnil vymyslený les,
   - raster zelene v `src/world/surf.ts` a plodín v `src/world/fields.ts`,
   - texty na kraji mapy v `src/game/edge.ts`.
5. `join()` dnes pripája jeden súbor. Ďalšiu mapu treba pripojiť až za Galantu a jej indexy počítať od nového konca.
6. Ručne dorob kostol, úrad, námestie, stanicu a hlavnú cestu.
7. Skontroluj všetky mosty nad cestami a traťami.
8. Prejdi kapitolu 10 a vyskúšaj aj staré misie a starú uloženú hru.

## 12. Na čo si dať pozor

- **Pracovné dáta nie sú v gite.** Priečinok `work/` je len na počítači, kde sa mapa vyrábala, a k 26. 12. 2026 obsahuje dlaždice a medzivýsledky Galanty. Pracovné dáta mesta a Košút už neexistujú, ich pregenerovanie znamená všetko stiahnuť znova.
- **Skripty mesta majú cesty z pôvodného priečinka** (`out/`, `town_prev.json`, `graves.json`), pred spustením ich skontroluj.
- **`roofs.py` používa poradie domu**, nie OSM ID. S novým výrezom OSM sa poradie posunie.
- **Klasifikátor dvorov** sa neučí znova, natrénovaný je v `tools/pipeline/hard.npz`.
