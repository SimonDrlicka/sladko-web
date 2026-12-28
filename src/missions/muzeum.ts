import * as THREE from 'three';
import { g } from '../game/ctx';
import { town } from '../core/data';
import { P2, P as M } from '../actors/body';
import { type Human, type Mode, randomLook } from '../actors/human';
import { TUR, TURL } from '../world/senec';
import { G } from '../gfx/shaders';
import { hotovo } from './gal';
import { C, H, Svetlo, X, diel, postav } from './galset';
import { sign, solid, text } from './set';
import { klucV, kosik, lampas, lopataZ, sokel } from './sncset';

/** Múzeum v Tureckom dome: voskové figuríny, časová os s piatimi exponátmi a truhlica s piatimi zámkami. */
type P2d = [number, number]; type P3 = [number, number, number];
const S = (r: number, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), T = (R: number, r: number, a = 8, b = 22, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, a, b, arc), F2 = 'Georgia, serif';
/** miesto v sieni: s zľava doprava pri pohľade od dverí, o do hĺbky (záporné) */
export const TT = (s: number, o: number) => TUR.p(s, o) as P2d;
export const TY = (ds: number, od: number) => Math.atan2(TUR.ux * ds + TUR.nx * od, TUR.uz * ds + TUR.nz * od);
/** súradnice v sieni: [s, o] */
export const TS = (x: number, z: number): P2d => { const dx = x - TUR.x, dz = z - TUR.z; return [dx * TUR.ux + dz * TUR.uz + TUR.l / 2, dx * TUR.nx + dz * TUR.nz]; };
export const vSieni = (x: number, z: number, q = 0) => { const [s, o] = TS(x, z); return s > 0.7 - q && s < TUR.l - 0.7 + q && o > -14.2 - q && o < -0.7 + q; };
const miesto = (s: number, o: number, ds: number, od: number): P3 => [...TT(s, o), TY(ds, od)];
/** podstavce: rytier, voľný a Kľúčikov; na všetkých sa dá stáť */
export const PODST: Record<'ryt' | 'vol' | 'kluc', P3> = { ryt: miesto(1.8, -11.1, 1, 0.12), vol: miesto(14.2, -6.75, -1, 0), kluc: miesto(14.2, -11.1, -1, 0.12) }, PVYS = 0.5, PODL = 0.06;
/** stojany pod časovou osou zľava (najstarší) doprava */
export const STOJ: P2d[] = [3.4, 5.7, 8, 10.3, 12.6].map((s) => TT(s, -13.2)), STOJP: P2d[] = [3.4, 5.7, 8, 10.3, 12.6].map((s) => TT(s, -12.35));
export const TRUH: P3 = miesto(8, -6.9, 0, 1);

/* ------------------------------------------------------------------ exponáty ------------------------------------------------------------------ */
const pecat = () => diel([[X(0.4, 0.01, 0.28), 0xe6d3a4, 0, 0.006, 0, 0, 0.12, 0], [X(0.035, 0.006, 0.2), 0x9a1f24, -0.05, 0.014, 0.1, 0, 0.3, 0], [X(0.035, 0.006, 0.2), 0x9a1f24, 0.03, 0.014, 0.1, 0, -0.25, 0], [C(0.075, 0.082, 0.026, 22), 0xb3202c, 0, 0.026, 0.02], [T(0.05, 0.006), 0x8a141d, 0, 0.04, 0.02, H], [C(0.05, 0.06, 0.05, 20), 0xc9a24a, 0.17, 0.035, -0.06], [C(0.02, 0.032, 0.12, 14), 0x5a3a20, 0.17, 0.115, -0.06], [S(0.03), 0x5a3a20, 0.17, 0.185, -0.06]], 0.5, 0.15);
const obruc = () => { const q: any[] = [[X(0.3, 0.07, 0.22), 0x6e4e32, 0, 0.035, 0], [T(0.115, 0.017, 8, 26), 0x4a4540, 0, 0.17, 0, H * 0.42], [X(0.05, 0.07, 0.04), 0x3a3632, 0, 0.225, -0.105], [C(0.012, 0.012, 0.09, 8), 0x5a5550, 0.115, 0.17, 0.0]]; for (let i = 0; i < 6; i++) q.push([T(0.02, 0.006, 6, 12), 0x4a4540, 0.13 + i * 0.028, 0.115 - i * 0.016, 0.06 + (i % 2) * 0.006, i % 2 ? H : 0, 0.5, 0]); return diel(q, 0.55, 0.45); };
/** skamenený langoš: sivá placka s cesnakom, ktorý už nikto neolúpe */
export const langosS = () => {
  const p = new THREE.SphereGeometry(0.2, 34, 18).scale(1, 0.2, 0.92), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), r = Math.hypot(x, z), b = Math.sin(x * 41 + 1.3) * Math.sin(z * 37) * 0.012 + Math.sin(x * 23 + z * 31) * 0.009, e = Math.max(0, r - 0.12) * 0.42; a.setY(i, a.getY(i) + (a.getY(i) > 0 ? b + e : 0)); a.setX(i, x * (1 + 0.05 * Math.sin(Math.atan2(z, x) * 5))); } p.computeVertexNormals();
  const q: any[] = [[p, 0x8f8779, 0, 0.05, 0]]; for (let i = 0; i < 9; i++) q.push([S(0.02 + (i % 3) * 0.006, 8, 6), i % 2 ? 0xb9b2a2 : 0x6f695e, Math.cos(i * 2.4) * 0.03 * (i % 4 + 1), 0.092 + (i % 3) * 0.004, Math.sin(i * 2.4) * 0.028 * (i % 4 + 1)]); return diel(q, 0.92);
};
/** od najstaršieho; k = krátke meno do vety „Zobrať …" */
export const EXPO: { n: string; k: string; rok: string; u: string; o: () => THREE.Object3D }[] = [
  { n: 'MESTSKÁ PEČAŤ', k: 'mestskú pečať', rok: '1252', u: 'prvá písomná zmienka o Senci', o: () => { const o = pecat(); o.scale.setScalar(1.25); return o; } },
  { n: 'KĽÚČ OD TURECKÉHO DOMU', k: 'kľúč od Tureckého domu', rok: '1560', u: 'Turecký dom dostal strechu aj zámok', o: () => { const o = klucV(); o.scale.setScalar(1.35); return o; } },
  { n: 'ŽELEZNÁ OBRUČ', k: 'železnú obruč', rok: '17. storočie', u: 'na námestí stojí pranier', o: obruc },
  { n: 'LOPATA NA ŠTRK', k: 'lopatu na štrk', rok: '1845', u: 'kope sa štrk pre železnicu, z jám sú jazerá', o: () => { const o = lopataZ(); o.scale.setScalar(0.82); return o; } },
  { n: 'SKAMENENÝ LÁNGOŠ', k: 'skamenený lángoš', rok: '1968', u: 'prvý bufet pri jazerách', o: langosS }];
const karta = (t: string) => sign(0.62, 0.1, (k, W, Q) => { k.fillStyle = '#f3ecd8'; k.fillRect(0, 0, W, Q); k.strokeStyle = '#8a6a3a'; k.lineWidth = 3; k.strokeRect(3, 3, W - 6, Q - 6); text(k, t, W / 2, Q * 0.55, Q * 0.56, '#3a2413', { w: W * 0.92 }); }, 420);
const stojan = () => { const o = new THREE.Group(); o.add(diel([[X(0.78, 0.86, 0.54), 0x5a3f28, 0, 0.43, 0], [X(0.7, 0.5, 0.02), 0x6e4e32, 0, 0.4, 0.27], [X(0.88, 0.05, 0.64), 0x6e4e32, 0, 0.885, 0], [X(0.8, 0.02, 0.56), 0x7a1f28, 0, 0.92, 0], [X(0.86, 0.06, 0.62), 0x3a281a, 0, 0.03, 0]], 0.55, 0.05)); const l = new THREE.Mesh(S(0.034, 14, 10), new THREE.MeshBasicMaterial({ color: 0x3a1512 })); l.position.set(0.345, 0.79, 0.285); o.add(l); o.userData.l = l.material; return o; };
const casovaOs = () => sign(11.4, 1.42, (k, W, Q) => {
  const G = k.createLinearGradient(0, 0, 0, Q); G.addColorStop(0, '#efe3c4'); G.addColorStop(1, '#dcc89a'); k.fillStyle = G; k.fillRect(0, 0, W, Q); k.strokeStyle = '#6e4e32'; k.lineWidth = 12; k.strokeRect(6, 6, W - 12, Q - 12); k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = '#5a2a18'; k.font = `700 ${Q * 0.13}px ${F2}`; k.fillText('ČASOVÁ OS MESTA SENEC', W / 2, Q * 0.13);
  k.fillStyle = '#7a5a34'; k.fillRect(W * 0.03, Q * 0.37, W * 0.94, 5); EXPO.forEach((e, i) => { const x = ((3.4 + i * 2.3 - 2.3) / 11.4) * W; k.fillStyle = '#9a1f24'; k.beginPath(); k.arc(x, Q * 0.375, Q * 0.032, 0, 7); k.fill(); k.fillStyle = '#2f1c10'; k.font = `700 ${Q * (i === 2 ? 0.165 : 0.21)}px ${F2}`; k.fillText(e.rok, x, Q * 0.555); k.font = `italic 600 ${Q * 0.083}px ${F2}`; const w = e.u.split(' '); let a = '', b = ''; for (const s of w) if ((a + s).length < 23 && !b) a += (a ? ' ' : '') + s; else b += (b ? ' ' : '') + s; k.fillText(a, x, Q * 0.735, W * 0.185); k.fillText(b, x, Q * 0.845, W * 0.185); });
}, 178);
/** truhlica: veko v userData.veko, zámky v userData.zamky, vnútro v userData.dnu */
const truhla = () => {
  const o = new THREE.Group(), D = 0x5a3a20, Z = 0x3d3a37; o.add(diel([[X(1.78, 0.26, 0.94), 0xb9b0a0, 0, 0.13, 0], [X(1.5, 0.6, 0.72), D, 0, 0.57, 0], [X(1.36, 0.02, 0.6), 0x7a1f28, 0, 0.875, 0], ...[-0.62, -0.31, 0, 0.31, 0.62].map((x) => [X(0.07, 0.62, 0.745), Z, x, 0.57, 0]), [X(1.53, 0.05, 0.74), Z, 0, 0.3, 0], ...[-1, 1].map((e) => [T(0.07, 0.012, 6, 14), Z, e * 0.77, 0.62, 0, 0, H])], 0.6, 0.12));
  const v = new THREE.Group(); v.position.set(0, 0.87, -0.36); v.add(diel([[new THREE.CylinderGeometry(0.36, 0.36, 1.5, 18, 1, false, 0, Math.PI).rotateZ(H).scale(1, 0.72, 1), D, 0, 0, 0.36], ...[-0.62, -0.31, 0, 0.31, 0.62].map((x) => [new THREE.CylinderGeometry(0.372, 0.372, 0.07, 18, 1, false, 0, Math.PI).rotateZ(H).scale(1, 0.73, 1), Z, x, 0, 0.36])], 0.6, 0.12)); o.add(v);
  const Q: THREE.Object3D[] = []; for (let i = 0; i < 5; i++) { const z = new THREE.Group(); z.add(diel([[X(0.12, 0.11, 0.045), i % 2 ? 0xb08d3a : 0x8d8f92, 0, -0.065, 0], [T(0.036, 0.0095, 8, 16, Math.PI), 0xc4c8cc, 0, -0.012, 0], [X(0.014, 0.036, 0.006), 0x15120f, 0, -0.072, 0.024]], 0.4, 0.55)); z.position.set(-0.62 + i * 0.31, 0.83, 0.402); o.add(z); Q.push(z); }
  const n = new THREE.Group(); n.position.y = 0.9; n.visible = false; o.add(n); const l = sign(1.3, 0.13, (k, W, q) => { k.fillStyle = '#b08d3a'; k.fillRect(0, 0, W, q); text(k, 'LISTINA Z ROKU 1845 · ZA PIATIMI ZÁMKAMI', W / 2, q * 0.55, q * 0.52, '#3a2a10', { w: W * 0.94 }); }, 330); l.position.set(0, 0.14, 0.474); o.add(l); Object.assign(o.userData, { veko: v, zamky: Q, dnu: n }); return o;
};
/** rytiersky meč opretý hrotom o zem */
export const mec = () => diel([[X(0.05, 0.86, 0.011), 0xc9ced4, 0, 0.46, 0], [K4(0.026, 0.05), 0xc9ced4, 0, 0.02, 0, Math.PI, Math.PI / 4], [X(0.24, 0.03, 0.035), 0xc9a24a, 0, 0.9, 0], [C(0.015, 0.017, 0.2, 12), 0x3a241a, 0, 1.0, 0], [S(0.03), 0xc9a24a, 0, 1.115, 0]], 0.3, 0.75);
function K4(r: number, h: number) { return new THREE.ConeGeometry(r, h, 4).scale(1, 1, 0.22); }
const halapartna = () => diel([[C(0.017, 0.019, 2.25, 10), 0x6e4e32, 0, 1.12, 0], [K4(0.045, 0.34), 0xc4c8cc, 0, 2.4, 0, 0, Math.PI / 4], [X(0.2, 0.2, 0.014), 0xb4b8bd, 0.11, 2.12, 0], [X(0.03, 0.3, 0.016), 0xd6dade, 0.215, 2.12, 0], [K4(0.03, 0.18), 0xb4b8bd, -0.1, 2.14, 0, 0, 0, H], [C(0.026, 0.026, 0.1, 10), 0x4a4540, 0, 2.02, 0]], 0.45, 0.3);
const lopataS = () => diel([[C(0.016, 0.018, 1.15, 10), 0x8a6a42, 0, 0.78, 0], [X(0.2, 0.28, 0.02), 0x6a645c, 0, 0.14, 0], [X(0.12, 0.03, 0.03), 0x8a6a42, 0, 1.36, 0]], 0.6, 0.15);
const vypravka = () => diel([[C(0.012, 0.014, 0.34, 10), 0x6e4e32, 0, 0.1, 0], [C(0.11, 0.11, 0.016, 26), 0xf6f6f2, 0, 0.36, 0, H], [T(0.1, 0.014, 6, 26), 0x2f9a4a, 0, 0.36, 0]], 0.5);

/* ------------------------------------------------------------------ figuríny ------------------------------------------------------------------ */
type Kost = [number, number, number, number]; const X2 = P2;
interface Fig { k: string; n: string; q: P3; z: boolean; L: Partial<Human['look']>; mode?: Mode; rot?: Kost[]; o?: () => THREE.Object3D; /** 0 zvislo pri pravej ruke, 1 v ruke, 2 pred bruchom, 3 pred sebou na zemi */ d?: number }
/** plechy, ktoré Dano nosí v misii */
export const PLECH = X2.HELMA | X2.KYRYS | X2.RUKAVY | X2.NOHAVY, RYTLOOK = { top: 0x23262c, bottom: 0x23262c, shoes: 0x16181c, extra: 0xb3202c };
const FIG: Fig[] = [
  { k: 'pani', n: 'PANI Z KAŠTIEĽA, 1610', q: miesto(1.8, -2.5, 1, -0.2), z: true, L: { top: 0x7a1f2b, bottom: 0x7a1f2b, shoes: 0x2a1c18, hair: 0x5a3a20, extra: 0xf1ead8, mask: M.SKIRT | M.BUN | M.APRON }, rot: [[4, -0.5, 0, 0.05], [5, -1.15, 0, -0.75], [7, -0.5, 0, -0.05], [8, -1.15, 0, 0.75], [3, -0.08, 0.2, 0]] },
  { k: 'drab', n: 'DRÁB OD PRANIERA, 1620', q: miesto(14.2, -2.5, -1, -0.2), z: false, L: { top: 0x4a5a3a, bottom: 0x5a3a28, shoes: 0x2a1c18, hair: 0x2a1c12, extra: 0x6e4e32, mask: M.HAT | M.BEARD | M.VEST }, rot: [[7, -0.5, 0, -0.3], [8, -1.2, 0, 0.1], [4, 0.1, 0, 0.35], [5, -1.0, 0, -0.9]], o: halapartna, d: 0 },
  { k: 'kopac', n: 'KOPÁČ ŠTRKU, 1845', q: miesto(1.8, -6.75, 1, 0), z: false, L: { top: 0xd8cfba, bottom: 0x6b5a44, shoes: 0x3a2a1c, hair: 0x3a2a1c, extra: 0x6b5a44, mask: M.CAP | M.DUNG | M.MOUST }, rot: [[7, -0.55, 0, -0.16], [8, -1.0, 0, 0.1], [4, -0.2, 0, 0.12], [1, 0.12, 0, 0]], o: lopataS, d: 0 },
  { k: 'vypravca', n: 'VÝPRAVCA, 1850', q: miesto(4.7, -4.5, 0, 1), z: false, L: { top: 0x1f2f55, bottom: 0x1f2f55, shoes: 0x16181c, hair: 0x4a4540, extra: 0xb3202c, mask: M.CAP | M.SUIT | M.TIE | M.MOUST }, rot: [[7, -0.35, 0, -2.45], [8, -0.25, 0, 0]], o: vypravka, d: 1 },
  { k: 'dovol', n: 'PRVÝ DOVOLENKÁR, 1935', q: miesto(11.3, -4.5, 0, 1), z: false, L: { top: 0x2a4a8a, bottom: 0x2a4a8a, shoes: 0x2a4a8a, hair: 0x2a1c12, extra: 0xd8322c, mask: M.HAIR | M.MOUST | M.STRIPE, m2: X2.JEDNO | X2.BOSO | X2.KOLESO, sleeve: false, wide: 1.12 }, rot: [[4, 0.25, 0, 0.75], [5, -0.9, 0, -1.3], [7, -0.2, 0, -2.6], [8, -0.4, 0, 0]] },
  { k: 'trh', n: 'TRHOVNÍČKA, 1780', q: miesto(11.3, -9.4, 0, 1), z: true, L: { top: 0xe6dcc4, bottom: 0x3f5a7a, shoes: 0x3a2a1c, hair: 0x6e4e32, extra: 0xc9553c, mask: M.SCARF | M.APRON | M.SKIRT }, mode: 'predaj', o: kosik, d: 2 },
];
const PRAZ: [keyof typeof PODST, string][] = [['ryt', 'RYTIER, 1560'], ['vol', 'EXPONÁT V REŠTAUROVANÍ'], ['kluc', 'STRÁŽNIK MÚZEA, 1978']];
/** vosková postava na podstavci */
export function figurina(q: P3, L: Partial<Human['look']>, z: boolean, mode: Mode = 'idle', rot: Kost[] = [], y = town.height(q[0], q[1]) + PVYS) {
  let s = Math.floor(Math.abs(q[0] * 7 + q[1] * 13)); while (randomLook(s).female !== z || randomLook(s).old) s++; const h = g.peds.make(q[0], q[1], s); Object.assign(h.look, { skin: 0xe9c8a4, sleeve: true, wide: 1, h: 1, m2: 0 }, L); h.h = 1; h.x = q[0]; h.z = q[1]; h.y = y; h.yaw = q[2]; h.ai.kind = 'free'; h.ai.mute = true; h.ai.keep = true; h.set(mode); for (let i = 0; i < 40; i++) h.pose(0.05); for (const [b, a, c, d] of rot) h.rot.set([a, c, d], b * 3); h.vosk = true; return h;
}
/** pôvodné poradie na stojanoch: ani jeden exponát nestojí správne */
const PREHOD = [3, 0, 4, 1, 2];
/** sila lámp cez deň oproti slnku */ const DEN = 1.35;
export class Muzeum {
  /** čo leží na stojane: číslo exponátu alebo −1 */ rad: number[]; exp: THREE.Object3D[]; T: THREE.Object3D; ryt: Human | null = null; private st: THREE.Object3D[]; private F: Human[] = []; private C: (() => void)[] = []; private Z: Svetlo[] = []; private ziar: THREE.MeshBasicMaterial; private nudz: Svetlo; private mes: Svetlo[] = []; sviet = true; private vz: { h: Human; o: THREE.Object3D; d: number }[] = []; mecR: THREE.Object3D; private pad: { o: THREE.Object3D; v: number; t: number }[] = [];
  constructor() {
    const po = hotovo('turecky'), pr = (o: THREE.Object3D, q: P3 | [number, number, number], y = PODL) => { this.C.push(postav(o, q[0], q[1], q[2], y)); return o; }, back = TY(0, 1); this.rad = po ? [0, 1, 2, 3, 4] : [...PREHOD];
    for (const f of FIG) { pr(sokel(f.n, PVYS), f.q); this.C.push(solid(f.q[0], 1.15, f.q[1], 0.5, 1.15, 0.5, f.q[2])); const h = figurina(f.q, f.L, f.z, f.mode, f.rot); this.F.push(h); if (f.o) { const o = f.o(); pr(o, f.q, -9); if (f.d === 2) o.position.set(f.q[0] + Math.sin(f.q[2]) * 0.33, h.y + 1.02, f.q[1] + Math.cos(f.q[2]) * 0.33); else this.vz.push({ h, o, d: f.d! }); } }
    { const q = FIG[3].q, l = lampas(); l.scale.setScalar(0.8); pr(l, [q[0] + Math.cos(q[2]) * 0.34, q[1] - Math.sin(q[2]) * 0.34, q[2]], PODL + PVYS); }
    for (const [k, n] of PRAZ) { const q = PODST[k]; pr(sokel(n, PVYS), q); this.C.push(solid(q[0], 1.15, q[1], 0.5, 1.15, 0.5, q[2])); }
    this.mecR = pr(mec(), this.predR(), PODL + PVYS); this.st = STOJ.map((q) => { this.C.push(solid(q[0], 0.6, q[1], 0.42, 0.6, 0.3, back)); return pr(stojan(), [q[0], q[1], back]); });
    this.exp = EXPO.map((e, i) => { const o = new THREE.Group(), k = karta(e.n), v = e.o(); o.add(v, k); k.position.set(0, -0.15, 0.292); o.userData.karta = k; pr(o, [...STOJ[Math.max(0, this.rad.indexOf(i))], back], 0); return o; }); this.rad.forEach((e, i) => this.poloz(i, e));
    { const b = casovaOs(), q = TT(8, -14.17); pr(b, [q[0], q[1], back], PODL + 2.35); const l = TT(8, -13.95); pr(diel([[X(3.4, 0.05, 0.08), 0x3a3632, 0, 0, 0], [X(3.3, 0.02, 0.05), 0xffedc4, 0, -0.03, 0]], 0.5), [l[0], l[1], back], PODL + 3.16); this.nudz = new Svetlo(q[0], q[1], 7.4, 0xffc987, 0.8); /* mesiac v oknách, keď sa zhasne */ for (const [s, o] of [[3.6, -4.2], [12.4, -8.6]]) { const w = TT(s, o); this.mes.push(new Svetlo(w[0], w[1], 6.5, 0x86a6ff, 0.3)); } }
    { const q = TT(8, -0.75), v = sign(0.7, 0.24, (k, W, Q) => { k.fillStyle = '#0f7a3c'; k.fillRect(0, 0, W, Q); text(k, 'VÝCHOD', W / 2, Q * 0.55, Q * 0.62, '#ffffff', { w: W * 0.86 }); }, 260, 1.4); pr(v, [q[0], q[1], TY(0, -1)], PODL + 3.05); }
    this.T = pr(truhla(), TRUH); this.C.push(solid(TRUH[0], 0.6, TRUH[1], 0.88, 0.6, 0.46, TRUH[2])); if (po) { this.T.userData.veko.rotation.x = -1.75; for (const z of this.T.userData.zamky) z.visible = false; }
    this.ziar = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (const [s, o] of TURL) { const q = TT(s, o), m = new THREE.Mesh(S(0.085, 14, 10), this.ziar); m.position.set(q[0], 3.1, q[1]); g.gfx.scene.add(m); this.C.push(() => { g.gfx.scene.remove(m); m.geometry.dispose(); }); this.Z.push(new Svetlo(q[0], q[1], 11.5, 0xffd9a0, 0.9)); } this.svetla(true); this.rytier(true);
  }
  /** bod pred rytierom, kde je opretý meč */ predR(k: keyof typeof PODST = 'ryt'): P3 { const q = PODST[k]; return [q[0] + Math.sin(q[2]) * 0.34, q[1] + Math.cos(q[2]) * 0.34, q[2]]; }
  svetla(on: boolean) { this.sviet = on; this.ziar.color.setRGB(...((on ? [2.6, 2.1, 1.3] : [0.05, 0.05, 0.05]) as P3)); this.Z.forEach((l) => { l.M.visible = on; }); this.nudz.M.visible = !on; this.mes.forEach((l) => { l.M.visible = !on; }); }
  /** prázdne brnenie na podstavci; keď ho má na sebe Dano, zmizne */
  rytier(on: boolean) { if (on === !!this.ryt) return; if (on) this.ryt = figurina(PODST.ryt, { ...RYTLOOK, skin: 0x121212, hair: 0x121212, mask: 0, m2: PLECH }, false, 'rytier'); else { g.humans.delete(this.ryt!); this.ryt!.visible = false; this.ryt = null; } this.mecR.visible = on; }
  /** exponát e na stojan i; −1 stojan vyprázdni. Vráti, či stojí správne. */
  poloz(i: number, e: number) { this.rad[i] = e; if (e >= 0) { const o = this.exp[e]; o.position.set(STOJ[i][0], PODL + 0.93, STOJ[i][1]); o.rotation.set(0, TY(0, 1), 0); o.visible = true; o.userData.karta.visible = true; } const ok = e === i; (this.st[i].userData.l as THREE.MeshBasicMaterial).color.setRGB(...((ok ? [0.35, 2.2, 0.5] : [1.1, 0.12, 0.08]) as P3)); return ok; }
  nastav(r: number[]) { this.exp.forEach((o) => { o.visible = false; }); r.forEach((e, i) => this.poloz(i, e)); this.zamkni(this.dobre); }
  /** po neúspechu: všetko ako predtým */ reset() { if (hotovo('turecky')) return; this.nastav(PREHOD); this.T.userData.veko.rotation.x = 0; this.T.userData.dnu.visible = false; this.svetla(true); this.rytier(true); }
  get dobre() { return this.rad.filter((e, i) => e === i).length; }
  /** zámok i odskočí a spadne */
  zamok(i: number) { const z = this.T.userData.zamky[i] as THREE.Object3D; if (z.visible && !this.pad.some((q) => q.o === z)) { this.pad.push({ o: z, v: 0.9, t: 0 }); g.snd.play('cvak', TRUH[0], TRUH[1], 1); } }
  zamkni(n: number) { (this.T.userData.zamky as THREE.Object3D[]).forEach((z, i) => { z.visible = i >= n; z.position.set(-0.62 + i * 0.31, 0.83, 0.402); z.rotation.set(0, 0, 0); }); this.pad = []; }
  tik(dt: number) { /* cez deň svietia lampy len v sieni */ { const p = g.cam.position, c = TT(8.01, -7.45), on = this.sviet && G.uNight.value < 0.9 && Math.hypot(p.x - c[0], p.z - c[1]) < 26; G.uDnu.value.set(c[0], c[1], 7.4, 6.85); G.uDnuB.value.set(0, 0, 0, 0); G.uDnuU.value.set(TUR.ux, TUR.uz, on ? DEN : 0, 0); }
    for (const q of this.vz) { q.h.hand ??= new THREE.Matrix4(); const e = q.h.hand.elements; if (!e[13]) continue; if (q.d === 0) q.o.position.set(e[12] + Math.sin(q.h.yaw) * 0.05, q.h.y, e[14] + Math.cos(q.h.yaw) * 0.05); else q.o.position.set(e[12], e[13], e[14]); q.o.rotation.y = q.h.yaw; } for (const q of this.pad) { q.t += dt; q.v -= 9.8 * dt; q.o.position.y += q.v * dt; q.o.position.z += 0.5 * dt; q.o.rotation.z += 5 * dt; if (q.o.position.y < 0.1) { q.o.visible = false; g.snd.play('cink', TRUH[0], TRUH[1], 0.8); g.fx.sparks(TRUH[0] + TUR.nx * 0.6, 0.15, TRUH[1] + TUR.nz * 0.6, 3); } } this.pad = this.pad.filter((q) => q.o.visible); }
  off() { G.uDnuU.value.z = 0; this.rytier(false); for (const h of this.F) { g.humans.delete(h); h.visible = false; } this.C.forEach((f) => f()); this.Z.forEach((l) => l.off()); this.nudz.off(); this.mes.forEach((l) => l.off()); }
}
/** múzeum stojí, kým je hráč v Senci; misia si ho len požičia */
export const MUZ: { v: Muzeum | null } = { v: null };
