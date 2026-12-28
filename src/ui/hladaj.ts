import { g } from '../game/ctx';
import { town } from '../core/data';
import type { Blip } from './hud';

/** Hľadanie na mape: misie, postavy, obchody (aj podľa tovaru) a ostatné miesta. */
export interface Miesto { n: string; /** druh, dá sa podľa neho hľadať */ d: string; /** obec alebo štvrť */ o?: string; /** tovar a služby */ w: string[]; b: Blip; /** poradie v zozname bez hľadania */ r: number; /** nájde sa len hľadaním, na mape značku nemá */ skryte?: boolean; od?: [number, number] }
export const FARBA_LUDI = '#c4622d';
const holy = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), slova = (s: string) => holy(s).split(/[^a-z0-9]+/).filter(Boolean);
export const kde = (b: Blip): [number, number] | null => (b.ref ? b.ref() : [b.x, b.z]);
/** značky stálych postáv; postavy, ktoré patria len k misii, sem nejdú */
export function ludia(): [string, Blip][] { const L: [string, Blip][] = []; for (const [id, n] of g.peds.npcs) if (n.talk && id !== 'ev') L.push([id, { x: n.h.x, z: n.h.z, c: FARBA_LUDI, l: n.name.replace(/^(Teta|Ujo|Pán|Ing\.|PhDr\.|Kapitán|Kapitánka|Docent|Režisér|Účtovník|Inšpektorka|Strýko|Babka|Riaditeľ|DJ) /, '')[0], name: n.name }]); return L; }
export function miesta(): Miesto[] {
  const L: Miesto[] = []; for (const [k, b] of g.hud.blips) { if (!b.name || !kde(b)) continue; const mi = k.startsWith('mis:') ? g.mis.list.find((m) => 'mis:' + m.id === k) : null, kto = mi?.npc && g.peds.npcs.get(mi.npc)?.name; let w: string[] = []; try { w = b.w?.().map((q) => q.t) || []; } catch { /* obchod bez zoznamu */ } L.push({ n: b.name, d: b.big ? (mi ? 'Misia' : k === 'moje' ? 'Auto' : 'Cieľ') : b.w ? 'Obchod' : 'Miesto', w: kto ? [kto] : w, b, r: b.big ? 0 : b.w ? 2 : 3, od: b.od }); }
  for (const [id, b] of ludia()) { let w: string[] = []; try { w = g.peds.npcs.get(id)!.sluzby?.() || []; } catch { /* bez ponuky */ } L.push({ n: b.name!, d: 'Postava', w, b, r: 1 }); }
  { const q: [number, number] | null | undefined = (g as any).pes?.kde?.(); if (q) L.push({ n: 'Dobrý', d: 'Pes', w: [], b: { x: q[0], z: q[1], c: FARBA_LUDI, l: 'D', name: 'Dobrý' }, r: 1 }); }
  for (const [n, x, z] of g.hud.places) L.push({ n, d: 'Miesto', w: [], b: { x, z, c: '#8b93a0', name: n }, r: 4, skryte: true }); for (const m of L) { const q = kde(m.b)!; m.o = town.place(q[0], q[1]); } return L;
}
/** slovo sedí od začiatku; pri dlhších sa odpustí pád: repa = repu, petarda = petardy */
const sedi = (q: string, w: string) => { if (w.startsWith(q)) return true; const k = q.length >= 4 ? q.replace(/[aeiouy]$/, '') : q; return k !== q && w.startsWith(k) && /^[aeiouy]{0,2}$/.test(w.slice(k.length)); };
/** 0 = nesedí, inak čím viac, tým lepšie; tovar = čo z ponuky sedí */
function skore(m: Miesto, Q: string[]): [number, string[]] {
  const N = slova(m.n), D = slova(m.d), O = slova(m.o || ''), W = m.w.map((t) => [t, slova(t)] as const), vsetky = (S: string[]) => Q.every((q) => S.some((s) => sedi(q, s))); if (vsetky(N) || vsetky(D)) return [3, []]; const T = W.filter(([, s]) => Q.some((q) => s.some((x) => sedi(q, x))) && vsetky([...s, ...N, ...O])).map(([t]) => t); if (T.length) return [2, T]; return vsetky([...N, ...D, ...O, ...W.flatMap(([, s]) => s)]) ? [1, []] : [0, []];
}
/** zoznam do legendy: bez textu všetky značky, s textom len to, čo sedí; vždy od najbližšieho */
export function najdi(L: Miesto[], text: string): { m: Miesto; tovar: string[]; dist: number }[] {
  const Q = slova(text), p = g.player.pos, R = L.map((m) => { const q = kde(m.b) || [m.b.x, m.b.z], [s, tovar] = Q.length ? skore(m, Q) : [m.skryte ? 0 : 1, []]; return { m, tovar, s, dist: Math.hypot(q[0] - p.x, q[1] - p.z) }; }).filter((q) => q.s); return R.sort((a, b) => (Q.length ? (a.s === 1 ? 1 : 0) - (b.s === 1 ? 1 : 0) : a.m.r - b.m.r) || a.dist - b.dist);
}
