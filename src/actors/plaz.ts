import { HJ, dno, jazBox, odBrehu, odKraja } from '../core/jaz';
import { town } from '../core/data';
import { clamp, hash2, hypot2, rng } from '../core/util';
import { g } from '../game/ctx';
import { DEKY } from '../world/senecjaz';
import type { Human, Mode } from './human';
import { PLAV } from './player';
import * as T from './lines';

/** Ľudia pri Slnečných jazerách: opaľujú sa na dekách a lehátkach z world/senecjaz.ts a kúpu sa pri brehu. */
interface Miesto { x: number; z: number; mode: Mode; a: number; y: number; h: Human | null; i: number; od: number; do: number }
interface Plavec { h: Human; x: number; z: number; r: number; f: number; s: number; kraul: boolean }
export class Plaz {
  private M: Miesto[] = []; private V: Plavec[] = []; private t = 0; private kr = 6; /** misia si pláž vyprázdni */ prazdno = false; max = 34;
  private naplnene = false;
  private mapa() { this.naplnene = true; DEKY.forEach(([x, z, a, typ], i) => { const r = rng(i * 131 + 7), q = r(), mode: Mode = q < 0.46 ? 'slnko' : q < 0.7 ? 'brucho' : 'sed', ux = Math.cos(a), uz = Math.sin(a), s = mode === 'slnko' ? 1 : mode === 'brucho' ? -1 : 1, d = mode === 'sed' ? -0.35 : 0.84; this.M.push({ x: x + ux * d, z: z + uz * d, mode, a: Math.atan2(ux * s, uz * s), y: typ ? 0.3 : 0.03, h: null, i, od: r.range(8.5, 12.5), do: r.range(16.5, 20) }); }); }
  /** počasie a hodina na kúpanie */
  get den() { return g.hour > 8.5 && g.hour < 20 && g.rain < 0.25; }
  update(dt: number) {
    const p = g.player.pos; if (!jazBox(p.x, p.z, 260)) { if (this.V.length || this.M.some((m) => m.h)) this.vycisti(); return; } if (!this.naplnene) { if (!DEKY.length) return; this.mapa(); }
    this.t -= dt; if (this.t < 0) { this.t = 0.35; this.obsad(p.x, p.z); } this.plavci(dt); this.kr -= dt; if (this.kr < 0) { this.kr = 5 + Math.random() * 8; this.krik(p.x, p.z); }
  }
  vycisti() { for (const m of this.M) if (m.h) { g.peds.kill(m.h); m.h = null; } for (const v of this.V) g.peds.kill(v.h); this.V.length = 0; }
  private obsad(px: number, pz: number) {
    const D = Math.floor(g.day || 0), den = this.den && !this.prazdno; let n = 0; for (const m of this.M) if (m.h) n++;
    for (const m of this.M) { const d = hypot2(m.x - px, m.z - pz), h = m.h; if (h) { const a = h.ai; if (!g.humans.has(h)) { m.h = null; continue; } if (d > 150 || ((!den || g.hour > m.do) && d > 45 && a.kind === 'deka')) { g.peds.kill(h); m.h = null; n--; continue; } if (a.kind === 'stand' && !h.rp && h.mode !== 'up') g.peds.goTo(h, m.x, m.z, false, () => this.poloz(m)); continue; }
      if (!den || d > 118 || n >= this.max * g.peds.density || g.hour < m.od || g.hour > m.do || hash2(m.i * 3 + 1, D + 5) > 0.74) continue; if (d < 30 && g.time > 4 && this.vidno(m.x, m.z)) continue; const k = g.peds.make(m.x, m.z, 900 + m.i * 17 + D, 'plaz'); g.peds.list.push(k); k.ai.keep = true; m.h = k; n++; this.poloz(m); }
    this.V = this.V.filter((v) => { if (g.humans.has(v.h) && v.h.ai.kind === 'free' && den && hypot2(v.h.x - px, v.h.z - pz) < 150) return true; if (g.humans.has(v.h) && v.h.ai.kind === 'free') g.peds.kill(v.h); else if (g.humans.has(v.h)) v.h.ai.keep = false; return false; });
    if (den && this.V.length < 11 * g.peds.density) { const a = Math.random() * 6.283, R = 24 + Math.random() * 80, x = px + Math.cos(a) * R, z = pz + Math.sin(a) * R, b = odBrehu(x, z); if (b > 4 && b < 26 && HJ - dno(x, z) > 1.35 && this.plaz(x, z) && !(R < 45 && this.vidno(x, z)) && !this.V.some((v) => hypot2(v.x - x, v.z - z) < 5)) { const h = g.peds.make(x, z, Math.floor(Math.random() * 1e8), 'voda'); g.peds.list.push(h); h.ai.keep = true; h.ai.kind = 'free'; h.y = HJ - PLAV * h.h; const kraul = Math.random() < 0.4 && !((h.look.m2 || 0) & 2048); h.set(kraul ? 'plav' : 'slap'); this.V.push({ h, x, z, r: 2 + Math.random() * 4, f: Math.random() * 6.28, s: Math.random() < 0.5 ? 1 : -1, kraul }); } }
  }
  /** voda pri pláži, nie pri rákosí */
  private plaz(x: number, z: number) { return this.M.some((m) => Math.abs(m.x - x) < 48 && Math.abs(m.z - z) < 48); }
  private vidno(x: number, z: number) { const m = g.cam.matrixWorld.elements, dx = x - g.cam.position.x, dz = z - g.cam.position.z, d = hypot2(dx, dz) || 1; return (dx * -m[8] + dz * -m[10]) / d > 0.45; }
  private poloz(m: Miesto) { const h = m.h; if (!h) return; const a = h.ai; a.kind = 'deka'; a.mode = m.mode; h.x = m.x; h.z = m.z; h.yaw = m.a; h.v = 0; h.y = town.height(m.x, m.z) + m.y; h.set(m.mode); }
  private plavci(dt: number) { for (const v of this.V) { const h = v.h; if (h.ai.kind !== 'free' || h.rp) continue; const yS = HJ - PLAV * h.h; if (v.kraul) { v.f += (dt * 1.05 * v.s) / v.r; const X = v.x + Math.cos(v.f) * v.r, Z = v.z + Math.sin(v.f) * v.r, dx = X - h.x, dz = Z - h.z; h.x = X; h.z = Z; h.turn(Math.atan2(dx, dz), dt, 5); h.v = 1.1; h.sklon += (1.42 - h.sklon) * Math.min(1, dt * 3); h.zoh = 0; if (Math.random() < dt * 2) g.fx.add(8, h.x, HJ + 0.04, h.z, 0, 0, 0, 1.4, 0.3, 1.4, 0xf2fbff, 0.3); } else { h.v = 0; h.x = v.x + Math.sin(g.time * 0.2 + h.id) * 0.3; h.z = v.z + Math.cos(g.time * 0.17 + h.id) * 0.3; h.yaw += Math.sin(g.time * 0.3 + h.id) * dt * 0.4; } h.y = yS + Math.sin(g.time * 1.7 + h.id) * 0.03; } }
  private krik(px: number, pz: number) { if (g.mis?.cur || g.snd.speaking || !this.den) return; const L = [...this.M.map((m) => m.h), ...this.V.map((v) => v.h)].filter((h): h is Human => !!h && !h.rp && h.sayT <= 0 && hypot2(h.x - px, h.z - pz) < 16); if (!L.length) return; const h = L[Math.floor(Math.random() * L.length)]; g.peds.say(h, T.pick(h.mode === 'slap' || h.mode === 'plav' ? T.VODA : T.PLAZ)); }
}
/** kto spadol do jazera, pláva k najbližšiemu brehu; vráti true, keď je von. Kto má miesto hneď pri vode (mólo), pláva rovno k nemu a vylezie */
export function domov(h: Human, dt: number, dom?: number[]) { const k = dom && hypot2(dom[0] - h.x, dom[1] - h.z) < 14 ? dom : null, [ax, az] = k ? [h.x - k[0], h.z - k[1]] : odKraja(h.x, h.z), d = odBrehu(h.x, h.z), v = 1.15; if (h.mode !== 'plav') { h.set('plav'); h.zoh = 0.6; } h.sklon += (1.2 - h.sklon) * Math.min(1, dt * 2); h.turn(Math.atan2(-ax, -az), dt, 4); h.v = v; h.x += Math.sin(h.yaw) * v * dt; h.z += Math.cos(h.yaw) * v * dt; h.y = Math.max(HJ - PLAV * h.h, dno(h.x, h.z)); if (k) { if (hypot2(k[0] - h.x, k[1] - h.z) > 1.3) return false; h.x = k[0]; h.z = k[1]; h.y = town.height(h.x, h.z); } else if (d > 0.8 && HJ - dno(h.x, h.z) > 1.1) return false; h.sklon = 0; h.zoh = 0; h.set('idle'); return true; }
export const vKupeli = (x: number, z: number) => jazBox(x, z) && odBrehu(x, z) > 1 && HJ - dno(x, z) > 1.1;
void clamp;
