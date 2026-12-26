# Hlasy postáv

Skript vie dve služby. Použije Google, ak je v `.env` kľúč `GOOGLE_TTS_API_KEY`, inak ElevenLabs. Vynútiť sa dá prepínačom `--google` alebo `--eleven`, dá sa teda aj kombinovať: všetko cez Google a potom `npm run voice:make -- --eleven --who dano,irma`.

1. Skopíruj `.env.example` na `.env` a vlož kľúč. `.env` sa do gitu nedostane.
   - **Google Chirp 3 HD:** v Google Cloud Console projekt so zapnutou fakturáciou a rozhraním Cloud Text-to-Speech API, potom APIs & Services → Credentials → Create credentials → API key, obmedzený na toto API.
   - **ElevenLabs:** kľúč s právom na Text to Speech a čítanie hlasov (Voices).
2. `npm run voice:cast` priradí každej postave iný hlas z tvojho účtu a zapíše ho do `cast.json`. Hlas zmeníš prepísaním poľa `google` (Google) alebo `voice_id` (ElevenLabs). Zoznam hlasov s ukážkami: `npm run voice:cast -- --list`.
3. `npm run voice:make -- --sample` nahrá po jednej replike za postavu. Vypočuj si ich v `src/assets/voice`.
4. `npm run voice:make` nahrá príbeh, `npm run voice:make -- --all` aj obyvateľov a rádiá.

Hotové nahrávky sa preskakujú. Po zmene textu, hlasu alebo modelu sa vyrobia len dotknuté.

| Prepínač | Čo robí |
|---|---|
| `--dry` | len spočíta znaky, nič nevyrobí |
| `--who irma,zoli` | iba tieto postavy |
| `--model eleven_flash_v2_5` | lacnejší model ElevenLabs (predvolený je `eleven_v3`) |
| `--force` | vyrobí znova aj hotové |
| `--prune` | zmaže nahrávky textov, ktoré už v hre nie sú |

V `cast.json` znamená `ako` „použi hlas inej postavy“ a `nastavenia` sa posielajú ako `voice_settings`, napríklad `{ "stability": 0 }`. Pri Googli je to `tempo`, napríklad `1.1` pre rýchlejšiu reč.
Obyvatelia bez mena majú šesť hlasov: `muz`, `muz2`, `muz3`, `zena`, `zena2`, `zena3`. Každý chodec používa stále ten istý.
Prehľad textov: `npm run voice:lines -- --text`. Koľko nahrávok chýba a či niektorá nie je tichá: `npm run voice:lines -- --check`. Oba príkazy len čítajú, nič neplatíš.
Keď služba vráti ticho, skript to skúsi trikrát. Ak to nepomôže, vetu neuloží a na konci ju vypíše. Kde nahrávka chýba, hra použije systémový hlas.
