import {HA, MID, at, cast} from './ring.js';
// THE STRAY (owner, 2026-12-21: "one boulder accidentally hits one of the pillars and crashes and breaks down"). once, as the slab first sets out: the ring's
// blocks gather, one of them swings wide and goes into a pillar standing off to the right. both break; the top of the pillar leans away and comes down into
// the abyss in pieces. it is far off and slow, and nothing of it comes near the slab's way. afterwards the ring closes with one block missing, and a stump stands.
// both are broken beforehand (Voronoi cells, cut plane by plane); every piece then moves in closed form in the vertex shader. two draws, no per-frame work
export const SITE = {x: 240, z: -440, w: 13, top: 196, hit: 44}, T_HIT = 2.9;
const G = 9.8, LEAN = .15, OUT = 18, BACK = 14;
export function buildCrash({THREE, HAZE, SLAB_LIGHT, fogColor, uWarm, ring, r: R0}){
  const V = (x, y, z) => new THREE.Vector3(x, y, z); let s = 4177; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * r();
  // ---- cutting: a solid is its faces, each a ring of points with an outward normal; k 1 where it broke
  const cut = (F, n, d) => { const out = [], edge = [];   // keep n.x <= d
    for (const f of F) { const q = [], m = f.p.length; for (let i = 0; i < m; i++) { const a = f.p[i], b = f.p[(i + 1) % m], da = a.dot(n) - d, db = b.dot(n) - d; if (da <= 0) q.push(a); if (da * db < 0) { const c = a.clone().lerp(b, da / (da - db)); q.push(c); edge.push(c); } } if (q.length > 2) out.push({p: q, n: f.n, k: f.k}); }
    if (edge.length > 2) { const c = edge.reduce((a, e) => a.add(e), V(0, 0, 0)).divideScalar(edge.length), u = V(Math.abs(n.y) > .9 ? 1 : 0, Math.abs(n.y) > .9 ? 0 : 1, 0).cross(n).normalize(), w = n.clone().cross(u);
      edge.sort((a, b) => Math.atan2(a.clone().sub(c).dot(w), a.clone().sub(c).dot(u)) - Math.atan2(b.clone().sub(c).dot(w), b.clone().sub(c).dot(u)));
      out.push({p: edge.filter((e, i) => e.distanceToSquared(edge[(i + 1) % edge.length]) > 1e-6), n: n.clone(), k: 1}); }
    return out; };
  const cells = (F, S) => S.map((a, i) => { let c = F; S.forEach((b, j) => { if (i === j || !c.length) return; const n = b.clone().sub(a).normalize(); c = cut(c, n, n.dot(a.clone().add(b).multiplyScalar(.5))); }); return c; });
  const hexa = (P, q = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]]) => { const c = P.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(P.length);
    return q.map(i => { const p = i.map(j => P[j]), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(); if (n.dot(p[0].clone().sub(c)) < 0) { p.reverse(); n.negate(); } return {p, n, k: 0}; }); };
  // ---- the block, in the pose it strikes in. its outer face is round, so it is cut to four planes; the bow of the inner one is lost in the dust
  const O = V(SITE.x, SITE.hit, SITE.z), pose = {p: V(SITE.x - SITE.w - 27.5, SITE.hit - 4, SITE.z + 15), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(.5, .35, 1.1))};
  const M = new THREE.Matrix4().compose(pose.p, pose.q, V(1, 1, 1)), Q3 = new THREE.Matrix3().setFromMatrix4(M);
  let blk = hexa([[-1, -1, -1], [1, -1, -1], [1, 1.2, -1], [-1, 1.2, -1], [-1, -1, 1], [1, -1, 1], [1, 1.2, 1], [-1, 1.2, 1]].map(p => V(...at(...p)).multiplyScalar(R0)));
  for (let i = 0; i < 4; i++) { const a = (i - 1.5) / 2 * HA, n = V(Math.cos(a), Math.sin(a), 0); blk = cut(blk, n, (Math.cos(HA / 4) - MID * Math.cos(a)) * R0); blk.forEach(f => { if (f.n.equals(n)) f.k = 0; }); }
  const loc = M.clone().invert(), hitL = O.clone().applyMatrix4(loc).multiplyScalar(.55);
  const bs = [...Array(26)].map((_, i) => { const p = V(...at(rr(-1, 1), rr(-1, 1), rr(-1, 1))).multiplyScalar(R0); return i < 15 ? p.lerp(hitL, rr(.35, .8)) : p; });   // finer where it struck
  // ---- the pillar: a stump that stays, the struck length, and above it one body that leans, falls, and comes apart
  const w = SITE.w, pil = hexa([[-w, -420, -w], [w, -420, -w], [w, -420, w], [-w, -420, w], [-w, SITE.top, -w], [w, SITE.top, -w], [w, SITE.top, w], [-w, SITE.top, w]].map(p => V(...p)));
  const ps = [], role = []; const site = (x, y, z, k) => { ps.push(V(x, y, z)); role.push(k); };
  site(-6, SITE.hit - 42, 5, -1); site(7, SITE.hit - 36, -4, -1); site(3, SITE.hit - 47, 8, -1);
  for (let i = 0; i < 20; i++) site(rr(-w, w), SITE.hit + rr(-22, 21), rr(-w, w), 0);
  [[-3, 38], [5, 66], [-4, 96], [6, 124], [-2, 148]].forEach(([x, y], i) => site(x, SITE.hit + y, rr(-5, 5), i + 1));
  const O2 = V(SITE.x + w * .4, SITE.hit + 25, SITE.z);   // what the upper body turns about
  const A = {position: [], normal: [], aL: [], aM: [], aC: [], aV: [], aW: [], aK: []}, idx = [], pieces = [];
  // a piece is thrown again until it falls clear of the stump, and does not drift back into the ring's other blocks
  const _d = V(0, 0, 0), clear = (P, c, m) => { if (m.b || m.t > 1e8) return true; for (let t = 0; t < 8; t += .16) for (const p of P) { const k = m.w.length(), x = _d.copy(p).sub(c).applyAxisAngle(m.w.clone().divideScalar(k || 1), k * t).add(c).addScaledVector(m.v, t); x.y -= G / 2 * t * t;
    if (x.y < SITE.hit - 14 && Math.abs(x.x - SITE.x) < SITE.w + 3 && Math.abs(x.z - SITE.z) < SITE.w + 3) return false; if (t > .8 && x.x < SITE.x - 80 + t * 3) return false; } return true; };
  const add = (F, toW, rot, ty, mv) => { const pts = F.flatMap(f => f.p); if (pts.length < 4) return; const c = pts.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(pts.length).applyMatrix4(toW), at0 = pts.map(p => p.clone().applyMatrix4(toW)); let m; for (let i = 0; i < 200; i++) { m = mv(c); m.v.z *= 1 + i * .03; if (clear(at0, c, m)) break; } pieces.push({c, m, pts: at0});
    for (const f of F) { const b = A.position.length / 3, n = f.n.clone().applyMatrix3(rot); f.p.forEach(p => { const q = p.clone().applyMatrix4(toW); A.position.push(q.x, q.y, q.z); A.normal.push(n.x, n.y, n.z); A.aL.push(p.x, p.y, p.z); A.aM.push(f.n.x, f.n.y, f.n.z); A.aC.push(c.x, c.y, c.z); A.aV.push(m.v.x, m.v.y, m.v.z); A.aW.push(m.w.x, m.w.y, m.w.z); A.aK.push(ty, m.t, m.b, f.k); });
      for (let i = 2; i < f.p.length; i++) idx.push(b, b + i - 1, b + i); } };
  const spin = k => V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize().multiplyScalar(rr(.3, 1) * k);
  // the block comes on at about 45 m/s from the left: its pieces go on past the pillar on both sides or fall back from it, none through it
  const goes = c => { const d = c.clone().sub(O), side = d.z >= 0 ? 1 : -1, back = d.x < -w - 6; return {t: 0, b: 0, v: V(back ? rr(-2, 12) : rr(8, 22), rr(-6, 13) + d.y * .12, back ? d.z * .3 + rr(-14, 14) : side * rr(12, 26)), w: spin(.8)}; };
  for (const c of cells(blk, bs)) add(c, M, Q3, 0, goes);
  const mvP = new THREE.Matrix4().makeTranslation(SITE.x, 0, SITE.z), id3 = new THREE.Matrix3();
  cells(pil, ps).forEach((c, i) => add(c, mvP, id3, 1, k => role[i] < 0 ? {t: 1e9, b: 0, v: V(0, 0, 0), w: V(0, 0, 0)}
    : role[i] ? {t: 1.5 + .45 * (5 - role[i]), b: 1, v: V(0, 1.1 * (role[i] - 1), 0).add(V(rr(-.5, .5), 0, rr(-.8, .8))), w: spin(.16)}
    : (() => { const d = k.clone().sub(O); return {t: Math.max(0, (d.x + w) / 90) + rr(0, .1), b: 0, v: V(rr(9, 26) + d.x * .5, d.y * .35 + rr(-2, 9), d.z * 1.1 + rr(-7, 7)), w: spin(1.1)}; })()));
  // chips, thrown out of the strike
  for (let i = 0; i < 170; i++) { const q = V(rr(-w, w) - w, SITE.hit + rr(-22, 22), rr(-w, w)), z = rr(.5, 1) ** 3 * 3.4 + .25, P = [V(1, 1, 1), V(1, -1, -1), V(-1, 1, -1), V(-1, -1, 1)].map(p => p.multiplyScalar(z * .6).add(V(rr(-.4, .4), rr(-.4, .4), rr(-.4, .4)).multiplyScalar(z)).add(q));
    const cc = P.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(4), F = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]].map(t => { const p = t.map(j => P[j]), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(); if (n.dot(p[0].clone().sub(cc)) < 0) { p.reverse(); n.negate(); } return {p, n, k: 1}; });
    add(F, mvP, id3, 2, c => { const d = c.clone().sub(O); return {t: rr(0, .25), b: 0, v: V(rr(-24, 34), rr(-6, 26), Math.sign(d.z || 1) * rr(8, 34)), w: spin(5)}; }); }
  const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'aK' ? 4 : 3)); g.setIndex(idx);
  const U = {uTc: {value: -1}, uFog: {value: fogColor}, uWarm, uId: {value: 0}, uO: {value: O2}, uA: {value: V(-.5, 0, -.87)}};
  const MOVE = `uniform float uTc;uniform vec3 uO,uA;
    vec3 rot(vec3 v,vec3 a,float t){float c=cos(t),s=sin(t);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}
    vec3 body(vec3 p){float t=max(uTc-.1,0.);return uO+rot(p-uO,uA,2.*(1.-exp(-${(LEAN / 4).toFixed(4)}*t*t)))+vec3(15.*t,-${G / 2}*t*t,-3.*t);}`;   // the upper pillar, whole: it leans to the right and back, and falls as it leans
  const solid = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: U, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aL,aM,aC,aV,aW;attribute vec4 aK;varying vec3 vL,vM,vW,vN;varying vec2 vK;${MOVE}
      void main(){vL=aL;vM=aM;vK=vec2(aK.x,aK.w);float t=max(uTc-aK.y,0.);vec3 P=position,n=normal;
        if((aK.x!=1.&&uTc<0.)||(t>16.)){gl_Position=vec4(2.,2.,2.,1.);return;}
        float w=length(aW);if(t>0.&&w>0.){P=aC+rot(P-aC,aW/w,w*t);n=rot(n,aW/w,w*t);}P+=aV*t;
        if(aK.z>.5){vec3 q=body(P);n=body(P+n)-q;P=q;}else P.y-=${G / 2}*t*t;
        vW=P;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `varying vec3 vL,vM,vW,vN;varying vec2 vK;uniform vec3 uFog;uniform float uWarm,uId;${HAZE}${SLAB_LIGHT}${cast(R0)}
      void main(){vec3 N=normalize(vN),V=vW-cameraPosition;float d=length(V);V/=d;if(dot(N,V)>0.)N=-N;float ao,px=length(fwidth(vW))*.7,alb;
        if(vK.y>.5)alb=broken(vL,px,vW,N,ao);else{vec2 p,hs;float ck;faceOf(vL,vM,vK.x,p,hs,ck);alb=skin(p,hs,ck,vK.x<.5?uId:23.,px,vW,N,ao)*(vK.x<.5?1.:.5);}   // the pillar darker, as its neighbours
        gl_FragColor=vec4(mix(alb*light(vW,N,ao,uFog),hazeCol(V,uFog),1.-exp(-d*.0011)),1.);}`}));
  solid.frustumCulled = false;
  // ---- dust: soft puffs that burst, hang, and thin out; some are shed all the way down by the falling top
  const D = [], nD = 130; for (let i = 0; i < nD; i++) { const burst = i < 70, a = rr(0, 6.283), e = rr(-.5, .9);
    D.push(burst ? [SITE.x - w + rr(-10, 14), SITE.hit + rr(-22, 22), SITE.z + rr(-14, 14), rr(0, .3), Math.cos(a) * rr(4, 26), e * rr(5, 20), Math.sin(a) * rr(4, 26), rr(9, 26)]
      : [SITE.x + rr(-w, w), SITE.hit + 24 + (i - 70) / 60 * 125, SITE.z + rr(-w, w), rr(.2, 5.5), rr(-3, 3), rr(-3, 2), rr(-3, 3), -rr(6, 15)]); }
  const dg = new THREE.InstancedBufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); dg.setIndex([0, 1, 2, 0, 2, 3]);
  dg.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(D.flatMap(d => d.slice(0, 4))), 4)); dg.setAttribute('aV', new THREE.InstancedBufferAttribute(new Float32Array(D.flatMap(d => d.slice(4))), 4)); dg.instanceCount = nD;
  const dust = new THREE.Mesh(dg, new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aO,aV;varying vec2 vQ;varying float vA,vS;varying vec3 vW;${MOVE}
      void main(){float t=uTc-aO.w,hang=1.-exp(-1.25*max(t,0.));vec3 c=aO.xyz;if(aV.w<0.){float s=uTc;c+=vec3(15.*aO.w,-${G / 2}*aO.w*aO.w,-3.*aO.w);}   // shed where the top was at that moment
        c+=aV.xyz*hang/1.25*1.6+vec3(0.,-1.1*t,0.);float z=abs(aV.w)*(.7+1.6*hang+.05*t);vS=fract(aO.x*7.13+aO.y*3.7);float a=vS*6.283+t*.06*(vS-.5);vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*z;
        vec4 mv=viewMatrix*vec4(c,1.);mv.xy+=q;vQ=position.xy;vW=c;vA=t<=0.?0.:smoothstep(0.,.18,t)*exp(-t*.17)*(1.-smoothstep(14.,20.,t));if(vA<=.002){gl_Position=vec4(2.,2.,2.,1.);return;}gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uFog;uniform float uTc,uWarm;varying vec2 vQ;varying float vA,vS;varying vec3 vW;${HAZE}${SLAB_LIGHT}${cast(R0)}
      void main(){float r=length(vQ);if(r>1.)discard;float n=fbm(vQ*2.1+vS*vec2(73.,31.)-uTc*.02),m=(1.-r*r)*1.2-.85+n*1.3;
        float a=smoothstep(.1,.95,m)*vA*.8;if(a<.004)discard;vec3 V=vW-cameraPosition;float d=length(V);V/=d;
        vec3 l=uFog*2.1+vec3(.2,.235,.29)*(.35+.65*smoothstep(-.6,.8,vQ.y*.7-vQ.x*.4+n*.7-.35))+slabLight(vW,vec3(0.,1.,0.))*.35;
        gl_FragColor=vec4(mix(l*.62,hazeCol(V,uFog),1.-exp(-d*.0011)),a);}`}));
  dust.frustumCulled = false; dust.renderOrder = 6; dust.visible = false;
  // ---- the block's way there, from wherever it is drifting: slow to leave, then all its weight. it swings out round its neighbours, and is one of those hanging
  // further out, not one from high up (simulated over 24 starts: nothing solid goes through anything else)
  const W2R = new THREE.Matrix4(), W = {t: -1, on: false, done: false, from: V(0, 0, 0), q: new THREE.Quaternion(), solid, dust, U, pieces, pose};
  const p = V(0, 0, 0), q = new THREE.Quaternion(), sc = V(0, 0, 0), st = ring.userData.stray, m4 = new THREE.Matrix4();
  W.start = () => { if (W.on || W.done) return; let best = 1e9; ring.userData.U.uM.value.forEach((m, i) => { m4.multiplyMatrices(ring.matrixWorld, m).decompose(p, q, sc); const d = p.distanceTo(pose.p) + (i % 2 ? 0 : 40) + 3 * Math.max(0, p.y - 80); if (d < best) { best = d; st.i = i; W.from.copy(p); W.q.copy(q); } });
    st.m.copy(ring.userData.U.uM.value[st.i]); U.uId.value = st.i; Object.assign(W, {on: true, t: 0}); };
  W.update = dt => { if (!W.on) return false; const before = W.t; W.t += dt; U.uTc.value = W.t - T_HIT;
    if (W.t < T_HIT) { const k = W.t / T_HIT, e = k * k * (.35 + .65 * k), o = Math.sin(Math.PI * Math.min(1, k * 1.02)); W2R.copy(ring.matrixWorld).invert(); p.lerpVectors(W.from, pose.p, e); p.x += OUT * o; p.z -= BACK * o; p.y = W.from.y + (pose.p.y - W.from.y) * k ** 4; m4.compose(p, q.slerpQuaternions(W.q, pose.q, k * k), sc.setScalar(R0)); st.m.multiplyMatrices(W2R, m4); }
    else { st.m.makeScale(1e-4, 1e-4, 1e-4).setPosition(0, -40, 0); dust.visible = true; }
    if (W.t > T_HIT + 26) { W.on = false; W.done = true; dust.visible = false; }
    return before < T_HIT && W.t >= T_HIT; };   // true on the frame it strikes
  return W;
}
