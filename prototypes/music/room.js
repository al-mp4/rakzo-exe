// THE MUSIC ROOM (Music Room brief, stage 4): the archive inside the destination megastructure. a separate THREE.Scene built at the
// same world coordinates as the portal it sits behind, so the slab and the tunnel carry over between the two scenes unchanged.
// dark board-marked concrete, a polished floor for the reflections, warm light only where the instruments are.
//   dock (the slab's pit) -> nave: guitar and bass pairs, each under its own downlight -> two side risers with drum kits ->
//   the apse: the Archive's black guitar on a plinth in a pool of light, music stands round it, one holding the riff; the piano to its left
import {GLTFLoader} from '../../vendor/addons/loaders/GLTFLoader.js';

import {buildChapel, buildNave, NOISE} from './chapel.js';
import {buildSeven} from './seven.js';
import {pluck, hall} from './synth.js';

export async function buildRoom(ctx){
  const {THREE, archMat, instGeo, env, hemiArgs} = ctx;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const HX = ctx.HX, ZF = -1041, ZB = -1108, HW = 20, H = 30;   // inner faces: x HX±20, z ZF..ZB, floor 0, ceiling 30
  const DOCK = ctx.DOCK;                                           // where the slab rests (its centre)
  const S = new THREE.Scene(); S.environment = env;
  S.add(new THREE.HemisphereLight(...hemiArgs));                    // the same fill as Threshold's: the slab looks the same across the swap

  // ---------- the shell: instanced boxes in the architecture's own materials ----------
  const MATS = {
    conc: archMat('CONCRETE', {color: '#3d3f43', roughness: .85, metalness: .02, envMapIntensity: .12}, false, {SOFTJ: ''}),
    floor: archMat('STONE', {color: '#1d1e21', roughness: .15, metalness: 0, envMapIntensity: .25}, false, {VEIN: ''}),
    steel: archMat('METALM', {color: '#3a3d42', roughness: .4, metalness: .9, envMapIntensity: .3}),
    pit: new THREE.MeshStandardMaterial({color: '#0b0b0c', roughness: 1}),
  };
  // a floor this polished mirrors every lamp as a disc of burnt white: its highlights are rolled off, the veins and reflections stay sharp
  { const arch = MATS.floor.onBeforeCompile; MATS.floor.onBeforeCompile = s => { arch(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular/=1.+3.2*max(max(reflectedLight.directSpecular.r,reflectedLight.directSpecular.g),reflectedLight.directSpecular.b);'); }; }
  const boxes = {conc: [], floor: [], steel: [], pit: []};
  const bx = (m, x0, x1, y0, y1, z0, z1) => boxes[m].push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]);
  const X = d => HX + d;
  // floor, with the dock pit open below the slab
  const PIT = 4.6, PZ = DOCK.z - 4.6;   // the slab is 9 m: a 0.1 m shadow gap round it
  bx('floor', X(-HW - 1), X(-PIT), -.4, 0, ZF, ZB); bx('floor', X(PIT), X(HW + 1), -.4, 0, ZF, ZB); bx('floor', X(-PIT), X(PIT), -.4, 0, PZ, ZB);
  bx('pit', X(-PIT - .4), X(-PIT), -10, -.4, ZF, PZ); bx('pit', X(PIT), X(PIT + .4), -10, -.4, ZF, PZ); bx('pit', X(-PIT), X(PIT), -10, -.4, PZ, PZ - .4); bx('pit', X(-PIT), X(PIT), -10.4, -10, ZF, PZ);
  // the front wall, open on the tunnel (|dx| < 12, y < 26); below the floor it closes the tunnel's sides down to the pit
  for (const s of [-1, 1]) { bx('conc', X(s * 12), X(s * (HW + 1.2)), -10, H + 1, ZF + 1.7, ZF); bx('conc', X(s * PIT), X(s * 12), -10, -.4, ZF + 1.7, ZF); }
  bx('conc', X(-12), X(12), 26, H + 1, ZF + 1.7, ZF);
  // side walls, deep: bays between pilasters, the nave's bays filled with speaker modules below a lit slot
  const PIL = []; for (let k = 0; k < 10; k++) PIL.push(ZF - 2.5 - k * 7);
  for (const s of [-1, 1]) {
    bx('conc', X(s * (HW + 1.2)), X(s * (HW + 2.2)), -.4, H + 1, ZF, ZB - 1.2);   // to the back wall's far face and no further: they ran on four metres into the Vault, two black slabs beside its archive (owner, 2026-12-21)
    for (const z of PIL) bx('conc', X(s * (HW + 1.2)), X(s * (HW - .3)), 0, H, z + .7, z - .7);   // behind the lining (chapel.js)
    for (let k = 0; k < PIL.length - 1; k++) { const z0 = PIL[k] - .7, z1 = PIL[k + 1] + .7, nave = k >= 2 && k <= 5;
      bx('conc', X(s * (HW + .1)), X(s * (HW + 1.2)), nave ? 4.3 : 0, H, z0, z1);
      if (nave) { bx('steel', X(s * (HW + .9)), X(s * (HW + 1.2)), 0, 4.3, z0, z1); bx('conc', X(s * (HW + .1)), X(s * (HW + 1.2)), 0, .22, z0, z1); } }
    // the apse's fins: the chapel's side walls (chapel.js)
    bx('conc', X(s * 10.2), X(s * 11.2), 0, H, -1095.1, ZB);
  }
  // back wall, with a raised panel behind the piano, its light grazing it; both open on the Vault's door behind the guitar
  // (prototypes/vault/vault.js: half width 1.45, top 4.4; its leaves close it until the riff is fixed)
  const DW = 1.45, DT = 4.4;
  for (const s of [-1, 1]) { bx('conc', X(s * DW), X(s * (HW + 2.2)), -.4, H + 1, ZB, ZB - 1.2); bx('conc', X(s * DW), X(s * 7), 0, 21, ZB, ZB + .9); }
  bx('conc', X(-DW), X(DW), DT, H + 1, ZB, ZB - 1.2); bx('conc', X(-DW), X(DW), DT, 21, ZB, ZB + .9);
  // the sill: as wide as the walls hide (a STONE piece under 5 m wide gets the causeway's lit edges: a blue slab lay in the doorway), and it starts
  // where the dais ends (they shared a face)
  bx('floor', X(-4), X(4), -.4, .6, ZB, ZB - 1.2);
  // the door's steel frame, standing out through the chapel's lining
  for (const s of [-1, 1]) bx('steel', X(s * DW), X(s * 1.72), .6, 4.66, ZB + .9, -1105.95); bx('steel', X(-1.72), X(1.72), DT, 4.66, ZB + .9, -1105.95);
  // ceiling: a slab with deep transverse beams over the pilasters, a coffer over the piano where its light hangs
  bx('conc', X(-HW - 2.2), X(HW + 2.2), H, H + 1.2, ZF, ZB - 1.2);
  for (const z of PIL) bx('conc', X(-HW - 1.2), X(HW + 1.2), H - 2.6, H, z + .6, z - .6);
  for (const s of [-1, 1]) bx('conc', X(s * 6.4), X(s * 7.4), H - 1.4, H, ZF, ZB);
  // the dais in the apse, two steps; the drum risers at the sides
  bx('conc', X(-10.2), X(10.2), 0, .3, -1095.4, ZB); bx('floor', X(-10.2), X(10.2), .3, .6, -1096.1, ZB);
  const RIS = {z0: -1083, z1: -1093.5, x0: 7.5, x1: 18.6, y: .8};
  for (const s of [-1, 1]) { bx('conc', X(s * RIS.x0), X(s * RIS.x1), 0, .4, RIS.z0 + .55, RIS.z1); bx('floor', X(s * (RIS.x0 + .1)), X(s * RIS.x1), .4, RIS.y, RIS.z0, RIS.z1); }
  const DESK = V3(HX, 0, -1063);   // where the console stood (removed in owner review 2); kept for the views and self-test
  const shell = [];
  for (const k in boxes) { const L = boxes[k], im = new THREE.InstancedMesh(instGeo('box', L.map((_, i) => (i * .618) % 1), L.flatMap(() => [0, 0, 0, 0])), MATS[k], L.length), m = new THREE.Matrix4();
    L.forEach((b, i) => im.setMatrixAt(i, m.compose(V3(b[0], b[1], b[2]), new THREE.Quaternion(), V3(b[3], b[4], b[5]))));
    im.receiveShadow = true; im.castShadow = k === 'conc'; S.add(im); shell.push(im); }

  // ---------- light: one downlight per pair, two over the risers, the piano's; staged on arrival ----------
  const LIGHTS = [], warm = new THREE.Color('#ffd2a1'), pale = new THREE.Color('#ffe7cc');
  const spot = (x, y, z, tx, ty, tz, I, ang, pen, col, at) => { const L = new THREE.SpotLight(col, 0, 0, ang, pen, 2); L.position.set(x, y, z); L.target.position.set(tx, ty, tz); S.add(L, L.target);
    LIGHTS.push({L, I, at}); return L; };
  const PAIRS = [-1059, -1065.5, -1072, -1078.5], PX = 8.6;   // the pairs line the central aisle, an arcade of light
  PAIRS.forEach((z, i) => { for (const s of [-1, 1]) spot(X(s * PX), H - 2.7, z, X(s * PX), 0, z, 6500, .1, .55, warm, 4 + i * 1.7 + (s > 0 ? .85 : 0)); });
  for (const s of [-1, 1]) spot(X(s * 12.5), H - 2.7, -1088, X(s * 13), 0, -1088, 8000, .2, .6, pale, 13 + (s > 0 ? .6 : 0));
  for (const s of [-1, 1]) spot(X(s * 4), H - 3, -1071, X(s * HW), 2.6, -1071, 9000, .42, .8, new THREE.Color('#ffc493'), 8.5 + (s > 0 ? .5 : 0));   // a low wash over each speaker wall
  // daylight through the chapel's opening (owner brief 2026-12-21): the lamp stands far above the roof, so the shaft is as wide as the opening
  const vol = spot(X(.3), 66, -1101.5, X(0), 0, -1101.5, 29000, .062, .3, new THREE.Color('#e8f0fb'), 17);
  vol.castShadow = true; vol.shadow.mapSize.set(1024, 1024); vol.shadow.camera.near = 40; vol.shadow.camera.far = 70; vol.shadow.bias = -.0002; vol.shadow.normalBias = .02; vol.userData.len = 69; vol.userData.air = .42;   // thin air in the shaft: at full strength it laid a flat grey over the wall behind it
  // (owner review 2: the grazing wash on the dock wall read as a slab of light by the entrance; removed. the wall stays in shadow)
  spot(X(-5.2), 13, -1100.4, X(-6.6), .6, -1101.8, 760, .24, .7, pale, 15.5);   // the piano, at the chapel's side; its lamp hangs inside
  const fill = new THREE.PointLight('#ffb98a', 0, 26, 2); fill.position.set(X(0), 3, -1086); S.add(fill); LIGHTS.push({L: fill, I: 60, at: 15});
  // the downlights' beams (owner review 2026-12-17: they were hard-edged additive cones hanging from nothing). each beam is a cone
  // drawn from its back faces; the fragment intersects the view ray with the cone analytically and integrates in-scattered light along
  // it: inverse-square falloff from the lamp, a soft penumbra, a forward-scattering phase (brighter looking up into it), faint drifting
  // haze. every lamp is a real fixture: a can on a drop rod from the beam, its lens glowing
  const cones = []; LIGHTS.forEach(o => { if (o.L.isSpotLight && o.L !== vol && o.L.angle < .25) cones.push(o); });
  const coneGeo = new THREE.CylinderGeometry(.06, 1, 1, 32, 1, true); coneGeo.translate(0, -.5, 0);
  const coneMat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: {uT: {value: 0}},
    vertexShader: `attribute float aK;attribute float aTan;varying float vK;varying float vTan;varying vec3 vW;varying vec3 vA;varying vec3 vD;varying float vLen;
      void main(){mat4 M=modelMatrix*instanceMatrix;vK=aK;vTan=aTan;vec4 w=M*vec4(position,1.);vW=w.xyz;vA=(M*vec4(0.,0.,0.,1.)).xyz;
        vec3 dy=mat3(M)*vec3(0.,-1.,0.);vLen=length(dy);vD=dy/vLen;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uT;varying float vK;varying float vTan;varying vec3 vW;varying vec3 vA;varying vec3 vD;varying float vLen;
      float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      void main(){if(vK<.001)discard;
        vec3 ro=cameraPosition,rd=vW-ro;float tE=length(rd);rd/=tE;
        vec3 co=ro-vA;float c2=1./(1.+vTan*vTan),dv=dot(rd,vD),cv=dot(co,vD);
        float a=dv*dv-c2,b=2.*(dv*cv-dot(rd,co)*c2),c=cv*cv-dot(co,co)*c2,disc=b*b-4.*a*c;
        float t0=0.,t1=tE;
        if(disc>0.&&a>0.){float q=sqrt(disc);t0=max(0.,(-b-q)/(2.*a));t1=min(tE,(-b+q)/(2.*a));}
        if(t1<=t0)discard;
        float acc=0.,dt=(t1-t0)/24.,j=h3(vec3(gl_FragCoord.xy,uT*.1));
        for(int i=0;i<24;i++){float t=t0+dt*(float(i)+j);vec3 P=ro+rd*t;float h=dot(P-vA,vD);if(h<.02||h>vLen)continue;
          float r=length(P-vA-h*vD),R=vTan*h;float edge=1.-smoothstep(R*.45,R,r);
          float fall=1./(1.+h*h*.06);float haze=1.+.22*sin(P.y*.9+uT*.2+sin(P.x*2.1+P.z*1.7+uT*.13)*1.5);
          acc+=edge*fall*haze*(.6+.4*exp(-r*r/(R*R*.12)));}
        float ph=.35+2.6*pow(max(dot(-rd,vD),0.),6.);
        gl_FragColor=vec4(vec3(1.,.82,.62)*acc*dt*ph*vK*.12,1.);}`});
  const coneIM = new THREE.InstancedMesh(coneGeo, coneMat, cones.length), aK = new THREE.InstancedBufferAttribute(new Float32Array(cones.length), 1), aTan = new THREE.InstancedBufferAttribute(new Float32Array(cones.length), 1);
  coneGeo.setAttribute('aK', aK); coneGeo.setAttribute('aTan', aTan); coneIM.frustumCulled = false;
  cones.forEach((o, i) => { const p = o.L.position, d = o.L.target.position.clone().sub(p), len = d.length() - .05, tn = Math.tan(o.L.angle) * 1.1;
    aTan.array[i] = tn; coneIM.setMatrixAt(i, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), d.normalize()), V3(tn * len, len, tn * len))); });
  S.add(coneIM);
  // the fixtures: a matte can on a drop rod, a ring, and a lens that glows with its lamp (bright enough to bloom)
  const fixLamps = LIGHTS.filter(o => o.L.isSpotLight && o.L !== vol), FX = new THREE.Object3D();
  const canGeo = new THREE.CylinderGeometry(.2, .23, .55, 24), rodGeo = new THREE.CylinderGeometry(.025, .025, 1, 8), lensGeo = new THREE.CircleGeometry(.17, 24);
  const canM = new THREE.MeshStandardMaterial({color: '#18191b', roughness: .45, metalness: .8}), lensM = new THREE.MeshBasicMaterial({color: 0xffffff});
  const cans = new THREE.InstancedMesh(canGeo, canM, fixLamps.length), rods = new THREE.InstancedMesh(rodGeo, canM, fixLamps.length), lenses = new THREE.InstancedMesh(lensGeo, lensM, fixLamps.length);
  lenses.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(fixLamps.length * 3), 3);
  fixLamps.forEach((o, i) => { const p = o.L.position, d = o.L.target.position.clone().sub(p).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), d);
    FX.position.copy(p).addScaledVector(d, -.3); FX.quaternion.copy(q); FX.scale.set(1, 1, 1); FX.updateMatrix(); cans.setMatrixAt(i, FX.matrix);
    FX.position.copy(p).addScaledVector(d, -.02); FX.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))); FX.updateMatrix(); lenses.setMatrixAt(i, FX.matrix);
    const rl = Math.max(.1, H - p.y - .55);
    FX.position.set(p.x, p.y + .55 + rl / 2, p.z); FX.quaternion.identity(); FX.scale.set(1, rl, 1); FX.updateMatrix(); rods.setMatrixAt(i, FX.matrix); });
  for (const m of [cans, rods]) { m.castShadow = false; m.receiveShadow = false; S.add(m); } S.add(lenses);
  // motes in the light (owner brief 2026-12-22): only inside the cones and the chapel's shaft, sinking slowly, each beam's as bright as its lamp
  const moteA = new Float32Array(12), motes = (() => { const P = [], Q = [], C = []; let k = 17; const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
    [...cones, {L: vol}].forEach((o, i) => { const p = o.L.position, d = o.L.target.position.clone().sub(p).normalize(), hero = o.L === vol, top = hero ? 13 : 9, tn = Math.tan(o.L.angle);
      for (let j = 0; j < (hero ? 300 : 85); j++) { const y = r() * top, h = (y - p.y) / d.y, a = r() * 6.283, q = Math.sqrt(r()) * tn * h * .82; P.push(p.x + d.x * h + Math.cos(a) * q, y, p.z + d.z * h + Math.sin(a) * q); Q.push(r(), r(), r(), i); C.push(top); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4)); g.setAttribute('aTop', new THREE.Float32BufferAttribute(C, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {uT: coneMat.uniforms.uT, uA: {value: moteA}},
      vertexShader: `attribute vec4 aQ;attribute float aTop;uniform float uT,uA[12];varying vec3 vC;void main(){vec3 p=position;p.y=mod(p.y-uT*(.012+.03*aQ.x),aTop);
        p+=vec3(sin(uT*.11+aQ.x*40.)+.5*sin(uT*.23+aQ.y*31.),.35*sin(uT*.17+aQ.z*27.),cos(uT*.09+aQ.y*37.)+.5*cos(uT*.21+aQ.z*23.))*.16;vec4 mv=viewMatrix*vec4(p,1.);int i=int(aQ.w+.5);
        float a=uA[i]*smoothstep(0.,.5,p.y)*smoothstep(aTop,aTop-1.5,p.y)*(.25+.75*aQ.z*aQ.z)*(.65+.35*sin(uT*(.5+aQ.x)+aQ.y*50.))*smoothstep(.4,1.6,-mv.z);
        vC=(i==11?vec3(1.10,1.27,1.55):vec3(1.25,.92,.60))*a*.62;gl_PointSize=clamp(15./-mv.z,1.4,4.5);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: 'varying vec3 vC;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(vC*exp(-dot(q,q)*14.),1.);}'})); S.add(m); return m; })();
  const CH = buildChapel({THREE, scene: S, X, ZB, H});
  const NV = buildNave({THREE, scene: S, X, H, z0: ZF - .02, z1: -1094.2, bays: PIL.slice(0, 7).map(z => z - 3.5)});
  // illuminated details: thin warm lines in the floor along the nave, cool round the dock, a lit slot over each speaker bay
  const LINES = [], lineIM = (() => { const L = [];
    for (const s of [-1, 1]) { L.push([s * 10.4, -1055, -1082, .05, warm, 1]); L.push([s * (PIT + .05), ZF, PZ, .05, new THREE.Color('#7fd0ff'), 0]); }
    L.push([-PIT, PZ - .05, PZ - .05, 0, new THREE.Color('#7fd0ff'), 0, 2 * PIT]);
    for (const s of [-1, 1]) L.push([s * (HW + .15), PIL[2] - .7, PIL[6] + .7, 4.2, warm, 2]);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: true}), L.length); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 3), 3);
    L.forEach((l, i) => { const [dx, za, zb, y, col, stage, wx] = l; im.setMatrixAt(i, new THREE.Matrix4().compose(V3(X(dx + (wx ? wx / 2 : 0)), y + .005, (za + zb) / 2), new THREE.Quaternion(), V3(wx || .03, .012, wx ? .03 : Math.abs(za - zb)))); LINES.push({col: col.clone(), stage}); });
    S.add(im); return im; })();

  // ---------- the instruments: one InstancedMesh per material per model ----------
  const loader = new GLTFLoader(), url = n => new URL('../../assets/models/' + n + '.glb', import.meta.url).href;
  const names = ['guitar', 'bass', 'gstand', 'gstand_bass', 'drumkit', 'piano', 'music_stand', 'sheet', 'amp', 'monitor', 'hero_guitar', 'combo', 'office_chair', 'crate', 'lps', 'lp_loose', 'tapes', 'metronome', 'stool', 'leads', 'jacket'];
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
      mt.envMapIntensity = opt.env ?? .35;
      const im = new THREE.InstancedMesh(o.geometry, mt, list.length);
      list.forEach((M, i) => im.setMatrixAt(i, _m.multiplyMatrices(M, o.matrixWorld)));
      if (opt.tint && opt.tint[mt.name]) list.forEach((_, i) => im.setColorAt(i, opt.tint[mt.name](i)));
      im.castShadow = !!opt.shadow; im.receiveShadow = true; S.add(im); out.push(im); });
    return out; }
  // guitar and bass pairs, facing the nave's axis; finishes through the body's tint over its authored burst
  const FIN = [[1, 1, 1], [1, .42, .36], [.2, .2, .23], [.62, .86, .8], [.95, .75, .5], [.34, .4, .62], [1, 1, 1], [.2, .2, .23]].map(c => new THREE.Color(...c));
  const gs = [], bs = [], gst = [], bst = [], amps = [];
  // seated in the stand (owner review 2: they fell through it): the body's lower bout on the cradle pads, its front inside the rubber
  // fingers, the neck's back against the yoke's pad 46 mm in front of the tube, leaning back .045 rad. stand-local, from the models
  const onStand = top => { const lean = .045, h = top + .035 - .0925; return new THREE.Matrix4().compose(V3(0, .0925, .041 + h * Math.tan(lean)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-lean, 0, 0)), V3(1, 1, 1)); };
  const ON_G = onStand(.74), ON_B = onStand(.98);
  PAIRS.forEach((z, i) => { for (const s of [-1, 1]) { const ry = -s * Math.PI / 2 + s * .12, x = X(s * PX);
    gst.push(place(x, 0, z + .45, ry)); gs.push(place(x, 0, z + .45, ry).multiply(ON_G));
    bst.push(place(x, 0, z - .45, ry)); bs.push(place(x, 0, z - .45, ry).multiply(ON_B)); } });
  inst('gstand', gst); inst('gstand_bass', bst);
  inst('guitar', gs, {tint: {Body: i => FIN[i % FIN.length]}}); inst('bass', bs, {tint: {Body: i => FIN[(i + 3) % FIN.length]}});
  // four kits, two on each riser, turned toward the axis
  const kits = []; for (const s of [-1, 1]) for (const z of [-1085.6, -1090.6]) kits.push(place(X(s * 12.6), RIS.y, z, s * -1.05));
  inst('drumkit', kits, {tint: {Shell: i => [new THREE.Color(.55, .14, .12), new THREE.Color(.16, .17, .2), new THREE.Color(.16, .17, .2), new THREE.Color(.55, .14, .12)][i]}});
  for (const s of [-1, 1]) for (const z of [-1084.4, -1088.2, -1092]) amps.push(place(X(s * 17.4), RIS.y, z, -s * Math.PI / 2));
  inst('amp', amps);
  // the speaker walls: modules stacked into the nave's bays, the way the drawers stack in Threshold
  const mons = []; for (const s of [-1, 1]) for (let k = 2; k <= 5; k++) { const zc = (PIL[k] + PIL[k + 1]) / 2; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) mons.push(place(X(s * (HW + .58)), .22 + r * 1.18 + .05, zc + (c - 1.5) * 1.2, -s * Math.PI / 2)); }
  inst('monitor', mons, {env: .2});
  // the centrepiece (owner review 2): the Archive's black guitar on its own stand, on a low plinth under the apse's light
  const HERO_G = V3(X(0), .6, -1101.6), PL = {r: .62, h: .32};
  { const pm = new THREE.Mesh(new THREE.CylinderGeometry(PL.r, PL.r + .04, PL.h, 48), new THREE.MeshStandardMaterial({color: '#141416', roughness: .32, metalness: .1, envMapIntensity: .4}));
    pm.position.set(HERO_G.x, HERO_G.y + PL.h / 2, HERO_G.z); pm.castShadow = pm.receiveShadow = true; S.add(pm);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(PL.r + .005, .006, 6, 64), new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 1.1, .7)}));
    rim.rotation.x = Math.PI / 2; rim.position.set(HERO_G.x, HERO_G.y + PL.h + .002, HERO_G.z); S.add(rim); }
  const HERO_M = place(HERO_G.x, HERO_G.y + PL.h, HERO_G.z, 0);
  inst('gstand', [HERO_M.clone()], {shadow: true}); inst('hero_guitar', [HERO_M.clone().multiply(ON_G)], {shadow: true, env: .9});
  // the piano at the apse's side, keyboard toward the nave
  const PIANO = V3(X(-6.6), .6, -1101.0);
  inst('piano', [place(PIANO.x, PIANO.y, PIANO.z, 0)], {shadow: true, env: .5});
  // its bench is part of the model now (assets/blender/piano.py), 0.62 m in front of the keys
  // music stands round the piano, desks outward, so whoever plays from them faces the piano
  const STANDS = [-62, -26, 26, 62].map(a => { const r = a * Math.PI / 180, cz = -1101.4 + .1; return {x: X(Math.sin(r) * 3.95), z: cz + Math.cos(r) * 3.95, ry: r}; });
  inst('music_stand', STANDS.map(p => place(p.x, .6, p.z, p.ry)), {shadow: true});
  // in the desk's tray, against its back: the hinge's height and the lean are the model's own (assets/blender/props.py, STAND_Z and STAND_TILT). they were typed in twice and
  // did not agree, so every sheet stood off its stand (owner, 2026-12-21: "the tab text isn't directly on the holder")
  const SHEET_ON = new THREE.Matrix4().makeTranslation(0, 1.06, 0).multiply(new THREE.Matrix4().makeRotationX(-.42)).multiply(new THREE.Matrix4().makeTranslation(0, .0016, .0015));
  const sheetTex = notationTexture(THREE);
  let sheetMesh = null; G.sheet.traverse(o => { if (o.isMesh) sheetMesh = o; });
  sheetMesh.material.map = sheetTex; sheetMesh.material.needsUpdate = true;
  const PUZ_I = 2;   // the stand right of the axis, nearest the nave
  const sheetMs = STANDS.map((p, i) => place(p.x, .6, p.z, p.ry).multiply(SHEET_ON)).filter((_, i) => i !== PUZ_I);
  // one on the piano's desk (owner review 2: it floated): standing on the desk's lip, flat to its face (assets/blender/piano.py: the desk
  // group at y .40, z Z1 - .02, tilted -.26; its face 9 mm in front, the lip's top 20 mm up)
  sheetMs.push(place(PIANO.x, PIANO.y, PIANO.z, 0).multiply(new THREE.Matrix4().makeTranslation(0, .96, -.40)).multiply(new THREE.Matrix4().makeRotationX(-.26)).multiply(new THREE.Matrix4().makeTranslation(0, .02, .0095)));
  inst('sheet', sheetMs, {shadow: true});
  // ---------- what somebody left lying about (owner brief 2026-12-22; assets/blender/music_props.py): at the rims of the pools of light, outside the arcade, clear of the
  // aisle and of the seven's lines on the floor. LEFT: [x0, x1, z0, z1] of what you cannot walk through, room-local dx
  const LEFT = [], put = (dx, z, turn = 0, r = 0, y = 0) => { if (r) LEFT.push([dx - r, dx + r, z - r, z + r]); return place(X(dx), y, z, -Math.sign(dx) * Math.PI / 2 + turn); };   // turned to the aisle, then by `turn`
  const stack = put(-11.0, -1059.75, -.3, .55), crates = [put(9.6, -1060.35, .22, .42), put(9.86, -1060.84, -.3, .42)], seat = put(-9.8, -1073.6, -.75, .5), last = put(9.65, -1080.05, .5, .42);
  inst('amp', [stack]); inst('leads', [stack]); inst('combo', [put(-11.3, -1058.5, .4, .45)]);
  inst('crate', [...crates, last.clone().multiply(place(0, .3, 0, 0, Math.PI))]); inst('lps', crates); inst('lp_loose', [put(9.05, -1060.75, .8)]); inst('tapes', [put(9.7, -1057.55, -.5, .36)]);
  inst('stool', [put(9.65, -1066.95, .4, .36)]); inst('office_chair', [seat]); inst('jacket', [seat]); inst('metronome', [last.clone().multiply(place(.02, .298, -.01, -.15))]);
  const stands = [put(-9.7, -1066.95, -.3, .36), put(9.75, -1070.45, .35, .36)], crooked = a => SHEET_ON.clone().multiply(place(0, .2225 * Math.abs(Math.sin(a)), 0, 0, 0, a));   // up on one corner
  inst('music_stand', stands); inst('sheet', [stands[0].clone().multiply(crooked(.075)), stands[1].clone().multiply(crooked(-.05)), put(9.0, -1069.85, 1.1).multiply(place(0, .003, 0, 0, -Math.PI / 2))]);
  // brass plaques on the piers between the bays: tracks nobody played. no numerals on them, or they would be taken for the lock's
  const TRACKS = [['Song for a Door Left Open', 'in the key of whoever came in'], ['Intro, Which Became Nothing', 'it was a very good intro'], ['The One You Hummed Once', 'never written down'], ['Slow One for the Drive Home', 'the drive was too short'], ['The Second Verse', 'still waiting for the first'],
    ['Untitled, for Later', 'later has not come round yet'], ['The Riff from the Car Park', 'nobody had a recorder'], ['Interlude for a Cow', 'the cow approved'], ['Encore, Not Asked For', 'the hall was already empty'], ['Last Song on the Tape', 'the tape ran out']];
  const plates = (() => { const CW = 640, RH = 384, c = document.createElement('canvas'); c.width = 2 * CW; c.height = 5 * RH; const g = c.getContext('2d'); let k = 23; const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#c9a25c'; g.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 5200; i++) { g.fillStyle = r() < .5 ? 'rgba(255,226,160,.10)' : 'rgba(70,44,14,.10)'; g.fillRect(r() * c.width - 60, r() * c.height, 60 + r() * 220, 1); }   // brushed
    g.textAlign = 'center'; const P = [], N = [], T = [], I = [], sp = PIL.slice(1, 6).flatMap(z => [[-1, z], [1, z]]), W = .23, HH = .138;
    TRACKS.forEach(([t, n], i) => { const x = (i % 2) * CW, y = (i >> 1) * RH, m = x + CW / 2, [s, z] = sp[i], e = g.createRadialGradient(m, y + RH / 2, 120, m, y + RH / 2, 400); e.addColorStop(0, 'rgba(60,34,8,0)'); e.addColorStop(1, 'rgba(48,28,8,.62)'); g.fillStyle = e; g.fillRect(x, y, CW, RH);
      g.strokeStyle = g.fillStyle = '#2b1a08'; g.lineWidth = 3; g.strokeRect(x + 24, y + 24, CW - 48, RH - 48); for (const a of [44, CW - 44]) for (const b of [44, RH - 44]) { g.beginPath(); g.arc(x + a, y + b, 8, 0, 7); g.fill(); }
      g.font = '600 21px Georgia, serif'; g.fillText('U N P L A Y E D', m, y + 92); g.font = `600 ${t.length > 24 ? 38 : 42}px Georgia, serif`; g.fillText(t, m, y + 188); g.fillRect(m - 70, y + 222, 140, 2.5); g.font = 'italic 27px Georgia, serif'; g.fillText(n, m, y + 280);
      const px = X(s * 18.36), b = i * 4; for (const [a, h] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(px, 1.55 + h * HH, z + s * a * W); N.push(-s, 0, 0); T.push((x + (a + 1) / 2 * CW) / c.width, 1 - (y + (1 - h) / 2 * RH) / c.height); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); LEFT.push([s * 18.05, s * 20, z - .5, z + .5]); });
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); geo.setIndex(I);
    const face = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map, bumpMap: map, bumpScale: 1.2, metalness: .72, roughness: .36, envMapIntensity: .9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0})), brass = new THREE.MeshStandardMaterial({color: '#8c6a34', metalness: .9, roughness: .4, envMapIntensity: .7});
    const back = new THREE.InstancedMesh(new THREE.BoxGeometry(.016, 2 * HH + .012, 2 * W + .012), brass, sp.length), stud = new THREE.InstancedMesh(new THREE.CylinderGeometry(.011, .011, .34, 10).rotateZ(Math.PI / 2), brass, 4 * sp.length);   // it stands off the fluted wall on four studs
    sp.forEach(([s, z], i) => { back.setMatrixAt(i, place(X(s * 18.369), 1.55, z)); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, h], j) => stud.setMatrixAt(i * 4 + j, place(X(s * 18.54), 1.55 + h * (HH - .02), z + a * (W - .02)))); });
    S.add(face, back, stud); return {face, at: sp}; })();
  // surfaces for them, worked out in the model's own metres, each let go before it is finer than a pixel: pebbled covering and woven cloth on the amplifiers, grain, twill
  const DETAIL = {   // q: metres on the face; px: metres per pixel; sets hg (height), may change diffuseColor and roughnessFactor
    Tolex: `float kf=smoothstep(.0035,.0009,px),a=n2(q*330.),b=n2(q*760.+7.);hg=(a*.65+b*.35)*.0011*kf;diffuseColor.rgb*=(.72+.62*mix(.5,a,kf))*(.80+.4*n2(q*9.));roughnessFactor=mix(.62,.50+.30*a,kf);diffuseColor.rgb+=vec3(.030,.026,.022)*smoothstep(.62,.9,n2(q*23.))*smoothstep(.45,.8,n2(q*4.));`,
    Grille: `float kf=smoothstep(.0045,.0012,px);vec2 w=q/.0042;float o=mod(floor(w.x)+floor(w.y),2.),th=mix(sin(fract(w.x)*3.14159),sin(fract(w.y)*3.14159),o);hg=th*.0010*kf;float big=step(.5,fract(q.x/.021+.5*step(.5,fract(q.y/.042))));
      diffuseColor.rgb*=mix(1.,mix(.55,1.5,o)*(.35+.75*th),kf)*mix(.80,1.22,big)*(.75+.5*n2(q*6.));`,
    Wood: `float kf=smoothstep(.006,.0015,px),g=n2(vec2(q.x*7.,q.y*85.)+n2(q*5.)*3.),f=n2(vec2(q.x*30.,q.y*420.));diffuseColor.rgb*=(.58+.62*g)*mix(1.,.80+.4*f,kf)*(.78+.44*n2(q*3.7+3.));roughnessFactor=clamp(roughnessFactor+(g-.5)*.2,.1,1.);hg=(g*.4+f*.3)*.0005*kf;`,
    Rubber: `diffuseColor.rgb+=.010;`,
    Denim: `float kf=smoothstep(.0030,.0008,px),t=.5+.5*sin((q.x+q.y)*3400.);hg=t*.0004*kf;diffuseColor.rgb*=mix(1.,.72+.6*t,kf)*(.78+.45*n2(q*31.))*(.85+.3*n2(q*7.));`};
  const KIND = {Tolex: 'Tolex', Grille: 'Grille', Crate: 'Wood', Walnut: 'Wood', 'Wood@office_chair': 'Wood', Denim: 'Denim', Rubber: 'Rubber'};
  const THINGS = /@(amp|combo|leads|crate|lps|lp_loose|tapes|stool|office_chair|jacket|metronome)$/;
  for (const [key, mt] of MODEL_MATS) { if (!THINGS.test(key)) continue; const kind = KIND[key] || KIND[key.split('@')[0]] || '';
    mt.customProgramCacheKey = () => 'left_' + kind; mt.onBeforeCompile = s => { s.uniforms.uKb = NV.U.uK; s.vertexShader = 'varying vec3 vPo;varying vec3 vNo;varying vec3 vWo;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vPo=position;vNo=normal;vWo=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;`);
      s.fragmentShader = `varying vec3 vPo;varying vec3 vNo;varying vec3 vWo;uniform float uKb;${NOISE}\n` + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {vec3 an=abs(vNo);vec2 q=an.x>an.y&&an.x>an.z?vPo.zy:an.y>an.z?vPo.xz:vPo.xy;float px=length(fwidth(vPo)),hg=0.;${DETAIL[kind] || ''}
        ${kind && 'vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float dhx=dFdx(hg),dhy=dFdy(hg);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);normal=normalize(abs(det)*normal-sign(det)*(dhx*r1+dhy*r2));'}}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 Nw=inverseTransformDirection(normal,viewMatrix),A=vec3(${X(0).toFixed(1)}+sign(vWo.x-(${X(0).toFixed(1)}))*${PX.toFixed(1)},0.,0.);float zz=clamp(floor((-1055.75-vWo.z)/6.5),0.,3.);A.z=-1059.-6.5*zz;A-=vWo;float a2=dot(A,A);vec3 al=A/sqrt(a2),vv=normalize(cameraPosition-vWo);
        vec3 dc=diffuseColor.rgb*(1.-.8*metalnessFactor);
        totalEmissiveRadiance+=vec3(1.30,.84,.50)*uKb*(dc*(max(dot(Nw,al),0.)*.8+.2)+pow(max(dot(Nw,normalize(al+vv)),0.),14.)*.030)*9./(a2+4.);
        // and, on the side away from the pool, a little of the blue the walls behind are washed with
        vec3 wl=normalize(vec3(sign(vWo.x-(${X(0).toFixed(1)}))*.75,.55,.35));float cw=max(dot(Nw,wl),0.);
        totalEmissiveRadiance+=vec3(.30,.44,.70)*uKb*(dc*.18+${kind === 'Tolex' ? '.020+.060' : '.006+.030'}*pow(max(dot(Nw,normalize(wl+vv)),0.),8.))*cw;}`); }; }
  // the riff's sheet: its own mesh, its own texture (the puzzle draws on it), a faint glow so it can be found
  const pz = STANDS[PUZ_I], puzzleTex = notationTexture(THREE), puzzleSheet = new THREE.Mesh(sheetMesh.geometry, new THREE.MeshStandardMaterial({color: '#e9e4d8', roughness: .9, emissive: '#ffe9c8', emissiveIntensity: 0, map: puzzleTex, emissiveMap: puzzleTex}));   // its own canvas: the puzzle draws the riff on it
  puzzleSheet.matrixAutoUpdate = false; puzzleSheet.matrix.copy(place(pz.x, .6, pz.z, pz.ry).multiply(SHEET_ON)); puzzleSheet.matrixWorldNeedsUpdate = true; puzzleSheet.castShadow = true; S.add(puzzleSheet);
  const sheetCentre = V3(0, .155, 0).applyMatrix4(puzzleSheet.matrix);
  // the first number, on the nave's floor (seven.js)
  const SEVEN = buildSeven({THREE, HX, foot: pz, audio: ctx.audio, pluck, hall}); S.add(SEVEN.G);
  // emissive bits that read in the dark: amp pilots, the desk's LEDs
  for (const [k, mt] of MODEL_MATS) if (/^(Pilot|LED|LEDAmber)@/.test(k)) { mt.userData.em = mt.emissive.clone(); if (mt.userData.em.getHex() === 0) mt.userData.em.copy(mt.color); mt.emissiveIntensity = 1; mt.emissive.setRGB(0, 0, 0); }

  // ---------- the plaque by the dock: the lore can be read again here ----------
  const plaque = new THREE.Group(); plaque.position.set(X(7.2), 0, DOCK.z - 1.5); plaque.rotation.y = Math.PI / 2 + .35;   // its reading side (local -z) toward the dock
  S.add(plaque);
  { const post = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.0, .3), MATS.steel); post.position.y = .5; post.castShadow = true; plaque.add(post);
    const top = new THREE.Mesh(new THREE.BoxGeometry(.78, .05, .52), MATS.steel); top.position.set(0, 1.04, .02); top.rotation.x = -.42; plaque.add(top);
    const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#e8dcc8'; g.textAlign = 'center'; g.font = '500 30px ui-monospace, Consolas, monospace'; g.fillText('THE ARCHIVE', 256, 120); g.fillText('OF UNPLAYED SONGS', 256, 166);
    g.font = '18px ui-monospace, Consolas, monospace'; g.globalAlpha = .55; g.fillText('sector 01', 256, 230);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.7, .44), new THREE.MeshBasicMaterial({map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false}));
    face.position.set(0, 1.04 + .91 * .027, .02 - .41 * .027); face.rotation.set(-Math.PI / 2 - .42, 0, Math.PI);   // on the tilted top, upright to its reader
    plaque.add(face); plaque.userData.face = face; }
  const PLAQUE_P = plaque.position.clone().setY(1.05);

  // ---------- where you can walk ----------
  const SOLID = [   // [x0, x1, z0, z1] in room-local dx; z absolute
    [-4.2, 4.2, DOCK.z - 4.2, ZF + 1], [-PIT - .05, PIT + .05, DOCK.z + 4.3, ZF + 1],   // under the slab (inSlab walks it) and the open pit ahead of it; from the slab's edge you step straight onto the floor
    [-11.2, -10.2, ZB, -1094.2], [10.2, 11.2, ZB, -1094.2],
    [-7.6, -5.6, -1103.9, -1099.9], [-.7, .7, -1102.3, -1100.9],                   // the piano and its bench; the guitar's plinth
    [6.9, 7.5, DOCK.z - 1.85, DOCK.z - 1.15],
  ];
  SOLID.push(...LEFT);
  for (const p of STANDS) SOLID.push([p.x - HX - .3, p.x - HX + .3, p.z - .3, p.z + .3]);
  PAIRS.forEach(z => { for (const s of [-1, 1]) SOLID.push([s * PX - .45, s * PX + .45, z - .95, z + .95]); });
  for (const s of [-1, 1]) { for (const z of [-1085.6, -1090.6]) SOLID.push([s * 12.6 - 1.25, s * 12.6 + 1.25, z - 1.2, z + 1.2]); SOLID.push([s * 16.9 - .2, s * 18.6, -1093, -1083.8]); }
  for (const z of PIL) for (const s of [-1, 1]) SOLID.push([s > 0 ? HW - 1.4 : -HW - 1.3, s > 0 ? HW + 1.3 : -HW + 1.4, z - 1, z + 1]);
  const free = (x, z) => { const dx = x - HX; if (Math.abs(dx) > HW - .45 || z > ZF - .5 || z < ZB + .5 || !CH.free(dx, z)) return false;
    return !SOLID.some(r => dx > Math.min(r[0], r[1]) && dx < Math.max(r[0], r[1]) && z > Math.min(r[2], r[3]) && z < Math.max(r[2], r[3])); };
  const floorY = (x, z) => { const dx = Math.abs(x - HX);
    if (dx < 10.2 && z < -1095.4) return z < -1096.1 ? .6 : .3;
    if (dx > RIS.x0 && dx < RIS.x1 && z < RIS.z0 + .55 && z > RIS.z1) return z < RIS.z0 ? RIS.y : .4;
    return 0; };

  // ---------- the arrival: light comes up in stages, near to far, the piano last ----------
  const R = {t0: null, sc: 1, visits: 0, k: 0}, _lc = new THREE.Color();
  const STAGE = {lines: 1.2, pilots: 2.6, lore: 21.5};
  function enter(){ R.visits++; R.t0 = null; R.sc = R.visits > 1 ? 2.2 : 1; R.lore = false; }
  function leave(){ R.t0 = null; }
  function update(t, dt){
    if (R.t0 === null) R.t0 = t; const k = (t - R.t0) * R.sc; R.k = k;
    for (const o of LIGHTS) o.L.intensity = o.I * sstep(o.at, o.at + 3.5, k);
    cones.forEach((o, i) => { aK.array[i] = moteA[i] = sstep(o.at, o.at + 3.5, k); }); aK.needsUpdate = true; moteA[11] = sstep(17, 20.5, k); coneMat.uniforms.uT.value = t;
    fixLamps.forEach((o, i) => { const a = sstep(o.at, o.at + 3.5, k) * 6; lenses.setColorAt(i, _lc.setRGB(1 * a, .86 * a, .7 * a)); }); lenses.instanceColor.needsUpdate = true;
    SEVEN.update(t, dt); fill.intensity *= 1 - Math.min(1, SEVEN.light());   // the room's own light gives way to it
    CH.U.uK.value = sstep(12, 20, k); NV.U.uK.value = sstep(3, 11, k); CH.U.uT.value = t;
    const tmp = new THREE.Color();
    LINES.forEach((l, i) => { const a = sstep(STAGE.lines + l.stage * 1.3, STAGE.lines + l.stage * 1.3 + 3, k) * (l.stage === 0 ? .7 : l.stage === 2 ? .45 : .6); lineIM.setColorAt(i, tmp.copy(l.col).multiplyScalar(a)); }); lineIM.instanceColor.needsUpdate = true;
    const pk = sstep(STAGE.pilots, STAGE.pilots + 2, k); for (const [key, mt] of MODEL_MATS) if (mt.userData.em) mt.emissive.copy(mt.userData.em).multiplyScalar(pk * (key.startsWith('Pilot') ? 2 : 1.4));
    plaque.userData.face.material.opacity = sstep(3, 6, k) * .9; plates.face.material.emissiveIntensity = .05 * sstep(8, 13, k);
    puzzleSheet.material.emissiveIntensity = (ctx.puzzleGlow ? ctx.puzzleGlow() : .05) * sstep(17, 20, k);
    if (!R.lore && k > STAGE.lore && R.visits === 1) { R.lore = true; ctx.onLore && ctx.onLore(); }
  }
  const targets = [
    {pos: sheetCentre.clone(), reach: 2.2, label: 'read the score', go: () => ctx.onPuzzle && ctx.onPuzzle(), on: () => true},
    {pos: PLAQUE_P, reach: 2.3, label: 'read the plaque', go: () => ctx.onPlaque && ctx.onPlaque(), on: () => true},
  ];
  return {scene: S, MATS, retry, vol, puzzleTex, free, floorY, enter, leave, update, targets, loaded: true, R, SEVEN, puzzleSheet, STANDS, LEFT, PIANO, HERO: HERO_G, DESK, SOLID, LIGHTS, shell,
    view: {dock: V3(HX, 0, DOCK.z - 6), piano: PIANO, guitar: HERO_G, desk: DESK, sheet: sheetCentre}};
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
