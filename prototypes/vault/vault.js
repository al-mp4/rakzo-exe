// THE VAULT (owner brief 2026-12-17): behind the Archive's black guitar, a door opens once the riff is fixed. beyond it a detective's
// reading table under two green lamps, and nothing else to see: the dark around it is the archive itself. read the case file, close it, and
// three seconds later the archive's old lamps come on, one here, one there, each stuttering in its own time. four folders on the shelves hold the
// suspects' photographs, old, torn and faded, poking out of their folders; pin all four to the evidence board and the far door opens toward the water.
// built into the Music Room's scene (same coordinates, no swap); the archive is lit by its pendant lamps in the materials' own shaders, not by lights,
// so the room's light count grows by three (the table's lamps and their fill)
import {GLTFLoader} from '../../vendor/addons/loaders/GLTFLoader.js';
import {concreteTexture, CONCRETE_GLSL} from '../../gfx/noisetex.js';
// the second of the three numbers (the lock is 7 0 4: the riff gives the first, the beach the last)
export const DIGIT = 0;
export const CASE = {
  head: 'case 00-tts · the mystery of tung tung tung sahur',
  status: 'status: open · evidence: partially recovered · coffee: cold',
  notes: [
    'Subject: Tung Tung Tung Sahur. Wooden. Carried a bat. Woke the whole district every night at 3 a.m. Then one night, he didn’t.',
    'Last seen: knocking on a door that wasn’t there.',
    'The fire in the archive took most of the photographs. Four survived, torn and faded. Four faces. Only one of them knows what happened.',
    'Witness statement: “tung. tung. tung. then nothing.”',
    'Do not trust anyone in sneakers. (Everyone was in sneakers.)',
    'Rows have letters, blocks have numbers. Wherever the fire went, it left burnt paper on the floor.',
    'Pull the files. Pin the faces. The board knows which sections are still missing one.',
  ],
  full: 'the board is full. follow the water.',
  lit: 'four photographs survived. follow the burnt paper.',
};
// the four suspects (names and cards are drafts for the owner: docs/vault/case-papers.md)
export const SUSPECTS = [
  {img: 'cappuccino', name: 'cappuccino assassino', card: 'Two blades, one coffee. Alibi: "I was steaming." Unverified.'},
  {img: 'shark', name: 'tralalero tralala', card: 'Three legs, three sneakers. Claims he was at the beach. Sand found at the scene.'},
  {img: 'tree', name: 'brr brr patapim', card: 'Feet: enormous. Footprints at the scene: enormous. Says it is a coincidence.'},
  {img: 'orange', name: 'the orange', card: 'Never skips leg day. Bench-pressed the evidence locker. Smiles too much.'},
];

export async function buildVault(ctx){
  const {THREE, room, HX} = ctx, S = room.scene; T3 = THREE;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const X = d => HX + d, Y0 = .6;                                    // the vault's floor is the apse's dais level
  const ZW = -1108, ZI = -1110, ZE = -1216.8, XW = 35.5;                   // the room's back wall face; the vault's inner front face; far wall; half width
  // five floors of four metres (owner's picture, 2026-12-23), each five shelves high. you walk on the first; the others are there to look up at. NV: half the width of the arched vault over the middle aisle
  const FH = 4, NF = 5, H = Y0 + FH * NF + .8, NV = 4.2, YM = Y0 + 2 * FH;   // H: the ceiling. YM: below it the lower set of lamps lights things, above it the upper
  const DESK = V3(X(0), Y0, -1116.5), DOOR = {hw: 1.45, top: 4.4}, TL = 34;   // TL: the tunnel beyond the far door, with the light at its end
  const G = new THREE.Group(); G.visible = false; S.add(G);          // nothing of it is drawn until the door starts to open

  // ---------- the light (owner, 2026-12-21: "like a light bulb blinks a few times and then turns on"): a few old enamel pendants, 12 m apart and staggered from
  // aisle to aisle, so that no line of bulbs gives the room's length away (owner, 2026-12-22); the middle aisle has five, hung to one side and the other. every material
  // of the archive works out the nearest of them for itself, so they cost no lights. uS: seconds since the switch, below 0 before it
  const LAMP = {z0: -1113.2, dz: 12, n: 9, ax: [0, 6.75, 11.05, 15.35, 19.65, 23.95, 28.25, 32.55]}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // the pendants, at many heights (owner's picture, 2026-12-23). two sets: one for the two lower floors, a sparser one for those above. a table, one row to each, which the shaders read (lampAt), so
  // it is written down only here: x, y, z and how strong (0: none). HANG: the same, [x from the middle, y, z], for what hangs there
  const HANG = [], lampD = new Float32Array(15 * LAMP.n * 2 * 4);
  { const r = rng(17), LOW = [7.8, 4.25, 6.9, 7.8, 5.7], HIGH = [11.4, 15.2, 12.3, 14.1]; for (let i = 0; i < 9; i++) r();
    for (let up = 0; up < 2; up++) for (const a of LAMP.ax) for (const s of a ? [-1, 1] : [1]) for (let k = 0; k < LAMP.n; k++) { const n = Math.round((a - 2.45) / 4.3), i = a ? 7 + s * n : 7, h = r();
      let z = LAMP.z0 - LAMP.dz * k - (a ? 4 * ((n + (s > 0 ? 1 : 0)) % 3) : 0); if (a ? z < ZE + 1.5 || up && (i * 3 + k * 2) % 5 > 2 : up ? k % 2 : !(k % 2 || k === LAMP.n - 1)) continue;
      const m = (((-1112 - z) % 14.4) + 14.4) % 14.4; if (a) z += m > 11 ? m - 11 : m < 2.2 ? m - 2.2 : 0;   // clear of the bridges at the ends of the blocks
      const front = up && a === 6.75 && k === 1; if (front) z = -1128.8;   // the pair high up at the mouths of the two nearest aisles
      const x = a ? s * a : (k % 4 < 2) === !up ? -1.9 : 1.9, y = front ? 13.3 : up ? HIGH[(i + k * 3) % 4] : a ? LOW[(i * 2 + k * 3) % 5] : [7.8, 6.6, 8.1][k % 3]; HANG.push([x, y, z]); lampD.set([X(x), y, z, (a ? .44 + .56 * h * h : .95) * (front ? 2 : up ? 1.35 : 1) * (!up && s > 0 && a === 11.05 && k < 2 ? 2 : !up && !k && a > 10 && a < 16 ? 1.1 : 1)], (i + 15 * (k + LAMP.n * up)) * 4); } }
  const lampT = new THREE.DataTexture(lampD, 15, LAMP.n * 2, THREE.RGBAFormat, THREE.FloatType); lampT.needsUpdate = true;
  // the side tables, each under a banker's lamp: at the mouths of the stacks, down the middle aisle and in three of the others, clear of the photographs and of the burnt paper that leads to them.
  // ry: where the drawer looks; row, face: the shelf it stands against
  const TABLES = [{dx: -4.6, z: -1126.08, ry: 0}, {dx: 8.9, z: -1126.08, ry: 0}, ...[[4.6, -1, -1146.5], [-4.6, 1, -1163], [-8.9, 1, -1172], [17.5, -1, -1147], [-13.2, 1, -1117.6]].map(([row, face, z]) => ({row, face, z, dx: row + face * .72, ry: face * Math.PI / 2}))];
  const TAB = {h: .692, l: .335, x: -.2}, tabAt = (q, x, z = 0) => [q.dx + x * Math.cos(q.ry) + z * Math.sin(q.ry), q.z - x * Math.sin(q.ry) + z * Math.cos(q.ry)];   // the top's height, the tube's above it, the lamp's place along it
  const U = {tLamp: {value: lampT}, uPend: {value: 0}, uS: {value: -1}, uC: {value: HX}, uCalm: {value: calm ? 1 : 0}, uDk: {value: V3(DESK.x, Y0 + .76, DESK.z)}, uTab: {value: TABLES.map(q => { const [x, z] = tabAt(q, TAB.x); return V3(X(x), Y0 + TAB.h + TAB.l, z); })}};
  const LAMPS_GLSL = `uniform highp sampler2D tLamp; uniform float uS, uC, uCalm, uPend; uniform vec3 uDk, uTab[${TABLES.length}];
    float lh1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh1(i), lh1(i + vec2(1., 0.)), f.x), mix(lh1(i + vec2(0., 1.)), lh1(i + 1.), f.x), f.y); }
    // the air: clear enough for a bay or two, then a dark brown haze that swallows everything past 40 m, so the room comes to you as you walk
    // it is thicker toward the top, where the lamps do not reach
    float haze(vec3 P){ return 1. - exp(-pow(distance(cameraPosition, P) * .031 * (1. + .5 * smoothstep(9., 20., P.y)), 1.9)); }
    vec3 airCol(vec3 P){ return vec3(.0232, .0176, .0107) * mix(1., .62, smoothstep(13., 24., P.y)) * smoothstep(.5, 9., uS); }
    float aisle(float dx){ float a = abs(dx); return a < 4.6 ? 0. : sign(dx) * min(6.75 + 4.3 * floor((a - 4.6) / 4.3), 32.55); }   // the shelves' rows are the borders
    // old bulbs, no two together (owner, 2026-12-22): each wakes at its own moment in the first 3.2 s, stutters on and off in its own random order, slowly
    // (.38 to .75 s a step, soft at the edges), and settles 2 to 4.5 s later. all are on after about 9 s
    float lvl(float ax, float k){ if (uS > 9.) return 1.; float h = lh1(vec2(ax * .37 + .5, k + .5)), s = uS - 3.2 * h; if (s <= 0.) return 0.; if (uCalm > .5) return smoothstep(0., 1.5, s);
      float T = 2. + 2.5 * lh1(vec2(k + 3., ax * .61)), q = s / (.38 + .37 * lh1(vec2(ax * .9 + 7., k))), n = floor(q), a = n < 1. ? 0. : lh1(vec2(n - 1., h * 91.)), b = lh1(vec2(n, h * 91.));
      if (n < 1.) b = 1.; else if (n < 2.) a = 1.;
      return mix(mix(step(.45, a) * a, step(.45, b) * b, smoothstep(0., .22, fract(q))), 1., smoothstep(T, T + 1.2, s)); }
    float lampZ(float ax){ return ${LAMP.z0.toFixed(1)} - (abs(ax) < 1. ? 0. : 4. * mod(floor((abs(ax) - 2.45) / 4.3 + .5) + step(0., ax), 3.)); }
    float lampK(float ax, float z){ return clamp(floor((lampZ(ax) - z) / ${LAMP.dz.toFixed(1)} + .5), 0., ${(LAMP.n - 1).toFixed(1)}); }
    // the table's row for a lamp: where it hangs, and how strong it is (no two bulbs are equal; 0: there is none). k from ${LAMP.n} up: the upper set
    vec4 lampAt(float ax, float k){ return texelFetch(tLamp, ivec2(abs(ax) < 1. ? 7 : 7 + int(sign(ax) * floor((abs(ax) - 2.45) / 4.3 + .5)), int(k)), 0); }
    float midK(float ax, float k){ return abs(ax) < 1. && k < ${(LAMP.n - 1.5).toFixed(1)} ? 2. * floor(k * .5) + 1. : k; }   // the middle aisle has only the odd ones, and the last, for the far door
    // how far a surface has come out of the dark: between two lamps it blends, and round the desk, where no shelf parts the rows, it all comes up together (no hard squares on the floor)
    float woke(vec3 P){ float ax = aisle(P.x - uC), k = clamp((lampZ(ax) - P.z) / ${LAMP.dz.toFixed(1)}, 0., ${(LAMP.n - 1).toFixed(1)});
      return mix(mix(lvl(ax, midK(ax, floor(k))), lvl(ax, midK(ax, ceil(k))), smoothstep(.2, .8, fract(k))), smoothstep(0., 5., uS), smoothstep(-1127., -1123., P.z)); }
    // how brightly the lamp that hangs at p burns
    float bulbLv(vec3 p){ float ax = aisle(p.x - uC), k = lampK(ax, p.z) + (p.y > ${YM.toFixed(1)} ? ${LAMP.n.toFixed(1)} : 0.); return lvl(ax, k) * lampAt(ax, k).w; }
    // light on a point, and its glint. (on a fully rough thing pw is 0, and 0 to the power 0 is not a number: the ash on the desk flashed white. so the cosine stops at 1e-4)
    vec3 lampRow(float ax, float up, float part, vec3 P, vec3 N, vec3 V, float rough, inout vec3 glint){ float k0 = lampK(ax, P.z), a2 = pow(max(rough, .28), 4.), pw = 2. / a2 - 2.; vec3 E = vec3(0.);
      for (int i = -1; i <= 1; i++) { float k = k0 + float(i); if (k < 0. || k > ${(LAMP.n - 1).toFixed(1)}) continue; vec4 lp = lampAt(ax, k + up); if (lp.w <= 0.) continue;
        vec3 L = lp.xyz - P; float w = part * lvl(ax, k + up) * lp.w * smoothstep(17.5, 9., abs(L.z)), d2 = dot(L, L); L /= sqrt(d2); w /= d2 + 13.;   // gone before the next lamp takes over: no seam on the floor
        float shade = .05 * smoothstep(-1., 0., L.y) + .5 * smoothstep(-.3, .8, L.y) + .85 * smoothstep(.72, .98, L.y);   // the shade throws it down in a pool, but its lip is no knife: the light dies away over the top shelves
        E += vec3(1., .72, .42) * w * (shade * 92. * max(dot(N, L) * .84 + .16, 0.) + (up > 0. ? 7. : 4.4));                       // the lamp, and what the room gives back
        vec3 Hh = normalize(L + V); glint += vec3(1., .67, .36) * w * shade * 92. * pow(max(dot(N, Hh), 1e-4), pw) * (pw + 2.) / 8. * (.04 + .96 * pow(1. - clamp(dot(V, Hh), 0., 1.), 5.)); }
      return E; }
    // between the shelves one row of lamps; in the open, round the desk and at either end, the two nearest rows run into each other
    vec3 lampLight(vec3 P, vec3 N, vec3 V, float rough, out vec3 glint){ glint = vec3(0.); float dx = P.x - uC, ax = aisle(dx);
      float q = (abs(dx) - 4.6) / 4.3, e = floor(q + .5), d = (q - e) * 4.3, bx = 4.6 + 4.3 * e, open = max(step(bx, 10.) * smoothstep(-1127., -1123., P.z), max(smoothstep(-1112.8, -1111.2, P.z), smoothstep(-1208.5, -1211., P.z)));
      float own = e < 0. || bx > 31. ? 1. : mix(1., .5 + .5 * smoothstep(0., 2.15, abs(d)), open);
      float bare = max(smoothstep(-1112.4, -1111.4, P.z), smoothstep(-1210.6, -1211.6, P.z)), soft = mix(.3, 4.5, bare);   // the end walls: no walkway hides the change there, so it is a long one
      vec3 E = vec3(0.); float hi = smoothstep(${YM.toFixed(1)} - soft, ${YM.toFixed(1)} + soft, P.y);   // the two sets change over behind the third floor's walkways
      for (int s = 0; s < 2; s++) { float up = s > 0 ? ${LAMP.n.toFixed(1)} : 0., part = s > 0 ? hi : 1. - hi; if (part <= 0.) continue;
        E += lampRow(ax, up, own * part, P, N, V, rough, glint); if (own < 1.) E += lampRow(aisle(sign(dx) * (bx - sign(d) * .5)), up, (1. - own) * part, P, N, V, rough, glint); }
      // each walkway throws its shade on what stands under it
      float q1 = abs(dx) < 4.6 ? 4.6 - abs(dx) : abs(dx) > 30.4 ? abs(dx) - 30.4 : abs(fract(q + .5) - .5) * 4.3, fy = (P.y - ${Y0.toFixed(1)}) / ${FH.toFixed(1)}, sh = fy > .03 && fy < ${(NF - 1).toFixed(1)} ? .5 * (1. - bare) * smoothstep(1.9, 1.3, q1) * smoothstep(.7, .98, fract(fy)) : 0.;
      glint *= 1. - sh; return E * (1. - sh); }
    // the banker's lamps on the side tables: a small bright pool, the table's own shadow round its feet, and a little into the shelves beside it
    float tabLvl(int i){ return lvl(float(i) + 50., 3.); }
    vec3 tabLight(vec3 P, vec3 N){ vec3 E = vec3(0.); for (int i = 0; i < ${TABLES.length}; i++) { vec3 L = uTab[i] - P; float d2 = dot(L, L); if (d2 > 25.) continue; float dy = L.y, r = length(L.xz); L /= sqrt(d2);
        float top = dy > ${(TAB.l + .03).toFixed(3)} ? smoothstep(.2, .42, r * ${TAB.l.toFixed(3)} / dy) : 1.;
        E += vec3(1., .74, .42) * tabLvl(i) * smoothstep(25., 6., d2) * (top * smoothstep(.12, .8, L.y) * 1.05 * max(dot(N, L) * .9 + .1, 0.) / (d2 + .24) + .14 / (d2 + .5)); } return E; }
    // what the desk's lit top gives back to the things on it, and the lit floor to the drawers and the chairs: warm, and gone two metres away. (no light of its own: every light costs all the room's shaders)
    vec3 bounce(vec3 P, vec3 N){ vec3 q = P - uDk; float r2 = dot(q, q); if (r2 > 9.) return vec3(0.);
      vec3 a = vec3(clamp(q.x, -1.3, 1.3), 0., clamp(q.z, -.4, .4)) - q, f = vec3(clamp(q.x, -1.7, 1.7), -.76, q.z > 0. ? max(q.z + .3, .95) : min(q.z - .3, -.95)) - q; float a2 = dot(a, a) + .01, f2 = dot(f, f);
      return vec3(1., .69, .40) * uPend * smoothstep(9., 3., r2) * (.42 * max(dot(N, a) / sqrt(a2) * .8 + .2, 0.) * smoothstep(-.04, .03, q.y) / (1. + 9. * a2) + (q.z > 0. ? 1.9 : .6) * max(dot(N, f) / sqrt(f2) * .85 + .15, 0.) / (1. + 1.6 * f2)); }
    // how far a spot on the floor is from the foot of a shelf (big in the open), and 0 to 1, how much it is walked on: the middle of the aisles, the cross aisles, round the desk
    float foot(vec3 P){ float dx = abs(P.x - uC), q = dx < 4.6 ? 4.6 - dx : dx > 30.4 ? dx - 30.4 : abs(fract((dx - 4.6) / 4.3 + .5) - .5) * 4.3, m = mod(-1112. - P.z, 14.4), run = smoothstep(-.1, .5, m) * smoothstep(12.1, 11.5, m) * step(-1210.4, P.z) * step(P.z, -1112.);
      if (P.z > -1125. && dx < 11.05) run = 0.; return mix(3., q, run); }
    float walk(vec3 P){ float dx = abs(P.x - uC), m = mod(-1112. - P.z, 14.4), a = dx < 4.6 ? smoothstep(4., 1.4, dx) : smoothstep(1.5, .3, abs(dx - abs(aisle(P.x - uC)))) * .85; a = max(a, smoothstep(1.5, .3, abs(m - 13.2)) * .9);
      a = mix(a, smoothstep(11.5, 3., length(vec2(dx, (P.z + 1116.) * .9))), smoothstep(-1127., -1123., P.z) * smoothstep(13., 10., dx)); a *= smoothstep(35.5, 33.5, dx);
      return clamp(a * 1.35 - .55 * (vn1(P.xz * .55) * .65 + vn1(P.xz * 2.3) * .35), 0., 1.); }`;
  // lit: how strongly the lamps show on it; floor: what is left of it for the desk's lamps before they are on
  // air: how much of the haze lies before it (the vault's arches show through it)
  function reveal(m, lit = 1, floor = .04, air = 1){
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, {uLit: {value: lit}, uFloor: {value: floor}, uAir: {value: air}});
      sh.vertexShader = 'varying vec3 vVW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vVW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
        #else
          vVW = (modelMatrix * vec4(transformed, 1.)).xyz;
        #endif`);
      sh.fragmentShader = `uniform float uLit, uFloor, uAir; varying vec3 vVW; ${LAMPS_GLSL}\n` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float rv = woke(vVW); vec3 whole = diffuseColor.rgb; diffuseColor.rgb *= mix(uFloor, 1., rv);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec3 glint = vec3(0.), wN = inverseTransformDirection(normal, viewMatrix), lE = lampLight(vVW, wN, normalize(cameraPosition - vVW), roughnessFactor, glint);
          if (vVW.y < .62) lE *= .22 + .78 * smoothstep(.35, 1.5, foot(vVW));   // the shelves shade the floor along their feet
          lE += (tabLight(vVW, wN) + bounce(vVW, wN)) * (1. - .8 * metalnessFactor);   // brass gives back a glint, not a glow
          totalEmissiveRadiance += (whole * lE + glint * (1. - roughnessFactor)) * uLit;`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.indirectDiffuse *= vec3(1.05, .74, .5);   // the Music Room's sky light is blue; in here everything the lamps miss is brown`)
        .replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = mix(gl_FragColor.rgb, airCol(vVW), haze(vVW) * uAir);   // the air: dark, warm dust. it brightens for the whole room at once, or what is lit would stand cut out against what is not
          #include <tonemapping_fragment>`); };
    m.customProgramCacheKey = () => 'vault-reveal'; return m; }

  // ---------- the timber (owner's reference photos, 2026-12-21: "wooden floors wooden walls"): every board is cut out of one long seamless piece of
  // walnut (assets/blender/wood.py), along its own length, from its own place in it. pw: the width of the boards laid side by side on a face (0: one board); up: they stand upright
  const tex = async (n, srgb) => { const t = await new THREE.TextureLoader().loadAsync(new URL('../../assets/vault/' + n, import.meta.url).href); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const [woodT, woodN, filesT] = await Promise.all([tex('wood.webp', true), tex('wood_n.webp'), tex('files.webp', true)]);
  function timber(col, rough, lit, floor, pw = 0, len = 3.2, up = 0){ const m = reveal(new THREE.MeshStandardMaterial({color: col, roughness: rough, metalness: 0, envMapIntensity: .12}), lit, floor), base = m.onBeforeCompile;
    m.onBeforeCompile = sh => { base(sh); Object.assign(sh.uniforms, {tW: {value: woodT}, tWn: {value: woodN}, uPw: {value: new THREE.Vector3(pw, len, up)}});
      sh.vertexShader = 'varying vec3 vLo, vHf, vFn; varying float vId;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { mat4 M = modelMatrix;
        #ifdef USE_INSTANCING
          M = M * instanceMatrix;
        #endif
          vec3 sc = vec3(length(M[0].xyz), length(M[1].xyz), length(M[2].xyz)); vLo = position * sc; vHf = sc * .5; vFn = normal; vId = fract(sin(dot(M[3].xyz, vec3(12.99, 78.23, 37.72))) * 4375.85); }`);
      sh.fragmentShader = 'uniform sampler2D tW, tWn; uniform vec3 uPw; varying vec3 vLo, vHf, vFn; varying float vId;\n' + sh.fragmentShader
        .replace('float rv = woke', `vec3 fa = abs(vFn), eu, ev; float fu, fv, hu, hv;                               // the face's two directions; v runs along the grain, the longer way
          if (fa.x > .5) { eu = vec3(0., 1., 0.); ev = vec3(0., 0., 1.); fu = vLo.y; fv = vLo.z; hu = vHf.y; hv = vHf.z; } else if (fa.y > .5) { eu = vec3(1., 0., 0.); ev = vec3(0., 0., 1.); fu = vLo.x; fv = vLo.z; hu = vHf.x; hv = vHf.z; } else { eu = vec3(1., 0., 0.); ev = vec3(0., 1., 0.); fu = vLo.x; fv = vLo.y; hu = vHf.x; hv = vHf.y; }
          if (uPw.z > .5 && fa.y < .5 ? fa.x > .5 : hu > hv) { vec3 q = eu; eu = ev; ev = q; float t = fu; fu = fv; fv = t; t = hu; hu = hv; hv = t; }
          vec2 du = dFdx(vec2(fu, fv)), dv = dFdy(vec2(fu, fv)); float px = max(length(du), length(dv)), id = vId, eg = min(hu - abs(fu), hv - abs(fv)), gap = 0., lean = 0.;
          if (uPw.x > 0.) { float a = (fu + hu) / uPw.x, n = floor(a), b = (fv + hv) / uPw.y + lh1(vec2(n, vId)), q = floor(b); id = lh1(vec2(n + vId * 7., q)); vec2 e = vec2(min(fract(a), 1. - fract(a)) * uPw.x, min(fract(b), 1. - fract(b)) * uPw.y);
            eg = min(e.x, e.y); gap = (1. - smoothstep(.0015, .0045 + px, eg)) * min(1., .012 / px); lean = (fract(a) - .5) * .05 + (id - .5) * .02; }
          const vec2 GR = vec2(1.7, .34); vec2 wuv = vec2(fu * GR.x + id * 7.3, fv * GR.y + id * 3.7); vec4 wn = textureGrad(tWn, wuv, du * GR, dv * GR);
          float worn = smoothstep(.02, .0, eg) * (1. - gap);
          diffuseColor.rgb *= mix(textureLod(tW, wuv, 8.).rgb, textureGrad(tW, wuv, du * GR, dv * GR).rgb, .55) * vec3(.92, 1., 1.02) * (.72 + .56 * lh1(vec2(id, 4.))) * mix(vec3(1.), vec3(1.1, .97, .86), lh1(vec2(id, 9.))) * (1. - .88 * gap) * (1. + .5 * worn);
          float rv = woke`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (.5 - wn.b) * .3 + .3 * gap + .1 * (lh1(vec2(id, 2.)) - .5) - .34 * worn * smoothstep(.012, .004, px), .3, 1.);')   // a worn edge finer than a pixel would glitter
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 t = (wn.xy - .5) * .9 * smoothstep(.02, .002, px); float s = uPw.x > 0. ? 0. : smoothstep(.014, 0., eg); vec3 q = eu * (t.x + lean) + ev * t.y; if (hu - abs(fu) < hv - abs(fv)) q += eu * sign(fu) * s * .8; else q += ev * sign(fv) * s * .8;
            normal = normalize(normal + (viewMatrix * vec4(q, 0.)).xyz); }`); };
    m.customProgramCacheKey = () => 'vault-timber'; return m; }

  // the floor (owner, 2026-12-22): the same planks, darker, with open grain, a bevel worn into every seam, two nails at each end, and a finish that tells where people walk:
  // polished down the middle of the aisles and round the desk (roughness .35), under dust along the shelves and in the corners (.7)
  function planks(m, pw, len){ const base = m.onBeforeCompile; m.onBeforeCompile = sh => { base(sh);
      sh.fragmentShader = sh.fragmentShader.replace('float rv = woke', `float wk = walk(vVW), dust = 1. - wk, bA = (fu + hu) / ${pw.toFixed(3)}, bN = floor(bA), bB = (fv + hv) / ${len.toFixed(2)} + lh1(vec2(bN, vId)), sx = (fract(bA) - .5) * ${pw.toFixed(3)}, sy = (fract(bB) - .5) * ${len.toFixed(2)}, near = smoothstep(.006, .0012, px);   // sx, sy: from the middle of this plank
          float pore = smoothstep(.62, .95, vn1(vec2(fu * 420., fv * 9. + id * 50.)) * .7 + vn1(vec2(fu * 170. + 9., fv * 3.)) * .3) * near, cloud = vn1(vVW.xz * .9) * .6 + vn1(vVW.xz * 3.7) * .4;
          float gl = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = max(mix(vec3(gl), diffuseColor.rgb, .74) * vec3(1.08, 1.2, 1.24), 0.) * (1. - .45 * pore) * mix(.82, 1.12, cloud) * (1. + 1.3 * (wn.b - .5) * smoothstep(.03, .004, px));
          float hd = length(vec2(abs(sx) - ${(pw * .3).toFixed(3)}, abs(sy) - ${(len / 2 - .035).toFixed(3)})), nail = smoothstep(.0042, .003, hd) * near; diffuseColor.rgb *= 1. - .75 * nail - .3 * smoothstep(.011, .004, hd) * near;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.078, .056, .038), dust * .5 * (.45 + .55 * cloud)) * (1. - .22 * wk * (1. - cloud));
          { vec2 w = vVW.xz - vec2(uC, -1116.); vec2 t1 = mat2(.8, .6, -.6, .8) * w, t2 = mat2(.6, -.8, .8, .6) * w; float s1 = vn1(t1 * vec2(2.6, .9) + 31.), s2 = vn1(t2 * vec2(3.1, 1.1) + 57.), g1 = length(vec2(dFdx(s1), dFdy(s1))) / px, g2 = length(vec2(dFdx(s2), dFdy(s2))) / px, k = .0012 + px;   // a hairline: how far off it is in metres, by the noise's slope
            float scr = (smoothstep(k, 0., abs(s1 - .5) / max(g1, .05)) * smoothstep(.3, .9, g1) + smoothstep(k, 0., abs(s2 - .47) / max(g2, .05)) * smoothstep(.3, .9, g2)) * smoothstep(.42, .7, vn1(w * 2.3 + 11.)) * smoothstep(.014, .003, px); float worn2 = smoothstep(.45, .85, vn1(t1 * .8 + 5.)), scuff = worn2 * mix(smoothstep(.45, .8, vn1(t1 * vec2(34., 5.)) * .55 + vn1(t2 * vec2(41., 7.)) * .45), .25, smoothstep(.003, .012, px));
            diffuseColor.rgb += vec3(.105, .076, .050) * wk * (.9 * scr + .5 * scuff) * (1. - .8 * gap); }
          float rv = woke`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat rfl = mix(.7, .35, wk) + (.5 - wn.b) * .22 + .3 * gap + .08 * (lh1(vec2(id, 2.)) - .5) + .1 * pore - .2 * nail;')
        .replace('#include <normal_fragment_maps>', `roughnessFactor = clamp(rfl + .12 * smoothstep(.004, .03, px), .28, .95);   // what is too fine to see is rougher instead
          { float ex = ${(pw / 2).toFixed(3)} - abs(sx), ey = ${(len / 2).toFixed(3)} - abs(sy), k = smoothstep(.012, .002, px); normal = normalize(normal + (viewMatrix * vec4(eu * sign(sx) * smoothstep(.007, .0, ex) * .3 * k + ev * sign(sy) * smoothstep(.006, .0, ey) * .3 * k, 0.)).xyz); }
          #include <normal_fragment_maps>`)
        .replace('(whole * lE + glint', '(whole * lE * .7 + glint').replace('+ glint * (1. - roughnessFactor)', '+ glint * vec3(.55, .37, .22) * (1. - roughnessFactor) * (1. - .9 * gap)')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.directSpecular *= vec3(.50, .37, .25) * (1. - .9 * gap);   // old varnish: what it gives back is amber, and nothing comes back out of a seam`); };
    m.customProgramCacheKey = () => 'vault-floor'; return m; }

  // a box with its edges taken off (owner, 2026-12-23): each face stops short of the edge and a narrow strip runs over it, whose normals turn from one face's to the next's, so the edge
  // is round to the light and catches it. aIn: which way a corner of a face draws in; by how much is the shader's to say, in metres, whatever the box is scaled to
  const bevBox = (() => { const P = [], N = [], In = [], I = [], at = {}, key = (a, c) => a + ':' + c.join();
    for (let a = 0; a < 3; a++) for (let q = 0; q < 8; q++) { const c = [q & 1 ? 1 : -1, q & 2 ? 1 : -1, q & 4 ? 1 : -1]; at[key(a, c)] = P.length / 3; P.push(...c.map(v => v / 2)); N.push(...c.map((v, i) => i === a ? v : 0)); In.push(...c.map((v, i) => i === a ? 0 : v)); }
    const pt = k => [0, 1, 2].map(i => P[k * 3 + i] - In[k * 3 + i] * .1), tri = (k0, k1, k2) => { const [a, b, c] = [k0, k1, k2].map(pt), u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);   // wound so that it looks outward
      I.push(...((u[1] * w[2] - u[2] * w[1]) * a[0] + (u[2] * w[0] - u[0] * w[2]) * a[1] + (u[0] * w[1] - u[1] * w[0]) * a[2] > 0 ? [k0, k1, k2] : [k0, k2, k1])); };
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, k = (u, v) => { const q = []; q[a] = s; q[b] = u; q[c] = v; return at[key(a, q)]; }; tri(k(-1, -1), k(1, -1), k(1, 1)); tri(k(-1, -1), k(1, 1), k(-1, 1));
      for (const u of [-1, 1]) { const e = (f, v) => { const q = []; q[a] = s; q[b] = u; q[c] = v; return at[key(f, q)]; }; tri(e(a, -1), e(a, 1), e(b, 1)); tri(e(a, -1), e(b, 1), e(b, -1)); } }
    for (let q = 0; q < 8; q++) { const c = [q & 1 ? 1 : -1, q & 2 ? 1 : -1, q & 4 ? 1 : -1]; tri(at[key(0, c)], at[key(1, c)], at[key(2, c)]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aIn', new THREE.Float32BufferAttribute(In, 3)); g.setIndex(I); return g; })();
  const chamfer = (m, c) => { const base = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = sh => { base(sh); sh.uniforms.uCh = {value: c};
      sh.vertexShader = 'attribute vec3 aIn; uniform float uCh;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `mat4 cM = modelMatrix;
        #ifdef USE_INSTANCING
          cM = cM * instanceMatrix;
        #endif
        vec3 cS = vec3(length(cM[0].xyz), length(cM[1].xyz), length(cM[2].xyz));
        #include <beginnormal_vertex>
        objectNormal *= cS;`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed -= aIn * min(uCh, .24 * min(cS.x, min(cS.y, cS.z))) / cS;'); };
    m.customProgramCacheKey = () => k + '-ch'; return m; };
  // old plaster between the stiles, above the waist rail (owner, 2026-12-23): matte, trowelled, clouded, damp run down it, and here and there a skin of it gone
  // arch: it is the vault, whose courses follow the curve
  function plaster(m, arch){ const base = m.onBeforeCompile; m.onBeforeCompile = sh => { base(sh); sh.uniforms.uCN = {value: concreteTexture()};
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', CONCRETE_GLSL + 'void main() {').replace('float rv = woke', `bool sd = ${arch ? 'true' : `abs(vVW.x - uC) > ${(XW - .1).toFixed(1)}`}; vec2 pp = ${arch ? `vec2(vVW.z, ${NV.toFixed(1)} * atan(vVW.x - uC, vVW.y - ${H.toFixed(1)}))` : 'sd ? vVW.zy : vVW.xy'}; float cl = vn1(pp * .33) * .5 + vn1(pp * 1.25 + 7.) * .32 + vn1(pp * 4.3) * .18;
          vec4 cd = cDetail(pp * .8, vn1(pp * .5 + 3.)); float dmp = smoothstep(.52, .95, vn1(vec2(pp.x * 1.9, pp.y * .16)) * .75 + vn1(vec2(pp.x * 7., pp.y * .5)) * .25), bare = smoothstep(.66, .69, vn1(pp * 2.3 + 21.) * .5 + vn1(pp * 7.1) * .3 + vn1(pp * 23.) * .2);
          diffuseColor.rgb *= (.34 + 1.1 * cl) * (1. + 1.1 * cd.z) * (1. - .22 * cd.w) * (1. - .45 * dmp); diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .69, .62), bare) * (.55 + .45 * smoothstep(0., .7, vVW.y - 1.9))${arch ? '' : ` * (.35 + .65 * smoothstep(${(H - .4).toFixed(1)}, ${(H - 4.5).toFixed(1)}, vVW.y))`};
          float rv = woke`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + .1 * cd.z + .05 * bare - .05 * dmp, .85, 1.);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = cBend(normal, (viewMatrix * vec4(sd ? vec3(0., 0., 1.) : vec3(1., 0., 0.), 0.)).xyz, (viewMatrix * vec4(0., 1., 0., 0.)).xyz, cd.xy * (1.1 + .8 * bare));'); };
    m.customProgramCacheKey = () => 'vault-plaster' + (arch ? 1 : 0); return m; }
  // the shelves' boards: the lamps reach a hand's breadth in, and it is dark behind and under the next one
  function cavity(m){ const base = m.onBeforeCompile; m.onBeforeCompile = sh => { base(sh);
      sh.fragmentShader = sh.fragmentShader.replace('float rv = woke', `{ float dx = abs(vVW.x - uC), deep = .45 - abs(fract((dx - 4.6) / 4.3 + .5) - .5) * 4.3; if (abs(vFn.z) < .5 && vVW.y < ${(Y0 + FH * NF + .02).toFixed(2)}) diffuseColor.rgb *= mix(1., .42, smoothstep(.0, .3, deep)) * (1. - .55 * step(.5, abs(vFn.x)) * smoothstep(.35, 1., fract((vVW.y - .6) / .8)) * smoothstep(.05, .2, deep)); }
          float rv = woke`); }; m.customProgramCacheKey = () => 'vault-shelf'; return m; }

  // ---------- the shell ----------
  const steelM = reveal(new THREE.MeshStandardMaterial({color: '#2b2a28', roughness: .5, metalness: .5, envMapIntensity: .1}), .8);
  const MAT = {conc: reveal(new THREE.MeshStandardMaterial({color: '#3a3d42', roughness: .9, metalness: 0, envMapIntensity: .05}), .55),   // the tunnel beyond the far door
    floor: planks(timber('#8f7a56', .5, 1.25, .3, .17, 2.7), .17, 2.7), wall: timber('#a8987a', .88, 1.1, .04, .24, 9, 1), ceil: timber('#8f8268', .9, 1.6, .04, .26, 4), trim: chamfer(timber('#8c7c60', .82, 1.1), .008), shelf: chamfer(cavity(timber('#b3a88c', .86, 1.05)), .007),
    plaster: plaster(reveal(new THREE.MeshStandardMaterial({color: '#5f5442', roughness: .94, metalness: 0, envMapIntensity: .04}), 1.1)), steel: chamfer(reveal(new THREE.MeshStandardMaterial({color: '#2b2a28', roughness: .5, metalness: .5, envMapIntensity: .1}), .8), .006)};
  const boxes = Object.fromEntries(Object.keys(MAT).map(k => [k, []]));
  const bx = (m, x0, x1, y0, y1, z0, z1) => boxes[m].push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]);
  bx('floor', X(-XW - 1), X(XW + 1), .2, Y0, ZW - 1.2, ZE); bx('floor', X(-2.2), X(2.2), .2, Y0, ZE, ZE - TL); bx('floor', X(-DOOR.hw), X(DOOR.hw), .2, Y0, ZW - .6, ZW - 1.2);   // the last: from the middle of the door on, the boards are the Vault's own
  for (const s of [-1, 1]) {
    for (const [m, y0, y1] of [['wall', .2, Y0 + 1.23], ['plaster', Y0 + 1.23, H + 1]]) {   // boards up to the waist rail, plaster over it
      bx(m, X(s * DOOR.hw), X(s * (XW + 1)), y0, y1, ZW - 1.2, ZI);                          // the front wall, open on the door
      bx(m, X(s * XW), X(s * (XW + 1)), y0, y1, ZI, ZE);                                      // side walls
      bx(m, X(s * 2.2), X(s * (XW + 1)), y0, y1, ZE, ZE - 1); }                               // the far wall, open on the far door
    bx('conc', X(s * 2.2), X(s * 3.2), .2, 7, ZE - 1, ZE - TL);                             // the far door's tunnel
  }
  for (const [a, b] of [[ZW - 1.2, ZI], [ZE, ZE - 1]]) bx('plaster', X(-NV - 1), X(NV + 1), H + 1, H + NV + 1, a, b);   // the vault's two ends
  bx('plaster', X(-DOOR.hw), X(DOOR.hw), DOOR.top, H + 1, ZW - 1.2, ZI);
  bx('plaster', X(-2.2), X(2.2), 6.6, H + 1, ZE, ZE - 1); bx('conc', X(-3.2), X(3.2), 7, 8, ZE - 1, ZE - TL);
  for (const s of [-1, 1]) { bx('ceil', X(s * NV), X(s * (XW + 1)), H, H + 1, ZI, ZE);                                       // ceiling, on timber beams
    for (let k = 0; k < 15; k++) bx('trim', X(s * NV), X(s * XW), H - .42, H, ZI - .4 - k * 7.2 + .17, ZI - .4 - k * 7.2 - .17);
    bx('trim', X(s * (NV - .1)), X(s * (NV + .85)), H - .8, H - .06, ZI, ZE); bx('trim', X(s * (NV - .22)), X(s * (NV + .1)), H - .06, H + .12, ZI, ZE); }   // what the vault stands on
  { const L = ZI - ZE, vault = new THREE.Mesh(new THREE.CylinderGeometry(NV, NV, L, 40, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), plaster(reveal(new THREE.MeshStandardMaterial({color: '#6f665a', roughness: .94, metalness: 0, envMapIntensity: .04, side: THREE.BackSide}), 2.6, .04, .62), 1)); vault.position.set(X(0), H, (ZI + ZE) / 2); G.add(vault);
    // its ribs, one over each beam
    const sh = new THREE.Shape(); sh.absarc(0, 0, NV + .02, 0, Math.PI, false); sh.absarc(0, 0, NV - .24, Math.PI, 0, true); const g = new THREE.ExtrudeGeometry(sh, {depth: .42, bevelEnabled: false, curveSegments: 28}); g.translate(0, 0, -.21);
    const im = new THREE.InstancedMesh(g, reveal(new THREE.MeshStandardMaterial({color: '#75695a', roughness: .9, metalness: 0, envMapIntensity: .04}), 2.6, .04, .62), 15); for (let k = 0; k < 15; k++) im.setMatrixAt(k, new THREE.Matrix4().setPosition(X(0), H, ZI - .4 - k * 7.2)); im.computeBoundingSphere(); G.add(im); }
  // the panelling: skirting, a rail at the waist and one high up, stiles between, a cornice; round both doors a deep frame
  { const run = (a, b, put) => { const n = Math.max(1, Math.round(Math.abs(b - a) / 1.7)); for (const [y0, y1, d] of [[Y0, Y0 + .3, .07], [Y0 + 1.15, Y0 + 1.31, .06], [Y0 + 5.2, Y0 + 5.36, .06], [Y0 + 9.2, Y0 + 9.36, .06], [Y0 + 13.2, Y0 + 13.36, .06], [Y0 + 17.2, Y0 + 17.36, .06], [H - .62, H - .42, .13]]) put(a, b, y0, y1, d); for (let i = 0; i <= n; i++) { const c = a + (b - a) * i / n; put(c - .07, c + .07, Y0 + .3, H - .62, .045); } };
    for (const s of [-1, 1]) { run(ZI, ZE, (a, b, y0, y1, d) => bx('trim', X(s * XW), X(s * (XW - d)), y0, y1, a, b));
      run(s * (DOOR.hw + .2), s * XW, (a, b, y0, y1, d) => bx('trim', X(a), X(b), y0, y1, ZI, ZI - d)); run(s * 2.55, s * XW, (a, b, y0, y1, d) => bx('trim', X(a), X(b), y0, y1, ZE, ZE + d));
      bx('trim', X(s * DOOR.hw), X(s * (DOOR.hw + .26)), Y0, DOOR.top + .26, ZI, ZI - .11); bx('trim', X(s * 2.2), X(s * 2.55), Y0, 6.95, ZE, ZE + .16); }
    bx('trim', X(-DOOR.hw), X(DOOR.hw), DOOR.top, DOOR.top + .26, ZI, ZI - .11); bx('trim', X(-2.2), X(2.2), 6.6, 6.95, ZE, ZE + .16); }
  const ay = new THREE.Vector3(0, 1, 0), az = new THREE.Vector3(0, 0, 1), pq = new THREE.Quaternion(), PENDY = Y0 + 6.6;   // PENDY: the desk's pendant
  const unitBox = new THREE.BoxGeometry(1, 1, 1), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V3(), _p = V3();

  // ---------- the stacks (owner's reference, 2026-12-21: a records room choked with paper): timber shelves on black steel, fourteen rows, double-faced, seven blocks of
  // three bays each, every shelf packed with piles of old files. a pile is one or two boxes wearing a pile rendered in Blender (assets/blender/archive.py),
  // alpha round its edge, each a little askew. more stand on the floor along the shelves and on top of them
  const ROW = k => 4.6 + 4.3 * k, ROWS = []; for (let k = 0; k < 7; k++) for (const s of [-1, 1]) ROWS.push(s * ROW(k)); ROWS.sort((a, b) => a - b);
  const BLOCKS = [0, 1, 2, 3, 4, 5, 6].map(b => [-1112 - b * 14.4, -1112 - b * 14.4 - 12]), UNIT = {len: 4, h: FH * NF, d: .9, lv: 5 * NF}, GL = 5, LV = UNIT.h / UNIT.lv, has = (dx, b) => b > 0 || Math.abs(dx) > 9;   // the four middle rows start behind the desk: it stands in a clearing 26 m wide
  const secOf = (dx, z) => String.fromCharCode(65 + ROWS.findIndex(r => Math.abs(r - dx) < .1)) + (1 + BLOCKS.findIndex(([a, b]) => z <= a && z >= b));   // row letter, left to right; block number, from the desk
  // where the photographs are: one in each part of the archive, at eye height, in a clutch of folders between the piles
  const FOLD = [{row: ROW(2), face: -1, z: -1131.3, lv: 1}, {row: -ROW(4), face: 1, z: -1146.2, lv: 2}, {row: ROW(5), face: -1, z: -1161.7, lv: 1}, {row: -ROW(2), face: -1, z: -1176.4, lv: 1}];
  const RR = rng(5), _c = new THREE.Color(), RAISE = .035, COL = .42;
  // what only the upper floors have, in plain boxes, a mesh for each block, so the ones behind you are culled
  const tall = BLOCKS.map(() => ({shelf: [], steel: []})), high = (m, x0, x1, y0, y1, z0, z1, b) => tall[b][m].push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 0]);
  // folders stand in many other gaps too, with nothing but paper in them, so the four do not give themselves away (owner, 2026-12-21: "the images feel too obvious")
  const CLUTCH = [...FOLD]; for (let tries = 0; CLUTCH.length < 104 && tries < 1500; tries++) { const [z0] = BLOCKS[RR() * BLOCKS.length | 0], c = {row: ROWS[RR() * 14 | 0], face: RR() < .5 ? -1 : 1, z: z0 - 4 * (RR() * 3 | 0) - 2 + (RR() - .5) * 1.9, lv: RR() * 4 | 0};
    if (has(c.row, BLOCKS.findIndex(q => q[0] === z0)) && !CLUTCH.some(o => o.row === c.row && o.face === c.face && Math.abs(o.z - c.z) < 1.3)) CLUTCH.push(c); }
  for (const dx of ROWS) BLOCKS.forEach(([z0, z1], b) => { if (!has(dx, b)) return; const e = UNIT.d / 2, x = X(dx), top = Y0 + UNIT.h;
    for (let u = 0; u < 3; u++) { const a = z0 - UNIT.len * u - (u ? 0 : .3), c = z0 - UNIT.len * (u + 1) + (u < 2 ? 0 : .3); for (let l = 0; l <= UNIT.lv; l++) (l > GL ? high : bx)('shelf', x - e, x + e, Y0 + l * LV, Y0 + l * LV + RAISE, a, c, b); bx('shelf', x - .012, x + .012, Y0, top, a, c); }
    // the blocks' ends: a thick timber column up through every floor to the ceiling, on a plinth, with a steel collar where the walkways hang from it. it stands back 10 cm from where you can walk, or the camera would cut into it
    for (const [z, s] of [[z0 - .1, -1], [z1 + .1, 1]]) { bx('trim', x - .51, x + .51, Y0, H - .4, z, z + s * COL); bx('trim', x - .55, x + .55, Y0, Y0 + .36, z - s * .04, z + s * (COL + .02)); bx('trim', x - .57, x + .57, H - .8, H - .42, z - s * .05, z + s * (COL + .03));
      for (const y of [.12, .42]) bx('trim', x - .53, x + .53, top - y, top - y + .06, z - s * .02, z + s * (COL + .01)); for (let f = 1; f < NF; f++) bx('steel', x - .525, x + .525, Y0 + FH * f - .2, Y0 + FH * f + .02, z - s * .012, z + s * (COL + .012)); }
    for (let u = 1; u < 3; u++) for (const s of [-1, 1]) bx('steel', x + s * e - .022, x + s * e + .022, Y0, top, z0 - UNIT.len * u - .026, z0 - UNIT.len * u + .026);   // the uprights
    for (const s of [-1, 1]) for (const l of [3]) bx('steel', x + s * (e + .024), x + s * (e + .036), Y0 + l * LV - .012, Y0 + l * LV + .022, z0 - .2, z1 + .2); });
  // ---------- the upper floors (owner's picture, 2026-12-23): on each a walkway of steel grating along every shelf, joined at the cross aisles, with bridges over the middle aisle here and there.
  // one table says where there is a floor, and everything is made from it: [floor (1 is the first above you), x0, x1, z0, z1, its block], metres, x from the middle, z0 the nearer end; RAIL: [floor, x0, z0, x1, z1, block].
  // to make them walkable: free() and floorY() ask this table which deck you are on (both are given back by buildVault as floors)
  const DECKS = [], RAIL = [], DW = 1.05, EDGE = UNIT.d / 2 + DW, NB = BLOCKS.length;
  for (let f = 1; f < NF; f++) { const y = Y0 + FH * f, deck = (x0, x1, z0, z1, b) => DECKS.push([f, Math.min(x0, x1), Math.max(x0, x1), z0, z1, b]), rail = (x0, z0, x1, z1, b) => { if (Math.hypot(x1 - x0, z1 - z0) < .1) return; RAIL.push([f, x0, z0, x1, z1, b]); high('steel', X(Math.min(x0, x1)) - .03, X(Math.max(x0, x1)) + .03, y - .2, y + .012, Math.max(z0, z1) + .03, Math.min(z0, z1) - .03, b); };
    const over = b => [[4], [1, 5], [3], [2, 5]][f - 1].includes(b);   // where a bridge crosses the middle aisle, at the block's far end: few, so you see far down it and high up
    BLOCKS.forEach(([z0, z1], b) => { const g1 = b < NB - 1 ? BLOCKS[b + 1][0] : z1;   // the cross aisle: z1 to g1
      for (const dx of ROWS) { if (!has(dx, b)) continue; const first = !b || !has(dx, b - 1), s0 = first ? z0 - .1 - COL : z0;
        for (const face of [-1, 1]) { const x0 = dx + face * UNIT.d / 2, x1 = dx + face * EDGE, k = ROWS.indexOf(dx) + face, mid = Math.sign(dx) !== face && Math.abs(dx) < 5, wall = k < 0 || k > 13, slot = !mid && !wall && has(ROWS[k], b);   // slot: another row across the aisle
          deck(x0, x1, s0, g1, b); rail(x1, s0, x1, slot && g1 < z1 ? z1 : g1, b); if (first && !slot) rail(x0, s0, x1, s0, b);
          for (let u = 0; u <= 3; u++) { const z = z0 - UNIT.len * u, zz = u ? u < 3 ? z : z1 + .3 : s0 - .1; high('steel', X(x0), X(x1), y - .15, y - .02, zz + .035, zz - .035, b);   // a bracket at each upright, and its brace
            const w = DW * .72, h = .62; tall[b].steel.push([X(x0 + face * w / 2), y - .15 - h / 2, zz, Math.hypot(w, h), .045, .045, face * Math.atan2(h, w)]); }
          if (slot && face > 0) { const a = ROWS[k] - EDGE; if (g1 < z1) { deck(x1, a, z1, g1, b); rail(x1, z1, a, z1, b); rail(x1, g1, a, g1, b); }   // over the slot between two walkways, at the cross aisle
            if (first || !has(ROWS[k], b - 1)) { deck(x1, a, s0, s0 - 1.3, b); rail(x1, s0, a, s0, b); rail(x1, s0 - 1.3, a, s0 - 1.3, b); } } }
        if (g1 < z1) deck(dx - UNIT.d / 2, dx + UNIT.d / 2, z1, g1, b); }
      if (over(b)) { const m = (z1 + g1) / 2, n = EDGE - ROW(0); deck(n, -n, m + .75, m - .75, b); for (const s of [-1, 1]) { rail(n, m + s * .75, -n, m + s * .75, b); high('steel', X(n), X(-n), y - .42, y - .3, m + s * .75 + .04, m + s * .75 - .04, b); for (let i = 0; i < 6; i++) high('steel', X(n + .1 - i * n * .392) - .02, X(n + .1 - i * n * .392) + .02, y - .3, y - .2, m + s * .75 + .03, m + s * .75 - .03, b); } } }); }
  // the ladders lean on the shelves away from the photographs; the trolleys wait at the cross aisles
  const LADDERS = [[0, 1, -1, -1131], [2, 1, -1, -1119.5], [1, -1, 1, -1142.3], [3, -1, 1, -1133], [3, 1, -1, -1151], [0, -1, 1, -1158.5], [4, 1, 1, -1121], [0, 1, 1, -1175], [1, 1, -1, -1190], [0, -1, 1, -1203],
    [2, -1, 1, -1121.6], [0, -1, 1, -1136], [0, 1, -1, -1161], [1, 1, 1, -1136.6], [5, -1, -1, -1149], [2, 1, 1, -1192]].map(([k, s, face, z]) => ({row: s * ROW(k), face, z})), CARTS = [{dx: 6, z: -1125.2}, {dx: -9.2, z: -1139.6}, {dx: 13.2, z: -1168.4}, {dx: -2.0, z: -1125.4}];
  const UPLAD = [[1, 0, 1, -1, -1132.5], [1, 1, -1, 1, -1130], [1, 2, -1, 1, -1118.6], [1, 2, 1, -1, -1121], [1, 0, -1, 1, -1146], [1, 0, 1, -1, -1163], [2, 0, -1, 1, -1129.5], [2, 2, 1, -1, -1117], [2, 1, 1, -1, -1133], [2, 0, 1, -1, -1148.5], [2, 2, -1, 1, -1115.4], [3, 0, 1, -1, -1131], [3, 2, -1, 1, -1120.5], [3, 0, -1, 1, -1150], [4, 2, 1, -1, -1119], [4, 0, -1, 1, -1134]].map(([f, k, s, face, z]) => ({f, row: s * ROW(k), face, z}));   // and upstairs
  // each ladder hangs from a brass rail that runs the length of its block
  const RAILS = []; for (const q of LADDERS) { const [z0, z1] = BLOCKS.find(b => q.z < b[0] && q.z > b[1]); if (!RAILS.some(r => r.row === q.row && r.face === q.face && r.z0 === z0)) RAILS.push({...q, z0, z1}); }
  for (const r of RAILS) for (let k = 0; k <= 6; k++) { const z = r.z0 - .1 - k * 1.966, x = X(r.row); bx('steel', x + r.face * UNIT.d / 2, x + r.face * (UNIT.d / 2 + .05), Y0 + 3.4, Y0 + 3.425, z - .012, z + .012); }
  // boxes and bundles set down along the shelves (owner, 2026-12-22): never by a photograph, a ladder or a table. they stay inside the shelves' own solid strip
  const R2 = rng(41), by = (L, row, face, z, m) => L.some(q => q.row === row && q.face === face && Math.abs(q.z - z) < m), CLUMP = [];
  for (const dx of ROWS) BLOCKS.forEach(([z0], b) => { for (const face of [-1, 1]) for (let u = 0; u < 3; u++) { const z = z0 - 4 * u - .8 - 2.4 * R2(); if (R2() < .17 && has(dx, b) && !by(FOLD, dx, face, z, 1.7) && !by(LADDERS, dx, face, z, 1) && !by(TABLES, dx, face, z, 1.1)) CLUMP.push({row: dx, face, z}); } });
  // the pendants' rods stop 2.1 m up. between the stacks each hangs from a bar across the walkways of a floor above, over the middle from the vault
  for (const [dx, y, z] of HANG) { const mid = Math.abs(dx) < 4, wall = Math.abs(dx) > 31, t = mid || wall ? H + (mid ? Math.sqrt(NV * NV - dx * dx) : 0) : Math.min(H, Y0 + FH * Math.ceil((y + 2 - Y0) / FH)); bx('steel', X(dx) - .009, X(dx) + .009, y + 2.05, t, z - .009, z + .009); if (!mid && !wall) bx('steel', X(dx) - .72, X(dx) + .72, t - .06, t, z - .025, z + .025); }
  bx('steel', X(.3) - .016, X(.3) + .016, PENDY + 3.4, H, DESK.z + .9 - .016, DESK.z + .9 + .016);   // and the desk's own
  for (const k in boxes) { const L = boxes[k], im = new THREE.InstancedMesh(bevBox, MAT[k], L.length);
    L.forEach((b, i) => im.setMatrixAt(i, _m.compose(_p.set(b[0], b[1], b[2]), _q, _s.set(b[3], b[4], b[5]))));
    im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); }
  { const box = unitBox.clone(); box.setAttribute('aIn', new THREE.Float32BufferAttribute(new Float32Array(72), 3));   // the same materials, square edges
    for (const t of tall) for (const k in t) { const L = t[k], im = new THREE.InstancedMesh(box, MAT[k], L.length); L.forEach((q, i) => im.setMatrixAt(i, _m.compose(_p.set(q[0], q[1], q[2]), _q.setFromAxisAngle(az, q[6]), _s.set(q[3], q[4], q[5])))); _q.identity(); im.computeBoundingSphere(); G.add(im); }
    // gratings and railings are flat sheets that work out for themselves how much of a pixel their steel covers, so they never twitch and cost next to nothing. a grating's bars stand on edge: you see through it from right below, and not from the side
    const PULSE = `float pulse(float s, float d){ float w = max(fwidth(s), 1e-4), a = s - .5 * w, b = s + .5 * w; return clamp((floor(b) * d + min(fract(b), d) - floor(a) * d - min(fract(a), d)) / w, 0., 1.); }\n`;
    const sheet = (key, vert, cov) => { const m = reveal(new THREE.MeshStandardMaterial({color: '#34322f', roughness: .55, metalness: .4, envMapIntensity: .1, transparent: true, depthWrite: false, side: THREE.DoubleSide}), 1), b0 = m.onBeforeCompile; m.forceSinglePass = true; m.onBeforeCompile = sh => { b0(sh);
        sh.vertexShader = 'varying vec3 vG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert); sh.fragmentShader = PULSE + 'varying vec3 vG;\n' + sh.fragmentShader.replace('float rv = woke', cov + '\nif (diffuseColor.a < .004) discard;\nfloat rv = woke'); }; m.customProgramCacheKey = () => 'vault-' + key; return m; };
    const SC = 'vec3 gs = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));';
    const grateM = sheet('grate', SC + ' vG = vec3((position.x + .5) * gs.x, (position.z + .5) * gs.z, step(gs.x, gs.z));', `{ vec3 gv = normalize(cameraPosition - vVW); vec2 g = vG.z > .5 ? vG.yx : vG.xy, gd = vG.z > .5 ? gv.zx : gv.xz;   // the bearing bars run across the way
          float ay = max(abs(gv.y), .02), a1 = pulse(g.x / .036, min((.006 + .03 * abs(gd.x) / ay) / .036, 1.)), a2 = pulse(g.y / .1, min((.007 + .008 * abs(gd.y) / ay) / .1, 1.)); diffuseColor.a = 1. - (1. - a1) * (1. - a2); diffuseColor.rgb *= gv.y > 0. ? 1. : .55; }`);
    const railM = sheet('rail', SC + ' vG = vec3((position.x + .5) * gs.x, position.y * gs.y, gs.x);', `{ float px = max(fwidth(vG.y), 1e-4), pz = max(fwidth(vG.x), 1e-4), a = 0.;
          #define BAR(c, r) a = max(a, clamp((r - abs(vG.y - c)) / px + .5, 0., 1.) * min(1., 2. * r / px))
          BAR(1.06, .021); BAR(.72, .011); BAR(.40, .011); BAR(.05, .05);   // a hand rail, two thin ones, a toe board
          float n = max(1., floor(vG.z / 1.5 + .5)), st = vG.z / n, d = abs(fract(vG.x / st + .5) - .5) * st; a = max(a, clamp((.017 - d) / pz + .5, 0., 1.) * min(1., .034 / pz) * step(vG.y, 1.06)); diffuseColor.a = a; }`);
    const plate = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), fence = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
    BLOCKS.forEach((_, b) => { const D = DECKS.filter(d => d[5] === b), R = RAIL.filter(d => d[5] === b), g = new THREE.InstancedMesh(plate, grateM, D.length), r = new THREE.InstancedMesh(fence, railM, R.length);
      D.forEach(([f, x0, x1, z0, z1], i) => g.setMatrixAt(i, _m.compose(_p.set(X((x0 + x1) / 2), Y0 + FH * f, (z0 + z1) / 2), _q, _s.set(x1 - x0, 1, z0 - z1))));
      R.forEach(([f, x0, z0, x1, z1], i) => r.setMatrixAt(i, _m.compose(_p.set(X((x0 + x1) / 2), Y0 + FH * f, (z0 + z1) / 2), _q.setFromAxisAngle(ay, Math.atan2(z0 - z1, x1 - x0)), _s.set(Math.hypot(x1 - x0, z1 - z0), 1.09, 1)))); _q.identity();
      for (const o of [g, r]) { o.renderOrder = 1; o.computeBoundingSphere(); G.add(o); } }); }
  const PH = [.62, .78, .55, .70, .81, .48, .66, .74, .58, .80, .69, .52, .76, .64, .72];   // the piles' heights in the sheet (archive.py's HEIGHTS)
  const sheetT = await new THREE.TextureLoader().loadAsync(new URL('../../assets/vault/piles.webp', import.meta.url).href); sheetT.colorSpace = THREE.SRGBColorSpace; sheetT.anisotropy = 8;
  const pileM = reveal(new THREE.MeshStandardMaterial({color: '#ffffff', map: sheetT, roughness: .95, metalness: 0, envMapIntensity: .03, alphaTest: .5}), 1.25);
  { const base = pileM.onBeforeCompile; pileM.onBeforeCompile = sh => { base(sh);
      sh.vertexShader = 'attribute vec4 aC;\nvarying float vDk;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        vMapUv = normal.y > .5 ? vec2(.89, .52) + uv * vec2(.1, .3) : vec2((aC.x + (abs(normal.x) > .5 ? .15 + .7 * uv.x : uv.x)) / 8., (aC.y + mix(aC.z, aC.w, uv.y)) / 2.);
        vDk = normal.y > .5 ? 1. : 1. - .45 * smoothstep(0., .4, -position.z);`);   // darker into the shelf
      sh.fragmentShader = 'varying float vDk;\n' + sh.fragmentShader.replace('float rv = woke', `{ float g = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(vec3(g) * vec3(1.06, .88, .62), diffuseColor.rgb * vec3(.94, .84, .66), .7) * vDk; }
          { float sy = fract((vVW.y - .6) / ${LV.toFixed(2)}); diffuseColor.rgb *= 1. - .5 * smoothstep(.55, 1., sy); }   // under the next shelf
          float rv = woke`); }; pileM.customProgramCacheKey = () => 'vault-pile'; }
  // x along the shelf, y up, the front at z 0, looking +z; no back and no underside
  const pileG = new THREE.BufferGeometry(); { const P = [], N = [], UVs = [], I = [], f = (a, n) => { const k = P.length / 3; for (const v of a) P.push(...v); for (let i = 0; i < 4; i++) N.push(...n); UVs.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    f([[-.5, 0, 0], [.5, 0, 0], [.5, 1, 0], [-.5, 1, 0]], [0, 0, 1]); f([[.41, 0, 0], [.41, 0, -1], [.41, 1, -1], [.41, 1, 0]], [1, 0, 0]); f([[-.41, 0, -1], [-.41, 0, 0], [-.41, 1, 0], [-.41, 1, -1]], [-1, 0, 0]); f([[-.41, .985, -.01], [.41, .985, -.01], [.41, .985, -1], [-.41, .985, -1]], [0, 1, 0]);
    pileG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pileG.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); pileG.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2)); pileG.setIndex(I); }
  // box files, one by one, and cartons of loose paper (assets/blender/files.py): real boxes wearing their fronts; aU is each one's place in the sheet. its sides
  // and top wear the cloth beside the front's edge, a carton's a plain piece of its board
  const fileM = reveal(new THREE.MeshStandardMaterial({color: '#ffffff', map: filesT, roughness: .62, metalness: 0, envMapIntensity: .05, alphaTest: .5}), 1.25);
  { const base = fileM.onBeforeCompile; fileM.onBeforeCompile = sh => { base(sh);
      sh.vertexShader = 'attribute vec4 aU;\nvarying float vDk;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        vMapUv = aU.z > .1 && normal.z < .5 ? vec2(.012 + .07 * uv.x, .848 + .036 * uv.y) : aU.xy + (abs(normal.x) > .5 || normal.z < -.5 ? vec2(.0021 + .0012 * uv.x, uv.y * aU.w) : normal.y > .5 ? vec2(aU.z * (.2 + .6 * uv.x), aU.w * (.984 + .008 * uv.y)) : uv * aU.zw);
        vDk = normal.z > .5 ? 1. : 1. - .5 * smoothstep(0., .4, -position.z);`);
      sh.fragmentShader = 'varying float vDk;\n' + sh.fragmentShader.replace('float rv = woke', `diffuseColor.rgb *= (vMapUv.y > .666 ? vec3(.94, .84, .66) : vec3(1.)) * vDk * (1. - .5 * smoothstep(.62, 1., fract((vVW.y - .6) / ${LV.toFixed(2)})));
          float rv = woke`); }; fileM.customProgramCacheKey = () => 'vault-file'; }
  const fileG = new THREE.BoxGeometry(1, 1, 1); fileG.translate(0, .5, -.5); fileG.setIndex([...fileG.index.array].filter((_, i) => (i / 6 | 0) !== 3));   // no underside
  const BIND = [[1, 1, 1], [1.04, .9, .74], [1.08, .6, .5], [.7, .86, .64], [1.12, .92, .6], [.66, .56, .46], [.96, .72, .5]];   // what the cloth has been dyed or faded to: brown, red, dark green, ochre (owner's picture, 2026-12-23)
  for (let b = 0; b < BLOCKS.length; b++) for (const side of [-1, 1]) {   // a mesh for each half block, so the ones behind you are culled
    const mats = [], cell = [], fm = [], fu = [], fc = [];
    const put1 = (dx, y, z, face, w, h, d, out, yaw, u, roll = 0, tint = null) => { fm.push(new THREE.Matrix4().compose(_p.set(X(dx) + face * out, y, z), pq.setFromAxisAngle(ay, face * Math.PI / 2 + yaw).multiply(_q.setFromAxisAngle(az, roll)), _s.set(w, h, d))); _q.identity(); fu.push(...u); fc.push(tint); };
    // a run of files, a to e along the shelf (owner, 2026-12-22: "so the shelves don't look copy-pasted"): each its own height, width and depth, mostly in one binding, bought together;
    // here and there one is out, and what stood beside it has slumped against its neighbour
    const run = (dx, y, a, e, face, clear) => { const cloth = RR() * 8 | 0, tint = BIND[RR() * BIND.length | 0], small = RR() < .3, tall = small ? .40 + .08 * RR() : .53 + .09 * RR(), thin = small ? .058 : .078;
      const one = (z, w, h, lean, lift) => { if (!clear(z, w)) return; const own = RR() < .62, v = own ? cloth + 8 * (RR() * 4 | 0) : RR() * 32 | 0, q = own ? tint : BIND[RR() * BIND.length | 0], l = .66 + .46 * RR();
        put1(dx, y + lift, z, face, w, h, .31, UNIT.d / 2 - .02 - .075 * RR() * RR(), (RR() - .5) * .04, [(v % 16) / 16, (v / 16 | 0) / 3, 1 / 16, 1 / 3], face * lean + (lean ? 0 : (RR() - .5) * .012), q.map(c => c * l)); };
      const W = () => thin + .05 * RR(), T = () => RR() < .08 ? tall - .09 + .05 * RR() : Math.min(.7, tall + .12 * RR() * RR());
      for (let z = a - .01, w; z - (w = W()) > e;) { if (RR() < .02 && z - .46 > e) { if (clear(z - .22, .44)) RR() < .7 ? pile(dx, y, z - .22, face, .95, .45 + .5 * RR(), UNIT.d / 2 - .03) : carton(dx, y, z - .235, face, UNIT.d / 2 - .03); z -= .48; continue; }   // among them, a stack of loose paper or a box
        if (RR() > .035) { one(z - w / 2, w, T(), 0, 0); z -= w + .003; continue; }
        const lean = RR() < .75 ? .09 + .13 * RR() : 0, n = lean ? 1 + (RR() * 2.4 | 0) : 0; let c = z;                          // c: the foot of the leaning one's near side
        for (let i = 0; i < n; i++) { const h = T(); if (!i) c -= h * Math.sin(lean); if (c - w < e) break; one(c - w / 2 * Math.cos(lean), w, h, lean, w / 2 * Math.sin(lean)); c -= w / Math.cos(lean) + .002; w = W(); }
        z = c - .04 - .3 * RR() * RR(); } };
    const carton = (dx, y, z, face, out) => { const v = RR() * 4 | 0; put1(dx, y, z, face, .46, .66, .34, out, (RR() - .5) * .08, [(.48 * v + .012) / 1.92, 2 / 3, .456 / 1.92, 1 / 3]); };
    const pile = (dx, y, z, face, sc, hs, lean) => { const v = (RR() * 15) | 0, h = PH[v] * hs, parts = y < Y0 + 4.2 && RR() < .75 ? [0, .3 + .4 * RR(), 1] : [0, 1];
      for (let i = 0; i < parts.length - 1; i++) { const a = parts[i], e = parts[i + 1], o = i * (RR() - .5) * .05;
        mats.push(new THREE.Matrix4().compose(_p.set(X(dx) + face * (lean + (i ? (RR() - .5) * .07 : 0)), y + a * h, z + o), pq.setFromAxisAngle(ay, face * Math.PI / 2 + (RR() - .5) * .22), _s.set(.42 * sc, (e - a) * h, .33)));
        cell.push(v % 8, v / 8 | 0, a * PH[v] / .84, e * PH[v] / .84); } };
    for (const dx of ROWS) { if (Math.sign(dx) !== side || !has(dx, b)) continue; const [z0, z1] = BLOCKS[b];
      for (const face of [-1, 1]) { const gaps = CLUTCH.filter(f => Math.abs(f.row - dx) < .1 && f.face === face && f.z < z0 && f.z > z1);
        // files nearly everywhere, and here and there a shelf of cartons or of bare piles
        for (let u = 0; u < 3; u++) { let kind = 0; for (let l = 0; l < GL; l++) { if (l === 0 || kind || RR() < .4) { const q = RR(); kind = q < .86 ? 0 : q < .92 ? 1 : 2; }
          const a = z0 - UNIT.len * u - (u ? .06 : .12 + COL), e = z0 - UNIT.len * (u + 1) + (u < 2 ? .06 : .12 + COL), y = Y0 + l * LV + RAISE, clear = (z, w) => !gaps.some(f => f.lv === l && Math.abs(f.z - z) < .28 + w / 2);
          if (kind === 0) run(dx, y, a, e, face, clear);
          else if (kind === 1) { for (let z = a - .25; z > e + .22; z -= .485) if (RR() > .05 && clear(z, .46)) carton(dx, y, z, face, UNIT.d / 2 - .02 - .04 * RR()); }
          else for (let z = a - .2; z > e + .18; z -= .375 + RR() * .03) if (RR() > .03 && clear(z, .4)) pile(dx, y, z, face, .95 + RR() * .12, .8 + RR() * .14, UNIT.d / 2 - .02 + (RR() - .5) * .1); } }
        for (let z = z0 - .3; z > z1 + .3; z -= .46) if (RR() < .2 && !gaps.some(f => FOLD.includes(f) && Math.abs(f.z - z) < .9) && !by(LADDERS, dx, face, z, .7) && !by(TABLES, dx, face, z, .8) && !by(CLUMP, dx, face, z, .75)) { if (RR() < .3) carton(dx, Y0, z, face, UNIT.d / 2 + .37); else pile(dx, Y0, z, face, 1.05, .4 + RR() * .8, UNIT.d / 2 + .34 + (RR() - .5) * .06); } } }   // on the floor
    if (b === 0 && side === 1) for (const [x, y, z, face, yaw, k] of [[-2.68, 0, .9, 1, -.12, 2], [-2.98, 0, 1.36, 1, -.5, 0], [-2.5, 0, -1.4, 1, .2, 1]])   // cartons brought up to the desk
      put1(x, Y0 + y, DESK.z + z, face, .46, .66, .34, 0, yaw, [(.48 * k + .012) / 1.92, 2 / 3, .456 / 1.92, 1 / 3]);
    if (b === 0 && side === 1) for (const q of CARTS) for (const [y, z, k] of [[.214, .22, 1], [.634, -.24, 1], [.214, -.25, 0], [.634, .24, 0]]) k ? carton(q.dx, Y0 + y, q.z + z, 1, .17) : pile(q.dx, Y0 + y, q.z + z, 1, .95, .55, .17);
    { const g = new THREE.BufferGeometry(); for (const k in fileG.attributes) g.setAttribute(k, fileG.attributes[k]); g.setIndex(fileG.index); g.setAttribute('aU', new THREE.InstancedBufferAttribute(new Float32Array(fu), 4));
      const im = new THREE.InstancedMesh(g, fileM, fm.length); fm.forEach((M, i) => { im.setMatrixAt(i, M); const v = .7 + .42 * RR(); im.setColorAt(i, fc[i] ? _c.setRGB(...fc[i]) : _c.setRGB(v, v * (.93 + .07 * RR()), v * (.8 + .18 * RR()))); }); im.computeBoundingSphere(); G.add(im); }
    const g = new THREE.BufferGeometry(); for (const k in pileG.attributes) g.setAttribute(k, pileG.attributes[k]); g.setIndex(pileG.index); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(cell), 4));
    const im = new THREE.InstancedMesh(g, pileM, mats.length); mats.forEach((M, i) => { im.setMatrixAt(i, M); const v = .72 + .5 * RR(), w = RR(); im.setColorAt(i, _c.setRGB(v, v * (.97 - .1 * w), v * (.93 - .28 * w * w))); }); im.computeBoundingSphere(); G.add(im); }
  // ---------- the shelves upstairs: one flat front to a shelf of a bay, and its material sets out on it the same files, cartons and piles, out of the same pictures, every shelf its own way. four triangles where the ground floor has thousands.
  // seen from below, and never from nearer than four metres, it passes for the real thing. (aK: a seed; what mostly stands there, 0 files, 1 cartons, 2 piles; the binding they share; how tall they are)
  const cardM = reveal(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .8, metalness: 0, envMapIntensity: .04}), 1.25);
  { const b0 = cardM.onBeforeCompile; cardM.onBeforeCompile = sh => { b0(sh); Object.assign(sh.uniforms, {tF: {value: filesT}, tP: {value: sheetT}, uBind: {value: BIND.map(c => new THREE.Vector3(...c))}});
      sh.vertexShader = 'attribute vec4 aK; varying vec4 vK; varying vec2 vQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK; vQ = vec2(position.x * length(instanceMatrix[0].xyz), position.y * length(instanceMatrix[1].xyz));');
      sh.fragmentShader = `uniform sampler2D tF, tP; uniform vec3 uBind[${BIND.length}]; varying vec4 vK; varying vec2 vQ;\n` + sh.fragmentShader.replace('void main() {', `
        const vec3 HOLE = vec3(.011, .0075, .005);
        float jb(float i, float s){ return i + .42 * (lh1(vec2(i * 1.7, s)) - .5); }   // where one thing ends and the next begins
        vec3 shelf(vec2 q, vec4 k, vec2 gx, vec2 gy, float px, out float nx){ nx = 0.; vec3 o = HOLE;
          float sc = floor(q.x / 1.29), s = k.x + sc * 17.3, r = lh1(vec2(s, 3.)); q.x -= sc * 1.29; float kind = r < .66 ? k.y : r < .9 ? 0. : r < .97 ? 2. : 1.;   // a bay in three parts, most of them alike
          bool small = lh1(vec2(s, 4.)) < .3; float w0 = kind < .5 ? (small ? .06 : .082) + .04 * lh1(vec2(s, 1.)) : .41, t = q.x / w0, i = floor(t); if (t < jb(i, s)) i -= 1.; else if (t >= jb(i + 1., s)) i += 1.;
          if (kind < .5) { float lean = 0.; if (lh1(vec2(i, s + 5.)) < .06) { i -= 1.; lean = 1.; } else if (lh1(vec2(i + 1., s + 5.)) < .06) lean = 1.;   // one has been taken out, and its neighbour has slumped into the gap
            lean *= .08 + .2 * lh1(vec2(i, s + 6.)); float a = jb(i, s), wd = jb(i + 1., s) - a, u = (t - a - q.y * lean / w0) / wd, h = (small ? .40 : mix(.48, .60, k.w)) + .13 * lh1(vec2(i, s + 7.)) * lh1(vec2(i, s + 8.));
            if (lh1(vec2(i, s + 5.)) >= .06 && u > 0. && u < 1. && (jb(i + 1., s) + .1) * w0 < 1.29 && a > -.3) {
              bool own = lh1(vec2(i, s + 9.)) < .6; float v = own ? k.z + 8. * floor(4. * lh1(vec2(i, s + 10.))) : floor(31.99 * lh1(vec2(i, s + 11.))); vec2 at = vec2(mod(v, 16.), floor(v / 16.)), sz = vec2(.94 / (16. * wd * w0), .98 / (3. * h));
              vec3 c = mix(textureGrad(tF, vec2((at.x + .03 + .94 * u) / 16., (at.y + .01 + .98 * min(q.y / h, 1.)) / 3.), gx * sz, gy * sz).rgb, textureLod(tF, vec2((at.x + .5) / 16., (at.y + .4) / 3.), 7.).rgb, smoothstep(.4, 1.3, px / w0));
              c *= uBind[int(6.99 * lh1(vec2(own ? 1. : i, s + 12.)))] * (.62 + .5 * lh1(vec2(i, s + 13.))) * (.3 + .7 * smoothstep(0., .16, u) * smoothstep(1., .86, u)); nx = (u - .5) * .5; o = mix(c, HOLE, smoothstep(h - px, h + px, q.y)); } }
          else { float a = jb(i, s), u = (t - a) * w0, v = floor((kind < 1.5 ? 3.99 : 14.99) * lh1(vec2(i, s + 9.))), z = .8 + .13 * lh1(vec2(i, s + 7.)), l = lh1(vec2(i, s + 13.));
            if (a > -.3 && (a + .92) * w0 < 1.29 && lh1(vec2(i, s + 5.)) > .07 && u < (kind < 1.5 ? .456 : .42)) {
              if (kind > 1.5) { vec4 c = textureGrad(tP, vec2((mod(v, 8.) + u / .42) / 8., (floor(v / 8.) + min(q.y / (.84 * z), 1.)) / 2.), gx / vec2(3.36, 1.68 * z), gy / vec2(3.36, 1.68 * z)); o = mix(HOLE, c.rgb * vec3(.98, .85, .63) * (.5 + .5 * l), c.a); }
              else if (q.y < .655) { vec4 c = textureGrad(tF, vec2((.48 * v + .012 + u) / 1.92, (2. + q.y / .66) / 3.), gx / vec2(1.92, 1.98), gy / vec2(1.92, 1.98)); o = mix(HOLE, c.rgb * vec3(.94, .84, .66) * (.62 + .4 * l), c.a); } } }
          return o; }
        void main() {`).replace('float rv = woke', `vec2 qx = dFdx(vQ), qy = dFdy(vQ); float bend; diffuseColor.rgb = shelf(vQ, vK, qx, qy, max(length(qx), length(qy)), bend) * (1. - .62 * smoothstep(.36, .76, vQ.y)) * (.55 + .45 * smoothstep(0., .05, vQ.y));   // dark under the next shelf
          float rv = woke`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + bend * normalize(dFdx(-vViewPosition) * qx.x + dFdy(-vViewPosition) * qy.x));'); }; cardM.customProgramCacheKey = () => 'vault-card'; }
  // (the ends of each block's fronts lie inside its columns)
  { const g0 = new THREE.PlaneGeometry(1, 1).translate(.5, .5, 0), R = rng(83); for (let b = 0; b < NB; b++) for (const side of [-1, 1]) { const M = [], K = [];
      for (const dx of ROWS) if (Math.sign(dx) === side && has(dx, b)) for (const face of [-1, 1]) for (let u = 0; u < 3; u++) { let kind = 0; for (let l = GL; l < UNIT.lv; l++) { if (l % GL === 0 || kind || R() < .35) { const q = R(); kind = q < .86 ? 0 : q < .92 ? 1 : 2; }
        const za = BLOCKS[b][0] - UNIT.len * u - (u ? .03 : .4), zb = BLOCKS[b][0] - UNIT.len * (u + 1) + (u < 2 ? .03 : .4); M.push(new THREE.Matrix4().compose(_p.set(X(dx) + face * (UNIT.d / 2 - .07), Y0 + l * LV + RAISE, face > 0 ? za : zb), pq.setFromAxisAngle(ay, face * Math.PI / 2), _s.set(za - zb, LV - RAISE, 1))); K.push(R() * 97, kind, R() * 8 | 0, R()); } }
      const g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(K), 4)); const im = new THREE.InstancedMesh(g, cardM, M.length); M.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); G.add(im); } }
  // a plate at both ends of every block: the row's letter, the block's number
  { const T = canvasTex(1792, 896, g => { g.fillStyle = '#c9c0a8'; g.fillRect(0, 0, 1792, 896); g.fillStyle = '#23211d'; g.textAlign = 'center'; g.font = '700 74px ui-monospace, Consolas, monospace';
      for (let r = 0; r < 14; r++) for (let b = 0; b < 7; b++) { g.fillText(String.fromCharCode(65 + r) + (b + 1), r * 128 + 64, b * 128 + 90); g.lineWidth = 3; g.strokeStyle = '#6d6654'; g.strokeRect(r * 128 + 5, b * 128 + 5, 118, 118); } });
    const P = [], UVs = [], I = []; ROWS.forEach((dx, r) => BLOCKS.forEach(([z0, z1], b) => { if (has(dx, b)) for (const e of [1, -1]) { const k = P.length / 3, z = e > 0 ? z0 - .094 : z1 + .094, x = X(dx), y = Y0 + 2.2, h = .15;
      P.push(x - e * h, y - h, z, x + e * h, y - h, z, x + e * h, y + h, z, x - e * h, y + h, z); const u = r / 14, v = 1 - (b + 1) / 7; UVs.push(u, v, u + 1 / 14, v, u + 1 / 14, v + 1 / 7, u, v + 1 / 7); I.push(k, k + 1, k + 2, k, k + 2, k + 3); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2)); g.setIndex(I); g.computeVertexNormals();
    G.add(new THREE.Mesh(g, reveal(new THREE.MeshStandardMaterial({map: T, roughness: .8}), 1.6))); }
  // ---------- the office: a library's reading table, after the one in Se7en (owner brief 2026-12-21; models: assets/blender/office.py) ----------
  // two brass banker's lamps with green glass, and over them a big enamel pendant: one warm pool in the dark, before and after the archive wakes
  const TOP = Y0 + .76, LAMPS = [[-1.0, -.22], [1.34, -.3]];
  const PEND = V3(DESK.x + .3, PENDY, DESK.z + .9), lamp = new THREE.SpotLight('#ffd6a2', 0, 0, .92, .95, 2); lamp.position.copy(PEND); lamp.target.position.set(PEND.x, Y0, PEND.z); S.add(lamp, lamp.target);
  const deskL = LAMPS.map(([x, z]) => { const L = new THREE.SpotLight('#ffc67e', 0, 2.2, 1.27, .7, 2); L.position.set(DESK.x + x, TOP + .362, DESK.z + z); L.target.position.set(DESK.x + x, TOP, DESK.z + z); S.add(L, L.target); return L; });
  // nothing here moves, so each of the three draws its shadows once, when the door opens (update), and never again
  for (const L of [lamp, ...deskL]) { L.castShadow = true; L.shadow.autoUpdate = false; L.shadow.mapSize.set(L === lamp ? 2048 : 1024, L === lamp ? 2048 : 1024); L.shadow.camera.near = L === lamp ? 3.5 : .1; L.shadow.camera.far = L === lamp ? 9 : 2.4;
    // a bias is in the map's own depth: with the small lamps' near plane at 3 cm, the old .004 was 1.5 cm under the lamp and 13 cm a metre off, so no sheet of paper cast a shadow. now it is half a millimetre, and 5
    L.shadow.bias = L === lamp ? -.0003 : -.0005; L.shadow.normalBias = L === lamp ? .008 : .004; }
  const furnM = chamfer(reveal(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .6, metalness: .1, envMapIntensity: .2}), .9, 1), .006);
  const furn = [];   // [x, y0, y1, z, w, d, colour]
  const fb = (x, y0, y1, z, w, d, col) => furn.push([x, y0, y1, z, w, d, col]);
  fb(-3.4, .05, 1.32, -1.3, .48, .6, '#1f211f'); fb(-3.4, 0, .06, -1.3, .44, .54, '#0e0f0e');                              // a filing cabinet, black
  for (let d = 0; d < 4; d++) { const y = .085 + d * .305; fb(-3.4, y, y + .29, -.99, .435, .024, '#2c2f2c'); fb(-3.4, y + .115, y + .133, -.956, .15, .014, '#8f8568'); for (const s of [-1, 1]) fb(-3.4 + s * .066, y + .115, y + .133, -.967, .014, .03, '#8f8568'); fb(-3.4, y + .185, y + .24, -.976, .105, .008, '#8f8568'); fb(-3.4, y + .192, y + .233, -.9735, .09, .008, '#c9bb93'); }   // each drawer: its front, the pull on two posts, a card in its frame
  const furnIM = new THREE.InstancedMesh(bevBox, furnM, furn.length);
  furn.forEach(([x, y0, y1, z, w, d, col], i) => { furnIM.setMatrixAt(i, _m.compose(_p.set(DESK.x + x, Y0 + (y0 + y1) / 2, DESK.z + z), _q, _s.set(w, y1 - y0, d))); furnIM.setColorAt(i, _c.set(col)); });
  furnIM.castShadow = furnIM.receiveShadow = true; furnIM.computeBoundingSphere(); G.add(furnIM);
  // the furniture's timber (owner, 2026-12-21: "rework the table overall, the feelings of it"): the same walnut as the room, cut for each face, under old varnish. across: the grain lies
  // across the piece (drawers, rails, the top's long boards) instead of up it
  const N2 = `varying vec3 vLP, vLN;
        float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float wn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1., 0.)), f.x), mix(wh(i + vec2(0., 1.)), wh(i + 1.), f.x), f.y); }\n`;
  const DK = {value: null};   // the desk's top, seen from above: what thirty years of work left on it (deskMap)
  const local = (m, key, head, colour, rough, more = '') => { const base = m.onBeforeCompile; m.onBeforeCompile = sh => { base(sh); Object.assign(sh.uniforms, {tW: {value: woodT}, tWn: {value: woodN}, tDesk: DK});
      sh.vertexShader = 'varying vec3 vLP, vLN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position; vLN = normal;');
      sh.fragmentShader = 'uniform sampler2D tW, tWn, tDesk;\n' + N2 + head + sh.fragmentShader.replace('float rv = woke', colour + '\nfloat rv = woke').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + more); };
    m.customProgramCacheKey = () => 'vault-local-' + key; return m; };
  const wood = (across, o = 9) => local(reveal(new THREE.MeshStandardMaterial({color: '#a9967a', roughness: .54, metalness: 0, envMapIntensity: .2}), .5, 1), 'wood' + across + (o === 9 ? '' : 's'), '', `
          vec3 wa = abs(vLN); bool lid = wa.y > .6; vec2 wp = lid ? vLP.zx : wa.z > .6 ? vLP.${across ? 'yx' : 'xy'} : vLP.${across ? 'yz' : 'zy'};   // x across the grain, y along it
          vec2 wuv = wp * vec2(1.7, .42) + (lid ? vec2(.31, .7) : wa.z > .6 ? vec2(.05, .2) : vec2(.62, .4)) + .37 * floor(vLP.x * .62 + ${o.toFixed(1)}); vec4 wt = texture2D(tWn, wuv);
          diffuseColor.rgb *= mix(textureLod(tW, wuv, 7.).rgb, texture2D(tW, wuv).rgb, .8) * vec3(.94, 1., .98);`,
    'roughnessFactor = clamp(roughnessFactor + (.5 - wt.b) * .4 + .10 * wn2(vLP.xz * 3. + vLP.y), .3, 1.);',
    '{ vec2 t = (wt.xy - .5) * .5; vec3 eu = lid ? vec3(0., 0., t.x) : vec3(0., t.x, 0.); normal = normalize(normal + (viewMatrix * vec4(eu, 0.)).xyz); }');
  // the desk (owner, 2026-12-23: worn, scratched dark timber). its top is five boards between two cross ones (office.py). satin where hands and papers rest (.42), dust along the edges and in the
  // corners (.8); the drawers lie back in their frame, dull and dark (.8), and every arris is rubbed pale. from the map: r what shades or stains it, g how much it is handled, b its scratches (pale over .5, dark under)
  const deskWood = across => local(reveal(new THREE.MeshStandardMaterial({color: '#8f7859', roughness: .8, metalness: 0, envMapIntensity: .16}), .5, 1), 'desk' + across, '', `
          vec3 wa = abs(vLN); bool lid = wa.y > .6, top = lid && vLP.y > .7; float cr = step(1.4895, abs(vLP.x)), bd = top ? cr > .5 ? 7.4 + sign(vLP.x) : floor(vLP.z / .23 + 2.5) : 3. + floor(vLP.x * .9) + floor(vLP.y * 5.);
          vec2 wp = lid ? (top && cr > .5 ? vLP.xz : vLP.zx) : wa.z > .6 ? vLP.${across ? 'yx' : 'xy'} : vLP.${across ? 'yz' : 'zy'};   // x across the grain, y along it
          vec2 wuv = wp * vec2(1.7, .42) + bd * vec2(.31, .173), du = vec2(vLP.x / 3.2 + .5, .5 - vLP.z / 1.15); vec4 wt = texture2D(tWn, wuv); vec3 dm = texture2D(tDesk, du).rgb;
          vec2 sg = vec2(texture2D(tDesk, du + vec2(1. / 2048., 0.)).b, texture2D(tDesk, du - vec2(0., 1. / 736.)).b) - dm.b; if (!top) { dm = vec3(1., 0., .5); sg = vec2(0.); }
          float n1 = wn2(vLP.xz * 9. + vLP.y * 7.), n2 = wn2(vLP.xz * 41. + vLP.y * 37.), er = min(1.6 - abs(vLP.x), .575 - abs(vLP.z)), bz = fract(vLP.z / .23 + 2.5);
          float sm = cr > .5 ? abs(abs(vLP.x) - 1.4895) : min(min(bz, 1. - bz) * .23 + step(.5, abs(vLP.z)), 1.4895 - abs(vLP.x)), seam = top ? smoothstep(.0055, .0006, sm) : 0.;
          float dust = top ? (1. - dm.g) * smoothstep(.34, .03, er + .16 * n1) : 1., rec = wa.z > .6 ? smoothstep(.5085, .5, abs(vLP.z)) * step(vLP.y, .7) : 0.;
          float rub = top ? smoothstep(.012 + .045 * n1, 0., er) * (.3 + .7 * n2) : smoothstep(.716, .735, vLP.y) * (.25 + .55 * n2), pale = max(dm.b - .52, 0.) * 2.1, cut_ = max(.48 - dm.b, 0.) * 2.1;
          diffuseColor.rgb *= mix(textureLod(tW, wuv, 6.).rgb, texture2D(tW, wuv).rgb, .92) * vec3(.96, 1.2, 1.3) * (.72 + .5 * wh(vec2(bd, 4.))) * (.74 + .5 * wn2(vLP.xz * vec2(2.3, 5.) + bd * 3.)) * (1. + 1.1 * (wt.b - .5));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.165, .092, .046), clamp(rub * .62 + pale * .6, 0., 1.)); diffuseColor.rgb *= (1. - .82 * seam) * (1. - .75 * min(cut_, 1.));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.098, .078, .056), dust * (top ? .34 : .12) * (.5 + .5 * n1)) * dm.r * (1. - .5 * rec);
          if (!lid) diffuseColor.rgb *= .5 + .5 * smoothstep(.715, .60, vLP.y) + .5 * step(.716, vLP.y);   // under the top's edge`,
    'roughnessFactor = clamp((top ? mix(mix(.62, .43, dm.g), .82, dust) : .8 + .07 * rec) + (.5 - wt.b) * .26 + .22 * pale + .2 * seam - (top ? .06 : .3) * rub, .4, .95);',
    '{ float gt = (wt.x - .5) * .95; vec3 eu = lid ? (top && cr > .5 ? vec3(gt, 0., 0.) : vec3(0., 0., gt)) : vec3(0., gt, 0.); eu += vec3(sg.x, 0., sg.y) * .9; normal = normalize(normal + (viewMatrix * vec4(eu, 0.)).xyz); }');
  const woodM = wood(0), woodH = wood(1);
  // a page of the open book: set type, in two blocks, which turns grey before it can shimmer
  const printM = local(reveal(new THREE.MeshStandardMaterial({color: '#c9b88f', roughness: .92}), .9, 1), 'print', '', `
          if (vLN.y > .25) { vec2 q = vLP.xz; float ax = abs(q.x), row = q.y / .0082, px = fwidth(row), k = step(.024, ax) * step(ax, .198) * step(abs(q.y), .112), w = q.x / .0021, word = step(.24, wn2(vec2(w * .42 + 37. * floor(row), floor(row)))), last = step(ax, .198 - .13 * step(.82, wh(vec2(floor(row), sign(q.x)))));
            float line = mix(smoothstep(.34, .42, fract(row)) * smoothstep(.86, .78, fract(row)) * mix(word, .72, clamp(fwidth(w) * .5, 0., 1.)), .33, clamp(px * 1.3, 0., 1.)); diffuseColor.rgb *= (1. - .72 * line * k * last) * (.72 + .28 * smoothstep(0., .05, ax)); }`, '');
  // cased glass: lit from inside, so it is deepest along its crown and brightest low down, where the tube is
  const glass = lv => { const m = new THREE.MeshStandardMaterial({color: '#04331a', roughness: .14, emissive: '#ffffff', emissiveIntensity: lv ? 1 : 0, side: THREE.DoubleSide, envMapIntensity: lv ? .15 : .8});
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = (lv ? LAMPS_GLSL : '') + '\nvarying vec3 vLP; varying float vLv;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvLP = position; vLv = ${lv || '1.'};`);
    sh.fragmentShader = 'varying vec3 vLP; varying float vLv;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `float gk = smoothstep(.388, .300, vLP.y), gx = smoothstep(.15, .04, abs(vLP.x)), rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.);
      vec2 tb = vec2(vLP.x / .092, (vLP.y - .326) / .03); float hot = exp(-dot(tb, tb)), swirl = .86 + .14 * sin(vLP.x * 61. + 5. * sin(vLP.y * 47. + vLP.z * 31.)) * sin(vLP.z * 83. + vLP.x * 23.);   // the tube shows through; the melt is not quite even
      totalEmissiveRadiance *= vLv * swirl * (mix(vec3(.0006, .0105, .0036), vec3(.010, .118, .036), gk * gk * (.35 + .65 * gx)) + vec3(.090, .250, .062) * hot) * (1. - .72 * rim);`); }; m.customProgramCacheKey = () => 'vault-glass' + (lv ? 1 : 0); return m; };
  const glassN = glass(''), bulbN = new THREE.MeshBasicMaterial({color: 0, side: THREE.DoubleSide}), barM = new THREE.MeshBasicMaterial({color: 0});   // barM: the bar over the board
  const brass = reveal(new THREE.MeshStandardMaterial({color: '#a87c38', metalness: 1, roughness: .4, envMapIntensity: 2}), .5, 1);
  const ldr = new GLTFLoader(), mdl = n => { const u = new URL('../../assets/models/' + n + '.glb', import.meta.url).href; return room.retry(() => ldr.loadAsync(u)); };
  const [tableG, lampG, chairG, booksG, openG, caseG, typeG, phoneG, clutterG, dossG, pendG, laddG, cartG, sideG, standG, bundleG, boxG, ledgerG] = (await Promise.all([...['table', 'lamp', 'chair', 'books', 'openbook', 'case', 'typewriter', 'phone', 'clutter', 'dossiers'].map(n => 'office_' + n), 'arch_lamp', 'arch_ladder', 'arch_cart', 'arch_table', 'arch_stand', 'arch_bundle', 'arch_box', 'arch_ledger'].map(mdl))).map(g => g.scene);
  const _e = new THREE.Euler(), at = (x, y, z, ry = 0) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(_e.set(0, ry, 0)), V3(1, 1, 1)), D = (x, z, ry = 0, y = Y0) => at(DESK.x + x, y, DESK.z + z, ry);
  const put = (g, list, mats, cast, floor = 1) => { g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; let mt = mats[o.material.name] || o.material; if (mt === o.material) { mt.envMapIntensity = .2; if (!mt.userData.lamps) { mt.userData.lamps = true; reveal(mt, .9, floor); } }
    const im = new THREE.InstancedMesh(o.geometry, mt, list.length); list.forEach((M, i) => im.setMatrixAt(i, _m.multiplyMatrices(M, o.matrixWorld))); im.castShadow = im.receiveShadow = !!cast; im.computeBoundingSphere(); G.add(im); }); };
  const W = {Wood: woodM, WoodH: woodH, Brass: brass, Page: reveal(new THREE.MeshStandardMaterial({color: '#c6b48c', roughness: .92, envMapIntensity: .05}), .9, 1)};
  put(tableG, [D(0, 0)], {Wood: deskWood(0), WoodH: deskWood(1), Brass: brass}, 1);
  put(lampG, LAMPS.map(([x, z]) => D(x, z, 0, TOP)), {...W, Glass: glassN, GlassIn: bulbN, Bulb: bulbN});
  put(chairG, [D(.05, -1.0, .12), D(1.15, 1.02, Math.PI - .55)], W, 1);
  put(booksG, [D(.5, -.37, .3, TOP)], W, 1);
  put(openG, [D(-.62, .2, .16, TOP)], {...W, Page: printM}, 1); put(caseG, [D(-.42, -.34, .22, TOP)], {Brass: brass}, 1);
  // what the work leaves behind (owner, 2026-12-21: "it should feel like it has been through things")
  put(typeG, [D(.88, .1, -.14, TOP)], W, 1); put(phoneG, [D(1.33, .2, -.5, TOP)], W, 1); put(clutterG, [D(.16, -.08, 0, TOP)], W, 1);
  put(dossG, [D(-1.4, .2, Math.PI / 2 + .08, TOP), D(-2.0, .55, .7), D(2.0, -.35, -.4), D(-1.9, -.7, 2.1)], W, 1);
  // the archive's own fittings (assets/blender/archive_props.py): the pendants, ladders, trolleys. a pendant's bulb and the inside of its shade glow with its light
  const uT = {value: 0};   // the clock, for what drifts
  { const AIR = '(1. - haze(instanceMatrix[3].xyz))', ONE = 'bulbLv(instanceMatrix[3].xyz)', TABLV = `tabLvl(gl_InstanceID) * ${AIR}`;   // the far ones go under in the haze
    const glow = (r, g, b, lv = `sqrt(${ONE}) * ${AIR}`) => { const m = new THREE.MeshBasicMaterial({color: new THREE.Color(r, g, b), side: THREE.DoubleSide}); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = LAMPS_GLSL + '\nvarying float vLv;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvLv = ${lv} * mix(1.5, .5, smoothstep(.03, .27, length(position.xz)));`);   // the shade is brightest round the bulb
      sh.fragmentShader = 'varying float vLv;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vLv;'); }; m.customProgramCacheKey = () => 'vault-bulb' + (lv === TABLV ? 1 : lv === 'uPend' ? 2 : 0); return m; };
    const L = HANG.map(([dx, y, z]) => at(X(dx), y, z));
    const brassA = reveal(new THREE.MeshStandardMaterial({color: '#a07c3c', metalness: .7, roughness: .4, envMapIntensity: .3}), .8), enamel = reveal(new THREE.MeshStandardMaterial({color: '#1d2421', roughness: .35, envMapIntensity: .2}), .8);
    put(pendG, L, {Enamel: enamel, ShadeIn: glow(.85, .46, .175), Brass: brassA, Bulb: glow(4.4, 2.5, 1.05)});
    // the dust in a lamp's light: a soft body of light, summed along the line of sight through a box that ends short of the shelves, so nothing cuts into it and it has no edge anywhere
    // (owner, 2026-12-22; before, a cone's shell, wider than the aisle). B: half width, height, half depth; r0, r1: its radius at the shade and at the floor
    const cones = (list, B, r0, r1, gain, lv) => { const g = new THREE.BoxGeometry(B[0] * 2, B[1], B[2] * 2); g.translate(0, -B[1] / 2, 0);
      const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: {...U, uB: {value: V3(...B)}, uR: {value: V3(r0, r1, gain)}},
        vertexShader: `${LAMPS_GLSL} uniform vec3 uB; varying vec3 vP, vO; varying float vLv, vH; void main(){ vO = instanceMatrix[3].xyz; vH = min(uB.y, vO.y - .6); vP = (instanceMatrix * vec4(position * vec3(1., vH / uB.y, 1.), 1.)).xyz; vLv = ${lv}; gl_Position = vLv < .003 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
        fragmentShader: `uniform vec3 uB, uR; varying vec3 vP, vO; varying float vLv, vH;
          void main(){ vec3 lo = vO - vec3(uB.x, vH, uB.z), hi = vO + vec3(uB.x, 0., uB.z), C = cameraPosition; if (gl_FrontFacing == (all(greaterThan(C, lo)) && all(lessThan(C, hi)))) discard;   // its near side from outside, its far side from within
            vec3 D = normalize(vP - C), a = (lo - C) / D, b = (hi - C) / D, n = min(a, b), f = max(a, b); float t0 = max(max(n.x, max(n.y, n.z)), 0.), t1 = min(f.x, min(f.y, f.z)), st = max(t1 - t0, 0.) / 12., s = 0.;
            for (int i = 0; i < 12; i++) { float t = t0 + st * (float(i) + .5); vec3 p = C + D * t - vO; float h = clamp(-p.y / uB.y, 0., 1.), r = mix(uR.x, uR.y, h);
              s += exp(-2.4 * dot(p.xz, p.xz) / (r * r)) * pow(1. - h, 1.4) / (.3 + 3.2 * h) * smoothstep(0., .05, h) * smoothstep(uB.x, uB.x * .5, abs(p.x)) * smoothstep(uB.z, uB.z * .5, abs(p.z)) * smoothstep(.3, 3., t); }
            gl_FragColor = vec4(vec3(1., .70, .38) * s * st * vLv * uR.z, 1.); }`});
      const o = new THREE.InstancedMesh(g, m, list.length); list.forEach((M, i) => o.setMatrixAt(i, M)); o.computeBoundingSphere(); o.renderOrder = 3; G.add(o); };
    cones(L, [1.62, 7.2, 2.6], .3, 1.9, .05, `${ONE} * ${AIR}`);
    // the desk's own pendant, larger and lower, lit from the start
    const own = [new THREE.Matrix4().compose(PEND, new THREE.Quaternion(), V3(1.7, 1.7, 1.7))], DB = [3.1, PEND.y - Y0, 3.1]; put(pendG, own, {Enamel: enamel, ShadeIn: glow(1.5, .9, .4, 'uPend'), Brass: brassA, Bulb: glow(5.2, 3.5, 1.9, 'uPend')}); cones([at(PEND.x, PEND.y, PEND.z)], DB, .46, 3.0, .034, 'uPend');
    // and the dust itself (owner, 2026-12-23: only inside the lamps' cones). every mote belongs to one lamp and turns over slowly within its light: the desk's three, the side tables', the archive's
    { const O = [], C = [], motes = (x, y, z, h, r0, r1, kind, n) => { for (let i = 0; i < n; i++) { O.push(x, y, z); C.push(h, r0, r1, kind); } };   // kind: -1 the desk's switch, -2 and under a side table's lamp, 0 the archive's
      motes(PEND.x, PEND.y, PEND.z, DB[1], .4, 1.4, -1, 170); for (const [x, z] of LAMPS) motes(DESK.x + x, TOP + .325, DESK.z + z, .325, .09, .42, -1, 22);
      U.uTab.value.forEach((v, i) => motes(v.x, v.y, v.z, TAB.l, .09, .42, -2 - i, 12)); for (const [dx, y, z] of HANG) motes(X(dx), y - .1, z, Math.min(7.2, y - Y0), .28, 1.35, 0, 24);
      const n = O.length / 3, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(O, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('sd', new THREE.BufferAttribute(new Float32Array(n * 4).map(() => R2()), 4));
      const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {...U, uT, uPx: {value: 700}},
        vertexShader: `${LAMPS_GLSL} attribute vec4 aC, sd; uniform float uT, uPx; varying float vA;
          void main(){ float lv = aC.w > -.5 ? bulbLv(position) : aC.w > -1.5 ? uPend : tabLvl(int(-aC.w - 1.5)), small = smoothstep(1., .4, aC.x);
            float t = uT * (.5 + .7 * sd.w), h = fract(sd.y + uT * (.3 + .5 * sd.z) * .009 / aC.x), a = sd.x * 6.283 + t * .03, r = mix(aC.y, aC.z, h);                        // it falls half a centimetre a second, and wanders
            vec3 w = vec3(sin(t * .23 + sd.y * 40.) + .5 * sin(t * .51 + sd.x * 20.), 0., cos(t * .21 + sd.x * 33.) + .5 * sin(t * .43 + sd.z * 25.)), p = vec3(cos(a), 0., sin(a)) * r * .8 * sqrt(sd.z) + w * r * .13; p.y = -h * aC.x;
            vec4 mv = viewMatrix * vec4(position + p, 1.); float px = (.003 + .0045 * sd.w * sd.w) * mix(1., .45, small) * uPx / -mv.z, S = max(px, 2.2), q = dot(p.xz, p.xz) / (r * r);
            vA = lv * smoothstep(1., .35, q) * smoothstep(0., .1, h) * smoothstep(1., .75, h) / (.35 + 1.6 * h) * (.6 + .4 * sin(t * 1.1 + sd.x * 50.)) * min(1., px * px / (S * S) * 2.2) * smoothstep(.7, 1.9, -mv.z + .8 * small) * smoothstep(20., 8., -mv.z);
            gl_Position = vA < .002 ? vec4(2., 2., 2., 1.) : projectionMatrix * mv; gl_PointSize = min(S, 9.); }`,
        fragmentShader: 'varying float vA; void main(){ vec2 q = gl_PointCoord - .5; gl_FragColor = vec4(vec3(1., .72, .40) * .34 * vA * smoothstep(.25, .0, dot(q, q)), 1.); }'});
      const o = new THREE.Points(g, m), v2 = new THREE.Vector2(); o.frustumCulled = false; o.renderOrder = 4; o.onBeforeRender = (r, _, cam) => { m.uniforms.uPx.value = cam.projectionMatrix.elements[5] * r.getDrawingBufferSize(v2).y / 2; }; G.add(o); }
    const F = {Wood: woodM, WoodH: woodH, Steel: steelM, Brass: brassA}; put(laddG, [...LADDERS, ...UPLAD].map(q => at(X(q.row + q.face * (UNIT.d / 2 + .7)), Y0 + FH * (q.f || 0), q.z, q.face * Math.PI / 2)), F); put(cartG, CARTS.map(q => at(X(q.dx), Y0, q.z, Math.PI / 2)), F);
    { const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.013, .013, 1, 12).rotateX(Math.PI / 2), brassA, RAILS.length); RAILS.forEach((r, i) => im.setMatrixAt(i, _m.compose(_p.set(X(r.row + r.face * (UNIT.d / 2 + .05)), Y0 + 3.425, (r.z0 + r.z1) / 2), _q.identity(), _s.set(1, 1, r.z0 - r.z1)))); im.computeBoundingSphere(); G.add(im); }
    // ---------- the clutter (owner, 2026-12-22; models: assets/blender/archive_dressing.py) ----------
    // the side tables, each with its banker's lamp and either a ledger left open or a bundle; bundles on their lower shelves
    const on = (q, x, z, y, r = 0) => { const [a, c] = tabAt(q, x, z); return at(X(a), Y0 + y, c, q.ry + r); };
    // a ledger's page: feint blue lines, red money columns, somebody's careful hand
    const ledgerM = local(reveal(new THREE.MeshStandardMaterial({color: '#cdbd97', roughness: .9}), .9, .04), 'ledger', '', `
          if (vLN.y > .2) { vec2 q = vLP.xz; float ax = abs(q.x), row = (q.y + .165) / .0125, r0 = floor(row), px = fwidth(row), s = sign(q.x), cp = fwidth(q.x) + .0006, in1 = step(.012, ax) * step(ax, .28) * step(0., row) * step(q.y, .175), ln = smoothstep(.09 + px, .0, abs(fract(row) - .06)), col = 0.;
            for (int i = 0; i < 4; i++) { float c = i == 0 ? .052 : i == 1 ? .205 : i == 2 ? .211 : .25; col = max(col, smoothstep(cp, 0., abs(ax - c))); }
            float ink = 0., w = q.x / .0024 + 41. * r0, line = smoothstep(.3, .42, fract(row)) * smoothstep(.92, .8, fract(row)); if (r0 < (s < 0. ? 26. : 17.)) { ink = line * step(.3, wn2(vec2(w * .5, r0))) * step(.35, wn2(vec2(w * .9, row * 3.))) * (step(.06, ax) * step(ax, .1 + .09 * wh(vec2(r0, s))) + step(.216, ax) * step(ax, .243) + step(.018, ax) * step(ax, .045) * step(.4, wh(vec2(r0, s + 3.)))); }
            float far = clamp(px * 1.2, 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .22, .30), in1 * mix(ln, .12, far) * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .06, .04), step(abs(q.y), .18) * col * .6 * (1. - far * .5)); diffuseColor.rgb *= (1. - .8 * mix(ink, .22 * in1 * step(r0, 20.), far)) * (.6 + .4 * smoothstep(0., .06, ax)) * (.9 + .2 * wn2(q * 40.)); }`, '');
    const C = {...F, Ledger: ledgerM}, bh = new THREE.Box3().setFromObject(bundleG).max.y - .006, boxH = .272;
    put(sideG, TABLES.map(q => at(X(q.dx), Y0, q.z, q.ry)), {...C, WoodH: wood(1, 9.4)}, 0, .04);
    put(lampG, TABLES.map(q => on(q, TAB.x, 0, TAB.h)), {...F, Glass: glass(TABLV), GlassIn: glow(1.9, 1.35, .72, TABLV), Bulb: glow(3.2, 2.3, 1.2, TABLV)});
    const ledgers = TABLES.filter((_, i) => i % 3 !== 1).map((q, i) => on(q, .14, .02, TAB.h, .1 - .07 * i)).map(M => M.scale(V3(.66, .66, .66)));
    const boxes_ = [], bundles = TABLES.flatMap((q, i) => [on(q, -.1 + .05 * i, 0, .178, 1.5 + .1 * i), ...(i % 3 === 1 ? [on(q, .17, 0, TAB.h, .2)] : [])]), slips = [];
    // beside the desk: boxes by the cabinet, a bundle on it; by the carts, more
    boxes_.push(D(-4.02, -1.36, .08), D(-4.0, -1.34, -.1, Y0 + boxH), D(-4.06, -.88, .5)); bundles.push(D(-3.4, -1.3, .35, Y0 + 1.32), D(-4.0, -1.35, .4, Y0 + 2 * boxH), D(-2.34, 1.3, .7));
    ledgers.push(D(2.02, .28, -.5, Y0 + .001).scale(V3(.8, .8, .8)));
    for (const c of CLUMP) { const spot = (o, y, r) => at(X(c.row + c.face * (UNIT.d / 2 + .215)), Y0 + y, c.z + o, c.face * Math.PI / 2 + r), kind = R2();
      if (kind < .6) for (const o of R2() < .5 ? [0] : [-.18, .18]) { const n = 1 + (R2() * 2.6 | 0); for (let i = 0; i < n; i++) boxes_.push(spot(o, i * boxH, (R2() - .5) * .14)); if (R2() < .45) bundles.push(spot(o, n * boxH, (R2() - .5) * .8)); }
      else for (const o of R2() < .5 ? [0] : [-.17, .17]) for (let i = 0, n = 1 + (R2() * 3.2 | 0); i < n; i++) bundles.push(spot(o, i * bh, (R2() - .5) * .35 + (R2() < .3 ? Math.PI / 2 : 0)));
      if (kind > .9) ledgers.push(spot(.5, .001, (R2() - .5) * .9).scale(V3(.8, .8, .8))); }
    put(ledgerG, ledgers, C, 0, .04); put(bundleG, bundles, C, 0, .04); put(boxG, boxes_, C, 0, .04);
    // by the way in: a coat stand with somebody's hat, an umbrella stand
    put(standG, [D(-4.75, .55, .5)], {...F, Brass: brass}, 1);
    // memo slips: round the desk, under the tables, a few along the way. clean and square, so nobody takes them for the burnt scraps; none lie in those aisles
    for (let i = 0; i < 26; i++) { const a = R2() * 6.283, r = 1.7 + 2.6 * R2(); slips.push([DESK.x - X(0) + Math.cos(a) * r * 1.25, DESK.z + Math.sin(a) * r]); }
    for (const q of TABLES) for (let i = 0; i < 5; i++) slips.push(tabAt(q, (R2() - .5) * 1.5, .1 + .9 * R2()));
    for (let i = 0; i < 34; i++) { const a = [0, 0, -6.75, 6.75, 15.35, -23.95][R2() * 6 | 0]; slips.push([a + (R2() - .5) * (a ? 2 : 6), -1127 - 82 * R2()]); }
    const memo = canvasTex(1024, 256, g => { const r = rng(63); for (let k = 0; k < 4; k++) { const x = k * 256; g.fillStyle = ['#d9d0b4', '#d8c06a', '#cfc7b2', '#c9b98d'][k]; g.fillRect(x, 0, 256, 256); g.fillStyle = 'rgba(80,58,30,.16)'; g.fillRect(x, 0, 256, k === 1 ? 30 : 4);
        g.fillStyle = 'rgba(42,36,30,.85)'; if (k !== 1) { g.font = '700 30px ui-monospace, Consolas, monospace'; g.fillText('MEMO', x + 22, 44); g.fillRect(x + 22, 54, 212, 2); }
        g.strokeStyle = k === 1 ? 'rgba(30,34,70,.8)' : 'rgba(40,38,52,.75)'; g.lineWidth = 2.2; for (let y = 82; y < 226; y += 27) { let px = x + 22; const end = x + 100 + r() * 130; g.beginPath(); g.moveTo(px, y); while (px < end) { px += 3 + r() * 5; r() < .16 ? g.moveTo(px += 7, y) : g.lineTo(px, y + (r() - .5) * 13); } g.stroke(); } agePaper(g, x, 0, 256, 256, r); } });
    const sg = new THREE.PlaneGeometry(.1, .13, 4, 4).rotateX(-Math.PI / 2), sa = sg.attributes.position; for (let i = 0; i < sa.count; i++) sa.setY(i, .0015 + .014 * Math.max(0, (sa.getX(i) / .05 + sa.getZ(i) / .065) / 2) ** 3 + .006 * Math.max(0, -(sa.getX(i) / .05 + sa.getZ(i) / .065) / 2) ** 3); sg.computeVertexNormals();   // a corner lifts
    const slipM = reveal(new THREE.MeshStandardMaterial({map: memo, roughness: .9, side: THREE.DoubleSide}), .9, .3), b0 = slipM.onBeforeCompile; slipM.onBeforeCompile = sh => { b0(sh); sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x = (vMapUv.x + float(gl_InstanceID % 4)) * .25;'); }; slipM.customProgramCacheKey = () => 'vault-slip';
    const im = new THREE.InstancedMesh(sg, slipM, slips.length); slips.forEach(([x, z], i) => { const k = i % 4 === 1 ? .8 : 1; im.setMatrixAt(i, _m.compose(_p.set(X(x), Y0 + .002 + (i % 9) * .0004, z), pq.setFromAxisAngle(ay, R2() * 6.283), _s.set(k, 1, k * (i % 4 === 1 ? .8 : 1)))); }); im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); }
  // the coffee is not as cold as the file says: a thread of steam. (pow of a negative is not a number: along the plane's top edge it flashed a white bar)
  const steamM = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uT: {value: 0}, uI: {value: 0}},
    vertexShader: 'varying vec2 vU;varying float vK;void main(){vU=uv;vec4 c=modelViewMatrix*vec4(0.,position.y,0.,1.);vK=smoothstep(.55,.97,length((viewMatrix*vec4(0.,1.,0.,0.)).xy-normalize(c.xyz).xy*dot((viewMatrix*vec4(0.,1.,0.,0.)).xyz,normalize(c.xyz))));c.x+=position.x;gl_Position=projectionMatrix*c;}',
    fragmentShader: `uniform float uT,uI;varying vec2 vU;varying float vK;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      void main(){float y=vU.y,x=(vU.x-.5)+(n(vec2(y*2.6-uT*.35,1.))-.5)*1.15*y+(n(vec2(y*7.-uT*.6,5.))-.5)*.3*y;
        float q=x/(.035+.11*y),a=exp(-q*q)*(.35+.65*n(vec2(x*9.+3.,y*5.-uT*.7)))*smoothstep(0.,.08,y)*pow(max(1.-y,0.),2.4);gl_FragColor=vec4(vec3(1.,.86,.62)*a*uI*vK,1.);}`});
  const steam = new THREE.Mesh(new THREE.PlaneGeometry(.22, .42), steamM); steam.position.set(DESK.x + .44, TOP + .3, DESK.z + .27); G.add(steam);
  // the case file, the coffee, the papers tossed round the desk. all of it is old rag paper (owner, 2026-12-23): its fibres in the colour and in the light (fibre), brown at the edges, corners lifting
  const fibN = fibreNormal(), fib = (rx, ry) => { const t = fibN.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return t; }, NS = k => new THREE.Vector2(k, k);
  const leafG = (w, h, seed, lift, sag = .0012) => { const g = new THREE.PlaneGeometry(w, h, 12, 16), a = g.attributes.position, u = g.attributes.uv, r = rng(seed), R = Math.min(w, h) * .46; r(); const c = [0, 0, 0, 0].map(() => .12 + .88 * r() ** 2);   // each corner curls as it likes
    for (let i = 0; i < a.count; i++) { const x = u.getX(i), y = u.getY(i); a.setZ(i, sag * (1 + Math.sin(x * 4 + y * 3 + seed)) + lift * c.reduce((q, v, n) => q + v * Math.max(0, 1 - Math.hypot((x - (n & 1)) * w, (y - (n >> 1)) * h) / R) ** 2, 0)); } g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; };
  const cell = (g, k, n) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (k + .004 + u.getX(i) * .992) / n); return g; };   // a leaf that wears the k-th picture of a row of n
  const coverTex = canvasTex(768, 988, g => { const mono = 'ui-monospace, Consolas, monospace', r = rng(12); g.fillStyle = '#dcc79c'; g.fillRect(0, 0, 768, 988);
    for (let i = 0; i < 40; i++) { const x = r() * 768, y = r() * 988, q = 40 + r() * 190, a = g.createRadialGradient(x, y, 0, x, y, q), d = r() < .7 ? '88,58,24' : '236,214,164'; a.addColorStop(0, `rgba(${d},.14)`); a.addColorStop(1, `rgba(${d},0)`); g.fillStyle = a; g.fillRect(0, 0, 768, 988); }
    g.save(); g.translate(72, 120); g.rotate(-.012); g.fillStyle = '#e8e1cc'; g.fillRect(0, 0, 610, 360); g.strokeStyle = '#8c2f24'; g.lineWidth = 4; g.strokeRect(14, 14, 582, 332); g.fillStyle = '#27241f'; g.font = '700 70px ' + mono; g.fillText('CASE 00-TTS', 46, 100); g.fillRect(46, 122, 518, 4);
    g.font = '600 43px ' + mono; ['THE MYSTERY OF', 'TUNG TUNG TUNG', 'SAHUR'].forEach((l, i) => g.fillText(l, 46, 186 + i * 58)); g.restore();
    g.save(); g.translate(540, 610); g.rotate(-.16); g.globalAlpha = .82; g.strokeStyle = g.fillStyle = '#8c2f24'; g.lineWidth = 9; g.strokeRect(-130, -52, 260, 104); g.font = '700 74px ' + mono; g.textAlign = 'center'; g.fillText('OPEN', 0, 26); g.restore();
    g.fillStyle = '#2c3550'; g.font = 'italic 50px Georgia, serif'; g.save(); g.translate(84, 790); g.rotate(-.03); g.fillText('read me first.', 0, 0); g.fillText('then leave the desk.', 0, 62); g.restore(); agePaper(g, 0, 0, 768, 988, r); });
  const pagesT = await tex('pages.webp', true), pagesC = canvasTex(2048, 682, g => { const r = rng(31); g.drawImage(pagesT.image, 0, 0, 2048, 682); for (let k = 0; k < 4; k++) agePaper(g, k * 512, 0, 512, 682, r); }); pagesC.anisotropy = 8;
  // the prints: places, no faces (the four are for you to find). the same pictures as hang on the board, cut out of its sheet, browned and gone soft
  const boardT = await tex('board.webp', true), snapT = canvasTex(1536, 264, g => { const r = rng(57), k = 2048 / 1600;
    [[46, 385, 88, 44], [390, 822, 80, 48], [1138, 737, 92, 50], [1142, 40, 88, 48]].forEach(([x, y, w, h], i) => { const X0 = i * 384; g.fillStyle = '#e6dcc2'; g.fillRect(X0, 0, 384, 264); g.filter = 'sepia(.75) contrast(1.15) brightness(1.1)'; g.drawImage(boardT.image, x * k, y * k, w * k, h * k, X0 + 20, 20, 344, 224); g.filter = 'none';
      const v = g.createRadialGradient(X0 + 192, 132, 60, X0 + 192, 132, 230); v.addColorStop(0, 'rgba(20,12,6,0)'); v.addColorStop(1, 'rgba(20,12,6,.55)'); g.fillStyle = v; g.fillRect(X0 + 20, 20, 344, 224);
      g.lineCap = 'round'; for (let j = 0; j < 26; j++) { const px = X0 + 20 + r() * 344, py = 20 + r() * 224, a = r() * 6.28, l = 4 + r() * 46; g.strokeStyle = `rgba(240,230,206,${.1 + r() * .35})`; g.lineWidth = .8; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); } agePaper(g, X0, 0, 384, 264, r); }); });
  const paper = o => reveal(new THREE.MeshStandardMaterial({roughness: .9, envMapIntensity: .1, side: THREE.DoubleSide, ...o}), .9, 1);
  const pageM = paper({map: pagesC, normalMap: fib(4, 1.33), normalScale: NS(.55)}), snapM = paper({map: snapT, normalMap: fib(2.6, .5), normalScale: NS(.16), roughness: .55, envMapIntensity: .25});
  const coverM = paper({map: coverTex, normalMap: fib(1.2, 1.55), normalScale: NS(.8), roughness: .84}), manila = reveal(new THREE.MeshStandardMaterial({color: '#94733f', roughness: .86}), .9, 1), leaf = reveal(new THREE.MeshStandardMaterial({color: '#c9b991', roughness: .92}), .9, 1);
  // it lies open: the label on the left, what was in it on the right, under a clip
  const FILE = {x: -.1, z: .22, ry: .12, w: .246, h: .316}, caseFile = new THREE.Group(); caseFile.position.set(DESK.x + FILE.x, TOP, DESK.z + FILE.z); caseFile.rotation.y = FILE.ry; G.add(caseFile);
  { const {w, h} = FILE, add = (g, m, x, y, z, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.castShadow = o.receiveShadow = true; caseFile.add(o); return o; }, B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
    add(B(.212, .006, .282), leaf, -w / 2 - .006, .003, .006, -.05); add(B(.212, .003, .282), leaf, -w / 2 + .004, .0075, -.004, .04);                       // more of it under the cover
    add(B(w, .0014, h), manila, -w / 2, .0125, 0, 0, -.022); add(leafG(w, h, 5, .012, .0006), coverM, -w / 2, .0142, 0, 0, -.022);                            // the cover, not quite flat
    add(B(w, .0014, h), manila, w / 2, .0045, 0, 0, .012); add(B(.07, .0014, .016), manila, w * .72, .0056, -h / 2 - .007);                                   // the back, and its tab
    [[.0052, .008, 0, .02], [.0038, .0125, .004, -.028], [.0044, .0166, -.003, .012]].forEach(([t, y, z, r]) => add(B(.21, t, .28), leaf, w / 2 + z, y + .001, z, r));
    add(cell(leafG(.21, .28, 23, .016), 0, 4), pageM, w / 2 + .002, .0204, .001, -.03); add(cell(leafG(.138, .095, 8, .010, .0006), 0, 4), snapM, w / 2 + .012, .0232, .066, .16); add(cell(leafG(.138, .095, 14, .012, .0006), 1, 4), snapM, w / 2 + .034, .0262, .104, -.1);
    const c = [[0, .030], [0, -.004], [.0036, -.0075], [.0072, -.004], [.0072, .024], [.0045, .027], [.0018, .024], [.0018, .003]].map(([x, z]) => V3(x, 0, z)), clipM = reveal(new THREE.MeshStandardMaterial({color: '#8d8776', metalness: .8, roughness: .38, envMapIntensity: .6}), .9, 1);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c, false, 'catmullrom', .3), 48, .00085, 6), clipM, w * .2, .0232, -.136, -.08); }
  const cupM = reveal(new THREE.MeshStandardMaterial({color: '#d8d2c2', roughness: .32, side: THREE.DoubleSide, envMapIntensity: .3}), .9, 1), cup = new THREE.Group(); cup.position.set(DESK.x + .44, TOP, DESK.z + .27); G.add(cup);   // an enamel mug, half drunk
  for (const o of [new THREE.Mesh(new THREE.LatheGeometry([[0, .001], [.034, .001], [.038, .006], [.0385, .09], [.041, .094], [.0395, .096], [.0365, .092], [.036, .008], [0, .006]].map(p => new THREE.Vector2(...p)), 32), cupM), new THREE.Mesh(new THREE.TorusGeometry(.024, .0042, 8, 20, 3.5), cupM), new THREE.Mesh(new THREE.CircleGeometry(.0365, 28), reveal(new THREE.MeshStandardMaterial({color: '#1a0d06', roughness: .12, envMapIntensity: .5}), .9, 1))]) { if (o.geometry.type === 'TorusGeometry') { o.position.set(.037, .05, 0); o.rotation.z = -1.75; } if (o.geometry.type === 'CircleGeometry') { o.position.y = .066; o.rotation.x = -Math.PI / 2; } o.castShadow = o.receiveShadow = true; cup.add(o); }
  // typed pages (assets/blender/board.py), each with a little life in its corners
  const papers = [[.62, .38, .3, 0], [-.06, -.28, -.3, 1], [-1.0, .34, .5, 2], [.3, .4, -.25, 3], [1.1, .42, .7, 1], [-.95, .12, -.2, 0], [.24, -.3, 1.2, 2], [1.02, -.33, .2, 3], [-1.12, -.42, .1, 1], [.7, -.2, -.5, 1], [-.2, .43, 1.45, 2], [.5, .05, 2.4, 0, 1], [-1.3, .7, 1.2, 1, 1], [1.4, .9, -.7, 2, 1], [-.4, 1.1, 2.8, 3, 1], [1.1, -1.6, .6, 0, 1], [-1.9, -.4, -1.2, 3, 1], [.1, .85, .4, 1, 1], [-.9, 1.5, 1.9, 0, 1], [2.1, .4, .2, 2, 1], [.8, 1.7, -1.1, 3, 1], [-2.3, 1.2, .6, 2, 1]];
  for (let k = 0; k < 4; k++) { const L = papers.map((p, i) => [...p.slice(0, 4), p[4] || 0, i]).filter(p => p[3] === k && !(p[4] && Math.abs(p[0]) < 1.6 && Math.abs(p[1]) < .58)), g = cell(leafG(.21, .28, 90 + k * 7, .024), k, 4);
    const im = new THREE.InstancedMesh(g, pageM, L.length); L.forEach(([x, z, ry, , fl, i], n) => im.setMatrixAt(n, D(x, z, ry, (fl ? Y0 : TOP) + .0012 + i * .0002))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); }
  // prints left out on the desk: [x, z, turn, which, how high it lies]
  const SNAPS = [[-.60, -.05, .35, 2, .0022], [-.655, -.03, .1, 3, .0052], [.70, .33, -.42, 1, .008], [.33, -.24, .9, 0, .008]];
  for (const [x, z, ry, k, y] of SNAPS) { const o = new THREE.Mesh(cell(leafG(.138, .095, 40 + k * 3, .014, .0006), k, 4), snapM); o.applyMatrix4(D(x, z, ry, TOP + y)); o.castShadow = o.receiveShadow = true; G.add(o); }
  // and what lies on the desk marks it: [x, z, width, depth, turn, how much it shades]; round things have no depth
  DK.value = deskMap([...papers.filter(p => !p[4]).map(([x, z, ry]) => [x, z, .21, .28, ry, .5]), ...SNAPS.map(([x, z, ry]) => [x, z, .138, .095, ry, .5]), [FILE.x, FILE.z, FILE.w * 2, FILE.h, FILE.ry, .8], [-.62, .2, .46, .3, .16, .8], [-.42, -.34, .46, .18, .22, 1], [.5, -.37, .2, .28, .38, 1], [.88, .1, .32, .3, -.14, .95],
    [1.33, .2, .2, .22, -.5, 1], [-1.4, .2, .33, .25, .1, 1], [-1.4, -.11, .33, .25, -.1, 1], [.44, .27, .08], [.16, -.08, .15], [-.04, -.12, .06], [.08, -.17, .035], [.36, -.19, .06], [-.26, -.06, .05], ...LAMPS.map(([x, z]) => [x, z, .18])]);

  // ---------- the evidence board ----------
  // (owner's reference, 2026-12-21: a cork board crowded with a map, clippings, prints, notes and red thread; "it looks very generic".) all the paper on it is one picture, made in
  // Blender under the board's own lamp (assets/blender/board.py); the frame, the lamp, the pins, the thread and the four photographs are really there
  const BOARD = {pos: V3(DESK.x + 4.2, Y0, DESK.z - 1.0), ry: -.7, w: 3.6, h: 2, y: 1.66};
  const board = new THREE.Group(); board.position.copy(BOARD.pos); board.rotation.y = BOARD.ry; G.add(board);
  const SLOTS = [[-1.22, .40, .035], [-1.08, -.36, -.03], [1.10, .42, -.04], [1.24, -.34, .03]];   // the four mounts (board.py): metres from its centre, and their tilt
  const TH = {uGlow: {value: 0}, uI: {value: 0}, uStar: {value: 1}, uWind: {value: 0}};   // the thread's glow, the board's lamp, how far the first strands and the winding have run
  const faceM = reveal(new THREE.MeshStandardMaterial({map: boardT, roughness: .95, envMapIntensity: .05, emissive: '#f4eee2', emissiveMap: boardT, emissiveIntensity: 0}), .8, 1);
  { const b0 = faceM.onBeforeCompile; faceM.onBeforeCompile = sh => { b0(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float dy = ${(Y0 + BOARD.y + BOARD.h / 2 + .2).toFixed(2)} - vVW.y; totalEmissiveRadiance *= .64 + .30 * .44 / (.1936 + dy * dy); }   // the trough over it: bright under it, dimmer lower down, never too dark to read
          totalEmissiveRadiance *= mix(vec3(.80, .66, .52), vec3(1.12), smoothstep(.16, .42, dot(diffuseColor.rgb, vec3(.3, .6, .1))));   // the cork stays back and lets the papers speak`); }; faceM.customProgramCacheKey = () => 'vault-face'; }
  { const face = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), faceM); face.position.y = BOARD.y; board.add(face);
    const {w, h, y} = BOARD, hw = w / 2, L = [[0, y + h / 2, .01, w + .14, .08, .07], [0, y - h / 2, .01, w + .14, .08, .07], [-hw - .03, y, .008, .08, h - .08, .066], [hw + .03, y, .008, .08, h - .08, .066], [0, y, -.03, w, h, .03], [0, y - h / 2 - .025, .06, w - .3, .02, .09],   // frame, back, ledge
      [-hw + .1, (y + h / 2 + .16) / 2, -.075, .07, y + h / 2 - .04, .06], [hw - .1, (y + h / 2 + .16) / 2, -.075, .07, y + h / 2 - .04, .06], [-hw + .1, .135, 0, .08, .07, .82], [hw - .1, .135, 0, .08, .07, .82], [0, .3, -.075, w - .27, .07, .045]];   // posts, feet, a rail between
    { const at4 = [-1, 1].flatMap(s => [-1, 1].map(q => [s * (hw - .1), q * .36])), parts = [[new THREE.CylinderGeometry(.043, .043, .026, 20).rotateZ(Math.PI / 2), 0, .043, 0], [new THREE.BoxGeometry(.046, .05, .03), 0, .082, 0]];   // it rolls: a caster under each end of the feet
      for (const [g, x, y1, z1] of parts) { const im = new THREE.InstancedMesh(g, steelM, 4); at4.forEach(([a, c], i) => im.setMatrixAt(i, _m.makeTranslation(a + x, y1, c + z1))); im.castShadow = true; im.computeBoundingSphere(); board.add(im); } }
    const frameM = timber('#8c7c60', .5, 1, .9), fb0 = frameM.onBeforeCompile; frameM.onBeforeCompile = sh => { fb0(sh); sh.uniforms.uBl = TH.uI; sh.fragmentShader = 'uniform float uBl;\n' + sh.fragmentShader.replace('totalEmissiveRadiance += (whole * lE', 'totalEmissiveRadiance += whole * vec3(1., .8, .56) * uBl * mix(.10, 1.5, smoothstep(1.0, 3.4, vVW.y) * smoothstep(1.0, 3.4, vVW.y));   // the board\'s own lamp, from above\n totalEmissiveRadiance += (whole * lE'); }; frameM.customProgramCacheKey = () => 'vault-frame';
    chamfer(frameM, .008); const im = new THREE.InstancedMesh(bevBox, frameM, L.length); L.forEach(([a, b, c, d, e, f], i) => im.setMatrixAt(i, _m.compose(_p.set(a, b, c), _q.identity(), _s.set(d, e, f)))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); board.add(im);
    // the lamp along its top, whiter than the desk's: a long brass trough on two arms, turned to the paper
    const ly = y + h / 2 + .2, lz = .44, trough = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, 2.5, 20, 1, true, Math.PI * .02, Math.PI * 1.1), brass); trough.geometry.rotateZ(Math.PI / 2); trough.material.side = THREE.DoubleSide; trough.rotation.x = -.5; trough.position.set(0, ly, lz); board.add(trough);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 2.42, 10).rotateZ(Math.PI / 2), barM); tube.position.set(0, ly - .008, lz - .006); board.add(tube);
    for (const s of [-1, 1]) { const c = new THREE.QuadraticBezierCurve3(V3(s * .8, y + h / 2 - .02, -.02), V3(s * .8, ly + .22, .12), V3(s * .8, ly + .03, lz)); board.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, .008, 8), brass)); } }
  // the thread. one strand runs from each photograph's pin to the victim's. when the fourth face goes up all four let go of the middle, run out round the ring of
  // eighteen pins in the map, and go on winding: a nought, a metre and a half high, the second number
  const RINGN = 18, ring = [...Array(RINGN)].map((_, i) => { const a = i / RINGN * 6.2832; return [Math.sin(a) * .50, Math.cos(a) * .735]; }), MID = [.004, .088];
  { const pins = [...ring, MID], headM = reveal(new THREE.MeshStandardMaterial({color: '#c9a05a', metalness: .6, roughness: .3, emissive: '#5a4526', emissiveIntensity: .5}), .8, 1), im = new THREE.InstancedMesh(new THREE.SphereGeometry(.0095, 12, 8), headM, pins.length); pins.forEach(([x, y], i) => im.setMatrixAt(i, _m.compose(_p.set(x, BOARD.y + y, .034), _q.identity(), _s.set(1, 1, .75)))); im.computeBoundingSphere(); board.add(im);
    const strand = (pts, z, wind) => { const P = [], NN = [], A = [], I = [], len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const tot = len[len.length - 1];
      pts.forEach(([x, y], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
        for (let j = 0; j < 6; j++) { const t = j / 6 * 6.2832, c = Math.cos(t), s = Math.sin(t); P.push(x + nx * c * .0036, BOARD.y + y + ny * c * .0036, z + s * .0036); NN.push(nx * c, ny * c, s); A.push(len[i] / tot, t, tot); if (i) { const k = i * 6, q = (j + 1) % 6; I.push(k + j - 6, k + q - 6, k + j, k + j, k + q - 6, k + q); } } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
      for (const sh of [1, 0]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: {...TH, uHead: wind ? TH.uWind : TH.uStar}, transparent: !!sh, depthWrite: !sh, side: THREE.DoubleSide, defines: sh ? {SHADE: 1} : {},   // its shadow on the paper first, then the thread
        vertexShader: `attribute vec3 aT; varying vec3 vT, vN; void main(){ vT = aT; vN = normal; vec3 p = position;
          #ifdef SHADE
            p.y -= .34 * p.z; p.z = .006; p.xy += normal.xy * .001;
          #endif
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
        fragmentShader: `uniform float uGlow, uI, uHead; varying vec3 vT, vN; void main(){ if (vT.x > uHead) discard;
          #ifdef SHADE
            gl_FragColor = vec4(0., 0., 0., .3 * uI * (1. - .6 * uGlow));
          #else
            float ply = .75 + .25 * sin(vT.x * vT.z * 1500. + vT.y * 2.), l = .35 + .75 * max(vN.y * .8 + vN.z * .6, 0.); gl_FragColor = vec4(vec3(.62, .035, .022) * l * ply * (.12 + .88 * uI) + vec3(.50, .012, .006) * uGlow * (.5 + .5 * ply), 1.);
          #endif
          }`})); m.renderOrder = sh; board.add(m); } };
    const seg = (a, b, n = 10, sag = 0) => [...Array(n)].map((_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t)]; });
    SLOTS.forEach(([x, y], i) => { const from = [x, y + .235]; strand([...seg(from, MID, 20, .025), MID], .034, 0);
      const s0 = ring.reduce((b, p, k) => Math.hypot(p[0] - from[0], p[1] - from[1]) < Math.hypot(ring[b][0] - from[0], ring[b][1] - from[1]) ? k : b, 0), out = k => { const p = ring[k % RINGN], q = 1 + (.012 + .013 * i) * (1 + .15 * Math.sin(k * 2.1 + i)); return [p[0] * q, p[1] * (1 + (q - 1) * .8)]; }, L = seg(from, out(s0), 8, .02);
      for (let k = 0; k < RINGN * 1.25 + 1; k++) L.push(...seg(out(s0 + k), out(s0 + k + 1), 4)); strand(L, .03 + .005 * i, 1); }); }
  const photos = [], pinAt = [];   // the pinned photographs: hung over their mounts, hidden until pinned

  // ---------- the old photographs and their folders ----------
  const base = new URL('../../assets/vault/suspects/', import.meta.url).href;
  // aged in idle slices, one after another: the Vault loads while you are still on the causeway, and each is ~1 M pixel ops
  const shots = SUSPECTS.map(sp => ({cv: Object.assign(document.createElement('canvas'), {width: 512, height: 512}), url: base + sp.img + '.png', tex: null}));
  (async () => { for (let i = 0; i < 4; i++) { const img = new Image(); img.src = base + SUSPECTS[i].img + '.png'; await img.decode(); await age(img, 11 + i * 7, shots[i].cv, i === 2 ? .13 : 0);
    shots[i].tex.needsUpdate = true; shots[i].url = shots[i].cv.toDataURL('image/png'); } ST.aged = true; })().catch(e => console.error('vault photos:', e));
  const snapN = fib(2.2, 2.2), shadeM = new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, map: canvasTex(128, 128, g => { g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 11; g.shadowOffsetX = 200; g.fillRect(12 - 200, 12, 104, 104); })});
  SUSPECTS.forEach((sp, i) => { const t = shots[i].tex = new THREE.CanvasTexture(shots[i].cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const g = new THREE.PlaneGeometry(.44, .44, 8, 8), a = g.attributes.position; for (let k = 0; k < a.count; k++) { const q = Math.max(0, Math.hypot(a.getX(k), a.getY(k)) - .16) / .15, y = a.getY(k) < 0 ? 1 : .35; a.setZ(k, .034 * q * q * y * (.6 + .4 * Math.sin(i * 2 + a.getX(k) * 9))); } g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({map: t, normalMap: snapN, normalScale: NS(.3), roughness: .62, alphaTest: .5, side: THREE.DoubleSide, emissive: '#ffe6c0', emissiveMap: t, emissiveIntensity: 0}));
    { const h = new THREE.Mesh(new THREE.PlaneGeometry(.52, .52), shadeM); h.position.set(.004, -.014, -.0125); m.add(h); }
    m.position.set(SLOTS[i][0], BOARD.y + SLOTS[i][1] + .035, .018); m.rotation.z = SLOTS[i][2] * 1.4; m.visible = false; board.add(m);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(.011, 12, 8), new THREE.MeshStandardMaterial({color: '#a3271c', roughness: .3, emissive: '#5a0f08'})); pin.position.set(SLOTS[i][0], BOARD.y + SLOTS[i][1] + .235, .034); board.add(pin); photos.push(m); });
  // each photograph stands in a clutch of manila folders, a little over half of it out of the top: enough to see who it is. no lamp and no tag;
  // only the burnt scraps on the floor lead to it
  const folderT = canvasTex(256, 192, g => { g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, 256, 192); noiseFill(g, 256, 192, 22); const r = rng(9);
    for (let i = 0; i < 14; i++) { const x = r() * 256, y = r() * 192, q = 14 + r() * 50, a = g.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, 'rgba(96,62,28,.16)'); a.addColorStop(1, 'rgba(96,62,28,0)'); g.fillStyle = a; g.fillRect(0, 0, 256, 192); }
    g.strokeStyle = 'rgba(70,46,22,.5)'; for (const [w, k] of [[10, .25], [4, .5]]) { g.globalAlpha = k; g.lineWidth = w; g.strokeRect(0, 0, 256, 192); } g.globalAlpha = 1;
    g.fillStyle = '#f4efe2'; g.fillRect(22, 98, 92, 44); g.fillStyle = 'rgba(40,34,28,.75)'; g.font = '600 15px ui-monospace, Consolas, monospace'; g.fillText('00-TTS', 30, 117); g.fillRect(30, 126, 66, 2); g.fillRect(30, 133, 48, 2); });
  const stand = [], TINT = ['#a98650', '#b39260', '#9c7a48', '#8d8263', '#a78f6e', '#94664a'];   // [matrix, colour]
  const folders = CLUTCH.map((f, i) => { const real = i < FOLD.length, fx = X(f.row + f.face * (UNIT.d / 2 - .1)), fy = Y0 + f.lv * LV + RAISE, grp = new THREE.Group(); grp.position.set(fx, fy, f.z); grp.rotation.y = f.face * Math.PI / 2 + (RR() - .5) * .24; grp.updateMatrix();   // +z looks into the aisle
    const sheet = (w, h, d, x, y, z, rz, col) => { const M = new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(_e.set(-.1, 0, rz)), V3(w, h, d)); stand.push([M.premultiply(grp.matrix), _c.set(col).clone()]); };
    const cx = (RR() - .5) * .16, folder = (h, z, th) => { const x = cx + (RR() - .5) * .09, rz = (RR() - .5) * .07, col = TINT[RR() * TINT.length | 0]; sheet(.54, h, th, x, h / 2, z, rz, col); sheet(.13, .035, .004, x + (RR() - .5) * .34, h + .012, z - .002 - h * .05, rz, col); };
    folder(.29 + RR() * .03, .07, .016); if (RR() < .5) folder(.26, .1, .012);
    for (let k = 0, n = 2 + (RR() * 3 | 0); k < n; k++) folder(.33 + RR() * .07, .015 - k * .034, .012 + RR() * .016);
    if (!real) { if (RR() < .6) for (let k = 0; k < 2; k++) sheet(.3, .42, .002, cx + (RR() - .5) * .14, .22 + RR() * .06, .046 - k * .006, (RR() - .5) * .16, k ? '#cfc6b0' : '#b9ad92'); return null; }
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(.46, .46), reveal(new THREE.MeshStandardMaterial({map: shots[i].tex, normalMap: snapN, normalScale: NS(.3), roughness: .62, envMapIntensity: .1, alphaTest: .5, side: THREE.DoubleSide}), 1.25)); pic.position.set(cx, .37, .036); pic.rotation.set(-.1, 0, [.09, -.12, .07, -.08][i]); grp.add(pic); G.add(grp);
    return {...f, i, sec: secOf(f.row, f.z), grp, pic, x: fx, y: fy + .4, y0: fy, found: false, t: -1}; }).slice(0, FOLD.length);
  { const im = new THREE.InstancedMesh(unitBox, reveal(new THREE.MeshStandardMaterial({map: folderT, roughness: .9, envMapIntensity: .05}), 1.), stand.length); stand.forEach(([M, c], i) => { im.setMatrixAt(i, M); im.setColorAt(i, c); }); im.computeBoundingSphere(); G.add(im); }
  { const scrap = canvasTex(128, 128, g => { g.save(); g.beginPath(); const r = rng(77); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, q = 38 + r() * 20; g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.closePath(); g.fillStyle = '#c9b48a'; g.fill(); g.clip(); g.strokeStyle = 'rgba(16,9,5,.95)'; g.lineWidth = 15; g.stroke(); g.strokeStyle = 'rgba(92,48,18,.6)'; g.lineWidth = 32; g.stroke(); g.fillStyle = 'rgba(40,32,24,.6)'; for (let y = 40; y < 90; y += 9) g.fillRect(38, y, 30 + r() * 22, 2); g.restore(); });
    const L = []; for (const f of FOLD) { const [z0, z1] = BLOCKS.find(b => f.z < b[0] && f.z > b[1]), out = Math.abs(f.z - z0) < Math.abs(f.z - z1) ? z0 + 1.6 : z1 - 1.6, n = Math.round(Math.abs(out - f.z) / .42);   // to the nearer cross aisle
      for (let i = 0; i <= n; i++) { const u = i / n, k = i ? 1 : 3; for (let q = 0; q < k; q++) L.push([X(f.row + f.face * (1.05 + (RR() - .35) * .9)), f.z + (out - f.z) * u + (RR() - .5) * .4, .13 + .14 * RR() * (1.2 - .6 * u), RR() * 6.28]); } }
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const im = new THREE.InstancedMesh(g, reveal(new THREE.MeshStandardMaterial({map: scrap, alphaTest: .5, roughness: .95}), 1.2), L.length);
    L.forEach(([x, z, k, a], i) => im.setMatrixAt(i, _m.compose(_p.set(x, Y0 + .004 + i * .00003, z), pq.setFromAxisAngle(ay, a), _s.set(k, 1, k)))); im.computeBoundingSphere(); G.add(im); }

  // ---------- the door past the club's stairs, and the far door ----------
  const leafM = room.MATS.conc, edgeM = new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 1.05, .6)});
  const leaves = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(DOOR.hw, DOOR.top - Y0, .3), leafM); m.castShadow = true; S.add(m);
    const e = new THREE.Mesh(new THREE.BoxGeometry(.03, DOOR.top - Y0 - .1, .32), edgeM); m.add(e); e.position.x = -s * DOOR.hw / 2;
    const lin = new THREE.Mesh(unitBox, MAT.wall); lin.scale.set(DOOR.hw, DOOR.top - Y0, .02); lin.position.z = -.161; m.add(lin, room.K.leaf(s, DOOR.hw, DOOR.top - Y0)); return {m, e, s}; });   // boarded on the Vault's side, like the wall it shuts
  const farLeaves = [-1, 1].map(s => { const m = new THREE.Mesh(unitBox, MAT.wall); m.scale.set(2.2, 6, .3); G.add(m); return {m, s}; });
  // through the far door (owner brief 2026-12-18): a long plain tunnel, and a white light at its end. walk into the light and it takes you to the shore
  const TU = {uA: {value: 0}, uZ: {value: ZE}, uL: {value: TL}};
  const tunM = new THREE.ShaderMaterial({uniforms: TU, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uA,uZ,uL;varying vec3 vW;void main(){float k=clamp((uZ-vW.z)/uL,0.,1.);
      float j=smoothstep(.0,.04,abs(fract((uZ-vW.z)/2.4)-.5)*2.);             // a joint every 2.4 m, for scale
      vec3 c=vec3(.028,.031,.036)*(.75+.25*j)+vec3(1.,.97,.93)*(pow(k,3.2)*2.6+pow(k,12.)*5.)*mix(.55,1.,j);
      gl_FragColor=vec4(c*uA,1.);}`});
  const tunnel = new THREE.Group(); G.add(tunnel);
  for (const [w, h, x, y, ry, rx] of [[TL, 6.4, -2.19, 3.8, Math.PI / 2, 0], [TL, 6.4, 2.19, 3.8, -Math.PI / 2, 0], [4.4, TL, 0, 6.99, 0, Math.PI / 2], [4.4, TL, 0, Y0 + .002, 0, -Math.PI / 2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tunM); m.position.set(X(x), y, ZE - 1 - (TL - 1) / 2); m.rotation.set(rx, ry, 0, 'YXZ'); tunnel.add(m); }
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.4), new THREE.ShaderMaterial({uniforms: TU,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uA;varying vec2 vU;void main(){vec2 d=abs(vU-.5)*2.;float e=max(d.x,d.y);gl_FragColor=vec4(vec3(1.,.98,.95)*(9.+5.*smoothstep(.9,.2,e))*uA,1.);}'}));
  portal.position.set(X(0), Y0 + 3.2, ZE - TL + .05); tunnel.add(portal);

  // ---------- where you can walk ----------
  const SOLID = [];
  for (const dx of ROWS) BLOCKS.forEach(([z0, z1], b) => has(dx, b) && SOLID.push([dx - .84, dx + .84, z1 - .05, z0 + .05]));   // the shelves and the piles on the floor along them
  for (const q of LADDERS) SOLID.push([q.row - (q.face < 0 ? 1.45 : 0), q.row + (q.face > 0 ? 1.45 : 0), q.z - .5, q.z + .5]);
  for (const q of CARTS) SOLID.push([q.dx - .5, q.dx + .5, q.z - .75, q.z + .75]);
  for (const q of TABLES) { const [a, b] = q.ry ? [.5, .64] : [.64, .5]; SOLID.push([q.dx - a, q.dx + a, q.z - b, q.z + b]); }
  SOLID.push([-1.75, 1.75, -.75, .72], [.8, 1.5, .6, 1.4], [-.35, .45, -1.4, -.7], [-3.7, -3.1, -1.65, -.95], [-2.95, -2.45, .7, 1.1], [-2.7, -2.3, -1.6, -1.2], [-4.4, -3.6, -1.75, -.6], [-5.5, -4.3, .15, 1.05]);   // table, chairs, cabinet, boxes, the boxes by the cabinet, the coat stand (desk-relative)
  for (let i = SOLID.length - 8; i < SOLID.length; i++) { const r = SOLID[i]; SOLID[i] = [r[0], r[1], DESK.z + r[2], DESK.z + r[3]]; }
  { const c = Math.cos(BOARD.ry), s = Math.sin(BOARD.ry), n = 8;   // the board, in short lengths along its slanted line, so you can walk right up to it
    for (let i = 0; i < n; i++) { const u = ((i + .5) / n - .5) * (BOARD.w + .2), x = BOARD.pos.x - HX + u * c, z = BOARD.pos.z - u * s; SOLID.push([x - .5, x + .5, z - .5, z + .5]); } }
  const WAIT = 3, ST = {air: 0, door: 0, way: 'open', sk: 0, exit: 0, light: 0, read: 0, lit: -1, revealAt: null, carried: [], pinned: 0, full: null, inside: false, titled: false};
  const inside = (x, z) => z < ZW - .4 && Math.abs(x - HX) < XW + 1;
  function free(x, z){ const dx = x - HX;
    if (z <= ZW + .6 && z >= ZI - .3 && Math.abs(dx) < DOOR.hw - .4) return ST.door > .85 && ST.sk < .15;   // through the door
    if (z < ZI - .3 && z > ZE + .45 && Math.abs(dx) < XW - .45) return !SOLID.some(r => dx > r[0] && dx < r[1] && z > Math.min(r[2], r[3]) && z < Math.max(r[2], r[3]));
    if (z <= ZE + .45 && z > ZE - TL + .8 && Math.abs(dx) < 1.75) return ST.exit > .85;      // into the tunnel, up to its light
    return false; }

  // ---------- interaction ----------
  const hint = () => ctx.closeHint ? ctx.closeHint() : 'e / esc to close';
  function readCase(){ ST.read++; ctx.openPanel(`<div class="src">${CASE.head}</div><div class="case-st">${CASE.status}</div>${CASE.notes.map(n => `<p class="case-n">${n}</p>`).join('')}<div class="x">${hint()}</div>`);
    if (ST.revealAt == null) ctx.onClose(() => { ST.revealAt ??= ST.t + WAIT; }); }   // the wait starts when the case file is closed, not before (owner, 2026-12-22)
  function openFolder(f){ if (f.found) return; f.found = true; f.t = 0; ST.carried.push(f.i); const sp = SUSPECTS[f.i];
    ctx.openPanel(`<div class="src">file 0${f.i + 1} · ${sp.name}</div><img class="suspect" src="${shots[f.i].url}" alt="${sp.name}, an old torn photograph"><p>${sp.card}</p><div class="sys">recovered. pin it to the board.</div><div class="x">${hint()}</div>`); }
  function useBoard(){ if (ST.carried.length) { for (const i of ST.carried) { photos[i].visible = true; pinAt[i] = ST.t; } ST.pinned += ST.carried.length; ST.carried.length = 0;
      if (ST.pinned >= 4) ST.full = ST.t; else ctx.say && ctx.say(`${ST.pinned} of 4 pinned.`); return; }
    ctx.openPanel(`<div class="src">evidence board</div><p>${ST.pinned >= 4 ? `${CASE.full} the second number is <b>${DIGIT}</b>.` : `${ST.pinned} of 4 suspects pinned. Still in the files, sections <b>${folders.filter(f => !f.found).map(f => f.sec).join(', ')}</b>.`}</p><div class="x">${hint()}</div>`); }
  const P = () => ctx.player();
  const targets = [
    {pos: V3(X(0), Y0 + 1.5, ZI), reach: 2.6, label: 'open the door', go(){ ST.way = 'let'; }, on: () => ST.inside && ST.way === 'shut' && ST.sk >= 1},
    {pos: V3(caseFile.position.x, TOP + .02, caseFile.position.z), reach: 2.2, label: 'read the case file', go: readCase, on: () => ST.inside},
    {pos: V3(BOARD.pos.x, Y0 + BOARD.y, BOARD.pos.z), reach: 3.2, label: 'look at the board', go: useBoard, on: () => ST.inside, upd(){ this.label = ST.carried.length ? 'pin the photograph' + (ST.carried.length > 1 ? 's' : '') : 'look at the board'; }},
    ...folders.map(f => ({pos: V3(f.x, f.y, f.z), reach: 1.9, label: 'take the photograph', go: () => openFolder(f), on: () => ST.inside && ST.lit > 4 && !f.found && (P().x - f.x) * f.face > 0})),
  ];

  // ---------- each frame ----------
  function update(t, dt){ ST.t = t; const p = P(); ST.inside = inside(p.x, p.z); ST.air = ST.inside ? sstep(ZW - .4, ZI - 1.6, p.z) : 0;   // how far in you are: the host fades its contact shadows with distance in here (they darkened the light hanging in front of the shelves, not only the shelves)
    const want = ctx.riffSolved() ? 1 : 0; if (want && ST.solvedAt == null) ST.solvedAt = t;
    const dk = want ? sstep(2.5, 8.5, t - ST.solvedAt) : 0;
    // the door shuts behind you once you are in (owner brief 2026-12-21), and stays shut; from inside, it opens again if you ask it to
    if (dk >= 1) { if (ST.way === 'open' && ST.inside && p.z < ZI - 1.2) ST.way = 'shut'; else if (ST.way === 'let' && p.z > ZW + 1) ST.way = 'open'; }
    const sk = clamp(ST.sk + (ST.way === 'shut' ? dt : -dt) / 2.6, 0, 1);
    if (dk !== ST.door || sk !== ST.sk) { ST.door = dk; ST.sk = sk; if (dk > 0 && !ST.shown) { ST.shown = true; for (const L of [lamp, ...deskL]) L.shadow.needsUpdate = true; ctx.shadows && ctx.shadows(); ctx.say && ctx.say('past the stairs, a door has opened.'); }
      const k = dk * (1 - sstep(0, 1, sk)); for (const L of leaves) { L.m.position.set(X(L.s * (DOOR.hw / 2 + k * (DOOR.hw + .05))), (Y0 + DOOR.top) / 2, ZW - .6); L.e.visible = k > 0 && k < 1; }
      edgeM.color.setRGB(1.6, 1.05, .6).multiplyScalar(Math.sin(k * Math.PI) * 1.4); }
    G.visible = dk > 0 && !room.R.dock;   // the dock takes up the same space, and the two are never seen together (music/room.js)
    const lk = sstep(.2, 1, dk); lamp.intensity = 62 * lk; U.uPend.value = lk; for (const L of deskL) L.intensity = 4.6 * lk;
    glassN.emissiveIntensity = 3 * lk; bulbN.color.setRGB(3.2, 2.6, 1.6).multiplyScalar(lk); barM.color.setRGB(2.5, 2.5, 2.35).multiplyScalar(lk);
    steamM.uniforms.uT.value = uT.value = t; steamM.uniforms.uI.value = .12 * lk;
    if (ST.revealAt != null) { ST.lit = t - ST.revealAt; if (!ST.titled && ST.lit > 6) { ST.titled = true; ctx.title && ctx.title(); } }
    U.uS.value = ST.lit;
    if (ST.titled && !ST.told && (ST.litAt ??= t) + 9 < t) { ST.told = true; if (ST.pinned + ST.carried.length < 4) ctx.say && ctx.say(CASE.lit); }
    for (const f of folders) if (f.t >= 0) { f.t += dt; const m = sstep(0, .5, f.t); f.pic.position.y = .37 + m * .2; f.pic.position.z = .036 + sstep(.25, .6, f.t) * .25; if (f.t > .65) { f.pic.visible = false; f.t = -1; } }   // drawn up out of the folder
    const ek = ST.full != null ? sstep(6, 12, t - ST.full) : 0;   // once the nought is wound
    if (ek !== ST.exit) { ST.exit = ek; for (const L of farLeaves) L.m.position.set(X(L.s * (1.1 + ek * 2.15)), Y0 + 3, ZE - .5); }
    // the board: its lamp; each photograph comes up and settles on its pin; then the thread goes round, and the lamp gives way to it
    const zk = ST.full != null ? t - ST.full - 1.1 : -1, ok = sstep(3.6, 5.2, zk); TH.uStar.value = 1 - sstep(0, 1, zk); TH.uWind.value = sstep(.7, 4.6, zk) * 1.001; TH.uGlow.value = ok * (.55 + .06 * Math.sin(t * 1.3)); TH.uI.value = lk;
    faceM.emissiveIntensity = 1.22 * lk * (1 - .5 * ok); photos.forEach((m, i) => { if (!m.visible) return; const k = 1 - Math.exp(-5 * (t - pinAt[i])); m.position.z = .018 + .3 * (1 - k); m.rotation.z = SLOTS[i][2] * 1.4 + .16 * (1 - k) * Math.cos((t - pinAt[i]) * 9); m.material.emissiveIntensity = (SLOTS[i][1] > 0 ? .62 : .5) * lk * (1 - .4 * ok); });
    if (zk > 3.4 && !ST.nought) { ST.nought = true; ctx.say && ctx.say(CASE.full); ctx.number && ctx.number('the second number', DIGIT); }
    TU.uA.value = ek; tunnel.visible = ek > 0;
    ST.light = ek > .85 && p.z < ZE ? sstep(ZE - TL * .4, ZE - TL + 1.5, p.z) : 0;   // how far into the light you are: the host whites out and, at 1, takes you to the shore
  }
  for (const L of farLeaves) L.m.position.set(X(L.s * 1.1), Y0 + 3, ZE - .5);
  for (const L of leaves) { L.m.position.set(X(L.s * DOOR.hw / 2), (Y0 + DOOR.top) / 2, ZW - .6); L.e.visible = false; }

  return {group: G, free, inside, floorY: () => Y0, floors: {height: FH, count: NF, decks: DECKS, rails: RAIL}, update, targets, ST, DESK, BOARD, folders, photos, lamp, ZE, TL,
    test: {readCase, openFolder: i => openFolder(folders[i]), useBoard}};
}

// ---------- canvases ----------
// old rag paper, a tile .2 m wide, made once: fibres every way, pale and brown, over a cloudy ground. agePaper lays it over a picture; fibreNormal is its slope
let FIB = null;
function fibre(){ if (FIB) return FIB; FIB = Object.assign(document.createElement('canvas'), {width: 512, height: 512}); const g = FIB.getContext('2d', {willReadFrequently: true}), r = rng(19); g.fillStyle = '#f0e2c4'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, q = 30 + r() * 80; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { if (x + ox < -q || x + ox > 512 + q || y + oy < -q || y + oy > 512 + q) continue; const a = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q), d = i % 3 ? '150,104,52' : '255,246,220'; a.addColorStop(0, `rgba(${d},.13)`); a.addColorStop(1, `rgba(${d},0)`); g.fillStyle = a; g.fillRect(x + ox - q, y + oy - q, 2 * q, 2 * q); } }
  for (let i = 0; i < 2300; i++) { const x = r() * 512, y = r() * 512, a = r() * 6.283, l = 5 + 20 * r() * r(), b = (r() - .5) * 9, dk = r() < .55; g.strokeStyle = dk ? `rgba(112,74,34,${.1 + .22 * r()})` : `rgba(255,250,232,${.2 + .3 * r()})`; g.lineWidth = .7 + r();
    for (const ox of [0, x > 480 ? -512 : 512]) for (const oy of [0, y > 480 ? -512 : 512]) { if (ox > 0 && x > 32 || oy > 0 && y > 32) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * .5 - Math.sin(a) * b, y + oy + Math.sin(a) * l * .5 + Math.cos(a) * b, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } }
  return FIB; }
function fibreNormal(){ const N = 512, d = fibre().getContext('2d').getImageData(0, 0, N, N).data, o = new Uint8Array(N * N * 4), h = (x, y) => d[((y & 511) * N + (x & 511)) * 4 + 2], b = v => Math.max(0, Math.min(255, v));   // the blue channel has the most in it
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; o[i] = b(127.5 - 1.5 * (h(x + 1, y) - h(x - 1, y))); o[i + 1] = b(127.5 - 1.5 * (h(x, y + 1) - h(x, y - 1))); o[i + 2] = 255; o[i + 3] = 255; }
  const t = new T3.DataTexture(o, N, N); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
// what years do to a sheet: fibres, brown edges, foxing, a tidemark
function agePaper(g, x, y, w, h, r){ g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(fibre(), 'repeat'); g.fillRect(x, y, w, h); const m = Math.min(w, h);
  for (const [k, a] of [[.34, .05], [.2, .07], [.1, .1], [.035, .18], [.012, .3]]) { g.strokeStyle = `rgba(134,82,32,${a})`; g.lineWidth = m * k; g.strokeRect(x, y, w, h); }
  const spot = (px, py, q, a) => { const c = g.createRadialGradient(px, py, 0, px, py, q); c.addColorStop(0, `rgba(140,88,38,${a})`); c.addColorStop(.6, `rgba(140,88,38,${a * .6})`); c.addColorStop(1, 'rgba(140,88,38,0)'); g.fillStyle = c; g.fillRect(px - q, py - q, 2 * q, 2 * q); };
  for (let i = 0; i < 4; i++) spot(x + (r() < .5 ? 0 : w), y + r() * h, m * (.15 + .3 * r()), .26); for (let i = 0; i < 16; i++) spot(x + r() * w, y + r() * h, m * (.006 + .02 * r() * r()), .4);
  g.strokeStyle = 'rgba(120,72,28,.16)'; g.lineWidth = m * .008; g.beginPath(); g.ellipse(x + (r() < .5 ? .1 : .9) * w, y + r() * h, m * (.2 + .15 * r()), m * (.16 + .15 * r()), r() * 3, 0, 7); g.stroke(); g.restore(); }
// the desk's top from above, 1.6 mm to the pixel. r: what shades it (the things on it, L: metres from its middle) and stains it; g: how much it is handled; b: scratches, pale over the middle, cut dark under it
function deskMap(L){ const W = 2048, H = 736, K = 640, t = canvasTex(W, H, g => { const r = rng(88), px = x => (x + 1.6) * K, py = z => (z + .575) * K; g.fillStyle = 'rgb(255,0,128)'; g.fillRect(0, 0, W, H); g.lineCap = 'round';
    g.globalCompositeOperation = 'lighter'; for (const [x, z, rx, a] of [[.05, -.3, .62, .9], [1.1, .36, .55, .8], [-.1, .2, .7, .85], [.4, .3, .5, .6], [-.7, .25, .5, .6], [-.9, -.35, .35, .3], [.95, -.1, .5, .45]]) { g.save(); g.translate(px(x), py(z)); g.scale(1, .55); const c = g.createRadialGradient(0, 0, 0, 0, 0, rx * K); c.addColorStop(0, `rgba(0,${255 * a | 0},0,.8)`); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(-W, -W, 2 * W, 2 * W); g.restore(); }
    const line = (x, y, a, l, w, bend) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); const c = Math.cos(a), q = Math.sin(a); g.quadraticCurveTo(x + c * l / 2 - q * bend, y + q * l / 2 + c * bend, x + c * l, y + q * l); g.stroke(); };
    for (let i = 0; i < 520; i++) { g.strokeStyle = `rgba(0,0,${30 + 90 * r() * r() | 0},1)`; line(r() * W, r() * H, (r() - .5) * (r() < .7 ? .5 : 6.28), 14 + 260 * r() ** 3, .7 + .8 * r(), (r() - .5) * 14); }                    // years of small scratches, most along the grain
    for (let i = 0; i < 22; i++) { g.strokeStyle = `rgba(0,0,${50 + 60 * r() | 0},1)`; line(px((r() - .5) * 2.4), py((r() - .5) * .9), (r() - .5) * 1.7, 30 + 170 * r() * r(), .9 + 1.1 * r(), (r() - .5) * 24); }                                  // and some that hurt
    for (const [x, z, q, a0, a1] of [[-.4, .1, .19, .3, 1.5], [.95, .3, .24, 2.2, 3.3], [.94, .31, .245, 2.3, 3.2], [-1.05, .1, .12, 4, 5.6]]) { g.strokeStyle = 'rgba(0,0,80,1)'; g.lineWidth = 1.5; g.beginPath(); g.arc(px(x), py(z), q * K, a0, a1); g.stroke(); }   // something heavy was turned round
    g.globalCompositeOperation = 'multiply'; for (let i = 0; i < 70; i++) { g.strokeStyle = `rgb(235,255,${40 + 120 * r() | 0})`; line(r() * W, r() * H, (r() - .5) * .8, 3 + 26 * r() * r(), 1.6 + 2.4 * r() * r(), 0); }                    // cuts and dents
    for (let i = 0; i < 9; i++) { const x = r() * W, y = r() * H, a = r() * 6.28; g.strokeStyle = `rgba(105,255,255,${.35 + .4 * r()})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 23 + 4 * r(), a, a + 2.5 + 3 * r()); g.stroke(); g.fillStyle = 'rgba(150,255,255,.25)'; g.fill(); }   // cups
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(28,255,255,.85)'; g.beginPath(); g.ellipse(px(.1 + .3 * r()), py(-.2 + .3 * r()), 10, 3.2, r() * 3, 0, 7); g.fill(); }                                                                      // cigarette burns
    g.fillStyle = 'rgba(16,255,255,.9)'; for (const [x, z, q] of [[-.2, -.2, 19], [-.165, -.175, 6], [-.225, -.165, 4]]) { g.beginPath(); g.ellipse(px(x), py(z), q, q * .85, .6, 0, 7); g.fill(); }                                            // ink
    for (const [blur, off, k] of [[46, 5, .5], [14, 2.5, .62], [4, 1, .62]]) for (const [x, z, w, d, ry, dark] of L) { const v = 255 * (1 - k * dark * (blur > 40 && dark < .6 ? .5 : 1)) | 0; g.save(); g.shadowColor = `rgb(${v},255,255)`; g.shadowBlur = blur; g.shadowOffsetX = 4 * W; g.shadowOffsetY = off;   // drawn off to the side: only the shadow lands here
      g.fillStyle = '#000'; g.translate(px(x) - 4 * W, py(z)); g.beginPath(); if (d) { g.rotate(-ry); g.rect(-w * K / 2, -d * K / 2, w * K, d * K); } else g.arc(0, 0, w * K / 2, 0, 7); g.fill(); g.restore(); } });
  t.colorSpace = T3.NoColorSpace; t.anisotropy = 8; return t; }
function rng(s){ return () => (s = (s * 16807) % 2147483647) / 2147483647; }
let T3 = null;   // three, set once by buildVault, so the canvas helpers stay plain functions
function canvasTex(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; return t; }
function noiseFill(g, w, h, a){ const id = g.getImageData(0, 0, w, h), d = id.data, r = rng(3); for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(id, 0, 0); }
const sstep2 = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// an old photograph (owner's reference, 2026-12-21: a 1920s portrait, sepia, torn across a corner and stuck back, its surface flaking): the picture in brown
// tones, a white-edged tear that shifts what is above it, chalky flakes, runs of damp, a bleached foot, cracks, dust and a studio's blind stamp
const idle = () => new Promise(r => (globalThis.requestIdleCallback || setTimeout)(() => r(), {timeout: 200}));
async function age(img, seed, c, lift){ const W = c.width, g = c.getContext('2d', {willReadFrequently: true}), r = rng(seed); for (let i = 0; i < 4; i++) r();
  const s = Math.min(img.width, img.height); g.filter = 'blur(.7px)'; g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, W, W); g.filter = 'none';
  const id = g.getImageData(0, 0, W, W), d = id.data, lum = new Float32Array(W * W), hist = new Uint32Array(256);
  for (let i = 0; i < lum.length; i++) hist[(lum[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]) | 0]++;
  let lo = 0, hi = 255; for (let n = 0; n < lum.length * .02; lo++) n += hist[lo]; for (let n = 0; n < lum.length * .02; hi--) n += hist[hi];
  const N = 64, grid = new Float32Array((N + 1) * (N + 1)).map(() => r());
  const vn = (x, y) => { const fi = Math.floor(x), fj = Math.floor(y), fx = x - fi, fy = y - fj, i = ((fi % N) + N) % N, j = ((fj % N) + N) % N, a = grid[j * (N + 1) + i], b = grid[j * (N + 1) + i + 1], cc = grid[(j + 1) * (N + 1) + i], dd = grid[(j + 1) * (N + 1) + i + 1], u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return a + (b - a) * u + (cc - a) * v + (a - b - cc + dd) * u * v; };
  const fbm = (x, y) => vn(x, y) * .5 + vn(x * 2.1 + 7, y * 2.1) * .3 + vn(x * 4.3, y * 4.3 + 9) * .2;
  const flip = r() < .5, yL = .36 + r() * .06 - lift, yR = -.1 + r() * .05, tear = u => { if (flip) u = 1 - u; return yL + (yR - yL) * u + (fbm(u * 9, seed) - .5) * .07 + (vn(u * 70, seed) - .5) * .012; };   // from one side up over a corner, above the faces (lift: the tree's is high up)
  const at = (x, y) => lum[Math.max(0, Math.min(W - 1, y | 0)) * W + Math.max(0, Math.min(W - 1, x | 0))], mix = (a, b, k) => a + (b - a) * k;
  for (let y = 0; y < W; y++) { if (y % 4 === 0) await idle(); for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, u = x / W, v = y / W, td = v - tear(u), up = td < 0;
    let L = Math.max(0, Math.min(1, (at(up ? x + (flip ? 5 : -5) : x, up ? y + 6 : y) - lo) / (hi - lo)));
    L = .05 + .78 * Math.pow(L, 1.3) * (1 - .55 * sstep2(.32, .78, Math.hypot(u - .5, (v - .47) * .95)));                       // an old lens: dark toward the corners
    L += (fbm(u * 5, v * 5 + seed) - .5) * .1; if (up) L = L * .8 + .01;
    L = mix(L, .74, .5 * sstep2(.8, 1.08, v + (fbm(u * 6 + 3, v * 4) - .5) * .35) * sstep2(.5, .1, Math.abs(u - .5)));           // the bleached foot
    const damp = sstep2(.62, .95, vn(u * 26 + seed, v * 1.6)) * sstep2(.35, .75, fbm(u * 4 + 11, v * 3)); L = mix(L, .7, damp * .3);  // runs of damp
    // where the emulsion has come away: grain-fine chalk, gathered in patches and running a little downward, thickest toward the foot
    const patch = sstep2(.5, .74, fbm(u * 7 + 2, v * 3.5 + seed) + .16 * sstep2(.3, 1., v) - .05), grit = vn(u * 150, v * 64 + seed) * .5 + vn(u * 47, v * 17) * .5, flake = sstep2(.76 - .24 * patch, .84 - .2 * patch, grit) * (.35 + .65 * patch); L = mix(L, .8 + .14 * vn(u * 200, v * 200), flake * .8);
    const w = .0035 + .008 * vn(u * 34, 3 + seed) * vn(u * 90, 8), core = sstep2(w * 1.5, w * .6, Math.abs(td)); L *= 1 - .5 * sstep2(.03, 0, td) * (up ? 0 : 1); L = mix(L, .95 - .25 * vn(u * 150, v * 150), core);
    L += (r() - .5) * .045; const cool = Math.max(core, up ? .22 : 0), t = Math.max(0, Math.min(1, L));
    // brown in the shadows, umber between, cream in the lights
    const R = t < .5 ? mix(24, 132, t * 2) : mix(132, 232, t * 2 - 1), Gg = t < .5 ? mix(18, 106, t * 2) : mix(106, 214, t * 2 - 1), B = t < .5 ? mix(13, 76, t * 2) : mix(76, 180, t * 2 - 1);
    d[i] = mix(R, t * 236, cool); d[i + 1] = mix(Gg, t * 238, cool); d[i + 2] = mix(B, t * 240, cool);
    const e = Math.min(u, v, 1 - u, 1 - v), worn = .004 + .014 * Math.pow(fbm(u * 14, v * 14 + 5), 2), cor = Math.min(u, 1 - u) + Math.min(v, 1 - v) - .035 - .03 * vn(u * 20, v * 20);
    if (e < worn || cor < 0) d[i + 3] = 0; else if (e < worn + .008) for (let k = 0; k < 3; k++) d[i + k] = mix(d[i + k], [226, 214, 190][k], .6); } }
  g.putImageData(id, 0, 0); g.globalCompositeOperation = 'source-atop'; g.lineCap = 'round';
  const line = (x, y, a, n, st, bend) => { const P = [[x, y]]; for (let k = 0; k < n; k++) { a += (r() - .5) * bend; x += Math.cos(a) * st; y += Math.sin(a) * st; P.push([x, y]); } return (o, w, col) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); P.forEach(([px, py], k) => k ? g.lineTo(px + o, py + o) : g.moveTo(px + o, py + o)); g.stroke(); }; };
  for (let k = 0; k < 3; k++) { const u = .25 + r() * .5, l = line(u * W, tear(u) * W + 4, 1.57 + (r() - .5) * 1.4, 7 + r() * 9 | 0, 7, .9); l(1.2, 1.4, 'rgba(24,15,8,.5)'); l(0, 1, 'rgba(238,230,212,.75)'); }   // cracks running off the tear
  { const l = line(W * (.44 + r() * .12), W, -1.57, 24, 9, .35); l(1, 1, 'rgba(24,15,8,.35)'); l(0, .8, 'rgba(240,232,214,.5)'); }                                                                             // one from the foot
  for (let k = 0; k < 16; k++) line(r() * W, r() * W, r() * 6.28, 3 + r() * 10 | 0, 9, .12)(0, .6, `rgba(240,232,214,${.12 + r() * .3})`);                                                                         // scratches
  for (let k = 0; k < 260; k++) { g.fillStyle = r() < .8 ? `rgba(242,235,220,${.3 + r() * .6})` : 'rgba(20,12,6,.6)'; g.beginPath(); g.ellipse(r() * W, r() * W, .4 + 1.5 * r() ** 4, .4 + 2.2 * r() ** 4, r() * 3, 0, 7); g.fill(); }   // dust
  for (const [o, col] of [[1.2, 'rgba(18,11,6,.4)'], [-.6, 'rgba(240,226,196,.34)']]) { const x = W * .885 + o, y = W * .9 + o; g.strokeStyle = g.fillStyle = col; g.lineWidth = 1.6; for (const q of [40, 33]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.stroke(); }   // the blind stamp
    g.font = 'italic 600 13px Georgia, serif'; g.textAlign = 'center'; g.fillText('foto', x, y - 2); g.fillText('sahur', x, y + 12); }
  g.globalCompositeOperation = 'source-over'; return c; }

export const VAULT_CSS = `
#panel img.suspect{display:block;width:min(440px,60vw,52vh);height:auto;margin:0 0 18px;filter:drop-shadow(0 6px 18px rgba(0,0,0,.6))}
#panel .case-st{font:11px var(--mono);letter-spacing:.1em;color:var(--mute);margin:-8px 0 20px}
#panel p.case-n{font-size:16px;line-height:1.5;margin:0 0 10px}`;
