import { g } from '../game/ctx';
import { UNDER } from '../core/area';
import { Human } from '../actors/human';
import { P as L } from '../actors/body';
import { POOL, inPool } from '../world/thermal';
import { town } from '../core/data';
import { clamp, hypot2, pointInRing, rng } from '../core/util';
import * as T from '../actors/lines';
import { actor } from './ai';

/** Kúpalisko: návštevníci, plavčík, brodenie a tobogany. */
const P = () => g.player, SUIT = [0x2f9fc4, 0xf5c518, 0xe2558d, 0x3aa86a, 0xe8743a, 0x7a4fb0, 0xd0453a, 0xf2efe6];
let folk: { h: Human; x: number; z: number; b: number; t: number }[] = [], ride: ((dt: number) => void) | null = null, wet = false;
const inside = (b: number, r: () => number): [number, number] => { const q = POOL.basins[b], n = q.ring.length / 2; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, q.ring[i * 2]); x1 = Math.max(x1, q.ring[i * 2]); z0 = Math.min(z0, q.ring[i * 2 + 1]); z1 = Math.max(z1, q.ring[i * 2 + 1]); } for (let k = 0; k < 40; k++) { const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r(); if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, c]) => pointInRing(x + a * 1.2, z + c * 1.2, q.ring))) return [x, z]; } return [q.x, q.z]; };
function people(on: boolean) {
  if (on === folk.length > 0) return; if (!on) { for (const f of folk) f.h.ai.keep = false; folk = []; return; }
  const r = rng(Math.floor(g.hour * 3) + 11), big = POOL.basins.map((b, i) => i).filter((i) => POOL.basins[i].x > 2120), mk = (x: number, z: number, y: number, yaw: number, mode: any, b: number) => { const h = g.peds.make(x, z, r.int(1, 999999)); Object.assign(h.ai, { kind: 'free', keep: true }); const m = h.look.mask; h.look.mask = h.female ? (m & (L.LONG | L.BUN)) || L.BUN : m & (L.HAIR | L.BEARD | L.MOUST | L.SHADES); h.look.sleeve = false; h.look.top = r.pick(SUIT); h.look.bottom = r.pick(SUIT); h.look.shoes = h.look.skin; h.y = y; h.yaw = yaw; h.set(mode); h.t = r() * 6; g.peds.list.push(h); folk.push({ h, x, z, b, t: r() * 6 }); };
  for (let i = 0; i < 9; i++) { const b = big[i % big.length], [x, z] = inside(b, r); mk(x, z, 0.06, r() * 6.28, r.pick(['idle', 'hands', 'wave', 'idle']), b); }
  for (const b of POOL.beds) if (folk.length < 14 && r.chance(0.45)) mk(b[0], b[1], b[2], Math.PI / 2 - b[3], 'lie', -1); for (const [x, z, a] of [[2181.6, -481.5, 1.2], [2183.2, -480.8, -1.9], [2128.4, -484.9, 1.6], [2213, -423, 0.8]]) mk(x, z, town.height(x, z), a, r.pick(['talk', 'cross', 'hands']), -1);
}
/** jazda dolu toboganom */
export async function slide(i: number) {
  const p = P(), h = p.h; if (p.car || p.st !== 'foot' || g.mis.cur || ride) return; if (!p.pay(1, 'tobogan')) { g.hud.toast('Bez eura ťa hore nepustia. Dole už vôbec.'); return; }
  p.lock = true; await g.hud.fade(1, 0.3); const S = i ? POOL.slide2 : POOL.slide, C = [0]; for (let k = 1; k < S.length; k++) C.push(C[k - 1] + Math.hypot(S[k][0] - S[k - 1][0], S[k][1] - S[k - 1][1], S[k][2] - S[k - 1][2])); const len = C[C.length - 1]; let s = 0.7, v = 1.4, t = 0, k = 0, lat = 0, spl = 0, y0 = 0; const dist = p.dist; p.st = 'seat'; h.sklon = 0; h.set('slide'); p.dist = 2.7; p.pitch = -0.3;
  const at = (d: number) => { while (k < C.length - 2 && C[k + 1] < d) k++; while (k > 0 && C[k] > d) k--; const f = clamp((d - C[k]) / (C[k + 1] - C[k])), a = S[k], b = S[k + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  { const a = at(0.7), b = at(1.5); p.yaw = y0 = Math.atan2(b[0] - a[0], b[2] - a[2]); p.pos.set(a[0], a[1], a[2]); } await new Promise((r) => setTimeout(r, 120)); void g.hud.fade(0, 0.35); g.hud.help('[W] rýchlejšie, [S] brzdi pätami', 'tobogan', 5); g.peds.say(p.h, T.pick(['Jupíííí!', 'Babka, pozeraj sa!', 'To je vyššie, než to vyzeralo zdola!']), false);
  await new Promise<void>((done) => { ride = (dt) => {
    t += dt; const I = g.input, a = at(s), b = at(Math.min(len, s + 0.7)), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sl = (a[1] - b[1]) / Math.hypot(l, a[1] - b[1]); v = clamp(v + (10.5 * sl - 0.017 * v * v - 0.12 + (I.moveY() > 0.3 ? 1.1 : 0) - (I.moveY() < -0.3 ? 2.2 : 0)) * dt, 0.9, 12); s += v * dt;
    const yw = Math.atan2(b[0] - a[0], b[2] - a[2]); let dy = yw - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); y0 = yw; lat += (clamp((dy / Math.max(dt, 0.004)) * v * 0.022, -0.3, 0.3) - lat) * Math.min(1, dt * 6); const c = Math.cos(yw), q = Math.sin(yw); p.pos.set(a[0] - c * lat, a[1] + lat * lat * 0.9, a[2] + q * lat); h.yaw = yw; if (h.mode !== 'slide') h.set('slide'); let e = yw - p.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); p.yaw += e * Math.min(1, dt * 4.5); spl -= dt; if (spl < 0) { spl = 0.12; g.fx.splash(a[0], a[1] + 0.12, a[2], 2, 0.9); }
    if (s >= len - 0.05) { ride = null; const x = b[0] + q * 0.5, z = b[2] + c * 0.5; p.warp(x, z, yw, b[1] + 0.05); const w = p as any; w.vx = q * v; w.vz = c * v; w.vy = 1.4; w.st = 'foot'; h.set('jump'); done(); }
  }; });
  p.lock = false; p.dist = dist; const f = (g.save.flags ??= {}), key = 'tob' + i, sec = Math.round(t * 10) / 10, best = f[key]; if (!best || sec < best) f[key] = sec; const lim = i ? 3.6 : 8.7, n = sec.toFixed(1).replace('.', ','); if (sec <= lim && !f['rek' + i]) { f['rek' + i] = 1; p.earn(25, 'rekord kúpaliska'); g.hud.big('REKORD KÚPALISKA', `${n} s`, 'pass', 3); g.snd.ui('pass'); } else g.hud.toast(`Tobogan: *${n} s*${best ? ` (najlepšie ${Math.min(best, sec).toFixed(1).replace('.', ',')} s)` : ''}. Rekord kúpaliska: ${lim.toFixed(1).replace('.', ',')} s.`);
  const w = g.peds.npcs.get('plavcik'); if (w) setTimeout(() => g.peds.say(w.h, T.pick(['Osem celých päť! Za umelecký dojem!', 'Nohy k sebe! Nabudúce!', 'Preteky na toboganoch sú zakázané. Koľko si mal?', 'Pekné. Teraz vylez, prosím, ako človek.'])), 900);
}
export function initPool() {
  const W = actor(null, 'plavcik', 2119.4, -468.6, 1.5, 'cross', { tip: 'Plavčík Majo' }), n = g.peds.npcs.get('plavcik')!; void W;
  n.talk = async () => { const h = n.h; let txt = T.pick(['Nebehať, neskákať, netopiť sa. V tomto poradí.', 'Voda má dvadsaťsedem. Stupňov, nie rokov. Tá je staršia.', 'Vidíš tú píšťalku? Som tu zákon.']); for (;;) { const k = await g.hud.dialog(n.name, txt, ['Modrý tobogan: točitý (1 €)', 'Žltý tobogan: rovno a rýchlo (1 €)', 'Aká je dnes voda?', 'Môžem sa kúpať v mikine?', 'Nič, maj sa.'], h, g.mis.cur ? [0, 1] : []); if (k < 2) { void slide(k); return; } if (k === 2) txt = T.pick(['Termálna. Teda teplá, keď svieti slnko.', 'Mokrá. To je pri vode dobré znamenie.', 'Lepšia než v Galante. To mi povedali z Galanty.']); else if (k === 3) txt = T.pick(['Nie. Ale pozerám sa inam.', 'V mikine môžeš. V aute nie. Minulý týždeň to jeden skúšal.']); else { g.peds.say(n.h, T.pick(['A nebehať, prosím!', 'Uterák si vezmi!', 'Ahoj. A pomaly!']), false); return; } } };
  g.mis.spot({ x: 2117.7, z: -465.2, r: 2.2, label: 'Tobogan (1 €)', on: () => !g.mis.cur && !ride, f: async () => { const k = await g.hud.dialog('Tobogan', 'Ktorým dolu?', ['Modrý: točitý', 'Žltý: rovno a rýchlo', 'Radšej schodmi'], null, []); if (k < 2) void slide(k); } } as any);
  g.hud.blips.set('kupalisko', { x: 2117.7, z: -465.2, c: '#58b9e6', l: '~', name: 'Kúpalisko: tobogany (1 €)' });
  let t = 0; g.every.push((dt) => {
    if (ride) ride(dt); const p = P(), d = hypot2(p.pos.x - POOL.x, p.pos.z - POOL.z); t -= dt; if (t < 0) { t = 1; people(d < (folk.length ? 210 : 170) && g.hour > 8.5 && g.hour < 20 && !(g.rain > 0.4)); }
    if (d > 260 && hypot2(p.pos.x - 7315, p.pos.z - 715) > 160) { if (wet) { wet = false; p.walkOnly = false; } return; } const k = p.st === 'foot' && !UNDER.on ? inPool(p.pos.x, p.pos.z) : -1, now = k >= 0 && p.pos.y < (k === 9 ? 0.2 : 0.7), lev = k === 9 ? 0.27 : POOL.W;
    if (now && !wet) { g.fx.splash(p.pos.x, lev, p.pos.z, k === 9 ? 10 : 26, k === 9 ? 1.6 : 3); g.snd.play('splash', p.pos.x, p.pos.z, k === 9 ? 0.5 : 1); if (k !== 9 && !g.save.flags.mikina) { g.save.flags.mikina = 1; setTimeout(() => g.peds.say(n.h, 'Hej! V mikine sa nekúpe! Teda… dnes výnimočne áno.', true, 4), 1200); } } if (now !== wet || now) p.walkOnly = now && k !== 9; wet = now;
    if (now && Math.hypot(p.vel.x, p.vel.z) > 0.5 && Math.random() < dt * 10) g.fx.splash(p.pos.x, lev, p.pos.z, 2, 1.1);
    for (const f of folk) { const h = f.h; if (f.b < 0 || h.rp || (h.ai as any).kind !== 'free' || g.peds.talking === h) continue; f.t -= dt; if (f.t < 0) { f.t = 3 + Math.random() * 8; if (Math.random() < 0.7) { [f.x, f.z] = inside(f.b, Math.random); const l = hypot2(f.x - h.x, f.z - h.z); if (l > 7) { f.x = h.x + ((f.x - h.x) * 7) / l; f.z = h.z + ((f.z - h.z) * 7) / l; } h.set('idle'); } else { h.set(T.pick(['hands', 'wave', 'dance', 'idle'])); f.x = h.x; f.z = h.z; if (d < 60) { g.fx.splash(h.x, POOL.W, h.z, 6, 1.6); if (Math.random() < 0.5) g.snd.play('splash', h.x, h.z, 0.35); } } } if (hypot2(f.x - h.x, f.z - h.z) > 0.3) { g.peds.move(h, f.x, f.z, 0.75, dt, false); h.y = 0.06; if (Math.random() < dt * 2.5) g.fx.splash(h.x, POOL.W, h.z, 1, 0.7); } else h.v = 0; }
  });
}
