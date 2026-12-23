import {dress} from './dressing.js';
import {basalt, near, inWall, dune, DUNE_GLSL, BASALT, SAND, pipes} from './basalt.js';
import {hall} from '../music/synth.js';
// ================================================================================================================================================
// STOPPING THE ECLIPSE: everything there is to tune (owner brief, 2026-12-23). angles are radians in the sky: the sun and the moon are .1 in radius, and
// .203 apart they no longer touch. "way" is how far the moon has been pushed, 0 (almost total) to 1 (out at the empty ring). the game itself: moonDial() in tasks.js
export const ECLIPSE = {
  // THE THREE MINUTES, in seconds since you arrive (owner's brief, 2026-12-23). laid out on what the song does: 1:28 it opens up, 1:37 its peak, 1:55 to 2:01 it holds its breath, from 2:45 its loudest stretch.
  // the song starts at `song`, so its 1:37 is heard at 1:47 here: move song, and move clips, last and end by as much
  time: {
    song: 10,              // 0:10  Don't Be So Serious comes in over the surf (levels: the next line)
    push: 60,              // 1:00  about when you reach the dial: the moon is as close as it comes, and from here it gives way little by little
    clips: 98,             // 1:38  the sky opens with a surge as the song does; the second clip's surge pulls right on its 1:37
    last: 146,             // 2:26  the last clip has just gone, and with a surge the last push begins (the five and their gaps run for 47 s from clips: with more or fewer of them, move this)
    end: 170,              // 2:50  the moon can be pushed all the way out. if it is still not stopped, every surge from here on is lighter (mercy)
    reach: [.42, .74, .80, 1]},   // how far the moon can be pushed at push, clips, last and end, as a part of the way; in between it grows evenly. come late and you only have to do what is left
  song: {level: .45, in: 6, solved: .65, rise: 8},   // its level and the seconds it fades in; stopped: the level it swells to, and over how long. it then plays to its end (6:13)
  spawn: [0, 120],         // where you arrive, x and z (the water is at z 0, the dial at 3.3). 2.6 m a second on foot, 4.4 running
  arrive: .040,            // how far the moon's middle is from the sun's as you arrive ...
  closest: .024,           // ... and the nearest it ever comes: a thread of sun is always left (under .021 the ring of totality begins to show)
  creep: 60,               // seconds it takes to get there
  hint: 14,                // seconds after you arrive: the line that says what is happening
  // the pushing
  out: .235,               // how far out the empty ring hangs
  fit: .024, keep: 1.1,    // the moon has to lie this close to the ring's middle, for this many seconds
  push: .112,              // how hard your hands push
  pull: [.045, .070],      // how hard the sun draws it back: almost covered, and out at the ring
  heavy: 1.35,             // how fast it loses its way: higher is stiffer
  lane: .020, off: .060,   // stray this far to the side of the line, and this much is added to the pull
  dir: 2.68, sway: .38, turn: 17,   // where the ring hangs (0 right, 1.57 up, 3.14 left), how far it swings to either side of that, seconds for one swing
  mercy: {after: 0, by: .78},   // after this many surges past time.end all of it, pull, swing and precision, grows lighter by this much with each one more: nobody stays stuck
  // the surges: it overpowers you for a while and drags the moon back. each is announced by the light and the rumble before it pulls
  surge: {first: 1, from: .26, every: [4, 6.5], warn: 1.0, last: 2.0, fade: 1.1, pull: .16, tire: .98,   // first, every: seconds with your hands on the stone, but never before the way is from · warn: light and rumble only · then last seconds of pull, dying in fade · tire: each a little weaker
    dim: .42, shake: .0032, rumble: .55, sound: .7, surf: .45, song: .85},                   // dim: light lost · shake: radians, 0 for none · rumble, sound: loudness (made here; surge.mp3) · surf, song: what is left of them
  // the pictures in the sky
  sky: {at: .50, stall: .80,                       // they begin at time.clips, once the moon has been this far; and until the last has gone it cannot be pushed beyond stall
    clips: ['clip-1.mp4', 'clip-2.mp4', 'clip-3.mp4', 'clip-4.mp4', 'clip-5.mp4'],    // assets/video/beach/, one after another
    sounds: ['clip-1.mp3', 'clip-2.mp3', 'clip-3.mp3', 'clip-4.mp3', 'clip-5.mp3'],   // assets/audio/beach/, each starts with its clip. empty or missing: the clip's own sound
    surge: 'surge.mp3',                            // assets/audio/beach/, with every surge. empty or missing: only the rumble made here
    opacity: .80, fade: [1.6, 1.4], gap: .5,       // how strong, seconds to come and go, seconds between two
    up: .53, size: .72, feather: .62, colour: .30, tint: [1.0, .80, .76],   // height over the horizon, half its width, how much of it is soft edge, how much of its own colour it keeps, and the light it takes on
    volume: .5, muffle: 1500, song: .85},          // the clips' sound, the frequency above which it is lost in the air (Hz), what is left of the song under it
};
// THE BEACH OF TRUTH (owner brief 2026-12-18; named by the owner the same day): the last area, and there is no way back. the tunnel's light lets you out on a beach at dusk, facing the sea. the sun stands low over
// it and the moon has all but covered it; you hold the moon back until it lets the sun go (owner, 2026-12-23; before, you closed it yourself, and ?task=1|2|3 still do). everything is drawn by shaders that share one sky function, so the sea reflects exactly what is above. its own scene; no lights.
// owner review 2026-12-21 ("fake, like a Roblox game"): the clouds are now a marched volume kept in a panorama; the sea is a mesh of real waves whose
// roughness blurs what it reflects; the land is mirrored in the water; the rocks are eroded stones with a stone's surface

const SKY_GLSL = `
const vec3 BRK = vec3(.0995, .2239, -.9695);
uniform vec3 uSun, uMoon; uniform float uRad, uRise, uCov, uTot, uSeam, uGath, uT, uMix, uHand, uStr, uPic; uniform vec4 uPicS; uniform sampler2D tCA, tCB, tNoi, tPic;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
// the clouds: a panorama of the sky's upper half, light in rgb, what they let through in a. lod blurs it for rough reflections
vec4 clouds(vec3 d, float lod){ vec2 u = vec2(atan(d.x, -d.z) / 6.28318 + .5, sqrt(clamp(d.y, 0., 1.))); return mix(textureLod(tCA, u, lod), textureLod(tCB, u, lod), uMix); }
float ang(vec3 a, vec3 b){ return acos(clamp(dot(a, b), -1., 1.)); }
float seam_ = 1.; const float DIM = ${ECLIPSE.surge.dim.toFixed(3)};
vec3 sky(vec3 d, float sf){   // sf: how blurred, in radians (0: the sky itself)
  float e = max(d.y, 0.), cs = dot(d, uSun);
  vec2 hz = normalize(d.xz + 1e-5); float ca = dot(hz, normalize(uSun.xz + 1e-5));
  // (owner's picture, 2026-12-23: a quiet, lonely dusk.) charcoal and slate from the arrival to the end, a grey mist low over the sea; only the air close round the sun, then the ring, is crimson.
  // the arrival keeps a faint pale break low in the cloud where the sun will come
  float cb = max(dot(d, BRK), 0.), a = ang(d, uSun);
  vec3 c = mix(mix(vec3(.050, .058, .068), vec3(.044, .052, .056), uRise), mix(vec3(.023, .036, .054), vec3(.019, .034, .048), uRise), smoothstep(0., .55, e));
  c += (vec3(.083, .084, .087) * pow(cb, 22.) + vec3(.025, .027, .031) * pow(cb, 5.)) * pow(1. - uRise, 3.);
  // it takes the grey's place there instead of lying on it: red light added to slate makes pink (owner, 2026-12-23)
  float gl = (exp(-a * a * 17.) * .58 + exp(-a * 4.2) * .22) * uRise * (1. - .5 * uTot) * (1. - .55 * uStr); c = c * (1. - gl) * (1. - gl) + vec3(.260, .0125, .0080) * gl;
  // ice, far above the clouds: long combed streaks that take the sun's colour first
  if (d.y > 0.) { vec2 q = mat2(.92, .39, -.39, .92) * d.xz / (d.y + .16); float lo = log2(1. + sf * 260.), st = textureLod(tNoi, q * vec2(.035, .16) + vec2(uT * .00012, .3), lo).r, comb = textureLod(tNoi, q * vec2(.06, .9) + st * .12, lo + .5).r;
    float ice = smoothstep(.44, .72, st) * smoothstep(.25, .75, comb) * smoothstep(.02, .20, d.y); c += ice * ((vec3(.022, .022, .029) + vec3(.062, .064, .067) * pow(cb, 9.)) * pow(1. - uRise, 3.) + (vec3(.011, .013, .016) + vec3(.17, .0085, .0055) * pow(max(cs, 0.), 18.)) * uRise) * (1. - .6 * uTot); }
  vec4 cl = mix(vec4(0., 0., 0., 1.), clouds(d, log2(1. + sf * 340.)), smoothstep(-.002, .012, d.y) * (1. - .45 * uRise));   // they thin to a haze as the sun comes
  // the seam: the red line on the horizon. as the sun comes it gathers toward it
  float lw = 1. / 520. + sf * .8, line = exp(-abs(d.y) / lw) * 1.6 / (520. * lw) + exp(-abs(d.y) * 60. / (1. + sf * 30.)) * .14;
  c += vec3(1.25, .09, .065) * seam_ * line * uSeam * mix(1., pow(max(ca, 0.), 40.) * 2.2 + .25, uGath) * (1. - .97 * uRise);
  // the sun, its halo dimmed as the moon covers it
  float disk = smoothstep(uRad * 1.015 + sf, uRad * .94 - sf, a) * step(0., d.y);
  vec3 sc = mix(vec3(.50, .012, .006), vec3(1.12, .026, .009), pow(max(1. - pow(a / uRad, 2.), 0.), .8));   // an ember seen through mist, darker and redder toward its rim, never darker than the glow behind it
  float nt = smoothstep(.62, .86, uCov) * (1. - uTot);   // nearly total: the disk goes black, and its rim catches
  float am = ang(d, uMoon), mr = uRad * 1.015, moon = smoothstep(mr + sf, mr * mix(.90, .99, uTot) - sf, am);
  c += vec3(.62, .040, .018) * exp(-max(a - uRad, 0.) * mix(13., 27., uStr)) * mix(.42, .80, uStr) * uRise * (1. - .85 * uCov);
  c = mix(c, max(sc, c), disk * (1. - moon) * step(-uRad * 1.2, uSun.y) * smoothstep(.06, .02, sf));
  // the pictures: thrown on the air up there, behind the moon and among the clouds, so the sea and the wet sand give them back too. uPicS: sine and cosine of their height, half their width and height
  float pk = 0.; vec3 pic = vec3(0.); if (uPic > .001) { float w = d.y * uPicS.x - d.z * uPicS.y; if (w > .2) { vec2 q = vec2(d.x, d.y * uPicS.y + d.z * uPicS.x) / w / uPicS.zw; if (max(abs(q.x), abs(q.y)) < 1.) {
    vec4 t = textureLod(tPic, q * .5 + .5, log2(1. + sf * 420.)); pk = uPic; pic = t.rgb * pk; c = c * (1. - .55 * t.a * pk) + pic * .5; } } }
  // the moon: a dark disk, faint until it meets the sun, then with the lit air in front of it; only at the ring is it black
  c *= 1. - moon * mix(max(.30 * uRise, .8 * uHand), mix(.74, .93, max(uTot, nt)), smoothstep(0., .25, uCov));
  // the sun behind it wraps a little way in over its edge
  float in_ = max(mr - am, 0.) / uRad; c += vec3(.95, .034, .012) * moon * exp(-a * a / (uRad * uRad) * .55) * (exp(-in_ * 9.) * .62 + exp(-in_ * 2.6) * .20) * uRise * (1. - uTot) * (1. - .85 * nt);
  c = c * cl.a + cl.rgb * (1. - .8 * moon * smoothstep(0., .25, uCov)) + pic * .5 * (1. - moon);
  float r = max(am - mr, 0.) + sf * .5;
  c += mix(vec3(.60, .64, .70), vec3(1.1, .060, .028), smoothstep(0., .2, uCov)) * exp(-abs(am - mr) * mix(330., 150., uCov) / (1. + sf * 200.)) * max(uHand, .07 * uRise) * (1. - uTot) * (.35 + .65 * uCov) * (1. + 1.3 * uStr);   // the moon's edge catches a little light, more while you hold it: against so dark a sky it would be lost without
  // the ring: a thread of light, a little fuller low on the left, and a small red glow about it
  vec3 off = d - uMoon; float limb = .78 + .22 * clamp(dot(vec2(dot(off, normalize(vec3(-uMoon.z, 0., uMoon.x))), off.y) / max(am, .001), vec2(-.86, -.5)), -1., 1.);
  c += (vec3(1.5, .15, .10) * (exp(-r * 60.) * .24 + exp(-r * 11.) * .045) + vec3(4.4, .72, .44) * exp(-r * 400.) * 1.35 * limb) * (1. - moon) * uTot * (.93 + .07 * sin(uT * .5)) * mix(1., cl.a, .5);
  // nearly total: the same thread, red and burning, strongest where the sun still shows; and a corona that draws in tight when the eclipse surges
  if (nt > 0.) { float side = dot(normalize(off + 1e-5), normalize(uSun - uMoon + 1e-5)); c += nt * uRise * (1. - moon) * (vec3(1.5, .050, .022) * exp(-r * mix(24., 58., uStr)) * mix(.20, .34, uStr) + vec3(3.6, .105, .046) * exp(-r * mix(300., 210., uStr)) * (.22 + .9 * smoothstep(-.5, 1., side)) * mix(.9, 1.5, uStr)) * mix(1., cl.a, .5); }
  c *= 1. - DIM * uStr * smoothstep(.12, .50, a);   // a surge takes the light, but not from the sun
  return c;
}
// the air low over the sea in that direction, without the red line that lies behind it: what far things fade into
vec3 murk(vec3 V, float y, float sf){ seam_ = 0.; vec3 c = sky(normalize(vec3(V.x, y, V.z)), sf); seam_ = 1.; return c; }
// the light on everything that lies here: the dusk from above, and a little warmth from the sea's side. SUNL: the low sun itself, dim through the mist
const vec3 SUNL = vec3(.80, .085, .040);
vec3 air(vec3 N){ return mix(vec3(.330, .385, .450) * (.42 + .58 * N.y) + vec3(.66, .550, .520) * pow(max(dot(N, BRK) * .7 + .3, 0.), 1.5),
    (vec3(.330, .392, .450) * (.42 + .58 * N.y) + vec3(.40, .080, .050) * pow(max(dot(N, uSun) * .6 + .4, 0.), 2.)) * (1. - .15 * uTot), uRise) * (1. - DIM * uStr); }
vec3 sunOn(vec3 N, vec3 N0){ return SUNL * uRise * (1. - .95 * uCov) * max(dot(N, uSun), 0.) * smoothstep(-.03, .25, dot(N0, uSun)); }`;
// 8 bits have too few steps for a dusk this dark: noise a level or two either way, triangular, each channel its own, laid on in the display's own steps (its curve is near a square root)
const DITH = `vec3 dith(vec3 c){ vec2 q = gl_FragCoord.xy + floor(fract(uT * 3.7) * 61.); vec3 n = vec3(h21(q), h21(q + 17.), h21(q + 41.)) + vec3(h21(q + 5.), h21(q + 29.), h21(q + 67.)) - 1.; c = sqrt(max(c, 0.)) + n * 2. / 255.; c = max(c, 0.); return c * c; }\n`;

// the beach's height (the shader's sandY, in js): a gentle slope up from the water, its edge wavering so the waterline is not a ruled line
const sandY = (x, z) => (z < 30 ? z * .035 : 1.05 + (z - 30) * .012) + dune(x, z) + (.03 * Math.sin(x * .21) + .02 * Math.sin(x * .53 + 1.3)) * Math.max(0, Math.min(1, (9 - z) / 9)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, (9 - z) / 9)));

// noise that repeats, for the textures drawn once by the graphics card
const HASHES = `float h1(vec3 p){ p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yxz + 19.19); return fract((p.x + p.y) * p.z); }
  vec3 h3(vec3 p){ return vec3(h1(p), h1(p + 17.3), h1(p + 41.7)); }
  #define C(o) h1(mod(i + o, per))
  float vn3(vec3 p, float per){ vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(mix(C(vec3(0.)), C(vec3(1.,0.,0.)), f.x), mix(C(vec3(0.,1.,0.)), C(vec3(1.,1.,0.)), f.x), f.y), mix(mix(C(vec3(0.,0.,1.)), C(vec3(1.,0.,1.)), f.x), mix(C(vec3(0.,1.,1.)), C(vec3(1.)), f.x), f.y), f.z); }
  float fb3(vec3 p, float per){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * vn3(p * per, per); per *= 2.; a *= .5; p.z += .137; } return s; }
  vec2 wor(vec3 p, float per){ vec3 q = p * per, i = floor(q), f = fract(q); vec2 m = vec2(9.);   // the nearest two of scattered points
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(x, y, z), d = o + h3(mod(i + o, per)) - f; float l = dot(d, d); if (l < m.x) m = vec2(l, m.x); else if (l < m.y) m.y = l; } return sqrt(m); }`;

export async function buildShore({THREE, renderer, audio, low = () => false}){   // low: is this the low tier just now
  const land = await (await fetch(new URL('../../assets/models/land.bin', import.meta.url))).arrayBuffer();
  const scene = new THREE.Scene();
  const RAD = .1, U = {uSun: {value: new THREE.Vector3(0, -.2, -1).normalize()}, uMoon: {value: new THREE.Vector3(0, 1, 0)}, uRad: {value: RAD},
    uRise: {value: 0}, uCov: {value: 0}, uTot: {value: 0}, uSeam: {value: 1}, uGath: {value: 0}, uT: {value: 0},
    uMix: {value: 0}, uHand: {value: 0}, uStr: {value: 0}, uPic: {value: 0}, uPicS: {value: new THREE.Vector4()}, tPic: {value: null}, tCA: {value: null}, tCB: {value: null}, tNoi: {value: null}, tWav: {value: null}, tMir: {value: null}, tShd: {value: null}, uRes: {value: new THREE.Vector2(1, 1)}, uMir: {value: 0}};
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const pass = (frag, uniforms = {}) => new THREE.ShaderMaterial({uniforms, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;\n' + frag, depthTest: false, depthWrite: false});
  const draw = (m, rt, layer) => { const old = renderer.getRenderTarget(), ac = renderer.autoClear; quad.material = m; renderer.autoClear = false; renderer.setRenderTarget(rt, layer); renderer.render(quad, qCam); renderer.setRenderTarget(old); renderer.autoClear = ac; };
  // the beach is built while you walk through Threshold, so it gives way: each shader is waited for without holding the page, and a frame gets through between steps
  const rest = () => new Promise(r => setTimeout(r, 8)), warm = async (m, rt) => { const old = renderer.getRenderTarget(); quad.material = m; renderer.setRenderTarget(rt); renderer.compile(quad, qCam); renderer.setRenderTarget(old);
    const p = renderer.properties.get(m).currentProgram; for (let i = 0; p && !p.isReady() && i < 400; i++) await new Promise(r => setTimeout(r, 25)); };
  const tex = async (n, frag, uniforms) => { const rt = new THREE.WebGLRenderTarget(n, n, {type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 8}); rt.texture.addEventListener('dispose', () => rt.dispose()); const m = pass(HASHES + frag, uniforms); await warm(m, rt); draw(m, rt); m.dispose(); return rt.texture; };
  // a height, H(u) read from tN, made into slopes (rg) with the height kept (b)
  const relief = (src, H) => tex(1024, `uniform sampler2D tN; float H(vec2 u){ ${H} } void main(){ float e = 1. / 1024.; gl_FragColor = vec4(vec2(H(v + vec2(e, 0.)) - H(v - vec2(e, 0.)), H(v + vec2(0., e)) - H(v - vec2(0., e))) * 512., H(v), 1.); }`, {tN: {value: src}});
  // r: soft noise, g: the lace foam leaves on water, b: broken stone, a: fine grain
  U.tNoi.value = await tex(1024, `void main(){ vec3 p = vec3(v, .3), w = p + vec3(fb3(p, 4.) - .5, fb3(p + .31, 4.) - .5, 0.) * .11;
    vec2 a = wor(w, 9.), b = wor(w + .37, 21.), c = wor(p + .11, 48.);
    float lace = max(smoothstep(.2, .02, a.y - a.x), max(.8 * smoothstep(.22, .02, b.y - b.x), .55 * smoothstep(.3, .05, c.y - c.x)));
    vec2 s = wor(w, 5.), t = wor(w + .7, 13.); float stone = .5 * smoothstep(0., .45, s.y - s.x) + .28 * smoothstep(0., .5, t.y - t.x) + .3 * fb3(p, 16.);
    gl_FragColor = vec4(fb3(p, 4.), lace, stone, vn3(p * 256., 256.) * .5 + vn3(p * 128., 128.) * .5); }`);
  // broken stone, for the concrete
  U.tRoc = {value: await relief(U.tNoi.value, 'vec4 t = textureLod(tN, u, 0.); return t.b * .75 + t.r * .45;')};
  // basalt (owner, 2026-12-23): it breaks along upright joints into plates, each tilted its own way, small ones within the large, with deep cracks between and a pitted face
  { const h = await tex(1024, `vec2 plate(vec2 q, vec2 per, float s){ vec2 g = q * per, i = floor(g), f = fract(g); float a = 9., b = 9., h = 0.;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 o = vec2(x, y); vec3 r = h3(vec3(mod(i + o, per), s)); vec2 d = o + .05 + r.xy * .9 - f; float l = dot(d, d); if (l < a) { b = a; a = l; h = r.z + dot(d, h3(vec3(mod(i + o, per), s + 7.)).xy - .5) * 1.3; } else if (l < b) b = l; }
      return vec2(h, sqrt(b) - sqrt(a)); }
    void main(){ vec3 p = vec3(v, .3); vec2 w = v + vec2(fb3(p, 5.) - .5, fb3(p + .31, 5.) - .5) * .045;
      vec2 A = plate(w, vec2(5., 2.), 1.), B = plate(w + .13, vec2(12., 6.), 2.), D = plate(w + .37, vec2(37., 25.), 3.); vec3 w3 = vec3(w, .3); float rg = 1. - abs(fb3(p + .6, 11.) * 2. - 1.);
      gl_FragColor = vec4(.46 * A.x * mix(.35, 1., smoothstep(0., .05, A.y)) + .29 * B.x * mix(.45, 1., smoothstep(0., .07, B.y)) + .12 * D.x * mix(.6, 1., smoothstep(0., .12, D.y)) + .13 * rg + .06 * vn3(p * 128., 128.) - .09 * smoothstep(.34, .12, wor(w3, 34.).x)); }`);
    U.tCrg = {value: await relief(h, 'return textureLod(tN, u, 0.).r;')}; h.dispose(); }
  // bark: furrows that part and join along the grain, finer ones between them, plates of it standing proud, then the fibres. one turn wide, 4 m long
  U.tBrk = {value: await relief(U.tNoi.value, `float w = textureLod(tN, u, 0.).r; u.x += (w - .5) * .35;
    return .5 + .30 * w - .78 * textureLod(tN, u, 1.5).g - .26 * textureLod(tN, vec2(u.x * 2. + .4, u.y * 2.), 1.5).g + .24 * textureLod(tN, vec2(u.x, u.y), 1.).b + .12 * textureLod(tN, u, 0.).a;`)};
  // the wind's ripples: slopes in rg, their squares in b, so a mip knows how rough the water it averages is
  U.tWav.value = await tex(512, `void main(){ vec2 g = vec2(0.); for (int i = 0; i < 64; i++) { float f = float(i), k = 2. + 34. * pow(h1(vec3(f, 1., 2.)), 1.7), a = (h1(vec3(f, 3., 4.)) - .5) * 2.5;
      vec2 q = floor(vec2(sin(a), cos(a)) * k + .5); float l = max(length(q), 1.); g += q / l * cos(6.28318 * (dot(q, v) + h1(vec3(f, 5., 6.)))) * pow(l, -.35); } g *= .115; gl_FragColor = vec4(g, dot(g, g), 1.); }`);

  // ---------- the clouds: a slab of vapour 1.3 to 2.9 km up, marched into a panorama and lit by the low sun from beneath and behind. three
  // panoramas turn over: one fades into the next while the third is drawn a strip at a time, so a moving sky costs a sliver of each frame
  const vol = new THREE.WebGL3DRenderTarget(64, 64, 64, {depthBuffer: false}); { const t = vol.texture; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.type = THREE.UnsignedByteType;
    const m = pass(HASHES + 'uniform float uZ;void main(){vec3 p=vec3(v,uZ);float w=1.-wor(p,4.).x,x=1.-wor(p+.5,9.).x,y=1.-wor(p+.2,18.).x;gl_FragColor=vec4(fb3(p,4.),w*.6+x*.27+y*.13,x*.6+y*.4,1.);}', {uZ: {value: 0}});
    await warm(m, vol); for (let i = 0; i < 64; i++) { if (i % 16 === 15) await rest(); m.uniforms.uZ.value = (i + .5) / 64; draw(m, vol, i); } m.dispose(); }
  const PW = 3072, PH = 768, STR = 72, pano = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(PW, PH, {type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false}));
  const cloudM = pass(`precision highp sampler3D; uniform sampler3D tV; uniform vec3 uSun; uniform float uRise, uTot, uT;
    const float R0 = 6371., H0 = 1.3, H1 = 2.9;
    float shell(vec3 d, float h){ float b = R0 * d.y; return -b + sqrt(b * b + h * (2. * R0 + h)); }   // km along the ray to a height
    float dens(vec3 p, float hz, bool fine){ float y = (p.y - H0) / (H1 - H0); if (y < 0. || y > 1.) return 0.; vec3 q = vec3(p.x + uT * .012, p.y, p.z + uT * .004);
      float big = texture(tV, q * vec3(.021, 0., .034) + vec3(.13, .4, .7)).r, mid = texture(tV, q * vec3(.075, .12, .1)).g;
      float cov = mix(.67, .50, uRise) - .16 * hz * uRise - .05 * (1. - uRise) * hz;                 // fewer of them where the sun will climb
      float prof = smoothstep(0., .16, y) * smoothstep(1., .35, y), n = (big * .62 + mid * .5) * mix(.86, 1., prof) - (1. - cov) * .86;
      n = min(n * 5.6, 1.) * prof; if (n <= 0.) return 0.;
      if (fine) { vec3 e = texture(tV, q * vec3(.31, .42, .37)).rgb, e2 = texture(tV, q * 1.13).rgb; float nr = smoothstep(16., 4., length(p.xz)); vec3 e3 = texture(tV, q * 3.3 + e.r * .06).rgb; n -= (1. - .8 * n) * ((1. - e.g) * .85 + (1. - e2.g) * .5 + (1. - e3.b) * .42 * nr); }
      return max(n, 0.) * 1.2; }
    float hg(float c, float g){ return (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .0796; }
    void main(){ float az = (v.x - .5) * 6.28318, dy = v.y * v.y, ch = sqrt(max(1. - dy * dy, 0.)); vec3 d = vec3(sin(az) * ch, max(dy, .002), -cos(az) * ch);
      float t0 = shell(d, H0), t1 = min(shell(d, H1), t0 + 16.), dt = (t1 - t0) / 84., T = 1.; vec3 L = vec3(0.);
      float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), hz = exp(-pow(az / .42, 2.)) * smoothstep(.75, .3, dy);
      // the light: a pale break low over the sea at first, then the sun itself, always from low in front
      vec3 sd = normalize(mix(vec3(.0995, .2, -.9695), vec3(uSun.x, max(uSun.y, 0.) + .06, uSun.z), uRise));
      float c = dot(d, sd); vec3 sc = (vec3(.242, .248, .258) * pow(1. - uRise, 3.) + mix(vec3(.080, .093, .107), vec3(.55, .020, .012), smoothstep(.925, .99, c)) * uRise) * (1. - .88 * uTot), low = mix(vec3(.034, .038, .045), vec3(.030, .034, .037), uRise), top = mix(vec3(.022, .028, .038), vec3(.018, .026, .034), uRise);
      float ph = hg(c, .72) * .62 + hg(c, -.15) * .7;
      for (int i = 0; i < 84; i++) { vec3 p = d * (t0 + (float(i) + jit) * dt); p.y += dot(p.xz, p.xz) / (2. * R0);
        float n = dens(p, hz, true); if (n <= .002) continue; float y = (p.y - H0) / (H1 - H0), o = 0., l = .09;
        for (int k = 0; k < 5; k++) { o += dens(p + sd * l, hz, k < 2) * l * 6.75; l *= 1.85; }
        vec3 li = sc * ph * (exp(-o) + .38 * exp(-o * .25) + .12 * exp(-o * .07)) * (1. - .6 * exp(-n * 5.)) * 3.1;   // one bounce, then many, softer each time
        li += mix(low, top, y) * (.55 + .8 * (1. - n)); float a = exp(-n * 7.5 * dt); L += T * li * (1. - a); T *= a; if (T < .01) break; }
      float far = exp(-t0 * .026); gl_FragColor = vec4(L * far, mix(1., T, far)); }`, {tV: {value: vol.texture}, uSun: U.uSun, uRise: U.uRise, uTot: U.uTot, uT: U.uT});
  let ci = 0, cstr = 0;   // which panorama is being drawn, and which strip of it
  function strip(a, b){ const rt = pano[ci], x = Math.round(PW * a); rt.scissorTest = true; rt.scissor.set(x, 0, Math.round(PW * b) - x, PH); rt.texture.generateMipmaps = b === 1; draw(cloudM, rt); }
  function allClouds(){ ci = 0; strip(0, 1); U.tCA.value = U.tCB.value = pano[0].texture; ci = 1; cstr = 0; U.uMix.value = 0; }
  function drift(){ strip(cstr / STR, (cstr + 1) / STR); U.uMix.value = ++cstr / STR;
    if (cstr === STR) { U.tCA.value = U.tCB.value; U.tCB.value = pano[ci].texture; U.uMix.value = 0; cstr = 0; ci = (ci + 1) % 3; } }
  const VS = 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
  // centroid: where a pixel only grazes a sliver of rock, its place would otherwise be reckoned from beyond the sliver's edge, far out to sea, and it takes the bright sky's
  // colour for one frame. those were the lights that flashed in the mountains (owner, 2026-12-21)
  const cen = t => t.replace(/\bvarying /g, 'centroid varying ');
  const mat = (frag, extra = {}) => new THREE.ShaderMaterial({uniforms: U, ...extra, vertexShader: cen(extra.vertexShader || VS), fragmentShader: cen(SKY_GLSL + DITH + 'varying vec3 vW;\n' + frag)});
  const WAVES = DUNE_GLSL + `float sandY(vec2 p){ return (p.y < 30. ? p.y * .035 : 1.05 + (p.y - 30.) * .012) + dune(p) + (.03 * sin(p.x * .21) + .02 * sin(p.x * .53 + 1.3)) * smoothstep(9., 0., p.y); }
    float swash(float x){ return 1.75 + 1.35 * sin(uT * .42 + x * .03) + (textureLod(tNoi, vec2(x * .02, uT * .012), 0.).r - .5) * 1.6; }
    // the swell, and the breakers: a line of water that steepens as it nears the beach and falls. x its height, y the foam on it
    float wob(float x){ return (textureLod(tNoi, vec2(x * .0045, .37), 2.).r - .5) * 26.; }
    vec2 breaker(vec2 p){ float sh = -p.y, f = (sh + uT * 1.5 + wob(p.x)) / 12.5, id = floor(f); f = fract(f); float on = smoothstep(.2, .55, textureLod(tNoi, vec2(p.x * .011 + id * .37, id * .61), 1.).r + .1);
      float am = smoothstep(-1., 5., sh) * smoothstep(44., 13., sh) * on, h = smoothstep(0., .1, f) * exp(-max(f - .1, 0.) * 7.);
      return vec2(h * am * .34, smoothstep(0., .05, f) * exp(-max(f - .1, 0.) * 4.2) * smoothstep(19., 9., sh) * smoothstep(-1.5, 1., sh) * on); }
    float swell(vec2 p){ return smoothstep(2., 60., -p.y) * (.12 * sin(dot(p, vec2(.045, .2)) - uT * 1.42) + .08 * sin(dot(p, vec2(-.12, .31)) - uT * 1.83 + 1.) + .045 * sin(dot(p, vec2(.29, .52)) - uT * 2.4 + 2.)); }
    float seaH(vec2 p){ return swell(p) + (p.y > -50. ? breaker(p).x : 0.); }`;
  const BEACH = WAVES + `
    uniform sampler2D tWav, tMir, tShd; uniform vec2 uRes; uniform float uMir;
    // the wind's ripples at four sizes, the finest a hand long, drifting in; xy the slope, z the mean square of what this pixel cannot show
    vec3 ripples(vec2 p){ vec3 a = texture2D(tWav, p / 41. - uT * vec2(.004, .011)).xyz, b = texture2D(tWav, mat2(.8, -.6, .6, .8) * p / 13.7 - uT * vec2(-.013, .024)).xyz, c = texture2D(tWav, mat2(.5, .866, -.866, .5) * p / 3.9 - uT * vec2(.05, .061)).xyz, f = texture2D(tWav, mat2(.94, -.34, .34, .94) * p / 1.27 - uT * vec2(-.09, .14)).xyz;
      vec3 v2 = max(vec3(a.z - dot(a.xy, a.xy), b.z - dot(b.xy, b.xy), c.z - dot(c.xy, c.xy)), 0.); float vf = max(f.z - dot(f.xy, f.xy), 0.);
      return vec3(a.xy * .55 + mat2(.8, .6, -.6, .8) * b.xy * .7 + mat2(.5, -.866, .866, .5) * c.xy * .6 + mat2(.94, .34, -.34, .94) * f.xy * .55, dot(v2, vec3(.3, .49, .36)) + vf * .3); }
    // what lies above, seen in water: the sky blurred by the water's roughness, and the land mirrored over it
    vec3 reflected(vec3 V, vec3 N, float s2, float bend){ vec3 R = reflect(V, N); R.y = abs(R.y) + .002; float w = sqrt(s2);
      vec3 c = sky(normalize(R), .012 + w * 1.1); vec4 m = textureLod(tMir, gl_FragCoord.xy / uRes + vec2(N.x, -abs(N.z) * .6) * bend, clamp(w * 22., 0., 5.)); return mix(c, m.rgb / max(m.a, .001), clamp(m.a, 0., 1.)); }
    float fresnel(float c, float s2){ return .02 + .98 * pow(1. - c, 5. * exp(-2.7 * sqrt(s2))) / (1. + 22.7 * pow(s2, .75)); }
    // the path of light the sun lays on rough water: how many of its facets are turned to throw the sun at you
    vec3 path(vec3 V, vec3 N, float s2, float F){ vec3 H = normalize(uSun - V); vec2 q = H.xz / H.y - N.xz / N.y; float k = smoothstep(.02, .06, .012 + sqrt(s2) * 1.1); s2 += .0016; float D = exp(-dot(q, q) / s2) / (3.1416 * s2 * pow(H.y, 4.));
      return (vec3(2.2, .20, .095) * (1. - uCov) * uRise + vec3(.70, .078, .056) * uTot) * F * D * k * .0314 / (4. * max(dot(-V, N), .06)) * smoothstep(-.1, .02, uSun.y); }
    vec3 foamC(){ return mix(vec3(.135, .148, .165), vec3(.125, .134, .148), uRise) * (1. - .25 * uTot) * (1. - DIM * uStr); }
    // the air between here and there, by distance alone
    float far(float d){ return 1. - exp(-max(d - 60., 0.) * .0030); }
    // sea mist: thick along the ground, thinning upward; it takes the colour of the sky low down behind it
    vec3 mist(vec3 c, vec3 V, float d, float y){ return mix(c, murk(V, .07, .08) * .9, (1. - exp(-max(d - 9., 0.) * .0078)) * mix(1., .8, uRise) * exp(-max(y, 0.) * .03)); }`;

  const PC = ECLIPSE.sky;
  // the sky dome
  const skyM = mat('void main(){ gl_FragColor = vec4(dith(sky(normalize(vW - cameraPosition), 0.)), 1.); }', {side: THREE.BackSide, depthWrite: false});
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3500, 48, 24), skyM); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);

  // the sea: a mesh, fine by the beach and coarser to the horizon, carrying the swell and the breakers; ripples below its grain are slopes in a texture
  const seaG = new THREE.BufferGeometry(); { const XS = [], ZS = [], P = [], I = []; for (let i = -110; i <= 110; i++) XS.push(Math.abs(i) <= 80 ? i * .8 : Math.sign(i) * 64 * Math.pow(1.14, Math.abs(i) - 80)); for (let z = 3, d = .2; z > -2600; z -= d, d *= z > -45 ? 1.004 : 1.05) ZS.push(z);
    for (const z of ZS) for (const x of XS) P.push(x, 0, z); const w = XS.length; for (let j = 0; j < ZS.length - 1; j++) for (let i = 0; i < w - 1; i++) { const k = j * w + i; I.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); }
    seaG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); seaG.setIndex(I); }
  const sea = new THREE.Mesh(seaG, mat(BEACH + `
    void main(){
      vec3 V = vW - cameraPosition; float dist = length(V); V /= dist; vec2 p = vW.xz; float depth = vW.y - sandY(p); if (depth < -.01) discard; depth = max(depth, 0.);
      float e = .12 + dist * .004, h0 = seaH(p), near = smoothstep(150., 60., dist); vec2 g = vec2(seaH(p + vec2(e, 0.)) - h0, seaH(p + vec2(0., e)) - h0) / e * near;
      vec3 w = ripples(p); float calm = mix(.35, 1., smoothstep(0., 1.2, depth)) * mix(.5, 1., textureLod(tNoi, p * .006 + uT * .001, 1.).r * 1.3); g += w.xy * calm; float s2 = w.z * calm * calm + .0006 + (1. - near) * .004;
      vec3 N = normalize(vec3(-g.x, 1., -g.y)); float c = max(dot(-V, N), .02), F = fresnel(c, s2);
      vec3 body = vec3(.0095, .0150, .0175);
      body += mix(vec3(.026, .030, .034), vec3(.040, .021, .021), uRise) * (1. - .5 * uTot) * smoothstep(.08, .4, h0) * pow(1. - abs(V.y), 3.) * 1.1;   // light through a crest
      body = mix(body, vec3(.0130, .0155, .0170), exp(-depth * 5.));                                                    // the bed in the shallows
      // the sun's path is not a sheet: it breaks into short level glints that come and go, finer the nearer they are; far out they are finer than a pixel and even out by themselves
      float gl = texture2D(tNoi, p * vec2(.12, .62) + uT * vec2(.011, .031)).r * .55 + texture2D(tNoi, p * vec2(.5, 2.7) - uT * vec2(.05, .09)).r * .45;
      vec3 col = body * (1. - F) + reflected(V, N, s2, .05) * F + path(V, N, s2, F) * (.22 + 1.9 * smoothstep(.42, .66, gl));
      // foam: thrown up on the breaking face, then left behind as lace that thins and tears
      vec2 bk = p.y > -50. ? breaker(p) : vec2(0.), fp = p + g * .4; float lace = texture2D(tNoi, fp * .11 + vec2(0., uT * .004), .7).g * .55 + texture2D(tNoi, fp.yx * .29, .7).g * .30 + texture2D(tNoi, fp * .83).a * .22, th = texture2D(tNoi, p * .035).r;
      float am = clamp(bk.y * (.05 + 1.1 * smoothstep(.40, .68, th)), 0., .85) * mix(.55, 1., smoothstep(.03, .3, depth)), fm = smoothstep(1. - am, 1.45 - am * .7, lace + .12 * am);
      fm = max(fm, smoothstep(.74, 1.1, bk.y + (lace - .5) * .5) * .75 * smoothstep(.1, .35, depth)) * smoothstep(90., 40., dist);
      col = mix(col, foamC() * (.55 + .45 * clamp(.5 - N.z * 1.2, 0., 1.)) * (.45 + .5 * texture2D(tNoi, p * .9).a + .45 * lace), fm * .72);
      float hr = smoothstep(200., 1200., dist); col = mix(col, sky(normalize(vec3(V.x, mix(.03, .004, hr), V.z)), mix(.05, .02, hr)), max(smoothstep(200., 1500., dist) * .9, far(dist) * .5));   // the far sea melts into the horizon's glow, through the haze the land stands in
      gl_FragColor = vec4(dith(col), smoothstep(0., .13, depth));   // its edge thins away over the wet sand
    }`, {transparent: true, side: THREE.DoubleSide, vertexShader: SKY_GLSL + WAVES + 'varying vec3 vW;void main(){vec3 p=position;p.y=seaH(p.xz)*smoothstep(400.,150.,-p.z);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}'}));
  sea.renderOrder = -.5; sea.frustumCulled = false; scene.add(sea);

  // the beach: black volcanic sand. one thing, how much water is in it, makes everything else (owner, 2026-12-23): where the swash has just been it is glossy; higher up the gloss goes first,
  // the sand still dark; past the tide line it is pale, dry and porous. on it pools, and the swash itself running up and back with its lace of foam
  const sandG = new THREE.PlaneGeometry(900, 260, 450, 130); sandG.rotateX(-Math.PI / 2); sandG.translate(0, 0, 124);
  { const ps = sandG.attributes.position; for (let i = 0; i < ps.count; i++) { const z = ps.getZ(i); ps.setY(i, sandY(ps.getX(i), z)); } sandG.computeVertexNormals(); }
  const num = L => L.map(v => v.toFixed(4)).join();
  const sand = new THREE.Mesh(sandG, mat(BEACH + `
    uniform sampler2D tBas;
    // the runs that drain the beach (SAND.runs): x how much water, y the slope of their banks, z the film still running down the middle
    void run(inout vec3 o, vec2 p, float a, float b, float c, float k, float ph, float from, float w, float nz){ w *= mix(1.5, .5, clamp(p.y / from, 0., 1.)); float d = (p.x - a - b * p.y - c * sin(k * p.y + ph)) / w + nz * 1.5, on = smoothstep(from, from * .72, p.y);
      o.x = max(o.x, smoothstep(1.7, .55, abs(d)) * on); o.y += d * exp(-d * d * 1.3) * on * .20 / w; o.z = max(o.z, smoothstep(.62, .30, abs(d + nz)) * on); }
    // a texture read twice, turned and at another size, one giving way to the other in patches as wide as a few strides: its own repeat never lines up
    vec4 loose(vec2 p, float k, float m){ vec4 a = texture2D(tNoi, p * k), b = texture2D(tNoi, mat2(.79, .613, -.613, .79) * p * k * .717 + .37); return (mix(a, b, m) - .5) / sqrt(m * m + (1. - m) * (1. - m)) + .5; }
    float hgt(vec2 p, float m){ return texture2D(tNoi, p * vec2(.045, .16)).r * .10 + texture2D(tNoi, p * .37).r * .035 + loose(p, 1.9, m).a * .0052; }
    void main(){
      vec2 p = vW.xz; vec3 V = vW - cameraPosition; float dist = length(V); V /= dist;
      vec4 sh = abs(p.x) < 64. && p.y > -6. && p.y < 28. ? texture2D(tShd, vec2((p.x + 64.) / 128., (p.y + 6.) / 34.)) : vec4(0.);
      vec4 bs = abs(p.x) < 40. && p.y > 26. && p.y < 134. ? texture2D(tBas, vec2((p.x + 40.) / 80., (p.y - 26.) / 108.)) : vec4(0.); sh.rg = max(sh.rg, bs.rg);   // the basalt's contact, shade and grit (basalt.js)
      float n0 = texture2D(tNoi, p * .31).r, br = texture2D(tNoi, p * vec2(.013, .023) + .3).r, pat = smoothstep(.42, .58, n0 * .4 + br * .6), pl = texture2D(tNoi, p * vec2(.021, .05) + .2).r + sh.r * .13, s = swash(p.x), en = (n0 - .5) * .5;
      vec3 dr = vec3(0.); ${SAND.runs.map(q => `run(dr, p, ${num(q)}, n0 - .5);`).join(' ')}
      float water = max(max(smoothstep(${num(SAND.tide)}, p.y + (br - .5) * 9. + en * 3.), dr.x * mix(.62, .95, n0)), smoothstep(.40, .60, pl) * smoothstep(12., 5., p.y) * .85), damp = smoothstep(.03, .55, water), wet = smoothstep(.40, .88, water);
      float pool = smoothstep(.60, .635, pl) * smoothstep(9., 5.5, p.y) * smoothstep(1., 4., p.y), sheet = smoothstep(s + .05, s - .5, p.y + en), film = dr.z * smoothstep(.40, .56, texture2D(tNoi, p * vec2(.19, .07)).r) * .85, fl = max(max(pool, film), sheet);
      float e = .02 + dist * .002, h0 = hgt(p, pat); vec3 rp = ripples(p * 1.6); vec2 g = mix(vec2(hgt(p + vec2(e, 0.), pat) - h0, hgt(p + vec2(0., e), pat) - h0) / e * mix(1.15, .13, wet), rp.xy * mix(.05, .3, sheet), fl);
      // the wind's ripples, a hand apart, and broad ones behind them; each let go before it is finer than a pixel
      vec2 wd = vec2(.215, .977); float wa = (texture2D(tNoi, p * .11).r - .5), w1 = dot(p, wd) * 44. + wa * 30. + (texture2D(tNoi, p * .5).r - .5) * 6., w2 = dot(p, wd) * 6.4 + wa * 11. + (texture2D(tNoi, p * .037).r - .5) * 16.;
      g += wd * (cos(w1) * .30 * smoothstep(9.5, 4.5, dist) + cos(w2) * .17 * smoothstep(34., 13., dist) * smoothstep(1.5, 5., dist)) * (1. - fl) * mix(1., .16, wet) * smoothstep(.25, .55, n0 + .12); g.x += dr.y * (1. - fl);
      // the dunes: the wind packs their backs smooth and pale and leaves the heavy black grit in the hollows between them
      float hol = 0.; if (p.y > 13.) { float du = dune(p), cr = du * ${(1 / Math.max(SAND.dune, .001)).toFixed(2)}; g += (vec2(dune(p + vec2(.4, 0.)), dune(p + vec2(0., .4))) - du) * 5.5 * (1. - fl); hol = smoothstep(.1, -.6, cr + (n0 - .5) * 1.6) * smoothstep(13., 26., p.y) * (1. - damp); }
      // black volcanic grit: patches of pebbles that stand proud, among sand the water has left smoother here and duller there (owner, 2026-12-22)
      float peb = 0., near = smoothstep(16., 5., dist) * (1. - fl); if (near > 0.) { vec2 pp = p * .83; float pa = texture2D(tNoi, pp).a, ph = smoothstep(.50, .74, pa), bed = max(smoothstep(.36, .66, texture2D(tNoi, p * .071 + .6).r) * smoothstep(13., 6., p.y + en * 4.), max(bs.b, hol * .55));
        g += (vec2(texture2D(tNoi, pp + vec2(.006, 0.)).a, texture2D(tNoi, pp + vec2(0., .006)).a) - pa) * 4.2 * bed * near * (1. - .6 * wet); peb = ph * bed * near; }
      vec4 fine = loose(p, 2.3, pat); float mott = texture2D(tNoi, p * .19 + .4).r, gr = fine.a * .6 + loose(p, .8, 1. - pat).r * .4;
      float R = mix(mix(${num([SAND.dry[1], SAND.dry[0]])}, smoothstep(.3, .7, gr)), mix(${num(SAND.wet)}, smoothstep(.35, .65, mott)), wet), s2 = mix(R * R * R * R, .0006 + rp.z * .08, fl);   // roughness: SAND.dry, and SAND.wet where the water has just left (its fourth power is the slopes' spread)
      vec3 N = normalize(vec3(-g.x, 1., -g.y)); float c = max(dot(-V, N), .02), F = fresnel(c, s2), shd = 1. - .75 * sh.g * uRise * (1. - uCov);   // the stones' long shadows
      vec3 al = (.22 + .62 * gr) * mix(vec3(.128, .128, .130), vec3(.106, .110, .116), pat) * (.80 + .45 * br) * mix(1., .34, damp) * (1.12 - .48 * hol) * (1. - .45 * peb * (1. - wet)) * mix(1., smoothstep(.18, .42, fine.a), .5 * (1. - wet) * near);   // dry sand has pores, dark between the grains
      vec3 col = al * (air(N) + SUNL * uRise * (1. - .95 * uCov) * max(dot(N, uSun), 0.) * shd) * (1. - .8 * sh.r);
      col = col * (1. - F) + (reflected(V, N, s2, .06) + path(V, N, s2, 1.) * mix(.5, 1., fl) * shd) * F * mix(mix(.22, mix(2.6, 1.7, smoothstep(.35, .65, mott)), wet), 1., fl) * (1. - .6 * sh.r);
      // foam: a thin soft lip at the swash's edge, a little lace drawn out behind it, and the line of froth the last one left
      float lace = texture2D(tNoi, p * .16 + vec2(0., uT * .006), .8).g * .48 + texture2D(tNoi, p.yx * .43, .8).g * .32 + texture2D(tNoi, p * 1.1).a * .26, dn = s - p.y - en, am = smoothstep(-.03, .07, dn) * (.70 * exp(-max(dn, 0.) * 8.) + .34 * exp(-max(dn, 0.) * .8));
      float fm = smoothstep(1. - am, 1.4 - am * .7, lace + .28 * am), old = smoothstep(.5, .95, lace) * exp(-pow((p.y - 3.5 - (texture2D(tNoi, vec2(p.x * .03, .7)).r - .5) * 4.) * 2.6, 2.)) * .32 * (1. - sheet);
      col = mix(col, foamC() * (.3 + .45 * gr + .45 * lace), max(fm * .75, old) * smoothstep(70., 25., dist));
      gl_FragColor = vec4(dith(mist(col, V, dist, 0.)), 1.);
    }`));
  scene.add(sand);

  // the land (owner, 2026-12-21: "the same mountains as the photos of the beach from Death Stranding"): out at sea a jagged fin of rock to the right, a small
  // broken one nearer the middle, a long low headland to the left; rugged hills round the bay behind you (assets/blender/land.py); boulders along the waterline
  const SPAWN = new THREE.Vector3(ECLIPSE.spawn[0], 0, ECLIPSE.spawn[1]), ROCKS = [];
  { let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const hs = (x, y) => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); };
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (hs(i, j) * (1 - f) + hs(i + 1, j) * f) * (1 - g) + (hs(i, j + 1) * (1 - f) + hs(i + 1, j + 1) * f) * g; };
    const st = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // points and faces, ready made (assets/blender/land.py); aC: how open each point lies to the sky, and how high the sun must stand to reach it
    const hl = new DataView(land).getUint32(0, true), HILLS = JSON.parse(new TextDecoder().decode(new Uint8Array(land, 4, hl))).map(q => { const o = 4 + hl + q.at, H = new Uint16Array(land.slice(o, o + q.n * 6)), P = new Float32Array(q.n * 3).map((_, i) => q.lo[i % 3] + (q.hi[i % 3] - q.lo[i % 3]) * H[i] / 65535), io = o + q.n * 8, I = land.slice(io, io + q.t * (q.n < 65536 ? 6 : 12));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(land, o + q.n * 6, q.n * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(q.n < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1)); g.computeVertexNormals(); return g; });
    const smooth = (p, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    // a stone: a ball cut by a few dozen planes, the edges between them worn round, then weathered. tall: a sea stack. e: how sharp the edges still are
    const stone = (seed, det, tall, e = 14) => { let q = seed * 7919 + 13; const rr = () => (q = (q * 16807) % 2147483647) / 2147483647, o = seed * 3.7; for (let i = 0; i < 5; i++) rr();
      const src = new THREE.IcosahedronGeometry(1, det).attributes.position, key = new Map(), V = [], I = [], cuts = [], n3 = (a, b, c) => (vn(a + 11, b + c * .71) + vn(b + 5, c + a * .63) + vn(c + 23, a + b * .57)) / 3 - .5;
      const cutAt = (y, d) => { const a = rr() * 6.283, m = Math.sqrt(1 - y * y); cuts.push([m * Math.cos(a), y, m * Math.sin(a), d]); };
      for (let i = 0; i < (tall ? 26 : e > 14 ? 11 : 17); i++) cutAt((rr() * 2 - 1) * (tall ? .35 : 1), .62 + .3 * rr());
      if (tall) for (let i = 0; i < 5; i++) cutAt(.8 + .2 * rr(), .7 + .3 * rr());
      for (let i = 0; i < src.count; i++) { const x = src.getX(i), y = src.getY(i), z = src.getZ(i), id = Math.round(x * 4e3) + ',' + Math.round(y * 4e3) + ',' + Math.round(z * 4e3);
        if (!key.has(id)) { key.set(id, V.length / 3); let sum = .76; for (const c of cuts) { const k = (x * c[0] + y * c[1] + z * c[2]) / c[3]; if (k > .3) sum += Math.pow(k, e); }   // a soft minimum over the planes
          const R = 1.12 * Math.pow(sum, -1 / e) * (1 + .26 * n3(x * 1.7 + o, y * 1.7, z * 1.7) + .16 * n3(x * 4.6 + o, y * 4.6, z * 4.6) + .09 * n3(x * 11 + o, y * 11, z * 11) - (tall ? .1 * vn(Math.atan2(z, x) * 5 + o, y * .8) ** 2 + .035 * vn(y * 14, o) : 0));
          V.push(x * R, y * R, z * R); }
        I.push(key.get(id)); }
      return smooth(V, I); };
    const BIG = [], SMALL = [];
    const rock = (x, y, z, sx, sy, sz) => { const a = r() * 90, k = Math.max(sx, sz), t = .3; (k > .5 ? BIG : SMALL).push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(t * Math.sin(a * 7), a, t * Math.cos(a * 5))), new THREE.Vector3(sx, sy, sz))); };
    for (const [cx, cz, n, sp] of [[-13, 1.5, 11, 5], [14.5, -.5, 9, 4.5], [-30, 4, 12, 8], [31, 3, 12, 8], [-21, 15, 6, 5], [23, 16, 5, 5], [-48, 1, 9, 8], [50, 0, 9, 8]])
      for (let i = 0; i < n; i++) { const x = cx + (r() + r() - 1) * sp, z = cz + (r() + r() - 1) * sp * .55, k = .22 + 1.15 * r() ** 3.2, sx = k * (.9 + r() * .7), sz = k * (.8 + r() * .5);
        rock(x, sandY(x, z) + k * .08, z, sx, k * (.55 + r() * .5), sz); if (k > .3) ROCKS.push([x, z, Math.max(sx, sz) + .3]); }
    for (let i = 0; i < 420; i++) { const c = [-13, 14.5, -30, 31, -21, 23, -48, 50][i % 8], x = c + (r() + r() + r() - 1.5) * 9, z = 2 + (r() + r() - 1) * 6 + (Math.abs(c) < 24 && Math.abs(c) > 20 ? 12 : 0), k = .04 + .14 * r() ** 3; rock(x, sandY(x, z) + k * .1, z, k * (1 + r() * .5), k * (.5 + r() * .3), k); }   // pebbles
    const TRI = `varying vec3 vN; uniform sampler2D tRoc, tCrg;
      // xyz the slope in the world, w the height, projected from three sides
      vec4 tri(sampler2D t, vec3 p, vec3 b){ vec3 x = texture2D(t, p.zy).xyz, y = texture2D(t, p.xz).xyz, z = texture2D(t, p.xy).xyz; return vec4(vec3(0., x.yx) * b.x + vec3(y.x, 0., y.y) * b.y + vec3(z.xy, 0.) * b.z, dot(vec3(x.z, y.z, z.z), b)); }`;
    // the hills, columns of basalt (pipes() in basalt.js). (owner, 2026-12-21: "lights flashing" in them.) dry rock does not mirror the sky, so they no longer do; the sun lights only what it can reach (aC.y); and every
    // grain is let go before it is finer than a pixel, so nothing is left to flicker
    const hillM = mat(BEACH + TRI + `varying vec4 vC, vK;
      void main(){ if (vW.y < (uMir > .5 ? 0. : -.6)) discard;
        vec3 V = vW - cameraPosition; float d = length(V); V /= d; vec3 N0 = normalize(vN), Tn = vec3(-N0.z, 0., N0.x); float px = d * .0016, k2 = smoothstep(.9, .2, px), cap = step(vK.y, .01), s = vK.z, s2 = fract(s * 37.3), e = min(vK.x, vK.y - vK.x);
        // one face of one column: a little rounded, streaked down its length, cracked across at uneven steps, a dark joint on both sides. a joint finer than a pixel is spread over it, not dropped
        vec2 q = cap > .5 ? vW.xz : vec2(vK.x + s * 71., vW.y * .42); vec3 A = texture2D(tCrg, q * .085).xyz, B = texture2D(tCrg, q * .31 + s).xyz; float h = A.z * .6 + mix(.5, B.z, k2) * .4;
        vec3 N = normalize(N0 + (Tn * ((vK.x / max(vK.y, .01) - .5) * .5 * smoothstep(1.4, .5, px) - (A.x * .10 + B.x * .08 * k2)) - vec3(0., A.y * .08 + B.y * .06 * k2, 0.)) * (1. - cap));
        float wj = max(.16, px), joint = .16 / wj * smoothstep(wj * 1.6, 0., e) * (1. - cap), sp = mix(2.2, 6., s2), f = fract(vW.y / sp + s * 9.), wc = max(.10, px), crack = .10 / wc * smoothstep(wc * 1.6, 0., min(f, 1. - f) * sp) * (1. - cap);
        float pat = texture2D(tNoi, vW.xz * .011 + vW.y * .007).r; vec3 al = mix(vec3(.056, .062, .072), vec3(.140, .150, .168), smoothstep(.22, .72, h)) * (.50 + 1.0 * s) * mix(vec3(1.), vec3(1.07, .99, .92), smoothstep(.4, .7, pat)) * (1. - .78 * joint) * (1. - .25 * crack);
        float top = (1. - vC.z) * vC.w * 25.; al = mix(al * (1. + .9 * smoothstep(2.4, 0., top) * (1. - cap)), vec3(.092, .088, .062), smoothstep(1.7, .3, top + (h - .5) * 2.) * smoothstep(.46, .58, pat) * .8);   // the broken rims are paler, and dry grass hangs over some
        float wet = 1. - smoothstep(.8, 5.5, vW.y + (h - .5) * 5.); al *= mix(1., .42, wet);
        // light: the open sky, brighter from the sea; what the bright water throws back; the sun where it reaches
        float ao = vC.x * vC.x * (.6 + .4 * vC.x) * mix(mix(.26, 1., smoothstep(-.5, 13., vW.y - vK.w)), 1., cap), el = asin(clamp(uSun.y, -1., 1.));
        vec3 li = air(N) * ao + vec3(.040, .022, .022) * uRise * max(-N.y * .5 + .5, 0.) * exp(-vW.y * .035) * vC.x;
        li += SUNL * uRise * (1. - .97 * uCov) * mix(max(dot(N, uSun), 0.), max(dot(N0, uSun) * .5 + .10, 0.), smoothstep(.22, .55, px)) * smoothstep(-.02, .22, dot(N0, uSun)) * smoothstep(vC.y - .05, vC.y + .06, el);
        vec3 col = al * li; col = mix(col, foamC() * .7, smoothstep(2.4, .3, vW.y + 2.2 * (texture2D(tNoi, vW.xz * .016 + vec2(0., uT * .003)).r - .35)) * .45);   // surf round its foot
        // (owner, 2026-12-23: the far stacks should dissolve into low sea mist, not be cut out of the sky.) what a rock fades into is the sky right behind it, blurred, so its outline goes with it: with
        // distance, more toward the foot, where the mist lies thick and uneven; and in two sheets of it lying across the slopes, the farther one higher, both drifting
        float wx = (vW.x + vW.z) * .0017, wa = textureLod(tNoi, vec2(wx - uT * .0006, .53), 2.).r, wb = textureLod(tNoi, vec2(wx * .7 + uT * .0004, .19), 2.).r, tear = textureLod(tNoi, vec2(wx * 5. - uT * .002, vW.y * .011), 1.).r;
        float low = exp(-max(vW.y, 0.) * mix(.075, .030, smoothstep(120., 420., d))) * smoothstep(40., 230., d) * (.62 + .6 * textureLod(tNoi, vec2(wx * 1.3 + uT * .0008, vW.y * .006), 2.).r);
        float sheet = 1. - (1. - .45 * exp(-pow((vW.y - 2. - 26. * wa) / 7., 2.)) * smoothstep(90., 220., d)) * (1. - .36 * exp(-pow((vW.y - 16. - 44. * wb) / 9., 2.)) * smoothstep(190., 330., d));
        float hz = 1. - (1. - min(low, .97)) * (1. - far(d) * mix(1., .72, smoothstep(0., 100., vW.y))) * (1. - sheet * smoothstep(.22, .55, tear));
        gl_FragColor = vec4(dith(mix(col, murk(V, max(V.y, .035), .05), hz)), 1.); }`, {side: THREE.DoubleSide, vertexShader: `attribute vec4 aC, aK; varying vec3 vW, vN; varying vec4 vC, vK; void main(){ vW = position; vN = normal; vC = aC; vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`});
    // the stones, instanced (vK: a stone's size)
    const landM = mat(BEACH + TRI + `varying float vK;
      void main(){ if (vW.y < (uMir > .5 ? 0. : -.6)) discard;
        vec3 V = vW - cameraPosition; float d = length(V); V /= d; vec3 N0 = normalize(vN), b = pow(abs(N0), vec3(4.)); b /= b.x + b.y + b.z;
        // the stone: large plates and small ones, and a grain; their slope bends the light
        vec4 A = tri(tCrg, vW * .31, b), B = tri(tCrg, vW * 1.13 + .37, b), D = tri(tCrg, vW * 4.1 + .7, b); float nr = smoothstep(9., 2., d), md = smoothstep(40., 14., d), h = A.w * .50 + mix(.42, B.w, md) * .33 + mix(.42, D.w, nr) * .17; vec3 gr = A.xyz * .165 + B.xyz * .070 * md + D.xyz * .022 * nr; gr *= min(1., 1.3 / (length(gr) + .001)); vec3 N = normalize(N0 - (gr - N0 * dot(gr, N0)));
        float up = vW.y - max(sandY(vW.xz), 0.), wet = 1. - smoothstep(0., .6, up + (h - .5) * .5), cav = smoothstep(.2, .6, h), ao = mix(.3, 1., smoothstep(-.05, .1 + .35 * min(vK, 1.5), up)) * mix(.4, 1., cav);
        vec3 al = mix(vec3(.030, .032, .035), vec3(.112, .112, .114), smoothstep(.22, .62, h)) * mix(1., .42, wet);
        float sp = smoothstep(.55, .75, texture2D(tNoi, vW.xz * .9 + vW.y * .7).a) * smoothstep(.45, .62, texture2D(tNoi, (vW.xz + vW.yy) * .23).r);
        al = mix(al, vec3(.125, .118, .10), sp * smoothstep(.12, .3, up) * smoothstep(.95, .45, up) * .55);                                      // barnacles, up to the highest tide
        al = mix(al, vec3(.080, .083, .062), smoothstep(.5, .85, N0.y) * smoothstep(.45, .62, texture2D(tNoi, vW.xz * .31).r) * (1. - wet) * .28);   // lichen on the tops
        vec3 li = air(N) * ao + sunOn(N, N0) * mix(.5, 1., cav);
        // (owner, 2026-12-23: no plastic sheen.) roughness .88 to .96, wet or dry: water only darkens it. no light along its edges
        float R = mix(.96, .88, cav), s2 = R * R * R * R, c = max(dot(-V, N), .05); vec3 rf = reflect(V, N); rf.y = abs(rf.y) + .003; vec3 col = al * li + sky(normalize(rf), .012 + sqrt(s2) * 1.1) * fresnel(c, s2) * ao * .6;
        gl_FragColor = vec4(mist(col, V, d, vW.y), 1.);
      }`, {side: THREE.DoubleSide, vertexShader: `varying vec3 vW, vN; varying float vK;
      void main(){ mat4 M = modelMatrix; vK = 1.;
      #ifdef USE_INSTANCING
        M = M * instanceMatrix; vK = length(M[0].xyz);
      #endif
        vec4 w = M * vec4(position, 1.); vW = w.xyz; vN = mat3(M) * (normal / vec3(dot(M[0].xyz, M[0].xyz), dot(M[1].xyz, M[1].xyz), dot(M[2].xyz, M[2].xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`});
    const add = m => { m.frustumCulled = false; m.layers.enable(1); scene.add(m); };   // layer 1: what the water mirrors
    // the hills round the bay: the part behind the beach stands 60 m farther back, to make room for the longer walk; what is seen from the dial, toward the sea and to both sides, stays
    { const g = HILLS.at(-1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = st(20, 90, z); if (k) p.setXYZ(i, p.getX(i), p.getY(i) + .6 * k, z + 60 * k); } g.computeVertexNormals(); }
    for (const g of HILLS) { add(new THREE.Mesh(pipes(THREE, g, vn), hillM)); await rest(); }
    await rest(); const {tufts, stamp} = await basalt({THREE, scene, mat, BEACH, U, sandY, vn, rest}); await rest();
    const LOW = await dress({THREE, scene, add, mat, SKY_GLSL, WAVES, BEACH, TRI, r, sandY, vn, ROCKS, landM, stone, rest, tufts, wall: (x, z) => near(x, z).e < .15, part: BASALT.low, haze: SAND.mist}); stamp(LOW.filter(q => q[1] > 28).map(([x, z, R]) => [x, z, R - .3])); Object.assign(scene.userData, {landM, stone}); await rest();
    const inst = (L, geos) => geos.forEach((g, i) => { const M = L.filter((_, k) => k % geos.length === i), im = new THREE.InstancedMesh(g, landM, M.length); M.forEach((m, k) => im.setMatrixAt(k, m)); add(im); });
    const big = []; for (let i = 1; i < 6; i++) { big.push(stone(i, 16)); await rest(); } inst(BIG, big); inst(SMALL, [1, 3, 4].map(i => stone(i, 3)));
    // the stones' contact with the sand (red) and the shadow the low sun draws from each up the beach (green), seen from above
    const cv = document.createElement('canvas'), W = cv.width = 2048, H = cv.height = 544, g = cv.getContext('2d'), k = W / 128; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (const [x, z, R0] of [...ROCKS, ...LOW]) { const R = (R0 - .3) * k, px = (x + 64) * k, pz = (z + 6) * k; let a = g.createRadialGradient(px, pz, R * .55, px, pz, R * 1.55); a.addColorStop(0, '#f00'); a.addColorStop(.45, '#700'); a.addColorStop(1, '#000'); g.fillStyle = a; g.fillRect(px - R * 2, pz - R * 2, R * 4, R * 4);
      const l = R * 5.5; a = g.createLinearGradient(0, pz, 0, pz + l); a.addColorStop(0, '#0f0'); a.addColorStop(1, '#000'); g.fillStyle = a; g.filter = `blur(${Math.max(1, R * .16)}px)`; g.beginPath(); g.moveTo(px - R, pz); g.lineTo(px + R, pz); g.lineTo(px + R * .7, pz + l); g.lineTo(px - R * .7, pz + l); g.fill(); g.filter = 'none'; }
    const T = U.tShd.value = new THREE.CanvasTexture(cv); T.flipY = false; }

  // the land mirrored in the water: before each frame, the stones alone, from under the sea, at half size
  const mirror = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true}), mCam = new THREE.PerspectiveCamera(), FLIP = new THREE.Matrix4().makeScale(1, -1, 1), _sz = new THREE.Vector2(), _cc = new THREE.Color(); mCam.layers.set(1); mCam.matrixWorldAutoUpdate = false;
  U.tMir.value = mirror.texture; let busy = false;
  scene.onBeforeRender = (rd, sc, cam) => { if (busy) return; busy = true; const old = rd.getRenderTarget(), ca = rd.getClearAlpha(); rd.getClearColor(_cc); if (old) _sz.set(old.width, old.height); else rd.getDrawingBufferSize(_sz);
    U.uRes.value.copy(_sz); const w = Math.max(1, _sz.x >> 1), h = Math.max(1, _sz.y >> 1); if (mirror.width !== w || mirror.height !== h) mirror.setSize(w, h);
    drift(); mCam.projectionMatrix.copy(cam.projectionMatrix); mCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mCam.matrixWorld.multiplyMatrices(FLIP, cam.matrixWorld); mCam.matrixWorldInverse.copy(mCam.matrixWorld).invert();
    U.tMir.value = null; U.uMir.value = 1; rd.setClearColor(0, 0); rd.setRenderTarget(mirror); rd.clear(); rd.render(sc, mCam); U.uMir.value = 0; U.tMir.value = mirror.texture; rd.setClearColor(_cc, ca); rd.setRenderTarget(old); busy = false; };
  // where you came in: a thread of the tunnel's light standing on the sand behind you; it thins and goes out. nothing is left to go back to
  const thread = new THREE.Mesh(new THREE.PlaneGeometry(9, 46), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {uK: {value: 1}},
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uK;varying vec2 vU;void main(){float x=abs(vU.x-.5)*9.,w=.008+.13*uK*uK;float a=smoothstep(w,w*.4,x)*5.+exp(-x*(2.2+4.*(1.-uK)))*.22;a*=smoothstep(0.,.02,vU.y)*pow(max(1.-vU.y,0.),1.5);gl_FragColor=vec4(vec3(1.,.95,.88)*a*smoothstep(0.,.12,uK),1.);}'}));
  thread.position.set(SPAWN.x, 22.8 + sandY(SPAWN.x, SPAWN.z + 6), SPAWN.z + 6); scene.add(thread);

  // where you can walk: the beach, down to ankle-deep water, not through the boulders
  const free = (x, z) => Math.abs(x) < 60 && z > -2.5 && z < SPAWN.z + 4 && !inWall(x, z) && !ROCKS.some(q => Math.hypot(x - q[0], z - q[1]) < q[2]);
  const floorY = sandY;

  // the sound: a soft surf, swelling with the swash (filtered noise; no impacts)
  const SND = {};
  function surf(){ const a = audio && audio(); if (!a || SND.g) return; const {AC, out} = a, n = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate), d = n.getChannelData(0);
    let b = 0; for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5; }   // brown noise
    const src = AC.createBufferSource(), lp = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = n; src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 700; g.gain.value = 0;
    src.connect(lp); lp.connect(g); g.connect(out); src.start();
    // a surge: the same noise far lower, two slow tones that beat against each other, and a groan that rises with the strain. it swells and sinks, it never strikes
    const deep = AC.createGain(), lo = AC.createBiquadFilter(), gr = AC.createBiquadFilter(), gg = AC.createGain(); deep.gain.value = 0; lo.type = 'lowpass'; lo.frequency.value = 120; gr.type = 'bandpass'; gr.frequency.value = 150; gr.Q.value = 7; gg.gain.value = 1.6;
    src.connect(lo); lo.connect(deep); src.connect(gr); gr.connect(gg); gg.connect(deep); deep.connect(out); for (const [f, v] of [[43, .20], [44.3, .20], [87, .07]]) { const o = AC.createOscillator(), og = AC.createGain(); o.frequency.value = f; og.gain.value = v; o.connect(og); og.connect(deep); o.start(); }
    const far = AC.createBiquadFilter(), rv = hall(AC, 4.5), dry = AC.createGain(), wet = AC.createGain(); far.type = 'lowpass'; far.frequency.value = PC.muffle; dry.gain.value = .55; wet.gain.value = .8; far.connect(dry); dry.connect(out); far.connect(rv); rv.connect(wet); wet.connect(out);   // what comes down from the sky
    Object.assign(SND, {g, lp, AC, deep, gr, far, out}); }
  // a sound file at an even loudness, coming in and going out softly; to: where it goes, len: for how long at most
  function voice(buf, vol, to, len = 60){ if (!buf || !SND.g) return; const {AC} = SND, t = AC.currentTime, d = Math.min(len, buf.duration), x = buf.getChannelData(0); let e = 0; for (let i = 0; i < x.length; i += 16) e += x[i] * x[i];
    const s = AC.createBufferSource(), g = AC.createGain(), v = vol * Math.min(3, .12 / (Math.sqrt(e * 16 / x.length) + 1e-4)); s.buffer = buf; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.8, d * .3)); g.gain.setValueAtTime(v, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d); s.connect(g); g.connect(to); s.start(t); s.stop(t + d + .1); }

  // the pictures in the sky (owner, 2026-12-23): films of old games, thrown on the haze. each frame is drawn small into tPic with its colour, its light and its soft, ragged edge already settled, blurred copies and all, and
  // sky() lays it behind the moon and among the clouds. fetched whole when you arrive, one after another; one that is missing, or that will not play, is passed over without a word
  const PIC = {films: [], ready: false, i: -1, t0: 0, onStart: null}, picRT = new THREE.WebGLRenderTarget(512, 288, {type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false}); U.tPic.value = picRT.texture;
  U.uPicS.value.set(Math.sin(PC.up), Math.cos(PC.up), PC.size, PC.size * 9 / 16);
  const picM = pass(`uniform sampler2D tV, tNoi; uniform float uT, uF, uC; uniform vec3 uTint; void main(){ vec2 n = vec2(texture2D(tNoi, v * .8 + uT * vec2(.007, .002)).r, texture2D(tNoi, v * 1.9 - uT * vec2(.004, .011)).r) - .5;
    vec3 c = pow(texture2D(tV, clamp(v + n * .010, 0., 1.)).rgb, vec3(2.2)); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, uC) * uTint; c = c * 1.25 / (1. + c * 2.4);
    // no straight edge: an oval, eaten into by two sizes of drifting vapour, and thin places all over it where the haze has no body
    vec2 q = v * 2. - 1.; float o = pow(pow(abs(q.x), 2.6) + pow(abs(q.y), 2.6), 1. / 2.6), big = texture2D(tNoi, v * vec2(.62, .34) + vec2(uT * .004, .21)).r - .5, body = smoothstep(.34, .60, texture2D(tNoi, v * vec2(.95, .55) + vec2(uT * .009, .63)).r);
    float a = smoothstep(1., 1. - uF, o + big * 1.5 * uF + n.y * .55 * uF) * smoothstep(1., .70, max(abs(q.x), abs(q.y))) * mix(.42, 1., body); gl_FragColor = vec4(c * a, a); }`, {tV: {value: null}, tNoi: U.tNoi, uT: U.uT, uF: {value: PC.feather}, uC: {value: PC.colour}, uTint: {value: new THREE.Vector3(...PC.tint)}});
  const bytes = u => u ? fetch(new URL('../../assets/' + u, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && b.byteLength ? b : null).catch(() => null) : null;   // an empty file keeps a place free: as if it were not there
  const heard = async b => { const a = audio && audio(); try { return b && a ? await a.AC.decodeAudioData(b) : null; } catch (_) { return null; } };
  async function fetchPics(){ if (PIC.asked) return; PIC.asked = true; PIC.surge = await heard(await bytes(PC.surge && 'audio/beach/' + PC.surge));
    for (const [i, n] of PC.clips.entries()) { const b = await bytes('video/beach/' + n); if (!b) continue; const el = document.createElement('video'); el.muted = el.defaultMuted = el.playsInline = true; el.setAttribute('playsinline', ''); el.preload = 'auto';   // silent, so a phone lets it play; its sound comes apart
      el.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; document.body.append(el);   // Safari only decodes a film that is on the page
      const ok = await new Promise(r => { el.onloadeddata = () => r(true); el.onerror = () => r(false); setTimeout(() => r(el.readyState > 1), 15000); el.src = URL.createObjectURL(new Blob([b], {type: 'video/mp4'})); el.load(); }); if (!ok) { el.remove(); continue; }
      const tex = new THREE.VideoTexture(el); PIC.films.push({el, tex, buf: await heard(await bytes(PC.sounds[i] && 'audio/beach/' + PC.sounds[i]) || b)}); }
    PIC.done = true; if (PIC.films.length) { picM.uniforms.tV.value = PIC.films[0].tex; await warm(picM, picRT); PIC.ready = true; } }
  // iPhone: a film first asked to play by a touch may play again later by itself
  function primePics(){ for (const {el} of PIC.films) if (!el.primed && el.paused) { el.primed = true; el.play().then(() => { if (PIC.films[PIC.i]?.el !== el) { el.pause(); el.currentTime = 0; } }).catch(() => {}); } }
  function showPic(i){ const F = PIC.films[i]; PIC.i = i; if (!F) { PIC.over = true; U.uPic.value = 0; return; } PIC.t0 = U.uT.value; PIC.on = false; }
  function pics(t){ const F = PIC.films[PIC.i]; if (!F || PIC.over) return; const {el} = F, u = t - PIC.t0 - (PIC.i ? PC.gap : 0); if (u < 0) return;
    if (!PIC.on) { PIC.on = true; picM.uniforms.tV.value = F.tex; el.currentTime = 0; el.play().then(() => voice(F.buf, PC.volume, SND.far, el.duration)).catch(() => { PIC.t0 = -1e9; }); PIC.onStart && PIC.onStart(PIC.i); }
    U.uPic.value = PC.opacity * ss(0, PC.fade[0], el.currentTime) * ss(0, PC.fade[1], el.duration - el.currentTime); if (el.readyState > 1 && U.uPic.value > 0) draw(picM, picRT);
    if (el.ended || u > el.duration + 2) { U.uPic.value = 0; el.pause(); F.tex.dispose(); el.remove(); URL.revokeObjectURL(el.src); showPic(PIC.i + 1); } }

  // the event, by its own seconds (k). the moon dial starts at 52, the sun up and the moon already over it (ST.from), and holds it there: from then on only the moon moves (moonDial in tasks.js).
  // the whole of it, as ?task=1|2|3 still show it: dusk and the seam (0-14); the seam gathers and the sun rises from it (14-52);
  // the moon comes across and covers it (58-92); then the ring holds. sc 1.6: the owner found 1.5 min too long, so totality is at ~58 s.
  // hold: a task on the beach keeps the moon from closing (k stops there) until it is solved. moon: [x, y], where a task has put the moon, in
  // radians right of and above the sun; null: it crosses by itself
  // strain: how hard the eclipse is surging, 0 to 1. age: seconds since you arrived
  const ST = {at: null, k: 0, sc: 1.6, hold: Infinity, moon: null, from: 0, strain: 0, age: 0}, shake = {x: 0, y: 0};
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const EL1 = .2, _r = new THREE.Vector3(), _u = new THREE.Vector3();
  function set(k){ ST.k = k;
    const el = -RAD * 1.1 + (EL1 + RAD * 1.1) * ss(14, 52, k), sun = U.uSun.value.set(0, Math.sin(el), -Math.cos(el));
    U.uGath.value = ss(8, 22, k); U.uSeam.value = 1 + .6 * ss(10, 18, k) * (1 - ss(30, 50, k)); U.uRise.value = ss(16, 50, k);
    const m = 1 - ss(58, 92, k); _r.set(1, 0, 0); _u.crossVectors(_r, sun).normalize();   // the moon's offset from the sun, in the sky's own right/up
    const [mx, my] = ST.moon || [-m * .62, m * .28]; U.uMoon.value.copy(sun).addScaledVector(_r, mx).addScaledVector(_u, my).normalize();
    const dist = U.uMoon.value.angleTo(sun); U.uCov.value = Math.max(0, 1 - dist / (2 * RAD * 1.015)); U.uTot.value = ss(.9, 1, U.uCov.value); }
  set(0); await warm(cloudM, pano[0]); allClouds();

  // the low tier draws fewer of the small things (BASALT.low); each list has what stands by the way first, so it is the far ones that go
  const SCAT = []; scene.traverse(o => { if (o.userData.low) SCAT.push(o); }); let isLow = null;
  const thin = () => { const l = low(); if (l !== isLow) { isLow = l; for (const o of SCAT) o.count = l ? o.userData.low : o.userData.full; } };
  // real: the seconds that really passed. age keeps to them, slow frames or not, because the song does
  function update(t, dt, real = dt){ U.uT.value = t; thin(); if (ST.at == null) return; ST.age += real; set(Math.max(ST.k, Math.min(ST.k + dt * ST.sc, ST.hold)));
    const G = ECLIPSE.surge, q = U.uStr.value = ST.strain; pics(t);
    shake.x = G.shake * q * q * (Math.sin(t * 33) + Math.sin(t * 47.3 + 1)) * .5; shake.y = G.shake * q * q * (Math.sin(t * 37.7 + 2) + Math.sin(t * 53.1)) * .5;   // a tremble, not a blow
    thread.material.uniforms.uK.value = 1 - ss(2, 12.5, ST.age); thread.visible = ST.age < 12.5;
    if (SND.g) { const now = SND.AC.currentTime; SND.g.gain.setTargetAtTime((.05 + .035 * Math.sin(t * .42 - .6)) * (1 - (1 - G.surf) * q), now, .3); SND.deep.gain.setTargetAtTime(G.rumble * q * q, now, .15); SND.gr.frequency.setTargetAtTime(140 + 90 * q, now, .4); } }
  function enter(){ ST.at = ST.age = 0; set(ST.from); allClouds(); surf(); if (ST.from) fetchPics(); }
  const pictures = {start: () => PIC.i < 0 && PIC.ready && (showPic(0), true), prime: primePics, get on(){ return PIC.i >= 0 && !PIC.over; }, set onStart(f){ PIC.onStart = f; }, PIC};

  return {scene, free, floorY, update, enter, song: {after: ECLIPSE.time.song, ...ECLIPSE.song}, SPAWN, ROCKS, ST, U, shake, pictures, roar: () => voice(PIC.surge, ECLIPSE.surge.sound, SND.out), go: k => { set(ST.k = k); allClouds(); }};
}
