import * as THREE from 'three';
import { pixels } from '../core/assets';

/** Plodiny na poliach pri cestách (tools/pipeline/fields.py): 1 ornica, 2 ozimina, 3 repka; druh podľa pohľadu z ulice. 4 m na bod. */
const X0 = -4000, Z0 = -2800, R = 4; let W = 0, H = 0, D: Uint8Array | null = null;
export const fieldU = { uFld: { value: null as THREE.Texture | null }, uXfF: { value: new THREE.Vector4() } };
export async function loadFields() {
  const p = await pixels('data/fields.webp'); W = p.width; H = p.height / 2; D = new Uint8Array(W * H * 4); const off = W * H * 4;
  for (let i = 0; i < W * H * 4; i += 4) { D[i] = p.data[i]; D[i + 1] = p.data[i + 1]; D[i + 2] = p.data[i + 2]; D[i + 3] = p.data[off + i]; }
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; fieldU.uFld.value = t; fieldU.uXfF.value.set(X0, Z0, 1 / (W * R), 1 / (H * R));
}
/** 0 nič, 1 ornica, 2 ozimina, 3 repka, 4 lesná pôda (ornica aj ozimina naraz) */
export function fieldAt(x: number, z: number) { if (!D) return 0; const i = Math.floor((x - X0) / R), j = Math.floor((z - Z0) / R); if (i < 0 || j < 0 || i >= W || j >= H) return 0; const k = (j * W + i) * 4; return D[k] > 127 && D[k + 1] > 127 ? 4 : D[k] > 127 ? 1 : D[k + 1] > 127 ? 2 : D[k + 2] > 127 ? 3 : 0; }
