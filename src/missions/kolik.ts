import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human, Mode } from '../actors/human';
import type { Run } from './core';
import { actor } from './ai';
import { ukon } from './story3';
import { platno } from './lupk';
import type { Dobry } from './dobry';
import { Paska, Stopy, diera, kolik, krik, palica, vytycka } from './sal3set';
import { TCH } from '../ui/touch';
import { clamp, damp, hypot2, rng, wrapPi } from '../core/util';

/** Kolíky: vytyčovanie osi cesty cez teodolit a nočná stráž, v ktorej sa kríky hýbu, len keď sa na ne nikto nepozerá. */
export type P2 = [number, number]; export type V3 = [number, number, number];
const P = () => g.player, R = Math.random, iny = <T>(a: T[]) => a[Math.floor(R() * a.length)];
/** začiatok osi pod teodolitom, smer osi a smer doprava, keď sa človek pozerá pozdĺž nej */
export const A: P2 = [14000, 2420], U: P2 = [0.893 / Math.hypot(0.893, 0.45), -0.45 / Math.hypot(0.893, 0.45)], RR: P2 = [-U[1], U[0]], YAW = Math.atan2(U[0], U[1]);
/** bod na osi: s metrov od teodolitu, w metrov doprava */
export const na = (s: number, w = 0): P2 => [A[0] + U[0] * s + RR[0] * w, A[1] + U[1] * s + RR[1] * w];
export const na3 = (s: number, w: number, y: number): V3 => { const q = na(s, w); return [q[0], town.height(q[0], q[1]) + y, q[1]]; };
export const sw = (x: number, z: number): P2 => [(x - A[0]) * U[0] + (z - A[1]) * U[1], (x - A[0]) * RR[0] + (z - A[1]) * RR[1]];
/** kde majú kolíky stáť */
export const KDE = [20, 42, 64, 86, 108, 130], TERC = 152;

/* ------------------------------------------------------------------ os z kolíkov ------------------------------------------------------------------ */
export class Os {
  o: THREE.Group[] = []; /** o koľko metrov je kolík vedľa */ d = KDE.map(() => 0); stoji = KDE.map(() => false); paska = new Paska(); diery: THREE.Object3D[] = [];
  constructor(m: Run) { KDE.forEach((s, i) => { const o = kolik(i + 1); o.traverse((q) => { q.castShadow = true; q.receiveShadow = true; q.layers.enable(1); }); o.visible = false; g.gfx.scene.add(o); this.o.push(o); this.poloz(i); void s; }); m.clean(() => { for (const o of [...this.o, ...this.diery]) o.removeFromParent(); this.paska.off(); }); }
  private poloz(i: number, w = this.d[i]) { const q = na(KDE[i], w); this.o[i].position.set(q[0], town.height(q[0], q[1]), q[1]); this.o[i].rotation.y = YAW; }
  kde(i: number): P2 { return na(KDE[i], this.d[i]); }
  zatlc(i: number, w = 0) { this.stoji[i] = true; this.d[i] = w; this.o[i].visible = true; this.poloz(i); this.kresli(); }
  posun(i: number, w: number) { this.d[i] = w; this.poloz(i); this.kresli(); }
  vsetky(w = 0) { KDE.forEach((_, i) => this.zatlc(i, w)); }
  kresli() { const B: P2[] = [na(0, 0)]; KDE.forEach((_, i) => this.stoji[i] && B.push(this.kde(i))); this.paska.kresli(B.length > 1 ? B.slice(1) : []); }
  /** vytiahnutý kolík sa kýve */ kyv(i: number, k: number) { this.o[i].rotation.set(Math.sin(g.time * 31) * 0.13 * k, YAW, Math.cos(g.time * 27) * 0.15 * k); }
  /** dierky tam, kde kolíky stáli */ dierky(w = 0) { for (const s of KDE) { const o = diera(), q = na(s, w); o.position.set(q[0], town.height(q[0], q[1]), q[1]); g.gfx.scene.add(o); this.diery.push(o); } }
  get zle() { return this.d.filter((q, i) => this.stoji[i] && Math.abs(q) > 0.5).length; }
}

/* ------------------------------------------------------------------ libela ------------------------------------------------------------------ */
/** bublinu treba udržať v strede; ťažšia verzia sa rozhojdá sama */
export async function libela(m: Run, tazka = false) {
  const I = g.input, q = platno(m, 520, 520, 'left:33%;top:47%;width:min(46vh,46vw);height:min(46vh,46vw);transform:translate(-50%,-50%);filter:drop-shadow(0 6px 18px rgba(0,0,0,.55));', 'lib'), k = q.k; const a0 = R() * 6.28, T: P2 = [Math.cos(a0) * 0.72, Math.sin(a0) * 0.72], b: P2 = [...T], v: P2 = [0, 0], un = R() * 6.28; let ok = 0, t = 0, pip = 0; /* pre skúšobného robota */ (g as any).libela = { b, T };
  const kresli = () => {
    k.clearRect(0, 0, 520, 520); k.save(); k.translate(260, 260); const G = k.createRadialGradient(0, 0, 30, 0, 0, 258); G.addColorStop(0, '#5a6a72'); G.addColorStop(0.9, '#2d353a'); G.addColorStop(1, '#14181b'); k.fillStyle = G; k.beginPath(); k.arc(0, 0, 256, 0, 7); k.fill(); const L = k.createRadialGradient(-60, -70, 20, 0, 0, 212); L.addColorStop(0, '#d8f08a'); L.addColorStop(0.75, '#9ccc3e'); L.addColorStop(1, '#5f8a1e'); k.fillStyle = L; k.beginPath(); k.arc(0, 0, 210, 0, 7); k.fill(); k.beginPath(); k.arc(0, 0, 210, 0, 7); k.clip();
    k.strokeStyle = ok > 0 ? '#c8281e' : '#17301a'; k.lineWidth = 7; k.beginPath(); k.arc(0, 0, 66, 0, 7); k.stroke(); k.lineWidth = 2; k.globalAlpha = 0.5; k.beginPath(); k.arc(0, 0, 130, 0, 7); k.stroke(); k.beginPath(); k.moveTo(-210, 0); k.lineTo(210, 0); k.moveTo(0, -210); k.lineTo(0, 210); k.stroke(); k.globalAlpha = 1;
    const x = b[0] * 164, y = -b[1] * 164, r = 47, B = k.createRadialGradient(x - 14, y - 16, 4, x, y, r); B.addColorStop(0, 'rgba(255,255,255,.95)'); B.addColorStop(0.5, 'rgba(240,255,205,.55)'); B.addColorStop(1, 'rgba(255,255,235,.8)'); k.fillStyle = B; k.beginPath(); k.ellipse(x, y, r * (1 + Math.abs(v[0]) * 0.12), r * (1 + Math.abs(v[1]) * 0.12), 0, 0, 7); k.fill(); k.strokeStyle = 'rgba(40,70,20,.6)'; k.lineWidth = 3; k.stroke(); k.restore();
    if (ok > 0) { k.strokeStyle = '#f5c518'; k.lineWidth = 16; k.lineCap = 'round'; k.beginPath(); k.arc(260, 260, 236, -Math.PI / 2, -Math.PI / 2 + 6.283 * clamp(ok / 1.5)); k.stroke(); }
  };
  await m.until((dt) => { if (g.freeze) return false; t += dt; const ix = I.moveX(), iy = I.moveY(), dr = tazka ? 0.2 : 0.09; T[0] += (ix * 0.95 + Math.cos(un + t * 0.5) * dr) * dt; T[1] += (iy * 0.95 + Math.sin(un + t * 0.37) * dr) * dt; const l = Math.hypot(...T); if (l > 1) { T[0] /= l; T[1] /= l; } for (const i of [0, 1]) { v[i] += ((T[i] - b[i]) * 26 - v[i] * 5.2) * dt; b[i] += v[i] * dt; } const L = Math.hypot(...b); if (L > 1) { b[0] /= L; b[1] /= L; } if (L < 0.2) { ok += dt; if ((pip -= dt) < 0) { pip = 0.3; g.snd.ui('tick'); } } else { ok = Math.max(0, ok - dt * 2.4); pip = 0; } kresli(); return ok >= 1.5; });
  (g as any).libela = null; g.snd.ui('check'); await m.wait(0.25); q.off();
}

/* ------------------------------------------------------------------ ďalekohľad ------------------------------------------------------------------ */
/** Obraz v starom ďalekohľade je hore nohami a zrkadlovo: kamera je pretočená o pol otáčky. */
export class Dalekohlad {
  private q: ReturnType<typeof platno>; private W = 0; private Hh = 0; /** kam sa pozerá: vzdialenosť na osi, odchýlka do strany a výška */ s = TERC; w = 0; y = 1.05; fov = 14; rozo = 1; tras = 0; private D = 14; on = true;
  constructor(private m: Run) { this.q = platno(m, 1400, 1400, 'left:50%;top:50%;transform:translate(-50%,-50%);', 'teo'); m.clean(() => this.off()); (g as any).teo = this; const p = P(); p.lock = true; p.cine = (dt) => this.kam(dt); (g as any).kryt = 'kol'; }
  /** zaostrí na vzdialenosť s */ async zaostri(s: number, w = 0, y = 1.05, fov = 14, D = 14) { const e = g.gfx.r.domElement; g.snd.play('click', P().pos.x, P().pos.z, 0.5); for (let t = 0; t < 1; ) { t = Math.min(1, t + (await this.krok()) * 2.6); e.style.filter = `blur(${(t * 14).toFixed(1)}px)`; } this.s = s; this.w = w; this.y = y; this.fov = fov; this.D = D; for (let t = 1; t > 0; ) { t = Math.max(0, t - (await this.krok()) * 2.2); e.style.filter = t > 0.02 ? `blur(${(t * 14).toFixed(1)}px)` : ''; } }
  private async krok() { let d = 0; await this.m.until((dt) => { d = dt; return true; }); return d || 0.016; }
  private kam(dt: number) {
    const c = g.cam, n = this.tras * 0.05, a = na(this.s - this.D, 0), b = na(this.s, this.w + Math.sin(g.time * 41) * n); c.position.set(a[0], town.height(a[0], a[1]) + 1.05, a[1]); c.up.set(0, -1, 0); c.fov = this.fov; c.updateProjectionMatrix(); c.lookAt(b[0], town.height(b[0], b[1]) + this.y + Math.cos(g.time * 37) * n, b[1]); c.updateMatrixWorld(); g.gfx.fx.blur = 0; this.tras = damp(this.tras, 0, 1.4, dt); this.kruh();
  }
  /** čierna maska s kruhom, vláknový kríž a stupnica */
  private kruh() {
    const w = innerWidth, h = innerHeight; if (w === this.W && h === this.Hh) return; this.W = w; this.Hh = h; const S = Math.max(w, h), k = this.q.k, r = ((Math.min(h, w) * 0.46) / S) * 1400, c = 700; this.q.c.style.width = this.q.c.style.height = S + 'px'; k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, 1400, 1400); k.fillStyle = '#050607'; k.fillRect(0, 0, 1400, 1400); k.globalCompositeOperation = 'destination-out'; const G = k.createRadialGradient(c, c, r * 0.9, c, c, r); G.addColorStop(0, '#000'); G.addColorStop(0.55, 'rgba(0,0,0,.93)'); G.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = G; k.beginPath(); k.arc(c, c, r, 0, 7); k.fill(); k.globalCompositeOperation = 'source-over';
    k.strokeStyle = 'rgba(12,14,16,.88)'; k.lineWidth = 1.6; const L = (x0: number, y0: number, x1: number, y1: number) => { k.beginPath(); k.moveTo(c + x0 * r, c + y0 * r); k.lineTo(c + x1 * r, c + y1 * r); k.stroke(); }; L(0, -1, 0, 1); L(-1, 0, 1, 0); for (const e of [-1, 1]) { L(-0.09, e * 0.34, 0.09, e * 0.34); k.lineWidth = 4; L(e * 0.72, 0, e, 0); k.lineWidth = 1.6; } for (let i = -6; i <= 6; i++) L(i * 0.1, -0.022, i * 0.1, i % 2 ? 0.022 : 0.045);
  }
  off() { if (!this.on) return; this.on = false; this.q.off(); g.gfx.r.domElement.style.filter = ''; const p = P(); p.cine = null; p.lock = false; g.cam.up.set(0, 1, 0); if ((g as any).kryt === 'kol') (g as any).kryt = undefined; }
}

/* ------------------------------------------------------------------ Olívia s výtyčkou ------------------------------------------------------------------ */
/** ako palica leží v ruke */ const DRZI = new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, -0.1, 0.2);
/** Stojí za výtyčkou a čaká, kým jej Dano kričí smer. w = o koľko je vedľa osi. */
export class Vytycovac {
  /** kým je vypnutý, Olívia si stojí, kde chce */ on = false; o = vytycka(); mlat = palica(); s = KDE[0]; w = 1; v = 0; vietor = 0; /** sama sa túla, keď telefonuje */ tulak = 0; mob = false; private hist: [number, number][] = []; private t = 0; oneskor = 0.12; stoj = false; private bije = false;
  constructor(m: Run, public h: Human) { (g as any).vytyc = this; for (const q of [this.o, this.mlat]) { q.castShadow = true; q.layers.enable(1); g.gfx.scene.add(q); } this.mlat.visible = false; this.mlat.matrixAutoUpdate = false; m.on('tick', (dt: number) => this.tik(dt)); m.clean(() => { this.o.removeFromParent(); this.mlat.removeFromParent(); }); }
  na(s: number, w: number) { this.s = s; this.w = w; this.v = 0; this.hist = []; }
  /** povel: −1 doľava, 1 doprava z pohľadu teodolitu */ povel(d: number) { this.hist.push([this.t, d]); }
  /** kde sa má postaviť, keď netyčuje */ odloz(q: P2, yaw: number, mode: Mode = 'idle') { const h = this.h, a = h.ai; this.on = false; this.o.visible = this.mlat.visible = false; h.x = q[0]; h.z = q[1]; h.y = town.height(q[0], q[1]); h.yaw = yaw; h.v = 0; h.visible = true; a.kind = 'npc'; a.home = [q[0], q[1], yaw]; a.mode = mode; h.set(mode); }
  zapni(mode: Mode = 'rytier') { this.on = true; this.stoj = false; this.h.visible = true; this.h.ai.kind = 'free'; this.h.set(mode); this.tik(0.001); }
  private tik(dt: number) {
    if (!this.on || g.freeze) return; this.t += dt; const h = this.h; let d = 0; while (this.hist.length > 1 && this.hist[1][0] < this.t - this.oneskor) this.hist.shift(); if (this.hist.length && this.hist[0][0] < this.t - this.oneskor) d = this.hist[0][1]; if (this.stoj) d = 0; this.v = damp(this.v, d * 0.62, 7, dt); this.w = clamp(this.w + this.v * dt + (this.stoj ? 0 : this.tulak * Math.sin(this.t * 0.9) * dt), -2.2, 2.2);
    const q = na(this.s, this.w), e = na(this.s + 0.42, this.w); h.x = e[0]; h.z = e[1]; h.y = town.height(h.x, h.z); h.v = Math.abs(this.v) > 0.05 ? Math.abs(this.v) : 0; h.lookAt = null; h.yaw = wrapPi(YAW + Math.PI); const y = town.height(q[0], q[1]);
    if (this.bije) { this.o.visible = false; this.mlat.visible = !!h.hand?.elements[13]; if (h.hand) { this.mlat.matrix.multiplyMatrices(h.hand, DRZI); this.mlat.matrixWorldNeedsUpdate = true; } } else { this.mlat.visible = false; this.o.visible = h.visible; const k = this.vietor * (Math.sin(this.t * 2.1) * 0.7 + Math.sin(this.t * 3.7 + 1) * 0.35); this.o.position.set(q[0], y, q[1]); this.o.rotation.set(0, YAW, k, 'YXZ'); }
  }
  /** tromi údermi zatlčie kolík i tam, kde práve stojí */
  async zatlc(m: Run, os: Os, i: number) {
    const h = this.h; this.stoj = this.bije = true; this.v = 0; this.hist = []; h.hand ??= new THREE.Matrix4(); os.zatlc(i, clamp(this.w, -0.34, 0.34)); const o = os.o[i], y = o.position.y;
    for (let j = 0; j < 3; j++) { o.position.y = y + 0.33 - j * 0.11; h.set('idle'); h.set('shovel'); h.t = 0; await m.wait(0.46); g.snd.play('wood', P().pos.x, P().pos.z, 0.9); o.position.y = y + 0.22 - j * 0.11; await m.wait(0.15); }
    this.bije = false; h.set(this.mob ? 'phone' : 'rytier'); this.stoj = false;
  }
}

/* ------------------------------------------------------------------ kríky ------------------------------------------------------------------ */
export interface Krik { x: number; z: number; o: THREE.Mesh; pravy: boolean; yaw: number; s: number; stav: 'stoji' | 'taha' | 'utek' | 'prec'; ciel: number; tah: number; tras: number; h: Human | null; znacka: boolean; krok: number; t: number; w: number; bol: number }
/** obchádzka poľa: kde rastú pravé kríky, [s, w] */
const PRAVE: P2[] = [[6, 15], [14, -17], [27, 21], [33, -12], [46, 13], [53, -23], [61, 19], [70, -14], [79, 12.5], [90, -20], [97, 18], [112, -12.5], [121, 15], [137, -16]];
/** štrnásť pravých kríkov; na poli rastú už cez deň, aby si ich hráč mohol zapamätať */
export interface Ker { x: number; z: number; yaw: number; s: number; o: THREE.Mesh }
function ker(m: Run, x: number, z: number, i: number, s: number): Ker { const o = krik(s, 0.92 + (i % 3) * 0.07), yaw = i * 2.4; o.position.set(x, town.height(x, z) - 0.05, z); o.rotation.y = yaw; g.gfx.scene.add(o); m.clean(() => o.removeFromParent()); return { x, z, yaw, s, o }; }
export function krovie(m: Run) { const r = rng(77); return PRAVE.map(([s, w], i) => ker(m, ...na(s, w), i, 0.86 + r() * 0.24)); }

/** človek firmy KOLÓNA v kríku; môže ich byť viac naraz a všetci majú jeden hlas */
export function krikac(m: Run, n: number | '', x: number, z: number, yaw: number, mode: Mode = 'idle') { const h = actor(m, 'krik' + n, x, z, yaw, mode); h.tag = h.hlas = 'krik'; h.name = 'Krík'; h.ai.mute = true; h.y = town.height(x, z); return h; }
/** krík navlečený na postave */
export function nasad(m: Run, h: Human, s = 0.74) { const o = krik(s); g.gfx.scene.add(o); let on = true; const off = () => { on = false; o.removeFromParent(); }; m.clean(off); m.on('tick', () => { if (!on) return; o.visible = h.visible && g.humans.has(h); o.position.set(h.x, h.y + 0.36, h.z); o.rotation.y = h.yaw; }); return off; }
export const KRICI = ['Ja som len krík!', 'Nesvieť mi do listov!', 'V zmluve bolo, že len stojím!', 'Odvolajte toho psa, som ihličnan!', 'Povedzte šéfovi, že som zvädol!', 'Au! Do konára nie!'];

/** Nočná stráž: kríky, ktoré nie sú kríky, sa hýbu, len keď sa na ne Dano nepozerá. */
export class Straz {
  L: Krik[] = []; chyteni = 0; stopy = new Stopy(); private stuhli = 0; private brech = 0; private rol = 0; /** kto zatiaľ krical */ private vyk = 0; onChyt: ((n: number) => void) | null = null; onPosun: ((i: number) => void) | null = null; onRolnicka: ((i: number) => void) | null = null; private stekT = 0; private act: any; private act2: any; private zatras: Krik | null = null; private cis = 0; private zvon: Record<number, number> = {}; private zatT = 0; vidno = 0.6; stop = false;
  constructor(private m: Run, private os: Os, private pes: Dobry, K: Ker[]) {
    (g as any).straz = this; for (const k of K) this.pridaj(k, true); m.on('tick', (dt: number) => this.tik(dt)); m.clean(() => { for (const k of this.L) if (k.h) g.peds.kill(k.h); this.stopy.off(); this.L = []; if ((g as any).straz === this) (g as any).straz = null; });
    this.act = ukon(m, 'Potriasť kríkom', 2.3, () => !this.stop && !this.zatras && !!this.blizky(), () => this.potras()); this.act2 = ukon(m, 'Vrátiť kolík na miesto', 1.9, () => !this.stop && this.zlyKolik() >= 0, () => { const i = this.zlyKolik(); if (i < 0) return; P().h.set('work'); this.m.wait(0.9).then(() => { if (P().h.mode === 'work') P().h.set('idle'); this.vrat(i); }).catch(() => {}); });
    os.o.forEach((_, i) => pes.ciele.push({ k: 1, x: 0, z: 0, n: `vráť kolík ${i + 1}`, r: 70, on: () => Math.abs(os.d[i]) > 0.5, f: () => [{ p: os.kde(i), v: 6, r: 0.7 }, { hrab: 0.7 }, { f: () => this.vrat(i) }] }));
    pes.onPovel = (k) => { if (k !== 2) return false; if (this.stekT > 0) { pes.ukaz('…', 0.8); return true; } this.stekT = 11; pes.stekni(1.2); this.stuhli = 5; for (const q of this.L) if (!q.pravy && q.stav !== 'utek' && pes.d(q.x, q.z) < 42) q.tras = 1.7; this.m.wait(0.35).then(() => pes.stekni(1)).catch(() => {}); return true; };
  }
  private pridaj(q: Ker, pravy: boolean) {
    const { x, z } = q, k: Krik = { ...q, pravy, stav: 'stoji', ciel: -1, tah: 0, tras: 0, h: null, znacka: false, krok: 0, t: R() * 9, w: 0, bol: 0 }; this.L.push(k);
    const c = { k: 0, x, z, n: 'oňuchaj krík', r: 48, on: () => !this.stop && !k.znacka && (k.stav === 'stoji' || k.stav === 'taha'), f: () => [{ p: [k.x, k.z] as P2, v: 6.6, r: 1.6 }, { cuch: 0.8 }, { f: () => this.onuchal(k) }] }; this.pes.ciele.push(c); this.m.on('tick', () => { c.x = k.x; c.z = k.z; }); return k;
  }
  private onuchal(k: Krik) { if (this.pes.d(k.x, k.z) > 3.6 || k.stav === 'utek' || k.stav === 'prec') return; if (k.pravy) { k.znacka = true; this.pes.ukaz('…', 1); g.hud.toast('Dobrý ho *označil*. Pravý krík to znesie.'); } else { this.pes.ukaz('!', 1.5); this.pes.stekni(1.3); this.odhal(k); } }
  /** pustí na pole n falošných kríkov; prídu zo strany, kam sa Dano nepozerá */
  vlna(n: number) { const p = P().pos, [s0] = sw(p.x, p.z), st = R() < 0.5 ? 1 : -1; for (let i = 0; i < n; i++) { let b: P2 = na(75, 40), bs = -1e9; for (let j = 0; j < 14; j++) { const s = clamp(s0 + (R() - 0.5) * 100, 8, 142), w = (i % 2 ? -st : st) * (31 + R() * 9), q = na(s, w), d = hypot2(q[0] - p.x, q[1] - p.z), sc = (this.videny(q[0], q[1]) ? -200 : 0) + Math.min(60, d) + R() * 14 + Math.min(20, ...this.L.filter((e) => !e.pravy && e.stav !== 'prec').map((e) => hypot2(e.x - q[0], e.z - q[1]))); if (sc > bs) { bs = sc; b = q; } } this.pridaj(ker(this.m, b[0], b[1], this.L.length, 0.94 + R() * 0.12), false); } this.pocet(); }
  /** pozerá sa naň Dano? */ videny(x: number, z: number) { const c = g.cam.position, e = g.cam.matrixWorld.elements, a = Math.atan2(-e[8], -e[10]), dx = x - c.x, dz = z - c.z, d = hypot2(dx, dz); return d < 85 && Math.abs(wrapPi(Math.atan2(dx, dz) - a)) < this.vidno + 0.9 / Math.max(2, d); }
  get falosni() { return this.L.filter((k) => !k.pravy && (k.stav === 'stoji' || k.stav === 'taha')); }
  pocet() { const n = PRAVE.length + this.falosni.length; this.m.count('Kríky na poli', this.stop ? null : `${n} zo ${PRAVE.length}`); }
  private blizky() { const p = P().pos; let b: Krik | null = null, bd = 2.7; for (const k of this.L) { if (k.stav === 'utek' || k.stav === 'prec' || k.znacka) continue; const d = hypot2(k.x - p.x, k.z - p.z); if (d < bd) { bd = d; b = k; } } return b; }
  private zlyKolik() { const p = P().pos; let b = -1, bd = 2; KDE.forEach((_, i) => { if (!this.os.stoji[i] || Math.abs(this.os.d[i]) < 0.5) return; const q = this.os.kde(i), d = hypot2(q[0] - p.x, q[1] - p.z); if (d < bd) { bd = d; b = i; } }); return b; }
  vrat(i: number) { if (Math.abs(this.os.d[i]) < 0.5) return; this.os.posun(i, 0); const q = this.os.kde(i); g.snd.play('wood', q[0], q[1], 1); g.snd.ui('check'); g.hud.blips.delete('m:k' + i); this.stav(); }
  private stav() { const n = this.os.zle; this.m.count('Posunuté kolíky', n ? `${n} z 3` : null); }
  private potras() { const k = this.blizky(); if (!k) return; const p = P(); p.h.yaw = Math.atan2(k.x - p.pos.x, k.z - p.pos.z); p.h.set('podaj'); k.tras = 0.9; this.zatras = k; this.zatT = 0.75; g.snd.play('hay', k.x, k.z, 1); g.fx.leaves(k.x, 1.3, k.z, 14, 0x6f8f3a, 1.6); }
  /** krík dostane nohy a uteká */
  odhal(k: Krik, ticho = false) {
    if (k.stav === 'utek' || k.stav === 'prec') return; k.stav = 'utek'; k.t = 0; if (k.ciel >= 0) this.os.kyv(k.ciel, 0); const p = P().pos, h = (k.h = krikac(this.m, ++this.cis, k.x, k.z, Math.atan2(k.x - p.x, k.z - p.z))); h.ai.kind = 'free'; this.chyteni++; g.snd.ui('star'); g.fx.leaves(k.x, 1.4, k.z, 26, 0x6f8f3a, 3); g.snd.play('hay', k.x, k.z, 1.4); const [, w] = sw(k.x, k.z); k.w = Math.atan2(RR[0] * (w > 0 ? 1 : -1), RR[1] * (w > 0 ? 1 : -1)) + (R() - 0.5) * 0.7; if (!ticho) { const t = KRICI[this.vyk++ % KRICI.length]; g.peds.say(h, t, true); } this.pocet(); this.onChyt?.(this.chyteni);
  }
  private tik(dt: number) {
    if (g.freeze) return; const p = P(); this.stuhli -= dt; this.stekT -= dt; this.brech -= dt; if ((this.zatT -= dt) < 0 && this.zatras) { const k = this.zatras; this.zatras = null; if (p.h.mode === 'podaj') p.h.set('idle'); if (k.stav !== 'utek' && k.stav !== 'prec') { if (k.pravy) { k.znacka = true; g.hud.toast(iny(['Obyčajný krík. *Aspoň niekto* tu stojí, kde má.', 'Pravý krík. *Ospravedlň sa mu.*', 'Vyletel z neho vrabec. *Aj on je tu načierno.*'])); } else this.odhal(k); } }
    { const k = this.blizky(); if (k) { this.act.x = k.x; this.act.z = k.z; } const i = this.zlyKolik(); if (i >= 0) { const q = this.os.kde(i); this.act2.x = q[0]; this.act2.z = q[1]; } }
    for (const k of this.L) {
      if (k.stav === 'prec') continue; k.t += dt; k.tras = Math.max(0, k.tras - dt); const tr = k.tras > 0 ? Math.min(1, k.tras) : 0;
      if (k.stav === 'utek') { const h = k.h!; if (k.t > 0.35) { g.peds.move(h, h.x + Math.sin(k.w) * 6, h.z + Math.cos(k.w) * 6, 6.2, dt, false); if (h.mode !== 'move') h.set('move'); } k.x = h.x; k.z = h.z; k.o.position.set(h.x, h.y + 0.34 + Math.abs(Math.sin(k.t * 11)) * 0.09, h.z); k.o.rotation.set(Math.sin(k.t * 11) * 0.09, h.yaw, Math.cos(k.t * 11) * 0.1, 'YXZ'); k.o.scale.setScalar(k.s * 0.74); if (k.t > 8.5 || (k.t > 5 && hypot2(k.x - p.pos.x, k.z - p.pos.z) > 60)) { k.stav = 'prec'; k.o.visible = false; g.peds.kill(h); k.h = null; } continue; }
      if (!k.pravy && !this.stop) this.hyb(k, dt); k.o.position.set(k.x + Math.sin(g.time * 47 + k.t) * 0.045 * tr, town.height(k.x, k.z) - 0.05, k.z + Math.cos(g.time * 43) * 0.045 * tr); k.o.rotation.set(Math.sin(g.time * 39) * 0.07 * tr, k.yaw, Math.cos(g.time * 35 + k.t) * 0.08 * tr, 'YXZ');
    }
  }
  /** jeden falošný krík: vyberie si kolík, prikradne sa, rozkýve ho a presadí o meter */
  private hyb(k: Krik, dt: number) {
    const p = P().pos, os = this.os, vid = this.videny(k.x, k.z), bl = hypot2(k.x - p.x, k.z - p.z) < 4.2 || this.pes.d(k.x, k.z) < 2.6; k.bol = vid ? 0 : k.bol + dt; if (k.ciel < 0 || Math.abs(os.d[k.ciel]) > 0.5) { const ob = this.L.filter((q) => q !== k && !q.pravy && (q.stav === 'stoji' || q.stav === 'taha')).map((q) => q.ciel); let b = -1, bd = 1e9; KDE.forEach((_, i) => { if (!os.stoji[i] || Math.abs(os.d[i]) > 0.5 || ob.includes(i)) return; const q = os.kde(i), d = hypot2(q[0] - k.x, q[1] - k.z); if (d < bd) { bd = d; b = i; } }); k.ciel = b; k.tah = 0; k.stav = 'stoji'; if (b < 0) return; }
    if (vid || bl || this.stuhli > 0 || k.bol < 0.35) { if (k.stav === 'taha') os.kyv(k.ciel, 0); return; } const [x, z] = os.kde(k.ciel), d = hypot2(x - k.x, z - k.z);
    if (d > 1.25) { k.stav = 'stoji'; const v = Math.min(1.9, 0.9 + k.bol * 0.8), l = v * dt; k.x += ((x - k.x) / d) * l; k.z += ((z - k.z) / d) * l; k.yaw += dt * 0.5; if ((k.krok -= l) < 0) { k.krok = 0.62; const a = Math.atan2(x - k.x, z - k.z), e = (k.w = -(k.w || 1)) * 0.11; this.stopy.daj(k.x + Math.cos(a) * e, k.z - Math.sin(a) * e, town.height(k.x, k.z), a); } return; }
    /* naraz ťahajú najviac dvaja, ostatní sa tvária, že rastú */ if (k.stav !== 'taha' && this.L.filter((q) => q.stav === 'taha' && q.bol > 0).length > 1) return; k.stav = 'taha'; k.tah += dt; os.kyv(k.ciel, 1); if ((this.rol -= dt) < 0) { this.rol = 0.42; g.snd.play('cink', x, z, 1.3); } if (g.time - (this.zvon[k.ciel] ?? -99) > 7) { this.zvon[k.ciel] = g.time; this.onRolnicka?.(k.ciel); } if (k.tah > 5) { const i = k.ciel; os.posun(i, -1); g.snd.play('wood', x, z, 1.1); const q = os.kde(i); g.hud.blips.set('m:k' + i, { x: q[0], z: q[1], c: '#e0523f', big: true, name: `Posunutý kolík ${i + 1}` }); k.ciel = -1; k.tah = 0; k.stav = 'stoji'; this.stav(); this.onPosun?.(i); }
  }
  /** po stráži všetko ztíchne */ koniec() { this.stop = true; this.pocet(); this.m.count('Posunuté kolíky', null); KDE.forEach((_, i) => { g.hud.blips.delete('m:k' + i); this.os.kyv(i, 0); }); }
}
export const POVEL_KRIK = TCH ? '*[HĽADAJ]* = pes oňuchá krík, na ktorý sa pozeráš. *[ŠTEKAJ]* = falošné kríky sa zachvejú. *[PRINES]* = vráti posunutý kolík.' : '*[Q]* HĽADAJ = pes oňuchá krík, na ktorý sa pozeráš. ŠTEKAJ = falošné kríky sa zachvejú. PRINES = vráti posunutý kolík.';
