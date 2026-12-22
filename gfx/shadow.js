import * as THREE from '../vendor/three.module.min.js';
import {inject} from './glsl/index.js';

// SHADOWS FOR GPU-ANIMATED PARTS. lab-only for now: nothing in the game imports this.
//
// the game's archMat moves its moving parts in the vertex shader. three draws the shadow pass with its own depth shader,
// and works out the world position for shadow lookups from the vertex before archMat moved it. so a moving part both
// casts and receives its shadow at its rest pose. three pieces fix that, and a fourth bounds the cost:
//   motionDepth(mat)        depth material running mat's own vertex motion: the part casts its current pose
//   movedReceiver(mat)      copy of mat whose shadow lookups use the moved vertex: the part receives at its current pose
//   installSplitShadow()    lets one directional light use two or more shadow maps: a static map and bounded maps redrawn often
//   fitBounded(...)         points a bounded map at a box (the moving parts) along the main light's direction

// a depth material that runs the vertex code of material `src` (an archMat, with any patches of its own). the fragment stays three's depth packing
export function motionDepth(src){
  const d = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking});
  d.defines = Object.assign({}, src.defines);
  d.customProgramCacheKey = () => 'depth|' + src.customProgramCacheKey();
  d.onBeforeCompile = sh => { const frag = sh.fragmentShader; src.onBeforeCompile(sh); sh.fragmentShader = frag; };
  return d;
}

// a copy of archMat `src` that looks up shadows at the moved vertex. archMat's project_vertex leaves the moved world position in `wp`,
// which is still in scope when worldpos_vertex runs
export function movedReceiver(src){
  const m = new src.constructor(); m.copy(src); m.defines = Object.assign({}, src.defines);
  const base = src.onBeforeCompile, key = src.customProgramCacheKey();
  m.onBeforeCompile = sh => { base(sh); sh.vertexShader = inject(sh.vertexShader, '#include <worldpos_vertex>', '\n#ifdef USE_SHADOWMAP\nworldPosition=vec4(wp.xyz,1.);\n#endif', 'after'); };
  m.customProgramCacheKey = () => key + '|recv';
  return m;
}

// SPLIT SHADOW. three gives each shadowed light one map. with this patch, directional shadow 0 (the main light) is multiplied by
// directional shadows 1..3, whose lights add no light of their own (their lighting is skipped): they only carry extra maps.
// so a static map of the architecture plus small maps of the moving parts give one light one shadow. three sorts shadow-casting
// lights first and keeps scene order otherwise, so the main light must be added to the scene before the bounded ones.
// it changes three's shared shader chunk, as the game's haze already does for fog. scenes with one directional shadow are unaffected
let installed = false;
export function installSplitShadow(){
  if (installed) return; installed = true;
  const C = THREE.ShaderChunk, src = C.lights_fragment_begin, a = src.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = src.indexOf('#pragma unroll_loop_end', a);
  if (a < 0 || b < 0) throw new Error('split shadow: three\'s directional light loop has changed');
  let d = src.slice(a, b + 23);
  d = inject(d, '#pragma unroll_loop_start', `#define RK_SPLIT(k) directLight.color *= receiveShadow ? getShadow( directionalShadowMap[ k ], directionalLightShadows[ k ].shadowMapSize, directionalLightShadows[ k ].shadowBias, directionalLightShadows[ k ].shadowRadius, vDirectionalShadowCoord[ k ] ) : 1.0;
`, 'before');
  d = inject(d, 'directionalLight = directionalLights[ i ];', '#if !( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX > 0 && UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )\n', 'before');
  d = inject(d, 'directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;', `
#if defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX == 0
#if NUM_DIR_LIGHT_SHADOWS > 1
RK_SPLIT( 1 )
#endif
#if NUM_DIR_LIGHT_SHADOWS > 2
RK_SPLIT( 2 )
#endif
#if NUM_DIR_LIGHT_SHADOWS > 3
RK_SPLIT( 3 )
#endif
#endif`, 'after');
  const re = d.indexOf('RE_Direct(', d.indexOf('directionalLight = directionalLights[ i ];')), end = d.indexOf(';', re) + 1;
  d = d.slice(0, end) + '\n#endif' + d.slice(end);
  C.lights_fragment_begin = src.slice(0, a) + d + src.slice(b + 23);
}

// point `light` (a bounded split-shadow light) at `box` along the direction of `main`, with an orthographic frustum just around the box.
// `reach`: how far beyond the box (along the light) receivers can be. returns the texel size in metres
const _c = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
export function fitBounded(light, main, box, reach = 300){
  _d.subVectors(main.position, main.target.position).normalize(); box.getCenter(_c);
  light.target.position.copy(_c); light.position.copy(_c).addScaledVector(_d, 400); light.target.updateMatrixWorld(); light.updateMatrixWorld();
  const cam = light.shadow.camera; cam.position.copy(light.position); cam.lookAt(_c); cam.updateMatrixWorld();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < 8; i++) { _p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(cam.matrixWorldInverse);
    x0 = Math.min(x0, _p.x); x1 = Math.max(x1, _p.x); y0 = Math.min(y0, _p.y); y1 = Math.max(y1, _p.y); z0 = Math.min(z0, -_p.z); z1 = Math.max(z1, -_p.z); }
  Object.assign(cam, {left: x0, right: x1, bottom: y0, top: y1, near: z0 - 1, far: z1 + reach}); cam.updateProjectionMatrix();
  return Math.max(x1 - x0, y1 - y0) / light.shadow.mapSize.x;
}

// CACHED STATIC MAP + MOVING OVERLAY. the light keeps its one shadow map. its static content is drawn once and kept in a cache;
// every frame the cache is copied back and only the moving parts are drawn over it, each fragment kept only where it is nearer the
// light than the cached static depth. one map, so receivers pay nothing extra per pixel, and moving parts can be anywhere in the
// light's frustum at the light's own resolution.
//   depth(mat)   overlay depth material running mat's vertex motion (back faces, as three's shadow pass draws them)
//   add(mesh, m) an overlay proxy sharing mesh's geometry and instance matrices
//   store()      after the static content was drawn into the light's map: copy it to the cache
//   draw()       every frame: cache -> map, then the visible proxies over it
//   regions      boxes (world space) that hold every moving part at any pose. when set, only their footprint in the map is restored
//                each frame (the rest of the map holds static content anyway), so the copy costs the footprint, not the map
export function createOverlay(renderer, light){
  const copyMat = new THREE.ShaderMaterial({uniforms: {tSrc: {value: null}}, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D tSrc;varying vec2 vUv;void main(){gl_FragColor=texture2D(tSrc,vUv);}'});
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copyMat), qs = new THREE.Scene(), qc = new THREE.Camera(), ov = new THREE.Scene();
  quad.frustumCulled = false; qs.add(quad);
  const U = {tStatic: {value: null}, uTexel: {value: new THREE.Vector2()}}; let cache = null;
  const copy = (src, dst, rect) => { copyMat.uniforms.tSrc.value = src; if (rect) { dst.scissor.copy(rect); dst.scissorTest = true; }
    renderer.setRenderTarget(dst); renderer.render(qs, qc); dst.scissorTest = false; };
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _r = new THREE.Vector4();
  const rectOf = (box, size) => { const cam = light.shadow.camera; _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
    for (let i = 0; i < 8; i++) { _p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(_m);
      x0 = Math.min(x0, _p.x * .5 + .5); x1 = Math.max(x1, _p.x * .5 + .5); y0 = Math.min(y0, _p.y * .5 + .5); y1 = Math.max(y1, _p.y * .5 + .5); }
    const a = Math.max(0, Math.floor(x0 * size) - 2), b = Math.max(0, Math.floor(y0 * size) - 2);
    return _r.set(a, b, Math.min(size, Math.ceil(x1 * size) + 2) - a, Math.min(size, Math.ceil(y1 * size) + 2) - b).clone(); };
  const O = {regions: null, texels: 0,
    depth(src){ const d = motionDepth(src), base = d.onBeforeCompile; d.side = THREE.BackSide; d.customProgramCacheKey = () => 'overlay|' + src.customProgramCacheKey();
      d.onBeforeCompile = sh => { base(sh); Object.assign(sh.uniforms, U);
        sh.fragmentShader = inject(inject(sh.fragmentShader, 'varying vec2 vHighPrecisionZW;', 'uniform sampler2D tStatic;uniform vec2 uTexel;\n', 'before'),
          'float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;', '\nif(unpackRGBAToDepth(texture2D(tStatic,gl_FragCoord.xy*uTexel))<fragCoordZ)discard;', 'after'); };
      return d; },
    add(mesh, mat){ const m = new THREE.InstancedMesh(mesh.geometry, mat, mesh.count); m.instanceMatrix = mesh.instanceMatrix; m.frustumCulled = false; ov.add(m); return m; },
    store(){ const map = light.shadow.map, keep = renderer.getRenderTarget();
      if (!cache || cache.width !== map.width) { cache?.dispose(); cache = new THREE.WebGLRenderTarget(map.width, map.height, {depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter}); }
      copy(map.texture, cache); renderer.setRenderTarget(keep); },
    draw(){ const map = light.shadow.map, keep = renderer.getRenderTarget(), ac = renderer.autoClear;
      if (O.regions) { O.texels = 0; for (const b of O.regions) { const r = rectOf(b, map.width); O.texels += r.z * r.w; copy(cache.texture, map, r); } }
      else { O.texels = map.width * map.height; copy(cache.texture, map); } U.tStatic.value = cache.texture; U.uTexel.value.set(1 / map.width, 1 / map.height);
      renderer.setRenderTarget(map);                  // rebinding applies scissorTest = false: three reads it only on binding
      renderer.autoClear = false; renderer.render(ov, light.shadow.camera); renderer.autoClear = ac; renderer.setRenderTarget(keep); },
    dispose(){ cache?.dispose(); copyMat.dispose(); quad.geometry.dispose(); },
  };
  return O;
}
