import type * as THREE from 'three';
import type { Gfx } from '../gfx/renderer';
import type { World } from '../world/world';
import type { Phys } from '../phys/phys';
import type { Fleet } from '../veh/vehicle';
import type { Crowd } from '../actors/body';
import type { Input } from './input';
import type { Fx } from './fx';
import type { Player } from '../actors/player';
import type { Traffic } from '../veh/traffic';
import type { Peds } from '../actors/peds';
import type { Plaz } from '../actors/plaz';
import type { Trains } from '../veh/train';
import type { Flotila } from '../veh/lode';
import type { Police } from '../actors/police';
import type { Hud } from '../ui/hud';
import type { Sound } from '../audio/audio';
import type { Missions } from '../missions/core';
import type { Items } from './items';
/** Spoločný kontext hry. */
export interface Ctx {
  gfx: Gfx; world: World; phys: Phys; fleet: Fleet; crowd: Crowd; input: Input; fx: Fx; player: Player; traffic: Traffic; peds: Peds; plaz: Plaz; trains: Trains; lode: Flotila; police: Police; hud: Hud; snd: Sound; mis: Missions; items: Items; cam: THREE.PerspectiveCamera;
  time: number; dt: number; hour: number; day: number; paused: boolean; slow: number; night: number; rain: number; save: any; opt: any; stats: Record<string, number>; every: ((dt: number) => void)[]; humans: Set<any>; busy: boolean; freeze: boolean; /** kamera je pod strechou školy alebo bytu: neprší tam */ vnutri: boolean;
}
export const g = {} as Ctx;
