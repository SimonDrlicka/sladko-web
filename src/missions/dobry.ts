import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { GR, ig } from '../phys/phys';
import { UNDER } from '../core/area';
import { HJ, jazBox, odBrehu } from '../core/jaz';
import { surfAt } from '../world/surf';
import type { Car } from '../veh/vehicle';
import type { Lod } from '../veh/lode';
import { C, H, X, diel } from './galset';
import { sign, text } from './set';
import { TCH } from '../ui/touch';
import type { Run } from './core';
import { clamp, damp, hypot2, lerp, smooth, wrapPi } from '../core/util';

/** Dobrý: žltý kríženec s ohnutým uchom. Model, chôdza, povely a život po Danovom boku. */
type P2 = [number, number];
const S = (r: number, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), K = (r: number, h: number, n = 12) => new THREE.ConeGeometry(r, h, n), R = Math.random, iny = <T>(a: T[]) => a[Math.floor(R() * a.length)];
const ZL = 0xd9a24c, SV = 0xf3dfb4, TM = 0xa56b2e, NO = 0x17120f, P = () => g.player;

/** jeden krok úlohy; pes ich robí po poradí */
export type Krok = { p: P2; v?: number; plaz?: boolean; r?: number } | { skok: P2; h?: number; t?: number; y?: number } | { cuch: number } | { hrab: number } | { stek: number } | { sed: number } | { kam: P2 } | { f: () => void } | { cakaj: () => boolean };
/** miesto, na ktoré platí povel k; f vráti kroky, alebo null, keď pes nechce */
export interface CielPsa { k: number; x: number; z: number; n: string; /** z akej diaľky ho pes počuje */ r?: number; on?: () => boolean; f: (d: Dobry) => Krok[] | null }
export const POVELY = ['HĽADAJ', 'PRINES', 'ŠTEKAJ', 'PODLEZ'];

/* ------------------------------------------------------------------ pózy ------------------------------------------------------------------ */
/** výška tela, sklon tela, sklon hlavy, predné: rameno, lakeť, zadné: stehno, koleno, chvost */
type Poza = [number, number, number, number, number, number, number, number];
const POZY = { stoj: [0.365, 0, 0, 0, 0, -0.32, 0.55, 0], sed: [0.257, -0.62, 0.52, 0.62, 0, -0.93, 2.42, -0.5], lez: [0.15, 0, 0.08, -1.25, 0, -1.2, 2.3, -0.7], spi: [0.145, 0, 0.72, -1.3, 0, -1.2, 2.3, -0.9], plaz: [0.17, 0, -0.12, -0.95, 0.3, -1.0, 1.7, -1.1], hrab: [0.32, 0.34, 0.3, -0.75, 0.3, -0.42, 0.62, 0.35], cuch: [0.335, 0.3, 0.98, -0.12, 0, -0.5, 0.72, 0.1], pokl: [0.29, 0.42, -0.35, -1.0, 0, -0.42, 0.62, 0.5], /** zdvihnutá zadná noha */ noha: [0.36, 0.02, -0.1, 0, 0, -0.32, 0.55, 0.35] } satisfies Record<string, Poza>;
export type Poloha = keyof typeof POZY;

/** znamienko nad hlavou: ! ? … ♥ */
const ZNAK = new Map<string, THREE.Texture>();
export const znak = (s: string) => { let t = ZNAK.get(s); if (!t) { const m = sign(0.5, 0.5, (k, W, Q) => { k.clearRect(0, 0, W, Q); k.fillStyle = s === '♥' ? '#e0435a' : s === '…' ? '#5d6670' : '#f5c518'; k.beginPath(); k.arc(W / 2, Q * 0.44, W * 0.36, 0, 7); k.fill(); k.beginPath(); k.moveTo(W * 0.4, Q * 0.72); k.lineTo(W * 0.5, Q * 0.94); k.lineTo(W * 0.6, Q * 0.72); k.fill(); text(k, s, W / 2, Q * (s === '…' ? 0.36 : 0.46), Q * 0.5, s === '♥' || s === '…' ? '#fff' : '#17191b', { b: 900 }); }, 200); t = (m.material as THREE.MeshStandardMaterial).map!; ZNAK.set(s, t); m.geometry.dispose(); } return t; };

export class Dobry {
  o = new THREE.Group(); private telo = new THREE.Group(); private hl = new THREE.Group(); private cel = new THREE.Group(); private uch = new THREE.Group(); private ch = new THREE.Group(); private no: THREE.Group[] = []; private kol: THREE.Group[] = []; private jaz: THREE.Mesh; private br: THREE.Mesh[] = []; private obo: THREE.Mesh; private zn: THREE.Mesh; private znT = 0;
  x: number; y: number; z: number; yaw: number; v = 0; mod: Poloha = 'stoj'; /** vrtí chvostom, sekundy */ rad = 0; /** 0–1 ako rýchlo vrtí chvostom pri stope */ stopaK = 0; /** urazený: sedí chrbtom a nepočúva */ urazeny = false; /** kam sa pozerá */ pozri: { x: number; y: number; z: number } | null = null;
  /** nic = stojí tam, kde je; za = chodí za Danom */ rob: 'nic' | 'za' = 'nic'; /** počúva píšťalku */ sluzi = false; ciele: CielPsa[] = []; /** keď vráti true, povel sa inak nespracuje */ onPovel: ((k: number, c: CielPsa | null) => boolean) | null = null; /** čo drží v papuli */ nesie: THREE.Object3D | null = null; /** psa vedie priamo hráč; volá sa každú snímku namiesto vlastnej hlavy */ ja: ((dt: number) => void) | null = null; /** o koľko naklonil hlavu nabok aj s tým, čo nesie */ nakl = 0; private dv = 0;
  private poz: Poza = [...POZY.stoj] as Poza; private ph = 0; private t = R() * 9; private kp = 0; private hy = 0; private hp = 0; private kroky: Krok[] = []; private kt = 0; private k0 = false; private stopa: P2[] = []; private pokoj = 0; private vz = 0; /** Dano pláva, pes čaká na brehu */ private breh = false; /** ako dlho je Dano na inom poschodí */ private ine = 0; vo: Car | Lod | null = null; private nt = 0; private sk: { a: [number, number, number]; b: [number, number, number]; h: number; T: number; t: number } | null = null; private dych = 0; private hn = 0; private krk = 0; zivy = true; private pn = 0;
  constructor(x: number, z: number, yaw = 0, y?: number) {
    this.x = x; this.z = z; this.yaw = yaw; this.y = y ?? town.height(x, z);
    this.telo.add(diel([[C(0.128, 0.108, 0.4, 18), ZL, 0, 0, 0, H], [S(0.135).scale(0.92, 1.05, 1), ZL, 0, -0.008, 0.19], [S(0.118).scale(1, 1, 1.05), ZL, 0, 0.006, -0.2], [S(0.1).scale(0.72, 0.55, 2.1), SV, 0, -0.068, 0.02], [S(0.078).scale(0.9, 1.25, 0.6), SV, 0, -0.02, 0.293], [C(0.085, 0.075, 0.44, 14).scale(1, 1, 0.5), TM, 0, 0.077, -0.01, H], [C(0.07, 0.1, 0.23, 14), ZL, 0, 0.115, 0.27, 0.75]], 0.9));
    this.hl.add(diel([[S(0.092).scale(0.98, 0.92, 1.08), ZL, 0, 0.045, 0.03], [C(0.036, 0.056, 0.13, 14), SV, 0, 0.014, 0.135, H + 0.12], [C(0.024, 0.042, 0.12, 12), ZL, 0, 0.04, 0.115, H + 0.28], [S(0.037, 12, 8), SV, 0, 0.008, 0.198], [S(0.0225, 10, 8).scale(1.25, 0.85, 0.9), NO, 0, 0.026, 0.226], ...[-1, 1].flatMap((e) => [[S(0.045, 12, 8), SV, e * 0.034, 0.014, 0.085], [S(0.0158, 10, 8), NO, e * 0.041, 0.066, 0.103], [S(0.0046, 6, 5), 0xffffff, e * 0.036, 0.073, 0.117]]), /* pravé ucho stojí */ [K(0.04, 0.115).scale(1, 1, 0.42), ZL, -0.058, 0.148, 0, -0.12, 0, 0.22], [K(0.026, 0.085).scale(1, 1, 0.3), 0xc98a6a, -0.057, 0.142, 0.013, -0.12, 0, 0.22]], 0.88));
    /* ľavé je ohnuté */ this.uch.add(diel([[C(0.026, 0.042, 0.062, 12).scale(1, 1, 0.42), ZL, 0, 0.02, 0, -0.1, 0, -0.24], [K(0.036, 0.088).scale(1, 1, 0.4), TM, 0.017, 0.034, 0.04, 2.35, 0, -0.2]], 0.9)); this.uch.position.set(0.06, 0.102, 0); this.cel.add(diel([[S(0.03, 12, 8).scale(0.95, 0.5, 1.7), SV, 0, -0.008, 0.052], [X(0.04, 0.004, 0.07), 0x7a3030, 0, 0.004, 0.05]], 0.9)); this.cel.position.set(0, -0.012, 0.09); this.jaz = diel([[X(0.03, 0.006, 0.075), 0xe0707f, 0, 0.006, 0.078, 0.22]], 0.5); this.cel.add(this.jaz);
    for (const e of [-1, 1]) { const q = diel([[X(0.036, 0.01, 0.012), TM, 0, 0, 0]], 0.9); q.position.set(e * 0.042, 0.1, 0.09); this.br.push(q); this.hl.add(q); } this.hl.add(this.uch, this.cel); this.hl.position.set(0, 0.2, 0.345);
    this.obo = diel([[new THREE.TorusGeometry(0.083, 0.013, 8, 22), 0xc8281e, 0, 0, 0, -0.82], [C(0.034, 0.034, 0.006, 22), 0xf0c94a, 0, -0.094, 0.07, H - 0.2]], 0.45, 0.15); { const t = sign(0.066, 0.066, (k, W, Q) => { k.clearRect(0, 0, W, Q); k.fillStyle = '#f0c94a'; k.beginPath(); k.arc(W / 2, Q / 2, W * 0.49, 0, 7); k.fill(); k.strokeStyle = '#a87a18'; k.lineWidth = W * 0.04; k.beginPath(); k.arc(W / 2, Q / 2, W * 0.44, 0, 7); k.stroke(); text(k, 'DOBRÝ', W / 2, Q * 0.52, Q * 0.3, '#4a3208', { b: 900, w: W * 0.78 }); }, 2600); (t.material as THREE.MeshStandardMaterial).transparent = true; t.position.set(0, -0.0955, 0.0745); t.rotation.x = -0.2; this.obo.add(t); } this.obo.position.set(0, 0.137, 0.29); this.obo.visible = false; this.telo.add(this.obo);
    this.ch.add(diel([[C(0.017, 0.026, 0.17, 10), ZL, 0, 0.06, -0.055, -0.72], [C(0.014, 0.018, 0.12, 10), ZL, 0, 0.17, -0.108, -0.1], [C(0.005, 0.015, 0.1, 10), SV, 0, 0.262, -0.09, 0.42], [S(0.02, 8, 6), ZL, 0, 0.12, -0.105], [S(0.016, 8, 6), SV, 0, 0.222, -0.107]], 0.9)); this.ch.position.set(0, 0.05, -0.29); this.telo.add(this.hl, this.ch);
    for (const [a, b, zad] of [[-0.078, 0.19, 0], [0.078, 0.19, 0], [-0.078, -0.2, 1], [0.078, -0.2, 1]]) { const q = new THREE.Group(), k = new THREE.Group(); q.add(zad ? diel([[C(0.066, 0.034, 0.19, 12).scale(0.72, 1, 1.12), ZL, 0, -0.07, 0]], 0.9) : diel([[C(0.043, 0.029, 0.18, 10), ZL, 0, -0.08, 0]], 0.9)); k.add(diel([[C(0.028, 0.021, 0.155, 10), zad ? ZL : SV, 0, -0.072, 0], [S(0.027, 8, 6), ZL, 0, 0, 0], [S(0.033, 10, 7).scale(1, 0.62, 1.38), SV, 0, -0.151, 0.013]], 0.9)); k.position.y = -0.165; q.add(k); q.position.set(a, zad ? -0.03 : -0.035, b); this.no.push(q); this.kol.push(k); this.telo.add(q); }
    this.o.add(this.telo); this.zn = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); this.zn.visible = false; this.zn.renderOrder = 25; this.o.traverse((q) => { q.castShadow = true; q.receiveShadow = true; q.layers.enable(1); }); this.zn.layers.enable(1); g.gfx.scene.add(this.o, this.zn); this.anim(0.0001);
  }
  off() { if (!this.zivy) return; this.zivy = false; this.pusti(); for (const q of [this.o, this.zn]) { q.removeFromParent(); q.traverse((m) => (m as THREE.Mesh).geometry?.dispose()); } if (PES.d === this) PES.d = null; }
  /** obojok s menovkou má až od chvíle, keď vieme, ako sa volá */
  obojok(on: boolean) { this.obo.visible = on; return this; }
  /** kde visí známka na obojku */ get znamka(): [number, number, number] { this.o.updateMatrixWorld(true); const v = this.obo.localToWorld(new THREE.Vector3(0, -0.094, 0.075)); return [v.x, v.y, v.z]; }
  /** ukáže nad hlavou znamienko */
  ukaz(s: '!' | '?' | '…' | '♥', dur = 1.4) { const m = this.zn.material as THREE.MeshBasicMaterial; m.map = znak(s); m.needsUpdate = true; this.znT = dur; }
  poloz(x: number, z: number, yaw = this.yaw, y?: number) { this.x = x; this.z = z; this.yaw = yaw; this.y = y ?? town.height(x, z, P().pos.y + 0.6); this.v = this.vz = 0; this.kroky = []; this.stopa = []; this.sk = null; this.vo = null; this.o.visible = true; this.anim(0.0001); return this; }
  /** nová úloha; predošlá sa zahodí */
  daj(k: Krok[]) { this.kroky = [...k]; this.kt = 0; this.k0 = false; this.sk = null; this.pokoj = 0; return this; }
  get robi() { return this.kroky.length > 0 || !!this.sk; }
  zahod() { this.kroky = []; this.sk = null; this.v = 0; }
  /** vezme vec do papule; pusti ju nechá na zemi alebo zahodí */
  vezmi(o: THREE.Object3D) { this.pusti(); this.nesie = o; o.traverse((q) => { q.castShadow = true; q.layers.enable(1); }); g.gfx.scene.add(o); this.drz(); }
  pusti(nechaj = false): THREE.Object3D | null { const o = this.nesie; this.nesie = null; if (!o) return null; if (nechaj) { o.position.y = this.y + 0.04; o.rotation.set(0, this.yaw + 1.2, 0); } else { o.removeFromParent(); o.traverse((q) => (q as THREE.Mesh).geometry?.dispose()); } return o; }
  private drz() { const o = this.nesie; if (!o) return; this.o.updateMatrixWorld(true); this.hl.localToWorld(o.position.set(0, -0.03, 0.205)); o.rotation.set(0, this.yaw + this.hy, this.nakl, 'YXZ'); }
  /** štekne: hlava trhne a ozve sa */
  stekni(vol = 1) { this.kp = 0.24; g.snd.play('haf', this.x, this.z, vol); }
  /** odstup od bodu */
  d(x: number, z: number) { return hypot2(this.x - x, this.z - z); }

  /* ---------------- pohyb ---------------- */
  hyb(x: number, z: number, v: number, dt: number, plaz = false) { const dx = x - this.x, dz = z - this.z, d = hypot2(dx, dz); this.mod = plaz ? 'plaz' : 'stoj'; if (d < 0.04) { this.v = 0; return d; } const a = wrapPi(Math.atan2(dx, dz) - this.yaw); this.yaw += a * Math.min(1, dt * (plaz ? 5 : 10)); this.vz = damp(this.vz, v * (Math.abs(a) > 1.3 ? 0.35 : 1), 7, dt); const s = Math.min(d, Math.max(0.5, this.vz) * dt); this.x += (dx / d) * s; this.z += (dz / d) * s; this.v = s / Math.max(dt, 1e-4); this.zem(dt); return d - s; }
  /** podlaha pod bodom: vo voľnej hre rozhoduje to, po čom chodí aj Dano (mosty, schody, byty), inak mapa */
  private podlaha(x: number, z: number, y0: number) { const y = town.height(x, z, y0 + 0.7); if (PES.misia) return y; const h = g.phys.cast(x, y0 + 0.75, z, 0, -1, 0, 3.4, ig(0xffff, GR.ST)); return h && h.t > 0.06 && h.ny > 0.5 && h.y > y ? h.y : y; }
  /** suché a voľné miesto pri Danovi: nie za stenou, za zábradlím, v aute ani vo vode */
  private priDanovi(): [number, number, number] | null {
    const p = P(), q = p.pos, S = Math.sin(p.h.yaw), C_ = Math.cos(p.h.yaw), M = ig(0xffff, GR.ST | GR.VEH | GR.LOW); for (const [f, b] of [[-1.4, 0.9], [-1.4, -0.9], [-1.5, 0], [-0.2, 1.15], [-0.2, -1.15], [1.4, 0], [-0.8, 0.3], [-0.8, -0.3]]) { const dx = S * f + C_ * b, dz = C_ * f - S * b, l = hypot2(dx, dz); if (g.phys.cast(q.x, q.y + 0.4, q.z, dx / l, 0, dz / l, l + 0.25, M)) continue; const x = q.x + dx, z = q.z + dz, y = this.podlaha(x, z, q.y); if (Math.abs(y - q.y) < 0.6 && !mokro(x, z, y)) return [x, z, y]; } const y = this.podlaha(q.x - S * 0.45, q.z - C_ * 0.45, q.y); return p.swim || !p.ground || Math.abs(y - q.y) > 0.7 || mokro(q.x, q.z, q.y) ? null : [q.x - S * 0.45, q.z - C_ * 0.45, y];
  }
  /** objaví sa pri Danovi; false, keď pri ňom nie je kam */ sem() { const q = this.priDanovi(); if (!q) return false; this.pusti(); this.poloz(q[0], q[1], P().h.yaw, q[2]); this.breh = false; this.ine = 0; return true; }
  /** stojí na niečom, čo sa hýbe (kompa): výšku určuje misia */ drziY: number | null = null;
  private zem(dt: number) { if (this.drziY !== null) { this.y = this.drziY; return; } const y = this.podlaha(this.x, this.z, this.y); this.y = Math.abs(y - this.y) > 1.4 ? y : damp(this.y, y, 16, dt); }
  private dalsi() { this.kroky.shift(); this.kt = 0; this.k0 = false; }
  private krok(dt: number) {
    const k = this.kroky[0]; this.kt += dt; if ('p' in k) { if (this.hyb(k.p[0], k.p[1], k.v ?? 5.8, dt, k.plaz) < (k.r ?? 0.2)) this.dalsi(); return; }
    this.v = 0; this.vz = 0; if ('skok' in k) { if (!this.k0) { this.k0 = true; const y = k.y ?? town.height(k.skok[0], k.skok[1], this.y + 0.7); this.yaw = Math.atan2(k.skok[0] - this.x, k.skok[1] - this.z); this.sk = { a: [this.x, this.y, this.z], b: [k.skok[0], y, k.skok[1]], h: k.h ?? 0.6, T: k.t ?? 0.45, t: 0 }; } if (this.leti(dt)) this.dalsi(); return; }
    if ('cuch' in k) { this.mod = 'cuch'; if (Math.floor(this.kt * 5) !== Math.floor((this.kt - dt) * 5) && R() < 0.6) g.snd.play('cuch', this.x, this.z, 0.5); if (this.kt >= k.cuch) { this.mod = 'stoj'; this.dalsi(); } }
    else if ('hrab' in k) { this.mod = 'hrab'; if ((this.hn -= dt) < 0) { this.hn = 0.07; const s = Math.sin(this.yaw), c = Math.cos(this.yaw); g.fx.bits(2, this.x + s * 0.3, this.y + 0.05, this.z + c * 0.3, 1, 0x5a4630, 2.6, 0.07, 0.7); if (R() < 0.35) g.snd.play('step', this.x, this.z, 0.4); } if (this.kt >= k.hrab) { this.mod = 'stoj'; this.dalsi(); } }
    else if ('stek' in k) { if (!this.k0) { this.k0 = true; this.pn = 0; } if (this.kt >= this.pn * 0.42) { this.pn++; if (this.pn <= k.stek) this.stekni(); } if (this.kt > k.stek * 0.42 + 0.1) this.dalsi(); }
    else if ('sed' in k) { this.mod = 'sed'; if (this.kt >= k.sed) this.dalsi(); } else if ('kam' in k) { const a = wrapPi(Math.atan2(k.kam[0] - this.x, k.kam[1] - this.z) - this.yaw); this.yaw += a * Math.min(1, dt * 9); if (Math.abs(a) < 0.12 || this.kt > 1) this.dalsi(); }
    else if ('cakaj' in k) { if (k.cakaj()) this.dalsi(); } else { this.dalsi(); k.f(); }
  }
  private leti(dt: number) { const s = this.sk; if (!s) return true; s.t += dt; const k = clamp(s.t / s.T); this.x = lerp(s.a[0], s.b[0], k); this.z = lerp(s.a[2], s.b[2], k); this.y = lerp(s.a[1], s.b[1], k) + Math.sin(k * Math.PI) * s.h; this.v = 5; if (k >= 1) { this.sk = null; this.y = s.b[1]; this.v = 0; return true; } return false; }
  /** ide po Danových stopách, takže sa nikdy nezasekne o plot */
  private zaDanom(dt: number) {
    const p = P().pos, S_ = this.stopa, l = S_[S_.length - 1] ?? [this.x, this.z], ode = hypot2(p.x - l[0], p.z - l[1]), pl = P().swim || (P().ground && mokro(p.x, p.z, p.y)); if (pl) this.breh = true; /* na druhé poschodie sa po stopách nedá */ this.ine = this.d(p.x, p.z) < 5 && Math.abs(p.y - this.y) > 2 && P().st === 'foot' && !pl ? this.ine + dt : 0;
    if (!pl && ((ode > 9 && P().st !== 'rag') || (this.breh && ode > 3) || this.ine > 0.9)) { /* Dano sa premiestnil alebo vyliezol z vody na inom mieste */ if (this.sem()) this.rad = 1.5; else this.cakaNa(p, dt); return; } if (!pl) { this.breh = false; if (ode > 0.55 && (P().ground || P().st !== 'foot')) S_.push([p.x, p.z]); }
    while (S_.length && this.d(S_[0][0], S_[0][1]) < 0.5) S_.shift(); if (pl && !S_.length) { this.cakaNa(p, dt); return; } let L = S_.length ? this.d(S_[0][0], S_[0][1]) : this.d(p.x, p.z); for (let i = 1; i < S_.length; i++) L += hypot2(S_[i][0] - S_[i - 1][0], S_[i][1] - S_[i - 1][1]);
    if (L > 60) { this.poloz(...(S_[Math.max(0, S_.length - 14)] ?? [p.x, p.z]), this.yaw); return; } const stop = this.v > 0.1 ? 1.5 : 2.5; if (L < stop || !S_.length) { this.v = 0; this.vz = 0; this.pokoj += dt; if (this.mod === 'stoj' && this.pokoj > 3.2) this.mod = 'sed'; else if (this.mod === 'sed' && this.pokoj > 26) this.mod = 'lez'; else if (this.mod !== 'stoj' && this.mod !== 'sed' && this.mod !== 'lez') this.mod = 'stoj'; if (this.mod === 'stoj') { const a = wrapPi(P().h.yaw - this.yaw); if (Math.abs(a) > 0.9) this.yaw += a * Math.min(1, dt * 2); } return; }
    this.pokoj = 0; const v = Math.max(1.1, P().h.v) + clamp((L - 2) * 1.1, 0, 5.4); this.hyb(S_[0][0], S_[0][1], Math.min(v, 9), dt);
  }
  /** do vody nejde: sedí na brehu a díva sa za Danom */
  private cakaNa(p: { x: number; z: number }, dt: number) { this.v = this.vz = 0; this.mod = 'sed'; this.zem(dt); this.yaw += wrapPi(Math.atan2(p.x - this.x, p.z - this.z) - this.yaw) * Math.min(1, dt * 3); }
  /** naskočí do auta alebo na čln; keď Dano vystúpi, vyskočí aj on */
  private vozidlo(dt: number): boolean {
    const p = P(), c = (p.car && !p.dead ? p.car : p.lod && p.st === 'lod' ? p.lod : null) as Car | Lod | null; if (this.vo) { if (c === this.vo) { this.sadni(c); return true; } const w = this.vo, je = 'pos' in w ? g.fleet.cars.has(w) : g.lode.L.includes(w); this.vo = null; this.o.scale.setScalar(1); /* von; kým Dano pláva, sedí ďalej v člne alebo v aute */ if (!c && !this.sem() && je) { this.vo = w; this.sadni(w); return true; } this.rad = 1; return false; }
    if (!c) { this.nt = 0; return false; } this.nt += dt; const cx = 'pos' in c ? c.pos.x : c.x, cz = 'pos' in c ? c.pos.z : c.z, v = 'pos' in c ? Math.abs(c.speed) : c.v; if (this.sk) { if (this.leti(dt)) { this.vo = c; this.stopa = []; } return true; } const d = this.d(cx, cz); const kx = this.x + ((cx - this.x) / (d || 1)) * 0.6, kz = this.z + ((cz - this.z) / (d || 1)) * 0.6; /* do člna skočí rovno z brehu */ if (d < 2.4 || (d < 9 && !('pos' in c) && mokro(kx, kz, town.height(kx, kz, this.y + 0.7)))) { this.sk = { a: [this.x, this.y, this.z], b: [cx, 'pos' in c ? this.y + 0.7 : c.y + 0.6, cz], h: 0.4 + d * 0.06, T: 0.2 + d * 0.06, t: 0 }; this.yaw = Math.atan2(cx - this.x, cz - this.z); return true; } if (this.nt > 2.2 || v > 6 || d > 26) { this.vo = c; this.stopa = []; return true; } this.hyb(cx, cz, 8.6, dt); return true;
  }
  private sadni(c: Car | Lod) {
    this.v = 0; this.mod = 'sed'; if ('pos' in c) { const s = c.geo.seat, mop = c.s.body === 'moped', q = mop ? [0, 0.72, -0.5] : [-s[0] || -0.36, s[1] * 0.92 - 0.02, s[2] + 0.02]; const w = c.world(q[0], q[1], q[2], _v); this.x = w.x; this.y = w.y; this.z = w.z; this.yaw = c.yaw; this.o.scale.setScalar(mop ? 0.86 : 0.8); } else { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), f = c.d.id === 'cln' ? 1.25 : c.d.id === 'skuter' ? 0.72 : 0.5, l = c.d.id === 'labut' ? -0.02 : 0; this.x = c.x + s * f + k * l; this.z = c.z + k * f - s * l; this.y = c.y + (c.d.id === 'cln' ? 0.62 : 0.6); this.yaw = c.yaw; this.o.scale.setScalar(0.82); } this.o.visible = P().h.visible !== false;
  }

  /* ---------------- povely ---------------- */
  /** na čo by teraz platil povel k: to, na čo sa Dano pozerá, alebo čo má pri nohách */
  ciel(k: number): CielPsa | null { const p = P().pos, y = P().yaw; let b: CielPsa | null = null, bs = 1e9; for (const c of this.ciele) { if (c.k !== k || (c.on && !c.on())) continue; const dx = c.x - p.x, dz = c.z - p.z, d = hypot2(dx, dz), a = Math.abs(wrapPi(Math.atan2(dx, dz) - y)); if (d > (c.r ?? 26) || (d > 5 && a > 0.75)) continue; const s = d * 0.35 + a * 16; if (s < bs) { bs = s; b = c; } } return b; }
  povel(k: number) {
    const p = P(); if (!this.sluzi || p.dead || g.freeze || this.vo) return; g.snd.play('hvizd' + k, p.pos.x, p.pos.z, 1); if (p.h.mode === 'idle' && p.h.v < 0.2) { p.h.set('drink'); setTimeout(() => { if (p.h.mode === 'drink') p.h.set('idle'); }, 520); } const c = this.ciel(k); if (this.onPovel?.(k, c)) return; if (this.urazeny) { this.ukaz('…'); return; } if (c) { const s = c.f(this); if (s) { this.ukaz('!', 0.8); this.daj(s); } else this.ukaz('?'); return; } this.volne(k);
  }
  /** späť k nohe */
  knohe() { const p = P(); if (!this.sluzi || p.dead || g.freeze || this.vo) return; g.snd.play('hvizdk', p.pos.x, p.pos.z, 1); if (this.onPovel?.(-1, null)) return; if (this.urazeny) { this.ukaz('…'); return; } this.zahod(); this.stopa = []; this.rob = 'za'; this.rad = 1.5; }
  /** voľné miesto pred Danom, kam pes dobehne bez prekážky */
  private pred(D: number): P2 { const p = P().pos, y = P().yaw, s = Math.sin(y), c = Math.cos(y), h = g.phys.cast(p.x, p.y + 0.45, p.z, s, 0, c, D + 0.6, ig(0xffff, GR.ST | GR.VEH | GR.LOW)), l0 = Math.max(0.6, (h ? h.t : D + 0.6) - 0.6); let l = l0; for (let e = 0.8; e <= l0 + 0.4; e += 0.4) if (mokro(p.x + s * e, p.z + c * e, town.height(p.x + s * e, p.z + c * e, p.y + 0.6))) { /* do vody sa nehádže */ l = Math.max(0.4, e - 0.9); break; } return [p.x + s * l, p.z + c * l]; }
  private volne(k: number) {
    if (k === 2) { this.daj([{ kam: this.pred(4) }, { stek: 3 }]); setTimeout(() => g.peds.noise(this.x, this.z, 9), 350); return; }
    if (k === 3) { const a: P2 = [this.x, this.z], s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.daj([{ p: [a[0] + s * 1.6, a[1] + c * 1.6], v: 0.9, plaz: true }, { f: () => { this.rad = 2; this.ukaz('♥', 1); } }]); return; }
    if (k === 1) { const q = this.pred(11), p = P(); p.h.set('throw'); const o = konar(), a = p.pos.clone(); o.position.set(a.x, a.y + 1.4, a.z); g.gfx.scene.add(o); o.traverse((m) => { m.castShadow = true; m.layers.enable(1); }); let t = 0; const y1 = town.height(q[0], q[1], a.y + 0.7) + 0.04, f = (dt: number) => { t = Math.min(1, t + dt / 0.75); if (o === this.nesie) return; o.position.set(lerp(a.x, q[0], t), lerp(a.y + 1.4, y1, t) + Math.sin(t * Math.PI) * 1.1, lerp(a.z, q[1], t)); o.rotation.set(t < 1 ? t * 9 : 0, t * 5, 0); }; g.every.push(f); const zrus = () => { const i = g.every.indexOf(f); if (i >= 0) g.every.splice(i, 1); }; this.daj([{ p: q, v: 7.6, r: 0.35 }, { cakaj: () => t >= 1 }, { f: () => { zrus(); this.vezmi(o); } }, { cakaj: () => this.kDanovi(1.2, 6.4) }, { f: () => { this.pusti(true); this.rad = 2.5; this.stekni(0.6); setTimeout(() => o.removeFromParent(), 6000); } }, { sed: 1 }]); setTimeout(() => { if (this.nesie !== o) zrus(); }, 9000); return; }
    /* hľadaj: raz za čas niečo vyhrabe */ const q = this.pred(5 + R() * 3), teraz = g.time - PES.nalez > 80; this.daj([{ p: [lerp(this.x, q[0], 0.6), lerp(this.z, q[1], 0.6)], v: 3.2 }, { cuch: 0.8 }, { p: q, v: 1.6 }, { cuch: 0.9 }, ...(teraz ? [{ hrab: 1.6 }, { f: () => { PES.nalez = g.time; const n = iny(NALEZY); n[1]?.(); g.hud.toast(n[0]); this.rad = 2; } }] as Krok[] : [{ f: () => { this.ukaz('?'); g.hud.toast('Dobrý tu už našiel všetko. Aj to, čo si nestratil.'); } }] as Krok[])]);
  }
  /** pre krok cakaj: beží k Danovi, true keď je pri ňom */
  kDanovi(d: number, v: number) { const p = P().pos; if (this.d(p.x, p.z) < d || (!PES.misia && P().swim)) { this.v = 0; return true; } this.hyb(p.x, p.z, v, DT); return false; }

  /* ---------------- snímka ---------------- */
  update(dt: number) {
    if (!this.zivy || dt <= 0) return; if (UNDER.on && !PES.misia) { /* do kanálov nelezie, čaká hore */ this.o.visible = this.zn.visible = false; return; } this.t += dt; DT = dt; if (!PES.misia && this.sluzi && this.rob === 'za' && this.kroky.length && this.d(P().pos.x, P().pos.z) > 45) { /* Dano medzitým odišiel */ this.zahod(); this.pusti(); this.stopa = []; } const s = this.rob === 'za' && !this.kroky.length && !this.urazeny && this.vozidlo(dt); if (!s) { if (this.kroky.length) this.krok(dt); else if (this.ja && !this.sk) this.ja(dt); else if (this.sk) this.leti(dt); else if (this.rob === 'za' && !this.urazeny) this.zaDanom(dt); else { this.v = 0; this.vz = 0; if (this.urazeny) this.mod = 'sed'; } } this.anim(dt);
  }
  private anim(dt: number) {
    const v = this.v, T = this.telo, c = POZY[this.sk ? 'stoj' : this.mod], z = this.poz, beh = smooth(3.4, 5.6, v), ide = v > 0.08, vr = this.mod === 'plaz'; for (let i = 0; i < 8; i++) z[i] = damp(z[i], c[i], this.mod === 'hrab' ? 12 : 8, dt); this.ph += v * dt * (vr ? 15 : lerp(9.5, 4.1, beh)); this.rad = Math.max(0, this.rad - dt); this.kp = Math.max(0, this.kp - dt); const ph = this.ph, A = ide ? (vr ? 0.4 : lerp(0.26 + Math.min(v, 3) * 0.13, 0.92, beh)) : 0, hr = this.mod === 'hrab';
    T.position.y = z[0] + (ide && !vr ? Math.abs(Math.sin(ph)) * lerp(0.012, 0.05, beh) : 0) + (this.kp > 0 ? 0.02 : 0); T.rotation.x = z[1] + (ide && !vr ? Math.sin(ph + 0.6) * 0.13 * beh : 0) + (this.sk ? lerp(-0.4, 0.35, clamp(this.sk.t / this.sk.T)) : 0); this.dv = damp(this.dv, this.mod === 'noha' ? 1 : 0, 9, dt); T.rotation.z = (vr && ide ? Math.sin(ph) * 0.06 : 0) + this.dv * 0.17;
    const F = [lerp(0, 0, beh), lerp(Math.PI, 0.55, beh), lerp(Math.PI, Math.PI + 0.25, beh), lerp(0, Math.PI + 0.8, beh)]; this.no.forEach((q, i) => { const zad = i > 1, f = ph + F[i], sv = Math.sin(f), oh = Math.max(0, -Math.cos(f)); q.rotation.x = z[zad ? 5 : 3] + sv * A + (hr && !zad ? Math.sin(this.t * 24 + i * Math.PI) * 0.5 : 0) + (this.sk ? (zad ? 0.7 : -0.9) * Math.sin(clamp(this.sk.t / this.sk.T) * Math.PI) : 0); this.kol[i].rotation.x = z[zad ? 6 : 4] + oh * A * (zad ? 0.9 : 1.25) + (hr && !zad ? 0.3 : 0); q.rotation.z = i === 3 ? this.dv * 1.25 : 0; });
    /* hlava: sleduje cieľ, urazená sa odvráti */ let hy = Math.sin(this.t * 0.6) * 0.18, hp = Math.sin(this.t * 1.9) * 0.025; const L = this.pozri ?? (this.rob === 'za' && !ide && !this.vo && this.mod !== 'spi' ? { x: P().pos.x, y: P().pos.y + 1.3, z: P().pos.z } : null); if (this.urazeny) { const a = wrapPi(Math.atan2(P().pos.x - this.x, P().pos.z - this.z) - this.yaw); hy = a > 0 ? -0.95 : 0.95; hp = -0.42; } else if (L && this.mod !== 'cuch' && this.mod !== 'hrab') { const dx = L.x - this.x, dz = L.z - this.z, d = Math.max(0.4, hypot2(dx, dz)); hy = clamp(wrapPi(Math.atan2(dx, dz) - this.yaw), -1.15, 1.15); hp = clamp(-Math.atan2(L.y - this.y - 0.55, d), -0.75, 0.5); } if (this.mod === 'spi') { hy = 0.45; hp = 0; }
    this.hy = damp(this.hy, hy, 6, dt); this.hp = damp(this.hp, hp, 6, dt); const b = this.kp > 0 ? Math.sin((this.kp / 0.24) * Math.PI) : 0; this.hl.rotation.set(z[2] + this.hp - b * 0.36 + (ide ? Math.sin(ph * 2) * 0.05 : 0), this.hy, this.urazeny ? 0 : Math.sin(this.t * 0.37) * 0.05 + this.nakl); this.dych = ide && v > 3 ? 3.5 : Math.max(0, this.dych - dt); const di = this.dych > 0 ? 0.24 + Math.sin(this.t * 17) * 0.07 : 0; this.cel.rotation.x = Math.max(b * 0.55, this.nesie ? 0.12 : di); this.jaz.visible = di > 0 && !this.nesie; this.uch.rotation.x = Math.sin(ph) * 0.35 * beh + b * 0.5; for (const [i, q] of this.br.entries()) { q.rotation.z = (i ? 1 : -1) * (this.urazeny ? -0.5 : this.rad > 0 ? 0.25 : 0.08); q.position.y = this.urazeny ? 0.092 : 0.1; }
    const w = this.rad > 0 ? 1 : this.stopaK; this.krk += dt * lerp(5, 21, w); this.ch.rotation.set(z[7] + (this.urazeny ? -0.5 : w * 0.25), Math.sin(this.krk) * lerp(this.mod === 'spi' ? 0 : 0.14, 0.72, w), 0);
    this.o.position.set(this.x, this.y, this.z); this.o.rotation.y = this.yaw; const cd = g.cam.position; this.o.visible = this.o.visible && hypot2(cd.x - this.x, cd.z - this.z) < 260; if (!this.vo && this.o.scale.x !== 1) this.o.scale.setScalar(1); if (!this.vo) this.o.visible = hypot2(cd.x - this.x, cd.z - this.z) < 260; this.drz();
    if ((this.znT -= dt) > 0) { this.zn.visible = true; const s = Math.min(1, this.znT * 5) * (1 + Math.max(0, Math.sin(this.t * 9)) * 0.06); this.zn.position.set(this.x, this.y + (this.mod === 'lez' || this.mod === 'plaz' ? 0.75 : 1.05), this.z); this.zn.quaternion.copy(g.cam.quaternion); this.zn.scale.setScalar(s); } else this.zn.visible = false;
  }
}
/** je na dne vo výške y hlbšia voda, než pes chce? */ const mokro = (x: number, z: number, y: number) => (jazBox(x, z) ? odBrehu(x, z) > 0 && y < HJ - 0.22 : y < -0.35 && surfAt(x, z, y) === 40);
const _v = new THREE.Vector3(); let DT = 1 / 60;
/** konárik na hádzanie */
export const konar = () => diel([[C(0.012, 0.016, 0.42, 7), 0x7a5a38, 0, 0, 0, 0, 0, H], [C(0.006, 0.009, 0.12, 6), 0x7a5a38, 0.08, 0.03, 0.02, 0.5, 0, 0.7]], 0.95);
const NALEZY: [string, (() => void)?][] = [
  ['Dobrý vyhrabal *dve eurá*. Boli mokré, ale platia.', () => P().earn(2, 'nález')], ['Dobrý vyhrabal *päť eur*. Pozerá sa, či budeš deliť.', () => P().earn(5, 'nález')], ['Dobrý vyhrabal *kosť*. Nechal si ju.'], ['Dobrý vyhrabal *ponožku*. Ľavú. Pravú hľadá niekto v Seredi.'], ['Dobrý vyhrabal *vytyčovací kolík*. Zahrabal ho presne tam, kde bol. Slušný pes.'],
  ['Dobrý vyhrabal *petardu*. Suchú.', () => { P().inv.petardy++; g.hud.weapon(); }], ['Dobrý vyhrabal *tri repy*. V Šali. Nechápeme.', () => { P().inv.repa += 3; g.hud.weapon(); }], ['Dobrý vyhrabal *bloček z kolóny*. Jedna káva, šesť eur.'], ['Dobrý vyhrabal *kľúč*. Od čoho, to už nepovedal.'],
];

/* ------------------------------------------------------------------ píšťalka ------------------------------------------------------------------ */
/** povelové koliesko: podrž [Q], vyber smer a pusti */
class Koleso {
  private e: HTMLDivElement | null = null; private b: HTMLElement[] = []; private c!: HTMLElement; on = false; private t = 0; private v = -1; private ax = 0; private ay = 0; private zam = false;
  private dom() { const e = (this.e = document.createElement('div')); e.id = 'povel'; e.innerHTML = [['W', 'left:50%;top:0;transform:translateX(-50%)'], ['D', 'right:0;top:50%;transform:translateY(-50%)'], ['S', 'left:50%;bottom:0;transform:translateX(-50%)'], ['A', 'left:0;top:50%;transform:translateY(-50%)']].map(([k, s], i) => `<div class="p" style="${s}"><i>${k}</i>${POVELY[i]}</div>`).join('') + '<div class="s"></div>'; document.getElementById('ui')!.append(e); this.b = [...e.querySelectorAll('.p')] as HTMLElement[]; this.c = e.querySelector('.s')!; }
  tik(dt: number) {
    const D = PES.d, I = g.input, p = P(), ok = !!D && D.sluzi && !D.vo && p.st === 'foot' && (!p.lock || this.zam) && !g.freeze && !g.busy && !p.dead && !p.busted && !g.hud.phoneOn && !I.touch.on && !UNDER.on, drz = ok && I.down('KeyQ', 'P4');
    if (drz && !this.on) { if (!this.e) this.dom(); this.on = true; this.t = 0; this.v = -1; this.ax = this.ay = 0; this.zam = true; p.lock = true; this.e!.classList.add('on'); g.snd.ui('move'); }
    if (!this.on) return; this.t += dt; const mx = I.moveX(), my = I.moveY(); this.ax = clamp(this.ax + I.mx / 70, -1.2, 1.2); this.ay = clamp(this.ay - I.my / 70, -1.2, 1.2); I.mx = I.my = 0; const x = Math.hypot(mx, my) > 0.4 ? mx : this.ax, y = Math.hypot(mx, my) > 0.4 ? my : this.ay; if (Math.hypot(x, y) > 0.55) { const n = Math.abs(y) >= Math.abs(x) ? (y > 0 ? 0 : 2) : x > 0 ? 1 : 3; if (n !== this.v) { this.v = n; g.snd.ui('move'); } }
    if (D) { const c = this.v < 0 ? null : D.ciel(this.v); this.b.forEach((q, i) => q.classList.toggle('on', i === this.v)); const s = this.v < 0 ? 'Pusti = k nohe' : c ? c.n : D.ciele.some((q) => q.k === this.v && (!q.on || q.on())) ? 'pozri sa na cieľ' : 'len tak'; if (this.c.textContent !== s) this.c.textContent = s; }
    if (!drz) { this.on = false; this.e!.classList.remove('on'); if (this.zam) { this.zam = false; if (!g.freeze) p.lock = false; } if (ok && D) { if (this.v >= 0) D.povel(this.v); else D.knohe(); } }
  }
}
const KOL = new Koleso();

/* ------------------------------------------------------------------ jeden pes pre celú hru ------------------------------------------------------------------ */
export const PES = {
  d: null as Dobry | null, /** kedy naposledy niečo vyhrabal */ nalez: -99, /** misia si psa riadi sama */ misia: false, /** na mobile sú tlačidlá zmenené na povely */ dot: false, /** kedy sa povely na mobile samé skryjú */ dotT: 0, /** kde je pes teraz, pre hľadanie na mape; null, kým ho Dano nepozná */ kde: () => null as P2 | null,
  /** tlačidlo na mobile: v misii sú povely stále, vonku sa zapnú na jeden povel */ dotyk() { PES.dot = !PES.dot; PES.dotT = 5; }, povel(k: number) { if (k === 9) PES.d?.knohe(); else PES.d?.povel(k); if (!PES.misia) PES.dot = false; }, knohe() { PES.d?.knohe(); if (!PES.misia) PES.dot = false; },
  get tu() { const D = PES.d; return !!D && D.sluzi && !D.vo && P().st === 'foot'; },
};
(g as any).pes = PES;
/** každú snímku */
export function pesTik(dt: number) { PES.d?.update(dt); KOL.tik(dt); if (PES.dot && !PES.misia && (PES.dotT -= dt) < 0) PES.dot = false; }
/** pes pre misiu: vezme toho z mesta alebo ho privedie; po misii ho vráti */
export function pesMisia(m: Run, x: number, z: number, yaw = 0, y?: number) { const d = (PES.d ??= new Dobry(x, z, yaw, y)); d.poloz(x, z, yaw, y); d.rob = 'nic'; d.mod = 'stoj'; d.urazeny = false; d.sluzi = false; d.ciele = []; d.onPovel = null; d.ja = null; d.nakl = 0; d.pozri = null; d.stopaK = 0; d.pusti(); PES.misia = true; PES.dot = false; m.clean(() => { PES.misia = false; PES.dot = false; PES.d?.off(); PES.d = null; }); return d; }
export const HELP_PES = TCH ? 'Povely máš na tlačidlách *[HĽADAJ]*, *[PRINES]*, *[ŠTEKAJ]* a *[PODLEZ]*. Pozri sa, kam má pes ísť, a ťukni. *[K NOHE]* ho privolá.' : 'Podrž *[Q]*, vyber povel myšou alebo klávesmi a pusti. Krátke *[Q]* = k nohe. Pes ide tam, kam sa pozeráš.';
