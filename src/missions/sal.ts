import * as THREE from 'three';
import { povest } from './sal9'; import { tabulaPovesti } from './sal9set';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { GR, ig } from '../phys/phys';
import type { Human, Mode } from '../actors/human';
import type { Lod } from '../veh/lode';
import type { Run } from './core';
import { actor } from './ai';
import { hotovo, pri } from './gal';
import { postav } from './galset';
import { HUBICA, cajovna, chodnik, kolonaStanok, prievoz, roleta } from './salset'; import { tabulaMesta, terc } from './sal10stav'; import { kompaTik, stavKompu } from './salkompa'; import { kk } from './sal6set';
import { bod, osa } from './kolona';
import { Dobry, PES, pesTik } from './dobry';
import { MEDZERA, m24, otvorObchvat, stavMost, stavZabrany } from './most24';
import { damp, hypot2 } from '../core/util';

/** Šaľa mimo misií: kto kde stojí a čo kde stojí. */
export type P3 = [number, number, number]; export type P2d = [number, number];
const P = () => g.player, near = (x: number, z: number) => hypot2(P().pos.x - x, P().pos.z - z);
export const smer = (a: P2d | P3, b: P2d | P3) => Math.atan2(b[0] - a[0], b[1] - a[1]);
/** stále miesta: [x, z, natočenie] */
export const SA: Record<string, P3> = {
  /** stánok KOLÓNA pri nájazde na most a pán majiteľ pred ním */ stanok: [17380.6, 5152.4, -2.36], rampa: [17377.6, 5151.4, -2.5],
  /** čajovňa stojí vo vymyslenom dvore, nie na adrese skutočnej čajovne */ cajovna: [17145, 5855.5, 1.32], salka: [17150.2, 5855.4, 1.5], hmla: [17148.1, 5859.1, 1.6], dymo: [17147.6, 5858.0, 1.6],
  /** Olívia meria pri nedostavanom obchvate */ olivia: [14031, 2446, 1.2],
  /** autobusová stanica: šofér linky dvanásť a pes */ autobusar: [16331.6, 6146.4, -1.1], /** rotmajster pri kruhovom objazde vo Veči */ semafor: [18043.6, 4290.6, Math.PI / 2], pes: [16334.8, 6143.2, -0.6],
  /** kronikár pred javiskom prírodného kina a tabuľa s povesťou */ kedysi: [17499.75, 5639.1, -0.898], tabula: [17495.1, 5637, -0.898],
};
/** vždy vypočítané až po načítaní mapy: závora na chodníku, prievoz na oboch brehoch, Lanov čln */
export const SB: Record<string, P3> = {};
export function miesta() { if (SB.lano) return SB; const s = (a: number, w: number, y = 0): P3 => { const b = bod(a, w); return [b[0], b[2], osa(a).yaw + y]; }; SB.zavora = s(281, 9.6, Math.PI); SB.prievoz = s(724, 17, 0.5); /* na čistinke pri tabuli, inde visia koruny stromov až po hlavu */ SB.lano = s(722.3, 17.4, -Math.PI / 2); SB.cln = s(737.5, 21, 1.2); SB.prievozV = s(896.5, 17, Math.PI - 0.5); SB.clnV = s(884, 20, -1.9); SB.lanoV = s(893.5, 19, Math.PI + 0.2); return SB; }

/* ------------------------------------------------------------------ čo stojí v meste ------------------------------------------------------------------ */
const m24w = (d: number): P3 => { const q = m24(d); return [q.x, q.z, 0]; };
interface Kus { p: () => P3; on: () => boolean; stav: () => () => void; off: (() => void) | null }
const KUSS: Record<string, Kus> = {
  stanok: { p: () => SA.stanok, on: () => true, stav: () => postav(kolonaStanok(), ...SA.stanok), off: null },
  zavora: { p: () => SB.zavora, on: () => true, stav: () => postav(chodnik(), ...SB.zavora), off: null },
  cajovna: { p: () => SA.cajovna, on: () => true, stav: () => postav(cajovna(), ...SA.cajovna), off: null },
  tabula: { p: () => SA.tabula, on: () => hotovo('povest'), stav: () => postav(tabulaPovesti(povest()), ...SA.tabula), off: null },
  prievoz: { p: () => SB.prievoz, on: () => true, stav: () => postav(prievoz(), ...SB.prievoz), off: null },
  prievozV: { p: () => SB.prievozV, on: () => true, stav: () => postav(prievoz(), ...SB.prievozV), off: null },
  konZ: { p: () => m24w(-MEDZERA), on: () => !hotovo('skok'), stav: () => stavZabrany('Z'), off: null },
  konV: { p: () => m24w(0), on: () => !hotovo('skok'), stav: () => stavZabrany('V'), off: null },
  most: { p: () => m24w(-MEDZERA / 2), on: () => hotovo('skok'), stav: stavMost, off: null },
  kompa: { p: () => [...kk(67), 0] as P3, on: () => hotovo('kompa'), stav: stavKompu, off: null },
  /* po poslednej misii */ roleta: { p: () => SA.stanok, on: () => hotovo('skok'), stav: () => postav(roleta(), ...SA.stanok), off: null },
  mesto: { p: () => m24w(-34), on: () => hotovo('skok'), stav: () => { const q = m24(-34, 5.4); return postav(tabulaMesta(), q.x, q.z, m24(0).yaw + Math.PI, q.y); }, off: null },
  cln: { p: () => SB.cln, on: () => true, stav: () => { const L: Lod = g.lode.daj('cln', ...SB.cln, { farba: 0x2f6b9c, tag: 'noenter', drz: true }); return () => { if (P().lod !== L) g.lode.zober(L); }; }, off: null },
};
const bezK = new Set<string>();
/** misia si tieto kúsky odloží a po nej sa vrátia samy */
export function bezS(m: Run, ...k: string[]) { for (const q of k) { bezK.add(q); KUSS[q].off?.(); KUSS[q].off = null; m.clean(() => bezK.delete(q)); } }

/* ------------------------------------------------------------------ kto stojí v meste ------------------------------------------------------------------ */
/** štvrté číslo je výška, keď človek nestojí na zemi */ const clovek = (id: string, on: boolean, mode: Mode, q: P3 | [number, number, number, number], f?: (h: Human) => void) => { const n = g.peds.npcs.get(id); if (n?.talk && on && hypot2(n.h.x - q[0], n.h.z - q[1]) > 9) g.peds.drop(id); if (on && !g.peds.npcs.get(id)) { const h = actor(null, id, q[0], q[1], q[2], mode); h.y = q[3] ?? town.height(q[0], q[1]); f?.(h); pri.get(id)?.(); } else if (!on && n?.talk) g.peds.drop(id); };
/** miesto na provizórnom moste; o = otočenie voči smeru jazdy */ const naM = (d: number, w: number, o: number): [number, number, number, number] => { const q = m24(d, w); return [q.x, q.z, m24(0).yaw + o, q.y]; };
let T = 0, paT = 0, ampT = 20;
/** Rampov amplión */
export const AMPLION = ['Vážení stojaci! Rýchlejší pruh je vždy ten vedľa.', 'Pripomíname, že kto stojí, ten nezablúdi.', 'Káva za šesť eur. Pohár k nej za osem.', 'Hľadá sa majiteľ bielej dodávky. Nič sa nestalo, len ho hľadá manželka.', 'Koniec kolóny sa z technických príčin presúva. Dozadu.', 'Dnešná kolóna vám prináša včerajšia kolóna.'];
/** a čo volá na provizórnom moste, odkedy musí autá púšťať */
export const AMPLION2 = ['Voľne, vážení, voľne! Toto som v živote nepovedal.', 'Kto stojí, ten brzdí. Prosím, nehovorte to mojej mame.', 'Upozorňujeme, že most je provizórny. My ostatní tiež.', 'Rýchlejší pruh je dnes aj ten váš.', 'Káva za dve eurá. Pohár je v cene. Bolí ma to.', 'Koniec kolóny sa dnes nenašiel. Hľadáme ďalej.'];
/** Rampov terč: ukazuje CHOĎTE, no raz za čas sa ruka zabudne */
let te: THREE.Object3D | null = null, teA = Math.PI, teT = 9;
function tercik(dt: number) {
  const h = !g.mis.cur && hotovo('skok') ? g.peds.npcs.get('rampa')?.h : null; if (!h || near(h.x, h.z) > 170) { te?.removeFromParent(); te = null; return; } if (!te) g.gfx.scene.add((te = terc()));
  if ((teT -= dt) < 0) teT = 17 + Math.random() * 14; teA = damp(teA, teT < 1.2 ? 0 : Math.PI, 9, dt); const s = Math.sin(h.yaw), c = Math.cos(h.yaw), r = h.mode === 'talk'; te.visible = h.visible; te.position.set(h.x + s * (r ? 0.05 : 0.36) - c * (r ? 0.36 : 0.17), h.y + (r ? 0.8 : 0.92), h.z + c * (r ? 0.05 : 0.36) + s * (r ? 0.36 : 0.17)); te.rotation.set(r ? Math.PI : 0, h.yaw + teA, 0, 'YXZ');
}
function obyvatelia() {
  miesta(); for (const [k, q] of Object.entries(KUSS)) { const w = q.p(), d = near(w[0], w[1]), on = q.on() && !bezK.has(k); if (q.off && (!on || d > 520)) { q.off(); q.off = null; } else if (!q.off && on && d < 430) q.off = q.stav(); }
  if (g.mis.cur) return; const sk = hotovo('skok'); clovek('rampa', true, sk ? 'podaj' : 'cross', sk ? naM(3.2, 4.7, Math.PI / 2) : SA.rampa); clovek('lano', true, 'lean', SB.lano); clovek('salka', true, 'drink', SA.salka); clovek('hmla', true, 'sit', SA.hmla, (h) => (h.y += 0.36)); clovek('dymo', true, 'sit', SA.dymo, (h) => (h.y += 0.36)); clovek('olivia', hotovo('anipes'), 'cross', sk ? naM(-28.4, 4.8, Math.PI / 2) : SA.olivia); clovek('autobusar', hotovo('zapcha'), 'idle', SA.autobusar); clovek('semafor', hotovo('koliky'), hotovo('regul') ? 'idle' : 'tpoza', SA.semafor); clovek('kedysi', hotovo('trava'), 'idle', SA.kedysi);
}
/* ---------- Dobrý mimo misií: býva pri zastávke, alebo chodí s Danom ---------- */
const spolu = () => !!g.save?.flags?.pes;
export function vezmiPsa(on: boolean) { if (g.save) (g.save.flags ??= {}).pes = on ? 1 : 0; const d = PES.d; if (!d) return; d.rob = on ? 'za' : 'nic'; d.sluzi = on; d.mod = on ? 'stoj' : 'sed'; }
/** je pes v zábere? */ const vP = new THREE.Vector3(), vidno = (d: Dobry) => { vP.set(d.x, d.y + 0.3, d.z).project(g.cam); return vP.z < 1 && Math.abs(vP.x) < 1.15 && Math.abs(vP.y) < 1.2; };
PES.kde = () => (!hotovo('anipes') ? null : PES.d ? [PES.d.x, PES.d.z] : [SA.pes[0], SA.pes[1]]);
let pT = 0;
function pesVMeste(dt: number) {
  if (g.mis.cur) { if (!PES.misia && PES.d) PES.d.off(); return; } if ((pT -= dt) > 0) return; pT = 0.5; const d = PES.d, so = spolu(); if (!hotovo('anipes')) { d?.off(); return; }
  if (so) { if (!d && !g.busy && !P().dead && P().ground && !P().swim) { const p = P(), y = p.h.yaw, n = (PES.d = new Dobry(p.pos.x - Math.sin(y) * 1.5 + Math.cos(y), p.pos.z - Math.cos(y) * 1.5 - Math.sin(y), y)); n.obojok(true); n.rob = 'za'; n.sluzi = true; if (!n.sem()) n.off(); } return; }
  const [x, z, yaw] = SA.pes, k = near(x, z); if (!d && k < 130) { const n = (PES.d = new Dobry(x, z, yaw)); n.obojok(true); n.mod = 'sed'; } else if (d && k > 170 && d.d(P().pos.x, P().pos.z) > 60) d.off(); else if (d && !d.robi && d.rob === 'nic') { /* sám sa vráti k zastávke a tam si ľahne */ if (d.d(x, z) > 1.2) { const dal = d.d(P().pos.x, P().pos.z), l = d.d(x, z), volno = l < 60 && !g.phys.cast(d.x, d.y + 0.35, d.z, (x - d.x) / l, 0, (z - d.z) / l, l, ig(0xffff, GR.ST)); /* cez domy a plot nejde: počká, kým sa Dano nepozerá, a domov trafí sám */ if (!volno) { if (dal > 60 || (dal > 9 && !vidno(d))) d.off(); } else if (dal > 7) d.daj([{ p: [x, z], v: 2.6 }, { kam: [x + Math.sin(yaw) * 4, z + Math.cos(yaw) * 4] }, { f: () => { d.mod = 'lez'; } }]); } else if (k < 5 && d.mod !== 'sed') { d.mod = 'sed'; d.rad = 2; } }
}
/** každú snímku */
export function sala(dt: number) {
  pesTik(dt); pesVMeste(dt); tercik(dt); const p = P().pos; if ((T -= dt) < 0) { T = 0.5; if (!g.mis.cur) otvorObchvat(hotovo('skok')); if (p.x > 13000 && p.z > 0) obyvatelia(); else for (const q of Object.values(KUSS)) if (q.off) { q.off(); q.off = null; } }
  if (p.x < 13000 || p.z < 0) return; kompaTik(dt); const c = SA.cajovna; if (KUSS.cajovna.off && near(c[0], c[1]) < 130 && (paT -= dt) < 0) { paT = 0.22; const s = Math.sin(c[2]), k = Math.cos(c[2]), [x, y, z] = HUBICA; g.fx.add(0, c[0] + k * x + s * z, y, c[1] - s * x + k * z, 0.2 - Math.random() * 0.2, 0.7, 0.1, 2.4, 0.12, 0.9, 0xf0ece8, 0.3, -0.25, 0.5); }
  if (!g.mis.cur && !g.freeze && !g.busy && (ampT -= dt) < 0) { const h = g.peds.npcs.get('rampa')?.h, L = hotovo('skok') ? AMPLION2 : AMPLION; if (!h || near(h.x, h.z) > 60) ampT = 1; else { ampT = 32 + Math.random() * 26; if (g.hour > 6 && g.hour < 21) g.peds.say(h, L[Math.floor(Math.random() * L.length)], true); } }
}
/** nápovedy pre Lana a pre telefón */
export const HINT_SAL: Record<string, string> = {
  zapcha: 'V Šali pri moste stojí kolóna a nikto nevie, na čo čaká. Babka Irma tam potrebuje niečo doručiť.', anipes: 'Na autobusovej stanici v Šali miznú desiaty. Vinia z toho psa. Pes sa urazil.', koliky: 'Za Šaľou meria Olívia nový most. Každé ráno jej chýba meter.',
  galaxia: 'Hmla a Dymo pred čajovňou v Šali vraj videli ufo, ktoré sadilo kolíky. Každý iné ufo.',
  regul: 'Na kruhovom objazde vo Veči stojí rotmajster Semafor. Ruky má v rozpažení už od rána.',
  kompa: 'Most je zavretý. Prievozník Lano v Šali vraj má niečo väčšie ako čln.',
  predok: 'Prievozník Lano v Šali vraví, že na štrkovom ostrove niečo našli. Odvezie ťa.',
  trava: 'Olívii pri obchvate zarástli kolíky. Cez noc a o dva metre.',
  povest: 'V prírodnom kine pri kaštieli je večer povestí. Kronikárovi Kedysimu chýba už len povesť.',
  skok: 'Olívia pri obchvate to premerala znova. Mostu stále chýba dvadsaťštyri metrov.',
};
