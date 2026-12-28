import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { P as M, P2 as M2 } from '../actors/body';
import type { Human } from '../actors/human';
import type { Run } from './core';
import { actor } from './ai';
import { Svetlo, postav, rekvizita } from './galset';
import { bezV } from './veca';
import { osoba } from './ser1';
import { solid } from './set';
import { DO, Doska, PLO, stred, vDoske, type Veta } from './vecdoska';
import { type Dos, pole, rozostav } from './vecasach';
import { benjamin, doskaZem, kuforM, kuzelStrelec, obcerstvenie, Plosina, reflektor, stolickaDamy, stolikZ, tabulaS, transparent } from './vecset3';
import { girlanda, lavicka, rozsviet, stlpikS } from './vecset2';
import { clamp } from '../core/util';

/** Kto stojí na doske živého šachu, čo hovorí, keď naňho Dano ukáže, a čo stojí okolo. Vety figúrok sú zároveň nápoveda. */
const FI = 'Pani Fikusová', KU = 'kukatkova', SE = 'Pán Sekera', PI = Math.PI, H = PI / 2;
/** hodina v jednotlivých častiach: prvá hra, druhá hra, prestávka, tretia hra */
export const HODS = [16.6, 17.2, 17.75, 20.6];

/* ------------------------------------------------------------------ pozície ------------------------------------------------------------------ */
/** tri nedohrané partie; všetky riešenia sú overené v pravidlách (vecasach.ts) */
export const HRA1 = () => rozostav('Kc6 Rd5 Pb7 Ph4', 'Ka6 Pa7 Ph5', { c6: 'ondrej', d5: 'sekera', b7: 'kubko', h4: 'stonal', a6: 'lano', a7: 'dymo', h5: 'hmla' });
export const HRA2 = () => rozostav('Kb6 Rd2 Ba2 Bg7 Pe2 Pc3', 'Ka8 Bh4 Nf2 Pa5 Pg5', { b6: 'ondrej', d2: 'sekera', a2: 'ticha', g7: 'tichy', e2: 'mokry', c3: 'benjamin', a8: 'lano', h4: 'slusny', f2: 'matej', a5: 'dymo', g5: 'hmla' });
/** kto = kto hrá čierneho strelca na e7: slušný pán alebo kužeľ */
export const HRA3 = (kto = 'slusny'): Dos => rozostav('Kf4 Qh8 Rb1 Bd5 Be5 Nb3 Pd3', 'Kh5 Be7 Nh2 Pg6 Ph6 Pb7', { f4: 'ondrej', h8: 'nina', b1: 'sekera', d5: 'ticha', e5: 'tichy', b3: 'kubko', d3: 'benjamin', h5: 'lano', e7: kto, h2: 'matej', g6: 'hmla', h6: 'dymo', b7: 'margita' });
/** kam sa slušný pán cez prestávku potichu posunul */
export const [E7, E6] = [pole('e7'), pole('e6')];

/* ------------------------------------------------------------------ vety figúrok ------------------------------------------------------------------ */
const jeden = (w: string, ...S: string[]): Veta[][] => S.map((s) => [[w, s]] as Veta[]);
type Vety = Record<string, Veta[][]>;
export const VETY: Vety[] = [
  {
    kubko: jeden('Kubko', 'Všetci kričia dáma. Ja by som radšej bol kôň.', 'Ešte jeden krok a som na konci dosky!', 'Kôň vie skákať. Dáma len chodí.'), sekera: jeden(SE, 'Ja tu stojím výborne. Hýb niekým iným.', 'Držím Lanovi cestu dolu. Keď odídem, ujde.'), ondrej: jeden('ondrej', 'Kráľ sa dnes nehýbe. Kráľ má kríže.', 'Lano sa nemá kam pohnúť. S tým treba opatrne.'),
    stonal: [[['Pán Stonal', 'Nemôžem dopredu. Blokuje ma Hmla.'], ['hmla', 'A mňa blokuje pán Stonal.']], [['Pán Stonal', 'Z toľkého státia mám tridsaťsedem jedna.']]], lano: jeden('lano', 'Nikam nejdem. Aj keby som mal kam. Ale nemám.', 'Keď mi nedáš šach, je to pat. A pat je naša tradícia!'), dymo: jeden('dymo', 'Ja som pešiak. Idem vždy rovno. Aspoň dnes.', 'Mám pred sebou kráľa. Alebo za sebou. To je jedno.'), hmla: jeden('hmla', 'Stojím. To mi ide.', 'Blokujem pána Stonala. On blokuje mňa. Pohoda.'),
  },
  {
    tichy: jeden('Pán Tichý', 'Vidím ju len z diaľky. Aj to iba klobúk.', 'Valčík sa cez celé parkovisko tancovať nedá.', 'Keby som tak stál uprostred, mala by to ku mne kúsok.'), ticha: jeden('Pani Tichá', 'Môj tanečník stojí na druhom konci. Nemohol by prísť on za mnou?', 'Najlepší parket je v strede dosky.', 'Bez neho sa nepohnem. Štyridsať rokov sa bez neho nehýbem.'),
    sekera: jeden(SE, 'Doprava áno, doľava áno, dole veľmi rád. Hore nie.', 'Hore nejdem. Hore je výška.'), ondrej: jeden('ondrej', 'Ja strážim Lana v rohu. Hýb radšej niekým iným.', 'Všetci kričia veža. Ale počúval si vežu?'), mokry: jeden('Pán Mokrý', 'Ja idem rovno k moru. Po jednom poli.', 'Keď prejdem celú dosku, som na pláži?'), benjamin: jeden(FI, 'Benjamín tu zapustil korene.', 'Benjamín hrá statickú úlohu. A hrá ju skvele.'),
    lano: jeden('lano', 'Do rohu ma nikto nezahnal. Sám som si ho vybral!', 'Dvaja tvoji strelci sa ani nevidia. Čo mi môžu urobiť?'), slusny: jeden('slusny', 'Prepáčte, že zavadziam. Je to moja práca.', 'Stojím tu úplne nezištne.'), matej: jeden('lanoml', 'Mne je jedno, kde stojím. Len nech vidím na cestu.', 'Čakám. Teda nie. Stojím. To je rozdiel.'), dymo: jeden('dymo', 'Chodím rovno, zajímam šikmo. Ako cestou z čajovne.', 'Kto je teraz na ťahu? Ja? Uf. Dobre.'), hmla: jeden('hmla', 'Mám pred sebou voľné pole. To sa mi dávno nestalo.', 'Pešiak je najpokojnejšia robota v meste.'),
  },
  {
    nina: jeden('nina', 'Keď odídem na druhý koniec, príde za mnou. Vždy príde.', 'Po ôsmom rade sa prejdem rada. Je odtiaľ pekný výhľad na celú uhlopriečku.', 'Pozeraj, kam mi skočí. A potom rátaj uhol.'), ondrej: jeden('ondrej', 'Lana strážim zblízka. Ako za mlada.', 'Dnes počúvaj Ninu. Ja ju počúvam tridsať rokov.'), sekera: jeden(SE, 'Prvý rad! Tu dolu je krásne.', 'Dnes som v prízemí. Ďakujem všetkým.'), kubko: jeden('Kubko', 'Ja som kôň! A budem kôň, kým nezaspím!', 'Kone po siedmej nemusia do postele.'),
    ticha: [[['Pani Tichá', 'My teraz nemôžeme. My tancujeme.']], [['Pani Tichá', 'Raz, dva, tri. Zavolajte nás, keď to skončí.']]], tichy: jeden('Pán Tichý', 'Strážime stred. A jeden druhého.', 'Toto je najkrajšia partia, akú som kedy hral.'), benjamin: jeden(FI, 'Benjamín už spí. Prosím potichu.', 'Aj v tretej partii verný svojmu poľu.'),
    lano: jeden('lano', 'Mám koňa, kužeľ a zdravý rozum. Nebojím sa!', 'Matej, stoj! Kôň má stáť, kým sa nepovie!'), matej: jeden('lanoml', 'Stojím presne tam, kde mi povedali. Zatiaľ.', 'Ja za to nemôžem. Nohy idú samy.'), kuzel: jeden(KU, 'Kužeľ dnes nevypovedá.', 'Kužeľ stojí presne tam, kde má. Vzor pre všetkých.'), hmla: jeden('hmla', 'Žiarovky. A hudba. A kužeľ má klobúk. Krásny večer.', 'Tento sen si budem pamätať.'), dymo: jeden('dymo', 'Hmla, mrkni. Tí dvaja tancujú na šachovnici.', 'Som na kraji. Je tu pekne vidno.'), margita: jeden('margita', 'Ja som len na skok. Doma mi kysne cesto.', 'Stojím tu za synovca. On stojí v kolóne za mňa.'),
  },
];
/** nabudúce povie figúrka vety k tejto partii */
export function vety(D: Doska, n: number) { for (const [id, q] of D.L) { q.rec = VETY[n][id] ?? []; q.n = 0; } }

/* ------------------------------------------------------------------ ľudia ------------------------------------------------------------------ */
const bok = (h: Human, x: number, z: number, u: number, mode: any = 'idle', dy = 0) => { const q = vDoske(x, z); h.x = q[0]; h.z = q[1]; h.y = town.height(q[0], q[1]) + dy; h.yaw = DO[2] + u; h.v = 0; h.ai.kind = 'free'; h.ai.mute = true; h.lookAt = null; h.set(mode); };
/** vzhľad susedov z paneláka číslo šesť */
const SUS: [string, string, number, string, any][] = [
  ['sekera', SE, 23, '', { skin: 0xe6b28e, top: 0xf2efe6, bottom: 0x3a4a6a, extra: 0xc8322c, hair: 0x6a5a4a, face: 11, mask: M.HAIR | M.APRON | M.BELLY | M.MOUST, wide: 1.16, h: 0.98 }],
  ['tichy', 'Pán Tichý', 33, '', { top: 0x3a3f4e, bottom: 0x2b2e38, hair: 0xd8d4ca, face: 13, mask: M.HAIR | M.TIE | M.VEST, h: 0.98 }],
  ['ticha', 'Pani Tichá', 34, 'zena', { top: 0xa83a5a, bottom: 0xa83a5a, hair: 0xe0dcd4, face: 9, mask: M.BUN | M.SKIRT, h: 0.9 }],
  ['kubko', 'Kubko', 12, '', { skin: 0xf0cbb0, top: 0xc8322c, bottom: 0x2f5f8a, hair: 0x9a6a30, extra: 0xf0b429, face: 14, mask: M.HAIR, h: 0.72, wide: 0.92 }],
  ['stonal', 'Pán Stonal', 52, '', { skin: 0xf2c6a8, top: 0x6f8fb8, bottom: 0x5a6a8a, shoes: 0x3f6f92, hair: 0xb9b2a8, extra: 0xc8483a, face: 13, mask: M.HAIR | M.MOUST, h: 0.98, wide: 0.98 }],
  ['mokry', 'Pán Mokrý', 58, '', { skin: 0xf0c4a4, top: 0xf0b429, bottom: 0xc8322c, shoes: 0xf0c4a4, hair: 0x8a7a6a, extra: 0x2f7fc0, face: 10, mask: M.HAIR | M.MOUST | M.BELLY, m2: M2.KRATKE | M2.SLAPKY, wide: 1.16 }],
];
export interface Scena { D: Doska; pl: Plosina; ku: Human; tab: ReturnType<typeof tabulaS>; /** posadí a postaví hráčov podľa partie */ partia: (n: number, hned?: boolean) => Promise<void>; /** rozsvieti večerné svetlá */ svetla: { k: number }; kresloDamy: THREE.Object3D; kuzel: THREE.Object3D; nina: Human | null; /** Nina sa objaví na mieste, zatiaľ bez korunky */ privedNinu: (x: number, z: number) => Human; /** Nina si berie korunku a stoličku odkladá */ dama: () => void; damaHra: boolean; sl: Human; }
/** čo zostane na parkovisku po zápase: namaľovaná doska, tabuľa s výsledkom, dve lavičky a strelec od KOLÓNY */
export function zostaneSach(): () => void { const Y = town.height(DO[0], DO[1]), O: (() => void)[] = [], daj = (o: THREE.Object3D, x: number, z: number, u = 0, y = 0) => { const q = vDoske(x, z); O.push(postav(o, q[0], q[1], DO[2] + u, Y + y)); }; daj(doskaZem(), 0, 0, 0, 0.02); const t = tabulaS(); t.skore(3, 0, 'VEČA – ŠAĽA, NAKONIEC SPOLU'); daj(t.o, 5.0, 8.2, PI + 0.12); daj(lavicka(), -9.1, 2.0, H); daj(lavicka(), -9.1, 3.9, H); daj(kuzelStrelec(), -9.0, 5.9); return () => O.splice(0).forEach((f) => f()); }
/** postaví dosku, kulisy aj všetkých hráčov; n = partia, ktorou sa začína */
export function postavSach(m: Run, n: number): Scena {
  bezV(m, 'sach'); const ostatni: Human[] = [], Y = town.height(DO[0], DO[1]), daj = <T extends THREE.Object3D>(o: T, x: number, z: number, u = 0) => { const q = vDoske(x, z); return rekvizita(m, o, q[0], q[1], DO[2] + u); };
  daj(doskaZem(), 0, 0).position.y = Y + 0.02; const pl = new Plosina(); daj(pl.o, 0, PLO); const tab = tabulaS(); daj(tab.o, 5.0, 8.2, PI + 0.12); daj(transparent('ŽIVÝ ŠACH: ŠAĽA PROTI VEČI', 7.4), -1.2, 8.7).position.y -= 0.35; daj(stolikZ(), 8.6, 1.2, -H); daj(lavicka(), 9.35, 1.2, -H); daj(obcerstvenie(), -8.9, -2.2, H); daj(lavicka(), -9.1, 2.0, H); daj(lavicka(), -9.1, 3.9, H);
  const zem = (x: number, z: number, hx: number, hy: number, hz: number) => { const q = vDoske(x, z); m.clean(solid(q[0], Y + hy, q[1], hx, hy, hz, DO[2])); }; zem(8.95, 1.2, 0.75, 0.4, 0.9); zem(-8.9, -2.2, 0.4, 0.4, 0.8); zem(0, PLO, 0.62, 0.4, 1.2);
  /* večer: dva reflektory a žiarovky medzi stĺpikmi */ const W: [number, number][] = [[7.7, -7.2], [7.7, 7.6], [-7.7, 7.6], [-7.7, -7.2]], S = new THREE.Group(); for (const [x, z] of W) daj(stlpikS(3.9), x, z); const v3 = (x: number, z: number, y: number): [number, number, number] => { const q = vDoske(x, z); return [q[0], Y + y, q[1]]; };
  for (const [a, b, k] of [[0, 1, 16], [1, 2, 16], [2, 3, 16]] as number[][]) { const o = girlanda(v3(W[a][0], W[a][1], 3.85), v3(W[b][0], W[b][1], 3.85), k, 0.55, true); o.traverse((q) => q.layers.enable(1)); S.add(o); } for (const [x, z, u] of [[8.9, 6.6, -2.2], [-8.9, 6.6, 2.2]]) { const o = reflektor(), q = vDoske(x, z); o.position.set(q[0], Y, q[1]); o.rotation.y = DO[2] + u; o.traverse((e) => { e.castShadow = true; e.layers.enable(1); }); S.add(o); } g.gfx.scene.add(S); m.clean(() => g.gfx.scene.remove(S)); const svetla = rozsviet(m, S); svetla.k = n > 2 ? 1 : 0.12; /* reflektory osvetlia dosku aj ľudí na nej */ const L0 = vDoske(0, 0.5), L1 = vDoske(0, PLO), lu = [new Svetlo(L0[0], L0[1], 13, 0xffe2b0, 0), new Svetlo(L1[0], L1[1], 4.5, 0xffd9a0, 0)], ziar = (h: Human, k: number) => { h.look.glow = k > 0.02 ? 1 + k : (undefined as any); }; m.clean(() => { lu.forEach((q) => q.off()); for (const q of D.L.values()) if (q.h) ziar(q.h, 0); for (const h of [...ostatni, g.player.h]) ziar(h, 0); }); m.on('tick', () => { const k = clamp((svetla.k - 0.2) / 0.8); lu[0].set(L0[0], L0[1], 13, 0xffe2b0, k * 1.1); lu[1].set(L1[0], L1[1], 4.5, 0xffd9a0, k * 0.7); for (const q of D.L.values()) if (q.h) ziar(q.h, k * 0.35); for (const h of [...ostatni, g.player.h]) ziar(h, k * 0.25); });

  const D = new Doska(m); D.dvojica = ['tichy', 'ticha']; const ku = actor(m, KU, DO[0], DO[1], 0, 'sit'); ku.look.mask = (ku.look.mask || 0) | M.GLASS; bok(ku, 9.35, 1.2, -H, 'sit', 0.29); ostatni.push(ku);
  const on = actor(m, 'ondrej', DO[0], DO[1], 0, 'cross'), la = actor(m, 'lano', DO[0], DO[1], 0, 'cross'), ma = actor(m, 'lanoml', DO[0], DO[1], 0), hm = actor(m, 'hmla', DO[0], DO[1], 0), dy = actor(m, 'dymo', DO[0], DO[1], 0), mg = actor(m, 'margita', DO[0], DO[1], 0), sl = actor(m, 'slusny', DO[0], DO[1], 0);
  D.pridaj('ondrej', { h: on, meno: 'Ondrej', f: 'K', b: true, mod: 'cross' }); D.pridaj('lano', { h: la, meno: 'Lano', f: 'K', b: false, mod: 'cross' }); D.pridaj('matej', { h: ma, kto: 'lanoml', meno: 'Matej', f: 'N', b: false }); D.pridaj('hmla', { h: hm, meno: 'Hmla', f: 'P', b: false }); D.pridaj('dymo', { h: dy, meno: 'Dymo', f: 'P', b: false }); D.pridaj('margita', { h: mg, meno: 'Teta Margita', f: 'P', b: false, mod: 'cross' }); D.pridaj('slusny', { h: sl, meno: 'Slušný pán', f: 'B', b: false });
  for (const [id, meno, seed, kind, look] of SUS) { const h = osoba(m, meno, DO[0], DO[1], 0, 'idle', kind, seed, look); D.pridaj(id, { h, kto: meno, meno, f: id === 'sekera' ? 'R' : id === 'tichy' || id === 'ticha' ? 'B' : 'P', b: true, mod: id === 'sekera' ? 'cross' : 'idle' }); } D.L.get('mokry')!.pri = daj(kuforM(), 0, 0);
  D.pridaj('benjamin', { o: daj(benjamin(), 9, -6), kto: FI, meno: 'Benjamín', f: 'P', b: true, bok: vDoske(8.6, -7.6) }); const kresloDamy = daj(stolickaDamy(), 9, -7), kuzel = daj(kuzelStrelec(), -9, -7); const da = D.pridaj('nina', { o: kresloDamy, meno: 'Stolička za Ninu', f: 'Q', b: true, bok: vDoske(8.6, -8.7) }), kz = D.pridaj('kuzel', { o: kuzel, kto: KU, meno: 'Kužeľ', f: 'B', b: false, bok: vDoske(-8.4, -8.2) }); void kz;
  /* odborná verejnosť na lavičke */ const fi = osoba(m, FI, DO[0], DO[1], 0, 'idle', 'zena', 71, { top: 0xc87a9a, bottom: 0x5a4a6a, hair: 0xd8d0c4, face: 20, mask: M.HAIR | M.SKIRT | M.GLASS, h: 0.9 }); bok(fi, -9.0, -4.0, H, 'idle'); ostatni.push(fi); const kr = actor(m, 'kristina', DO[0], DO[1], 0); bok(kr, -8.7, -5.1, H - 0.2, 'cross'); ostatni.push(kr);
  const klub: [string, number, any, number][] = [['Pán Šach', 61, { top: 0x7a3a3a, hair: 0xc9c4ba, face: 13, mask: M.GLASS | M.CAP }, 1.6], ['Pani Remízová', 74, { top: 0x4a6a8a, hair: 0xc9c4ba, face: 41, mask: M.HAIR | M.GLASS }, 2.6], ['Pán Pešiak', 88, { top: 0x5a7a4a, hair: 0xc9c4ba, face: 29, mask: M.HAIR | M.BEARD }, 3.9]]; for (const [w, s, l, z] of klub) { const h = osoba(m, w, DO[0], DO[1], 0, 'sit', w.startsWith('Pani') ? 'zena' : '', s, l); bok(h, -9.1, z, H, 'sit', 0.29); ostatni.push(h); }
  const Z: Scena = { D, pl, ku, tab, svetla, kresloDamy, kuzel, nina: null, sl, partia: async (k, hned = false) => { vety(D, Math.min(k, 3) - 1); await D.rozloz(k === 1 ? HRA1() : k === 2 ? HRA2() : HRA3(k === 4 ? 'kuzel' : 'slusny'), hned); }, damaHra: false, privedNinu: (x, z) => { const h = actor(m, 'nina', x, z, 0); h.ai.kind = 'free'; h.ai.mute = true; h.lookAt = null; h.y = town.height(x, z); Z.nina = h; return h; }, dama: () => { if (Z.damaHra) return; Z.damaHra = true; const nova = !Z.nina, h = Z.nina ?? Z.privedNinu(da.x, da.z), p = da.p, k = vDoske(10.4, -2.6); kresloDamy.position.set(k[0], town.height(...k), k[1]); const q = D.pridaj('nina', { h, meno: 'Nina', f: 'Q', b: true, rec: da.rec }); q.p = p; if (nova && p >= 0) [q.x, q.z] = stred(p); } };
  return Z;
}
