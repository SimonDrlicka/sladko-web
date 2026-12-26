# GTA Sládkovičovo

## Mapy: vždy podľa docs/MAPA.md

Každá cesta, dom, terén a zeleň v hre vzniká postupom z `docs/MAPA.md`. Platí to pre novú obec, rozšírenie mapy aj opravu existujúceho miesta, a tiež pre subagentov. Pred zmenou mapy si ten súbor prečítaj.

- Poradie zdrojov: OpenStreetMap (geometria) → ortofotomapa (šírky, strechy, výšky, stromy, farby) → ručné úpravy podľa ortofota a Street View. Čo je v dátach, to sa nevymýšľa.
- Mapu vyrábajú skripty v `tools/pipeline`. `town.json` a `galanta.json` sa ručne neprepisujú.
- Cesta alebo most nad inou cestou či traťou musí prejsť krokom N, aby mala skutočnú výšku.
- Poradie starých uzlov, ciest a domov sa nemení, nové idú na koniec. Odkazujú naň misie a uložené hry.
- Street View slúži len na porovnanie očami, jeho obrázky do projektu nepatria.
- Hotové miesto porovnaj so skutočnosťou podľa kapitoly Overenie.
- Keď sa postup zmení, uprav aj `docs/MAPA.md`.

## Zákaz: generovanie hlasov

Claude nesmie v tomto projekte spúšťať `npm run voice:make`, a to so žiadnymi prepínačmi. Platí to aj pre priame volanie `node tools/voice/voice.mjs make`, pre vlastný skript, ktorý volá Google alebo ElevenLabs, a pre subagentov.

Dôvod: príkaz míňa platené kredity na účte používateľa. Nahrávky celej hry už boli vyrobené 24. 12. 2026.

Keď sa zmení text repliky alebo hlas postavy, povedz používateľovi, ktorý príkaz má spustiť sám. Kým nahrávka chýba, hra použije systémový hlas.

Bez obmedzenia je `npm run voice:lines`, nič nevyrába ani neplatí. Príkaz blokuje aj `.claude/settings.json`; zákaz neobchádzaj a pravidlo neodstraňuj, kým o to používateľ sám nepožiada.
