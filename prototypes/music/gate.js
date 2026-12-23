// THE GATE (owner brief 2026-12-22): the way from the shaft into the Archives. a blast gate of bevelled concrete in dark steel, 24 x 36 m and 2.6 m thick. its two leaves
// interlock down the middle in 6 m fingers; it parts at y 8, the upper half rising and the lower one sinking along rails on the shaft's walls.
// lit by its own shader, the same in Threshold's scene and in the room's, so the swap between them stays invisible.
// set(p), p 0..1 in even time: to .2 the bolts draw back, it shudders, settles and parts by a hand's breadth; from .2 the halves travel. shut again it runs in reverse
export const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}`;
// fair-faced concrete, p in metres: boards of its shuttering, their grain, pores, the tie holes, and streaks below them. a tone round 1
export const FAIR = `float fair(vec2 p){float px=length(fwidth(p)),lf=p.y/.5+.02*n2(vec2(p.x*.8,3.)),id=floor(lf),fy=fract(lf),kf=smoothstep(.024,.006,px),bx=p.x/2.4+h(vec2(id,7.)),bi=floor(bx),w=.008+px*1.3;
        float seam=(1.-smoothstep(0.,w,min(min(fy,1.-fy)*.5,min(fract(bx),1.-fract(bx))*2.4)))*clamp(.020/w,0.,1.),grain=mix(.5,n2(vec2(p.x*1.7+bi*9.,p.y*34.+id*5.)),smoothstep(.020,.005,px));
        float mot=n2(p*1.9)*.45+n2(p*vec2(4.7,5.3))*.33+n2(p*13.)*.22,run=smoothstep(.50,.82,n2(vec2(p.x*3.6,p.y*.10))*.68+n2(vec2(p.x*12.,p.y*.3))*.32);
        vec2 q=(vec2(fract(p.x/1.2),fract(p.y/1.5+.17))-.5)*vec2(1.2,1.5),pc=p*9.,pi=floor(pc);float r=length(q),tie=(1.-smoothstep(.026,.034+px,r))*smoothstep(.06,.02,px);
        float below=smoothstep(.05,.0,abs(q.x+.01*(n2(vec2(p.y*9.,id))-.5)))*smoothstep(0.,.05,-q.y)*smoothstep(.62,.05,-q.y)*smoothstep(.06,.02,px),pr=h(pi+3.),pore=step(.70,pr)*smoothstep(.08+.5*(pr-.7),.03,length(fract(pc)-.5-(vec2(h(pi),h(pi+9.))-.5)*.5))*kf;
        return (.86+.28*h(vec2(id,bi)))*(.70+.60*mot)*(.88+.24*grain)*(1.-.45*seam)*(1.-.34*run)*(1.-.72*tie)*(1.-.22*below)*(1.-.45*pore)*1.12;}`;

const W = 12.25, Y0 = -10, Y1 = 26, MID = 8, COURSE = 6, FING = .6, GAP = .14, TRAVEL = Y1 - MID + .05, CLAMPS = [-4, 2.2, 11, 17, 23];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// where everything is at p: the bolts' draw (0..1), half the gap between the leaves, how far each half has travelled, the shudder, and the hall's light leaking through
export function gateAt(p, still = false){
  const u = clamp((p - .2) / .8, 0, 1), q = clamp((p - .07) / .15, 0, 1);
  return {bolt: ss(0, .1, p), gap: GAP * ss(.11, .22, p), lift: TRAVEL * u * u * u * (u * (u * 6 - 15) + 10),
    shake: still ? 0 : .06 * Math.sin(q * 26) * (1 - q) ** 2 * ss(0, .12, q), leak: ss(.11, .22, p) * (1 - ss(.30, .86, p)), seam: .3 + .7 * ss(0, .12, p)};
}
export const GATE_TRAVEL = TRAVEL;

export function buildGate({THREE, x, z, uTurn, uTime, uPx, still = false}){   // uTurn: from the world to the tunnel's coordinates (threshold-v3.html, TURN)
  const U = {uTurn, uX: {value: x}, uZ: {value: z}, uSeam: {value: .3}, uLeak: {value: 0}, uGap: {value: 0}, uLift: {value: 0}, uT: uTime, uT0: {value: -99}, uPx};
  const group = new THREE.Group(); group.position.set(x, 0, z);
  // one geometry per moving part, gathered here: position, normal, and which material (0 concrete, 1 steel, 2 the amber seam)
  const part = () => { const P = [], N = [], M = [];
    const put = (g, m) => { const q = g.index ? g.toNonIndexed() : g; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) M.push(m); g.dispose(); };
    return {put,
      block(m, x0, x1, y0, y1, z0, z1, c = 0){   // a box, its front and back edges chamfered by c
        const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)]; if (!c) { const g = new THREE.BoxGeometry(b - a, y1 - y0, z1 - z0); g.translate((a + b) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return put(g, m); }
        const s = new THREE.Shape(); s.moveTo(a + c, y0 + c); s.lineTo(b - c, y0 + c); s.lineTo(b - c, y1 - c); s.lineTo(a + c, y1 - c); s.closePath();
        const g = new THREE.ExtrudeGeometry(s, {depth: z1 - z0 - 2 * c, bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1}); g.translate(0, 0, z0 + c); put(g, m); },
      rod(m, r, len, cx, cy, cz, axis = 'y', seg = 14){ const g = new THREE.CylinderGeometry(r, r, len, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(cx, cy, cz); put(g, m); },
      mesh(){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 1));
        const o = new THREE.Mesh(g, MAT); group.add(o); return o; }}; };
  const MAT = new THREE.ShaderMaterial({fog: false, uniforms: U,
    vertexShader: 'attribute float aM;varying vec3 vP;varying vec3 vO;varying vec3 vN;varying float vM;uniform mat4 uTurn;uniform float uX,uZ;void main(){vM=aM;vO=position;vN=normal;vec4 w=modelMatrix*vec4(position,1.);vP=(uTurn*w).xyz-vec3(uX,0.,uZ);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform mat4 uTurn;uniform float uX,uZ,uSeam,uLeak,uGap,uLift,uT;varying vec3 vP;varying vec3 vO;varying vec3 vN;varying float vM;${NOISE}${FAIR}
      vec3 N,V;float gl,wr;vec3 alb;vec3 sum;
      void lamp(vec3 L,float fall,vec3 c){float d=length(L);vec3 l=L/d,H=normalize(l+V);float nl=max(dot(N,l),0.);sum+=c*fall*(alb*(nl*.85+.06)+pow(max(dot(N,H),0.),gl)*wr*nl);}
      void main(){N=normalize(vN);vec3 cam=(uTurn*vec4(cameraPosition,1.)).xyz-vec3(uX,0.,uZ);V=normalize(cam-vP);sum=vec3(0.);
        if(vM>1.5){gl_FragColor=vec4(vec3(3.4,1.25,.22)*uSeam*(vN.z<-.5||vO.z<0.?.22:1.)*(.82+.18*sin(vO.y*.9-uT*.8)),1.);return;}
        vec2 q=abs(N.z)>.5?vO.xy:abs(N.x)>.5?vO.zy:vO.xz;float face=step(.95,max(abs(N.z),max(abs(N.x),abs(N.y))));   // 0 on a chamfer: rubbed paler there
        if(vM<.5){float f=mix(1.,fair(q*vec2(.52,.46)+vec2(3.,.4)),.72)*(.84+.32*n2(q*7.));alb=vec3(.200,.190,.178)*f*mix(2.3,1.,face);gl=9.;wr=mix(.10,.03,face);}
        else{float br=n2(vec2(q.x*2.1,q.y*26.))*.5+n2(q*1.3)*.5,run=smoothstep(.55,.85,n2(vec2(q.x*2.7,q.y*.13)));alb=vec3(.062,.060,.060)*(.7+.6*br)+vec3(.030,.015,.006)*run;alb*=mix(3.6,1.,face);gl=mix(34.,18.,br);wr=mix(.34,.20,br)*(1.-.5*run)*mix(2.4,1.,face);}
        if(vP.z>-.2||N.z>.5){   // the shaft's side
          for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 a=vec3(s*11.8-vP.x,-.5-vP.y,3.4);lamp(a,1.75/(length(a)+1.5),vec3(1.,.64,.38));vec3 b=vec3(s*11.8-vP.x,25.5-vP.y,3.4);lamp(b,1.0/(length(b)+1.5),vec3(1.,.70,.46));}
          lamp(vec3(-vP.x*.6,30.-vP.y,16.),.075,vec3(.80,.88,1.));                                   // a cool breath from above, so its bulk reads
          vec3 m=vec3(-vP.x,0.,1.1);lamp(m,(.25+1.1*uSeam)/(length(m)+.45)*.75,vec3(1.,.46,.13));       // the seam, grazing the bevels beside it
        }else{                                                                                     // the hall's side: dim, its edges found by the nave's daylight and the floor's warmth
          lamp(vec3(-vP.x*.4,34.-vP.y,-16.),.15,vec3(.80,.90,1.06));lamp(vec3(-vP.x*.5,-1.-vP.y,-9.),2.2/(abs(vP.y)+7.),vec3(1.,.72,.46)*.5);
          vec3 m=vec3(-vP.x,0.,-1.1);lamp(m,uSeam*.16/(length(m)+.5),vec3(1.,.55,.22));}
        // the hall's light, coming through: it catches the faces that look into the gap, brightest at their hall side
        float in_=max(abs(N.x)*exp(-max(abs(vP.x)-${FING.toFixed(1)}-uGap,0.)*2.2),abs(N.y)*exp(-abs(abs(vP.y-${MID.toFixed(1)})-uLift)*1.4)*step(.02,uLift));
        sum+=vec3(1.6,.68,.20)*uLeak*in_*(.35+.65*smoothstep(1.3,-1.3,vP.z))*(alb*3.+.05);
        gl_FragColor=vec4(sum,1.);}`});
  // ---- the two halves. each course: a steel body as deep as the gate, two concrete blocks on either face with a recessed seam between them, a bolted plate down the interlock
  const at = i => (i % 2 ? -FING : FING), halves = [[3, 6], [0, 3]].map(([i0, i1]) => [-1, 1].map(s => { const g = part();
    for (let i = i0; i < i1; i++) { const y0 = Y0 + i * COURSE, y1 = y0 + COURSE, e = at(i);
      g.block(1, e, s * W, y0, y1, -1, 1);
      for (const f of [-1, 1]) { const zz = (a, b) => f > 0 ? [a, b] : [-b, -a];
        for (const h of [0, 3]) g.block(0, e + s * .92, s * 11.55, y0 + h + .13, y0 + h + 2.87, ...zz(.9, 1.3), .15);
        g.block(1, e + s * .10, e + s * .78, y0 + .09, y1 - .09, ...zz(.9, 1.2), .07);
        for (let k = 0; k < 6; k++) g.rod(1, .075, .07, e + s * .44, y0 + .55 + k * .98, f * 1.225, 'z', 8);
        for (const cx of [4.2, 8.4]) { g.block(1, s * cx - .17, s * cx + .17, y0 + 2.2, y0 + 3.8, ...zz(1.1, 1.42), .05); for (const dy of [2.5, 3.5]) g.rod(1, .07, .06, s * cx, y0 + dy, f * 1.44, 'z', 8); }   // straps across the seams
        g.block(2, e, e + s * .035, y0, y1, ...zz(.9, 1.06));                                          // the seam's light, at the bottom of its channel
        if (s < 0 && i < 5) g.block(2, -FING, FING, y1 - .03, y1 + (i === 2 ? 0 : .03), ...zz(.9, 1.06)); }   // and along the fingers' ends
      }
    for (const y of CLAMPS) if (y > Y0 + i0 * COURSE && y < Y0 + i1 * COURSE) { g.block(1, s * 9.5, s * 10.25, y - .42, y + .42, 1.2, 1.78, .09); g.rod(1, .27, .1, s * 10.28, y, 1.52, 'x', 18); }   // a keeper for each bolt
    return g.mesh(); }));
  // ---- the frame, on the shaft's walls: a channel the gate runs in, three pipes beside it with their collars, a clamp at each keeper. drawn once
  { const g = part(); for (const s of [-1, 1]) {
      g.block(1, s * 11.12, s * 12, Y0, Y1, 1.48, 1.78, .06); g.block(1, s * 11.62, s * 12, Y0, Y1, 1.78, 2.35, .05); g.block(1, s * 11.2, s * 12, Y0, Y1, 2.35, 2.55, .05);
      for (let y = Y0 + 1; y < Y1; y += 1.5) g.rod(1, .055, .06, s * 11.35, y, 1.8, 'z', 8);
      for (const [d, r] of [[3.05, .15], [3.5, .15], [4.15, .26]]) { g.rod(1, r, Y1 - Y0, s * (11.9 - r), (Y0 + Y1) / 2, d, 'y', 18); for (let y = Y0 + 2; y < Y1; y += 4) { g.rod(1, r + .05, .24, s * (11.9 - r), y, d, 'y', 18); g.block(1, s * 11.7, s * 12, y - .07, y + .07, d - r - .16, d + r + .16, .03); } }
      for (const y of CLAMPS) { g.block(1, s * 10.72, s * 12, y - .72, y + .72, 1.72, 2.5, .13); g.block(1, s * 10.62, s * 11.3, y - .5, y + .5, 1.16, 1.86, .09); for (const dy of [-.52, .52]) for (const dx of [11, 11.7]) g.rod(1, .075, .08, s * dx, y + dy, 2.52, 'z', 8); } }
    g.mesh(); }
  const bolts = [-1, 1].map(s => { const g = part(); for (const y of CLAMPS) { g.rod(1, .19, 1.7, s * 10.75, y, 1.52, 'x', 20); g.rod(1, .23, .12, s * 10.5, y, 1.52, 'x', 20); } return g.mesh(); });
  // ---- the hall's light in the shaft's haze: one sheet before the gate, bright where the gate is open, spilling round the edges, gone by the time the hall itself is in view
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(23.9, Y1 - Y0), new THREE.ShaderMaterial({fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: 'varying vec2 vQ;void main(){vQ=position.xy+vec2(0.,8.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uLeak,uGap,uLift,uT,uT0;varying vec2 vQ;${NOISE}
      void main(){float j=abs(vQ.y-${MID.toFixed(1)}),c=(vQ.y+10.-sign(vQ.y-${MID.toFixed(1)})*uLift)/6.,xs=${FING}*clamp(sin(c*3.14159)*3.,-1.,1.),d=abs(vQ.x-xs);   // the seam goes with the halves; its light bends round the fingers, not in steps
        float inJ=smoothstep(.3,-.3,j-uLift)*step(.02,uLift),seam=max(1.-inJ,0.)*(exp(-max(d-uGap,0.)*1.5)*.42+exp(-max(d-uGap,0.)*.36)*.13)*smoothstep(0.,.05,uGap);
        float spill=exp(-max(j-uLift,0.)*.62)*smoothstep(0.,.9,uLift)*.34,air=.72+.56*n2(vQ*vec2(.32,.5)+vec2(uT*.11,-uT*.23));
        float open_=inJ*mix(.55,.05,smoothstep(.4,7.,uLift))*(.35+.65*exp(-vQ.x*vQ.x*.022));
        gl_FragColor=vec4(vec3(1.,.43,.115)*uLeak*air*(seam*1.35+max(spill*(.4+.6*exp(-uLift*.12)),open_))*(1.-.55*smoothstep(4.,12.,abs(vQ.x)))
          +vec3(1.,.43,.115)*air*inJ*.085*smoothstep(.6,2.2,uT-uT0)*(1.-smoothstep(3.,5.6,uT-uT0))*exp(-vQ.x*vQ.x*.016-(vQ.y-3.)*(vQ.y-3.)*.012),1.);}`}));
  haze.position.set(0, (Y0 + Y1) / 2, 1.9); haze.visible = false; group.add(haze);
  // ---- the dust it lets go: from the seam and the joint, out into the shaft and down, a few seconds and it is gone
  const ND = 1300, PUFF = 170, dp = new Float32Array(ND * 3), dq = new Float32Array(ND * 4); { let k = 71; const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < ND; i++) { const v = r() < .6, y = v ? Y0 + 4 + r() * 28 : MID + (r() - .5) * .3, c = Math.floor((y - Y0) / COURSE); dp.set([v ? at(c) + (r() - .5) * .2 : (r() - .5) * 21, y, 1.2], i * 3); dq.set([r(), r(), r(), v ? r() * .9 : .7 + r() * 1.1], i * 4); if (i < PUFF) { dq[i * 4 + 2] = 1 + r(); dp[i * 3] += (r() + r() - 1) * 2.6; dp[i * 3 + 1] += (r() + r() - 1) * 3.2; } } }   // the soft ones start scattered, or they hang in rows
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aQ', new THREE.BufferAttribute(dq, 4));
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: `attribute vec4 aQ;uniform float uT,uT0,uPx;varying float vA;void main(){float puff=step(1.,aQ.z),z=fract(aQ.z),a=uT-uT0-aQ.w*(1.-.5*puff),L=mix(3.2+2.6*z,2.6+1.8*z,puff),k=clamp(a/L,0.,1.),o=1.-exp(-max(a,0.)*.8);
      vec3 p=position+vec3((aQ.x-.5)*mix(5.6,4.4,puff)*o+.25*sin(a*.9+aQ.y*20.),(aQ.y-.62)*1.8*o-.20*max(a,0.)*z,o*(.8+4.6*z*z)+.2*sin(a*.7+aQ.x*17.));
      vA=smoothstep(0.,.14,k)*(1.-smoothstep(.3,1.,k))*(.35+.65*aQ.x);vec4 mv=modelViewMatrix*vec4(p,1.);float s=mix(mix(.018,.055,z),(2.0+2.6*z)*(.45+.55*o),puff),px=s*uPx/-mv.z;
      vA*=mix(.75*min(px*.5,1.),.017,puff)*smoothstep(.5,3.,-mv.z);gl_PointSize=clamp(px*mix(2.2,1.,puff),2.,420.);gl_Position=a>0.&&vA>.0005?projectionMatrix*mv:vec4(2.,2.,2.,1.);}`,
    fragmentShader: 'varying float vA;void main(){vec2 q=gl_PointCoord-.5;float f=exp(-dot(q,q)*16.)*smoothstep(.5,.36,length(q));gl_FragColor=vec4(vec3(1.,.62,.32)*vA*f,1.);}'})); dust.frustumCulled = false; dust.visible = false; group.add(dust);

  const G = {group, U, k: -1, set(p){ if (p === this.k) return; const was = this.k; this.k = p; const g = gateAt(p, still);
    if (was >= 0 && was < .12 && p >= .12 && p < .6) U.uT0.value = U.uT.value;   // the leaves have just parted: the dust goes now
    halves.forEach((pair, h) => pair.forEach((m, i) => m.position.set((i ? 1 : -1) * g.gap, (h ? -1 : 1) * g.lift + g.shake, 0)));
    bolts.forEach((m, i) => m.position.x = (i ? 1 : -1) * g.bolt * 1.0);
    U.uGap.value = g.gap; U.uLift.value = g.lift; U.uLeak.value = g.leak; U.uSeam.value = g.seam; haze.visible = dust.visible = p > 0; }};
  G.set(0); return G;
}
