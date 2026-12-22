// THE VAULT (owner brief 2026-12-17): behind the Archive's black guitar, a door opens once the riff is fixed. beyond it a detective's
// reading table under two green lamps, and nothing else to see: the dark around it is the archive itself. read the case file, close it, and
// three seconds later the archive's old lamps come on, one here, one there, each stuttering in its own time. four folders on the shelves hold the
// suspects' photographs, old, torn and faded, poking out of their folders; pin all four to the evidence board and the far door opens toward the water.
// built into the Music Room's scene (same coordinates, no swap); the archive is lit by its pendant lamps in the materials' own shaders, not by lights,
// so the room's light count grows by three (the table's lamps and their fill)
import {GLTFLoader} from '../../vendor/addons/loaders/GLTFLoader.js';
// the second of the three numbers (the lock is 7 0 4: the riff gives the first, the beach the last)
export const DIGIT = 0;
export const CASE = {
  head: 'case 00-tts · the murder of tung tung tung sahur',
  status: 'status: open · evidence: partially recovered · coffee: cold',
  notes: [
    'Victim: Tung Tung Tung Sahur. Wooden. Carried a bat. Woke the whole district every night at 3 a.m. Motive list: long.',
    'Last seen: knocking on a door that was not there.',
    'The archive\'s fire took most of the photographs. Four survived, torn and faded. Four faces. One of them did it.',
    'Witness statement: "tung. tung. tung. then nothing."',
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
  const ZW = -1108, ZI = -1110, ZE = -1216.8, XW = 35.5, H = 13.2;         // the room's back wall face; the vault's inner front face; far wall; half width; ceiling
  const DESK = V3(X(0), Y0, -1116.5), DOOR = {hw: 1.45, top: 4.4}, TL = 34;   // TL: the tunnel beyond the far door, with the light at its end
  const G = new THREE.Group(); G.visible = false; S.add(G);          // nothing of it is drawn until the door starts to open

  // ---------- the light (owner, 2026-12-21: "like a light bulb blinks a few times and then turns on"): a few old enamel pendants, 12 m apart and staggered from
  // aisle to aisle, so that no line of bulbs gives the room's length away (owner, 2026-12-22); the middle aisle has five, hung to one side and the other. every material
  // of the archive works out the nearest of them for itself, so they cost no lights. uS: seconds since the switch, below 0 before it
  const LAMP = {y: 7.8, z0: -1113.2, dz: 12, n: 9, ax: [0, 6.75, 11.05, 15.35, 19.65, 23.95, 28.25, 32.55]}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // where they hang, [x from the middle, z]. LAMPS_GLSL's lampP and hung say the same
  const HANG = []; for (const a of LAMP.ax) for (const s of a ? [-1, 1] : [1]) for (let k = 0; k < LAMP.n; k++) { const z = LAMP.z0 - LAMP.dz * k - (a ? 4 * ((Math.round((a - 2.45) / 4.3) + (s > 0 ? 1 : 0)) % 3) : 0); if (a ? z > ZE + 1.5 : k % 2 || k === LAMP.n - 1) HANG.push([a ? s * a : k % 4 < 2 ? -1.9 : 1.9, z]); }
  // the side tables, each under a banker's lamp: at the mouths of the stacks, down the middle aisle and in three of the others, clear of the photographs and of the burnt paper that leads to them.
  // ry: where the drawer looks; row, face: the shelf it stands against
  const TABLES = [{dx: -4.6, z: -1126.08, ry: 0}, {dx: 8.9, z: -1126.08, ry: 0}, ...[[4.6, -1, -1146.5], [-4.6, 1, -1163], [-8.9, 1, -1172], [17.5, -1, -1147], [-13.2, 1, -1117.6]].map(([row, face, z]) => ({row, face, z, dx: row + face * .72, ry: face * Math.PI / 2}))];
  const TAB = {h: .692, l: .335, x: -.2}, tabAt = (q, x, z = 0) => [q.dx + x * Math.cos(q.ry) + z * Math.sin(q.ry), q.z - x * Math.sin(q.ry) + z * Math.cos(q.ry)];   // the top's height, the tube's above it, the lamp's place along it
  const U = {uPend: {value: 0}, uS: {value: -1}, uC: {value: HX}, uCalm: {value: calm ? 1 : 0}, uTab: {value: TABLES.map(q => { const [x, z] = tabAt(q, TAB.x); return V3(X(x), Y0 + TAB.h + TAB.l, z); })}};
  const LAMPS_GLSL = `uniform float uS, uC, uCalm, uPend; uniform vec3 uTab[${TABLES.length}];
    float lh1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh1(i), lh1(i + vec2(1., 0.)), f.x), mix(lh1(i + vec2(0., 1.)), lh1(i + 1.), f.x), f.y); }
    // the air: clear enough for a bay or two, then a dark brown haze that swallows everything past 40 m, so the room comes to you as you walk
    float haze(float d){ return 1. - exp(-pow(d * .031, 1.5)); }
    float aisle(float dx){ float a = abs(dx); return a < 4.6 ? 0. : sign(dx) * min(6.75 + 4.3 * floor((a - 4.6) / 4.3), 32.55); }   // the shelves' rows are the borders
    // old bulbs, no two together (owner, 2026-12-22): each wakes at its own moment in the first 3.2 s, stutters on and off in its own random order, slowly
    // (.38 to .75 s a step, soft at the edges), and settles 2 to 4.5 s later. all are on after about 9 s
    float lvl(float ax, float k){ if (uS > 9.) return 1.; float h = lh1(vec2(ax * .37 + .5, k + .5)), s = uS - 3.2 * h; if (s <= 0.) return 0.; if (uCalm > .5) return smoothstep(0., 1.5, s);
      float T = 2. + 2.5 * lh1(vec2(k + 3., ax * .61)), q = s / (.38 + .37 * lh1(vec2(ax * .9 + 7., k))), n = floor(q), a = n < 1. ? 0. : lh1(vec2(n - 1., h * 91.)), b = lh1(vec2(n, h * 91.));
      if (n < 1.) b = 1.; else if (n < 2.) a = 1.;
      return mix(mix(step(.45, a) * a, step(.45, b) * b, smoothstep(0., .22, fract(q))), 1., smoothstep(T, T + 1.2, s)); }
    float lampZ(float ax){ return ${LAMP.z0.toFixed(1)} - (abs(ax) < 1. ? 0. : 4. * mod(floor((abs(ax) - 2.45) / 4.3 + .5) + step(0., ax), 3.)); }
    float lampK(float ax, float z){ return clamp(floor((lampZ(ax) - z) / ${LAMP.dz.toFixed(1)} + .5), 0., ${(LAMP.n - 1).toFixed(1)}); }
    vec3 lampP(float ax, float k){ return vec3(uC + (abs(ax) < 1. ? (mod(k, 4.) < 2. ? -1.9 : 1.9) : ax), ${LAMP.y.toFixed(1)}, lampZ(ax) - ${LAMP.dz.toFixed(1)} * k); }
    bool hung(float ax, float k){ return k > -.5 && k < ${(LAMP.n - .5).toFixed(1)} && (abs(ax) < 1. ? mod(k, 2.) > .5 || k > ${(LAMP.n - 1.5).toFixed(1)} : lampZ(ax) - ${LAMP.dz.toFixed(1)} * k > ${(ZE + 1.5).toFixed(1)}); }
    float midK(float ax, float k){ return abs(ax) < 1. && k < ${(LAMP.n - 1.5).toFixed(1)} ? 2. * floor(k * .5) + 1. : k; }   // the middle aisle has only the odd ones, and the last, for the far door
    // how far a surface has come out of the dark: between two lamps it blends, and round the desk, where no shelf parts the rows, it all comes up together (no hard squares on the floor)
    float woke(vec3 P){ float ax = aisle(P.x - uC), k = clamp((lampZ(ax) - P.z) / ${LAMP.dz.toFixed(1)}, 0., ${(LAMP.n - 1).toFixed(1)});
      return mix(mix(lvl(ax, midK(ax, floor(k))), lvl(ax, midK(ax, ceil(k))), smoothstep(.2, .8, fract(k))), smoothstep(0., 5., uS), smoothstep(-1127., -1123., P.z)); }
    // no two bulbs are equally strong: dim amber pools with dusk between them
    float amp(float ax, float k){ if (abs(ax) < 1.) return .95; float h = lh1(vec2(k * .73 + 5., ax * .29 + 2.)); return .34 + .66 * h * h; }
    // light on a point, and its glint. (on a fully rough thing pw is 0, and 0 to the power 0 is not a number: the ash on the desk flashed white. so the cosine stops at 1e-4)
    vec3 lampRow(float ax, float part, vec3 P, vec3 N, vec3 V, float rough, inout vec3 glint){ float k0 = lampK(ax, P.z), a2 = pow(max(rough, .28), 4.), pw = 2. / a2 - 2.; vec3 E = vec3(0.);
      for (int i = -1; i <= 1; i++) { float k = k0 + float(i); if (!hung(ax, k)) continue;
        vec3 L = lampP(ax, k) - P; float w = part * lvl(ax, k) * amp(ax, k) * smoothstep(17.5, 9., abs(L.z)), d2 = dot(L, L); L /= sqrt(d2); w /= d2 + 13.;   // gone before the next lamp takes over: no seam on the floor
        float shade = .05 * smoothstep(-1., 0., L.y) + .5 * smoothstep(-.3, .8, L.y) + .85 * smoothstep(.72, .98, L.y);   // the shade throws it down in a pool, but its lip is no knife: the light dies away over the top shelves
        E += vec3(1., .69, .36) * w * (shade * 92. * max(dot(N, L) * .82 + .18, 0.) + 5.);                       // the lamp, and what the room gives back
        vec3 Hh = normalize(L + V); glint += vec3(1., .67, .36) * w * shade * 92. * pow(max(dot(N, Hh), 1e-4), pw) * (pw + 2.) / 8. * (.04 + .96 * pow(1. - clamp(dot(V, Hh), 0., 1.), 5.)); }
      return E; }
    // between the shelves one row of lamps; in the open, round the desk and at either end, the two nearest rows run into each other
    vec3 lampLight(vec3 P, vec3 N, vec3 V, float rough, out vec3 glint){ glint = vec3(0.); float dx = P.x - uC, ax = aisle(dx);
      float q = (abs(dx) - 4.6) / 4.3, e = floor(q + .5), d = (q - e) * 4.3, bx = 4.6 + 4.3 * e, open = max(step(bx, 10.) * smoothstep(-1127., -1123., P.z), max(smoothstep(-1112.8, -1111.2, P.z), smoothstep(-1208.5, -1211., P.z)));
      float own = e < 0. || bx > 31. ? 1. : mix(1., .5 + .5 * smoothstep(0., 2.15, abs(d)), open);
      vec3 E = lampRow(ax, own, P, N, V, rough, glint); if (own < 1.) E += lampRow(aisle(sign(dx) * (bx - sign(d) * .5)), 1. - own, P, N, V, rough, glint); return E; }
    // the banker's lamps on the side tables: a small bright pool, the table's own shadow round its feet, and a little into the shelves beside it
    float tabLvl(int i){ return lvl(float(i) + 50., 3.); }
    vec3 tabLight(vec3 P, vec3 N){ vec3 E = vec3(0.); for (int i = 0; i < ${TABLES.length}; i++) { vec3 L = uTab[i] - P; float d2 = dot(L, L); if (d2 > 25.) continue; float dy = L.y, r = length(L.xz); L /= sqrt(d2);
        float top = dy > ${(TAB.l + .03).toFixed(3)} ? smoothstep(.2, .42, r * ${TAB.l.toFixed(3)} / dy) : 1.;
        E += vec3(1., .74, .42) * tabLvl(i) * smoothstep(25., 6., d2) * (top * smoothstep(.12, .8, L.y) * 1.3 * max(dot(N, L) * .9 + .1, 0.) / (d2 + .2) + .16 / (d2 + .5)); } return E; }
    // how far a spot on the floor is from the foot of a shelf (big in the open), and 0 to 1, how much it is walked on: the middle of the aisles, the cross aisles, round the desk
    float foot(vec3 P){ float dx = abs(P.x - uC), q = dx < 4.6 ? 4.6 - dx : dx > 30.4 ? dx - 30.4 : abs(fract((dx - 4.6) / 4.3 + .5) - .5) * 4.3, m = mod(-1112. - P.z, 14.4), run = smoothstep(-.1, .5, m) * smoothstep(12.1, 11.5, m) * step(-1210.4, P.z) * step(P.z, -1112.);
      if (P.z > -1125. && dx < 11.05) run = 0.; return mix(3., q, run); }
    float walk(vec3 P){ float dx = abs(P.x - uC), m = mod(-1112. - P.z, 14.4), a = dx < 4.6 ? smoothstep(4., 1.4, dx) : smoothstep(1.5, .3, abs(dx - abs(aisle(P.x - uC)))) * .85; a = max(a, smoothstep(1.5, .3, abs(m - 13.2)) * .9);
      a = mix(a, smoothstep(11.5, 3., length(vec2(dx, (P.z + 1116.) * .9))), smoothstep(-1127., -1123., P.z) * smoothstep(13., 10., dx)); a *= smoothstep(35.5, 33.5, dx);
      return clamp(a * 1.35 - .55 * (vn1(P.xz * .55) * .65 + vn1(P.xz * 2.3) * .35), 0., 1.); }`;
  // lit: how strongly the lamps show on it; floor: what is left of it for the desk's lamps before they are on
  function reveal(m, lit = 1, floor = .04){
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, {uLit: {value: lit}, uFloor: {value: floor}});
      sh.vertexShader = 'varying vec3 vVW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vVW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
        #else
          vVW = (modelMatrix * vec4(transformed, 1.)).xyz;
        #endif`);
      sh.fragmentShader = `uniform float uLit, uFloor; varying vec3 vVW; ${LAMPS_GLSL}\n` + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float rv = woke(vVW); vec3 whole = diffuseColor.rgb; diffuseColor.rgb *= mix(uFloor, 1., rv);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec3 glint = vec3(0.), wN = inverseTransformDirection(normal, viewMatrix), lE = lampLight(vVW, wN, normalize(cameraPosition - vVW), roughnessFactor, glint);
          if (vVW.y < .62) lE *= .22 + .78 * smoothstep(.35, 1.5, foot(vVW));   // the shelves shade the floor along their feet
          lE += tabLight(vVW, wN);
          totalEmissiveRadiance += (whole * lE + glint * (1. - roughnessFactor)) * uLit;`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.indirectDiffuse *= vec3(1.05, .74, .5);   // the Music Room's sky light is blue; in here everything the lamps miss is brown`)
        .replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.021, .0132, .0068) * smoothstep(.5, 9., uS), haze(distance(cameraPosition, vVW)));   // the air: dark, warm dust. it brightens for the whole room at once, or what is lit would stand cut out against what is not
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
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (.5 - wn.b) * .5 + .3 * gap + .12 * (lh1(vec2(id, 2.)) - .5), .12, 1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 t = (wn.xy - .5) * .9 * smoothstep(.02, .002, px); float s = uPw.x > 0. ? 0. : smoothstep(.014, 0., eg); vec3 q = eu * (t.x + lean) + ev * t.y; if (hu - abs(fu) < hv - abs(fv)) q += eu * sign(fu) * s * .8; else q += ev * sign(fv) * s * .8;
            normal = normalize(normal + (viewMatrix * vec4(q, 0.)).xyz); }`); };
    m.customProgramCacheKey = () => 'vault-timber'; return m; }

  // the floor (owner, 2026-12-22): the same planks, darker, with open grain, a bevel worn into every seam, two nails at each end, and a finish that tells where people walk:
  // polished down the middle of the aisles and round the desk (roughness .35), under dust along the shelves and in the corners (.7)
  function planks(m, pw, len){ const base = m.onBeforeCompile; m.onBeforeCompile = sh => { base(sh);
      sh.fragmentShader = sh.fragmentShader.replace('float rv = woke', `float wk = walk(vVW), dust = 1. - wk, bA = (fu + hu) / ${pw.toFixed(3)}, bN = floor(bA), bB = (fv + hv) / ${len.toFixed(2)} + lh1(vec2(bN, vId)), sx = (fract(bA) - .5) * ${pw.toFixed(3)}, sy = (fract(bB) - .5) * ${len.toFixed(2)}, near = smoothstep(.006, .0012, px);   // sx, sy: from the middle of this plank
          float pore = smoothstep(.62, .95, vn1(vec2(fu * 420., fv * 9. + id * 50.)) * .7 + vn1(vec2(fu * 170. + 9., fv * 3.)) * .3) * near, cloud = vn1(vVW.xz * .9) * .6 + vn1(vVW.xz * 3.7) * .4;
          float gl = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = max(mix(vec3(gl), diffuseColor.rgb, .92) * vec3(.9, 1., 1.02), 0.) * (1. - .45 * pore) * mix(.82, 1.12, cloud) * (1. + 1.3 * (wn.b - .5) * smoothstep(.03, .004, px));
          float hd = length(vec2(abs(sx) - ${(pw * .3).toFixed(3)}, abs(sy) - ${(len / 2 - .035).toFixed(3)})), nail = smoothstep(.0042, .003, hd) * near; diffuseColor.rgb *= 1. - .75 * nail - .3 * smoothstep(.011, .004, hd) * near;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105, .082, .058), dust * .3 * (.45 + .55 * cloud)) * (1. - .22 * wk * (1. - cloud));
          float rv = woke`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat rfl = mix(.7, .35, wk) + (.5 - wn.b) * .22 + .3 * gap + .08 * (lh1(vec2(id, 2.)) - .5) + .1 * pore - .2 * nail;')
        .replace('#include <normal_fragment_maps>', `roughnessFactor = clamp(rfl + .12 * smoothstep(.004, .03, px), .28, .95);   // what is too fine to see is rougher instead
          { float ex = ${(pw / 2).toFixed(3)} - abs(sx), ey = ${(len / 2).toFixed(3)} - abs(sy), k = smoothstep(.012, .002, px); normal = normalize(normal + (viewMatrix * vec4(eu * sign(sx) * smoothstep(.007, .0, ex) * .3 * k + ev * sign(sy) * smoothstep(.006, .0, ey) * .3 * k, 0.)).xyz); }
          #include <normal_fragment_maps>`)
        .replace('+ glint * (1. - roughnessFactor)', '+ glint * vec3(1.25, .78, .40) * (1. - roughnessFactor) * (1. - .9 * gap)')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.directSpecular *= vec3(1.15, .86, .56) * (1. - .9 * gap);   // old varnish: what it gives back is amber, and nothing comes back out of a seam`); };
    m.customProgramCacheKey = () => 'vault-floor'; return m; }

  // ---------- the shell ----------
  const steelM = reveal(new THREE.MeshStandardMaterial({color: '#2b2a28', roughness: .5, metalness: .5, envMapIntensity: .1}), .8);
  const MAT = {conc: reveal(new THREE.MeshStandardMaterial({color: '#3a3d42', roughness: .9, metalness: 0, envMapIntensity: .05}), .55),   // the tunnel beyond the far door
    floor: planks(timber('#8f7a56', .5, 1.25, .3, .17, 2.7), .17, 2.7), wall: timber('#a8987a', .72, 1.1, .04, .24, 9, 1), ceil: timber('#8f8268', .75, 1.6, .04, .26, 4), trim: timber('#8c7c60', .55, 1.1), shelf: timber('#b8a884', .55, 1.05), steel: steelM};
  const boxes = Object.fromEntries(Object.keys(MAT).map(k => [k, []]));
  const bx = (m, x0, x1, y0, y1, z0, z1) => boxes[m].push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]);
  bx('floor', X(-XW - 1), X(XW + 1), .2, Y0, ZW - 1.2, ZE); bx('floor', X(-2.2), X(2.2), .2, Y0, ZE, ZE - TL);
  for (const s of [-1, 1]) {
    bx('wall', X(s * DOOR.hw), X(s * (XW + 1)), .2, H + 1, ZW - 1.2, ZI);                  // the front wall, open on the door
    bx('wall', X(s * XW), X(s * (XW + 1)), .2, H + 1, ZI, ZE);                              // side walls
    bx('wall', X(s * 2.2), X(s * (XW + 1)), .2, H + 1, ZE, ZE - 1);                         // the far wall, open on the far door
    bx('conc', X(s * 2.2), X(s * 3.2), .2, 7, ZE - 1, ZE - TL);                             // the far door's tunnel
  }
  bx('wall', X(-DOOR.hw), X(DOOR.hw), DOOR.top, H + 1, ZW - 1.2, ZI);
  bx('wall', X(-2.2), X(2.2), 6.6, H + 1, ZE, ZE - 1); bx('conc', X(-3.2), X(3.2), 7, 8, ZE - 1, ZE - TL);
  bx('ceil', X(-XW - 1), X(XW + 1), H, H + 1, ZI, ZE);                                       // ceiling, on timber beams
  for (let k = 0; k < 15; k++) bx('trim', X(-XW), X(XW), H - .42, H, ZI - .4 - k * 7.2 + .17, ZI - .4 - k * 7.2 - .17);
  // the panelling: skirting, a rail at the waist and one high up, stiles between, a cornice; round both doors a deep frame
  { const run = (a, b, put) => { const n = Math.max(1, Math.round(Math.abs(b - a) / 1.7)); for (const [y0, y1, d] of [[Y0, Y0 + .3, .07], [Y0 + 1.15, Y0 + 1.31, .06], [Y0 + 5.2, Y0 + 5.36, .06], [Y0 + 9, Y0 + 9.16, .06], [H - .62, H - .42, .13]]) put(a, b, y0, y1, d); for (let i = 0; i <= n; i++) { const c = a + (b - a) * i / n; put(c - .07, c + .07, Y0 + .3, H - .62, .045); } };
    for (const s of [-1, 1]) { run(ZI, ZE, (a, b, y0, y1, d) => bx('trim', X(s * XW), X(s * (XW - d)), y0, y1, a, b));
      run(s * (DOOR.hw + .2), s * XW, (a, b, y0, y1, d) => bx('trim', X(a), X(b), y0, y1, ZI, ZI - d)); run(s * 2.55, s * XW, (a, b, y0, y1, d) => bx('trim', X(a), X(b), y0, y1, ZE, ZE + d));
      bx('trim', X(s * DOOR.hw), X(s * (DOOR.hw + .26)), Y0, DOOR.top + .26, ZI, ZI - .11); bx('trim', X(s * 2.2), X(s * 2.55), Y0, 6.95, ZE, ZE + .16); }
    bx('trim', X(-DOOR.hw), X(DOOR.hw), DOOR.top, DOOR.top + .26, ZI, ZI - .11); bx('trim', X(-2.2), X(2.2), 6.6, 6.95, ZE, ZE + .16); }
  const unitBox = new THREE.BoxGeometry(1, 1, 1), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V3(), _p = V3();

  // ---------- the stacks (owner's reference, 2026-12-21: a records room choked with paper): timber shelves on black steel, fourteen rows, double-faced, seven blocks of
  // three bays each, every shelf packed with piles of old files. a pile is one or two boxes wearing a pile rendered in Blender (assets/blender/archive.py),
  // alpha round its edge, each a little askew. more stand on the floor along the shelves and on top of them
  const ROW = k => 4.6 + 4.3 * k, ROWS = []; for (let k = 0; k < 7; k++) for (const s of [-1, 1]) ROWS.push(s * ROW(k)); ROWS.sort((a, b) => a - b);
  const BLOCKS = [0, 1, 2, 3, 4, 5, 6].map(b => [-1112 - b * 14.4, -1112 - b * 14.4 - 12]), UNIT = {len: 4, h: 9.6, d: .9, lv: 12}, LV = UNIT.h / UNIT.lv, has = (dx, b) => b > 0 || Math.abs(dx) > 9;   // the four middle rows start behind the desk: it stands in a clearing 26 m wide
  const secOf = (dx, z) => String.fromCharCode(65 + ROWS.findIndex(r => Math.abs(r - dx) < .1)) + (1 + BLOCKS.findIndex(([a, b]) => z <= a && z >= b));   // row letter, left to right; block number, from the desk
  // where the photographs are: one in each part of the archive, at eye height, in a clutch of folders between the piles
  const FOLD = [{row: ROW(2), face: -1, z: -1131.3, lv: 1}, {row: -ROW(4), face: 1, z: -1146.2, lv: 2}, {row: ROW(5), face: -1, z: -1161.7, lv: 1}, {row: -ROW(2), face: -1, z: -1176.4, lv: 1}];
  const RR = rng(5), _c = new THREE.Color(), RAISE = .035;
  // folders stand in many other gaps too, with nothing but paper in them, so the four do not give themselves away (owner, 2026-12-21: "the images feel too obvious")
  const CLUTCH = [...FOLD]; for (let tries = 0; CLUTCH.length < 104 && tries < 1500; tries++) { const [z0] = BLOCKS[RR() * BLOCKS.length | 0], c = {row: ROWS[RR() * 14 | 0], face: RR() < .5 ? -1 : 1, z: z0 - 4 * (RR() * 3 | 0) - 2 + (RR() - .5) * 1.9, lv: RR() * 4 | 0};
    if (has(c.row, BLOCKS.findIndex(q => q[0] === z0)) && !CLUTCH.some(o => o.row === c.row && o.face === c.face && Math.abs(o.z - c.z) < 1.3)) CLUTCH.push(c); }
  for (const dx of ROWS) BLOCKS.forEach(([z0, z1], b) => { if (!has(dx, b)) return; const e = UNIT.d / 2, x = X(dx), top = Y0 + UNIT.h;
    for (let u = 0; u < 3; u++) { const a = z0 - UNIT.len * u, c = a - UNIT.len; for (let l = 0; l <= UNIT.lv; l++) bx('shelf', x - e, x + e, Y0 + l * LV, Y0 + l * LV + RAISE, a, c); bx('shelf', x - .012, x + .012, Y0, top, a, c); }
    for (const z of [z0 - .02, z1 + .02]) { bx('shelf', x - e + .03, x + e - .03, Y0, top + .1, z - .025, z + .025); bx('shelf', x - e - .02, x + e + .02, top + .1, top + .16, z - .05, z + .05); }   // the blocks' ends, boarded and capped
    for (let u = 0; u <= 3; u++) for (const s of [-1, 1]) bx('steel', x + s * e - .022, x + s * e + .022, Y0, top + .12, z0 - UNIT.len * u - .026, z0 - UNIT.len * u + .026);   // the uprights
    for (const s of [-1, 1]) for (const l of [3, 6, 9]) bx('steel', x + s * (e + .024), x + s * (e + .036), Y0 + l * LV - .012, Y0 + l * LV + .022, z0, z1); });
  // the ladders lean on the shelves away from the photographs; the trolleys wait at the cross aisles
  const LADDERS = [[0, 1, -1, -1131], [2, 1, -1, -1119.5], [1, -1, 1, -1142.3], [3, -1, 1, -1133], [3, 1, -1, -1151], [0, -1, 1, -1158.5], [4, 1, 1, -1121], [0, 1, 1, -1175], [1, 1, -1, -1190], [0, -1, 1, -1203],
    [2, -1, 1, -1121.6], [0, -1, 1, -1136], [0, 1, -1, -1161], [1, 1, 1, -1136.6], [5, -1, -1, -1149], [2, 1, 1, -1192]].map(([k, s, face, z]) => ({row: s * ROW(k), face, z})), CARTS = [{dx: 6, z: -1125.2}, {dx: -9.2, z: -1139.6}, {dx: 13.2, z: -1168.4}, {dx: -2.0, z: -1125.4}];
  // each ladder hangs from a brass rail that runs the length of its block
  const RAILS = []; for (const q of LADDERS) { const [z0, z1] = BLOCKS.find(b => q.z < b[0] && q.z > b[1]); if (!RAILS.some(r => r.row === q.row && r.face === q.face && r.z0 === z0)) RAILS.push({...q, z0, z1}); }
  for (const r of RAILS) for (let k = 0; k <= 6; k++) { const z = r.z0 - .1 - k * 1.966, x = X(r.row); bx('steel', x + r.face * UNIT.d / 2, x + r.face * (UNIT.d / 2 + .05), Y0 + 3.4, Y0 + 3.425, z - .012, z + .012); }
  // boxes and bundles set down along the shelves (owner, 2026-12-22): never by a photograph, a ladder or a table. they stay inside the shelves' own solid strip
  const R2 = rng(41), by = (L, row, face, z, m) => L.some(q => q.row === row && q.face === face && Math.abs(q.z - z) < m), CLUMP = [];
  for (const dx of ROWS) BLOCKS.forEach(([z0], b) => { for (const face of [-1, 1]) for (let u = 0; u < 3; u++) { const z = z0 - 4 * u - .8 - 2.4 * R2(); if (R2() < .17 && has(dx, b) && !by(FOLD, dx, face, z, 1.7) && !by(LADDERS, dx, face, z, 1) && !by(TABLES, dx, face, z, 1.1)) CLUMP.push({row: dx, face, z}); } });
  // the pendants' rods stop 2.1 m up: the ceiling is higher
  for (const [dx, z] of HANG) bx('steel', X(dx) - .009, X(dx) + .009, LAMP.y + 2.05, H, z - .009, z + .009);
  bx('steel', X(.3) - .016, X(.3) + .016, Y0 + 7.1, H, DESK.z + .9 - .016, DESK.z + .9 + .016);   // and the desk's own
  for (const k in boxes) { const L = boxes[k], im = new THREE.InstancedMesh(unitBox, MAT[k], L.length);
    L.forEach((b, i) => im.setMatrixAt(i, _m.compose(_p.set(b[0], b[1], b[2]), _q, _s.set(b[3], b[4], b[5]))));
    im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); }
  const PH = [.62, .78, .55, .70, .81, .48, .66, .74, .58, .80, .69, .52, .76, .64, .72];   // the piles' heights in the sheet (archive.py's HEIGHTS)
  const sheetT = await new THREE.TextureLoader().loadAsync(new URL('../../assets/vault/piles.webp', import.meta.url).href); sheetT.colorSpace = THREE.SRGBColorSpace; sheetT.anisotropy = 8;
  const pileM = reveal(new THREE.MeshStandardMaterial({color: '#ffffff', map: sheetT, roughness: .95, metalness: 0, envMapIntensity: .03, alphaTest: .5}), 1.25);
  { const base = pileM.onBeforeCompile; pileM.onBeforeCompile = sh => { base(sh);
      sh.vertexShader = 'attribute vec4 aC;\nvarying float vDk;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        vMapUv = normal.y > .5 ? vec2(.89, .52) + uv * vec2(.1, .3) : vec2((aC.x + (abs(normal.x) > .5 ? .15 + .7 * uv.x : uv.x)) / 8., (aC.y + mix(aC.z, aC.w, uv.y)) / 2.);
        vDk = normal.y > .5 ? 1. : 1. - .45 * smoothstep(0., .4, -position.z);`);   // darker into the shelf
      sh.fragmentShader = 'varying float vDk;\n' + sh.fragmentShader.replace('float rv = woke', `{ float g = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(vec3(g) * vec3(1.12, .98, .78), diffuseColor.rgb, .8) * vDk; }
          { float sy = fract((vVW.y - .6) / ${LV.toFixed(2)}); diffuseColor.rgb *= 1. - .5 * smoothstep(.55, 1., sy) * step(vVW.y, 10.15); }   // under the next shelf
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
      sh.fragmentShader = 'varying float vDk;\n' + sh.fragmentShader.replace('float rv = woke', `diffuseColor.rgb *= vDk * (1. - .5 * smoothstep(.62, 1., fract((vVW.y - .6) / ${LV.toFixed(2)})) * step(vVW.y, 10.15));
          float rv = woke`); }; fileM.customProgramCacheKey = () => 'vault-file'; }
  const fileG = new THREE.BoxGeometry(1, 1, 1); fileG.translate(0, .5, -.5); fileG.setIndex([...fileG.index.array].filter((_, i) => (i / 6 | 0) !== 3));   // no underside
  const ay = new THREE.Vector3(0, 1, 0), az = new THREE.Vector3(0, 0, 1), pq = new THREE.Quaternion();
  const BIND = [[1, 1, 1], [1, .97, .9], [1.02, .8, .7], [.8, .92, .84], [.78, .84, .98], [.72, .68, .62], [1.14, 1.04, .84]];   // what the cloth has been dyed or faded to
  for (let b = 0; b < BLOCKS.length; b++) for (const side of [-1, 1]) {   // a mesh for each half block, so the ones behind you are culled
    const mats = [], cell = [], fm = [], fu = [], fc = [];
    const put1 = (dx, y, z, face, w, h, d, out, yaw, u, roll = 0, tint = null) => { fm.push(new THREE.Matrix4().compose(_p.set(X(dx) + face * out, y, z), pq.setFromAxisAngle(ay, face * Math.PI / 2 + yaw).multiply(_q.setFromAxisAngle(az, roll)), _s.set(w, h, d))); _q.identity(); fu.push(...u); fc.push(tint); };
    // a run of files, a to e along the shelf (owner, 2026-12-22: "so the shelves don't look copy-pasted"): each its own height, width and depth, mostly in one binding, bought together;
    // here and there one is out, and what stood beside it has slumped against its neighbour
    const run = (dx, y, a, e, face, clear) => { const cloth = RR() * 8 | 0, tint = BIND[RR() * BIND.length | 0], tall = .56 + .07 * RR();
      const one = (z, w, h, lean, lift) => { if (!clear(z, w)) return; const own = RR() < .62, v = own ? cloth + 8 * (RR() * 4 | 0) : RR() * 32 | 0, q = own ? tint : BIND[RR() * BIND.length | 0], l = .66 + .46 * RR();
        put1(dx, y + lift, z, face, w, h, .31, UNIT.d / 2 - .02 - .075 * RR() * RR(), (RR() - .5) * .04, [(v % 16) / 16, (v / 16 | 0) / 3, 1 / 16, 1 / 3], face * lean + (lean ? 0 : (RR() - .5) * .012), q.map(c => c * l)); };
      const W = () => .09 + .05 * RR(), T = () => RR() < .08 ? .47 + .05 * RR() : Math.min(.7, tall + .1 * RR() * RR());
      for (let z = a - .01, w; z - (w = W()) > e;) { if (RR() > .035) { one(z - w / 2, w, T(), 0, 0); z -= w + .003; continue; }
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
        // each bay keeps to one kind of thing for a few shelves, as people do: files, cartons, or bare piles
        for (let u = 0; u < 3; u++) { let kind = 0; for (let l = 0; l <= UNIT.lv; l++) { if (l === 0 || l === UNIT.lv || RR() < .4) { const q = RR(); kind = l > 8 ? (q < .5 ? 1 : 2) : q < .56 ? 0 : q < .78 ? 1 : 2; }   // above the lamps, cartons and piles only
          const a = z0 - UNIT.len * u - .06, e = a - UNIT.len + .12, y = Y0 + l * LV + RAISE, clear = (z, w) => !gaps.some(f => f.lv === l && Math.abs(f.z - z) < .28 + w / 2);
          if (kind === 0) run(dx, y, a, e, face, clear);
          else if (kind === 1) { for (let z = a - .25; z > e + .22; z -= .485) if (RR() > (l === UNIT.lv ? .45 : .05) && clear(z, .46)) carton(dx, y, z, face, UNIT.d / 2 - .02 - .04 * RR()); }
          else for (let z = a - .2; z > e + .18; z -= .375 + RR() * .03) if (RR() > (l === UNIT.lv ? .45 : .03) && clear(z, .4)) pile(dx, y, z, face, .95 + RR() * .12, .8 + RR() * .14, UNIT.d / 2 - .02 + (RR() - .5) * .1); } }
        for (let z = z0 - .3; z > z1 + .3; z -= .46) if (RR() < .2 && !gaps.some(f => FOLD.includes(f) && Math.abs(f.z - z) < .9) && !by(LADDERS, dx, face, z, .7) && !by(TABLES, dx, face, z, .8) && !by(CLUMP, dx, face, z, .75)) { if (RR() < .3) carton(dx, Y0, z, face, UNIT.d / 2 + .37); else pile(dx, Y0, z, face, 1.05, .4 + RR() * .8, UNIT.d / 2 + .34 + (RR() - .5) * .06); } } }   // on the floor
    if (b === 0 && side === 1) for (const [x, y, z, face, yaw, k] of [[-2.68, 0, .9, 1, -.12, 2], [-2.98, 0, 1.36, 1, -.5, 0], [-2.5, 0, -1.4, 1, .2, 1]])   // cartons brought up to the desk
      put1(x, Y0 + y, DESK.z + z, face, .46, .66, .34, 0, yaw, [(.48 * k + .012) / 1.92, 2 / 3, .456 / 1.92, 1 / 3]);
    if (b === 0 && side === 1) for (const q of CARTS) for (const [y, z, k] of [[.214, .22, 1], [.634, -.24, 1], [.214, -.25, 0], [.634, .24, 0]]) k ? carton(q.dx, Y0 + y, q.z + z, 1, .17) : pile(q.dx, Y0 + y, q.z + z, 1, .95, .55, .17);
    { const g = new THREE.BufferGeometry(); for (const k in fileG.attributes) g.setAttribute(k, fileG.attributes[k]); g.setIndex(fileG.index); g.setAttribute('aU', new THREE.InstancedBufferAttribute(new Float32Array(fu), 4));
      const im = new THREE.InstancedMesh(g, fileM, fm.length); fm.forEach((M, i) => { im.setMatrixAt(i, M); const v = .7 + .42 * RR(); im.setColorAt(i, fc[i] ? _c.setRGB(...fc[i]) : _c.setRGB(v, v * (.93 + .07 * RR()), v * (.8 + .18 * RR()))); }); im.computeBoundingSphere(); G.add(im); }
    const g = new THREE.BufferGeometry(); for (const k in pileG.attributes) g.setAttribute(k, pileG.attributes[k]); g.setIndex(pileG.index); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(cell), 4));
    const im = new THREE.InstancedMesh(g, pileM, mats.length); mats.forEach((M, i) => { im.setMatrixAt(i, M); const v = .72 + .5 * RR(), w = RR(); im.setColorAt(i, _c.setRGB(v, v * (.97 - .1 * w), v * (.93 - .28 * w * w))); }); im.computeBoundingSphere(); G.add(im); }
  // a plate at both ends of every block: the row's letter, the block's number
  { const T = canvasTex(1792, 896, g => { g.fillStyle = '#c9c0a8'; g.fillRect(0, 0, 1792, 896); g.fillStyle = '#23211d'; g.textAlign = 'center'; g.font = '700 74px ui-monospace, Consolas, monospace';
      for (let r = 0; r < 14; r++) for (let b = 0; b < 7; b++) { g.fillText(String.fromCharCode(65 + r) + (b + 1), r * 128 + 64, b * 128 + 90); g.lineWidth = 3; g.strokeStyle = '#6d6654'; g.strokeRect(r * 128 + 5, b * 128 + 5, 118, 118); } });
    const P = [], UVs = [], I = []; ROWS.forEach((dx, r) => BLOCKS.forEach(([z0, z1], b) => { if (has(dx, b)) for (const e of [1, -1]) { const k = P.length / 3, z = e > 0 ? z0 + .01 : z1 - .01, x = X(dx), y = Y0 + 2.2, h = .15;
      P.push(x - e * h, y - h, z, x + e * h, y - h, z, x + e * h, y + h, z, x - e * h, y + h, z); const u = r / 14, v = 1 - (b + 1) / 7; UVs.push(u, v, u + 1 / 14, v, u + 1 / 14, v + 1 / 7, u, v + 1 / 7); I.push(k, k + 1, k + 2, k, k + 2, k + 3); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2)); g.setIndex(I); g.computeVertexNormals();
    G.add(new THREE.Mesh(g, reveal(new THREE.MeshStandardMaterial({map: T, roughness: .8}), 1.6))); }
  // ---------- the office: a library's reading table, after the one in Se7en (owner brief 2026-12-21; models: assets/blender/office.py) ----------
  // two brass banker's lamps with green glass, and over them a big enamel pendant: one warm pool in the dark, before and after the archive wakes
  const TOP = Y0 + .76, LAMPS = [[-1.0, -.22], [1.34, -.3]];
  const PEND = V3(DESK.x + .3, Y0 + 3.7, DESK.z + .9), lamp = new THREE.SpotLight('#ffd6a2', 0, 0, 1.12, .75, 2); lamp.position.copy(PEND); lamp.target.position.set(PEND.x, Y0, PEND.z); S.add(lamp, lamp.target);
  const deskL = LAMPS.map(([x, z]) => { const L = new THREE.SpotLight('#ffd08c', 0, 1.9, 1.3, .8, 2); L.position.set(DESK.x + x, TOP + .335, DESK.z + z); L.target.position.set(DESK.x + x, TOP, DESK.z + z); S.add(L, L.target); return L; });
  // nothing here moves, so each of the three draws its shadows once, when the door opens (update), and never again
  for (const L of [lamp, ...deskL]) { L.castShadow = true; L.shadow.autoUpdate = false; L.shadow.mapSize.set(L === lamp ? 2048 : 1024, L === lamp ? 2048 : 1024); L.shadow.camera.near = L === lamp ? 1 : .03; L.shadow.camera.far = L === lamp ? 9 : 2.4; L.shadow.bias = L === lamp ? -.0004 : -.004; L.shadow.normalBias = L === lamp ? .012 : .003; }
  const furnM = reveal(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .6, metalness: .1, envMapIntensity: .2}), .9, 1);
  const furn = [];   // [x, y0, y1, z, w, d, colour]
  const fb = (x, y0, y1, z, w, d, col) => furn.push([x, y0, y1, z, w, d, col]);
  fb(-3.4, 0, 1.32, -1.3, .48, .62, '#3d3f3c');                                                                             // a filing cabinet
  for (let d = 0; d < 4; d++) fb(-3.4, .12 + d * .31, .14 + d * .31, -.98, .2, .02, '#8f8568');
  const furnIM = new THREE.InstancedMesh(unitBox, furnM, furn.length);
  furn.forEach(([x, y0, y1, z, w, d, col], i) => { furnIM.setMatrixAt(i, _m.compose(_p.set(DESK.x + x, Y0 + (y0 + y1) / 2, DESK.z + z), _q, _s.set(w, y1 - y0, d))); furnIM.setColorAt(i, _c.set(col)); });
  furnIM.castShadow = furnIM.receiveShadow = true; furnIM.computeBoundingSphere(); G.add(furnIM);
  // the furniture's timber (owner, 2026-12-21: "rework the table overall, the feelings of it"): the same walnut as the room, cut for each face, under old varnish. across: the grain lies
  // across the piece (drawers, rails, the top's long boards) instead of up it
  const N2 = `varying vec3 vLP, vLN;
        float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float wn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1., 0.)), f.x), mix(wh(i + vec2(0., 1.)), wh(i + 1.), f.x), f.y); }
        // thirty years of the same work on the desk's top: x rubbed pale, y stained dark
        vec2 worn(vec2 q){ float wear = 0., wet = 0.;
          for (int i = 0; i < 9; i++) { float f = float(i); vec2 c = vec2(wh(vec2(f, 1.)) * 2.9 - 1.45, wh(vec2(f, 2.)) * .94 - .47); float r = length(q - c), a = atan(q.y - c.y, q.x - c.x);
            wet += (smoothstep(.004, .0012, abs(r - .036 - .003 * wh(vec2(f, 5.)))) + .22 * smoothstep(.036, .03, r)) * smoothstep(.2, .55, wn2(vec2(a * 1.7 + f * 9., f))) * .7; }          // cup rings
          for (int i = 0; i < 4; i++) { float f = float(i) * 1.571 + .35, cs = cos(f), sn = sin(f); vec2 r = mat2(cs, sn, -sn, cs) * q; wear += smoothstep(.9, .97, wn2(vec2(r.x * 2.2 + f * 7., r.y * 260.))) * smoothstep(.5, .85, wn2(r * vec2(3., 14.) + f * 3.)) * .5; }
          wear += smoothstep(.035 + .05 * wn2(q * 9.), 0., min(1.6 - abs(q.x), .575 - abs(q.y))) * (.35 + .65 * wn2(q * 31.));
          for (int i = 0; i < 5; i++) { float f = float(i); vec2 d = q - vec2(.16 + wh(vec2(f, 7.)) * .5 - .2, -.05 + wh(vec2(f, 8.)) * .3); float an = wh(vec2(f, 9.)) * 3.1; d = vec2(d.x * cos(an) + d.y * sin(an), d.y * cos(an) - d.x * sin(an)); wet += 1.4 * smoothstep(1., .3, length(d / vec2(.016, .0055))); }   // cigarette burns
          wet += 1.5 * smoothstep(.034, .026, length(q - vec2(-.2, -.2)) + .02 * wn2(q * 60.)) + 1.5 * smoothstep(.007, .004, length(q - vec2(-.155, -.16)));                                       // ink
          return clamp(vec2(wear, wet), 0., 1.4); }\n`;
  const local = (m, key, head, colour, rough, more = '') => { const base = m.onBeforeCompile; m.onBeforeCompile = sh => { base(sh); Object.assign(sh.uniforms, {tW: {value: woodT}, tWn: {value: woodN}});
      sh.vertexShader = 'varying vec3 vLP, vLN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position; vLN = normal;');
      sh.fragmentShader = 'uniform sampler2D tW, tWn;\n' + N2 + head + sh.fragmentShader.replace('float rv = woke', colour + '\nfloat rv = woke').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + more); };
    m.customProgramCacheKey = () => 'vault-local-' + key; return m; };
  const wood = (across, o = 9) => local(reveal(new THREE.MeshStandardMaterial({color: '#e6d6b4', roughness: .34, metalness: 0, envMapIntensity: .3}), .5, 1), 'wood' + across + (o === 9 ? '' : 's'), '', `
          vec3 wa = abs(vLN); bool lid = wa.y > .6; vec2 wp = lid ? (abs(vLP.x) > 1.172 && abs(vLP.z) < .402 && vLP.y > .7 ? vLP.xz : vLP.zx) : wa.z > .6 ? vLP.${across ? 'yx' : 'xy'} : vLP.${across ? 'yz' : 'zy'};   // x across the grain, y along it
          vec2 wuv = wp * vec2(1.7, .42) + (lid ? vec2(.31, .7) : wa.z > .6 ? vec2(.05, .2) : vec2(.62, .4)) + .37 * floor(vLP.x * .62 + ${o.toFixed(1)}); vec4 wt = texture2D(tWn, wuv); vec2 use = lid && vLP.y > .7 ? worn(vLP.xz) : vec2(0.);
          diffuseColor.rgb *= mix(textureLod(tW, wuv, 7.).rgb, texture2D(tW, wuv).rgb, .8) * vec3(.94, 1., .98); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .135, .066), clamp(use.x, 0., 1.) * .5) * (1. - .6 * min(use.y, 1.));`,
    'roughnessFactor = clamp(roughnessFactor + (.5 - wt.b) * .4 + .3 * use.x + .10 * wn2(vLP.xz * 3. + vLP.y), .15, 1.);',
    '{ vec2 t = (wt.xy - .5) * .5; vec3 eu = lid ? vec3(0., 0., t.x) : vec3(0., t.x, 0.); normal = normalize(normal + (viewMatrix * vec4(eu, 0.)).xyz); }');
  const woodM = wood(0), woodH = wood(1);
  // the leather: bottle green, its pores, dull where sleeves have been, two gilt lines tooled inside the bead
  const leather = local(reveal(new THREE.MeshStandardMaterial({color: '#20382b', roughness: .5, metalness: 0, envMapIntensity: .25}), .6, 1), 'leather', '', `
          vec2 q = vLP.xz, use = worn(q); float px = fwidth(q.x) + fwidth(q.y), pore = mix(.5, wn2(q * 900.), smoothstep(.0016, .0004, px)), cloud = wn2(q * 3.1) * .6 + wn2(q * 11.) * .4, rub = smoothstep(.42, .72, cloud + .35 * smoothstep(.35, 0., length((q - vec2(.0, .2)) / vec2(1.7, .8))));
          vec2 e = vec2(1.17, .40) - abs(q); float in1 = min(e.x, e.y), gilt = smoothstep(.0022 + px, .0008, abs(in1 - .030)) * .9 + smoothstep(.0014 + px, .0004, abs(in1 - .040)) * .7; gilt *= .0022 / (.0022 + px * .5) * smoothstep(.12, .5, wn2(q * 23.) + .3 * wn2(q * 160.));
          diffuseColor.rgb *= (.72 + .5 * cloud) * (.86 + .28 * pore); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .098, .062), rub * .55 + .5 * use.x) * (1. - .55 * min(use.y, 1.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .40, .13), gilt * .8);`,
    'roughnessFactor = clamp(roughnessFactor + .22 * rub - .12 * pore - .15 * gilt, .2, 1.);');
  // a page of the open book: set type, in two blocks, which turns grey before it can shimmer
  const printM = local(reveal(new THREE.MeshStandardMaterial({color: '#d9ceb2', roughness: .9}), .9, 1), 'print', '', `
          if (vLN.y > .25) { vec2 q = vLP.xz; float ax = abs(q.x), row = q.y / .0082, px = fwidth(row), k = step(.024, ax) * step(ax, .198) * step(abs(q.y), .112), w = q.x / .0021, word = step(.24, wn2(vec2(w * .42 + 37. * floor(row), floor(row)))), last = step(ax, .198 - .13 * step(.82, wh(vec2(floor(row), sign(q.x)))));
            float line = mix(smoothstep(.34, .42, fract(row)) * smoothstep(.86, .78, fract(row)) * mix(word, .72, clamp(fwidth(w) * .5, 0., 1.)), .33, clamp(px * 1.3, 0., 1.)); diffuseColor.rgb *= (1. - .72 * line * k * last) * (.72 + .28 * smoothstep(0., .05, ax)); }`, '');
  // cased glass: lit from inside, so it is deepest along its crown and brightest low down, where the tube is
  const glass = lv => { const m = new THREE.MeshStandardMaterial({color: '#0a4a28', roughness: .12, emissive: '#ffffff', emissiveIntensity: lv ? 1 : 0, side: THREE.DoubleSide, envMapIntensity: lv ? .15 : .8});
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = (lv ? LAMPS_GLSL : '') + '\nvarying vec3 vLP; varying float vLv;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvLP = position; vLv = ${lv || '1.'};`);
    sh.fragmentShader = 'varying vec3 vLP; varying float vLv;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `float gk = smoothstep(.386, .306, vLP.y), gx = smoothstep(.15, .05, abs(vLP.x)), rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.);
      totalEmissiveRadiance *= vLv * mix(vec3(.003, .055, .020), vec3(.075, .42, .165), gk * gk * (.45 + .55 * gx)) * (1. - .55 * rim);`); }; m.customProgramCacheKey = () => 'vault-glass' + (lv ? 1 : 0); return m; };
  const glassN = glass(''), bulbN = new THREE.MeshBasicMaterial({color: 0, side: THREE.DoubleSide});
  const brass = reveal(new THREE.MeshStandardMaterial({color: '#b98a3e', metalness: 1, roughness: .28, envMapIntensity: 2.2}), .5, 1);
  const ldr = new GLTFLoader(), mdl = n => { const u = new URL('../../assets/models/' + n + '.glb', import.meta.url).href; return room.retry(() => ldr.loadAsync(u)); };
  const [tableG, lampG, chairG, booksG, openG, caseG, typeG, phoneG, clutterG, dossG, pendG, laddG, cartG, sideG, standG, bundleG, boxG, ledgerG] = (await Promise.all([...['table', 'lamp', 'chair', 'books', 'openbook', 'case', 'typewriter', 'phone', 'clutter', 'dossiers'].map(n => 'office_' + n), 'arch_lamp', 'arch_ladder', 'arch_cart', 'arch_table', 'arch_stand', 'arch_bundle', 'arch_box', 'arch_ledger'].map(mdl))).map(g => g.scene);
  const _e = new THREE.Euler(), at = (x, y, z, ry = 0) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(_e.set(0, ry, 0)), V3(1, 1, 1)), D = (x, z, ry = 0, y = Y0) => at(DESK.x + x, y, DESK.z + z, ry);
  const put = (g, list, mats, cast, floor = 1) => { g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; let mt = mats[o.material.name] || o.material; if (mt === o.material) { mt.envMapIntensity = .2; if (!mt.userData.lamps) { mt.userData.lamps = true; reveal(mt, .9, floor); } }
    const im = new THREE.InstancedMesh(o.geometry, mt, list.length); list.forEach((M, i) => im.setMatrixAt(i, _m.multiplyMatrices(M, o.matrixWorld))); im.castShadow = im.receiveShadow = !!cast; im.computeBoundingSphere(); G.add(im); }); };
  const W = {Wood: woodM, WoodH: woodH, Leather: leather, Brass: brass};
  put(tableG, [D(0, 0)], W, 1);
  put(lampG, LAMPS.map(([x, z]) => D(x, z, 0, TOP)), {...W, Glass: glassN, GlassIn: bulbN, Bulb: bulbN});
  put(chairG, [D(.05, -1.0, .12), D(1.15, 1.02, Math.PI - .55)], W, 1);
  put(booksG, [D(.5, -.37, .3, TOP)], W, 1);
  put(openG, [D(-.62, .2, .16, TOP)], {...W, Page: printM}, 1); put(caseG, [D(-.42, -.34, .22, TOP)], {Brass: brass}, 1);
  // what the work leaves behind (owner, 2026-12-21: "it should feel like it has been through things")
  put(typeG, [D(.88, .1, -.14, TOP)], W, 1); put(phoneG, [D(1.33, .2, -.5, TOP)], W, 1); put(clutterG, [D(.16, -.08, 0, TOP)], W, 1);
  put(dossG, [D(-1.4, .2, Math.PI / 2 + .08, TOP), D(-2.0, .55, .7), D(2.0, -.35, -.4), D(-1.9, -.7, 2.1)], W, 1);
  // the archive's own fittings (assets/blender/archive_props.py): the pendants, ladders, trolleys. a pendant's bulb and the inside of its shade glow with its light
  const uT = {value: 0};   // the clock, for what drifts
  { const AIR = '(1. - haze(distance(cameraPosition, instanceMatrix[3].xyz)))', ONE = 'aisle(instanceMatrix[3].x - uC), lampK(aisle(instanceMatrix[3].x - uC), instanceMatrix[3].z)', TABLV = `tabLvl(gl_InstanceID) * ${AIR}`;   // the far ones go under in the haze
    const glow = (r, g, b, lv = `lvl(${ONE}) * (.25 + .75 * amp(${ONE})) * ${AIR}`) => { const m = new THREE.MeshBasicMaterial({color: new THREE.Color(r, g, b), side: THREE.DoubleSide}); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = LAMPS_GLSL + '\nvarying float vLv;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvLv = ${lv} * mix(1.5, .5, smoothstep(.03, .27, length(position.xz)));`);   // the shade is brightest round the bulb
      sh.fragmentShader = 'varying float vLv;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vLv;'); }; m.customProgramCacheKey = () => 'vault-bulb' + (lv === TABLV ? 1 : lv === 'uPend' ? 2 : 0); return m; };
    const L = HANG.map(([dx, z]) => at(X(dx), LAMP.y, z));
    const brassA = reveal(new THREE.MeshStandardMaterial({color: '#a07c3c', metalness: .7, roughness: .4, envMapIntensity: .3}), .8), enamel = reveal(new THREE.MeshStandardMaterial({color: '#1d2421', roughness: .35, envMapIntensity: .2}), .8);
    put(pendG, L, {Enamel: enamel, ShadeIn: glow(.85, .46, .175), Brass: brassA, Bulb: glow(4.4, 2.5, 1.05)});
    // the dust in a lamp's light: a soft body of light, summed along the line of sight through a box that ends short of the shelves, so nothing cuts into it and it has no edge anywhere
    // (owner, 2026-12-22; before, a cone's shell, wider than the aisle). B: half width, height, half depth; r0, r1: its radius at the shade and at the floor
    const cones = (list, B, r0, r1, gain, lv) => { const g = new THREE.BoxGeometry(B[0] * 2, B[1], B[2] * 2); g.translate(0, -B[1] / 2, 0);
      const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: {...U, uB: {value: V3(...B)}, uR: {value: V3(r0, r1, gain)}},
        vertexShader: `${LAMPS_GLSL} varying vec3 vP, vO; varying float vLv; void main(){ vO = instanceMatrix[3].xyz; vP = (instanceMatrix * vec4(position, 1.)).xyz; vLv = ${lv}; gl_Position = vLv < .003 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
        fragmentShader: `uniform vec3 uB, uR; varying vec3 vP, vO; varying float vLv;
          void main(){ vec3 lo = vO - uB, hi = vO + vec3(uB.x, 0., uB.z), C = cameraPosition; if (gl_FrontFacing == (all(greaterThan(C, lo)) && all(lessThan(C, hi)))) discard;   // its near side from outside, its far side from within
            vec3 D = normalize(vP - C), a = (lo - C) / D, b = (hi - C) / D, n = min(a, b), f = max(a, b); float t0 = max(max(n.x, max(n.y, n.z)), 0.), t1 = min(f.x, min(f.y, f.z)), st = max(t1 - t0, 0.) / 12., s = 0.;
            for (int i = 0; i < 12; i++) { float t = t0 + st * (float(i) + .5); vec3 p = C + D * t - vO; float h = clamp(-p.y / uB.y, 0., 1.), r = mix(uR.x, uR.y, h);
              s += exp(-2.4 * dot(p.xz, p.xz) / (r * r)) * pow(1. - h, 1.4) / (.3 + 3.2 * h) * smoothstep(0., .05, h) * smoothstep(uB.x, uB.x * .5, abs(p.x)) * smoothstep(uB.z, uB.z * .5, abs(p.z)) * smoothstep(.3, 3., t); }
            gl_FragColor = vec4(vec3(1., .70, .38) * s * st * vLv * uR.z, 1.); }`});
      const o = new THREE.InstancedMesh(g, m, list.length); list.forEach((M, i) => o.setMatrixAt(i, M)); o.computeBoundingSphere(); o.renderOrder = 3; G.add(o); };
    cones(L, [1.62, LAMP.y - Y0, 2.6], .3, 1.9, .05, `lvl(${ONE}) * amp(${ONE}) * ${AIR}`);
    // the desk's own pendant, larger and lower, lit from the start
    const own = [new THREE.Matrix4().compose(PEND, new THREE.Quaternion(), V3(1.7, 1.7, 1.7))], DB = [3.1, PEND.y - Y0, 3.1]; put(pendG, own, {Enamel: enamel, ShadeIn: glow(1.5, .9, .4, 'uPend'), Brass: brassA, Bulb: glow(5.2, 3.5, 1.9, 'uPend')}); cones([at(PEND.x, PEND.y, PEND.z)], DB, .46, 3.0, .034, 'uPend');
    // and the dust itself, turning over slowly in that light
    { const n = 420, sd = new Float32Array(n * 4).map(() => R2()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
      const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uPend: U.uPend, uT, uPx: {value: 700}, uO: {value: PEND}, uH: {value: DB[1]}},
        vertexShader: `attribute vec4 sd; uniform float uPend, uT, uPx, uH; uniform vec3 uO; varying float vA;
          void main(){ float t = uT * (.6 + .8 * sd.w), h = fract(sd.y + uT * .0035 * (.5 + sd.z)), a = sd.x * 6.283 + t * .02, q = 2.6 * sqrt(sd.z);                        // it falls about a centimetre a second, and wanders
            vec3 p = vec3(cos(a) * q, -h * uH, sin(a) * q) + vec3(sin(t * .23 + sd.y * 40.) + .5 * sin(t * .51 + sd.x * 20.), .5 * sin(t * .19 + sd.w * 30.), cos(t * .21 + sd.x * 33.) + .5 * sin(t * .43 + sd.z * 25.)) * .16;
            float k = clamp(-p.y / uH, 0., 1.), r = mix(.46, 3., k); vec4 mv = viewMatrix * vec4(uO + p, 1.); float px = (.0035 + .0055 * sd.w * sd.w) * uPx / -mv.z, S = max(px, 2.2);
            vA = exp(-2. * dot(p.xz, p.xz) / (r * r)) * smoothstep(0., .1, k) * smoothstep(1., .8, k) / (.35 + 1.6 * k) * (.55 + .45 * sin(t * 1.3 + sd.x * 50.)) * min(1., px * px / (S * S) * 2.2) * smoothstep(.4, 1.5, -mv.z) * uPend;
            gl_Position = projectionMatrix * mv; gl_PointSize = min(S, 12.); }`,
        fragmentShader: 'varying float vA; void main(){ vec2 q = gl_PointCoord - .5; gl_FragColor = vec4(vec3(1., .78, .5) * .5 * vA * smoothstep(.25, .0, dot(q, q)), 1.); }'});
      const o = new THREE.Points(g, m), v2 = new THREE.Vector2(); o.frustumCulled = false; o.renderOrder = 4; o.onBeforeRender = (r, _, cam) => { m.uniforms.uPx.value = cam.projectionMatrix.elements[5] * r.getDrawingBufferSize(v2).y / 2; }; G.add(o); }
    const F = {Wood: woodM, WoodH: woodH, Steel: steelM, Brass: brassA}; put(laddG, LADDERS.map(q => at(X(q.row + q.face * (UNIT.d / 2 + .7)), Y0, q.z, q.face * Math.PI / 2)), F); put(cartG, CARTS.map(q => at(X(q.dx), Y0, q.z, Math.PI / 2)), F);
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
        g.strokeStyle = k === 1 ? 'rgba(30,34,70,.8)' : 'rgba(40,38,52,.75)'; g.lineWidth = 2.2; for (let y = 82; y < 226; y += 27) { let px = x + 22; const end = x + 100 + r() * 130; g.beginPath(); g.moveTo(px, y); while (px < end) { px += 3 + r() * 5; r() < .16 ? g.moveTo(px += 7, y) : g.lineTo(px, y + (r() - .5) * 13); } g.stroke(); } } noiseFill(g, 1024, 256, 14); });
    const sg = new THREE.PlaneGeometry(.1, .13, 4, 4).rotateX(-Math.PI / 2), sa = sg.attributes.position; for (let i = 0; i < sa.count; i++) sa.setY(i, .0015 + .014 * Math.max(0, (sa.getX(i) / .05 + sa.getZ(i) / .065) / 2) ** 3 + .006 * Math.max(0, -(sa.getX(i) / .05 + sa.getZ(i) / .065) / 2) ** 3); sg.computeVertexNormals();   // a corner lifts
    const slipM = reveal(new THREE.MeshStandardMaterial({map: memo, roughness: .9, side: THREE.DoubleSide}), .9, .3), b0 = slipM.onBeforeCompile; slipM.onBeforeCompile = sh => { b0(sh); sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x = (vMapUv.x + float(gl_InstanceID % 4)) * .25;'); }; slipM.customProgramCacheKey = () => 'vault-slip';
    const im = new THREE.InstancedMesh(sg, slipM, slips.length); slips.forEach(([x, z], i) => { const k = i % 4 === 1 ? .8 : 1; im.setMatrixAt(i, _m.compose(_p.set(X(x), Y0 + .002 + (i % 9) * .0004, z), pq.setFromAxisAngle(ay, R2() * 6.283), _s.set(k, 1, k * (i % 4 === 1 ? .8 : 1)))); }); im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); }
  // the coffee is not as cold as the file says: a thread of steam. (pow of a negative is not a number: along the plane's top edge it flashed a white bar)
  const steamM = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uT: {value: 0}, uI: {value: 0}},
    vertexShader: 'varying vec2 vU;void main(){vU=uv;vec4 c=modelViewMatrix*vec4(0.,position.y,0.,1.);c.x+=position.x;gl_Position=projectionMatrix*c;}',
    fragmentShader: `uniform float uT,uI;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      void main(){float y=vU.y,x=(vU.x-.5)+(n(vec2(y*2.6-uT*.35,1.))-.5)*.55*y+(n(vec2(y*7.-uT*.6,5.))-.5)*.16*y;
        float q=x/(.035+.11*y),a=exp(-q*q)*(.35+.65*n(vec2(x*9.+3.,y*5.-uT*.7)))*smoothstep(0.,.08,y)*pow(max(1.-y,0.),1.6);gl_FragColor=vec4(vec3(1.,.86,.62)*a*uI,1.);}`});
  const steam = new THREE.Mesh(new THREE.PlaneGeometry(.22, .42), steamM); steam.position.set(DESK.x + .44, TOP + .3, DESK.z + .27); G.add(steam);
  // the case file, the coffee, the papers tossed round the desk
  const coverTex = canvasTex(1024, 768, g => { const mono = 'ui-monospace, Consolas, monospace', r = rng(12); g.fillStyle = '#c4a266'; g.fillRect(0, 0, 1024, 768);
    for (let i = 0; i < 40; i++) { const x = r() * 1024, y = r() * 768, q = 40 + r() * 190, a = g.createRadialGradient(x, y, 0, x, y, q), d = r() < .7 ? '88,58,24' : '236,214,164'; a.addColorStop(0, `rgba(${d},.14)`); a.addColorStop(1, `rgba(${d},0)`); g.fillStyle = a; g.fillRect(0, 0, 1024, 768); }
    noiseFill(g, 1024, 768, 12); g.strokeStyle = 'rgba(70,42,14,.35)'; for (const w of [22, 9, 3]) { g.lineWidth = w; g.strokeRect(0, 0, 1024, 768); } g.fillStyle = 'rgba(60,36,12,.28)'; g.fillRect(0, 706, 1024, 3); g.fillRect(0, 722, 1024, 2);
    g.save(); g.translate(96, 118); g.rotate(-.012); g.fillStyle = '#e8e1cc'; g.fillRect(0, 0, 560, 330); g.strokeStyle = '#8c2f24'; g.lineWidth = 4; g.strokeRect(14, 14, 532, 302); g.fillStyle = '#27241f'; g.font = '700 62px ' + mono; g.fillText('CASE 00-TTS', 44, 92); g.fillRect(44, 112, 470, 3);
    g.font = '600 38px ' + mono; ['THE MURDER OF', 'TUNG TUNG TUNG', 'SAHUR'].forEach((l, i) => g.fillText(l, 44, 170 + i * 50)); g.restore();
    g.save(); g.translate(800, 210); g.rotate(-.16); g.globalAlpha = .82; g.strokeStyle = g.fillStyle = '#8c2f24'; g.lineWidth = 9; g.strokeRect(-130, -52, 260, 104); g.font = '700 74px ' + mono; g.textAlign = 'center'; g.fillText('OPEN', 0, 26); g.restore();
    g.fillStyle = '#2c3550'; g.font = 'italic 40px Georgia, serif'; g.save(); g.translate(110, 580); g.rotate(-.03); g.fillText('read me first. then leave the desk.', 0, 0); g.restore(); });
  const coverM = reveal(new THREE.MeshStandardMaterial({map: coverTex, roughness: .8}), .9, 1), manila = reveal(new THREE.MeshStandardMaterial({color: '#a8874f', roughness: .85}), .9, 1), leaf = reveal(new THREE.MeshStandardMaterial({color: '#d8d1bf', roughness: .9}), .9, 1);
  const caseFile = new THREE.Group(); caseFile.position.set(DESK.x - .1, TOP, DESK.z + .22); caseFile.rotation.y = .12; G.add(caseFile);
  for (const [w, h, d, x, y, z, ry, m] of [[.37, .002, .275, 0, .001, 0, 0, manila], [.352, .009, .258, .002, .007, -.002, .012, leaf], [.35, .005, .256, -.004, .0142, .004, -.03, leaf], [.37, .002, .275, 0, .018, 0, .004, [manila, manila, coverM, manila, manila, manila]]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; caseFile.add(o); }
  const cupM = reveal(new THREE.MeshStandardMaterial({color: '#d8d2c2', roughness: .32, side: THREE.DoubleSide, envMapIntensity: .3}), .9, 1), cup = new THREE.Group(); cup.position.set(DESK.x + .44, TOP, DESK.z + .27); G.add(cup);   // an enamel mug, half drunk
  for (const o of [new THREE.Mesh(new THREE.LatheGeometry([[0, .001], [.034, .001], [.038, .006], [.0385, .09], [.041, .094], [.0395, .096], [.0365, .092], [.036, .008], [0, .006]].map(p => new THREE.Vector2(...p)), 32), cupM), new THREE.Mesh(new THREE.TorusGeometry(.024, .0042, 8, 20, 3.5), cupM), new THREE.Mesh(new THREE.CircleGeometry(.0365, 28), reveal(new THREE.MeshStandardMaterial({color: '#1a0d06', roughness: .12, envMapIntensity: .5}), .9, 1))]) { if (o.geometry.type === 'TorusGeometry') { o.position.set(.037, .05, 0); o.rotation.z = -1.75; } if (o.geometry.type === 'CircleGeometry') { o.position.y = .066; o.rotation.x = -Math.PI / 2; } o.castShadow = o.receiveShadow = true; cup.add(o); }
  // typed pages (assets/blender/board.py), each with a little life in its corners
  const pagesT = await tex('pages.webp', true), pageM = reveal(new THREE.MeshStandardMaterial({map: pagesT, roughness: .9, side: THREE.DoubleSide}), .9, 1);
  const papers = [[.62, .38, .3, 0], [-.06, -.28, -.3, 1], [-1.0, .34, .5, 2], [.3, .4, -.25, 3], [1.1, .42, .7, 1], [-.95, .12, -.2, 0], [.24, -.3, 1.2, 2], [1.02, -.33, .2, 3], [-1.12, -.42, .1, 1], [.7, -.2, -.5, 1], [-.2, .43, 1.45, 2], [.5, .05, 2.4, 0, 1], [-1.3, .7, 1.2, 1, 1], [1.4, .9, -.7, 2, 1], [-.4, 1.1, 2.8, 3, 1], [1.1, -1.6, .6, 0, 1], [-1.9, -.4, -1.2, 3, 1], [.1, .85, .4, 1, 1], [-.9, 1.5, 1.9, 0, 1], [2.1, .4, .2, 2, 1], [.8, 1.7, -1.1, 3, 1], [-2.3, 1.2, .6, 2, 1]];
  for (let k = 0; k < 4; k++) { const L = papers.map((p, i) => [...p.slice(0, 4), p[4] || 0, i]).filter(p => p[3] === k && !(p[4] && Math.abs(p[0]) < 1.6 && Math.abs(p[1]) < .58)), g = new THREE.PlaneGeometry(.21, .28, 8, 10), a = g.attributes.position, u = g.attributes.uv, r = rng(90 + k), c = [0, 0, 0, 0].map(() => r() ** 2);
    for (let i = 0; i < a.count; i++) { const x = u.getX(i), y = u.getY(i); a.setZ(i, .0012 * (1 + Math.sin(x * 4 + y * 3 + k)) + .016 * c.reduce((q, v, n) => q + v * Math.max(0, 1 - Math.hypot((x - (n & 1)) * .21, (y - (n >> 1)) * .28) / .11) ** 2, 0)); u.setX(i, (k + .004 + x * .992) / 4); } g.rotateX(-Math.PI / 2); g.computeVertexNormals();
    const im = new THREE.InstancedMesh(g, pageM, L.length); L.forEach(([x, z, ry, , fl, i], n) => im.setMatrixAt(n, D(x, z, ry, (fl ? Y0 : TOP) + .0012 + i * .0002))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); }

  // ---------- the evidence board ----------
  // (owner's reference, 2026-12-21: a cork board crowded with a map, clippings, prints, notes and red thread; "it looks very generic".) all the paper on it is one picture, made in
  // Blender under the board's own lamp (assets/blender/board.py); the frame, the lamp, the pins, the thread and the four photographs are really there
  const BOARD = {pos: V3(DESK.x + 4.2, Y0, DESK.z - 1.0), ry: -.7, w: 3.6, h: 2, y: 1.66};
  const board = new THREE.Group(); board.position.copy(BOARD.pos); board.rotation.y = BOARD.ry; G.add(board);
  const SLOTS = [[-1.22, .40, .035], [-1.08, -.36, -.03], [1.10, .42, -.04], [1.24, -.34, .03]];   // the four mounts (board.py): metres from its centre, and their tilt
  const TH = {uGlow: {value: 0}, uI: {value: 0}, uStar: {value: 1}, uWind: {value: 0}};   // the thread's glow, the board's lamp, how far the first strands and the winding have run
  const boardT = await tex('board.webp', true), faceM = reveal(new THREE.MeshStandardMaterial({map: boardT, roughness: .95, envMapIntensity: .05, emissive: '#fff0dc', emissiveMap: boardT, emissiveIntensity: 0}), .8, 1);
  { const face = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), faceM); face.position.y = BOARD.y; board.add(face);
    const {w, h, y} = BOARD, hw = w / 2, L = [[0, y + h / 2, .01, w + .14, .08, .07], [0, y - h / 2, .01, w + .14, .08, .07], [-hw - .03, y, .008, .08, h - .08, .066], [hw + .03, y, .008, .08, h - .08, .066], [0, y, -.03, w, h, .03], [0, y - h / 2 - .025, .06, w - .3, .02, .09],   // frame, back, ledge
      [-hw + .1, (y + h / 2 + .06) / 2, -.075, .07, y + h / 2 + .06, .06], [hw - .1, (y + h / 2 + .06) / 2, -.075, .07, y + h / 2 + .06, .06], [-hw + .1, .035, 0, .08, .07, .82], [hw - .1, .035, 0, .08, .07, .82], [0, .3, -.075, w - .27, .07, .045]];   // posts, feet, a rail between
    const frameM = timber('#8c7c60', .5, 1, .9), fb0 = frameM.onBeforeCompile; frameM.onBeforeCompile = sh => { fb0(sh); sh.uniforms.uBl = TH.uI; sh.fragmentShader = 'uniform float uBl;\n' + sh.fragmentShader.replace('totalEmissiveRadiance += (whole * lE', 'totalEmissiveRadiance += whole * vec3(1., .8, .56) * uBl * mix(.10, 1.5, smoothstep(1.0, 3.4, vVW.y) * smoothstep(1.0, 3.4, vVW.y));   // the board\'s own lamp, from above\n totalEmissiveRadiance += (whole * lE'); }; frameM.customProgramCacheKey = () => 'vault-frame';
    const im = new THREE.InstancedMesh(unitBox, frameM, L.length); L.forEach(([a, b, c, d, e, f], i) => im.setMatrixAt(i, _m.compose(_p.set(a, b, c), _q.identity(), _s.set(d, e, f)))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); board.add(im);
    // the lamp along its top: a long brass trough on two arms, turned to the paper
    const ly = y + h / 2 + .2, lz = .44, trough = new THREE.Mesh(new THREE.CylinderGeometry(.038, .038, 2.5, 20, 1, true, Math.PI * .02, Math.PI * 1.1), brass); trough.geometry.rotateZ(Math.PI / 2); trough.material.side = THREE.DoubleSide; trough.rotation.x = -.5; trough.position.set(0, ly, lz); board.add(trough);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, 2.42, 10).rotateZ(Math.PI / 2), bulbN); tube.position.set(0, ly - .008, lz - .006); board.add(tube);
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
  SUSPECTS.forEach((sp, i) => { const t = shots[i].tex = new THREE.CanvasTexture(shots[i].cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const g = new THREE.PlaneGeometry(.44, .44, 8, 8), a = g.attributes.position; for (let k = 0; k < a.count; k++) { const q = Math.max(0, Math.hypot(a.getX(k), a.getY(k)) - .16) / .15, y = a.getY(k) < 0 ? 1 : .35; a.setZ(k, .02 * q * q * y * (.6 + .4 * Math.sin(i * 2 + a.getX(k) * 9))); } g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({map: t, roughness: .8, alphaTest: .5, side: THREE.DoubleSide, emissive: '#fff0dc', emissiveMap: t, emissiveIntensity: 0}));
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
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(.46, .46), reveal(new THREE.MeshStandardMaterial({map: shots[i].tex, roughness: .55, envMapIntensity: .1, alphaTest: .5, side: THREE.DoubleSide}), 1.25)); pic.position.set(cx, .37, .036); pic.rotation.set(-.1, 0, [.09, -.12, .07, -.08][i]); grp.add(pic); G.add(grp);
    return {...f, i, sec: secOf(f.row, f.z), grp, pic, x: fx, y: fy + .4, y0: fy, found: false, t: -1}; }).slice(0, FOLD.length);
  { const im = new THREE.InstancedMesh(unitBox, reveal(new THREE.MeshStandardMaterial({map: folderT, roughness: .9, envMapIntensity: .05}), 1.), stand.length); stand.forEach(([M, c], i) => { im.setMatrixAt(i, M); im.setColorAt(i, c); }); im.computeBoundingSphere(); G.add(im); }
  { const scrap = canvasTex(128, 128, g => { g.save(); g.beginPath(); const r = rng(77); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, q = 38 + r() * 20; g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.closePath(); g.fillStyle = '#c9b48a'; g.fill(); g.clip(); g.strokeStyle = 'rgba(16,9,5,.95)'; g.lineWidth = 15; g.stroke(); g.strokeStyle = 'rgba(92,48,18,.6)'; g.lineWidth = 32; g.stroke(); g.fillStyle = 'rgba(40,32,24,.6)'; for (let y = 40; y < 90; y += 9) g.fillRect(38, y, 30 + r() * 22, 2); g.restore(); });
    const L = []; for (const f of FOLD) { const [z0, z1] = BLOCKS.find(b => f.z < b[0] && f.z > b[1]), out = Math.abs(f.z - z0) < Math.abs(f.z - z1) ? z0 + 1.6 : z1 - 1.6, n = Math.round(Math.abs(out - f.z) / .42);   // to the nearer cross aisle
      for (let i = 0; i <= n; i++) { const u = i / n, k = i ? 1 : 3; for (let q = 0; q < k; q++) L.push([X(f.row + f.face * (1.05 + (RR() - .35) * .9)), f.z + (out - f.z) * u + (RR() - .5) * .4, .13 + .14 * RR() * (1.2 - .6 * u), RR() * 6.28]); } }
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const im = new THREE.InstancedMesh(g, reveal(new THREE.MeshStandardMaterial({map: scrap, alphaTest: .5, roughness: .95}), 1.2), L.length);
    L.forEach(([x, z, k, a], i) => im.setMatrixAt(i, _m.compose(_p.set(x, Y0 + .004 + i * .00003, z), pq.setFromAxisAngle(ay, a), _s.set(k, 1, k)))); im.computeBoundingSphere(); G.add(im); }

  // ---------- the door behind the guitar, and the far door ----------
  const leafM = room.MATS.conc, edgeM = new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 1.05, .6)});
  const leaves = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(DOOR.hw, DOOR.top - Y0, .3), leafM); m.castShadow = true; S.add(m);
    const e = new THREE.Mesh(new THREE.BoxGeometry(.03, DOOR.top - Y0 - .1, .32), edgeM); m.add(e); e.position.x = -s * DOOR.hw / 2;
    const lin = new THREE.Mesh(unitBox, MAT.wall); lin.scale.set(DOOR.hw, DOOR.top - Y0, .02); lin.position.z = -.161; m.add(lin); return {m, e, s}; });   // boarded on the Vault's side, like the wall it shuts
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
    if (dk !== ST.door || sk !== ST.sk) { ST.door = dk; ST.sk = sk; if (dk > 0 && !G.visible) { G.visible = true; for (const L of [lamp, ...deskL]) L.shadow.needsUpdate = true; ctx.shadows && ctx.shadows(); ctx.say && ctx.say('behind the guitar, a door has opened.'); }
      const k = dk * (1 - sstep(0, 1, sk)); for (const L of leaves) { L.m.position.set(X(L.s * (DOOR.hw / 2 + k * (DOOR.hw + .05))), (Y0 + DOOR.top) / 2, ZW - .6); L.e.visible = k > 0 && k < 1; }
      edgeM.color.setRGB(1.6, 1.05, .6).multiplyScalar(Math.sin(k * Math.PI) * 1.4); }
    const lk = sstep(.2, 1, dk); lamp.intensity = 38 * lk; U.uPend.value = lk; for (const L of deskL) L.intensity = 2.6 * lk;
    glassN.emissiveIntensity = lk; bulbN.color.setRGB(3.2, 2.6, 1.6).multiplyScalar(lk);
    steamM.uniforms.uT.value = uT.value = t; steamM.uniforms.uI.value = .16 * lk;
    if (ST.revealAt != null) { ST.lit = t - ST.revealAt; if (!ST.titled && ST.lit > 6) { ST.titled = true; ctx.title && ctx.title(); } }
    U.uS.value = ST.lit;
    if (ST.titled && !ST.told && (ST.litAt ??= t) + 9 < t) { ST.told = true; if (ST.pinned + ST.carried.length < 4) ctx.say && ctx.say(CASE.lit); }
    for (const f of folders) if (f.t >= 0) { f.t += dt; const m = sstep(0, .5, f.t); f.pic.position.y = .37 + m * .2; f.pic.position.z = .036 + sstep(.25, .6, f.t) * .25; if (f.t > .65) { f.pic.visible = false; f.t = -1; } }   // drawn up out of the folder
    const ek = ST.full != null ? sstep(6, 12, t - ST.full) : 0;   // once the nought is wound
    if (ek !== ST.exit) { ST.exit = ek; for (const L of farLeaves) L.m.position.set(X(L.s * (1.1 + ek * 2.15)), Y0 + 3, ZE - .5); }
    // the board: its lamp; each photograph comes up and settles on its pin; then the thread goes round, and the lamp gives way to it
    const zk = ST.full != null ? t - ST.full - 1.1 : -1, ok = sstep(3.6, 5.2, zk); TH.uStar.value = 1 - sstep(0, 1, zk); TH.uWind.value = sstep(.7, 4.6, zk) * 1.001; TH.uGlow.value = ok * (.55 + .06 * Math.sin(t * 1.3)); TH.uI.value = lk;
    faceM.emissiveIntensity = .62 * lk * (1 - .5 * ok); photos.forEach((m, i) => { if (!m.visible) return; const k = 1 - Math.exp(-5 * (t - pinAt[i])); m.position.z = .018 + .3 * (1 - k); m.rotation.z = SLOTS[i][2] * 1.4 + .16 * (1 - k) * Math.cos((t - pinAt[i]) * 9); m.material.emissiveIntensity = (SLOTS[i][1] > 0 ? .5 : .36) * lk * (1 - .4 * ok); });
    if (zk > 3.4 && !ST.nought) { ST.nought = true; ctx.say && ctx.say(CASE.full); ctx.number && ctx.number('the second number', DIGIT); }
    TU.uA.value = ek; tunnel.visible = ek > 0;
    ST.light = ek > .85 && p.z < ZE ? sstep(ZE - TL * .4, ZE - TL + 1.5, p.z) : 0;   // how far into the light you are: the host whites out and, at 1, takes you to the shore
  }
  for (const L of farLeaves) L.m.position.set(X(L.s * 1.1), Y0 + 3, ZE - .5);
  for (const L of leaves) { L.m.position.set(X(L.s * DOOR.hw / 2), (Y0 + DOOR.top) / 2, ZW - .6); L.e.visible = false; }

  return {group: G, free, inside, floorY: () => Y0, update, targets, ST, DESK, BOARD, folders, photos, lamp, ZE, TL,
    test: {readCase, openFolder: i => openFolder(folders[i]), useBoard}};
}

// ---------- canvases ----------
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
