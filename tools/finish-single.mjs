// Z dist-single/index.html spraví GTA-Sladkovicovo.html, jeden súbor na dvojklik bez servera a internetu.
import { readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
const src = new URL('../dist-single/index.html', import.meta.url), out = new URL('../GTA-Sladkovicovo.html', import.meta.url);
let html = readFileSync(src, 'utf8');
// modul bez crossorigin: pri otvorení cez file:// by ho prehliadač odmietol
html = html.replace(/<script type="module" crossorigin>/g, '<script type="module">').replace(/<link rel="modulepreload"[^>]*>/g, '');
const ext = [...html.matchAll(/(?:src|href)="(?!data:|#|https:\/\/(?:www\.openstreetmap\.org|ambientcg\.com|zbgis\.skgeodesy\.sk))([^"]{1,120})"/g)].map((m) => m[1]).filter((u) => /^(\.?\/|assets)/.test(u));
if (ext.length) { console.error('Súbor má vonkajšie závislosti:', ext.slice(0, 8)); process.exit(1); }
const NOTE = '<!-- GTA Sládkovičovo, neoficiálna paródia. Mapa: © prispievatelia OpenStreetMap (ODbL). Vzhľad striech, stromov a povrchov podľa ortofotomozaiky © GKÚ, NLC. Textúry: ambientCG (CC0). Postavy, firmy a príbeh sú vymyslené. -->';
html = html.replace(/<!doctype html>/i, (m) => `${m}\n${NOTE}`); writeFileSync(out, html); rmSync(new URL('../dist-single', import.meta.url), { recursive: true, force: true });
console.log(`GTA-Sladkovicovo.html: ${(statSync(out).size / 1048576).toFixed(1)} MB`);
