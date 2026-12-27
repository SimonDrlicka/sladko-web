import { ShapeUtils, Vector2 } from 'three';

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** snímkovo nezávislé tlmenie */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapPi = (a: number) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const dampAngle = (a: number, b: number, k: number, dt: number) => a + wrapPi(b - a) * (1 - Math.exp(-k * dt));
export const hypot2 = (x: number, z: number) => Math.sqrt(x * x + z * z);

export type Rng = (() => number) & { range(a: number, b: number): number; int(a: number, b: number): number; pick<T>(a: readonly T[]): T; chance(p: number): boolean; gauss(): number };
export function rng(seed: number): Rng {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  const f = (() => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }) as Rng;
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.pick = (a) => a[Math.floor(f() * a.length)];
  f.chance = (p) => f() < p;
  f.gauss = () => (f() + f() + f() + f() - 2) * 1.0;
  return f;
}
export const hash2 = (x: number, y: number) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** plochý zoznam [x,z,x,z..] -> trojuholníky (indexy) */
export function triangulate(ring: ArrayLike<number>, holes: ArrayLike<number>[] = []): number[] {
  const v = (r: ArrayLike<number>) => { const o: Vector2[] = []; for (let i = 0; i < r.length; i += 2) o.push(new Vector2(r[i], r[i + 1])); return o; };
  const out: number[] = [];
  for (const f of ShapeUtils.triangulateShape(v(ring), holes.map(v))) out.push(f[0], f[1], f[2]);
  return out;
}
export function pointInRing(x: number, y: number, r: ArrayLike<number>) {
  let c = false; const n = r.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
}
export function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; const t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l) : 0;
  return { d: Math.hypot(px - ax - dx * t, py - ay - dy * t), t };
}
export const rgb = (h: number): [number, number, number] => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const nextFrame = () => new Promise<void>((r) => (document.hidden ? setTimeout(r, 0) : requestAnimationFrame(() => r())));
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const naposledy = new Map<string, unknown>();
/** náhodná položka zoznamu; hlášku z toho istého zoznamu nepovie dvakrát po sebe */
export const vyber = <T>(L: T[]): T => { let i = Math.floor(Math.random() * L.length); const k = typeof L[0] === 'string' || Array.isArray(L[0]) ? String(L[0]) : ''; if (k && L.length > 1) { if (naposledy.get(k) === i) i = (i + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length; naposledy.set(k, i); } return L[i]; };
