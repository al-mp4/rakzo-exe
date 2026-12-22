import {dress} from './dressing.js';
// THE BEACH OF TRUTH (owner brief 2026-12-18; named by the owner the same day): the last area, and there is no way back. the tunnel's light lets you out on a beach at dusk, facing the sea. the red seam lies on
// the horizon; it gathers and rises as a sun, the sky catches fire, and the moon slides across it until only a blood-red ring is left round
// a black disk. everything is drawn by shaders that share one sky function, so the sea reflects exactly what is above. its own scene; no lights.
// owner review 2026-12-21 ("fake, like a Roblox game"): the clouds are now a marched volume kept in a panorama; the sea is a mesh of real waves whose
// roughness blurs what it reflects; the land is mirrored in the water; the rocks are eroded stones with a stone's surface

const SKY_GLSL = `
const vec3 BRK = vec3(.0995, .2239, -.9695);
uniform vec3 uSun, uMoon; uniform float uRad, uRise, uCov, uTot, uSeam, uGath, uT, uMix, uHand; uniform sampler2D tCA, tCB, tNoi;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
// the clouds: a panorama of the sky's upper half, light in rgb, what they let through in a. lod blurs it for rough reflections
vec4 clouds(vec3 d, float lod){ vec2 u = vec2(atan(d.x, -d.z) / 6.28318 + .5, sqrt(clamp(d.y, 0., 1.))); return mix(textureLod(tCA, u, lod), textureLod(tCB, u, lod), uMix); }
float ang(vec3 a, vec3 b){ return acos(clamp(dot(a, b), -1., 1.)); }
vec3 sky(vec3 d, float sf){   // sf: how blurred, in radians (0: the sky itself)
  float e = max(d.y, 0.), cs = dot(d, uSun);
  vec2 hz = normalize(d.xz + 1e-5); float ca = dot(hz, normalize(uSun.xz + 1e-5));
  // the cold dusk you arrive in, then the burning sky the sun brings up; totality deepens it toward blood, the horizon still aglow all round
  // the arrival (owner brief 2026-12-21: Death Stranding's beach): mauve overcast, a pale break low in the cloud where the sun will come
  float cb = max(dot(d, BRK), 0.), cg = 1. - uRise;
  vec3 cold = mix(vec3(.085, .066, .082), vec3(.012, .012, .02), smoothstep(0., .6, e)) + vec3(.62, .4, .27) * pow(cb, 26.) * .55 + vec3(.2, .125, .125) * pow(cb, 5.) * .42;
  vec3 warm = mix(vec3(1.05, .25, .04), vec3(.3, .055, .014), smoothstep(0., .22, e));
  warm = mix(warm, vec3(.028, .006, .006), smoothstep(.2, .85, e));
  warm += vec3(1.3, .3, .045) * pow(max(cs, 0.), 6.) * .9;
  warm *= mix(1., .55 + .45 * smoothstep(.12, 0., e), uTot);
  vec3 c = mix(cold, warm, uRise);
  // ice, far above the clouds: long combed streaks that take the sun's colour first
  if (d.y > 0.) { vec2 q = mat2(.92, .39, -.39, .92) * d.xz / (d.y + .16); float lo = log2(1. + sf * 260.), st = textureLod(tNoi, q * vec2(.035, .16) + vec2(uT * .00012, .3), lo).r, comb = textureLod(tNoi, q * vec2(.06, .9) + st * .12, lo + .5).r;
    float ice = smoothstep(.44, .72, st) * smoothstep(.25, .75, comb) * smoothstep(.02, .20, d.y); c += ice * mix(vec3(.11, .083, .098) + vec3(.40, .26, .18) * pow(cb, 9.), vec3(.42, .095, .030) + vec3(1.5, .52, .14) * pow(max(cs, 0.), 9.), uRise) * (1. - .75 * uTot); }
  float a = ang(d, uSun); vec4 cl = mix(vec4(0., 0., 0., 1.), clouds(d, log2(1. + sf * 340.)), smoothstep(-.002, .012, d.y));
  // the seam: the red line on the horizon. as the sun comes it gathers toward it
  float lw = 1. / 520. + sf * .8, line = exp(-abs(d.y) / lw) * 1.6 / (520. * lw) + exp(-abs(d.y) * 60. / (1. + sf * 30.)) * .14;
  c += vec3(2.4, .2, .13) * line * uSeam * mix(1., pow(max(ca, 0.), 40.) * 2.2 + .25, uGath);
  // the sun, its halo dimmed as the moon covers it
  float disk = smoothstep(uRad + sf, uRad * .985 - sf, a) * step(0., d.y);
  vec3 sc = mix(vec3(4.5, 1.4, .2), vec3(7., 3.2, .9), max(1. - pow(a / uRad, 2.), 0.));
  float am = ang(d, uMoon), mr = uRad * 1.015, moon = smoothstep(mr + sf, mr * .99 - sf, am);
  c += vec3(1.8, .38, .05) * exp(-max(a - uRad, 0.) * 14.) * smoothstep(uRad - sf, uRad + .001, a) * .7 * uRise * (1. - .85 * uCov);
  c = mix(c, sc, disk * (1. - moon) * step(-uRad * 1.2, uSun.y) * smoothstep(.06, .02, sf));
  // the moon: a black disk, faint against the bright sky until it meets the sun; then only the ring is left
  c *= 1. - moon * mix(max(.08 * uRise, .8 * uHand), .995, smoothstep(0., .25, uCov));
  c = c * cl.a + cl.rgb;
  float r = max(am - mr, 0.) + sf * .5;
  c += vec3(1.5, .62, .3) * exp(-abs(am - mr) * 330. / (1. + sf * 200.)) * uHand * (1. - uTot) * (.35 + .65 * uCov);   // while you hold it the moon has an edge of light, so it can be seen against any cloud
  c += (vec3(3., .32, .05) * (exp(-r * 55.) * 1.6 + exp(-r * 14.) * .45) + vec3(5., 1.4, .2) * exp(-r * 260.) * 1.6) * (1. - moon) * uTot * (.93 + .07 * sin(uT * .5)) * mix(1., cl.a, .7);
  return c;
}`;

// the beach's height (the shader's sandY, in js): a gentle slope up from the water, its edge wavering so the waterline is not a ruled line
const sandY = (x, z) => (z < 30 ? z * .035 : 1.05 + (z - 30) * .012) + (.03 * Math.sin(x * .21) + .02 * Math.sin(x * .53 + 1.3)) * Math.max(0, Math.min(1, (9 - z) / 9)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, (9 - z) / 9)));

// noise that repeats, for the textures drawn once by the graphics card
const HASHES = `float h1(vec3 p){ p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yxz + 19.19); return fract((p.x + p.y) * p.z); }
  vec3 h3(vec3 p){ return vec3(h1(p), h1(p + 17.3), h1(p + 41.7)); }
  #define C(o) h1(mod(i + o, per))
  float vn3(vec3 p, float per){ vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(mix(C(vec3(0.)), C(vec3(1.,0.,0.)), f.x), mix(C(vec3(0.,1.,0.)), C(vec3(1.,1.,0.)), f.x), f.y), mix(mix(C(vec3(0.,0.,1.)), C(vec3(1.,0.,1.)), f.x), mix(C(vec3(0.,1.,1.)), C(vec3(1.)), f.x), f.y), f.z); }
  float fb3(vec3 p, float per){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * vn3(p * per, per); per *= 2.; a *= .5; p.z += .137; } return s; }
  vec2 wor(vec3 p, float per){ vec3 q = p * per, i = floor(q), f = fract(q); vec2 m = vec2(9.);   // the nearest two of scattered points
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(x, y, z), d = o + h3(mod(i + o, per)) - f; float l = dot(d, d); if (l < m.x) m = vec2(l, m.x); else if (l < m.y) m.y = l; } return sqrt(m); }`;

export async function buildShore({THREE, renderer, audio}){
  const land = await (await fetch(new URL('../../assets/models/land.bin', import.meta.url))).arrayBuffer();
  const scene = new THREE.Scene();
  const RAD = .1, U = {uSun: {value: new THREE.Vector3(0, -.2, -1).normalize()}, uMoon: {value: new THREE.Vector3(0, 1, 0)}, uRad: {value: RAD},
    uRise: {value: 0}, uCov: {value: 0}, uTot: {value: 0}, uSeam: {value: 1}, uGath: {value: 0}, uT: {value: 0},
    uMix: {value: 0}, uHand: {value: 0}, tCA: {value: null}, tCB: {value: null}, tNoi: {value: null}, tWav: {value: null}, tMir: {value: null}, tShd: {value: null}, uRes: {value: new THREE.Vector2(1, 1)}, uMir: {value: 0}};
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const pass = (frag, uniforms = {}) => new THREE.ShaderMaterial({uniforms, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;\n' + frag, depthTest: false, depthWrite: false});
  const draw = (m, rt, layer) => { const old = renderer.getRenderTarget(), ac = renderer.autoClear; quad.material = m; renderer.autoClear = false; renderer.setRenderTarget(rt, layer); renderer.render(quad, qCam); renderer.setRenderTarget(old); renderer.autoClear = ac; };
  // the beach is built while you walk through Threshold, so it gives way: each shader is waited for without holding the page, and a frame gets through between steps
  const rest = () => new Promise(r => setTimeout(r, 8)), warm = async (m, rt) => { const old = renderer.getRenderTarget(); quad.material = m; renderer.setRenderTarget(rt); renderer.compile(quad, qCam); renderer.setRenderTarget(old);
    const p = renderer.properties.get(m).currentProgram; for (let i = 0; p && !p.isReady() && i < 400; i++) await new Promise(r => setTimeout(r, 25)); };
  const tex = async (n, frag) => { const rt = new THREE.WebGLRenderTarget(n, n, {type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 8}); const m = pass(HASHES + frag); await warm(m, rt); draw(m, rt); m.dispose(); return rt.texture; };
  // r: soft noise, g: the lace foam leaves on water, b: broken stone, a: fine grain
  U.tNoi.value = await tex(1024, `void main(){ vec3 p = vec3(v, .3), w = p + vec3(fb3(p, 4.) - .5, fb3(p + .31, 4.) - .5, 0.) * .11;
    vec2 a = wor(w, 9.), b = wor(w + .37, 21.), c = wor(p + .11, 48.);
    float lace = max(smoothstep(.2, .02, a.y - a.x), max(.8 * smoothstep(.22, .02, b.y - b.x), .55 * smoothstep(.3, .05, c.y - c.x)));
    vec2 s = wor(w, 5.), t = wor(w + .7, 13.); float stone = .5 * smoothstep(0., .45, s.y - s.x) + .28 * smoothstep(0., .5, t.y - t.x) + .3 * fb3(p, 16.);
    gl_FragColor = vec4(fb3(p, 4.), lace, stone, vn3(p * 256., 256.) * .5 + vn3(p * 128., 128.) * .5); }`);
  // broken stone's slopes (rg) and height (b), for the rocks
  { const src = U.tNoi.value, m = pass('uniform sampler2D tN;float H(vec2 u){vec4 t=textureLod(tN,u,0.);return t.b*.75+t.r*.45;}void main(){float e=1./1024.;gl_FragColor=vec4(vec2(H(v+vec2(e,0.))-H(v-vec2(e,0.)),H(v+vec2(0.,e))-H(v-vec2(0.,e)))*512.,H(v),1.);}', {tN: {value: src}});
    const rt = new THREE.WebGLRenderTarget(1024, 1024, {type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 8}); await warm(m, rt); draw(m, rt); m.dispose(); U.tRoc = {value: rt.texture}; }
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
      vec3 sc = mix(vec3(1.28, .87, .63), vec3(4.6, 1.25, .26), uRise) * (1. - .93 * uTot), low = mix(vec3(.052, .039, .049), vec3(.16, .034, .014), uRise) * (1. - .55 * uTot), top = mix(vec3(.034, .03, .044), vec3(.05, .013, .013), uRise) * (1. - .5 * uTot);
      float c = dot(d, sd), ph = hg(c, .72) * .62 + hg(c, -.15) * .7;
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
  const mat = (frag, extra = {}) => new THREE.ShaderMaterial({uniforms: U, ...extra, vertexShader: cen(extra.vertexShader || VS), fragmentShader: cen(SKY_GLSL + 'varying vec3 vW;\n' + frag)});
  const WAVES = `float sandY(vec2 p){ return (p.y < 30. ? p.y * .035 : 1.05 + (p.y - 30.) * .012) + (.03 * sin(p.x * .21) + .02 * sin(p.x * .53 + 1.3)) * smoothstep(9., 0., p.y); }
    float swash(float x){ return 1.75 + 1.35 * sin(uT * .42 + x * .03) + (textureLod(tNoi, vec2(x * .02, uT * .012), 0.).r - .5) * 1.6; }
    // the swell, and the breakers: a line of water that steepens as it nears the beach and falls. x its height, y the foam on it
    float wob(float x){ return (textureLod(tNoi, vec2(x * .0045, .37), 2.).r - .5) * 26.; }
    vec2 breaker(vec2 p){ float sh = -p.y, f = (sh + uT * 1.5 + wob(p.x)) / 12.5, id = floor(f); f = fract(f); float on = smoothstep(.2, .55, textureLod(tNoi, vec2(p.x * .011 + id * .37, id * .61), 1.).r + .1);
      float am = smoothstep(-1., 5., sh) * smoothstep(44., 13., sh) * on, h = smoothstep(0., .1, f) * exp(-max(f - .1, 0.) * 7.);
      return vec2(h * am * .52, smoothstep(0., .05, f) * exp(-max(f - .1, 0.) * 4.2) * smoothstep(19., 9., sh) * smoothstep(-1.5, 1., sh) * on); }
    float swell(vec2 p){ return smoothstep(2., 60., -p.y) * (.2 * sin(dot(p, vec2(.045, .2)) - uT * 1.42) + .13 * sin(dot(p, vec2(-.12, .31)) - uT * 1.83 + 1.) + .07 * sin(dot(p, vec2(.29, .52)) - uT * 2.4 + 2.)); }
    float seaH(vec2 p){ return swell(p) + (p.y > -50. ? breaker(p).x : 0.); }`;
  const BEACH = WAVES + `
    uniform sampler2D tWav, tMir, tShd; uniform vec2 uRes; uniform float uMir;
    // the wind's ripples at three sizes, drifting in; xy the slope, z the mean square of what this pixel cannot show
    vec3 ripples(vec2 p){ vec3 a = texture2D(tWav, p / 41. - uT * vec2(.004, .011)).xyz, b = texture2D(tWav, mat2(.8, -.6, .6, .8) * p / 13.7 - uT * vec2(-.013, .024)).xyz, c = texture2D(tWav, mat2(.5, .866, -.866, .5) * p / 3.9 - uT * vec2(.05, .061)).xyz;
      vec3 v2 = max(vec3(a.z - dot(a.xy, a.xy), b.z - dot(b.xy, b.xy), c.z - dot(c.xy, c.xy)), 0.);
      return vec3(a.xy * .55 + mat2(.8, .6, -.6, .8) * b.xy * .7 + mat2(.5, -.866, .866, .5) * c.xy * .6, dot(v2, vec3(.3, .49, .36))); }
    // what lies above, seen in water: the sky blurred by the water's roughness, and the land mirrored over it
    vec3 reflected(vec3 V, vec3 N, float s2, float bend){ vec3 R = reflect(V, N); R.y = abs(R.y) + .002; float w = sqrt(s2);
      vec3 c = sky(normalize(R), .012 + w * 1.1); vec4 m = textureLod(tMir, gl_FragCoord.xy / uRes + vec2(N.x, -abs(N.z) * .6) * bend, clamp(w * 22., 0., 5.)); return mix(c, m.rgb / max(m.a, .001), clamp(m.a, 0., 1.)); }
    float fresnel(float c, float s2){ return .02 + .98 * pow(1. - c, 5. * exp(-2.7 * sqrt(s2))) / (1. + 22.7 * pow(s2, .75)); }
    // the path of light the sun lays on rough water: how many of its facets are turned to throw the sun at you
    vec3 path(vec3 V, vec3 N, float s2, float F){ vec3 H = normalize(uSun - V); vec2 q = H.xz / H.y - N.xz / N.y; float k = smoothstep(.02, .06, .012 + sqrt(s2) * 1.1); s2 += .0016; float D = exp(-dot(q, q) / s2) / (3.1416 * s2 * pow(H.y, 4.));
      return (vec3(6., 1.9, .34) * (1. - uCov) * uRise + vec3(3., .5, .12) * .16 * uTot) * F * D * k * .0314 / (4. * max(dot(-V, N), .06)) * smoothstep(-.1, .02, uSun.y); }
    vec3 foamC(){ return mix(vec3(.19, .175, .185), vec3(.85, .33, .13), uRise) * (1. - .75 * uTot); }
    // the air between here and there, by distance alone
    float far(float d){ return 1. - exp(-max(d - 60., 0.) * .0019); }
    // sea mist: thick along the ground, thinning upward; it takes the colour of the sky low down behind it
    vec3 mist(vec3 c, vec3 V, float d, float y){ return mix(c, mix(sky(normalize(vec3(V.x, mix(.075, .018, uRise), V.z)), .08), vec3(.05, .042, .055), .35 * (1. - uRise)) * .9, (1. - exp(-max(d - 9., 0.) * .0078)) * mix(1., .55, uRise) * exp(-max(y, 0.) * .03)); }`;

  // the sky dome
  const skyM = mat('void main(){ gl_FragColor = vec4(sky(normalize(vW - cameraPosition), 0.) * (1. + (h21(gl_FragCoord.xy) - .5) * .012), 1.); }', {side: THREE.BackSide, depthWrite: false});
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
      vec3 body = mix(vec3(.0085, .0095, .013), vec3(.03, .0085, .0035), uRise) * (1. - .5 * uTot);
      body += mix(vec3(.05, .05, .055), vec3(.3, .075, .016), uRise) * (1. - .8 * uTot) * smoothstep(.12, .6, h0) * pow(1. - abs(V.y), 3.) * 1.1;   // light through a crest
      body = mix(body, mix(vec3(.02, .019, .023), vec3(.06, .02, .01), uRise), exp(-depth * 5.));                                                    // the bed in the shallows
      vec3 col = body * (1. - F) + reflected(V, N, s2, .05) * F + path(V, N, s2, F);
      // foam: thrown up on the breaking face, then left behind as lace that thins and tears
      vec2 bk = p.y > -50. ? breaker(p) : vec2(0.), fp = p + g * .4; float lace = texture2D(tNoi, fp * .11 + vec2(0., uT * .004)).g * .62 + texture2D(tNoi, fp.yx * .29).g * .38, th = texture2D(tNoi, p * .035).r;
      float am = clamp(bk.y * (.2 + 1.3 * smoothstep(.36, .66, th)), 0., .92) * mix(.55, 1., smoothstep(.03, .3, depth)), fm = smoothstep(1. - am, 1.3 - am * .7, lace + .12 * am);
      fm = max(fm, smoothstep(.74, 1., bk.y + (lace - .5) * .35) * .9 * smoothstep(.1, .35, depth)) * smoothstep(90., 40., dist);
      col = mix(col, foamC() * (.55 + .45 * clamp(.5 - N.z * 1.2, 0., 1.)) * (.45 + .5 * texture2D(tNoi, p * .9).a + .45 * lace), fm * .85);
      float hr = smoothstep(200., 1200., dist); col = mix(col, sky(normalize(vec3(V.x, mix(.03, .004, hr), V.z)), mix(.05, .01, hr)), max(smoothstep(350., 2200., dist) * .8, far(dist) * .42));   // the far sea melts into the horizon's glow, through the haze the land stands in
      gl_FragColor = vec4(col, smoothstep(0., .13, depth));   // its edge thins away over the wet sand
    }`, {transparent: true, side: THREE.DoubleSide, vertexShader: SKY_GLSL + WAVES + 'varying vec3 vW;void main(){vec3 p=position;p.y=seaH(p.xz)*smoothstep(400.,150.,-p.z);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}'}));
  sea.renderOrder = -.5; sea.frustumCulled = false; scene.add(sea);

  // the beach: dry black sand, the wet band the swash leaves glossy, pools, the swash itself running up and back with its lace of foam
  const sandG = new THREE.PlaneGeometry(900, 260, 450, 130); sandG.rotateX(-Math.PI / 2); sandG.translate(0, 0, 124);
  { const ps = sandG.attributes.position; for (let i = 0; i < ps.count; i++) { const z = ps.getZ(i); ps.setY(i, sandY(ps.getX(i), z)); } sandG.computeVertexNormals(); }
  const sand = new THREE.Mesh(sandG, mat(BEACH + `
    float hgt(vec2 p){ return texture2D(tNoi, p * vec2(.045, .16)).r * .10 + texture2D(tNoi, p * .37).r * .035 + texture2D(tNoi, p * 1.9).a * .004; }
    void main(){
      vec2 p = vW.xz; vec3 V = vW - cameraPosition; float dist = length(V); V /= dist;
      vec4 sh = abs(p.x) < 64. && p.y > -6. && p.y < 28. ? texture2D(tShd, vec2((p.x + 64.) / 128., (p.y + 6.) / 34.)) : vec4(0.);
      float n0 = texture2D(tNoi, p * .31).r, pl = texture2D(tNoi, p * vec2(.021, .05) + .2).r + sh.r * .13, s = swash(p.x), en = (n0 - .5) * .5;
      float pool = smoothstep(.60, .635, pl) * smoothstep(27., 16., p.y) * smoothstep(1., 4., p.y), wet = max(smoothstep(11., 3., p.y + en * 6.), smoothstep(.40, .60, pl) * smoothstep(30., 17., p.y)), sheet = smoothstep(s + .05, s - .5, p.y + en), fl = max(pool, sheet);
      float e = .02 + dist * .002, h0 = hgt(p); vec3 rp = ripples(p * 1.6); vec2 g = mix(vec2(hgt(p + vec2(e, 0.)) - h0, hgt(p + vec2(0., e)) - h0) / e * mix(1.1, .3, wet), rp.xy * mix(.05, .3, sheet), fl);
      // the wind's ripples, a hand apart, and broad ones behind them; each let go before it is finer than a pixel
      vec2 wd = vec2(.215, .977); float wa = (texture2D(tNoi, p * .11).r - .5), w1 = dot(p, wd) * 44. + wa * 30. + (texture2D(tNoi, p * .5).r - .5) * 6., w2 = dot(p, wd) * 6.4 + wa * 11. + (texture2D(tNoi, p * .037).r - .5) * 16.;
      g += wd * (cos(w1) * .30 * smoothstep(9.5, 4.5, dist) + cos(w2) * .17 * smoothstep(34., 13., dist) * smoothstep(1.5, 5., dist)) * (1. - fl) * mix(1., .25, wet) * smoothstep(.25, .55, n0 + .12);
      // black volcanic grit: patches of wet pebbles that stand proud and shine, among sand the water has left smoother here and duller there (owner, 2026-12-22)
      float peb = 0., near = smoothstep(16., 5., dist) * (1. - fl); if (near > 0.) { vec2 pp = p * .83; float pa = texture2D(tNoi, pp).a, ph = smoothstep(.50, .74, pa), bed = smoothstep(.36, .66, texture2D(tNoi, p * .071 + .6).r) * smoothstep(13., 6., p.y + en * 4.);
        g += (vec2(texture2D(tNoi, pp + vec2(.006, 0.)).a, texture2D(tNoi, pp + vec2(0., .006)).a) - pa) * 4.2 * bed * near; peb = ph * bed * near; }
      float mott = texture2D(tNoi, p * .19 + .4).r;
      float s2 = mix(pow(mix(.90, mix(.186, .331, smoothstep(.35, .65, mott)), wet), 4.) * (1. - .6 * peb), .0006 + rp.z * .08, fl);   // roughness (its fourth power is the slopes' spread): .9 where it is dry, down to .19 where the water has just left
      vec3 N = normalize(vec3(-g.x, 1., -g.y)); float c = max(dot(-V, N), .02), F = fresnel(c, s2);
      float gr = texture2D(tNoi, p * 2.3).a * .6 + texture2D(tNoi, p * .8).r * .4, shd = 1. - .75 * sh.g * uRise * (1. - uCov);   // the stones' long shadows
      vec3 col = (.25 + .5 * gr) * mix(vec3(.05, .046, .054), vec3(.105, .034, .016), uRise) * (1. - .5 * uTot) * (.75 + .9 * clamp(.2 - N.z * .8, 0., 1.)) * mix(1., .42, wet) * (1. - .8 * sh.r) * shd;
      col += (.25 + .5 * gr) * vec3(.115, .100, .092) * mix(1., .42, wet) * (1. - .8 * sh.r) * vec3(4.4, 1.25, .27) * uRise * (1. - .95 * uCov) * max(dot(N, uSun), 0.) * .8 * shd;
      col = col * (1. - F) + (reflected(V, N, s2, .06) + path(V, N, s2, 1.) * mix(.25, 1., fl) * shd) * F * mix(max(wet * mix(1.5, .95, smoothstep(.35, .65, mott)), .06), 1., fl);
      // foam: a bright lip at the swash's edge, lace dragged out behind it, and the line of froth the last one left
      float lace = texture2D(tNoi, p * .16 + vec2(0., uT * .006)).g * .6 + texture2D(tNoi, p.yx * .43).g * .4, dn = s - p.y - en, am = smoothstep(-.02, .06, dn) * (.78 * exp(-max(dn, 0.) * 9.) + .5 * exp(-max(dn, 0.) * .5));
      float fm = smoothstep(1. - am, 1.2 - am * .7, lace + .25 * am), old = smoothstep(.55, .9, lace) * exp(-pow((p.y - 3.5 - (texture2D(tNoi, vec2(p.x * .03, .7)).r - .5) * 4.) * 2.6, 2.)) * .5 * (1. - sheet);
      col = mix(col, foamC() * (.3 + .45 * gr + .45 * lace), max(fm * .8, old) * smoothstep(70., 25., dist));
      gl_FragColor = vec4(mist(col, V, dist, 0.), 1.);
    }`));
  scene.add(sand);

  // the land (owner, 2026-12-21: "the same mountains as the photos of the beach from Death Stranding"): out at sea a jagged fin of rock to the right, a small
  // broken one nearer the middle, a long low headland to the left; rugged hills round the bay behind you (assets/blender/land.py); boulders along the waterline
  const SPAWN = new THREE.Vector3(0, 0, 7), ROCKS = [];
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
    const RIM = `
#ifndef RIM_
#define RIM_
    // the low sun behind a thing burns along its edge; before it rises, the break in the cloud does, faintly
    vec3 RIM(vec3 N, vec3 V, float c){ float e = pow(1. - c, 3.5); return e * (vec3(9., 2.7, .62) * uRise * (1. - .97 * uCov) * pow(max(dot(V, uSun) * .5 + .5, 0.), 4.) + vec3(1.5, 1.0, .75) * (1. - uRise) * pow(max(dot(V, BRK) * .5 + .5, 0.), 4.)) * smoothstep(-.35, .35, N.y + .2); }
#endif
`;
  const TRI = RIM + `varying vec3 vN; uniform sampler2D tRoc;
      // xyz the slope in the world, w the height, projected from three sides
      vec4 tri(vec3 p, vec3 b){ vec3 x = texture2D(tRoc, p.zy).xyz, y = texture2D(tRoc, p.xz).xyz, z = texture2D(tRoc, p.xy).xyz; return vec4(vec3(0., x.yx) * b.x + vec3(y.x, 0., y.y) * b.y + vec3(z.xy, 0.) * b.z, dot(vec3(x.z, y.z, z.z), b)); }`;
    // the hills. (owner, 2026-12-21: "lights flashing" in them.) dry rock does not mirror the sky, so they no longer do; the sun lights only what it can reach (aC.y); and every
    // grain is let go before it is finer than a pixel, so nothing is left to flicker
    const hillM = mat(BEACH + TRI + `varying vec2 vC;
      void main(){ if (vW.y < (uMir > .5 ? 0. : -.6)) discard;
        vec3 V = vW - cameraPosition; float d = length(V); V /= d; vec3 N0 = normalize(vN), b = pow(abs(N0), vec3(4.)); b /= b.x + b.y + b.z; float px = d * .0016, k2 = smoothstep(.9, .2, px), k3 = smoothstep(.3, .06, px);
        vec4 A = tri(vW * .019, b), B = tri(vW * .083 + .37, b), D = tri(vW * .33 + .71, b); vec3 gr = A.xyz * .034 + B.xyz * .046 * k2 + D.xyz * .055 * k3, N = normalize(N0 - (gr - N0 * dot(gr, N0)));
        float h = A.w * .45 + mix(.5, B.w, k2) * .33 + mix(.5, D.w, k3) * .22, cr = smoothstep(.18, .58, h), cliff = smoothstep(.80, .50, N0.y);
        // the beds it was laid down in, tilted; the soft ones darker
        float bed = dot(vW, vec3(.241, .934, .271)) + (textureLod(tNoi, vW.xz * .004, 1.).r - .5) * 16., lay = texture2D(tNoi, vec2(bed * .013, .31)).r * .62 + texture2D(tNoi, vec2(bed * .047, .72)).r * .38, pat = texture2D(tNoi, vW.xz * .011 + vW.y * .007).r;
        vec3 al = mix(vec3(.046, .043, .047), vec3(.150, .134, .124), smoothstep(.30, .70, mix(.5, lay, .35 + .65 * cliff) * .7 + h * .3)); al *= mix(vec3(1.), vec3(1.16, .98, .84), smoothstep(.4, .7, pat)) * mix(.55, 1., cr);
        al = mix(al, mix(vec3(.040, .042, .031), vec3(.078, .072, .046), smoothstep(.35, .65, pat + (h - .5) * .5)), smoothstep(.58, .80, N0.y + (pat - .5) * .35 + (h - .5) * .25) * smoothstep(3., 9., vW.y) * .85);   // turf where it lies flat enough to hold
        float wet = 1. - smoothstep(.8, 5.5, vW.y + (h - .5) * 5.); al *= mix(1., .42, wet);
        // light: the open sky, brighter from the sea; what the bright water throws back; the sun where it reaches
        float ao = vC.x * vC.x * (.6 + .4 * vC.x), el = asin(clamp(uSun.y, -1., 1.)), sea_ = clamp(-N.z * .5 + .5, 0., 1.);
        vec3 li = mix(vec3(.25, .20, .245) * (.45 + .55 * N.y) + vec3(.80, .55, .40) * pow(max(dot(N, BRK) * .62 + .38, 0.), 1.7) * .8, (vec3(.50, .125, .045) * (.40 + .60 * N.y) + vec3(1.05, .27, .065) * sea_ * sea_) * (1. - .62 * uTot), uRise) * ao;
        li += vec3(.30, .085, .028) * uRise * (1. - .6 * uTot) * max(-N.y * .5 + .5, 0.) * exp(-vW.y * .035) * vC.x;
        li += vec3(4.6, 1.35, .30) * uRise * (1. - .97 * uCov) * mix(max(dot(N, uSun), 0.), max(dot(N0, uSun) * .5 + .10, 0.), smoothstep(.22, .55, px)) * smoothstep(-.02, .22, dot(N0, uSun)) * smoothstep(vC.y - .05, vC.y + .06, el);
        vec3 col = al * li; col = mix(col, foamC() * .7, smoothstep(2.4, .3, vW.y + 2.2 * (texture2D(tNoi, vW.xz * .016 + vec2(0., uT * .003)).r - .35)) * .55);   // surf round its foot
        col = mist(col, V, d, vW.y); float low = exp(-max(vW.y, 0.) * .085) * smoothstep(60., 240., d) * (.30 + .5 * textureLod(tNoi, vec2(vW.x * .0021 + uT * .0008, vW.y * .006), 2.).r);   // vapour lying at the foot of it
        // (owner, 2026-12-22: the peaks stood as flat dark shapes.) the air in front of them, less of it higher up, and two sheets of mist lying across the slopes, the farther one higher, both drifting
        float wx = (vW.x + vW.z) * .0017, wa = textureLod(tNoi, vec2(wx - uT * .0006, .53), 2.).r, wb = textureLod(tNoi, vec2(wx * .7 + uT * .0004, .19), 2.).r, tear = textureLod(tNoi, vec2(wx * 5. - uT * .002, vW.y * .011), 1.).r;
        float sheet = 1. - (1. - .40 * exp(-pow((vW.y - 2. - 26. * wa) / 5.5, 2.)) * smoothstep(90., 220., d)) * (1. - .34 * exp(-pow((vW.y - 16. - 44. * wb) / 7.5, 2.)) * smoothstep(190., 330., d));
        float hz = 1. - (1. - low) * (1. - far(d) * mix(1., .55, smoothstep(0., 100., vW.y))) * (1. - sheet * smoothstep(.22, .55, tear));
        gl_FragColor = vec4(mix(col, mist(vec3(0.), V, 4000., 0.) * mix(1.12, 1.28, far(d) * uRise) * (1. - .55 * uTot), hz * (1. - .3 * uTot)), 1.); }`, {side: THREE.DoubleSide, vertexShader: `attribute vec2 aC; varying vec3 vW, vN; varying vec2 vC; void main(){ vW = position; vN = normal; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`});
    // the stones, instanced (vK: a stone's size)
    const landM = mat(BEACH + TRI + `varying float vK;
      void main(){ if (vW.y < (uMir > .5 ? 0. : -.6)) discard;
        vec3 V = vW - cameraPosition; float d = length(V); V /= d; vec3 N0 = normalize(vN), b = pow(abs(N0), vec3(4.)); b /= b.x + b.y + b.z;
        // the stone: large breaks and small ones, and a grain; their slope bends the light
        vec4 A = tri(vW * .27, b), B = tri(vW * 1.1 + .37, b), D = tri(vW * 4.1 + .7, b); float nr = smoothstep(9., 2., d), h = A.w * .55 + B.w * .3 + mix(.5, D.w, nr) * .15; vec3 gr = A.xyz * .085 + B.xyz * .045 + D.xyz * .032 * nr, N = normalize(N0 - (gr - N0 * dot(gr, N0)));
        float up = vW.y - max(sandY(vW.xz), 0.), wet = 1. - smoothstep(0., .6, up + (h - .5) * .5), cav = smoothstep(.2, .6, h), ao = mix(.3, 1., smoothstep(-.05, .1 + .35 * min(vK, 1.5), up)) * mix(.4, 1., cav);
        vec3 al = mix(vec3(.040, .037, .040), vec3(.112, .102, .096), smoothstep(.32, .74, h)) * mix(1., .38, wet);
        float sp = smoothstep(.55, .75, texture2D(tNoi, vW.xz * .9 + vW.y * .7).a) * smoothstep(.45, .62, texture2D(tNoi, (vW.xz + vW.yy) * .23).r);
        al = mix(al, vec3(.125, .118, .10), sp * smoothstep(.12, .3, up) * smoothstep(.95, .45, up) * .55);                                      // barnacles, up to the highest tide
        al = mix(al, vec3(.080, .083, .062), smoothstep(.5, .85, N0.y) * smoothstep(.45, .62, texture2D(tNoi, vW.xz * .31).r) * (1. - wet) * .5);   // lichen on the tops
        vec3 li = mix(vec3(.24, .19, .23) * (.42 + .58 * N.y) + vec3(1.15, .80, .58) * .5 * pow(max(dot(N, BRK) * .7 + .3, 0.), 1.5), (vec3(.46, .115, .042) * (.42 + .58 * N.y) + vec3(1., .24, .055) * pow(max(.35 - N.z * .65, 0.), 2.)) * (1. - .6 * uTot), uRise) * ao;
        li += vec3(4.4, 1.25, .27) * uRise * (1. - .95 * uCov) * max(dot(N, uSun), 0.) * smoothstep(-.03, .25, dot(N0, uSun)) * mix(.5, 1., cav);   // no light through the back of it
        float s2 = mix(.10, .02, wet), c = max(dot(-V, N), .05); vec3 rf = reflect(V, N); rf.y = abs(rf.y) + .003; vec3 col = al * li + sky(normalize(rf), .03 + sqrt(s2)) * fresnel(c, s2) * mix(.22, 1.15, wet) * ao + RIM(N, V, c) * (al + .02 + .05 * wet) * ao;
        gl_FragColor = vec4(mist(col, V, d, vW.y), 1.);
      }`, {side: THREE.DoubleSide, vertexShader: `varying vec3 vW, vN; varying float vK;
      void main(){ mat4 M = modelMatrix; vK = 1.;
      #ifdef USE_INSTANCING
        M = M * instanceMatrix; vK = length(M[0].xyz);
      #endif
        vec4 w = M * vec4(position, 1.); vW = w.xyz; vN = mat3(M) * (normal / vec3(dot(M[0].xyz, M[0].xyz), dot(M[1].xyz, M[1].xyz), dot(M[2].xyz, M[2].xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`});
    const add = m => { m.frustumCulled = false; m.layers.enable(1); scene.add(m); };   // layer 1: what the water mirrors
    for (const g of HILLS) add(new THREE.Mesh(g, hillM));
    await rest(); const LOW = await dress({THREE, scene, add, mat, SKY_GLSL, WAVES, BEACH, TRI, r, sandY, vn, ROCKS, RIM, landM, stone, rest}); Object.assign(scene.userData, {landM, stone}); await rest();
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
  thread.position.set(0, 23.2, 13); scene.add(thread);

  // where you can walk: the beach, down to ankle-deep water, not through the boulders
  const free = (x, z) => Math.abs(x) < 60 && z > -2.5 && z < 26 && !ROCKS.some(q => Math.hypot(x - q[0], z - q[1]) < q[2]);
  const floorY = sandY;

  // the sound: a soft surf, swelling with the swash (filtered noise; no impacts)
  const SND = {};
  function surf(){ const a = audio && audio(); if (!a || SND.g) return; const {AC, out} = a, n = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate), d = n.getChannelData(0);
    let b = 0; for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5; }   // brown noise
    const src = AC.createBufferSource(), lp = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = n; src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 700; g.gain.value = 0;
    src.connect(lp); lp.connect(g); g.connect(out); src.start(); Object.assign(SND, {g, lp, AC}); }

  // the event, by seconds since you arrived: dusk and the seam (0-14); the seam gathers and the sun rises from it (14-52);
  // the moon comes across and covers it (58-92); then the ring holds. sc 1.6: the owner found 1.5 min too long, so totality is at ~58 s.
  // hold: a task on the beach keeps the moon from closing (k stops there) until it is solved. moon: [x, y], where a task has put the moon, in
  // radians right of and above the sun; null: it crosses by itself
  const ST = {at: null, k: 0, sc: 1.6, hold: Infinity, moon: null};
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const EL1 = .2, _r = new THREE.Vector3(), _u = new THREE.Vector3();
  function set(k){ ST.k = k;
    const el = -RAD * 1.1 + (EL1 + RAD * 1.1) * ss(14, 52, k), sun = U.uSun.value.set(0, Math.sin(el), -Math.cos(el));
    U.uGath.value = ss(8, 22, k); U.uSeam.value = 1 + .6 * ss(10, 18, k) * (1 - ss(30, 50, k)); U.uRise.value = ss(16, 50, k);
    const m = 1 - ss(58, 92, k); _r.set(1, 0, 0); _u.crossVectors(_r, sun).normalize();   // the moon's offset from the sun, in the sky's own right/up
    const [mx, my] = ST.moon || [-m * .62, m * .28]; U.uMoon.value.copy(sun).addScaledVector(_r, mx).addScaledVector(_u, my).normalize();
    const dist = U.uMoon.value.angleTo(sun); U.uCov.value = Math.max(0, 1 - dist / (2 * RAD * 1.015)); U.uTot.value = ss(.9, 1, U.uCov.value); }
  set(0); await warm(cloudM, pano[0]); allClouds();

  function update(t, dt){ U.uT.value = t; if (ST.at == null) return; set(Math.max(ST.k, Math.min(ST.k + dt * ST.sc, ST.hold)));
    thread.material.uniforms.uK.value = 1 - ss(3, 20, ST.k); thread.visible = ST.k < 20;
    if (SND.g) SND.g.gain.setTargetAtTime(.05 + .035 * Math.sin(t * .42 - .6), SND.AC.currentTime, .3); }
  function enter(){ ST.at = 0; ST.k = 0; set(0); allClouds(); surf(); }

  return {scene, free, floorY, update, enter, SPAWN, ROCKS, ST, U, go: k => { set(ST.k = k); allClouds(); }};
}
