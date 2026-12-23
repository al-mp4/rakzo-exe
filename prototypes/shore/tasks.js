// THE BEACH OF TRUTH's task: 0, the moon dial, is the game's (owner, 2026-12-23: the eclipse is almost total as you arrive, and you push it back; the stars then form the last digit, as before).
// the three earlier prototypes (owner, 2026-12-18) stay behind ?task=1|2|3: each holds the eclipse short of totality (SHORE.ST.hold) until it is solved
//   0 the moon dial: a dark stone with the sky drawn on its face in light. put your hands on it and the moon is yours to push; get it off the sun. all its numbers: ECLIPSE, at the top of shore.js
//   1 the tide organ: eight stones in the shallows. the sea plays a phrase on them; play it back on A S D F G H J K
//   2 the signal: a receiver on the sand, listening. send it the link to the old San Andreas video
//   3 the writing in the sand: the program the beach runs is written above the waterline, and it has a bug: the moon goes the wrong way
import {piano, hall} from '../music/synth.js';
import {ECLIPSE} from './shore.js';

// one step of the pushing, nothing but numbers. M: the moon {x, y from the sun's middle, vx, vy, t}; ax, ay: which way the hands push; near: the nearest it may come; drag: the surge's pull; stall: how far it may go for now
export function stepMoon(M, dt, ax, ay, near, drag = 0, stall = 1, E = ECLIPSE){ const cl = x => Math.max(0, Math.min(1, x)), so = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ez = E.mercy.by ** Math.max(0, (M.n || 0) - E.mercy.after);   // after many surges all of it grows lighter
  M.t += dt; const a = M.dir = E.dir + E.sway * ez * Math.sin(M.t * 6.2832 / E.turn), cx = Math.cos(a), cy = Math.sin(a), d = Math.hypot(M.x, M.y) || 1e-6, n = Math.hypot(ax, ay) || 1, f = Math.exp(-dt * E.heavy);
  M.way = cl((M.x * cx + M.y * cy - E.closest) / (E.out - E.closest)); M.side = Math.abs(M.y * cx - M.x * cy);
  const pull = ez * (E.pull[0] + (E.pull[1] - E.pull[0]) * M.way + E.off * so(E.lane, E.lane * 2.5, M.side) + drag) + 3 * E.push * so(stall - .12, stall + .08, stall < 1 ? M.way : 0);
  M.vx = (M.vx + (ax / n * E.push - M.x / d * pull) * dt) * f; M.vy = (M.vy + (ay / n * E.push - M.y / d * pull) * dt) * f; M.x += M.vx * dt; M.y += M.vy * dt;
  const r = Math.hypot(M.x, M.y) || 1e-6; if (r < near) { M.x *= near / r; M.y *= near / r; const v = (M.vx * M.x + M.vy * M.y) / near; if (v < 0) { M.vx -= v * M.x / near; M.vy -= v * M.y / near; } }   // it rests there, and slides round
  if (r > .5) { M.x *= .5 / r; M.y *= .5 / r; M.vx = M.vy = 0; }
  M.gap = Math.hypot(M.x - E.out * cx, M.y - E.out * cy); M.in = M.gap < E.fit / ez ? M.in + dt : Math.max(0, M.in - dt * 2); return M.in > E.keep; }
// how far the moon can be pushed so many seconds after you arrive (ECLIPSE.time): it holds the pushing to the song
export function reach(age, T = ECLIPSE.time){ const at = [T.push, T.clips, T.last, T.end], i = at.findIndex(s => age < s); return i < 0 ? T.reach[3] : i === 0 ? T.reach[0] : T.reach[i - 1] + (T.reach[i] - T.reach[i - 1]) * (age - at[i - 1]) / (at[i] - at[i - 1]); }
// no new surge just before the clips, nor between them and the last push: the next one lands on the beat. shown: they have begun; on: one of them is up
export const quiet = (age, shown, on, T = ECLIPSE.time) => age > T.clips - 5 && age < T.clips || shown && !on && age < T.last;
// the surges. S {ht: seconds the hands have been on, at: when the next may come, n: how many, t0}; gives back how hard it pulls, and puts the strain (what you see and hear) in S.k
export function stepSurge(S, dt, held, way, hush = false, E = ECLIPSE){ const G = E.surge; if (held) S.ht += dt; S.began = false; if (hush) S.at = Math.max(S.at, S.ht + .1);
  if (S.t0 == null && held && S.ht >= S.at && way > G.from) { S.t0 = 0; S.n++; S.began = true; } if (S.t0 == null) { S.k = 0; return 0; }
  S.t0 += dt; const u = S.t0, w = Math.min(1, u / G.warn), o = Math.max(0, Math.min(1, (u - G.warn - G.last) / G.fade)); S.k = w * w * (3 - 2 * w) * (1 - o * o * (3 - 2 * o));
  if (o >= 1) { S.t0 = null; S.k = 0; S.at = S.ht + G.every[0] + (G.every[1] - G.every[0]) * Math.random(); return 0; }
  return u < G.warn ? 0 : G.pull * G.tire ** (S.n - 1) * (1 - o); }

// the last of the four numbers, written in the stars. it is what the original game gives last (its loader, "build 4"); change it here if the real lock differs
export const LAST_DIGIT = 4;
// the ten digits as lines between points, on a grid 6 wide and 10 tall, y down
const STROKES = ['3,0 1,1 0,3 0,7 1,9 3,10 5,9 6,7 6,3 5,1 3,0', '1,2 3,0 3,10', '0,2 1,.5 3,0 5,.5 6,2.5 5,5 0,10 6,10', '0,1 2,0 4,0 5.5,1.2 5.5,3.6 4,4.8 2.5,5 4,5.2 6,6.5 6,8.5 4,10 2,10 0,9', '4.5,10 4.5,0 0,7 6.3,7',
  '5.5,0 1,0 .5,4.5 3,4 5.2,4.8 6,7 5,9.3 3,10 0,9.2', '5,0 2,2 .4,5 0,7.5 1,9.4 3,10 5,9.4 6,7.5 5,5.5 3,4.8 1,5.6 .2,7', '0,0 6,0 2,10', '3,4.7 1,3.8 .6,2 1.5,.5 3,0 4.5,.5 5.4,2 5,3.8 3,4.7 .8,5.9 0,7.8 1,9.5 3,10 5,9.5 6,7.8 5.2,5.9 3,4.7', '1,10 4,8 5.6,5 6,2.5 5,.6 3,0 1,.6 0,2.5 1,4.5 3,5.2 5,4.4 5.8,3'];

const CSS = `
#panel.low{align-items:end;padding:0 0 9vh;justify-items:center;background:linear-gradient(0deg,rgba(0,0,0,.78),rgba(0,0,0,0) 45%)}
#panel.low .in{max-width:none;text-align:center}
@media (max-height:480px){#panel.low{padding-bottom:2vh}#panel.low .src{display:none}#panel.low .tk-keys{margin:0}#panel.low .tk-msg{margin-top:5px}#panel.low .x{margin-top:4px}}
.tk-keys{display:flex;gap:10px;justify-content:center;margin:18px 0 4px}
.tk-keys span{width:46px;padding:14px 0 10px;border:1px solid rgba(255,255,255,.14);font:12px var(--mono);color:var(--mute);transition:all .25s}
.tk-keys span.on{border-color:rgba(255,255,255,.7);color:#fff;background:rgba(255,255,255,.08)}
.tk-keys.md span{color:var(--ink);border-color:rgba(255,255,255,.4);background:rgba(0,0,0,.45);cursor:pointer;touch-action:none}.tk-keys.md span.on{border-color:#fff;background:rgba(255,255,255,.25)}.tk-msg.md{color:var(--ink);font-size:14px;text-shadow:0 0 8px #000}
.tk-in{width:100%;margin-top:10px;background:transparent;border:0;border-bottom:1px solid rgba(255,255,255,.25);color:var(--ink);font:14px var(--mono);padding:8px 0;outline:none}
.tk-code{font:14px/1.75 var(--mono);color:var(--ink);white-space:pre;margin:6px 0 0}
.tk-code input{background:transparent;border:0;border-bottom:1px solid rgba(255,255,255,.35);color:#fff;font:inherit;width:15ch;outline:none;padding:0}
.tk-msg{font:12px var(--mono);color:var(--mute);min-height:1.6em;margin-top:14px;letter-spacing:.04em}`;

// sha-256 hex of a string (the video id is checked by its hash, as the Vault's answers are)
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
// the 11-character id from any YouTube link: watch?v=, youtu.be/, shorts/, embed/, or the bare id
export const ytId = s => { const m = String(s).trim().match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/))([\w-]{11})(?![\w-])/) || String(s).trim().match(/^([\w-]{11})$/); return m ? m[1] : null; };
// the third task's fix: the moon has to move toward the sun (it is to its left), one step at a time
export const fixes = s => /^(moon\.x\s*\+=\s*1|moon\.x\s*\+\+|\+\+\s*moon\.x|moon\.x\s*=\s*moon\.x\s*\+\s*1|moon\.x\s*=\s*1\s*\+\s*moon\.x)$/.test(String(s).replace(/;\s*$/, '').trim());

export function buildTask(n, ctx){
  const {THREE, SHORE, ui} = ctx, scene = SHORE.scene, $ = s => document.querySelector(s);
  if (!document.getElementById('tk-css')) { const st = document.createElement('style'); st.id = 'tk-css'; st.textContent = CSS; document.head.appendChild(st); }
  const dark = new THREE.MeshBasicMaterial({color: new THREE.Color(.012, .012, .014)});
  const ST = {n, solved: false};
  const done = () => { if (ST.solved) return; ST.solved = true; SHORE.ST.hold = Infinity; };   // the moon closes: totality 5-10 s later
  // the panel's own key handling: text fields keep their keys from the game (e and esc would close the panel, wasd would be read)
  const guard = el => { el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') ui.closePanel(); }); el.addEventListener('pointerup', e => e.stopPropagation()); };   // a tap in it must not close the panel (touch)
  const bus = () => { const a = ctx.audio(); if (!a) return null; if (!ST.bus || ST.bus.AC !== a.AC) { const g = a.AC.createGain(), rv = hall(a.AC, 5), wet = a.AC.createGain(); wet.gain.value = .5;
    g.connect(a.out); g.connect(rv); rv.connect(wet); wet.connect(a.out); ST.bus = {AC: a.AC, in: g}; } return ST.bus; };

  const T = n === 0 ? moonDial() : n === 1 ? organ() : n === 2 ? signal() : sandCode();
  SHORE.ST.hold = T.hold;
  return {ST, targets: T.targets, update: T.update, test: T.test, done};

  // ---- 0. THE MOON DIAL ----------------------------------------------------------------------------------------------------------
  // the moon has all but covered the sun, and it draws nearer. put your hands on the stone and push it off, out along a thread of light to an empty ring that hangs beside the sun and swings slowly; hold it there and
  // it lets go. it is heavy, the sun draws it back, more so off the thread, and every few seconds it surges and is stronger than you. half way out the sky begins to show you things. when it is stopped the stars come
  // out, and some of them leave their places and form the number
  function moonDial(){
    const X = 1.5, Z = 3.3, Y = SHORE.floorY(X, Z), H = 1.02, HOME = [-.6, .27], E = ECLIPSE;
    const M = {x: E.arrive * Math.cos(E.dir), y: E.arrive * Math.sin(E.dir), vx: 0, vy: 0, t: 0, in: 0, way: 0, top: 0, n: 0, dir: E.dir, held: false, lock: null, k: 0, keys: {}, told: false, face: 0}, S = {ht: 0, at: E.surge.first, n: 0, t0: null, k: 0};
    SHORE.ST.moon = [M.x, M.y]; SHORE.ST.from = 52;
    // the stone: one of the beach's boulders, its top cut to a slope that faces you
    const g = scene.userData.stone(9, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * .62, z = p.getZ(i) * .52; p.setXYZ(i, x, Math.min(p.getY(i) * 1.25 + .35, H - z * .62), z); }
    g.computeVertexNormals(); const body = new THREE.InstancedMesh(g, scene.userData.landM, 1); body.setMatrixAt(0, new THREE.Matrix4().makeRotationY(.12).setPosition(X, Y, Z)); body.frustumCulled = false; body.layers.enable(1); scene.add(body);
    SHORE.ROCKS.push([X, Z, .85]);   // solid, like the others
    // its face: the sun's ring, the moon, and a faint track of where the moon has been let go
    const fm = new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, uniforms: {uM: {value: new THREE.Vector2()}, uK: {value: 0}, uH: {value: 0}, uT: {value: 0}, uE: {value: 0}, uG: {value: new THREE.Vector2()}},
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec2 uM,uG;uniform float uK,uH,uT,uE;varying vec2 vU;
        void main(){vec2 p=(vU-vec2(.66,.42))*vec2(1.,.62)*1.3;float s=length(p),m=length(p-uM),px=.0035;   // the same radians as the sky
          float sun=exp(-abs(s-.1)/px)*1.5+exp(-abs(s-.1)*38.)*.22,disk=smoothstep(.1,.094,s)*.5;
          float cut=smoothstep(.1015,.0955,m),edge=exp(-abs(m-.1)/px)*(.55+.9*uH+.25*sin(uT*1.7)*(1.-uH));
          vec3 c=vec3(1.9,.72,.2)*(sun+disk)*(1.-cut*.96)+vec3(1.25,1.2,1.15)*edge+vec3(.55,.62,.72)*exp(-abs(length(p-uG)-.1)/px)*.8*uE;   // the empty ring
          gl_FragColor=vec4(c*uK,clamp(max(c.r,cut*.9)*uK*1.2,0.,.92));}`});
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.66, .5), fm); face.position.set(X, Y + H + .012, Z); face.rotation.set(-Math.PI / 2 + Math.atan(.62), 0, 0); face.rotation.order = 'YXZ'; face.rotation.y = .12; face.renderOrder = 2; scene.add(face);
    // the way out, in the sky while your hands are on the stone: a thread of light from the sun, and at its end the empty ring the moon has to fill. laid out in the moon's own measure, right of and above the sun
    const gm = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: {uSun: SHORE.U.uSun, uG: fm.uniforms.uG, uM: fm.uniforms.uM, uK: {value: 0}, uI: {value: 0}, uS: SHORE.U.uStr, uT: {value: 0}},
      vertexShader: 'uniform vec3 uSun;varying vec2 vP;void main(){vP=position.xy;vec3 r=vec3(1.,0.,0.),u=normalize(cross(r,uSun));gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+normalize(uSun+r*vP.x+u*vP.y)*3000.,1.);}',
      fragmentShader: `uniform vec2 uG,uM;uniform float uK,uI,uS,uT;varying vec2 vP;
        void main(){vec2 g=normalize(uG),q=vP-uG;float w=max(fwidth(vP.x)*1.1,.0011),l=length(q),along=dot(vP,g),side=abs(vP.y*g.x-vP.x*g.y),moon=smoothstep(.100,.103,length(vP-uM));
          float ring=exp(-pow((l-.1015)/w,2.))*(.62+.38*sin(atan(q.y,q.x)*24.+uT*.5))+exp(-abs(l-.1015)*70.)*.10;
          float line=exp(-pow(side/w,2.))*smoothstep(.09,.13,along)*smoothstep(.1015,.106,l)*step(along,length(uG))*(.45+.55*sin(along*260.+uT*2.6))*moon;
          vec3 c=mix(vec3(.50,.56,.66),vec3(1.5,.62,.34),uI)*(ring*(.55+1.1*uI)+line*.7);gl_FragColor=vec4(c*uK*(1.-.55*uS),1.);}`});
    const guide = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 16, 16), gm); guide.frustumCulled = false; guide.visible = false; guide.renderOrder = -.6; scene.add(guide);
    // the stars: scattered over the upper sky; the last DN of them have a second place, on the digit's strokes
    const N = 1500, DN = 46, D0 = new THREE.Vector3(0, Math.sin(.2 + .43), -Math.cos(.2 + .43)), a = new Float32Array(N * 3), b = new Float32Array(N * 3), s = new Float32Array(N * 3); let sd = 41; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    // DN places evenly along the digit's strokes, a little loose, the way real constellations are; each corner is a bright one
    const spots = (() => { const P = STROKES[LAST_DIGIT].split(' ').map(q => q.split(',').map(Number)), L = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])), all = L.reduce((x, y) => x + y), out = P.map(q => [...q, 1]), rest = DN - P.length;
      for (let i = 0; i < rest; i++) { let q = (i + .5) / rest * all, k = 0; while (q > L[k]) q -= L[k++]; const f = q / L[k]; out.push([P[k][0] + (P[k + 1][0] - P[k][0]) * f + (r() - .5) * .22, P[k][1] + (P[k + 1][1] - P[k][1]) * f + (r() - .5) * .22, 0]); } return out; })();
    const up = new THREE.Vector3(0, Math.cos(.63), Math.sin(.63)), v = new THREE.Vector3();
    for (let i = 0; i < N; i++) { const z = Math.pow(r(), .8) * .96 + .04, az = r() * 6.283, h = Math.sqrt(1 - z * z), j = i - (N - DN); v.set(Math.sin(az) * h, z, -Math.cos(az) * h);
      if (j >= 0) { const w = .75 * (r() - .5), e = .12 + r() * .8; v.set(Math.sin(w) * Math.cos(e), Math.sin(e), -Math.cos(w) * Math.cos(e)); }   // these start in front of you, so you see them go
      v.toArray(a, i * 3); if (j >= 0) v.copy(D0).addScaledVector(up, (5 - spots[j][1]) * .033).setX((spots[j][0] - 3) * .033).normalize(); v.toArray(b, i * 3);
      s.set([j >= 0 ? (spots[j][2] ? 1.4 : .4 + .6 * r()) : .18 + .6 * Math.pow(r(), 5), r(), j >= 0 ? 1 : 0], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(a, 3)); sg.setAttribute('b', new THREE.BufferAttribute(b, 3)); sg.setAttribute('s', new THREE.BufferAttribute(s, 3));
    const sm = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: {uA: {value: 0}, uF: {value: 0}, uT: {value: 0}, uP: {value: 1}, uMoon: SHORE.U.uMoon, tCA: SHORE.U.tCA, tCB: SHORE.U.tCB, uMix: SHORE.U.uMix},
      vertexShader: `attribute vec3 b,s;uniform float uA,uF,uT,uP,uMix;uniform vec3 uMoon;uniform sampler2D tCA,tCB;varying vec3 vC;void main(){float k=clamp(uF*1.5-s.y*.5,0.,1.);k=k*k*(3.-2.*k);vec3 d=normalize(mix(position,b,k*s.z)+vec3(sin(k*3.1416)*.05*(s.y-.5),0.,0.));
        float on=clamp(uA*2.2-s.y*1.2,0.,1.),tw=.82+.18*sin(uT*(1.+2.*s.y)+s.y*40.);vC=mix(vec3(1.,.86,.72),vec3(.86,.93,1.1),fract(s.y*7.))*s.x*on*tw*mix(1.,1.9,k*s.z)*mix(1.,.55,uF*(1.-s.z));
        vec2 cu=vec2(atan(d.x,-d.z)/6.28318+.5,sqrt(max(d.y,0.)));float cl=mix(textureLod(tCA,cu,1.).a,textureLod(tCB,cu,1.).a,uMix);vC*=mix(cl,1.,s.z*k*.85)*smoothstep(.1,.108,acos(clamp(dot(d,uMoon),-1.,1.)));   // behind the clouds and the moon; the number shines through
        vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+d*3000.,1.);gl_Position=p;gl_PointSize=uP*(2.4+4.4*s.x+2.5*k*s.z);}`,
      fragmentShader: 'varying vec3 vC;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q)*4.;gl_FragColor=vec4(vC*(exp(-d*9.)*2.6+exp(-d*2.6)*.3)*smoothstep(1.,.6,d),1.);}'});
    const stars = new THREE.Points(sg, sm); stars.frustumCulled = false; stars.visible = false; stars.renderOrder = -.7; scene.add(stars); stars.onBeforeRender = rd => { sm.uniforms.uP.value = rd.getDrawingBufferSize(new THREE.Vector2()).y / 1000; };
    const KEY = {a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0], w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1]};
    const press = (k, on) => { if (!KEY[k]) return; M.keys[k] = on; const el = document.getElementById('md-' + ({arrowleft: 'a', arrowright: 'd', arrowup: 'w', arrowdown: 's'}[k] || k)); if (el) el.classList.toggle('on', on); };
    const kd = e => press(e.key.toLowerCase(), true), ku = e => press(e.key.toLowerCase(), false), drop = () => { for (const k in M.keys) press(k, false); };
    const SAY = {push: 'it is closing over the sun. push it off, out to the empty ring.', surge: 'it is stronger than you. hold on.', back: 'push it back.', sky: 'the sky remembers.', keep: 'hold it there.', done: 'there. it lets the sun go.'};
    const tell = k => { const m = document.getElementById('tk-msg'); if (m && m.textContent !== SAY[k]) m.textContent = SAY[k]; };
    function open(){ SHORE.pictures.prime(); ui.openPanel(`<div class="src">the moon dial</div><div class="tk-keys md">${[['a', '←'], ['w', '↑'], ['s', '↓'], ['d', '→']].map(([k, t]) => `<span id="md-${k}">${k} ${t}</span>`).join('')}</div>
      <div class="tk-msg md" id="tk-msg">${SAY.push}</div><div class="x">${ui.closeHint()}</div>`, () => { $('#panel').classList.add('low'); addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', drop); M.held = true; M.face = 1;
        for (const k of 'awsd') { const sp = $('#md-' + k); guard(sp); sp.addEventListener('pointerdown', e => { try { sp.setPointerCapture(e.pointerId); } catch (_) {} press(k, true); }); for (const n of ['pointerup', 'pointercancel']) sp.addEventListener(n, () => press(k, false)); } });   // mouse and touch
      ui.onClose(() => { $('#panel').classList.remove('low'); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', drop); drop(); M.held = false; M.face = 0; }); }
    const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    let song = 1; const duck = (k, sec) => { if (k !== song) { song = k; ui.duck && ui.duck(k, sec); } };   // the song gives way to a surge and to the sky, and comes back
    SHORE.pictures.onStart = () => { S.at = S.ht; };   // each picture comes with a surge
    return {hold: 57, targets: [{pos: new THREE.Vector3(X, Y + H, Z), reach: 2.4, label: 'put your hands on the stone', go: open, on: () => M.lock == null}],
      update(t, dt){ const pics = SHORE.pictures, ST = SHORE.ST; if (ST.age > E.hint && !M.told) { M.told = true; if (!M.held && !S.ht) ui.say && ui.say('the moon is closing over the sun. do not let it.'); }
        if (M.lock == null) { let ax = 0, ay = 0; if (M.held) for (const k in M.keys) if (M.keys[k]) { ax += KEY[k][0]; ay += KEY[k][1]; }
          if (pics.on && S.t0 == null && S.at > S.ht) S.at = Infinity; else if (!pics.on && S.at === Infinity) S.at = S.ht + 2.5;   // while they show, no others; one more after the last
          const drag = stepSurge(S, dt, M.held, M.way, quiet(ST.age, M.pics, pics.on)), far = reach(ST.age), won = stepMoon(M, dt, ax, ay, E.arrive + (E.closest - E.arrive) * ss(0, E.creep, ST.age), drag, pics.on ? Math.min(E.sky.stall, far) : far);
          M.top = Math.max(M.top, M.way); if (S.began) { SHORE.roar(); if (ST.age > E.time.end) M.n++; } if (M.held && ST.age > E.time.clips && M.top > E.sky.at && !M.pics) M.pics = pics.start();
          if (M.held) tell(S.k > .3 ? 'surge' : M.in > .1 ? 'keep' : pics.on ? 'sky' : S.n ? 'back' : 'push');
          if (won) { M.lock = t; done(); tell('done'); setTimeout(() => M.held && ui.closePanel(), 1500); }
        } else { S.k *= Math.exp(-dt * 2); const f = 1 - Math.exp(-dt * .45 * ss(0, 3, t - M.lock)); M.x += (HOME[0] - M.x) * f; M.y += (HOME[1] - M.y) * f; }   // it lets go, and drifts off to where it will wait
        ST.strain = S.k; duck(Math.min(S.k > .15 ? E.surge.song : 1, pics.on ? E.sky.song : 1), S.k > .15 || pics.on ? 1.2 : 3);
        ST.moon[0] = M.x; ST.moon[1] = M.y; M.k += ((M.held && M.lock == null ? 1 : 0) - M.k) * (1 - Math.exp(-dt * 2.5)); SHORE.U.uHand.value = M.k;
        const e = M.lock == null ? 0 : t - M.lock; if (M.face && e < 2.6) ui.face && ui.face(0, .24, 1 - Math.exp(-dt * 2)); else if (e > 0 && e < 9) ui.face && ui.face(0, .42, 1 - Math.exp(-dt * .9));   // your eyes go to the sky, then up to the stars
        fm.uniforms.uM.value.set(M.x, M.y); fm.uniforms.uG.value.set(E.out * Math.cos(M.dir), E.out * Math.sin(M.dir)); fm.uniforms.uK.value = M.lock == null ? .8 + .2 * M.k : .8; fm.uniforms.uH.value = M.k; fm.uniforms.uT.value = t; fm.uniforms.uE.value = M.lock == null ? .35 + .65 * M.k : 0;
        gm.uniforms.uK.value = M.k; gm.uniforms.uI.value += ((M.gap < E.fit ? 1 : 0) - gm.uniforms.uI.value) * (1 - Math.exp(-dt * 6)); gm.uniforms.uT.value = t; guide.visible = M.k > .01;
        stars.visible = e > 1; sm.uniforms.uA.value = ss(1, 7, e); sm.uniforms.uF.value = Math.max(0, Math.min(1, (e - 5.5) / 8)); sm.uniforms.uT.value = t;
        if (e > 14 && !M.said) { M.said = true; ui.say && ui.say('the last number.'); } },
      test: {M, S, open, sm, spots, press}}; }

  // ---- 1. THE TIDE ORGAN ---------------------------------------------------------------------------------------------------------
  // eight stones stand in the shallows in a shallow arc, rising left to right like keys. each has a slit of light on its shore face that
  // wakes when its note sounds. the sea plays the phrase first (a wave seems to run along them); you play it back
  function organ(){
    const KEYS = 'asdfghjk', MIDI = [60, 62, 64, 65, 67, 69, 71, 72];
    // placeholder phrase until the owner's tabs: Jingle Bells (public domain), its first line: E E E, E E E, E G C D E
    const PHRASE = [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2], BEAT = [.32, .32, .64, .32, .32, .64, .32, .32, .48, .16, 1];
    const stones = MIDI.map((m, i) => { const x = (i - 3.5) * 1.5, z = -1.7 - .35 * Math.cos((i - 3.5) / 3.5 * 1.2), h = 1.5 + i * .09;
      const s = new THREE.Mesh(new THREE.BoxGeometry(.62, h + .6, .45), dark); s.position.set(x, h / 2 - .3, z); scene.add(s);
      const lm = new THREE.MeshBasicMaterial({color: 0x000000, fog: false}), slit = new THREE.Mesh(new THREE.PlaneGeometry(.05, h * .78), lm);
      slit.position.set(x, h * .45, z + .226); scene.add(slit); return {lm, k: 0, keep: 0}; });
    const O = {mode: 'idle', at: 0, seq: [], i: 0, got: 0};
    const hit = (i, vel = .55) => { stones[i].k = 1; const b = bus(); if (b) piano(b.AC, b.in, MIDI[i], b.AC.currentTime + .01, {vel, len: 2.2}); const el = document.getElementById('tk' + i); if (el) { el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 220); } };
    const msg = m => { const el = $('#tk-msg'); if (el) el.textContent = m; };
    const listen = (delay = .9) => { O.mode = 'sea'; O.i = 0; O.got = 0; O.at = O.t + delay; msg('the sea plays it first.'); };
    function key(e){ if (O.mode === 'off') return; const k = e.key.toLowerCase(), i = KEYS.indexOf(k);
      if (k === ' ') { e.preventDefault(); if (O.mode === 'you') listen(.3); return; }
      if (i < 0 || e.repeat || O.mode !== 'you') return; hit(i);
      if (i !== PHRASE[O.got]) { O.mode = 'wrong'; O.at = O.t + 1.6; msg('the stones go quiet. listen again.'); return; }
      if (++O.got === PHRASE.length) { O.mode = 'solved'; stones.forEach(s => s.keep = 1); msg('the stones keep the light.'); done(); setTimeout(() => ST.solved && ui.closePanel(), 3500); } }
    function open(){ ui.openPanel(`<div class="src">the tide organ</div><div class="tk-keys">${[...KEYS].map((k, i) => `<span id="tk${i}">${k}</span>`).join('')}</div>
      <div class="tk-msg" id="tk-msg"></div><div class="x">space · hear it again &nbsp;·&nbsp; ${ui.closeHint()}</div>`, () => { $('#panel').classList.add('low'); addEventListener('keydown', key);
      [...KEYS].forEach((k, i) => { const sp = $('#tk' + i); guard(sp); sp.addEventListener('pointerdown', () => key({key: k, repeat: false, preventDefault(){}})); });   // mouse and touch play too
      if (ST.solved) { O.mode = 'solved'; msg('the stones keep the light.'); } else listen(); });
      ui.onClose(() => { $('#panel').classList.remove('low'); removeEventListener('keydown', key); if (O.mode !== 'solved') O.mode = 'off'; }); }
    return {hold: 84, targets: [{pos: new THREE.Vector3(0, 1, -1.9), reach: 4.8, label: 'play the stones', go: open, on: () => true}],
      update(t, dt){ O.t = t;
        if (O.mode === 'sea' && t >= O.at) { if (O.i < PHRASE.length) { hit(PHRASE[O.i], .45); O.at = t + BEAT[O.i++] * 1.25; } else { O.mode = 'you'; O.got = 0; msg('now you.'); } }
        if (O.mode === 'wrong' && t >= O.at) listen(.2);
        for (const s of stones) { s.k = Math.max(s.keep * (.75 + .25 * Math.sin(t * 1.3)), s.k - dt * 1.4); s.lm.color.setRGB(3.2, 3.3, 3.5).multiplyScalar(s.k * s.k); } },
      test: {O, PHRASE, KEYS, open}}; }

  // ---- 2. THE SIGNAL --------------------------------------------------------------------------------------------------------------
  // a thin dark receiver stands up the beach. a white slit down its face pulses slowly, like a carrier with nothing on it. it is
  // listening for one thing of yours that is still out there. send the right link and a column of light goes up into the sky
  function signal(){
    // the answer: the sha-256 of the video's 11-character id. null until the owner gives the link: then any real YouTube link is accepted
    const ANSWER = null;
    const X = 9, Z = 5.5, Y = SHORE.floorY(X, Z), H = 5.2;
    const rx = new THREE.Mesh(new THREE.BoxGeometry(.7, H, .5), dark); rx.position.set(X, Y + H / 2 - .2, Z); scene.add(rx);
    const sm = new THREE.MeshBasicMaterial({color: 0x000000, fog: false}), slit = new THREE.Mesh(new THREE.PlaneGeometry(.045, H * .82), sm);
    slit.position.set(X, Y + H * .47, Z + .252); scene.add(slit);
    // the column: a soft additive band that faces you, rising from the receiver's top
    const bm = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: {uA: {value: 0}, uH: {value: 0}},
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float uA,uH;varying vec2 vU;void main(){float x=abs(vU.x-.5)*2.;float a=exp(-x*x*9.)+exp(-x*x*160.)*1.5;a*=smoothstep(uH,uH-.04,vU.y)*(1.-.6*vU.y)*smoothstep(0.,.01,vU.y);gl_FragColor=vec4(vec3(1.,1.,1.04)*a*uA*2.4,1.);}'});
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 600), bm); beam.position.set(X, Y + H - .2 + 300, Z); beam.visible = false; beam.frustumCulled = false; scene.add(beam);
    beam.onBeforeRender = (r, sc, cam) => { beam.rotation.y = Math.atan2(cam.position.x - X, cam.position.z - Z); beam.updateMatrixWorld(); };   // turns to face you
    const S = {sent: null, tries: 0};
    async function send(v){ const id = ytId(v), m = $('#tk-msg') || {};
      if (!id) { m.textContent = 'that is not a place a video lives.'; return; }
      const ok = ANSWER ? await sha(id) === ANSWER : true; S.tries++;
      if (!ok) { m.textContent = S.tries > 2 ? 'older than that. the one from San Andreas.' : 'the receiver hears it, and lets it go. not that one.'; return; }
      m.textContent = ANSWER ? 'received.' : 'received. (prototype: any real video link is accepted until the owner gives the real one)';
      S.sent = S.t; beam.visible = true; done(); setTimeout(() => ST.solved && ui.closePanel(), 2600); }
    function open(){ ui.openPanel(`<div class="src">receiver · listening</div><p>Something of yours is still out there, from years ago: a video you made in San Andreas.</p><p>This place wants it back. Send it the link.</p>
      ${ST.solved ? '<div class="tk-msg">received.</div>' : '<input class="tk-in" id="tk-in" placeholder="https://www.youtube.com/watch?v=..." spellcheck="false" autocomplete="off"><div class="tk-msg" id="tk-msg">enter · send</div>'}
      <div class="x">esc · close</div>`, () => { const i = $('#tk-in'); if (!i) return; guard(i); i.addEventListener('keydown', e => { if (e.key === 'Enter') send(i.value); }); setTimeout(() => i.focus(), 50); }); }
    return {hold: 84, targets: [{pos: new THREE.Vector3(X, Y + 1.5, Z + .3), reach: 3.6, label: 'the receiver', go: open, on: () => true}],
      update(t){ S.t = t; const k = S.sent == null ? .3 + .25 * Math.pow(.5 + .5 * Math.sin(t * 1.1), 4) : 1;
        sm.color.setRGB(3, 3.05, 3.2).multiplyScalar(k); if (S.sent != null) { const u = Math.min(1, (t - S.sent) / 5); bm.uniforms.uH.value = u * u * (3 - 2 * u); bm.uniforms.uA.value = .5 + .5 * Math.min(1, (t - S.sent) / 1.5); } },
      test: {S, send, open, setAnswer: null}}; }

  // ---- 3. THE WRITING IN THE SAND -------------------------------------------------------------------------------------------------
  // above the waterline, written in the wet sand, faintly lit: the little program this beach runs. the moon is to the left of the sun,
  // and the loop moves it further left, so it never arrives and the sky waits. read it, fix the line, and the moon comes across
  function sandCode(){
    const LINES = ['// the beach of truth', 'while (moon.x != sun.x) {', '    moon.x -= 1;', '}', 'eclipse();'];
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
    const draw = (fixed, glowLast) => { g.clearRect(0, 0, 1024, 512); g.font = '44px ui-monospace, Consolas, monospace'; g.textBaseline = 'top';
      LINES.forEach((l, i) => { const s = i === 2 && fixed ? '    moon.x += 1;' : l; g.fillStyle = i === 0 ? 'rgba(255,255,255,.45)' : i === 4 && glowLast ? '#fff' : i === 2 && !fixed ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.8)'; g.fillText(s, 60, 50 + i * 82); });
      tex.needsUpdate = true; };
    draw(false);
    const cm = new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(.55, .56, .6), polygonOffset: true, polygonOffsetFactor: -2});
    const X = -4.5, Z = 5.2, W = 6, D = 3, slope = Math.atan(.035);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(W, D), cm); plate.rotation.set(-Math.PI / 2 - slope, 0, 0); plate.position.set(X, SHORE.floorY(X, Z) + .015, Z); scene.add(plate);
    const C = {fixedAt: null};
    function check(v){ const m = $('#tk-msg'); if (!fixes(v)) { m.textContent = /\+/.test(v) ? 'closer. the sand does not take it.' : 'nothing moves.'; return; }
      m.textContent = 'the moon starts to move.'; draw(true); C.fixedAt = C.t; done(); setTimeout(() => ST.solved && ui.closePanel(), 2400); }
    function open(){ const body = ST.solved ? '    moon.x += 1;' : `    <input id="tk-in" value="moon.x -= 1;" spellcheck="false" autocomplete="off">`;
      ui.openPanel(`<div class="src">written in the sand</div><div class="tk-code">// the beach of truth\nwhile (moon.x != sun.x) {\n${body}\n}\neclipse();</div>
        <div class="tk-msg" id="tk-msg">${ST.solved ? '' : 'the moon is to the left of the sun. enter · write it'}</div><div class="x">esc · close</div>`,
        () => { const i = $('#tk-in'); if (!i) return; guard(i); i.addEventListener('keydown', e => { if (e.key === 'Enter') check(i.value); }); setTimeout(() => { i.focus(); i.select(); }, 50); }); }
    return {hold: 77, targets: [{pos: new THREE.Vector3(X, .3, Z), reach: 3.6, label: 'read the writing in the sand', go: open, on: () => true}],
      update(t){ C.t = t; cm.color.setRGB(.55, .56, .6).multiplyScalar(.85 + .15 * Math.sin(t * .8));
        if (C.fixedAt != null && !C.lit && SHORE.U.uTot.value > .99) { C.lit = true; draw(true, true); } },   // at totality the last line lights: eclipse();
      test: {C, check, open}}; }
}

// self-check of the two parsers (runs once, on import; costs nothing)
console.assert(ytId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3') === 'dQw4w9WgXcQ' && ytId('youtu.be/dQw4w9WgXcQ') === 'dQw4w9WgXcQ' && ytId('https://youtube.com/shorts/dQw4w9WgXcQ') === 'dQw4w9WgXcQ' && ytId('hello') === null, 'ytId');
console.assert(fixes('moon.x += 1;') && fixes('moon.x++') && fixes('moon.x = moon.x + 1;') && !fixes('moon.x -= 1;') && !fixes('moon.x += 2'), 'fixes');
