#!/bin/sh
# celá mapa Galanty, Nebojse a Gáne: spúšťa sa v priečinku work/galanta (vedľa osm.json), PY = python s numpy, opencv, shapely, scipy, Pillow
# Treba mať:
#   osm.json     výrez OSM cez Overpass, dotaz je v osm.txt
#   ../tiles     dlaždice ortofota, stiahne ich ../dlazdice.py
#   ../../src/assets/data/town.json    mapa Sládkovičova a Košút, skripty ju len čítajú
# Výsledok: src/assets/data/galanta.json, ground_gal.webp, ground_g1 až g5.webp, ground_gan.webp a fields_g.webp
set -e; D="$(cd "$(dirname "$0")" && pwd)"; PY="${PY:-python3}"
for k in A B C D E G I L N F K Z; do echo "== $k"; "$PY" "$D/g$k.py"; done
