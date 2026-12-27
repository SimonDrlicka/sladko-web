import * as THREE from 'three';
import { G, noiseGLSL, tbnGLSL } from './shaders';
import { fieldU } from '../world/fields';

type Patch = (s: any) => void;
export function patched(m: THREE.Material, key: string, fn: Patch) {
  m.onBeforeCompile = (s: any) => { Object.assign(s.uniforms, G); fn(s); };
  m.customProgramCacheKey = () => key;
  return m;
}
const VTX = `attribute vec4 color; attribute vec4 ext; varying vec2 vUvM; varying vec4 vTint; flat varying vec3 vExt; varying float vAo;`;
const FRG = `uniform highp sampler2DArray uAlb, uNrm; uniform sampler2D uNoise; uniform float uScale[ 32 ], uWet, uNight, uTime; uniform vec4 uTv; varying vec2 vUvM; varying vec4 vTint; flat varying vec3 vExt; varying float vAo;`;
const vtx = (s: any, extra = '') => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VTX}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n vUvM = uv; vTint = color; vExt = ext.xyz; vAo = ext.w / 255.;${extra}`); };

/** Steny, strechy, ploty, rekvizity – všetko z jedného textúrneho poľa. */
export function uberMaterial(side: THREE.Side = THREE.FrontSide) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side });
  return patched(m, 'uber' + side, (s) => {
    vtx(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRG}\n${noiseGLSL}${tbnGLSL}\nvec4 nrmS; float wetK;`)
      .replace('#include <map_fragment>', `
        int ly = int( vExt.x + .5 ); float sc = uScale[ ly ]; vec3 uvl = vec3( vUvM.x * sc, - vUvM.y * sc, float( ly ) );
        vec3 t = texture( uAlb, uvl ).rgb; vec3 rel = t * t * 4.; nrmS = texture( uNrm, uvl );
        float mac = texture2D( uNoise, vec2( vWPos.x + vWPos.z, vWPos.y * 1.3 + vWPos.z * .7 ) * .043 ).r;
        vec3 tint = vTint.rgb * vTint.rgb; diffuseColor.rgb = tint * rel * mix( .90, 1.08, mac );
        if ( ly < 4 ) { // omietka: ostrek pri zemi, zatekanie pod odkvapom
          float d = 1. - vTint.a; float nz = texture2D( uNoise, vUvM * vec2( .21, .33 ) ).g;
          float sp = smoothstep( .85, .0, vWPos.y - nz * .55 ); diffuseColor.rgb *= mix( vec3( 1. ), vec3( .60, .56, .49 ), sp * ( .35 + d ) );
          float st = texture2D( uNoise, vUvM * vec2( .92, .040 ) + .37 ).b; diffuseColor.rgb *= 1. - ( .03 + .24 * d ) * smoothstep( .58, .95, st );
        }
        diffuseColor.rgb *= mix( .45, 1., vAo );`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp( nrmS.z * vExt.y / 128., .04, 1. );
        wetK = uWet * smoothstep( .2, .8, transformNormalByInverseViewMatrix( normalize( vNormal ), viewMatrix ).y + .35 ); diffuseColor.rgb *= 1. - .35 * wetK; roughnessFactor = mix( roughnessFactor, .28, wetK * .7 );`)
      .replace('#include <normal_fragment_maps>', `{ vec3 tn = vec3( nrmS.xy * 2. - 1., 0. ); tn.z = sqrt( max( 0., 1. - dot( tn.xy, tn.xy ) ) ); tn.xy *= 1.15; normal = normalize( cotFrame( normal, - vViewPosition, vUvM ) * tn ); }`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = vExt.z > 199.5 ? .75 : 0.;`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n { float ma = smoothstep( 134., 140., vExt.y ) * ( 1. - wetK ); material.specularF90 = mix( material.specularF90, .1, ma ); material.specularColorBlended *= mix( 1., .3, ma ); } // drsnosť nad 140: hlina, štrk a lúženec proti slnku nezbelejú')
      .replace('#include <emissivemap_fragment>', `if ( vExt.z > 99.5 && vExt.z < 100.5 ) totalEmissiveRadiance += tint * uNight * 14.;\n if ( vExt.z > 100.5 && vExt.z < 101.5 ) totalEmissiveRadiance += tint * 5.;\n if ( vExt.z > 101.5 && vExt.z < 102.5 ) totalEmissiveRadiance += tint * mix( .85, .3, uNight ); /* biely podhľad: svetlo odrazené od zeme */`);
  }) as THREE.MeshStandardMaterial;
}

/** Fasádny atlas: okná, dvere, brány, tabule. maskTex: R sklo, G drsnosť, B svieti v noci. */
export function atlasMaterial(map: THREE.Texture, mask: THREE.Texture, opts: { alpha?: boolean; side?: THREE.Side } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: opts.side ?? THREE.FrontSide, alphaTest: opts.alpha ? 0.42 : 0, alphaToCoverage: !!opts.alpha });
  const U = { uMap2: { value: map }, uMask: { value: mask } };
  return patched(m, 'atlas' + (opts.alpha ? 'A' : '') + (opts.side ?? 0), (s) => {
    Object.assign(s.uniforms, U); vtx(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRG}\nuniform sampler2D uMap2, uMask; vec4 msk;`)
      .replace('#include <map_fragment>', `vec4 t = texture2D( uMap2, vUvM ); msk = texture2D( uMask, vUvM ); t.rgb = pow( t.rgb, vec3( 2.2 ) ); vec3 tint = vTint.rgb * vTint.rgb; diffuseColor.rgb = t.rgb * mix( tint, vec3( 1. ), msk.r ) * mix( .5, 1., vAo ); ${opts.alpha ? 'diffuseColor.a = t.a;' : ''}`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix( clamp( msk.g, .1, 1. ), .06, msk.r );`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = msk.r * .55;`)
      .replace('#include <normal_fragment_maps>', `if ( msk.r > .1 ) { float h = vExt.z * .0246; normal = normalize( normal + vec3( sin( h * 7. ), cos( h * 11. ), 0. ) * .012 ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb + .09, msk.r ); }`)
      .replace('#include <emissivemap_fragment>', `
        float hz = vExt.z / 255., okno = step( .5, vExt.y ), lit = max( step( hz, uNight * .52 ), step( hz, uTv.w ) * uNight ) * okno + step( 253.5, vExt.z ) * uNight; vec3 warm = mix( vec3( 1., .62, .28 ), vec3( .85, .92, 1. ), step( .8, fract( vExt.z * .137 ) ) );
        vec3 svit = mix( warm * lit, mix( vec3( .07, .2, .8 ), vec3( .26, .4, .8 ), uTv.z ) * uTv.y * ( .6 + .5 * fract( vExt.z * .271 ) ), okno * step( hz, uTv.x ) * step( uTv.w, hz ) * uNight );
        totalEmissiveRadiance += msk.b * svit * ( t.rgb * 1.6 + .16 ) * 2.6;`);
  }) as THREE.MeshStandardMaterial;
}

export interface Region { tex: THREE.Texture; x0: number; z0: number; w: number; h: number }
const CLS = `
  float gs = base.r + base.g + base.b + 1e-4, gex = ( 2. * base.g - base.r - base.b ) / gs, gL = gs / 3.;`;
/** Terén: vyčistená ortofotomapa ako farba + detailné textúry podľa jej odtieňa. */
export function groundMaterial(world: Region, reg?: Region, fld: typeof fieldU = fieldU) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  const U: any = { uMapW: { value: world.tex }, uXfW: { value: new THREE.Vector4(world.x0, world.z0, 1 / world.w, 1 / world.h) } };
  if (reg) { U.uMapR = { value: reg.tex }; U.uXfR = { value: new THREE.Vector4(reg.x0, reg.z0, 1 / reg.w, 1 / reg.h) }; m.userData.reg = U; }
  return patched(m, 'ground' + (reg ? 1 : 0), (s) => {
    Object.assign(s.uniforms, U, fld);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform highp sampler2DArray uAlb, uNrm; uniform sampler2D uNoise, uMapW, uFld; uniform vec4 uXfW, uXfF; uniform float uWet; ${reg ? 'uniform sampler2D uMapR; uniform vec4 uXfR;' : ''}
      vec3 gN; float gR; ${tbnGLSL}
      vec3 det( vec2 p, float l, vec2 dx, vec2 dy ) { vec3 t = textureGrad( uAlb, vec3( p, l ), dx, dy ).rgb; return t * t * 4.; }`)
      .replace('#include <map_fragment>', `
        vec2 wp = vWPos.xz; vec3 base = texture2D( uMapW, ( wp - uXfW.xy ) * uXfW.zw ).rgb; base *= base;
        ${reg ? `vec2 ur = ( wp - uXfR.xy ) * uXfR.zw; vec3 br = texture2D( uMapR, ur ).rgb; br *= br; vec2 ed = min( ur, 1. - ur ); base = mix( base, br, smoothstep( 0., .03, min( ed.x, ed.y ) ) );` : ''}
        ${CLS}
        vec4 nz = texture2D( uNoise, wp * .011 ), n2 = texture2D( uNoise, wp * .083 );
        float dist = length( vViewPosition ), fd = 1. - smoothstep( 60., 260., dist ), fn = 1. - smoothstep( 14., 70., dist );
        float wg = smoothstep( .015, .15, gex + ( n2.r - .5 ) * .13 ), wv = ( 1. - wg ) * smoothstep( .20, .36, gL ), wsl = 1. - wg - wv;
        vec2 dx = dFdx( wp ), dy = dFdy( wp ); vec3 d = vec3( 0. ), nn = vec3( 0. );
        if ( wg > .02 ) { vec3 a = det( wp / 2.6, 20., dx / 2.6, dy / 2.6 ), b = det( wp.yx / 6.7 + .3, 21., dx.yx / 6.7, dy.yx / 6.7 ); d += wg * mix( a, a * .45 + b * .55, .45 + .4 * n2.g ); if ( fn > 0. ) nn += wg * textureGrad( uNrm, vec3( wp / 2.6, 20. ), dx / 2.6, dy / 2.6 ).xyz; }
        if ( wsl > .02 ) { d += wsl * det( wp / 3., 22., dx / 3., dy / 3. ); if ( fn > 0. ) nn += wsl * textureGrad( uNrm, vec3( wp / 3., 22. ), dx / 3., dy / 3. ).xyz; }
        if ( wv > .02 ) { d += wv * det( wp / 1.7, 23., dx / 1.7, dy / 1.7 ); if ( fn > 0. ) nn += wv * textureGrad( uNrm, vec3( wp / 1.7, 23. ), dx / 1.7, dy / 1.7 ).xyz; }
        d /= max( wg + wsl + wv, .01 );
        gN = mix( vec3( 0., 0., 1. ), vec3( nn.xy * 2. - 1., 1. ), fn );
        vec3 mean = base * .70; mean = mix( vec3( dot( mean, vec3( .33 ) ) ), mean, 1. - .10 * wg );
        mean *= mix( 1., gL > .17 ? ( .17 + ( gL - .17 ) * .3 ) / gL : 1., wg ); // vyschnutý trávnik je na ortofotomape presvetlený
        { float q = 1. - wg, b = smoothstep( .20, .42, gL ); mean *= mix( 1., gL > .22 ? ( .22 + ( gL - .22 ) * .38 ) / gL : 1., q ); mean = mix( mean, vec3( dot( mean, vec3( .33 ) ) ) * vec3( 1.03, 1., .90 ), q * b * .7 ); } // svetlé okraje ciest na snímke nie sú žltá tráva
        mean *= mix( vec3( 1. ), vec3( 1.0, .99, .52 ), wg ); // suchšie a zelenšie fľaky v tráve
        mean = mix( mean, dot( mean, vec3( .3, .6, .1 ) ) * vec3( .84, 1.03, .36 ), wg * ( 1. - smoothstep( .10, .25, gex ) ) * .75 ); // tráva s farbou vozovky zo snímky ostane zelená
        mean = mix( mean, mean * mix( vec3( 1.28, 1.08, .8 ), vec3( .82, .98, .9 ), nz.r ), wg * .8 );
        diffuseColor.rgb = mean * mix( vec3( 1. ), d, fd ) * mix( .85, 1.12, nz.g );
        gR = .95;
        vec4 fm = texture2D( uFld, ( wp - uXfF.xy ) * uXfF.zw ); float ff = min( fm.r, fm.g ); fm.rg -= ff; float fsum = fm.r + fm.g + fm.b + ff; // ff = lesná pôda
        if ( fsum > .04 ) { // pole: ornica, ozimina alebo repka v riadkoch
          float on = smoothstep( .36, .64, fsum + ( n2.a - .5 ) * .7 * fsum ), an = texelFetch( uFld, ivec2( ( wp - uXfF.xy ) * .25 ), 0 ).a * 3.14159; vec2 dr = vec2( cos( an ), sin( an ) ), ac = vec2( - dr.y, dr.x ); float u = dot( wp, ac ) + ( nz.b - .5 ) * .8;
          float k0 = 1. - smoothstep( 5., 16., dist ), k1 = 1. - smoothstep( 14., 60., dist ), k2 = 1. - smoothstep( 90., 420., dist ), t = abs( mod( u, 24. ) - 12. ), tr = smoothstep( .5, .22, abs( t - .95 ) ) * k2; vec3 ws = fm.rgb / fsum; ff /= fsum;
          vec3 clod = det( wp / 2.3, 22., dx / 2.3, dy / 2.3 ), gd = det( wp / 1.5, 20., dx / 1.5, dy / 1.5 );
          vec3 so = vec3( .305, .228, .152 ) * mix( .84, 1.14, nz.r ) * mix( .9, 1.08, n2.g ) * mix( vec3( 1. ), clod, .8 * fd ) * ( 1. + .14 * sin( u * 8.38 ) * k1 + .055 * sin( u * 1.9 + nz.g * 2. ) * k2 );
          vec3 wh = vec3( .088, .158, .020 ) * mix( .78, 1.2, nz.r ) * mix( vec3( 1. ), gd, .75 * fd ) * ( 1. + .22 * sin( u * 41.9 ) * k0 ), rp = vec3( .50, .395, .018 ) * mix( .84, 1.1, nz.g ) * mix( vec3( 1. ), gd, .4 * fd );
          wh = mix( wh, so * .62, tr * .72 ); rp = mix( rp, vec3( .08, .14, .028 ), tr * .8 ); diffuseColor.rgb = mix( diffuseColor.rgb, so * ws.r + wh * ws.g + rp * ws.b + mix( vec3( .045, .064, .018 ), vec3( .105, .078, .045 ), smoothstep( .42, .66, n2.r * .7 + nz.b * .3 ) ) * mix( vec3( 1. ), gd, .7 * fd ) * ff, on );
          vec2 sn = ( textureGrad( uNrm, vec3( wp / 2.3, 22. ), dx / 2.3, dy / 2.3 ).xy * 2. - 1. ) * 1.5 * fn, fu = - cos( u * 8.38 ) * .36 * k1 * ac; gN.xy = mix( gN.xy, sn + vec2( fu.x, - fu.y ), on * ws.r ); wg = mix( wg, 1. - ws.r - ff * .6, on );
        }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = gR; float pud = uWet * smoothstep( .56, .72, n2.b ) * ( 1. - wg ); diffuseColor.rgb *= 1. - .4 * uWet; roughnessFactor = mix( roughnessFactor, .55, uWet * .6 ); roughnessFactor = mix( roughnessFactor, .05, pud );`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = mix( .12, 1., max( pud, uWet * .5 ) ); material.specularColorBlended *= mix( .35, 1., max( pud, uWet * .5 ) ); // suchá tráva sa proti slnku neleskne')
      .replace('#include <normal_fragment_maps>', `{ vec3 wn = normalize( vec3( gN.x, max( .3, 1. ), - gN.y ) ); wn = mix( wn, vec3( 0., 1., 0. ), pud ); vec3 up = transformNormalByInverseViewMatrix( normal, viewMatrix ); normal = normalize( mat3( viewMatrix ) * normalize( wn + up - vec3( 0., 1., 0. ) ) ); }`);
  }) as THREE.MeshStandardMaterial;
}
/** Cesty a chodníky; odtieň modulovaný skutočnou ortofotomapou. */
export function roadMaterial(world: Region, reg?: Region) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const R = reg || world, U = { uMapR: { value: R.tex }, uXfR: { value: new THREE.Vector4(R.x0, R.z0, 1 / R.w, 1 / R.h) } }; m.userData.reg = U;
  return patched(m, 'road', (s) => {
    Object.assign(s.uniforms, U); vtx(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRG}\n uniform sampler2D uMapR; uniform vec4 uXfR; vec4 nrmS; float pud;`)
      .replace('#include <map_fragment>', `
        vec2 wp = vWPos.xz; int ly = int( vExt.x + .5 ); float sc = uScale[ ly ]; vec3 uvl = vec3( wp * sc, float( ly ) ); float dist = length( vViewPosition );
        vec3 t = texture( uAlb, uvl ).rgb; vec3 rel = mix( vec3( 1. ), t * t * 4., .62 ); nrmS = texture( uNrm, uvl );
        vec4 nz = texture2D( uNoise, wp * .0135 ), n2 = texture2D( uNoise, wp * .11 );
        vec3 tint = vTint.rgb * vTint.rgb; vec3 o = texture2D( uMapR, ( wp - uXfR.xy ) * uXfR.zw ).rgb; o *= o; float oL = dot( o, vec3( .33 ) ), tL = dot( tint, vec3( .33 ) );
        float isA = step( 13.5, vExt.x ) * step( vExt.x, 17.5 );
        if ( isA > .5 ) { // asfalt/betón: praskliny a záplaty v pásoch podľa šumu
          float ck = smoothstep( .46, .66, nz.r + ( n2.g - .5 ) * .12 ); vec3 uc = vec3( wp / 6.5, 16. ); vec3 c = texture( uAlb, uc ).rgb; c *= c * 4.; rel = mix( rel, rel * mix( vec3( 1. ), c, .38 ), ck ); nrmS = mix( nrmS, texture( uNrm, uc ), ck * .6 );
          vec3 uw = vec3( wp.yx / 5.2, 15. ); vec3 w = texture( uAlb, uw ).rgb; rel *= mix( vec3( 1. ), w * w * 4., .28 );
        }
        if ( abs( vExt.z - 201. ) < .5 ) { // panelový dvor: škáry medzi platňami, každá trochu iná
          vec2 jq = vec2( dot( wp, vec2( .59, .807 ) ), dot( wp, vec2( -.807, .59 ) ) ), jS = vec2( 4.5, 3. ), jc = jq / jS, jd = ( .5 - abs( fract( jc ) - .5 ) ) * jS; float jw = max( fwidth( jq.x ), fwidth( jq.y ) ), jn = texture2D( uNoise, wp * .23 ).r;
          float jl = ( 1. - smoothstep( .012 + .03 * jn, .03 + .05 * jn + jw, min( jd.x, jd.y ) ) ) * clamp( .07 / max( jw, .02 ), 0., 1. ); vec2 ji = floor( jc ); rel *= .93 + .14 * fract( sin( dot( ji, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); rel *= mix( vec3( 1. ), vec3( .42, .45, .33 ), jl );
        }
        float mod = clamp( oL * .72 / max( tL, .01 ), .66, .96 ); diffuseColor.rgb = tint * mix( 1., mod, vExt.z / 255. ) * mix( vec3( 1. ), rel, 1. - .6 * smoothstep( 50., 220., dist ) ) * mix( .88, 1.1, nz.b ) * mix( .5, 1., vAo );
        nrmS.xy = mix( nrmS.xy, vec2( .5 ), smoothstep( 20., 90., dist ) );
        pud = uWet * smoothstep( .57, .7, n2.b * .6 + nz.a * .4 );`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp( nrmS.z * vExt.y / 100., .3, 1. ); diffuseColor.rgb *= 1. - .5 * uWet; roughnessFactor = mix( roughnessFactor, .32, uWet * .75 ); roughnessFactor = mix( roughnessFactor, .03, pud );`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularF90 = mix( .45, 1., max( pud, uWet ) ); // suchá vozovka proti slnku nezbelie')
      .replace('#include <normal_fragment_maps>', `{ vec2 g = ( nrmS.xy * 2. - 1. ) * ( 1. - pud ) * ( 1. - .5 * uWet ); vec3 up = transformNormalByInverseViewMatrix( normal, viewMatrix ); if ( up.y > .7 ) normal = normalize( mat3( viewMatrix ) * normalize( vec3( g.x, 1.1, - g.y ) ) ); }`);
  }) as THREE.MeshStandardMaterial;
}
/** Priehľadné nálepky na zemi (značenie, škvrny, okraje, kanály). */
export function decalMaterial(map: THREE.Texture, order: number) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 - order, polygonOffsetUnits: -4 - order * 2 });
  return patched(m, 'decal', (s) => {
    s.uniforms.uMap2 = { value: map }; vtx(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRG}\n uniform sampler2D uMap2;`)
      .replace('#include <map_fragment>', `vec4 t = texture2D( uMap2, vUvM ); vec3 tint = vTint.rgb * vTint.rgb; vec4 n2 = texture2D( uNoise, vWPos.xz * .23 ), n3 = texture2D( uNoise, vWPos.xz * .9 );
        diffuseColor.rgb = pow( t.rgb, vec3( 2.2 ) ) * tint * mix( .85, 1.1, n2.g ); float al = t.a * vTint.a;
        if ( vExt.z > .5 && vExt.z < 1.5 ) al *= smoothstep( .16, .5, n3.r * .55 + n2.r * .5 ) * .9; // ošúchaná farba
        if ( vExt.z > 1.5 && vExt.z < 2.5 ) { float e = vAo; al *= smoothstep( .0, .35, e - ( n2.r * .55 + n3.g * .3 ) * .8 + .12 ); vec3 gv = texture( uAlb, vec3( vWPos.xz / 1.7, 23. ) ).rgb; diffuseColor.rgb *= gv * gv * 4.; }
        diffuseColor.a = al;`)
      .replace('#include <color_fragment>', '').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( .9, .35, uWet );');
  }) as THREE.MeshStandardMaterial;
}
