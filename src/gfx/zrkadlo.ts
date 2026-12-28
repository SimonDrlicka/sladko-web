import * as THREE from 'three';
import { G } from './shaders';
import type { Gfx } from './renderer';

/** Spätné zrkadlo: malý druhý pohľad dozadu, tónovaný rovnako ako obraz a preklopený, ako sa na zrkadlo patrí. */
const VS = `varying vec2 vP; uniform vec4 uR; uniform vec2 uS; void main() { vec2 q = position.xy; vP = q * uS; gl_Position = vec4( uR.xy + q * uR.zw, 0., 1. ); }`;
const FS = `varying vec2 vP; uniform sampler2D tM; uniform vec2 uS; uniform float uEx, uDay, uOk, uT, uDyn;
  vec3 fit( vec3 v ) { vec3 a = v * ( v + .0245786 ) - .000090537, b = v * ( .983729 * v + .4329510 ) + .238081; return a / b; }
  vec3 aces( vec3 c ) { c = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 ) * c; c = fit( c ); return clamp( mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 ) * c, 0., 1. ); }
  vec3 neutral( vec3 c ) { float x = min( c.r, min( c.g, c.b ) ), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max( c.r, max( c.g, c.b ) ); if ( p < .76 ) return c; float n = 1. - .0576 / ( p - .52 ); c *= n / p; return mix( c, vec3( n ), 1. - 1. / ( .15 * ( p - n ) + 1. ) ); }
  vec3 tm( vec3 c ) { c *= uEx; return clamp( mix( aces( c * 1.02 ), neutral( c * vec3( 1.80, 1.69, 1.48 ) ), uDay ), 0., 1. ); }
  float box( vec2 p, vec2 b, float r ) { vec2 q = abs( p ) - b + r; return length( max( q, 0. ) ) + min( max( q.x, q.y ), 0. ) - r; }
  void main() {
    float H = uS.y, ram = H * .085, d = box( vP, uS - 1., H * .42 ); if ( d > 0. ) discard; float in0 = box( vP, uS - ram, H * .36 );
    vec3 c = mix( vec3( .035, .037, .042 ), vec3( .42, .44, .48 ), smoothstep( .55, 1., ( vP.y / H ) * .9 + .2 ) * smoothstep( -ram, -ram * .2, d ) );
    if ( in0 < 0. ) { vec2 u = vP / ( uS - ram ); u *= 1. - .035 * dot( u, u ); c = tm( max( texture2D( tM, vec2( .5 - u.x * .5, .5 + u.y * .5 ) ).rgb, 0. ) ); c = pow( c, vec3( 1. / 2.2 ) ); c *= 1. - .22 * smoothstep( .55, 1.1, length( u * vec2( .92, .8 ) ) ); c += vec3( .06, .07, .08 ) * smoothstep( .35, 1., u.y - u.x * .25 );
      /* zameriavač: rohy a tenký rám, keď dodávka sedí za vláčikom */ vec2 z = abs( vP ) - vec2( H * .82, H * .62 ); float k = H * .035, e = max( z.x, z.y ), L = H * .24; float roh = step( abs( e + k ), k ) * step( - L, min( z.x, z.y ) + 0. ); c = mix( c, mix( vec3( 1. ), vec3( .25, 1., .42 ), uOk ), roh * ( .28 + .72 * uOk ) * ( .82 + .18 * sin( uT * 11. ) * uOk ) ); }
    c = mix( c, vec3( .2, .95, .38 ), uOk * .85 * step( 0., in0 ) * smoothstep( ram * .55, 0., abs( in0 - ram * .25 ) ) );
    gl_FragColor = vec4( c, uDyn * smoothstep( 0., -1.5, d ) ); }`;
export class Zrkadlo {
  cam = new THREE.PerspectiveCamera(21, 3.3, 0.3, 6500); rt = new THREE.WebGLRenderTarget(560, 170, { type: THREE.HalfFloatType, samples: 2 }); /** dodávka je na muške */ ok = 0; /** 0 = schované nad okrajom, 1 = na mieste */ k = 0; chce = true; private n = 0; private m: THREE.ShaderMaterial; private q: THREE.Mesh; private s = new THREE.Scene(); private c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** pred každou snímkou nastaví kameru; false = niet odkiaľ pozerať */ poloz: ((c: THREE.PerspectiveCamera) => boolean | void) | null = null;
  constructor(private g: Gfx) {
    this.cam.layers.enable(1); this.m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tM: { value: this.rt.texture }, uR: { value: new THREE.Vector4() }, uS: { value: new THREE.Vector2() }, uEx: { value: 1 }, uDay: { value: 1 }, uOk: { value: 0 }, uT: { value: 0 }, uDyn: { value: 1 } } });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.q.frustumCulled = false; this.s.add(this.q); g.po.add(this.krok);
  }
  private krok = (dt: number, out: Record<string, { value: any }>) => {
    this.k += (Number(this.chce) - this.k) * Math.min(1, dt * 7); if (this.k < 0.01 || !this.poloz) return; const g = this.g, r = g.r, u = this.m.uniforms; if (this.poloz(this.cam) === false) { this.k = 0; return; } this.cam.updateMatrixWorld();
    if (this.n++ % 2 === 0) { G.uEye.value.copy(this.cam.position); r.setRenderTarget(this.rt); r.setClearColor(0, 1); r.clear(); r.render(g.scene, this.cam); }
    const W = r.domElement.width, H = r.domElement.height, h = Math.min(H * 0.17, (W * 0.44) / 3.3), w = h * 3.3; u.uS.value.set(w / 2, h / 2); u.uR.value.set(0, 1 - (2 * (h / 2 + H * 0.035)) / H + (1 - this.k) * 0.6, w / W, h / H); u.uEx.value = out.uEx.value; u.uDay.value = out.uDay.value; u.uOk.value += (this.ok - u.uOk.value) * Math.min(1, dt * 12); u.uT.value += dt; u.uDyn.value = Math.min(1, this.k * 1.6) * (1 - g.fx.fade);
    r.setRenderTarget(null); r.autoClear = false; r.render(this.s, this.c); r.autoClear = true;
  };
  off() { this.g.po.delete(this.krok); this.rt.dispose(); this.m.dispose(); this.q.geometry.dispose(); }
}
