import { UNDER } from '../core/area';
import { town } from '../core/data';
import { clamp, hypot2 } from '../core/util';
import { g } from '../game/ctx';
import type { Human, Mode } from '../actors/human';
import { BANKA } from '../world/galmesto';
import { FL, POKLOP, Tun, type P2 } from '../world/kanal';
import type { Run } from './core';
import { CAST, actor, goon } from './ai';
import { X, C, diel, postav, rekvizita, stanok, zlatyPoklop } from './galset';
import { F } from './podzemie';
import { PM, pd, pdyaw } from '../world/poldom';
import { sebastian, trpaslik } from './sebo';

/** Galanta a Gáň mimo misií: kde kto stojí, stánok s vôňami, pomník a spoločné pomôcky galantských misií. */
const P = () => g.player, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
export const hotovo = (id: string) => g.mis.done.has(id);
/** stále miesta: [x, z, natočenie] */
/** kontrolné body misií: po neúspechu sa pokračuje odtiaľto */
export const BOD: Record<string, number> = {};
export const GM: Record<string, [number, number, number]> = { duri: [6984.2, 1228.2, -1.15], aranka: [6263, 1486.6, 0.25], vendo: [6050.9, 1943.9, -1.1], nika: [6303.4, 1548.6, -0.9], risko: [6757.4, 336.4, -0.6], klapka: [5696.4, -3089.2, -1.95], tono: [5598.6, -3204.6, -2.6], /** stánok s vôňami pred misiou Na čuch stojí na poklope, potom o kus ďalej */ stanok0: [6258, 1506.4, 2.62], stanok1: [6250.6, 1500.6, 2.2], /** zlatý poklop po veľkej lúpeži */ pomnik: [6283, 1487.5, 0.4] };

/** najbližší uličný poklop */
export const naj = (x: number, z: number): P2 => POKLOP.reduce((a, b) => (hypot2(b[0] - x, b[1] - z) < hypot2(a[0] - x, a[1] - z) ? b : a));
/** technik AROMA-KANÁLu v bielej kombinéze; bije sa ako ostatní nohsledi */
export function technik(m: Run, x: number, z: number, o: { hp?: number; idle?: boolean; maska?: boolean } = {}) { const h = goon(m, x, z, { idle: o.idle ?? true, hp: o.hp ?? 75 }); const L = { ...CAST.technik.look }; if (o.maska === false) L.mask = L.mask! & ~8388608; Object.assign(h.look, L); h.h = 1 + ((h.id * 7) % 9) * 0.008; return h; }
/** práca na mieste: póza, pruh postupu a zvuk; f dostáva podiel 0–1 */
export async function robota(m: Run, label: string, sek: number, o: { mode?: Mode; yaw?: number; snd?: string; f?: (k: number) => void } = {}) { const p = P(), lk = p.lock; let t = 0, s = 0; if (o.yaw !== undefined) { p.h.yaw = o.yaw; } p.lock = true; const M = o.mode ?? 'work', off = () => { m.bar(label, -1); p.lock = lk; if (p.h.mode === M) p.h.set('idle'); }; m.clean(off); try { await m.until((dt) => { t += dt; s -= dt; if (p.h.mode !== M && !p.h.rp) p.h.set(M); if (o.yaw !== undefined) p.h.yaw = o.yaw; if (o.snd && s < 0) { s = 0.45; g.snd.play(o.snd, p.pos.x, p.pos.z, 0.6); } const k = clamp(t / sek); m.bar(label, k); o.f?.(k); return t >= sek; }); } finally { off(); } }
/** skrytá časť cesty: v stoke fučí plyn naprieč chodbou v pravidelnom rytme */
export class Vypar {
  t: number; on = false; off = false; private e = 0; private h = 0; private x: number; private z: number; private ux: number; private uz: number;
  constructor(m: Run, private T: Tun, public s: number, w: 1 | -1, private a = 1.7, private b = 2.0, faza = 0) {
    const q = T.at(s, w * 1.98), c = T.at(s, 0); this.x = q.x; this.z = q.z; const l = hypot2(c.x - q.x, c.z - q.z) || 1; this.ux = (c.x - q.x) / l; this.uz = (c.z - q.z) / l; this.t = faza;
    rekvizita(m, diel([[C(0.11, 0.11, 0.34, 12), 0x8a3b2a, 0, 1.05, 0.1, Math.PI / 2, 0, 0], [C(0.16, 0.16, 0.06, 12), 0xe8b01c, 0, 1.05, 0.26, Math.PI / 2, 0, 0], [X(1.1, 0.012, 0.3), 0xe8b01c, 0, 0.008, 0.45], [X(0.16, 0.014, 0.3), 0x17181b, -0.35, 0.009, 0.45], [X(0.16, 0.014, 0.3), 0x17181b, 0, 0.009, 0.45], [X(0.16, 0.014, 0.3), 0x17181b, 0.35, 0.009, 0.45]]), q.x, q.z, Math.atan2(this.ux, this.uz), FL);
  }
  update(dt: number) {
    const p = P(), d = hypot2(p.pos.x - this.x, p.pos.z - this.z); if (this.off || d > 60) return; this.t += dt; const c = this.t % (this.a + this.b), on = c < this.a, R = Math.random; if (on && !this.on && d < 34) g.snd.play('ventil', this.x, this.z, 0.8); this.on = on; this.e -= dt;
    if (this.e < 0) { this.e = 0.03; const v = on ? 6.5 : 1.1; if (on || (c > this.a + this.b - 0.7 && R() < 0.6)) for (let i = 0; i < (on ? 2 : 1); i++) g.fx.add(0, this.x + this.ux * 0.3, FL + 1.05 + (R() - 0.5) * 0.12, this.z + this.uz * 0.3, this.ux * v + (R() - 0.5) * 1.2, (R() - 0.45) * 1.5, this.uz * v + (R() - 0.5) * 1.2, 0.75, 0.25, 1.6, 0xb9cf4a, 0.5, 0, 1.6); }
    if (!on || p.pos.y > FL + 3) return; const n = this.T.near(p.pos.x, p.pos.z); this.h -= dt; if (Math.abs(n.s - this.s) < 0.85 && n.d < 2.3 && this.h < 0) { this.h = 0.55; p.hurt(11, 'plyn'); p.drunk = Math.max(p.drunk, 0.4); g.gfx.fx.red = 0.35; if (R() < 0.4) g.peds.say(p.h, ['Kapusta! Čistá kapusta!', 'Už necítim ani vlastné meno!', 'Toto malo byť za sklom!'][Math.floor(R() * 3)], false, 2); }
  }
}
/** opitosť z plynu v misii vyprchá rýchlejšie */
export const vyvetraj = (m: Run) => m.on('tick', (dt: number) => { const p = P(); if (p.drunk > 0.1) p.drunk = Math.max(0.1, p.drunk - dt * 0.09); });

/* ------------------------------------------------------------------ svet podľa príbehu ------------------------------------------------------------------ */
let sOff: (() => void) | null = null, sId = '', zOff: (() => void) | null = null, T = 0; export const STANOK = { o: null as any };
const ukazStanok = (id: string) => { if (id === sId) return; sOff?.(); sOff = null; sId = id; STANOK.o = null; if (id) { const o = stanok(), q = GM[id]; sOff = postav(o, q[0], q[1], q[2]); STANOK.o = o; } };
/** misia si stánok riadi sama */
export const stanokMisia = (m: Run) => { ukazStanok(''); m.clean(() => { sId = 'x'; ukazStanok(''); }); };
const clovek = (id: string, on: boolean, mode: Mode, f?: (h: Human) => void) => { const n = g.peds.npcs.get(id); if (on && !n) { const h = actor(null, id, ...GM[id], mode); f?.(h); pri.get(id)?.(); } else if (!on && n?.talk && !g.mis.cur) g.peds.drop(id); };
/** čo sa má spustiť, keď sa stála postava objaví (ponuka) */
export const pri = new Map<string, () => void>();
/** banka: okienko a strážnik stoja v hale, len keď je hráč nablízku */
export const BM = { bankarka: [0, 0, 0] as [number, number, number], strazca: [0, 0, 0] as [number, number, number] };
export function galanta(dt: number) {
  if ((T -= dt) > 0) return; T = 0.5; const id = g.mis.cur?.mi.id || '', p = P().pos, vGal = p.x > 5200; if (!BM.bankarka[0]) { const v = BANKA.v as any, a = v.p(48.6, -8.7), b = v.p(41.6, -2.9), y = Math.atan2(v.nx, v.nz); Object.assign(BM.bankarka, [a[0], a[1], y]); Object.assign(BM.strazca, [b[0], b[1], y + Math.PI * 0.8]); GM.bankarka = BM.bankarka; GM.strazca = BM.strazca; }
  if (UNDER.on || (id && ['nacuch', 'parfum'].includes(id))) return; const s = vGal && near(6258, 1500) < 420 && hotovo('galantaci') && !hotovo('parfum'); ukazStanok(s ? (hotovo('nacuch') ? 'stanok1' : 'stanok0') : '');
  if (p.x > 4600 && p.x < 7400) sebo(); if (vGal && hotovo('lup') && !zOff && near(GM.pomnik[0], GM.pomnik[1]) < 300) zOff = pomnik(); if (id) return; clovek('duri', hotovo('bielapani'), 'idle');
  const b = near(GM.bankarka[0], GM.bankarka[1]) < 130; clovek('bankarka', b, 'idle'); clovek('strazca', b, 'cross'); const pr = GM[hotovo('nacuch') ? 'stanok1' : 'stanok0'], q = s && near(pr[0], pr[1]) < 150, y = pr[2]; GM.predajca = [pr[0] + Math.sin(y) * 0.15, pr[1] + Math.cos(y) * 0.15, y]; const n = g.peds.npcs.get('predajca'); if (n && hypot2(n.h.x - GM.predajca[0], n.h.z - GM.predajca[1]) > 3) g.peds.drop('predajca'); clovek('predajca', q, 'idle');
}
/* ---------- trpaslík Sebastián: celý na dvore, po Výstrahe bez hlavy, po Poslednom spoji zlepený na námestí ---------- */
let tOff: (() => void) | null = null, tSt = -1, tMis = false; const TV_: P2 = [6284.9, 1489.1];
const sebo = () => { const s = tMis ? 0 : hotovo('spoj') ? 3 : hotovo('vystraha') ? 2 : 1, [x, z] = s === 3 ? TV_ : pd(...PM.trpaslik), d = near(x, z); if (tOff && (s !== tSt || d > 380)) { tOff(); tOff = null; } tSt = s; if (!s || tOff || d > 330) return; if (s === 3) tOff = postav(sebastian(), x, z, 0.75); else { const t = trpaslik(); t.hlava.visible = s === 1; tOff = postav(t.o, x, z, pdyaw(0.12, 1), town.height(x, z) + 0.63); } };
/** misia si trpaslíka riadi sama */
export const sebastianMisia = (m: Run) => { tMis = true; sebo(); m.clean(() => { tMis = false; }); };
/** zlatý poklop vystavený na námestí */
export function pomnik() { const [x, z, y] = GM.pomnik, o = zlatyPoklop(true), s = diel([[C(0.62, 0.7, 0.18, 22), 0xa8a297, 0, 0.09, 0], [C(0.42, 0.5, 0.86, 22), 0xb9b3a7, 0, 0.6, 0], [C(0.56, 0.56, 0.07, 22), 0xa8a297, 0, 1.06, 0]]); s.add(o); o.position.y = 1.09; return postav(s, x, z, y); }
/** obyvatelia, ktorí stoja na mieste stále */
export function obyvatelia() { const A = (id: string, mode: Mode) => actor(null, id, ...GM[id], mode); A('aranka', 'idle'); A('vendo', 'cross'); A('nika', 'idle'); A('risko', 'cross'); A('klapka', 'cross'); A('tono', 'lean'); }
export { FL, F, town };
