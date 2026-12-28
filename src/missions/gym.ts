import { UNDER } from '../core/area';
import { town } from '../core/data';
import { G } from '../gfx/shaders';
import { g } from '../game/ctx';
import type { Human, Mode } from '../actors/human';
import type { Look } from '../actors/body';
import { BY, BYT, VCHOD, by, byS, byaw, vByte } from '../world/byt';
import { GY, gy, gyS, gyaw, izbaV } from '../world/gympel';
import type { Run } from './core';
import { CAST, actor } from './ai';
import { hotovo } from './gal';
import { gymset } from './gymset';
import { clamp, hypot2 } from '../core/util';

/** Gymnázium v Galante a Klárin byt mimo misií: kde kto stojí, svetlo v miestnostiach, výťah do bytu a spoločné pomôcky. */
export type P2 = [number, number]; export type P3 = [number, number, number]; export type Rec = [string, string][];
export const P = () => g.player, R = Math.random, F = (): Record<string, any> => (g.save ? (g.save.flags ??= {}) : {}), near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
/** miesto v škole: s po chodbe, o od vchodu von; natočenie v smere (ds, do) */
export const sk = (s: number, o: number, ds = 0, dq = 1): P3 => { const p = gy(s, o); return [p[0], p[1], gyaw(ds, dq)]; };
/** miesto v byte */
export const bt = (s: number, o: number, ds = 0, dq = 1): P3 => { const p = by(s, o); return [p[0], p[1], byaw(ds, dq)]; };
/** bod pre kameru v škole a v byte */
export const sK = (s: number, o: number, y: number): P3 => { const p = gy(s, o); return [p[0], y, p[1]]; };
export const bK = (s: number, o: number, y: number): P3 => { const p = by(s, o); return [p[0], BY + y, p[1]]; };
/** stále miesta */
export const YM: Record<string, P3> = { prezuvkova: sk(6.35, -6.4, -1, 0), kriedova: sk(-2.25, -21.6, 1, 0), klara: sk(-7.4, -27.2, 0.25, -1), protein: sk(-24.4, -70, 0.4, 1) };
export const vSkole = (x: number, z: number) => izbaV(x, z, 0.3) !== null;
export const skola = () => g.hour > 7.2 && g.hour < 14.6;
/** postaví človeka na podlahu miestnosti */
export const dnu = (h: Human, y = 0.05) => { h.y = y; return h; };
/** presunie postavu na miesto aj s domovom, aby sa tam sama nevrátila do starej polohy */
export function daj2(h: Human, q: P3, mode: Mode = 'idle', y = 0.05) { h.x = q[0]; h.z = q[1]; h.yaw = q[2]; h.y = y; h.v = 0; h.rp = null; const a = h.ai; if (a) { a.kind = 'npc'; a.home = [...q]; a.mode = mode; } h.set(mode); return h; }
/** oblečie postavu na čas misie */
export function oblec(m: Run | null, h: Human, L: Partial<Look>) { const old: any = {}; for (const k of Object.keys(L)) old[k] = (h.look as any)[k]; Object.assign(h.look, L); const off = () => Object.assign(h.look, old); m?.clean(off); return off; }

/* ------------------------------------------------------------------ svetlo ------------------------------------------------------------------ */
const A0 = gy(-0.8, -30.95), B0 = gy(-21.45, -70.75), C0 = by(0, 7.4); let sviet = false;
function svetlo() {
  const c = g.cam.position, d = hypot2(c.x - A0[0], c.z - A0[1]); let on = false; g.vnutri = false; if (UNDER.on || (d > 90 && hypot2(c.x - C0[0], c.z - C0[1]) > 30)) { if (sviet) { sviet = false; G.uDnuU.value.z = 0; } return; }
  if (c.y > 20 && vByte(c.x, c.z)) { on = true; g.vnutri = hypot2(...byS(c.x, c.z)) < 10.7; G.uDnu.value.set(C0[0], C0[1], 9.2, 3.45); G.uDnuB.value.set(0, 0, 0, 0); G.uDnuU.value.set(BYT.ux, BYT.uz, 0.55, BY); }
  else if (d < 90 && c.y < 12) { on = true; const [s, o] = gyS(c.x, c.z); g.vnutri = c.y < 7.2 && izbaV(c.x, c.z, 0.05) !== null && o < -2.9 && s < 9; G.uDnu.value.set(A0[0], A0[1], 10, 28.2); G.uDnuB.value.set(B0[0], B0[1], 13.6, 15.1); G.uDnuU.value.set(GY.ux, GY.uz, 0.48, 0); }
  if (on && G.uNight.value > 0.9) G.uDnuU.value.z = 0; if (!on && sviet) G.uDnuU.value.z = 0; sviet = on;
}

/* ------------------------------------------------------------------ výťah do bytu ------------------------------------------------------------------ */
export const doBytu = (o: P3 = bt(-2.6, 5.7, 0.4, 1)) => { const p = P(); p.warp(o[0], o[1], o[2], BY + 0.05); g.phys.stream(o[0], o[1], true); };
export const zBytu = () => { const p = P(); p.warp(VCHOD.p[0], VCHOD.p[1], VCHOD.yaw, 0.05); g.phys.stream(VCHOD.p[0], VCHOD.p[1], true); };
export const jeVByte = () => P().pos.y > 20 && vByte(P().pos.x, P().pos.z);
/** cesta výťahom: stmavenie, cinknutie a hráč je o deväť poschodí inde */
export async function vytah(hore: boolean, f?: () => void) { const p = P(); if (p.lock) return; p.lock = true; g.snd.play('door', p.pos.x, p.pos.z, 0.7); await g.hud.fade(1, 0.45); (hore ? doBytu : zBytu)(); f?.(); await new Promise((r) => setTimeout(r, 350)); g.snd.play('cink', p.pos.x, p.pos.z, 1); p.lock = false; await g.hud.fade(0, 0.6); }

/* ------------------------------------------------------------------ svet podľa príbehu ------------------------------------------------------------------ */
export const LASKA = () => hotovo('ples');
/** kde je Klára mimo misií: ráno v škole, inak doma */
export const klaraDoma = () => LASKA() && !skola();
let T = 0;
export const daj = (id: string, on: boolean, q: P3, mode: Mode, y = 0.05) => {
  const n = g.peds.npcs.get(id); if (!on) { if (n?.talk && !g.mis.cur) g.peds.drop(id); return; } if (!n) { const h = actor(null, id, ...q, mode); h.y = y; prichod.get(id)?.(); return; }
  if (g.mis.cur || !n.talk) return; const h = n.h, a = h.ai; if (a.kind !== 'npc' || (g as any).rande) return; if (hypot2(a.home[0] - q[0], a.home[1] - q[1]) > 0.5) { /* presunie sa, len keď sa nikto nepozerá */ if (near(h.x, h.z) < 45 && Math.abs(P().pos.y - h.y) < 8) return; h.x = q[0]; h.z = q[1]; h.yaw = q[2]; a.home = [...q]; a.mode = mode; h.v = 0; h.rp = null; h.set(mode); } if (Math.abs(h.y - y) > 0.02 && h.mode !== 'rag') h.y = y;
};
/** čo sa má spustiť, keď sa stála postava objaví (ponuka) */
export const prichod = new Map<string, () => void>();
export function gymnazium(dt: number) {
  svetlo(); gymset(dt); if ((T -= dt) > 0) return; T = 0.4; if (!g.peds) return;
  daj('prezuvkova', true, YM.prezuvkova, 'sit', 0.33); daj('kriedova', true, YM.kriedova, 'cross'); daj('protein', hotovo('zaskolou'), YM.protein, 'cross');
  if (klaraDoma()) { const h = g.hour, q: P3 = h > 22 || h < 6.6 ? bt(1.25, 6.15, 0, 1) : h < 16 ? bt(0.1, 9.05, 0, 1) : h < 19 ? bt(4.12, 6.5, 0.55, -0.83) : bt(1.25, 6.15, 0, 1); const M: Mode = h >= 16 && h < 19 ? 'work' : h < 16 && h >= 6.6 ? 'idle' : 'sit'; daj('klara', true, q, M, BY + (M === 'sit' ? 0.42 : 0)); } else daj('klara', true, YM.klara, 'idle');
}
export { CAST, BY, BYT, VCHOD, byS, clamp, town };
