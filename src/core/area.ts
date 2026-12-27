/** Územie hry po obdĺžnikoch (x0, z0, x1, z1): Sládkovičovo s Košútmi, Galanta, Gáň, Veľká Mača, Dolná Streda a Sereď. Obdĺžniky sa prekrývajú, aby sa spoj dvoch máp nerátal ako kraj. */
export const AREA: [number, number, number, number][] = [[-4000, -2800, 3400, 5200], [-4000, -1400, 9200, 3000], [-4000, -2800, 7400, 3000], [2600, -5400, 3400, 5200], [2600, -4000, 7400, 3000], [2600, -5400, 4800, 3000], [2600, -5400, 9000, -4000], [4400, -11800, 9000, -4000], [4400, -11800, 7400, 3000], [4000, -9600, 9000, -7400]];
/** o koľko metrov je bod za krajom mapy; vnútri záporné */
export const outside = (x: number, z: number) => { let m = 1e9; for (const [a, b, c, d] of AREA) m = Math.min(m, Math.max(a - x, x - c, b - z, z - d)); return m; };
/** podzemie: kým je hráč v kanáli, výšku podlahy určuje world/kanal.ts a povrch sa ho netýka */
export const UNDER = { on: false, floor: (_x: number, _z: number) => -8, /** kde sa hráč objaví na povrchu, keby sa hra uložila pod zemou */ exit: (x: number, z: number): [number, number] => [x, z] };
/** hranica starej a novej mapy; od nej na východ sú dáta z galanta.json */
export const EAST = 3400;
/** severná mapa (sered.json): Veľká Mača, Dolná Streda, Sereď, Šintava */
export const sever = (x: number, z: number) => z < -4000 || (x >= 2600 && x < 4800 && z < (x < EAST ? -2800 : -1400));
/** z ktorej mapy sú dáta miesta: 0 Sládkovičovo a Košúty, 1 Galanta a Gáň, 2 Sereď */
export const mapa = (x: number, z: number): 0 | 1 | 2 => (sever(x, z) ? 2 : x >= EAST ? 1 : 0);
/** obec, do ktorej miesto patrí: podľa nej sa volia domáci, klebety, nemocnica aj polícia */
export type Obec = 'sl' | 'kos' | 'gal' | 'gan' | 'ser';
export const obec = (x: number, z: number): Obec => (sever(x, z) ? (x < 4800 && z > -5400 ? 'sl' : 'ser') : x > 3400 ? (z < -2350 ? 'gan' : 'gal') : z > 2300 ? 'kos' : 'sl');
/** bloky 200 m jednotlivých máp: 1 Galanta a Gáň, 2 Sereď */
export const chunksOf = (m: 1 | 2) => { const o: [number, number][] = [], add = (x0: number, x1: number, z0: number, z1: number) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) o.push([x, z]); }; if (m === 1) { add(17, 46, -7, 15); add(24, 37, -20, -7); } else { add(13, 24, -27, -14); add(17, 24, -14, -7); add(24, 45, -27, -20); add(22, 45, -59, -27); add(20, 22, -48, -37); } return o; };
