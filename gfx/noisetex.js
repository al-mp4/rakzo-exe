import * as THREE from '../vendor/three.module.min.js';

// a tileable noise texture, made once at load: four independent channels of 2D gradient noise (Perlin-style, quintic fade),
// period P lattice cells per tile, signed value v stored as .5+.5*v. sampled with mipmaps, so detail averages out with distance
// instead of shimmering. one fetch replaces one evaluation of the hashed 3D noise (eight hashed gradients), which is the cost
// that made the procedural materials expensive. shaders read it as rkT(p) = texture(uRkN, p/P)*2.-1. (p in lattice units).
let tex = null;
export function noiseTexture(N = 512, P = 8){
  if (tex) return tex;
  let s = 0x9e3779b9;   // mulberry32: deterministic, the same texture every load
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gx = new Float32Array(4 * P * P), gy = new Float32Array(4 * P * P);
  for (let i = 0; i < 4 * P * P; i++) { const a = rnd() * Math.PI * 2; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  const d = new Uint8Array(N * N * 4), c = N / P, fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  for (let y = 0; y < N; y++) { const fy = (y + .5) / c, iy = Math.floor(fy), ty = fy - iy, uy = fade(ty), y0 = iy % P, y1 = (iy + 1) % P;
    for (let x = 0; x < N; x++) { const fx = (x + .5) / c, ix = Math.floor(fx), tx = fx - ix, ux = fade(tx), x0 = ix % P, x1 = (ix + 1) % P;
      for (let ch = 0; ch < 4; ch++) { const o = ch * P * P, g = (i, j) => o + j * P + i;
        const a = gx[g(x0, y0)] * tx + gy[g(x0, y0)] * ty, b = gx[g(x1, y0)] * (tx - 1) + gy[g(x1, y0)] * ty;
        const e = gx[g(x0, y1)] * tx + gy[g(x0, y1)] * (ty - 1), f = gx[g(x1, y1)] * (tx - 1) + gy[g(x1, y1)] * (ty - 1);
        const v = 1.4 * ((a + (b - a) * ux) * (1 - uy) + (e + (f - e) * ux) * uy);   // 2D gradient noise spans ±.71; scaled to about ±1, as rkNoise3
        d[(y * N + x) * 4 + ch] = Math.max(0, Math.min(255, Math.round((.5 + .5 * v) * 255))); } } }
  tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true; tex.anisotropy = 4; tex.colorSpace = THREE.NoColorSpace; tex.needsUpdate = true;
  return tex;
}

// weathered concrete, made once at load: a tileable height (cloudy cement, sand, stones showing through, air holes) and its slope by a Sobel
// filter. RG the slope, B the height, A the air holes. mipmapped, so far away it lies flat instead of twitching
let ctex = null;
export function concreteTexture(N = 512){
  if (ctex) return ctex;
  const M = N - 1, h = new Float32Array(N * N).fill(.5), hole = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  let s = 0x51ed270b; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // smooth noise, P cells to the tile, each octave with its own cells, so nothing repeats inside the tile. little of it broad: broad clouds would show the tile, the shaders lay those in the world
  for (const [P, amp] of [[5, .045], [11, .07], [23, .075], [47, .06], [97, .05], [211, .035]]) { const v = Float32Array.from({length: P * P}, () => rnd() * 2 - 1);
    const X = Array.from({length: N}, (_, x) => { const f = x * P / N, i = Math.floor(f), t = f - i; return [i, (i + 1) % P, t * t * (3 - 2 * t)]; });
    for (let y = 0; y < N; y++) { const [y0, y1, ty] = X[y]; for (let x = 0; x < N; x++) { const [x0, x1, tx] = X[x], p = v[y0 * P + x0], q = v[y1 * P + x0];
      h[y * N + x] += amp * ((p + (v[y0 * P + x1] - p) * tx) * (1 - ty) + (q + (v[y1 * P + x1] - q) * tx) * ty); } } }
  // stones and air holes, strewn freely: many small, few large, none quite round. a hole is sunk and dark, a stone stands a little proud
  const strew = (count, r0, r1, f) => { for (let k = 0; k < count; k++) { const r = r0 + (r1 - r0) * rnd() ** 5, cx = rnd() * N, cy = rnd() * N, a = rnd() * 6.283, e = .65 + .35 * rnd(), ph = rnd() * 6.283, c = Math.cos(a), z = Math.sin(a), R = Math.ceil(r * 1.4);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const u = (i * c + j * z) / r, w = (j * c - i * z) / (r * e), q = Math.hypot(u, w) * (1 + .07 * Math.sin(3 * Math.atan2(w, u) + ph)); if (q < 1) f(((cy + j) & M) * N + ((cx + i) & M), Math.min(1, (1 - q) * Math.min(r, 6) * .45), k); } } };
  strew(700, 3, 11, (i, k) => { h[i] += .03 * k; });
  strew(620, 1.2, 5.5, (i, k) => { hole[i] = Math.max(hole[i], k); });
  for (let i = 0; i < N * N; i++) h[i] -= hole[i] * .20;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (i, j) => h[((y + j) & M) * N + ((x + i) & M)], i = y * N + x, b8 = v => Math.max(0, Math.min(255, v));
    const sx = g(1, -1) + 2 * g(1, 0) + g(1, 1) - g(-1, -1) - 2 * g(-1, 0) - g(-1, 1), sy = g(-1, 1) + 2 * g(0, 1) + g(1, 1) - g(-1, -1) - 2 * g(0, -1) - g(1, -1);
    d[i * 4] = b8(127.5 + sx * 160); d[i * 4 + 1] = b8(127.5 + sy * 160); d[i * 4 + 2] = b8(h[i] * 255); d[i * 4 + 3] = hole[i] * 255; }
  ctex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  ctex.wrapS = ctex.wrapT = THREE.RepeatWrapping; ctex.magFilter = THREE.LinearFilter; ctex.minFilter = THREE.LinearMipmapLinearFilter;
  ctex.generateMipmaps = true; ctex.anisotropy = 4; ctex.colorSpace = THREE.NoColorSpace; ctex.needsUpdate = true;
  return ctex;
}
// p: metres on the face, in the world. two scales that share no multiple, the larger one turned, each leading in its own patches (k), so no repeat lines up.
// xy: slope, z: height about 0, w: air holes. cBend leans a view-space normal by that slope along the face's own two axes (view space)
export const CONCRETE_GLSL = `
uniform sampler2D uCN;
vec4 cDetail(vec2 p,float k){const mat2 R=mat2(.788,.616,-.616,.788);vec4 a=texture2D(uCN,p*.73)-vec4(.5,.5,.5,0.),b=texture2D(uCN,R*p*.311+vec2(.37,.61))-vec4(.5,.5,.5,0.);b.xy=b.xy*R;
  return a*mix(1.,.45,k)+b*mix(.45,1.,k)*vec4(1.,1.,1.,.7);}
vec3 cBend(vec3 n,vec3 t,vec3 b,vec2 s){t-=n*dot(n,t);b-=n*dot(n,b);return normalize(n-t*s.x-b*s.y);}
`;
