import * as THREE from 'three';
import { loadTex, zahod } from '../core/assets';
import { HJ, VODY, dnoSiet, jazBox, loadJaz, odBrehu } from '../core/jaz';
import type { GeoBuf } from '../core/geobuf';
import { patched } from '../gfx/mat';

/** Slnečné jazerá a Váh: hladina s farbou z leteckej snímky, piesčité dno a pohľad spod vody. Každá voda má vlastný raster, preto aj vlastný materiál. */
/** odtieň a zákal: jazerá sú číre, Váh je zelenohnedý a na dno v ňom nevidno */
const ODT = [[1, 1, 1, 0.62], [1.12, 0.92, 0.55, 2.4]];
const UV = VODY.map((v, i) => ({ uJazM: { value: new THREE.Vector4(...ODT[i]) }, uJaz: { value: null as any }, uJazC: { value: null as any }, uJazX: { value: new THREE.Vector4(v.x0, v.z0, 1 / (v.w * v.r), 1 / (v.h * v.r)) } }));
export async function loadJazero() {
  await loadJaz(); await Promise.all(VODY.map(async (v, i) => { UV[i].uJazC.value = await loadTex('data/' + v.subor + '_f.webp'); const t = new THREE.DataTexture(v.rg!, v.w, v.h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; UV[i].uJaz.value = zahod(t); v.rg = null; }));
}
/** hĺbka v shaderi: ten istý vzorec ako v core/jaz.ts, bez jám po ťažbe */
const HLB = `uniform sampler2D uJaz, uJazC; uniform vec4 uJazX, uJazM; vec4 jazero( vec2 p, out float jd ) { vec2 u = ( p - uJazX.xy ) * uJazX.zw; vec4 r = texture2D( uJaz, u ); jd = r.r * 63.75;
  float a = .04 + min( jd, 13. ) * .085 + smoothstep( 13., 62., jd ) * 5., b = .22 + min( jd, 6. ) * .27 + smoothstep( 6., 58., jd ) * 5.2; vec3 c = texture2D( uJazC, u ).rgb; return vec4( c * c * uJazM.rgb, mix( b, a, r.g ) ); }`;
/** svetelné vlnky na dne */
const KAUST = `float kaust( vec2 p, float t ) { float a = texture2D( uNoise, p * .11 + vec2( t * .013, t * .009 ) ).r, b = texture2D( uNoise, p * .145 - vec2( t * .011, - t * .014 ) ).g; return pow( clamp( 1. - abs( a - b ) * 5.2, 0., 1. ), 3. ); }`;

export function hladinaMat(k = 0) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0, transparent: true, side: THREE.DoubleSide });
  return patched(m, 'jazero', (s) => { Object.assign(s.uniforms, UV[k]); s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\nuniform sampler2D uNoise; uniform float uTime, uDay; float jzP, jzS; ${HLB}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
  { float jd; vec4 j = jazero( vWPos.xz, jd ); float h = j.a; jzS = step( vWPos.y, cameraPosition.y ); vec2 p = vWPos.xz; float n = texture2D( uNoise, p * .19 + vec2( uTime * .011, - uTime * .008 ) ).g;
    vec3 hl = j.rgb * vec3( .34, .5, .52 ); vec3 c = mix( j.rgb * 1.12 + vec3( .006, .02, .016 ), hl, smoothstep( .2, 4.2, h ) ); float a = 1. - exp( - h * uJazM.w );
    /* tenká pena, ktorú vlnky nechávajú na brehu */ jzP = smoothstep( .62, .1, abs( jd - .55 - .42 * sin( uTime * .75 + n * 9. + p.x * .05 ) ) ) * smoothstep( .38, .62, n + .12 * sin( p.x * .7 + p.y * .9 ) ) * .55;
    diffuseColor.rgb = mix( c, vec3( .72, .78, .76 ), jzP ); diffuseColor.a = clamp( max( a * .97, jzP * .8 ), .04, .97 ); }`)
    .replace('#include <normal_fragment_maps>', `{ vec2 p = vWPos.xz; float t = uTime, d = length( vViewPosition ); vec2 a = ( texture2D( uNoise, p * .035 + vec2( t * .007, t * .005 ) ).rg - .5 ) * 1.1 + ( texture2D( uNoise, p * .15 - vec2( t * .016, - t * .011 ) ).ba - .5 ) * 1.1 + ( texture2D( uNoise, p * .53 + vec2( - t * .034, t * .026 ) ).rg - .5 ) * .8 * exp( - d * .022 ); float f = .2 / ( 1. + d * .014 ); normal = normalize( mat3( viewMatrix ) * normalize( vec3( a.x * f, 1., a.y * f ) ) ); if ( jzS < .5 ) normal = - normal; }`)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
  { vec3 Rw = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix ); float h = texture2D( uNoise, vWPos.xz * .013 ).r, k = 1. - smoothstep( .03 + h * .05, .1 + h * .12, Rw.y );
  #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
    radiance = textureLod( envMap, envMapRotation * normalize( vec3( Rw.x, max( Rw.y, .0 ) + .2 * exp( - max( Rw.y, 0. ) * 3.5 ), Rw.z ) ), roughnessToMip( material.roughness ) ).rgb * envMapIntensity;
  #endif
  radiance = mix( radiance, vec3( .13, .19, .1 ) * irradiance * .42, k * .7 ) * jzS; }`)
    .replace('#include <opaque_fragment>', `{ float ct = clamp( dot( normal, normalize( vViewPosition ) ), 0., 1. ), fr = pow( 1. - ct, 4. ); diffuseColor.a = mix( diffuseColor.a, .97, fr * jzS );
    if ( jzS < .5 ) { /* spod hladiny: nad hlavou svetlý kruh oblohy, šikmo sa hladina leskne ako zrkadlo */ float w = smoothstep( .58, .74, ct ), l = mix( .05, 1., uDay ); outgoingLight = mix( vec3( .012, .085, .09 ), vec3( .16, .42, .4 ), w ) * l * 1.5 + kau0( vWPos.xz ) * .12 * l; /* mimo kruhu nesmie presvitať obloha ani stromy na brehu */ diffuseColor.a = mix( 1., .5, w ); }
  #ifdef USE_FOG
    /* svetlomety a lampy na hladine: tlmený kužeľ a lesk na vlnkách */ else if ( uLampXf.w > 0. ) { vec3 lm = texture2D( uLampMap, ( vWPos.xz - uLampXf.xy ) * vec2( uLampXf.z, - uLampXf.z ) + .5 ).rgb * uLampXf.w; outgoingLight += lm * ( vec3( .05, .082, .08 ) + vec3( .5, .52, .46 ) * kau0( vWPos.xz * 1.7 ) ); }
  #endif
  }\n#include <opaque_fragment>`)
    .replace('void main() {', `${KAUST} float kau0( vec2 p ) { return kaust( p, uTime ); }\nvoid main() {`); }) as THREE.MeshStandardMaterial;
}
export function dnoMat(k = 0) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  return patched(m, 'dno', (s) => { Object.assign(s.uniforms, UV[k]); s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\nuniform sampler2D uNoise; uniform float uTime, uDay; ${HLB} ${KAUST}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
  { float jd; vec4 j = jazero( vWPos.xz, jd ); float h = max( ${(HJ).toFixed(2)} - vWPos.y, 0. ); vec2 p = vWPos.xz; float n = texture2D( uNoise, p * .021 ).r, n2 = texture2D( uNoise, p * .13 ).b, n3 = texture2D( uNoise, p * .9 ).g;
    float ry = sin( p.x * 5.1 + p.y * 2.3 + n2 * 9. ) * .5 + .5; vec3 pie = vec3( .37, .33, .22 ) * ( .82 + .3 * n3 + .1 * ry * smoothstep( 3., .6, h ) ), rias = vec3( .075, .12, .04 ) * ( .6 + n3 );
    /* riasy a bahno: v hĺbke a mimo pláží viac */ float z = smoothstep( .44, .66, n + .22 * ( n2 - .5 ) + smoothstep( 1.4, 6.5, h ) * .3 - .1 ); diffuseColor.rgb = mix( pie, rias, z * .8 );
    float zk = smoothstep( .7, 2.4, uJazM.w ); vec3 ut = exp( - h * mix( vec3( .30, .075, .09 ), vec3( 1., .8, 1.3 ), zk ) ); diffuseColor.rgb *= ut * ( 1. + kaust( p, uTime ) * 1.1 * uDay * exp( - h * .28 ) * ( 1. - zk * .85 ) ) * mix( vec3( 1. ), vec3( .62, .6, .5 ), zk ); }`)
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = 0.; material.specularColorBlended *= .1;'); }) as THREE.MeshStandardMaterial;
}
/** dno jedného bloku do spoločného bufferu */
export const dnoBuf = (cx: number, cz: number, b: GeoBuf, ox: number, oz: number) => dnoSiet(cx, cz, b, ox, oz);
/** je bod pod hladinou veľkého jazera? */
export const podVodou = (x: number, y: number, z: number) => y < HJ - 0.02 && jazBox(x, z) && odBrehu(x, z) > 0.4;
