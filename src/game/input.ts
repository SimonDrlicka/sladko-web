import { clamp } from '../core/util';
/** Klávesnica, myš, gamepad a dotyk zjednotené do akcií. */
export class Input {
  keys = new Set<string>(); private hits = new Set<string>(); mx = 0; my = 0; wheel = 0; btn = 0; private bHit = 0; locked = false; sens = 1; invY = false; enabled = true; pad: Gamepad | null = null; private pPrev: boolean[] = []; touch = { x: 0, y: 0, lx: 0, ly: 0, on: false, gas: 0, brk: 0, run: false, fly: false, /** drží prst na obrazovke počas strihu, keď sú tlačidlá skryté */ drz: false, /** kam sa naposledy krátko ťuklo mimo tlačidiel; kto si to vezme, ten to zmaže */ tuk: null as { x: number; y: number } | null }; last = 'kb'; onAny: (() => void) | null = null; wantLock = false;
  constructor(public el: HTMLElement) {
    addEventListener('keydown', (e) => { if ((e.target as HTMLElement)?.tagName === 'INPUT') return; if (!e.repeat) { this.hits.add(e.code); this.onAny?.(); } this.keys.add(e.code); this.last = 'kb'; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'F1', 'Slash', 'Quote'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.btn = 0; });
    addEventListener('mousemove', (e) => { if (!this.locked && !(e.buttons & 3)) return; const c = (v: number) => clamp(v, -180, 180); this.mx += c(e.movementX); this.my += c(e.movementY); }); el.addEventListener('mousedown', (e) => { this.btn |= 1 << e.button; this.bHit |= 1 << e.button; this.onAny?.(); if (this.wantLock && !this.locked) this.lock(); }); addEventListener('mouseup', (e) => { this.btn &= ~(1 << e.button); }); el.addEventListener('contextmenu', (e) => e.preventDefault()); el.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === el; if (!this.locked) this.btn = 0; this.onLock?.(this.locked); });
  }
  onLock: ((l: boolean) => void) | null = null;
  lock() { if (this.touch.on) return; try { const p = (this.el as any).requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* bez uzamknutia */ } }
  unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch { /* nič */ } }
  poll() { this.pad = null; try { for (const p of navigator.getGamepads?.() || []) if (p && p.connected && p.mapping === 'standard') { this.pad = p; break; } } catch { /* zakázané */ } if (this.pad) { const b = this.pad.buttons.map((q) => q.pressed); b.forEach((v, i) => { if (v && !this.pPrev[i]) { this.hits.add('P' + i); this.last = 'pad'; this.onAny?.(); } }); this.pPrev = b; } }
  end() { this.hits.clear(); this.mx = this.my = this.wheel = 0; this.bHit = 0; }
  down(...c: string[]) { return this.enabled && c.some((k) => (k[0] === 'P' && k.length < 4 ? !!this.pad?.buttons[+k.slice(1)]?.pressed : this.keys.has(k))); }
  hit(...c: string[]) { return this.enabled && c.some((k) => this.hits.has(k)); }
  /** aj mimo hry (ponuky) */
  raw(...c: string[]) { return c.some((k) => this.hits.has(k)); }
  fake(c: string) { this.hits.add(c); }
  mouse(b: number) { return this.enabled && !!(this.btn & (1 << b)); } click(b: number) { return this.enabled && !!(this.bHit & (1 << b)); }
  private ax(i: number) { const v = this.pad?.axes[i] || 0; return Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86; }
  moveX() { if (!this.enabled) return 0; const k = (this.down('KeyD', 'ArrowRight') ? 1 : 0) - (this.down('KeyA', 'ArrowLeft') ? 1 : 0); return k || this.ax(0) || this.touch.x; }
  moveY() { if (!this.enabled) return 0; const k = (this.down('KeyW', 'ArrowUp') ? 1 : 0) - (this.down('KeyS', 'ArrowDown') ? 1 : 0); return k || -this.ax(1) || this.touch.y; }
  throttle() { if (!this.enabled) return 0; const k = (this.down('KeyW', 'ArrowUp') ? 1 : 0) - (this.down('KeyS', 'ArrowDown') ? 1 : 0); return k || (this.pad?.buttons[7]?.value || 0) - (this.pad?.buttons[6]?.value || 0) || this.touch.gas - this.touch.brk; }
  look(dt: number): [number, number] { const s = this.sens * 0.0023, x = this.mx * s + this.ax(2) * dt * 2.6 + this.touch.lx * 0.005, y = this.my * s + this.ax(3) * dt * 1.8 + this.touch.ly * 0.004; this.touch.lx = this.touch.ly = 0; return [x, this.invY ? -y : y]; }
}
