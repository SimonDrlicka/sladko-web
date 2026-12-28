#!/bin/sh
# celá mapa Šale s Večou, Kajalu, Topoľnice, Kráľovej a Dlhej nad Váhom, obchvatu a chemičky: spúšťa sa v priečinku work/sala (vedľa osm.json), PY = python s numpy, opencv, shapely, scipy, Pillow
# Kroky sú tie isté ako pre Galantu (../galanta/g*.py). Podľa mena pracovného priečinka si prečítajú nastavenie z uzemie.py a opravy domov z fix.json v tomto priečinku.
# Treba mať:
#   osm.json     výrez OSM cez Overpass, dotaz je v osm.txt
#   ../tiles     dlaždice ortofota, zoom 16 pre celé územie a zoom 18 pre obdĺžniky REG18 z uzemie.py, stiahne ich ../dlazdice.py
#   ../../src/assets/data/town.json, galanta.json, sered.json a senec.json    hotové mapy, na ktoré sa nadväzuje, skripty ich len čítajú
# Výsledok v src/assets/data: sala.json, ground_sal.webp, ground_v1 až v9.webp, ground_w1.webp, fields_v.webp, vah.webp a vah_f.webp
set -e; D="$(cd "$(dirname "$0")" && pwd)"; PY="${PY:-python3}"
for k in A B C D E G I L N F K J Z; do echo "== $k"; "$PY" "$D/../galanta/g$k.py"; done
