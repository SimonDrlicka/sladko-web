/** Územie hry po obdĺžnikoch (x0, z0, x1, z1): Sládkovičovo s Košútmi, Galanta, Gáň. Posledné dva len prekrývajú švy, aby sa spoj nerátal ako kraj. */
export const AREA: [number, number, number, number][] = [[-4000, -2800, 3400, 5200], [3400, -1400, 9200, 3000], [4800, -4000, 7400, -1400], [2000, -1400, 4800, 3000], [4800, -2600, 7400, -200]];
/** o koľko metrov je bod za krajom mapy; vnútri záporné */
export const outside = (x: number, z: number) => { let m = 1e9; for (const [a, b, c, d] of AREA) m = Math.min(m, Math.max(a - x, x - c, b - z, z - d)); return m; };
/** podzemie: kým je hráč v kanáli, výšku podlahy určuje world/kanal.ts a povrch sa ho netýka */
export const UNDER = { on: false, floor: (_x: number, _z: number) => -8, /** kde sa hráč objaví na povrchu, keby sa hra uložila pod zemou */ exit: (x: number, z: number): [number, number] => [x, z] };
/** obec, do ktorej miesto patrí: podľa nej sa volia domáci, klebety, nemocnica aj polícia */
export type Obec = 'sl' | 'kos' | 'gal' | 'gan';
export const obec = (x: number, z: number): Obec => (x > 3400 ? (z < -2350 ? 'gan' : 'gal') : z > 2300 ? 'kos' : 'sl');
/** hranica starej a novej mapy; od nej na východ sú dáta z galanta.json */
export const EAST = 3400;
/** východná časť po blokoch 200 m */
export const eastChunks = () => { const o: [number, number][] = []; for (let x = 17; x < 46; x++) for (let z = -7; z < 15; z++) o.push([x, z]); for (let x = 24; x < 37; x++) for (let z = -20; z < -7; z++) o.push([x, z]); return o; };
