import * as THREE from 'three';
import { G } from './shaders';
import { clamp, lerp, smooth } from '../core/util';

const FRAG = `
uniform sampler2D uNoise; uniform vec3 uZen, uMid, uHor, uSunDir, uSunCol, uGnd, uMoonDir; uniform vec4 uCld, uPod; uniform float uTime, uNight, uEnv, uDay; varying vec3 vD;
float h2( vec3 p ) { p = fract( p * .3183099 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float dens( vec2 p ) { float a = texture2D( uNoise, p * .085 ).r, b = texture2D( uNoise, p * .27 + .4 ).g, c = texture2D( uNoise, p * .9 + .1 ).b; float n = a * .62 + b * .28 + c * .12; return smoothstep( 1.02 - uCld.x * .72, 1.24 - uCld.x * .72, n + .22 ); }
void main() {
  vec3 d = normalize( vD ); float h = max( d.y, 0. ), mu = max( dot( d, uSunDir ), 0. );
  float vis = uDay * ( 1. - uEnv ), hz = smoothstep( .16, .0, h ); // viditeľná obloha má vlastnú expozíciu, svetlo z nej ostáva
  vec3 c = mix( uHor, uMid, smoothstep( 0., .20, h ) ); c = mix( c, uZen, smoothstep( .10, mix( .78, .52, vis ), h ) ); c *= mix( vec3( 1. ), mix( vec3( .70, .97, 1.30 ), vec3( .52, .74, .86 ), hz ), vis * ( 1. - uCld.y ) ) * mix( 1., .72, vis * uCld.y );
  c += uSunCol * ( .055 * pow( mu, 7. ) + .10 * pow( mu, 60. ) ) * ( 1. - .85 * uCld.y );
  if ( uEnv < .5 ) c += uSunCol * ( smoothstep( .99985, .99995, dot( d, uSunDir ) ) * 60. + pow( mu, 1400. ) * 2.2 ) * ( 1. - uCld.y );
  if ( d.y > -.01 ) {
    vec2 p = d.xz / ( h + .11 ); vec2 w = vec2( uTime * .0022, uTime * .0009 );
    // riasy (cirrus)
    vec2 q = mat2( .82, .57, -.57, .82 ) * p; q += ( texture2D( uNoise, p * .05 ).rg - .5 ) * 1.6; float n = texture2D( uNoise, q * vec2( .045, .26 ) + w * .15 ).r * .55 + texture2D( uNoise, q * vec2( .11, .62 ) ).g * .3 + texture2D( uNoise, q * .55 ).b * .2;
    float ci = smoothstep( .50, .92, n ) * uCld.z * smoothstep( .02, .16, h );
    vec3 cl = mix( uHor * 1.5, vec3( 1.02, 1.03, 1.06 ) * dot( uSunCol, vec3( .27 ) ) + uZen * .5, smoothstep( 0., .35, h ) ); cl *= mix( 1., .30, vis );
    c = mix( c, cl, ci * mix( .62, .5, vis ) );
    // kondenzačné stopy
    for ( int i = 0; i < 4; i ++ ) { float f = float( i ); float an = .5 + f * .83; vec2 t = vec2( cos( an ), sin( an ) ), nn = vec2( - t.y, t.x ); float o = dot( p, nn ) - ( sin( f * 5.1 ) * 1.6 + .5 ) - ( texture2D( uNoise, vec2( dot( p, t ) * .05, f * .2 ) ).r - .5 ) * .10; float al = dot( p, t ) - uTime * .012 + f * 1.7; float wd = ( .0035 + .020 * smoothstep( 0., -5., al ) ) * ( .35 + .65 * smoothstep( .9, 2.6, length( p ) ) ); float k = exp( - o * o / ( wd * wd ) ) * smoothstep( .0, -.05, al ) * smoothstep( -9., -2., al ) * ( .55 + .6 * texture2D( uNoise, p * .8 ).g ); c = mix( c, cl * 1.08, clamp( k, 0., 1. ) * .55 * uCld.w * smoothstep( .05, .2, h ) ); }
    // kopy
    if ( uCld.x > .01 ) {
      vec2 pc = p * 1.15 + w * 3.; float dn = dens( pc ) * smoothstep( .015, .14, h );
      if ( dn > .003 ) { float s1 = dens( pc + uSunDir.xz * .22 ), s2 = dens( pc + uSunDir.xz * .5 ); float li = exp( - ( s1 * 1.1 + s2 * .6 ) ) ; vec3 cc = uSunCol * ( .10 + .23 * li + .3 * pow( mu, 12. ) * ( 1. - dn ) ) + mix( uMid, vec3( dot( uMid, vec3( .33 ) ) ), .6 ) * .85; cc *= mix( 1., .52, vis ); cc = mix( cc, cc * .55, dn * uCld.y ); c = mix( c, mix( uHor, cc, smoothstep( 0., .25, h ) ), dn * .94 ); }
    }
    vec3 ov = mix( uHor, vec3( dot( uMid, vec3( .4 ) ) ) * ( .8 + .35 * texture2D( uNoise, p * .09 + w ).r ), .75 ); c = mix( c, ov, uCld.y * .9 );
    if ( uNight > .02 && uEnv < .5 ) { vec3 g = floor( d * 150. ) + .5; float s = h2( g ), q1 = length( d - normalize( g ) ) * 150.; c += mix( vec3( 1., .86, .7 ), vec3( .75, .87, 1. ), fract( s * 431. ) ) * step( .9955, s ) * ( .25 + 1.3 * pow( fract( s * 977. ), 3. ) ) * smoothstep( .42, .06, q1 ) * uNight * smoothstep( .02, .3, h ) * ( 1. - uCld.y ) * ( .6 + .4 * sin( uTime * 3. + s * 900. ) ); float m = dot( d, uMoonDir ); c += vec3( .95, .97, 1. ) * smoothstep( .99990, .99994, m ) * 2.4 * uNight + vec3( .10, .13, .2 ) * pow( max( m, 0. ), 240. ) * .4 * uNight; }
  }
  if ( uEnv > .5 ) { // obzor pre odrazy: domy a stromy, pod ním zem
    float az = atan( d.z, d.x ); float sk = .05 + .10 * texture2D( uNoise, vec2( az * .7, .3 ) ).r + .05 * step( .5, fract( az * 5.3 ) ) * texture2D( uNoise, vec2( floor( az * 5.3 ) * .13, .7 ) ).g; vec3 hc = mix( vec3( .045, .07, .03 ), vec3( .30, .27, .22 ), step( .52, texture2D( uNoise, vec2( floor( az * 5.3 ) * .173, .1 ) ).b ) ) * ( dot( uMid, vec3( .5 ) ) + dot( uSunCol, vec3( .09 ) ) );
    c = mix( c, hc, smoothstep( sk + .012, sk - .012, d.y ) ); c = mix( c, uGnd, smoothstep( .0, -.03, d.y ) ); c += vec3( .017, .024, .042 ) * uNight * ( .45 + .55 * smoothstep( -.2, .5, d.y ) ); // mesačná noc: tma, v ktorej sa ešte dá hrať
  } else if ( d.y < 0. ) c = mix( uHor, uGnd, smoothstep( 0., -.12, d.y ) );
  if ( uPod.w > 0. ) c = mix( uPod.rgb, c, smoothstep( .42, .72, d.y ) ); // pod hladinou: šikmo vidno len zákal, obloha iba nad hlavou
  gl_FragColor = vec4( max( c, 0. ), 1. );
}`;

type K = { a: number; zen: number[]; mid: number[]; hor: number[]; sun: number[]; amb: number; ex: number };
// výška slnka v stupňoch -> farby (lineárne HDR)
const KEYS: K[] = [
  { a: -18, zen: [0.0012, 0.002, 0.0055], mid: [0.002, 0.003, 0.008], hor: [0.009, 0.0095, 0.013], sun: [0.03, 0.04, 0.07], amb: 1, ex: 3.1 },
  { a: -7, zen: [0.006, 0.011, 0.034], mid: [0.018, 0.024, 0.058], hor: [0.095, 0.065, 0.07], sun: [0.03, 0.04, 0.07], amb: 1, ex: 2.5 },
  { a: -1, zen: [0.028, 0.055, 0.15], mid: [0.12, 0.14, 0.24], hor: [0.62, 0.33, 0.20], sun: [0.35, 0.14, 0.05], amb: 1, ex: 1.75 },
  { a: 6, zen: [0.055, 0.12, 0.31], mid: [0.22, 0.29, 0.44], hor: [0.92, 0.66, 0.42], sun: [2.6, 1.45, 0.66], amb: 1, ex: 1.25 },
  { a: 18, zen: [0.10, 0.215, 0.49], mid: [0.25, 0.41, 0.69], hor: [0.66, 0.74, 0.84], sun: [3.9, 3.0, 2.1], amb: 1, ex: 1.05 },
  { a: 40, zen: [0.105, 0.235, 0.53], mid: [0.25, 0.43, 0.75], hor: [0.60, 0.73, 0.90], sun: [4.5, 4.05, 3.45], amb: 1, ex: 1 },
  { a: 70, zen: [0.10, 0.23, 0.52], mid: [0.245, 0.425, 0.75], hor: [0.59, 0.72, 0.90], sun: [4.7, 4.35, 3.85], amb: 1, ex: 0.97 },
];
export interface Weather { cloud: number; over: number; cirrus: number; trail: number; rain: number; fog: number }
export const WEATHER: Record<string, Weather> = {
  jasno: { cloud: 0.0, over: 0, cirrus: 0.5, trail: 1, rain: 0, fog: 1 }, polojasno: { cloud: 0.5, over: 0.05, cirrus: 0.5, trail: 0.5, rain: 0, fog: 1.15 }, oblacno: { cloud: 0.78, over: 0.45, cirrus: 0.2, trail: 0, rain: 0, fog: 1.5 }, dazd: { cloud: 0.9, over: 0.96, cirrus: 0, trail: 0, rain: 1, fog: 3.2 }, hmla: { cloud: 0.3, over: 0.85, cirrus: 0, trail: 0, rain: 0, fog: 16 },
};
const PRACH = new THREE.Color();
export class Sky {
  mesh: THREE.Mesh; envScene = new THREE.Scene(); hour = 10; w: Weather = { ...WEATHER.jasno }; target: Weather = WEATHER.jasno; exposure = 1; sunLight = new THREE.Color(); lightDir = new THREE.Vector3(); alt = 45; /** čierny prach z haldy, 0 až 1: zakryje všetko, čo je ďalej než pár metrov */ prach = 0; env: THREE.WebGLRenderTarget | null = null; flash = 0; /** úplnok: koľkokrát silnejšie svieti mesiac, mení to misia */ mesiac = 1; /** pod zemou: bez slnka, mesiaca a oblohy */ under = false; /** ako hlboko pod hladinou jazera je kamera; 0 = nad vodou */ voda = 0;
  private pm: THREE.PMREMGenerator; private envT = 0; private envKey = ''; private envA = 99;
  U: any;
  constructor(private r: THREE.WebGLRenderer) {
    const col = () => ({ value: new THREE.Color() });
    this.U = { uNoise: G.uNoise, uZen: col(), uMid: col(), uHor: col(), uSunCol: col(), uGnd: col(), uSunDir: G.uSunDir, uMoonDir: { value: new THREE.Vector3(-0.5, 0.6, 0.4).normalize() }, uCld: { value: new THREE.Vector4() }, uTime: G.uTime, uNight: G.uNight, uDay: G.uDay, uEnv: { value: 0 }, uPod: { value: new THREE.Vector4(0, 0, 0, 0) } };
    const VS = 'varying vec3 vD; void main() { vD = ( modelMatrix * vec4( position, 0. ) ).xyz; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * vD, 1. ); gl_Position = p.xyww; }';
    const geo = new THREE.SphereGeometry(10, 48, 32), mk = (env: number) => { const m = new THREE.ShaderMaterial({ uniforms: { ...this.U, uEnv: { value: env }, ...(env ? { uPod: { value: new THREE.Vector4(0, 0, 0, 0) } /* svetlo oblohy sa počíta vždy ako nad vodou; bez núl by štvrtá zložka bola 1 a tiene by sčerneli */ } : {}) }, vertexShader: VS, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, depthTest: env ? false : true, depthFunc: THREE.LessEqualDepth, fog: false }); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'sky'; return m; };
    this.mesh = new THREE.Mesh(geo, mk(0)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 900; const e = new THREE.Mesh(geo, mk(1)); e.frustumCulled = false; this.envScene.add(e); this.pm = new THREE.PMREMGenerator(r);
  }
  /** hour 0..24 */
  update(dt: number, scene: THREE.Scene, force = false) {
    for (const k in this.w) (this.w as any)[k] = lerp((this.w as any)[k], (this.target as any)[k], force ? 1 : 1 - Math.exp(-dt * 0.12));
    const w = this.w, t = ((this.hour - 12.9) / 24) * Math.PI * 2, lat = 0.8413, dec = 0.21; // koniec apríla, 48.2° s. š.
    const sa = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(t), alt = Math.asin(sa), az = Math.atan2(-Math.cos(dec) * Math.sin(t), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(t));
    this.alt = (alt * 180) / Math.PI; const dir = G.uSunDir.value.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].a < this.alt) i++; const A = KEYS[i], B = KEYS[i + 1], f = clamp((this.alt - A.a) / (B.a - A.a)), mix = (k: 'zen' | 'mid' | 'hor' | 'sun', c: THREE.Color, m = 1) => c.setRGB(lerp(A[k][0], B[k][0], f) * m, lerp(A[k][1], B[k][1], f) * m, lerp(A[k][2], B[k][2], f) * m);
    const U = this.U, g = 1 - 0.5 * w.over; mix('zen', U.uZen.value, g); mix('mid', U.uMid.value, g); mix('hor', U.uHor.value, 1 - 0.35 * w.over); mix('sun', this.sunLight, 1 - 0.93 * w.over); mix('sun', U.uSunCol.value, 1);
    const grey = (c: THREE.Color, k: number) => { const l = c.r * 0.3 + c.g * 0.5 + c.b * 0.2; c.r = lerp(c.r, l, k); c.g = lerp(c.g, l, k); c.b = lerp(c.b, l * 1.04, k); }; grey(U.uZen.value, w.over * 0.9); grey(U.uMid.value, w.over * 0.9); grey(U.uHor.value, w.over * 0.75);
    if (this.flash > 0) { U.uMid.value.addScalar(this.flash * 0.8); U.uHor.value.addScalar(this.flash * 0.6); this.flash = Math.max(0, this.flash - dt * 5); }
    const night = 1 - smooth(-7, 2, this.alt); G.uNight.value = night; const dayK = (G.uDay.value = smooth(-3, 9, this.alt)); const moon = this.alt < -3.5; this.lightDir.copy(moon ? U.uMoonDir.value : dir); if (moon) this.sunLight.setRGB(0.19, 0.25, 0.4).multiplyScalar((1 - 0.85 * w.over) * this.mesiac); else if (this.alt < 1) this.sunLight.multiplyScalar(smooth(-3.5, 1, this.alt)); if (!moon) this.lightDir.y = Math.max(this.lightDir.y, 0.045); this.lightDir.normalize();
    G.uSunCol.value.copy(this.sunLight); U.uCld.value.set(w.cloud, w.over, w.cirrus, w.trail);
    const day = Math.max(0.02, sa); U.uGnd.value.setRGB(0.10, 0.10, 0.07).multiplyScalar(day * 1.35 * (1 - 0.4 * w.over)).add(new THREE.Color(U.uMid.value).multiplyScalar(0.1));
    G.uFogCol.value.copy(U.uHor.value).lerp(U.uMid.value, 0.45).multiplyScalar(0.92 * (1 - 0.34 * dayK)); G.uFogSun.value.copy(U.uHor.value).lerp(this.sunLight, 0.22).multiplyScalar(1 - 0.34 * dayK); G.uFogP.value.x = 0.00021 * w.fog * (1 + 0.8 * (1 - smooth(0, 20, this.alt)));
    if (this.prach > 0.002) { const k = this.prach, s = 0.02 + 0.98 * dayK, q = 1 - (1 - k) * (1 - k); PRACH.setRGB(0.046 * s, 0.046 * s, 0.047 * s); for (const c of [U.uZen.value, U.uMid.value, U.uHor.value, U.uSunCol.value, G.uFogCol.value, G.uFogSun.value]) (c as THREE.Color).lerp(PRACH, q); U.uCld.value.multiplyScalar(1 - q); this.sunLight.multiplyScalar(1 - 0.75 * k); G.uFogP.value.x = lerp(G.uFogP.value.x, 0.1, k * k); }
    this.exposure = lerp(A.ex, B.ex, f) * lerp(1, 1.35, w.over); G.uWet.value = lerp(G.uWet.value, w.rain > 0.5 ? 1 : 0, force ? 1 : 1 - Math.exp(-dt * (w.rain > 0.5 ? 0.12 : 0.03)));
    this.U.uPod.value.w = 0; if (this.voda > 0) { /* kamera je pod hladinou jazera: zelenomodrý zákal, ktorý s hĺbkou tmavne */ const d = Math.exp(-this.voda * 0.13), l = 0.05 + 0.95 * dayK; G.uFogCol.value.setRGB(0.012 + 0.03 * d, 0.075 + 0.13 * d, 0.085 + 0.12 * d).multiplyScalar(l * (0.35 + 0.65 * d)); G.uFogSun.value.copy(G.uFogCol.value).multiplyScalar(1.35); G.uFogP.value.x = 0.052 + 0.02 * night; this.sunLight.multiplyScalar(0.62 * d); this.exposure *= 1.12; { const f = G.uFogCol.value; this.U.uPod.value.set(f.r, f.g, f.b, 1); } }
    if (this.under) { this.sunLight.setRGB(0, 0, 0); G.uSunCol.value.setRGB(0, 0, 0); this.lightDir.set(0, 1, 0); G.uFogCol.value.setRGB(0.003, 0.004, 0.003); G.uFogSun.value.copy(G.uFogCol.value); G.uFogP.value.x = 0.017; this.exposure = 2.5; } this.mesh.visible = !this.under;
    const key = `${Math.round(this.alt * (this.alt < 12 && this.alt > -12 ? 1.2 : 0.35))}|${(w.over * 6) | 0}|${(w.cloud * 3) | 0}`; this.envT -= dt;
    if (force || (key !== this.envKey && (this.envT < 0 || Math.abs(this.alt - this.envA) > 5))) { /* skok v čase (misia, spánok): svetlo oblohy sa zmení hneď */ this.envKey = key; this.envT = 2.5; this.envA = this.alt; const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, 0.1, 100, { size: 128 }); scene.environment = this.env.texture; old?.dispose(); }
  }
}
