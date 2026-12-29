import { g } from '../game/ctx';
import type { Human } from '../actors/human';
import type { Car } from '../veh/vehicle';
import { town } from '../core/data';
import { Driver, Tape } from '../veh/traffic';
import { GR, ig } from '../phys/phys';
import { WEATHER } from '../gfx/sky';
import { Run, Shot } from './core';
import { STAND } from './set';
import { clamp, hypot2 } from '../core/util';

/** Filmové pomôcky pre scenáre: strihané rozhovory, poznámky pri trase, fotky. */
const len = (L: [string, string][]) => L.reduce((a, l) => a + 1.6 + l[1].length * 0.062, 0), /* výška očí; kto sedí, má hlavu nižšie (rovnaký posun ako póza „sit“) */ HY = (h: Human) => h.y + 1.6 * h.h + (h.mode === 'sit' ? 0.18 - 0.95 * h.h : 0);
/** záber cez rameno poslucháča na toho, kto hovorí */
export function ots(s: Human, t: Human | null, side = 1, t0 = 4, fov = 36): Shot {
  let ux: number, uz: number, D: number; if (t && t !== s) { ux = t.x - s.x; uz = t.z - s.z; D = hypot2(ux, uz) || 1; ux /= D; uz /= D; } else { ux = Math.sin(s.yaw); uz = Math.cos(s.yaw); D = 0.9; } const M = ig(0xffff, GR.ST); let best: Shot | null = null, bq = -1; for (const [k, back] of t && t === g.player.h && g.player.prevlek ? [[side * 2, 1.9], [-side * 2, 1.9], [side * 2.2, 1.1], [-side * 2.2, 1.1]] : [[side, 0.95], [-side, 0.95], [side * 1.6, 0.4], [-side * 1.6, 0.4]]) { const lat = 0.55 * k, X = s.x + ux * (D + back) + uz * lat, Z = s.z + uz * (D + back) - ux * lat, Y = Math.max(HY(t || s), HY(s) - 0.15) + 0.08, hy = HY(s) - 0.05, dx = X - s.x, dy = Y - hy, dz = Z - s.z, L = Math.hypot(dx, dy, dz) || 1, h = g.phys.cast(s.x + (dx / L) * 0.3, hy, s.z + (dz / L) * 0.3, dx / L, dy / L, dz / L, L, M), q = h ? clamp((h.t + 0.1) / L, 0.35, 1) : 1; if (q > bq + 0.02) { bq = q; const f = q - (q < 1 ? 0.05 : 0); best = { p: [s.x + dx * f, hy + dy * f, s.z + dz * f], q: [s.x + dx * f - ux * 0.28, hy + dy * f - 0.02, s.z + dz * f - uz * 0.28], l: [s.x + uz * lat * 0.22 * q, hy - 0.06, s.z - ux * lat * 0.22 * q], t: t0, fov: q < 0.6 ? 48 : fov, ease: false }; } if (q >= 1) break; } return best!;
}
/** voľný smer okolo miesta: prvý z uhlov, v ktorom (aj o s vľavo a vpravo) nie je do vzdialenosti d stena ani pult */
export function volnySmer(x: number, y: number, z: number, d: number, U: number[], s = 0.3) { const M = ig(0xffff, GR.ST); return U.find((u) => [-s, 0, s].every((k) => !g.phys.cast(x, y, z, Math.sin(u + k), 0, Math.cos(u + k), d, M))) ?? U[0]; }
/** Rozhovor so strihom. Prvý záber môže byť celok. */
export async function conv(m: Run, L: [string, string][], o: { wide?: Shot; side?: number; keep?: boolean; fadeIn?: boolean; turn?: boolean } = {}) {
  const p = g.player, H = (w: string) => m.who(w).h, cast = [...new Set(L.map((l) => l[0]))].map(H).filter((h): h is Human => !!h), first = cast.find((h) => h !== p.h) || null; if (p.car && !p.seat) p.car.ctl.thr = 0; const rod = cast.filter((h) => h.mode === 'fish').map((h) => ({ h, y: h.yaw, home: h.ai?.home?.slice() })); for (const r of rod) { r.h.set('idle'); if (r.h.ai) r.h.ai.mode = 'idle'; } if (first && !p.car && o.turn !== false) { p.h.yaw = Math.atan2(first.x - p.h.x, first.z - p.h.z); for (const h of cast) if (h !== p.h && h.mode !== 'sit' && h.mode !== 'fish' && !h.car) { h.yaw = Math.atan2(p.h.x - h.x, p.h.z - h.z); if (h.ai?.home) h.ai.home[2] = h.yaw; } }
  const S: Shot[] = o.wide ? [o.wide] : []; let last: Human | null = first; for (let i = 0; i < L.length; ) { const w = L[i][0], say: [string, string][] = []; while (i < L.length && L[i][0] === w && say.length < 2) say.push(L[i++]); const s = H(w) || p.h, t = s === p.h ? last : p.h; if (s !== p.h) last = s; S.push({ ...ots(s, t, o.side ?? 1, len(say)), say }); }
  const back = () => { for (const r of rod.splice(0)) { r.h.yaw = r.y; if (r.h.ai) { r.h.ai.mode = 'fish'; if (r.home) r.h.ai.home = r.home; } r.h.set('fish'); } }; m.clean(back); await m.cut(S, { fadeIn: o.fadeIn, keep: o.keep }); back(); p.yaw = p.h.yaw; p.pitch = -0.08;
}
/** telefonát: Dano s mobilom pri uchu */
export async function call(m: Run, L: [string, string][]) { const p = g.player; if (p.car) { await m.talk(L); return; } p.override = 'phone'; p.h.set('phone'); g.snd.ui('phone'); try { for (const [w, s] of L) { p.h.set('phone'); await m.say(w, s); } } finally { p.override = null; if (p.h.mode === 'phone') p.h.set('idle'); } }
/** poznámky pri prejazde miestami */
export function remarks(m: Run, L: [number, number, number, string, string][]) { const q = [...L]; let busy = 1; /* odpoveď nesmie zaznieť pred otázkou: čaká na predošlú repliku z toho istého miesta */ const caka = (i: number) => i > 0 && L.includes(q[i - 1]) && L.indexOf(q[i]) - L.indexOf(q[i - 1]) === 1 && hypot2(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) < 60; m.on('tick', (dt: number) => { busy -= dt; if (busy > 0 || g.freeze) return; const p = g.player.pos, i = q.findIndex((r, k) => hypot2(p.x - r[0], p.z - r[1]) < r[2] && !caka(k)); if (i < 0) return; const [, , , w, s] = q.splice(i, 1)[0]; busy = 2.4 + s.length * 0.062; m.say(w, s, { nowait: true }).catch(() => {}); }); }
/** rozhovor na pozadí, kým hráč hrá */
export const chat = (m: Run, L: [string, string][], delay = 0) => { (async () => { if (delay) await m.wait(delay); await m.talk(L); })().catch(() => {}); };
/** fotka z hry: jeden záber kamery na cieľ */
export function shoot(from: [number, number, number], to: [number, number, number], cap: string, blur = 0, fov = 58) { return new Promise<HTMLCanvasElement>((r) => { const p = g.player, old = p.cine, c = g.cam; let done = false; p.cine = () => { c.position.set(...from); c.fov = fov; c.up.set(0, 1, 0); c.updateProjectionMatrix(); c.lookAt(...to); c.updateMatrixWorld(); if (!done) { done = true; g.gfx.snap = (q) => { p.cine = old; g.hud.flash(0.95); g.snd.play('foto', from[0], from[2], 1); r(g.hud.polaroid(q, cap, blur)); }; } }; }); }
export const wx = (k: string) => { g.gfx.sky.target = WEATHER[k]; };
/** zatmievačka so zmenou scény */
export async function scene(m: Run, f: () => void | Promise<void>, s = 0.45) { await m.fade(1, s); await f(); g.phys.stream(g.player.pos.x, g.player.pos.z, true); await m.wait(0.35); void g.hud.fade(0, 0.7); }
/** vystúpi z auta bez animácie a postaví sa na miesto */
export function stand(x: number, z: number, lookX?: number, lookZ?: number) { const p = g.player; if (p.car) p.leave(true); p.warp(x, z, lookX === undefined ? p.h.yaw : Math.atan2(lookX - x, lookZ! - z)); }
/** Irma pred stánkom alebo za pultom */
export function irma(out: boolean) { const h = g.peds.get('irma'); if (!h) return; const s = Math.sin(STAND.yaw), c = Math.cos(STAND.yaw), x = out ? STAND.x + s * 1.95 + c * 1.5 : STAND.ix, z = out ? STAND.z + c * 1.95 - s * 1.5 : STAND.iz; h.x = x; h.z = z; h.y = out ? 0 : 0.42; h.yaw = STAND.yaw; h.ai.home = [x, z, STAND.yaw]; }
/** auto odíde po trase */
export function driveOff(m: Run, c: Car, x: number, z: number, max = 13) { const r = town.route(c.pos.x, c.pos.z, x, z); if (!r) return; const d = new Driver(c); d.tape = Tape.route(r); d.max = max; m.on('tick', (dt: number) => { if (g.fleet.cars.has(c) && !d.done && c.driver && c.driver !== g.player.h) d.follow(dt, 99, 5); }); }
