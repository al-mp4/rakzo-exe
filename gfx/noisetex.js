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
