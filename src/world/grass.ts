import * as THREE from 'three';
import { GeoBuf } from '../core/geobuf';
import { G } from '../gfx/shaders';
import { leafMaterial, card } from './trees';
import { greenAt, greenCol, surfAt } from './surf';
import { fieldAt } from './fields';
import { nadSurf } from '../core/nad';
import { CH, ckey, cof, town } from '../core/data';
import { noReed } from './landmarks';
import { hash2, rng } from '../core/util';
import type { Gfx } from '../gfx/renderer';

/** Trojrozmerné trsy trávy a púpav okolo kamery. */
export class Grass {
  m: THREE.InstancedMesh; w: THREE.InstancedMesh; R = 27; private last = new THREE.Vector3(1e9, 0, 0); private M = new THREE.Matrix4(); private c = new THREE.Color();
  constructor(scene: THREE.Scene, private gfx: Gfx) {
    const mk = (cell: number, h: number, n: number, col: number, seed: number) => { const b = new GeoBuf(64), r = rng(seed); const x = (cell % 4) / 4, e = 0.004, uv = [x + e, 1 - e, x + 0.25 - e, 0.5 + e]; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + r.range(-0.2, 0.2), s = r.range(0.85, 1.15); b.mat(255, col, 40, 160); b.a = 105; card(b, uv, r.range(-0.12, 0.12), -0.03, r.range(-0.12, 0.12), [Math.cos(a), 0, Math.sin(a)], [r.range(-0.12, 0.12), 1, r.range(-0.12, 0.12)], h * 1.9 * s, h * s, [0, 1, 0], true); } return b.geometry()!; };
    const mat = leafMaterial({ trava: true }); (mat as any).alphaTest = 0.4; this.m = new THREE.InstancedMesh(mk(6, 0.15, 3, 0xffffff, 5), mat, 16000); this.w = new THREE.InstancedMesh(mk(7, 0.26, 2, 0xffffff, 9), mat, 1500); for (const q of [this.m, this.w]) { q.frustumCulled = false; q.castShadow = false; q.receiveShadow = true; q.count = 0; q.setColorAt(0, this.c.set(1, 1, 1)); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(q); }
  }
  update(p: THREE.Vector3, speed = 0) {
    const k = this.gfx.q.grass; if (!k) { this.m.count = this.w.count = 0; return; } if (Math.hypot(p.x - this.last.x, p.z - this.last.z) < 3 + speed * 0.12) return; this.last.copy(p); const st = 0.36 / Math.sqrt(k), R = this.R, i0 = Math.floor((p.x - R) / st), i1 = Math.floor((p.x + R) / st), j0 = Math.floor((p.z - R) / st), j1 = Math.floor((p.z + R) / st); let n = 0, w = 0; const M = this.M;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const h = hash2(i, j), h2 = hash2(j + 77, i - 31), x = (i + h) * st, z = (j + h2) * st, d = Math.hypot(x - p.x, z - p.z); if (d > R) continue; const f = d / R; if (h2 < f * f * 0.75) continue; const F = fieldAt(x, z), gi0 = F ? 0 : greenCol(x, z) ? 0 : -1; if (F === 1) continue; const g = F ? 255 : nadSurf(x, z) === 0 ? 190 : greenAt(x, z); if (g < 22 + h * 55) continue; if (surfAt(x, z)) continue; const s = (F === 3 ? 2.3 : F === 4 ? 1.7 : F ? 1.25 : gi0 < 0 ? 1.45 : 1) * (0.55 + 0.75 * hash2(i + 9, j + 5)) * (1 - f * f * 0.75), a = h * 6.283, c = Math.cos(a) * s, e = Math.sin(a) * s, y = town.ground(x, z); M.set(c, 0, e, x, 0, s, 0, y, -e, 0, c, z, 0, 0, 0, 1); const gc = greenCol(x, z), t = 0.84 + 0.22 * h2; /* shader farbu umocňuje, preto sa tu zapisuje odmocnina farby zeme */ if (F === 2) this.c.setRGB(0.27 * t, 0.41 * t, 0.165 * t); else if (F === 3) this.c.setRGB((h2 > 0.35 ? 0.78 : 0.34) * t, (h2 > 0.35 ? 0.69 : 0.46) * t, 0.12 * t); else if (F === 4) this.c.setRGB(0.21 * t, 0.29 * t, 0.115 * t); else if (!gc) this.c.setRGB(0.315 * t, 0.405 * t, 0.175 * t); else { const R0 = gc[0][gc[1]] / 255, G0 = gc[0][gc[1] + 1] / 255, q = (0.33 + Math.min(0.3, Math.max(0, Math.max(R0, G0) - 0.28)) * 0.3) * t; this.c.setRGB(q * Math.min(0.92, Math.max(0.74, (R0 / (G0 || 1)) * 0.86)) * (0.95 + 0.1 * h), q, q * 0.42); } if (h2 > (F === 4 ? 0.82 : 0.965) && w < 1500) { if (F === 4) { M.elements[0] *= 2.3; M.elements[2] *= 2.3; M.elements[5] *= 2.6; M.elements[8] *= 2.3; M.elements[10] *= 2.3; } this.w.setMatrixAt(w, M); this.w.setColorAt(w++, this.c); } else if (n < 16000) { this.m.setMatrixAt(n, M); this.m.setColorAt(n++, this.c); } }
    for (const [q, c] of [[this.m, n], [this.w, w]] as [THREE.InstancedMesh, number][]) { q.count = c; q.instanceMatrix.clearUpdateRanges(); q.instanceMatrix.addUpdateRange(0, c * 16); q.instanceMatrix.needsUpdate = true; q.instanceColor!.clearUpdateRanges(); q.instanceColor!.addUpdateRange(0, c * 3); q.instanceColor!.needsUpdate = true; }
  }
}
/** Trstina a vysoká burina na brehoch rieky. */
export class Reeds {
  m: THREE.InstancedMesh; R = 125; private last = new THREE.Vector3(1e9, 0, 0); private pts = new Map<number, number[]>(); private M = new THREE.Matrix4(); private c = new THREE.Color();
  constructor(scene: THREE.Scene, private gfx: Gfx) {
    const b = new GeoBuf(64), r = rng(31), e = 0.004, uv = [0.5 + e, 1 - e, 0.75 - e, 0.5 + e]; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI + r.range(-0.25, 0.25), s = r.range(0.8, 1.2); b.mat(255, 0xffffff, 60, 170); b.a = 95; b.shade(r.range(0.82, 1.05)); card(b, uv, r.range(-0.3, 0.3), -0.12, r.range(-0.3, 0.3), [Math.cos(a), 0, Math.sin(a)], [r.range(-0.16, 0.16), 1, r.range(-0.16, 0.16)], 1.15 * s, 1.35 * s, [0, 1, 0], true); }
    const mat = leafMaterial({ trava: true }); (mat as any).alphaTest = 0.36; const q = (this.m = new THREE.InstancedMesh(b.geometry()!, mat, 3200)); q.frustumCulled = false; q.castShadow = false; q.receiveShadow = true; q.count = 0; q.setColorAt(0, this.c.set(1, 1, 1)); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(q);
  }
  /** voľné miesto pri vode (rybári) */
  cut(x: number, z: number, r: number) { noReed.push([x, z, r]); this.pts.clear(); this.last.set(1e9, 0, 0); }
  private gen(k: number) {
    const o: number[] = []; for (const [ax, az, tx, tz, l, nx, nz] of town.shore.get(k) || []) for (let u = hash2(ax, az) * 0.5; u < l; u += 0.5) { const h = hash2(ax * 3 + u * 7, az * 5 - u * 3), h2 = hash2(az * 7 - u, ax + u * 11), d = -1.7 + 3.2 * h, x = ax + tx * u + nx * d, z = az + tz * u + nz * d, p = Math.sin(x * 0.13 + z * 0.07) + Math.sin(x * 0.043 - z * 0.12) + Math.sin(z * 0.31) * 0.5; if (p < -1.15 + h2 * 0.5) continue; if (noReed.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2])) continue; const s = surfAt(x, z); if (s !== 0 && s !== 40) continue; o.push(x, d < 0.15 ? -1.12 : town.ground(x, z) - 0.05, z, (0.55 + 0.75 * h2) * (0.85 + p * 0.12) * (d > 0.9 ? 0.72 : 1), h * 6.283, h2); } this.pts.set(k, o); return o;
  }
  update(p: THREE.Vector3) {
    if (!this.gfx.q.grass) { this.m.count = 0; return; } if (Math.hypot(p.x - this.last.x, p.z - this.last.z) < 6) return; this.last.copy(p); const R = this.R; let n = 0;
    for (let i = cof(p.x - R); i <= cof(p.x + R); i++) for (let j = cof(p.z - R); j <= cof(p.z + R); j++) { const k = ckey(i, j); if (!town.shore.has(k)) continue; const L = this.pts.get(k) || this.gen(k); for (let q = 0; q < L.length && n < 3200; q += 6) { const d = Math.hypot(L[q] - p.x, L[q + 2] - p.z); if (d > R) continue; const f = Math.min(1, (R - d) / 30), s = L[q + 3] * (0.35 + 0.65 * f), a = L[q + 4], c = Math.cos(a) * s, e = Math.sin(a) * s, t = 0.86 + 0.24 * L[q + 5]; this.M.set(c, 0, e, L[q], 0, s, 0, L[q + 1], -e, 0, c, L[q + 2], 0, 0, 0, 1); this.m.setMatrixAt(n, this.M); if (L[q + 5] > 0.8) this.c.setRGB(0.55 * t, 0.53 * t, 0.33 * t); else this.c.setRGB(0.39 * t, 0.5 * t, 0.24 * t); this.m.setColorAt(n++, this.c); } }
    const m = this.m; m.count = n; m.visible = n > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor!.clearUpdateRanges(); m.instanceColor!.addUpdateRange(0, n * 3); m.instanceColor!.needsUpdate = true;
  }
}
void G; void CH;
