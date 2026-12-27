#!/bin/sh
# celá mapa Serede, Dolnej Stredy, Šintavy, Veľkej Mače a cesty R1: spúšťa sa v priečinku work/sered (vedľa osm.json), PY = python s numpy, opencv, shapely, scipy, Pillow
# Kroky sú tie isté ako pre Galantu (../galanta/g*.py). Podľa mena pracovného priečinka si prečítajú nastavenie z uzemie.py a opravy domov z fix.json v tomto priečinku.
# Treba mať:
#   osm.json     výrez OSM cez Overpass, dotaz je v osm.txt
#   ../tiles     dlaždice ortofota, zoom 16 pre celé územie a zoom 18 pre obdĺžniky REG18 z uzemie.py, stiahne ich ../dlazdice.py
#   internet    pre výšky haldy z Copernicus DEM, glo30.py ich stiahne raz do glo30.npz
#   ../../src/assets/data/town.json a galanta.json    hotové mapy, na ktoré sa nadväzuje, skripty ich len čítajú
# Výsledok v src/assets/data: sered.json, ground_ser.webp, ground_s1 až s5.webp, fields_s.webp, halda_v.webp a halda_f.webp
set -e; D="$(cd "$(dirname "$0")" && pwd)"; PY="${PY:-python3}"
for k in A B C D E G I L N F K Z; do echo "== $k"; "$PY" "$D/../galanta/g$k.py"; done
echo "== halda"; "$PY" "$D/glo30.py"; "$PY" "$D/halda.py"
