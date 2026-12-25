#!/bin/sh
# Košúty od začiatku do konca. Spúšťa sa z work/kosuty, výsledok sa ručne skopíruje do src/assets/data:
#   town_kM.json -> town.json, fields_out.webp -> fields.webp, out/ground_kosuty.webp, out/ground_juh.webp
# Treba mať:
#   osm.json                          výrez OSM cez Overpass, dotaz je v osm.txt
#   town_old.json, fields_old.webp    mapa mesta bez Košút: git show e99bdaa:src/assets/data/town.json (a fields.webp)
#   ../geo/osm.json ../tiles ../A.pkl ../C.pkl ../hard.npz    pracovné dáta mesta (stepA, stepC, hard1);
#   dlaždice ortofota: z 18 pre dedinu, z 16 pre celý juh, z 20 pre cintorín
set -e
D=$(cd "$(dirname "$0")" && pwd); PY=${PYTHON:-python3}
krok() { echo "== $*"; "$PY" "$D/$@"; }
krok kA.py      # cesty a spevnené plochy
krok kB.py      # značenie, priechody, voda, využitie územia
krok kC.py      # domy, farby striech, výšky podľa tieňov
krok kD.py      # stromy
krok kE.py      # ploty, brány, stĺpy
krok kG.py      # zabalenie do tvaru town.json, ručné opravy domov z fix.json
krok merge.py   # pripojenie k mape mesta
krok kJ.py      # hroby zo snímky (bez mien)
krok kI.py      # spevnené dvory
krok kR.py      # čísla ciest
krok kF.py      # textúry zeme
krok kK.py      # smery riadkov na poliach
krok kL.py town_out.json town_kL.json   # opravy nájazdov a medzier medzi plochami
krok kM.py town_kL.json town_kM.json    # skrátenie plotov pri cestách
krok kontrola_plotov.py town_kM.json
