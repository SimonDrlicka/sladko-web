# Ako vzniká mapa

Záväzný postup pre všetko, čo sa týka ciest, domov, terénu a zelene: Sládkovičovo, Košúty, Galanta, Gáň, Sereď s okolím, Senec s jazerami, Šaľa s Večou aj každá ďalšia obec. Kto mení mapu, začína tu.

## 1. Princíp

Mapa sa nemodeluje ručne v 3D programe a nesťahuje sa hotová z Google. Skladá sa z troch vrstiev, vždy v tomto poradí:

1. **OpenStreetMap** dáva geometriu: osi ciest, pôdorysy domov, čísla domov, koľaje, vodu, využitie územia.
2. **Ortofotomapa** dáva to, čo v OSM nie je: šírku a odtieň vozovky, farby striech, výšky z tieňov, stromy, spevnené dvory, farbu zeme.
3. **Ručné úpravy** podľa ortofota a Street View riešia miesta, ktoré ľudia poznajú: námestie, hlavnú ulicu, kostol, stanicu, mosty.

Python skripty v `tools/pipeline` to raz offline zabalia do súborov v `src/assets/data`. Hra z nich v prehliadači generuje 3D geometriu, textúry aj kolízie.

```
OSM (osm.json) ─┐
                ├─> tools/pipeline ─> *.json, ground_*.webp, fields*.webp, jazera*.webp ─> src/world ─> 3D svet
orthofoto (tiles)┘                                                   src/world/<miesto>.ts ─┘ ručné miesta
```

## 2. Pravidlá

- **Najprv skutočnosť, potom odhad.** Čo je v OSM alebo na snímke, to sa nevymýšľa. Odhad (plot, okná, omietka) sa robí až tam, kde dáta nie sú.
- **Chyba sa opravuje tam, kde vznikla.** Ak sa opakuje na viacerých miestach, patrí do skriptu. Ak je jedna, patrí do `fix.json` alebo do ručného miesta. Zhodnotenie je v kapitole 9.
- **Street View je len na pozeranie.** Do hry ani do repozitára nejde žiadny jeho obrázok ani výrez.
- **Žiadne skutočné značky a mená súkromných osôb.** Názvy obchodov, púmp a firiem sú paródie.
- **Cintoríny a pomníky** stoja na svojich miestach, bez mien, bez hrania a bez žartov. To isté platí pre bývalý pracovný a koncentračný tábor v Seredi: budovy tam sú, nič sa pri nich nehrá.
- **Názvy z OSM sa pred použitím prečítajú.** Miestne názvy bývajú aj urážlivé, také sa v hre neukazujú. Ulica bez tabule a bez mena sa zapíše do `BEZ_MENA` v `uzemie.py`.
- **Poradie starých uzlov, ciest a domov sa nemení.** Odkazujú naň misie aj uložené hry. Nové veci idú vždy na koniec.
- **Uvádzajú sa zdroje:** © prispievatelia OpenStreetMap (ODbL), ortofotomozaika © GKÚ Bratislava, NLC (CC BY 4.0) a výšky haldy z Copernicus DEM (celé znenie je v `glo30.py`). Sú v `README.md` aj v hre v časti O hre.
- **Berie sa len to, čo je voľne dostupné.** Keď server sťahovanie odmietne alebo je vrstva platená, hľadá sa iný zdroj. Blok sa neobchádza.
- **Dlaždice sa sťahujú šetrne:** 3 vlákna, pauza 0,25 s, stiahnuté sa neberie znova. Robí to `dlazdice.py`.

## 3. Súradnice

- Počiatok je `lat 48.2030, lon 17.6420`, jednotka je meter. **Pre žiadnu obec sa nemení.**
- `x = (lon − 17.6420) · cos(48.2030°) · 111320` na východ, `y = (lat − 48.2030) · 111132` na sever. Prevod robia `xy()` a `ll()` v `geo_common.py`.
- V three.js platí `X = x`, `Z = −y`. Skripty a dáta majú y na sever, kód hry má z na juh. Pri ručných miestach si vždy prečítaj komentár na začiatku súboru, väčšina používa `[x, sever]`.
- V JSON sú body v centimetroch, stromy v decimetroch. Na metre ich prevádza `Town.load()` v `src/core/data.ts`.
- Svet sa delí na bloky 200 × 200 m.
- Územie hry je v `src/core/area.ts` (`AREA`). Z ktorého súboru sú dáta miesta, hovorí `mapa(x, z)`: 0 je `town.json`, 1 `galanta.json` (od `x = 3400` na východ), 2 `sered.json` (na sever od Galanty a Sládkovičova), 3 `senec.json` (od `x = −4000` na západ), 4 `sala.json` (od `x = 9200` na východ).

## 4. Zdroje

**OSM** cez Overpass. Dotazy sú v `kosuty/osm.txt`, `galanta/osm.txt`, `sered/osm.txt`, `senec/osm.txt` a `sala/osm.txt`, pre inú obec sa v nich vymení len výrez. Výrez mesta bol `48.1780,17.5900,48.2290,17.6900`.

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

**Výšky** má z dát len halda niklovky, a to z modelu Copernicus DEM GLO-30. Je to radarové meranie z rokov 2011 až 2015 s bodom 30 m a meria aj koruny stromov a strechy. Zvyšok terénu je rovný okrem brehov, priekop, hrádzí a nadjazdov. Kataster sa nepoužil. **Hĺbky jazier** v dátach nie sú, sú odhadnuté zo vzdialenosti od brehu (kapitola 5, Jazerá).

Presnejší model DMR 5.0 (ÚGKK SR, CC BY 4.0) v mape nie je. Geoportál automatické sťahovanie odmieta a podrobné tieňovanie na Freemape je od priblíženia 16 platené. Kto ho chce použiť, musí si výrez stiahnuť ručne v prehliadači.

## 5. Kroky

Knižnice: numpy, opencv, shapely, scipy, Pillow. Pracuje sa v priečinku `work/`, ktorý git ignoruje. Každý krok zapíše medzivýsledok (`A.pkl`, `C.pkl`…) a ďalší z neho číta.

| Krok | Čo robí | Mesto | Košúty | Galanta, Gáň, Sereď, Senec a Šaľa |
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
| J | **jazerá** na kúpanie a člny: vzdialenosť od brehu, pláže, farba hladiny | – | – | `gJ` (len kde je v `uzemie.py` `JAZERA`) |
| K | plodiny na poliach a smer riadkov | `fields.py` | `kK` | `gK` |
| L, M | záverečné opravy: nájazdy brán, medzery medzi plochami, ploty pri asfalte | – | `kL`, `kM` | `gL` |
| N | **nadjazdy:** výšky, násypy, piliere | – | – | `gN` |
| Z | kopírovanie do `src/assets/data` | ručne | ručne | `gZ` |

**Galanta, Sereď, Senec a Šaľa majú spoločné skripty** `tools/pipeline/galanta/g*.py`. Čo sa medzi mapami líši, je v súbore `uzemie.py`: Galanta ho má v `tools/pipeline/galanta`, Sereď v `tools/pipeline/sered`, Senec v `tools/pipeline/senec`, Šaľa v `tools/pipeline/sala`. Skript si ho vyberie podľa mena pracovného priečinka (`work/galanta`, `work/sered`, `work/senec`, `work/sala`). Kto mení spoločný krok, musí overiť, že sa ostatné mapy nezmenili: pustí ich v kópii pracovného priečinka a porovná výsledné JSON súbory.

| V `uzemie.py` | Význam |
|---|---|
| `STARE` | mapy, na ktoré sa nadväzuje, v poradí, v akom ich spája hra |
| `X0,Y0,X1,Y1`, `BOUNDS`, `WB` | celé územie po blokoch 200 m |
| `REG18` | kde sú podrobné dlaždice (zoom 18) |
| `ODREZ`, `OKRAJ` | čo na hranici so starou mapou odrezať, aby cesta nebola dvakrát |
| `CESTY`, `SIRKA` | čísla ciest a šírky odmerané na snímke |
| `SIR_STAVBA` | šírka zemnej pláne pod rozostavanou cestou (`highway=construction`) |
| `PREMENUJ` | ulica pomenovaná po skutočnej firme: názov v OSM a názov v hre |
| `BEZ_MENA`, `NAVYSE`, `VYNECHAJ` | ulice bez mena; cesty, ktoré v OSM chýbajú a sú obkreslené z ortofota; OSM čísla ciest, ktoré sa do hry nedajú (napríklad obslužný pruh nalepený na násyp) |
| `ZAKL_PRUHY` | koľko pruhov má pás diaľnice bez odbočovacích: R1 má dva, D1 pri Senci tri |
| `KOLAJE`, `KOLAJE_V` | hlavné koľaje a kde sa odrežú |
| `NASTUPISTIA` | nástupištia, ktoré sú v OSM len čiarou: číslo cesty a šírka naľavo a napravo |
| `SLNKO` | časť mapy je na snímke z iného dňa: azimut a výška slnka pre bod `x, y`, inak `None` |
| `ZVODIDLA` | `False` vynechá zvodidlá z OSM. V Šali viedlo jedno cez jazdný pruh. Zvodidlá pri mostoch stavia hra sama |
| `SIROKY`, `SNIMKY`, `POLIA` | obrázky zeme a plodín |
| `BEZULIC`, `NAM`, `VEDENIA` | obec bez názvov ulíc, pomenované verejné budovy, elektrické vedenia |
| `KDE`, `AUTO`, `HRADZE`, `UZLY`, `RIMSA`, `VETVY3` | nadjazdy a hrádze, kapitola 6 |
| `JAZERA` | jazerá alebo rieka na kúpanie a člny: OSM čísla plôch (relácie záporne), výrez, názov súboru a `krok` rastra v metroch (jazerá 2, Váh 4) |

**Halda niklovky** má navyše dva skripty, púšťajú sa po kroku Z:

1. `sered/glo30.py` stiahne výšky z verejného úložiska Copernicus DEM. Číta len jednu dlaždicu, nie celý súbor.
2. `sered/halda.py` z nich odčíta okolitú rovinu, zaostrí svahy a oreže ich pätou podľa ortofota. Lom a cesty sú novšie než meranie, preto sú obkreslené zo snímky. Výška stien lomu je z dĺžky ich tieňa.

Vznikne výškový raster `halda_v.webp` a farba `halda_f.webp`, v hre ich číta `src/world/halda.ts`. Rovnaké čísla územia musia byť v skripte aj v tomto súbore. Po zmene haldy prejdi autom všetky jej cesty a zopakuj misie `upratovanie`, `halda`, `balik` a `varenie`.

**Jazerá** (Slnečné jazerá a Čiernovodské jazero v Senci) majú na rozdiel od rybníkov skutočnú hladinu, dno, plávanie a člny:

1. Krok B uzavrie obrys jazera o 4 m, aby móla nakreslené v OSM ako súš nespravili vo vode násyp. Móla sa potom stavajú v hre.
2. Krok G dá jazeru druh `2` v `wat` a nízky breh. Hladina je 0,8 m pod okolím.
3. Krok I na pláži zmení svetlé plochy z betónu na piesok.
4. Krok J vyrobí `jazera.webp` (2 m na bod: červená je vzdialenosť od brehu, zelená pláž, modrá na súši vzdialenosť od vody) a `jazera_f.webp` (farba hladiny z ortofota).
5. Hĺbku počíta `src/core/jaz.ts` zo vzdialenosti od brehu: pláž klesá pozvoľna, breh po ťažbe štrku strmo, hlbšie jamy sú v `JAMY`. Je to odhad, skutočné merania verejne nie sú.
6. Hladinu kreslí `src/world/jazero.ts`, dno a život pod vodou `podvodou.ts`, breh, móla a chaty `senecjaz.ts`.

**Váh pri Šali** ide tou istou cestou ako jazerá, len s rastrom 4 m na bod (`vah.webp`, `vah_f.webp`). Veľkých vôd môže byť viac, zoznam `VODY` je v `src/core/jaz.ts` a hra počíta s tou, pri ktorej stojí hráč. Člny končia pri železničnom moste, lebo ten leží v hre nízko nad vodou. V Seredi je Váh stále len plytký pás z kroku G.

**Snímka z iného dňa.** Letecká mapa je poskladaná z viacerých náletov a tiene na nej potom majú iný smer aj dĺžku. Od `x = 12700` na východ svieti slnko z azimutu 144,5° a výšky 57,2°, namerané na vežiakoch so známym počtom podlaží. Nastavuje sa to funkciou `SLNKO` a používajú ju kroky C (výška domu a tvar strechy), D (strom a jeho tieň, aj husté porasty) a F (čo z podkladu zmazať: tieň, vyklonené steny vysokých domov). Pred novou mapou si preto pozri tiene na jej východnom aj západnom okraji.

Iba mesto má navyše `stepI.py` s `mainstreet.py` (ručne prečítaná Fučíkova), `shad.py` a `roofs.py` (spresnené výšky a strechy).

**Spustenie**

```bash
cd work/galanta && PY=python3 sh ../../tools/pipeline/galanta/vsetko.sh
cd work/sered   && PY=python3 sh ../../tools/pipeline/sered/vsetko.sh
cd work/senec   && PY=python3 sh ../../tools/pipeline/senec/vsetko.sh
cd work/sala    && PY=python3 sh ../../tools/pipeline/sala/vsetko.sh
cd work/kosuty  && sh ../../tools/pipeline/kosuty/vsetko.sh
```

Skripty majú v hlavičke vypísané, aké vstupy potrebujú. Poradie pre Galantu aj Sereď je `A B C D E G I L N F K Z`, Senec a Šaľa majú pred `Z` ešte `J`. Mesto spúšťací skript nemá, jeho kroky sa púšťali ručne, niektoré opakovane, a tabuľka je logické poradie.

**Čo je dobré vedieť o metódach**

- **Výška domu** = dĺžka tieňa × 0,65. Smer tieňa na snímke je `(-0.16, 0.987)`. Oboje platí len pre obvyklý deň snímkovania, inak rozhoduje `SLNKO`.
- **Tvar strechy:** jas snímky sa porovná s modelom osvetlenej sedlovej a valbovej strechy (slnko: azimut 170,8°, výška 34°).
- **Šírka cesty** sa meria priečnymi rezmi snímky. Kde rez nevyjde, použije sa predvolená šírka podľa triedy cesty.
- **Strom** sa uzná, len keď má na správnom mieste tieň. Z tieňa je aj jeho výška.
- **Hlavná ulica** sa zapisuje ako vzdialenosť `s` pozdĺž osi a odstup `o` od nej, nie ako x a y.
- **Ručné opravy domov** sú vo `fix.json` podľa OSM ID, nikdy podľa poradia v zozname.
- **Čiary na cestách s viacerými pruhmi** sa pri Seredi počítajú zo značiek OSM `lanes`, `lanes:forward` a `lanes:backward`, nie zo šírky vozovky. R1 má pruhy po 3,75 m a vpravo krajnicu. Rovnako sa čísluje D1.
- **Kmeň stromu** hra pri načítaní odsunie aspoň 1,2 m od okraja poľnej cesty, po ktorej sa jazdí (`src/core/data.ts`). Koruna na snímke cestu presahuje, kmeň nie.

## 6. Nadjazdy

Hra má v každom bode jednu výšku zeme. Most nad cestou alebo traťou preto **nestačí nakresliť**, musí prejsť krokom N, inak ostane ležať na zemi a križuje sa so spodnou cestou.

1. V OSM nájdi úsek s `bridge=yes`, ktorý vedie nad cestou, traťou alebo riekou.
2. Pridaj ho do zoznamu `AUTO` v `uzemie.py` danej mapy:
   - `most` je OSM číslo mosta, pri viacerých kusoch za sebou ich zoznam,
   - `H` je výška mostovky, `nabeh` dĺžka násypu pred mostom a za ním,
   - `rozp` je vzdialenosť pilierov, `stlpy` ich odstup od osi, `chodnik=1` pridá chodník,
   - `None` v `nabeh` znamená, že most na tej strane končí vo výške: buď naň nadväzuje ďalší most a medzi nimi vznikne násyp, alebo je nedostavaný. Vtedy pridaj aj `visi=1` a koniec visí do prázdna,
   - `kr` je sklon mostovky k jej koncom, bez zadania 0,015. Dlhý most potrebuje menej.

   Cesty pred mostom a za ním si krok nájde sám. Z každej križovatky na násype spraví rampu až na zem alebo na ďalší násyp.
3. Keď krátka spojka na rampe vyjde ako schod, daj jej uzlu pevnú výšku v `UZLY` (`x, y, výška`).
4. Protipovodňové násypy bez mosta: `HRADZE` zdvihne všetky hrádze s `embankment=dyke` na výšku koruny aj s cestičkou. `koruna` je šírka pásu okolo osi, v ktorom spevnená plocha z fotky nie je prekážkou pre svah. Bez nej by hrádza s asfaltovou cestičkou mala zvislé steny.
5. Skontroluj výrez, ktorý vyrobí `gN.py --obr`, a najväčší sklon vo výpise. Cesta má mať do 6 %, rampa do 8 % a krátka spojka najviac 12 %.
6. Násyp medzi dvoma mostami, ktorý má nesť rovnaké chodníky a zábradlie ako ony, zapíš do `RIMSA`. Farebné zábradlie a zvodidlo pri chodníku má `MODRE` v `nadjazd.ts`.
7. Keď chodník alebo účelová cesta vychádza na násyp zboku, zapni `VETVY3`. Inak ju krok berie ako prekážku a zúži korunu hlavnej cesty až po okraj vozovky.
8. Prejdi nadjazd autom po celej dĺžke, nielen na vrchu mosta. V Šali auto zastavilo až na zjazde, na zvodidle z OSM.

Galanta používa starší zoznam `KDE`, kde sa cesty vypisujú ručne: `cesty` sú OSM čísla za sebou v smere osi, `most` samotný most, `W` polovica šírky vozovky, `konce` začiatok nábehu a dĺžka zjazdu, `do` pripojí vetvu k inému nadjazdu.

V hre z toho vychádza:

- `src/core/nad.ts` sú výšky. Kto sa pýta na výšku bez vlastného `y`, dostane **spodnú** úroveň. Čokoľvek, čo sa po mape hýbe, musí `y` posielať: `town.height(x, z, y)`, `surfAt(x, z, y)`, `town.nearest(…, y)`, `town.route(…, y0, y1)`.
- `src/world/nadjazd.ts` je stavba: násyp, nosníky, piliere, zábradlie, zvodidlá, kolízie. Pilier v rieke stojí na jej dne, nie na hladine.
- Stredové zvodidlo R1 a D1 je v `src/world/roadside.ts`. Na moste stojí na mostovke, ak sa obe polovice cesty dotýkajú.

## 7. Dáta

| Súbor | Obsah |
|---|---|
| `town.json` | Sládkovičovo a Košúty |
| `galanta.json` | Galanta, Nebojsa, Gáň; pri štarte ho pripojí `join()` v `data.ts` |
| `sered.json` | Sereď, Dolná Streda, Šintava, Veľká Mača, cesta R1; pripája sa až za Galantu |
| `senec.json` | Senec, Kráľová pri Senci, Nový Svet, cesta I/62 od Sládkovičova, diaľnica D1; pripája sa až za Sereď |
| `sala.json` | Šaľa, Veča, Kajal, Topoľnica, Kráľová a Dlhá nad Váhom, priehrada, rozostavaný obchvat, chemička; pripája sa až za Senec |
| `ground_<názov>.webp` | farba zeme po územiach |
| `fields.webp`, `fields_g.webp`, `fields_s.webp`, `fields_n.webp`, `fields_v.webp` | plodiny a smer riadkov |
| `jazera.webp`, `jazera_f.webp` | jazerá v Senci: vzdialenosť od brehu a pláže; farba hladiny |
| `vah.webp`, `vah_f.webp` | to isté pre Váh pri Šali |
| `halda_v.webp` | výška haldy niklovky v cm: červená × 256 + zelená; modrá je cesta, kde nestojí strom |
| `halda_f.webp` | farba haldy |

Najdôležitejšie kľúče v JSON: `nodes` a `edges` (graf ciest), `surf` (spevnené plochy), `marks` (čiary), `b` (domy), `trees`, `fences`, `gates`, `rails`, `lu` (využitie územia), `wat`, `slope`, `deck` (voda a brehy), `hard` (dvory), `nad` (nadjazdy).

- Cesta: `[uzol A, uzol B, trieda, príznaky, šírka v cm, názov, rýchlosť, body]`. Trieda 0 je hlavná cesta, 4 poľná. Príznaky: 1 jednosmerka, 2 kruháč, 4 vjazd, 8 most, 16 poľná cesta, 32 rýchlostná cesta alebo diaľnica, 64 jej vetva.
- Dom: na pozícii 11 je obrys, 13 krídla, 14 OSM ID, 15 diery.
- `galanta.json` má v `old` počty uzlov, ciest, domov a názvov z `town.json`, na ktoré nadväzuje, `sered.json`, `senec.json` a `sala.json` zas počty za všetkými mapami pred sebou spolu. **Ak sa počty v staršej mape zmenia, treba všetky mapy za ňou vyrobiť znova.**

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
- Galanta a Gáň: `galanta.ts`, `galmesto.ts`, `galkraj.ts`, gymnázium aj s vnútrom `gympel.ts`, vymyslený byt vo vežiaku `byt.ts`, vymyslený polovičný dom na poli pri priecestí `poldom.ts`, vymyslené kanály v `kanal.ts`
- Sereď, Dolná Streda a Šintava: `sered.ts`, areál niklovky `niklovka.ts`, jej halda `halda.ts`
- Senec a Kráľová pri Senci: `senec.ts`, breh jazier `senecjaz.ts`, aquapark `senecaqua.ts`, vymyslená práčovňa `pracovna.ts`
- Šaľa, Veča a dediny okolo: `sala.ts`, chemička `dusno.ts` (v skutočnosti iný názov), Váh, priehrada, lodenica a železničný most `salavah.ts`
- Miesta, ktoré sa menia s príbehom, nie sú v dátach, stavia ich hra. Medzeru, zábrany a neskôr provizórny most na obchvate má `src/missions/most24.ts`: pri otvorení pridá do `NAD` nový kus mostovky, do grafu cestu a prekreslí mapu, kompu a jej rampy má `sal6set.ts`. V `sala.json` zostáva obchvat nedostavaný, ako na snímke
- Čerpačky vo všetkých obciach: `fuel.ts`. Strecha, stojany a obchod sa osadia podľa ortofota funkciou `pumpa()`, najlepšie na obrys strechy z OSM.
- Nástupištia autobusovej stanice sa kreslia podľa ortofota, v OSM bývajú len ako body.

Pomôcky v `landmarks.ts`: `bat(x, sever)` nájde dom, `reshape()` mu zmení obrys, `split()` ho rozdelí. Steny, strechu a okná určuje objekt `Style`.

## 9. Kde opraviť chybu

| Čo je zle | Kde to opraviť |
|---|---|
| jeden dom má zlú strechu, výšku alebo krídla | `fix.json` podľa OSM ID, alebo `Style` v ručnom mieste |
| známa budova alebo miesto nevyzerá ako v skutočnosti | ručné miesto v `src/world` |
| rovnaká chyba na viacerých miestach | príslušný krok v `tools/pipeline`, potom ho pustiť znova aj s nasledujúcimi |
| cesta vedie inokade než v skutočnosti | najprv overiť OSM; ak je chyba tam, stiahnuť nový výrez alebo opraviť krok A |
| most leží na zemi, na rampe je schod | krok N, kapitola 6 |
| v OSM chýba poľná cesta | `NAVYSE` v `uzemie.py`, obkresliť z ortofota |
| ulica má mať inú šírku | `SIRKA` v `uzemie.py` |
| zlá farba zeme | krok F |
| cez vozovku vedie zvodidlo z OSM | `ZVODIDLA` v `uzemie.py` |
| koruna násypu je pri odbočke chodníka užšia než cesta | `VETVY3` v `uzemie.py`, kapitola 6 |
| ihrisko alebo plot zasahuje do cesty | `ustup()` v `src/world/galkraj.ts`, obdĺžnik ihriska od cesty ustúpi |
| pri móle je vo vode násyp | krok B, uzavretie obrysu jazera |

Kvôli jednej drobnosti sa celá pipeline nepúšťa. `town.json`, `galanta.json`, `sered.json`, `senec.json` ani `sala.json` sa neprepisujú ručne, lebo ďalšie spustenie skriptov by opravu zmazalo.

## 10. Overenie

1. Spusti `npm run dev` a otvor hru s `?dev`. V konzole prehliadača je potom `__g`.
2. `__g.view(x, y, z, cx, cy, cz, uhol)` postaví kameru na miesto a smer záberu zo Street View. `__g.unview()` ju vráti.
3. `__g.top(x, z, výška)` ukáže pohľad zhora s mriežkou súradníc na porovnanie s ortofotom.
4. Porovnaj vedľa seba skutočnosť a hru: polohu, šírku, výšku, farbu, čo je vpredu a čo vzadu.
5. Prejdi miesto autom oboma smermi, pri mostoch hore aj dole.
6. Pri väčšej zmene over prekážky na všetkých cestách naraz: po každej hrane grafu pošli v oboch pruhoch lúč vo výške nárazníka (`g.phys.cast`) a pozri si každý zásah, ktorý nie je auto. Nájde to ploty, stromy, stĺpy aj detské ihriská zasahujúce do vozovky.
7. Skontroluj misie a preteky, ktoré tadiaľ vedú, a mapu v rohu.
8. Spusti `npx tsc --noEmit` a `npm run build`.

## 11. Nová obec

Vzorom je `tools/pipeline/sered`, pre obec s jazerom alebo diaľnicou `tools/pipeline/senec` a pre obec s riekou, hrádzami, rozostavanou cestou alebo snímkou z iného dňa `tools/pipeline/sala`. Majú len nastavenie, kroky berú z `tools/pipeline/galanta`.

1. Založ `work/<obec>` a `tools/pipeline/<obec>`. Stiahni OSM výrez a dlaždice v zoomoch 16 a 18. Počiatok súradníc nemeň.
2. Skopíruj `sered/uzemie.py`, `osm.txt`, `vsetko.sh` a prázdny `fix.json` (`{}`) a uprav ich. Do `STARE` patria všetky hotové mapy v poradí, v akom ich spája hra.
3. Spusti `vsetko.sh`. Prvé spustenie rob po krokoch a pri každom pozri kontrolný obrázok.
4. V hre doplň:
   - `AREA`, `mapa()`, `obec()` a `chunksOf()` v `src/core/area.ts`,
   - názov súboru do zoznamu v `Town.load()` v `src/core/data.ts`, vždy na koniec, a tam aj `KNOWN` (kde sú stromy zo snímky a netreba vymýšľať les) a mená miest,
   - `REG`, `LAZY` a `regOf` v `src/world/ground.ts`,
   - raster zelene v `src/world/surf.ts` a plodín v `src/world/fields.ts`,
   - texty na kraji mapy a najbližšie mesto v `src/game/edge.ts`,
   - mapu sveta v `src/ui/map.ts`: prehľad je rozdelený na hárky, lebo jedno plátno by bolo pre mobil priveľké,
   - volanie `ground.build` pre novú mapu v `src/world/world.ts`,
   - tabule obcí v `src/world/street.ts` a značky áut podľa okresu v `src/veh/carmesh.ts` a `vehicle.ts`; staré čísla značiek sa nesmú posunúť, sú v uložených hrách,
   - pri kúpaní a člnoch vodu vo `VODY` v `src/core/jaz.ts`,
   - obchody, taxíky a turistické tabule v `src/missions/side.ts`,
   - zastávky vlaku v `src/veh/train.ts` a autobusu v `src/missions/side3.ts`; zastávku vždy hľadaj podľa mena, nie podľa poradia.
5. Nová cesta sa musí napojiť na starú. Prejdi autom každé miesto, kde cesta prechádza z jednej mapy do druhej.
6. Ručne dorob kostol, úrad, námestie, stanicu, hlavnú cestu a čerpačky.
7. Skontroluj všetky mosty nad cestami, traťami a vodou.
8. Prejdi kapitolu 10 a vyskúšaj aj staré misie a starú uloženú hru.

## 12. Na čo si dať pozor

- **Pracovné dáta nie sú v gite.** Priečinok `work/` je len na počítači, kde sa mapa vyrábala, a k 28. 12. 2026 obsahuje dlaždice a medzivýsledky Galanty, Serede, Senca a Šale. Pracovné dáta mesta a Košút už neexistujú, ich pregenerovanie znamená všetko stiahnuť znova.
- **Skripty mesta majú cesty z pôvodného priečinka** (`out/`, `town_prev.json`, `graves.json`), pred spustením ich skontroluj.
- **`roofs.py` používa poradie domu**, nie OSM ID. S novým výrezom OSM sa poradie posunie.
- **Parkované autá, taxíky a zastávky** pridané ručne nesmú stáť na miestach misií. Stanovištia taxíkov sú v `src/missions/side.ts` a držia sa aspoň 25 m od nich.
- **Les z OSM** dostane stromy až v hre (`src/core/data.ts`), v JSON súbore tam žiadne nie sú. Voľné miesto pre kameru alebo postavu preto hľadaj v hre cez `town.at(x, z).trees`.
- **Pri Šali** vrátil server v zoomoch 17 a 19 čierne dlaždice, použiteľný je len zoom 16 a 18.
- **Klasifikátor dvorov** sa neučí znova, natrénovaný je v `tools/pipeline/hard.npz`.
- **Ručná výška domu:** pred nastavením `wallH` zavolaj `layout(b)`. Výpočet sa robí len raz, a keby prišiel až pri načítaní bloku, ručnú výšku by prepísal. Dôležité je to všade, kde sa chodí vnútri alebo pod časťou domu.
- **Miestnosť, do ktorej sa vchádza:** viditeľná podlaha je 5 cm nad terénom a potrebuje pod sebou pevnú dosku v rovnakej výške, inak sa hráč zaborí po členky. Vzorom je `gympel.ts`.
