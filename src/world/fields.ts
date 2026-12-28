import * as THREE from 'three';
import { pixels, zahod } from '../core/assets';
import { EAST, SALA, mapa } from '../core/area';
import { nadSurf } from '../core/nad';

/** Plodiny na poliach pri cestách (tools/pipeline/fields.py): 1 ornica, 2 ozimina, 3 repka; druh podľa pohľadu z ulice. 4 m na bod. */
const R = 4; interface Ras { x0: number; z0: number; w: number; h: number; d: Uint8Array | null } const A: Ras = { x0: -4000, z0: -2800, w: 0, h: 0, d: null }, B: Ras = { x0: EAST, z0: -4000, w: 0, h: 0, d: null }, C: Ras = { x0: 2600, z0: -11800, w: 0, h: 0, d: null }, D3: Ras = { x0: -21200, z0: -5600, w: 0, h: 0, d: null }, D4: Ras = { x0: SALA, z0: 600, w: 0, h: 0, d: null };
export const fieldU = { uFld: { value: null as THREE.Texture | null }, uXfF: { value: new THREE.Vector4() } };
/** polia pri Galante a Gáni majú vlastný raster */
export const fieldG: typeof fieldU = { uFld: { value: null }, uXfF: { value: new THREE.Vector4() } };
/** polia pri Seredi, Dolnej Strede a Veľkej Mači */
export const fieldS: typeof fieldU = { uFld: { value: null }, uXfF: { value: new THREE.Vector4() } };
/** polia pri Senci a pozdĺž cesty I/62 */
export const fieldN: typeof fieldU = { uFld: { value: null }, uXfF: { value: new THREE.Vector4() } };
/** polia pri Šali a pozdĺž cesty I/75 */
export const fieldV: typeof fieldU = { uFld: { value: null }, uXfF: { value: new THREE.Vector4() } };
export const loadFields = () => Promise.all([raster('data/fields.webp', A, fieldU), raster('data/fields_g.webp', B, fieldG), raster('data/fields_s.webp', C, fieldS), raster('data/fields_n.webp', D3, fieldN), raster('data/fields_v.webp', D4, fieldV)]);
async function raster(f: string, O: Ras, U: typeof fieldU) {
  const p = await pixels(f), W = p.width, H = p.height / 2, D = new Uint8Array(W * H * 4), K = new Uint8Array(W * H); O.w = W; O.h = H; O.d = K; const off = W * H * 4;
  for (let i = 0; i < W * H * 4; i += 4) { D[i] = p.data[i]; D[i + 1] = p.data[i + 1]; D[i + 2] = p.data[i + 2]; D[i + 3] = p.data[off + i]; K[i >> 2] = D[i] > 127 && D[i + 1] > 127 ? 4 : D[i] > 127 ? 1 : D[i + 1] > 127 ? 2 : D[i + 2] > 127 ? 3 : 0; }
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; U.uFld.value = zahod(t); U.uXfF.value.set(O.x0, O.z0, 1 / (W * R), 1 / (H * R));
}
/** 0 nič, 1 ornica, 2 ozimina, 3 repka, 4 lesná pôda (ornica aj ozimina naraz) */
export function fieldAt(x: number, z: number) { if (nadSurf(x, z) >= 0) return 0; /* násyp nadjazdu */ const O = [A, B, C, D3, D4][mapa(x, z)], D = O.d, W = O.w, H = O.h; if (!D) return 0; const i = Math.floor((x - O.x0) / R), j = Math.floor((z - O.z0) / R); if (i < 0 || j < 0 || i >= W || j >= H) return 0; return D[j * W + i]; }
