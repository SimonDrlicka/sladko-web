import * as THREE from 'three';
import { procLayers } from './proc';

const urls = import.meta.glob('../assets/**/*.{webp,json}', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

/** Funguje z webu aj zo súboru (data: URI dekódujeme sami, fetch nemusí byť povolený). */
export async function bytes(name: string): Promise<Uint8Array> {
  const u = urls['../assets/' + name];
  if (!u) throw new Error('Chýba súbor ' + name);
  if (u.startsWith('data:')) {
    const b = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }
  const r = await fetch(u);
  if (!r.ok) throw new Error('Nepodarilo sa načítať ' + name);
  return new Uint8Array(await r.arrayBuffer());
}
export const json = async (name: string) => JSON.parse(new TextDecoder().decode(await bytes(name)));
export const bitmap = async (name: string) => createImageBitmap(new Blob([(await bytes(name)) as any], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });

export function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export async function pixels(name: string) {
  const b = await bitmap(name), c = canvas(b.width, b.height), g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(b, 0, 0); b.close();
  return g.getImageData(0, 0, c.width, c.height);
}

/** vrstvy textúrneho poľa: [názov, veľkosť dlaždice v m] */
export const LAYERS: [string, number][] = [
  ['plasterA', 2.4], ['plasterB', 2.6], ['plasterOld', 3.2], ['concrete', 2.6], ['tile', 2.7], ['tileFlat', 2.7], ['eternit', 2.6], ['corrugated', 2.2], ['brick', 1.9], ['brickOld', 1.7],
  ['stone', 1.9], ['planksH', 1.5], ['woodV', 1.6], ['concreteOld', 2.8], ['asphalt', 2.6], ['asphaltWorn', 5.2], ['asphaltCracked', 6.5], ['concreteRoad', 3.4], ['pavers', 1.9], ['concreteStain', 4.2],
  ['grass', 2.6], ['grassDry', 3.4], ['soil', 3.0], ['gravel', 1.7], ['ballast', 1.5], ['dirt', 2.6], ['grassPaver', 1.6], ['bark', 1.0], ['barkGrey', 1.0], ['barkPlane', 1.2], ['hedge', 1.5], ['flat', 2.0],
];
const PROC = new Set(['tile', 'tileFlat', 'eternit', 'hedge', 'flat']);
export const L = Object.fromEntries(LAYERS.map((l, i) => [l[0], i])) as Record<string, number>;

export let texAlb: THREE.DataArrayTexture, texNrm: THREE.DataArrayTexture;
export async function loadArrays(tick: () => void) {
  const S = 512, N = LAYERS.length, A = new Uint8Array(S * S * 4 * N), B = new Uint8Array(S * S * 4 * N);
  await Promise.all(LAYERS.map(async ([n], i) => {
    if (PROC.has(n)) return;
    const [c, m] = await Promise.all([pixels(`tex/${n}_c.webp`), pixels(`tex/${n}_n.webp`)]);
    const o = i * S * S * 4; A.set(c.data, o);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const k = o + (y * S + x) * 4, r = y * S * 3;
      B[k] = m.data[(r + x) * 4]; B[k + 1] = m.data[(r + x + S) * 4]; B[k + 2] = m.data[(r + x + 2 * S) * 4]; B[k + 3] = 255;
    }
    tick();
  }));
  procLayers(A, B, L, await leafCanvas()); tick();
  const mk = (d: Uint8Array) => { const t = new THREE.DataArrayTexture(d as any, S, S, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return zahod(t); };
  texAlb = mk(A); texNrm = mk(B);
}
/** Po nahratí do grafickej karty zahodí kópiu textúry v pamäti. Funkcia sa musí zahodiť tiež, inak by cez ňu ostali visieť polia, z ktorých textúra vznikla. */
export const zahod = <T extends THREE.Texture>(t: T, f?: () => void) => { t.onUpdate = () => { (t.image as any).data = null; t.onUpdate = null as any; f?.(); }; return t; };
let leafC: Promise<HTMLCanvasElement> | undefined;
/** Atlas listov ako jedno RGBA plátno. Listnaté bunky sa zahustia: viac menších vetvičiek v jednej karte. */
export const leafCanvas = () => (leafC ??= (async () => {
  const [c, a] = await Promise.all([pixels('tex/leaf_c.webp'), pixels('tex/leaf_a.webp')]); for (let i = 0; i < c.data.length; i += 4) c.data[i + 3] = a.data[i]; const q = canvas(c.width, c.height), g = q.getContext('2d', { willReadFrequently: true })!; g.putImageData(c, 0, 0); const S = c.width / 4, o = canvas(c.width, c.height), h = o.getContext('2d', { willReadFrequently: true })!; h.drawImage(q, 0, 0); let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (const [cell, n, z] of [[0, 9, 0.46], [1, 7, 0.54], [2, 7, 0.56], [3, 10, 0.48]]) { const X = (cell % 4) * S, Y = Math.floor(cell / 4) * S; h.clearRect(X, Y, S, S); h.save(); h.beginPath(); h.rect(X, Y, S, S); h.clip(); for (let i = 0; i < n; i++) { const an = i * 2.39996 + rnd() * 0.9, d = Math.pow((n - i) / n, 0.6) * S * (0.5 - z * 0.44) * (0.7 + rnd() * 0.42), w = S * z * (0.78 + rnd() * 0.32); h.save(); h.translate(X + S / 2 + Math.cos(an) * d, Y + S / 2 + Math.sin(an) * d); h.rotate(rnd() * 6.28); if (rnd() < 0.5) h.scale(-1, 1); h.drawImage(q, X, Y, S, S, -w / 2, -w / 2, w, w); h.restore(); if (i < n - 1) { h.globalCompositeOperation = 'source-atop'; h.fillStyle = 'rgba(14,20,6,.055)'; h.fillRect(X, Y, S, S); h.globalCompositeOperation = 'source-over'; } } h.restore(); }
  return o;
})());
export async function leafPixels() { const q = await leafCanvas(), d = q.getContext('2d')!.getImageData(0, 0, q.width, q.height), S = q.width / 4, D = d.data; for (let c = 0; c < 8; c++) { const X = (c % 4) * S, Y = (c >> 2) * S; let r = 0, g = 0, b = 0, n = 0; for (let y = Y; y < Y + S; y += 3) for (let x = X; x < X + S; x += 3) { const i = (y * q.width + x) * 4; if (D[i + 3] > 200) { r += D[i]; g += D[i + 1]; b += D[i + 2]; n++; } } r /= n || 1; g /= n || 1; b /= n || 1; for (let y = Y; y < Y + S; y++) for (let x = X; x < X + S; x++) { const i = (y * q.width + x) * 4; if (D[i + 3] < 12) { D[i] = r; D[i + 1] = g; D[i + 2] = b; } } } return d; }
export async function loadTex(name: string, repeat = false) {
  const b = await bitmap(name), t = new THREE.Texture(b as any); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}
