#!/bin/sh
# celá mapa Senca so Slnečnými jazerami, Kráľovej pri Senci, diaľnice D1 a cesty I/62: spúšťa sa v priečinku work/senec (vedľa osm.json), PY = python s numpy, opencv, shapely, scipy, Pillow
# Kroky sú tie isté ako pre Galantu (../galanta/g*.py). Podľa mena pracovného priečinka si prečítajú nastavenie z uzemie.py a opravy domov z fix.json v tomto priečinku.
# Treba mať:
#   osm.json     výrez OSM cez Overpass, dotaz je v osm.txt
#   ../tiles     dlaždice ortofota, zoom 16 pre celé územie a zoom 18 pre obdĺžniky REG18 z uzemie.py, stiahne ich ../dlazdice.py
#   ../../src/assets/data/town.json, galanta.json a sered.json    hotové mapy, na ktoré sa nadväzuje, skripty ich len čítajú
# Výsledok v src/assets/data: senec.json, ground_sen.webp, ground_n1 až n9.webp, ground_p1 až p4.webp, fields_n.webp, jazera.webp a jazera_f.webp
set -e; D="$(cd "$(dirname "$0")" && pwd)"; PY="${PY:-python3}"
for k in A B C D E G I L N F K J Z; do echo "== $k"; "$PY" "$D/../galanta/g$k.py"; done
