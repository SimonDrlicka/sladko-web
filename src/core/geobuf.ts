import * as THREE from 'three';
import { triangulate } from './util';

/** Rastúci zapisovač geometrie. Vrchol: pozícia, normála, uv v metroch, farba (gama 2), ext = [vrstva, drsnosť, príznak, AO]. */
export class GeoBuf {
  n = 0; i = 0; cap = 0; icap = 0;
  p: Float32Array; nr: Int8Array; u: Float32Array; c: Uint8Array; e: Uint8Array; ix: Uint32Array;
  // aktuálny materiál
  layer = 0; r = 255; g = 255; b = 255; a = 255; rough = 128; flag = 0; ao = 255;
  constructor(cap = 2048) { this.grow(cap); this.growI(cap * 2); }
  private grow(c: number) {
    const f = <T extends any>(o: any, T: any, k: number): T => { const a = new T(c * k); if (o) a.set(o); return a; };
    this.p = f(this.p, Float32Array, 3); this.nr = f(this.nr, Int8Array, 4); this.u = f(this.u, Float32Array, 2); this.c = f(this.c, Uint8Array, 4); this.e = f(this.e, Uint8Array, 4); this.cap = c;
  }
  private growI(c: number) { const a = new Uint32Array(c); if (this.ix) a.set(this.ix); this.ix = a; this.icap = c; }
  mat(layer: number, col: number, rough = 128, flag = 0) { this.layer = layer; this.r = (col >> 16) & 255; this.g = (col >> 8) & 255; this.b = col & 255; this.rough = rough; this.flag = flag; this.a = 255; this.ao = 255; return this; }
  shade(k: number) { this.r = Math.min(255, this.r * k); this.g = Math.min(255, this.g * k); this.b = Math.min(255, this.b * k); return this; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number) {
    const n = this.n; if (n >= this.cap) this.grow(this.cap * 2);
    this.p[n * 3] = x; this.p[n * 3 + 1] = y; this.p[n * 3 + 2] = z;
    this.nr[n * 4] = nx * 127; this.nr[n * 4 + 1] = ny * 127; this.nr[n * 4 + 2] = nz * 127;
    this.u[n * 2] = u; this.u[n * 2 + 1] = w;
    this.c[n * 4] = this.r; this.c[n * 4 + 1] = this.g; this.c[n * 4 + 2] = this.b; this.c[n * 4 + 3] = this.a;
    this.e[n * 4] = this.layer; this.e[n * 4 + 1] = this.rough; this.e[n * 4 + 2] = this.flag; this.e[n * 4 + 3] = this.ao;
    return this.n++;
  }
  t(a: number, b: number, c: number) { if (this.i + 3 > this.icap) this.growI(this.icap * 2); this.ix[this.i++] = a; this.ix[this.i++] = b; this.ix[this.i++] = c; }
  /** štvoruholník a-b-c-d proti smeru hodín pri pohľade zvonka; uv: a=(u0,v0), c=(u1,v1) */
  quad(a: number[], b: number[], c: number[], d: number[], u0: number, v0: number, u1: number, v1: number, n?: number[]) {
    if (!n) { const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; n = [x / l, y / l, z / l]; }
    const i = this.v(a[0], a[1], a[2], n[0], n[1], n[2], u0, v0); this.v(b[0], b[1], b[2], n[0], n[1], n[2], u1, v0); this.v(c[0], c[1], c[2], n[0], n[1], n[2], u1, v1); this.v(d[0], d[1], d[2], n[0], n[1], n[2], u0, v1);
    this.t(i, i + 1, i + 2); this.t(i, i + 2, i + 3); return i;
  }
  tri(a: number[], b: number[], c: number[], uva: number[], uvb: number[], uvc: number[], n?: number[]) {
    if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; n = [x / l, y / l, z / l]; }
    const i = this.v(a[0], a[1], a[2], n[0], n[1], n[2], uva[0], uva[1]); this.v(b[0], b[1], b[2], n[0], n[1], n[2], uvb[0], uvb[1]); this.v(c[0], c[1], c[2], n[0], n[1], n[2], uvc[0], uvc[1]); this.t(i, i + 1, i + 2);
  }
  /** zvislá stena z A do B, vonkajšia strana vpravo od smeru A->B v rovine (x,z) zhora */
  wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, u0 = 0, y1b = y1) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < 1e-3) return; const nx = -dz / l, nz = dx / l;
    const i = this.v(ax, y0, az, nx, 0, nz, u0, y0); this.v(bx, y0, bz, nx, 0, nz, u0 + l, y0); this.v(bx, y1b, bz, nx, 0, nz, u0 + l, y1b); this.v(ax, y1, az, nx, 0, nz, u0, y1);
    this.t(i, i + 1, i + 2); this.t(i, i + 2, i + 3);
  }
  /** kváder otočený okolo Y; ux,uz = smer lokálnej osi X. faces: 1=+x 2=-x 4=+y 8=-y 16=+z 32=-z */
  box(cx: number, y0: number, cz: number, lx: number, ly: number, lz: number, ux = 1, uz = 0, faces = 63 - 8, uo = 0) {
    const hx = lx / 2, hz = lz / 2, wx = -uz, wz = ux; const P = (a: number, y: number, b: number) => [cx + ux * a + wx * b, y, cz + uz * a + wz * b]; const y1 = y0 + ly;
    if (faces & 16) this.quad(P(-hx, y0, hz), P(hx, y0, hz), P(hx, y1, hz), P(-hx, y1, hz), uo, y0, uo + lx, y1, [wx, 0, wz]);
    if (faces & 32) this.quad(P(hx, y0, -hz), P(-hx, y0, -hz), P(-hx, y1, -hz), P(hx, y1, -hz), uo, y0, uo + lx, y1, [-wx, 0, -wz]);
    if (faces & 1) this.quad(P(hx, y0, hz), P(hx, y0, -hz), P(hx, y1, -hz), P(hx, y1, hz), uo, y0, uo + lz, y1, [ux, 0, uz]);
    if (faces & 2) this.quad(P(-hx, y0, -hz), P(-hx, y0, hz), P(-hx, y1, hz), P(-hx, y1, -hz), uo, y0, uo + lz, y1, [-ux, 0, -uz]);
    if (faces & 4) this.quad(P(-hx, y1, hz), P(hx, y1, hz), P(hx, y1, -hz), P(-hx, y1, -hz), uo, 0, uo + lx, lz, [0, 1, 0]);
    if (faces & 8) this.quad(P(-hx, y0, -hz), P(hx, y0, -hz), P(hx, y0, hz), P(-hx, y0, hz), uo, 0, uo + lx, lz, [0, -1, 0]);
  }
  /** valec/kužeľ medzi dvoma bodmi */
  tube(a: number[], b: number[], ra: number, rb: number, seg = 6, cap = false) {
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    let px = Math.abs(dy) > 0.9 ? 1 : 0, py = Math.abs(dy) > 0.9 ? 0 : 1, pz = 0; let sx = py * dz - pz * dy, sy = pz * dx - px * dz, sz = px * dy - py * dx; const sl = Math.hypot(sx, sy, sz); sx /= sl; sy /= sl; sz /= sl;
    const tx = dy * sz - dz * sy, ty = dz * sx - dx * sz, tz = dx * sy - dy * sx; const s = this.n, R = Math.max(ra, rb);
    for (let k = 0; k <= seg; k++) {
      const t = (k / seg) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), nx = sx * c + tx * q, ny = sy * c + ty * q, nz = sz * c + tz * q, u = (k / seg) * Math.max(1, Math.round(R * 6.28));
      this.v(a[0] + nx * ra, a[1] + ny * ra, a[2] + nz * ra, nx, ny, nz, u, 0); this.v(b[0] + nx * rb, b[1] + ny * rb, b[2] + nz * rb, nx, ny, nz, u, l);
    }
    for (let k = 0; k < seg; k++) { const o = s + k * 2; this.t(o, o + 2, o + 3); this.t(o, o + 3, o + 1); }
    if (cap) { const m = this.v(b[0], b[1], b[2], dx, dy, dz, 0.5, 0.5), f = this.n; for (let k = 0; k <= seg; k++) { const t = (k / seg) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t); this.v(b[0] + (sx * c + tx * q) * rb, b[1] + (sy * c + ty * q) * rb, b[2] + (sz * c + tz * q) * rb, dx, dy, dz, c * rb, q * rb); } for (let k = 0; k < seg; k++) this.t(m, f + k, f + k + 1); }
  }
  /** vodorovný mnohouholník; ring = [x,z,...] */
  poly(ring: ArrayLike<number>, y: number | ((x: number, z: number) => number), holes: ArrayLike<number>[] = [], up = true, us = 1) {
    const tr = triangulate(ring, holes), s = this.n, f = typeof y === 'function' ? y : null, all = [ring, ...holes];
    for (const r of all) for (let i = 0; i < r.length; i += 2) this.v(r[i], f ? f(r[i], r[i + 1]) : (y as number), r[i + 1], 0, up ? 1 : -1, 0, r[i] * us, r[i + 1] * us);
    for (let i = 0; i < tr.length; i += 3) {
      const a = s + tr[i], b = s + tr[i + 1], c = s + tr[i + 2], P = this.p; const cr = (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]) - (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]);
      if (cr > 0 === up) this.t(a, c, b); else this.t(a, b, c);
    }
  }
  geometry() {
    if (!this.i) return null;
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nr.slice(0, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(this.u.slice(0, n * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, n * 4), 4, true)); g.setAttribute('ext', new THREE.BufferAttribute(this.e.slice(0, n * 4), 4, false));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.ix.subarray(0, this.i)) : this.ix.slice(0, this.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  clear() { this.n = this.i = 0; }
}
