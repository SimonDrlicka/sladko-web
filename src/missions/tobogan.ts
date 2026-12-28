import * as THREE from 'three';
import { g } from '../game/ctx';
import type { Human } from '../actors/human';
import type { Run } from './core';
import { TOB, type Tobogan } from '../world/senecaqua';
import { C, H, X, diel } from './galset';
import { clamp, damp, lerp, wrapPi } from '../core/util';

/** Jazda toboganom: dráha ako krivka, jazdec v koryte, kamera za ním, lietajúce papiere. */
type P3 = [number, number, number];
export const dra = (id: string) => new Drah(TOB.find((t) => t.id === id)!);
export interface Bod { x: number; y: number; z: number; /** smer dráhy */ tx: number; ty: number; tz: number; /** doprava */ rx: number; rz: number; /** spád 0–1 */ sl: number; /** zatáčka: + doľava */ kr: number }
export class Drah {
  private C = [0]; private K: number[] = []; len = 0; /** po hranu koryta */ hr: number; odp: number;
  constructor(public T: Tobogan) {
    const p = T.p, n = p.length; for (let i = 1; i < n; i++) this.C.push(this.C[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2])); this.len = this.C[n - 1]; this.hr = T.id === 'spir' ? 1.6 : T.id.startsWith('kam') ? 1.2 : 1.1; this.odp = T.id === 'spir' ? 0.0165 : 0.018;
    for (let i = 0; i < n; i++) { if (!i || i === n - 1) { this.K.push(0); continue; } const a = p[i - 1], b = p[i], c = p[i + 1]; this.K.push(wrapPi(Math.atan2(c[0] - b[0], c[2] - b[2]) - Math.atan2(b[0] - a[0], b[2] - a[2])) / ((this.C[i + 1] - this.C[i - 1]) / 2 || 1)); }
  }
  bod(s: number): P3 { const C = this.C, p = this.T.p, n = p.length; if (s <= 0) { const f = s / (C[1] || 1); return [0, 1, 2].map((q) => p[0][q] + (p[1][q] - p[0][q]) * f * (q === 1 ? 0 : 1)) as P3; } if (s >= this.len) { const f = (s - this.len) / (C[n - 1] - C[n - 2] || 1); return [0, 1, 2].map((q) => p[n - 1][q] + (p[n - 1][q] - p[n - 2][q]) * f * (q === 1 ? 0 : 1)) as P3; } let a = 0, b = n - 1; while (b - a > 1) { const c = (a + b) >> 1; if (C[c] <= s) a = c; else b = c; } const f = (s - C[a]) / (C[b] - C[a] || 1); return [lerp(p[a][0], p[b][0], f), lerp(p[a][1], p[b][1], f), lerp(p[a][2], p[b][2], f)]; }
  private kriv(s: number) { let a = 0; while (a < this.C.length - 2 && this.C[a + 1] < s) a++; return lerp(this.K[a], this.K[a + 1], clamp((s - this.C[a]) / (this.C[a + 1] - this.C[a] || 1))); }
  at(s: number): Bod { const q = this.bod(s), a = this.bod(s - 0.45), b = this.bod(s + 0.45), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, h = Math.hypot(dx, dz) || 1; return { x: q[0], y: q[1], z: q[2], tx: dx / l, ty: dy / l, tz: dz / l, rx: -dz / h, rz: dx / h, sl: -dy / l, kr: (this.kriv(s - 0.5) + this.kriv(s + 0.5)) / 2 }; }
  /** miesto v koryte: s po dráhe, u uhol do strany, R vzdialenosť od osi */ v(s: number, u: number, R = this.T.r - 0.1): P3 { const b = this.at(s); return [b.x + b.rx * Math.sin(u) * R, b.y + this.T.r - Math.cos(u) * R, b.z + b.rz * Math.sin(u) * R]; }
  /** kam ho samo vynesie pri rýchlosti v */ prir(s: number, v: number) { return clamp(Math.atan((v * v * this.at(s).kr) / 9.8), -1.2, 1.2); }
}
/** človek, ktorý sa vezie; hráč aj ostatní */
export class Jazdec {
  v = 1.3; u = 0; w = 0; t = 0; private spl = 0; konc = false; /** skok nad korytom */ hop = 0;
  constructor(public D: Drah, public h: Human, public s = 0.5) { h.set('slide'); this.poloz(); }
  tik(dt: number, riad = 0, tah = 0) {
    const D = this.D, b = D.at(this.s); this.t += dt; this.v = clamp(this.v + (9.8 * b.sl * 0.95 - D.odp * this.v * this.v - 0.12 + tah) * dt, 0.9, 17); this.w += ((-9.8 * Math.sin(this.u) + this.v * this.v * b.kr * Math.cos(this.u)) * 1.15 + riad * 10.5 - this.w * 3.1) * dt; this.u += this.w * dt; if (Math.abs(this.u) > D.hr) { this.u = Math.sign(this.u) * D.hr; this.w *= -0.2; }
    this.s += this.v * dt; if (this.s >= D.len - 0.05) this.konc = true; this.poloz(); if ((this.spl -= dt * this.v) < 0) { this.spl = 0.8; const q = D.v(this.s - 0.5, this.u, D.T.r - 0.05); g.fx.splash(q[0], q[1] + 0.05, q[2], this.v > 7 ? 4 : 2, 0.5 + this.v * 0.09); }
  }
  poloz() { const h = this.h, D = this.D, b = D.at(this.s), q = D.v(this.s, this.u); Object.assign(h, { x: q[0], y: q[1] + this.hop, z: q[2], v: 0, yaw: Math.atan2(b.tx, b.tz) }); h.sklon = Math.asin(clamp(-b.ty, -1, 1)); h.nak = -this.u * 0.75; if (h.mode !== 'slide') h.set('slide'); }
  dole() { this.h.sklon = 0; this.h.nak = 0; }
}
/** Dano sa vezie: pohyb, kamera a pristátie v bazéne */
export class Jazda extends Jazdec {
  private c = new THREE.Vector3(); private l = new THREE.Vector3(); private z = false; tah = 0; stop = false; private zvuk = 0;
  constructor(D: Drah, private f?: (dt: number) => void) { super(D, g.player.h, 0.6); const p = g.player; p.st = 'seat'; p.lock = true; p.walkTo = null; p.cine = (dt) => this.kam(dt); g.input.end(); }
  krok(dt: number) { if (this.stop) return; const I = g.input; this.tah = Math.max(0, this.tah - dt * 3); this.tik(dt, clamp(I.moveX(), -1, 1), (I.moveY() > 0.3 ? 0.55 : I.moveY() < -0.3 ? -1.4 : 0) + this.tah); g.player.pos.set(this.h.x, this.h.y, this.h.z); if ((this.zvuk -= dt) < 0) { this.zvuk = 0.55; g.snd.play('voda', this.h.x, this.h.z, 0.25 + this.v * 0.03); } this.f?.(dt); }
  private kam(dt: number) { const D = this.D, c = g.cam, b = D.at(this.s), a = D.bod(this.s - 2.7), f = D.bod(this.s + 3.2), V = new THREE.Vector3(a[0], a[1] + 1.5 + D.T.r * 0.4, a[2]), L = new THREE.Vector3(f[0], f[1] + 0.75, f[2]); if (!this.z) { this.z = true; this.c.copy(V); this.l.copy(L); } const k = 1 - Math.exp(-dt * 13); this.c.lerp(V, k); this.l.lerp(L, k); c.position.copy(this.c); const r = this.u * 0.22; c.up.set(b.rx * Math.sin(-r), Math.cos(r), b.rz * Math.sin(-r)); c.fov = damp(c.fov, 66 + this.v * 1.7, 5, dt); c.lookAt(this.l); c.updateProjectionMatrix(); c.updateMatrixWorld(); g.gfx.fx.blur = 0; }
  /** pustí riadenie; ďalej letí do bazéna */ koniec() { this.stop = true; this.dole(); }
}
/** vyletí z konca toboganu oblúkom a žblnkne do bazéna */
export class Dopad {
  t = 0; hotovo = false; private a: P3; constructor(public h: Human, public x: number, public z: number, private T = 0.62, private yaw = h.yaw, private hore = 0.55) { this.a = [h.x, h.y, h.z]; h.set('slide'); h.nak = 0; }
  tik(dt: number) { if (this.hotovo) return; this.t = Math.min(1, this.t + dt / this.T); const k = this.t, h = this.h, a = this.a; Object.assign(h, { x: lerp(a[0], this.x, k), z: lerp(a[2], this.z, k), y: lerp(a[1], 0.05, k) + Math.sin(k * Math.PI) * this.hore, yaw: this.yaw, v: 0 }); h.sklon = lerp(-0.5, 0.3, k); if (k >= 1) { this.hotovo = true; h.sklon = 0; zblnk(this.x, this.z); } }
}
export const zblnk = (x: number, z: number, n = 1) => { g.fx.splash(x, 0.35, z, Math.round(46 * n), 3.6); for (let i = 0; i < 14 * n; i++) { const a = Math.random() * 6.283, v = 1.5 + Math.random() * 2; g.fx.add(14, x, 0.4, z, Math.cos(a) * v, 1.6 + Math.random() * 2.6, Math.sin(a) * v, 0.8, 0.5, 1.1, 0xe8f6fb, 0.6, 7, 1); } g.snd.play('splash', x, z, 1.3); };
/** hráč doletí do bazéna, kamera ho čaká pri vode; potom je opäť na nohách */
export async function doBazena(m: Run, x: number, z: number, K: P3, o: { yaw?: number; s?: number } = {}) { const p = g.player, D = new Dopad(p.h, x, z), c = g.cam; p.st = 'seat'; p.lock = true; g.slow = 1; p.cine = () => { c.up.set(0, 1, 0); c.position.set(...K); c.fov = 46; c.lookAt(p.h.x, p.h.y + 0.6, p.h.z); c.updateProjectionMatrix(); c.updateMatrixWorld(); g.gfx.fx.blur = 0; }; let on = true; m.on('tick', (dt: number) => { if (!on) return; D.tik(dt); p.pos.set(p.h.x, p.h.y, p.h.z); if (D.hotovo && p.h.mode !== 'sed') p.h.set('sed'); }); await m.until(() => D.hotovo); await m.wait(o.s ?? 0.9); on = false; naNohy(x, z, o.yaw ?? p.h.yaw); }
export function naNohy(x: number, z: number, yaw: number, y?: number) { const p = g.player; p.cine = null; g.cam.up.set(0, 1, 0); p.st = 'foot'; p.lock = false; p.h.sklon = p.h.nak = 0; p.warp(x, z, yaw, y); p.h.set('idle'); }

/** Široká dráha: šesť pruhov vedľa seba, jazdí sa na penovej podložke. */
export class Pruhy {
  D = [1, 2, 3, 4, 5, 6].map((i) => dra('m' + i)); len = this.D[0].len;
  /** l = pruh 0–5, aj medzi dvoma */ at(s: number, l: number): Bod { l = clamp(l, 0, 5); const i = Math.min(4, Math.floor(l)), f = l - i, a = this.D[i].at(s), b = this.D[i + 1].bod(s); return { ...a, x: lerp(a.x, b[0], f), y: lerp(a.y, b[1], f), z: lerp(a.z, b[2], f) }; }
  miesto = (s: number, l: number): P3 => { const b = this.at(s, l); return [b.x, b.y + 0.66, b.z]; };
  pri = (q: Listok, j: { s: number; l: number }) => Math.abs(q.s - j.s) < 0.9 && Math.abs(q.u - j.l) < 0.52;
}
export const podlozka = (c = 0x3f86c4) => diel([[X(0.62, 0.05, 1.15), c, 0, 0.03, 0], [X(0.5, 0.012, 0.9), 0xffffff, 0, 0.058, 0]], 0.7);
export class NaPodlozke {
  v = 1.4; s = 0.5; t = 0; konc = false; cil: number; o: THREE.Object3D; private spl = 0;
  constructor(public D: Pruhy, public h: Human, public l: number, c?: number) { this.cil = l; this.o = podlozka(c); g.gfx.scene.add(this.o); h.set('slide'); this.poloz(); }
  tik(dt: number, tah = 0, odp = 0.074) { const b = this.D.at(this.s, this.l); this.t += dt; this.v = clamp(this.v + (9.3 * b.sl - odp * this.v * this.v - 0.1 + tah) * dt, 0.8, 11); const d = this.cil - this.l; this.l += clamp(d, -dt * 4.6, dt * 4.6); this.s += this.v * dt; if (this.s >= this.D.len - 0.05) this.konc = true; this.poloz(d); if ((this.spl -= this.v * dt) < 0) { this.spl = 0.9; g.fx.splash(this.h.x - b.tx * 0.6, this.h.y + 0.1, this.h.z - b.tz * 0.6, 3, 1); } }
  poloz(d = 0) { const b = this.D.at(this.s, this.l), h = this.h, f = this.l - Math.floor(this.l), y = Math.sin(f * Math.PI) * 0.16, yaw = Math.atan2(b.tx, b.tz), pit = Math.asin(clamp(-b.ty, -1, 1)); Object.assign(h, { x: b.x, y: b.y + 0.09 + y, z: b.z, yaw, v: 0 }); h.sklon = pit; h.nak = clamp(d, -1, 1) * 0.3; if (h.mode !== 'slide') h.set('slide'); this.o.position.set(b.x, b.y + 0.02 + y, b.z); this.o.rotation.set(pit, yaw, h.nak * 0.6, 'YXZ'); }
  dole() { this.h.sklon = this.h.nak = 0; } off() { this.o.removeFromParent(); }
}
/** Dano na podložke: A/D prehodí o pruh */
export class JazdaP extends NaPodlozke {
  stop = false; private hot = true; private rep = 0; private zv = 0; private c = new THREE.Vector3(); private lk = new THREE.Vector3(); private z = false;
  constructor(D: Pruhy, l: number, private f?: (dt: number) => void) { super(D, g.player.h, l, 0xf0c419); const p = g.player; p.st = 'seat'; p.lock = true; p.walkTo = null; p.cine = (dt) => this.kam(dt); g.input.end(); }
  krok(dt: number) { if (this.stop) return; const x = g.input.moveX(), y = g.input.moveY(); this.rep -= dt; if (Math.abs(x) < 0.35) this.hot = true; else if (this.hot || this.rep < 0) { this.hot = false; this.rep = 0.3; const n = clamp(Math.round(this.cil) - Math.sign(x), 0, 5); if (n !== this.cil) { this.cil = n; g.snd.play('swing', this.h.x, this.h.z, 0.35); } } this.tik(dt, y > 0.3 ? 0.5 : y < -0.3 ? -1.6 : 0); g.player.pos.set(this.h.x, this.h.y, this.h.z); if ((this.zv -= dt) < 0) { this.zv = 0.5; g.snd.play('voda', this.h.x, this.h.z, 0.4); } this.f?.(dt); }
  private kam(dt: number) { const c = g.cam, a = this.D.at(this.s, 2.5 + (this.l - 2.5) * 0.86), V = new THREE.Vector3(a.x - a.tx * 4.3, a.y - a.ty * 4.3 + 2.3, a.z - a.tz * 4.3), q = this.D.at(this.s + 5.5, 2.5 + (this.l - 2.5) * 0.8), L = new THREE.Vector3(q.x, q.y + 0.5, q.z); if (!this.z) { this.z = true; this.c.copy(V); this.lk.copy(L); } const k = 1 - Math.exp(-dt * 11); this.c.lerp(V, k); this.lk.lerp(L, k); c.position.copy(this.c); c.up.set(0, 1, 0); c.fov = damp(c.fov, 60 + this.v * 1.6, 5, dt); c.lookAt(this.lk); c.updateProjectionMatrix(); c.updateMatrixWorld(); g.gfx.fx.blur = 0; }
  koniec() { this.stop = true; this.dole(); }
}

/** nevydaný bloček: visí nad dráhou v žltom krúžku */
let blT: THREE.CanvasTexture | null = null; const blM: THREE.Material[] = []; let blG: THREE.BufferGeometry | null = null, krG: THREE.BufferGeometry | null = null;
export const kruzok = () => (blocokL().children[1] as THREE.Mesh);
export function blocokL() {
  if (!blT) { const c = document.createElement('canvas'); c.width = 128; c.height = 272; const k = c.getContext('2d')!; k.fillStyle = '#17181b'; k.fillRect(0, 0, 128, 272); k.fillStyle = '#fffef8'; k.fillRect(5, 5, 118, 262); k.fillStyle = '#17181b'; k.textAlign = 'center'; const t = (q: string, y: number, v: number, b = 800) => { k.font = `${b} ${v}px "Arial Narrow",Arial,sans-serif`; k.fillText(q, 64, y, 116); }; t('BIELA PENA', 30, 21, 900); t('- - - - - - - - - -', 50, 14); t('1× LANGOŠ', 80, 20); t('19,00 €', 118, 34, 900); t('- - - - - - - - - -', 142, 14); k.fillStyle = '#c62b2b'; t('NEVYDANÝ', 178, 25, 900); k.fillStyle = '#17181b'; for (let i = 0; i < 30; i++) k.fillRect(14 + i * 3.4, 200, i % 3 ? 1.4 : 2.4, 34); t('ĎAKUJEME', 256, 15); blT = new THREE.CanvasTexture(c); blT.colorSpace = THREE.SRGBColorSpace; blT.anisotropy = 4; blM.push(new THREE.MeshBasicMaterial({ map: blT, side: THREE.DoubleSide, color: new THREE.Color(1.12, 1.12, 1.06) }), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.3, 0.02) })); blG = new THREE.PlaneGeometry(0.42, 0.9, 1, 8); const p = blG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.45; p.setZ(i, 0.1 * y * y * Math.sign(y)); } krG = new THREE.TorusGeometry(0.6, 0.036, 6, 30); }
  const o = new THREE.Group(), a = new THREE.Mesh(blG!, blM[0]), b = new THREE.Mesh(krG!, blM[1]); a.layers.set(0); b.layers.set(0); o.add(a, b); return o;
}
export interface Listok { s: number; u: number; o: THREE.Group; st: 0 | 1 | 2 | 3; t: number; a: P3 }
/** bločky vyletujú z kačky toho, kto ide prvý; chytá ich ten, kto ide za ním */
export class Listy {
  L: Listok[]; ma = 0;
  constructor(private miesto: (s: number, u: number) => P3, private pri: (q: Listok, j: any) => boolean, M: [number, number][]) { this.L = M.map(([s, u]) => { const o = blocokL(); o.visible = false; g.gfx.scene.add(o); return { s, u, o, st: 0, t: 0, a: [0, 0, 0] }; }); }
  tik(dt: number, zs: number, z: Human, ja: { s: number; h: Human }, chyt: (n: number) => void) {
    for (const q of this.L) {
      if (q.st === 3) continue; if (q.st === 0) { if (zs > q.s - 1.2) { q.st = 1; q.o.visible = true; q.a = [z.x, z.y + 0.8, z.z]; } continue; } q.t += dt; const o = q.o;
      if (q.st === 1) { const c = this.miesto(q.s, q.u), k = clamp(q.t / 0.5); o.position.set(lerp(q.a[0], c[0], k), lerp(q.a[1], c[1], k) + Math.sin(k * 3.14) * 0.7 + Math.sin(q.t * 3) * 0.04, lerp(q.a[2], c[2], k)); o.rotation.set(0, Math.atan2(ja.h.x - o.position.x, ja.h.z - o.position.z), 0); o.children[0].rotation.set(Math.sin(q.t * 2.6) * 0.15, Math.sin(q.t * 2) * 0.35, Math.sin(q.t * 3.1) * 0.18); o.children[1].scale.setScalar(1 + Math.sin(q.t * 6) * 0.05); if (k > 0.5 && this.pri(q, ja)) { q.st = 2; q.t = 0; this.ma++; g.snd.ui('tick'); g.snd.play('cash', c[0], c[2], 0.45); for (let i = 0; i < 9; i++) g.fx.add(9, ...c, (Math.random() - 0.5) * 3, 0.8 + Math.random() * 1.6, (Math.random() - 0.5) * 3, 0.55, 0.14, 0.02, 0xffe27a, 1, 2, 0.5); chyt(this.ma); } else if (q.s - ja.s < -3) { q.st = 3; o.visible = false; } }
      else { const h = ja.h; o.children[1].visible = false; o.position.lerp(new THREE.Vector3(h.x, h.y + 0.75, h.z), Math.min(1, dt * 15)); o.scale.setScalar(Math.max(0.01, 1 - q.t / 0.28)); if (q.t > 0.28) { q.st = 3; o.visible = false; } }
    }
  }
  off() { for (const q of this.L) q.o.removeFromParent(); this.L = []; }
}
/** bločky v koryte: striedavo z jednej a druhej strany prirodzenej stopy */
export const vKoryte = (D: Drah, M: [number, number][]) => new Listy((s, u) => D.v(s, u, D.T.r - 0.5), (q, j) => Math.abs(q.s - j.s) < 0.8 && Math.abs(q.u - j.u) < 0.54, M);
export const vPruhoch = (D: Pruhy, M: [number, number][]) => new Listy(D.miesto, D.pri, M);

/** nafukovacia kačka okolo pása: vodotesný archív */
export function kacka() { const Y = 0xf7c81c, P: any[] = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; P.push([new THREE.SphereGeometry(0.135, 9, 7), Y, Math.sin(a) * 0.31, 0, Math.cos(a) * 0.31]); } P.push([C(0.07, 0.1, 0.2, 12), Y, 0, 0.17, 0.4, -0.2], [new THREE.SphereGeometry(0.125, 14, 11), Y, 0, 0.33, 0.42], [C(0.03, 0.055, 0.13, 10), 0xf0782a, 0, 0.31, 0.57, H], [new THREE.SphereGeometry(0.022, 8, 6), 0x17181b, 0.062, 0.37, 0.52], [new THREE.SphereGeometry(0.022, 8, 6), 0x17181b, -0.062, 0.37, 0.52], [C(0.02, 0.07, 0.12, 8), Y, 0, 0.1, -0.44, -0.9]); return diel(P, 0.32); }
const naPasM = new THREE.Matrix4(), naPasT = new THREE.Matrix4();
export function naPas(o: THREE.Object3D, h: Human) { h.hrud ??= new THREE.Matrix4(); o.matrixAutoUpdate = false; o.visible = h.visible && !!h.hrud.elements[13]; const s = h.mode === 'slide' || h.mode === 'sed'; naPasM.copy(h.hrud).multiply(naPasT.makeScale(h.h, h.h, h.h)).multiply(naPasT.makeTranslation(0, s ? -0.2 : -0.27, 0.02)); o.matrix.copy(naPasM); o.matrixWorldNeedsUpdate = true; }

/** kravata na holú hruď: visí z krku a drží sa hrudníka aj v ľahu */
export function kravata(m: Run, h: Human, c = 0x8a1f2a) { /* pás ide po profile hrude a bruška, body [výška, dopredu] sú zmerané v súradniciach kosti hrudníka */ const B = [[0.222, 0.066], [0.155, 0.106], [0.073, 0.134], [0.03, 0.15], [-0.041, 0.204], [-0.1, 0.234]], W = [0.044, 0.053, 0.062, 0.07, 0.078]; const pas = W.map((w, i): any => { const [y0, z0] = B[i], [y1, z1] = B[i + 1]; return [X(w, Math.hypot(y0 - y1, z0 - z1) + 0.012, 0.012), c, 0, (y0 + y1) / 2, (z0 + z1) / 2 + 0.005, Math.atan2(z0 - z1, y0 - y1)]; }); const o = diel([[X(0.06, 0.052, 0.036), c, 0, 0.236, 0.062, -0.2], ...pas, [X(0.056, 0.056, 0.0115), c, 0, -0.1, 0.239, -0.47, 0, 0.785], ...[-1, 1].map((e): any => [X(0.1, 0.022, 0.014), c, 0.036 * e, 0.25, 0.036, 0, 0.9 * e, 0])], 0.55); const T = new THREE.Matrix4(); o.matrixAutoUpdate = false; h.hrud ??= new THREE.Matrix4(); g.gfx.scene.add(o); m.on('tick', () => { o.visible = h.visible && !!h.hrud!.elements[13]; o.matrix.copy(h.hrud!).multiply(T.makeScale(h.h, h.h, h.h)); o.matrixWorldNeedsUpdate = true; }); m.clean(() => { o.removeFromParent(); h.hrud = null; }); return o; }

/** kráča po lomenej čiare v priestore, aj hore schodmi */
export class Chodec {
  i = 0; ciel = false; kde = 0; private C: number[] = [0]; len = 0;
  constructor(public h: Human, public B: P3[], public v = 3.2) { for (let i = 1; i < B.length; i++) this.C.push(this.C[i - 1] + Math.hypot(B[i][0] - B[i - 1][0], B[i][2] - B[i - 1][2])); this.len = this.C[B.length - 1]; }
  /** postaví ho na začiatok úseku d metrov od začiatku */ na(d: number) { this.kde = clamp(d, 0, this.len); this.poloz(1); }
  private bod(d: number): P3 { const C = this.C, B = this.B; let i = 0; while (i < B.length - 2 && C[i + 1] < d) i++; const f = clamp((d - C[i]) / (C[i + 1] - C[i] || 1)); return [lerp(B[i][0], B[i + 1][0], f), lerp(B[i][1], B[i + 1][1], f), lerp(B[i][2], B[i + 1][2], f)]; }
  private poloz(k: number) { const q = this.bod(this.kde), n = this.bod(Math.min(this.len, this.kde + 0.5)), h = this.h; h.x = q[0]; h.z = q[2]; h.y = q[1]; if (this.kde < this.len - 0.1) { const y = Math.atan2(n[0] - q[0], n[2] - q[2]); h.yaw += wrapPi(y - h.yaw) * k; } }
  tik(dt: number, v = this.v) { if (this.ciel) { this.h.v = 0; return; } const h = this.h, q0 = this.bod(this.kde), q1 = this.bod(this.kde + 0.4); if (Math.abs(q1[1] - q0[1]) > 0.05) v *= 0.76; /* hore schodmi sa ide pomalšie */ if (h.mode !== 'idle') h.set('idle'); h.v = v; this.kde = Math.min(this.len, this.kde + v * dt); this.poloz(Math.min(1, dt * 9)); if (this.kde >= this.len) { this.ciel = true; h.v = 0; } }
  /** najbližšie miesto na čiare k bodu */ pri(x: number, y: number, z: number) { let b = 0, bd = 1e9; for (let d = 0; d <= this.len; d += 0.5) { const q = this.bod(d), e = Math.hypot(q[0] - x, (q[1] - y) * 1.5, q[2] - z); if (e < bd) { bd = e; b = d; } } return b; }
}
