// THE CHAPEL (owner brief 2026-12-21, after Peter Zumthor's Bruder Klaus Field Chapel): the apse becomes a room of its own. a plain concrete
// wall with one tall triangular opening; inside, the walls are the print of a hundred felled trunks, fluted, charred, leaning together to a
// drop-shaped opening onto the sky. the daylight that falls through it lands on the black guitar and the stand with the riff.
// lit by its own shader (the opening as an area light, the bounce off the bright floor); no lights added
export const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}`;
// the trunk's print: bark rings and knots, each trunk its own; the fibres of the wood and the long splits in it; the pours, half a metre each; soot, and where water has
// run down it, darker and glossy (tWet). bends the normal, returns the albedo. every grain is let go before it is finer than a pixel
const PRINT = `float tWet=0.;
    vec3 trunk(float u,vec3 W,inout vec3 N){float id=floor(u),fx=fract(u),px=length(fwidth(W)),kf=smoothstep(.024,.006,px),km=smoothstep(.09,.025,px);
        float ry=W.y*5.2+h(vec2(id,1.))*9.,ring=n2(vec2(fx*2.+id*7.,ry*1.7))*.6+n2(vec2(fx*7.+id*3.,ry*4.))*.4;
        float knot=smoothstep(.17,.05,length(vec2((fx-.3-.4*h(vec2(id,floor(W.y/1.9)))),(fract(W.y/1.9)-.5)*1.6)))*step(.55,h(vec2(id+3.,floor(W.y/1.9))));
        float fib=mix(.5,n2(vec2(fx*21.+id*5.,W.y*1.7+id*3.)),km),fin=mix(.5,n2(vec2(fx*64.+id*9.,W.y*4.6)),kf);
        float ck=abs(n2(vec2(fx*4.2+id*9.,W.y*.42+id))-.5),split=smoothstep(.030+px,.0,ck)*smoothstep(.45,.68,n2(vec2(id*3.1,W.y*.33)))*km;
        vec2 pc=vec2(u*.88,W.y)*10.,pi=floor(pc);float pr=h(pi+3.),pore=step(.78,pr)*smoothstep(.10+.9*(pr-.78),.03,length(fract(pc)-.5-(vec2(h(pi),h(pi+9.))-.5)*.5))*kf;
        float lift=abs(fract(W.y/.5+.06*n2(W.xz*2.))-.5),line=smoothstep(.47,.5,lift),pour=h(vec2(floor(W.y/.5),7.));
        float soot=n2(vec2(id*.37,W.y*.16))*.6+n2(W.xy*1.3)*.4;tWet=smoothstep(.50,.78,n2(vec2(u*1.6,W.y*.055))*.62+n2(vec2(u*6.,W.y*.17))*.38);
        float dh=(ring-.5)*.5;vec3 T=normalize(vec3(N.z,0.,-N.x)+1e-4);N=normalize(N+vec3(0.,dh*.75,0.)+T*((fib-.5)*.60+(fin-.5)*.45));
        vec3 alb=mix(vec3(.036,.033,.031),vec3(.17,.155,.14),clamp(soot*.8+pour*.22-.1,0.,1.))*(.62+.62*ring)*(1.-.45*line)*(1.-.55*knot);
        alb*=(.74+.52*fib)*(.84+.32*fin)*(1.-.62*split)*(1.-.5*pore)*(1.-.45*tWet);
        float cav=smoothstep(0.,.32,min(fx,1.-fx));return alb*mix(1.25,.92,cav);}`;   // the arrises are worn pale
// fair-faced concrete, p in metres: boards of its shuttering, their grain, pores, the tie holes, and streaks below them. a tone round 1
export const FAIR = `float fair(vec2 p){float px=length(fwidth(p)),lf=p.y/.5+.02*n2(vec2(p.x*.8,3.)),id=floor(lf),fy=fract(lf),kf=smoothstep(.024,.006,px),bx=p.x/2.4+h(vec2(id,7.)),bi=floor(bx),w=.008+px*1.3;
        float seam=(1.-smoothstep(0.,w,min(min(fy,1.-fy)*.5,min(fract(bx),1.-fract(bx))*2.4)))*clamp(.020/w,0.,1.),grain=mix(.5,n2(vec2(p.x*1.7+bi*9.,p.y*34.+id*5.)),smoothstep(.020,.005,px));
        float mot=n2(p*1.9)*.45+n2(p*vec2(4.7,5.3))*.33+n2(p*13.)*.22,run=smoothstep(.50,.82,n2(vec2(p.x*3.6,p.y*.10))*.68+n2(vec2(p.x*12.,p.y*.3))*.32);
        vec2 q=(vec2(fract(p.x/1.2),fract(p.y/1.5+.17))-.5)*vec2(1.2,1.5),pc=p*9.,pi=floor(pc);float r=length(q),tie=(1.-smoothstep(.026,.034+px,r))*smoothstep(.06,.02,px);
        float below=smoothstep(.05,.0,abs(q.x+.01*(n2(vec2(p.y*9.,id))-.5)))*smoothstep(0.,.05,-q.y)*smoothstep(.62,.05,-q.y)*smoothstep(.06,.02,px),pr=h(pi+3.),pore=step(.70,pr)*smoothstep(.08+.5*(pr-.7),.03,length(fract(pc)-.5-(vec2(h(pi),h(pi+9.))-.5)*.5))*kf;
        return (.86+.28*h(vec2(id,bi)))*(.70+.60*mot)*(.88+.24*grain)*(1.-.45*seam)*(1.-.34*run)*(1.-.72*tie)*(1.-.22*below)*(1.-.45*pore)*1.12;}`;
export function buildChapel({THREE, scene, X, ZB, H, conc}){
  const C = {x: 0, z: -1101.05, a: 9.75, b: 5.85}, O = {x: .25, z: -1101.5, a: 2.5, b: 1.75, y: 27.2}, Y0 = .3, N = 58, SEG = 14, NV = 44, WZ = [-1094.2, -1095.1], TRI = {w: 7.9, y: 21};
  const half = y => TRI.w * Math.max(0, 1 - y / TRI.y);   // the opening's half width at a height
  const U = {uK: {value: 0}, uO: {value: new THREE.Vector3(X(O.x), O.y, O.z)}, uF: {value: new THREE.Vector3(X(0), .6, -1101.4)}, uT: {value: 0}};
  // a point on the lining: th round the plan (0 toward the nave), v up it. the flutes are scooped out of it, their arrises pointing inward
  const pt = (th, v, flute = 1) => { const s = Math.sin(th), c = Math.cos(th), drop = 1 + .34 * Math.max(0, c) ** 3;   // the sky's opening comes to a point toward the nave
    const cx = C.x + (O.x - C.x) * v, cz = C.z + (O.z - C.z) * v, a = C.a + (O.a - C.a) * v, b = C.b + (O.b * drop - C.b) * v;
    const f = Math.abs(Math.sin(th * N / 2)), w = (a + b) / 2 * Math.PI * 2 / N, d = flute * (f - .5) * w * .46;
    return [cx + s * (a + d), Y0 + (O.y - Y0) * v, cz + c * (b + d)]; };
  const pos = [], uv = [], idx = [], nu = N * SEG;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= nu; i++) { const p = pt(i / nu * Math.PI * 2, j / NV); pos.push(X(p[0]), p[1], p[2]); uv.push(i / SEG, j / NV); }
  for (let j = 0; j < NV; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i, m = k + nu + 1; idx.push(k, k + 1, m, k + 1, m + 1, m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const LIT = `uniform float uK;uniform vec3 uO,uF;varying vec3 vW;
    ${NOISE}
    vec3 lit(vec3 P,vec3 N){vec3 L=uO-P;float d2=dot(L,L);vec3 l=L/sqrt(d2);float w=dot(N,l);
      float sky=max(w*.85+.15,0.)*max(l.y,0.)*46./(d2+9.);                           // the opening
      vec3 B=uF-P;float b2=dot(B,B);float bo=max(dot(N,B/sqrt(b2))*.7+.3,0.)*5.5/(b2+14.);   // what the bright floor gives back
      return (vec3(.84,.94,1.1)*sky+vec3(1.1,.93,.76)*bo)*uK;}`;
  const liner = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: U, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW;varying vec3 vN;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `${LIT}${PRINT}varying vec3 vN;varying vec2 vU;
      void main(){float dx=vW.x-(${X(0).toFixed(3)});
        if(vW.z>${(C.z).toFixed(2)}&&abs(dx)<${TRI.w.toFixed(2)}*(1.-vW.y/${TRI.y.toFixed(1)}))discard;      // the way in
        if(vW.z<${(C.z).toFixed(2)}&&abs(dx)<1.62&&vW.y<4.56)discard;                                      // the vault's door
        vec3 N=normalize(vN);if(dot(N,vec3(uF.x,vW.y,uF.z)-vW)<0.)N=-N;
        vec3 alb=trunk(vU.x,vW,N),L=uO-vW;float d2=dot(L,L),sp=pow(max(dot(N,normalize(normalize(L)+normalize(cameraPosition-vW))),0.),mix(9.,26.,tWet))*(.035+.12*tWet)*46./(d2+9.);
        gl_FragColor=vec4(alb*lit(vW,N)*4.8+vec3(.84,.94,1.1)*sp*uK,1.);}`}));
  scene.add(liner);
  // the sky in the opening
  const top = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({uniforms: U, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uK;varying vec2 vU;void main(){gl_FragColor=vec4(mix(vec3(.62,1.05,1.5),vec3(1.15,1.4,1.6),vU.y)*uK*1.25,1.);}'}));
  top.rotation.x = Math.PI / 2; top.position.set(X(O.x), O.y + .05, O.z); scene.add(top);
  // the glass plugs in the tie holes: a few points of light in the dark wall, as in the chapel
  { const P = [], rr = (() => { let s = 41; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (let k = 0; k < 210; k++) { const i = (rr() * N | 0), v = .1 + .62 * rr() ** 1.2, th = (i + .5) / N * Math.PI * 2, p = pt(th, v); const y = p[1], c = Math.cos(th);
      if (c > 0 && Math.abs(p[0]) < half(y) + .3 || c < 0 && Math.abs(p[0]) < 2 && y < 5) continue; P.push(X(p[0] - Math.sin(th) * .03), y, p[2] - c * .03); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const m = new THREE.Points(pg, new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float uT;varying float a;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);a=.55+.45*sin(uT*.35+position.x*9.+position.y*5.);gl_PointSize=clamp(26./-mv.z,1.5,5.);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform float uK;varying float a;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(vec3(1.5,1.35,1.1)*a*uK*exp(-dot(q,q)*14.),1.);}'})); m.frustumCulled = false; scene.add(m); }
  // the wall to the nave, smooth and blank, and the reveal between it and the lining. drawn double: its nave face takes the room's lights
  const sh = new THREE.Shape(); sh.moveTo(X(-11.2), Y0 - .3); sh.lineTo(X(-half(Y0 - .3)), Y0 - .3); sh.lineTo(X(0), TRI.y); sh.lineTo(X(half(Y0 - .3)), Y0 - .3); sh.lineTo(X(11.2), Y0 - .3); sh.lineTo(X(11.2), H); sh.lineTo(X(-11.2), H); sh.closePath();
  const wg = new THREE.ExtrudeGeometry(sh, {depth: WZ[0] - WZ[1], bevelEnabled: false}), n = wg.attributes.position.count;
  const wallM = new THREE.MeshStandardMaterial({color: '#4a4741', roughness: .85, metalness: 0, envMapIntensity: .1});
  wallM.onBeforeCompile = s => { s.uniforms.uKw = U.uK; s.vertexShader = 'varying vec3 vPw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPw = position;');
    s.fragmentShader = `uniform float uKw;varying vec3 vPw;${NOISE}${FAIR}\n` + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=fair(vPw.xy);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uKw*vec3(.16,.15,.14)*(.25+.75*smoothstep(0.,22.,vPw.y));'); };   // the nave's own dim light on it, so its shape reads
  const wall = new THREE.Mesh(wg, wallM); wall.position.z = WZ[1]; wall.receiveShadow = true; scene.add(wall);
  { const rp = [], ri = []; let k = 0;   // the reveal: from the wall's inner edge to the lining at the same height and side
    for (const s of [-1, 1]) for (let j = 0; j <= 40; j++) { const y = Y0 + (TRI.y - Y0) * j / 40, x = s * half(y), v = (y - Y0) / (O.y - Y0); let a = 0, b = Math.PI / 2;
      for (let q = 0; q < 24; q++) { const m = (a + b) / 2; pt(m, v, 0)[0] < Math.abs(x) ? a = m : b = m; }
      rp.push(X(x), y, WZ[1] + .02, X(x), y, pt(a, v, 0)[2] - .12); if (j < 40) ri.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); k += 2; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri); rg.computeVertexNormals();
    scene.add(new THREE.Mesh(rg, new THREE.ShaderMaterial({uniforms: U, side: THREE.DoubleSide, vertexShader: 'varying vec3 vW;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: LIT + FAIR + 'varying vec3 vN;void main(){vec3 N=normalize(vN);if(dot(N,uF-vW)<0.)N=-N;gl_FragColor=vec4(vec3(.15,.14,.128)*fair(vW.zy)*lit(vW,N)*3.4,1.);}'}))); }
  // where you can stand inside: the lining's plan less an arm's length, the opening, and the lane to the vault's door
  const free = (dx, z) => { if (z > WZ[0] + .35 || Math.abs(dx) > 11.2) return true;
    if (z > C.z + .5 && Math.abs(dx) < half(1.7) - .35) return true;
    if (Math.abs(dx) < 1.05 && z < C.z) return true;
    return (dx / (C.a - .85)) ** 2 + ((z - C.z) / (C.b - .75)) ** 2 < 1; };
  return {U, O, free};
}

// the nave wears the same coat (owner, 2026-12-21: "I'd like to see it appear more ... especially the guitar"): along both sides a fluted, charred lining
// leans in over the instruments, a tall triangular opening at every bay, and behind it daylight falls down the wall from a slot under the roof
export function buildNave({THREE, scene, X, bays, z0, z1, H}){
  const TOP = 27.3, BASE = 18.75, LEAN = 4.4, FL = .88, SEG = 12, NV = 14, TRI = {w: 3.05, y: 15}, WALL = 20.07;
  const U = {uK: {value: 0}, uX: {value: X(0)}, uB: {value: bays}};
  const at = v => BASE - LEAN * v ** 1.45, xAt = y => at(y / TOP);
  const LIT = `uniform float uK,uX;uniform float uB[${bays.length}];varying vec3 vW;varying vec3 vN;${NOISE}
    vec3 day(vec3 P,vec3 N,float s){vec3 L=vec3(uX+s*17.6,29.,P.z)-P;float d=length(L);return vec3(.84,.94,1.1)*max(dot(N,L/d)*.8+.2,0.)*(7./(d+3.));}   // the slot under the roof, a long line of light: 1/d
    float bay(float z){float m=1e3;for(int i=0;i<${bays.length};i++){float q=z-uB[i];if(abs(q)<abs(m))m=q;}return m;}`;
  const vs = 'varying vec3 vW;varying vec3 vN;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}';
  const mesh = (P, UV, I, fs) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: U, side: THREE.DoubleSide, vertexShader: vs, fragmentShader: fs})); scene.add(m); return m; };
  const P = [], UV = [], I = [], nu = Math.round((z0 - z1) / FL) * SEG;   // the lining
  for (const s of [-1, 1]) { const b = P.length / 3; for (let j = 0; j <= NV; j++) for (let i = 0; i <= nu; i++) { const f = Math.abs(Math.sin(i / SEG * Math.PI)), v = j / NV; P.push(X(s * (at(v) + (f - .5) * .42)), v * TOP, z0 - i / SEG * FL); UV.push(i / SEG + (s > 0 ? 100 : 0), v); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < nu; i++) { const k = b + j * (nu + 1) + i, m = k + nu + 1; I.push(k, k + 1, m, k + 1, m + 1, m); } }
  mesh(P, UV, I, `${LIT}${PRINT}varying vec2 vU;
    void main(){float q=bay(vW.z);if(abs(q)<${TRI.w.toFixed(2)}*(1.-vW.y/${TRI.y.toFixed(1)}))discard;
      float s=sign(vW.x-uX);vec3 N=normalize(vN);if(N.x*s>0.)N=-N;vec3 alb=trunk(vU.x,vW,N);
      vec3 l=day(vW,N,-s)*.26;                                                       // from the slot across the nave
      vec3 A=vec3(uX+s*8.6,.3,vW.z)-vW;float a2=dot(A,A);l+=vec3(1.3,.84,.5)*max(dot(N,A/sqrt(a2))*.7+.3,0.)*(34./(a2+26.)+.26*exp(-vW.y*.42));   // off the lit floor under the instruments, most of it at the foot
      float e=abs(q)-${TRI.w.toFixed(2)}*(1.-vW.y/${TRI.y.toFixed(1)});l+=vec3(.7,.85,1.)*.4*exp(-max(e,0.)*3.)*step(vW.y,${(TRI.y + 1).toFixed(1)});   // the light wraps the opening's edge
      vec3 S=vec3(uX-s*17.6,29.,vW.z)-vW;float sd=length(S),sp=pow(max(dot(N,normalize(S/sd+normalize(cameraPosition-vW))),0.),mix(8.,24.,tWet))*(.03+.10*tWet)*7./(sd+3.);   // the slot's light on the wet of it
      gl_FragColor=vec4((alb*l*3.6+vec3(.84,.94,1.1)*sp)*uK,1.);}`);
  const W = [], WU = [], WI = [], R = [], RU = [], RI = [];   // the wall behind it, and each opening's reveal back to that wall
  for (const s of [-1, 1]) { const k = W.length / 3, x = X(s * WALL), y0 = 0; W.push(x, y0, z0, x, y0, z1, x, H, z1, x, H, z0); WU.push(0, 0, 1, 0, 1, 1, 0, 1); WI.push(k, k + 1, k + 2, k, k + 2, k + 3);
    for (const zc of bays) for (const e of [-1, 1]) for (let j = 0; j <= 12; j++) { const y = TRI.y * j / 12, z = zc + e * TRI.w * (1 - j / 12), b = R.length / 3; R.push(X(s * (xAt(y) - .24)), y, z, X(s * WALL), y, z); RU.push(0, y, 1, y); if (j < 12) RI.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  mesh(W, WU, WI, `${LIT}${FAIR}varying vec2 vU;
    void main(){float q=bay(vW.z);if(vW.y<4.3&&abs(q)<2.85&&vW.z<-1057.&&vW.z>-1086.)discard;   // the speakers stand in here
      // daylight from the slot, cut on a slant by the roof beam over each bay: a lit wedge, its edge softer the lower it falls, and dusk under it (owner, 2026-12-22, his concert hall)
      float dn=30.-vW.y,sl=vW.y-(7.5+q*1.55*sign(vW.x-uX)),fall=1.35/(1.+pow(dn/14.,2.2))*mix(.30,1.55,smoothstep(-.25-dn*.05,.25+dn*.05,sl));
      gl_FragColor=vec4(vec3(.8,.9,1.04)*fair(vW.zy)*.50*fall*uK*.9,1.);}`);
  mesh(R, RU, RI, `${LIT}${FAIR}varying vec2 vU;
    void main(){vec3 N=normalize(vN);
      gl_FragColor=vec4(vec3(.15,.14,.128)*fair(vW.xy)*vec3(.8,.9,1.04)*(.35+1.5*vU.x)*uK*1.5,1.);}`);
  return {U};
}
