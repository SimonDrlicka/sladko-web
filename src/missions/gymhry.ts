import * as THREE from 'three';
import { g } from '../game/ctx';
import type { Human } from '../actors/human';
import type { Station } from '../audio/radio';
import { STATIONS } from '../audio/radio';
import { KOSE, gy, gyS, gyaw } from '../world/gympel';
import type { Run } from './core';
import { drzi, pis, platno, stlacil } from './lupk';
import { Budik } from './kuchar';
import { rekvizita } from './galset';
import { solid } from './set';
import { P, YM, type P2, type P3, dnu, sk } from './gym';
import { clamp, damp, hypot2, vyber } from '../core/util';

/** Minihry gymnázia: cvičenie a tanec do rytmu, vybíjaná, hody na kôš a pretláčanie lanom. */
const R = Math.random, N = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/* ------------------------------------------------------------------ hudba ------------------------------------------------------------------ */
const AK: Record<string, number[]> = { C: [48, 64, 67, 72], G: [43, 62, 65, 71], F: [41, 60, 65, 69], c: [48, 64, 70, 72] }, VA = 'CCGGGGCCCcFFCGCC', VM = [67, 72, 76, 76, 0, 74, 74, 71, 67, 65, 0, 0, 65, 71, 74, 74, 0, 72, 72, 67, 64, 72, 0, 0, 72, 76, 79, 79, 0, 76, 77, 81, 77, 74, 0, 0, 76, 79, 76, 74, 71, 74, 72, 0, 67, 72, 0, 0];
/** učiteľský valčík: takt má 12 šestnástin, tri doby */
export const VALCIK: Station = { name: 'Učiteľský valčík', sub: 'na tri doby', bpm: 150, dj: [], play: (s, t, d, k) => { const q = s % 12, b = Math.floor(s / 12) % 16, c = AK[VA[b]]; if (q === 0) { k.o(t, 0.5, 'triangle', N(c[0]), N(c[0]), 0.6, 0.02); k.o(t, 0.4, 'sine', N(c[0] - 12), N(c[0] - 12), 0.4, 0.02); } if (q === 4 || q === 8) for (const n of c.slice(1)) k.o(t, 0.2, 'sawtooth', N(n), N(n), 0.05, 0.012); if (q % 4 === 0) { const m = VM[b * 3 + q / 4]; if (m) { const L = VM[b * 3 + q / 4 + 1] === 0 ? d * 7.4 : d * 3.7; k.o(t, L, 'sawtooth', N(m), N(m), 0.09, 0.03); k.o(t, L, 'triangle', N(m + 12), N(m + 12), 0.06, 0.03); k.o(t, L, 'sawtooth', N(m) * 1.005, N(m) * 1.005, 0.05, 0.04); } } } };
/** hudba na rozcvičku */
export const ROZCVICKA = STATIONS[2];

/* ------------------------------------------------------------------ rytmus ------------------------------------------------------------------ */
/** nota: t v šestnástinách, d smer 0 hore, 1 dole, 2 vľavo, 3 vpravo */
export interface Nota { t: number; d: number; v?: 0 | 1 | 2 }
const KL = [['KeyW', 'ArrowUp', 'P12'], ['KeyS', 'ArrowDown', 'P13'], ['KeyA', 'ArrowLeft', 'P14'], ['KeyD', 'ArrowRight', 'P15']], FAR = ['#f0b428', '#e2557d', '#4aa3e0', '#2fd06a'], SIP = [-Math.PI / 2, Math.PI / 2, Math.PI, 0];
/** Noty prichádzajú sprava k terču. Klávesom je šípka alebo WASD, na mobile ťuknutie (smer netreba). Tempo drží hudba, ak hrá. */
export class Rytmus {
  pos = -10; dobre = 0; presne = 0; zle = 0; rad = 0; on = true; private Z; private bl = 0; private lesk = 0; private lf = '#fff'; private nav = '';
  constructor(private m: Run, public N: Nota[], private o: { hudba: Station; bpm: number; nazov: string; na?: (n: Nota, q: 0 | 1 | 2) => void; volnost?: number; jedna?: boolean }) { this.Z = platno(m, 900, 230, '', 'rytmus'); (g as any).rytmus = this; m.clean(() => { g.snd.kapela = 0; g.snd.kapelaS = null; g.snd.kapelaBpm = 0; }); }
  /** odohrá skladbu; vráti podiel trafených nôt */
  async hraj() {
    const d = 15 / this.o.bpm, W = this.o.volnost ?? 1; let i0 = 0, hr = false, tj = false; const p = P(), lk = p.lock; p.lock = true; this.m.clean(() => (p.lock = lk));
    await this.m.until((dt) => {
      if (g.freeze) return false; this.pos += dt / d; if (!hr && this.pos >= -0.4) { hr = true; g.snd.kapelaHz = 9000; g.snd.kapela = 0.85; g.snd.kapelaOd(this.o.hudba, this.o.bpm); } if (hr) { const a = g.snd.kapelaPos(); if (a >= 0) { const e = a - 0.3 - this.pos; this.pos += Math.abs(e) > 6 ? e : e * Math.min(1, dt * 6); } }
      const T = 0.2 * W / d, T1 = 0.085 * W / d; while (i0 < this.N.length && this.N[i0].v !== undefined) i0++; let st = -1; if (g.input.touch.on || this.o.jedna) { const j = g.input.touch.on && hypot2(g.input.touch.x, g.input.touch.y) > 0.5; if (stlacil() || (j && !tj)) st = 9; tj = j; } if (st < 0) for (let q = 0; q < 4; q++) if (g.input.hit(...KL[q])) st = this.o.jedna ? 9 : q;
      if (st >= 0) { let b: Nota | null = null, bd = T; for (let i = i0; i < Math.min(this.N.length, i0 + 6); i++) { const n = this.N[i], e = Math.abs(n.t - this.pos); if (n.v === undefined && e < bd) { bd = e; b = n; } } if (b) this.sud(b, st === 9 || st === b.d ? (bd < T1 ? 2 : 1) : 0); }
      for (let i = i0; i < this.N.length && this.N[i].t < this.pos - T; i++) if (this.N[i].v === undefined) this.sud(this.N[i], 0); this.kresli(dt); return i0 >= this.N.length;
    }); await this.m.wait(0.5); this.off(); p.lock = lk; return (this.dobre + this.presne) / this.N.length;
  }
  private sud(n: Nota, q: 0 | 1 | 2) { n.v = q; this.lesk = 0.3; if (q) { this.rad++; if (q === 2) this.presne++; else this.dobre++; this.lf = q === 2 ? '#f5c518' : '#8df0ae'; this.nav = q === 2 ? 'PRESNE' : 'DOBRE'; g.snd.play('cink', g.cam.position.x, g.cam.position.z, q === 2 ? 0.5 : 0.25); } else { this.rad = 0; this.zle++; this.lf = '#ff6a5a'; this.nav = 'VEDĽA'; g.snd.play('thud', g.cam.position.x, g.cam.position.z, 0.5); } this.o.na?.(n, q); }
  private kresli(dt: number) {
    this.lesk = Math.max(0, this.lesk - dt); if ((this.bl -= dt) > 0) return; this.bl = 1 / 60; const k = this.Z.k, X = 150, Y = 134, V = 27; k.clearRect(0, 0, 900, 230); k.fillStyle = '#12161ac8'; k.beginPath(); k.roundRect(4, 4, 892, 222, 24); k.fill(); pis(k, this.o.nazov, 28, 36, 27, '#fff', 'left', 800, 560); pis(k, this.rad > 2 ? `séria ${this.rad}` : '', 872, 36, 26, '#f5c518', 'right'); k.fillStyle = '#ffffff14'; k.fillRect(24, Y - 38, 852, 76); k.lineWidth = 6; k.strokeStyle = this.lesk > 0 ? this.lf : '#ffffffb0'; k.beginPath(); k.arc(X, Y, 37 + this.lesk * 26, 0, 7); k.stroke();
    for (const n of this.N) { const x = X + (n.t - this.pos) * V; if (n.v || x < 40 || x > 870 || (n.v === 0 && x < X - 20)) continue; k.globalAlpha = n.v === 0 ? 0.25 : Math.min(1, (870 - x) / 90); const c = this.o.jedna ? '#f0b428' : FAR[n.d]; k.fillStyle = c; k.beginPath(); k.arc(x, Y, 29, 0, 7); k.fill(); k.save(); k.translate(x, Y); if (!this.o.jedna) { k.rotate(SIP[n.d]); k.fillStyle = '#12161a'; k.beginPath(); k.moveTo(17, 0); k.lineTo(-3, -16); k.lineTo(-3, -6); k.lineTo(-16, -6); k.lineTo(-16, 6); k.lineTo(-3, 6); k.lineTo(-3, 16); k.fill(); } else pis(k, 'E', 0, 1, 30, '#12161a'); k.restore(); k.globalAlpha = 1; }
    if (this.lesk > 0) pis(k, this.nav, X, 204, 24, this.lf); const f = (this.N.filter((n) => n.v !== undefined).length / this.N.length) * 852; k.fillStyle = '#ffffff22'; k.fillRect(24, 56, 852, 6); k.fillStyle = '#2fd06a'; k.fillRect(24, 56, f, 6);
  }
  off() { if (!this.on) return; this.on = false; this.Z.off(); g.snd.kapela = 0; g.snd.kapelaS = null; g.snd.kapelaBpm = 0; }
}
/** noty z predpisu: na každú dobu znak H D L P alebo bodka; krok = koľko šestnástin má doba */
export const noty = (s: string, krok = 4, od = 8): Nota[] => [...s.replace(/\s/g, '')].flatMap((c, i) => { const d = 'HDLP'.indexOf(c); return d < 0 ? [] : [{ t: od + i * krok, d }]; });
/** pár sa vo valčíku otáča okolo spoločného stredu */
export function par(m: Run, a: Human, b: Human, C: P2, y: number, o: { r?: number; v?: number; draha?: number } = {}) { const h = { u: R() * 6, x: C[0], z: C[1], /** kde je dvojica práve teraz; postava hráča sa v kroku fyziky vracia k jeho telu, kamera preto sleduje toto */ sx: C[0], sz: C[1], v: o.v ?? 1.15, on: true, pauza: false }; a.set('valcik'); b.set('valcikz'); let f = R() * 6; m.on('tick', (dt: number) => { if (!h.on || dt <= 0) return; if (!h.pauza) { h.u += dt * h.v; f += dt * 0.32; } const D = o.draha ?? 0, cx = h.x + Math.cos(f) * D, cz = h.z + Math.sin(f) * D, r = o.r ?? 0.27; h.sx = cx; h.sz = cz; for (const [q, e] of [[a, 1], [b, -1]] as [Human, number][]) { q.x = cx + Math.sin(h.u) * r * e; q.z = cz + Math.cos(h.u) * r * e; q.y = y; q.yaw = h.u + (e > 0 ? Math.PI : 0); q.v = 0; if (q === g.player.h) { g.player.pos.set(q.x, y, q.z); } const M = e > 0 ? 'valcik' : 'valcikz'; if (q.mode !== M && !h.pauza) q.set(M); } }); return h; }

/* ------------------------------------------------------------------ lopta ------------------------------------------------------------------ */
const GEO = new Map<string, THREE.Mesh>();
export function lopta(kos = false) { const K = kos ? 'k' : 'p'; let q = GEO.get(K); if (!q) { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const k = c.getContext('2d')!; k.fillStyle = kos ? '#d9742a' : '#e8463a'; k.fillRect(0, 0, 128, 64); k.strokeStyle = kos ? '#2a1a10' : '#fff3e0'; k.lineWidth = kos ? 2.5 : 6; for (const x of kos ? [0, 32, 64, 96, 128] : [32, 96]) { k.beginPath(); k.moveTo(x, 0); k.lineTo(x, 64); k.stroke(); } k.beginPath(); k.moveTo(0, 32); k.lineTo(128, 32); k.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; q = new THREE.Mesh(new THREE.SphereGeometry(kos ? 0.125 : 0.135, 18, 12), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); GEO.set(K, q); } const o = q.clone(); o.castShadow = true; o.layers.enable(1); return o; }
/** lopta v ruke postavy */
const vRuke = (h: Human, o: THREE.Object3D, pred = 0.34, y = 1.18) => o.position.set(h.x + Math.sin(h.yaw) * pred, h.y + y * h.h, h.z + Math.cos(h.yaw) * pred);

/* ------------------------------------------------------------------ hod na kôš ------------------------------------------------------------------ */
export class Strelba {
  o = lopta(true); kos: P3; private B: Budik | null = null; vyska = 3.05; body = 0; hodov = 0;
  constructor(private m: Run, k = 1) { const K = KOSE[k], p = gy(K.p[0], K.p[1]); this.kos = [p[0], this.vyska + 0.05, p[1]]; rekvizita(m, this.o, p[0], p[1], 0, 0.18); }
  /** postaví strelca do vzdialenosti d pod uhlom a od osi koša */
  miesto(d: number, a: number, k = 1): P3 { const K = KOSE[k], s = K.p[0] + Math.sin(a) * d, o = K.p[1] + K.dq * Math.cos(a) * d; return sk(s, o, K.p[0] - s, K.p[1] - o); }
  /** let lopty; q: 0 krátky, 1 čistý, 2 dlhý */
  async let(h: Human, q: number) {
    const A = new THREE.Vector3(h.x, h.y + 2.05 * h.h, h.z), K = new THREE.Vector3(...this.kos), D = new THREE.Vector3(K.x - A.x, 0, K.z - A.z), L = D.length(); D.normalize(); const C = K.clone().addScaledVector(D, q === 0 ? -0.26 : q === 2 ? 0.36 : 0); C.y = q === 2 ? K.y + 0.42 : K.y + 0.05; const T = 0.62 + L * 0.075, G = 9.4, V = new THREE.Vector3((C.x - A.x) / T, (C.y - A.y + 0.5 * G * T * T) / T, (C.z - A.z) / T); let t = 0, od = false; const p = this.o.position; g.snd.play('swing', A.x, A.z, 0.6);
    await this.m.until((dt) => { t += dt; if (!od) { p.set(A.x + V.x * t, A.y + V.y * t - 0.5 * G * t * t, A.z + V.z * t); if (t >= T) { od = true; p.copy(C); V.set(...(q === 1 ? [D.x * 0.5, -2.4, D.z * 0.5] : [-D.x * (1.6 + R()) + D.z * (R() - 0.5) * 2, 1.7, -D.z * (1.6 + R()) - D.x * (R() - 0.5) * 2]) as P3); g.snd.play(q === 1 ? 'swing' : 'metal', K.x, K.z, q === 1 ? 1 : 0.5); if (q === 1) g.snd.play('cink', K.x, K.z, 0.7); } } else { V.y -= G * dt; p.addScaledVector(V, dt); if (p.y < 0.18) { p.y = 0.18; if (Math.abs(V.y) > 0.8) g.snd.play('thud', p.x, p.z, 0.4); V.y *= -0.62; V.x *= 0.8; V.z *= 0.8; } } this.o.rotation.x -= dt * 7; return t > T + 1.15; }); return q === 1;
  }
  /** hráč drží a pustí v zelenom; š = šírka zelenej */
  async hrac(sirka: number, nazov: string) {
    const p = P(), h = p.h, m = this.m, B = (this.B = new Budik(m, nazov, 'drž [E] a pusti v zelenom')); B.a = clamp(0.52 + R() * 0.26, 0, 0.94 - sirka); B.b = B.a + sirka; B.v = 0; let drz = false, hotovo = false; h.cv = 5; h.set('cvik'); if (drzi()) await m.until(() => { vRuke(h, this.o, 0.36, 1.28); B.kresli(0.02); return !drzi(); });
    await m.until((dt) => { vRuke(h, this.o, 0.36, 1.28); if (drzi()) { drz = true; B.v = Math.min(1, B.v + dt * (0.62 + B.v * 0.5)); if (B.v >= 1) hotovo = true; } else if (drz) hotovo = true; B.kresli(dt); return hotovo; }); const q = B.v < B.a ? 0 : B.v > B.b ? 2 : 1; h.cv = 6; h.set('cvik'); h.t = 0; await m.wait(0.16); B.off(); this.B = null; const ok = await this.let(h, q); this.hodov++; if (ok) this.body++; if (h.mode === 'cvik') h.set('idle'); return ok;
  }
  /** hodí niekto iný; vopred je dané, či trafí */
  async iny(h: Human, ok: boolean) { h.cv = 5; h.set('cvik'); let t = 0; await this.m.until((dt) => { t += dt; vRuke(h, this.o, 0.36, 1.28); return t > 0.7; }); h.cv = 6; h.set('cvik'); h.t = 0; await this.m.wait(0.16); await this.let(h, ok ? 1 : R() < 0.5 ? 0 : 2); if (h.mode === 'cvik') h.set('idle'); return ok; }
}

/* ------------------------------------------------------------------ vybíjaná ------------------------------------------------------------------ */
interface Lop { o: THREE.Mesh; x: number; y: number; z: number; vx: number; vy: number; vz: number; kto: Human | null; ziva: boolean; od: Human | null; t: number }
interface Hrac { h: Human; meno: string; von: boolean; cd: number; /** náprah: koľko sekúnd ešte drží ruku hore, kým hodí */ np: number; cs: number; co: number; ct: number; miera: number; uh: number }
/** ihrisko v sústave školy: Dano má polovicu pri dverách, trieda tú vzadu */
const VS: [number, number] = [-31.7, -17], VO = { d: [-70.2, -58.2], z: [-83.6, -71.4] };
export class Vybijana {
  zivoty = 3; vybiti = 0; on = false; L: Lop[] = []; private inv = 0; private chyt = 0; private W: { off: () => void } | null = null; private vr = 0; koniec = false;
  constructor(private m: Run, public H: Hrac[], private o: { na?: (co: 'von' | 'zasah' | 'chyt', q?: Hrac) => void; tvrdost?: number } = {}) {
    (g as any).vybijana = this; for (let i = 0; i < 4; i++) { const ob = lopta(), p = gy(-28 + i * 2.4, -70.75 + (i % 2 ? 1.6 : -1.6)); rekvizita(m, ob, p[0], p[1], 0, 0.19); this.L.push({ o: ob, x: p[0], y: 0.19, z: p[1], vx: 0, vy: 0, vz: 0, kto: null, ziva: false, od: null, t: 0 }); }
    const c = gy((VS[0] + VS[1]) / 2, -70.75); const w = solid(c[0], 1, c[1], 11, 1, 0.12, gyaw(0, 1), true); this.W = { off: w as any }; m.clean(() => this.cista()); m.on('tick', (dt: number) => this.tik(dt));
  }
  static hraci(L: [Human, string][]): Hrac[] { return L.map(([h, meno], i) => { const [s, o] = gyS(h.x, h.z); return { h, meno, von: false, cd: 1.5 + i * 0.7, np: 0, cs: s, co: o, ct: 0, miera: 0.75 + (i % 4) * 0.12, uh: 0 }; }); }
  private cista() { this.on = false; this.W?.off?.(); this.W = null; }
  private vyhod(l: Lop, h: Human, X: number, Y: number, Z: number, v: number) { const x = h.x + Math.sin(h.yaw) * 0.4, z = h.z + Math.cos(h.yaw) * 0.4, y = h.y + 1.5 * h.h, d = Math.hypot(X - x, Z - z), t = Math.max(0.16, d / v), G = 6; Object.assign(l, { x, y, z, vx: (X - x) / t, vz: (Z - z) / t, vy: (Y - y + 0.5 * G * t * t) / t, kto: null, ziva: true, od: h, t: 0 }); g.snd.play('swing', x, z, 0.7); }
  /** hráč hodí po najbližšom žiakovi v smere pohľadu */
  hod() { const p = P(), l = this.L.find((q) => q.kto === p.h); if (!l) return false; const Y = p.yaw; let b: Hrac | null = null, bd = 1e9; for (const q of this.H) { if (q.von) continue; const dx = q.h.x - p.pos.x, dz = q.h.z - p.pos.z, a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - Y), Math.cos(Math.atan2(dx, dz) - Y))), e = a * 9 + hypot2(dx, dz) * 0.22; if (a < 0.9 && e < bd) { bd = e; b = q; } } p.h.set('throw'); const c = b ? [b.h.x + Math.sin(b.h.yaw) * b.h.v * 0.28, b.h.z + Math.cos(b.h.yaw) * b.h.v * 0.28] : [p.pos.x + Math.sin(Y) * 14, p.pos.z + Math.cos(Y) * 14]; p.h.yaw = Math.atan2(c[0] - p.pos.x, c[1] - p.pos.z); this.vyhod(l, p.h, c[0] + (R() - 0.5) * 0.35, 1.05, c[1] + (R() - 0.5) * 0.35, 19); return true; }
  private tik(dt: number) {
    if (!this.on || dt <= 0 || g.freeze) return; const p = P(), G = 6, na = this.o.na, tv = this.o.tvrdost ?? 1; this.inv -= dt; this.chyt -= dt; this.vr -= dt;
    if (g.input.hit('KeyE', 'P2') || g.input.click(0)) { if (!this.hod() && this.chyt < -0.35) { this.chyt = 0.42; p.h.cv = 5; } }
    for (const q of this.H) if (!q.von) this.ziak(q, dt, tv);
    for (const l of this.L) {
      if (l.kto) { const h = l.kto; l.x = h.x + Math.sin(h.yaw) * 0.3 - Math.cos(h.yaw) * 0.22; l.z = h.z + Math.cos(h.yaw) * 0.3 + Math.sin(h.yaw) * 0.22; l.y = h.y + (h.mode === 'throw' ? 1.9 : 1.05) * h.h; l.o.position.set(l.x, l.y, l.z); continue; }
      l.t += dt; l.vy -= G * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; if (l.y < 0.19) { l.y = 0.19; if (l.vy < -1.2) g.snd.play('thud', l.x, l.z, 0.25); l.vy *= -0.55; l.ziva = false; } if (l.y < 0.3) { l.vx *= Math.exp(-dt * 0.9); l.vz *= Math.exp(-dt * 0.9); }
      { let [s, o] = gyS(l.x, l.z), z = false; const q0 = s, q1 = o; s = clamp(s, VS[0] - 1.6, VS[1] + 1.5); o = clamp(o, VO.z[0] - 1.4, VO.d[1] + 1.2); if (s !== q0 || o !== q1) z = true; if (z) { const c = gy(s, o), nx = c[0] - l.x, nz = c[1] - l.z, n = hypot2(nx, nz) || 1, v = (l.vx * nx + l.vz * nz) / n; if (v < 0) { l.vx -= (1.7 * v * nx) / n; l.vz -= (1.7 * v * nz) / n; } l.x = c[0]; l.z = c[1]; l.ziva = false; if (hypot2(l.vx, l.vz) > 3) g.snd.play('thud', l.x, l.z, 0.4); } /* lopta uviaznutá na čiare sa odkotúľa */ if (hypot2(l.vx, l.vz) < 0.5 && Math.abs(o + 70.75) < 0.7) { const e = gy(0, o < -70.75 ? -1 : 1), f = gy(0, 0); l.vx += (e[0] - f[0]) * dt * 3; l.vz += (e[1] - f[1]) * dt * 3; } }
      l.o.position.set(l.x, l.y, l.z); l.o.rotation.x += l.vz * dt * 6; l.o.rotation.z -= l.vx * dt * 6;
      if (l.ziva && l.od !== p.h) { const d = hypot2(l.x - p.pos.x, l.z - p.pos.z); if (d < 0.52 && l.y > p.pos.y + 0.1 && l.y < p.pos.y + 1.85 && this.inv < 0) { if (this.chyt > 0 && !this.L.some((q) => q.kto === p.h)) { l.kto = p.h; l.ziva = false; this.chyt = 0; g.snd.play('thud', l.x, l.z, 0.9); g.snd.ui('ok'); const q = this.H.find((e) => e.h === l.od); if (q && !q.von) this.von(q); na?.('chyt', q); } else { l.ziva = false; l.vx *= -0.3; l.vz *= -0.3; l.vy = 2.4; this.zivoty--; this.inv = 1.3; g.gfx.fx.red = 0.4; g.snd.play('punch', l.x, l.z, 0.8); na?.('zasah'); } } }
      else if (l.ziva) for (const q of this.H) { if (q.von) continue; if (hypot2(l.x - q.h.x, l.z - q.h.z) < 0.5 && l.y < q.h.y + 1.8 && l.y > 0.1) { l.ziva = false; l.vx *= -0.25; l.vz *= -0.25; l.vy = 2.6; g.snd.play('punch', l.x, l.z, 0.8); this.von(q); na?.('von', q); break; } }
      if (!l.ziva && l.y < 0.9 && l.t > 0.35 && !this.L.some((q) => q.kto === p.h) && hypot2(l.x - p.pos.x, l.z - p.pos.z) < 0.95) { l.kto = p.h; l.od = null; g.snd.play('step', l.x, l.z, 0.6); }
    }
    if (this.zivoty <= 0 || this.H.every((q) => q.von)) { this.koniec = true; this.on = false; }
  }
  private von(q: Hrac) { q.von = true; this.vybiti++; for (const l of this.L) if (l.kto === q.h) { l.kto = null; l.vy = 1; } const i = this.H.indexOf(q), b = gy(-34.2, -72.6 - i * 1.15); q.h.set('idle'); g.peds.goTo(q.h, b[0], b[1], true, () => { const c = sk(-34.55, -72.6 - i * 1.15, 1, 0); q.h.x = c[0]; q.h.z = c[1]; q.h.yaw = c[2]; q.h.v = 0; q.h.ai.kind = 'free'; q.h.y = 0.33; q.h.set('sit'); }); }
  private ziak(q: Hrac, dt: number, tv: number) {
    const h = q.h, p = P(), dr = this.L.find((l) => l.kto === h), [s, o] = gyS(h.x, h.z); q.cd -= dt; q.ct -= dt; q.uh -= dt;
    if (dr) { if (q.np > 0) { h.yaw = Math.atan2(p.pos.x - h.x, p.pos.z - h.z); if ((q.np -= dt) <= 0) { const v = 11.5 + tv * 2.2, d = hypot2(p.pos.x - h.x, p.pos.z - h.z), t = d / v, e = (1.15 - q.miera) * 1.5; this.vyhod(dr, h, p.pos.x + p.vel.x * t * 0.7 + (R() - 0.5) * e, p.pos.y + 0.95 + (R() - 0.5) * 0.5, p.pos.z + p.vel.z * t * 0.7 + (R() - 0.5) * e, v); q.cd = 1.2 + R() * 1.6; } return; } if (q.cd < 0 && this.vr < 0) { this.vr = 0.75 / tv; h.v = 0; h.yaw = Math.atan2(p.pos.x - h.x, p.pos.z - h.z); q.np = 0.34; h.set('throw'); return; } } else q.np = 0;
    /* uhýba lopte, inak chodí po svojej polovici alebo beží po voľnú loptu */
    const hr = this.L.find((l) => l.ziva && l.od === p.h && hypot2(l.x - h.x, l.z - h.z) < 5.5); if (hr && q.uh < 0) { q.uh = 1.4 + R() * 1.2; if (R() < 0.6) { const e = R() < 0.5 ? -1 : 1; q.cs = clamp(s + e * 2.6, VS[0], VS[1]); q.co = o; q.ct = 0.7; } }
    if (q.ct < 0) { const l = !dr && this.L.find((e) => { if (e.kto || e.ziva) return false; const [, eo] = gyS(e.x, e.z); return eo < -71 && !this.H.some((w) => w !== q && !w.von && hypot2(w.h.x - e.x, w.h.z - e.z) < hypot2(h.x - e.x, h.z - e.z)); }); if (l) { const e = gyS(l.x, l.z); q.cs = e[0]; q.co = Math.min(-71.2, e[1]); q.ct = 0.25; if (hypot2(l.x - h.x, l.z - h.z) < 0.9) { l.kto = h; q.cd = 0.5 + R() * 0.9; } } else { q.cs = VS[0] + R() * (VS[1] - VS[0]); q.co = VO.z[0] + R() * (VO.z[1] - VO.z[0]); q.ct = 1.2 + R() * 2; } }
    const c = gy(q.cs, q.co), d = hypot2(c[0] - h.x, c[1] - h.z); if (d > 0.25) { h.v = damp(h.v, dr ? 1.7 : 3.1, 6, dt); h.yaw = Math.atan2(c[0] - h.x, c[1] - h.z); h.x += Math.sin(h.yaw) * h.v * dt; h.z += Math.cos(h.yaw) * h.v * dt; if (h.mode !== 'idle' && h.mode !== 'throw') h.set('idle'); } else { h.v = 0; h.yaw = Math.atan2(p.pos.x - h.x, p.pos.z - h.z); } h.y = 0.05;
  }
}

/* ------------------------------------------------------------------ pretláčanie lanom ------------------------------------------------------------------ */
/** lano medzi dvoma súpermi; k −1 až 1, kladné je hráčova strana */
export function lano(m: Run, A: P2, B: P2, y = 0.05) { const L = hypot2(B[0] - A[0], B[1] - A[1]) + 5, o = new THREE.Group(), r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, L, 7).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xcaa06a, roughness: 0.9 })), f = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.03), new THREE.MeshStandardMaterial({ color: 0xd8332c, roughness: 0.8 })); f.position.y = -0.12; o.add(r, f); const c: P2 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], a = Math.atan2(A[0] - B[0], A[1] - B[1]); rekvizita(m, o, c[0], c[1], a, y + 1); return { o, k: 0, posun(k: number) { this.k = k; o.position.x = c[0] + Math.sin(a) * k * 1.7; o.position.z = c[1] + Math.cos(a) * k * 1.7; } }; }

export { YM, dnu, vyber };
