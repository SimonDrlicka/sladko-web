import * as THREE from 'three';
import { G, installChunks, makeNoise } from './shaders';
import { Sky } from './sky';
import { LAYERS, texAlb, texNrm } from '../core/assets';
import { clamp } from '../core/util';

const VS = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4( position.xy, 0., 1. ); }';
const pass = (frag: string, uniforms: any, defines: any = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending }); m.onBeforeCompile = () => {}; const k = 'p' + Math.random(); m.customProgramCacheKey = () => k; return m; };
const DEPTH = `uniform sampler2D tD; uniform vec4 uCam; float vz( vec2 uv ) { float z = texture2D( tD, uv ).r * 2. - 1.; return 2. * uCam.x * uCam.y / ( uCam.y + uCam.x - z * ( uCam.y - uCam.x ) ); } vec3 vp( vec2 uv ) { float z = vz( uv ); return vec3( ( uv * 2. - 1. ) * uCam.zw * z, - z ); }`;

export interface Quality { scale: number; msaa: number; ao: boolean; shadow: number; far: number; grass: number; trees: number }
export const QUALITY: Record<string, Quality> = {
  nizka: { scale: 0.7, msaa: 2, ao: false, shadow: 1024, far: 420, grass: 0, trees: 0.6 }, stredna: { scale: 0.9, msaa: 4, ao: false, shadow: 2048, far: 650, grass: 0.5, trees: 0.8 },
  vysoka: { scale: 1.1, msaa: 4, ao: true, shadow: 2048, far: 900, grass: 1, trees: 1 }, ultra: { scale: 1.6, msaa: 4, ao: true, shadow: 4096, far: 1300, grass: 1.4, trees: 1.3 },
};
export class Gfx {
  r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(60, 1, 0.12, 6500); sky: Sky; sunN = new THREE.DirectionalLight(0xffffff, 1); sunF = new THREE.DirectionalLight(0x000000, 0);
  q: Quality = { ...QUALITY.vysoka }; dyn = 1; w = 1; h = 1; fx = { blur: 0, drunk: 0, desat: 0, fade: 0, red: 0, sv: 0, flash: 0, /** farebný sen: 0 až 1 */ trip: 0, /** psí nos: svet zošedne, farbu si nechá len to, čo vonia */ nos: 0 };
  lampScene = new THREE.Scene(); lampCam = new THREE.OrthographicCamera(-160, 160, 160, -160, 0.1, 200); lampRT = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, depthBuffer: false });
  private rt: THREE.WebGLRenderTarget; private ao: THREE.WebGLRenderTarget; private ao2: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private quad: THREE.Mesh; private qs = new THREE.Scene(); private qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mAO: any; private mBl: any; private mDn: any; private mUp: any; private mOut: any; private farPos = new THREE.Vector3(1e9, 0, 0); private farDir = new THREE.Vector3(); farDirty = true; private ft = 16; private acc = 0;
  constructor(public canvas: HTMLCanvasElement) {
    installChunks();
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false })); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false; r.setPixelRatio(1);
    G.uNoise.value = makeNoise(); G.uAlb.value = texAlb; G.uNrm.value = texNrm; G.uScale.value = Array.from({ length: 32 }, (_, i) => 1 / (LAYERS[i]?.[1] ?? 1)); G.uLampMap.value = this.lampRT.texture;
    this.scene.fog = new THREE.FogExp2(0xffffff, 0.001); this.sky = new Sky(r); this.scene.add(this.sky.mesh);
    for (const [l, R, near] of [[this.sunN, 52, true], [this.sunF, 270, false]] as [THREE.DirectionalLight, number, boolean][]) { l.castShadow = true; const c = l.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 10; c.far = 900; c.layers.set(0); c.layers.enable(near ? 1 : 2); l.shadow.normalBias = near ? 0.085 : 0.42; l.shadow.bias = near ? -0.00012 : -0.0006; l.shadow.radius = near ? 1.6 : 1.3; if (!near) l.shadow.autoUpdate = false; this.scene.add(l, l.target); }
    this.cam.layers.enable(1); this.cam.layers.enable(2); this.lampCam.up.set(0, 0, -1);
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); this.quad.frustumCulled = false; this.qs.add(this.quad);
    this.mAO = pass(`${DEPTH} varying vec2 vUv; uniform vec2 uPx; vec2 sn( vec2 u ) { return ( floor( u / uPx ) + .5 ) * uPx; } void main() {
      vec2 U = sn( vUv - uPx * .25 ); vec3 P = vp( U ); float D = - P.z; if ( D > 160. ) { gl_FragColor = vec4( 1. ); return; }
      vec3 a = vp( U + vec2( uPx.x, 0. ) ) - P, a2 = P - vp( U - vec2( uPx.x, 0. ) ), b = vp( U + vec2( 0., uPx.y ) ) - P, b2 = P - vp( U - vec2( 0., uPx.y ) ); vec3 N = normalize( cross( abs( a.z ) < abs( a2.z ) ? a : a2, abs( b.z ) < abs( b2.z ) ? b : b2 ) );
      float R = .55 + D * .022; vec2 rs = R / ( uCam.zw * D ) * .5; rs = min( rs, vec2( .11, .16 ) ); float phi = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2831, o = 0.;
      for ( int i = 0; i < 11; i ++ ) { float f = ( float( i ) + .6 ) / 11.; float an = phi + float( i ) * 2.39996; vec3 v = vp( sn( U + vec2( cos( an ), sin( an ) ) * f * rs ) ) - P; float vv = dot( v, v ), vn = dot( v, N ) - .012 - D * .0016; float fo = max( 0., 1. - vv / ( R * R ) ); o += max( 0., vn ) / sqrt( vv + .0008 ) * fo; }
      gl_FragColor = vec4( clamp( 1. - o * .26, 0., 1. ), 0., 0., 1. ); }`, { tD: { value: null }, uCam: { value: new THREE.Vector4() }, uPx: { value: new THREE.Vector2() } });
    this.mBl = pass(`${DEPTH} varying vec2 vUv; uniform sampler2D tA; uniform vec2 uDir; void main() { float z = vz( vUv ), s = texture2D( tA, vUv ).r, w = 1.; for ( int i = -3; i <= 3; i ++ ) { if ( i == 0 ) continue; vec2 u = vUv + uDir * float( i ); float k = exp( - abs( vz( u ) - z ) * 14. / ( 1. + z * .12 ) ) * ( 1. - abs( float( i ) ) * .2 ); s += texture2D( tA, u ).r * k; w += k; } gl_FragColor = vec4( s / w, 0., 0., 1. ); }`, { tD: { value: null }, uCam: { value: new THREE.Vector4() }, tA: { value: null }, uDir: { value: new THREE.Vector2() } });
    this.mDn = pass(`varying vec2 vUv; uniform sampler2D tA; uniform vec2 uPx; uniform float uFirst; vec3 s( float x, float y ) { return min( texture2D( tA, vUv + vec2( x, y ) * uPx ).rgb, vec3( 60. ) ); } void main() { vec3 c = s( 0., 0. ) * .125 + ( s( -1., -1. ) + s( 1., -1. ) + s( -1., 1. ) + s( 1., 1. ) ) * .125 + ( s( -2., 0. ) + s( 2., 0. ) + s( 0., -2. ) + s( 0., 2. ) ) * .0625 + ( s( -2., -2. ) + s( 2., -2. ) + s( -2., 2. ) + s( 2., 2. ) ) * .03125; if ( uFirst > .5 ) { float l = max( c.r, max( c.g, c.b ) ); c *= smoothstep( .75, 2.2, l ) ; } gl_FragColor = vec4( c, 1. ); }`, { tA: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
    this.mUp = pass(`varying vec2 vUv; uniform sampler2D tA, tB; uniform vec2 uPx; void main() { vec3 c = vec3( 0. ); c += texture2D( tA, vUv + vec2( -1., -1. ) * uPx ).rgb + texture2D( tA, vUv + vec2( 1., -1. ) * uPx ).rgb + texture2D( tA, vUv + vec2( -1., 1. ) * uPx ).rgb + texture2D( tA, vUv + vec2( 1., 1. ) * uPx ).rgb; c += 2. * ( texture2D( tA, vUv + vec2( -1., 0. ) * uPx ).rgb + texture2D( tA, vUv + vec2( 1., 0. ) * uPx ).rgb + texture2D( tA, vUv + vec2( 0., 1. ) * uPx ).rgb + texture2D( tA, vUv + vec2( 0., -1. ) * uPx ).rgb ); c += 4. * texture2D( tA, vUv ).rgb; gl_FragColor = vec4( texture2D( tB, vUv ).rgb + c / 16., 1. ); }`, { tA: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() } });
    this.mOut = pass(`${DEPTH} varying vec2 vUv; uniform sampler2D tC, tA, tB; uniform vec2 uPx; uniform float uEx, uAO, uTime, uBloom, uDay; uniform vec4 uFx, uFx2; uniform float uNos;
      vec3 fit( vec3 v ) { vec3 a = v * ( v + .0245786 ) - .000090537, b = v * ( .983729 * v + .4329510 ) + .238081; return a / b; }
      vec3 aces( vec3 c ) { c = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 ) * c; c = fit( c ); return clamp( mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 ) * c, 0., 1. ); }
      vec3 neutral( vec3 c ) { float x = min( c.r, min( c.g, c.b ) ), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max( c.r, max( c.g, c.b ) ); if ( p < .76 ) return c; float n = 1. - .0576 / ( p - .52 ); c *= n / p; return mix( c, vec3( n ), 1. - 1. / ( .15 * ( p - n ) + 1. ) ); }
      // vo dne ako fotka (svetlý asfalt, sýta zeleň), večer a v noci filmová krivka
      vec3 tm( vec3 c ) { c *= uEx; vec3 a = vec3( 0. ); if ( uDay < .999 ) { a = aces( c * 1.02 ); float l = dot( a, vec3( .2126, .7152, .0722 ) ); a = mix( vec3( l ), a, 1.04 ); } if ( uDay > .001 ) a = mix( a, neutral( c * vec3( 1.80, 1.69, 1.48 ) ), uDay ); return clamp( a, 0., 1. ); }
      vec3 src( vec2 u ) { return max( texture2D( tC, u ).rgb, 0. ); }
      void main() {
        vec2 uv = vUv; vec2 cc = uv - .5; if ( uFx.y > 0. ) uv += vec2( sin( uv.y * 7. + uTime * 1.9 ), cos( uv.x * 6. + uTime * 1.5 ) ) * .012 * uFx.y;
        float tk = uFx2.w, tr = length( cc ); if ( tk > 0. ) { uv += cc * sin( tr * 15. - uTime * 2.1 ) * .035 * tk + vec2( sin( uv.y * 10. + uTime * 1.3 ), cos( uv.x * 8. + uTime * 1.1 ) ) * .007 * tk; uv = clamp( uv, .002, .998 ); }
        vec3 c;
        if ( uFx.x > .01 ) { c = vec3( 0. ); float j = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); float m = smoothstep( .12, .55, length( cc ) ) * uFx.x; for ( int i = 0; i < 7; i ++ ) c += src( uv - cc * m * ( ( float( i ) + j ) / 7. ) * .11 ); c /= 7.; }
        else { c = src( uv ); vec3 n = src( uv + vec2( uPx.x, 0. ) ), s = src( uv - vec2( uPx.x, 0. ) ), e = src( uv + vec2( 0., uPx.y ) ), w = src( uv - vec2( 0., uPx.y ) ); vec3 av = ( n + s + e + w ) * .25; vec3 lo = min( c, min( min( n, s ), min( e, w ) ) ), hi = max( c, max( max( n, s ), max( e, w ) ) ); c = clamp( c + ( c - av ) * .38, lo, hi ); }
        if ( uAO > .01 ) { float z = vz( uv ), ao = texture2D( tA, uv ).r; c *= mix( 1., ao, uAO * ( 1. - smoothstep( 60., 150., z ) ) ); }
        c += texture2D( tB, uv ).rgb * uBloom;
        if ( uFx.y > 0. ) c = mix( c, src( uv + vec2( .013 * sin( uTime ), .006 ) ), .45 * uFx.y );
        if ( tk > 0. ) { vec2 dv = cc * .03 * tk; c.r = mix( c.r, src( uv + dv ).r, .85 ); c.b = mix( c.b, src( uv - dv ).b, .85 ); }
        c *= 1. - mix( .30, .16, uDay ) * smoothstep( .35, .95, length( cc * vec2( 1.15, 1. ) ) * 1.25 );
        c = tm( c );
        float l = dot( c, vec3( .3, .59, .11 ) ); c = mix( c, vec3( l ) * vec3( 1., .97, .92 ), uFx.z ); if ( uNos > 0. ) { float w = smoothstep( .5, .66, ( c.r - c.g ) / max( c.r, .001 ) ) * smoothstep( .03, .12, c.r ); c = mix( c, mix( vec3( l ) * vec3( .7, .84, 1.02 ), c * 1.25, w ), uNos ); } c = mix( c, vec3( l * 1.3, l * .35, l * .3 ), uFx2.x * .55 );
        if ( tk > 0. ) { float an = tk * ( .75 * sin( uTime * .6 + tr * 3.4 ) + .5 * sin( uTime * .23 + uv.x * 2. ) ), qs = sin( an ), qc = cos( an ); vec3 ks = vec3( .57735 ); c = c * qc + cross( ks, c ) * qs + ks * dot( ks, c ) * ( 1. - qc ); float lt = dot( c, vec3( .3, .59, .11 ) ); c = clamp( mix( vec3( lt ), c, 1. + .75 * tk ), 0., 1. ); }
        c = mix( c, vec3( 1. ), uFx2.z );
        c = mix( 12.92 * c, 1.055 * pow( max( c, 0. ), vec3( 1. / 2.4 ) ) - .055, step( .0031308, c ) );
        c += ( fract( sin( dot( gl_FragCoord.xy + uTime, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5 ) / 160.;
        c *= 1. - uFx.w; gl_FragColor = vec4( c, 1. ); }`, { tD: { value: null }, uCam: { value: new THREE.Vector4() }, tC: { value: null }, tA: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() }, uEx: { value: 1 }, uAO: { value: 0.8 }, uTime: G.uTime, uDay: G.uDay, uBloom: { value: 0.06 }, uFx: { value: new THREE.Vector4() }, uFx2: { value: new THREE.Vector4() }, uNos: { value: 0 } });
    this.resize(); addEventListener('resize', () => this.resize());
  }
  setQuality(q: Quality) { this.q = { ...q }; for (const l of [this.sunN, this.sunF]) { l.shadow.mapSize.set(q.shadow, q.shadow); l.shadow.map?.dispose(); l.shadow.map = null as any; } this.farDirty = true; this.dyn = 1; this.resize(); }
  resize() {
    const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, 2) * 0.62 * this.q.scale * this.dyn + (1 - 0.62) * this.q.scale * this.dyn; this.w = Math.max(320, Math.round(W * k)); this.h = Math.max(200, Math.round(H * k)); this.r.setSize(this.w, this.h, false); this.cam.aspect = W / H; this.cam.updateProjectionMatrix();
    this.rt?.dispose(); this.rt?.depthTexture?.dispose(); const dt = new THREE.DepthTexture(this.w, this.h, THREE.UnsignedIntType); this.rt = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, samples: this.q.msaa, depthTexture: dt });
    const hw = Math.ceil(this.w / 2), hh = Math.ceil(this.h / 2); for (const t of [this.ao, this.ao2, ...this.mips]) t?.dispose(); const o = { type: THREE.UnsignedByteType, depthBuffer: false }; this.ao = new THREE.WebGLRenderTarget(hw, hh, o); this.ao2 = new THREE.WebGLRenderTarget(hw, hh, o); this.mips = []; let a = hw, b = hh; for (let i = 0; i < 6; i++) { this.mips.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); }
  }
  private run(m: any, t: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.qs, this.qc); }
  /** stred záujmu pre tiene */
  private shadows(c: THREE.Vector3) {
    const d = this.sky.lightDir, place = (l: THREE.DirectionalLight, R: number, x: number, z: number) => { // prichytenie na mriežku texelov
      const sz = (2 * R) / l.shadow.mapSize.x; const rx = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize(), ry = new THREE.Vector3().crossVectors(d, rx); const P = new THREE.Vector3(x, 0, z); const a = P.dot(rx), b = P.dot(ry), e = P.dot(d); P.set(0, 0, 0).addScaledVector(rx, Math.round(a / sz) * sz).addScaledVector(ry, Math.round(b / sz) * sz).addScaledVector(d, e); l.target.position.copy(P); l.position.copy(P).addScaledVector(d, 450); l.target.updateMatrixWorld(); l.updateMatrixWorld(); };
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion); f.y = 0; f.normalize(); place(this.sunN, 52, c.x + f.x * 26, c.z + f.z * 26);
    const fx = c.x + f.x * 110, fz = c.z + f.z * 110; if (this.farDirty || Math.hypot(fx - this.farPos.x, fz - this.farPos.z) > 45 || this.farDir.dot(d) < 0.99996) { place(this.sunF, 270, fx, fz); this.farPos.set(fx, 0, fz); this.farDir.copy(d); this.sunF.shadow.needsUpdate = true; this.farDirty = false; }
    this.sunN.color.copy(this.sky.sunLight); this.sunN.intensity = 1;
  }
  render(dt: number, focus: THREE.Vector3) {
    const r = this.r, cam = this.cam; r.info.reset(); G.uTime.value += dt; G.uEye.value.copy(cam.position); G.uPxW.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / this.h; this.shadows(focus);
    // mapa svetla lámp a reflektorov
    const n = G.uNight.value, lx = G.uLampXf.value; lx.w = n > 0.01 ? n : 0; if (lx.w > 0 || G.uDnuU.value.z > 0) { const cx = Math.round(focus.x), cz = Math.round(focus.z); lx.x = cx; lx.y = cz; this.lampCam.position.set(cx, 100, cz); this.lampCam.lookAt(cx, 0, cz); r.setRenderTarget(this.lampRT); r.setClearColor(0, 1); r.clear(); r.render(this.lampScene, this.lampCam); }
    r.setRenderTarget(this.rt); r.setClearColor(0, 1); r.clear(); r.render(this.scene, cam);
    const cu = [cam.near, cam.far, Math.tan((cam.fov * Math.PI) / 360) * cam.aspect, Math.tan((cam.fov * Math.PI) / 360)] as const, D = this.rt.depthTexture, ao = this.q.ao;
    if (ao) { this.mAO.uniforms.tD.value = D; this.mAO.uniforms.uCam.value.set(...cu); this.mAO.uniforms.uPx.value.set(1 / this.w, 1 / this.h); this.run(this.mAO, this.ao); const b = this.mBl.uniforms; b.tD.value = D; b.uCam.value.set(...cu); b.tA.value = this.ao.texture; b.uDir.value.set(1 / this.ao.width, 0); this.run(this.mBl, this.ao2); b.tA.value = this.ao2.texture; b.uDir.value.set(0, 1 / this.ao.height); this.run(this.mBl, this.ao); }
    let src: any = this.rt; const M = this.mips; for (let i = 0; i < M.length; i++) { const u = this.mDn.uniforms; u.tA.value = src.texture; u.uPx.value.set(1 / src.width, 1 / src.height); u.uFirst.value = i ? 0 : 1; this.run(this.mDn, M[i]); src = M[i]; }
    this.quad.material = this.mUp; this.mUp.blending = THREE.CustomBlending; this.mUp.blendSrc = THREE.OneFactor; this.mUp.blendDst = THREE.OneFactor; this.mUp.blendEquation = THREE.AddEquation; this.mUp.uniforms.tB.value = this.black; for (let i = M.length - 1; i > 0; i--) { const u = this.mUp.uniforms; u.tA.value = M[i].texture; u.uPx.value.set(1 / M[i].width, 1 / M[i].height); r.autoClear = false; this.run(this.mUp, M[i - 1]); r.autoClear = true; }
    const o = this.mOut.uniforms; o.tD.value = D; o.uCam.value.set(...cu); o.tC.value = this.rt.texture; o.tA.value = this.ao.texture; o.tB.value = M[0].texture; o.uPx.value.set(1 / this.w, 1 / this.h); o.uEx.value = this.sky.exposure * 1.0; o.uAO.value = ao ? 0.85 : 0; o.uBloom.value = 0.05 + 0.07 * n; const f = this.fx; o.uFx.value.set(f.blur, f.drunk, f.desat, f.fade); o.uFx2.value.set(f.red, f.sv, f.flash, f.trip); o.uNos.value = f.nos; this.run(this.mOut, null); for (const q of this.po) q(dt, o); if (this.snap) { const q = this.snap; this.snap = null; q(r.domElement); }
  }
  private black = (() => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; })();
  /** čo sa kreslí navrch hotového obrazu (spätné zrkadlo) */ po = new Set<(dt: number, out: Record<string, { value: any }>) => void>();
  /** jednorazové zachytenie hotovej snímky */ snap: ((c: HTMLCanvasElement) => void) | null = null;
  /** dynamické rozlíšenie podľa času snímky */
  adapt(ms: number) { this.ft = this.ft * 0.95 + ms * 0.05; this.acc += ms; if (this.acc < 2500) return; this.acc = 0; const o = this.dyn; if (this.ft > 21) this.dyn = clamp(this.dyn * 0.88, 0.5, 1); else if (this.ft < 14 && this.dyn < 1) this.dyn = clamp(this.dyn * 1.08, 0.5, 1); if (Math.abs(o - this.dyn) > 0.02) this.resize(); }
}
