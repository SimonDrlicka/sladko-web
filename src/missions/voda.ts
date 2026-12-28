import * as THREE from 'three';
import { g } from '../game/ctx';
import { HJ, MOLA, STLPY, odBrehu, odKraja } from '../core/jaz';
import { Lod, kurz } from '../veh/lode';
import type { Human } from '../actors/human';
import { Marker, type Run } from './core';
import { postav } from './galset';
import { boja } from './sncset';
import { clamp, damp, hypot2, wrapPi } from '../core/util';

/** Pomôcky pre misie na vode: ciele, bránky z bójí, súperi, prenasledovatelia a hliadky so svetlometom. */
export type P2 = [number, number];
const P = () => g.player; let cislo = 1;
/** cieľ na vode: stĺp svetla na hladine a značka na mape, bez navigácie po cestách */
export function ciel(m: Run, x: number, z: number, r = 5, h = 5, name = 'Cieľ') { m.goal(x, z, r, h, name); g.hud.guide(null); }
/** dopláva na miesto; lod = treba prísť na člne, stop = treba pribrzdiť */
export async function plav(m: Run, x: number, z: number, o: { r?: number; h?: number; text?: string; lod?: boolean; stop?: boolean; name?: string; also?: () => boolean } = {}) {
  const r = o.r ?? 7; if (o.text) m.obj(o.text); ciel(m, x, z, r, o.h ?? 5, o.name); let va = 0; await m.until((dt) => { const p = P(); va -= dt; if (hypot2(p.pos.x - x, p.pos.z - z) > r + (p.lod ? 1.2 : 0)) return false; if (o.lod && !p.lod) { if (va < 0) { va = 6; g.hud.toast('Treba prísť na člne.'); } return false; } if (o.stop && p.lod && Math.abs(p.lod.u) > 3) { if (va < 0) { va = 5; g.hud.toast('Priplávaj pomaly.'); } return false; } return !o.also || o.also(); }); m.nogoal(); if (o.text) m.obj(''); g.snd.ui('check');
}
/** čln misie; keď v ňom hráč na konci sedí, ostane mu */
export function cln(m: Run, id: string, x: number, z: number, yaw: number, o: { farba?: number; tag?: string; blip?: string; c?: string } = {}) {
  const L = g.lode.daj(id, x, z, yaw, { farba: o.farba, tag: o.tag, drz: true }), k = 'm:w' + cislo++; if (o.blip) g.hud.blips.set(k, { x, z, c: o.c ?? '#4aa3e0', name: o.blip, far: true, big: true, ref: () => (P().lod === L ? null : [L.x, L.z]) });
  m.clean(() => { g.hud.blips.delete(k); if (P().lod === L) { L.drz = false; L.tag = ''; } else g.lode.zober(L); }); return L;
}
/** počká, kým hráč nastúpi do člna */
export async function nastup(m: Run, L: Lod, text = 'Nastúp do člna *[F]*') { m.obj(text); await m.until(() => P().lod === L); m.obj(''); }
/** vyzdvihne hráča z vody alebo z brehu rovno na čln (pri strihu) */
export function naLod(L: Lod) { const p = P(); if (p.lod && p.lod !== L) p.vystup(true); if (p.car) p.leave(true); if (p.lod !== L) p.nastup(L); }

/* ------------------------------------------------------------------ dráha ------------------------------------------------------------------ */
/** hladká krivka cez body; s = vzdialenosť od začiatku */
export class Draha {
  X: number[] = []; Z: number[] = []; S: number[] = []; dlzka = 0;
  constructor(public B: P2[], public kruh = false) { const c = new THREE.CatmullRomCurve3(B.map((b) => new THREE.Vector3(b[0], 0, b[1])), kruh, 'centripetal'), L = c.getLength(), n = Math.max(8, Math.round(L / 4)), v = new THREE.Vector3(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, v); this.X.push(v.x); this.Z.push(v.z); this.S.push((L * i) / n); } this.dlzka = L; }
  /** bod, smer dopredu */
  at(s: number): [number, number, number, number] { const L = this.dlzka; s = this.kruh ? ((s % L) + L) % L : clamp(s, 0, L); const n = this.X.length - 1, f = (s / L) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, dx = this.X[i + 1] - this.X[i], dz = this.Z[i + 1] - this.Z[i], l = hypot2(dx, dz) || 1; return [this.X[i] + dx * k, this.Z[i] + dz * k, dx / l, dz / l]; }
  /** najbližšie miesto na dráhe blízko s0 (bez s0 hľadá všade) */
  kde(x: number, z: number, s0?: number, okno = 60): number { if (this.kruh && s0 !== undefined) s0 = ((s0 % this.dlzka) + this.dlzka) % this.dlzka; let b = 1e9, r = s0 ?? 0; for (let i = 0; i < this.X.length; i++) { if (s0 !== undefined) { let d = Math.abs(this.S[i] - s0); if (this.kruh) d = Math.min(d, this.dlzka - d); if (d > okno) continue; } const q = hypot2(this.X[i] - x, this.Z[i] - z); if (q < b) { b = q; r = this.S[i]; } } return r; }
}
/** poradie na ukazovateli: zmení sa, až keď nové vydrží chvíľu; bok po boku by inak blikalo */
export const ustal = (s = 0.6) => { let u = 0, t = 0; return (v: number, dt: number) => { if (!u || v === u) { u = v; t = 0; } else if ((t += dt) > s) { u = v; t = 0; } return u; }; };
/** je medzi dvoma bodmi voľná voda? */
export function volno(ax: number, az: number, bx: number, bz: number, m = 3) { const l = hypot2(bx - ax, bz - az), n = Math.ceil(l / 7); for (let i = 1; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; if (odBrehu(x, z) < m) return false; for (const q of MOLA) { if (Math.abs(q[0] - x) > 40 || Math.abs(q[1] - z) > 40) continue; const ex = q[2] - q[0], ez = q[3] - q[1], f = clamp(((x - q[0]) * ex + (z - q[1]) * ez) / (ex * ex + ez * ez || 1)); if (hypot2(x - q[0] - ex * f, z - q[1] - ez * f) < q[4] + 2) return false; } } return true; }
/** kurz k bodu, ktorý sa vyhne brehu a mólam */
export function ved(L: Lod, x: number, z: number, v: number) {
  const a0 = Math.atan2(x - L.x, z - L.z), d = hypot2(x - L.x, z - L.z), D = Math.min(d, 9 + Math.abs(L.u) * 1.1); let a = a0; for (const q of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45, 1.9, -1.9]) { a = a0 + q; if (volno(L.x, L.z, L.x + Math.sin(a) * D, L.z + Math.cos(a) * D, 2.6)) break; if (q === -1.9) { const k = odKraja(L.x, L.z); a = Math.atan2(k[0], k[1]); } }
  kurz(L, L.x + Math.sin(a) * D, L.z + Math.cos(a) * D, v); return d;
}

/* ------------------------------------------------------------------ bránky ------------------------------------------------------------------ */
/** Trať z bránok: červená bója vľavo, zelená vpravo. Bránku treba preplávať v poradí; vynechaná sa len započíta. Pri viacerých kolách (kol) sa bránky opakujú. */
export class Trat {
  i = 0; ok = 0; min = 0; private mk = new Marker(0xffb80d); private K: { a: THREE.Object3D; b: THREE.Object3D; q: [number, number, number][]; x: number; z: number; w: number; yaw: number; s: number }[] = []; private t = 0; /** zavolá sa po bránke: true = prešiel, false = minul */ na: ((ok: boolean, i: number) => void) | null = null; private off: () => void; private kol = 1;
  constructor(public m: Run, B: [number, number, number, number?][], o: { pevne?: boolean; kol?: number } = {}) {
    this.kol = o.kol ?? 1; const F: (() => void)[] = []; B.forEach(([x, z, yaw, w = 5], i) => { const c = Math.cos(yaw), s = Math.sin(yaw), A: [number, number, number] = [x + c * w, z - s * w, 0.5], C: [number, number, number] = [x - c * w, z + s * w, 0.5], a = boja(0xd8322c, String(i + 1)), b = boja(0x2f9a4a, String(i + 1)); a.rotation.y = b.rotation.y = yaw; F.push(postav(a, A[0], A[1], yaw, HJ), postav(b, C[0], C[1], yaw, HJ)); if (o.pevne !== false) STLPY.push(A, C); this.K.push({ a, b, q: [A, C], x, z, w, yaw, s: 1 }); });
    let on = true; this.off = () => { if (!on) return; on = false; for (const f of F) f(); for (const k of this.K) for (const q of k.q) { const i = STLPY.indexOf(q); if (i >= 0) STLPY.splice(i, 1); } this.mk.del(); g.hud.blips.delete('m:trat'); }; m.clean(this.off); m.on('tick', (dt: number) => { if (on) this.tik(dt); }); g.hud.blips.set('m:trat', { x: 0, z: 0, c: '#f5c518', big: true, far: true, name: 'Bránka', ref: () => { const k = this.dalsia; return on && k ? [k.x, k.z] : null; } }); this.svieti();
  }
  get n() { return this.K.length * this.kol; } get dalsia() { return this.i < this.n ? this.K[this.i % this.K.length] : undefined; } koniec() { this.off(); }
  private svieti() { const k = this.dalsia; if (k) this.mk.set(k.x, k.z, k.w * 0.92, 2.6, HJ); else this.mk.hide(); }
  private tik(dt: number) {
    this.t += dt; this.mk.mat.uniforms.t.value += dt; for (const k of this.K) for (const [o, j] of [[k.a, 0], [k.b, 1]] as [THREE.Object3D, number][]) { const q = k.q[j]; o.position.y = HJ + Math.sin(this.t * 1.4 + q[0]) * 0.06; o.rotation.z = Math.sin(this.t * 1.1 + q[1]) * 0.07; }
    const k = this.dalsia, p = P().pos; if (!k || g.freeze) return; const s = Math.sin(k.yaw), c = Math.cos(k.yaw), dx = p.x - k.x, dz = p.z - k.z, S = dx * s + dz * c, q = Math.abs(dx * c - dz * s), D = hypot2(dx, dz); if (k.s < 0 && S >= 0 && D < 45) { const ok = q < k.w + 0.9; this.i++; if (ok) this.ok++; else this.min++; g.snd.ui(ok ? 'check' : 'tick'); if (ok && this.kol < 2) for (const o of [k.a, k.b]) o.traverse((x) => { const mt = (x as THREE.Mesh).material as THREE.MeshStandardMaterial; if (mt?.emissive) { mt.emissive.setHex(0x3a3a1a); } }); this.svieti(); this.na?.(ok, this.i - 1); } k.s = S;
  }
}

/* ------------------------------------------------------------------ súperi ------------------------------------------------------------------ */
/** Súper na trati: drží sa dráhy, tempo prispôsobuje hráčovi (guma) a pred vodcom nepodvádza. */
export class Super {
  s: number; /** posun do strany od dráhy */ bok: number; /** koľko metrov smie viesť pred hráčom, kým spomalí */ private zas = 0; private cuv = 0; ciel = false; private bk = 0; private nb = 0;
  constructor(public m: Run, public L: Lod, public D: Draha, public v: number, o: { s?: number; bok?: number; meno?: string } = {}) { this.s = o.s ?? D.kde(L.x, L.z); this.bok = o.bok ?? 0; this.bk = this.bok; L.ai = (_l, dt) => this.tik(dt); m.clean(() => { L.ai = null; }); }
  /** hráčova poloha na dráhe, nastavuje ju pretek */ static hrac = 0;
  tik(dt: number) {
    const L = this.L, D = this.D; let s = D.kde(L.x, L.z, this.s, 40); if (D.kruh) { while (s < this.s - D.dlzka / 2) s += D.dlzka; while (s > this.s + D.dlzka / 2) s -= D.dlzka; } this.s = Math.max(this.s - 6, s); const k = this.s - Super.hrac, v = this.ciel ? 6 : this.v * clamp(1 - k * 0.0042, 0.74, 1.13); if ((this.nb -= dt) < 0) { this.nb = 2.5 + Math.random() * 3; this.bk = this.bok + (Math.random() - 0.5) * 5; }
    const q = D.at(this.s + 8 + Math.abs(L.u) * 0.75); let x = q[0] + q[3] * this.bk, z = q[1] - q[2] * this.bk; if (odBrehu(x, z) < 4) { x = q[0]; z = q[1]; } if (Math.abs(L.u) < 1.2 && !L.stoj) { if ((this.zas += dt) > 2.2) this.cuv = 1.3; } else this.zas = 0; if (this.cuv > 0) { this.cuv -= dt; L.plyn = -0.6; L.kor = 0.7; return; } kurz(L, x, z, v); /* rýchlejšie než motor sa dá len s turbom, súperovi preto nedôjde */ L.turbo = v > 14.6 && !this.ciel; if (L.turbo) L.tur = Math.max(L.tur, 0.4);
  }
}

/* ------------------------------------------------------------------ prenasledovateľ ------------------------------------------------------------------ */
/** Čln, ktorý ide po hráčovi: kde hráča nevidí, ide po jeho stope. */
export class Lovec {
  dist = 99; hotovy = false; private zas = 0; private cuv = 0; private t = 0; static stopa: P2[] = []; private static kto: Run | null = null;
  constructor(public m: Run, public L: Lod, public max = 16, public o: { /** vzdialenosť, na ktorú sa drží */ drz?: number; hlas?: () => void } = {}) {
    if (Lovec.kto !== m) { Lovec.kto = m; Lovec.stopa = []; let n = 0; m.on('tick', (dt: number) => { if ((n -= dt) < 0) { n = 0.4; const p = P().pos, S = Lovec.stopa, l = S[S.length - 1]; if (!l || hypot2(l[0] - p.x, l[1] - p.z) > 7) { S.push([p.x, p.z]); if (S.length > 90) S.shift(); } } }); }
    const k = 'm:lov' + L.id; L.ai = (_l, dt) => this.tik(dt); g.hud.blips.set(k, { x: 0, z: 0, c: '#e0523f', far: true, ref: () => (this.hotovy ? null : [L.x, L.z]) }); m.clean(() => { g.hud.blips.delete(k); L.ai = null; });
  }
  /** vyradí ho: čln zastane a dymí */
  stop(preco = '') { if (this.hotovy) return; this.hotovy = true; this.L.hp = Math.min(this.L.hp, 0.2); void preco; }
  tik(dt: number) {
    const L = this.L, p = P().pos, v = P().lod?.u ?? 1.5; this.t += dt; this.dist = hypot2(p.x - L.x, p.z - L.z); if (this.hotovy) { L.plyn = 0; L.kor = 0.3; return; } if (L.hp <= 0) this.stop();
    const vid = volno(L.x, L.z, p.x, p.z, 2); let x = p.x, z = p.z; if (vid) { const pr = clamp(this.dist / 22) * 1.1, l = P().lod; if (l) { x += l.vx * pr; z += l.vz * pr; } } else for (let i = Lovec.stopa.length - 1; i >= 0; i--) { const q = Lovec.stopa[i]; if (volno(L.x, L.z, q[0], q[1], 2)) { x = q[0]; z = q[1]; break; } }
    const tempo = clamp(Math.abs(v) + (this.dist - (this.o.drz ?? 2)) * 0.32 + 1.6, 4, this.max * clamp(0.92 + this.dist * 0.0035, 0.92, 1.22)); if (Math.abs(L.u) < 1 && this.dist > 7) { if ((this.zas += dt) > 2) this.cuv = 1.4; } else this.zas = 0; if (this.cuv > 0) { this.cuv -= dt; L.plyn = -0.7; L.kor = this.L.id % 2 ? 0.8 : -0.8; return; } ved(L, x, z, tempo); L.turbo = this.dist > 60;
  }
}

/* ------------------------------------------------------------------ hliadka ------------------------------------------------------------------ */
const LUC = new THREE.Color(1.5, 1.42, 1.1);
/** Hliadkový čln krúži po dráhe a svieti na hladinu; vid(h) rozhodne, či hráča v kuželi zbadá. */
export class Hliadka {
  s: number; a = 0; /** ako veľmi je hráč podozrivý 0–1 */ see = 0; v = 5; private t = Math.random() * 9; private k: string; svieti = true;
  constructor(public m: Run, public L: Lod, public D: Draha, public o: { v?: number; R?: number; sirka?: number; kyv?: number; vid?: () => number; smer?: number } = {}) { this.s = D.kde(L.x, L.z); this.v = o.v ?? 5; this.k = 'm:hl' + L.id; L.ai = (_l, dt) => this.tik(dt); g.hud.blips.set(this.k, { x: 0, z: 0, c: '#e0523f', far: true, ref: () => [L.x, L.z], cone: () => (this.svieti ? [this.a, this.R, this.sirka] : null) }); m.clean(() => { g.hud.blips.delete(this.k); L.ai = null; }); }
  get R() { return this.o.R ?? 42; } get sirka() { return this.o.sirka ?? 0.24; }
  tik(dt: number) {
    const L = this.L, D = this.D, sm = this.o.smer ?? 1; this.t += dt; let s = D.kde(L.x, L.z, ((this.s % D.dlzka) + D.dlzka) % D.dlzka, 40); if (D.kruh) { while (s < this.s - D.dlzka / 2) s += D.dlzka; while (s > this.s + D.dlzka / 2) s -= D.dlzka; } this.s = s; const q = D.at(this.s + (7 + Math.abs(L.u)) * sm); kurz(L, q[0], q[1], this.v);
    this.a = wrapPi(L.yaw + Math.sin(this.t * 0.7) * (this.o.kyv ?? 1.1)); if (!this.svieti) { this.see = damp(this.see, 0, 2, dt); return; } const e = L.bod(0, 1.6); g.fleet.beam(e[0], e[1], this.a, this.R, this.R * this.sirka * 1.9, LUC);
    const p = P().pos, dx = p.x - e[0], dz = p.z - e[1], d = hypot2(dx, dz), a = Math.abs(wrapPi(Math.atan2(dx, dz) - this.a)), v = d < this.R && a < this.sirka ? (this.o.vid ? this.o.vid() : 1) : 0; this.see = clamp(this.see + (v > 0 ? dt * v * (1.6 - d / this.R) : -dt * 0.35));
  }
}
/** posadí postavu na čln ako vodiča alebo spolujazdca */
export function posad(L: Lod, h: Human, vodic = true) { h.ai.kind = 'free'; if (vodic) L.vodic = h; else L.posadka.push(h); L.usad(); }
/** lano medzi dvoma člnmi: vlečie b za a */
export class Lano {
  M: THREE.Mesh; private g = new THREE.BufferGeometry(); private A = new Float32Array(17 * 2 * 3); napnute = 0; on = true;
  constructor(public m: Run, public a: Lod, public b: Lod, public l = 9) { const ix: number[] = []; for (let i = 0; i < 16; i++) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } this.g.setAttribute('position', new THREE.BufferAttribute(this.A, 3)); this.g.setIndex(ix); this.M = new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ color: 0xf0c419, side: THREE.DoubleSide })); this.M.frustumCulled = false; g.gfx.scene.add(this.M); m.on('tick', (dt: number) => { if (this.on) this.tik(dt); }); m.clean(() => this.off()); }
  off() { if (!this.on) return; this.on = false; this.M.removeFromParent(); this.g.dispose(); }
  private tik(dt: number) {
    const a = this.a.bod(0, this.a.d.d[0] - 0.5), b = this.b, dx = a[0] - b.x, dz = a[1] - b.z, d = hypot2(dx, dz) || 1, nx = dx / d, nz = dz / d; this.napnute = d - this.l; if (d > this.l) { const v = (b.vx - this.a.vx) * nx + (b.vz - this.a.vz) * nz; b.x += nx * (d - this.l) * Math.min(1, dt * 7); b.z += nz * (d - this.l) * Math.min(1, dt * 7); if (v < 0) { b.vx -= nx * v * 0.9; b.vz -= nz * v * 0.9; this.a.vx += nx * v * 0.12; this.a.vz += nz * v * 0.12; } b.yaw += wrapPi(Math.atan2(nx, nz) - b.yaw) * Math.min(1, dt * 2.4); }
    const pr = Math.max(0, this.l - d) * 0.1; for (let i = 0; i <= 16; i++) { const k = i / 16, x = a[0] - dx * k, z = a[1] - dz * k, y = Math.max(HJ + 0.03, HJ + 0.45 - Math.sin(k * Math.PI) * (0.3 + pr)); this.A.set([x - nz * 0.025, y, z + nx * 0.025, x + nz * 0.025, y, z - nx * 0.025], i * 6); } this.g.attributes.position.needsUpdate = true;
  }
}
