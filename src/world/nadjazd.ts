import { L } from '../core/assets';
import { GeoBuf } from '../core/geobuf';
import { LAVICA, NAD, NOSNIK, type Nad, nadCudzi, nadHits, nadHlavny } from '../core/nad';
import { mapa, SALA } from '../core/area';
import { town } from '../core/data';
import { DEC } from './decals';
import { SURF } from './ground';
import { FE, SG } from './facade';
import { SOLIDS, poiLights, rails, type K } from './landmarks';

/** Nadjazdy, rampy a hrádze: násypy, vozovka vo výške, mostovka s nosníkmi, piliere, zábradlie a zvodidlá. Vzhľad podľa pohľadu z ulice, rozmery počíta krok N mapy. */
type V3 = [number, number, number];
/** bod na stanici i: o = odstup od osi (vľavo kladný), dy = nad vozovkou */
const P = (n: Nad, i: number, o: number, dy: number, ox = 0, oz = 0): V3 => { const x = n.x[i] + n.tz[i] * o, z = n.z[i] - n.tx[i] * o; return [x - ox, (nadHlavny(n, x, z) ?? n.h[i]) + dy, z - oz]; };
/** bod kdekoľvek po osi */
function bod(n: Nad, s: number) { let i = 0; while (i < n.n - 2 && n.s[i + 1] < s) i++; const t = (s - n.s[i]) / (n.s[i + 1] - n.s[i] || 1), m = (a: Float32Array) => a[i] + (a[i + 1] - a[i]) * t, l = Math.hypot(m(n.tx), m(n.tz)) || 1; return { i, t, x: m(n.x), z: m(n.z), h: m(n.h), tx: m(n.tx) / l, tz: m(n.tz) / l, wl: m(n.wl), wr: m(n.wr) }; }
const naMoste = (n: Nad, i: number) => i >= n.b0 && i < n.b1;
/** koľko bráni v ceste iný nadjazd: zábradlie končí tam, kde sa mosty spájajú */
const volna = (n: Nad, i: number, sd: number) => !(n.fl[i] & (sd > 0 ? 1 : 2)) && !(n.fl[i + 1] & (sd > 0 ? 1 : 2));
/** chodník z hrádze na most v Šali: bez čiar a zvodidiel, na vozovke mosta sa nekreslí */
const zHradze = (n: Nad) => n.cls === 3 && n.r[0] < 2 && n.x[0] > SALA;
/** štvoruholník a-b-c-d, ktorého líce mieri na stranu vektora v */
function face(b: GeoBuf, a: number[], c: number[], d: number[], e: number[], v: number[], uv = [0, 0, 1, 1]) {
  const ux = d[0] - a[0], uy = d[1] - a[1], uz = d[2] - a[2], wx = e[0] - c[0], wy = e[1] - c[1], wz = e[2] - c[2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z); if (l < 1e-5) return;
  if (x * v[0] + y * v[1] + z * v[2] >= 0) b.quad(a, c, d, e, uv[0], uv[1], uv[2], uv[3], [x / l, y / l, z / l]); else b.quad(c, a, e, d, uv[2], uv[1], uv[0], uv[3], [-x / l, -y / l, -z / l]);
}
type Buf = (kind: string, x: number, z: number) => { b: GeoBuf; ox: number; oz: number };
/** násypy, vozovka, chodníky a čiary jednej z máp; volá sa pri stavbe terénu */
export function nadGround(buf: Buf, m: number) {
  for (const n of NAD) {
    if (mapa(n.x[n.n >> 1], n.z[n.n >> 1]) !== m) continue; const R = n.typ === 2 ? SURF[5] : SURF[n.cls ? 1 : 0], asf = n.typ || n.cls ? R.c : 0x615f60, cesticka = zHradze(n);
    /** pás medzi odstupmi a (vľavo) a b (vpravo) na úseku i, textúra podľa polohy na mape */
    const pas = (o: { b: GeoBuf; ox: number; oz: number }, i: number, a0: number, b0: number, a1: number, b1: number, y: number) => { const A = P(n, i, a0, y, o.ox, o.oz), C = P(n, i, b0, y, o.ox, o.oz), D = P(n, i + 1, b1, y, o.ox, o.oz), E = P(n, i + 1, a1, y, o.ox, o.oz), l = Math.max(0.1, n.s[i + 1] - n.s[i]), g = (n.h[i + 1] - n.h[i]) / l, k = Math.hypot(1, g), N = [(-n.tx[i] * g) / k, 1 / k, (-n.tz[i] * g) / k], v = [A, C, D, E].map((q) => o.b.v(q[0], q[1], q[2], N[0], N[1], N[2], q[0], q[2])); o.b.t(v[0], v[1], v[2]); o.b.t(v[0], v[2], v[3]); };
    for (let i = 0; i + 1 < n.n; i++) {
      const X = n.x[i], Z = n.z[i], j = i + 1, most = naMoste(n, i), r = buf('r', X, Z);
      r.b.mat(R.l, asf, R.r, R.k); if (!cesticka || !nadCudzi(n, X, Z)) pas(r, i, n.r[i], -n.r[i], n.r[j], -n.r[j], R.y);
      if (most) { const e = 0.42; r.b.mat(R.l, 0x73716e, 122, R.k); pas(r, i, n.wl[i] - e, n.r[i], n.wl[j] - e, n.r[j], R.y - 0.002); pas(r, i, -n.r[i], -n.wr[i] + e, -n.r[j], -n.wr[j] + e, R.y - 0.002); }
      else {
        const g = buf('G', X, Z), T = [[n.wl[i], n.tl[i], n.wl[j], n.tl[j], 1], [n.wr[i], n.tr[i], n.wr[j], n.tr[j], -1]]; g.b.mat(0, 0xffffff); pas(g, i, n.wl[i], -n.wr[i], n.wl[j], -n.wr[j], 0);
        for (const [w0, t0, w1, t1, sd] of T) { const lo = (k: number, o: number): V3 => { const q = P(n, k, o * sd, 0, g.ox, g.oz); q[1] = -0.04; return q; }, A = P(n, i, w0 * sd, 0, g.ox, g.oz), C = P(n, j, w1 * sd, 0, g.ox, g.oz); face(g.b, A, C, lo(j, w1 + t1), lo(i, w0 + t0), [n.tz[i] * sd, 1.2, -n.tx[i] * sd]); }
        // štrková krajnica
        const d = buf('d', X, Z), [u, v, w, h] = DEC.white; d.b.mat(0, 0x938a78, 128, 2); for (const sd of [1, -1]) if (!n.typ && !(sd > 0 ? n.cl : n.cr)[i]) { const M = Math.min(1, (sd > 0 ? n.wl : n.wr)[i] - n.r[i]); if (M < 0.3 || [0, 0.5, 1].some((q) => { const o = (n.r[i] + 0.3) * sd, x0 = n.x[i] + n.tz[i] * o, z0 = n.z[i] - n.tx[i] * o, x1 = n.x[j] + n.tz[j] * o, z1 = n.z[j] - n.tx[j] * o; return nadCudzi(n, x0 + (x1 - x0) * q, z0 + (z1 - z0) * q); })) continue; const row = (k: number) => [[-0.35, 0, 0.026], [0, 225, 0.026], [M, 0, 0.012]].map(([o, a, y]) => { const q = P(n, k, (n.r[k] + o) * sd, y, d.ox, d.oz); d.b.ao = a; return d.b.v(q[0], q[1], q[2], 0, 1, 0, u + w / 2, v + h / 2); }), a = row(i), c = row(j); for (const q of [0, 1]) if (sd > 0) { d.b.t(a[q], c[q], c[q + 1]); d.b.t(a[q], c[q + 1], a[q + 1]); } else { d.b.t(a[q], c[q + 1], c[q]); d.b.t(a[q], a[q + 1], c[q + 1]); } } d.b.ao = 255;
      }
      for (const [c, sd] of [[n.cl, 1], [n.cr, -1]] as [Float32Array, number][]) if (c[i] && c[j]) { // chodník s obrubníkom
        const q = SURF[4], o = buf('r', X, Z), e0 = most ? (sd > 0 ? n.wl : n.wr)[i] - 0.42 : c[i] + 1.8, e1 = most ? (sd > 0 ? n.wl : n.wr)[j] - 0.42 : c[j] + 1.8; o.b.mat(q.l, q.c, q.r, q.k); if (sd > 0) pas(o, i, e0, c[i], e1, c[j], 0.1); else pas(o, i, -c[i], -e0, -c[j], -e1, 0.1);
        const U = buf('U', X, Z); U.b.mat(L.concrete, 0x9c9992, 128); const D = [-n.tz[i] * sd, 0, n.tx[i] * sd]; face(U.b, P(n, i, c[i] * sd, 0, U.ox, U.oz), P(n, j, c[j] * sd, 0, U.ox, U.oz), P(n, j, c[j] * sd, 0.12, U.ox, U.oz), P(n, i, c[i] * sd, 0.12, U.ox, U.oz), D); face(U.b, P(n, i, c[i] * sd, 0.12, U.ox, U.oz), P(n, j, c[j] * sd, 0.12, U.ox, U.oz), P(n, j, (c[j] + 0.14) * sd, 0.12, U.ox, U.oz), P(n, i, (c[i] + 0.14) * sd, 0.12, U.ox, U.oz), [0, 1, 0]); if (!most) face(U.b, P(n, i, e0 * sd, 0.1, U.ox, U.oz), P(n, j, e1 * sd, 0.1, U.ox, U.oz), P(n, j, e1 * sd, -0.02, U.ox, U.oz), P(n, i, e0 * sd, -0.02, U.ox, U.oz), [-D[0], 0, -D[2]]);
      }
    }
    if (n.typ || cesticka) continue; // čiary a vyjazdené pásy
    const strip = (kind: string, s0: number, s1: number, off: (i: number, t: number) => number, w: number, y: number, uv: number[]) => { let i = 0; for (let s = s0; s < s1 - 0.01; ) { while (i < n.n - 2 && n.s[i + 1] <= s + 1e-4) i++; const e = Math.min(s1, n.s[i + 1]), f = (q: number) => (q - n.s[i]) / (n.s[i + 1] - n.s[i] || 1), a = f(s), c = f(e), o = buf(kind, n.x[i], n.z[i]), M = (t: number, k: number): V3 => { const A = P(n, i, off(i, t) + k, y, o.ox, o.oz), C = P(n, i + 1, off(i, t) + k, y, o.ox, o.oz); return [A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t, A[2] + (C[2] - A[2]) * t]; }; o.b.quad(M(a, -w / 2), M(c, -w / 2), M(c, w / 2), M(a, w / 2), uv[0] + 0.004, uv[1] + 0.004, uv[0] + uv[2] - 0.004, uv[1] + uv[3] - 0.004, [0, 1, 0]); s = e; } };
    const rr = (i: number, t: number) => n.r[i] + (n.r[Math.min(n.n - 1, i + 1)] - n.r[i]) * t, S0 = n.s[0], S1 = n.s[n.n - 1];
    buf('m', n.x[0], n.z[0]); const biela = () => { for (let i = 0; i < n.n; i += 1) buf('m', n.x[i], n.z[i]).b.mat(0, 0xe6e4de, 128, 1); }; biela();
    if (n.mk) for (const M of n.mk) { /* čiary odčítané zo snímky */ const p = M.p, L1: number[] = [0]; for (let k = 2; k + 1 < p.length; k += 2) L1.push(L1[L1.length - 1] + Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1])); const len = L1[L1.length - 1], bodM = (s: number) => { let k = 0; while (k < L1.length - 2 && L1[k + 1] < s) k++; const t = (s - L1[k]) / (L1[k + 1] - L1[k] || 1); return [p[k * 2] + (p[k * 2 + 2] - p[k * 2]) * t, p[k * 2 + 1] + (p[k * 2 + 3] - p[k * 2 + 1]) * t]; }, V = (q: number[], w: number, o: { ox: number; oz: number }): V3 => { const b = bod(n, q[0]), O = q[1] + w, x = b.x + b.tz * O, z = b.z - b.tx * O; return [x - o.ox, (nadHlavny(n, x, z) ?? b.h) + 0.031, z - o.oz]; }; const usek = (a: number, b: number) => { const S = [a, ...L1.filter((s) => s > a + 0.02 && s < b - 0.02), b]; for (let k = 0; k + 1 < S.length; k++) { const A = bodM(S[k]), C = bodM(S[k + 1]), ds = C[0] - A[0], dn = C[1] - A[1], l = Math.hypot(ds, dn) || 1, h = M.w / 2, ns = (-dn / l) * h, nn = (ds / l) * h, b0 = bod(n, A[0]), o = buf('m', b0.x, b0.z); face(o.b, V([A[0] + ns, A[1] + nn], 0, o), V([C[0] + ns, C[1] + nn], 0, o), V([C[0] - ns, C[1] - nn], 0, o), V([A[0] - ns, A[1] - nn], 0, o), [0, 1, 0], [DEC.white[0] + 0.004, DEC.white[1] + 0.004, DEC.white[0] + DEC.white[2] - 0.004, DEC.white[1] + DEC.white[3] - 0.004]); } }; if (!M.dash) usek(0, len); else for (let s = 0; s < len; s += M.dash + M.gap) usek(s, Math.min(len, s + M.dash)); }
    else if (!n.jeden) for (let s = S0 + 1; s < S1 - 3; s += 9) strip('m', s, s + 3, () => 0, 0.13, 0.031, DEC.white);
    if (!n.mk) for (const sd of [1, -1]) for (let i = 0; i + 1 < n.n; i++) if (!((n.fl[i] | n.fl[i + 1]) & (sd > 0 ? 4 : 8))) strip('m', n.s[i], n.s[i + 1], (k, t) => (rr(k, t) - 0.28) * sd, 0.2, 0.031, DEC.white);
    for (let i = 0; i < n.n; i++) { const o = buf('d', n.x[i], n.z[i]); o.b.mat(0, 0xffffff, 128, 0); o.b.a = 34; }
    for (const k of n.jeden && n.r[0] > 4.6 ? [-0.38, -0.03, 0.365, 0.71] : n.jeden ? [-0.4, 0.4] : [-0.74, -0.28, 0.28, 0.74]) for (let s = S0 + 1; s < S1 - 2; s += 24) strip('d', s, Math.min(s + 24, S1 - 1), (i, t) => rr(i, t) * k, 0.75, 0.025, DEC.skid);
    for (let i = 0; i < n.n; i++) buf('d', n.x[i], n.z[i]).b.a = 255;
  }
}
const BET = 0xb4afa4, OCEL = 0x9ba0a2, ZV = [[0.42, 0], [0.47, 0.055], [0.53, 0.055], [0.57, 0], [0.62, 0.055], [0.68, 0.055], [0.73, 0]];
/** základy pilierov, ktoré stoja v rieke: úsečka [ax, az, bx, bz] a polomer, narážajú do nich lode */
export const VPILIER: [number, number, number, number, number][] = [];
/** mostovka, nosníky, piliere, opory, zábradlie, zvodidlá a pevné telesá; jeden nadjazd = jedna dominanta */
export function nadStavby(at: (x: number, y: number, f: (k: K) => void) => void) { for (const n of NAD) { const m = n.b1 > n.b0 ? (n.b0 + n.b1) >> 1 : n.n >> 1; if (n.typ) { pevne(n); continue; } at(n.x[m], -n.z[m], (k) => stavba(k, n)); pevne(n); } }
function stavba(k: K, n: Nad) {
  const u = k.u, Q = (i: number, o: number, dy: number) => P(n, i, o, dy, k.ox, k.oz), G = 1.5;
  /** hranol pozdĺž úseku: lomený prierez [odstup, výška], líca von */
  const tah = (i: number, R: number[][], L0: number, c: number, ro = 128, ao = 255) => { u.mat(L0, c, ro); u.ao = ao; const m = R.reduce((a, q) => [a[0] + q[0] / R.length, a[1] + q[1] / R.length], [0, 0]), l = n.s[i + 1] - n.s[i]; R.forEach((a, q) => { const b = R[(q + 1) % R.length], ex = b[0] - a[0], ey = b[1] - a[1]; let no = ey, ny = -ex; if (no * ((a[0] + b[0]) / 2 - m[0]) + ny * ((a[1] + b[1]) / 2 - m[1]) < 0) { no = -no; ny = -ny; } face(u, Q(i, a[0], a[1]), Q(i + 1, a[0], a[1]), Q(i + 1, b[0], b[1]), Q(i, b[0], b[1]), [n.tz[i] * no, ny, -n.tx[i] * no], [n.s[i] - n.s[0], 0, n.s[i] - n.s[0] + l, Math.hypot(ex, ey)]); }); u.ao = 255; };
  for (let i = n.b0; i < n.b1; i++) {
    const wl = Math.min(n.wl[i], n.wl[i + 1]), wr = Math.min(n.wr[i], n.wr[i + 1]);
    for (const [w, sd] of [[wl, 1], [wr, -1]]) if (volna(n, i, sd)) tah(i, [[(w - 0.42) * sd, -0.32], [(w - 0.42) * sd, 0.16], [(w + 0.02) * sd, 0.13], [(w + 0.02) * sd, -0.5], [(w - 0.16) * sd, -0.5], [(w - 0.16) * sd, -0.32]], L.concrete, BET, 150);
    u.mat(L.concrete, 0x8f8b83, 140); u.ao = 120; face(u, Q(i, wl - 0.16, -0.32), Q(i + 1, wl - 0.16, -0.32), Q(i + 1, -wr + 0.16, -0.32), Q(i, -wr + 0.16, -0.32), [0, -1, 0], [n.s[i], 0, n.s[i + 1], wl + wr]); u.ao = 255;
    const N = Math.max(2, Math.round((wl + wr - 1.4) / G)); for (let q = 0; q <= N; q++) { const o = -wr + 0.7 + ((wl + wr - 1.4) * q) / N, kraj = q === 0 || q === N; for (const R of [[[o - 0.09, -0.32], [o + 0.09, -0.32], [o + 0.09, -NOSNIK + 0.2], [o - 0.09, -NOSNIK + 0.2]], [[o - 0.28, -NOSNIK], [o + 0.28, -NOSNIK], [o + 0.28, -NOSNIK + 0.16], [o + 0.09, -NOSNIK + 0.24], [o - 0.09, -NOSNIK + 0.24], [o - 0.28, -NOSNIK + 0.16]]]) tah(i, R, L.concrete, 0xa39e94, 140, kraj ? 215 : 150); }
  }
  // opory: čelná stena, krídla a dláždený svah pod mostom
  if (n.b1 > n.b0) for (const e of [0, 1]) {
    if (n.kon[e] < 0) { koniec(k, n, e); continue; } const b = e ? n.b1 : n.b0, f = e ? -1 : 1, hb = n.h[b] - LAVICA, D = n.kon[e], T = [n.tz[b], -n.tx[b]], F = [n.tx[b] * f, n.tz[b] * f], M = (o: number, y: number, d = 0): V3 => [n.x[b] + T[0] * o + F[0] * d - k.ox, y, n.z[b] + T[1] * o + F[1] * d - k.oz], h = n.h[b], wl = n.wl[b], wr = n.wr[b], tl = n.tl[e ? b : b - 1] || n.tl[b], tr = n.tr[e ? b : b - 1] || n.tr[b], v = [F[0], 0, F[1]];
    u.mat(L.concrete, 0xaaa59a, 150); u.ao = 190; face(u, M(wl, hb - 0.1, 0.05), M(-wr, hb - 0.1, 0.05), M(-wr, h - 0.3, 0.05), M(wl, h - 0.3, 0.05), v, [0, 0, wl + wr, LAVICA]); u.ao = 255;
    for (const [w, t, sd, vo] of [[wl, tl, 1, volna(n, e ? b : b - 1, 1)], [wr, tr, -1, volna(n, e ? b : b - 1, -1)]] as [number, number, number, boolean][]) { if (!vo) continue; const t2 = (t * hb) / h; u.mat(L.concrete, 0xb0aba0, 150); face(u, M((w - 0.02) * sd, hb - 0.1, 0.06), M((w + t2) * sd, -0.1, 0.06), M((w + t + 0.1) * sd, -0.1, 0.06), M((w - 0.02) * sd, h + 0.13, 0.06), v, [0, 0, t, h]); face(u, M((w - 0.02) * sd, h + 0.13, 0.06), M((w + t + 0.1) * sd, -0.1, 0.06), M((w + t + 0.1) * sd, -0.1, -0.24), M((w - 0.02) * sd, h + 0.13, -0.24), [T[0] * sd, 1, T[1] * sd], [0, 0, t, 0.3]); u.mat(L.dirt, 0x7f7a5c, 200); face(u, M(w * sd, hb), M(w * sd, -0.04, D), M((w + t2) * sd, -0.04), M((w + t2) * sd, -0.04), [T[0] * sd, 1, T[1] * sd], [0, 0, D, t2]); }
    u.mat(L.pavers, 0xa8a398, 150); u.ao = 200; face(u, M(wl, hb), M(-wr, hb), M(-wr, -0.02, D), M(wl, -0.02, D), [F[0], 1, F[1]], [0, 0, wl + wr, Math.hypot(D, hb)]); u.ao = 255;
  }
  for (const p of n.pil) { // hlavica cez celú šírku a okrúhle stĺpy
    const q = bod(n, p.s), y = q.h - NOSNIK, ux0 = q.tz + q.tx * p.k, uz0 = -q.tx + q.tz * p.k, l = Math.hypot(ux0, uz0), ux = ux0 / l, uz = uz0 / l, w0 = -(q.wr - 0.55) * l, w1 = (q.wl - 0.55) * l, H = 1.05, D = 0.68, C = (o: number, yy: number, d: number): V3 => [q.x + ux * o + -uz * d - k.ox, yy, q.z + uz * o + ux * d - k.oz];
    u.mat(L.concrete, 0xaca79c, 150); const R = [[w0, y], [w1, y], [w1, y - 0.55], [w1 - 1.1, y - H], [w0 + 1.1, y - H], [w0, y - 0.55]]; for (const s of [1, -1]) { const v = [-uz * s, 0, ux * s]; face(u, C(w0, y - 0.55, D * s), C(w1, y - 0.55, D * s), C(w1, y, D * s), C(w0, y, D * s), v, [0, 0, w1 - w0, 0.55]); face(u, C(w0 + 1.1, y - H, D * s), C(w1 - 1.1, y - H, D * s), C(w1, y - 0.55, D * s), C(w0, y - 0.55, D * s), v, [0, 0, w1 - w0, 0.5]); }
    R.forEach((a, i) => { const b = R[(i + 1) % 6]; u.ao = i ? 200 : 255; face(u, C(a[0], a[1], -D), C(b[0], b[1], -D), C(b[0], b[1], D), C(a[0], a[1], D), [ux * (b[1] - a[1]) * -1, b[0] - a[0], uz * (b[1] - a[1]) * -1].map((v) => (i === 0 ? Math.abs(v) : v)), [0, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), D * 2]); }); u.ao = 255;
    { /* pilier v rieke stojí na dne: kamenný základ so zaoblenými koncami, dosť vysoký, aby bol nad vodou */ const S0 = p.o.map((o: number) => C(o * l, 0, 0)), dno = Math.min(...S0.map((a: V3) => town.ground(a[0] + k.ox, a[2] + k.oz))); if (dno < -0.6 && S0.length) { const A = S0[0], B = S0[S0.length - 1], X0 = A[0] - ux * 0.9, Z0 = A[2] - uz * 0.9, X1 = B[0] + ux * 0.9, Z1 = B[2] + uz * 0.9, dl = Math.hypot(X1 - X0, Z1 - Z0), ex = (X1 - X0) / dl, ez = (Z1 - Z0) / dl; VPILIER.push([X0 + k.ox, Z0 + k.oz, X1 + k.ox, Z1 + k.oz, 1.12]); u.mat(L.concrete, 0x9a958a, 170); u.box((X0 + X1) / 2, dno - 0.3, (Z0 + Z1) / 2, dl, -0.25 - (dno - 0.3), 2.2, ex, ez); for (const [x, z] of [[X0, Z0], [X1, Z1]]) u.tube([x, dno - 0.3, z], [x, -0.25, z], 1.1, 1.1, 16, true); u.mat(L.concrete, 0x5f6350, 190); /* zelený pás pri hladine */ for (const [x, z] of [[X0, Z0], [X1, Z1]]) u.tube([x, -1.2, z], [x, -0.82, z], 1.125, 1.125, 16); u.box((X0 + X1) / 2, -1.2, (Z0 + Z1) / 2, dl, 0.38, 2.25, ex, ez, 63 - 8); } }
    for (const o of p.o) { const a = C(o * l, -0.2, 0); u.mat(L.concrete, 0xb0aba0, 150); u.tube(a, [a[0], y - H + 0.02, a[2]], 0.56, 0.56, 16); u.mat(L.concrete, 0x9d988d, 160); u.tube([a[0], -0.2, a[2]], [a[0], 0.14, a[2]], 0.85, 0.82, 16, true); }
  }
  // zábradlie na rímse, sieť nad traťou, zvodidlo pri vozovke
  const tyc = (i: number, o: number, y: number, a: number, c: number) => { u.mat(L.flat, c, 90); const A = (j: number, x: number, dy: number) => Q(j, x, dy); for (const [p, q, v] of [[[o - a, y + a], [o + a, y + a], [0, 1]], [[o + a, y + a], [o + a, y - a], [1, 0]], [[o - a, y - a], [o - a, y + a], [-1, 0]]] as number[][][]) face(u, A(i, p[0], p[1]), A(i + 1, p[0], p[1]), A(i + 1, q[0], q[1]), A(i, q[0], q[1]), [n.tz[i] * v[0], v[1], -n.tx[i] * v[0]]); };
  for (const sd of [1, -1]) {
    const w = sd > 0 ? n.wl : n.wr, c = sd > 0 ? n.cl : n.cr; let run = 0;
    for (let i = 0; i + 1 < n.n; i++) {
      const most = naMoste(n, i), h = Math.min(n.h[i], n.h[i + 1]), ok = volna(n, i, sd), L1 = n.s[i + 1] - n.s[i], mx = (n.x[i] + n.x[i + 1]) / 2, mz = (n.z[i] + n.z[i + 1]) / 2, ux = (n.x[i + 1] - n.x[i]) / L1, uz = (n.z[i + 1] - n.z[i]) / L1, g = (n.h[i + 1] - n.h[i]) / L1; if (!ok) { run = 0; continue; }
      const O = Math.min(w[i], w[i + 1]) - 0.2, tele = (o: number, y: number, hh: number) => rails.push([mx + n.tz[i] * o * sd, mz - n.tx[i] * o * sd, ux, uz, L1 / 2 + 0.05, hh, 0.07, 1, (n.h[i] + n.h[i + 1]) / 2 + y]);
      const mo = MODRE.get(n.id), modre = mo && (most || mo[0]);
      if (!most && modre) tah(i, [[(w[i] - 0.42) * sd, 0], [(w[i] - 0.42) * sd, 0.16], [(w[i] + 0.02) * sd, 0.13], [(w[i] + 0.02) * sd, -0.45]], L.concrete, BET, 150);
      if (modre) { // modré zvislé tyče v ráme, ako na moste v Šali
        const o = O * sd, m = Math.max(1, Math.round(L1 / 2)), C = FE.bars, f = k.O.f; for (const [y, a] of [[1.2, 0.045], [0.2, 0.025]]) tyc(i, o, y, a, MODRA); for (let q = 0; q < m; q++) { const A = Q(i, o, 0), B = Q(i + 1, o, 0), M = (t: number, y: number) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + y, A[2] + (B[2] - A[2]) * t], p = M(q / m, 0); u.mat(L.flat, MODRA, 90); u.box(p[0], p[1], p[2], 0.07, 1.24, 0.07, ux, uz, 63 - 8); f.mat(0, MODRA, 110); f.quad(M(q / m, 0.16), M((q + 1) / m, 0.16), M((q + 1) / m, 1.2), M(q / m, 1.2), C.u0, C.v0, C.u1, C.v1, [n.tz[i] * sd, 0, -n.tx[i] * sd]); } tele(O, 0, 0.62);
        if (i % 16 === (sd > 0 ? 3 : 11)) { /* lampy na rímse striedavo po oboch stranách, vzdialenosti podľa ortofota */ const p = Q(i, o + 0.12 * sd, 0), X = n.tz[i] * sd, Z = -n.tx[i] * sd; u.mat(L.flat, 0x8f979a, 80); u.tube(p, [p[0], p[1] + 7.4, p[2]], 0.09, 0.055, 8); u.tube([p[0], p[1] + 7.3, p[2]], [p[0] - X * 1.7, p[1] + 7.7, p[2] - Z * 1.7], 0.045, 0.035, 6); u.box(p[0] - X * 2, p[1] + 7.62, p[2] - Z * 2, 0.7, 0.12, 0.26, X, Z); poiLights.push({ x: p[0] + k.ox - X * 2, y: p[1] + 7.5, z: p[2] + k.oz - Z * 2, c: 0xffe2ba, r: 19 }); rails.push([p[0] + k.ox, p[2] + k.oz, 1, 0, 0.1, 2, 0.1, 0, p[1]]); }
      } else if (most || (c[i] && h > 1.1)) { // stĺpiky a vodorovné tyče
        for (const y of [0.42, 0.68, 0.94, 1.2]) tyc(i, O * sd, y + (most ? 0.02 : -0.08), y > 1.1 ? 0.04 : 0.022, OCEL); const m = Math.max(1, Math.round(L1 / 2)); u.mat(L.flat, OCEL, 90); for (let q = 0; q < m; q++) { const t = q / m, a = Q(i, O * sd, 0), b = Q(i + 1, O * sd, 0); u.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - (most ? 0 : 0.2), a[2] + (b[2] - a[2]) * t, 0.06, most ? 1.22 : 1.32, 0.06, ux, uz, 63 - 8); } tele(O, 0, 0.62);
        if (most && n.siet.length && n.s[i + 1] > n.siet[0] && n.s[i] < n.siet[1]) { const f = k.O.f, C = FE.mesh, o = (O + 0.09) * sd, A = Q(i, o, 0.2), D = Q(i + 1, o, 0.2), y1 = 2.15; f.mat(0, 0x6f8478, 110); f.quad(A, D, [D[0], D[1] + y1, D[2]], [A[0], A[1] + y1, A[2]], C.u0, C.v0, C.u0 + (C.u1 - C.u0) * Math.min(1, L1 / 4), C.v1, [n.tz[i] * sd, 0, -n.tx[i] * sd]); u.mat(L.flat, 0x7e878a, 90); for (const q of [A, D]) u.box(q[0], q[1], q[2], 0.06, y1 + 0.03, 0.06, ux, uz, 63 - 8); tyc(i, o, 0.2 + y1, 0.025, 0x7e878a); }
      }
      const zv = mo && i >= mo[1] && i < (sd > 0 ? mo[2] : mo[3]); // zvodidlo medzi vozovkou a chodníkom
      if ((c[i] && !zv) || zHradze(n) || h < (most || zv ? -1 : 0.7) || w[i] < n.r[i] + 1.15 || w[i + 1] < n.r[i + 1] + 1.15) { run = 0; continue; }
      // zvodidlo: pás s prelisom, konce klesajú do zeme
      const dz = zv ? 0.24 : most ? 1.1 : 0.95, o0 = n.r[i] + dz, o1 = n.r[i + 1] + dz, y0 = run++ ? 0 : -0.42; u.mat(L.flat, 0xb4babd, 92); u.a = 235; for (const s of [1, -1]) for (let q = 0; q + 1 < ZV.length; q++) { const [ya, da] = ZV[q], [yb, db] = ZV[q + 1]; face(u, Q(i, (o0 + da * s) * sd, ya + y0), Q(i + 1, (o1 + da * s) * sd, ya), Q(i + 1, (o1 + db * s) * sd, yb), Q(i, (o0 + db * s) * sd, yb + y0), [n.tz[i] * s * sd * (yb - ya) * 9, (da - db) * 9, -n.tx[i] * s * sd * (yb - ya) * 9]); } u.a = 255; u.mat(L.flat, 0x8d9599, 110); { const a = Q(i, ((o0 + o1) / 2) * sd, 0), b = Q(i + 1, ((o0 + o1) / 2) * sd, 0); u.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.05, (a[2] + b[2]) / 2, 0.12, 0.72, 0.07, ux, uz, 63 - 8); } tele((o0 + o1) / 2, 0, 0.42); void g;
    }
  }
}
/** mosty s modrým zvislým zábradlím: či je modré aj na násype, od ktorej stanice a po ktorú vľavo a vpravo stojí zvodidlo pri chodníku */
const MODRE = new Map<string, [number, number, number, number]>([['snp', [0, 22, 99, 99]], ['snp-v2', [1, 0, 99, 99]], ['vah-sala', [0, 0, 97, 122]]]), MODRA = 0x2d64b4;
/** nedostavaný most: odrezaná mostovka s trčiacou výstužou, betónové zvodidlá naprieč, zábrany a tabuľa */
function koniec(k: K, n: Nad, e: number) {
  const u = k.u, b = e ? n.b1 : n.b0, f = e ? 1 : -1, F = [n.tx[b] * f, n.tz[b] * f], T = [n.tz[b], -n.tx[b]], wl = n.wl[b], wr = n.wr[b], h = n.h[b], M = (o: number, y: number, d = 0): V3 => [n.x[b] + T[0] * o + F[0] * d - k.ox, h + y, n.z[b] + T[1] * o + F[1] * d - k.oz], v = [F[0], 0, F[1]], bl = (o: number, d: number, w: number, y: number, hh: number, t: number, c: number, l = L.concrete) => { const p = M(o, y, d); u.mat(l, c, 150); u.box(p[0], p[1], p[2], w, hh, t, T[0], T[1]); };
  u.mat(L.concrete, 0x9d988c, 160); face(u, M(wl, -0.5), M(-wr, -0.5), M(-wr, 0.13), M(wl, 0.13), v, [0, 0, wl + wr, 0.63]); face(u, M(wl - 0.16, -0.62), M(-wr + 0.16, -0.62), M(-wr + 0.16, -0.32), M(wl - 0.16, -0.32), v, [0, 0, wl + wr, 0.3]);
  const N = Math.max(2, Math.round((wl + wr - 1.4) / 1.5)); for (let q = 0; q <= N; q++) { const o = -wr + 0.7 + ((wl + wr - 1.4) * q) / N; u.mat(L.concrete, 0xa39e94, 150); face(u, M(o - 0.28, -NOSNIK, 0.02), M(o + 0.28, -NOSNIK, 0.02), M(o + 0.28, -NOSNIK + 0.22, 0.02), M(o - 0.28, -NOSNIK + 0.22, 0.02), v); face(u, M(o - 0.09, -NOSNIK + 0.2, 0.02), M(o + 0.09, -NOSNIK + 0.2, 0.02), M(o + 0.09, -0.3, 0.02), M(o - 0.09, -0.3, 0.02), v); }
  u.mat(L.flat, 0x7c4a30, 150); for (let o = -wr + 0.35, i = 0; o < wl - 0.2; o += 0.36, i++) for (const y of [-0.08, -0.4]) { const l = 0.7 + ((i * 7) % 5) * 0.13; u.tube(M(o, y, -0.1), M(o + ((i % 3) - 1) * 0.05, y + (y > -0.2 ? 0.08 : -0.05), l), 0.018, 0.018, 4); }
  for (let o = -wr + 1.4, i = 0; o < wl - 0.6; o += 2.08, i++) { bl(o, -4.6, 2, 0, 0.82, 0.24, 0xc4bfb2); bl(o, -4.6, 2, 0, 0.28, 0.58, 0xb9b4a7); }
  for (let o = -wr + 0.9, i = 0; o < wl - 0.5; o += 0.5, i++) bl(o, -1.6, 0.5, 0.78, 0.24, 0.05, i % 2 ? 0xf0f0ea : 0xc8281f, L.flat); for (let o = -wr + 0.7; o < wl; o += (wl + wr - 1.4) / 5) bl(o, -1.6, 0.08, 0, 1.05, 0.08, 0xc9a12c, L.flat);
  { const w = 4.2, hh = (w * 0.75) / 3.6; for (const o of [-1.7, 1.7]) bl(o, -4.9, 0.1, 0, 2.5, 0.1, 0x7d8487, L.flat); bl(0, -4.9, w + 0.12, 1.45, hh + 0.12, 0.07, 0x3a3f41, L.flat); const p = M(0, 1.51, -4.95); k.cell(SG.vobch, p[0] + k.ox, p[1], p[2] + k.oz, -F[0], -F[1], w, hh, 120); } for (const o of [-wr + 0.8, 0, wl - 0.8]) { const p = M(o, 1.02, -4.6); u.mat(L.flat, 0xffa62a, 60, 200); u.box(p[0], p[1] - 0.2, p[2], 0.2, 0.24, 0.12, T[0], T[1]); poiLights.push({ x: p[0] + k.ox, y: p[1], z: p[2] + k.oz, c: 0xffa63a, r: 5 }); }
  for (const [d, hh] of [[-4.6, 0.41], [-1.6, 0.55]]) { const p = M((wl - wr) / 2, 0, d); rails.push([p[0] + k.ox, p[2] + k.oz, T[0], T[1], (wl + wr) / 2 - 0.5, hh, d < -3 ? 0.28 : 0.06, 1, h]); }
}
/** pevný povrch: násypy a mostovka, po blokoch asi 40 m */
function pevne(n: Nad) {
  for (let a = 0; a + 1 < n.n; a += 10) {
    const b = Math.min(n.n - 1, a + 10), t = new GeoBuf(256), V = (i: number, o: number, y: number) => { const q = P(n, i, o, 0); return t.v(q[0], y + (y > 0.1 && Math.abs(o) <= Math.max(n.wl[i], n.wr[i]) ? q[1] - n.h[i] : 0), q[2], 0, 1, 0, 0, 0); }, pl = (i: number, F: (k: number) => [number, number][]) => { const p = F(i).map(([o, y]) => V(i, o, y)), q = F(i + 1).map(([o, y]) => V(i + 1, o, y)); for (let e = 0; e + 1 < p.length; e++) { t.t(p[e], p[e + 1], q[e + 1]); t.t(p[e], q[e + 1], q[e]); } };
    for (let i = a; i < b; i++) { const y = 0.012; if (naMoste(n, i)) pl(i, (k) => { const h = n.h[k]; return [[n.wl[k], h - NOSNIK], [n.wl[k], h + y], [-n.wr[k], h + y], [-n.wr[k], h - NOSNIK], [n.wl[k], h - NOSNIK]]; }); else pl(i, (k) => [[n.wl[k] + n.tl[k], -0.05], [n.wl[k], n.h[k] + y], [-n.wr[k], n.h[k] + y], [-n.wr[k] - n.tr[k], -0.05]]); }
    SOLIDS.push([n.x[(a + b) >> 1], n.z[(a + b) >> 1], t]);
  }
  if (n.b1 > n.b0) for (const e of [0, 1]) { // svah a stena opory
    if (n.kon[e] < 0) continue; const b = e ? n.b1 : n.b0, f = e ? -1 : 1, hb = n.h[b] - LAVICA, D = n.kon[e], t = new GeoBuf(64), M = (o: number, y: number, d = 0) => t.v(n.x[b] + n.tz[b] * o + n.tx[b] * f * d, y, n.z[b] - n.tx[b] * o + n.tz[b] * f * d, 0, 1, 0, 0, 0), wl = n.wl[b], wr = n.wr[b], tl = (n.tl[b] || n.tl[b - 1]), tr = (n.tr[b] || n.tr[b - 1]), h = n.h[b], q = hb / h;
    const A = M(wl, hb), B = M(-wr, hb), C = M(-wr, -0.02, D), E = M(wl, -0.02, D), L0 = M(wl + tl * q, -0.02), R0 = M(-wr - tr * q, -0.02); t.t(A, B, C); t.t(A, C, E); t.t(A, E, L0); t.t(B, R0, C); const T0 = M(wl + tl, -0.05), T1 = M(wl, h), T2 = M(-wr, h), T3 = M(-wr - tr, -0.05), G0 = M(wl + tl, -0.05), G1 = M(-wr - tr, -0.05); t.t(T0, T1, T2); t.t(T0, T2, T3); void G0; void G1; SOLIDS.push([n.x[b], n.z[b], t]);
  }
  for (const p of n.pil) { const q = bod(n, p.s); for (const o of p.o) rails.push([q.x + (q.tz + q.tx * p.k) * o, q.z + (-q.tx + q.tz * p.k) * o, q.tx, q.tz, 0.52, (q.h - NOSNIK) / 2, 0.52, 0]); }
}
/** stojí bod na korune alebo svahu násypu, prípadne na moste? Stĺpiky, zvodidlá a značky pri zemi sa tam nedávajú. */
export const naNadjazde = (x: number, z: number) => nadHits(x, z).length > 0;
