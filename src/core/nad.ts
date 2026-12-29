/**
 * Nadjazdy: cesta vo výške nad inou cestou alebo traťou. Osi, výšky, násypy a piliere pripraví krok N mapy (tools/pipeline/galanta/gN.py).
 * Na násype má zem jedinú výšku. Pod mostom sú dve úrovne: kto sa pýta bez vlastnej výšky y, dostane spodnú, kto je hore, dostane mostovku.
 */
export interface Nad {
  id: string; n: number; s: Float32Array; x: Float32Array; z: Float32Array; tx: Float32Array; tz: Float32Array; h: Float32Array;
  /** polovica vozovky, koruna vľavo a vpravo, šírka svahu, začiatok chodníka (0 = nie je) */
  r: Float32Array; wl: Float32Array; wr: Float32Array; tl: Float32Array; tr: Float32Array; cl: Float32Array; cr: Float32Array;
  /** 1 a 2: bez zábradlia vľavo a vpravo, 4 a 8: bez krajnej čiary vľavo a vpravo */
  fl: number[]; /** prvá a posledná stanica mosta */ b0: number; b1: number; /** dĺžka svahu pod koncom mosta */ kon: [number, number];
  pil: { s: number; o: number[]; k: number }[]; siet: number[]; jeden: boolean; cls: number;
  /** 0 cesta, 1 hrádza s asfaltovou cestičkou, 2 hrádza s poľnou cestou */ typ: number;
  /** čiary na vozovke zo snímky: druh, šírka, dĺžka čiary a medzery, body [po osi, odstup vľavo]; bez nich si ich hra nakreslí sama */ mk?: { w: number; dash: number; gap: number; p: Float32Array }[];
}
export const NAD: Nad[] = [];
/** o koľko pod mostovkou je spodok nosníkov a horná hrana svahu pri opore */
export const NOSNIK = 1.35, LAVICA = 1.75;
const B = 16, cells = new Map<number, number[]>(), key = (x: number, z: number) => (Math.floor(x / B) + 4096) * 8192 + Math.floor(z / B) + 4096;
export function nadLoad(L: any[]) {
  NAD.length = 0; cells.clear();
  for (const q of L) {
    const n = q.st.length, col = (i: number, k: number) => Float32Array.from(q.st, (v: number[]) => v[i] * k), c = 0.01;
    const N: Nad = { id: q.id, n, s: Float32Array.from(q.s, (v: number) => v * c), x: col(0, c), z: col(1, -c), tx: col(2, 1e-4), tz: col(3, -1e-4), h: col(4, c), r: col(5, c), wl: col(6, c), wr: col(7, c), tl: col(8, c), tr: col(9, c), cl: col(10, c), cr: col(11, c), fl: q.st.map((v: number[]) => v[12]), b0: q.b[0], b1: q.b[1], kon: [q.kon[0] * c, q.kon[1] * c], pil: q.pil.map((p: any) => ({ s: p[0] * c, o: p[1].map((v: number) => v * c), k: p[2] || 0 })), siet: q.siet.map((v: number) => v * c), jeden: !!q.smer, cls: q.cls, typ: q.typ || 0, mk: q.mk?.map((m: number[]) => ({ w: m[1] * c, dash: m[2] * c, gap: m[3] * c, p: Float32Array.from(m.slice(4), (v) => v * c) })) };
    nadPridaj(N);
  }
}
/** zapíše nadjazd do zoznamu a do mriežky */
export function nadPridaj(N: Nad) {
  const id = NAD.push(N) - 1; for (let i = 0; i + 1 < N.n; i++) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const j of [i, i + 1]) for (const o of [N.wl[j] + N.tl[j], -N.wr[j] - N.tr[j]]) { const x = N.x[j] + N.tz[j] * o, z = N.z[j] - N.tx[j] * o; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let a = Math.floor(x0 / B); a <= Math.floor(x1 / B); a++) for (let b = Math.floor(z0 / B); b <= Math.floor(z1 / B); b++) { const k = (a + 4096) * 8192 + b + 4096; let l = cells.get(k); if (!l) cells.set(k, (l = [])); l.push(id * 4096 + i); }
  }
}
/** odstráni nadjazd pridaný za behu; musí byť posledný v zozname */
export function nadZrus(N: Nad) { const id = NAD.length - 1; if (id < 0 || NAD[id] !== N) return; NAD.pop(); for (const [k, l] of cells) { const q = l.filter((v) => v >> 12 !== id); if (!q.length) cells.delete(k); else if (q.length !== l.length) cells.set(k, q); } }
const mix = (a: Float32Array, i: number, t: number) => a[i] + (a[i + 1] - a[i]) * t;
export interface NadHit { n: Nad; i: number; t: number; /** odstup od osi, vľavo kladný */ o: number; /** vzdialenosť po osi */ s: number }
/** úsek nadjazdu, do ktorého bod patrí (aj svahy) */
export function nadHits(x: number, z: number, out: NadHit[] = []): NadHit[] {
  out.length = 0; const l = cells.get(key(x, z)); if (!l) return out;
  for (const k of l) {
    const n = NAD[k >> 12], i = k & 4095, a = (x - n.x[i]) * n.tx[i] + (z - n.z[i]) * n.tz[i], b = (x - n.x[i + 1]) * n.tx[i + 1] + (z - n.z[i + 1]) * n.tz[i + 1]; if (a < 0 || b >= 0) continue;
    const t = a / (a - b), o = (x - mix(n.x, i, t)) * mix(n.tz, i, t) - (z - mix(n.z, i, t)) * mix(n.tx, i, t); out.push({ n, i, t, o, s: mix(n.s, i, t) });
  }
  return out;
}
const tmp: NadHit[] = [];
/** profil naprieč: koruna vo výške h, potom svah k zemi; mimo −99 */
const prof = (h: number, a: number, w: number, t: number) => (a <= w ? h : a < w + t ? h * (1 - (a - w) / t) : -99);
/** výška nadjazdu v bode; −99, keď tam žiadny nie je. S vlastnou výškou y vyberie na moste tú úroveň, na ktorej pýtajúci stojí. */
export function nadY(x: number, z: number, y?: number) {
  let best = -99, kor: Nad | null = null; if (!cells.has(key(x, z))) return best;
  for (const q of nadHits(x, z, tmp)) {
    const { n, i, t, o, s } = q, L = o > 0, a = Math.abs(o), w = mix(L ? n.wl : n.wr, i, t), h = mix(n.h, i, t);
    if (kor && kor !== n) continue; if (a <= w && (i < n.b0 || i >= n.b1 || (y !== undefined && y > h - NOSNIK))) { kor = n; best = h; continue; } /* kde sa vetva pripája, platí výška hlavnej cesty */
    if (i < n.b0 || i >= n.b1) { best = Math.max(best, prof(h, a, w, mix(L ? n.tl : n.tr, i, t))); continue; }
    if (y !== undefined && a <= w && y > h - NOSNIK) { best = Math.max(best, h); continue; }
    for (const e of [0, 1]) { const j = e ? n.b1 : n.b0, d = e ? n.s[j] - s : s - n.s[j]; if (d >= n.kon[e]) continue; const hb = (n.h[j] - LAVICA) * (1 - d / n.kon[e]); best = Math.max(best, prof(hb, a, w, ((L ? n.tl : n.tr)[j] * hb) / n.h[j])); }
  }
  return best;
}
/** výška hlavného nadjazdu v mieste, kde sa naň pripája vetva n; inak undefined */
export function nadHlavny(n: Nad, x: number, z: number) { for (const q of nadHits(x, z, tmp)) { if (q.n === n) return undefined; if (Math.abs(q.o) <= mix(q.o > 0 ? q.n.wl : q.n.wr, q.i, q.t)) return mix(q.n.h, q.i, q.t); } return undefined; }
/** leží bod na vozovke iného nadjazdu než n? */
export const nadCudzi = (n: Nad, x: number, z: number) => nadHits(x, z, tmp).some((q) => q.n !== n && Math.abs(q.o) <= mix(q.n.r, q.i, q.t) + 0.05);
/** povrch nadjazdu ako v mape povrchov (1, 2 vozovka, 5 chodník, 3 betón, 6 krajnica, 0 tráva); −1 mimo */
export function nadSurf(x: number, z: number, y?: number) {
  if (!cells.has(key(x, z))) return -1; let r = -1;
  for (const { n, i, t, o, s } of nadHits(x, z, tmp)) {
    const L = o > 0, a = Math.abs(o), w = mix(L ? n.wl : n.wr, i, t), c = mix(L ? n.cl : n.cr, i, t), most = i >= n.b0 && i < n.b1;
    if (most && !(y !== undefined && y > mix(n.h, i, t) - NOSNIK)) { for (const e of [0, 1]) if ((e ? n.s[n.b1] - s : s - n.s[n.b0]) < n.kon[e] && a < w) r = 3; continue; }
    if (a > w && mix(n.h, i, t) < 0.02) continue; if (n.typ) { /* hrádza: cestička na korune, inak tráva */ if (a <= mix(n.r, i, t)) return n.typ === 1 ? 2 : 6; if (r < 0 && a < w + mix(L ? n.tl : n.tr, i, t)) r = 0; continue; } if (a <= mix(n.r, i, t)) return n.cls ? 2 : 1; if (a <= w) r = Math.max(r, c && a > c && a < c + 1.8 ? 5 : most ? 3 : 6); else if (!most && r < 0 && a < w + mix(L ? n.tl : n.tr, i, t)) r = 0;
  }
  return r;
}
/** výška cesty po osi nadjazdu */
export function nadAt(n: Nad, s: number) { const S = n.s; if (s <= S[0]) return n.h[0]; if (s >= S[n.n - 1]) return n.h[n.n - 1]; let lo = 0, hi = n.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } return mix(n.h, lo, (s - S[lo]) / (S[hi] - S[lo] || 1)); }
/** je bod priamo pod mostovkou? */
export const podMostom = (x: number, z: number) => cells.has(key(x, z)) && nadHits(x, z, tmp).some((q) => q.i >= q.n.b0 && q.i < q.n.b1 && Math.abs(q.o) <= mix(q.o > 0 ? q.n.wl : q.n.wr, q.i, q.t));
