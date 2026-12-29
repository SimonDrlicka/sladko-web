import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human } from '../actors/human';
import type { Run } from './core';
import { actor } from './ai';
import { solid } from './set';
import { Dobry, znak, type CielPsa, type Krok } from './dobry';
import { clamp, hypot2, wrapPi } from '../core/util';

/** Oplotený dvor, kam Dano nesmie a pes sa zmestí: cesty pomedzi prekážky, výhľad dozorcov, úkryty a prichytenie. */
export type P2 = [number, number];
/** prekážka: stred, polovičné rozmery a výška; pod = pes sa zmestí popod */
export interface Prek { u: number; v: number; a: number; b: number; h: number; pod?: boolean }
/** diera pod plotom; k = 0 v kratšej strane (u = ±HU), 1 v dlhšej (v = ±HV) */
export interface Diera { u: number; v: number; k: 0 | 1 }
const K = 0.5, P = () => g.player, iny = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export class Dvor {
  /** os u ide pozdĺž dvora, os v naprieč */ U: P2; V: P2; yaw: number; y: number; private nu: number; private nv: number; private ou: number; private ov: number; private mp: Uint8Array; private ml: Uint8Array;
  dozor: Stevard[] = []; ukryty: P2[] = []; pes!: Dobry; /** koľko ráz ho vyhnali */ chytili = 0; /** pes uteká von a povely nepočúva */ unik = false; onChyt: (s: Stevard) => void = () => {}; onVon: () => void = () => {}; /** počas strihu sa nič nehýbe */ stoj = false; /** pes sedí a tvári sa, že čaká: kto čaká, ten nie je podozrivý */ nevinny = false; /** ako rýchlo rastie podozrenie */ kP = 1; private zn: Znacky;
  constructor(public m: Run, public cx: number, public cz: number, u: P2, public HU: number, public HV: number, public prek: Prek[], public diery: Diera[]) {
    const l = Math.hypot(...u); this.U = [u[0] / l, u[1] / l]; this.V = [-this.U[1], this.U[0]]; this.yaw = Math.atan2(this.V[0], this.V[1]); this.y = town.height(cx, cz); this.ou = -HU - 14; this.ov = -HV - 14; this.nu = Math.round((2 * HU + 28) / K); this.nv = Math.round((2 * HV + 28) / K); this.mp = new Uint8Array(this.nu * this.nv); this.ml = new Uint8Array(this.nu * this.nv);
    for (let j = 0; j < this.nv; j++) for (let i = 0; i < this.nu; i++) { const a = this.ou + (i + 0.5) * K, b = this.ov + (j + 0.5) * K, q = j * this.nu + i, plot = (Math.abs(Math.abs(a) - HU) < 0.45 && Math.abs(b) < HV + 0.45) || (Math.abs(Math.abs(b) - HV) < 0.45 && Math.abs(a) < HU + 0.45); if (plot) { this.ml[q] = 1; if (!diery.some((d) => (d.k ? Math.abs(d.u - a) < 0.5 && Math.abs(d.v - b) < 0.8 : Math.abs(d.v - b) < 0.5 && Math.abs(d.u - a) < 0.8))) this.mp[q] = 1; } for (const o of prek) { const du = Math.abs(a - o.u) - o.a, dv = Math.abs(b - o.v) - o.b; if (du < 0.42 && dv < 0.42) this.ml[q] = 1; if (!o.pod && du < 0.24 && dv < 0.24) this.mp[q] = 1; } }
    this.zn = new Znacky(m); (g as any).dvor = this; m.on('tick', (dt: number) => this.tik(dt)); m.clean(() => { (g as any).dvor = null; for (const s of this.dozor) s.off(); this.dozor = []; });
  }
  /** miestne súradnice do sveta */ w(u: number, v: number): P2 { return [this.cx + this.U[0] * u + this.V[0] * v, this.cz + this.U[1] * u + this.V[1] * v]; }
  /** bod vo výške y pre kameru */ w3(u: number, v: number, y: number): [number, number, number] { const q = this.w(u, v); return [q[0], this.y + y, q[1]]; }
  /** svet do miestnych súradníc */ l(x: number, z: number): P2 { const a = x - this.cx, b = z - this.cz; return [a * this.U[0] + b * this.U[1], a * this.V[0] + b * this.V[1]]; }
  /** natočenie v smere (du, dv) */ smer(du: number, dv: number) { return Math.atan2(du * this.U[0] + dv * this.V[0], du * this.U[1] + dv * this.V[1]); }
  dnu(x: number, z: number, r = 0) { const [u, v] = this.l(x, z); return Math.abs(u) < this.HU - r && Math.abs(v) < this.HV - r; }
  /** pevné steny pre Dana: plot a prekážky; cez pletivo kamera prejde */
  steny(brana: P2) { const { HU, HV, m } = this, s = (u: number, v: number, a: number, b: number, h: number, low = true) => { const q = this.w(u, v); m.clean(solid(q[0], this.y + h / 2, q[1], a, h / 2, b, this.yaw, low)); }; for (const e of [-1, 1]) s(e * HU, 0, 0.08, HV, 2.8); s(0, HV, HU, 0.08, 2.8); const [a, b] = brana; s((-HU + a) / 2, -HV, (a + HU) / 2, 0.08, 2.8); s((b + HU) / 2, -HV, (HU - b) / 2, 0.08, 2.8); const q = this.w((a + b) / 2, -HV), off = solid(q[0], this.y + 1.4, q[1], (b - a) / 2, 1.4, 0.08, this.yaw, true); m.clean(off); for (const o of this.prek) s(o.u, o.v, o.a, o.b, o.h, false); return off; }

  /* ---------------- cesty ---------------- */
  private volne(M: Uint8Array, u: number, v: number) { const i = Math.floor((u - this.ou) / K), j = Math.floor((v - this.ov) / K); return i >= 0 && j >= 0 && i < this.nu && j < this.nv && !M[j * this.nu + i]; }
  private bunka(M: Uint8Array, u: number, v: number) { let b = -1, bd = 1e9; const i0 = clamp(Math.floor((u - this.ou) / K), 0, this.nu - 1), j0 = clamp(Math.floor((v - this.ov) / K), 0, this.nv - 1); if (!M[j0 * this.nu + i0]) return j0 * this.nu + i0; for (let r = 1; r < 9 && b < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = i0 + i, y = j0 + j; if (x < 0 || y < 0 || x >= this.nu || y >= this.nv || M[y * this.nu + x]) continue; const d = i * i + j * j; if (d < bd) { bd = d; b = y * this.nu + x; } } return b; }
  private rovno(M: Uint8Array, a: P2, b: P2) { const d = hypot2(a[0] - b[0], a[1] - b[1]), n = Math.ceil(d / 0.2); for (let i = 0; i <= n; i++) if (!this.volne(M, a[0] + ((b[0] - a[0]) * i) / Math.max(1, n), a[1] + ((b[1] - a[1]) * i) / Math.max(1, n))) return false; return true; }
  /** najkratšia cesta zo sveta do sveta; null = nedá sa */
  cesta(ax: number, az: number, bx: number, bz: number, pes = true): P2[] | null {
    const M = pes ? this.mp : this.ml, A = this.l(ax, az), B = this.l(bx, bz), s = this.bunka(M, ...A), e = this.bunka(M, ...B); if (s < 0 || e < 0) return null; const n = this.nu * this.nv, G = new Float32Array(n).fill(1e9), od = new Int32Array(n).fill(-1), hot = new Uint8Array(n), ex = e % this.nu, ey = (e / this.nu) | 0, H: [number, number][] = [], h = (q: number) => Math.hypot((q % this.nu) - ex, ((q / this.nu) | 0) - ey);
    const push = (f: number, q: number) => { H.push([f, q]); let i = H.length - 1; while (i) { const r = (i - 1) >> 1; if (H[r][0] <= H[i][0]) break; [H[r], H[i]] = [H[i], H[r]]; i = r; } }, pop = () => { const t = H[0], l = H.pop()!; if (H.length) { H[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return t[1]; };
    G[s] = 0; push(h(s), s); while (H.length) { const q = pop(); if (hot[q]) continue; hot[q] = 1; if (q === e) break; const x = q % this.nu, y = (q / this.nu) | 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= this.nu || Y >= this.nv) continue; const r = Y * this.nu + X; if (M[r] || hot[r] || (i && j && (M[y * this.nu + X] || M[Y * this.nu + x]))) continue; const c = G[q] + (i && j ? 1.4142 : 1); if (c < G[r]) { G[r] = c; od[r] = q; push(c + h(r), r); } } }
    if (!hot[e]) return null; const C: P2[] = []; for (let q = e; q >= 0; q = od[q]) C.push([this.ou + ((q % this.nu) + 0.5) * K, this.ov + (((q / this.nu) | 0) + 0.5) * K]); C.reverse(); if (this.volne(M, ...B)) C[C.length - 1] = B; const O: P2[] = []; let i = 0; while (i < C.length - 1) { let j = C.length - 1; while (j > i + 1 && !this.rovno(M, C[i], C[j])) j--; O.push(C[j]); i = j; } if (!O.length) O.push(B); return O.map((q) => this.w(...q));
  }
  /** cesta ako kroky psa; popod plot sa vždy plazí */
  trasa(ax: number, az: number, bx: number, bz: number, v = 5.8, plaz = false): Krok[] | null {
    const L = this.cesta(ax, az, bx, bz); if (!L) return null; const O: Krok[] = []; let a = this.l(ax, az); for (const q of L) { const b = this.l(...q); for (const [i, W] of [[0, this.HU], [1, this.HV]] as [0 | 1, number][]) for (const e of [-1, 1]) { const p = e * W, da = a[i] - p, db = b[i] - p; if (da * db >= 0) continue; const t = da / (da - db), x: P2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (Math.abs(x[1 - i]) > (i ? this.HU : this.HV)) continue; const d = this.diery.find((r) => r.k === i && Math.abs((i ? r.v : r.u) - p) < 0.6 && Math.abs((i ? r.u : r.v) - x[1 - i]) < 1.2), s = Math.sign(db), A: P2 = [0, 0], B: P2 = [0, 0]; A[i] = p - s * 0.85; B[i] = p + s * 0.85; A[1 - i] = B[1 - i] = d ? (i ? d.u : d.v) : x[1 - i]; O.push({ p: this.w(...A), v, plaz, r: 0.12 }, { p: this.w(...B), v: 1.7, plaz: true, r: 0.12 }); } O.push({ p: q, v, plaz }); a = b; } return O;
  }

  /* ---------------- výhľad ---------------- */
  /** ako ďaleko dovidí z bodu (u, v) v smere (du, dv) */
  luc(u: number, v: number, du: number, dv: number, R: number) { let t = R; for (const o of this.prek) { if (o.h < 0.95) continue; let a = 0, b = t, ok = true; for (const [p, d, c, r] of [[u, du, o.u, o.a], [v, dv, o.v, o.b]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(p - c) > r) { ok = false; break; } continue; } let x = (c - r - p) / d, y = (c + r - p) / d; if (x > y) [x, y] = [y, x]; a = Math.max(a, x); b = Math.min(b, y); if (a > b) { ok = false; break; } } if (ok && a > 0 && a < t) t = a; } for (const [p, d, W] of [[u, du, this.HU], [v, dv, this.HV]]) { if (Math.abs(p) < W && Math.abs(d) > 1e-6) t = Math.min(t, ((d > 0 ? W : -W) - p) / d); } return Math.max(0, t); }
  /** leží pes v úkryte? */
  get skryty() { const d = this.pes, q = this.l(d.x, d.z); return d.v < 0.4 && this.ukryty.some((h) => hypot2(h[0] - q[0], h[1] - q[1]) < 0.75); }
  /** kde ho niečo ruší: dozorcovia v dosluchu sa idú pozrieť */
  hluk(x: number, z: number) { for (const s of this.dozor) s.pocuj(x, z); }

  /* ---------------- ciele povelov ---------------- */
  /** úkryt, kam sa pes doplazí */
  ukryt(u: number, v: number, n: string, on?: () => boolean) { this.ukryty.push([u, v]); const [x, z] = this.w(u, v), c: CielPsa = { k: 3, x, z, n, r: 32, on: () => !this.unik && this.pes.d(x, z) > 0.8 && (!on || on()), f: (d) => { const t = this.trasa(d.x, d.z, x, z, 2.3, true); if (!t) return null; d.rob = 'nic'; return [...t, { f: () => { d.mod = 'lez'; } }]; } }; this.pes.ciele.push(c); this.zn.daj(c); return c; }
  /** miesto na oňuchanie alebo vec na prinesenie */
  ciel(k: 0 | 1, u: number, v: number, n: string, on: () => boolean, f: (d: Dobry) => Krok[], h = 1.7) { const [x, z] = this.w(u, v), c: CielPsa = { k, x, z, n, r: 32, on: () => !this.unik && on(), f: (d) => { const t = this.trasa(d.x, d.z, x, z, k ? 6.2 : 3.6); if (!t) return null; d.rob = 'nic'; return [...t, ...f(d)]; } }; this.pes.ciele.push(c); this.zn.daj(c, h); return c; }
  /** dobehne k Danovi, aj keď sa Dano medzitým pohne */
  domov(f: () => void, v = 6.2) { const d = this.pes, p = P().pos, t = this.trasa(d.x, d.z, p.x, p.z, v) ?? []; d.rob = 'nic'; d.daj([...t, { f: () => { if (d.d(P().pos.x, P().pos.z) > 2.8) this.domov(f, v); else { d.v = 0; f(); } } }]); }
  /** písknutie: štekanie láka, k nohe ho privolá aj spoza plota */
  povel(k: number): boolean { const d = this.pes; if (this.unik) { d.ukaz('…'); return true; } if (k === 2) { d.daj([{ stek: 3 }]); d.ukaz('!', 0.7); this.m.wait(0.55).then(() => this.hluk(d.x, d.z)).catch(() => {}); return true; } if (k < 0) { this.domov(() => { d.rob = 'za'; d.rad = 1.2; }); return true; } return false; }
  /** dozorca psa zbadal: beží von a Dano ho musí poslať znova */
  chyt(s: Stevard) {
    if (this.unik) return; this.unik = true; this.chytili++; const d = this.pes; for (const q of this.dozor) q.pod = 0; g.snd.play('pistalka', s.h.x, s.h.z, 0.9); s.honi(); d.ukaz('!', 1); d.stekni(0.8); this.onChyt(s); this.domov(() => { this.unik = false; d.rob = 'za'; d.mod = 'sed'; d.ukaz('…', 2); this.onVon(); }, 8.2);
  }
  private tik(dt: number) { const d = this.pes; if (!d || g.freeze || this.stoj) { for (const s of this.dozor) s.kresli(); return; } for (const s of this.dozor) s.update(dt); this.zn.tik(d); }
}

/* ------------------------------------------------------------------ dozorca ------------------------------------------------------------------ */
const NK = 26;
export class Stevard {
  h: Human; stav: 'obch' | 'pocul' | 'ide' | 'hlada' | 'spat' | 'honi' = 'obch'; /** podozrenie 0–1 */ pod = 0; /** pozerá do roboty a nevidí */ slepy = false; hluchy = false; R = 10.5; A = 0.6; sluch = 19; /** čo povie, keď niečo počuje, keď nič nenájde a keď psa zbadá */ reci: [string[], string[], string[]] = [[], [], []]; private i = 0; private t = 0; private L: P2[] = []; private kuz: THREE.Mesh; private zn: THREE.Mesh; private znT = 0; private ph = Math.random() * 6; private y0: number; private hv = 0;
  /** way: miestne body obchôdzky a koľko sekúnd na nich postojí; jediný bod = stojí tam a pozerá smerom yaw */
  constructor(public D: Dvor, public id: string, public way: [number, number, number?][], yaw?: number, private md: 'idle' | 'work' = 'idle') {
    const q = D.w(way[0][0], way[0][1]); this.y0 = yaw ?? 0; this.h = actor(D.m, id, q[0], q[1], this.y0, md); this.h.ai.kind = 'free'; this.h.ai.mute = true; this.i = way.length > 1 ? 1 : 0; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NK + 2) * 3), 3)); const ix: number[] = []; for (let i = 0; i < NK; i++) ix.push(0, i + 1, i + 2); G.setIndex(ix); this.kuz = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ color: 0xf5c518, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.kuz.frustumCulled = false; this.kuz.renderOrder = 6;
    this.zn = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); this.zn.visible = false; this.zn.renderOrder = 26; g.gfx.scene.add(this.kuz, this.zn); g.hud.blips.set('m:st' + id, { x: 0, z: 0, c: '#e0523f', ref: () => [this.h.x, this.h.z], cone: () => (this.slepy ? null : [this.h.yaw, this.R, this.A]) }); D.dozor.push(this);
  }
  /** nová obchôdzka od bodu i */ reset(i = 0) { this.i = i % this.way.length; this.L = []; this.stav = 'obch'; this.t = 0; this.pod = 0; const w = this.way[(i + this.way.length - 1) % this.way.length], q = this.D.w(w[0], w[1]); this.h.x = q[0]; this.h.z = q[1]; }
  /** iné stanovište: kam pozerá a čo pri tom robí */ zmen(yaw: number, md: 'idle' | 'work') { this.y0 = yaw; this.md = md; this.i = 0; this.L = []; this.stav = 'obch'; this.pod = 0; this.h.yaw = yaw; this.h.set(md); }
  off() { for (const q of [this.kuz, this.zn]) { q.removeFromParent(); q.geometry.dispose(); (q.material as THREE.Material).dispose(); } g.hud.blips.delete('m:st' + this.id); }
  ukaz(s: '!' | '?', t = 1.6) { const m = this.zn.material as THREE.MeshBasicMaterial; m.map = znak(s); m.needsUpdate = true; this.znT = t; }
  private rec(i: number) { const L = this.reci[i]; if (L.length && this.hv <= 0) { this.hv = 2.5; const t = iny(L); g.peds.say(this.h, t, true); } }
  pocuj(x: number, z: number) { if (this.hluchy || this.stav === 'honi') return; const d = hypot2(this.h.x - x, this.h.z - z); if (d > this.sluch) return; this.L = this.D.cesta(this.h.x, this.h.z, x, z, false) ?? []; this.stav = 'pocul'; this.t = 0.45; this.h.v = 0; this.ukaz('?', 2.4); this.rec(0); this.y1 = Math.atan2(x - this.h.x, z - this.h.z); if (this.h.mode !== 'idle') this.h.set('idle'); } private y1 = 0;
  honi() { const d = this.D.pes; this.stav = 'honi'; this.t = 0; this.L = this.D.cesta(this.h.x, this.h.z, d.x, d.z, false) ?? []; if (this.h.mode !== 'idle') this.h.set('idle'); this.ukaz('!', 1.8); this.hv = 0; this.rec(2); }
  /** krok po ceste; true = je na konci */
  private chod(v: number, dt: number) { const q = this.L[0]; if (!q) { this.h.v = 0; return true; } if (g.peds.move(this.h, q[0], q[1], v, dt, false) < 0.35) this.L.shift(); return !this.L.length; }
  private toc(y: number, dt: number, v = 5) { this.h.yaw += wrapPi(y - this.h.yaw) * Math.min(1, dt * v); }
  update(dt: number) {
    const { h, D } = this, d = D.pes; this.t += dt; this.hv -= dt; this.ph += dt;
    if (this.stav === 'obch') { const w = this.way[this.i]; if (this.way.length < 2) { const q = D.w(w[0], w[1]); if (hypot2(h.x - q[0], h.z - q[1]) > 0.3) g.peds.move(h, q[0], q[1], 1.3, dt, false); else { h.v = 0; if (h.mode !== this.md) h.set(this.md); this.toc(this.y0 + (this.slepy ? 0 : Math.sin(this.ph * 0.55) * 0.42), dt, 3); } } else if (this.L.length || this.t < 0) { if (this.t >= 0 && this.chod(1.3, dt)) { this.t = -(w[2] ?? 0) - 0.01; this.i = (this.i + 1) % this.way.length; } else if (this.t < 0) { h.v = 0; } } else { const q = D.w(w[0], w[1]); this.L = D.cesta(h.x, h.z, q[0], q[1], false) ?? [q]; } }
    else if (this.stav === 'pocul') { this.toc(this.y1, dt, 7); if (this.t > 1.1) { this.stav = 'ide'; this.t = 0; } }
    else if (this.stav === 'ide') { if (this.chod(2.3, dt) || this.t > 16) { this.stav = 'hlada'; this.t = 0; this.y1 = h.yaw; } }
    else if (this.stav === 'hlada') { h.v = 0; this.toc(this.y1 + Math.sin(this.t * 2.1) * 1.15, dt, 4); if (this.t > 3.4) { this.rec(1); this.spat(); } }
    else if (this.stav === 'honi') { const r = this.L.length ? this.chod(4.4, dt) : true; if (r || !D.unik || this.t > 5) { this.spat(); } }
    else if (this.chod(1.55, dt)) { this.stav = 'obch'; this.t = 0; }
    /* čo vidí */ const x = d.x - h.x, z = d.z - h.z, L = hypot2(x, z), pl = d.mod === 'plaz' || d.mod === 'lez', R = pl ? 4.8 : this.R; let vidi = false; if (!this.slepy && !D.unik && !D.nevinny && D.dnu(d.x, d.z, 0.1)) { const a = Math.abs(wrapPi(Math.atan2(x, z) - h.yaw)); if (L < 1.35) { vidi = true; this.pod = 1; } else if (!D.skryty && L < R && a < this.A) { const [u, v] = D.l(h.x, h.z), [p, q] = D.l(d.x, d.z), k = D.luc(u, v, (p - u) / L, (q - v) / L, L + 0.1); vidi = k > L - 0.15; } if (vidi) { this.pod = clamp(this.pod + dt * (pl ? 0.95 : 1.75) * D.kP * (1.5 - L / R)); if (this.znT <= 0) this.ukaz('?', 0.6); if (this.pod >= 1) D.chyt(this); } } if (!vidi) this.pod = Math.max(0, this.pod - dt * 0.4); this.kresli();
    if ((this.znT -= dt) > 0) { this.zn.visible = true; this.zn.position.set(h.x, h.y + 2.35, h.z); this.zn.quaternion.copy(g.cam.quaternion); } else this.zn.visible = false;
  }
  private spat() { const w = this.way[this.i], q = this.D.w(w[0], w[1]); this.L = this.D.cesta(this.h.x, this.h.z, q[0], q[1], false) ?? []; this.stav = 'spat'; this.t = 0; }
  /** kužeľ výhľadu na zemi, orezaný o prekážky */
  kresli() { const { h, D } = this, k = this.kuz; k.visible = !this.slepy && h.visible; if (!k.visible) return; const a = k.geometry.attributes.position as THREE.BufferAttribute, [u, v] = D.l(h.x, h.z), y = D.y + 0.07; a.setXYZ(0, h.x, y, h.z); for (let i = 0; i <= NK; i++) { const w = h.yaw - this.A + (2 * this.A * i) / NK, s = Math.sin(w), c = Math.cos(w), du = s * D.U[0] + c * D.U[1], dv = s * D.V[0] + c * D.V[1], t = D.luc(u, v, du, dv, this.R); a.setXYZ(i + 1, h.x + s * t, y, h.z + c * t); } a.needsUpdate = true; const m = k.material as THREE.MeshBasicMaterial; m.color.setHex(0xf5c518).lerp(CERV, this.pod); m.opacity = 0.26 + this.pod * 0.24; }
}
const CERV = new THREE.Color(0xe02a1a);

/* ------------------------------------------------------------------ značky cieľov ------------------------------------------------------------------ */
const FAR = ['#f0b429', '#3f9a4a', '#c8501c', '#2f6b9c'], NAZ = ['HĽADAJ', 'PRINES', 'ŠTEKAJ', 'PODLEZ'];
const tab = (k: number) => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d')!; x.fillStyle = FAR[k]; x.beginPath(); x.roundRect(6, 6, 244, 64, 20); x.fill(); x.beginPath(); x.moveTo(112, 68); x.lineTo(144, 68); x.lineTo(128, 92); x.fill(); x.fillStyle = '#fff'; x.font = '900 42px "Avenir Next Condensed","Arial Narrow",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(NAZ[k], 128, 40, 226); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
/** menovky povelov nad cieľmi: tá, na ktorú sa Dano pozerá, je väčšia */
class Znacky {
  private L: { c: CielPsa; s: THREE.Sprite; h: number }[] = []; private T: THREE.Texture[] = []; private lab: THREE.Sprite;
  constructor(m: Run) { this.T = [0, 1, 2, 3].map(tab); const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d')!; x.fillStyle = '#d9a24c'; x.strokeStyle = '#17191b'; x.lineWidth = 6; x.beginPath(); x.arc(48, 40, 34, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(34, 70); x.lineTo(62, 70); x.lineTo(48, 92); x.fill(); x.stroke(); x.fillStyle = '#17191b'; x.beginPath(); x.ellipse(48, 50, 13, 10, 0, 0, 7); x.fill(); for (const [a, b] of [[31, 37], [42, 26], [55, 26], [66, 37]]) { x.beginPath(); x.ellipse(a, b, 5.5, 7.5, 0, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.T.push(t); this.lab = this.novy(t); m.clean(() => { for (const q of [...this.L.map((l) => l.s), this.lab]) { q.removeFromParent(); q.material.dispose(); } for (const q of this.T) q.dispose(); this.L = []; }); m.on('tick', () => { if (g.freeze) { for (const q of this.L) q.s.visible = false; this.lab.visible = false; } }); }
  private novy(t: THREE.Texture) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.renderOrder = 28; s.visible = false; g.gfx.scene.add(s); return s; }
  daj(c: CielPsa, h = 1.05) { this.L.push({ c, s: this.novy(this.T[c.k]), h }); }
  tik(d: Dobry) { const p = P().pos, on = d.sluzi && P().st === 'foot', B = on ? [0, 1, 3].map((k) => d.ciel(k)) : [], cp = g.cam.position, f = Math.tan((g.cam.fov * Math.PI) / 360); for (const q of this.L) { const D = hypot2(q.c.x - p.x, q.c.z - p.z), v = on && D < 34 && (!q.c.on || q.c.on()); q.s.visible = v; if (!v) continue; const b = B.includes(q.c), r = Math.hypot(q.c.x - cp.x, q.c.z - cp.z) * f, w = r * (b ? 0.2 : 0.115); q.s.scale.set(w, w * 0.375, 1); q.s.position.set(q.c.x, d.y + q.h + w * 0.2, q.c.z); q.s.material.opacity = b ? 1 : 0.62; }
    /* labka nad psom, keď je ďaleko */ const D = hypot2(d.x - cp.x, d.z - cp.z), v = on && d.d(p.x, p.z) > 5; this.lab.visible = v; if (v) { const w = D * f * 0.085; this.lab.scale.set(w, w, 1); this.lab.position.set(d.x, d.y + 0.75 + w * 0.5, d.z); } }
}
