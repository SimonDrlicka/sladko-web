import * as THREE from 'three';
import { g } from '../game/ctx';
import type { Run } from './core';
import { platno, pis } from './lupk';
import { TCH } from '../ui/touch';
import { Dom, HB, NP, PRIZ, PY, SCH, poschodie, type V3 } from './vecdom';
import { clamp, damp } from '../core/util';

/** Ďalekohľad pani Kukátkovej: okrúhly výrez s tromi priblíženiami, zápisník na okraji a vo finále plánik schodiska.
 *  Kreslí sa vo virtuálnych jednotkách, obrazovka je vždy 720 vysoká. */
const P = () => g.player, UHLY = [25, 10, 4.4], RUKA = '"Noteworthy","Segoe Print","Bradley Hand","Comic Sans MS","Dancing Script",cursive', PI2 = Math.PI * 2;
/** plátno umiestnené vo virtuálnych jednotkách a ostré aj na jemnej obrazovke */
export class Vrstva {
  k: CanvasRenderingContext2D; c: HTMLCanvasElement; off: () => void; w = 0; h = 0; private kl = '';
  constructor(m: Run, cls: string) { const q = platno(m, 4, 4, 'left:0;top:0;', cls); this.k = q.k; this.c = q.c; this.off = q.off; }
  /** umiestni plátno; vráti true, keď sa zmenila mierka a treba ho prekresliť */
  na(x: number, y: number, w: number, h: number, o = '') { const v = innerHeight / 720, s = v * Math.min(2, window.devicePixelRatio || 1), n = [x, y, w, h, s, o].map((q) => (typeof q === 'number' ? q.toFixed(2) : q)).join(); if (n === this.kl) return false; this.kl = n; this.w = w; this.h = h; this.c.width = Math.max(2, Math.round(w * s)); this.c.height = Math.max(2, Math.round(h * s)); this.c.style.cssText = `position:fixed;pointer-events:none;left:${x * v}px;top:${y * v}px;width:${w * v}px;height:${h * v}px;${o}`; this.k.setTransform(s, 0, 0, s, 0, 0); return true; }
  cist() { this.k.clearRect(0, 0, this.w, this.h); }
}

/* ------------------------------------------------------------------ zápisník ------------------------------------------------------------------ */
/** záznam: číslo, čo si myslí Kukátková, a čo je pravda; t a u je postup písania */
interface Zaznam { c: string; a: string; b: string; t: number; u: number }
/** Zväzok štrnásť. Kukátková píše modrou, Dano opravuje zelenou. */
export class Zosit {
  L: Zaznam[] = []; nadpis = 'Podozrivé osoby'; pod = 'zväzok 14'; skrt = 0; novy = ''; on = true; private v: Vrstva; private zmena = true; private r: [number, number, number, number] = [0, 0, 100, 100];
  constructor(m: Run) { this.v = new Vrstva(m, 'zosit'); m.clean(() => (this.on = false)); }
  pridaj(c: string, a: string) { this.L.push({ c, a, b: '', t: 0, u: 0 }); this.zmena = true; g.snd.play('swing', g.cam.position.x, g.cam.position.z, 0.25); }
  oprav(b: string) { const q = this.L[this.L.length - 1]; if (q) q.b = b; this.zmena = true; g.snd.play('swing', g.cam.position.x, g.cam.position.z, 0.25); }
  /** hotové záznamy po návrate na kontrolný bod */ daj(L: [string, string, string][]) { this.L = L.map(([c, a, b]) => ({ c, a, b, t: 1, u: b ? 1 : 0 })); this.zmena = true; }
  miesto(r: [number, number, number, number]) { this.r = r; }
  zavri() { this.on = false; this.v.off(); }
  ukaz(on: boolean) { if (on !== this.on) this.zmena = true; this.on = on; this.v.c.style.visibility = on ? 'visible' : 'hidden'; }
  tik(dt: number) {
    if (!this.on) return; let zije = this.zmena || this.v.na(...this.r, 'transform:rotate(-1.6deg);filter:drop-shadow(0 6px 14px #000a);'); if (this.novy && this.skrt < 1) { this.skrt = Math.min(1, this.skrt + dt * 0.7); zije = true; } for (const q of this.L) { if (q.t < 1) { q.t = Math.min(1, q.t + dt * 1.5); zije = true; } else if (q.b && q.u < 1) { q.u = Math.min(1, q.u + dt * 1.1); zije = true; } } if (!zije) return; this.zmena = false; this.kresli();
  }
  private kresli() {
    const k = this.v.k, w = this.v.w, h = this.v.h, vys = h < 200, r = vys ? 21 : 27, zac = vys ? 34 : 62; this.v.cist(); k.fillStyle = '#23406a'; k.beginPath(); k.roundRect(0, 0, w, h, 8); k.fill(); k.fillStyle = '#f7f1de'; k.beginPath(); k.roundRect(5, 4, w - 9, h - 8, 5); k.fill(); k.strokeStyle = 'rgba(70,110,170,.3)'; k.lineWidth = 1; for (let y = zac + r * 0.55; y < h - 8; y += r) { k.beginPath(); k.moveTo(6, y); k.lineTo(w - 6, y); k.stroke(); } k.strokeStyle = 'rgba(200,50,50,.42)'; k.beginPath(); k.moveTo(52, 5); k.lineTo(52, h - 5); k.stroke();
    const T = (s: string, x: number, y: number, v: number, c: string, kol = 1, al: CanvasTextAlign = 'left', mx = w - x - 10) => { k.save(); k.font = `700 ${v}px ${RUKA}`; k.textAlign = al; k.textBaseline = 'middle'; k.fillStyle = c; const d = Math.min(mx, k.measureText(s).width); if (kol < 1) { k.beginPath(); k.rect(x - 4, y - v, (d + 10) * kol, v * 2); k.clip(); } k.fillText(s, x, y, mx); k.restore(); return d; }, Q = (x: number, y: number, d: number, kol: number) => { if (kol <= 0) return; k.strokeStyle = '#c8322c'; k.lineWidth = 2.4; k.lineCap = 'round'; k.beginPath(); k.moveTo(x - 3, y + 2); k.quadraticCurveTo(x + d * kol * 0.5, y - 4, x + d * kol + 3, y + 1); k.stroke(); };
    const ny = vys ? 19 : 26, nd = T(this.nadpis, vys ? 60 : 60, ny, vys ? 17 : 21, '#7a2f3a'); Q(60, ny, nd, this.skrt * 1.6); if (this.novy) T(this.novy, vys ? 60 + nd + 12 : 60, vys ? ny : ny + 23, vys ? 17 : 21, '#1f7a4c', clamp(this.skrt * 2.4 - 1.4)); else if (!vys) T(this.pod, 60, 46, 14, '#8a7a5a');
    let y = zac + (this.novy && !vys ? 6 : 0) + 2; const N = Math.floor((h - y - 4) / r), riad = (q: Zaznam) => (q.b && !vys ? 2 : 1); let od = this.L.length, n = 0; while (od > 0 && n + riad(this.L[od - 1]) <= N) n += riad(this.L[--od]);
    for (const q of this.L.slice(od)) { T(q.c, 12, y, 17, '#a8443a', q.t * 2); const d = T(q.a, 60, y, vys ? 17 : 19, '#1f4f8a', q.t * 1.6 - 0.4, 'left', vys ? w * 0.42 : w - 70); if (q.b) { Q(60, y, d, clamp(q.u * 2)); if (vys) T(q.b, 60 + d + 14, y, 16, '#1f7a4c', clamp(q.u * 2 - 1)); else { y += r; T('→ ' + q.b, 66, y, 19, '#1f7a4c', clamp(q.u * 2 - 1)); } } y += r; }
  }
}

/* ------------------------------------------------------------------ ďalekohľad ------------------------------------------------------------------ */
export interface Ciel { /** bod vo svete */ p: () => V3; /** polomer v metroch */ r: number; /** najmenšie priblíženie: 0, 1 alebo 2 */ zoom?: number; /** koľko sekúnd treba udržať kríž */ drz?: number; /** po koľkých sekundách pomôže šípka */ sip?: number; /** prestane hľadať, keď vráti true */ dost?: () => boolean }
const T0 = new THREE.Vector3();
export class Okular {
  /** kam sa pozerá na fasáde */ u = 11; v = 16; private U = 11; private V = 16; /** priblíženie */ z = 0; private f = UHLY[0]; private mas: Vrstva; private nad: Vrstva; private W = 1280; private R = 338; on = true; zos: Zosit; /** rám okolo okna pod krížom */ ram = true; /** meno okna namiesto poradia */ meno: ((p: number, b: number) => string | null) | null = null; private ciel: Ciel | null = null; private kruh = 0; private cas = 0; /** krátky text pod krížom */ rada = ''; tras = 0; /** kam ukazuje šípka, keď ju zapne misia */ sipka: (() => V3) | null = null; /** okná, o ktorých sa dá len počuť: [bod, čo sa stane] */ private bokom: { p: () => V3; r: number; zoom: number; t: number; f: () => void }[] = []; ticho = 0; zamok = false; /** práve sa hovorí: drobnosti v oknách počkajú */ mlci: () => boolean = () => false; /** čo má hráč sledovať, keď to nie je pevný cieľ (pozerá sem skúšobný robot) */ stopa: (() => V3) | null = null;
  constructor(private m: Run, private d: Dom, public oko: V3, private skry: THREE.Object3D[] = []) {
    this.mas = new Vrstva(m, 'dal'); this.nad = new Vrstva(m, 'dal2'); this.zos = new Zosit(m); const p = P(); p.lock = true; p.cine = (dt: number) => this.snimka(dt); (g as any).kryt = 'dal'; (g as any).okular = this; Dom.ludia(true); for (const o of skry) o.visible = false; m.clean(() => this.off());
  }
  /** skočí pohľadom na miesto */ na(u: number, v: number, z = this.z) { this.u = this.U = u; this.v = this.V = v; this.z = z; this.f = UHLY[z]; }
  /** vzdialenosť oka od miesta na fasáde */ private dial() { const q = this.d.w(this.u, this.v, HB); return Math.hypot(q[0] - this.oko[0], q[1] - this.oko[1], q[2] - this.oko[2]); }
  private snimka(dt: number) {
    const I = g.input, c = g.cam, W = (720 * innerWidth) / Math.max(1, innerHeight); this.W = W; this.R = Math.min(338, W * 0.47); if (!g.freeze && !g.paused && !g.busy && !this.zamok) {
      const D = this.dial(), q = this.f / 62, [lx, ly] = I.look(dt); this.U = clamp(this.U + ((lx * 1.15 + I.moveX() * dt * 0.95) * q * D) / 0.86, -0.8, 22.9); this.V = clamp(this.V - (ly * 1.15 - I.moveY() * dt * 0.8) * q * D, 0.6, 35.6); const z0 = this.z; if (I.wheel) this.z = clamp(this.z - Math.sign(I.wheel), 0, 2); if (I.hit('Space')) this.z = (this.z + 1) % 3; if (I.hit('P5', 'P7')) this.z = Math.min(2, this.z + 1); if (I.hit('P4', 'P6')) this.z = Math.max(0, this.z - 1); if (this.z !== z0) g.snd.play('click', this.oko[0], this.oko[2], 0.35);
    } else I.look(dt);
    this.u = damp(this.u, this.U, 18, dt); this.v = damp(this.v, this.V, 18, dt); this.f = Math.exp(damp(Math.log(this.f), Math.log(UHLY[this.z]), 9, dt)); this.tras = damp(this.tras, 0, 1.5, dt); const n = (0.004 + this.tras * 0.05) * this.f * 0.12, b = this.d.w(this.u + (Math.sin(g.time * 1.7) + Math.sin(g.time * 2.9) * 0.6) * n + Math.sin(g.time * 39) * this.tras * 0.03, this.v + (Math.cos(g.time * 1.3) + Math.sin(g.time * 3.3) * 0.5) * n, HB);
    c.position.set(...this.oko); c.up.set(0, 1, 0); c.fov = (2 * Math.atan((Math.tan((this.f * Math.PI) / 360) * 360) / this.R) * 180) / Math.PI; c.updateProjectionMatrix(); c.lookAt(...b); c.updateMatrixWorld(); g.gfx.fx.blur = 0; if (P().h.visible) P().h.visible = false; for (const o of this.skry) if (o.visible) o.visible = false; this.kresli(); this.zos.miesto(this.panel()); this.zos.tik(dt); this.okolo(dt);
  }
  /** miesto na zápisník alebo plánik: vľavo vedľa kruhu, na mobile na výšku nad kruhom */
  panel(): [number, number, number, number] { const W = this.W, R = this.R, X = W / 2; if (W < 620) return [10, 82, W - 20, Math.max(96, 360 - R - 92)]; const w = Math.min(290, Math.max(214, X - R - 6)), x = Math.max(10, Math.min(X - R - w + 26, TCH ? 1e9 : 16)); return [x, TCH ? 154 : 128, w, TCH ? 280 : 384]; }
  /** bod vo virtuálnych jednotkách obrazovky */ private bod(p: V3): [number, number, boolean] { T0.set(...p).project(g.cam); return [this.W / 2 + (T0.x * this.W) / 2, 360 - T0.y * 360, T0.z < 1]; }
  /** ako ďaleko je bod od kríža; koľko z neho je jeho vlastný polomer */
  odch(p: V3, r: number) { const q = this.bod(p), D = Math.hypot(p[0] - this.oko[0], p[1] - this.oko[1], p[2] - this.oko[2]), rr = (r / D / Math.tan((this.f * Math.PI) / 360)) * this.R; return { e: q[2] ? Math.hypot(q[0] - this.W / 2, q[1] - 360) : 1e6, r: Math.max(30, rr), x: q[0], y: q[1] }; }
  /** je bod pod krížom? */ mieri(p: V3, r: number) { const q = this.odch(p, r); return q.e < q.r; }
  /** je bod v kruhu ďalekohľadu? */ vidi(p: V3, k = 1) { const q = this.odch(p, 0); return q.e < this.R * k; }
  /** kam na fasáde treba mieriť, aby bol v kríži tento bod vo svete */ cez(p: V3): [number, number] { const e = this.oko, o = this.d.w(0, 0, HB), a = this.d.w(1, 0, HB), U = [a[0] - o[0], a[2] - o[2]], N = [-U[1], U[0]], D = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], t = ((o[0] - e[0]) * N[0] + (o[2] - e[2]) * N[1]) / (D[0] * N[0] + D[2] * N[1]); return [(e[0] + D[0] * t - o[0]) * U[0] + (e[2] + D[2] * t - o[2]) * U[1], e[1] + D[1] * t - o[1]]; }
  /** okno pod krížom */ okno() { return this.d.kde(this.u, this.v); }

  private kresli() {
    const W = this.W, R = this.R, X = W / 2; if (this.mas.na(0, 0, W, 720)) { const k = this.mas.k; this.mas.cist(); k.fillStyle = '#050607'; k.fillRect(0, 0, W, 720); k.globalCompositeOperation = 'destination-out'; const G = k.createRadialGradient(X, 360, R * 0.9, X, 360, R); G.addColorStop(0, '#000'); G.addColorStop(0.6, 'rgba(0,0,0,.9)'); G.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = G; k.beginPath(); k.arc(X, 360, R, 0, PI2); k.fill(); k.globalCompositeOperation = 'source-over'; k.strokeStyle = '#8a6a2a'; k.lineWidth = 2; k.beginPath(); k.arc(X, 360, R + 3, 0, PI2); k.stroke(); k.strokeStyle = '#2c2416'; k.lineWidth = 7; k.beginPath(); k.arc(X, 360, R + 8, 0, PI2); k.stroke(); k.strokeStyle = 'rgba(10,12,14,.75)'; k.lineWidth = 1.5; const l = (a: number, b: number, c: number, d: number) => { k.beginPath(); k.moveTo(X + a * R, 360 + b * R); k.lineTo(X + c * R, 360 + d * R); k.stroke(); }; for (const e of [-1, 1]) { l(0, e * 0.99, 0, e * 0.13); l(e * 0.99, 0, e * 0.13, 0); k.lineWidth = 4; l(e * 0.99, 0, e * 0.8, 0); l(0, e * 0.99, 0, e * 0.8); k.lineWidth = 1.5; } }
    const S = R + 20, k = this.nad.k; this.nad.na(X - S, 360 - S, S * 2, S * 2); this.nad.cist(); if (g.freeze) return; const c = S; k.lineCap = 'round'; const q = this.okno();
    /* rám okna pod krížom */ if (this.ram && q && q[1] !== SCH && this.f > 6) { const [p, b] = q, iz = this.d.izba(p, b), o = this.d.okno(p, b), [a0, a1] = iz ? iz.u : [o[0] - 1.6, o[0] + 1.6], B = [[a0, 0.36], [a1, 0.36], [a1, 2.42], [a0, 2.42]].map(([u, v]) => this.bod(this.d.w(u, PRIZ + p * PY + v, HB))), L = 13; k.save(); k.beginPath(); k.arc(c, c, R - 4, 0, PI2); k.clip(); k.strokeStyle = 'rgba(255,214,92,.9)'; k.lineWidth = 2.6; B.forEach(([x, y], i) => { const x1 = x - X + S, y1 = y - 360 + S, sx = i === 0 || i === 3 ? 1 : -1, sy = i < 2 ? -1 : 1; k.beginPath(); k.moveTo(x1 + sx * L, y1); k.lineTo(x1, y1); k.lineTo(x1, y1 + sy * L); k.stroke(); }); k.restore(); }
    /* krížik a postup */ k.fillStyle = 'rgba(255,240,200,.95)'; k.beginPath(); k.arc(c, c, 2.4, 0, PI2); k.fill(); k.strokeStyle = 'rgba(10,12,14,.55)'; k.lineWidth = 6; k.beginPath(); k.arc(c, c, 34, 0, PI2); k.stroke(); k.strokeStyle = 'rgba(255,255,255,.55)'; k.lineWidth = 2; k.beginPath(); k.arc(c, c, 34, 0, PI2); k.stroke(); if (this.kruh > 0.01) { k.strokeStyle = '#f5c518'; k.lineWidth = 6; k.beginPath(); k.arc(c, c, 34, -Math.PI / 2, -Math.PI / 2 + PI2 * clamp(this.kruh)); k.stroke(); }
    /* šípka k cieľu */ const s = this.sipka?.() ?? (this.ciel && this.cas > (this.ciel.sip ?? 20) ? this.ciel.p() : null); if (s) { const o = this.odch(s, 0), dx = o.x - X, dy = o.y - 360, e = Math.hypot(dx, dy) || 1, pu = 0.75 + Math.sin(g.time * 6) * 0.25; k.fillStyle = `rgba(245,197,24,${pu})`; k.strokeStyle = 'rgba(0,0,0,.6)'; k.lineWidth = 2; if (e > R * 0.72) { k.save(); k.translate(c + (dx / e) * R * 0.86, c + (dy / e) * R * 0.86); k.rotate(Math.atan2(dy, dx)); k.beginPath(); k.moveTo(20, 0); k.lineTo(-12, -16); k.lineTo(-4, 0); k.lineTo(-12, 16); k.closePath(); k.fill(); k.stroke(); k.restore(); } else if (e > 40) { k.strokeStyle = `rgba(245,197,24,${pu})`; k.lineWidth = 3.5; k.beginPath(); k.arc(c + dx, c + dy, 26 + Math.sin(g.time * 6) * 4, 0, PI2); k.stroke(); } }
    /* kde som */ if (q) { const [p, b] = q, me = this.meno?.(p, b) ?? null, t = me ?? `${poschodie(p)} · ${b === SCH ? 'schodisko' : `${b < SCH ? b + 1 : b}. okno`}`; this.stitok(c, c - R * 0.82, t, me ? '#f5c518' : '#fff', R); } const rd = this.rada || (this.ciel && this.nizko() ? (TCH ? 'Priblíž: [BLIŽŠIE]' : 'Priblíž: kolieskom alebo medzerníkom') : ''); if (rd) this.stitok(c, this.W < 620 ? c - 58 : c + 74, rd, '#ffe9a0', R); /* priblíženie */ for (let i = 0; i < 3; i++) { k.fillStyle = i <= this.z ? '#f5c518' : 'rgba(255,255,255,.35)'; k.beginPath(); k.arc(c - 14 + i * 14, c - R * 0.82 + 25, 3.6, 0, PI2); k.fill(); }
  }
  private stitok(x: number, y: number, s: string, col: string, R: number) { const k = this.nad.k; k.font = '700 19px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif'; const w = Math.min(k.measureText(s).width + 26, R * 1.5); k.fillStyle = 'rgba(10,12,15,.78)'; k.beginPath(); k.roundRect(x - w / 2, y - 15, w, 30, 15); k.fill(); pis(k, s, x, y + 1, 19, col, 'center', 700, w - 18); }
  /** cieľ je pod krížom, ale obraz je ešte málo priblížený */ private nizko() { const q = this.ciel!; return this.z < (q.zoom ?? 0) && this.mieri(q.p(), q.r); }
  /** vráti sa, keď hráč cieľ nájde a chvíľu ho udrží v kríži */
  async najdi(c: Ciel) { this.ciel = c; this.kruh = this.cas = 0; let ok = false; await this.m.until((dt) => { if (g.freeze || g.busy) return false; this.cas += dt; if (c.dost?.()) return true; const v = this.z >= (c.zoom ?? 0) && this.mieri(c.p(), c.r); this.kruh = clamp(this.kruh + (v ? dt : -dt * 1.4) / (c.drz ?? 1.3)); return (ok = this.kruh >= 1); }); this.ciel = null; this.kruh = 0; if (ok) g.snd.ui('check'); return ok; }
  /** postup v krúžku kreslí misia sama */ postup(k: number) { this.kruh = k; }
  /** drobnosť v okne: keď si ju hráč všimne, niečo sa povie; len raz */
  vsimni(p: () => V3, r: number, zoom: number, f: () => void) { this.bokom.push({ p, r, zoom, t: 0, f }); }
  bezBokom() { this.bokom = []; }
  private okolo(dt: number) { this.ticho = Math.max(0, this.ticho - dt); if (this.ticho > 0 || g.busy || g.freeze || this.mlci()) return; for (const q of this.bokom) { q.t = this.z >= q.zoom && this.mieri(q.p(), q.r) ? q.t + dt : 0; if (q.t > 0.9) { this.bokom = this.bokom.filter((e) => e !== q); this.ticho = 6; q.f(); return; } } }
  off() { if (!this.on) return; this.on = false; this.mas.off(); this.nad.off(); this.zos.zavri(); for (const o of this.skry) o.visible = true; const p = P(); p.h.visible = true; p.cine = null; p.lock = false; Dom.ludia(false); if ((g as any).kryt === 'dal') (g as any).kryt = undefined; if ((g as any).okular === this) (g as any).okular = undefined; }
}

/* ------------------------------------------------------------------ plánik schodiska ------------------------------------------------------------------ */
export type Stav = 'doma' | 'ide' | 'stoji' | 'oddych';
/** sused vo finále: poschodie, kto to je, čo robí a ako dlho ešte */
export interface Hliadka { p: number; meno: string; stav: Stav; t: number; T: number }
const FARBA: Record<Stav, string> = { doma: '#5a6a7a', ide: '#f5c518', stoji: '#4ad07a', oddych: '#8a4a3a' };
/** Rez domom: kde je Slušný a kto stojí na schodoch. Na úzkej obrazovke leží naboku. */
export class Planik {
  private v: Vrstva; on = true; /** poloha Slušného v poschodiach a smer */ ja = 5; smer = -1; L: Hliadka[] = []; /** poschodie s odomknutým bytom */ byt = 7; /** koho sa teraz oplatí zavolať */ tip = 0;
  constructor(m: Run, private o: Okular) { (g as any).planik = this; this.v = new Vrstva(m, 'planik'); m.on('tick', () => this.on && !g.paused && this.kresli()); m.clean(() => (this.on = false)); }
  private kresli() {
    const r = this.o.panel(), lez = r[2] > r[3] * 1.4; this.v.na(...r); this.v.cist(); const k = this.v.k, w = this.v.w, h = this.v.h; if (g.freeze) return; k.fillStyle = '#12171ddd'; k.beginPath(); k.roundRect(0, 0, w, h, 10); k.fill(); const bl = Math.sin(g.time * 7) > 0;
    if (lez) { const a = (w - 16) / NP, y0 = 34; for (let p = 0; p < NP; p++) { const x = 8 + p * a; k.fillStyle = p === this.byt ? '#6a3f7a' : p % 2 ? '#232b34' : '#1c232b'; k.fillRect(x + 1, y0 - 6, a - 2, h - y0 - 2); pis(k, p ? String(p) : 'P', x + a / 2, 17, 16, p === this.byt ? '#f5c518' : '#c9d2da'); } for (const q of this.L) { const x = 8 + q.p * a + a / 2, y = h - 26; this.znak(k, x, y, q, 9); } const x = 8 + (this.ja + 0.5) * a; k.fillStyle = bl ? '#ff5a4a' : '#ffffff'; k.beginPath(); k.arc(x, y0 + 14, 8, 0, PI2); k.fill(); k.beginPath(); k.moveTo(x + this.smer * 17, y0 + 14); k.lineTo(x + this.smer * 9, y0 + 8); k.lineTo(x + this.smer * 9, y0 + 20); k.fill(); return; }
    const a = (h - 44) / NP; pis(k, 'SCHODISKO', w / 2, 18, 18, '#f5c518', 'center', 900); for (let p = 0; p < NP; p++) { const y = h - 10 - (p + 1) * a; k.fillStyle = p === this.byt ? '#6a3f7a' : p % 2 ? '#232b34' : '#1c232b'; k.fillRect(8, y + 1, w - 16, a - 2); pis(k, p ? String(p) : 'P', 24, y + a / 2 + 1, 17, p === this.byt ? '#f5c518' : '#c9d2da'); if (p === this.byt) pis(k, 'byt pani Kukátkovej', w - 16, y + a / 2 + 1, 14, '#e8c8f0', 'right', 700, w - 100); }
    for (const q of this.L) { const y = h - 10 - (q.p + 0.5) * a; this.znak(k, 84, y, q, Math.min(9, a * 0.36)); pis(k, q.meno, 100, y + 1, 15, q.stav === 'doma' ? '#c9d2da' : FARBA[q.stav], 'left', 700, w - 116); } const y = h - 10 - (this.ja + 0.5) * a; k.fillStyle = bl ? '#ff5a4a' : '#ffffff'; k.beginPath(); k.arc(54, y, 8, 0, PI2); k.fill(); k.beginPath(); k.moveTo(54, y - this.smer * 17); k.lineTo(48, y - this.smer * 9); k.lineTo(60, y - this.smer * 9); k.fill();
  }
  private znak(k: CanvasRenderingContext2D, x: number, y: number, q: Hliadka, r: number) { if (q.p === this.tip && q.stav === 'doma') { k.strokeStyle = `rgba(245,197,24,${0.55 + Math.sin(g.time * 8) * 0.45})`; k.lineWidth = 3; k.beginPath(); k.arc(x, y, r + 4 + Math.sin(g.time * 8) * 1.5, 0, PI2); k.stroke(); } k.fillStyle = FARBA[q.stav]; k.beginPath(); k.arc(x, y, r, 0, PI2); k.fill(); if (q.stav !== 'doma') { k.strokeStyle = '#fff'; k.lineWidth = 2.4; k.beginPath(); k.arc(x, y, r + 3, -Math.PI / 2, -Math.PI / 2 + PI2 * clamp(q.t / q.T)); k.stroke(); } }
  off() { this.on = false; this.v.off(); }
}
