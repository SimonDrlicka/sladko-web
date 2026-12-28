/** Územie hry po obdĺžnikoch (x0, z0, x1, z1): Sládkovičovo s Košútmi, Galanta, Gáň, Veľká Mača, Dolná Streda, Sereď a na západe cesta I/62, Kráľová pri Senci, Senec a diaľnica D1; na východe Kajal, Topoľnica, Kráľová a Dlhá nad Váhom, Šaľa s Večou a chemička. Obdĺžniky sa prekrývajú, aby sa spoj dvoch máp nerátal ako kraj. */
export const AREA: [number, number, number, number][] = [[-4000, -2800, 3400, 5200], [-4000, -1400, 9200, 3000], [-4000, -2800, 7400, 3000], [2600, -5400, 3400, 5200], [2600, -4000, 7400, 3000], [2600, -5400, 4800, 3000], [2600, -5400, 9000, -4000], [4400, -11800, 9000, -4000], [4400, -11800, 7400, 3000], [4000, -9600, 9000, -7400],
  [-6000, -600, 3400, 1400], [-8000, -600, -4000, 1200], [-8000, -800, -6000, 1200], [-10000, -800, -6000, 1000], [-10000, -1200, -8000, 1000], [-12000, -1200, -8000, 600], [-12000, -1600, -10000, 600], [-12800, -1600, -10000, 400], [-12800, -2000, -12000, 400], [-16200, -2000, -12000, 400], [-16200, -2400, -12800, 1200], [-19800, -2400, -12800, 1200], [-19800, -3600, -16200, 1200], [-19800, -5600, -16400, 1200], [-21200, -5600, -16400, -3600], [-21200, -5600, -19800, -2400], [-21200, -3600, -16200, -2400],
  [-6000, 1200, 15600, 1400], [-4000, 1200, 15600, 3000], [-4000, 1800, 16800, 3000], [-4000, 2600, 23200, 3000], [9200, 1200, 15600, 5000], [9200, 1800, 16800, 5000], [9200, 2600, 20600, 5000], [9200, 2600, 23200, 3800], [12800, 600, 15600, 5800], [12800, 1800, 16800, 5800], [12800, 2600, 20600, 5800], [14400, 600, 15600, 6400], [14400, 1800, 16800, 6400], [14400, 2600, 20600, 6400], [15600, 1800, 16800, 7200], [15600, 2600, 19800, 7200], [15600, 2600, 20600, 6600], [16800, 2600, 19800, 7400], [19800, 2200, 20600, 6600], [19800, 2200, 23200, 3800], [20600, 1200, 23200, 3800]];
/** o koľko metrov je bod za krajom mapy; vnútri záporné */
export const outside = (x: number, z: number) => { let m = 1e9; for (let i = 0; i < AREA.length; i++) { const q = AREA[i], v = Math.max(q[0] - x, x - q[2], q[1] - z, z - q[3]); if (v < m) m = v; } return m; };
/** podzemie: kým je hráč v kanáli, výšku podlahy určuje world/kanal.ts a povrch sa ho netýka */
export const UNDER = { on: false, floor: (_x: number, _z: number) => -8, /** kde sa hráč objaví na povrchu, keby sa hra uložila pod zemou */ exit: (x: number, z: number): [number, number] => [x, z] };
/** hranica starej a novej mapy; od nej na východ sú dáta z galanta.json */
export const EAST = 3400;
/** od nej na západ sú dáta zo senec.json */
export const WEST = -4000;
/** od nej na východ sú dáta zo sala.json */
export const SALA = 9200;
/** severná mapa (sered.json): Veľká Mača, Dolná Streda, Sereď, Šintava */
export const sever = (x: number, z: number) => (z < -4000 && x >= WEST && x < SALA) || (x >= 2600 && x < 4800 && z < (x < EAST ? -2800 : -1400));
/** z ktorej mapy sú dáta miesta: 0 Sládkovičovo a Košúty, 1 Galanta a Gáň, 2 Sereď, 3 Senec, 4 Šaľa */
export type Mapa = 0 | 1 | 2 | 3 | 4;
export const mapa = (x: number, z: number): Mapa => (x < WEST ? 3 : x >= SALA ? 4 : sever(x, z) ? 2 : x >= EAST ? 1 : 0);
/** obec, do ktorej miesto patrí: podľa nej sa volia domáci, klebety, nemocnica aj polícia */
export type Obec = 'sl' | 'kos' | 'gal' | 'gan' | 'ser' | 'snc' | 'sal';
export const obec = (x: number, z: number): Obec => (x < -9000 ? 'snc' : x >= SALA ? 'sal' : sever(x, z) ? (x < 4800 && z > -5400 ? 'sl' : 'ser') : x > 3400 ? (z < -2350 ? 'gan' : 'gal') : z > 2300 ? 'kos' : 'sl');
/** bloky 200 m jednotlivých máp: 1 Galanta a Gáň, 2 Sereď, 3 Senec, 4 Šaľa */
export const chunksOf = (m: 1 | 2 | 3 | 4) => { const o: [number, number][] = [], add = (x0: number, x1: number, z0: number, z1: number) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) o.push([x, z]); }; if (m === 1) { add(17, 46, -7, 15); add(24, 37, -20, -7); } else if (m === 3) { add(-30, -20, -3, 7); add(-40, -30, -4, 6); add(-50, -40, -6, 5); add(-60, -50, -8, 3); add(-64, -60, -10, 2); add(-81, -64, -12, 6); add(-99, -81, -18, 6); add(-106, -99, -28, -12); add(-99, -82, -28, -18); } else if (m === 4) { add(46, 64, 6, 25); add(64, 72, 3, 29); add(72, 78, 3, 32); add(78, 84, 9, 36); add(84, 99, 13, 37); add(99, 103, 11, 33); add(103, 116, 6, 19); } else { add(13, 24, -27, -14); add(17, 24, -14, -7); add(24, 45, -27, -20); add(22, 45, -59, -27); add(20, 22, -48, -37); } return o; };
