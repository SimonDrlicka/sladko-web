import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { clamp, vyber } from '../core/util';
import type { Human } from '../actors/human';
import type { Car } from '../veh/vehicle';
import type { Run } from './core';
import { borrow } from './ai';
import { scene, stand } from './scene';
import { C, H, diel } from './galset';
import { SM, bez } from './ser';
import { fronta } from './sen';
import { Barnabas, Plavba, VAH, sirka } from './rieka';
import { KMENE, RADY, S_KON } from './ser3';
import { VAG } from './ser4';
import { Drezina, VLECKA, vagony } from './drezina';
import { KorbaDelo } from './ser6';

/** Sereď mimo príbehu: pošta po vode s Vašom, zemiaková strelnica na halde a drezína na čas. */
type Rec = [string, string][];
const P = () => g.player, R = Math.random, F = () => (g.save ? (g.save.flags ??= {}) : ({} as Record<string, number>));
const job = (id: string, name: string, sub: string, run: (m: Run) => Promise<void>) => g.mis.job({ id, name, sub, ico: '', req: [], rew: 0, run });
const cas = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
/** hlášky idú jedna po druhej; nová sa pridá, len keď už nikto nehovorí */
function hlasky(m: Run) { const vrav = fronta(m); let rad = 0; return (L: Rec, vzdy = false) => { if (rad > 0 && !vzdy) return; rad++; vrav([...L]); void m.wait(2.3 * L.length).then(() => rad--, () => {}); }; }
/** hráč vystúpi, auto ostane, kde stojí; v noci sa počká na ráno */
const priprav = () => { const p = P(); if (p.car) p.leave(true); if (g.hour < 6 || g.hour > 18.4) { if (g.hour > 18.4) g.day++; g.hour = 7; } };
/** postava sa vráti na svoje miesto a hráč si stane pred ňu */
const pred = (id: string, h: Human, d = 1.7) => { const [x, z, y] = SM[id]; if (h.car) g.peds.unboard(h); Object.assign(h, { x, z, y: town.height(x, z), yaw: y, v: 0, lookAt: null }); stand(x + Math.sin(y) * d, z + Math.cos(y) * d, x, z); };
function vysledok(kluc: string, v: number, lepsi: (a: number, b: number) => boolean) { const f = F(), s = f[kluc]; if (s && !lepsi(v, s)) return false; f[kluc] = v; return true; }

/* ------------------------------------------------------------------ pošta po vode ------------------------------------------------------------------ */
export async function plavba() {
  const p = P(); let n = 0, hp = 1; const ok = await job('plavba', 'Pošta po vode', 'Tri eurá za balík, sprcha zadarmo', async (m) => {
    let W!: Human, A!: Plavba; await scene(m, () => { priprav(); bez(m, 'plt'); W = borrow(m, 'vaso', SM.vaso[0], SM.vaso[1], 0); A = new Plavba(m, 7888.5, -9417.5, 0.36, W); }); const L = A.L, rec = hlasky(m), B = new Barnabas(m, A);
    for (const [s, w, k, d] of RADY) { const S = s + (R() - 0.5) * 40, O = w + (R() - 0.5) * 16; for (let i = 0; i < k; i++) { const q = S + i * 9, M = sirka(q) * 0.55; A.na('balik', q, clamp(O + i * d, -M, M)); } } for (const [s, w] of KMENE) { const q = s + (R() - 0.5) * 24, M = sirka(q) * 0.7; A.na('kmen', q, clamp(w + (R() - 0.5) * 20, -M, M)); }
    m.obj('Vylov čo najviac *balíkov* a pláv k lodenici'); g.hud.help('[A] [D] kormidluješ, [W] pridáš, [S] brzdíš.', '', 6); rec([['vaso', 'Tá hala mi dala zmluvu! Tri eurá za každý balík, čo vytiahnem. Do vody ich vraj nosí vietor.'], ['dano', 'Takže sme doručovatelia?'], ['vaso', 'Skôr zberný dvor. Ale na vlnách!']], true);
    B.onVlna = () => rec([vyber<[string, string]>([['vaso', 'Barnabáš! Prišiel si po desiatu?'], ['vaso', 'Zdvihni nohy, ide zospodu!']])]); A.onHit = (k) => rec([vyber<[string, string]>(k === 'kmen' ? [['vaso', 'To bol strom! Starší než ja!'], ['dano', 'Prepáč, strom.']] : k === 'pilier' ? [['vaso', 'Hovoril som, že neuhnú!'], ['dano', 'Ten pilier tam predtým nebol!']] : [['vaso', 'Neotĺkaj mi plť, je po dedovi!'], ['dano', 'Chcel som sa len pozrieť.']])]);
    let des = 0; A.onBalik = () => { if (A.n === 10 && des < 1) { des = 1; rec([['vaso', 'Desať! Keby toľko vozila pošta, boli by Vianoce aj v júni.']]); } else if (A.n === 20 && des < 2) { des = 2; rec([['vaso', 'Dvadsať! Plť sa nám ponára od samej dobročinnosti.']]); } }; let pol = false; m.clean(() => { m.bar('Plť', -1); m.count('Balíky', null); m.count('Lodenica', null); });
    await m.until(() => { const s = L.kde.s; m.bar('Plť', A.hp); m.count('Balíky', `${A.n}`); m.count('Lodenica', `${Math.max(0, Math.round((S_KON - s) / 10) * 10)} m`); if (A.hp <= 0) m.fail('Plť sa rozpadla na osem kmeňov. Vašo ich už zbiera a počíta, či sú všetky.'); if (!B.on && s > 300) { B.on = true; B.cak = 4; } if (!pol && s > VAH.L / 2) { pol = true; rec([['vaso', 'Polovica! Odtiaľto je to už len z kopca. Teda po prúde.']]); } return s > S_KON; });
    n = A.n; hp = A.hp; B.on = false; m.obj(''); rec([['vaso', 'Lodenica! Vykladáme. Späť ideme na prívese, proti prúdu ani kosačka nepomôže.']], true); await m.wait(3.6); await scene(m, () => { A.koniec([SM.plt[0], SM.plt[1], SM.plt[2]]); pred('vaso', W); });
  }); if (!ok) return; const r = vysledok('plavba', n, (a, b) => a > b), e = n * 3 + Math.round(hp * 20); p.earn(e, 'pošta po vode'); g.hud.big(r && n ? 'REKORD RIEKY' : 'DORUČENÉ PO VODE', `Balíky: ${n}, plť: ${Math.round(hp * 100)} %`, 'pass', 3.6); g.snd.ui('pass');
}

/* ------------------------------------------------------------------ zemiaková strelnica ------------------------------------------------------------------ */
interface Bal { o: THREE.Object3D; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; b: number; f: number; t: number; c: number }
const KDE: [number, number, number] = [6646, -7386, -H], FARBY = [0xe23b2e, 0x2f7fd0, 0x2fae6a, 0xd050a0, 0xf07a1e];
const nafuk = (r: number, c: number) => { const o = diel([[new THREE.SphereGeometry(r, 18, 14).scale(1, 1.16, 1), c, 0, 0, 0], [new THREE.ConeGeometry(r * 0.13, r * 0.18, 8), c, 0, -r * 1.2, 0], [C(0.012, 0.012, 1.3, 4), 0xe8e4da, 0, -r * 1.25 - 0.65, 0]], 0.28); o.castShadow = true; return o; };
export async function strelnica() {
  const p = P(); let b = 0, tr = 0, vy = 0; const ok = await job('strelnica', 'Zemiaková strelnica', 'Šesťdesiat sekúnd a vedro zemiakov', async (m) => {
    const L: Bal[] = []; let V!: Car, G!: KorbaDelo, N!: Human, zl = 0, zlt = 0, od = 0; const rec = hlasky(m); m.clean(() => { for (const q of L) q.o.removeFromParent(); });
    const pukni = (q: Bal) => { L.splice(L.indexOf(q), 1); q.o.removeFromParent(); q.o.traverse((e: any) => e.geometry?.dispose()); b += q.b; tr++; zl = 0; G.tref++; g.fx.bits(7, q.x, q.y, q.z, 16, q.c, 5, 0.2, 1.1); for (let i = 0; i < q.b * 3; i++) g.fx.add(9, q.x, q.y, q.z, (R() - 0.5) * 5, R() * 4, (R() - 0.5) * 5, 0.9, 0.3, 0.06, 0xffe07a, 1, 2, 1); g.snd.play('puk', q.x, q.z, 2); g.snd.ui(q.b === 5 ? 'check' : 'tick'); if (q.b === 5) rec([(([['nikel', 'Zlatý! Ten bol na moje šesťdesiate narodeniny. Nič to, už boli.'], ['nikel', 'Ďalší zlatý! Za taký zásah boli v hute prémie.'], ['nikel', 'Zase zlatý? Vy tie zemiaky snáď pilotujete!']]) as Rec)[zlt++ % 3]]); else if (tr === 1) rec([['nikel', 'Zásah! Newton by mal radosť.']]); };
    const zasah = (q: { x: number; y: number; z: number }, x0: number, y0: number, z0: number) => { const dx = q.x - x0, dy = q.y - y0, dz = q.z - z0, D = dx * dx + dy * dy + dz * dz || 1e-6; for (const e of L) { const t = clamp(((e.x - x0) * dx + (e.y - y0) * dy + (e.z - z0) * dz) / D); if (Math.hypot(x0 + dx * t - e.x, y0 + dy * t - e.y, z0 + dz * t - e.z) < e.r * 1.12 + 0.12) { pukni(e); return true; } } return false; };
    await scene(m, () => { priprav(); bez(m, 'delo'); V = m.car('multikara', ...KDE, { col: 0xd9761f, kin: true }); V.tag = 'noenter'; N = borrow(m, 'nikel', KDE[0] + 3.4, KDE[1] - 3.2, -1.2, 'idle'); G = new KorbaDelo(m, V, zasah, (x, y, z, t) => L.some((e) => Math.hypot(e.x + e.vx * t - x, e.y + e.vy * t - y, e.z + e.vz * t - z) < e.r * 1.2 + 0.15)); });
    m.obj('Zostreľ čo najviac *balónov*'); g.hud.help('Mier *myšou*, strieľaj *ľavým tlačidlom* alebo [E]. Malý balón je za 2 body, *zlatý* za 5.', '', 8); rec([['nikel', 'Balóny som kúpil na meranie vetra. Vietor už poznám, tak ich pokojne zostreľte.']], true); let kon = false, dl = 0; m.timer('Čas', 60, () => { kon = true; }); m.clean(() => m.count('Body', null));
    await m.until((dt) => {
      if (dt <= 0) return kon; m.count('Body', `${b}`); if (G.vys > od) { od = G.vys; zl++; if (zl === 7) rec([['nikel', 'Mierte pred neho, kolega! Zemiak potrebuje čas na cestu.']]); }
      if ((dl -= dt) < 0 && L.length < 9) { dl = 0.45 + R() * 0.5; const k = R() < 0.09 ? 5 : R() < 0.42 ? 2 : 1, D = 26 + R() * 44, a = KDE[2] + (R() - 0.5) * 1.5, x = KDE[0] + Math.sin(a) * D, z = KDE[1] + Math.cos(a) * D, r = k === 5 ? 0.5 : k === 2 ? 0.62 : 1.05, c = k === 5 ? 0xffc21a : vyber(FARBY), o = nafuk(r, c); g.gfx.scene.add(o); o.scale.setScalar(0.01); L.push({ o, x, y: town.height(x, z) + 0.6, z, vx: (R() - 0.5) * 2.4 * Math.sqrt(k), vz: (R() - 0.5) * 2.4 * Math.sqrt(k), vy: (2 + R() * 1.6) * (k === 5 ? 1.9 : k === 2 ? 1.35 : 1), r, b: k, f: R() * 9, t: 0, c }); }
      for (const q of [...L]) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.o.position.set(q.x + Math.sin(q.t * 1.7 + q.f) * 0.12, q.y, q.z); q.o.rotation.z = Math.sin(q.t * 1.7 + q.f) * 0.08; q.o.scale.setScalar(Math.min(1, 0.05 + q.t * 2.6)); if (q.y > 58) { L.splice(L.indexOf(q), 1); q.o.removeFromParent(); } } N.lookAt = L.length ? { x: L[0].x, y: L[0].y, z: L[0].z } : null; return kon;
    }); vy = G.vys; m.obj(''); rec([['nikel', 'Stačí! Zvyšok zemiakov je na večeru.']], true); await m.wait(2.4); await scene(m, () => { G.koniec(); pred('nikel', N); });
  }); if (!ok) return; const r = vysledok('strel', b, (x, y) => x > y); p.earn(b, 'strelnica'); g.hud.big(r && b ? 'REKORD HALDY' : 'KONIEC STREĽBY', `Body: ${b}, zásahy: ${tr} z ${vy}`, 'pass', 3.6); g.snd.ui('pass');
}

/* ------------------------------------------------------------------ drezína na čas ------------------------------------------------------------------ */
/** časy na zlato a striebro v sekundách */
export const DREZ: [number, number] = [165, 195];
export async function drezinka() {
  const p = P(); let t = 0; const ok = await job('drezina', 'Drezína na čas', 'Dva kilometre, jedna páka, žiadny motor', async (m) => {
    let A!: Drezina, J!: Human; const rec = hlasky(m), T = g.trains; for (const q of [...T.list]) T.remove(q); T.hold = true; m.clean(() => (T.hold = false));
    await scene(m, () => { priprav(); const q = VLECKA.at(62), M = borrow(m, 'marienka', q.x, q.z, 0, 'idle'); J = borrow(m, 'janko', q.x, q.z, 0, 'idle'); p.warp(q.x + 3, q.z, 0); A = new Drezina(m, 62, J, M); A.vag = vagony(m, VAG); }); A.sadni();
    g.hud.help('Striedaj *[W]* a *[S]*: ťahaj páku vždy na opačnú stranu. *[A]* a *[D]* prehodia koľaj.', '', 9); m.obj('Dôjdi po *vlečke* na stanicu čo najrýchlejšie'); rec([['marienka', 'Stopujem! Rekord okresu drží Jankov dedo. Mal na to koňa.'], ['janko', 'Kôň sa neráta. Kôň nevie striedať ruky!']], true);
    A.onVagon = () => rec([vyber<[string, string]>([['janko', 'To bol vagón! Bol veľký a hnedý, ako si ho mohol nevidieť?'], ['dano', 'Preskočili sme! Videli ste to?'], ['marienka', 'Drezíny neskáču! To sa fyzicky nedá!']])], true); let pol = false; m.clean(() => { m.count('Čas', null); m.count('Stanica', null); m.bar('Drezína', -1); }); A.stop = 2107;
    await m.until((dt) => { t += dt; const s = A.V.s; m.count('Čas', cas(t)); m.count('Stanica', `${Math.max(0, Math.round((2080 - s) / 10) * 10)} m`); m.bar('Drezína', A.hp); if (A.hp <= 0) m.fail('Drezína sa rozsypala na podvaly. Marienka zastavila stopky a Janko zbiera skrutky.'); if (!pol && s > 1080) { pol = true; rec([['janko', 'Polovica! Necítim ruky. Ani nohy. Vlastne ani chrbát.']]); } return s > 2080; });
    m.obj(''); rec([t <= DREZ[0] ? ['marienka', 'Nový rekord! Kôň môže ísť domov.'] : ['marienka', 'Pekné. Kôň bol rýchlejší, ale nepovieme mu to.']], true); await m.until(() => A.V.v < 0.2); await m.wait(1.4); await scene(m, () => { A.konci(); p.st = 'foot'; pred('janko', J); });
  }); if (!ok) return; const r = vysledok('drez', Math.round(t), (a, b) => a < b), k = t <= DREZ[0] ? 0 : t <= DREZ[1] ? 1 : 2; p.earn([110, 70, 35][k], 'drezína'); g.hud.big(['ZLATO', 'STRIEBRO', 'BRONZ'][k], `Čas ${cas(t)}${r ? ', tvoj najlepší' : `, najlepší ${cas(F().drez)}`}`, 'pass', 3.8); g.snd.ui('pass');
}
