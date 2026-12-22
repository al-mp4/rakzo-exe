// THE FIRST NUMBER (owner, 2026-12-21: "maybe the 7 would appear on the floor, big 7"). when the riff is right, six strings of light run out of the foot
// of the stand, down the dais and along the nave's polished floor, and bend into a seven twenty metres long. it is drawn from where you stand (an anamorphosis: laid out
// in your own view and projected onto the floor), so from the score it reads as a clean figure and from anywhere else as six long lines. they are struck once; then it stays, low
export function buildSeven({THREE, HX, foot, audio, pluck, hall}){
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // the figure, in units of the view: x across, y up; (x * KX, y * KY - CY) are the tangents of the angles off the horizon
  const PT = [[-.3, -1], [.2, -.05], [.66, .84], [-.8, .84]], KX = .25, KY = .235, CY = .322, OFF = i => (i - 2.5) * .078;
  const L = [0]; for (let i = 1; i < PT.length; i++) L.push(L[i - 1] + Math.hypot(PT[i][0] - PT[i - 1][0], PT[i][1] - PT[i - 1][1]));
  const U = {uE: {value: V3(0, 2.24, 0)}, uF: {value: new THREE.Vector2(0, 1)}, uS: {value: 0}, uRun: {value: 0}, uK: {value: 0}, uT: {value: 0}, uV: {value: 0}};
  const G = new THREE.Group(); G.visible = false;
  const COMMON = `uniform vec3 uE;uniform vec2 uF;uniform float uS,uRun,uK,uT,uV;const float TOT=${L[3].toFixed(4)};
    vec2 pt(int i){return ${PT.slice(0, 3).map((p, i) => `i==${i}?vec2(${p})`).join(':')}:vec2(${PT[3]});}
    float ln(int i){return ${L.slice(0, 3).map((l, i) => `i==${i}?${l.toFixed(4)}`).join(':')}:TOT;}`;
  // ---- the figure: one sheet just over the floor
  const plane = new THREE.PlaneGeometry(14.8, 35); plane.rotateX(-Math.PI / 2);
  const fig = new THREE.Mesh(plane, new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vW;${COMMON}
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
      void main(){vec2 r=vW.xz-uE.xz;float f=dot(r,uF),l=dot(r,vec2(-uF.y,uF.x));if(f<1.5)discard;vec2 g=vec2(l/f/${KX},(${CY}-uE.y/f)/${KY});
        float best=1e3,sd=0.,s=0.;for(int i=0;i<3;i++){vec2 a=pt(i),d=pt(i+1)-a,q=g-a;float len=length(d),t=clamp(dot(q,d)/(len*len),0.,1.);vec2 e=q-d*t;float k=length(e);if(k<best){best=k;sd=sign(d.x*q.y-d.y*q.x)*k;s=ln(i)+t*len;}}
        float on=smoothstep(uS,uS-.05,s),head=exp(-abs(uS-s)*9.)*step(uS,TOT+.3),w0=length(vec2(length(dFdx(g)),length(dFdy(g)))),I=0.;
        for(int i=0;i<6;i++){float fi=float(i),o=(fi-2.5)*.078+uV*(.010+.004*fi)*sin(s*3.1416*(1.+mod(fi,3.))/TOT*2.)*sin(uT*(38.-fi*3.7)),d=abs(sd-o),w=max(.0052,w0*.75);
          float run=pow(.5+.5*sin(s*5.-uT*(1.1+.13*fi)+fi*2.1),12.);I+=(exp(-d*d/(w*w))*min(1.,.0085/w+.35)*(.85+1.3*run+3.*head)+.0011/(d*d*9.+.0045)*(.6+run))*(.75+.05*fi);}
        // what the polish gives back of them: a wash over the slab, broken by its wear
        float wash=exp(-max(abs(sd)-.17,0.)*7.)*(.35+.65*n2(vW.xz*vec2(7.,1.2)))*(.6+.8*n2(vW.xz*.7));
        vec3 c=vec3(1.5,1.02,.56)*I*.62+vec3(1.2,.72,.34)*wash*.16;gl_FragColor=vec4(c*on*uK*smoothstep(18.,16.,abs(vW.z+1077.5)+.5),1.);}`}));
  fig.position.set(HX, .006, -1077.8); fig.renderOrder = 3; G.add(fig);
  // ---- from the stand to the near end of the figure: six ribbons, over the dais and down its two steps
  const runG = new THREE.BufferGeometry(), RUN = new THREE.Mesh(runG, new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 aR;varying vec2 vR;void main(){vR=aR;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vR;${COMMON}void main(){float a=1.-abs(vR.y),on=smoothstep(uRun,uRun-.04,vR.x);gl_FragColor=vec4(vec3(1.5,1.02,.56)*(.35*a+pow(a,6.)*(1.1+2.*exp(-abs(uRun-vR.x)*14.)+.8*pow(.5+.5*sin(vR.x*9.-uT*2.),8.)))*on*uK*(1.-.8*smoothstep(TOT-.6,TOT+.3,uS)),1.);}`}));
  RUN.frustumCulled = false; RUN.renderOrder = 3; G.add(RUN);
  // ---- motes going up off the lines
  const nM = 420, seeds = new Float32Array(nM * 4).map(() => Math.random()), mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nM * 3), 3)); mg.setAttribute('sd', new THREE.BufferAttribute(seeds, 4));
  const motes = new THREE.Points(mg, new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 sd;varying float a;${COMMON}void main(){float s=sd.x*TOT;int i=s<ln(1)?0:s<ln(2)?1:2;vec2 A=pt(i),d=pt(i+1)-A;float t=(s-ln(i))/length(d);d=normalize(d);vec2 g=A+(pt(i+1)-A)*t+vec2(-d.y,d.x)*(floor(sd.y*6.)-2.5)*.078;
      float f=uE.y/(${CY}-g.y*${KY}),ph=fract(uT*(.05+.05*sd.z)+sd.w);vec2 r=uF*f+vec2(-uF.y,uF.x)*g.x*${KX}*f;vec3 P=vec3(uE.x+r.x+.12*sin(uT*.7+sd.w*40.)*ph,.02+ph*(1.+1.8*sd.z),uE.z+r.y+.12*cos(uT*.6+sd.x*50.)*ph);
      a=smoothstep(0.,.08,ph)*pow(1.-ph,1.5)*step(s,uS)*uK;vec4 mv=viewMatrix*vec4(P,1.);gl_PointSize=clamp(16./-mv.z,1.4,5.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: 'varying float a;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(vec3(1.5,1.,.55)*a*exp(-dot(q,q)*14.),1.);}'})); motes.frustumCulled = false; G.add(motes);
  const S = {t: null, struck: false};
  function start(px, pz, eye){   // px, pz: where you stand; the figure is laid out along the nave from there
    const e = V3(px, eye, Math.max(pz, -1098.6)), F = new THREE.Vector2(HX - e.x, -1080 - e.z).normalize(), R = [-F.y, F.x]; U.uE.value.copy(e); U.uF.value.copy(F); Object.assign(S, {t: 0, struck: false}); G.visible = true;
    const a = PT[0], d = [PT[1][0] - a[0], PT[1][1] - a[1]], n = Math.hypot(...d), pos = [], uv = [], idx = [];
    for (let i = 0; i < 6; i++) { const gx = a[0] - d[1] / n * OFF(i), gy = a[1] + d[0] / n * OFF(i), f = eye / (CY - gy * KY), l = gx * KX * f, end = [e.x + F.x * f + R[0] * l, e.z + F.y * f + R[1] * l], from = [foot.x + (i - 2.5) * .028, foot.z + .16];
      const P = [], y = z => z < -1096.1 ? .6 : z < -1095.4 ? .3 : 0; for (let k = 0; k <= 60; k++) { const t = k / 60, m = t * t * (3 - 2 * t), z = from[1] + (end[1] - from[1]) * t, x = from[0] + (end[0] - from[0]) * m, q = P[P.length - 1]; if (q && y(z) !== y(q[2])) P.push([x, y(q[2]), z], [x, y(z), z + .004]); P.push([x, y(z), z]); }
      P.forEach((p, k) => { const b = pos.length / 3; for (const s of [-1, 1]) { pos.push(p[0] + s * .011, p[1] + .007, p[2]); uv.push(k / (P.length - 1), s); } if (k) idx.push(b - 2, b - 1, b, b - 1, b + 1, b); }); }
    runG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); runG.setAttribute('aR', new THREE.Float32BufferAttribute(uv, 2)); runG.setIndex(idx); }
  function strum(){ const a = audio && audio(); if (!a) return; const t = a.AC.currentTime + .02, g = a.AC.createGain(), w = hall(a.AC, 3.5); g.gain.value = .3; g.connect(a.out); g.connect(w); w.connect(a.out);
    [40, 47, 52, 55, 59, 64].forEach((m, i) => pluck(a.AC, g, 440 * 2 ** ((m - 69) / 12), t + i * .055, {gain: .5, len: 2.2, bright: .35})); setTimeout(() => { g.disconnect(); w.disconnect(); }, 9000); }
  function update(t, dt){ U.uT.value = t; if (S.t === null) return; S.t += dt; const k = S.t;
    U.uRun.value = ss(0, 1.3, k) * 1.06; U.uS.value = (L[3] + .35) * ss(1.1, 4, k); if (k > 4.1 && !S.struck) { S.struck = true; strum(); }
    U.uV.value = k > 4.1 ? Math.exp(-(k - 4.1) * .8) : 0; U.uK.value = 1 + .8 * U.uV.value * (k > 4.1) - .62 * ss(13, 20, k); }
  // which way to look, and how far along it is
  return {G, S, start, update, light: () => S.t === null ? 0 : ss(1.4, 4, S.t) * U.uK.value, look: () => ({yaw: Math.atan2(-U.uF.value.x, -U.uF.value.y), pitch: -.2})};
}
