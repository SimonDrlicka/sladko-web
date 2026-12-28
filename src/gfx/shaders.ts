import * as THREE from 'three';

/** Uniformy spoločné pre všetky materiály (zdieľané referenciou). */
export const G = {
  uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0.3, 0.8, 0.4) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uFogCol: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() },
  uFogP: { value: new THREE.Vector4(0.00022, 1, 0, 0) }, uLampMap: { value: null as any }, uLampXf: { value: new THREE.Vector4(0, 0, 1 / 320, 0) }, /** výška terénu pod kamerou: na halde svietia lampy rovnako ako v rovine */ uLampY: { value: 0 }, /** sieň, v ktorej lampy svietia aj cez deň: stred x, z a polovičné rozmery; smer šírky, sila svetla (0 = vypnuté) a výška podlahy */ uDnu: { value: new THREE.Vector4() }, uDnuU: { value: new THREE.Vector4() }, /** druhá sieň s rovnakým natočením (telocvičňa vedľa chodby) */ uDnuB: { value: new THREE.Vector4() }, uWet: { value: 0 }, uNight: { value: 0 }, /** okná: podiel zapnutých teliek, ich jas a odtieň, podiel rozsvietených bytov */ uTv: { value: new THREE.Vector4(0, 1, 0, 0) }, uDay: { value: 1 }, uWind: { value: new THREE.Vector4(1, 0.3, 0.5, 0) },
  uNoise: { value: null as any }, uAlb: { value: null as any }, uNrm: { value: null as any }, uScale: { value: [] as number[] }, uEye: { value: new THREE.Vector3() }, uPxW: { value: 0.001 },
};
const C = THREE.ShaderChunk as any;

export function installChunks() {
  C.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vWPos;\n#endif`;
  C.fog_vertex = `#ifdef USE_FOG\n vWPos = ( ( mvPosition - viewMatrix[ 3 ] ) * viewMatrix ).xyz;\n#endif`;
  C.fog_pars_fragment = `#ifdef USE_FOG
  varying vec3 vWPos; uniform vec3 uFogCol, uFogSun, uSunDir; uniform vec4 uFogP; uniform sampler2D uLampMap; uniform vec4 uLampXf, uDnu, uDnuU, uDnuB; uniform float uLampY;
  vec3 applyFog( vec3 c, vec3 wp ) {
    vec3 rd = wp - cameraPosition; float d = length( rd ); rd /= max( d, 1e-3 );
    float a = uFogP.x * d; float hk = exp( - max( 0., .5 * ( wp.y + cameraPosition.y ) ) * .006 );
    float f = 1. - exp( - pow( a * hk, 1.25 ) );
    float mu = max( dot( rd, uSunDir ), 0. );
    vec3 fc = mix( uFogCol, uFogSun, .55 * pow( mu, 6. ) * step( 0., uSunDir.y + .1 ) );
    return mix( c, fc, clamp( f, 0., 1. ) );
  }
#endif`;
  C.fog_fragment = `#ifdef USE_FOG\n gl_FragColor.rgb = applyFog( gl_FragColor.rgb, vWPos );\n#endif`;

  let s: string = C.lights_fragment_begin;
  const a = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = s.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  s = s.slice(0, a) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  float sunSh = 1.0;
  {
    DirectionalLight dl = directionalLights[ 0 ];
    getDirectionalLightInfo( dl, directLight );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if ( receiveShadow && dot( geometryNormal, directLight.direction ) > -0.35 ) {
      vec2 e0 = abs( vDirectionalShadowCoord[ 0 ].xy - .5 ); float k0 = 1. - smoothstep( .43, .495, max( e0.x, e0.y ) );
      #if NUM_DIR_LIGHT_SHADOWS > 1
      vec2 e1 = abs( vDirectionalShadowCoord[ 1 ].xy - .5 ); float k1 = 1. - smoothstep( .42, .495, max( e1.x, e1.y ) );
      if ( k0 < 1. && k1 > 0. ) sunSh = mix( 1., getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1., directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ), k1 );
      #endif
      if ( k0 > 0. ) sunSh = mix( sunSh, getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1., directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ), k0 );
    }
    #endif
    directLight.color *= sunSh;
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
    #ifdef LEAF
      // presvitanie slnka cez listy
      float bk = pow( saturate( dot( geometryViewDir, - directLight.direction ) * .5 + .5 ), 3. );
      reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( material.diffuseColor * vec3( 1.22, 1.30, .42 ) ) * ( .20 + .62 * bk ) * LEAF;
    #endif
  }
#endif
` + s.slice(b);
  s = s.replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', `vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
  #ifdef USE_FOG
  if ( uLampXf.w > 0. || uDnuU.z > 0. ) {
    vec3 lw = vWPos; vec3 ln = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix ); lw += ln * .8;
    vec3 lm = texture2D( uLampMap, ( lw.xz - uLampXf.xy ) * vec2( uLampXf.z, - uLampXf.z ) + .5 ).rgb; // horný okraj snímky je sever (−z)
    float lk = uLampXf.w * smoothstep( 11., 0., lw.y - uLampY ), dn = 0.; if ( uDnuU.z > 0. ) { float dk = uDnuU.z * smoothstep( 11., 0., abs( lw.y - uDnuU.w ) ); vec2 dq = lw.xz - uDnu.xy; if ( abs( dot( dq, uDnuU.xy ) ) < uDnu.z && abs( dq.x * uDnuU.y - dq.y * uDnuU.x ) < uDnu.w ) dn = dk; dq = lw.xz - uDnuB.xy; if ( abs( dot( dq, uDnuU.xy ) ) < uDnuB.z && abs( dq.x * uDnuU.y - dq.y * uDnuU.x ) < uDnuB.w ) dn = dk; }
    irradiance += lm * max( lk * ( .62 + .38 * ln.y ), dn * ( .8 + .2 * ln.y ) );
  }
  #endif`);
  C.lights_fragment_begin = s;
  (THREE.Material.prototype as any).onBeforeCompile = function (sh: any) { Object.assign(sh.uniforms, G); };
}
export const noiseGLSL = `
float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
`;
export const tbnGLSL = `
mat3 cotFrame( vec3 N, vec3 p, vec2 uv ) {
  vec3 dp1 = dFdx( p ), dp2 = dFdy( p ); vec2 d1 = dFdx( uv ), d2 = dFdy( uv );
  vec3 dp2p = cross( dp2, N ), dp1p = cross( N, dp1 ); vec3 T = dp2p * d1.x + dp1p * d2.x, B = dp2p * d1.y + dp1p * d2.y;
  float im = inversesqrt( max( max( dot( T, T ), dot( B, B ) ), 1e-12 ) ); return mat3( T * im, B * im, N );
}`;

/** dlaždicový šum 256² RGBA (4 rôzne fbm) */
export function makeNoise() {
  const S = 256, d = new Uint8Array(S * S * 4);
  for (let ch = 0; ch < 4; ch++) {
    const f = new Float32Array(S * S); let amp = 1, tot = 0;
    for (let o = 0; o < 6; o++) {
      const n = (ch === 3 ? 8 : 4) << o; if (n > S) break; const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) { const x = Math.sin(i * 127.1 + ch * 311.7 + o * 74.7) * 43758.5453; g[i] = x - Math.floor(x); }
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const fx = (x * n) / S, fy = (y * n) / S, xi = Math.floor(fx), yi = Math.floor(fy); let u = fx - xi, v = fy - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = g[(yi % n) * n + (xi % n)], b = g[(yi % n) * n + ((xi + 1) % n)], c = g[((yi + 1) % n) * n + (xi % n)], e = g[((yi + 1) % n) * n + ((xi + 1) % n)]; f[y * S + x] += amp * ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v); }
      tot += amp; amp *= 0.55;
    }
    for (let i = 0; i < f.length; i++) d[i * 4 + ch] = Math.max(0, Math.min(255, (((f[i] / tot - 0.5) * 1.9) + 0.5) * 255));
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
