import { CH, ckey, cof, town } from '../core/data';
import { canvas, pixels } from '../core/assets';

/** Rastrová mapa povrchov (0,5 m): 0 zem, 1..9 = druh cesty+1, 30 = budova, 40 = voda. Slúži fyzike, chodcom aj tráve. */
const N = 400, maps = new Map<number, Uint8Array>(); let ctx: CanvasRenderingContext2D;
export function surfMap(cx: number, cz: number) {
  const k = ckey(cx, cz); let m = maps.get(k); if (m) return m; ctx ??= canvas(N, N).getContext('2d', { willReadFrequently: true })!; const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.setTransform(2, 0, 0, 2, -cx * CH * 2, -cz * CH * 2);
  const path = (r: ArrayLike<number>) => { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); }; const c = town.chunks.get(k);
  g.fillStyle = 'rgb(25,0,0)'; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of town.chunks.get(ckey(cx + i, cz + j))?.gates || []) { const far = q.e0 > 1, d = far ? q.depth + 0.35 : Math.min(9, q.depth + 0.35); if (d < 0.7 || q.ms || (town.b[q.b] as any)?.nf) continue; const e = far ? q.e0 - 0.1 : -0.3; g.beginPath(); path([q.x0 + q.nx * e, q.z0 + q.nz * e, q.x1 + q.nx * e, q.z1 + q.nz * e, q.x1 + q.nx * d, q.z1 + q.nz * d, q.x0 + q.nx * d, q.z0 + q.nz * d]); g.fill(); } // vjazdy k bránam
  if (c) { for (const s of c.surf) { g.fillStyle = `rgb(${(s.m + 1) * 5},0,0)`; g.beginPath(); path(s.ring); for (const h of s.holes) path(h); g.fill('evenodd'); } g.fillStyle = 'rgb(200,0,0)'; for (const w of c.wat) { g.beginPath(); path(w.ring); for (const h of w.holes) path(h); g.fill('evenodd'); } g.fillStyle = 'rgb(150,0,0)'; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of town.chunks.get(ckey(cx + i, cz + j))?.b || []) if (b.x + b.r > cx * CH && b.x - b.r < (cx + 1) * CH && b.z + b.r > cz * CH && b.z - b.r < (cz + 1) * CH) { g.beginPath(); path(b.ring); g.fill(); } }
  const d = g.getImageData(0, 0, N, N).data; m = new Uint8Array(N * N); for (let i = 0; i < m.length; i++) m[i] = Math.round(d[i * 4] / 5); maps.set(k, m); if (maps.size > 60) maps.delete(maps.keys().next().value!); return m;
}
export function surfAt(x: number, z: number) { const cx = cof(x), cz = cof(z), m = surfMap(cx, cz); return m[Math.min(N - 1, Math.floor((z - cz * CH) * 2)) * N + Math.min(N - 1, Math.floor((x - cx * CH) * 2))]; }

/** zeleň z ortofotomapy (1 m) pre trojrozmernú trávu */
export let greenRGB: Uint8Array; let green: Uint8Array | null = null, GW = 0, GH = 0; export const greenBox = { x0: -1800, z0: -1000, w: 3000, h: 2200 };
export async function loadGreen() { const p = await pixels('data/ground_town.webp'); GW = 1500; GH = 1100; green = new Uint8Array(GW * GH); greenRGB = new Uint8Array(GW * GH * 3); const sx = p.width / GW, sy = p.height / GH; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = (Math.floor((y + 0.5) * sy) * p.width + Math.floor((x + 0.5) * sx)) * 4, r = p.data[i] / 255, g = p.data[i + 1] / 255, b = p.data[i + 2] / 255, R = r * r, Q = g * g, B = b * b; greenRGB.set([p.data[i], p.data[i + 1], p.data[i + 2]], (y * GW + x) * 3); green[y * GW + x] = Math.max(0, Math.min(255, ((2 * Q - R - B) / (R + Q + B + 1e-4)) * 600)); } }
export const greenAt = (x: number, z: number) => { if (!green) return 0; const i = Math.floor((x - greenBox.x0) / 2), j = Math.floor((z - greenBox.z0) / 2); return i < 0 || j < 0 || i >= GW || j >= GH ? 90 : green[j * GW + i]; };
export const greenIdx = (x: number, z: number) => { const i = Math.floor((x - greenBox.x0) / 2), j = Math.floor((z - greenBox.z0) / 2); return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : (j * GW + i) * 3; };
