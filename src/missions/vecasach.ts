/** Šachové pravidlá pre živý šach vo Veči: legálne ťahy, šach, mat a pat. Rošáda a branie mimochodom chýbajú, v úlohách by neboli možné. */
export type Fig = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P';
/** figúrka: druh, farba a kto ju hrá */
export interface Kus { f: Fig; b: boolean; id: string }
/** 64 polí, index = rad * 8 + stĺpec; rad 0 je prvý rad bieleho */
export type Dos = (Kus | null)[];
export interface Tah { z: number; na: number; /** na čo sa mení pešiak */ p?: Fig }
/** osobné pravidlo: vráti false, keď figúrka ťah odmietne */
export type Vola = (d: Dos, t: Tah, k: Kus) => boolean;

export const pole = (s: string) => (s.charCodeAt(1) - 49) * 8 + s.charCodeAt(0) - 97;
export const meno = (i: number) => String.fromCharCode(97 + (i % 8)) + (1 + (i >> 3));
export const stlp = (i: number) => i % 8;
export const rad = (i: number) => i >> 3;

const KON = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], ROV = [[1, 0], [-1, 0], [0, 1], [0, -1]], SIK = [[1, 1], [1, -1], [-1, 1], [-1, -1]], VSE = [...ROV, ...SIK];
const smery = (f: Fig) => (f === 'R' ? ROV : f === 'B' ? SIK : f === 'N' ? KON : VSE);

/** polia, na ktoré figúrka dosiahne, bez ohľadu na šach vlastnému kráľovi; utok = len ohrozené polia */
function dosah(d: Dos, i: number, utok: boolean, von: (na: number) => void) {
  const k = d[i]!, s = i % 8, r = i >> 3;
  if (k.f === 'P') { const y = k.b ? 1 : -1; for (const x of [-1, 1]) { const a = s + x, b = r + y; if (a < 0 || a > 7 || b < 0 || b > 7) continue; const q = d[b * 8 + a]; if (utok || (q && q.b !== k.b)) von(b * 8 + a); } if (!utok && r + y >= 0 && r + y < 8 && !d[(r + y) * 8 + s]) { von((r + y) * 8 + s); if (r === (k.b ? 1 : 6) && !d[(r + 2 * y) * 8 + s]) von((r + 2 * y) * 8 + s); } return; }
  const jeden = k.f === 'K' || k.f === 'N'; for (const [x, y] of smery(k.f)) for (let a = s + x, b = r + y; a >= 0 && a < 8 && b >= 0 && b < 8; a += x, b += y) { const q = d[b * 8 + a]; if (!q || utok || q.b !== k.b) von(b * 8 + a); if (q || jeden) break; }
}
/** je pole ohrozené farbou b? */
export function utok(d: Dos, na: number, b: boolean) { let u = false; for (let i = 0; i < 64 && !u; i++) if (d[i] && d[i]!.b === b) dosah(d, i, true, (q) => { if (q === na) u = true; }); return u; }
export const kral = (d: Dos, b: boolean) => d.findIndex((k) => !!k && k.f === 'K' && k.b === b);
export const vSachu = (d: Dos, b: boolean) => utok(d, kral(d, b), !b);
export function urob(d: Dos, t: Tah): Dos { const n = d.slice(), k = n[t.z]!; n[t.z] = null; n[t.na] = t.p ? { ...k, f: t.p } : k; return n; }
/** legálne ťahy farby b; vola = osobné pravidlá */
export function tahy(d: Dos, b: boolean, vola?: Vola): Tah[] { const L: Tah[] = []; for (let i = 0; i < 64; i++) { const k = d[i]; if (!k || k.b !== b) continue; dosah(d, i, false, (na) => { const P: (Fig | undefined)[] = k.f === 'P' && (na >> 3 === 7 || na >> 3 === 0) ? ['Q', 'R', 'B', 'N'] : [undefined]; for (const p of P) { const t: Tah = p ? { z: i, na, p } : { z: i, na }; if (!vSachu(urob(d, t), b) && (!vola || vola(d, t, k))) L.push(t); } }); } return L; }
export type Stav = 'mat' | 'pat' | 'šach' | '';
/** stav pred ťahom farby b */
export function stav(d: Dos, b: boolean): Stav { const s = vSachu(d, b), t = tahy(d, b).length; return t ? (s ? 'šach' : '') : s ? 'mat' : 'pat'; }
/** ťahy, ktoré dajú mat hneď */
export const mat1 = (d: Dos, b: boolean, vola?: Vola) => tahy(d, b, vola).filter((t) => stav(urob(d, t), !b) === 'mat');
/** prvé ťahy, po ktorých príde mat druhým ťahom na každú odpoveď; odp = keď sa súper nerozhoduje slobodne */
export function mat2(d: Dos, b: boolean, vola?: Vola, odp?: (d: Dos) => Tah | null) { return tahy(d, b, vola).filter((t) => { const a = urob(d, t), O = odp ? [odp(a)].filter((q): q is Tah => !!q) : tahy(a, !b); return O.length > 0 && O.every((o) => mat1(urob(a, o), b, vola).length > 0); }); }
/** najdlhší odpor: odpoveď, po ktorej nie je mat hneď, inak prvá z ponuky */
export function odpor(d: Dos, b: boolean, vola?: Vola): Tah | null { const L = tahy(d, b); if (!L.length) return null; return L.find((t) => !mat1(urob(d, t), !b, vola).length) ?? L[0]; }
/** zaľúbený jazdec: z vlastnej vôle skočí vždy čo najbližšie k dáme, ale nikdy ju nevyhodí; null = nemá kam */
export function zaDamou(d: Dos, b: boolean): Tah | null { const q = d.findIndex((k) => !!k && k.f === 'Q' && k.b !== b); if (q < 0) return null; let n: Tah | null = null, nd = 1e9; for (const t of tahy(d, b)) if (d[t.z]!.f === 'N' && t.na !== q) { const x = (t.na % 8) - (q % 8), y = (t.na >> 3) - (q >> 3), v = (x * x + y * y) * 64 + t.na; if (v < nd) { nd = v; n = t; } } return n; }
/** rozostavenie z textu „biely: Ke1 Pa2, čierny: Kh8“; kto = mená hráčov podľa poľa */
export function rozostav(biele: string, cierne: string, kto: Record<string, string> = {}): Dos { const d: Dos = Array(64).fill(null); [biele, cierne].forEach((q, j) => q.split(' ').filter(Boolean).forEach((w) => { const p = w.slice(1); d[pole(p)] = { f: w[0] as Fig, b: !j, id: kto[p] ?? (j ? 'c' : 'b') + p }; })); return d; }
