import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human } from '../actors/human';
import { Driver, Tape } from '../veh/traffic';
import type { Car } from '../veh/vehicle';
import { Zrkadlo } from '../gfx/zrkadlo';
import type { Run } from './core';
import { chauffeur } from './ai';
import { Svetlo, mat } from './galset';
import { VDodavke, placka } from './kysnute';
import type { Vlacik } from './vlacik';
import { clamp, hypot2, lerp } from '../core/util';

/** Diaľnica: dodávka uniká, zo strechy lietajú mokré plachty a z vláčika horúce lángoše. */
const R = Math.random, V3 = () => new THREE.Vector3();
/** posun pruhov D1 doľava od pravého pruhu (m) */
export const PRUHY = [0, 3.6, 7.3];
/** poloha na trase: s po dĺžke, l doľava od stredu pravého pruhu */
export function poloha(T: Tape, x: number, z: number, s0: number, w = 60) { const n = T.near(x, z, s0, w), q = T.at(n.s); return { s: n.s, l: (x - q.x) * q.tz - (z - q.z) * q.tx, d: n.d }; }
export const naTrase = (T: Tape, s: number, l = 0) => { const q = T.at(s); return { x: q.x + q.tz * l, z: q.z - q.tx * l, yaw: Math.atan2(q.tx, q.tz), tx: q.tx, tz: q.tz }; };
export const rozbeh = (c: Car, v: number) => c.body.setLinvel({ x: Math.sin(c.yaw) * v, y: 0, z: Math.cos(c.yaw) * v }, true);

/** kamióny v pruhoch: idú si svojím a nikomu sa neuhnú */
export class Kamiony {
  K: { c: Car; s: number; pr: number; v: number }[] = []; private on = true;
  constructor(m: Run, private T: Tape, Z: [number, number][], v = 21) { Z.forEach(([s, pr], i) => { const q = naTrase(T, s, PRUHY[pr]), c = g.fleet.spawn('kamion', q.x, q.z, q.yaw, { kin: true, col: [0x2f5d8a, 0xf0f0ee, 0x9c2f28, 0x3f6b4a][i % 4] }); c.owner = 'zamok'; c.tag = 'noenter'; c.lights = true; chauffeur(c, {}, ''); g.traffic.vip.add(c); this.K.push({ c, s, pr, v: v + (i % 3) * 0.7 }); }); g.phys.pre.push(this.krok); m.clean(() => this.off()); }
  private krok = (dt: number) => { for (const k of this.K) { k.s = Math.min(this.T.L - 5, k.s + k.v * dt); const q = naTrase(this.T, k.s, PRUHY[k.pr]), a = naTrase(this.T, k.s + 2.5, 0), b = naTrase(this.T, k.s - 2.5, 0), ya = town.ground(a.x, a.z, k.c.pos.y + 1), yb = town.ground(b.x, b.z, k.c.pos.y + 1); k.c.moveKin(q.x, (ya + yb) / 2, q.z, q.yaw, k.v, -Math.atan2(ya - yb, 5)); } };
  /** je v pruhu pred autom kamión? */ vPruhu(pr: number, s: number, dalej = 48) { return this.K.some((k) => k.pr === pr && k.s > s - 9 && k.s < s + dalej); }
  off() { if (!this.on) return; this.on = false; const i = g.phys.pre.indexOf(this.krok); if (i >= 0) g.phys.pre.splice(i, 1); for (const k of this.K) { g.traffic.vip.delete(k.c); if (g.fleet.cars.has(k.c)) k.c.dispose(); } this.K = []; }
}

/** unikajúca dodávka: drží sa pred hráčom, na diaľnici uhýba z pruhu a s každým lángošom spomalí */
export class Unik {
  d: Driver; /** zásahy */ n = 0; pr = 0; l = 0; slepa = 0; stoj = false; /** od ktorého metra je diaľnica */ private tl = 0; private bola = false; private tp = 3; private t = 0; /** ako dlho je mimo svojho pruhu a ako dlho stojí */ private mimo = 0; private sedi = 0; cesto: VDodavke; private S: THREE.Object3D[] = [];
  constructor(m: Run, public c: Car, private T: Tape, s: number, public D1: number, public ko: Human | null) { this.d = new Driver(c); this.d.tape = T; this.d.s = s; this.d.latA = 4.4; g.traffic.vip.add(c); m.clean(() => g.traffic.vip.delete(c)); this.cesto = new VDodavke(m, c); }
  get s() { return this.d.s; }
  tik(dt: number, h: { s: number; l: number }, K: Kamiony | null) {
    const c = this.c, d = this.d; this.t += dt; c.hp = Math.max(c.hp, 70); if (this.stoj) { c.ctl.thr = 0; c.ctl.brk = 1; return; }
    this.l = poloha(this.T, c.pos.x, c.pos.z, d.s, 50).l; const D = d.s > this.D1 + 25, gap = h.s - d.s; let v = D ? [31, 30, 29, 28, 27, 18][Math.min(5, this.n)] : 27.5, w = 0; if (gap < -42) v -= clamp((-gap - 42) * 0.16, 0, D ? 9 : 11); if (gap > 40) v += clamp((gap - 40) * 0.12, 0, 5);
    if (this.slepa > 0) { this.slepa -= dt; v *= 0.7; w = Math.sin(this.t * 5.2) * 1.15; } this.tp -= dt;
    if (D) { const za = gap > 3 && gap < 46 && Math.abs(h.l - this.l) < 1.8; if (this.bola && this.slepa <= 0) { this.bola = false; this.tp = 0; this.tl = 9; } this.tl = za && this.slepa <= 0 ? this.tl + dt : Math.max(0, this.tl - dt * 0.6); const kam = !!K?.vPruhu(this.pr, d.s, 40 + c.speed * 0.6); if (this.tp < 0 && (kam || this.tl > 2.1 + this.n * 0.12)) { const L = [this.pr - 1, this.pr + 1].filter((q) => q >= 0 && q < 3 && !K?.vPruhu(q, d.s)); if (L.length) { L.sort((a, b) => Math.abs(PRUHY[b] - h.l) - Math.abs(PRUHY[a] - h.l)); this.pr = L[0]; this.tp = kam ? 1.4 : 2.3; this.tl = 0; } } if (kam && this.tp > 0 && this.tp < 1) v = Math.min(v, 22); }
    const ciel = (D ? PRUHY[this.pr] : 0) + w; d.side += clamp(ciel - d.side, -dt * 4, dt * 4); d.max = v; d.follow(dt, 99, 6); this.spat(dt, h);
  }
  /** vytlačená z cesty alebo zaseknutá dodávka sa vráti do pruhu: naháňačka sa nesmie skončiť za zvodidlom */
  private spat(dt: number, h: { s: number; l: number }) {
    const c = this.c, d = this.d, e = d.side - this.l, q = naTrase(this.T, d.s, 0), vs = c.vel.x * q.tx + c.vel.z * q.tz; this.mimo = Math.abs(e) > 1.7 ? this.mimo + dt : 0; this.sedi = Math.abs(vs) < 3 ? this.sedi + dt : 0;
    if (this.sedi > 1.7 || (Math.abs(e) > 5.2 && this.mimo > 0.5)) { let s = d.s; if (Math.abs(h.s - s) < 10 && Math.abs(h.l - d.side) < 2.8) { const D = s > this.D1 + 25, L = [0, 1, 2].filter((k) => D && Math.abs(PRUHY[k] - h.l) > 2.8); if (L.length) { this.pr = L[0]; d.side = PRUHY[this.pr]; this.tp = 2.3; } else s = h.s + 13; } const w = naTrase(this.T, s, d.side); for (let i = 0; i < 16; i++) g.fx.dust(c.pos.x + (R() - 0.5) * 3, c.pos.y + 0.3, c.pos.z + (R() - 0.5) * 3, 1.4); c.teleport(w.x, w.z, w.yaw, town.ground(w.x, w.z, c.pos.y + 2)); rozbeh(c, clamp(vs, 15, 26)); d.s = s; this.l = d.side; this.mimo = this.sedi = 0; return; }
    if (this.mimo > 0.1) { const k = Math.min(1, dt * 3.4), vl = clamp(e * 1.5, -5, 5), vx = q.tx * vs + q.tz * vl, vz = q.tz * vs - q.tx * vl, a = Math.atan2(vx, vz) - c.yaw; c.body.setLinvel({ x: c.vel.x + (vx - c.vel.x) * k, y: c.vel.y, z: c.vel.z + (vz - c.vel.z) * k }, true); if (vs > 4) { const w = c.body.angvel(); c.body.setAngvel({ x: w.x, y: w.y + (clamp(Math.atan2(Math.sin(a), Math.cos(a)) * 3, -2, 2) - w.y) * k, z: w.z }, true); } }
  }
  /** lángoš dopadol na čelné sklo */
  zasah() { const c = this.c, o = placka(0.42 + R() * 0.08), k = 0.3 + ((this.n * 0.37) % 0.5), X = [-0.42, 0.44, 0.02, -0.5, 0.36, 0][this.n % 6]; o.position.set(X, lerp(1.32, 2.14, k) + 0.045, lerp(2.02, 1.3, k) + 0.05); o.rotation.set(0.86, 0, 0); o.rotateY(R() * 6); c.mesh.add(o); this.S.push(o); this.n++; this.slepa = 2.3; this.bola = true; const q = c.world(X, 1.7, 1.9, V3()); g.snd.play('plac', q.x, q.z, 1.2); for (let i = 0; i < 20; i++) g.fx.add(1, q.x, q.y, q.z, c.vel.x + (R() - 0.5) * 6, 1 + R() * 3, c.vel.z + (R() - 0.5) * 6, 0.8, 0.08, 0.04, i % 3 ? 0xf8d04a : 0xfaf4e4, 1, 9, 0.6); }
}

/** mokré plachty zo strechy: letia tam, kde hráč bude, ak nezmení smer */
export class Plachty {
  cd = 3.2; zas = 0; hod = 0; private L: { o: THREE.Mesh; a: THREE.Vector3; b: THREE.Vector3; t: number; T: number }[] = []; private E: HTMLDivElement | null = null; private k = 0;
  constructor(private m: Run, private naZasah: () => void) { m.clean(() => { for (const q of this.L) q.o.removeFromParent(); this.E?.remove(); }); }
  private mesh() { const G = new THREE.PlaneGeometry(2.5, 1.9, 9, 7), n = G.attributes.position.count, c = new Float32Array(n * 3), q = new THREE.Color(); for (let i = 0; i < n; i++) { const y = G.attributes.position.getY(i); q.setHex(Math.abs(y) > 0.68 ? 0xb7a4e0 : 0xf7f5fc); c.set([q.r, q.g, q.b], i * 3); } G.setAttribute('color', new THREE.BufferAttribute(c, 3)); const M = mat(0.8, 0).clone(); M.side = THREE.DoubleSide; const o = new THREE.Mesh(G, M); o.castShadow = true; o.layers.enable(1); o.frustumCulled = false; return o; }
  hodit(od: THREE.Vector3, c: Car) { const D = hypot2(od.x - c.pos.x, od.z - c.pos.z), T = clamp(D / 21, 0.85, 1.5), o = this.mesh(); g.gfx.scene.add(o); this.L.push({ o, a: od.clone(), b: new THREE.Vector3(c.pos.x + c.vel.x * T, c.pos.y + 1.5, c.pos.z + c.vel.z * T), t: 0, T }); this.hod++; g.snd.play('move', od.x, od.z, 0.9); }
  tik(dt: number, c: Car) {
    for (const q of [...this.L]) { q.t += dt; const f = q.t / q.T, o = q.o, p = o.geometry.attributes.position as THREE.BufferAttribute; o.position.lerpVectors(q.a, q.b, f); o.position.y += Math.sin(Math.min(1, f) * Math.PI) * 1.3; o.rotation.set(-0.5 + f * 0.6, c.yaw + Math.sin(q.t * 4) * 0.4, Math.sin(q.t * 6) * 0.3); for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.4 + q.t * 13) * 0.16 + Math.cos(p.getY(i) * 3 + q.t * 10) * 0.12); p.needsUpdate = true; o.geometry.computeVertexNormals(); if (f < 1) continue; this.L.splice(this.L.indexOf(q), 1); o.removeFromParent(); o.geometry.dispose(); if (Math.abs((q.b.x - c.pos.x) * c.fwd.z - (q.b.z - c.pos.z) * c.fwd.x) < 1.55 && hypot2(q.b.x - c.pos.x, q.b.z - c.pos.z) < 6) { this.zas++; this.k = 1.75; g.snd.play('plac', c.pos.x, c.pos.z, 1); this.naZasah(); } }
    if (this.k > 0) { this.k -= dt; if (!this.E) { const e = (this.E = document.createElement('div')); e.style.cssText = 'position:fixed;left:-6%;right:-6%;top:-8%;height:104%;pointer-events:none;z-index:2;border-radius:0 0 46% 54%/0 0 9% 7%;background:repeating-linear-gradient(97deg,rgba(120,100,170,.13) 0 26px,rgba(255,255,255,0) 60px 130px),linear-gradient(178deg,#e9e4f6 0 74%,#b7a4e0 74.2% 84%,#f3f0fb 84.2%);box-shadow:0 18px 40px rgba(20,10,50,.45);transition:opacity .2s'; document.body.appendChild(e); } const f = this.k > 1.5 ? (1.75 - this.k) / 0.25 : 1, von = clamp((0.6 - this.k) / 0.6); this.E.style.transform = `translate(${Math.sin(this.k * 17) * 5}px,${lerp(-96, -14 + Math.sin(this.k * 23) * 1.6, f) - von * von * 96}%) rotate(${Math.sin(this.k * 13) * 0.7 + von * 7}deg)`; if (this.k <= 0) { this.E.remove(); this.E = null; } }
  }
}

/** ako dlho sa smaží ďalší lángoš (s) */
export const SMAZ = 5.5;
/** lángoše z posledného radu vagóna: letia dozadu na čelné sklo dodávky */
export class Langose {
  L: { o: THREE.Object3D; a: THREE.Vector3; t: number; T: number }[] = []; /** koľko chýba do ďalšieho lángoša (s) */ nab = 0; zrk: Zrkadlo; private sv: Svetlo | null = null; private zab = 0; private q = V3(); private w = V3();
  constructor(private m: Run, private Z: Vlacik, private U: Unik, private naZasah: (n: number) => void) {
    this.zrk = new Zrkadlo(g.gfx); this.zrk.poloz = (cam) => { const v = Z.V[Z.V.length - 1]; if (!v || !g.fleet.cars.has(v)) return false; v.world(0, 2.15, -1.8, this.q); cam.position.copy(this.q); v.world(0, 0.9, -17, this.w); cam.up.set(0, 1, 0); cam.lookAt(this.w); };
    m.clean(() => { this.zrk.off(); this.sv?.off(); for (const k of this.L) k.o.removeFromParent(); g.slow = 1; if (this.zab > 0) g.player.cine = null; });
  }
  /** dodávka je za vagónom, v tom istom pruhu a na dohodenie; vráti vzdialenosť, inak −1 */
  mieri() { const v = this.Z.V[this.Z.V.length - 1], c = this.U.c; if (!v || !g.fleet.cars.has(v)) return -1; const s = Math.sin(v.yaw), k = Math.cos(v.yaw), dx = c.pos.x - v.pos.x, dz = c.pos.z - v.pos.z, d = -(dx * s + dz * k) - 1.6 - 2.6, l = dx * k - dz * s; return d > 0.4 && d < 26 && Math.abs(l) < 1.25 + d * 0.035 ? d : -1; }
  hod(i: number) { const h = this.Z.hlava(i); this.Z.hod(i); const o = placka(0.36); g.gfx.scene.add(o); this.L.push({ o, a: h.clone(), t: 0, T: 0.7 }); this.nab = SMAZ; g.snd.play('swing', h.x, h.z, 0.9); }
  tik(dt: number) {
    if (this.nab > 0) this.nab -= dt; const c = this.U.c, p = g.player;
    for (const k of [...this.L]) { k.t += dt; const f = clamp(k.t / k.T); c.world(0, 1.72, 1.75, this.w); /* štart letí s vagónom, inak by placka zaostala */ const v = this.Z.V[this.Z.V.length - 1]; k.a.x += v.vel.x * dt; k.a.z += v.vel.z * dt; k.o.position.lerpVectors(k.a, this.w, f); k.o.position.y += Math.sin(f * Math.PI) * 0.9; k.o.rotation.set(0.25 + f * 0.6, k.t * 17, 0.1); if (k.t > 0.22 && this.zab <= 0 && f < 1 && !p.cine) { this.zab = 1; this.sv ??= new Svetlo(c.pos.x, c.pos.z, 9, 0xffd2a0, 0); g.slow = 0.34; this.zrk.chce = false; p.cine = () => { const cam = g.cam; c.world(2.5, 1.75, 5.6, this.q); cam.position.copy(this.q); c.world(-0.1, 1.55, 1.5, this.w); cam.up.set(0, 1, 0); cam.fov = 44; cam.lookAt(this.w); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); g.gfx.fx.blur = 0; }; } if (f < 1) continue; this.L.splice(this.L.indexOf(k), 1); k.o.removeFromParent(); this.U.zasah(); this.naZasah(this.U.n); }
    if (this.zab > 0 && this.sv) { c.world(1.6, 0, 5.2, this.w); this.sv.set(this.w.x, this.w.z, 8, 0xffd2a0, 1.1); }
    if (this.zab > 0 && !this.L.length && (this.zab -= dt * 3) <= 0) { this.zab = 0; this.sv?.set(0, 0, 0.1, 0, 0); g.slow = 1; p.cine = null; this.zrk.chce = true; }
  }
}
