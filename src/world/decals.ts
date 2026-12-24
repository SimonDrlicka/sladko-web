import * as THREE from 'three';
import { canvas } from '../core/assets';
import { rng } from '../core/util';

/** Atlas nálepiek 1024×1024 → uv obdĺžniky */
export const DEC: Record<string, [number, number, number, number]> = {
  white: [8, 8, 100, 100], manhole: [128, 0, 256, 256], drain: [384, 0, 256, 160], patch: [0, 256, 256, 256], patch2: [256, 256, 256, 256], crack: [512, 256, 512, 256], oil: [640, 0, 192, 192], skid: [0, 128, 128, 128], soft: [832, 0, 192, 192], net: [0, 512, 512, 512], leaves: [512, 512, 512, 512],
};
for (const k in DEC) DEC[k] = DEC[k].map((v) => v / 1024) as any;
export function decalAtlas() {
  const c = canvas(1024, 1024), g = c.getContext('2d')!, r = rng(77);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 116, 116);
  // poklop
  g.save(); g.translate(256, 128); g.fillStyle = '#6b6965'; g.beginPath(); g.arc(0, 0, 122, 0, 7); g.fill(); g.fillStyle = '#4a4845'; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fill(); g.strokeStyle = '#2c2b29'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#6a6763'; g.lineWidth = 7; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (Math.hypot(i, j) < 4.3) { g.strokeRect(i * 20 - 6, j * 20 - 6, 12, 12); } g.fillStyle = '#1d1c1b'; g.fillRect(-12, -88, 24, 10); g.fillRect(-12, 78, 24, 10); g.restore();
  // vpust
  g.fillStyle = '#5a5855'; g.fillRect(390, 6, 244, 148); g.fillStyle = '#131312'; for (let i = 0; i < 9; i++) g.fillRect(404 + i * 25, 18, 14, 124); g.fillStyle = '#5a5855'; g.fillRect(396, 74, 232, 10);
  // záplaty
  for (const [x, y] of [[0, 256], [256, 256]]) { g.save(); g.translate(x + 128, y + 128); g.fillStyle = x ? 'rgba(52,52,53,.80)' : 'rgba(70,69,68,.72)'; g.beginPath(); const n = 26; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2, k = Math.min(1 / Math.max(Math.abs(Math.cos(t)), 1e-3), 1 / Math.max(Math.abs(Math.sin(t)), 1e-3)); const q = 108 * Math.min(k, 1.22) + r.range(-5, 5); g.lineTo(Math.cos(t) * q, Math.sin(t) * q); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(20,20,20,.75)'; g.lineWidth = 5; g.stroke(); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r.chance(0.5) ? '150,148,142' : '15,15,15'},${r.range(0.05, 0.3)})`; g.fillRect(r.range(-112, 112), r.range(-112, 112), 2, 2); } g.restore(); }
  // zaliate praskliny
  g.lineCap = 'round'; for (let k = 0; k < 5; k++) { let x = 516, y = 280 + k * 50 + r.range(-10, 10); g.strokeStyle = `rgba(44,42,40,${r.range(0.5, 0.8)})`; g.lineWidth = r.range(1.4, 3.4); g.beginPath(); g.moveTo(x, y); while (x < 1016) { x += r.range(9, 24); y += r.range(-11, 11); g.lineTo(Math.min(x, 1018), y); if (r.chance(0.12)) { const sx = x, sy = y; for (let q = 0; q < 4; q++) g.lineTo(sx + q * 8, sy + r.range(-9, 9) + q * r.range(-9, 9)); g.moveTo(sx, sy); } } g.stroke(); }
  // olej, mäkká škvrna, šmyk
  const rad = (x: number, y: number, R: number, a: number, col: string) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.6, `rgba(${col},${a * 0.45})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); };
  for (let i = 0; i < 14; i++) rad(736 + r.range(-50, 50), 96 + r.range(-50, 50), r.range(12, 42), 0.35, '18,17,16'); rad(928, 96, 94, 0.95, '0,0,0');
  for (let x = 0; x < 128; x++) { const e = Math.min(1, Math.min(x, 127 - x) / 30); for (let y = 0; y < 128; y += 2) { g.fillStyle = `rgba(14,14,14,${e * r.range(0.35, 0.8)})`; g.fillRect(x, 128 + y, 1, 2); } }
  // sieťové praskliny
  g.strokeStyle = 'rgba(35,33,31,.55)'; for (let i = 0; i < 90; i++) { let x = r.range(20, 490), y = 512 + r.range(20, 490); g.lineWidth = r.range(0.8, 2.2); g.beginPath(); g.moveTo(x, y); let a = r.range(0, 6.28); for (let k = 0; k < 8; k++) { a += r.range(-0.9, 0.9); x += Math.cos(a) * r.range(6, 20); y += Math.sin(a) * r.range(6, 20); if (x < 4 || x > 506 || y < 516 || y > 1018) break; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 260; i++) { const a = r.range(0, 6.28), d = 240 * Math.sqrt(r()); g.save(); g.translate(768 + Math.cos(a) * d, 768 + Math.sin(a) * d); g.rotate(r.range(0, 6.28)); g.fillStyle = r.pick(['#7a5a2c', '#8f7436', '#5d4a28', '#6f6a35', '#a08244']); g.beginPath(); g.ellipse(0, 0, r.range(4, 9), r.range(2, 5), 0, 0, 7); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
