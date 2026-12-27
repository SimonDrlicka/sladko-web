import * as THREE from 'three';
import { UNDER } from '../core/area';
import { clamp, damp } from '../core/util';
import type { Human } from '../actors/human';
import type { Look } from '../actors/body';
import { P as M_ } from '../actors/body';
import { g } from '../game/ctx';
import { FL, KANAL, PALETY, PODSTAVEC, ROOMS, inRoom } from '../world/kanal';
import { TCH } from '../ui/touch';
import { CAST } from './ai';
import type { Run } from './core';
import type { Car } from '../veh/vehicle';
import { postav, veko } from './galset';
import { type Lod, sutina } from './lupset';
import { mur } from './prep';
import { hotovo } from './gal';
import { sign, text } from './set';
import { plan, tvar } from './tabula';

/** Veľký výplach: spoločný stav, minihry a trezorové dvere. */
export type P2 = [number, number];
export type V3 = [number, number, number];
/** čo sa už podarilo; prežije aj opakovanie od kontrolného bodu */
export const K = { vrecia: 0, zlato: false, mam: false, poplach: false, tabulka: false, kacky: 0, straty: 0, zost: [2, 2, 2, 2] };
export const novyK = () => Object.assign(K, { vrecia: 0, zlato: false, mam: false, poplach: false, tabulka: false, kacky: 0, straty: 0, zost: [2, 2, 2, 2] });
/** miesto v trezore vo svete: a pozdĺž dlhšej osi, b kolmo, y od podlahy */
export const T3 = (a: number, b: number, y: number): V3 => { const p = inRoom('trezor', a, b); return [p[0], FL + y, p[1]]; }, T2 = (a: number, b: number): P2 => inRoom('trezor', a, b);
/** natočenie v osiach trezora: 0 = v smere +a (k výťahu), π/2 = v smere −b */
export const TY = (r = 0) => Math.atan2(ROOMS.trezor.ux, ROOMS.trezor.uz) + r;

/* ------------------------------------------------------------------ trezor po lúpeži ------------------------------------------------------------------ */
const DV: { p?: THREE.Vector3 } = {};
/** trezorové dvere: 0 zatvorené, 1 dokorán do predsiene; pevné sú len zatvorené */
export function dvere(k: number) { const q = KANAL.parts.dvere; if (!q) return; DV.p ??= q.position.clone(); const h = T2(3, -5.3), a = k * 1.86, dx = DV.p.x - h[0], dz = DV.p.z - h[1], c = Math.cos(a), s = Math.sin(a); q.userData.volne = k > 0.02; q.position.set(h[0] + dx * c + dz * s, DV.p.y, h[1] - dx * s + dz * c); q.rotation.y = a; q.updateMatrix(); q.updateMatrixWorld(true); }
/** plynulé otvorenie alebo zatvorenie dverí; beží aj počas strihu */
export function hybDvere(m: Run, od: number, doo: number, s = 2.2) { let t = 0; dvere(od); const q = KANAL.parts.dvere.position; g.snd.play('trezor', q.x, q.z, 1); g.snd.play('metal', q.x, q.z, 0.6); m.on('tick', (dt: number) => { if (t >= 1) return; t = Math.min(1, t + dt / s); dvere(od + (doo - od) * t * t * (3 - 2 * t)); }); }
/** ukáže alebo skryje peniaze podľa toho, koľko ešte ostalo na paletách */
export function peniaze(zost: number[], zlato: boolean) { zost.forEach((n, i) => { for (const e of [0, 1]) KANAL.parts[`pal${i * 2 + e}`].userData.on = n > e; }); KANAL.parts.zlato.userData.on = zlato; }
let zv: (() => void) | null = null, zT = 0;
/** vo voľnej hre: pred lúpežou je trezor celý, po nej prázdny a bez steny */
export function trezorStav(dt: number) {
  if ((zT -= dt) > 0) return; zT = 0.7; const s = KANAL.parts.stena; if (!s || g.mis.cur) { if (g.mis.cur && zv) { zv(); zv = null; } return; } const L = hotovo('lup'); s.userData.on = !L; KANAL.parts.dvere.userData.on = true; if (KANAL.parts.dvere.userData.volne) dvere(0); peniaze(L ? [0, 0, 0, 0] : [2, 2, 2, 2], !L); const p = g.player.pos, blizko = L && UNDER.on && Math.hypot(s.position.x - p.x, s.position.z - p.z) < 70;
  if (blizko && !zv) { const M = mur(), F: (() => void)[] = [], q = M.S(0, 0, 0), v = T2(...PODSTAVEC), n = T2(2.8, 1.2), c = sign(0.9, 0.62, (k, W, H) => { k.fillStyle = '#fbf8ee'; k.fillRect(0, 0, W, H); text(k, 'BÚB banka', W / 2, H * 0.16, H * 0.13, '#2b3fae', { b: 900 }); text(k, 'Nič sa nestalo.', W / 2, H * 0.42, H * 0.19, '#1a1a1a', { b: 900 }); text(k, 'Chýba len stena.', W / 2, H * 0.64, H * 0.14, '#1a1a1a'); text(k, 'Poplatok za prečítanie: 1 €', W / 2, H * 0.86, H * 0.09, '#a8281e'); }, 420); F.push(postav(sutina(1.3), q[0], q[2], M.y, FL), postav(veko(), v[0], v[1], 0, FL + 1.02), postav(c, n[0], n[1], TY(Math.PI), FL + 1.55)); zv = () => F.forEach((f) => f()); } else if (!blizko && zv) { zv(); zv = null; }
}
void PALETY;

/* ------------------------------------------------------------------ pohyb postáv v strihu ------------------------------------------------------------------ */
/** postava prejde po bodoch a zastane; beží aj počas strihu */
export function chod(m: Run, h: Human, pts: P2[], v = 1.7, koniec?: () => void, cakaj = 0) { let i = 0, on = true, w = cakaj; h.ai.kind = 'free'; m.on('tick', (dt: number) => { if (!on || (w -= dt) > 0) return; if (h.mode !== 'idle' && h.mode !== 'hands' && h.mode !== 'talk') h.set('idle'); if (g.peds.move(h, pts[i][0], pts[i][1], v, dt, false) < 0.32 && ++i >= pts.length) { on = false; h.v = 0; koniec?.(); } }); return () => { on = false; h.v = 0; }; }
/** drží hráč potvrdzovacie tlačidlo? */
export const drzi = () => g.input.down('KeyE', 'Space', 'P0', 'P2', 'P7') || g.input.mouse(0) || g.input.touch.drz;
export const stlacil = () => g.input.hit('KeyE', 'P2', 'P0', 'Space', 'Enter') || g.input.click(0);
/** vloží plátno medzi hru a ukazovatele */
export function platno(m: Run, w: number, h: number, css: string, cls = '') { const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = cls; c.style.cssText = 'position:fixed;pointer-events:none;' + css; document.getElementById('ui')!.before(c); let on = true; const off = () => { if (on) c.remove(); on = false; }; m.clean(off); return { k: c.getContext('2d')!, c, off }; }
const F = '"Avenir Next Condensed","Arial Narrow",Arial,sans-serif'; export const pis = (k: CanvasRenderingContext2D, s: string, x: number, y: number, v: number, c: string, al: CanvasTextAlign = 'center', b = 800, w?: number) => { k.font = `${b} ${v}px ${F}`; k.textAlign = al; k.textBaseline = 'middle'; k.fillStyle = c; k.fillText(s, x, y, w); };
/** vzhľad v bielych montérkach AROMA-KANÁLu */
export const vBielom = (L: Partial<Look>): Partial<Look> => ({ ...L, top: 0xf1f1ec, bottom: 0xf1f1ec, extra: 0x7a4fb0, mask: ((L.mask || 0) & (M_.HAIR | M_.LONG | M_.BUN | M_.MOUST | M_.BEARD | M_.GLASS | M_.SHADES)) | M_.VEST });

/* ------------------------------------------------------------------ úsmev do kamery výťahu ------------------------------------------------------------------ */
const PASMA: [number, string][] = [[0.2, 'smutný'], [0.42, 'služobne milý'], [0.6, 'AKURÁT'], [0.8, 'ako na svadbe'], [1.01, 'ako pred voľbami']];
const HLAS = ['Smutných neprijímame. Skúste to znova.', 'To je málo. S takou tvárou sa chodí na pohreb.', 'Úsmev prijatý. Vitajte, Miloš. Vitajte, Miloš. Idete dolu.', 'Toto nie je svadba. Uberte.', 'Voľby už boli. Nikto vám neverí.'];
/** drž a pusti: úsmev musí skončiť v pásme akurát. Po troch pokusoch pomôže strážnik. */
export async function usmev(m: Run, vlavo: string) {
  const Z = platno(m, 960, 640, 'left:50%;top:42.5%;width:min(84vw,91vh);aspect-ratio:3/2;transform:translate(-50%,-50%);border-radius:1.4vh;box-shadow:0 0 0 1.1vh #20262b,0 0 0 1.5vh #59646c,0 0 0 200vmax #0d1114ee'), k = Z.k, p = g.player, L0 = vBielom(p.h.look), L1 = vBielom(g.peds.npcs.get(vlavo)?.h.look ?? CAST[vlavo].look), mob = TCH ? document.getElementById('touch') : null; mob?.classList.add('mini'); m.clean(() => mob?.classList.remove('mini')); let u = 0, v = 0, t = 0, stav: 'caka' | 'drzi' | 'von' = 'caka', pokus = 0, bl = 0, vys = -1, us = 0;
  const kresli = () => {
    const G = k.createLinearGradient(0, 0, 960, 640); G.addColorStop(0, '#6f8790'); G.addColorStop(1, '#46585f'); k.fillStyle = G; k.fillRect(0, 0, 960, 640); for (let i = 0; i < 6; i++) { k.fillStyle = i % 2 ? '#ffffff12' : '#00000014'; k.fillRect(i * 160, 0, 160, 640); } k.fillStyle = '#2f3b40'; k.fillRect(476, 0, 8, 470); k.fillStyle = '#c9cdd0'; k.fillRect(0, 350, 960, 12);
    k.save(); k.translate(0, Math.sin(t * 1.3) * 3); tvar(k, vlavo, 170, 300, 170, 0.36, L1); tvar(k, 'strazca', 800, 306, 182, 0.4); tvar(k, 'vendo', 480, 262, 262, u, L0); k.restore();
    for (let y = 0; y < 640; y += 4) { k.fillStyle = 'rgba(8,26,24,.17)'; k.fillRect(0, y, 960, 2); } k.fillStyle = '#071512c8'; k.fillRect(0, 486, 960, 154); k.fillStyle = `rgba(220,40,30,${Math.sin(t * 5) > 0 ? 1 : 0.2})`; k.beginPath(); k.arc(36, 36, 11, 0, 7); k.fill(); pis(k, 'KAMERA VÝŤAHU', 60, 37, 28, '#dff5ea', 'left'); pis(k, 'USMEJTE SA, PROSÍM', 924, 37, 28, '#dff5ea', 'right');
    let a = 0; PASMA.forEach(([b, s], i) => { const x0 = 40 + a * 880, x1 = 40 + Math.min(1, b) * 880, ok = i === 2; k.fillStyle = ok ? '#2fae5a' : i === 1 || i === 3 ? '#b98a22' : '#a23a2c'; k.fillRect(x0 + 2, 540, x1 - x0 - 4, 34); pis(k, s, (x0 + x1) / 2, 520, ok ? 25 : 21, ok ? '#8dffb0' : '#d7e4de', 'center', ok ? 900 : 700, x1 - x0 - 6); a = Math.min(1, b); }); const x = 40 + u * 880; k.fillStyle = '#ffffff'; k.beginPath(); k.moveTo(x, 536); k.lineTo(x - 13, 516); k.lineTo(x + 13, 516); k.fill(); k.fillRect(x - 3, 534, 6, 46); pis(k, stav === 'von' ? (vys === 2 ? 'ÚSMEV PRIJATÝ' : 'ÚSMEV ZAMIETNUTÝ') : TCH ? 'Drž prst na obrazovke a pusti, keď je úsmev akurát' : 'Drž [E] a pusti, keď je úsmev akurát', 480, 608, 27, stav === 'von' ? (vys === 2 ? '#8dffb0' : '#ff9a86') : '#ffffff');
  };
  g.freeze = true; p.lock = true; g.hud.cine(true); m.obj(''); kresli();
  await m.until((dt) => {
    t += dt; if ((bl -= dt) < 0) { bl = 1 / 30; kresli(); } if (stav === 'von') { us -= dt; if (vys !== 2) u = damp(u, 0, 2.2, dt); if (us > 0) return false; if (vys === 2) return true; stav = 'caka'; v = 0; return false; }
    const d = drzi(); if (stav === 'caka') { if (d) { stav = 'drzi'; v = 0.1; } else u = damp(u, 0, 4, dt); return false; } if (d && u < 1) { v = damp(v, 0.62, 2.4, dt); u = clamp(u + v * dt); if (Math.random() < dt * 9) g.snd.play('cvak', p.pos.x, p.pos.z, 0.12); return false; }
    stav = 'von'; pokus++; vys = PASMA.findIndex(([b]) => u < b); if (vys < 0) vys = 4; if (vys !== 2 && pokus >= 3) { u = 0.51; vys = 2; void m.say('strazca', 'Ukážte, to ja mám nacvičené. Sýýýr.').catch(() => {}); us = 3.2; g.snd.ui('check'); return false; } us = vys === 2 ? 3 : 2.5; g.snd.ui(vys === 2 ? 'check' : 'fail'); void m.say('Výťah', HLAS[vys]).catch(() => {}); return false;
  });
  Z.off(); mob?.classList.remove('mini'); g.freeze = false; p.lock = false; g.hud.cine(false); return pokus;
}

/* ------------------------------------------------------------------ zrkadlo so strážnikom ------------------------------------------------------------------ */
export type Pohlad = 'cita' | 'susti' | 'pozera';
/** okrúhle zrkadlo v rohu obrazu: strážnik číta noviny, zašuští a potom sa pozrie */
export class Zrkadlo {
  st: Pohlad = 'cita'; private T = 4.5; private t = 0; private b = 0; private y = 0; private Z: ReturnType<typeof platno>;
  constructor(m: Run, private kr = 1) { this.Z = platno(m, 420, 420, 'left:3vw;top:21vh;width:30vh;height:30vh;border-radius:50%;border:1vh solid #aeb6ba;box-shadow:0 1vh 3vh #000b,inset 0 0 4vh #000a'); }
  off() { this.Z.off(); }
  /** vráti stav po uplynutí dt */
  update(dt: number) {
    this.t += dt; this.T -= dt; if (this.T < 0) { const R = Math.random; if (this.st === 'cita') { this.st = 'susti'; this.T = 0.95; g.snd.play('grass', g.player.pos.x, g.player.pos.z, 0.9); } else if (this.st === 'susti') { this.st = 'pozera'; this.T = 1.4 + R() * 1.1; g.snd.play('swing', g.player.pos.x, g.player.pos.z, 0.5); } else { this.st = 'cita'; this.T = (3.4 + R() * 3.2) * this.kr; } }
    this.y = damp(this.y, this.st === 'pozera' ? 1 : this.st === 'susti' ? 0.16 : 0, this.st === 'pozera' ? 15 : 7, dt); if ((this.b -= dt) < 0) { this.b = 1 / 24; this.kresli(); } return this.st;
  }
  private kresli() {
    const k = this.Z.k, s = this.st, tr = s === 'susti' ? Math.sin(this.t * 48) * 5 : 0; k.save(); k.fillStyle = '#d9d4c4'; k.fillRect(0, 0, 420, 420); k.fillStyle = '#b9b3a0'; k.fillRect(0, 300, 420, 120); k.fillStyle = '#1c2f6e'; k.fillRect(70, 250, 280, 60); k.fillStyle = '#2b3fae'; k.fillRect(150, 40, 120, 40); pis(k, 'BÚB', 210, 61, 34, '#ffffff', 'center', 900); tvar(k, 'strazca', 210, 190, 140);
    k.translate(210 + tr, 236 + this.y * 122); k.rotate(tr * 0.006); k.fillStyle = '#00000030'; k.fillRect(-118, -84, 244, 190); for (const e of [-1, 1]) { k.save(); k.transform(1, 0.05 * e, 0, 1, 0, 0); k.fillStyle = e < 0 ? '#f1ecdc' : '#e7e1ce'; k.fillRect(e < 0 ? -122 : 0, -92, 122, 186); k.fillStyle = '#5a574c'; for (let i = 0; i < 9; i++) k.fillRect(e < 0 ? -112 : 12, -30 + i * 13, 98 - (i % 3) * 12, 4); k.restore(); } pis(k, 'GALANTSKÝ HLÁSNIK', 0, -76, 20, '#1a1a1a', 'center', 900); pis(k, 'KRÍŽOVKA', 0, -51, 22, '#a8281e', 'center', 900); k.fillStyle = '#e8b896'; for (const e of [-1, 1]) { k.beginPath(); k.ellipse(120 * e, 14, 13, 22, 0, 0, 7); k.fill(); } k.restore();
    if (s === 'pozera') { pis(k, '!', 352, 110, 110, '#d2261a', 'center', 900); k.strokeStyle = '#d2261a'; k.lineWidth = 16; k.beginPath(); k.arc(210, 210, 202, 0, 7); k.stroke(); } else if (s === 'susti') pis(k, 'šuch', 336, 116, 40, '#6a5a1a', 'center', 900);
  }
}

/* ------------------------------------------------------------------ váha pod poklopom ------------------------------------------------------------------ */
/** ihla sa kýve; treba stlačiť [E], keď je v zelenom. Vráti true, ak váha nič nezistila. */
export async function vaha(m: Run, napisy: string[], krok?: (i: number) => void) {
  const Z = platno(m, 720, 300, 'left:50%;bottom:19vh;width:min(84vw,62vh);aspect-ratio:12/5;transform:translateX(-50%)'), k = Z.k; let t = Math.random() * 3, i = 0, bl = 0, st = 0, dobre = true; const x = () => Math.sin(t * (1.75 + i * 0.4)) * 0.9 + Math.sin(t * 4.3) * 0.1, ZN = 0.3;
  const kresli = () => { k.clearRect(0, 0, 720, 300); k.fillStyle = '#12161acc'; k.beginPath(); k.roundRect(4, 4, 712, 292, 22); k.fill(); pis(k, napisy[i] ?? '', 360, 40, 30, '#ffffff', 'center', 800, 680); k.save(); k.translate(360, 282); for (let a = -60; a <= 60; a += 4) { const v = a / 60, ok = Math.abs(v) < ZN; k.save(); k.rotate((a * Math.PI) / 180); k.fillStyle = ok ? '#2fd06a' : Math.abs(v) < 0.6 ? '#e0a01a' : '#d2362a'; k.fillRect(-5, -206, 10, ok ? 40 : 26); k.restore(); } k.rotate((clamp(x(), -1, 1) * 60 * Math.PI) / 180); k.fillStyle = st > 0 ? '#ffe28a' : '#f4f6f7'; k.beginPath(); k.moveTo(-7, 0); k.lineTo(0, -196); k.lineTo(7, 0); k.fill(); k.beginPath(); k.arc(0, 0, 17, 0, 7); k.fill(); k.restore(); pis(k, 'VÁHA', 74, 268, 24, '#9aa4ac', 'center', 900); };
  let pred = false; await m.until((dt) => { if (st > 0) { st -= dt; if (st <= 0) { i++; if (i >= napisy.length) return true; } } else t += dt; if ((bl -= dt) < 0) { bl = 1 / 40; kresli(); } if (!pred) { if (!drzi()) pred = true; return false; } if (st <= 0 && stlacil()) { const ok = Math.abs(clamp(x(), -1, 1)) < ZN; st = 0.5; g.snd.play(ok ? 'cvak' : 'pisk', g.player.pos.x, g.player.pos.z, 1); if (!ok) { dobre = false; return true; } krok?.(i); } return false; }); Z.off(); return dobre;
}

/* ------------------------------------------------------------------ partia ------------------------------------------------------------------ */
/** koho si hráč vybral pri plánovaní */
export const parta = () => { const S = plan(); return { a: S.a ?? 'ticho', zam: S.zam ?? 'duri', hak: S.hak ?? 'nika', sof: S.sof ?? 'risko' }; };
/** replika podľa toho, kto z dvojice je v partii: rz({ duri: '…', zoli: '…' }) */
export const rz = (o: Record<string, string>): [string, string] => { const q = parta(), k = [q.zam, q.hak, q.sof].find((e) => o[e]) ?? Object.keys(o)[0]; return [k, o[k]]; };
/** plávajúci Ferdinand s nákladom na streche auta */
export function lodNaStrechu(L: Lod, c: Car) { L.o.removeFromParent(); L.o.scale.setScalar(0.8); L.o.position.set(0, Math.max(c.s.rf[1], c.s.rr[1]) - 0.02, (c.s.rf[0] + c.s.rr[0]) / 2 - 0.1); L.o.rotation.set(0, 0, 0); c.mesh.add(L.o); }
