// the shared GLSL library. import {glsl} from here and name the chunks a shader needs; dependencies come along in order.
//   core.const core.hash core.remap
//   noise.value1 noise.grad3 noise.fbm3 noise.warp3
//   geo.rotate geo.sdf shade.fresnel pattern.aa pattern.grid pattern.cells
//   motion.periodic motion.settle motion.travel motion.state motion.drift
//   surface.bump surface.lod surface.film
import './core.js';
import './noise.js';
import './geometry.js';
import './motion.js';
import './surface.js';
export {glsl, chunks, inject} from './lib.js';
