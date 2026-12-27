import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human, Mode } from '../actors/human';
import type { Car } from '../veh/vehicle';
import { KOT } from '../world/niklovka';
import type { Run } from './core';
import { actor } from './ai';
import { hotovo, pri } from './gal';
import { postav, stromcek, diel, C, Svetlo } from './galset';
import { cukor, delo, infostanok, labor, maringotka, plt, snura, vedro } from './serset';
import { solid } from './set';
import { hypot2 } from '../core/util';

/** Sereď mimo misií: kde kto stojí, čo kde stojí a ako sa mesto mení podľa príbehu. */
type P3 = [number, number, number];
const P = () => g.player, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z), R = Math.random;
/** stále miesta: [x, z, natočenie] */
export const SM: Record<string, P3> = {
  medulka: [6935.5, -8685.4, -0.865], gramo: [6340.5, -9676.2, 1.57], janko: [6955.2, -8702.2, -0.85], marienka: [6957.3, -8701.2, -0.85], nikel: [6663, -7374, -1.6], vaso: [7874.5, -9412.5, -2.25], cista: [7316.5, -9282.5, 0.55],
  /** po finále: PhDr. Čistá drhne fontánu, Šiška a Lupeň zdobia srdcia */ drhne: [7328.6, -9266.4, -2.05], siska: [6929.2, -8687.6, 0.7], lupen: [6930.9, -8689.2, 0.7],
  /** dodávka tajných policajtov, Niklov tábor na halde a plť */ tranzit: [6957.5, -8706.5, -0.85], karavan: [6668, -7380, -1.14], delo: [6638, -7376.5, -1.6], plt: [7888.4, -9418.2, 0.35] };
/** miesto v kotolni: s pozdĺž priečelia, o do hĺbky (záporné) */
export const kot = (s: number, o: number): [number, number] => KOT.p(s, o);
/** natočenie z bodu a do bodu b */
export const smer = (a: [number, number] | P3, b: [number, number] | P3) => Math.atan2(b[0] - a[0], b[1] - a[1]);

/** lampa pri maringotke: stĺpik, tienidlo a teplá žiarovka */
const lampa = () => { const o = new THREE.Group(); o.add(diel([[C(0.022, 0.028, 2.3, 8), 0x5a4a34, 0, 1.15, 0], [C(0.012, 0.012, 0.5, 6), 0x3a3f43, 0.22, 2.24, 0, 0, 0, 1.57], [new THREE.ConeGeometry(0.17, 0.15, 14, 1, true), 0x2f5a3a, 0.45, 2.18, 0]], 0.8)); const z = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffd890, emissiveIntensity: 2.4 })); z.position.set(0.45, 2.1, 0); o.add(z); return o; };

/* ------------------------------------------------------------------ čo stojí v meste ------------------------------------------------------------------ */
interface Kus { x: number; z: number; on: () => boolean; stav: () => () => void; off: (() => void) | null; r?: number }
const auto = (id: string, q: P3, o: any = {}) => { const c = g.fleet.spawn(id, q[0], q[1], q[2], { kin: true, dirt: 0.08, ...o }); c.owner = 'zamok'; c.tag = 'noenter'; return c; };
/** čo práve stojí; misie si z toho berú odkazy */
export const SER = { tranzit: null as Car | null, snura: null as THREE.Object3D | null, plt: null as THREE.Object3D | null };
const zmaz = (c: Car | null) => { if (c && g.fleet.cars.has(c)) c.dispose(); };
export const KUSY: Record<string, Kus> = {
  tranzit: { x: SM.tranzit[0], z: SM.tranzit[1], on: () => hotovo('pernik'), stav: () => { const c = (SER.tranzit = auto('tranzit', SM.tranzit, { col: 0xf2f2ee, plate: 777 })); return () => { zmaz(c); SER.tranzit = null; }; }, off: null },
  tabor: { x: SM.karavan[0], z: SM.karavan[1], on: () => true, stav: () => { const k = SM.karavan, s = (SER.snura = snura()), L = [postav(maringotka(), ...k), solid(k[0], town.height(k[0], k[1]) + 1.6, k[1], 2.66, 1.6, 1.1, k[2]), postav(labor(), 6661.5, -7377, -1.6), postav(s, 6671, -7373.4, 0.3), postav(lampa(), 6662.9, -7378.5, 2.6)], sv = new Svetlo(6662, -7377.4, 9, 0xffd49a, 1.5); return () => { SER.snura = null; for (const f of L) f(); sv.off(); }; }, off: null },
  delo: { x: SM.delo[0], z: SM.delo[1], on: () => true, stav: () => { const L = [postav(delo(), ...SM.delo), postav(vedro(), SM.delo[0] + 0.9, SM.delo[1] - 0.6)]; return () => { for (const f of L) f(); }; }, off: null },
  stolik: { x: SM.cista[0], z: SM.cista[1], on: () => !hotovo('jezibaba'), stav: () => postav(infostanok(), SM.cista[0] + Math.sin(SM.cista[2]) * 0.95, SM.cista[1] + Math.cos(SM.cista[2]) * 0.95, SM.cista[2]), off: null },
  plt: { x: SM.plt[0], z: SM.plt[1], on: () => true, stav: () => { const o = (SER.plt = plt()), f = postav(o, SM.plt[0], SM.plt[1], SM.plt[2], -1.05); return () => { f(); SER.plt = null; }; }, off: null },
  /** po finále sadí Ing. Nikel na haldu stromčeky */ stromy: { x: 6652, z: -7384, on: () => hotovo('komin'), stav: () => { const Q: any[] = []; for (let i = 0; i < 18; i++) { const x = (i % 6) * 2.6 - 6.5 + (i % 2) * 0.4, z = Math.floor(i / 6) * 2.8 - 2.8; Q.push([C(0.02, 0.03, 0.3, 6), 0x6a4a2a, x, 0.15, z], ...stromcek(x, 0.2, z, 6 + (i % 3), [0x3f8a34, 0x4f9a2a, 0x2f7a3a][i % 3], i), [C(0.3, 0.36, 0.06, 10), 0x4a3524, x, 0.02, z]); } return postav(diel(Q, 0.9), 6648, -7392, 0.3); }, off: null },
};
const bezK = new Set<string>();
/** misia si tieto kúsky odloží a po nej sa vrátia samy */
export function bez(m: Run, ...k: string[]) { for (const q of k) { bezK.add(q); KUSY[q].off?.(); KUSY[q].off = null; m.clean(() => bezK.delete(q)); } }

/* ------------------------------------------------------------------ kto stojí v meste ------------------------------------------------------------------ */
const clovek = (id: string, on: boolean, mode: Mode, q: P3 = SM[id], f?: (h: Human) => void) => { const n = g.peds.npcs.get(id); if (on && !n) { const h = actor(null, id, q[0], q[1], q[2], mode); f?.(h); pri.get(id)?.(); } else if (!on && n?.talk && !g.mis.cur) g.peds.drop(id); };
/** po polovici sekundy: ľudia a veci podľa príbehu */
let T = 0;
function obyvatelia() {
  for (const [k, q] of Object.entries(KUSY)) { const d = near(q.x, q.z), on = q.on() && !bezK.has(k); if (q.off && (!on || d > 520)) { q.off(); q.off = null; } else if (!q.off && on && d < 440) q.off = q.stav(); }
  if (g.mis.cur) return; const h = hotovo, unos = h('plte') && !h('agenti'), koniec = h('komin');
  clovek('medulka', true, 'idle', SM.medulka, (a) => { a.y = town.height(a.x, a.z); }); clovek('gramo', h('pernik'), 'lean'); clovek('janko', h('pernik') && !unos, 'cross'); clovek('marienka', h('pernik') && !unos, 'phone'); clovek('nikel', h('halda'), 'idle', SM.nikel, (a) => { a.look.mask = a.look.mask! & ~8388608; }); clovek('vaso', true, 'cross');
  const c = g.peds.npcs.get('cista'), q = koniec ? SM.drhne : SM.cista; if (c?.talk && hypot2(c.h.x - q[0], c.h.z - q[1]) > 4) g.peds.drop('cista'); clovek('cista', !h('jezibaba') || koniec, koniec ? 'work' : 'idle', q); clovek('siska', koniec, 'work'); clovek('lupen', koniec, 'idle');
}

/* ------------------------------------------------------------------ dym z kotolne, bielizeň a plť ------------------------------------------------------------------ */
let dy = 0, pe = 0; export const KOMINY: [number, number] = [7404.2, -7233.2];
/** z komína kotolne ide zelenkavý dym, kým sa v nej varí; misia ho môže zapnúť sama */
export const DYM = { on: false };
export function sered(dt: number) {
  const p = P().pos; if (p.x < 5000 || p.z > -5200) { if ((T -= dt) < 0) { T = 1; if (!g.mis.cur) obyvatelia(); } return; }
  if ((T -= dt) < 0) { T = 0.5; obyvatelia(); }
  const t = g.time; if (SER.snura) { const G = SER.snura.userData.g; if (G) G.rotation.x = Math.sin(t * 1.7) * 0.22 + Math.sin(t * 4.3) * 0.06; } if (SER.plt) { SER.plt.position.y = -1.05 + Math.sin(t * 1.1) * 0.035; SER.plt.rotation.z = Math.sin(t * 0.9) * 0.025; }
  if ((DYM.on || (hotovo('upratovanie') && !hotovo('komin'))) && near(...KOMINY) < 1700 && (dy -= dt) < 0) { dy = 0.34; g.fx.add(0, KOMINY[0] + (R() - 0.5) * 2, 101, KOMINY[1] + (R() - 0.5) * 2, 1.6 + R(), 2.4 + R() * 1.2, 0.7 + (R() - 0.5), 9, 3.4, 15, R() < 0.5 ? 0xb9e8b4 : 0xd8efd2, 0.5); }
  /* po finále z komína občas poletí práškový cukor */ if (hotovo('komin') && near(...KOMINY) < 260 && (pe -= dt) < 0) { pe = 0.5; cukor(p.x, p.y + 4, p.z, 5, 9); }
}
