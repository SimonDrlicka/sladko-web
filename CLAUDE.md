# GTA Sládkovičovo

## Zákaz: generovanie hlasov

Claude nesmie v tomto projekte spúšťať `npm run voice:make`, a to so žiadnymi prepínačmi. Platí to aj pre priame volanie `node tools/voice/voice.mjs make`, pre vlastný skript, ktorý volá Google alebo ElevenLabs, a pre subagentov.

Dôvod: príkaz míňa platené kredity na účte používateľa. Nahrávky celej hry už boli vyrobené 24. 12. 2026.

Keď sa zmení text repliky alebo hlas postavy, povedz používateľovi, ktorý príkaz má spustiť sám. Kým nahrávka chýba, hra použije systémový hlas.

Bez obmedzenia je `npm run voice:lines`, nič nevyrába ani neplatí. Príkaz blokuje aj `.claude/settings.json`; zákaz neobchádzaj a pravidlo neodstraňuj, kým o to používateľ sám nepožiada.
