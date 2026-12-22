// MOTION CURVES, JavaScript side: the same functions as gfx/glsl/motion.js (names without the rk prefix), for objects moved
// from JavaScript (matrices, lights, cameras). pure functions of absolute time; integer hashes reproduce the GPU's exactly.
// lab/tests/motion.html renders the GLSL versions and compares them with these.
const TAU = Math.PI * 2;
const clamp01 = x => Math.min(1, Math.max(0, x));
const fract = x => x - Math.floor(x);
const mod = (x, y) => x - y * Math.floor(x / y);          // GLSL mod: always 0..y

// ---- hashing (lowbias32), identical to core.hash ----
export const hashU = x => { x >>>= 0; x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x846ca68b) >>> 0; x ^= x >>> 16; return x >>> 0; };
export const hashU2 = (a, b) => hashU((a ^ ((hashU(b) + 0x9e3779b9) >>> 0)) >>> 0);
export const hash1 = (a, b) => (b === undefined ? hashU(a) : hashU2(a >>> 0, b >>> 0)) / 4294967296;
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
export const id = seed => { f32[0] = seed; return u32[0]; };   // rkId: the float32 bits of a seed
const hashI = (x, s) => hash1((x | 0) >>> 0, s);

// ---- remap and easing (core.remap) ----
export const remap = (x, a, b, c, d) => c + (x - a) * (d - c) / (b - a);
export const linstep = (a, b, x) => clamp01((x - a) / (b - a));
export const smoother = x => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const easeInOut = x => { x = clamp01(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeOut = x => { x = clamp01(x); return 1 - Math.pow(1 - x, 3); };
export const dwell = (s, k) => Math.sign(s) * Math.pow(Math.abs(s), 1 / (1 + k));

// ---- noise (noise.value1) ----
export const noise1 = (x, s) => { const i = Math.floor(x), f = x - i; const a = hashI(i, s), b = hashI(i + 1, s); return (a + (b - a) * smoother(f)) * 2 - 1; };

// ---- motion ----
export const cycle = (t, period, phase) => fract(t / period + phase);
export const osc = (t, period, phase, k) => dwell(Math.sin(TAU * (t / period + phase)), k);
export const settle = (x, freq, damp) => { if (x <= 0) return 0; const w = TAU * freq; return 1 - Math.exp(-damp * x) * (Math.cos(w * x) + damp / w * Math.sin(w * x)); };
export const pulse = (tau, hold, freq, damp) => settle(tau, freq, damp) - settle(tau - hold, freq, damp);
export const travel = (x, t, speed, period, phase) => mod(t - x / speed + phase * period, period);
export const stagger = (t, start, dur) => easeInOut((t - start) / dur);
export const state = (t, period, phase, s, n, freq, damp) => { const c = t / period + phase, k = Math.floor(c), tc = (c - k) * period, d = Math.max(n - 1, 1);
  const a = Math.floor(hashI(k - 1, s) * n) / d, b = Math.floor(hashI(k, s) * n) / d; return a + (b - a) * settle(tc, freq, damp); };
export const drift = (t, rate, s) => noise1(t * rate, s);
