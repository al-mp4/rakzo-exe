// THE RING (owner's reviews of 2026-12-21): twelve blocks of the same concrete as everything else. it stands at one place on the
// slab's route, and never follows anyone: from the causeway you see its blocks adrift, far off; as the slab comes on they gather and turn as one
// ring, and the slab goes through the middle of it. loose, they keep to a band between the gates and towers (out, ax), so none ever crosses a pillar
// (but for the one that strays: crash.js). one merged mesh, one draw; each block has its own matrix in a uniform
export const N = 12, IN = .64, HZ = .19, HA = Math.PI / N * .87, MID = (1 + IN) / 2, HR = (1 - IN) / 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const at = (a, q, z) => { const R = MID + q * HR, t = a * HA; return [Math.cos(t) * R - MID, Math.sin(t) * R, z * HZ]; };   // block-local: its middle at the origin, outward along x

// the cast concrete of the ring and of the pillar it breaks. everything is found from the cast's own shape (L, metres in its own frame; M its normal
// there), so a broken piece carries exactly the surface it had. layers fade out before a pixel can no longer hold them (px, metres per pixel)
export const cast = r => `
  const float cM=${(MID * r).toFixed(3)};const vec3 cH=vec3(${(HA * MID * r).toFixed(3)},${(HR * r).toFixed(3)},${(HZ * r).toFixed(3)});
  float h(vec2 p){p=fract(p*vec2(.1031,.1131));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
  float fbm(vec2 p){return n2(p)*.5+n2(p*2.03+17.)*.27+n2(p*4.1+5.)*.15+n2(p*8.3+9.)*.08;}
  // a fragment's face: where on it (p), its half size (hs), and which channel is cut along it (ck)
  void faceOf(vec3 L,vec3 M,float ty,out vec2 p,out vec2 hs,out float ck){ck=0.;
    if(ty<.5){vec2 c=vec2(L.x+cM,L.y);float R=length(c),s=atan(c.y,c.x)*cM,rr=R-cM;
      if(abs(M.z)>.7){p=vec2(s,rr);hs=cH.xy;ck=1.;}else if(abs(dot(M.xy,c/R))>.7){p=vec2(s,L.z);hs=cH.xz;ck=2.;}else{p=vec2(L.z,rr);hs=cH.zy;}}
    else{if(abs(M.y)>.7){p=L.xz;hs=vec2(13.);}else{p=vec2(abs(M.x)>.7?L.z:L.x,L.y);hs=vec2(13.,400.);ck=3.;}}}
  float chan(vec2 p,float ck){return ck<.5?1e3:ck<1.5?abs(p.y+3.):ck<2.5?abs(abs(p.y)-9.):abs(p.x);}
  float chipAt(vec2 p,vec2 q,vec2 hs,float px){float e=min(hs.x-abs(p.x),hs.y-abs(p.y));return 1.-smoothstep(-.2,.7+px,e+(fbm(q*.33+7.)-.66)*3.6);}   // arrises broken off, never evenly
  float spallAt(vec2 q,float id){return smoothstep(.66,.74,fbm(q*.07+vec2(9.,id)));}                                                       // where a skin of it has come away
  // relief in metres
  float rise(vec2 p,vec2 hs,float ck,float id,float px,float l1,float l2){vec2 q=p+id*vec2(37.,53.);float jd=abs(fract(q.y/4.4+.05*n2(q*.2)+.5)-.5)*4.4,w=max(px,.12);
    return .5*fbm(q*.23+3.)+.06*l2*n2(vec2(q.x*.3,q.y*2.7))-.09*l1*(1.-smoothstep(.05,.05+w,jd))-.3*l1*spallAt(q,id)-1.1*chipAt(p,q,hs,px)-1.2*(1.-smoothstep(1.2,1.2+max(px*1.5,.4),chan(p,ck)));}
  // albedo of the skin; N comes back tilted by the relief (three taps a pixel apart: screen derivatives of the relief itself drew every chip as a row of dashes), ao how open the point is
  float skin(vec2 p,vec2 hs,float ck,float id,float px,vec3 W,inout vec3 N,out float ao){
    float l1=smoothstep(1.8,.5,px),l2=smoothstep(.55,.14,px);vec2 q=p+id*vec2(37.,53.);
    vec2 dx=dFdx(p),dy=dFdy(p);float H=rise(p,hs,ck,id,px,l1,l2),hx=rise(p+dx,hs,ck,id,px,l1,l2)-H,hy=rise(p+dy,hs,ck,id,px,l1,l2)-H;
    vec3 a=dFdx(W),b=dFdy(W),r1=cross(b,N),r2=cross(N,a);float det=dot(a,r1);if(dot(dx,dx)+dot(dy,dy)<16.*px*px+1.)N=normalize(abs(det)*N-sign(det)*(hx*r1+hy*r2));
    float cl=fbm(q*.05),md=fbm(q*.23+3.),ly=q.y/4.4+.05*n2(q*.2),li=floor(ly),lf=fract(ly),tone=h(vec2(li,id+3.)),jd=min(lf,1.-lf)*4.4,joint=(1.-smoothstep(.05,.05+max(px,.12),jd))*l1;   // poured in lifts, each its own batch
    float run=smoothstep(.45,.85,n2(vec2(q.x*.7,li*9.+.5)))*exp(-(1.-lf)*2.2)*(.4+.6*n2(vec2(q.x*2.4,q.y*.3)));                            // what bled out under each joint
    float board=l2>0.?mix(.5,n2(vec2(q.x*.3+li*5.,q.y*2.7)),l2):.5,pore=l2*smoothstep(.72,.9,n2(q*1.7+40.)),sp=spallAt(q,id)*l1,chip=chipAt(p,q,hs,px);
    float g=chan(p,ck),ch=1.-smoothstep(1.2,1.2+max(px*1.5,.4),g);ao=(1.-.6*ch)*(1.-.3*joint)*(1.-.35*pore)*(1.-.25*sp*(1.-md));
    float al=(.125+.06*tone)*(.55+.9*cl)*(.8+.4*md)*(.92+.16*board);al=mix(al,al*.6,run*l1);al=mix(al,al*1.2+.015,sp);return mix(al,.17+.12*md,chip*.8);}
  // a face it broke along: the pale inside, aggregate standing out of it
  float raw(vec3 L,float l){vec2 a=L.xy+L.z*.7,b=L.zy*1.1-L.x*.6;return 1.7*(n2(a*.12)+n2(b*.13))+.9*n2(a*.36+3.)+.45*n2(b*.9)+.22*l*smoothstep(.45,.75,n2(a*1.1)*n2(b*1.+4.)*1.7);}
  float broken(vec3 L,float px,vec3 W,inout vec3 N,out float ao){float l=smoothstep(1.2,.3,px),H=raw(L,l);vec3 a=dFdx(W),b=dFdy(W),r1=cross(b,N),r2=cross(N,a);float det=dot(a,r1);
    N=normalize(abs(det)*N-sign(det)*((raw(L+dFdx(L),l)-H)*r1+(raw(L+dFdy(L),l)-H)*r2));ao=.5+.5*smoothstep(1.,3.2,H);return .15+.05*H;}
  vec3 light(vec3 W,vec3 N,float ao,vec3 fog){vec3 k=vec3(-.4,.74,.54);
    return ao*(vec3(.12,.15,.2)*(.5+.5*N.y)+fog*1.7*(.72+.28*N.z))+vec3(.95,1.1,1.36)*max(dot(N,k),0.)*mix(1.,ao,.5)+slabLight(W,N)*1.8;}`;

export function buildRing({THREE, HAZE, SLAB_LIGHT, fogColor, uWarm, calm, r: R0}){
  let s = 808; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const blocks = [...Array(N)].map((_, i) => ({lag: r(), out: (i % 2 ? .33 : .14) + .07 * r(), ax: .12 + .02 * r(), axis: new THREE.Vector3((r() - .5) * .4, (r() - .5) * .4, 1).normalize(), tw: (r() < .5 ? -1 : 1) * (.5 + r() * .9), w: .05 + .09 * r()}));
  const U = {uM: {value: blocks.map(() => new THREE.Matrix4())}, uFog: {value: fogColor}, uWarm, uK: {value: 0}, uT: {value: 0}};
  const pos = [], nor = [], id = [], idx = [], SEG = 12;
  const quad = (b, P, nf) => { const k = pos.length / 3; P.forEach(p => { pos.push(...at(...p)); nor.push(...nf(p)); id.push(b); }); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const out = p => [Math.cos(p[0] * HA), Math.sin(p[0] * HA), 0], inn = p => out(p).map(v => -v);
  for (let b = 0; b < N; b++) {
    for (let i = 0; i < SEG; i++) { const a = i / SEG * 2 - 1, c = (i + 1) / SEG * 2 - 1;
      quad(b, [[a, 1, -1], [c, 1, -1], [c, 1, 1], [a, 1, 1]], out); quad(b, [[a, -1, 1], [c, -1, 1], [c, -1, -1], [a, -1, -1]], inn);
      quad(b, [[a, -1, 1], [a, 1, 1], [c, 1, 1], [c, -1, 1]], () => [0, 0, 1]); quad(b, [[a, -1, -1], [c, -1, -1], [c, 1, -1], [a, 1, -1]], () => [0, 0, -1]); }
    for (const e of [1, -1]) { const P = [[e, -1, -1], [e, -1, 1], [e, 1, 1], [e, 1, -1]]; if (e < 0) P.reverse(); quad(b, P, () => [-Math.sin(e * HA) * e, Math.cos(e * HA) * e, 0]); } }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['aI', id, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: U, side: THREE.DoubleSide,
    vertexShader: `attribute float aI;uniform mat4 uM[${N}];varying vec3 vL;varying vec3 vM;varying vec3 vW;varying vec3 vN;varying float vI;
      void main(){vL=position*${R0.toFixed(1)};vM=normal;vI=aI;mat4 M=modelMatrix*uM[int(aI+.5)];vec4 w=M*vec4(position,1.);vW=w.xyz;vN=mat3(M)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vL;varying vec3 vM;varying vec3 vW;varying vec3 vN;varying float vI;uniform vec3 uFog;uniform float uK,uT;uniform float uWarm;${HAZE}${SLAB_LIGHT}${cast(R0)}
      void main(){vec3 N=normalize(vN),V=vW-cameraPosition;float d=length(V);V/=d;if(dot(N,V)>0.)N=-N;
        vec2 p,hs;float ck,ao;faceOf(vL,vM,0.,p,hs,ck);float alb=skin(p,hs,ck,vI,length(fwidth(vW))*.7,vW,N,ao),g=chan(p,ck);
        vec3 col=alb*light(vW,N,ao,uFog);
        // whole, a light runs round it in the channels
        float a=atan(vL.y,vL.x+cM)+vI*.5236,w=max(.12,fwidth(g));col+=vec3(.3,.78,1.)*(1.-smoothstep(w*.5,w*1.5,g))*smoothstep(.8,1.,uK)*(.25+1.6*pow(.5+.5*sin(a*2.-uT*1.1),6.));
        gl_FragColor=vec4(mix(col,hazeCol(V,uFog),1.-exp(-d*.0011)),1.);}`}));
  m.frustumCulled = false; const G = new THREE.Group(); G.add(m); G.scale.setScalar(R0);
  const _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), _s = new THREE.Quaternion(), _p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); let spin = 0;
  const stray = {i: -1, m: new THREE.Matrix4()};   // the block crash.js has taken over: its pose, or scaled away once it is broken
  // what the murmuration must go round (PS.D): each block's world-to-local matrix, in units of the ring's radius
  const inv = blocks.map(() => new THREE.Matrix4());
  // k: 0 its blocks apart, 1 one ring. it always turns a little, and faster the closer it is to whole. loose, every other block hangs further out, and each comes
  // square before it comes in, so that none turns through its neighbour (they did, and the longer you had been in the room the faster they whirled in)
  function update(t, dt, k){ U.uK.value = k; U.uT.value = t; spin += dt * (.03 + .2 * k * k) * (calm ? .4 : 1);
    blocks.forEach((b, i) => { if (i === stray.i) return U.uM.value[i].copy(stray.m);
      const off = 1 - ss(0, 1, clamp(k * 1.5 - b.lag * .5, 0, 1)), a = i / N * Math.PI * 2 + spin, R = MID + ss(0, .7, off) * b.out;
      _p.set(Math.cos(a) * R, Math.sin(a) * R, Math.min(1, off * 5) * b.ax); if (off > .999) b.tw = (b.tw + dt * b.w * (calm ? .4 : 1) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; _s.setFromAxisAngle(b.axis, ss(.4, 1, off) * b.tw); _q.setFromAxisAngle(_z, a).multiply(_s); U.uM.value[i].compose(_p, _q, one); });
    G.updateMatrixWorld(); inv.forEach((M, i) => M.multiplyMatrices(G.matrixWorld, U.uM.value[i]).invert()); }
  update(0, 0, 0); G.userData = {update, U, stray, inv}; return G;
}
