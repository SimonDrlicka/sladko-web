import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human, Mode } from '../actors/human';
import { P as M_ } from '../actors/body';
import { PARK_H } from '../world/parkdom';
import type { Run } from './core';
import { actor } from './ai';
import { hotovo, pri } from './gal';
import { Svetlo, postav } from './galset';
import { solid } from './set';
import { posed, stanovisko, vytahS } from './vecset';
import { hypot2 } from '../core/util';

/** Veča mimo misií: strecha parkovacieho domu s pozorovateľňou a susedia z paneláka číslo šesť. */
export type P3 = [number, number, number]; type P4 = [number, number, number, number];
/** pohľad z posedu na panelák a kolmica od steny parkovacieho domu */
const YP = -2.22, YS = -2.0553, S1 = Math.sin(YS), C1 = Math.cos(YS), STENA: [number, number] = [18113.55, 4622.98], /** bod od steny d metrov a po stene t metrov od výťahu */ od = (d: number, t = 0): [number, number] => [STENA[0] + S1 * d + C1 * t, STENA[1] + C1 * d - S1 * t];
export const odSteny = od;
/** stále miesta: [x, z, natočenie, výška] */
export const VE = {
  /** dvere výťahu na ulici, dvere na streche a kruh, kde Dana zbadá Kukátková */ vytah: [...od(0.52), YS, 0] as P4, vytahH: [...od(-1.3), YS + Math.PI, PARK_H] as P4, kruh: od(7.5, 4),
  /** posed na rohu strechy, stanovisko s kobercom */ posed: [18118.3, 4633.9, YP, PARK_H] as P4, stan: [18119.6, 4628.2, YP, PARK_H] as P4,
  /** Kukátková: na okraji strechy pred misiou, po nej dolu pri výťahu */ okraj: [...od(0.45, 3), YS, PARK_H + 0.3] as P4, dolu: [...od(0.95, 3.7), YS] as P3,
  /** Kristína pri sanitke pred panelákom a kde sanitka parkuje */ kristina: [18097.4, 4601.4, 1.05] as P3, sanitka: [18103.4, 4600.2, 2.74] as P3,
  /** Ondrej pri šachovom stolíku pred kultúrnym domom */ ondrej: [18603.5, 4001.2, 0.9] as P3,
};
/** bod v miestnych osiach stanoviska alebo posedu */
export const vMiest = (q: P4, x: number, z: number): [number, number] => { const s = Math.sin(q[2]), c = Math.cos(q[2]); return [q[0] + c * x + s * z, q[1] - s * x + c * z]; };

/* ------------------------------------------------------------------ čo vo Veči stojí ------------------------------------------------------------------ */
interface Kus { p: P4; stav: () => () => void; off: (() => void) | null; /** kedy tam už stojí; bez podmienky stále */ ked?: () => boolean }
/** výťahová búdka aj s prekážkou, aby do nej nevošla kamera ani hráč */
const budkaV = (q: P4, napis?: string) => { const a = postav(vytahS(napis), ...q), b = vMiest(q, 0, -0.27), c = solid(b[0], q[3] + 1.28, b[1], 0.85, 1.28, 0.24, q[2]); return () => { a(); c(); }; };
/** misia pridá do sveta kúsok, ktorý po nej zostane */
export const kusV = (k: string, p: P4, ked: () => boolean, stav: () => () => void) => { KUSV[k] = { p, ked, stav, off: null }; };
/** obyvatelia, ktorých pridali misie: kto, kedy, ako a kde; s = doplnok, ktorý sa kontroluje dvakrát za sekundu */
export const DALSI: { id: string; ked: () => boolean; mode: Mode; p: P3 | P4 }[] = [], STALE: (() => void)[] = [];
const KUSV: Record<string, Kus> = {
  vytah: { p: VE.vytah, stav: () => budkaV(VE.vytah), off: null },
  vytahH: { p: VE.vytahH, stav: () => budkaV(VE.vytahH, 'DOLU MEDZI ĽUDÍ'), off: null },
  posed: { p: VE.posed, stav: () => postav(posed(), ...VE.posed), off: null },
  lampa: { p: VE.stan, stav: () => { const a = vMiest(VE.stan, -1.2, -1.15), b = vMiest(VE.posed, 0.4, -2.6), s = [new Svetlo(a[0], a[1], 5.2, 0xffcf90, 1.15), new Svetlo(b[0], b[1], 4.2, 0xffd9a0, 0.8)]; return () => s.forEach((q) => q.off()); }, off: null },
  stan: { p: VE.stan, stav: () => postav(stanovisko(), ...VE.stan), off: null },
};
const bez = new Set<string>();
/** misia si tieto kúsky odloží a po nej sa vrátia samy */
export function bezV(m: Run, ...k: string[]) { for (const q of k) { bez.add(q); KUSV[q].off?.(); KUSV[q].off = null; m.clean(() => bez.delete(q)); } }

/* ------------------------------------------------------------------ kto vo Veči býva ------------------------------------------------------------------ */
const P = () => g.player, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
/** obyvateľ na mieste; keď sa jeho miesto po misii zmení, objaví sa inde */
const clovek = (id: string, on: boolean, mode: Mode, q: P3 | P4, f?: (h: Human) => void) => {
  const y = q[3] ?? town.height(q[0], q[1]), n = g.peds.npcs.get(id); if (n?.talk && on && (hypot2(n.h.x - q[0], n.h.z - q[1]) > 9 || Math.abs((n.h as any).y0 - y) > 0.6)) g.peds.drop(id);
  if (n?.talk && on && g.peds.npcs.get(id) && hypot2(n.h.x - q[0], n.h.z - q[1]) > 1.2) { /* po prerušenej misii späť na svoje miesto */ const h = n.h; h.x = q[0]; h.z = q[1]; h.y = y; h.yaw = q[2]; h.v = 0; h.ai.home = [q[0], q[1], q[2]]; h.set(mode); }
  if (on && !g.peds.npcs.get(id)) { const h = actor(null, id, q[0], q[1], q[2], mode); h.y = y; (h as any).y0 = y; f?.(h); pri.get(id)?.(); } else if (!on && n?.talk) g.peds.drop(id);
};
/** okuliare má Kukátková až po prvej misii */
export const okuliare = (h: Human, on = true) => { h.look.mask = on ? (h.look.mask || 0) | M_.GLASS : (h.look.mask || 0) & ~M_.GLASS; };
let T = 0, stoji = false;
function obyvatelia() {
  for (const [k, q] of Object.entries(KUSV)) { const d = near(q.p[0], q.p[1]), on = !bez.has(k) && (!q.ked || q.ked()); if (q.off && (!on || d > 520)) { q.off(); q.off = null; } else if (!q.off && on && d < 430) q.off = q.stav(); }
  if (g.mis.cur) return; for (const q of DALSI) clovek(q.id, q.ked(), q.mode, q.p); for (const f of STALE) f(); const o = hotovo('osoby'); clovek('kukatkova', near(VE.posed[0], VE.posed[1]) < 420, o ? 'talk' : 'lean', o ? VE.dolu : VE.okraj, (h) => { if (o) okuliare(h); }); clovek('ondrej', o, 'cross', VE.ondrej); clovek('kristina', o, 'cross', VE.kristina); if (o && !stoji) { stoji = true; g.traffic.stoj(...VE.sanitka, 'sanitka', 0); } else if (o && near(VE.sanitka[0], VE.sanitka[1]) > 70) { /* po službe sa sanitka vráti na svoje miesto */ const q = g.traffic.parks.find((e) => e.id === 'sanitka' && hypot2(e.x - VE.sanitka[0], e.z - VE.sanitka[1]) < 5); if (q?.used && !q.c) q.used = false; }
}
/** sanitka stojaca pred panelákom: počas nočnej služby tam nestojí, lebo na nej Dano jazdí */
export function schovSanitku() { const q = g.traffic.parks.find((e) => e.id === 'sanitka' && hypot2(e.x - VE.sanitka[0], e.z - VE.sanitka[1]) < 5); if (!q) return; if (q.c && q.c !== P().car) q.c.dispose(); q.c = null; q.used = true; }
/** po službe stojí sanitka zase pred panelákom, aj keď je Dano pri nej */
export function vratSanitku() { const q = g.traffic.parks.find((e) => e.id === 'sanitka' && hypot2(e.x - VE.sanitka[0], e.z - VE.sanitka[1]) < 5); if (!q || q.c) return; q.used = false; q.c = g.fleet.spawn('sanitka', ...VE.sanitka, { col: q.col, y: 0.06 }); q.c.locked = false; }
/** každú snímku */
export function veca(dt: number) { const p = P().pos; if ((T -= dt) > 0) return; T = 0.5; if (p.x > 16500 && p.z > 2500 && p.z < 7000) obyvatelia(); else for (const q of Object.values(KUSV)) if (q.off) { q.off(); q.off = null; } }
/** nápovedy pre Lana a pre telefón */
export const HINT_VEC: Record<string, string> = {
  osoby: 'Vo Veči stojí na streche parkovacieho domu pani Kukátková. Celý panelák má v zošite a potrebuje niekoho s dobrým zrakom.',
  nocna: 'Kristína z tretieho poschodia stojí pri sanitke pred panelákom číslo šesť. Odišiel jej šofér a má plný hrniec polievky.',
  mat: 'Ondrej Horváth stojí pri šachovom stolíku vedľa kultúrneho domu vo Veči. Hľadá kapitána, ktorý vie počúvať.',
};
