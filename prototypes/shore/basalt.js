// THE BASALT (owner's brief and picture, 2026-12-23: Reynisfjara): walls of columns to both sides of the walk down, low broken steps along the way, cliffs of organ pipes behind them, dry
// grass on the upper ledges, scree and broken pieces at their feet. EVERYTHING THERE IS TO TUNE about the walk's scenery is in these two tables: BASALT, and SAND for the ground
export const BASALT = {
  // the walls, [x, z, x, z, half-width, height]: a line on the sand and how far the columns reach to each side of it, in metres. this one table makes the columns, what you cannot walk through and
  // the shade on the sand. keep the middle open: the arch is seen along the line from (0, 120) to (-10.6, -13.5), the sun along x 0
  walls: [
    [-15.5, 117, -16.2, 96, 9, 8.5], [-18, 83, -20, 69, 9.5, 11], [-22.5, 45, -24, 40, 8, 5.5],      // to the left
    [15.8, 119, 16.4, 104, 9, 10], [17.5, 90, 19, 79, 9, 8], [21.5, 53, 23, 43, 8.5, 9.5]],         // to the right
  outer: 1.5,                 // the side away from the walk falls off this much faster
  // from the edge (0) to the middle line (1): how high the columns stand there, in metres over the sand, or, below zero, as a part of the wall's height
  steps: [[0, .30], [.05, .58], [.11, .95], [.18, 1.5], [.26, 2.3], [.36, -.46], [.49, -.64], [.64, -.84], [.80, -1]],
  pitch: .78,                 // from one column's middle to the next
  uneven: .30, broken: .13,   // how much neighbours differ in height, as a part of it; how many have snapped off lower down
  lean: .085,                 // how far they lean out from the middle line at the edge, radians
  margin: .60,                // you are kept this far from the wall's edge
  chunks: 120, scree: 1700, tufts: 520,   // broken pieces half in the sand, stones round the feet, grass on the ledges
  low: {scree: .35, grass: .45, stones: .5},   // the low tier draws this part of the small things; the columns, the pieces and the ledges' grass stay
};

export const SAND = {
  dune: .11,                  // how high the wind's dunes stand, metres; they begin past the beach's wet part. they are real: what lies on the sand and your own feet follow them
  tide: [17, 2.8],            // dry above the first, soaked below the second (metres from the sea)
  wet: [.15, .30], dry: [.78, .92],   // roughness
  // the runs where water drains off the beach, shallow, wider toward the sea: x = a + b z + c sin(k z + p), [a, b, c, k, p, how far up they begin, width]
  runs: [[-3.4, -.105, 1.6, .11, .4, 62, .75], [6.3, .060, 1.9, .09, 2, 74, .85], [2.2, -.11, 1.2, .15, 0, 42, .55]],
  mist: .55,                  // the low mist along the surf, how thick; 0 for none
};
// the dunes' height; the same in the shader (WAVES in shore.js)
export const dune = (x, z) => { const t = cl((z - 13) / 13), f = x * .215 + z * .977 + 2.6 * Math.sin(x * .071 + z * .023); return SAND.dune * t * t * (3 - 2 * t) * (.66 * Math.sin(f * .46) + .34 * Math.sin(f * .93 + x * .13 + 1.9)); };
export const DUNE_GLSL = `float dune(vec2 p){ float f = p.x * .215 + p.y * .977 + 2.6 * sin(p.x * .071 + p.y * .023); return ${SAND.dune.toFixed(3)} * smoothstep(13., 26., p.y) * (.66 * sin(f * .46) + .34 * sin(f * .93 + p.x * .13 + 1.9)); }\n`;

const R3 = Math.sqrt(3), cl = x => Math.max(0, Math.min(1, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// how far (x, z) lies outside the nearest wall's edge, in metres; negative inside. w: which one, d: from its line
export function near(x, z){ let best = {e: 1e9, w: 0, d: 0};
  BASALT.walls.forEach(([ax, az, bx, bz, R], i) => { const ux = bx - ax, uz = bz - az, t = cl(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)), px = x - ax - ux * t, pz = z - az - uz * t, out = px * Math.sign(ax) > 0 ? BASALT.outer : 1, d = Math.hypot(px * out, pz); if (d - R < best.e) best = {e: d - R, w: i, d}; });
  return best; }
export const inWall = (x, z, m = BASALT.margin) => near(x, z).e < m;

// THE FAR MOUNTAINS (owner, 2026-12-23: "the far mountains to be also the basalt"): a hill's shape filled with columns that break off in terraces. h: how high a terrace is, uneven and broken: how much its
// columns differ, all in metres; pitch: from one column to the next, as a part of how far away the hill is, and its least and most
export const PIPES = {terrace: 17, uneven: 4, broken: .16, pitch: [.020, 3.8, 11], from: [[-34, -3], [34, -3], [-34, 124], [34, 124]], eye: 9};   // from: the corners of where you can walk; eye: tops above this are never seen
// g: the hill (position, and aC: how open to the sky, how high the sun must stand; the columns' aC goes on with how far up its face a point is, and how long the face is). only the sides that rise over their neighbour and can be seen from the beach are made
export function pipes(THREE, g, vn){
  const P = g.attributes.position.array, C = g.attributes.aC.array, I = g.index.array, F = PIPES; g.computeBoundingBox(); const {min, max} = g.boundingBox;
  let far = 1e9; for (let i = 0; i < P.length; i += 30) if (P[i + 1] > 4) far = Math.min(far, Math.hypot(P[i], P[i + 2] - 40)); const lone = max.x - min.x < 150 ? .5 : 1, p = Math.max(F.pitch[1] * lone, Math.min(F.pitch[2], far * F.pitch[0] * lone));   // a lone stack in the sea has finer columns and breaks in small steps, or it looks like a ruined tower
  const dx = p * R3 / 2, X0 = min.x - p, Z0 = min.z - p, NI = Math.ceil((max.x - X0) / dx) + 2, NJ = Math.ceil((max.z - Z0) / p) + 2, Y = new Float32Array(NI * NJ).fill(-9), A = new Uint8Array(NI * NJ * 2);
  // the hill's height at the middle of every column
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = P[a], az = P[a + 2], ux = P[b] - ax, uz = P[b + 2] - az, wx = P[c] - ax, wz = P[c + 2] - az, det = ux * wz - uz * wx; if (Math.abs(det) < 1e-6) continue;
    const i1 = Math.floor((Math.max(ax, P[b], P[c]) - X0) / dx), zl = Math.min(az, P[b + 2], P[c + 2]), zh = Math.max(az, P[b + 2], P[c + 2]);
    for (let i = Math.ceil((Math.min(ax, P[b], P[c]) - X0) / dx); i <= i1; i++) { const o = Z0 + (i & 1) * p / 2, x = X0 + i * dx - ax; for (let j = Math.ceil((zl - o) / p); o + j * p <= zh; j++) { const z = o + j * p - az, u = (x * wz - z * wx) / det, v = (ux * z - uz * x) / det; if (u < 0 || v < 0 || u + v > 1) continue;
      const y = P[a + 1] * (1 - u - v) + P[b + 1] * u + P[c + 1] * v, k = i * NJ + j; if (y > Y[k]) { Y[k] = y; for (const n of [0, 1]) A[k * 2 + n] = C[a / 3 * 2 + n] * (1 - u - v) + C[b / 3 * 2 + n] * u + C[c / 3 * 2 + n] * v; } } } }
  let s = 4177; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, T = Math.min(F.terrace, (max.x - min.x) * .07), S = new Uint8Array(NI * NJ);
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { const k = i * NJ + j, h = Y[k]; S[k] = r() * 255; if (h < .5) { Y[k] = -4; continue; } const x = X0 + i * dx, z = Z0 + (j + (i & 1) / 2) * p, b = vn(x * .013, z * .013) * 2.2 + vn(x * .05 + 7, z * .05) * .5, q = h / T + b, f = q - Math.floor(q);
    Y[k] = Math.max(.6, (Math.floor(q) + ss(.5, .95, f) - b + .25) * T + (r() - .5) * Math.min(F.uneven, T) - (r() < F.broken ? r() * T * .5 : 0)); }
  const pos = [], nor = [], ac = [], ak = [], ix = [], at = (i, j) => i < 0 || j < 0 || i >= NI || j >= NJ ? -4 : Y[i * NJ + j], U = p / (2 * R3), V = [[2, 0], [1, 1], [-1, 1], [-2, 0], [-1, -1], [1, -1]], jit = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return (q - Math.floor(q) - .5) * p * .24; };
  const put = (x, y, z, n, k, e, w, y0, top, len) => { pos.push(x, y, z); nor.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); ac.push(A[k * 2], A[k * 2 + 1], top * 255, Math.min(1, len / 25) * 255); ak.push(e, w, S[k] / 255, y0); };
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { const k = i * NJ + j, y = Y[k]; if (y < 0) continue; const o = i & 1, near6 = [at(i + 1, j + o), at(i, j + 1), at(i - 1, j + o), at(i - 1, j - 1 + o), at(i, j - 1), at(i + 1, j - 1 + o)], K = V.map(([a, b]) => { const ux = 3 * i + a, uz = 2 * j + o + b; return [X0 + ux * U + jit(ux, uz), Z0 + uz * p / 2 + jit(uz + 57, ux)]; });
    for (let m = 0; m < 6; m++) { const y0 = Math.max(-1, near6[m]); if (y0 >= y) continue; const a = K[m], b = K[(m + 1) % 6], w = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / w, 0, -(b[0] - a[0]) / w]; if (!F.from.some(q => (q[0] - a[0]) * n[0] + (q[1] - a[1]) * n[2] > 0)) continue;
      const q = pos.length / 3; const l = y - y0; put(a[0], y0, a[1], n, k, 0, w, y0, 0, l); put(b[0], y0, b[1], n, k, w, w, y0, 0, l); put(b[0], y, b[1], n, k, w, w, y0, 1, l); put(a[0], y, a[1], n, k, 0, w, y0, 1, l); ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
    if (y < F.eye) { const q = pos.length / 3; for (const c of K) put(c[0], y, c[1], [0, 1, 0], k, 0, 0, y, 1, 0); for (let m = 1; m < 5; m++) ix.push(q, q + m, q + m + 1); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 4, true)); G.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(ac), 4, true)); G.setAttribute('aK', new THREE.Float32BufferAttribute(ak, 4)); G.setIndex(ix); return G;
}

export async function basalt({THREE, scene, mat, BEACH, U, sandY, vn, rest}){
  const spots = [], B = BASALT, one = new THREE.Vector3(1, 1, 1); let s = 1871; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // how high the columns stand at a place, over the sand; 0 where there are none. the edge wanders inward, never out, so the wall you cannot pass holds all of it
  const height = (x, z) => { const q = near(x, z); if (q.e >= 0) return 0; const [, , , , R, h] = B.walls[q.w], t = 1 - q.d / (R - 1.9 * vn(x * .31 + q.w * 7, z * .31 + 3)); if (t <= 0) return 0;
    const u = t + (vn(x * .19 + 31, z * .19 + q.w * 5) - .5) * .34 * ss(.05, .3, t); let y = 0; for (const [a, v] of B.steps) if (u >= a) y = v < 0 ? -v * h : v; return y || B.steps[0][1]; };

  // ---- the columns' shapes: five to seven uneven sides, a chipped rim and a top that broke at a slant. y runs 0 to 1 along the column; aO is metres on from there, so a rim stays a rim whatever the length
  const shape = (n, seed) => { let q = seed * 7919 + 13; const rr = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) rr();
    const V = [], tx = (rr() - .5) * .26, tz = (rr() - .5) * .26, snap = seed % 2 ? rr() * n | 0 : -9, P = [], Nn = [], O = [], G = [];
    for (let i = 0; i < n; i++) { const a = (i + (rr() - .5) * .22) / n * 6.2832, l = .93 + .16 * rr(); V.push({x: Math.cos(a) * l, z: Math.sin(a) * l, o: tx * Math.cos(a) + tz * Math.sin(a) - (i === snap || i === (snap + 1) % n ? .16 + .2 * rr() : 0) - .02 * rr(), c: .022 + .045 * rr()}); }
    const tri = (a, b, c, out, g) => { const m = p => [p[0] * .53, p[1] * 3 + p[3], p[2] * .53], A = m(a), e = m(b).map((v, i) => v - A[i]), f = m(c).map((v, i) => v - A[i]); let N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const flip = N[0] * out[0] + N[1] * out[1] + N[2] * out[2] < 0, l = Math.hypot(...N) * (flip ? -1 : 1) || 1; N = N.map(v => v / l); for (const p of flip ? [a, c, b] : [a, b, c]) { P.push(p[0], p[1], p[2]); O.push(p[3]); Nn.push(...N); G.push(...g(p)); } };
    let run = 0; for (let i = 0; i < n; i++) { const a = V[i], b = V[(i + 1) % n], w = Math.hypot(b.x - a.x, b.z - a.z), out = [a.x + b.x, 0, a.z + b.z], u0 = run; run += w + .37;
      const fa = [a.x, 0, a.z, 0], fb = [b.x, 0, b.z, 0], ta = [a.x, 1, a.z, a.o - a.c], tb = [b.x, 1, b.z, b.o - b.c], ia = [a.x * .93, 1, a.z * .93, a.o], ib = [b.x * .93, 1, b.z * .93, b.o];
      // aG: across the face, along (added in the shader), 0 a side or 1 an end, and how far from the face's nearer upright edge
      const side = p => { const k = Math.hypot(p[0] - a.x, p[2] - a.z); return [u0 + k, 0, 0, Math.min(k, w - k) < .04 ? 0 : 1]; }, end = p => [p[0], p[2], 1, 1];
      const mid = (p, q2) => p.map((v, j) => (v + q2[j]) / 2), fm = mid(fa, fb), tm = mid(ta, tb);   // a point halfway, so the distance to the edges can be drawn
      tri(fa, fm, tm, out, side); tri(fa, tm, ta, out, side); tri(fm, fb, tb, out, side); tri(fm, tb, tm, out, side);
      const up = [out[0], 1.2, out[2]]; tri(ta, tb, ib, up, end); tri(ta, ib, ia, up, end); tri(ia, ib, [0, 1, 0, -.012], [0, 1, 0], end);
      if (i && i < n - 1) tri([V[0].x, 0, V[0].z, 0], fa, fb, [0, -1, 0], end); }
    const g = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', P, 3], ['normal', Nn, 3], ['aO', O, 1], ['aG', G, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); return g; };

  // ---- where they stand: one lattice for all, bent a little so no row runs straight. each knows its six neighbours' heights: that is all its shade is worked out from
  const L = [], at = new Map(), key = (i, j) => i * 1000 + j, X0 = -36, X1 = 36, Z0 = 26, Z1 = 134, p = B.pitch;
  for (let i = Math.floor(X0 / (p * R3 / 2)); i * p * R3 / 2 < X1; i++) for (let j = Math.floor((Z0 - i * p / 2) / p); (j + i / 2) * p < Z1; j++) { const gx = i * p * R3 / 2, gz = (j + i / 2) * p; if (near(gx, gz).e > 1) continue;
    const x = gx + (vn(gx * .12 + 9, gz * .12) - .5) * 1.5, z = gz + (vn(gx * .12, gz * .12 + 40) - .5) * 1.5; let h = height(x, z); if (!h) continue;
    h *= 1 + (r() - .5) * B.uneven * (h > 3 ? .55 : 1.5); if (r() < B.broken) h *= .55 + .3 * r();
    const c = {i, j, x: x + (r() - .5) * .07, z: z + (r() - .5) * .07, h, g: sandY(x, z), s: r(), rad: p / R3 * (.98 + .09 * r()), turn: r() * 6 | 0, v: r() * 4 | 0}; c.y = c.g + h; L.push(c); at.set(key(i, j), c); }
  await rest();
  const D = [[0, 1], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1]];   // seen from above: up the beach, and on round. the shader's order
  for (const c of L) { c.nb = D.map(([a, b]) => { const q = at.get(key(c.i + a, c.j + b)); return q ? q.y : c.g; });
    let ring = 0, n = 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const q = at.get(key(c.i + a, c.j + b)); ring += Math.max(0, (q ? q.y : c.g) - c.y); n++; } c.open = 1 / (1 + ring / n * .55);   // how much sky is left over its top
    let sun = -9; for (let m = 1; m < 34; m++) { const q = at.get(key(c.i, c.j - m)); if (q) sun = Math.max(sun, q.y - m * p * .34); } c.sun = sun; }   // the red of the sky comes from the sea, from about 19 degrees up: above this height it reaches the column
  const M = [], Q = new THREE.Quaternion(), E = new THREE.Euler(), put = (v, m, a) => M[v].push({m, a}); for (let v = 0; v < 4; v++) M.push([]);
  // the ones by the way first: what is drawn first hides what lies behind it
  L.sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
  for (const c of L) { const q = B.walls[near(c.x, c.z).w], ox = c.x - (q[0] + q[2]) / 2, k = B.lean * Math.max(-1, Math.min(1, ox / q[4])), deep = .7;
    E.set((c.s - .5) * .05, c.turn * Math.PI / 3 + (c.s * 7 % 1 - .5) * .26, -k + (c.s * 3 % 1 - .5) * .04, 'ZXY');
    put(c.v, new THREE.Matrix4().compose(new THREE.Vector3(c.x + Math.tan(k) * -deep * .5, c.g - deep, c.z), Q.setFromEuler(E), new THREE.Vector3(c.rad, c.h + deep, c.rad)), [...c.nb, c.s, c.sun, c.open, c.g]); }
  
  // pieces that broke off: round the feet, lying or leaning, never whole on top of the sand. those that stand proud of a shin are inside the edge you cannot pass
  const strewn = (n, lo, hi, fall, f) => { for (let i = 0, t = 0; i < n && t < n * 400; t++) { const x = X0 + (X1 - X0) * r(), z = Z0 + (Z1 - Z0) * r(), e = near(x, z).e; if (e < lo || e > hi || r() > Math.exp(-Math.max(e + 1, 0) / fall) || height(x, z)) continue; f(x, z, e); i++; } };
  const lie = (x, z, rad, len, tilt, sink) => { const g = sandY(x, z), a = r() * 6.283; if (rad > .09) spots.push([x, z, rad * 1.1]); E.set(tilt, a, 0, 'YXZ'); Q.setFromEuler(E); const ax = new THREE.Vector3(0, 1, 0).applyQuaternion(Q), y = g + rad * (1 - sink) - Math.abs(ax.y) * len * .22;
    put(r() * 4 | 0, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z).addScaledVector(ax, -len / 2), Q, new THREE.Vector3(rad, len, rad * (.8 + .3 * r()))), [g, g, g, g, g, g, r(), -99, 1, g]); };
  strewn(B.chunks, -2.2, .9, 1.2, (x, z, e) => { const big = e < -.6, rad = big ? .28 + .2 * r() : .13 + .10 * r(); lie(x, z, rad, big ? .7 + .9 * r() : .3 + .5 * r(), r() < .3 ? .5 + .5 * r() : 1.57 + (r() - .5) * .35, big ? .75 + .4 * r() : .9); }); await rest();
  const FULL = M.map(m => m.length); strewn(B.scree, -2.2, 2.8, .75, (x, z) => { const rad = .025 + .13 * r() ** 2.4; lie(x, z, rad, rad * (.9 + 1.6 * r()), r() * 3.1, .55 + .3 * r()); }); await rest();

  // ---- their stone. each face is flat; the light on it comes from which way it looks, how far its neighbour hides it, and whether the red over the sea can reach it
  const colM = mat(BEACH + `varying vec3 vN; varying vec4 vU, vS; varying float vNb, vE; uniform sampler2D tCrg;
    void main(){ vec3 V = vW - cameraPosition; float d = length(V); V /= d; vec3 N0 = normalize(vN); float cap = step(.5, vU.z), s = vU.w, nr = smoothstep(26., 6., d), md = smoothstep(70., 22., d);
      // it cooled from the top down and cracked across at uneven steps: every piece sits a little askew on the next, and has its own grey
      float sp = mix(.42, 1.25, fract(s * 7.3)), a = vU.y + (texture2D(tNoi, vec2(vU.x * .23 + s * 5., vU.y * .11)).r - .5) * .30, k = a / sp + s * 9., id = floor(k) * (1. - cap), f = fract(k), jd = min(f, 1. - f) * sp;
      vec2 r2 = vec2(h21(vec2(id, s * 91.)), h21(vec2(id + 31., s * 57.))) - .5, q = vec2(vU.x + s * 13., vU.y + id * 3.7);
      vec3 T = cap > .5 ? vec3(1., 0., 0.) : normalize(vec3(N0.z, 0., -N0.x) + 1e-5), W = cap > .5 ? vec3(0., 0., 1.) : vec3(0., 1., 0.), A = texture2D(tCrg, q * mix(vec2(.40, .17), vec2(.31), cap)).xyz, D = texture2D(tCrg, q * mix(vec2(1.25, .74), vec2(1.1), cap) + .4).xyz; float pit = texture2D(tNoi, q * 1.7).a;
      vec2 sl = (A.xy * .060 + D.xy * .036 * md) * mix(vec2(.80, .55), vec2(.55), cap) + r2 * .13 * (1. - cap); sl *= min(1., .9 / (length(sl) + .001)); vec3 N = normalize(N0 - T * sl.x - W * sl.y);
      float h = A.z * .60 + mix(.5, D.z, md) * .40, w = .010 + fwidth(vU.y) * .7, crack = smoothstep(w, w * .25, jd * (.6 + .8 * D.z)) * (1. - cap) * smoothstep(.012, .003, fwidth(vU.y) * .35) * step(-.28, r2.x);
      // fine upright fractures, a few to a face, that come and go
      float fr = texture2D(tNoi, vec2(vU.x * 2.6 + s * 3., vU.y * .10 + s)).r, split = smoothstep(.030, .008, abs(fr - .5)) * smoothstep(.38, .54, texture2D(tNoi, vec2(s * 7. + vU.x * .3, vU.y * .21)).r) * nr * (1. - cap);
      vec3 al = mix(vec3(.040, .046, .055), vec3(.078, .089, .105), smoothstep(.22, .72, h)) * (.80 + .55 * fract(s * 3.7)) * (1. + r2.y * .22) * mix(1., .62 + .76 * smoothstep(.25, .6, pit), .55 * md) * mix(1.28, 1., 1. - cap);
      al *= 1. - .50 * crack - .5 * split; al = mix(al, al * 1.35, smoothstep(.09, .0, vE) * smoothstep(.35, .6, D.z) * nr * (1. - cap) * .6);   // the upright edges are chipped paler
      float up = vW.y - vS.w, n = texture2D(tNoi, vW.xz * .43 + vW.y * .31).r;
      al = mix(al, vec3(.066, .062, .046), cap * smoothstep(.44, .60, n) * smoothstep(1.2, 4., up) * .75);                     // turf and lichen where it lies flat, higher up
      al = mix(al, vec3(.020, .021, .023), smoothstep(.42, .0, up + (n - .5) * .5) * .8);                                      // black sand blown against the foot
      float o = vW.y - vNb, lo = step(vS.y, -50.), ao = cap > .5 && lo < .5 ? mix(.35, 1., vS.z) : mix(mix(.34, .55, lo), 1., smoothstep(-.05, mix(.80, .10, lo), o)) * mix(.62, 1., vS.z), see = smoothstep(vS.y - .5, vS.y + .9, vW.y);
      // toward the sea they take the red of the sky, the backs keep the cold dusk. the red takes the grey's place: added to it, it made pink
      float rk = uRise * pow(max(dot(N, uSun), 0.), 2.4) * mix(.26, 1., see);
      vec3 li = air(N) * ao * 1.45 * (1. - .72 * rk) + sunOn(N, N0) * see * ao + vec3(1.25, .170, .062) * rk * (1. - .25 * uTot) * (1. - DIM * uStr) * ao;
      gl_FragColor = vec4(dith(mist(al * li, V, d, vW.y)), 1.); }`, {vertexShader: `attribute vec3 aA, aB; attribute vec4 aC, aG; attribute float aO; varying vec3 vW, vN; varying vec4 vU, vS; varying float vNb, vE;
    void main(){ mat4 M = modelMatrix * instanceMatrix; float H = length(M[1].xyz), R = length(M[0].xyz); vec4 w = M * vec4(position.x, position.y + aO / H, position.z, 1.); vW = w.xyz;
      vN = mat3(M[0].xyz / R, M[1].xyz / H, M[2].xyz / length(M[2].xyz)) * normal; vU = aG.z > .5 ? vec4(aG.xy * R, 1., aC.x) : vec4(aG.x * R, position.y * H + aO, 0., aC.x); vE = aG.w * R * .5; vS = vec4(aC.y, aC.y, aC.z, aC.w);
      // the neighbour this face looks at: how high it stands
      vec2 f = normalize(vN.xz + 1e-4); vec3 D = vec3(f.y, .866 * f.x + .5 * f.y, .866 * f.x - .5 * f.y), P = max(D, 0.), Q = max(-D, 0.); P *= P; P *= P; P *= P; Q *= Q; Q *= Q; Q *= Q; vNb = (dot(P, aA) + dot(Q, aB)) / dot(P + Q, vec3(1.));
      gl_Position = projectionMatrix * viewMatrix * w; }`});
  [[6, 1], [6, 2], [5, 3], [7, 4]].forEach(([n, seed], v) => { const g = shape(n, seed), I = M[v], N = I.length, A = new Float32Array(N * 3), Bb = new Float32Array(N * 3), C = new Float32Array(N * 4), im = new THREE.InstancedMesh(g, colM, N);
    I.forEach(({m, a}, i) => { im.setMatrixAt(i, m); A.set(a.slice(0, 3), i * 3); Bb.set(a.slice(3, 6), i * 3); C.set(a.slice(6), i * 4); });
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(Bb, 3)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4));
    im.computeBoundingSphere(); im.userData = {name: 'basalt', full: N, low: Math.round(FULL[v] + (N - FULL[v]) * B.low.scree)}; scene.add(im); });   // culled as a whole: from the dial, looking out to sea, none of it is drawn
  await rest();

  // ---- the sand round them, seen from above, 25 cm to a point: red how near the stone is, green the shade it throws up the beach, blue the grit at its feet
  let stamp; { const W = 320, H = 432, px = new Uint8Array(W * H * 4), carry = new Float32Array(W); for (let j = 0; j < H; j++) { if (j % 48 === 47) await rest(); for (let i = 0; i < W; i++) { const x = -40 + (i + .5) * .25, z = 26 + (j + .5) * .25, e = near(x, z).e, h = e < 0 ? height(x, z) : 0, k = (j * W + i) * 4;
        carry[i] = Math.max(carry[i] - .25 * .2027, h); px[k] = 255 * (h ? 1 : e < 1.5 ? .75 * ss(1.1, -1.9, e) : 0); px[k + 1] = 255 * ss(0, 1.4, carry[i]); px[k + 2] = 255 * ss(3.2, -.6, e + (vn(x * .7, z * .7) - .5) * 2.2); px[k + 3] = 255; } }
    const t = new THREE.DataTexture(px, W, H); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; U.tBas = {value: t};
    stamp = L => { for (const [x, z, R] of L) for (let j = Math.floor((z - R * 2 - 26) * 4), J = (z + R * 5 - 26) * 4; j < J; j++) for (let i = Math.floor((x - R * 2 + 40) * 4), I = (x + R * 2 + 40) * 4; i < I; i++) { if (i < 0 || j < 0 || i >= W || j >= H) continue;
        const dx = -40 + (i + .5) * .25 - x, dz = 26 + (j + .5) * .25 - z, k = (j * W + i) * 4; px[k] = Math.max(px[k], 215 * ss(R * 1.7 + .12, R * .6, Math.hypot(dx, dz))); px[k + 1] = Math.max(px[k + 1], 200 * ss(R * 1.5, R * .5, Math.abs(dx)) * ss(R * 5, 0, dz) * (dz > 0 ? 1 : 0)); }
      t.needsUpdate = true; }; stamp(spots); }

  // ---- grass on the upper ledges, most of it where one looks out over the walk
  const tufts = [], up = new THREE.Vector3(0, 1, 0), ledge = L.filter(c => c.h > 2.6 && c.open > .62 && Math.min(...c.nb) < c.y - .4).sort((a, b) => b.open - a.open || b.h - a.h); for (let i = 0; i < B.tufts && ledge.length; i++) { const c = ledge.splice(ledge.length * r() ** 1.6 | 0, 1)[0], k = .6 + .55 * r();
    tufts.push(new THREE.Matrix4().compose(new THREE.Vector3(c.x + (r() - .5) * .5, c.y - .06, c.z + (r() - .5) * .5), new THREE.Quaternion().setFromAxisAngle(up, r() * 6.283), one.clone().multiplyScalar(k))); }
  return {tufts, stamp};
}
