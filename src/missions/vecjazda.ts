import * as THREE from 'three';
import { g } from '../game/ctx';
import type { Car } from '../veh/vehicle';
import type { Run } from './core';
import { C, H, X, diel } from './galset';
import { pis, platno } from './lupk';
import { TCH } from '../ui/touch';
import { clamp, damp, hypot2, lerp, smooth, wrapPi } from '../core/util';

/** Jazda s polievkou: plný hrniec bez pokrievky na palubnej doske. Hladina sa hýbe podľa skutočných zrýchlení auta a pri prudkej jazde preteká cez okraj. */
type Veta = [string, string];
const G9 = 9.81, /** vlastná frekvencia hladiny a jej tlmenie */ OM = 5.4, ZE = 0.15, /** najväčší náklon hladiny */ MAX = 1.1;
/** o koľko sa smie hladina nakloniť, kým začne pretekať */
const okraj = (v: number) => 0.19 + 0.66 * (1 - v);

/* ------------------------------------------------------------------ rozhovory počas jazdy ------------------------------------------------------------------ */
/** Bloky viet idú za sebou s pauzami. Čo sa práve stalo, má prednosť. */
export class Reci {
  private L: Veta[][] = []; private N: Veta[][] = []; private t = 2.5; hovori = false; /** kto hovorí z vysielačky */ radio = 'Dispečerka'; /** pauza medzi blokmi v sekundách */ pauza = 5; on = true;
  constructor(private m: Run) { m.on('tick', (dt: number) => { if (!this.on || g.freeze || g.busy || this.hovori) return; this.t -= dt; const n = this.N.length && this.t < this.pauza - 0.9; if (this.t > 0 && !n) return; const b = n ? this.N.shift() : this.L.shift(); if (b) void this.povedz(b); }); }
  pridaj(...b: Veta[][]) { this.L.push(...b); return this; }
  /** poznámka k tomu, čo sa práve stalo; staršie nevyslovené zahodí */ hned(...b: Veta[]) { this.N = [b]; }
  zmaz() { this.L = []; this.N = []; }
  private async povedz(b: Veta[]) { this.hovori = true; this.dost = false; try { for (const [w, s] of b) { if (this.dost) break; if (w === this.radio) g.snd.play('cvak', g.cam.position.x, g.cam.position.z, 0.6); await this.m.say(w, s, { tu: true }); } } catch { /* misia skončila */ } finally { this.hovori = false; this.t = this.pauza; } }
  private dost = false;
  /** počká, kým všetci dohovoria; s hned stačí dopovedať začatú vetu */ ticho(hned = false) { if (hned) this.dost = true; return this.m.until(() => !this.hovori); }
}

/* ------------------------------------------------------------------ opatrný vodič ------------------------------------------------------------------ */
/** Plyn, brzda a volant s oneskorením: krátke ťuknutie je jemné, dlhé podržanie prudké. */
export class Hladka {
  private pl = 0; private br = 0; private st = 0; private dr = 0; private sg = 0;
  constructor(private c: Car) {}
  riad(dt: number) {
    const c = this.c, C = c.ctl, v = c.speed, s = c.s, F = Math.min(5.6 + s.power / 90, (s.power * 1180) / s.mass / Math.max(3, Math.abs(v))); let A = 0, B = C.brk; if (C.thr > 0) { if (v > -1.2) A = C.thr * 3.1; else B = Math.max(B, C.thr); } else if (C.thr < 0) { if (v < 1.2) A = C.thr * 1.9; else B = Math.max(B, -C.thr); } if (B > 0.02) A = 0;
    this.pl = A > this.pl ? Math.min(A, Math.max(A > 0 ? 0.6 : -9, this.pl + dt * (A > 0 ? 1.6 : 4))) : Math.max(A, this.pl - dt * (B > 0.02 ? 9 : A < 0 ? 1.8 : 2.9)); this.br = B > 0.02 ? Math.min(B * 9, Math.max(1.1, this.br + dt * (2.6 + this.br * 1.2))) : Math.max(0, this.br - dt * 12); C.thr = clamp(this.pl / F, -1, 1); C.brk = this.br / 13; if (C.brk > 0.01) C.thr = 0;
    /* volant: krátko drží miernu odstredivú silu, podržaný zatočí ostro */ const q = Math.sign(C.steer) * (Math.abs(C.steer) > 0.22 ? 1 : 0); this.dr = q && q === this.sg ? this.dr + dt : 0; this.sg = q; const w = Math.hypot(c.vel.x, c.vel.z), mx = lerp(0.62, 0.085, smooth(2, 40, w)), sm = Math.min(1, Math.atan(((3.1 + 5.2 * smooth(0.5, 1.4, this.dr)) * s.wb) / Math.max(1, v * v)) / mx), k = C.steer * sm, r = Math.max(0.05, sm) * (Math.abs(k) < Math.abs(this.st) || k * this.st < 0 ? 6 : lerp(4.6, 2.9, smooth(3, 9, Math.abs(v)))) * dt; this.st += clamp(k - this.st, -r, r); C.steer = this.st;
  }
  /** po presune auta začína odznova */ pokoj() { this.pl = this.br = this.st = 0; }
  /** zapne sa pre auto, ktoré šoféruje Dano; vráti vypnutie */ zapni() { const c = this.c, krok = c.step.bind(c); (c as any).step = (dt: number) => { if (c.kin || c.driver !== g.player.h) { krok(dt); return; } const C0 = c.ctl, raw = { ...C0 }; this.riad(dt); krok(dt); Object.assign(C0, raw); }; return () => { delete (c as any).step; }; }
}

/* ------------------------------------------------------------------ hrniec s polievkou ------------------------------------------------------------------ */
interface Kus { r: number; f: number; k: 0 | 1 | 2; o: number; z: number }
interface Kvapka { x: number; y: number; vx: number; vy: number; t: number; k: number; r: number }
/** čo povie Kristína, keď ubudne: hranica a veta */
const VYLIATE: [number, string][] = [[0.05, 'To bola mrkva. Mala celý piatok pred sebou.'], [0.13, 'Petržlen mám na topánke.'], [0.22, 'Sedadlo už obedovalo.'], [0.33, 'Toto už nie je polievka, to je omáčka.'], [0.45, 'Ešte jedna zákruta a nesiem jej prázdny hrniec s lístkom.'], [0.58, 'Rezance sa držia. Uč sa od nich.']];
const PEKNE = ['Pekne. Ani oko sa nepohlo.', 'Takto jazdili naposledy, keď tu ešte chodili kone.', 'Výborne. Polievka si myslí, že je doma na stole.'], NARAZ = ['Vezieme polievku, nie kocky!', 'Dano! Ona nemá pás!', 'Toto bolo druhé chodenie. Bez prvého.'];

export class Polievka {
  /** koľko ostalo: 0 až 1 */ v: number; /** náklon hladiny v radiánoch: a dozadu, b doprava */ a = 0; b = 0; private va = 0; private vb = 0; on = true; /** upravuje plyn, brzdu a volant na plynulé */ hladko = true; /** hladina sa hýbe a dá sa vyliať */ zive = true;
  /** teplomer pána Stonala; null = nemeria sa */ teplo: { t: number; min: number; max: number } | null = null; /** štikútka: 0 pokoj až 1 hik */ stik = -1;
  private ria: Hladka; private pv: [number, number] | null = null; private Z; private K: Kus[] = []; private D: Kvapka[] = []; private T = 0; private bl = 0; private vylT = 0; private pekT = 0; private hl = 0; private nar = 0; private hv = 1; private pn = 0; private o3: THREE.Mesh; private s3: THREE.Mesh; private lz = 0; private vid = true;
  /** r = kde sa vravia poznámky */
  constructor(private m: Run, public c: Car, v = 1, private r: Reci | null = null) {
    this.v = this.hv = v; this.ria = new Hladka(c); const z = 1 - v; this.hl = VYLIATE.filter((q) => q[0] <= z).length; this.Z = platno(m, 440, 400, '', 'polievka'); const R = (i: number, k: number) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); }; for (let i = 0; i < 17; i++) this.K.push({ r: 0.16 + 0.74 * Math.sqrt(R(i, 1)), f: R(i, 2) * 6.283, k: (i % 3) as 0, o: R(i, 3) * 6.283, z: 0.75 + R(i, 4) * 0.5 });
    /* skutočný hrniec na palubnej doske */ const P: any[] = [[new THREE.CylinderGeometry(0.135, 0.125, 0.17, 20, 1, true), 0xc8281e, 0, 0.085, 0], [C(0.125, 0.125, 0.01, 20), 0x7d130d, 0, 0.005, 0], [new THREE.TorusGeometry(0.136, 0.007, 6, 24), 0xf0ece2, 0, 0.17, 0, H, 0, 0], [X(0.05, 0.016, 0.03), 0x23262b, -0.16, 0.13, 0], [X(0.05, 0.016, 0.03), 0x23262b, 0.16, 0.13, 0]]; this.o3 = diel(P, 0.35, 0.1); (this.o3.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; this.s3 = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20).rotateX(-H), new THREE.MeshStandardMaterial({ color: 0xe8a63a, roughness: 0.25 })); this.o3.add(this.s3); for (const q of [this.o3, this.s3]) q.layers.enable(1); this.o3.matrixAutoUpdate = false; g.gfx.scene.add(this.o3);
    const krok = c.step.bind(c); (c as any).step = (dt: number) => { if (!this.on || c.kin || c.iced) { krok(dt); return; } const C0 = c.ctl, raw = { ...C0 }; if (this.hladko && c.driver === g.player.h) this.ria.riad(dt); this.kyv(dt); krok(dt); Object.assign(C0, raw); };
    m.on('tick', (dt: number) => this.tik(dt)); m.clean(() => this.off());
  }
  /** hladina ako tlmené kyvadlo nad zrýchlením auta */
  private kyv(dt: number) {
    const c = this.c, l = c.body.linvel(), w = c.body.angvel(), vF = l.x * c.fwd.x + l.z * c.fwd.z, vL = l.x * c.left.x + l.z * c.left.z; if (!this.pv) this.pv = [vF, vL]; /* zrýchlenie v osiach auta aj s odstredivou silou */ const aF = (vF - this.pv[0]) / dt - vL * w.y, aL = (vL - this.pv[1]) / dt + vF * w.y; this.pv = [vF, vL]; if (!this.zive) { this.a = damp(this.a, 0, 3, dt); this.b = damp(this.b, 0, 3, dt); this.va = this.vb = 0; return; }
    if (Math.abs(aF) > 90) this.nar = Math.max(this.nar, Math.min(1, Math.abs(aF * dt) / 6)); const f = (x: number, vx: number, t: number): [number, number] => { vx += (OM * OM * (t - x) - 2 * ZE * OM * vx) * dt; x += vx * dt; if (Math.abs(x) > MAX) { x = Math.sign(x) * MAX; vx *= -0.25; } return [x, vx]; }; [this.a, this.va] = f(this.a, this.va, clamp(aF, -240, 240) / G9 - c.fwd.y * 0.8); [this.b, this.vb] = f(this.b, this.vb, clamp(aL, -240, 240) / G9);
    const th = Math.hypot(this.a, this.b), o = okraj(this.v); if (th > o && this.v > 0) { const q = Math.min(this.v, (th - o) * 0.5 * dt * (0.4 + 0.6 * this.v)); this.v -= q; this.vylT += q; this.pekT = 0; const s = Math.atan2(this.b, this.a); if (Math.random() < 0.55) this.D.push({ x: Math.sin(s) * 150, y: Math.cos(s) * 44, vx: Math.sin(s) * (60 + Math.random() * 110), vy: -70 - Math.random() * 130, t: 0, k: Math.floor(Math.random() * 5), r: 3 + Math.random() * 6 }); }
  }
  /** štuchnutie autom: štikútka alebo výmoľ; k = zmena rýchlosti v m/s */ myk(k: number) { const c = this.c, m = c.s.mass; c.body.applyImpulse({ x: c.fwd.x * k * m, y: 0, z: c.fwd.z * k * m }, true); g.player.shake = Math.max(g.player.shake, Math.min(1.4, k)); }
  /** po presune auta sa hladina upokojí */ pokoj() { this.pv = null; this.a = this.b = this.va = this.vb = this.nar = 0; this.ria.pokoj(); }
  /** hrniec na palubnej doske a na obrazovke; false = práve ho niekto nesie */ o3v(on: boolean) { this.vid = on; this.zive = on; }
  /** odoberie lyžicu */ lyzica(k = 0.035) { this.v = Math.max(0, this.v - k); this.lz = 1; }
  /** slovom, koľko ostalo */ get stav(): 0 | 1 | 2 { return this.v >= 0.7 ? 2 : this.v >= 0.35 ? 1 : 0; }
  private tik(dt: number) {
    if (!this.on) return; const c = this.c; this.T += dt; this.hv = damp(this.hv, this.v, 5, dt); this.bl = this.vylT > 0.0004 ? 1 : Math.max(0, this.bl - dt * 1.6); if (this.vylT > 0.0004) { this.pn -= dt; if (this.pn <= 0) { this.pn = 0.34; g.snd.play('kvap', c.pos.x, c.pos.z, 0.8); } } this.vylT = 0; this.lz = Math.max(0, this.lz - dt * 1.2);
    if (this.r && !g.freeze && this.zive) { const z = 1 - this.v, q = VYLIATE[this.hl]; if (this.nar > 0.35) { this.r.hned(['kristina', NARAZ[Math.floor(this.T * 7) % NARAZ.length]]); this.nar = 0; while (VYLIATE[this.hl] && z > VYLIATE[this.hl][0]) this.hl++; } else if (q && z > q[0]) { while (VYLIATE[this.hl + 1] && z > VYLIATE[this.hl + 1][0]) this.hl++; this.r.hned(['kristina', VYLIATE[this.hl][1]]); this.hl++; } else if (c.kmh > 18) { this.pekT += dt; if (this.pekT > 38) { this.pekT = -45; this.r.hned(['kristina', PEKNE[Math.floor(this.T) % PEKNE.length]]); } } } this.nar = Math.max(0, this.nar - dt * 0.4);
    const p = c.world(-0.42, 1.26, 1.6); this.o3.matrix.compose(p, c.quat, new THREE.Vector3(1, 1, 1)); this.o3.matrixWorldNeedsUpdate = true; this.o3.visible = this.vid && g.fleet.cars.has(c); this.s3.position.y = 0.03 + 0.125 * this.hv; this.s3.rotation.set(clamp(this.a, -0.5, 0.5), 0, clamp(this.b, -0.5, 0.5)); this.s3.updateMatrix(); if (this.v < 0.04 && this.zive && !this.m.dead) { this.zive = false; this.m.abort('Hrniec je prázdny. Ostal len lístok: Pre pani K.'); }
    this.kresli(dt);
  }
  private kresli(dt: number) {
    const { k, c } = this.Z; c.style.visibility = !this.vid || g.freeze || g.busy || g.hud.phoneOn ? 'hidden' : ''; const W = 440, CX = 226, Y0 = 118, RX = 150, RY = 44, HL = 158, v = this.hv, T = this.T; k.clearRect(0, 0, W, 400); const G = (x0: number, x1: number, ...q: string[]) => { const e = k.createLinearGradient(x0, 0, x1, 0); q.forEach((s, i) => e.addColorStop(i / (q.length - 1), s)); return e; };
    /* tieň a uši */ k.fillStyle = 'rgba(0,0,0,.34)'; k.beginPath(); k.ellipse(CX, Y0 + HL + 26, RX * 0.98, 24, 0, 0, 7); k.fill(); k.lineWidth = 15; k.strokeStyle = '#1d1f24'; for (const s of [-1, 1]) { k.beginPath(); k.ellipse(CX + s * (RX + 5), Y0 + 42, 23, 17, 0, s > 0 ? -1.5 : 1.6, s > 0 ? 1.6 : 4.7); k.stroke(); }
    /* zadná vnútorná stena */ const tvar = (dy = 0) => { k.beginPath(); k.ellipse(CX, Y0, RX, RY, 0, Math.PI, 0); k.lineTo(CX + RX * 0.93, Y0 + HL + dy); k.ellipse(CX, Y0 + HL + dy, RX * 0.93, RY * 0.86, 0, 0, Math.PI); k.closePath(); }; tvar(); k.fillStyle = G(CX - RX, CX + RX, '#4d0c08', '#8c1a13', '#701109', '#3f0905'); k.fill();
    /* hladina: každý bod po obvode je vyššie alebo nižšie podľa náklonu */ const dno = Y0 + HL - 16, y = dno - v * (HL - 34), rr = lerp(0.935, 0.985, v), hk = (f: number) => (-Math.tan(clamp(this.a, -0.95, 0.95)) * Math.sin(f) - Math.tan(clamp(this.b, -0.95, 0.95)) * Math.cos(f)) * RX * 0.92 + Math.sin(f * 3 + T * 5) * 1.2, B: [number, number][] = []; for (let i = 0; i < 48; i++) { const f = (i / 48) * 6.2832; B.push([CX + Math.cos(f) * RX * rr, clamp(y + Math.sin(f) * RY * rr + hk(f), Y0 - 34, dno + 22 + Math.sin(f) * RY * 0.86)]); }
    k.save(); k.beginPath(); k.ellipse(CX, Y0, RX, RY, 0, Math.PI, 0); k.lineTo(CX + RX * 0.93, Y0 + HL); k.ellipse(CX, Y0 + HL, RX * 0.93, RY * 0.86, 0, 0, Math.PI); k.closePath(); k.rect(CX - RX - 6, Y0 - 60, RX * 2 + 12, 62); k.clip();
    if (v > 0.02) { /* objem pod prednou hranou */ k.beginPath(); for (let i = 0; i <= 24; i++) { const q = B[i % 48]; if (i) k.lineTo(q[0], q[1]); else k.moveTo(q[0], q[1]); } k.lineTo(CX - RX * 0.93, Y0 + HL); k.ellipse(CX, Y0 + HL, RX * 0.93, RY * 0.86, 0, Math.PI, 0, true); k.closePath(); k.fillStyle = G(CX - RX, CX + RX, '#9c5a12', '#d08a22', '#e2a136', '#a8641a'); k.fill();
      k.beginPath(); B.forEach((q, i) => (i ? k.lineTo(q[0], q[1]) : k.moveTo(q[0], q[1]))); k.closePath(); k.fillStyle = G(CX - RX, CX + RX, '#d9962c', '#f3bb52', '#ffd173', '#e09c30'); k.fill(); k.lineWidth = 2.5; k.strokeStyle = 'rgba(255,236,170,.75)'; k.stroke();
      /* mastné oká, mrkva, petržlen a rezance */ for (const e of this.K) { const f = e.f + Math.sin(T * 0.5 + e.o) * 0.12, x = CX + Math.cos(f) * RX * 0.86 * e.r, yy = y + Math.sin(f) * RY * 0.86 * e.r + hk(f) * e.r + Math.sin(T * 2.2 + e.o) * 1.4; if (yy > dno + 8) continue; if (e.k === 0) { k.fillStyle = '#f07a1a'; k.beginPath(); k.ellipse(x, yy, 12 * e.z, 6.5 * e.z, 0.2, 0, 7); k.fill(); k.fillStyle = '#ffa64a'; k.beginPath(); k.ellipse(x, yy - 1, 5.5 * e.z, 2.6 * e.z, 0.2, 0, 7); k.fill(); } else if (e.k === 1) { k.fillStyle = '#4f9a34'; for (const [a, b2] of [[-5, 0], [4, -2], [0, 3]]) { k.beginPath(); k.ellipse(x + a * e.z, yy + b2, 5.5 * e.z, 2.9 * e.z, a, 0, 7); k.fill(); } } else { k.strokeStyle = '#fff0b4'; k.lineWidth = 3.4; k.lineCap = 'round'; k.beginPath(); k.moveTo(x - 17 * e.z, yy); k.bezierCurveTo(x - 6 * e.z, yy - 8, x + 4 * e.z, yy + 8, x + 17 * e.z, yy - 2); k.stroke(); } } }
    k.restore();
    /* predná stena je na okienko, aby bolo vidno, koľko ostalo */ tvar(); k.save(); k.clip(); k.beginPath(); k.rect(CX - RX - 4, Y0 - 4, RX * 2 + 8, HL + 70); const o = [CX - 92, Y0 + 58, 184, 104]; k.moveTo(o[0] + 18, o[1]); k.arcTo(o[0], o[1], o[0], o[1] + o[3], 18); k.arcTo(o[0], o[1] + o[3], o[0] + o[2], o[1] + o[3], 18); k.arcTo(o[0] + o[2], o[1] + o[3], o[0] + o[2], o[1], 18); k.arcTo(o[0] + o[2], o[1], o[0], o[1], 18); k.closePath(); k.moveTo(CX + RX, Y0); k.ellipse(CX, Y0, RX, RY, 0, 0, Math.PI * 2, true); k.fillStyle = G(CX - RX, CX + RX, '#8e160e', '#d8362a', '#e24a3a', '#b3221a', '#7d120b'); k.fill('evenodd'); k.restore();
    k.save(); k.beginPath(); k.ellipse(CX, Y0, RX, RY, 0, 0, Math.PI); k.lineTo(CX - RX, Y0); k.restore(); k.strokeStyle = '#f4efe4'; k.lineWidth = 8; k.beginPath(); k.ellipse(CX, Y0, RX, RY, 0, 0, 7); k.stroke(); k.strokeStyle = this.bl > 0.02 ? `rgba(255,70,50,${0.35 + 0.65 * this.bl})` : 'rgba(0,0,0,.25)'; k.lineWidth = this.bl > 0.02 ? 9 : 2; k.beginPath(); k.ellipse(CX, Y0, RX + 1, RY + 1, 0, 0, 7); k.stroke(); k.strokeStyle = 'rgba(255,255,255,.22)'; k.lineWidth = 3; k.strokeRect(CX - 92, Y0 + 58, 184, 104);
    /* lístok na uchu */ k.save(); k.translate(CX - RX + 22, Y0 + HL - 6); k.rotate(-0.14 + clamp(this.b, -0.5, 0.5) * 0.7); k.fillStyle = '#fffbe9'; k.fillRect(-46, -17, 92, 46); k.strokeStyle = 'rgba(0,0,0,.3)'; k.lineWidth = 1.5; k.strokeRect(-46, -17, 92, 46); pis(k, 'Pre pani K.', 0, -1, 19, '#23364f', 'center', 800, 84); pis(k, '7. posch.', 0, 17, 15, '#6a5a48', 'center', 700, 80); k.restore();
    /* para a kvapky */ k.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = (T * 0.35 + i / 3) % 1; k.strokeStyle = `rgba(255,255,255,${0.32 * v * Math.sin(q * Math.PI)})`; k.lineWidth = 7; k.beginPath(); const x = CX - 54 + i * 54; for (let j = 0; j <= 8; j++) { const e = j / 8, X0 = x + Math.sin(e * 5 + T * 2 + i) * 9, Y = Y0 - 6 - q * 34 - e * 44; if (j) k.lineTo(X0, Y); else k.moveTo(X0, Y); } k.stroke(); }
    for (const q of this.D) { q.t += dt; q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; k.fillStyle = ['#f0b040', '#ffd173', '#e09c30', '#f07a1a', '#4f9a34'][q.k]; k.beginPath(); k.ellipse(CX + q.x, Y0 + q.y, q.r, q.r * 1.25, 0, 0, 7); k.fill(); } this.D = this.D.filter((q) => q.t < 1 && q.y < 300);
    /* koľko ostalo */ const pc = Math.round(this.v * 100), fa = this.v >= 0.7 ? '#9fe08a' : this.v >= 0.35 ? '#ffd45c' : '#ff7a5c'; k.shadowColor = '#000'; k.shadowBlur = 8; pis(k, `${pc} %`, CX, Y0 + HL + 74, 52, fa, 'center', 900); k.shadowBlur = 0;
    if (this.lz > 0) { k.save(); k.globalAlpha = Math.min(1, this.lz * 2); k.translate(CX + 60, Y0 - 24 - (1 - this.lz) * 60); k.rotate(0.5); k.fillStyle = '#cfd4d8'; k.fillRect(-5, -84, 10, 78); k.beginPath(); k.ellipse(0, 6, 21, 15, 0, 0, 7); k.fill(); k.fillStyle = '#ffd173'; k.beginPath(); k.ellipse(0, 4, 15, 9, 0, 0, 7); k.fill(); k.restore(); }
    /* teplomer */ if (this.teplo) { const { t, min, max } = this.teplo, x = 34, y0 = 34, y1 = 322, q = (e: number) => y1 - 34 - clamp((e - min) / (max - min)) * (y1 - y0 - 62), zle = t < 37.02 && Math.sin(T * 9) > 0; k.fillStyle = 'rgba(0,0,0,.45)'; k.beginPath(); k.roundRect(6, 14, 74, 332, 14); k.fill(); k.fillStyle = '#eef3f6'; k.beginPath(); k.roundRect(x - 13, y0 - 8, 26, y1 - y0 - 12, 13); k.fill(); k.beginPath(); k.arc(x, y1 - 14, 22, 0, 7); k.fill(); k.fillStyle = zle ? '#ff9a8a' : '#d8261c'; k.beginPath(); k.arc(x, y1 - 14, 15, 0, 7); k.fill(); k.fillRect(x - 5, q(t), 10, y1 - 16 - q(t)); k.strokeStyle = '#3a8a4a'; k.lineWidth = 4; k.beginPath(); k.moveTo(x - 15, q(37)); k.lineTo(x + 40, q(37)); k.stroke(); pis(k, '37,0', x + 31, q(37) + 14, 17, '#9fe08a', 'center', 800); k.shadowColor = '#000'; k.shadowBlur = 6; pis(k, `${t.toFixed(2).replace('.', ',')}`, 44, 372, 27, zle ? '#ff9a8a' : '#fff', 'center', 900); k.shadowBlur = 0; }
    /* štikútka */ if (this.stik >= 0) { const q = clamp(this.stik), x = CX - 108, yy = 8; k.fillStyle = 'rgba(0,0,0,.55)'; k.beginPath(); k.roundRect(x, yy, 216, 22, 11); k.fill(); k.fillStyle = q > 0.8 ? (Math.sin(T * 26) > 0 ? '#ff5a3c' : '#ffd45c') : '#7ac0ff'; k.beginPath(); k.roundRect(x + 3, yy + 3, Math.max(16, 210 * q), 16, 8); k.fill(); pis(k, q > 0.8 ? 'NÁDYCH! PUSTI PLYN' : 'štikútka', CX, yy + 12, 15, '#fff', 'center', 900); }
  }
  off() { if (!this.on) return; this.on = false; delete (this.c as any).step; this.Z.off(); this.o3.removeFromParent(); this.o3.geometry.dispose(); this.s3.geometry.dispose(); (this.s3.material as THREE.Material).dispose(); }
}

/* ------------------------------------------------------------------ štikútka ------------------------------------------------------------------ */
/** Dano štikúta. Pred každým hiknutím sa nadýchne; kto má vtedy nohu na plyne, myká celou sanitkou. */
export class Stikutka {
  on = true; n = 0; private t = 0; private T = 5.2; private nad = false; /** koľkokrát mal pri hiknutí nohu na plyne */ zle = 0;
  constructor(private m: Run, private po: Polievka, private hik?: (plyn: boolean) => void) { m.on('tick', (dt: number) => this.tik(dt)); m.clean(() => (po.stik = -1)); }
  private tik(dt: number) {
    if (!this.on || g.freeze || g.busy) { this.po.stik = this.on ? this.po.stik : -1; return; } const c = this.po.c; this.t += dt; this.po.stik = clamp(this.t / this.T); if (!this.nad && this.t > this.T - 1.15) { this.nad = true; g.snd.play('nadych', c.pos.x, c.pos.z, 0.7); } if (this.t < this.T) return;
    const plyn = c.ctl.thr > 0.15 && c.driver === g.player.h; this.t = 0; this.nad = false; this.n++; this.T = 4.6 + ((this.n * 0.618) % 1) * 2.8; g.snd.play('hik', c.pos.x, c.pos.z, 1); this.po.myk(plyn ? 1.55 : 0.22); if (plyn) this.zle++; g.hud.sub('Dano', 'Hik!', 0.9); this.hik?.(plyn);
  }
  prestan() { this.on = false; this.po.stik = -1; }
}

/* ------------------------------------------------------------------ hluk ------------------------------------------------------------------ */
/** Potichu za niekoho: plyn a rýchlosť robia hluk, ktorý sa zbiera a sám opadá. */
export class Hluk { h = 0; constructor(private c: Car) {} tik(dt: number) { const c = this.c, v = Math.abs(c.speed), t = Math.max(0, c.ctl.thr), n = 0.34 * t + 0.115 * v + (c.ctl.hand && v > 0.5 ? 1 : 0); this.h = clamp(this.h + (n > 0.56 ? (n - 0.5) * 1.05 : -0.34) * dt); return this.h; } }

/** auto stojí na mieste a v smere, ktorý mu určíme */
export function postavAuto(c: Car, x: number, z: number, yaw: number) { c.teleport(x, z, yaw); c.repair(); c.ctl.thr = c.ctl.steer = 0; c.ctl.brk = 1; }
/** kamera zozadu a zhora: vidno auto aj toho, kto kráča za ním; vráti funkciu, ktorá ju vypne */
export function kameraZa(c: Car, o: { d?: number; h?: number; l?: number; fov?: number } = {}) {
  const p = g.player, P = new THREE.Vector3(), L = new THREE.Vector3(); let Y = c.yaw, prvy = true; const f = (dt: number) => { Y += wrapPi(c.yaw - Y) * (1 - Math.exp(-1.7 * dt)); const uz = innerWidth < innerHeight ? 1.3 : 1, d = (o.d ?? 15) * uz, h = (o.h ?? 7.2) * uz, X0 = c.pos.x - Math.sin(Y) * d, Z0 = c.pos.z - Math.cos(Y) * d, lx = c.pos.x + Math.sin(Y) * (o.l ?? 1), lz = c.pos.z + Math.cos(Y) * (o.l ?? 1); if (prvy) { P.set(X0, c.pos.y + h, Z0); L.set(lx, c.pos.y + 1, lz); prvy = false; } const e = 1 - Math.exp(-5 * dt); P.lerp(new THREE.Vector3(X0, c.pos.y + h, Z0), e); L.lerp(new THREE.Vector3(lx, c.pos.y + 1, lz), 1 - Math.exp(-8 * dt)); const k = g.cam; k.position.copy(P); k.fov = o.fov ?? 52; k.up.set(0, 1, 0); k.updateProjectionMatrix(); k.lookAt(L); k.updateMatrixWorld(); g.gfx.fx.blur = 0; };
  p.cine = f; return () => { if (p.cine === f) p.cine = null; };
}
/** rada k jazde podľa ovládania */
export const RADA_JAZDA = TCH ? 'Plyn drž len chvíľu a *pusti ho*. Kým sa hladina nestíši, nepridávaj. Pred zákrutou brzdi skoro.' : '*[W]* drž len chvíľu a pusti. Kým sa hladina nestíši, nepridávaj. Pred zákrutou brzdi *skoro*.';
export const bliz = (c: Car, x: number, z: number) => hypot2(c.pos.x - x, c.pos.z - z);
