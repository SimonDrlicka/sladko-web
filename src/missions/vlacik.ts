import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human } from '../actors/human';
import { GR_CAR, type Car } from '../veh/vehicle';
import { GR, ig } from '../phys/phys';
import { LAV } from '../veh/carsnc';
import { clamp, hypot2, wrapPi } from '../core/util';

/** Výletný vláčik: vagóny idú za mašinkou ako skutočné prívesy, každý ťahá ten predošlý za ojko. */
const HL = -2.05, HP = 2.02, HZ = -1.98, OS = 0.45, L = HP + OS, q = new THREE.Quaternion(), v3 = new THREE.Vector3();
const skup = (c: Car, k: number) => { for (let i = 0; i < c.body.numColliders(); i++) c.body.collider(i).setCollisionGroups(k); };
export class Vlacik {
  V: Car[] = []; cest: { h: Human; w: number; m: [number, number, number, number]; t: number }[] = []; /** otočné body vagónov */ private A: [number, number][] = []; private dym = 0; private pis = 0; private on = true;
  constructor(public c: Car, n = 2) {
    const s = Math.sin(c.yaw), k = Math.cos(c.yaw); let d = -HL; for (let i = 0; i < n; i++) { d += HP; const x = c.pos.x - s * d, z = c.pos.z - k * d, w = g.fleet.spawn('vagonik', x, z, c.yaw, { kin: true, dirt: 0.05, col: i % 2 ? 0xc0392b : 0x2c7a4b }); w.owner = 'zamok'; w.tag = 'noenter'; g.traffic.vip.add(w); this.V.push(w); this.A.push([x - s * OS, z - k * OS]); d -= HZ; }
    /* mašinka do vlastných vagónov nenaráža, ostatné autá áno */ skup(c, ig(GR.VEH, GR.ST | GR.LOW | GR.VEH | GR.PED | GR.PL)); for (const w of this.V) skup(w, ig(GR.PROP, GR.VEH | GR.PED | GR.PL)); g.phys.pre.push(this.krok);
  }
  /** pred každým krokom fyziky: kam sa pohol záves, tam ide aj vagón */
  private krok = (dt: number) => {
    const c = this.c; if (!g.fleet.cars.has(c) || c.iced) return; const b = c.body.translation(), lv = c.body.linvel(), r = c.body.rotation(); q.set(r.x, r.y, r.z, r.w); v3.set(0, 0, 1).applyQuaternion(q); let fx = v3.x, fz = v3.z, l = hypot2(fx, fz) || 1; fx /= l; fz /= l; let yp = Math.atan2(fx, fz), hx = b.x + lv.x * dt + fx * HL, hz = b.z + lv.z * dt + fz * HL; const v = lv.x * fx + lv.z * fz;
    this.V.forEach((w, i) => { const a = this.A[i]; let dx = hx - a[0], dz = hz - a[1]; const d = hypot2(dx, dz); if (d > 9 || d < 0.01) { dx = Math.sin(yp); dz = Math.cos(yp); } let y = Math.atan2(dx, dz); const o = clamp(wrapPi(y - yp), -1.2, 1.2); y = yp + o; const sx = Math.sin(y), sz = Math.cos(y); a[0] = hx - sx * L; a[1] = hz - sz * L; const x = a[0] + sx * OS, z = a[1] + sz * OS, f = town.ground(x + sx * 0.85, z + sz * 0.85, w.pos.y + 0.5), e = town.ground(x - sx * 0.85, z - sz * 0.85, w.pos.y + 0.5); if (d > 9) w.teleport(x, z, y, (f + e) / 2); else w.moveKin(x, (f + e) / 2, z, y, v, f === e ? 0 : -Math.atan2(f - e, 1.7)); hx = x + sx * HZ; hz = z + sz * HZ; yp = y; });
  };
  /** posadí cestujúceho: i = 0–5 prvý vagón, 6–11 druhý */
  posad(h: Human, i: number) { const w = Math.floor(i / 6) % this.V.length, r = Math.floor((i % 6) / 2), m: [number, number, number, number] = [(i % 2 ? -1 : 1) * LAV.x, LAV.y, LAV.z[r] - 0.02, 0]; h.car = this.V[w]; h.mount = m; h.ai ??= {}; h.ai.kind = 'free'; h.v = 0; h.set('sit'); this.cest.push({ h, w, m, t: 0 }); return h; }
  /** kde je hlava cestujúceho */
  hlava(i: number, o = new THREE.Vector3()) { const k = this.cest[i], c = k.h.car!; return c.world(k.m[0], k.m[1] + 0.85, k.m[2], o); }
  /** postaví sa a hodí */
  hod(i: number) { const k = this.cest[i]; k.t = 0.75; k.m[1] = 0.56; k.h.set('throw'); }
  vystup(i: number, x: number, z: number, yaw: number) { const k = this.cest[i], h = k.h; h.car = null; h.mount = null; h.x = x; h.z = z; h.y = town.height(x, z); h.yaw = yaw; h.ai.kind = 'npc'; h.ai.mode = 'idle'; h.ai.home = [x, z, yaw]; h.set('idle'); }
  /** každú snímku: ľudia, dym a píšťala */
  tik(dt: number) {
    const c = this.c; for (const k of this.cest) { if (!k.h.car) continue; const p = k.h.car.pos; k.h.x = p.x; k.h.z = p.z; k.h.y = p.y; if (k.t > 0 && (k.t -= dt) <= 0) { k.m[1] = LAV.y; k.h.set('sit'); } }
    if (!g.fleet.cars.has(c) || hypot2(c.pos.x - g.player.pos.x, c.pos.z - g.player.pos.z) > 160) return; const K = c.world(0, 2.5, c.s.wb / 2 + c.s.fo - 0.52, v3); if (c.driver && (this.dym -= dt * (1 + Math.abs(c.speed) * 0.35)) < 0) { this.dym = 0.42; g.fx.add(0, K.x, K.y, K.z, c.vel.x * 0.35, 1.5, c.vel.z * 0.35, 1.5, 0.22, 0.95, 0xf4f4f2, 0.5, -0.4, 1.2); }
    this.pis -= dt; if (c.horn > 0 && this.pis < 0) { this.pis = 0.85; g.snd.play('pistalka', c.pos.x, c.pos.z, 0.9); for (let i = 0; i < 5; i++) g.fx.add(0, K.x, K.y - 0.5, K.z - 0.4, (Math.random() - 0.5) * 2, 2.4, (Math.random() - 0.5) * 2, 0.9, 0.12, 0.7, 0xffffff, 0.7, -0.4, 1.4); }
  }
  /** najbližší vagón k bodu */
  dist(x: number, z: number) { return Math.min(hypot2(this.c.pos.x - x, this.c.pos.z - z), ...this.V.map((w) => hypot2(w.pos.x - x, w.pos.z - z))); }
  off() { if (!this.on) return; this.on = false; const i = g.phys.pre.indexOf(this.krok); if (i >= 0) g.phys.pre.splice(i, 1); for (const k of this.cest) if (k.h.car && this.V.includes(k.h.car)) { k.h.car = null; k.h.mount = null; } for (const w of this.V) { g.traffic.vip.delete(w); if (g.fleet.cars.has(w)) w.dispose(); } this.V = []; if (g.fleet.cars.has(this.c)) skup(this.c, GR_CAR); }
}
