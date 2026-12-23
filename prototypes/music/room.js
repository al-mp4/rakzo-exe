// THE MUSIC ARCHIVES (owner brief 2026-12-23): an underground jazz club. a separate THREE.Scene built at the same world coordinates as the portal it sits behind, so the slab
// and the tunnel carry over between the two scenes unchanged.
//   dock (the slab's pit, in the old concrete shaft) -> a passage behind the stage -> the gap in the curtain -> the stage: the microphone, the piano with the riff on the stand
//   beside it, the drums -> tables, and booths along the walls, with a path winding between them -> at the side of the stage the stairs, and behind them, under their landing,
//   the Vault's door. you come in the way the band does (owner, 2026-12-23)
// the dock is where the Vault is: they take up the same space, and are never drawn, or walked in, together (R.back, R.dock). the page turns the slab and the tunnel half round
// for it (TURN), while its doors are shut. so everything of the dock is written down as it was, in the tunnel's own coordinates, and turned with them
// the building and its light are in club.js; here: what happens in it, the instruments, what was left behind, where you can walk

// EVERYTHING TO TUNE IN THE CLUB. places are [dx, z]: metres to the right of the dock's middle line as you face the stage, and z of the world (the stage's lip is at -1081.4)
export const CLUB = {
  mic: {
    at: [-6.5, -1082.35], size: 1.12,   // where it stands, and how big its head is
  },   // touch it (E, or a tap) and the show begins: the house lights go down, the microphone's comes up, the theme. nothing else begins it, and there is no music before (owner, 2026-12-23)
  // how bright each light is: [as you come in, during the show]
  light: {
    chandelier: [1.3, .28],
    tables: [1.4, 1.0],
    walls: [1.3, .7],
    curtain: [1, .34],     // the footlights' wash on it
    wash: [.6, 1.1],      // the lamps at the foot of the curtain behind the band, raking up its folds
    piano: [.30, 1],       // its lamp goes down with the rest, and comes up on the piano's cue
    mic: [0, 1],
    exit: [.05, 1],        // the stairs and the Vault's door: a glimmer, until the riff is fixed
    backstage: [1, .55],   // behind the curtain: the lamps on the floor, the one on its stand, those over the name
  },
  beam: {mic: {power: 1900, air: .15}, piano: {power: 1700, air: .085}},   // the two real lamps at full, and how much of them hangs in the smoke
  floor: [.27, .52],   // how rough: polished, where nobody walks; and rubbed dull, along the paths
  // the free tables: the middle left open in a winding path from the curtains to the microphone, with room for the 7 (seven.js). the booths' eight are the walls' (club.js)
  tables: [
    [-13.9, -1079.3], [-11.1, -1078.6], [-12.8, -1076.0], [-10.1, -1075.4], [-13.9, -1073.1], [-11.4, -1072.4], [-8.6, -1071.6], [-13.0, -1069.6], [-10.2, -1068.6], [-11.6, -1065.6], [-7.8, -1066.0],
    [-3.8, -1078.3], [-1.1, -1076.9], [-3.2, -1074.9], [.2, -1074.2], [-4.6, -1071.8], [-1.5, -1071.0], [-2.4, -1067.7],
  ],
  // seconds: [from when, how long it takes]. dim and mic from the beginning of the show, piano from its cue, exit from when the riff is fixed
  time: {dim: [0, 7], mic: [1.4, 4.5], piano: [0, 5], exit: [1, 6]},
  cue: .67,   // seconds into the theme: where the piano comes in, and its lamp with it. (in this recording it opens the piece; for one with an introduction, put its length here)
  // the music. level: after every song is brought to the same loudness (music/score.js). in, out: fades in seconds
  song: {
    preshow: {level: .18, in: 4, out: 3},             // the air of the room before the show, no music in it (music/music.js); assets/audio/archives/preshow.mp3 instead, if that is not empty
    mia: {after: 3.4, level: .5, in: .3},             // after: from the beginning of the show, once the bed is gone
    hush: 1.5, vault: 5, leave: 7,                    // fading out: opening the score, going into the Vault, riding back
  },
};

import {GLTFLoader} from '../../vendor/addons/loaders/GLTFLoader.js';

import {buildClub, PLAN, PLATES, POSTERS, apron, SEVEN_GLSL} from './club.js';
import {buildSeven} from './seven.js';

export async function buildRoom(ctx){   // ctx also: TURN: the point the dock is turned about, player() -> where you are, quiet(): the crossing's song is gone, theme() -> seconds into the theme, or null, fixed(): the riff is
  const {THREE, archMat, instGeo, env, hemiArgs} = ctx;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const {ZI, ZS, ZB, STAGE, C, POOL, BACK, DX, BX, BTOP, SILL, QUAY} = PLAN, MIC = CLUB.mic.at, DOCK = ctx.DOCK, TURN = ctx.TURN;   // DOCK: where the slab rests (its centre), in the tunnel's coordinates
  const HX = ctx.HX, ZF = -1041, ZD = 2 * TURN.z - QUAY, HW = 20, H = 30;   // the shaft round the dock, in the tunnel's coordinates: x HX±20, z ZF..ZD, floor 0, ceiling 30
  const S = new THREE.Scene(); S.environment = env;
  S.add(new THREE.HemisphereLight(...hemiArgs));                    // the same fill as Threshold's: the slab looks the same across the swap

  // ---------- the shaft round the dock: instanced boxes in the architecture's own materials ----------
  const MATS = {
    conc: archMat('CONCRETE', {color: '#3d3f43', roughness: .85, metalness: .02, envMapIntensity: .12}, false, {SOFTJ: ''}),
    floor: archMat('STONE', {color: '#1d1e21', roughness: .22, metalness: 0, envMapIntensity: .25}, false, {VEIN: ''}),
    steel: archMat('METALM', {color: '#3a3d42', roughness: .4, metalness: .9, envMapIntensity: .3}),
    pit: new THREE.MeshStandardMaterial({color: '#0b0b0c', roughness: 1}),
  };
  const boxes = {conc: []}, dock = {conc: [], floor: [], pit: []}, X = d => HX + d, D = new THREE.Group(); S.add(D);   // D: all that is only there while you are backstage, or can see it from the stage
  const put_ = (B, m, x0, x1, y0, y1, z0, z1) => B[m].push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]);
  const bx = (m, x0, x1, y0, y1, z0, z1) => put_(dock, m, 2 * TURN.x - x0, 2 * TURN.x - x1, y0, y1, 2 * TURN.z - z0, 2 * TURN.z - z1);   // of the dock: turned
  // floor, with the dock pit open below the slab
  const PIT = 4.6, PZ = DOCK.z - 4.6;   // the slab is 9 m: a 0.1 m shadow gap round it
  bx('floor', X(-HW - 1), X(-PIT), -.4, 0, ZF, ZD); bx('floor', X(PIT), X(HW + 1), -.4, 0, ZF, ZD); bx('floor', X(-PIT), X(PIT), -.4, 0, PZ, ZD);
  bx('pit', X(-PIT - .4), X(-PIT), -10, -.4, ZF, PZ); bx('pit', X(PIT), X(PIT + .4), -10, -.4, ZF, PZ); bx('pit', X(-PIT), X(PIT), -10, -.4, PZ, PZ - .4); bx('pit', X(-PIT), X(PIT), -10.4, -10, ZF, PZ);
  // the front wall, open on the tunnel (|dx| < 12, y < 26); below the floor it closes the tunnel's sides down to the pit
  for (const s of [-1, 1]) { bx('conc', X(s * 12), X(s * (HW + 1.2)), -10, H + 1, ZF + 1.7, ZF); bx('conc', X(s * PIT), X(s * 12), -10, -.4, ZF + 1.7, ZF); bx('conc', X(s * HW), X(s * (HW + 1.2)), -.4, H + 1, ZF, ZD); }
  bx('conc', X(-12), X(12), 26, H + 1, ZF + 1.7, ZF); bx('conc', X(-HW - 1.2), X(HW + 1.2), H, H + 1.2, ZF, ZD);
  const PIERS = [-19.4, -13, -6.6, 6.6, 13, 19.4]; for (const dx of PIERS) bx('conc', X(dx - .55), X(dx + .55), -.4, H, ZD + .55, ZD);
  // the wall between: open on the Vault's door (prototypes/vault/vault.js: half width 1.45, top 4.4; its leaves close it until the riff is fixed) and on the passage behind the stage.
  // from the dock the door is walled up, and the wall goes on to the shaft's corners
  const DW = 1.45, DT = 4.4, wall = (B, x0, x1, y0, y1, z = ZB - .03) => put_(B, 'conc', X(x0), X(x1), y0, y1, z, QUAY);
  wall(boxes, DW, 22.2, -.4, H + 1); wall(boxes, BX[1] + .05, -DW, -.4, H + 1); wall(boxes, -22.2, BX[0] - .05, -.4, H + 1); wall(boxes, BX[0] - .05, BX[1] + .05, BTOP + .1, H + 1);   // round the passage it stays behind the brick and the wooden frame: in one plane with them it showed through
  wall(boxes, -DW, DW, DT, H + 1);
  wall(dock, -DW, DW, -.4, DT, QUAY + .3); wall(dock, DX - HW - 1.2, -22.2, -.4, H + 1);
  for (const [B, parent] of [[boxes, S], [dock, D]]) for (const k in B) { const L = B[k], im = new THREE.InstancedMesh(instGeo('box', L.map((_, i) => (i * .618) % 1), L.flatMap(() => [0, 0, 0, 0])), MATS[k], L.length), m = new THREE.Matrix4();
    L.forEach((b, i) => im.setMatrixAt(i, m.compose(V3(b[0], b[1], b[2]), new THREE.Quaternion(), V3(b[3], b[4], b[5])))); im.receiveShadow = true; parent.add(im); }

  // ---------- the club, and the few real lights in it ----------
  const K = buildClub({THREE, scene: S, HX, X, cfg: CLUB}), warm = new THREE.Color('#ffb066');
  const spot = (p, t, ang, pen, col, group) => { const L = new THREE.SpotLight(col, 0, 0, ang, pen, 2); L.position.set(X(p[0]), p[1], p[2]); L.target.position.set(X(t[0]), t[1], t[2]); S.add(L, L.target); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.camera.near = .8; L.shadow.camera.far = 20; L.shadow.bias = -.0006; L.shadow.normalBias = .01; K.lantern(p, t, group); return L; };
  const MP = [MIC[0] + .30, 9.3, MIC[1] - .5], PP = [-11.3, 7.2, -1083.7];
  const vol = spot(MP, [MIC[0], STAGE + 1.35, MIC[1]], .098, .8, new THREE.Color('#ffb768'), 4); vol.userData.len = 14; vol.userData.air = CLUB.beam.mic.air;   // the microphone's, from almost straight above it, so that you stand behind its light and not in it. the page draws it in the smoke (the raymarched shaft)
  const key = spot(PP, [POOL[0], STAGE + .5, POOL[1]], .37, 1, new THREE.Color('#ffa850'), 5); key.userData.len = 11; key.userData.air = CLUB.beam.piano.air;   // the piano's, and the score's beside it: the page draws its beam too
  const LENS = [-6.9, 9.25, -1081.2]; K.lantern(LENS, [PLAN.SEVEN[0], 0, PLAN.SEVEN[1] + PLAN.SEVEN[2] / 2], 8);   // the projector over the dance floor (seven.js)
  for (const [x, y, z, top] of [[...MP, PLAN.H], [...PP, 9.2], [...LENS, PLAN.H]]) K.block('iron', x - .012, x + .012, y + .1, top, z - .012, z + .012, .002);   // each on its rod
  // what the instruments leave dark on the boards: [dx, z, from, to, how much is left]
  const [PX, PZ_, PS] = PLAN.PIANO; for (const [a, b] of [[.32, -.66], [.32, .66], [2.3, -.42], [.36, 0]]) K.shade(PX + a * PS, PZ_ + b * PS, .05, .20, .15); for (let i = 0; i < 6; i++) K.shade(PX + (.25 + i * .42) * PS, PZ_ - i * .06, .35, 1.05, .74); for (const a of [-.85, -.38]) for (const b of [-.4, .4]) K.shade(PX + a * PS, PZ_ + b * PS, .03, .12, .3);
  K.shade(PLAN.DRUMS[0], PLAN.DRUMS[1], .45, 1.25, .35); for (const [x, z, a] of [[-8.75, -1089.45, .34], [-1.95, -1085.9, .34], [-1.4, -1087.2, .44], [...PLAN.STAND, .36], [-7.65, -1089.05, .36]]) K.shade(x, z, .12, a, .45);
  K.finish();
  const spill = new THREE.PointLight(warm, 0, 16, 1.4); spill.position.set(X(DX), 5.2, QUAY - 1.6); S.add(spill);   // what falls out of the passage, on the dock
  // seen from the stage the far end of the passage is only dark, until you come near it; from the dock there is nothing here
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(BX[1] - BX[0], BTOP), new THREE.ShaderMaterial({transparent: true, depthWrite: false, vertexShader: 'varying float d;void main(){d=distance(cameraPosition,(modelMatrix*vec4(0.,0.,0.,1.)).xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float d;void main(){gl_FragColor=vec4(.0020,.0012,.0008,smoothstep(17.,21.5,d));}'})); m.position.set(X(DX), BTOP / 2, ZB - .05); m.renderOrder = 2; S.add(m); }
  // what the passage says (owner, 2026-12-23: "tell the player to touch the mic, somehow in a cool way"): light thrown on its boards, a line at a time, each coming into focus as you walk up to it. it is
  // laid over the wood by multiplying it, so the grain shows through. it leaves alpha alone: that is how much a surface mirrors. gone once the microphone has been touched
  const SAY = [['SOMEONE LEFT', -1103.2], ['THE MIC ON.', -1100.2], ['GO ON.', -1097.2], ['TOUCH IT.', -1094.2]], sayU = {uW: {value: new THREE.Vector4()}, uF: {value: new THREE.Vector4()}, tM: {value: null}};
  { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 122px Georgia, serif'; g.letterSpacing = '8px';
    const P = [], T = [], W = [], I = []; SAY.forEach(([s, z], i) => { g.save(); g.translate(516, i * 256 + 128); g.scale(1, 1.5); g.fillText(s, 0, 4, 940); g.restore(); for (const [a, b] of [[1, 0], [-1, 0], [-1, 1], [1, 1]]) { P.push(X(DX) + a * 1.75, STAGE + .006, z - .75 + b * 1.5); T.push(.5 - a * .5, 1 - (i + 1 - b) / 4); W.push(i); } I.push(...[0, 2, 1, 0, 3, 2].map(k => k + i * 4)); });
    const t = sayU.tM.value = new THREE.CanvasTexture(c), G = new THREE.BufferGeometry(); t.anisotropy = 8; G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); G.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1)); G.setIndex(I);
    const m = new THREE.Mesh(G, new THREE.ShaderMaterial({uniforms: sayU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'attribute float aW;uniform vec4 uW,uF;varying vec2 vT;varying float vL,vF;void main(){vec4 k=vec4(equal(vec4(aW),vec4(0.,1.,2.,3.)));vL=dot(uW,k);vF=dot(uF,k);vT=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform sampler2D tM;varying vec2 vT;varying float vL,vF;void main(){gl_FragColor=vec4(vec3(1.,.86,.66)*17.*vL*texture2D(tM,vT,vF*4.5).r,0.);}'})); m.renderOrder = 1; S.add(m); }
  // the name, over the way in from the dock
  { const c = document.createElement('canvas'); c.width = 2048; c.height = 150; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 150); const e = g.createLinearGradient(0, 30, 0, 120); e.addColorStop(0, '#ffe2a8'); e.addColorStop(.5, '#d99a45'); e.addColorStop(1, '#8a5420'); g.fillStyle = e; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 92px Georgia, serif'; g.letterSpacing = '30px'; g.fillText('THE UNVISITED CLUB', 1039, 80, 1980);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(7.65, .56), new THREE.MeshBasicMaterial({map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); m.position.set(X(DX), 8.76, QUAY - .108); m.rotation.y = Math.PI; S.add(m); S.userData.sign = m.material; }
  // dust in the two beams, sinking slowly, as bright as its lamp
  const moteA = new Float32Array(2), moteT = {value: 0}; { const P = [], Q = []; let k = 17; const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
    [vol, key].forEach((L, i) => { const p = L.position, d = L.target.position.clone().sub(p).normalize(), tn = Math.tan(L.angle);
      for (let j = 0; j < (i ? 70 : 90); j++) { const y = STAGE + r() * 6.4, h = (y - p.y) / d.y, a = r() * 6.283, q = Math.sqrt(r()) * tn * h * .85; P.push(p.x + d.x * h + Math.cos(a) * q, y, p.z + d.z * h + Math.sin(a) * q); Q.push(r(), r(), r(), i); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4));
    S.add(new THREE.Points(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uT: moteT, uA: {value: moteA}},
      vertexShader: `attribute vec4 aQ;uniform float uT,uA[2];varying vec3 vC;void main(){vec3 p=position;p+=vec3(sin(uT*.11+aQ.x*40.)+.5*sin(uT*.23+aQ.y*31.),1.4*sin(uT*.07+aQ.z*27.),cos(uT*.09+aQ.y*37.)+.5*cos(uT*.21+aQ.z*23.))*.16;vec4 mv=viewMatrix*vec4(p,1.);
        vC=vec3(1.25,.74,.34)*uA[int(aQ.w+.5)]*(.25+.75*aQ.z*aQ.z)*(.65+.35*sin(uT*(.5+aQ.x)+aQ.y*50.))*smoothstep(.4,1.6,-mv.z)*.5;gl_PointSize=clamp(13./-mv.z,1.3,4.);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: 'varying vec3 vC;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(vC*exp(-dot(q,q)*14.),1.);}'}))); }

  // ---------- the instruments: one InstancedMesh per material per model ----------
  const loader = new GLTFLoader(), url = n => new URL('../../assets/models/' + n + '.glb', import.meta.url).href;
  const names = ['bass', 'gstand', 'gstand_bass', 'drumkit', 'piano', 'music_stand', 'sheet', 'hero_guitar', 'combo', 'crate', 'lps', 'lp_loose', 'tapes', 'metronome', 'stool'];
  // a dropped fetch must not lose the whole room (python's own server refuses some of a burst): try again a few times, a little later each time
  const retry = async f => { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i > 3) throw e; await new Promise(r => setTimeout(r, 250 << i)); } };
  const load = n => retry(() => loader.loadAsync(url(n)));
  const G = Object.fromEntries(await Promise.all(names.map(async n => [n, (await load(n)).scene])));
  const MODEL_MATS = new Map();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const place = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')).clone(), V3(s, s, s));
  function inst(name, list, opt = {}){
    const root = G[name]; root.updateMatrixWorld(true); const out = [];
    root.traverse(o => { if (!o.isMesh) return; const mt = o.material; MODEL_MATS.set(mt.name + '@' + name, mt);
      mt.envMapIntensity = .04;   // the room gives its own reflections (club.js); what is baked is the Threshold's cold sky
      const im = new THREE.InstancedMesh(o.geometry, mt, list.length);
      list.forEach((M, i) => im.setMatrixAt(i, _m.multiplyMatrices(M, o.matrixWorld)));
      if (opt.tint && opt.tint[mt.name]) list.forEach((_, i) => im.setColorAt(i, opt.tint[mt.name](i)));
      im.castShadow = !!opt.shadow; im.receiveShadow = true; S.add(im); out.push(im); });
    return out; }
  const on = (dx, z, ry, y = STAGE) => place(X(dx), y, z, ry);
  // seated in the stand (owner review 2: they fell through it): the body's lower bout on the cradle pads, its front inside the rubber
  // fingers, the neck's back against the yoke's pad 46 mm in front of the tube, leaning back .045 rad. stand-local, from the models
  const onStand = top => { const lean = .045, h = top + .035 - .0925; return new THREE.Matrix4().compose(V3(0, .0925, .041 + h * Math.tan(lean)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-lean, 0, 0)), V3(1, 1, 1)); };
  const ON_G = onStand(.74), ON_B = onStand(.98);
  // the piano in profile, whoever plays it facing the drums, its lid opening on the room; the drums behind, in the shadow; a bass; and at the side the Archive's black guitar with its amplifier
  const PIANO_M = place(X(PX), STAGE, PZ_, -Math.PI / 2, 0, 0, PS);
  inst('piano', [PIANO_M], {shadow: true, tint: {Lacquer: () => new THREE.Color(.95, .68, .52), KeyWhite: () => new THREE.Color(.42, .37, .29)}});   // black: what you see of it is what it gives back
  inst('drumkit', [place(X(PLAN.DRUMS[0]), STAGE, PLAN.DRUMS[1], -.32, 0, 0, PLAN.DRUMS[2])], {shadow: true, tint: {Shell: () => new THREE.Color(.16, .022, .024)}});
  { const b = on(-8.75, -1089.45, .22), h = on(-1.95, -1085.9, -.42), [wx, wz, wr, ws] = PLAN.WEDGE; inst('gstand_bass', [b]); inst('bass', [b.clone().multiply(ON_B)], {tint: {Body: () => new THREE.Color(.42, .16, .07)}}); inst('gstand', [h], {shadow: true}); inst('hero_guitar', [h.clone().multiply(ON_G)], {shadow: true}); inst('combo', [on(-1.4, -1087.2, -.5), place(X(wx), STAGE + .005, wz, wr, -.42, 0, ws)]); }   // the second leans back at the singer's feet, its pilot lit
  // music stands: the first holds the riff, in front of the piano, its desk to the room
  const STANDS = [[...PLAN.STAND, .18], [-7.65, -1089.05, -2.2]].map(([dx, z, ry]) => ({x: X(dx), z, ry}));
  inst('music_stand', STANDS.map(p => place(p.x, STAGE, p.z, p.ry)), {shadow: true});
  // in the desk's tray, against its back: the hinge's height and the lean are the model's own (assets/blender/props.py, STAND_Z and STAND_TILT). they were typed in twice and
  // did not agree, so every sheet stood off its stand (owner, 2026-12-21: "the tab text isn't directly on the holder")
  const SHEET_ON = new THREE.Matrix4().makeTranslation(0, 1.06, 0).multiply(new THREE.Matrix4().makeRotationX(-.42)).multiply(new THREE.Matrix4().makeTranslation(0, .0016, .0015));
  const sheetTex = notationTexture(THREE);
  let sheetMesh = null; G.sheet.traverse(o => { if (o.isMesh) sheetMesh = o; });
  sheetMesh.material.map = sheetTex; sheetMesh.material.color.set('#8d8069'); sheetMesh.material.needsUpdate = true;
  const sheetMs = STANDS.slice(1).map(p => place(p.x, STAGE, p.z, p.ry).multiply(SHEET_ON));
  // on the piano's desk one worn page (owner, 2026-12-23), a little askew: standing on the desk's lip, flat to its face (assets/blender/piano.py: the desk
  // group at y .40, z Z1 - .02, tilted -.26; its face 9 mm in front, the lip's top 20 mm up)
  { const g = new THREE.PlaneGeometry(.225, .315, 10, 12), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .1125, y = p.getY(i) / .1575; p.setZ(i, .004 * x * x + .016 * Math.max(0, x + y - 1.35) ** 1.5 + .0015 * Math.sin(y * 7)); u.setXY(i, .5 * u.getX(i), 1 - u.getY(i)); } g.computeVertexNormals();
    const page = new THREE.Mesh(g, K.lit(new THREE.MeshStandardMaterial({map: sheetTex, color: '#8d8069', roughness: .92, side: THREE.DoubleSide, envMapIntensity: .04}), 'worn', `float a=n2(vPo.xy*31.),b=n2(vPo.xy*9.+4.),e=min(.1125-abs(vPo.x),.1575-abs(vPo.y));diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.44,.25),clamp(smoothstep(.030,.0,e+.018*(a-.5))*.8+.45*smoothstep(.55,.8,b),0.,1.));float f=min(abs(vPo.y+.004*sin(vPo.x*40.)),abs(vPo.x-.002));diffuseColor.rgb*=1.-.35*smoothstep(.0016,.0003,f);`));   // foxed, brown at its edges, folded once each way
    page.applyMatrix4(PIANO_M.clone().multiply(new THREE.Matrix4().makeTranslation(.05, .96, -.40)).multiply(new THREE.Matrix4().makeRotationX(-.26)).multiply(new THREE.Matrix4().makeRotationZ(-.045)).multiply(new THREE.Matrix4().makeTranslation(0, .02 + .1575 + .005, .0205))); page.castShadow = true; S.add(page); }
  // ---------- what somebody left lying about (owner brief 2026-12-22; assets/blender/music_props.py). LEFT: [x0, x1, z0, z1] of what you cannot walk through, room-local dx ----------
  const LEFT = [], put = (dx, z, turn = 0, r = 0, y = 0) => { if (r) LEFT.push([dx - r, dx + r, z - r, z + r]); return place(X(dx), y, z, -Math.sign(dx) * Math.PI / 2 + turn); };
  const crates = [put(-19.2, -1057.35, .1, .42), put(-18.35, -1057.25, -.35, .42)], last = put(6.35, -1058.6, .5, .42);
  inst('crate', [...crates, last.clone().multiply(place(0, .3, 0, 0, Math.PI))]); inst('lps', crates); inst('lp_loose', [put(-17.6, -1057.5, .8)]); inst('tapes', [put(6.2, -1057.35, -.5, .36)]);
  inst('stool', [put(5.9, -1082.3, .4, .36)]); inst('metronome', [last.clone().multiply(place(.02, .298, -.01, -.15))]);
  inst('sheet', [...sheetMs, put(-17.9, -1058.05, 1.1).multiply(place(0, .003, 0, 0, -Math.PI / 2))], {shadow: true});
  // brass plaques on the panels between the booths: tracks nobody played. no numerals on them, or they would be taken for the lock's
  const TRACKS = [['Song for a Door Left Open', 'in the key of whoever came in'], ['Intro, Which Became Nothing', 'it was a very good intro'], ['The One You Hummed Once', 'never written down'], ['Slow One for the Drive Home', 'the drive was too short'], ['The Second Verse', 'still waiting for the first'],
    ['Untitled, for Later', 'later has not come round yet'], ['The Riff from the Car Park', 'nobody had a recorder'], ['Interlude for a Cow', 'the cow approved'], ['Encore, Not Asked For', 'the hall was already empty'], ['Last Song on the Tape', 'the tape ran out']];
  const plates = (() => { const CW = 640, RH = 384, c = document.createElement('canvas'); c.width = 2 * CW; c.height = 5 * RH; const g = c.getContext('2d'); let k = 23; const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#c9a25c'; g.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 5200; i++) { g.fillStyle = r() < .5 ? 'rgba(255,226,160,.10)' : 'rgba(70,44,14,.10)'; g.fillRect(r() * c.width - 60, r() * c.height, 60 + r() * 220, 1); }   // brushed
    g.textAlign = 'center'; const P = [], N = [], T = [], I = [], sp = PLATES, wx = (s, d) => X(s < 0 ? PLAN.XL + d : PLAN.XR - d), W = .23, HH = .138;
    TRACKS.forEach(([t, n], i) => { const x = (i % 2) * CW, y = (i >> 1) * RH, m = x + CW / 2, [s, z] = sp[i], e = g.createRadialGradient(m, y + RH / 2, 120, m, y + RH / 2, 400); e.addColorStop(0, 'rgba(60,34,8,0)'); e.addColorStop(1, 'rgba(48,28,8,.62)'); g.fillStyle = e; g.fillRect(x, y, CW, RH);
      g.strokeStyle = g.fillStyle = '#2b1a08'; g.lineWidth = 3; g.strokeRect(x + 24, y + 24, CW - 48, RH - 48); for (const a of [44, CW - 44]) for (const b of [44, RH - 44]) { g.beginPath(); g.arc(x + a, y + b, 8, 0, 7); g.fill(); }
      g.font = '600 21px Georgia, serif'; g.fillText('U N P L A Y E D', m, y + 92); g.font = `600 ${t.length > 24 ? 38 : 42}px Georgia, serif`; g.fillText(t, m, y + 188); g.fillRect(m - 70, y + 222, 140, 2.5); g.font = 'italic 27px Georgia, serif'; g.fillText(n, m, y + 280);
      const px = wx(s, .034), b = i * 4; for (const [a, h] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(px, 1.55 + h * HH, z + s * a * W); N.push(-s, 0, 0); T.push((x + (a + 1) / 2 * CW) / c.width, 1 - (y + (1 - h) / 2 * RH) / c.height); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); LEFT.push(s < 0 ? [PLAN.XL - .4, PLAN.XL + .3, z - .4, z + .4] : [PLAN.XR - .3, PLAN.XR + .4, z - .4, z + .4]); });
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); geo.setIndex(I);
    const face = new THREE.Mesh(geo, K.lit(new THREE.MeshStandardMaterial({map, bumpMap: map, bumpScale: 1.2, metalness: .55, roughness: .36, envMapIntensity: .04}), 'plate')), brass = K.lit(new THREE.MeshStandardMaterial({color: '#8c6a34', metalness: .9, roughness: .4, envMapIntensity: .04}), 'plate_back');
    const back = new THREE.InstancedMesh(new THREE.BoxGeometry(.016, 2 * HH + .012, 2 * W + .012), brass, sp.length), stud = new THREE.InstancedMesh(new THREE.CylinderGeometry(.011, .013, .05, 10).rotateZ(Math.PI / 2), brass, 4 * sp.length);   // held to the panel by four studs
    sp.forEach(([s, z], i) => { back.setMatrixAt(i, place(wx(s, .025), 1.55, z)); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, h], j) => stud.setMatrixAt(i * 4 + j, place(wx(s, .02), 1.55 + h * (HH - .02), z + a * (W - .02)))); });
    S.add(face, back, stud); return {face, at: sp}; })();
  // the bills in the frames either side of the booths' lamps: evenings nobody played. drafts, for the owner to change. no numerals on these either, and nobody on them
  { const CW = 384, RH = 544, c = document.createElement('canvas'); c.width = 3 * CW; c.height = 2 * RH; const g = c.getContext('2d'); let k = 41; const r = () => (k = (k * 16807) % 2147483647) / 2147483647; g.textAlign = 'center'; g.lineCap = 'round';
    const CR = '#cdb68a', OX = '#5a1a18', INK = '#1d1512', MU = '#a8752a', disc = (x, y, q, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }, keys = (x, y, w, h, n) => { for (let i = 0; i < n; i++) { g.fillStyle = CR; g.fillRect(x + i * w / n + 1, y, w / n - 2, h); } g.fillStyle = INK; for (let i = 0; i < n - 1; i++) if (![2, 6].includes(i % 7)) g.fillRect(x + (i + .68) * w / n, y, w / n * .62, h * .6); };
    const BILLS = [
      ['The Blue Hour', 'late, and then later', '#2a3136', CR, () => { disc(230, 190, 84, CR); disc(262, 170, 78, '#2a3136'); for (const [x, y] of [[90, 90], [140, 150], [70, 210], [320, 300], [120, 280]]) disc(x, y, 3, CR); keys(40, 330, 304, 62, 14); }],
      ['The House Band', 'they know one song', OX, CR, () => { disc(192, 215, 132, INK); g.strokeStyle = 'rgba(205,182,138,.22)'; g.lineWidth = 1.4; for (let q = 54; q < 130; q += 6) { g.beginPath(); g.arc(192, 215, q, 0, 7); g.stroke(); } disc(192, 215, 42, MU); disc(192, 215, 5, INK); }],
      ['Moonlight, Mooing', 'held over again', CR, INK, () => { disc(262, 130, 56, MU); g.fillStyle = OX; g.fillRect(24, 350, 336, 5); g.fillStyle = INK; g.beginPath(); g.ellipse(180, 268, 88, 44, 0, 0, 7); g.fill(); for (const x of [112, 138, 220, 246]) g.fillRect(x, 292, 13, 60); g.beginPath(); g.ellipse(284, 236, 34, 23, .5, 0, 7); g.fill(); g.beginPath(); g.moveTo(262, 222); g.lineTo(250, 200); g.lineTo(274, 214); g.fill(); g.beginPath(); g.moveTo(284, 216); g.lineTo(290, 194); g.lineTo(298, 220); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(94, 252); g.quadraticCurveTo(66, 270, 74, 318); g.stroke(); g.fillStyle = CR; for (const [x, y, a, b] of [[150, 256, 24, 14], [206, 280, 18, 10], [226, 246, 12, 9]]) { g.beginPath(); g.ellipse(x, y, a, b, .3, 0, 7); g.fill(); } }],
      ['Two Left Hands', 'an evening at the piano', INK, CR, () => { g.save(); g.translate(192, 400); for (let i = -6; i <= 6; i++) { g.save(); g.rotate(i * .155); g.fillStyle = i % 2 ? CR : OX; g.beginPath(); g.moveTo(-9, -120); g.lineTo(9, -120); g.lineTo(22, -318); g.lineTo(-22, -318); g.fill(); g.restore(); } g.restore(); disc(192, 392, 74, MU); disc(192, 392, 60, INK); }],
      ['After the Last Set', 'the chairs are not up yet', MU, INK, () => { g.fillStyle = INK; g.beginPath(); g.moveTo(148, 110); g.lineTo(236, 110); g.lineTo(290, 376); g.lineTo(94, 376); g.fill(); g.fillStyle = CR; g.fillRect(118, 330, 148, 6); g.strokeStyle = CR; g.lineWidth = 6; g.beginPath(); g.moveTo(192, 330); g.lineTo(262, 128); g.stroke(); disc(238, 197, 13, OX); g.fillStyle = OX; g.fillRect(78, 376, 228, 18); }],
      ['Requests', 'no', CR, OX, () => { g.strokeStyle = OX; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; g.lineWidth = i % 2 ? 3 : 9; g.beginPath(); g.moveTo(192 + Math.cos(a) * 66, 220 + Math.sin(a) * 66); g.lineTo(192 + Math.cos(a) * (i % 2 ? 128 : 150), 220 + Math.sin(a) * (i % 2 ? 128 : 150)); g.stroke(); } disc(192, 220, 52, INK); g.fillStyle = CR; g.fillRect(184, 186, 16, 46); disc(192, 186, 14, CR); g.fillRect(170, 246, 44, 5); }]];
    BILLS.forEach(([t, n, bg, ink, draw], i) => { const x = i % 3 * CW, y = (i / 3 | 0) * RH; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, CW, RH); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, CW, RH); draw(); g.strokeStyle = g.fillStyle = ink; g.lineWidth = 3; g.strokeRect(14, 14, CW - 28, RH - 28); g.font = `700 ${t.length > 15 ? 36 : 42}px Georgia, serif`; g.fillText(t, 192, 456); g.font = 'italic 23px Georgia, serif'; g.fillText(n, 192, 496);
      for (let j = 0; j < 260; j++) { g.fillStyle = r() < .5 ? 'rgba(20,12,6,.10)' : 'rgba(235,215,170,.07)'; const q = r() ** 3 * 16; g.fillRect(r() * CW, r() * RH, 1 + q, 1 + r() * 2); } const e = g.createRadialGradient(192, 272, 160, 192, 272, 350); e.addColorStop(0, 'rgba(50,30,12,0)'); e.addColorStop(1, 'rgba(40,24,10,.6)'); g.fillStyle = e; g.fillRect(0, 0, CW, RH); g.fillStyle = 'rgba(40,24,10,.22)'; g.fillRect(0, 271, CW, 1.5); g.fillRect(191, 0, 1.5, RH); g.restore(); });   // faded, foxed, folded in four
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const P = [], N = [], T = [], I = [];
    POSTERS.forEach(([s, z, w, h, t], i) => { const b = i * 4, n = (i * 5 + 1) % 6, x = X((s > 0 ? PLAN.XL : PLAN.XR) + s * .028); for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = a * w * Math.cos(t) - e * h * Math.sin(t), v = a * w * Math.sin(t) + e * h * Math.cos(t); P.push(x, 2.32 + v, z - s * u); N.push(s, 0, 0); T.push((n % 3 + (a + 1) / 2) / 3, 1 - ((n / 3 | 0) + (1 - e) / 2) / 2); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); geo.setIndex(I); S.add(new THREE.Mesh(geo, K.lit(new THREE.MeshStandardMaterial({map, bumpMap: map, bumpScale: .3, metalness: 0, roughness: .44, envMapIntensity: .04}), 'plate'))); }   // the plaques' own program
  // the club's light on every model; and surfaces for what was left, worked out in the model's own metres, each let go before it is finer than a pixel: pebbled covering and
  // woven cloth on the amplifier, grain
  const DETAIL = {   // q: metres on the face; px: metres per pixel; sets hg (height), may change diffuseColor and roughnessFactor
    Tolex: `float kf=smoothstep(.0035,.0009,px),a=n2(q*330.),b=n2(q*760.+7.);hg=(a*.65+b*.35)*.0011*kf;diffuseColor.rgb*=(.72+.62*mix(.5,a,kf))*(.80+.4*n2(q*9.));roughnessFactor=mix(.62,.50+.30*a,kf);diffuseColor.rgb+=vec3(.030,.026,.022)*smoothstep(.62,.9,n2(q*23.))*smoothstep(.45,.8,n2(q*4.));`,
    Grille: `float kf=smoothstep(.0045,.0012,px);vec2 w=q/.0042;float o=mod(floor(w.x)+floor(w.y),2.),th=mix(sin(fract(w.x)*3.14159),sin(fract(w.y)*3.14159),o);hg=th*.0010*kf;float big=step(.5,fract(q.x/.021+.5*step(.5,fract(q.y/.042))));
      diffuseColor.rgb*=mix(1.,mix(.55,1.5,o)*(.35+.75*th),kf)*mix(.80,1.22,big)*(.75+.5*n2(q*6.));`,
    Wood: `float kf=smoothstep(.006,.0015,px),g=n2(vec2(q.x*7.,q.y*85.)+n2(q*5.)*3.),f=n2(vec2(q.x*30.,q.y*420.));diffuseColor.rgb*=(.58+.62*g)*mix(1.,.80+.4*f,kf)*(.78+.44*n2(q*3.7+3.));roughnessFactor=clamp(roughnessFactor+(g-.5)*.2,.1,1.);hg=(g*.4+f*.3)*.0005*kf;`,
    Rubber: `diffuseColor.rgb+=.010;`};
  const KIND = {Tolex: 'Tolex', Grille: 'Grille', Crate: 'Wood', Walnut: 'Wood', Rubber: 'Rubber'};
  const THINGS = /@(combo|crate|lps|lp_loose|tapes|stool|metronome)$/;
  for (const [key, mt] of MODEL_MATS) { const kind = THINGS.test(key) ? KIND[key.split('@')[0]] || '' : '';
    K.lit(mt, 'model_' + kind, kind && `vec3 an=abs(vNo);vec2 q=an.x>an.y&&an.x>an.z?vPo.zy:an.y>an.z?vPo.xz:vPo.xy;float px=length(fwidth(vPo));${DETAIL[kind]}`); }
  for (const [k, mt] of MODEL_MATS) if (k === 'Lacquer@piano') mt.roughness = .15;   // black lacquer, polished but played
  // the riff's sheet: its own mesh, its own texture (the puzzle draws on it), a faint glow so it can be found
  const pz = STANDS[0], puzzleTex = notationTexture(THREE), puzzleSheet = new THREE.Mesh(sheetMesh.geometry, K.lit(new THREE.MeshStandardMaterial({color: '#786b56', roughness: .9, emissive: '#ffe0b0', emissiveIntensity: 0, map: puzzleTex, emissiveMap: puzzleTex, envMapIntensity: .04}), 'riff'));   // its own canvas: the puzzle draws the riff on it
  puzzleSheet.matrixAutoUpdate = false; puzzleSheet.matrix.copy(place(pz.x, STAGE, pz.z, pz.ry).multiply(SHEET_ON)); puzzleSheet.matrixWorldNeedsUpdate = true; puzzleSheet.castShadow = true; S.add(puzzleSheet);
  const sheetCentre = V3(0, .155, 0).applyMatrix4(puzzleSheet.matrix);
  // emissive bits that read in the dark: the amplifier's pilot
  for (const [k, mt] of MODEL_MATS) if (/^(Pilot|LED|LEDAmber)@/.test(k)) { if (mt.emissive.getHex() === 0) mt.emissive.copy(mt.color); mt.emissiveIntensity = .35; }

  // ---------- the plaque by the dock: the lore can be read again here ----------
  const plaque = new THREE.Group(); plaque.position.set(X(DX - 5.9), 0, QUAY - 2.1); plaque.rotation.y = -.74;   // its reading side (local -z) toward the slab
  D.add(plaque);
  { const post = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.0, .3), MATS.steel); post.position.y = .5; post.castShadow = true; plaque.add(post);
    const top = new THREE.Mesh(new THREE.BoxGeometry(.78, .05, .52), MATS.steel); top.position.set(0, 1.04, .02); top.rotation.x = -.42; plaque.add(top);
    const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#e8dcc8'; g.textAlign = 'center'; g.font = '500 30px ui-monospace, Consolas, monospace'; g.fillText('THE', 256, 120); g.fillText('UNVISITED CLUB', 256, 166);
    g.font = '18px ui-monospace, Consolas, monospace'; g.globalAlpha = .55; g.fillText('sector 01', 256, 230);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.7, .44), new THREE.MeshBasicMaterial({map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false}));
    face.position.set(0, 1.04 + .91 * .027, .02 - .41 * .027); face.rotation.set(-Math.PI / 2 - .42, 0, Math.PI);   // on the tilted top, upright to its reader
    plaque.add(face); plaque.userData.face = face; }
  const PLAQUE_P = plaque.position.clone().setY(1.05);

  // ---------- where you can walk ----------
  const SOLID = [   // [x0, x1, z0, z1] in room-local dx; z absolute
    [PX - 1.22 * PS, PX + 2.74 * PS + .24, PZ_ - 1.1 * PS, PZ_ + 1.05 * PS], [-4.95, -2.0, -1090.2, -1087.4], [-9.2, -8.3, -1089.95, -1088.95], [-2.4, -1.5, -1086.3, -1085.5], [-2.05, -.65, -1087.85, -1086.65],   // on the stage: the piano and its bench, the drums, the bass, the guitar, its amplifier
    [-4.5, -2.9, -1103.8, -1101.3], [-8.55, -7.75, -1102.6, -1101.8], ...[-1095.1, -1100.1, -1104.9].flatMap(z => [[-9.9, -8.3, z - .4, z + .4], [-4.5, -2.9, z - .4, z + .4]]), [-9.9, -9.1, -1099.8, -1095.4], [-4.1, -2.9, -1099.8, -1095.4],   // behind it: the cases, the lamp, the legs, the fly rail, the scenery
    ...STANDS.map(p => [p.x - HX - .3, p.x - HX + .3, p.z - .3, p.z + .3]), ...LEFT];
  const {XL, XR, SIDE, LOBBY, DOORSTEP, JOG} = PLAN, stageAt = (dx, z) => Math.abs(dx - C) < 6.4 && z < apron(dx);
  // behind the stage: through the gap in the curtain, the passage, its steps, and the quay round the slab
  function behind(dx, z){ const a = Math.abs(dx - DX), t = Math.abs(z - BACK);
    if (z > BACK - .75) return a < .30 + Math.max(0, t - .25) * 1.2;
    if (z > -1093) return dx > -12.7 && dx < -.6;
    if (z > QUAY - .3) return a < 3.1;
    const d = 2 * TURN.z - z; if (d > ZF - .5 || a > HW - .45 || Math.hypot(dx - DX + 5.9, z - QUAY + 2.1) < .6) return false;
    return !(a < PIT + .05 && d > DOCK.z - (a < 4.2 ? 4.2 : 4.65)) && !(z > QUAY - .9 && PIERS.some(p => Math.abs(dx - DX - p) < .9)); }   // not into the pit, nor onto the slab: the page walks that
  const free = (x, z) => { const dx = x - HX;
    if (z > ZI - .3) return false;                                                                                                      // the audience's way in is shut
    if (z > ZS + .35) { if (dx < XL + .4 || dx > XR - .4) return false; }                                                               // the hall
    else if (z < LOBBY - .3 ? dx > JOG + .4 : dx > SIDE + .3) { if (dx > XR - .4 || z < ZB + .4) return false; }                        // past the stairs, and left of the Vault's door
    else if (z > BACK + .75) { if (Math.abs(dx - C) > (z > ZS - 2 ? 5.0 : 5.5)) return false; }                                         // the stage
    else if ((z < ZB && !R.back) || !behind(dx, z)) return false;
    return !K.onStairs(dx, z) && !K.ROUND.some(c => Math.hypot(dx - c[0], z - c[1]) < c[2]) && !SOLID.some(r => dx > r[0] && dx < r[1] && z > r[2] && z < r[3]); };
  const floorY = (x, z) => { const dx = x - HX; if (dx > JOG && z < DOORSTEP + .5) return z < DOORSTEP ? .6 : .3; if (z < SILL) return z < SILL - .45 ? 0 : .3; return stageAt(dx, z) ? STAGE : stageAt(dx, z - .42) ? .3 : 0; };
  // the first number, on the dance floor (seven.js)
  const SEVEN = buildSeven({THREE, HX, lens: LENS, LIT: K.LIT, glsl: SEVEN_GLSL}); S.add(SEVEN.G);

  // ---------- the evening: the house lit as you come in; the show, once you touch the microphone; the way out, once the riff is fixed ----------
  // press: the microphone was touched; at, piano, fixed: when the show began, the piano's cue, the riff. back: you are behind the curtain or on the dock, and not in the Vault, which is in the same place. dock: it is drawn
  const R = {t0: null, sc: 1, visits: 0, k: 0, press: false, at: null, piano: null, fixed: null, back: false, dock: true, words: SAY.map(() => null)}, lv = {};   // words: when each line on the passage's floor came on
  const head = V3(X(MIC[0]), STAGE + 1.56, MIC[1]);
  function enter(){ R.visits++; R.t0 = null; R.sc = R.visits > 1 ? 2.2 : 1; R.lore = false; R.back = R.dock = true; }
  function leave(){ R.t0 = null; }
  const since = (t0, [a, d], t) => t0 === null ? 0 : sstep(a, a + d, t - t0), mix = ([a, b], k) => Math.max(a, .001) * (Math.max(b, .001) / Math.max(a, .001)) ** k;   // in even steps for the eye
  function update(t, dt){
    if (R.t0 === null) R.t0 = t; const k = (t - R.t0) * R.sc, p = ctx.player(), l = CLUB.light, T = CLUB.time; R.k = k;
    if (R.fixed === null && ctx.fixed()) R.fixed = t;
    const dx = p.x - HX; if (p.z > ZB) R.back = p.z < BACK && dx < (p.z < LOBBY ? JOG : SIDE); D.visible = R.dock = R.back || (p.z > BACK && p.z < ZS - 2.4 && stageAt(dx, p.z));   // from there on the passage's far end is dark
    SAY.forEach(([, z], i) => { if (R.back && R.at === null && p.z > z - 4.4) R.words[i] ??= t; const k = R.words[i] === null ? 0 : t - R.words[i]; sayU.uF.value.setComponent(i, Math.exp(-k * 2.1)); sayU.uW.value.setComponent(i, sstep(0, .9, k) * (1 + i * .45) * (R.at === null ? 1 : 1 - sstep(0, 2, t - R.at))); });
    if (R.at === null && (R.fixed !== null || R.press)) R.at = R.fixed !== null ? t - 60 : t;   // the review shortcuts begin after it
    // the piano's cue is taken from the theme itself; without it, from the clock
    if (R.at !== null && R.piano === null) { const s = ctx.theme(), c = t - R.at - CLUB.song.mia.after - CLUB.cue; if (s !== null && c < 8 ? s >= CLUB.cue : c >= 0) R.piano = t; }
    const d = since(R.at, T.dim, t), pk = since(R.piano, T.piano, t);
    Object.assign(lv, {chandelier: mix(l.chandelier, d), tables: mix(l.tables, d), walls: mix(l.walls, d), curtain: mix(l.curtain, d), wash: mix(l.wash, d), mic: l.mic[0] + (l.mic[1] - l.mic[0]) * since(R.at, T.mic, t), piano: l.piano[0] * (1 - d) * (1 - pk) + l.piano[1] * pk, exit: l.exit[0] + (l.exit[1] - l.exit[0]) * since(R.fixed, T.exit, t), backstage: mix(l.backstage, d)});
    K.LIT.uK.value.set(lv.chandelier, lv.tables, lv.curtain, lv.walls); K.LIT.uJ.value.set(lv.mic, lv.piano, lv.exit, lv.wash); K.LIT.uB.value = lv.backstage; K.GL.value.set([lv.chandelier ** .7, lv.tables ** .8, lv.curtain * .22, lv.walls ** .7, lv.mic, lv.piano, lv.exit, lv.backstage, SEVEN.light()]);
    vol.intensity = CLUB.beam.mic.power * lv.mic; key.intensity = CLUB.beam.piano.power * lv.piano; spill.intensity = 60 * lv.backstage * (R.back ? sstep(BACK - 6, BACK - 12, p.z) : 0);   // out for whoever is in the club
    S.userData.sign.color.setScalar(.2 + .9 * lv.backstage);
    moteA[0] = lv.mic; moteA[1] = lv.piano * .5; moteT.value = t;
    SEVEN.update(t, dt); plaque.userData.face.material.opacity = sstep(3, 6, k) * .9;
    puzzleSheet.material.emissiveIntensity = ctx.puzzleGlow ? ctx.puzzleGlow() : .05;
    if (!R.lore && k > 21.5 && R.visits === 1) { R.lore = true; ctx.onLore && ctx.onLore(); }
  }
  const targets = [
    {pos: head, reach: 2.4, label: 'touch the microphone', go: () => { R.press = true; }, on: () => R.at === null && !R.press && ctx.quiet()},
    {pos: sheetCentre.clone(), reach: 2.2, label: 'read the score', go: () => ctx.onPuzzle && ctx.onPuzzle(), on: () => true},
    {pos: PLAQUE_P, reach: 2.3, label: 'read the plaque', go: () => ctx.onPlaque && ctx.onPlaque(), on: () => true},
  ];
  return {scene: S, MATS, retry, vol, key, puzzleTex, free, floorY, enter, leave, update, targets, loaded: true, R, lv, CLUB, PLAN, SEVEN, STANDS, LEFT, K, view: {sheet: sheetCentre}};
}

// an engraved two-page spread: a title, five systems of two staves braced together, clefs, beamed notes, slurs (all of it made up, nothing transcribed), drawn once
// and shared by every sheet but the riff's
export function paper(g, w, h){   // the page itself: not quite white, a little darker into the spine and along its foot
  g.fillStyle = '#efeadf'; g.fillRect(0, 0, w, h); const s = g.createLinearGradient(w / 2 - 70, 0, w / 2 + 70, 0); s.addColorStop(0, 'rgba(60,48,30,0)'); s.addColorStop(.5, 'rgba(60,48,30,.34)'); s.addColorStop(1, 'rgba(60,48,30,0)'); g.fillStyle = s; g.fillRect(w / 2 - 70, 0, 140, h);
  const f = g.createLinearGradient(0, h - 90, 0, h); f.addColorStop(0, 'rgba(60,48,30,0)'); f.addColorStop(1, 'rgba(60,48,30,.16)'); g.fillStyle = f; g.fillRect(0, h - 90, w, 90); }
function notationTexture(THREE){
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1432; const g = c.getContext('2d'); g.scale(2, 2); let s = 9;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647, ink = '#262523'; paper(g, 1024, 716); g.strokeStyle = g.fillStyle = ink; g.lineCap = 'round';
  const line = (x0, y0, x1, y1, w = .8) => { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const treble = (x, y) => { g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 1, y + 13); g.bezierCurveTo(x - 6, y + 14, x - 6, y + 6, x + 1, y + 7); g.bezierCurveTo(x + 8, y + 8, x + 7, y + 19, x, y + 19); g.bezierCurveTo(x - 10, y + 19, x - 9, y + 6, x, y); g.bezierCurveTo(x + 7, y - 5, x + 5, y - 12, x + 3, y - 12); g.bezierCurveTo(x - 1, y - 11, x, y, x + 3, y + 26); g.bezierCurveTo(x + 3, y + 31, x - 3, y + 31, x - 3, y + 27); g.stroke(); };
  const bass = (x, y) => { g.lineWidth = 1.8; g.beginPath(); g.arc(x - 2, y + 7, 1.6, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 4, y + 7); g.bezierCurveTo(x - 3, y - 1, x + 8, y, x + 6, y + 9); g.bezierCurveTo(x + 4, y + 17, x - 2, y + 20, x - 6, y + 22); g.stroke(); for (const d of [4, 10]) { g.beginPath(); g.arc(x + 10, y + d, 1.2, 0, 7); g.fill(); } };
  [[46, 'Nocturne for an empty room', 'very slowly, as if nobody were listening'], [558, 'the one that was never finished', 'for piano, and whatever is left of the evening']].forEach(([px, title, sub], pg) => {
    g.textAlign = 'center'; g.font = '600 19px Georgia, serif'; g.fillText(title, px + 210, 52); g.font = 'italic 10px Georgia, serif'; g.fillText(sub, px + 210, 68);
    for (let sy = 0; sy < 5; sy++) { const y0 = 96 + sy * 118, x0 = px + 14, x1 = px + 420;
      for (const d of [0, 52]) for (let l = 0; l < 5; l++) line(x0, y0 + d + l * 6, x1, y0 + d + l * 6, .55);
      line(x0, y0, x0, y0 + 76, 1); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x0 - 4, y0); g.bezierCurveTo(x0 - 11, y0 + 14, x0 - 2, y0 + 30, x0 - 10, y0 + 38); g.bezierCurveTo(x0 - 2, y0 + 46, x0 - 11, y0 + 62, x0 - 4, y0 + 76); g.stroke(); treble(x0 + 12, y0 + 2); bass(x0 + 10, y0 + 52);
      for (let b = 1; b <= 4; b++) { const bx = x0 + 30 + b * (x1 - x0 - 30) / 4; line(bx, y0, bx, y0 + 76, .8); }
      for (let b = 0; b < 4; b++) for (const d of [0, 52]) { const bx = x0 + 38 + b * (x1 - x0 - 30) / 4, n = d ? 2 + (r() * 2 | 0) : 3 + (r() * 4 | 0), st = 86 / n, base = y0 + d + 24 - r() * 18, N = [...Array(n)].map((_, i) => [bx + i * st, base + Math.round((r() - .5) * 6) * 3]), up = base > y0 + d + 11, tip = up ? Math.min(...N.map(q => q[1])) - 18 : Math.max(...N.map(q => q[1])) + 18;
        N.forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 3.5, 2.6, -.4, 0, 7); d && n < 3 ? (g.lineWidth = 1.1, g.stroke()) : g.fill(); line(x + (up ? 3.2 : -3.2), y, x + (up ? 3.2 : -3.2), tip, .8); if (y > y0 + d + 26) line(x - 6, y0 + d + 30, x + 6, y0 + d + 30, .7); });
        if (!d || n > 2) line(N[0][0] + (up ? 3.2 : -3.2), tip, N[n - 1][0] + (up ? 3.2 : -3.2), tip, 2.6); if (!d && r() < .45) { g.lineWidth = .9; g.beginPath(); g.moveTo(N[0][0], y0 - 8); g.quadraticCurveTo((N[0][0] + N[n - 1][0]) / 2, y0 - 18, N[n - 1][0], y0 - 8); g.stroke(); } }
      if (sy === 0 || r() < .4) { g.font = 'italic 600 11px Georgia, serif'; g.textAlign = 'left'; g.fillText(['p', 'pp', 'mp', 'dim.', 'rit.'][r() * 5 | 0], x0 + 40 + r() * 260, y0 + 45); } }
    g.font = '8px Georgia, serif'; g.textAlign = 'center'; g.fillText(String(12 + pg), px + 210, 700); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}
