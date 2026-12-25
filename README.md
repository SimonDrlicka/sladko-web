# GTA Sládkovičovo: Gangy, Traktory, Autá

Neoficiálna paródia v štýle GTA, ktorá sa odohráva v skutočnom Sládkovičove a v susedných Košútoch. Beží v prehliadači, bez inštalácie.

## Spustenie

- **Jeden súbor:** `npm install`, potom `npm run build:single` vytvorí `GTA-Sladkovicovo.html`. Ten stačí otvoriť dvojklikom, internet netreba. V repozitári nie je, lebo je to výstup zostavenia.
- **Vývoj:** `npm install`, potom `npm run dev` a otvor http://127.0.0.1:5188
- **Zostavenie:** `npm run build` spraví `dist/` na web, `npm run build:single` spraví `GTA-Sladkovicovo.html`.

Treba aktuálny Chrome, Edge, Firefox alebo Safari s WebGL 2 (skúšané v Chrome 159, Firefoxe 162 a v jadre Safari 27). Kvalita grafiky sa prispôsobuje sama. Zmeniť sa dá v nastaveniach, je tam aj celá obrazovka.

## Ovládanie

| Kláves | Pešo | V aute |
|---|---|---|
| W A S D / šípky | pohyb | plyn, brzda, volant |
| Shift | beh | nitro (keď ho vyhráš) |
| Medzerník | skok, cez plot | ručná brzda |
| E | rozhovor, obchod, misia | akcia |
| F | nastúpiť | vystúpiť |
| Ľavé / pravé tlačidlo | úder, hod, streľba / mierenie | klaksón, v hasičskom aute voda (aj kláves X) |
| 1 až 4 | päste, lopata, petardy, Repomet | |
| 5, 6, 7 | lángoš, pivo, káva | |
| C, B, H, L, G, R | kamera (C) | kamera, dozadu, klaksón (autá ti uhnú), svetlá, maják a siréna, prevrátiť auto (R podržať) |
| Q / Z | | rádio |
| M, T, V | mapa, telefón, Gúgl Strít Vjú | mapa, telefón, Gúgl Strít Vjú |
| N, Esc | ticho, pauza | ticho, pauza |

Keď sa auto v misii alebo v pretekoch zasekne, podrž R a vráti sa na cestu.

V lietadle: W plyn, S ubrať, A a D zatáčať, medzerník stúpať, Shift klesať, E zhodiť letáky, F vystúpiť na zemi.

Funguje aj gamepad.

Na mobile je vľavo páčka (za jej okrajom sa beží), ťahom vpravo sa otáča kamera a tlačidlá sa menia podľa toho, či ideš pešo, autom alebo letíš. Mapa sa približuje dvoma prstami. Na šírku sa hrá lepšie. Skúšané len v emulácii iPhonu a Pixelu, nie na skutočnom telefóne.

Postup sa ukladá v prehliadači sám.

## Čo sa v hre dá robiť

- **Príbeh:** 18 misií. Dano „Cukor“ Repa sa vracia domov a zisťuje, prečo chce Ing. Betónik postaviť na meste MEGA-BOX 3000. Po misii Gúgl Strít Vjú sa otvorí aj druhá časť: v Košútoch si istý gróf Kosoud účtuje mostné, známkovné a podymné. Rieši to poštárka Etela, krčmárka Božka, hasič Dodo a cap Košút.
- **Vedľajšie veci:** taxík, rozvoz lángošov, pošta, päť pouličných pretekov, rybačka, dve fotosúťaže, stratení trpaslíci, 50 kociek cukru, náhodné príhody na ulici.
- **V Košútoch:** AUTOBAL (futbal s autami), hasičská pohotovosť s vodným delom, listy naslepo podľa čísel domov, autobus z námestia, krčma, dva obchody a cap, ktorý si pamätá, kto ho kŕmi.
- **Mesto:** obchody s otváracími hodinami, umyváreň, dielňa s lakovaním a tuningom, čerpačky, kúpalisko a tobogan, letisko s práškovacím lietadlom, vlaky a závory, polícia s hviezdičkami.
- **Gúgl Strít Vjú:** kláves V. Prejdeš si ulice ako na mape v prehliadači a za 5 € v nich vystúpiš.

Za okrajom mapy sú už len polia. Kto v nich zájde priďaleko, toho hra vráti na najbližšiu cestu.

## Čo je skutočné a čo nie

**Skutočné:** ulice, ich názvy a šírky, pôdorysy domov, súpisné čísla, železnica, Dudváh, polohy stromov, farby striech a plôch, tvary mnohých striech, parkoviská, hlavná ulica, mlyn, kostol, kaštieľ, cukrovar, stanica, úrad. Hlavná ulica, námestie, parkoviská a okolie známych miest sú prekreslené ručne podľa leteckej snímky. V Košútoch sú podľa skutočnosti cesty, domy a ich čísla, most cez Dudváh, kostol, kultúrny dom, obecný úrad, zbrojnica, kaštieľ, sýpka a jazero. Ulice tam naozaj nemajú mená.

**Odhadnuté:** výšky časti domov (podľa tieňov), ploty, brány, okná, omietky a dopravné značky. Street View slúžil iba ako predloha na porovnanie očami, v hre nie je žiadny jeho obrázok.

**Vymyslené:** všetky postavy, firmy, politika mesta a celý príbeh vrátane denníka a listiny starého Kuffnera. Názvy obchodov, pumpy a školy sú zmenené naschvál, areál kúpaliska vo Vincovom lese je upravený pre misiu. Chaty, cesty a chodníky kempu vedľa neho sedia s leteckou snímkou, no jeho ihriská, stoly, lampy a nápis Bufet sú domyslené. Gróf Kosoud, jeho zámok na kolieskach, krčma U Košúta, cap aj AUTOBAL na ihrisku sú výmysel. Cintoríny sú bez mien a nič sa na nich nehrá. Pomníky, medzi nimi aj ten z roku 1931 v Košútoch, stoja na svojich miestach a hra si z nich nerobí žarty. Podobnosť s kýmkoľvek je náhodná.

## Hlasy

Postavy hovoria systémovým hlasom, kým sa nevyrobia nahrávky cez Google alebo ElevenLabs. Postup je v `tools/voice/README.md`.

## Zdroje

- Mapa: © prispievatelia OpenStreetMap, licencia ODbL, https://www.openstreetmap.org/copyright
- Strechy, terén, stromy: ortofotomozaika © GKÚ, NLC
- Povrchové textúry: ambientCG, CC0, https://ambientcg.com
- Knižnice: three.js (MIT), Rapier (Apache 2.0)
- História mesta spomenutá v dialógoch (rok 1326, cukrovar z roku 1867, názov po Andrejovi Sládkovičovi od roku 1948):
  - https://en.wikipedia.org/wiki/Sl%C3%A1dkovi%C4%8Dovo
  - https://www.e-obce.sk/obec/sladkovicovo/2-historia.html
  - https://www.register-architektury.sk/en/objekt/445-cukrovar-sladkovicovo
  - https://www.teraz.sk/trnavsky-kraj/vlastivedne-muzeum-v-galante-predstavu/574764-clanok.html
  - https://hunektar.sk/en/records/kuffner-karoly-emlektablaja
- História Košút (listina s rokom 1138 je falzifikát, starý tvar názvu Kosoud, udalosti z 25. 5. 1931):
  - https://www.slovensko.sk/sk/lokality/_983add7e-4a2c-4352-ac6f-a3223713c73b
  - https://www.e-obce.sk/obec/kosuty/2-historia.html
  - https://www.teraz.sk/slovensko/od-krviprelievania-v-kosutoch-uplynie/551119-clanok.html

Hra nie je spojená so značkou Grand Theft Auto, so spoločnosťou Google, s mestom Sládkovičovo ani s obcou Košúty.

## Kde čo je v kóde

- `src/world` mesto (Košúty v `kosuty.ts`), `src/gfx` vykresľovanie, `src/veh` vozidlá, doprava, vlaky, lietadlo
- `src/actors` postavy a polícia, `src/missions` príbeh a vedľajšie aktivity (Košúty v `story3.ts`, `zamok.ts`, `autobal.ts` a `side3.ts`), `src/ui` obrazovky
- `src/assets` hotové dáta, `tools/pipeline` skripty, ktorými vznikli z OpenStreetMap a ortofota (púšťajú sa z pracovného priečinka `work/`). Košúty vyrobí `tools/pipeline/kosuty/vsetko.sh`, na začiatku má napísané, aké dáta potrebuje
