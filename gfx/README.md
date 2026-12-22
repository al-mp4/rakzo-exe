# gfx: shared rendering code

Since Assignment 08 the game loads `materials.js` and `particles.js` (and through them `arch.js`, `haze.js`, `noisetex.js` and `glsl/`); everything else here is lab-only. Each system moves into the game only after the owner approves it.

## Shadows for moving parts: `shadow.js`

See the header of `shadow.js` and `docs/graphics/03-animated-shadows.md`. `createOverlay` (a cached static map, with only the moving parts redrawn over it each frame) is the recommended approach.

## Procedural materials: `materials.js`, `noisetex.js`

See `docs/graphics/04-materials.md`. `concreteMaterial()`, `metalMaterial()` (`.m` for boxes, `.cyl` for drums), `filmMaterial()` and `signalMaterial()` each return `{m, U}`: the game's `archMat` with its surface section replaced, and the uniforms that drive it. `PRESETS` and `applyPreset(U, values)` set looks without recompiling. Their noise comes from `noiseTexture()`, one baked, tileable 512² texture shared by all of them.

## Copies of game code

`haze.js`, `arch.js`, `env.js` and `kit.js` are exact copies of the game before Assignment 08 (`prototypes/threshold-v3-pre08.html`), made by `copy-from-game.py`. The lab's parity panel checks them against that file on every load, and fails any copy whose marker names a different file. Don't edit them by hand. The game itself imports `materials.js` and `particles.js` (which import `arch.js` and `haze.js`); it overrides `archMat` through `useArch`.

## GLSL library: `glsl/`

```js
import {glsl, inject} from '../gfx/glsl/index.js';
const src = glsl('noise.fbm3', 'motion.settle');   // those chunks plus their dependencies, each once, in order
```

- Every function is prefixed `rk`, so it can't collide with three.js or game helpers.
- Each chunk names its dependencies explicitly in its definition.
- The assembled source labels every chunk with a `// ---- rk <name>` comment.
- Written for WebGL2 / GLSL ES 3.00, which is what three r160 compiles to.

| Chunk | Functions |
|---|---|
| `core.const` | `RK_PI`, `RK_TAU` |
| `core.hash` | `rkHashU`, `rkHash1`, `rkId(seed)`, `rkHashI`, `rkHash3`, `rkHash33`: integer hashes, no `sin()` |
| `core.remap` | `rkRemap`, `rkLinstep`, `rkSmoother`, `rkEaseInOut`, `rkEaseOut`, `rkDwell` |
| `noise.value1` | `rkNoise1(x, seed)`: smooth 1-D value noise |
| `noise.grad3` | `rkNoise3(p, seed)`: 3-D gradient noise |
| `noise.fbm3` | `rkFbm3(p, octaves, gain, seed)` |
| `noise.warp3` | `rkWarp3(p, strength, octaves, seed)`: domain warp |
| `geo.rotate` | `rkRotAxis`, `rkRot2` |
| `geo.sdf` | `rkSdBox`, `rkSdBox2`, `rkSdSegment` |
| `shade.fresnel` | `rkFresnel(cos, f0)`, `rkRim(ndv, power)` |
| `pattern.aa` | `rkAaStep`, `rkLine`: one pixel wide at any distance, via `fwidth` |
| `pattern.grid` | `rkCellId`, `rkCellUv`, `rkGridLines` |
| `pattern.cells` | `rkCells2`: Worley distances and cell id |
| `surface.bump` | `rkBump(n, viewPos, height)`: derivative bump mapping, no tangents |
| `surface.lod` | `rkLod(metresPerPixel, frequency)`: fade a detail layer out before it aliases |
| `surface.film` | `rkThinFilm(cosI, thicknessNm, ior, spread)`: two-beam thin-film colour at three wavelengths |
| `motion.*` | see below |

**Injecting into a shader:** `inject(src, anchor, text, 'before' | 'after' | 'replace')` adds text to a shader at a fixed anchor. It throws if the anchor is missing or occurs more than once. A patch can't silently fail to apply.

## Motion curves: `glsl/motion.js` (GPU) and `motion.js` (JavaScript)

Every function depends only on absolute time and constants. There is no state and nothing accumulates, so a given timestamp always produces the same pose. The JavaScript functions have the same names without the `rk` prefix.

`lab/tests/motion.html` checks that the two sides agree: the GPU and JavaScript results differ by at most 3e-4 over 1200 s.

| Function | What it does |
|---|---|
| `cycle(t, period, phase)` | position in a cycle, 0..1 |
| `osc(t, period, phase, dwell)` | smooth periodic motion in [-1,1]. `dwell > 0` lingers at the extremes |
| `settle(x, freq, damp)` | damped-spring step response: rise, overshoot, settle. The core of mechanical motion |
| `pulse(tau, hold, freq, damp)` | settle out, then settle back after `hold` |
| `travel(x, t, speed, period, phase)` | seconds since a repeating front passed position `x` |
| `stagger(t, start, dur)` | eased 0..1 starting at `start` |
| `state(t, period, phase, seed, n, freq, damp)` | every period, pick one of `n` states and settle into it. Continuous when `damp*period` is above about 10 |
| `drift(t, rate, seed)` | smooth, irregular wandering |
| `hash1`, `id`, `noise1` | the same integer hashes and noise as the GLSL |

## Typical composition

One element answers a shared travelling front with its own delay, stiffness and amplitude, all taken from its seed:

```glsl
float tau = rkTravel(pos.z, t - delay_i, speed, period, phase);
float a   = amp_i * rkPulse(tau, hold_i, freq_i, damp_i)   // the wave
          + rkState(t, period_i, phase_i, id, 4., .5, 1.4) * k   // occasional re-seating
          + rkDrift(t, .1, id) * small;                           // play in the joint
```

`lab/experiments/louvre.js` is the worked example. It also has a JavaScript mirror (`finAngleB`) and a GPU readback check (`gpuAngles`).

## Post pipeline: `post.js`

See `docs/graphics/05-lighting.md`. `createPost(renderer)` is the game's post chain (MSAA scene target, cone volumetrics, AO, SSR, bloom, streak, grade) as a module, plus an optional directional march: the moon's shadow map sampled along each view ray, with an unshadowed analytic tail beyond `dir.len` for aerial perspective. `P.render(scene, cam, t, {key, hole})` draws to the screen and honours the renderer's scissor. `P.time = true` records per-pass GPU time in `P.passMs` (do not nest it inside another timer query).
