import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Human } from '../actors/human';
import type { Car } from '../veh/vehicle';
import type { Mission, Run, Shot } from './core';
import { rescue } from './ai';
import { chat, conv, scene, stand, wx } from './scene';
import { BOD, hotovo } from './gal';
import { H as PRAVY, postav, rekvizita } from './galset';
import { solid } from './set';
import { srdcia, ukon } from './story3';
import { chod } from './lupk';
import { par } from './gymhry';
import { osoba } from './ser1';
import { Tun, type P2 } from '../world/kanal';
import { DALSI, STALE, VE, kusV } from './veca';
import { drziV } from './vecbyty';
import { Reci } from './vecjazda';
import { DO, PLO, stred, vDoske, type Doska, type Veta } from './vecdoska';
import { mat1, meno, odpor, pole, stav, zaDamou, type Dos, type Tah, type Vola } from './vecasach';
import { E6, E7, HODS, HRA1, HRA2, HRA3, postavSach, zostaneSach, type Scena } from './vechraci';
import { Harky, formular, kolobezka, stolikSach, zositS } from './vecset3';
import { TCH } from '../ui/touch';
import { clamp, damp, hypot2 } from '../core/util';

/** Mat dvoma ťahmi: živý šach pred kultúrnym domom. Figúrky sú susedia a treba ich počúvať. */
type V3 = [number, number, number]; const P = () => g.player, KU = 'kukatkova', SE = 'Pán Sekera', FI = 'Pani Fikusová', H = Math.PI / 2, PI = Math.PI;
/** bod v osiach dosky a vo výške y nad zemou */
const kd = (x: number, y: number, z: number): V3 => { const q = vDoske(x, z); return [q[0], town.height(q[0], q[1]) + y, q[1]]; };
/** kade uteká slušný pán: parkom na ulicu, cez hlavnú, okolo a späť k námestiu; končí pred priechodom */
export const TRASA: P2[] = [[18601.6, 3947.3], [18597, 3953.4], [18594.4, 3961], [18589.5, 3972], [18583.5, 3983.5], [18572, 3999.5], [18563, 4011.5], [18555.5, 4017], [18538, 4027.8], [18521.5, 4038.2], [18509.5, 4043.6], [18502.8, 4037.8], [18486, 4014], [18471, 3992], [18465.4, 3982], [18463.8, 3970], [18467.5, 3961.6], [18478.5, 3954.4], [18493, 3943.8], [18509, 3934.4], [18530, 3923.8], [18543, 3918.2], [18550.5, 3919.2], [18562, 3931.6], [18571.5, 3942.2], [18577.5, 3946.2], [18590.5, 3940], [18600.5, 3933.9], [18605, 3931], [18608.6, 3932.4]];
/** stopka pred hlavnou cestou a stred priechodu pre chodcov */
const STOPKA: P2 = [18572, 3942.6], ZEBRA: P2 = [18612.1, 3933.8];
const ZN: Record<string, string> = { K: 'K', Q: 'D', R: 'V', B: 'S', N: 'J', P: '' }, zn = (d: Dos, t: Tah) => ZN[d[t.z]!.f] + meno(t.z) + (d[t.na] ? '×' : '–') + meno(t.na) + (t.p ? ZN[t.p] : '');

/* ------------------------------------------------------------------ čo kto odmietne a ako ------------------------------------------------------------------ */
const hore = (t: Tah) => t.na >> 3 > t.z >> 3;
const VOLA: Vola[] = [(_d, _t, k) => k.id !== 'benjamin', (_d, t, k) => k.id !== 'benjamin' && !(k.id === 'sekera' && hore(t)), (_d, t, k) => !['benjamin', 'ticha', 'tichy'].includes(k.id) && !(k.id === 'sekera' && hore(t))];
const ODM: Record<string, Veta[]> = { sekera: [[SE, 'Hore nejdem! Hore je výška.'], [SE, 'Odtiaľ by som videl až do Galanty. Nechcem.'], [SE, 'Poschodie po poschodí? To už som raz zažil.']], benjamin: [[FI, 'Benjamín nechodí. Benjamín rastie.']], ticha: [['Pani Tichá', 'Teraz nie. Práve hrajú náš valčík.']], tichy: [['Pán Tichý', 'Konečne nemusím počítať kroky. Neruš nás.']] };
/** kto sa ohradí, keď naňho hráč ukáže pri hľadaní posunutej figúrky */
const NEVINNY: Record<string, Veta> = { ondrej: ['ondrej', 'Ja som sa nepohol. Mám kríže.'], lano: ['lano', 'Kráľ sa nehýbe. Kráľ čaká.'], nina: [KU, 'Stolička je na svojom mieste. Na rozdiel od dámy.'], sekera: [SE, 'Prvý rad. Odtiaľto ma nedostanú ani výťahom.'], ticha: ['Pani Tichá', 'My sme sa nepohli. Teda, len trochu do rytmu.'], tichy: ['Pani Tichá', 'My sme sa nepohli. Teda, len trochu do rytmu.'], kubko: ['Kubko', 'Ja som síce kôň, ale poslušný.'], benjamin: [FI, 'Benjamín má korene. Je mimo podozrenia.'], matej: ['lanoml', 'Stojím presne tam, kde v zošite. Môžem sa pozrieť, prečo?'], hmla: ['hmla', 'Ja som sa nehýbal. Ja sa nehýbem nikdy.'], dymo: ['dymo', 'Ja som sa pohol? A kedy?'], margita: ['margita', 'Stojím tu ako koláč v rúre.'], nic: [KU, 'Prázdne pole. To mi ešte nikdy neklamalo.'] };
/** čo povie vyhodená figúrka */
const VEN: Record<string, Veta> = { mokry: ['Pán Mokrý', 'Vyhodili ma! Konečne dovolenka.'], sekera: [SE, 'Vyhodili ma. Idem na melón.'], hmla: ['hmla', 'Vyhodili ma? Výborne. Idem si sadnúť.'], dymo: ['dymo', 'To už je koniec? Ja som sa ešte len začal sústrediť.'], slusny: ['slusny', 'Vyhodený. Aspoň podľa predpisov.'], kubko: ['Kubko', 'Kôň ide na malinovku!'], margita: ['margita', 'Tak ja teda idem pozrieť to cesto.'] };
/** odborná verejnosť radí, keď hráč dlho mlčí */
const KLUB: Veta[] = [['Pán Šach', 'Vežu! Vždy vežu!'], ['Pani Remízová', 'Navrhnite remízu. Je to zdvorilé.'], ['Pán Pešiak', 'Za nás sa takto nehralo. Za nás sa hralo horšie.'], ['Pán Šach', 'Ja by som to videl. Ale nemám okuliare.'], ['Pán Pešiak', 'Kto má dámu, vyhrá. Aj doma.'], ['Pani Remízová', 'Netlačte naňho. Už takto je nervózny.']];

/* ------------------------------------------------------------------ zadania ------------------------------------------------------------------ */
interface Rada { v: Veta; sip?: [string, string] }
interface Uloha { n: 1 | 2; titul: string; ciel: string; start: () => Dos; vola: Vola; cierny: (d: Dos) => Tah | null; srdce?: (d: Dos) => Tah | null; rady: Rada[][]; pat: Veta[][]; nie: Veta[][]; /** prvý ťah sedel */ dobre?: Veta[]; }
const PATY: Veta[][] = [[[KU, 'Pat. Nikto nemôže nikam. Ako na moste.']], [['lano', 'Nemám kam ísť a šach mi nikto nedal. Remíza!'], ['ondrej', 'Desiata za deväť rokov.']], [[KU, 'Zase pat. Vraciame sa, kým mi stačí guma.']]];
const ULOHY: Uloha[] = [
  { n: 1, titul: '1. hra', ciel: 'Prvá hra: daj *mat jedným ťahom*. Najprv si figúrky vypočuj', start: HRA1, vola: VOLA[0], cierny: () => null, pat: PATY, nie: [[['lano', 'Šach nebol, mat nebol. Dýcham!']], [[KU, 'Toto mat nie je. Gumujem.']]],
    rady: [[{ v: ['ondrej', 'Opýtaj sa Kubka. Stačí naňho ukázať.'] }, { v: ['ondrej', 'Keď pešiak prejde celú dosku, vyberie si klobúk. Nemusí byť dámsky.'], sip: ['b7', 'b8'] }]] },
  { n: 2, titul: '2. hra', ciel: 'Druhá hra: daj *mat druhým ťahom*. Najprv si figúrky vypočuj', start: HRA2, vola: VOLA[1], cierny: (d) => odpor(d, false, VOLA[1]), pat: PATY, nie: [[['lano', 'Mat druhým ťahom? Ja vidím len druhý pokus.']], [[KU, 'Takto to nepôjde. Vraciame sa na začiatok.']], [['ondrej', 'Nič sa nestalo. Tá partia stojí deväť rokov, minútu ešte počká.']]], dobre: [['lano', 'Strelec doprostred? A čo mi urobí? Zatancuje?']],
    rady: [[{ v: ['ondrej', 'Vypočuj si Tichých. Obaja chcú to isté.'] }, { v: ['ondrej', 'Pán Tichý patrí do stredu. Na pole e päť.'], sip: ['g7', 'e5'] }], [{ v: ['ondrej', 'Teraz pani Tichá. Po uhlopriečke rovno k nemu.'], sip: ['a2', 'd5'] }]] },
  { n: 2, titul: '3. hra', ciel: 'Tretia hra: daj *mat druhým ťahom*. Kam sa pohne *Nina*, tam za ňou skočí Matej', start: () => HRA3('kuzel'), vola: VOLA[2], cierny: (d) => zaDamou(d, false) ?? odpor(d, false, VOLA[2]), srdce: (d) => zaDamou(d, false), pat: PATY, nie: [[['nina', 'Ešte raz. Rátame, nehádame.']], [[KU, 'Kôň skočil, ale dáma naňho nedočiahne. Gumujem.']], [['lano', 'Vidíte? Môj syn je strategický génius!'], ['lanoml', 'Nie som, oci.']]], dobre: [['lano', 'Matej! Späť! To pole stráži dáma!'], ['lanoml', 'Ja viem, oci.']],
    rady: [[{ v: ['ondrej', 'Nikoho neber. Najprv vylákaj koňa z rohu.'] }, { v: ['ondrej', 'Pozri sa na srdiečko. Ukazuje, kam Matej skočí za Ninou.'] }, { v: ['nina', 'Pošli ma na druhý koniec. Na pole c osem.'], sip: ['h8', 'c8'] }], [{ v: ['ondrej', 'Dáma berie koňa. Doslova.'], sip: ['c8', 'g4'] }]] },
];

const mat: Mission = { id: 'mat', name: 'Mat dvoma ťahmi', sub: 'Kôň prišiel na bicykli', ico: 'O', npc: 'ondrej', req: ['nocna'], rew: 300, run: async (m) => {
  const p = P(), d = p.h; if (!m.retry) { BOD.mat = 0; BOD.matC = 0; } const B0 = BOD.mat; let hod = B0 < 1 ? HODS[0] : B0 < 2 ? HODS[1] : B0 < 4 ? HODS[2] : HODS[3];
  let S: Scena = null as any, D: Doska = null as any, bic: Car = null as any, kolo: THREE.Object3D | null = null, zosit: ReturnType<typeof drziV> | null = null, /** Dano stojí na plošine */ na = false, vys = 1.25; const hus = [g.peds.density, g.traffic.density], C0 = vDoske(0, PLO); m.clean(() => { [g.peds.density, g.traffic.density] = hus; if (na) { na = false; p.warp(C0[0], C0[1], DO[2]); } });
  m.on('tick', () => { g.hour = hod; if (S) S.pl.vyska(na ? vys : 1.25); if (na) { p.warp(C0[0], C0[1], DO[2], town.height(...C0) + vys); d.yaw = DO[2]; } });
  const F = (id: string) => D.L.get(id)!, Q = (id: string): Human => (id === KU ? S.ku : id === 'dano' ? d : F(id)?.h ?? m.who(id).h!);
  /** záber na jedného človeka: s = strana, k = vzdialenosť; miesto sa počíta až na začiatku záberu */
  const tv = (id: string, say: Veta[], o: { s?: number; k?: number; y?: number; fov?: number; f?: () => void } = {}): Shot => { const Z: Shot = { p: [0, 0, 0], l: [0, 0, 0], t: 3, fov: o.fov ?? 34, ease: false, say }; Z.f = () => { o.f?.(); const h = Q(id), a = h.yaw + (o.s ?? 0.45), k = o.k ?? 2.5, y = h.y + 1.5 * h.look.h + (h.mode === 'sit' ? -0.74 : 0); Z.l = [h.x, y + 0.12, h.z]; Z.p = [h.x + Math.sin(a) * k, y + 0.16 + (o.y ?? 0), h.z + Math.cos(a) * k]; Z.q = [h.x + Math.sin(a) * (k - 0.22), y + 0.14 + (o.y ?? 0), h.z + Math.cos(a) * (k - 0.22)]; }; return Z; };
  const Zb = (pp: V3, l: V3, t: number, o: Partial<Shot> = {}): Shot => ({ p: kd(...pp), l: kd(...l), t, fov: 42, ...o });
  /** kto sa na koho pozerá; bez druhého mena sa pozerá znova podľa pravidiel */
  const hlad = (a: string, b?: string | P2) => { const q = F(a); if (!q) return; if (!b) { q.yaw = null; return; } const c = typeof b === 'string' ? (F(b) ? [F(b).x, F(b).z] : [Q(b).x, Q(b).z]) : b; q.yaw = Math.atan2(c[0] - q.x, c[1] - q.z); if (q.h && !q.L.length) q.h.yaw = q.yaw; };
  const skore = (b: number, c = 0, t?: string) => S.tab.skore(b, c, t);
  /** Dano na plošine počas hry; prestrih kameru vráti */ const hra = () => { na = true; D.pohlad(true); vys = D.vyskaD; };

  await scene(m, async () => {
    if (p.car) p.leave(true); wx('jasno'); g.hour = hod; g.peds.density = Math.min(hus[0], 0.2); g.traffic.density = Math.min(hus[1], 0.3); volno(m); S = postavSach(m, B0 > 3 ? 3 : 1); D = S.D; const b = vDoske(10.6, 5.4); bic = m.car('bicykel', b[0], b[1], -0.72, { vital: 'Bicykel to vzdal. *Kôň bez nôh* ďaleko nedobehne.' }); bic.owner = 'matej';
    if (B0 < 1) { D.pusti('ondrej', 'lano', 'matej', 'hmla', 'dymo', 'margita', 'slusny'); await D.rozloz(Array(64).fill(null), true); D.klobuk(F('ondrej'), 'K', false); const o = Q('ondrej'); o.x = VE.ondrej[0]; o.z = VE.ondrej[1]; o.y = town.height(o.x, o.z); o.yaw = VE.ondrej[2]; o.set('idle'); stand(VE.ondrej[0] + Math.sin(VE.ondrej[2]) * 1.9, VE.ondrej[1] + Math.cos(VE.ondrej[2]) * 1.9, VE.ondrej[0], VE.ondrej[1]); saliaBokom(); }
    else { skore(Math.min(2, B0)); await S.partia(B0 < 2 ? 2 : B0 < 4 ? 3 : 4, true); if (B0 !== 3) { na = true; vys = D.vyskaD; } else { D.pusti('slusny'); stand(b[0] + 0.7, b[1] + 0.4, TRASA[3][0], TRASA[3][1]); } if (B0 > 3) S.dama(); }
    m.free();
  });
  if (BOD.mat < 1) { await zaciatok(); await partia(0); await koniec1(); BOD.mat = 1; }
  if (BOD.mat < 2) { await uvod2(); await partia(1); await koniec2(); BOD.mat = 2; }
  if (BOD.mat < 3) { await ktoSaPohol(); BOD.mat = 3; }
  if (BOD.mat < 4) { await nahanacka(); await vratenie(); BOD.mat = 4; }
  await uvod3(); await partia(2); await koniec3();
  if (BOD.matC > 0) p.earn(40 * BOD.matC, BOD.matC > 2 ? 'Tri partie bez gumy' : 'Partie bez gumy');

  /** družstvo Šale čaká pri priechode */
  function saliaBokom() { const M: [string, number, number][] = [['lano', 11.6, 14.6], ['hmla', 13.0, 15.6], ['dymo', 14.1, 14.4], ['margita', 12.4, 17.0], ['slusny', 15.0, 16.2], ['matej', 15.5, 19]]; for (const [id, x, z] of M) { const h = Q(id), q = vDoske(x, z); h.x = q[0]; h.z = q[1]; h.y = town.height(...q); h.yaw = DO[2] + PI + 0.5; h.set('idle'); } }

  /* ------------------------------------------------------------------ začiatok pri Ondrejovom stolíku ------------------------------------------------------------------ */
  async function zaciatok() {
    if (!m.retry) await conv(m, [['ondrej', 'Dano, deväť rokov hrám s Lanom šach. Cez rieku.'], ['dano', 'A kto vyhráva?'], ['ondrej', 'Vietor. Dnes to dohráme naživo. Šaľa proti Veči, figúrky sú susedia.'], ['dano', 'A o čo sa hrá?'], ['ondrej', 'Kto prehrá, celý rok nepovie o druhom brehu nič zlé.'], ['dano', 'To je kruté.'], ['ondrej', 'Lano preto nespal dve noci.'], ['dano', 'A čo mám robiť ja?'], ['ondrej', 'Rozkazovať. Náš kapitán odišiel ku KOLÓNE. Vraj rovnaká robota, len figúrky trúbia.'], ['dano', 'Ja ale šach neviem.'], ['ondrej', 'Nevadí. Figúrky vedia. Len ich treba počúvať.'], ['dano', 'Drevené nehovoria.'], ['ondrej', 'Tieto áno. Stále.']]);
    const o = Q('ondrej'), ciel = vDoske(-1.6, PLO - 2.6); o.lookAt = null; const stoj = chod(m, o, [[18597.6, 3995.4], [18591.4, 3990.2], [18589.8, 3984.4], ciel as P2], 2.05, () => { o.yaw = DO[2]; }); chat(m, [['dano', 'A kto tie partie zapisoval?'], ['ondrej', 'Pani Kukátková. Deväť rokov, zo siedmeho poschodia, ďalekohľadom.'], ['dano', 'Konečne sa to na niečo hodí.'], ['ondrej', 'Má tam každý ťah. Aj každé kýchnutie.']], 0.8);
    const kk = vDoske(1.4, PLO - 2.4); await m.goto(kk[0], kk[1], { r: 3.4, foot: true, text: 'Choď s Ondrejom na *parkovisko* pred kultúrnym domom' }); g.snd.hush(); stoj(); o.x = ciel[0]; o.z = ciel[1]; o.y = town.height(...(ciel as P2)); o.yaw = DO[2]; o.v = 0; o.lookAt = null; o.set('cross');
    await prichod(); const sp = vDoske(0, PLO - 1.75); let hor = false; m.obj('Vylez na *plošinu*'); m.goal(sp[0], sp[1], 1.1, 1.2, 'Plošina'); const a = ukon(m, 'Vyliezť na plošinu', 1.9, () => !p.car, () => (hor = true)); a.x = sp[0]; a.z = sp[1]; await m.until(() => hor); g.mis.unspot(a); m.nogoal(); m.obj('');
    na = true; vys = 1.25; g.snd.play('metal', C0[0], C0[1], 0.6); let t = 0, ide = true; m.on('tick', (dt: number) => { if (!ide) return; t += dt; vys = 1.25 + (D.vyskaD - 1.25) * clamp((t - 0.9) / 3.2); if (t > 0.9 && t < 4.1 && (t * 4) % 1 < dt * 4) g.snd.play('vrzg', C0[0], C0[1], 0.35); }); const roz = S.partia(1); D.zap.titul = '1. hra';
    await m.cut([Zb([4.2, 2.5, PLO - 4.4], [0, 2.4, PLO], 3.4, { q: kd(3.2, 3.4, PLO - 4.6), m: kd(0, 3.6, PLO + 2), say: [[KU, 'Kto je hore, ten zodpovedá! Zapisujem meno.']] }), tv(KU, [[KU, 'Prvá partia. Prerušila ju hmla.']], { s: -0.4 }), tv('hmla', [['hmla', 'Ja som tu vtedy nebol!']], { s: 0.35 }), tv(KU, [[KU, 'Biely je na ťahu a dá mat jedným ťahom. Vtedy si to nik nevšimol.']], { s: -0.4 })]); await roz; ide = false; hra();
    g.hud.help(TCH ? 'Ťukni na *figúrku*. Povie ti, čo si myslí, a ukážu sa polia, kam môže ísť.' : 'Myšou alebo [W][A][S][D] ukáž na *figúrku* a klikni. Povie ti, čo si myslí. [H] pýta radu od Ondreja.', '', 15);
  }
  /** príchod Šale: Lano s kráľovskou korunou, kôň na bicykli a strelec s kravatou */
  async function prichod() {
    const L: [string, number, number, number, number][] = [['lano', 9.4, 10.6, 4.4, 2.6], ['hmla', 10.9, 11.6, 6.3, 3.6], ['dymo', 11.9, 10.4, 7.2, 2.7], ['margita', 10.4, 13.0, 5.2, 4.3], ['slusny', 12.6, 12.4, 7.0, 4.9]]; const stop: (() => void)[] = [], dosli = () => { for (const f of stop.splice(0)) f(); for (const [id, , , a, b] of L) { const h = Q(id), q = vDoske(a, b); h.x = q[0]; h.z = q[1]; h.y = town.height(...q); h.yaw = DO[2] + PI + 0.15; h.v = 0; h.set('idle'); } }; D.klobuk(F('ondrej'), 'K', true); const o = Q('ondrej'), oz = () => { const q = vDoske(1.9, 1.6); D.pusti('ondrej'); o.x = q[0]; o.z = q[1]; o.y = town.height(...q); o.yaw = DO[2] + 0.75; o.set('cross'); };
    const ma = Q('matej'), T = new Tun('kon', [vDoske(15, 18), vDoske(11.8, 12), vDoske(8.8, 8.4), vDoske(5.4, 7.1), vDoske(2.4, 7.0)]); let sm = -1, vm = 5; const uz = (h: Human) => { const q = vDoske(2.6, 5.3); g.peds.unboard(h); h.x = q[0]; h.z = q[1]; h.y = town.height(...q); h.yaw = DO[2] + PI; h.set('idle'); };
    m.on('tick', (dt: number) => { if (sm < 0 || sm >= T.L) return; if (T.L - sm < 5) vm = Math.max(0.7, vm - dt * 3); sm = Math.min(T.L, sm + vm * dt); const q = T.at(sm); bic.moveKin(q.x, town.height(q.x, q.z), q.z, Math.atan2(q.tx, q.tz), sm >= T.L ? 0 : vm, 0, 0); });
    /* kôň čaká vzadu, kým ho Lano predstaví */ { const q = T.at(0); bic.setKin(true); bic.moveKin(q.x, town.height(q.x, q.z), q.z, Math.atan2(q.tx, q.tz), 0, 0, 0); g.peds.board(ma, bic); }
    await m.cut([
      Zb([-7.6, 4.6, -14.4], [0.5, 0.6, 0.5], 4.6, { q: kd(-6.2, 4.0, -12.8), fov: 46, say: [[KU, 'Pravidlá! Figúrky sa medzi ťahmi nerozprávajú.']] }), tv('sekera', [[SE, 'Ani o melóne?']], { s: 0.4 }), tv(KU, [[KU, 'Ani o melóne.']], { s: -0.4 }), tv('ticha', [['Pani Tichá', 'A tancovať sa smie?']], { s: 0.3 }), tv(KU, [[KU, 'Len po uhlopriečke.']], { s: -0.4, k: 2.1 }),
      Zb([2.6, 1.75, 1.2], [9.6, 1.25, 11.0], 4, { m: kd(5.6, 1.3, 4.6), fov: 44, f: () => { oz(); for (const [id, x, z, a, b] of L) { const h = Q(id), q = vDoske(x, z); h.x = q[0]; h.z = q[1]; stop.push(chod(m, h, [vDoske(a, b)], 1.75, () => { h.yaw = DO[2] + PI + 0.15; })); } }, say: [['lano', 'Ahoj, Veča! Prišiel som vás naučiť prehrávať!']] }),
      tv('ondrej', [['ondrej', 'Meškáš dve hodiny.']], { s: -0.4 }), tv('lano', [['lano', 'To bola ešte rýchla kolóna. Kôň ma predbehol.']], { s: -0.4, f: dosli }),
      Zb([12.4, 1.35, 6.4], [13.2, 1.0, 14.6], 3.8, { q: kd(11.4, 1.4, 5.0), m: kd(5.2, 1.0, 7.1), fov: 44, f: () => { sm = 0; g.snd.play('zvoncek', ...(vDoske(10, 9) as P2), 1); }, say: [['lano', 'Vraj zo Šale ani pes neni dobrý. Tak som priviedol koňa.']] }),
      Zb([-0.2, 1.4, 6.0], [2.4, 1.25, 7.0], 3, { fov: 40, f: () => { sm = Math.max(sm, T.L - 0.6); }, say: [['lanoml', 'Dobrý deň. Ja som ten kôň.']] }), tv('ondrej', [['ondrej', 'Kôň na bicykli?']], { s: -0.4 }), tv('lano', [['lano', 'Nežerie, nekope a má zvonček.']], { s: 0.4 }),
      tv('slusny', [['lano', 'A toto je môj strelec. Stál v kolóne a mal kravatu.']], { s: -0.35, k: 2.3, f: () => { sm = T.L; uz(ma); } }), tv(KU, [[KU, 'Vy! Poradové číslo sedemstotrinásť!']], { s: -0.4, k: 2 }), tv('slusny', [['slusny', 'Stále čakám. Medzitým zastupujem strelca. Chodí šikmo, to mi je blízke.']], { s: -0.35, k: 2 }), tv(KU, [[KU, 'A budete hrať čestne?']], { s: -0.4, k: 2 }), tv('slusny', [['slusny', 'Ako vždy.']], { s: -0.35, k: 1.7 }), tv(KU, [[KU, 'To som už raz počula. Aj s mliekom.']], { s: -0.4, k: 1.7 }),
      tv('kristina', [['kristina', 'Ja som tu ako zdravotný dozor. Keby niekto dostal mat.']], { s: 0.4 }), tv('ondrej', [['ondrej', 'Hore na plošinu, kapitán. A nezabudni: pýtaj sa figúrok.']], { s: 0.3 }),
    ], { fadeIn: false }); sm = T.L; bic.setKin(false); const b = vDoske(10.6, 5.4); bic.teleport(b[0], b[1], -0.72); if (ma.car) uz(ma);
  }

  /* ------------------------------------------------------------------ jedna partia ------------------------------------------------------------------ */
  async function partia(n: number) {
    const U = ULOHY[n], D0 = U.start(); let krok = 1, chyb = 0, kr = 0, np = 0, nn = 0, no: Record<string, number> = {}, kl = 0, po: Dos = D0; D.zap.titul = U.titul; D.zap.pod = U.n > 1 ? 'mat 2. ťahom' : 'mat 1. ťahom'; D.zap.L = []; m.obj(U.ciel); D.ticho = 0;
    D.rada = () => { const R = U.rady[krok - 1], q = R[Math.min(kr, R.length - 1)]; kr++; chyb++; if (q.sip) D.sip = [pole(q.sip[0]), pole(q.sip[1])]; D.rec([q.v]).catch(() => {}); };
    const kib = (dt: number) => { void dt; if (D.hra && D.ticho > 17 && !D.hovori && !g.freeze && !g.busy) { D.ticho = 0; D.rec([KLUB[kl++ % KLUB.length]]).catch(() => {}); } }; let zije = true; m.on('tick', (dt: number) => { if (zije) kib(dt); });
    const gumuj = () => { D.zap.guma = 1; g.snd.play('swing', S.ku.x, S.ku.z, 0.5); }, ven = (t: Tah, k: Dos) => { const c = k[t.na]; if (c && VEN[c.id] && c.id !== 'matej') D.rec([VEN[c.id]]).catch(() => {}); };
    for (;;) {
      const T = await D.tah({ vola: U.vola, srdce: U.srdce, odmietne: (_t, q) => { const L = ODM[q.id]; if (L) { no[q.id] = (no[q.id] ?? -1) + 1; D.rec([L[no[q.id] % L.length]]).catch(() => {}); } } }), pred = D.d, zaver = krok === U.n && stav(pohnute(pred, T), false) === 'mat'; D.zap.L.push(`${krok}. ${zn(pred, T)}${zaver ? '#' : ''}`);
      if (n === 2 && zaver && pred[T.na]?.id === 'matej') { const q = F('nina'), c = stred(T.na); m.obj(''); zije = false; D.rada = null; const w = D.pohni(T); D.pusti('matej'); const l = q.L[q.L.length - 1], e = hypot2(l[0] - q.x, l[1] - q.z) || 1; q.L[q.L.length - 1] = [c[0] - ((c[0] - q.x) / e) * 0.62, c[1] - ((c[1] - q.z) / e) * 0.62]; await w; break; }
      ven(T, pred); await D.pohni(T); const s = stav(D.d, false); if (s === 'mat') break;
      if (s === 'pat') { chyb++; await D.rec(T.p === 'Q' && !np ? [['Kubko', 'Dáma? Mama sa poteší.'], ...PATY[0]] : PATY[np % 3], true); np++; gumuj(); await D.rozloz(krok > 1 ? po : D0); continue; }
      if (U.n === 1) { chyb++; await D.rec(U.nie[nn++ % U.nie.length], true); gumuj(); await D.rozloz(D0); continue; }
      if (krok > 1) { chyb++; await D.rec([nn++ % 2 ? ['ondrej', 'Blízko. Prvý ťah bol dobrý, hľadaj ďalej.'] : [KU, 'Prvý ťah necháme. Druhý gumujem.']], true); gumuj(); await D.rozloz(po); continue; }
      await m.wait(0.3); const O = U.cierny(D.d)!; D.zap.L[D.zap.L.length - 1] += `   ${zn(D.d, O)}`; ven(O, D.d); if (n === 2 && D.d[O.z]?.id === 'matej') srdcia(F('matej').x, 1.9, F('matej').z, 5); await D.pohni(O);
      if (mat1(D.d, true, U.vola).length) { krok = 2; kr = 0; po = D.d; if (U.dobre) D.rec(U.dobre).catch(() => {}); m.obj('Dobre! Teraz *posledný ťah*: mat'); } else { chyb++; await D.rec(U.nie[nn++ % U.nie.length], true); gumuj(); await D.rozloz(D0); D.zap.L = []; }
    }
    zije = false; D.rada = null; m.obj(''); if (!chyb) { BOD.matC++; g.hud.toast('Bez gumy a bez rady: *+40 €*'); } g.snd.play('gong', DO[0], DO[1], 0.7);
  }

  /* ------------------------------------------------------------------ po prvej a druhej partii ------------------------------------------------------------------ */
  async function koniec1() {
    hlad('kubko', C0); hlad('lano', 'kubko'); hlad('ondrej', C0); skore(1);
    await m.cut([tv('kubko', [['Kubko', 'Íhahá! Som kôň!']], { s: 0.35, k: 2.2 }), tv('lano', [['lano', 'Kôň? Veď to bol pešiak!']], { s: -0.75 }), tv(KU, [[KU, 'Kto prejde celú dosku, vyberá si klobúk. Mat! Jedna nula pre Veču.']], { s: -0.4 }), tv('ondrej', [['ondrej', 'Vidíš? Stačilo sa ho opýtať.']], { s: 0.4 })]); for (const q of D.L.keys()) hlad(q);
  }
  async function uvod2() {
    hod = HODS[1]; const r = S.partia(2); D.zap.titul = '2. hra'; D.zap.pod = ''; D.zap.L = [];
    await m.cut([Zb([-8.4, 3.4, 7.4], [0, 0.7, -0.5], 3.6, { q: kd(-7.4, 3.0, 6.6), fov: 48, say: [[KU, 'Druhá partia. Prerušila ju kolóna.']] }), tv('lano', [['lano', 'Kolóna prerušila všetko. Aj môj obed.']], { s: 0.4 }), tv(KU, [[KU, 'Biely dá mat druhým ťahom.']], { s: -0.4 }), tv('sekera', [[SE, 'Vopred hlásim: ja hore nejdem.']], { s: 0.35 })]); await r; hra();
    g.hud.help('Červené krížiky sú polia, kam sa figúrka *bojí*. Po tvojom prvom ťahu odpovie Šaľa, potom daj mat.', '', 13);
  }
  async function koniec2() {
    skore(2); hlad('lano', stred(pole('d5'))); hlad('ondrej', stred(pole('d5')));
    await m.cut([Zb([3.4, 1.7, -2.8], [0, 1.2, 0.8], 3.4, { q: kd(2.6, 1.6, -2.4), fov: 40, say: [['Pani Tichá', 'Smiem prosiť?'], ['Pán Tichý', 'Štyridsať rokov čakám, kedy sa opýtaš.']] }), tv('lano', [['lano', 'To má byť mat? Veď oni tancujú!']], { s: 0.5 }), tv('ondrej', [['ondrej', 'Valčík. Po oboch uhlopriečkach.']], { s: -0.4 }), tv(KU, [[KU, 'Mat valčíkom. Dva nula pre Veču.']], { s: -0.4 })]);
    /* prestávka s melónom */ await m.fade(1, 0.5); hod = HODS[2]; D.pohlad(false); const M: [string, number, number, number][] = [['sekera', -7.9, -2.2, -H], ['kubko', -7.7, -0.9, -2.2], ['mokry', -7.6, -3.4, -1.1], ['lano', -5.4, -1.6, 0.5], ['ondrej', -4.5, -0.2, -2.6], ['hmla', -6.4, 1.6, -H], ['dymo', -6.1, 0.5, -H]]; for (const [id, x, z, u] of M) { const q = vDoske(x, z), h = Q(id); D.pusti(id); h.x = q[0]; h.z = q[1]; h.y = town.height(...q); h.yaw = DO[2] + u; h.set('idle'); } D.tanecStop(); await m.wait(0.3); void g.hud.fade(0, 0.6);
    await m.cut([Zb([-3.2, 2.1, -4.6], [-7.6, 0.9, -1.6], 3.4, { q: kd(-3.8, 1.9, -4.0), fov: 44, say: [[KU, 'Prestávka. Desať minút a melón.'], [SE, 'Krájam ja. S melónmi mám papiere.']] }), tv('lano', [['lano', 'Dva nula nič neznamená. Kto dá teraz, vyhráva všetko!']], { s: 0.4 }), tv(KU, [[KU, 'To v pravidlách nie je.']], { s: -0.4 }), tv('lano', [['lano', 'Ale v tradícii áno.']], { s: 0.4, k: 2 }), tv('ondrej', [['ondrej', 'Nech je po jeho. Aspoň budeme hrať o niečo.']], { s: -0.4 }), Zb([5.8, 2.6, -11.4], [8.7, 0.7, -8.4], 3.2, { fov: 34, say: [['dano', 'A kde máme dámu?']] }), tv('ondrej', [['ondrej', 'Nina ešte ráta. Dáma mešká, lebo mešká most.']], { s: -0.4 })]); skore(2, 0, 'KTO DÁ TERAZ, VYHRÁVA VŠETKO');
  }

  /* ------------------------------------------------------------------ kto sa pohol ------------------------------------------------------------------ */
  async function ktoSaPohol() {
    hod = HODS[2]; const zle = HRA3(); zle[E6] = zle[E7]; zle[E7] = null; const r = D.rozloz(zle); D.zap.titul = '3. hra'; D.zap.pod = ''; D.zap.L = []; for (const q of D.L.values()) q.rec = [];
    await m.cut([Zb([-7.8, 3.6, -9.8], [0, 0.6, 0.6], 4.0, { q: kd(-6.4, 3.2, -9.2), fov: 48, say: [[KU, 'Tretia partia! Prerušil ju obed. Figúrky na miesta!']] }), tv('ondrej', [['ondrej', 'Halušky nepočkajú.']], { s: 0.4 })]); await r; D.zap.d = HRA3(); hlad('lano', 'ondrej'); hlad('ondrej', 'lano');
    await m.cut([tv('lano', [['lano', 'Moment! Tu niečo nesedí! Vo Veči sa figúrky hýbu samy!']], { s: 0.4 }), tv('ondrej', [['ondrej', 'Zo Šale prišli už pohnuté!']], { s: -0.4 }), tv(KU, [[KU, 'Ticho! Doska nesedí so zápisom. Kapitán, porovnajte to!']], { s: -0.4 })]); hlad('lano'); hlad('ondrej'); hra(); D.zap.d = HRA3();
    m.obj('Porovnaj dosku so *zošitom*. Kto stojí inde, než má? Ukáž naňho'); let kr = 0; D.rada = () => { kr++; if (kr > 1) D.sip = [E6, E7]; D.rec([kr > 1 ? [KU, 'Čierny strelec. Má stáť o pole ďalej.'] : ['ondrej', 'Porovnávaj pole po poli. A pozri sa na toho s kravatou.']]).catch(() => {}); };
    await D.ukaz((i) => i === E6 || i === E7, (i, q) => { D.rec([NEVINNY[q ? q.id : 'nic'] ?? NEVINNY.nic]).catch(() => {}); void i; }); D.rada = null; D.sip = []; m.obj(''); g.snd.ui('check');
    const sl = S.sl, kol = rekvizita(m, kolobezka(), 0, 0), zo = drziV(m, sl, zositS(), new THREE.Matrix4().makeRotationX(-0.4).setPosition(0, -0.14, 0.05)); zo.vidno = false; kolo = kol; zosit = zo; hlad('slusny', KU);
    const T = new Tun('st', TRASA); let s = -1, vs = 0; m.on('tick', (dt: number) => { if (s < 0 || s > 60) return; vs = Math.min(5.6, vs + dt * 1.5); s += dt * vs; const q = T.at(s); sl.x = q.x; sl.z = q.z; sl.yaw = Math.atan2(q.tx, q.tz); sl.y = town.height(q.x, q.z) + 0.125; sl.v = vs; kol.position.set(q.x, sl.y - 0.125, q.z); kol.rotation.y = sl.yaw; }); const kv = vDoske(10.9, -0.4); kol.position.set(kv[0], town.height(...kv), kv[1]); kol.rotation.y = -0.6;
    await m.cut([tv(KU, [[KU, 'Strelec! V zošite stojíte o pole ďalej!']], { s: -0.4, k: 2 }), tv('slusny', [['slusny', 'Ja len uhýbam slnku.']], { s: 0.4, k: 2 }), tv(KU, [[KU, 'Strelec uhýba šikmo. Vy ste uhli rovno.']], { s: -0.4, k: 1.8 }),
      Zb([6.0, 1.7, 3.6], [8.7, 1.05, 1.0], 3, { fov: 40, f: () => { D.pusti('slusny'); const q = vDoske(7.75, 1.0); sl.x = q[0]; sl.z = q[1]; sl.y = town.height(...q); sl.yaw = DO[2] + H; sl.set('podaj'); }, say: [['slusny', 'To ma mrzí. Dovolíte?'], [KU, 'Môj zošit!']] }),
      Zb([13.0, 1.35, -8.6], [10.9, 1.05, -0.6], 4.2, { m: kd(10.2, 1.05, -7.2), fov: 44, f: () => { zo.vidno = true; s = 0.5; sl.set('kolob'); }, say: [['slusny', 'Bez zápisu niet partie. Prepáčte, musím utekať.']] }), tv('ondrej', [['ondrej', 'Kráľovstvo za koňa!']], { s: -0.4, k: 2 }), tv('matej', [['lanoml', 'Stačí povedať prosím. Stojí tam a má zvonček.']], { s: 0.4, k: 2 })], { keep: true });
    s = 99; await m.fade(1, 0.3); D.pohlad(false); na = false; const b = vDoske(10.6, 5.4); stand(b[0] + 0.7, b[1] + 0.4, TRASA[3][0], TRASA[3][1]); p.yaw = -0.72; m.free(); await m.wait(0.15); void g.hud.fade(0, 0.35);
  }

  /* ------------------------------------------------------------------ naháňačka na bicykli ------------------------------------------------------------------ */
  async function nahanacka() {
    const sl = S.sl, T = new Tun('sl', TRASA), kol = kolo ?? rekvizita(m, kolobezka(), 0, 0), stp = T.near(...STOPKA).s, r = new Reci(m), mk = F('mokry'), mo = mk.h!; if (!zosit) zosit = drziV(m, sl, zositS(), new THREE.Matrix4().makeRotationX(-0.4).setPosition(0, -0.14, 0.05)); zosit.vidno = true; D.pusti('slusny', 'mokry'); sl.set('kolob');
    /* dvaja známi z paneláka povzbudzujú pri ceste */ osoba(m, 'Pán Pedál', 18540.5, 4031.5, 2.6, 'idle', '', 41, { top: 0x2f9a5a, bottom: 0x23262b, face: 15 }); osoba(m, 'Pani Prachová', 18517.5, 3926.2, 0.4, 'idle', 'zena', 47, { top: 0xb86a8a, face: 9 });
    const har = new Harky(m); let s = B0 === 3 ? 8 : 15, v = 0, ide = true, st = 0, stal = false, daleko = 0, fo = 4.5, nf = 0, ks = 0, km = -1, pr = 0, gap = 9, papier = 0; const me = () => T.near(p.pos.x, p.pos.z), zebra = (k: number): P2 => [ZEBRA[0] + 0.707 * k, ZEBRA[1] - 0.707 * k];
    m.clean(rescue(m, bic, () => { const q = T.at(Math.max(3, me().s - 1)); return { x: q.x, z: q.z, yaw: Math.atan2(q.tx, q.tz) }; }, 100, 'Matej narovnal riadidlá. Kôň je *zase celý*.')); m.clean(() => { g.hud.blips.delete('m:sl'); m.mk.hide(); });
    m.on('tick', (dt: number) => {
      if (!ide || g.freeze) return; const M = me(); gap = s - M.s; const dd = hypot2(sl.x - p.pos.x, sl.z - p.pos.z), na2 = p.car === bic; if (dd > 60) gap = Math.max(gap, dd);
      let c = na2 ? clamp(8.3 - (gap - 5) * 0.23, 4.0, 9.1) : gap > 24 ? 0.6 : 2.4; if (T.L - s < 70) c = Math.min(c, 6.6); if (!stal && s >= stp) { stal = true; st = 1.9; r.hned(['slusny', 'Stopka. Vľavo nič, vpravo nič, vzadu vy.']); } if ((st -= dt) > 0 && gap > 3.5) c = 0; if (T.L - s < 4) c = Math.min(c, Math.max(0.5, (T.L - s) * 1.5));
      v = damp(v, c, 2.4, dt); s = Math.min(T.L, s + v * dt); if (s >= T.L - 0.05) { v = 0; s = T.L; } const q = T.at(s); sl.x = q.x; sl.z = q.z; sl.y = town.height(q.x, q.z) + 0.125; sl.yaw = Math.atan2(q.tx, q.tz); sl.v = v; if (sl.mode !== 'kolob') sl.set('kolob'); kol.position.set(q.x, sl.y - 0.125, q.z); kol.rotation.y = sl.yaw;
      g.hud.blips.set('m:sl', { x: sl.x, z: sl.z, c: '#ff5a48', big: true, far: true, name: 'Slušný pán' }); m.mk.set(sl.x, sl.z, 0.8, 1.2); m.bar('Slušný pán', clamp(1 - (gap - 4) / 46)); daleko = gap > 48 ? daleko + dt : 0; if (daleko > 3.5) { ide = false; m.abort('Slušný pán ušiel aj so zošitom. Pani Kukátková prvýkrát *nevie, čo bolo*.'); return; }
      /* odbočky hlási vopred, za sebou hádže tlačivá */ if (na2 && (fo -= dt) < 0 && gap < 13 && gap > 1.2 && T.L - s > 26 && st < -1) { fo = 7.5 + Math.random() * 3; r.hned(FORM[nf % FORM.length]); har.hod(sl.x, sl.y + 1.3, sl.z, q.tx, q.tz); papier = 0.45; } if (papier > 0 && (papier -= dt) <= 0) formular(m, nf++);
      while (ks < HLASKY.length && s >= T.near(...HLASKY[ks][0]).s) r.hned(...HLASKY[ks++][1]);
      /* na priechode ide pán Mokrý s kufrom */ if (km < 0 && T.L - s < 26) { km = 0; pr = 4.6; mo.set('idle'); } if (km === 0) { pr = Math.max(0, pr - dt * 1.05); const z = zebra(pr); mo.x = z[0]; mo.z = z[1]; mo.y = town.height(...z); mo.yaw = Math.atan2(-0.707, 0.707); mo.v = pr > 0 ? 1.05 : 0; }
    });
    if (km < 0) { const z = zebra(4.6); mo.x = z[0]; mo.z = z[1]; mo.y = town.height(...z); mo.yaw = Math.atan2(-0.707, 0.707); mo.set('idle'); }
    if (p.car !== bic) await m.enter(bic, 'Skoč na *bicykel* a dobehni slušného pána'); m.obj('Dobehni *slušného pána* a vezmi mu zošit'); g.hud.help(TCH ? 'Tlačivo z tváre strasieš tlačidlom *E*. Zvonček je na tlačidle *TRÚB*.' : 'Tlačivo z tváre strasieš klávesom [E]. Zvonček je na [H].', '', 10);
    r.pridaj([['dano', 'Stojte! Hneď!'], ['slusny', 'Podľa ktorého paragrafu?']], [['dano', 'Aspoň spomaľte!'], ['slusny', 'Idem dvadsať. V obytnej zóne je to maximum.']], [['dano', 'Načo vám je ten zošit?'], ['slusny', 'Bez zápisu je hádka. A pohádaní ľudia jazdia každý sám.']]); r.pauza = 5;
    await m.until(() => ide && s >= T.L && hypot2(sl.x - p.pos.x, sl.z - p.pos.z) < 5.5); ide = false; r.zmaz(); m.bar('Slušný pán', -1); g.hud.blips.delete('m:sl'); m.mk.hide(); m.obj(''); formular(m, -1); bic.ctl.thr = 0; await r.ticho();
    /* koniec na priechode */ const e = T.at(T.L), za2 = (x: number, y: number, z: number): V3 => { const a = Math.atan2(e.tx, e.tz), X = e.x + Math.cos(a) * x + Math.sin(a) * z, Z = e.z - Math.sin(a) * x + Math.cos(a) * z; return [X, town.height(X, Z) + y, Z]; };
    await m.fade(1, 0.3); if (p.car) p.leave(true); const dv = za2(1.15, 0, -0.9); p.warp(dv[0], dv[2], Math.atan2(sl.x - dv[0], sl.z - dv[2])); const bz = za2(1.9, 0, -2.3); bic.teleport(bz[0], bz[2], Math.atan2(e.tx, e.tz)); await m.wait(0.15); void g.hud.fade(0, 0.35);
    await m.cut([{ p: za2(-3.4, 1.6, -2.2), q: za2(-2.9, 1.5, -1.8), l: za2(0.4, 1.1, 1.8), t: 3.6, fov: 46, uz: { p: za2(-3.9, 1.6, -2.75), q: za2(-3.5, 1.5, -2.3), l: za2(0.3, 1.1, 1.55), fov: 58 }, say: [['Pán Mokrý', 'Ja idem k moru. Pomaly.'], ['slusny', 'Nech sa páči. Chodci majú prednosť. Nie som predsa zviera.']] }, tv('dano', [['dano', 'Zošit. A bez formulárov.']], { s: -0.4, k: 2.1 }), tv('slusny', [['slusny', 'Samozrejme. Len mi tu potvrďte prevzatie.']], { s: 0.5, k: 2.1, f: () => { sl.yaw = Math.atan2(d.x - sl.x, d.z - sl.z); sl.set('podaj'); } }), tv('dano', [['dano', 'Načo vám vlastne bol?']], { s: -0.4, k: 1.9 }), tv('slusny', [['slusny', 'Kým sa brehy hádajú, stoja v kolóne. Len čo sa dohodnú, postavia most.']], { s: 0.5, k: 1.8 })], { keep: true });
  }

  /* ------------------------------------------------------------------ návrat a príchod dámy ------------------------------------------------------------------ */
  async function vratenie() {
    await m.fade(1, 0.6); zosit?.off(); kolo?.removeFromParent(); hod = HODS[3]; S.svetla.k = 1; const sl = S.sl, q = vDoske(-9.1, 4.95); D.klobuk(F('slusny'), 'B', false); sl.x = q[0]; sl.z = q[1]; sl.y = town.height(...q) + 0.29; sl.yaw = DO[2] + H; sl.set('sit'); D.pusti('slusny'); D.vrat(F('mokry')); await S.partia(4, true); const b = vDoske(10.6, 5.4); if (p.car) p.leave(true); bic.teleport(b[0], b[1], -0.72); na = true; vys = D.vyskaD; g.phys.stream(C0[0], C0[1], true); await m.wait(0.5); void g.hud.fade(0, 0.8);
    await m.cut([Zb([9.8, 5.2, -13.2], [-0.5, 0.4, 1.5], 4.4, { q: kd(8.6, 4.6, -12.2), fov: 46, say: [[KU, 'Zošit je celý. Len pribudla pečiatka a tri tlačivá.']] }), tv(KU, [[KU, 'A vy si sadnete na lavičku. K náhradníkom.']], { s: -0.4, k: 2 }), tv('slusny', [['Pani Remízová', 'Hráte remízu?'], ['slusny', 'Len s kolkom.']], { s: 0.5, k: 2.6 }), tv('lano', [['lano', 'A kto mi bude hrať strelca?']], { s: 0.4 }), { ...Zb([-2.4, 0.95, 1.4], [-0.8, 0.75, 4.0], 3.4, { fov: 34 }), say: [['ondrej', 'Dopravný kužeľ. Od KOLÓNY. Rovnako ako on.'], [KU, 'Len poctivejší.']] }], { keep: true });
  }
  async function uvod3() {
    S.svetla.k = 1; let ni = S.nina; if (!ni) { ni = S.privedNinu(...vDoske(-6.5, 14)); const c = vDoske(-6.4, 7.6); chod(m, ni, [c], 2.3); hlad('matej', c); }
    await m.cut([...(m.retry ? [] : [Zb([-2.4, 1.75, 4.6], [-6.5, 1.25, 12.4], 3.4, { m: kd(-6.4, 1.3, 7.6), fov: 42, say: [['nina', 'Prepáčte. Uhol mi nesedel o dva stupne.']] }), tv('matej', [['lanoml', 'Ahoj, Nina.']], { s: 0.4, k: 2 }), tv('nina', [['nina', 'Ahoj, Matej.']], { s: -0.4, k: 2 }), tv('lano', [['lano', 'Vy sa poznáte?']], { s: 0.4 }), Zb([-2.2, 1.9, 1.0], [-5.9, 1.3, 4.2], 3, { fov: 50, say: [['lanoml', 'Z kolóny.'], ['nina', 'Z mosta.']] }), tv(KU, [[KU, 'Kôň sa zapýril. Zapisujem.']], { s: -0.4, k: 2 })] as Shot[]), tv(KU, [[KU, 'Tretia partia! Mat druhým ťahom. A kone, prosím, neuhýbať!']], { s: -0.4 })]);
    if (!S.damaHra) S.dama(); hlad('matej'); await S.partia(4); hra(); g.hud.help(`Matej skočí vždy tam, odkiaľ má k *Nine* najbližšie. ${TCH ? 'Vyber Ninu, ťukni na pole a *srdiečko* ukáže kam. Druhé ťuknutie potvrdí.' : '*Srdiečko* ukáže kam.'}`, '', 16);
  }

  /* ------------------------------------------------------------------ záver ------------------------------------------------------------------ */
  async function koniec3() {
    const ni = F('nina').h!, ma = Q('matej'); D.pusti('nina', 'matej', 'ondrej', 'lano', 'kubko'); const kn = (h: Human, x: number, z: number, u: number, md: any = 'idle') => { const q = vDoske(x, z); h.x = q[0]; h.z = q[1]; h.y = town.height(...q); h.yaw = DO[2] + u; h.set(md); }, lk = [-(6 - 3.5) * 1.6, (3 - 3.5) * 1.6];
    kn(ni, lk[0] + 0.42, lk[1], -H); kn(ma, lk[0] - 0.42, lk[1], H); const on = Q('ondrej'), la = Q('lano'), hug = () => { kn(ni, lk[0] + 0.17, lk[1], -H, 'objatie'); kn(ma, lk[0] - 0.17, lk[1], H, 'objatie'); srdcia(ni.x, 2, ni.z, 12); }, vedla = () => { kn(ni, lk[0] + 0.33, lk[1], PI + 0.15); kn(ma, lk[0] - 0.33, lk[1], PI - 0.15); }; skore(3, 0, 'VEČA – ŠAĽA, NAKONIEC SPOLU');
    const dv = (s: number, t: number, say: Veta[], fov = 32, f?: () => void): Shot => ({ ...Zb([lk[0] + 0.1 * s, 1.62, lk[1] - 2.5], [lk[0], 1.45, lk[1]], t, { fov, say }), f });
    kn(on, lk[0] + 1.75, lk[1] + 1.5, -2.3, 'cross'); kn(la, lk[0] - 1.35, lk[1] + 1.6, 2.4, 'cross');
    await m.cut([tv(KU, [[KU, 'Dáma berie jazdca!']], { s: -0.4, k: 2 }), dv(1, 3, [['nina', 'A to je mat.'], ['ondrej', 'Vidím, že mat.'], ['nina', 'Nie, oci. Matej.'], ['nina', 'Ja si ho naozaj beriem.']]), dv(-1, 2.6, [], 38, hug), tv('lano', [['lano', 'To nie je pravda. Matej! Ty chodíš na druhý breh?']], { s: 0.35, k: 2.1 }), dv(1, 3, [['lanoml', 'Každý deň, oci. Na bicykli je to desať minút.']], 34, vedla)], { keep: true });
    await m.cut([tv('ondrej', [['ondrej', 'Nič proti nemu. Ale je zo Šale.']], { s: -0.35, k: 2.1 }), tv('lano', [['lano', 'Nič proti nej. Ale je z Veče.']], { s: 0.35, k: 2.1 }), tv(KU, [[KU, 'Nič proti nemu, ale. Tú vetu som hovorila dvadsať rokov. Nikdy po nej neprišlo nič múdre.']], { s: -0.4, k: 1.9 }), tv('ondrej', [['ondrej', 'A kto o tom vedel?']], { s: -0.35, k: 2.1 })], { keep: true });
    await m.cut([tv('kristina', [['kristina', 'Ja pol roka.']], { s: 0.4, k: 2.1 }), Zb([-2.0, 1.66, -1.5], [0.12, 1.36, 0.8], 2.6, { fov: 36, say: [['Pani Tichá', 'My od jesene.']] }), tv(KU, [[KU, 'Štrnásť mesiacov. Mám to aj s dátumom.']], { s: -0.4, k: 2 }), tv('Pani Fikusová', [[FI, 'Aj Benjamín to vedel.']], { s: 0.4, k: 2.1 }), dv(-1, 3, [['nina', 'Vedeli všetci. Len vy dvaja ste deväť rokov pozerali na dosku.']], 34)], { keep: true });
    await m.cut([tv(KU, [[KU, 'A stávka platí! Rok nič zlé o druhom brehu!']], { s: -0.4, k: 2 }), tv('lano', [['lano', 'Dobre. Je z Veče. A to je… výborne blízko.']], { s: 0.35, k: 2 }), tv('ondrej', [['ondrej', 'A on je zo Šale. Aspoň vie, čo je to čakať.'], ['ondrej', 'Hráš šach, chlapče?']], { s: -0.35, k: 2 }), dv(1, 2.6, [['lanoml', 'Hrám. Ale zle.']], 32), tv('ondrej', [['ondrej', 'Výborne. Vitaj v rodine.']], { s: -0.35, k: 1.9 })], { keep: true });
    /* tanec pod žiarovkami */ await m.fade(1, 0.5); D.pohlad(false); na = false; const ds = vDoske(3.4, -4.6); p.warp(ds[0], ds[1], DO[2] + 0.4); kn(on, 4.6, -4.2, -2.0); kn(la, -4.4, -4.4, 0.4, 'drink'); const mv = vDoske(-0.6, -1.2); par(m, ma, ni, mv, town.height(...mv), { r: 0.28, v: 1.25 }); for (const [id, x, z, u] of [['hmla', -3.2, 3.6, 0], ['dymo', -4.2, 3.0, 0.4], ['margita', 2.4, 4.6, -0.3], ['mokry', 4.6, 2.2, -1.2], ['stonal', 5.4, 0.8, -1.4], ['sekera', -5.2, -0.6, 1.2]] as [string, number, number, number][]) { D.pusti(id); kn(Q(id), x, z, PI + u, id === 'mokry' || id === 'sekera' || id === 'dymo' ? 'dance' : 'idle'); } kn(Q('kubko'), 1.9, -3.2, 0.2, 'dance'); await m.wait(0.3); void g.hud.fade(0, 0.9);
    await m.cut([Zb([1.2, 1.7, -6.8], [2.6, 1.35, -4.4], 4, { fov: 40, f: () => { on.yaw = Math.atan2(d.x - on.x, d.z - on.z); d.yaw = Math.atan2(on.x - d.x, on.z - d.z); }, say: [['ondrej', 'Vieš, prečo si vyhral? Lebo si ich počúval.'], ['dano', 'Vraveli ste, že hovoria stále.'], ['ondrej', 'To áno. Ale málokto sa pýta.']] }), Zb([-3.3, 1.5, -4.2], [-0.6, 1.3, -1.2], 4.2, { q: kd(-2.3, 1.55, -4.7), fov: 36 }), tv(KU, [[KU, 'Zapisujem ceruzkou. Perom až po svadbe.']], { s: -0.4, k: 2 }), Zb([4.6, 2.4, -8.2], [0, 0.8, 0.4], 6.5, { q: kd(7.5, 9.5, -13.5), m: kd(0, 0, 0.5), fov: 46, say: [['lano', 'Ondrej! Zajtra odveta. Cez rieku!'], ['ondrej', 'Len krič nahlas!']] })], { keep: true }); await m.fade(1, 0.6); stand(...vDoske(2.4, PLO - 1.4), ...(vDoske(0, 0) as P2)); m.free(); void g.hud.fade(0, 0.9);
  }
} };
/** čo volá slušný pán na ktorom mieste trasy */
const HLASKY: [P2, Veta[]][] = [[[18577, 3992.5], [['slusny', 'Odbočujem doprava! Dávam znamenie rukou!']]], [[18541, 4026], [['Pán Pedál', 'Prehoď na ľahší! A dýchaj nosom!']]], [[18514, 4041.5], [['slusny', 'A zase doprava! Nerád ľudí prekvapujem!']]], [[18475, 3998], [['slusny', 'Cez hlavnú sa pozerám dvakrát! Dobrý deň!']]], [[18514, 3932], [['Pani Prachová', 'Uteká a zdraví. To už sa dnes nevidí!']]]];
/** čo volá, keď hádže tlačivá */
const FORM: Veta[] = [['slusny', 'Vyplňte, prosím, formulár!'], ['slusny', 'A ešte jeden! V dvoch kópiách!'], ['slusny', 'Čitateľne! Paličkovým písmom!'], ['slusny', 'Tento je len pre poriadok!']];
/** doska po ťahu; slúži len na zistenie, či ide o posledný ťah */
const pohnute = (d: Dos, t: Tah): Dos => { const n = d.slice(), k = n[t.z]!; n[t.z] = null; n[t.na] = t.p ? { ...k, f: t.p } : k; return n; };
/** na mieste dosky nesmie stáť zaparkované auto */
function volno(m: Run) { const L = g.traffic.parks.filter((q) => hypot2(q.x - DO[0], q.z - DO[1]) < 19); for (const q of L) { if (q.c && q.c !== g.player.car) { q.c.dispose(); q.c = null; } const u = q.used; q.used = true; m.clean(() => { q.used = u; }); } for (const c of [...g.fleet.cars]) if (c !== g.player.car && !c.driver && hypot2(c.pos.x - DO[0], c.pos.z - DO[1]) < 13) c.dispose(); }
export const VEC3: Mission[] = [mat];

/* ------------------------------------------------------------------ čo po zápase vo Veči zostane ------------------------------------------------------------------ */
const poMate = () => hotovo('mat'), KON = vDoske(10.6, 5.4), ST: P2 = [18605.4, 4000.2]; let kon = false;
kusV('stolikO', [ST[0], ST[1], 0.72, 0], () => hotovo('osoby'), () => { const a = postav(stolikSach(), ST[0], ST[1], 0.72), b = solid(ST[0], town.height(...ST) + 0.4, ST[1], 0.36, 0.4, 0.36, 0.72); return () => { a(); b(); }; });
kusV('sach', [DO[0], DO[1], DO[2], 0], poMate, zostaneSach);
for (const [id, z] of [['nina', 1.66], ['lanoml', 2.34]] as [string, number][]) { const q = vDoske(-9.1, z); DALSI.push({ id, ked: poMate, mode: 'sit', p: [q[0], q[1], DO[2] + PRAVY, 0.29] }); }
/* Matejov bicykel stojí pri doske; požičať si ho nie je krádež */
STALE.push(() => { if (!poMate()) return; if (!kon) { kon = true; g.traffic.stoj(KON[0], KON[1], -0.72, 'bicykel', 0x2a8f86); } const q = g.traffic.parks.find((e) => e.id === 'bicykel' && hypot2(e.x - KON[0], e.z - KON[1]) < 2); if (!q) return; if (q.c) { q.c.owner = 'matej'; q.c.locked = false; } else if (q.used && hypot2(g.player.pos.x - KON[0], g.player.pos.z - KON[1]) > 70) q.used = false; });
