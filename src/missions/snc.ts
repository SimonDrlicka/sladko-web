import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human, Mode } from '../actors/human';
import type { Car } from '../veh/vehicle';
import { P as M, P2 } from '../actors/body';
import { HANBA } from '../world/senec';
import type { Run } from './core';
import { actor, goon } from './ai';
import { hotovo, pri } from './gal';
import { postav } from './galset';
import { cennik, djPult, kosik, megafon, predBruchom, ramBloc, valcha, zehliaca, zupany, bubliny } from './sncset';
import { Vlacik } from './vlacik';
import { hypot2 } from '../core/util';
import { MUZ, Muzeum, PODST } from './muzeum';
import { poklady } from './poklady';

/** Senec mimo misií: kto kde stojí, čo kde stojí a ako sa jazerá menia podľa príbehu. */
type P3 = [number, number, number]; type P2d = [number, number];
const P = () => g.player, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
/** natočenie z bodu a do bodu b */
export const smer = (a: P2d | P3, b: P2d | P3) => Math.atan2(b[0] - a[0], b[1] - a[1]);
/** stále miesta: [x, z, natočenie]; berta a pena sú za pultom, bpred a ppred pred ním */
export const SN: Record<string, P3> = {
  berta: [-16956.05, -1298.15, -2.38], bpred: [-16957.8, -1300, 0.76], pena: [-16985.74, -1293.76, 2.42], ppred: [-16984.05, -1295.67, -0.72], sona: [-17004.4, -1634.8, -1.72], palo: [-16981.2, -1596.9, -1.3], kukurica: [-17012, -1326, 1.57], klucik: [-17987.6, -1981.4, -2.6], bubon: [-16846.3, -1370.6, 0.03], vrtula: [-17010.6, -1601.5, 0.2],
  blockova: [-16979.3, -1292.6, -0.86], /** pred pirátskou loďou stoja, kým je loď Avivážova */ zehlicka: [-16844.9, -1405.2, 0], kolik: [-16843.1, -1405.2, 0],
  /** po finále: ručné pranie, žehlenie, vešanie a účty pri bufete */ avivaz2: [-16982.5, -1316.6, 0], zehlicka2: [-16977.6, -1316.6, 0], kolik2: [-16972.4, -1317.4, Math.PI], nulicka2: [-16959.9, -1298, 0.76],
  /** dodávky pred práčovňou a cenník pri vstupe */ dod1: [-17110.2, -676.4, 1.57], dod2: [-17110.2, -697.5, 1.57], cennik: [-16916.4, -1240.4, 0.25], /** výletný vláčik čaká pred stanicou */ vlacik: [-16931, -1211, 1.35],
};

/* ------------------------------------------------------------------ čo stojí v meste ------------------------------------------------------------------ */
interface Kus { p: () => P3; on: () => boolean; stav: () => () => void; off: (() => void) | null }
const auto = (id: string, q: P3, o: any = {}) => { const c = g.fleet.spawn(id, q[0], q[1], q[2], { kin: true, dirt: 0.05, ...o }); c.owner = 'zamok'; c.tag = 'noenter'; return c; };
const zmaz = (c: Car | null) => { if (c && g.fleet.cars.has(c)) c.dispose(); }, A = (...L: (() => void)[]) => () => { for (const f of L) f(); };
/** vláčik mimo misie: mašinka s vagónmi, odíde s hráčom kamkoľvek */
export const VL: { v: Vlacik | null } = { v: null };
const muz = () => { const q = (MUZ.v = new Muzeum()); return () => { q.off(); if (MUZ.v === q) MUZ.v = null; }; };
export /** výletný vláčik pred stanicou; po finále na jeho mieste stojí Slniečko Expres */
const vlak = (id: string, on: () => boolean): Kus => ({ p: () => (VL.v && g.fleet.cars.has(VL.v.c) ? [VL.v.c.pos.x, VL.v.c.pos.z, 0] : SN.vlacik), on, stav: () => { if (VL.v && (!g.fleet.cars.has(VL.v.c) || VL.v.c.s.id !== id)) { VL.v.off(); VL.v = null; } VL.v ??= new Vlacik(g.fleet.spawn(id, ...SN.vlacik, { dirt: 0.05 }), 2); return () => { const v = VL.v; if (!v || v.c.s.id !== id) return; VL.v = null; v.off(); if (P().car !== v.c) zmaz(v.c); }; }, off: null });
const KUSN: Record<string, Kus> = {
  muzeum: { p: () => PODST.vol, on: () => !hotovo('turecky'), stav: muz, off: null }, muzeum2: { p: () => PODST.vol, on: () => hotovo('turecky'), stav: muz, off: null },
  vlacik: vlak('vlacik', () => hotovo('dodavka') && !hotovo('avivaz') && g.mis.cur?.mi.id !== 'dodavka'), expres: vlak('expres', () => hotovo('avivaz')),
  cennik: { p: () => SN.cennik, on: () => !hotovo('avivaz'), stav: () => postav(cennik(), ...SN.cennik), off: null },
  cennik2: { p: () => SN.cennik, on: () => hotovo('avivaz'), stav: () => postav(cennik(true), ...SN.cennik), off: null },
  dodavky: { p: () => SN.dod1, on: () => !hotovo('avivaz'), stav: () => { const a = auto('bielapena', SN.dod1), b = auto('bielapena', SN.dod2); return () => { zmaz(a); zmaz(b); }; }, off: null },
  pult: { p: () => SN.bubon, on: () => true, stav: () => { const q = SN.bubon; return postav(djPult(), q[0] + Math.sin(q[2]) * 0.72, q[1] + Math.cos(q[2]) * 0.72, q[2]); }, off: null },
  trest: { p: () => SN.avivaz2, on: () => hotovo('avivaz'), stav: () => { const a = SN.avivaz2, z = SN.zehlicka2, k = SN.kolik2, f = (q: P3, d: number): P3 => [q[0] + Math.sin(q[2]) * d, q[1] + Math.cos(q[2]) * d, q[2]]; return A(postav(valcha(), ...f(a, 0.72)), postav(zehliaca(), ...f(z, 0.6)), postav(zupany(4), ...f(k, 0.7))); }, off: null },
  bloc: { p: () => [HANBA[0], HANBA[1], 0], on: () => hotovo('avivaz'), stav: () => postav(ramBloc(), ...NAHAN, town.height(HANBA[0], HANBA[1]) + 1.75), off: null },
};
/** predná strana praniera, na ktorej visí zarámovaný bloček */
export const NAHAN: [number, number, number] = [HANBA[0] + 0.86 * 0.72, HANBA[1] - 0.5 * 0.72, Math.atan2(0.86, -0.5)];
const bezK = new Set<string>();
/** misia si tieto kúsky odloží a po nej sa vrátia samy */
export function bezN(m: Run, ...k: string[]) { for (const q of k) { bezK.add(q); KUSN[q].off?.(); KUSN[q].off = null; m.clean(() => bezK.delete(q)); } }

/* ------------------------------------------------------------------ kto stojí v meste ------------------------------------------------------------------ */
const clovek = (id: string, on: boolean, mode: Mode = 'idle', q: P3 = SN[id]) => { const n = g.peds.npcs.get(id); if (n?.talk && on && !g.mis.cur && hypot2(n.h.x - q[0], n.h.z - q[1]) > 9 && id !== 'kukurica') g.peds.drop(id); if (on && !g.peds.npcs.get(id)) { const h = actor(null, id, q[0], q[1], q[2], mode); h.y = town.height(q[0], q[1]); pri.get(id)?.(); } else if (!on && n?.talk && !g.mis.cur) g.peds.drop(id); };
let T = 0, kT = 0, kK = 0, buT = 0; let kos: THREE.Object3D | null = null, meg: THREE.Object3D | null = null;
/** ujo Kukurica chodí po pláži sem a tam; keď je hráč blízko, zastane */
const KW: P2d[] = [[-17044, -1326], [-17004, -1330], [-16972, -1328], [-16934, -1330], [-16972, -1323], [-17012, -1322]];
function obyvatelia() {
  for (const [k, q] of Object.entries(KUSN)) { const w = q.p(), d = near(w[0], w[1]), on = q.on() && !bezK.has(k); if (q.off && (!on || d > 520)) { q.off(); q.off = null; } else if (!q.off && on && d < 440) q.off = q.stav(); }
  if (g.mis.cur) return; const h = hotovo, po = h('avivaz');
  clovek('berta', true, po ? 'idle' : 'cross'); clovek('sona', true, 'cross'); clovek('palo', true); clovek('kukurica', true, 'predaj'); clovek('klucik', true); clovek('bubon', true, 'dance');
  clovek('vrtula', h('skuter'), 'lean'); clovek('blockova', h('dodavka'), 'phone'); clovek('zehlicka', h('pranie'), po ? 'work' : 'cross', po ? SN.zehlicka2 : SN.zehlicka); clovek('kolik', h('pranie'), po ? 'work' : 'cross', po ? SN.kolik2 : SN.kolik);
  clovek('avivaz', po, 'work', SN.avivaz2); clovek('nulicka', po, 'phone', SN.nulicka2);
}
const off = (o: THREE.Object3D | null) => { if (!o) return null; o.removeFromParent(); o.traverse((q) => (q as THREE.Mesh).geometry?.dispose()); return null; };
export function senecNpc(dt: number) {
  MUZ.v?.tik(dt);
  if (VL.v && g.mis.cur?.mi.id !== 'dodavka') VL.v.tik(dt); const p = P().pos; if (p.x > -12000) { if ((T -= dt) < 0) { T = 1; if (!g.mis.cur) obyvatelia(); } kos = off(kos); meg = off(meg); return; }
  poklady(dt); if ((T -= dt) < 0) { T = 0.5; obyvatelia(); }
  const k = g.peds.npcs.get('kukurica'), h = k?.h; if (h && k?.talk && near(h.x, h.z) < 240) {
    if (!kos) { g.gfx.scene.add((kos = kosik())); g.gfx.scene.add((meg = megafon())); } predBruchom(h, kos); meg!.visible = false; if (!g.mis.cur && !g.freeze && h.ai.kind === 'npc') { if (near(h.x, h.z) > 4.2) { const w = KW[kK]; if (g.peds.move(h, w[0], w[1], 0.9, dt) < 0.8) kK = (kK + 1) % KW.length; h.ai.home = [h.x, h.z, h.yaw]; if (h.mode !== 'predaj' && h.mode !== 'talk') h.set('predaj'); } else h.v = 0; if ((kT -= dt) < 0) { kT = 16 + Math.random() * 14; if (near(h.x, h.z) < 46 && g.hour > 7 && g.hour < 21) { g.snd.play('trubka', h.x, h.z, 0.35); g.peds.say(h, ['KUKURICA! Varená, horúca, s klebetou!', 'KUKURICA! So soľou, s maslom, s chuťou!', 'KUKURICA! Bez bločku, ale s úctou!', 'Horúca KUKURICA! Studené sú len správy!'][Math.floor(Math.random() * 4)], true); } } }
  } else if (kos) { kos = off(kos); meg = off(meg); }
  if (hotovo('avivaz') && near(SN.avivaz2[0], SN.avivaz2[1]) < 60 && (buT -= dt) < 0) { buT = 0.4; const a = SN.avivaz2; bubliny(a[0] + Math.sin(a[2]) * 0.7, 0.95, a[1] + Math.cos(a[2]) * 0.7, 2, 0.3); }
}
/** človek z práčovne BIELA PENA: tielko, levanduľová zástera, okuliare */
export function prac(m: Run, x: number, z: number, o: { hp?: number; idle?: boolean } = {}): Human { const h = goon(m, x, z, { idle: o.idle ?? true, hp: o.hp ?? 80 }); Object.assign(h.look, { top: 0xf8f8f6, bottom: 0x2f3440, shoes: 0xf4f4f0, extra: 0xb7a4e0, mask: M.APRON | M.SHADES | (h.id % 2 ? M.CAP : 0), m2: h.id % 3 ? P2.KRATKE : 0, sleeve: false, wide: 1.1 }); return h; }
