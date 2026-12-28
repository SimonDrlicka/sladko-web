import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { HJ, MOSTIKY, odBrehu } from '../core/jaz';
import { randomLook, type Human } from '../actors/human';
import { PLAV } from '../actors/player';
import type { Lod } from '../veh/lode';
import { KAMI_Y, TOB, VEZA_Y } from '../world/senecaqua';
import type { Run } from './core';
import { actor, firework } from './ai';
import { scene, wx } from './scene';
import { robota } from './gal';
import { fronta } from './sen';
import { osoba } from './ser1';
import { ukon } from './story3';
import { diel, rekvizita } from './galset';
import { brana } from './sncset';
import { SN, VL } from './snc';
import { brigada } from './snc3';
import { doPlaviek } from './snc8';
import { Jazda, JazdaP, Pruhy, doBazena, dra } from './tobogan';
import { Draha, Super, Trat, ciel, cln, naLod, posad, ustal, type P2 } from './voda';
import { clamp, hypot2, vyber, wrapPi } from '../core/util';

/** Senec mimo príbehu: preteky a skoky s Vrtuľom, vodná hliadka so Soňou, kukuričná brigáda, tobogany na čas a okružná jazda vláčikom. */
type Rec = [string, string][]; type P3 = [number, number, number];
const P = () => g.player, R = Math.random, F = (): Record<string, any> => (g.save ? (g.save.flags ??= {}) : {}), near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
const job = (id: string, name: string, sub: string, run: (m: Run) => Promise<void>) => g.mis.job({ id, name, sub, ico: '', req: [], rew: 0, run });
const cas = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, desat = (t: number) => t.toFixed(1).replace('.', ',') + ' s';
/** hlášky idú jedna po druhej; nová sa pridá, len keď už nikto nehovorí */
function hlasky(m: Run) { const vrav = fronta(m); let rad = 0; return (L: Rec, vzdy = false) => { if (rad > 0 && !vzdy) return; rad++; vrav([...L]); void m.wait(2.3 * L.length).then(() => rad--, () => {}); }; }
/** hráč vystúpi z auta aj z člna; v noci sa počká na ráno */
const priprav = () => { const p = P(); if (p.car) p.leave(true); if (p.lod) p.vystup(true); if (g.hour < 7 || g.hour > 18.2) { if (g.hour > 18.2) g.day++; g.hour = 10; } };
/** zapíše výsledok, ak je lepší; true = nový rekord */
function vysledok(k: string, v: number, lepsi: (a: number, b: number) => boolean) { const f = F(), s = f[k]; if (s !== undefined && !lepsi(v, s)) return false; f[k] = v; return true; }
/** dovolenkár alebo dovolenkárka v plavkách */
function plavec(m: Run, meno: string, zena: boolean, x: number, z: number, mode: any) { let s = 5400 + Math.floor(R() * 4000); for (let i = 0; i < 60 && randomLook(s, 'plaz').female !== zena; i++) s += 7; return osoba(m, meno, x, z, R() * 6, mode, 'plaz', s); }
const na = (B: number[][]): P2[] => B.map((q) => [q[0], -q[1]]);

/* ------------------------------------------------------------------ preteky na vode ------------------------------------------------------------------ */
interface VT { n: string; s: string; d: 'cln' | 'skuter'; kol: number; /** tempo súperov */ v: number[]; p: number; br: number; B: P2[] }
export const VTR: VT[] = [
  { n: 'Kolečko okolo ostrova', s: 'člny, dve kolá a jeden mostík', d: 'cln', kol: 2, v: [16.6, 15.8, 15], p: 90, br: 8, B: na([[-16948, 1618], [-16918, 1688], [-16850, 1738], [-16765, 1776], [-16700, 1788], [-16620, 1784], [-16548, 1744], [-16520, 1676], [-16556, 1604], [-16632, 1558], [-16716, 1522], [-16806, 1500], [-16884, 1512], [-16930, 1560]]) },
  { n: 'Západné rameno', s: 'skútre, tri kolá popri pláži', d: 'skuter', kol: 3, v: [20.4, 19.4, 18.4], p: 120, br: 6, B: na([[-16890, 1448], [-16960, 1410], [-17060, 1392], [-17180, 1390], [-17285, 1398], [-17318, 1424], [-17290, 1448], [-17230, 1444], [-17180, 1440], [-17080, 1444], [-16980, 1448]]) },
  { n: 'Dlhá voda', s: 'člny úžinou na druhé jazero a späť', d: 'cln', kol: 1, v: [17.2, 16.4, 15.6], p: 180, br: 12, B: na([[-16480, 1838], [-16380, 1848], [-16260, 1862], [-16080, 1866], [-15980, 1848], [-15880, 1814], [-15780, 1774], [-15690, 1728], [-15590, 1692], [-15490, 1716], [-15396, 1788], [-15350, 1860], [-15400, 1908], [-15500, 1908], [-15600, 1882], [-15700, 1866], [-15850, 1856], [-15960, 1838], [-16080, 1812], [-16210, 1788], [-16340, 1790], [-16440, 1806]]) },
];
/** súperi okrem Vrtuľu: meno na mape, farba člna, podoba */
const PRET: [string, number, string, number][] = [['Miško Plutva', 0x3fae5a, 'plaz', 5121], ['Zuzka Vlnka', 0xd050a0, 'plaz', 5207]];
/** čo Vrtuľa kričí na trati; prvé dve pri štarte, potom keď ho predbehneš a keď vedie */
export const VRTKRIK = { start: ['Kto ma predbehne, ten to nikomu nepovie!', 'Dnes idem len na polovicu. Na tú prednú!'], zan: ['Hej! Tade som chcel ísť ja!', 'To sa neráta! Mám mokré vlasy!', 'Púšťam ťa! Som gentleman!'], ved: ['Vidíš tú vlnu? Tú som vyrobil ja!', 'Máš tam ručnú brzdu!', 'Mávam ti! Vidíš? Zozadu asi hej!'] };
export async function preteky() {
  const f = F(), k = await g.hud.dialog('Vrtuľa', 'Kde ťa mám predbehnúť?', [...VTR.map((t, i) => `*${t.n}*: ${t.s}${f['vt' + i] ? ` (${f['vt' + i]}. miesto)` : ''}`), `*Skokanská olympiáda*: šesť skokov na skútri${f.skok ? ` (rekord ${f.skok})` : ''}`, 'Dnes nie'], g.peds.npcs.get('vrtula')?.h || null); if (k < VTR.length) return pretek(k); if (k === VTR.length) return skoky();
}
async function pretek(k: number) {
  const p = P(), t = VTR[k], K = t.kol > 1, D = new Draha(t.B, K), kolo = D.dlzka, CELK = kolo * t.kol, CIEL = K ? CELK + 14 : CELK - 10; const por = ustal(); let miesto = 4, T0 = 0;
  const ok = await job('vpretek', t.n, t.s, async (m) => {
    let L!: Lod, vr!: Human; const S: { L: Lod; s: Super; meno: string; ciel: number }[] = []; const zac = (i: number): P3 => { const q = D.at(10 - i * 0.1), e = [-3.4, 3.4, -10, 10][i] * (t.d === 'skuter' ? 0.8 : 1); return [q[0] + q[3] * e, q[1] - q[2] * e, Math.atan2(q[2], q[3])]; };
    await scene(m, () => {
      priprav(); wx('jasno'); L = cln(m, t.d, ...zac(0), { farba: 0x2f6fb0, blip: 'Tvoj čln' }); naLod(L); p.yaw = L.yaw; L.stoj = true;
      const mk = (i: number, farba: number, meno: string, v: number, bok: number) => { const W = cln(m, t.d, ...zac(i), { farba }); W.tag = 'noenter'; W.stoj = true; S.push({ L: W, s: new Super(m, W, D, v, { s: 0, bok }), meno, ciel: 0 }); g.hud.blips.set('m:s' + i, { x: 0, z: 0, c: ['', '#e8a01c', '#3fae5a', '#d050a0'][i], l: meno[0], far: true, name: meno, ref: () => [W.x, W.z] }); m.clean(() => g.hud.blips.delete('m:s' + i)); return W; }, w = t.d === 'skuter' ? 0.55 : 1;
      const V = mk(1, 0xe8a01c, 'Vrtuľa', t.v[0], 7 * w); vr = actor(m, 'vrtula', V.x, V.z, 0, 'drive'); posad(V, vr); PRET.forEach(([meno, f, kd, seed], i) => { const W = mk(i + 2, f, meno, t.v[i + 1], (i ? 10.5 : -7) * w), h = osoba(m, meno, W.x, W.z, 0, 'drive', kd, seed); posad(W, h); });
    });
    const st = D.at(20), br = brana(K ? 20 : 24, K ? 'ŠTART A CIEĽ' : 'ŠTART'); rekvizita(m, br, st[0], st[1], Math.atan2(st[2], st[3]), HJ); const T = new Trat(m, Array.from({ length: t.br }, (_, i) => { const s = K ? 20 + ((i + 1) * kolo) / t.br : 130 + (i * (CELK - 250)) / (t.br - 1), q = D.at(s); return [q[0], q[1], Math.atan2(q[2], q[3]), t.d === 'skuter' ? 5.6 : 7.5] as [number, number, number, number]; }), { pevne: false, kol: t.kol });
    let h0 = 0, bezi = false, tr = 0, kon = 0, kr = 6; T.na = (ok, i) => { if (ok) L.tur = Math.min(1, L.tur + 0.24); else { tr = 1.4; L.stoj = true; g.hud.toast(`Bránka ${(i % t.br) + 1} vynechaná. Motor má *krátku pauzu*.`); g.snd.play('pistalka', L.x, L.z, 0.8); } }; m.on('dopad', ({ L: l, t: q }: any) => { if (l === L && q > 0.5) { L.tur = 1; g.hud.toast('Skok! *Turbo je plné.*'); } }); m.clean(() => { for (const q of ['Poradie', 'Kolo', 'Do cieľa']) m.count(q, null); });
    m.on('tick', (dt: number) => {
      if (!bezi || g.freeze) return; T0 += dt; if (tr > 0 && (tr -= dt) <= 0) L.stoj = false; if (p.lod === L) { let s = D.kde(L.x, L.z, h0, 70); if (K) { while (s < h0 - kolo / 2) s += kolo; while (s > h0 + kolo / 2) s -= kolo; } h0 = Math.max(h0 - 8, s); } Super.hrac = h0; for (const q of S) { if (q.ciel || q.s.s < CIEL) continue; q.ciel = ++kon; q.s.ciel = true; q.L.ai = (l) => { l.plyn = l.u > 3 ? -0.3 : 0; l.kor = 0.5; }; }
      miesto = 1 + S.filter((q) => (q.ciel ? 1e6 - q.ciel : q.s.s) > h0).length; m.count('Poradie', `${por(miesto, dt)} / 4`); if (K) m.count('Kolo', `${clamp(Math.floor((h0 - 14) / kolo) + 1, 1, t.kol)} / ${t.kol}`); else m.count('Do cieľa', `${Math.max(0, Math.round((CIEL - h0) / 10) * 10)} m`);
      if ((kr -= dt) < 0 && near(vr.x, vr.z) < 45) { kr = 13 + R() * 6; const q = S[0].s.s > h0; g.peds.say(vr, vyber(q ? VRTKRIK.ved : VRTKRIK.zan), true); }
    });
    g.peds.say(vr, vyber(VRTKRIK.start), true); m.obj('Priprav sa'); await m.wait(1.2); for (const s of ['3', '2', '1']) { g.hud.big(s, '', 'name', 0.8); g.snd.ui('tick'); await m.wait(0.8); } g.hud.big('ŠTART!', '', 'pass', 1); g.snd.ui('start'); g.snd.play('trubka', st[0], st[1], 1); L.stoj = false; for (const q of S) q.L.stoj = false; bezi = true;
    m.obj(K ? `Preplávaj *bránky*, ${t.kol} kolá` : 'Preplávaj *bránky* až do cieľa'); g.hud.help('[Shift] = turbo. Bránka aj skok ho *dopĺňajú*.', '', 7); let von = false; await m.until(() => { if ((p.lod !== L) !== von) { von = !von; m.obj(von ? 'Vráť sa na vodu, do svojho *člna* [F]' : 'Preplávaj *bránky*'); } return h0 > CIEL; });
    bezi = false; T.koniec(); m.obj(''); g.snd.ui(miesto === 1 ? 'pass' : 'ok'); for (const q of S) q.L.ai = (l) => { l.plyn = l.u > 3 ? -0.3 : 0; l.kor = 0.5; }; if (miesto === 1) for (let i = 0; i < 4; i++) m.wait(0.2 + i * 0.3).then(() => firework(st[0] + (R() - 0.5) * 40, 20 + R() * 8, st[1] + (R() - 0.5) * 30)).catch(() => {}); await m.wait(1.6);
  }); if (!ok) return; const e = [0, t.p, Math.round(t.p * 0.45), Math.round(t.p * 0.2), 0][miesto], r = vysledok('vt' + k, miesto, (a, b) => a < b); if (e) p.earn(e, 'preteky na vode'); g.hud.big(`${miesto}. MIESTO`, `Čas ${cas(T0)}${r && miesto > 1 ? ', tvoje najlepšie umiestnenie' : ''}`, miesto < 4 ? 'pass' : 'fail', 3.6); if (miesto === 1) g.peds.karma(2);
}

/* ------------------------------------------------------------------ skoky na skútri ------------------------------------------------------------------ */
export const VRTSKOK = { malo: ['To bol skok? Myslel som, že si zakopol.', 'Kačica skočí ďalej. A nemá motor.'], dobre: ['Pekné! Videl som aj dno skútra!', 'To bolo vysoko. Mal si tam vystúpiť.', 'Ryby tlieskajú. Plutvami!'], otoc: ['Otočka! Mne je zle len z pozerania!', 'Točíš sa ako moja svokra na parkete!'], bokom: ['Bokom! Bokom sa pristáva len na gauči!', 'Voda ti dala facku. Zaslúženú!'] };
async function skoky() {
  const p = P(), /* mostík na východnom jazere má okolo seba najviac voľnej vody */ M = MOSTIKY[1], s = Math.sin(M.yaw), c = Math.cos(M.yaw), N = 6; let body = 0, naj = 0; const ok = await job('skoky', 'Skokanská olympiáda', 'Šesť skokov, jeden rozhodca', async (m) => {
    let L!: Lod, V!: Lod, vr!: Human; await scene(m, () => { priprav(); wx('jasno'); const x = M.x - s * 78 + c * 2, z = M.z - c * 78 - s * 2; L = cln(m, 'skuter', x, z, M.yaw, { farba: 0xf08a1c, blip: 'Tvoj skúter' }); naLod(L); p.yaw = M.yaw; V = cln(m, 'cln', M.x + s * 24 + c * 17, M.z + c * 24 - s * 17, M.yaw - H2, { farba: 0xe8a01c }); V.tag = 'noenter'; vr = actor(m, 'vrtula', V.x, V.z, 0, 'drive'); posad(V, vr); });
    let n = 0, od: P2 | null = null, rot = 0, y0 = 0; m.on('tick', (dt: number) => { if (g.freeze) return; if (L.let && L.y > HJ + 0.5) { if (!od) { od = [L.x, L.z]; rot = 0; y0 = L.y; } rot += L.w * dt; y0 = Math.max(y0, L.y); if (Math.abs(rot) > 2.4) m.count('Otočka', `${Math.round(Math.abs(rot) * 57.3)}°`); } else if (!L.let) { od = null; } m.count('Body', `${body}`); m.count('Skok', `${Math.min(N, n + 1)} / ${N}`); }); m.clean(() => { for (const q of ['Body', 'Skok', 'Otočka']) m.count(q, null); });
    m.on('dopad', ({ L: l, t }: any) => { if (l !== L || !od || t < 0.3 || n >= N) return; const d = hypot2(L.x - od[0], L.z - od[1]), ot = Math.floor((Math.abs(rot) + 0.7) / (Math.PI * 2)), sm = Math.abs(wrapPi(Math.atan2(L.vx, L.vz) - L.yaw)), bok = sm > 0.95 && sm < 2.3, b = Math.max(1, Math.round(d) + (bok ? -5 : ot * 25)); od = null; n++; body += b; naj = Math.max(naj, d); m.count('Otočka', null); g.hud.big(`+${b}`, `${d.toFixed(0)} m${bok ? ', dopad bokom' : ot ? `, ${ot === 1 ? 'otočka' : ot + ' otočky'}` : ''}`, bok ? 'fail' : 'pass', 1.6); g.snd.ui(bok ? 'fail' : ot ? 'star' : 'check'); if (n < N || ot) g.peds.say(vr, vyber(bok ? VRTSKOK.bokom : ot ? VRTSKOK.otoc : d < 16 ? VRTSKOK.malo : VRTSKOK.dobre), true); });
    ciel(m, M.x - s * 2, M.z - c * 2, 3.4, 3, 'Mostík'); m.obj('Skáč z *mostíka* a ukáž, čo vieš'); g.hud.help('Rozbehni sa s [Shift]. Vo vzduchu ťa *[A]* a *[D]* roztočia. Celá otočka je za 25 bodov, dopad bokom ti päť zoberie.', '', 11); m.timer('Čas', 180, () => { n = N; }); await m.until(() => n >= N); m.nogoal(); m.obj(''); await m.wait(1.8);
  }); if (!ok) return; const r = vysledok('skok', body, (a, b) => a > b), e = Math.round(body * 0.45); p.earn(e, 'skoky na skútri'); g.hud.big(r ? 'NOVÝ REKORD' : 'OLYMPIÁDA SKONČILA', `${body} bodov, najdlhší skok ${naj.toFixed(0)} m`, 'pass', 3.8); g.snd.ui('pass');
}
const H2 = Math.PI / 2;

/* ------------------------------------------------------------------ vodná hliadka ------------------------------------------------------------------ */
/** kde sa kto topí: miesto [x, z], čo hlási Soňa vysielačkou a čo povie zachránený */
export const TOPIA: { q: P2; s: string; d: string; z?: boolean }[] = [
  { q: [-16826, -1674], s: 'Pri ostrove máva pán. Buď sa topí, alebo zdraví.', d: 'Ja som sa netopil! Ja som len pomaly klesal.' },
  { q: [-16566, -1826], s: 'Severná pláž, lehátko. Odplávalo aj s pani, čo na ňom spala.', d: 'To lehátko malo záruku dva roky!', z: true },
  { q: [-16896, -1446], s: 'Pri pirátskej lodi niekto skočil z paluby. Bez plaviek a bez plánu.', d: 'Prosím vás, nehovorte to manželke. Stojí na brehu a natáča.' },
  { q: [-16536, -1592], s: 'Pri polostrove uviazol šnorchlista. Dýcha, ale opačným koncom.', d: 'Voda bola hlbšia, než písali na internete.' },
  { q: [-16250, -1846], s: 'Smerom k úžine unáša pani s klobúkom. Klobúk ide prvý.', d: 'Zachráňte najprv klobúk! Je z Benátok!', z: true },
  { q: [-16660, -1660], s: 'Uprostred jazera stojí chlap. Teda nestojí. Práve to zistil.', d: 'Kŕč! V oboch nohách, v ruke aj v peňaženke.' },
  { q: [-17236, -1418], s: 'V západnom ramene sa točí dospelý človek a kričí na mamu.', d: 'Mama povedala, že sa nemám vzďaľovať. Mám štyridsaťdva rokov.' },
  { q: [-16410, -1778], s: 'Mladík plával za dronom. Dron sa vrátil, mladík nie.', d: 'Dron mám nafilmovaný. Ja tam bohužiaľ nie som.' },
];
export async function hliadka() {
  const p = P(); let n = 0, sum = 0; const ok = await job('hliadka', 'Vodná hliadka', 'Päť topiacich sa a jedna vysielačka', async (m) => {
    let L!: Lod; const rec = hlasky(m), Q = [...TOPIA]; for (let i = Q.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [Q[i], Q[j]] = [Q[j], Q[i]]; } const na_: Human[] = []; const MOLO: P2 = [-16991.6, -1626];
    await scene(m, () => { priprav(); wx('polojasno'); L = cln(m, 'cln', -16986, -1628.6, 1.72, { farba: 0xd8342c, blip: 'Hliadkový čln' }); naLod(L); p.yaw = L.yaw; }); m.clean(() => { m.count('Zachránení', null); });
    const vyloz = async () => { m.obj('Vysaď zachránených pri *Soni na móle*'); ciel(m, MOLO[0], MOLO[1], 9, 4, 'Mólo'); await m.until(() => p.lod === L && hypot2(L.x - MOLO[0], L.z - MOLO[1]) < 11 && Math.abs(L.u) < 3); m.nogoal(); m.obj(''); L.posadka.length = 0; na_.forEach((h, i) => { h.nak = 0; h.x = -17003.5 - (i % 2) * 1.3; h.z = -1631 - i * 1.2; h.y = town.height(h.x, h.z); h.yaw = 1.6; h.set('idle'); h.ai.kind = 'npc'; h.ai.mode = 'idle'; h.ai.home = [h.x, h.z, h.yaw]; }); na_.length = 0; g.snd.ui('check'); };
    for (let i = 0; i < 5; i++) {
      const q = Q[i], d = near(q.q[0], q.q[1]); let x = q.q[0] + (R() - 0.5) * 16, z = q.q[1] + (R() - 0.5) * 16; if (odBrehu(x, z) < 8) { x = q.q[0]; z = q.q[1]; } const h = plavec(m, q.z ? 'Zachránená' : 'Zachránený', !!q.z, x, z, 'slap'); h.ai.kind = 'free'; let v = 0, sp = 0, vz = false, w = 0; const y0 = HJ - PLAV * h.h; h.y = y0;
      const tk = (dt: number) => { if (vz || g.freeze) return; v += dt; h.y = y0 + Math.sin(v * 3.1) * 0.13 - 0.06; h.yaw += dt * 0.7; if ((sp -= dt) < 0) { sp = 0.35; g.fx.splash(h.x + (R() - 0.5) * 0.8, HJ + 0.05, h.z + (R() - 0.5) * 0.8, 9, 1.5); } if ((w -= dt) < 0 && near(h.x, h.z) < 60) { w = 7; g.snd.play('splash', h.x, h.z, 0.6); } }; m.on('tick', tk); rec([['sona', q.s]], true);
      m.obj(`Zachráň *topiaceho sa* (${i + 1} z 5)`); ciel(m, x, z, 4.2, 5, 'Topí sa'); m.count('Zachránení', `${n} / 5`); const t = m.timer('Vydrží', Math.round(16 + d / 9.5), () => m.abort(`Vytiahla ho Soňa. Osobne. Zachránení: ${n}, zárobok: ${sum} €.`)); let br = false; const a = ukon(m, 'Vytiahnuť na čln', 5.4, () => !br && p.lod === L && Math.abs(L.u) < 3.4, () => { br = true; }); a.x = x; a.z = z; a.car = false; let ry = 0;
      await m.until((dt) => { ry -= dt; if (p.lod === L && Math.abs(L.u) > 5 && hypot2(L.x - x, L.z - z) < 5 && ry < 0) { ry = 5; g.hud.toast('Pomalšie! Zachraňujeme, *nekosíme*.'); } return br; }); const zv = t.left(); t.stop(); g.mis.unspot(a); m.nogoal(); L.stoj = true; m.obj('Ťaháš ho na palubu'); await robota(m, 'Ťahaj', 1.7, { mode: 'drive', snd: 'zaber', f: (k) => { h.y = y0 + k * 0.7; } }); vz = true; L.stoj = false; posad(L, h, false); na_.push(h); g.fx.splash(L.x, HJ + 0.4, L.z, 24, 2);
      n++; const e = 10 + Math.round(Math.min(18, zv * 0.6)); sum += e; p.earn(e, 'záchrana'); g.stats.pomoc = (g.stats.pomoc || 0) + 1; g.peds.say(h, q.d, true); m.count('Zachránení', `${n} / 5`); await m.wait(1.2); if (na_.length === 3 || i === 4) await vyloz();
    } m.obj('');
  }); if (!ok) return; p.earn(40, 'od kapitánky'); g.peds.karma(6); const r = vysledok('hliad', sum + 40, (a, b) => a > b); g.hud.big('VŠETCI V SUCHU', `Zárobok ${sum + 40} €${r ? ', tvoj rekord' : ''}`, 'pass', 3.8); g.snd.ui('pass');
}

/* ------------------------------------------------------------------ kukuričná brigáda ------------------------------------------------------------------ */
export async function kukBrigada() { const n = await brigada(); if (n < 0) return; const p = P(), r = vysledok('kuk', n, (a, b) => a > b); if (n >= 8) p.earn(20, 'prémia od uja Kukuricu'); g.hud.big(r && n ? 'REKORD PLÁŽE' : 'KÔŠ ODLOŽENÝ', `Predané kukurice: ${n}`, 'pass', 3.6); g.snd.ui('pass'); }

/* ------------------------------------------------------------------ tobogany na čas ------------------------------------------------------------------ */
/** [podtitul, čas na zlato, čas na striebro, koľko kačičiek je v koryte] */
const SJ: Record<string, [string, number, number, number]> = { kam: ['Dvanásť metrov dolu a späť už len po schodoch', 3.3, 3.7, 2], kam2: ['Tá istá, len vedľa', 3.3, 3.7, 2], spir: ['Stoštrnásť metrov. Kto vie, prečo sa volá Slimák', 15.4, 17, 8], zel: ['Zelený znamená choď', 3.8, 4.3, 3], cer: ['Červený znamená tiež choď', 3.8, 4.3, 3], m: ['Na podložke a hlavou napred. Teda nohami', 4.6, 5.2, 4] };
/** kam sa z koryta žblnkne, keď bazén nie je rovno pred ním */
const VODA: Record<string, P2> = { zel: [-16859.2, -2164.4], cer: [-16858.2, -2164.9], kam: [-16842.1, -2173.4], kam2: [-16840.2, -2174], spir: [-16837.6, -2172.8] };
/** gumené kačičky v koryte: kto ich pozbiera, tomu uberú z času */
const UBER = 0.3, kacickaG = () => { const G = (r: number, a: number, b: number, c: number) => new THREE.SphereGeometry(r, 16, 12).scale(a, b, c), K = (r: number, h: number) => new THREE.ConeGeometry(r, h, 10); return diel([[G(0.17, 1, 0.78, 1.2), 0xffcf1f, 0, 0.13, 0], [G(0.11, 1, 1, 1), 0xffcf1f, 0, 0.32, 0.11], [K(0.047, 0.1), 0xf07a1a, 0, 0.305, 0.24, H2], [K(0.09, 0.16), 0xffcf1f, 0, 0.2, -0.22, -1.1], ...[-1, 1].map((e): any => [G(0.022, 1, 1, 1), 0x15181a, 0.054 * e, 0.355, 0.192])], 0.35); };
class Kacicky {
  L: { s: number; u: number; o: THREE.Object3D; t: number }[]; ma = 0; private c = 0;
  constructor(m: Run, private miesto: (s: number, u: number) => P3, private blizko: (q: { s: number; u: number }) => boolean, M: [number, number][]) { const z = kacickaG(); this.L = M.map(([s, u]) => { const o = z.clone(), a = miesto(s, u), b = miesto(s - 1, u); o.position.set(...a); o.rotation.y = Math.atan2(b[0] - a[0], b[2] - a[2]); g.gfx.scene.add(o); return { s, u, o, t: -1 }; }); m.clean(() => { for (const q of this.L) q.o.removeFromParent(); z.traverse((e: any) => e.geometry?.dispose()); }); }
  tik(dt: number, h: Human) { this.c += dt; for (const q of this.L) { if (q.t >= 0) { q.t += dt; q.o.position.lerp(new THREE.Vector3(h.x, h.y + 0.7, h.z), Math.min(1, dt * 15)); q.o.scale.setScalar(Math.max(0.01, 1 - q.t / 0.28)); q.o.visible = q.t < 0.28; continue; } q.o.position.y = this.miesto(q.s, q.u)[1] + Math.sin(this.c * 5 + q.s) * 0.03; if (!this.blizko(q)) continue; q.t = 0; this.ma++; const p = q.o.position; g.snd.play('kacka', p.x, p.z, 0.8); g.snd.ui('tick'); for (let i = 0; i < 8; i++) g.fx.add(9, p.x, p.y + 0.2, p.z, (R() - 0.5) * 3, 0.8 + R() * 1.6, (R() - 0.5) * 3, 0.55, 0.14, 0.02, 0xffe27a, 1, 2, 0.5); } }
}
export async function sjazd(id: string) {
  const T0 = TOB.find((t) => t.id === id)!, sir = id[0] === 'm', q = SJ[sir ? 'm' : id]; let t = 0; const ok = await job('tobogan', sir ? 'Pretekárska dráha' : T0.meno, q[0], async (m) => {
    const p = P(); doPlaviek(m, p.h, 0xe0592a); let J: Jazda | JazdaP, K: Kacicky; const D = dra(sir ? 'm1' : id), n = q[3]; if (sir) { const Q = new Pruhy(), j = (J = new JazdaP(Q, +id[1] - 1)); let l = +id[1] - 1; K = new Kacicky(m, (s, u) => { const b = Q.at(s, u); return [b.x, b.y + 0.12, b.z]; }, (k) => Math.abs(k.s - j.s) < 0.9 && Math.abs(k.u - j.l) < 0.5, Array.from({ length: n }, (_, i) => { l = clamp(l + vyber(l < 2 ? [1, 2] : l > 3 ? [-1, -2] : [-2, -1, 1, 2]), 0, 5); return [Q.len * (0.24 + i * 0.2), l] as [number, number]; })); } else { const j = (J = new Jazda(D)); let e = R() < 0.5 ? 1 : -1; K = new Kacicky(m, (s, u) => D.v(s, u, D.T.r - 0.12), (k) => Math.abs(k.s - j.s) < 0.9 && Math.abs(k.u - j.u) < 0.5, Array.from({ length: n }, (_, i) => { const s = D.len * (n < 3 ? 0.46 + i * 0.28 : 0.3 + (i * 0.6) / (n - 1)); e = -e; return [s, clamp(D.prir(s, 7) + e * (0.5 + R() * 0.15), -D.hr + 0.12, D.hr - 0.12)] as [number, number]; })); } const cc = () => J.t - K.ma * UBER; m.on('tick', (dt: number) => { if (!g.freeze && !J.konc) { J.krok(dt); m.count('Čas', desat(Math.max(0, cc()))); } K.tik(dt, p.h); }); m.clean(() => { m.count('Čas', null); if (J instanceof JazdaP) J.off(); }); g.hud.help(sir ? '[A] [D] mení pruh, [W] zrýchli. Každá gumená *kačička* ti uberie 0,3 sekundy.' : '[A] [D] ťa vynesú na stenu, [W] zrýchli. Každá gumená *kačička* ti uberie 0,3 sekundy.', '', 6);
    await m.until(() => J.konc); t = cc(); J.koniec(); const l = J instanceof JazdaP ? J.l : 0; if (J instanceof JazdaP) J.off(); const e = sir ? new Pruhy().at(D.len, l) : D.at(D.len), [x, z] = VODA[id] ?? [e.x + e.tx * 5.6, e.z + e.tz * 5.6]; await doBazena(m, x, z, [x + e.rx * 5.2 + e.tx * 4.8, 2.05, z + e.rz * 5.2 + e.tz * 4.8], { yaw: Math.atan2(e.tx, e.tz), s: 1.1 });
  }); if (!ok) return; const p = P(), kl = 'tb_' + (sir ? 'm' : id), r = vysledok(kl, Math.round(t * 100) / 100, (a, b) => a < b), k = t <= q[1] ? 0 : t <= q[2] ? 1 : 2, f = F(), bit = 'tbz'; if (k === 0) { const L: string[] = (f[bit] ??= []), w = sir ? 'm' : id === 'kam2' ? 'kam' : id; if (!L.includes(w)) { L.push(w); p.earn(25, 'zlatý čas'); if (L.length === 5) { p.earn(150, 'majster toboganov'); g.hud.toast('Máš *zlatý čas na všetkých toboganoch*! Plavčík Majo ti salutuje píšťalkou.'); } } }
  g.hud.big(['ZLATÝ ČAS', 'STRIEBORNÝ ČAS', 'MOKRÝ ČAS'][k], `${desat(t)}${r ? ', tvoj najlepší' : `, najlepší ${desat(f[kl])}`}`, 'pass', 3); g.snd.ui(k ? 'ok' : 'pass');
}
export function initTobogany() { for (const T of TOB) { const a = T.p[0], y = T.id === 'kam' || T.id === 'kam2' || T.id === 'spir' ? KAMI_Y : VEZA_Y; g.mis.spot({ x: a[0], y, z: a[2], r: 1.5, label: `Spustiť sa: ${T.id[0] === 'm' ? 'dráha ' + T.id[1] : T.meno}`, on: () => !g.mis.cur && P().st === 'foot' && !P().jaz, f: () => { void sjazd(T.id); } } as any); } }

/* ------------------------------------------------------------------ okružná jazda vláčikom ------------------------------------------------------------------ */
/** zastávky na ceste okolo jazier: [x, z, názov, čo k tomu Dano povie] */
export const ZASTV: { q: P2; n: string; r: string }[] = [
  { q: [-17225, -1166], n: 'Srdce na pláži', r: 'Prvá zastávka, srdce na fotenie. Kto sa tu nevyfotí, akoby tu nebol.' },
  { q: [-17349, -1810], n: 'Amfiteáter', r: 'Vpravo za stromami amfiteáter. V lete koncerty, v zime ozvena.' },
  { q: [-16838, -1901.5], n: 'Hotel Delfín', r: 'Vpravo hotel Delfín na suchu. Delfína tu nikto nevidel, ale každý deň mu prestierajú.' },
  { q: [-16512, -1988], n: 'Hotel Úpal', r: 'Hotel Úpal. Klimatizácia sa pripravuje od roku deväťdesiatštyri.' },
  { q: [-16132.5, -2047], n: 'Hotel Záplata', r: 'A sme na konečnej! Hotel Záplata. Vystupujte vpravo, dýchajte zhlboka.' },
];
/** čo Dano rozpráva cestou, a čo hovoria cestujúci, keď ide príliš rýchlo */
export const VYKLAD = ['Vitajte vo vláčiku Slniečko! Vpredu para, vzadu výhľad, uprostred ja.', 'Tieto jazerá vykopali pre štrk na železnicu. Potom napršalo a začali vyberať vstupné.', 'Vľavo voda, vpravo parkovisko. Parkovisko je drahšie.', 'Kto má otázku, nech sa pýta. Odpoveď si vymyslím hneď.', 'Slnko tu svieti dvetisíc hodín ročne. Zvyšok roka sa hľadá miesto na státie.'];
export const VRTKO = ['Pán šofér! Nezaplatili sme za let!', 'Spomaľte, zubná protéza mi vystúpila skôr!', 'Mne odletel klobúk aj s manželom!', 'Toto je vláčik, nie raketa!'];
export async function okruh() {
  const v = VL.v, p = P(); if (!v) return; let sum = 0; const c = v.c; const ok = await job('okruh', 'Okružná jazda', 'Päť zastávok, výklad v cene', async (m) => {
    const rec = hlasky(m); let spok = 1, id = 0, kr = 0, vy = 1, vT = 14, mimo = 0; m.clean(() => { for (const k of v.cest) if (k.h.car) { k.h.car = null; k.h.mount = null; } v.cest.length = 0; m.bar('Spokojnosť', -1); m.count('Cestujúci', null); m.count('Vráť sa do vláčika', null); });
    /* kto sedí: miesto vo vagóne a poradie v zozname vláčika */ const L: { s: number; j: number; h: Human }[] = []; const pristup = (n: number) => { const vol = Array.from({ length: 12 }, (_, i) => i).filter((i) => !L.some((q) => q.s === i)); for (let i = 0; i < n && vol.length; i++) { const s = vol.splice(Math.floor(R() * vol.length), 1)[0], h = plavec(m, 'Cestujúci ' + ++id, R() < 0.5, c.pos.x, c.pos.z, 'sit'); v.posad(h, s); L.push({ s, j: v.cest.length - 1, h }); } m.count('Cestujúci', `${L.length}`); };
    await scene(m, () => pristup(7), 0.4); rec([['dano', VYKLAD[0]]], true); g.hud.help('Vez turistov *plynulo*. Rýchlosť nad 42 km/h, nárazy a prudké zákruty im berú úsmev. Na zastávke zastav.', '', 10);
    m.on('tick', (dt: number) => { if (g.freeze) return; m.bar('Spokojnosť', spok); const s = Math.abs(c.speed) * 3.6; kr -= dt; if (p.car !== c) { mimo += dt; m.count('Vráť sa do vláčika', `${Math.max(0, Math.ceil(20 - mimo))}`); if (mimo > 20) m.abort('Turisti pokračujú pešo. Bez výkladu.'); return; } else if (mimo) { mimo = 0; m.count('Vráť sa do vláčika', null); } const lat = Math.abs(c.body.angvel().y * c.speed), zle = (s > 42 ? (s - 42) * 0.004 : 0) + (lat > 3.4 ? (lat - 3.4) * 0.05 : 0); if (zle > 0) { spok = Math.max(0, spok - zle * dt); if (kr < 0 && L.length) { kr = 7; g.peds.say(vyber(L).h, vyber(VRTKO), true); } } else spok = Math.min(1, spok + dt * 0.006); if ((vT -= dt) < 0 && s > 8 && vy < VYKLAD.length) { vT = 26; rec([['dano', VYKLAD[vy++]]]); } }); 
    let hp = c.hp; m.on('tick', () => { if (c.hp < hp - 0.5) { spok = Math.max(0, spok - Math.min(0.25, (hp - c.hp) * 0.02)); } hp = c.hp; });
    for (let i = 0; i < ZASTV.length; i++) { const z = ZASTV[i]; await m.goto(z.q[0], z.q[1], { r: 7, car: c, stop: true, text: `Zastávka ${i + 1} z ${ZASTV.length}: *${z.n}*`, h: 1.6 }); rec([['dano', z.r]], true); const pos = i === ZASTV.length - 1, von = L.splice(0, pos ? L.length : 2 + Math.floor(R() * 2)), e = Math.round(von.length * (2 + spok * 4)); von.forEach((q, k) => { /* vystúpia na chodník vpravo */ const b = c.world(-3 - R() * 1.4, 0, -2 - k * 0.9); v.vystup(q.j, b.x, b.z, c.yaw - H2); q.h.set('idle'); q.h.ai.kind = 'free'; const e = c.world(-7 - R() * 5, 0, -4 - k * 1.6 + R() * 5); m.wait(0.7 + k * 0.35).then(() => g.peds.goTo(q.h, e.x, e.z, false, () => q.h.set(R() < 0.4 ? 'phone' : 'idle'))).catch(() => {}); }); sum += e; p.earn(e, 'lístky a sprepitné'); m.count('Cestujúci', `${L.length}`); if (!pos) { await m.wait(1.6); pristup(2 + Math.floor(R() * 3)); await m.wait(0.8); } else await m.wait(2.6); }
    m.obj(''); if (spok > 0.8) { sum += 30; p.earn(30, 'zlatý sprievodca'); }
  }); if (!ok) return; const r = vysledok('okruh', sum, (a, b) => a > b); g.hud.big('KONEČNÁ', `Zárobok ${sum} €${r ? ', tvoj rekord' : ''}`, 'pass', 3.6); g.snd.ui('pass'); g.peds.karma(2);
}
export function initSencHry() {
  initTobogany(); g.mis.spot(Object.defineProperties({ r: 14, car: true, label: 'Začať okružnú jazdu', on: () => !g.mis.cur && !!VL.v && P().car === VL.v.c && near(SN.vlacik[0], SN.vlacik[1]) < 60, f: () => { void okruh(); } } as any, { x: { get: () => P().pos.x }, z: { get: () => P().pos.z } }));
}
