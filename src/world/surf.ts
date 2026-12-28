import { CH, ckey, cof, town } from '../core/data';
import { canvas, pixels } from '../core/assets';
import { EAST, SALA, UNDER, mapa } from '../core/area';
import { nadSurf } from '../core/nad';
import { cierna, haldaSurf } from './halda';

/** Rastrová mapa povrchov (0,5 m): 0 zem, 1..9 = druh cesty+1, 30 = budova, 40 = voda. Slúži fyzike, chodcom aj tráve. */
const N = 400, maps = new Map<number, Uint8Array>(); let ctx: CanvasRenderingContext2D;
/** nakreslí plochy bloku; s bodom [x, z] vynechá tie, ktoré sa ho nemôžu dotknúť */
function kresli(g: CanvasRenderingContext2D, cx: number, cz: number, bod?: [number, number]) {
  const mimo = (r: ArrayLike<number>) => { if (!bod) return false; const [x, z] = bod; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < r.length; i += 2) { const X = r[i], Z = r[i + 1]; if (X < a) a = X; if (X > b) b = X; if (Z < c) c = Z; if (Z > d) d = Z; } return x < a - 1.5 || x > b + 1.5 || z < c - 1.5 || z > d + 1.5; };
  const path = (r: ArrayLike<number>) => { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); }; const c = town.chunks.get(ckey(cx, cz));
  g.fillStyle = 'rgb(25,0,0)'; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of town.chunks.get(ckey(cx + i, cz + j))?.gates || []) { const far = q.e0 > 1, d = far ? q.depth + 0.35 : Math.min(9, q.depth + 0.35); if (d < 0.7 || q.ms || (town.b[q.b] as any)?.nf) continue; const e = far ? q.e0 - 0.1 : -0.3; const v = [q.x0 + q.nx * e, q.z0 + q.nz * e, q.x1 + q.nx * e, q.z1 + q.nz * e, q.x1 + q.nx * d, q.z1 + q.nz * d, q.x0 + q.nx * d, q.z0 + q.nz * d]; if (mimo(v)) continue; g.beginPath(); path(v); g.fill(); } // vjazdy k bránam
  if (c) { for (const s of c.surf) { if (mimo(s.ring)) continue; g.fillStyle = `rgb(${(s.m + 1) * 5},0,0)`; g.beginPath(); path(s.ring); for (const h of s.holes) path(h); g.fill('evenodd'); } g.fillStyle = 'rgb(200,0,0)'; for (const w of c.wat) { if (mimo(w.ring)) continue; g.beginPath(); path(w.ring); for (const h of w.holes) path(h); g.fill('evenodd'); } g.fillStyle = 'rgb(150,0,0)'; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of town.chunks.get(ckey(cx + i, cz + j))?.b || []) if (b.x + b.r > cx * CH && b.x - b.r < (cx + 1) * CH && b.z + b.r > cz * CH && b.z - b.r < (cz + 1) * CH && !mimo(b.ring)) { g.beginPath(); path(b.ring); g.fill(); } }
}
export function surfMap(cx: number, cz: number) {
  const k = ckey(cx, cz); let m = maps.get(k); if (m) return m; ctx ??= canvas(N, N).getContext('2d', { willReadFrequently: true })!; const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.setTransform(2, 0, 0, 2, -cx * CH * 2, -cz * CH * 2); kresli(g, cx, cz);
  const d = g.getImageData(0, 0, N, N).data; m = new Uint8Array(N * N); for (let i = 0; i < m.length; i++) m[i] = Math.round(d[i * 4] / 5); maps.set(k, m); if (maps.size > 60) maps.delete(maps.keys().next().value!); return m;
}
let bctx: CanvasRenderingContext2D;
/** to isté čo surfAt, ale nakreslí iba okienko 3 × 3 body. Na jednorazové otázky po celej mape pri načítaní, kde by sa celá mapa bloku vyrábala zbytočne. Pri hrane plochy rozhodne celá mapa, aby vyšlo presne to isté. */
export function surfBod(x: number, z: number) {
  const ns = nadSurf(x, z); if (ns >= 0) return ns; const hs = haldaSurf(x, z); if (hs >= 0) return hs; const cx = cof(x), cz = cof(z), u = Math.min(N - 1, Math.floor((x - cx * CH) * 2)), v = Math.min(N - 1, Math.floor((z - cz * CH) * 2)), m = maps.get(ckey(cx, cz)); if (m) return m[v * N + u];
  bctx ??= canvas(3, 3).getContext('2d', { willReadFrequently: true })!; const g = bctx; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, 3, 3); g.setTransform(2, 0, 0, 2, 1 - u - cx * CH * 2, 1 - v - cz * CH * 2); kresli(g, cx, cz, [x, z]);
  const d = g.getImageData(0, 0, 3, 3).data; for (let i = 4; i < 36; i += 4) if (d[i] !== d[0]) return surfMap(cx, cz)[v * N + u]; return Math.round(d[0] / 5);
}
export function surfAt(x: number, z: number, /** vlastná výška, na moste rozhoduje o úrovni */ y?: number) { if (UNDER.on) return 3; /* pod zemou je všade betón */ const ns = nadSurf(x, z, y); if (ns >= 0) return ns; const hs = haldaSurf(x, z); if (hs >= 0) return hs; const cx = cof(x), cz = cof(z), m = surfMap(cx, cz); return m[Math.min(N - 1, Math.floor((z - cz * CH) * 2)) * N + Math.min(N - 1, Math.floor((x - cx * CH) * 2))]; }

/** zeleň z ortofotomapy (2 m) pre trojrozmernú trávu: mesto a Košúty za sebou v jednom poli */
const GREEN = [{ f: 'town', x0: -1800, z0: -1000, w: 1500, h: 1100, o: 0 }, { f: 'kosuty', x0: 400, z0: 2600, w: 900, h: 950, o: 1500 * 1100 }]; export let greenRGB: Uint8Array; let green: Uint8Array | null = null;
export async function loadGreen() {
  const n = GREEN.reduce((a, b) => a + b.w * b.h, 0), G = new Uint8Array(n); greenRGB = new Uint8Array(n * 3);
  await Promise.all(GREEN.map(async (q) => { const p = await pixels(`data/ground_${q.f}.webp`), sx = p.width / q.w, sy = p.height / q.h; for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const i = (Math.floor((y + 0.5) * sy) * p.width + Math.floor((x + 0.5) * sx)) * 4, k = q.o + y * q.w + x, r = p.data[i] / 255, g = p.data[i + 1] / 255, b = p.data[i + 2] / 255, R = r * r, Q = g * g, B = b * b; greenRGB.set([p.data[i], p.data[i + 1], p.data[i + 2]], k * 3); G[k] = Math.max(0, Math.min(255, ((2 * Q - R - B) / (R + Q + B + 1e-4)) * 600)); } })); green = G;
}
const cell = (x: number, z: number) => { for (const q of GREEN) { const i = Math.floor((x - q.x0) / 2), j = Math.floor((z - q.z0) / 2); if (i >= 0 && j >= 0 && i < q.w && j < q.h) return q.o + j * q.w + i; } return -1; };
/** zeleň nových máp (4 m na bod) sa číta, až keď sa hráč priblíži: 1 Galanta, 2 Sereď, 3 Senec, 4 Šaľa */
const GN = [{ f: 'gal', x0: EAST, z0: -4000, w: 1450, h: 1750 }, { f: 'ser', x0: 2600, z0: -11800, w: 1600, h: 2600 }, { f: 'sen', x0: -21200, z0: -5600, w: 4300, h: 1750 }, { f: 'sal', x0: SALA, z0: 600, w: 3500, h: 1700 }].map((q) => ({ ...q, g: null as Uint8Array | null, rgb: null as unknown as Uint8Array, busy: false }));
export function greenNear(X: number, Z: number) { for (const q of GN) if (!q.busy && Math.hypot(Math.max(q.x0 - X, 0, X - q.x0 - q.w * 4), Math.max(q.z0 - Z, 0, Z - q.z0 - q.h * 4)) < 1600) zelen(q); }
function zelen(GE: (typeof GN)[0]) {
  GE.busy = true; void pixels(`data/ground_${GE.f}.webp`).then((p) => { const n = GE.w * GE.h, G = new Uint8Array(n), rgbE = new Uint8Array(n * 3); const sx = p.width / GE.w, sy = p.height / GE.h; for (let y = 0; y < GE.h; y++) for (let x = 0; x < GE.w; x++) { const i = (Math.floor((y + 0.5) * sy) * p.width + Math.floor((x + 0.5) * sx)) * 4, k = y * GE.w + x, r = p.data[i] / 255, g = p.data[i + 1] / 255, b = p.data[i + 2] / 255, R = r * r, Q = g * g, B = b * b; rgbE[k * 3] = p.data[i]; rgbE[k * 3 + 1] = p.data[i + 1]; rgbE[k * 3 + 2] = p.data[i + 2]; G[k] = Math.max(0, Math.min(255, ((2 * Q - R - B) / (R + Q + B + 1e-4)) * 600)); } GE.rgb = rgbE; GE.g = G; }).catch(() => (GE.busy = false));
}
const cellE = (GE: (typeof GN)[0], x: number, z: number) => { const i = Math.floor((x - GE.x0) / 4), j = Math.floor((z - GE.z0) / 4); return GE.g && i >= 0 && j >= 0 && i < GE.w && j < GE.h ? j * GE.w + i : -1; };
/** farba zeme zo snímky: [pole, index] alebo null */
export const greenCol = (x: number, z: number): [Uint8Array, number] | null => { const m = mapa(x, z); if (m) { const E = GN[m - 1], k = cellE(E, x, z); return k < 0 ? null : [E.rgb, k * 3]; } const k = cell(x, z); return k < 0 ? null : [greenRGB, k * 3]; };
export const greenAt = (x: number, z: number) => { const m = mapa(x, z); if (m) { if (m === 2 && cierna(x, z)) return 0; const E = GN[m - 1], k = cellE(E, x, z); return k < 0 ? 90 : E.g![k]; } if (!green) return 0; const k = cell(x, z); return k < 0 ? 90 : green[k]; };

