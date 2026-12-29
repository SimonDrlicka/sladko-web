import * as THREE from 'three';
import { g } from '../game/ctx';
import type { Human } from '../actors/human';
import type { Car } from '../veh/vehicle';
import { type Run, uhol } from './core';
import { clamp, damp, lerp, smooth } from '../core/util';
import { diel, rekvizita, C, H, X } from './galset';
import { sign } from './set';
import { BI } from './sal10set';
import { krikac, nasad } from './kolik';
import { pis, platno } from './lupk';
import { dw, m24, mb } from './most24';
import type { Reci } from './vecjazda';

/** Rozbeh sanitky po nedostavanom obchvate a skok cez 24 metrov. */
type V3 = [number, number, number]; type Veta = [string, string]; const R = Math.random, P = () => g.player;
/** odkiaľ sa štartuje prvý raz a po nepodarenom pokuse, kde sa rozhodne; stred nájazdu naprieč mostom */ export const RZ = { od: 640, znova: 410, roz: 84, w: 1.6 };
/** vietor: posun stredu okna rýchlosti v km/h */
const VIETOR = { chrbat: { s: 92, t: 'vietor v chrbte' }, nic: { s: 99, t: 'bezvetrie' }, proti: { s: 106, t: 'protivietor' } }; type Vt = keyof typeof VIETOR;
const POVEL: Record<Vt, Veta[]> = { chrbat: [['nina', 'Vietor ti fúka do chrbta! Uber plyn!'], ['nina', 'Zase od chrbta! Choď pomalšie!']], nic: [['nina', 'Vietor utíchol! Drž sa v zelenom!'], ['nina', 'Teraz je ticho. Takto to drž!']], proti: [['nina', 'Fúka oproti! Pridaj!'], ['nina', 'Protivietor! Stúpi na to!']] };
/** prečo sa neskáče */
const ZLE: Record<'pomaly' | 'rychlo' | 'pruh', Veta[]> = { pomaly: [['nina', 'Brzdi! Takto by ste skončili v polovici!'], ['nina', 'Stoj! Na toto by nám musel Váh trochu ustúpiť!']], rychlo: [['nina', 'Brzdi! Takto preletíte aj Šaľu!'], ['nina', 'Stoj! Toto už nie je skok, to je linka do Viedne!']], pruh: [['nina', 'Brzdi! Nájazd je v zelenom pruhu!'], ['nina', 'Stoj! Rampa je vedľa. Tentoraz tá naša!']] };
const ESTE: Veta[][] = [[['zenichk', 'Prečo stojíme?'], ['kristina', 'Lebo fyzika. Otočte to, ideme znova!']], [['kristina', 'Už skoro nemá prestávky! Znova!']], [['zenichk', 'Ja by som to preskočil aj pešo!'], ['kristina', 'Sadnite si a držte ju za ruku. Znova!']]];
/** kríky v ceste: kým sa netrúbi, keď odbehnú, keď ich auto oškrie */
const STOJIA = [['Zelený pás! Vjazd zakázaný!', 'My sme tu vyrástli!'], ['Vráťte sa do radu! Toto je predbiehanie!', 'Kto predbieha, ten nemá koreň!']], BEZIA = [['Kríky, presadiť sa!'], ['Ustupujem prírode! Teda sanitke!']], AUA = [['Moje konáre!'], ['To bola moja najlepšia vetva!']];

/** písmo štetcom */ const rukou = (k: CanvasRenderingContext2D, s: string, x: number, y: number, v: number, c: string, w: number) => { k.font = `700 ${v}px "Marker Felt","Bradley Hand","Comic Sans MS",cursive`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = c; k.fillText(s, x, y, w); };
/** kužeľ KOLÓNY */ const kuzel = () => diel([[new THREE.ConeGeometry(0.17, 0.62, 14), 0x7a1c26, 0, 0.35, 0], [C(0.125, 0.105, 0.1, 14), 0xf6efe0, 0, 0.36, 0], [X(0.42, 0.04, 0.42), 0x2b2320, 0, 0.02, 0]], 0.6);
/** plachta medzi dvoma tyčami: odtiaľto sa už nebrzdí */ const plachta = () => { const o = new THREE.Group(); o.add(diel([[C(0.05, 0.06, 4.7, 10), 0xa5865c, -5.7, 2.35, 0], [C(0.05, 0.06, 4.7, 10), 0xa5865c, 5.7, 2.35, 0], [X(11.4, 0.03, 0.03), 0x8a6844, 0, 4.62, 0]], 0.9)); for (const e of [0, 1]) { const s = sign(8.6, 1.0, (k, W, V) => { k.fillStyle = '#f2ecdc'; k.fillRect(0, 0, W, V); rukou(k, e ? 'TU SA BRZDILO' : 'TU UŽ NEBRZDI', W / 2, V * 0.54, V * 0.74, e ? '#4a5a6a' : '#b02a1e', W * 0.95); }, 110); s.position.set(0, 4.05, e ? -0.02 : 0.02); s.rotation.y = e * Math.PI; o.add(s); } o.traverse((q) => (q.castShadow = true)); return o; };
/** zelená šípka namaľovaná na ceste */ const sipka = () => { const s = sign(2.2, 3.6, (k, W, V) => { k.clearRect(0, 0, W, V); k.fillStyle = 'rgba(70,214,110,.9)'; k.beginPath(); k.moveTo(W / 2, V * 0.04); k.lineTo(W * 0.96, V * 0.5); k.lineTo(W * 0.66, V * 0.5); k.lineTo(W * 0.66, V * 0.96); k.lineTo(W * 0.34, V * 0.96); k.lineTo(W * 0.34, V * 0.5); k.lineTo(W * 0.04, V * 0.5); k.closePath(); k.fill(); }, 70); const M = s.material as THREE.MeshStandardMaterial; M.transparent = true; M.depthWrite = false; s.rotation.x = -H; s.castShadow = false; const o = new THREE.Group(); s.rotation.z = Math.PI; o.add(s); return o; };

/** živý plot: chlapi v kríkoch cez celú cestu. Na trúbenie odbehnú, inak skáču na poslednú chvíľu a sanitka stratí rýchlosť. */
class Plot {
  L: { h: Human; w: number; ciel: number; off: () => void }[] = []; stav: 'stoja' | 'bezia' | 'prec' = 'stoja'; oskrel = false; private rec = false; private b2 = 0;
  /** volá krík, ktorý je najbližšie k ceste sanitky */ private vola(V: string[], od = 0) { V.forEach((s, i) => { const q = this.L[(od + i * 2) % this.L.length]; if (q) g.peds.say(q.h, s, false); }); }
  constructor(m: Run, readonly d: number, W: number[], private i: number) { W.forEach((w, j) => { const q = m24(d + (j % 2) * 0.7, w), h = krikac(m, j + 1, q.x, q.z, q.yaw + Math.PI, j % 2 ? 'hands' : 'cross'); h.y = q.y; h.ai.kind = 'free'; h.ai.mute = true; this.L.push({ h, w, ciel: w < 0 ? -5.7 : 5.7, off: nasad(m, h, 0.7) }); }); }
  /** dc, wc = kde je sanitka; vráti true v okamihu, keď do plota vošla */
  tik(dt: number, dc: number, wc: number, trubi: boolean) {
    const k = dc - this.d; if (!this.rec && k < 135 && this.stav === 'stoja') { this.rec = true; this.vola([STOJIA[this.i][0]], 1); this.b2 = 1.7; } if (this.b2 > 0 && (this.b2 -= dt) <= 0 && this.stav === 'stoja') this.vola([STOJIA[this.i][1]], 2); if (this.stav === 'stoja' && trubi && k < 95 && k > 3) { this.stav = 'bezia'; this.vola(BEZIA[this.i], 0); for (const q of this.L) if (q.h.mode !== 'idle') q.h.set('idle'); }
    let zas = false; if (this.stav === 'stoja' && k < 8) { this.stav = 'bezia'; zas = this.oskrel = true; for (const q of this.L) { g.fx.leaves(q.h.x, q.h.y + 1, q.h.z, 26, 0x4f8a34, 4); q.h.set('idle'); } this.vola(AUA[this.i], 1); }
    if (this.stav === 'bezia') { let n = 0; for (const q of this.L) { const c = dw(q.h.x, q.h.z)[1], t = m24(this.d, q.ciel), rych = k < 9 && Math.abs(c - wc) < 1.9 ? 16 : 5.6; if (g.peds.move(q.h, t.x, t.z, rych, dt, false) < 0.35) { n++; q.h.v = 0; } q.h.y = t.y; } if (n === this.L.length) { this.stav = 'prec'; for (const q of this.L) { const a = m24(this.d - 4, 0); q.h.yaw = Math.atan2(a.x - q.h.x, a.z - q.h.z); q.h.set('hands'); } } }
    return zas;
  }
  zrus() { for (const q of this.L) { q.off(); q.h.visible = false; } }
}
/** rad kužeľov naprieč časťou cesty: dajú sa zraziť, len to stojí rýchlosť */
class Kuzele {
  L: { o: THREE.Object3D; d: number; w: number; v: THREE.Vector3 | null; y: number }[] = []; zasah = false;
  constructor(private m: Run, d: number, w0: number, w1: number) { for (let i = 0; i < 6; i++) { const w = lerp(w0, w1, i / 5), dd = d + 14 - i * 2.8, q = m24(dd, w); this.L.push({ o: rekvizita(m, kuzel(), q.x, q.z, 0, q.y), d: dd, w, v: null, y: q.y }); } }
  tik(dt: number, dc: number, wc: number, sa: Car) { let zas = false; for (const k of this.L) { if (k.v) { k.v.y -= 9.8 * dt; k.o.position.addScaledVector(k.v, dt); k.o.rotation.x += dt * 7; k.o.rotation.z += dt * 4; if (k.o.position.y < k.y && Math.abs(dw(k.o.position.x, k.o.position.z)[1]) < 6.6) { k.o.position.y = k.y; k.v.y = Math.abs(k.v.y) * 0.4; k.v.x *= 0.7; k.v.z *= 0.7; if (k.v.length() < 1) k.v.set(0, 0, 0); } } else if (Math.abs(k.d - dc) < 2.9 && Math.abs(k.w - wc) < 1.25) { k.v = new THREE.Vector3(sa.fwd.x * sa.speed * 0.9 + (R() - 0.5) * 4, 3 + R() * 4, sa.fwd.z * sa.speed * 0.9 + (R() - 0.5) * 4); g.snd.play('plast', k.o.position.x, k.o.position.z, 1); if (!this.zasah) zas = this.zasah = true; } } void this.m; return zas; }
}
/** budík: rýchlosť a zelené okno, v ktorom sa skok podarí */
class Budik {
  private p: ReturnType<typeof platno>; private s = 99; constructor(m: Run) { this.p = platno(m, 840, 190, '', 'skok'); }
  kresli(dt: number, v: number, s: number, h: number, vie: Vt, d: number, mocs: number) {
    this.s = damp(this.s, s, 2.6, dt); const k = this.p.k, W = 840, x = (q: number) => 60 + (clamp(q, 40, 140) - 40) * 7.2, dn = v >= this.s - h && v <= this.s + h; k.clearRect(0, 0, W, 190); k.fillStyle = 'rgba(12,14,16,.66)'; k.beginPath(); k.roundRect(0, 0, W, 190, 26); k.fill(); pis(k, 'RÝCHLOSŤ NA SKOK', 34, 36, 30, '#ffd34a', 'left', 800); pis(k, `${Math.max(0, Math.round((d - RZ.roz) / 10) * 10)} m`, W - 34, 36, 34, '#fff', 'right', 800); pis(k, VIETOR[vie].t, W / 2 + 60, 36, 28, mocs > 0.4 ? '#9ad8ff' : '#cfd6da', 'center', 700);
    k.fillStyle = 'rgba(255,255,255,.16)'; k.beginPath(); k.roundRect(60, 84, 720, 34, 17); k.fill(); const a = x(this.s - h), b = x(this.s + h); k.fillStyle = dn ? '#4ade80' : '#2f9d57'; k.beginPath(); k.roundRect(a, 78, b - a, 46, 14); k.fill(); for (let q = 40; q <= 140; q += 20) { k.fillStyle = 'rgba(255,255,255,.55)'; k.fillRect(x(q) - 1.5, 120, 3, 12); pis(k, String(q), x(q), 154, 28, 'rgba(255,255,255,.8)', 'center', 700); } const vx = x(v); k.fillStyle = '#fff'; k.strokeStyle = '#111'; k.lineWidth = 5; k.beginPath(); k.moveTo(vx, 104); k.lineTo(vx - 17, 66); k.lineTo(vx + 17, 66); k.closePath(); k.stroke(); k.fill(); k.fillRect(vx - 3, 80, 6, 44);
  }
  off() { this.p.off(); }
}

export interface Start { sa: Car; /** presnosť nájazdu 0–1 */ q: number; /** hotové vecské misie: viac pomocníkov, dlhší nájazd */ pom: number; rec: Reci; /** záchranka už raz štartovala */ znova: boolean }
/** hráč sa rozbieha, kým neprejde pod plachtou so správnou rýchlosťou; vráti ju v km/h */
export async function rozbeh(m: Run, o: Start) {
  const p = P(), sa = o.sa, hw = 5.5 + o.q * 3.5 + o.pom * 0.9; let B: Budik | null = null; const st: { o: THREE.Object3D }[] = []; for (let d = 236; d > RZ.roz + 4; d -= 15) { const q = m24(d, RZ.w); st.push({ o: rekvizita(m, sipka(), q.x, q.z, q.yaw, q.y + 0.03) }); } { const q = m24(RZ.roz, 0); rekvizita(m, plachta(), q.x, q.z, q.yaw + Math.PI, q.y); } (g as any).bezNitra = true; m.clean(() => { (g as any).bezNitra = false; });
  let dal = 0, plot: Plot[] = [], kuz: Kuzele[] = []; if (!o.znova) { plot = [new Plot(m, 545, [-4.6, -1.7, 1.4, 4.4], 0)]; kuz = [new Kuzele(m, 440, 6.0, -0.4), new Kuzele(m, 345, -6.0, 0.4)]; }
  for (let k = 0; ; k++) {
    const prvy = !k && !o.znova, q0 = m24(prvy ? RZ.od : RZ.znova, RZ.w); if (!B) B = new Budik(m); sa.setKin(false); sa.teleport(q0.x, q0.z, q0.yaw, q0.y + 0.06); if (p.car !== sa) p.enter(sa, true); p.lock = false; sa.siren = true; let vie: Vt = 'nic', d = 0, w = 0, t = 0, stoji = 0, zle = 0, mocs = 0; const poradie: [number, Vt | null][] = prvy ? [[505, 'chrbat'], [330, 'proti'], [214, null]] : [[300, null]]; const bl = m24(RZ.roz, RZ.w);
    g.hud.blips.set('m:skok', { x: bl.x, z: bl.z, c: '#4ade80', big: true }); m.clean(() => g.hud.blips.delete('m:skok')); m.obj(prvy ? 'Rozbehni sanitku a drž ručičku v *zelenom*. Kríky odoženieš *trúbením*' : 'Drž ručičku v *zelenom* a choď *po šípkach*'); m.count('Pokus', `${k + 1} zo 4`); if (prvy) o.rec.hned(['kristina', 'Držte sa! A vy najmä netlačte!']); void g.hud.fade(0, 0.4);
    await m.until((dt) => {
      t += dt; sa.hp = 100; if (p.car !== sa && !g.freeze) p.enter(sa, true); [d, w] = dw(sa.pos.x, sa.pos.z); const v = sa.speed * 3.6, trubi = sa.horn > 0, sm = m24(clamp(d, 0, 800), 0).yaw; while (poradie.length && d < poradie[0][0]) { const c = poradie.shift()![1], zv = (['chrbat', 'nic', 'proti'] as Vt[]).filter((q) => q !== vie); vie = c ?? zv[Math.floor(R() * zv.length)]; mocs = 1; o.rec.hned(POVEL[vie][dal++ % 2]); g.snd.play('vietor', sa.pos.x, sa.pos.z, 1); } mocs = Math.max(0, mocs - dt * 0.12);
      /* vietor vidno na listoch */ if (vie !== 'nic' && R() < dt * 22) { const s = vie === 'chrbat' ? 1 : -1, a = m24(d - 8 - R() * 26, (R() - 0.5) * 11), f = 13 * s; g.fx.add(R() < 0.6 ? 3 : 1, a.x, a.y + 0.4 + R() * 3, a.z, Math.sin(sm) * f, 0.4, Math.cos(sm) * f, 1.3, 0.1, 0.15, 0xc9b98a, 0.6, 0, 0.05); }
      for (const q of plot) if (q.tik(dt, d, w, trubi)) spomal(sa, 0.62); for (const q of kuz) if (q.tik(dt, d, w, sa)) { spomal(sa, 0.8); g.hud.toast('Kužele *spomaľujú*'); } B!.kresli(dt, v, VIETOR[vie].s, hw, vie, d, mocs); if (d < 330 && !plot[1] && prvy && d > 300) { const L = new Plot(m, 262, [-4.4, -1.5, 1.6, 4.6], 1); plot.push(L); }
      /* otočené alebo stojace auto sa vráti na štart */ stoji = Math.abs(v) < 5 && t > 5 ? stoji + dt : 0; zle = Math.cos(sa.yaw - sm) < 0.2 ? zle + dt : 0; return d < RZ.roz || stoji > 7 || zle > 3 || t > 95 || d > 700;
    });
    const v = sa.speed * 3.6, S = VIETOR[vie].s; let preco: keyof typeof ZLE | '' = ''; if (d >= RZ.roz + 2) preco = 'pomaly'; else if (Math.abs(w - RZ.w) > 2.3 || Math.cos(sa.yaw - m24(d).yaw) < 0.93) preco = 'pruh'; else if (v < S - hw) preco = 'pomaly'; else if (v > S + hw) preco = 'rychlo'; g.hud.blips.delete('m:skok');
    if (!preco) { B.off(); m.count('Pokus', null); m.obj(''); return v; }
    /* zlá rýchlosť: Nina kričí, sanitka zabrzdí pred nájazdom a ide sa znova */
    g.snd.ui('fail'); p.lock = true; m.obj(''); o.rec.hned(ZLE[preco][k % 2]); if (d < RZ.roz + 2) { sa.setKin(true); let vv = Math.max(6, sa.speed), D = d, W = w, tz = 0; const a = (vv * vv) / (2 * Math.max(20, d - 22)); await m.until((dt) => { vv = Math.max(0, vv - a * dt); D -= vv * dt; W = damp(W, 0.6, 1.4, dt); const q = m24(D, W); sa.moveKin(q.x, q.y + 0.02, q.z, q.yaw, vv, clamp(vv * 0.004, 0, 0.05)); if ((tz -= dt) < 0 && vv > 3) { tz = 0.22; g.snd.play('pisk', q.x, q.z, 0.5); } for (const e of [-0.8, 0.8]) if (vv > 3) { const s = m24(D + 1.6, W + e); g.fx.dust(s.x, s.y + 0.1, s.z, 0xd8d4cc, 0.5); } return vv <= 0.05; }); await m.wait(1.1); } await o.rec.ticho(); if (k >= 3) m.fail('Dieťa sa nedočkalo a narodilo sa pred skokom. Matrika je sklamaná, mama aj dcéra zdravé.'); o.rec.hned(...ESTE[k]); await m.wait(0.6); await m.fade(1, 0.5); for (const q of plot) q.zrus(); plot = []; kuz = [];
  }
}
/** auto príde o časť rýchlosti */
function spomal(c: Car, k: number) { const v = c.body.linvel(); c.body.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true); P().shake = Math.max(P().shake, 0.6); g.snd.play('body', c.pos.x, c.pos.z, 0.8); }

/* ------------------------------------------------------------------ let ------------------------------------------------------------------ */
const AL = Math.atan(0.14), G = 9.81; /** výška nájazdu nad vozovkou */ const naj = (d: number) => (d > 10 || d < -0.4 ? 0 : 1.4 * (1 - d / 10));
/** bocian: biely, s čiernymi letkami, letí s natiahnutým krkom a nohami; predok +z */
export function bocian() { const o = new THREE.Group(), CE = 0x1e2022, CV = 0xd8431c; o.add(diel([[new THREE.SphereGeometry(0.17, 14, 10).scale(0.85, 0.8, 1.9), BI, 0, 0, 0], [C(0.045, 0.075, 0.5, 9), BI, 0, 0.03, 0.5, H], [new THREE.SphereGeometry(0.075, 10, 8), BI, 0, 0.04, 0.78], [new THREE.ConeGeometry(0.028, 0.3, 8), CV, 0, 0.03, 0.98, H], [C(0.014, 0.014, 0.62, 6), CV, 0.05, -0.06, -0.58, H], [C(0.014, 0.014, 0.62, 6), CV, -0.05, -0.06, -0.58, H], [X(0.16, 0.03, 0.26), CE, 0, 0.02, -0.36]], 0.7)); const K: THREE.Object3D[] = []; for (const e of [-1, 1]) { const w = new THREE.Group(); w.add(diel([[X(0.5, 0.025, 0.42), BI, e * 0.27, 0, 0.02], [X(0.46, 0.022, 0.3), BI, e * 0.72, 0, 0.06], [X(0.5, 0.02, 0.2), CE, e * 0.3, 0, -0.26], [X(0.46, 0.02, 0.18), CE, e * 0.74, 0, -0.16], [X(0.2, 0.018, 0.3), CE, e * 1.02, 0, 0.02]], 0.7)); w.position.y = 0.08; o.add(w); K.push(w); } o.traverse((q) => (q.castShadow = true)); return { o, mavaj: (t: number) => { const a = Math.sin(t * 2.6) * 0.5 + 0.12; K[0].rotation.z = -a; K[1].rotation.z = a; } }; }
interface Zaber { /** najkratší čas v s */ t: number; /** úsek: pred odrazom vzdialenosť od hrany [od, do], vo vzduchu podiel letu [od, do] */ d?: [number, number]; u?: [number, number]; /** dojazd po dopade: metre [od, do] */ z?: [number, number]; kam: (q: Let, k: number) => { p: V3; l: V3; fov: number }; say?: Veta[]; f?: () => void; ease?: (k: number) => number }
export class Let {
  d = 80; w = RZ.w; y = 0; pit = 0; u = 0; T: number; dop: number; readonly v: number; readonly Y0: number; readonly d0 = 1.3; private boc = bocian(); boci = false; private tb = 0; private pd = 80; dx = 0; yaw = 0; x = 0; zz = 0;
  constructor(private m: Run, readonly sa: Car, v: number, w: number) { this.v = Math.max(28.6, v / 3.6); this.w = w; const y0 = m24(this.d0).y + 1.218, vy = this.v * Math.sin(AL); this.Y0 = y0; const y1 = m24(-28).y; this.T = (vy + Math.sqrt(vy * vy + 2 * G * (y0 - y1))) / G; this.dop = this.d0 - this.v * Math.cos(AL) * this.T; g.gfx.scene.add(this.boc.o); this.boc.o.visible = false; m.clean(() => this.boc.o.removeFromParent()); m.on('tick', (dt: number) => { this.tb += dt; this.boc.mavaj(this.tb * 1.3); this.boc.o.visible = this.boci; if (this.boci) { const uz = g.cam.aspect < 1; /* na výšku letí nad kapotou, inak by vypadol z obrazu */ const q = this.bod((uz ? 2.1 : 3.7) + Math.sin(this.tb * 0.7) * (uz ? 0.15 : 0.3), 1.9 + Math.sin(this.tb * 0.9) * 0.2, (uz ? 2.75 : 1.95) + Math.sin(this.tb * 1.1) * 0.12); this.boc.o.position.set(...q); this.boc.o.rotation.set(-0.06, this.yaw, Math.sin(this.tb * 0.8) * 0.1, 'YXZ'); } }); }
  /** bod pri sanitke: dopredu, doprava, nahor od jej stredu */
  bod(f: number, r: number, y: number): V3 { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.x + s * f - c * r, this.y + y, this.zz + c * f + s * r]; }
  private daj(dt: number) { const q = m24(this.d, this.w); this.x = q.x; this.zz = q.z; this.yaw = q.yaw; const v = Math.abs(this.pd - this.d) / Math.max(dt, 0.001); this.pd = this.d; this.sa.moveKin(q.x, this.y, q.z, q.yaw, Math.min(v, 40), -this.pit); }
  /** po ceste a po nájazde */ cesta(d: number, dt: number) { this.d = d; const a = naj(d - 1.65), b = naj(d + 1.65); this.y = m24(d).y + (a + b) / 2; this.pit = Math.atan2(a - b, 3.3); this.w = damp(this.w, RZ.w, 3, dt); this.daj(dt); }
  /** vo vzduchu: u = podiel letu */ vzduch(u: number, dt: number) { this.u = u; const t = u * this.T; this.d = this.d0 - this.v * Math.cos(AL) * t; this.y = this.Y0 + this.v * Math.sin(AL) * t - (G * t * t) / 2; this.pit = lerp(AL, -0.055, u); this.w = RZ.w; this.daj(dt); }
  /** po dopade: s = prejdené metre z celkových S, dve pruženia */ dojazd(s: number, S: number, dt: number) { this.d = this.dop - s; const k = s / S, sk = Math.max(0, Math.sin(Math.min(1, k * 5.5) * Math.PI)) * 0.26 * (k < 0.182 ? 1 : 0) + Math.max(0, Math.sin(clamp((k - 0.182) * 7, 0, 1) * Math.PI)) * 0.09; this.y = m24(this.d).y + sk; this.pit = (k < 0.182 ? -0.05 + k * 0.5 : 0) - Math.sin(Math.min(1, k * 1.2) * Math.PI) * 0.018; this.w = lerp(RZ.w, 0.4, smooth(0.3, 1, k)); this.daj(dt); }
  /** záber za záberom; čas sa ťahá podľa toho, kým sa dohovorí */
  async film(L: Zaber[]) {
    const m = this.m, p = P(); p.ukaz(); g.freeze = true; p.lock = true; g.hud.cine(true); this.sa.setKin(true);
    for (const z of L) { z.f?.(); let t = 0, hot = !z.say; const run = z.say ? (async () => { for (const [a, b] of z.say!) await m.say(a, b); hot = true; })() : null; run?.catch(() => {}); const krok = (dt: number) => { t += dt; const k0 = z.ease ? z.ease(t / z.t) : t / z.t, k = z.say ? 1 - Math.exp(-k0 * 1.35) : clamp(k0); if (z.d) this.cesta(lerp(z.d[0], z.d[1], k), dt); else if (z.u) this.vzduch(lerp(z.u[0], z.u[1], k), dt); else if (z.z) this.dojazd(lerp(z.z[0], z.z[1], k), 44, dt); return k; }; let prvy = true; const L0 = new THREE.Vector3(); p.cine = (dt) => { const k = krok(dt), c = z.kam(this, k), cam = g.cam; cam.position.set(...c.p); if (prvy) { L0.set(...c.l); prvy = false; } else L0.lerp(new THREE.Vector3(...c.l), 1 - Math.exp(-dt * 14)); cam.up.set(0, 1, 0); cam.fov = uhol(c.fov); cam.updateProjectionMatrix(); cam.lookAt(L0); cam.updateMatrixWorld(); g.gfx.fx.blur = 0; }; await m.until(() => t >= z.t && hot); if (run) await run; }
  }
}
