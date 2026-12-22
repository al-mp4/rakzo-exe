// GLSL chunk registry and assembler.
// every chunk names the chunks it needs; glsl('noise.fbm3', 'motion.settle') returns those chunks and everything they depend on,
// each once, dependencies first, each headed by a comment with its name, so a compiled shader shows exactly what was pulled in.
// all functions are prefixed rk so they can't collide with three.js chunks or the game's own helpers (hh, h1, rotA, ...).
// written for WebGL2 / GLSL ES 3.00 (what three r160 compiles to): unsigned integers and floatBitsToUint are used freely.
const REG = new Map();

export function chunk(name, deps, code){
  if (REG.has(name)) throw new Error(`glsl: chunk ${name} defined twice`);
  const c = {name, deps, code: code.trim()}; REG.set(name, c); return c;
}

export function glsl(...names){
  const out = [], seen = new Set();
  const visit = (n, from) => { const c = REG.get(n); if (!c) throw new Error(`glsl: unknown chunk "${n}"${from ? ` (needed by ${from})` : ''}`);
    if (seen.has(n)) return; seen.add(n); c.deps.forEach(d => visit(d, n)); out.push(`// ---- rk ${n}\n${c.code}`); };
  names.forEach(n => visit(n));
  return out.join('\n');
}

export const chunks = () => [...REG.keys()];

// insert text into a shader at an anchor that must exist exactly once; a missing anchor is an error, not a silently unpatched shader
export function inject(src, anchor, text, where = 'before'){
  const i = src.indexOf(anchor);
  if (i < 0 || src.indexOf(anchor, i + 1) >= 0) throw new Error(`inject: anchor ${i < 0 ? 'not found' : 'not unique'}: ${anchor.slice(0, 60)}`);
  return where === 'before' ? src.slice(0, i) + text + src.slice(i) : where === 'after' ? src.slice(0, i + anchor.length) + text + src.slice(i + anchor.length) : src.slice(0, i) + text + src.slice(i + anchor.length);
}
