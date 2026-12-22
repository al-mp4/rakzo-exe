import * as THREE from '../vendor/three.module.min.js';

// THE GAME'S POST PIPELINE, ported from prototypes/threshold-v3.html (POST): scene into an MSAA half-float target with depth,
// VOL (raymarched, shadow-mapped light shafts), AO, SSR on level surfaces, COMP, bloom + horizontal streak, FINAL grade (AgX).
// not a parity copy: the game's VOL is extended here with a directional light (the moon) marched through its own shadow map,
// so architecture casts readable shadows into the moonlight, and an unshadowed analytic tail beyond the marched range
// (aerial perspective glowing toward the light). every new term is off unless asked for (dir.on), so with the defaults
// this renders what the game renders.
// per-pass GPU timing (P.time) brackets each pass with its own timer query; use it only when measuring.
export function createPost(renderer){
  const mkRT = (o = {}) => new THREE.WebGLRenderTarget(1, 1, Object.assign({type: THREE.HalfFloatType, depthBuffer: false}, o));
  const rtScene = mkRT({depthBuffer: true, samples: 4});
  rtScene.depthTexture = new THREE.DepthTexture(1, 1); rtScene.depthTexture.type = THREE.UnsignedIntType;
  const rtVol = mkRT(), rtVol2 = mkRT(), rtComp = mkRT(), rtSSR = mkRT(), rtSSR2 = mkRT();
  const rtAO = mkRT({type: THREE.UnsignedByteType}), rtAO2 = mkRT({type: THREE.UnsignedByteType});
  const bDown = [...Array(5)].map(() => mkRT()), bUp = [...Array(5)].map(() => mkRT()), rtS1 = mkRT(), rtS2 = mkRT();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false; quadScene.add(quad);
  const QVS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mkPass = (fs, uniforms) => new THREE.ShaderMaterial({vertexShader: QVS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false});
  const V3 = () => new THREE.Vector3();

  const DEPTH_FN = 'vec3 vpos(vec2 uv){float d=texture2D(tDepth,uv).r;vec4 n=vec4(uv*2.-1.,d*2.-1.,1.);vec4 q=uPI*n;return q.xyz/q.w;}';
  const VOL = mkPass(`#include <packing>
uniform sampler2D tDepth,uSM,uSM2,uSMD;uniform mat4 uPI,uCW,uSMat,uSMat2,uSMatD;uniform vec3 uCP,uLP,uLD,uLC,uLP2,uLD2,uLC2,uDD,uDC;
uniform float uCos,uCosIn,uDen,uSteps,uT,uLen,uCos2,uCosIn2,uSteps2,uLen2,uDOn,uDSteps,uDLen,uDDen,uDG,uDH,uDTail;varying vec2 v;
float hg(float c,float g){float g2=g*g;return (1.-g2)/(12.566*pow(1.+g2-2.*g*c,1.5));}
float n3(vec3 p){return sin(p.x*1.7+sin(p.y*1.3+uT*.05))*sin(p.z*1.9+sin(p.x*1.1))*.5+.5;}
float shd(sampler2D SM,mat4 SMat,vec3 p,float bias){vec4 s=SMat*vec4(p,1.);s.xyz/=s.w;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;return step(s.z-bias,unpackRGBAToDepth(texture2D(SM,s.xy)));}
bool inC(vec3 p,vec3 LP,vec3 LD,float CS,float LEN){vec3 q=p-LP;float h=dot(q,LD);return h>0.&&h<LEN&&h*h>CS*CS*dot(q,q);}
vec3 march(sampler2D SM,mat4 SMat,vec3 LP,vec3 LD,vec3 LC,float CS,float CSI,float LEN,float STEPS,float bias,float g,vec3 rd,float len,float dith){
  vec3 co=uCP-LP;float dd=dot(rd,LD),cd=dot(co,LD),c2=CS*CS;
  float a=dd*dd-c2,b=2.*(dd*cd-dot(rd,co)*c2),c=cd*cd-dot(co,co)*c2,disc=b*b-4.*a*c;
  float ts0=0.,ts1=len,ts2=len,ts3=len;
  if(disc>0.&&abs(a)>1e-7){float s=sqrt(disc);float r1=(-b-s)/(2.*a),r2=(-b+s)/(2.*a);ts1=clamp(min(r1,r2),0.,len);ts2=clamp(max(r1,r2),0.,len);}
  float t0=1e9,t1=-1e9;
  if(ts1-ts0>1e-3&&inC(uCP+rd*(ts0+ts1)*.5,LP,LD,CS,LEN)){t0=min(t0,ts0);t1=max(t1,ts1);}
  if(ts2-ts1>1e-3&&inC(uCP+rd*(ts1+ts2)*.5,LP,LD,CS,LEN)){t0=min(t0,ts1);t1=max(t1,ts2);}
  if(ts3-ts2>1e-3&&inC(uCP+rd*(ts2+ts3)*.5,LP,LD,CS,LEN)){t0=min(t0,ts2);t1=max(t1,ts3);}
  if(t1<=t0)return vec3(0.);
  float st=(t1-t0)/STEPS;vec3 acc=vec3(0.);
  for(int i=0;i<64;i++){if(float(i)>=STEPS)break;float t=t0+(float(i)+dith)*st;vec3 p=uCP+rd*t;
    vec3 q=p-LP;float dl=length(q);q/=dl;float cone=smoothstep(CS,CSI,dot(q,LD));
    float den=uDen*(.8+.4*n3(p*.32+vec3(0.,uT*.04,0.)))*(.7+.3*exp(-max(p.y,0.)*.03));
    acc+=LC/(dl*dl)*cone*shd(SM,SMat,p,bias)*hg(dot(q,-rd),g)*den*st;}
  return acc;}
// the moon: march the first uDLen metres through its shadow map; beyond, add the same medium unshadowed (atmospheric perspective)
vec3 marchDir(vec3 rd,float len,float dith){
  float L=min(len,uDLen),st=L/uDSteps,ph=hg(dot(rd,-uDD),uDG),acc=0.;
  for(int i=0;i<48;i++){if(float(i)>=uDSteps)break;vec3 p=uCP+rd*(float(i)+dith)*st;
    float den=(.75+.5*n3(p*.21+vec3(uT*.03,0.,0.)))*exp(-max(p.y+6.,0.)*uDH);
    acc+=den*shd(uSMD,uSMatD,p,.0006)*st;}
  float tail=len>L?(1.-exp(-(len-L)*uDTail))/uDTail*exp(-max(uCP.y+rd.y*L+6.,0.)*uDH):0.;
  return uDC*uDDen*ph*(acc+tail*.8);}
void main(){
  float d=texture2D(tDepth,v).r;vec4 ndc=vec4(v*2.-1.,d*2.-1.,1.);vec4 vp=uPI*ndc;vp/=vp.w;vec3 wp=(uCW*vp).xyz;
  vec3 rd=wp-uCP;float len=min(length(rd),400.);rd=normalize(rd);
  float dith=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uT*.61803);
  vec3 acc=uSteps>.5?march(uSM,uSMat,uLP,uLD,uLC,uCos,uCosIn,uLen,uSteps,.0003,.42,rd,len,dith):vec3(0.);
  if(uSteps2>.5)acc+=march(uSM2,uSMat2,uLP2,uLD2,uLC2,uCos2,uCosIn2,uLen2,uSteps2,.0004,.55,rd,len,fract(dith+.5));
  if(uDOn>.5)acc+=marchDir(rd,len,fract(dith+.25));
  gl_FragColor=vec4(acc,1.);}
`, {tDepth: {value: rtScene.depthTexture}, uSM: {value: null}, uPI: {value: new THREE.Matrix4()}, uCW: {value: new THREE.Matrix4()}, uSMat: {value: new THREE.Matrix4()},
    uCP: {value: V3()}, uLP: {value: V3()}, uLD: {value: V3()}, uLC: {value: V3()}, uCos: {value: 1}, uCosIn: {value: 1}, uDen: {value: .028}, uSteps: {value: 64}, uT: {value: 0}, uLen: {value: 100},
    uSM2: {value: null}, uSMat2: {value: new THREE.Matrix4()}, uLP2: {value: V3()}, uLD2: {value: V3()}, uLC2: {value: V3()}, uCos2: {value: 1}, uCosIn2: {value: 1}, uSteps2: {value: 0}, uLen2: {value: 400},
    uSMD: {value: null}, uSMatD: {value: new THREE.Matrix4()}, uDD: {value: V3()}, uDC: {value: V3()}, uDOn: {value: 0}, uDSteps: {value: 40}, uDLen: {value: 120}, uDDen: {value: .02}, uDG: {value: .55}, uDH: {value: .02}, uDTail: {value: .004}});
  const BLUR = mkPass('uniform sampler2D tS;uniform vec2 uPx;varying vec2 v;void main(){vec4 c=texture2D(tS,v)*.4;c+=(texture2D(tS,v+uPx*vec2(1.5,.5))+texture2D(tS,v-uPx*vec2(1.5,.5))+texture2D(tS,v+uPx*vec2(-.5,1.5))+texture2D(tS,v-uPx*vec2(-.5,1.5)))*.15;gl_FragColor=c;}', {tS: {value: null}, uPx: {value: new THREE.Vector2()}});
  const NORMAL_FN = 'vec3 vnorm(vec2 uv,vec3 P,vec2 tx){vec3 px=vpos(uv+vec2(tx.x,0.))-P,py=vpos(uv+vec2(0.,tx.y))-P,qx=P-vpos(uv-vec2(tx.x,0.)),qy=P-vpos(uv-vec2(0.,tx.y));if(dot(qx,qx)<dot(px,px))px=qx;if(dot(qy,qy)<dot(py,py))py=qy;return normalize(cross(px,py));}';
  const AO = mkPass(`uniform sampler2D tDepth;uniform mat4 uP,uPI;uniform vec2 uTex;uniform float uR,uN;varying vec2 v;
${DEPTH_FN}${NORMAL_FN}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){float d=texture2D(tDepth,v).r;if(d>=.99999){gl_FragColor=vec4(1.);return;}
  vec3 P=vpos(v);vec3 N=vnorm(v,P,uTex);
  float R=uR*clamp(-P.z/18.,1.,3.5),a0=h(gl_FragCoord.xy)*6.283,occ=0.;
  for(int i=0;i<12;i++){if(float(i)>=uN)break;float fi=float(i),k=(fi+.5)/uN;float th=a0+fi*2.39996,ph=acos(sqrt(1.-k));
    vec3 dir=vec3(cos(th)*sin(ph),sin(th)*sin(ph),cos(ph));vec3 t=normalize(abs(N.y)<.9?cross(N,vec3(0,1,0)):cross(N,vec3(1,0,0)));vec3 b=cross(N,t);
    dir=t*dir.x+b*dir.y+N*dir.z;vec3 S=P+N*.05+dir*R*mix(.15,1.,k*k);
    vec4 c=uP*vec4(S,1.);vec2 su=c.xy/c.w*.5+.5;if(su.x<0.||su.x>1.||su.y<0.||su.y>1.)continue;
    float sz=vpos(su).z;occ+=step(S.z+.08,sz)*smoothstep(0.,1.,R/abs(P.z-sz));}
  float ao=1.-occ/uN;ao=mix(1.,ao,exp(-length(P)*.0045));gl_FragColor=vec4(vec3(ao),1.);}`,
    {tDepth: {value: rtScene.depthTexture}, uP: {value: new THREE.Matrix4()}, uPI: {value: new THREE.Matrix4()}, uTex: {value: new THREE.Vector2()}, uR: {value: 1.6}, uN: {value: 12}});
  const SSR = mkPass(`uniform sampler2D tDepth,tCol;uniform mat4 uP,uPI,uCW;uniform vec2 uTex;uniform float uSteps,uT;varying vec2 v;
${DEPTH_FN}${NORMAL_FN}
void main(){float d=texture2D(tDepth,v).r;if(d>=.99999){gl_FragColor=vec4(0.);return;}
  vec3 P=vpos(v);vec3 N=vnorm(v,P,uTex);float up=(mat3(uCW)*N).y;float m=smoothstep(.93,.985,up);if(m<=0.){gl_FragColor=vec4(0.);return;}
  vec3 V=normalize(P),Rv=reflect(V,N);
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uT*.618);
  float t=.25+.35*j,tp=0.;vec3 hc=vec3(0.);float hit=0.;
  for(int i=0;i<32;i++){if(float(i)>=uSteps)break;vec3 S=P+Rv*t;vec4 c=uP*vec4(S,1.);if(c.w<=0.)break;vec2 su=c.xy/c.w*.5+.5;
    if(su.x<0.||su.x>1.||su.y<0.||su.y>1.)break;float sz=vpos(su).z,df=sz-S.z;
    if(df>0.&&df<t*.12+.4){float a=tp,b=t;for(int k=0;k<4;k++){float mt=(a+b)*.5;vec3 M=P+Rv*mt;vec4 mc=uP*vec4(M,1.);vec2 mu=mc.xy/mc.w*.5+.5;if(vpos(mu).z-M.z>0.)b=mt;else a=mt;}
      vec3 H=P+Rv*b;vec4 hc4=uP*vec4(H,1.);vec2 hu=hc4.xy/hc4.w*.5+.5;
      vec2 ef=smoothstep(0.,.08,hu)*smoothstep(0.,.08,1.-hu);hc=texture2D(tCol,hu).rgb;hit=ef.x*ef.y*(1.-smoothstep(40.,90.,b));break;}
    tp=t;t*=1.17;}
  float fr=.04+.96*pow(1.-max(dot(-V,N),0.),5.);
  hc=min(hc,vec3(2.2));
  gl_FragColor=vec4(hc*fr*hit*m,hit*m);}`,
    {tDepth: {value: rtScene.depthTexture}, tCol: {value: rtScene.texture}, uP: {value: new THREE.Matrix4()}, uPI: {value: new THREE.Matrix4()}, uCW: {value: new THREE.Matrix4()}, uTex: {value: new THREE.Vector2()}, uSteps: {value: 28}, uT: {value: 0}});
  const COMP = mkPass('uniform sampler2D tS,tV,tA,tR;uniform float uVol,uAO,uSSR;varying vec2 v;void main(){float ao=uAO>0.?texture2D(tA,v).r:1.;vec3 c=texture2D(tS,v).rgb*ao*ao;c+=texture2D(tV,v).rgb*uVol;if(uSSR>0.)c+=texture2D(tR,v).rgb*uSSR;gl_FragColor=vec4(c,1.);}',
    {tS: {value: rtScene.texture}, tV: {value: rtVol2.texture}, tA: {value: rtAO2.texture}, tR: {value: rtSSR2.texture}, uVol: {value: 1}, uAO: {value: 1}, uSSR: {value: .85}});
  // LENS (lab, Assignment 07): a point-mass gravitational lens in screen space, applied only where both the pixel and the place
  // it samples are far away, so the bay in front is untouched. off unless P.lens.k > 0
  const LENS = mkPass(`uniform sampler2D tC,tDepth;uniform mat4 uPI;uniform vec2 uC;uniform float uAsp,uE,uK,uR,uFar;varying vec2 v;
${DEPTH_FN}
float far(vec2 uv){return smoothstep(uFar*.6,uFar,length(vpos(uv)));}
void main(){vec3 c0=texture2D(tC,v).rgb;vec2 d=(v-uC)*vec2(uAsp,1.);float r=length(d);
  if(uK<=0.||r>uR){gl_FragColor=vec4(c0,1.);return;}
  float e=uE*uK,s=e*1.25;vec2 b=d-e*e*d/(r*r+s*s);                   // beta = theta - thetaE^2 theta/(|theta|^2+s^2): softened so it never inverts (no Einstein rings, no 'eye'), it only bends and magnifies
  float w=1.-smoothstep(uR*.55,uR,r);vec2 su=uC+mix(d,b,w)/vec2(uAsp,1.);
  float ok=step(0.,su.x)*step(su.x,1.)*step(0.,su.y)*step(su.y,1.)*far(v)*far(clamp(su,0.,1.));
  vec3 c1=texture2D(tC,clamp(su,0.,1.)).rgb;
  gl_FragColor=vec4(mix(c0,c1,ok),1.);}`,
    {tC: {value: rtComp.texture}, tDepth: {value: rtScene.depthTexture}, uPI: {value: new THREE.Matrix4()}, uC: {value: new THREE.Vector2()}, uAsp: {value: 1}, uE: {value: .1}, uK: {value: 0}, uR: {value: .4}, uFar: {value: 150}});
  const rtLens = mkRT();
  const BRIGHT = mkPass('uniform sampler2D tS;uniform float uTh;varying vec2 v;void main(){vec3 c=min(texture2D(tS,v).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b));float k=max(l-uTh,0.);k=k*k/(k+uTh*.8+1e-4);gl_FragColor=vec4(c*k/max(l,1e-4),1.);}', {tS: {value: rtComp.texture}, uTh: {value: 2.2}});
  const DOWN = mkPass('uniform sampler2D tS;uniform vec2 uPx;varying vec2 v;void main(){vec3 c=texture2D(tS,v+uPx*vec2(-1,-1)).rgb+texture2D(tS,v+uPx*vec2(1,-1)).rgb+texture2D(tS,v+uPx*vec2(-1,1)).rgb+texture2D(tS,v+uPx*vec2(1,1)).rgb;gl_FragColor=vec4(c*.25,1.);}', {tS: {value: null}, uPx: {value: new THREE.Vector2()}});
  const UP = mkPass('uniform sampler2D tS,tL;uniform vec2 uPx;varying vec2 v;void main(){vec3 l=texture2D(tL,v).rgb*4.+(texture2D(tL,v+vec2(uPx.x,0.)).rgb+texture2D(tL,v-vec2(uPx.x,0.)).rgb+texture2D(tL,v+vec2(0.,uPx.y)).rgb+texture2D(tL,v-vec2(0.,uPx.y)).rgb)*2.+texture2D(tL,v+uPx).rgb+texture2D(tL,v-uPx).rgb+texture2D(tL,v+vec2(uPx.x,-uPx.y)).rgb+texture2D(tL,v-vec2(uPx.x,-uPx.y)).rgb;gl_FragColor=vec4(texture2D(tS,v).rgb+l/16.,1.);}', {tS: {value: null}, tL: {value: null}, uPx: {value: new THREE.Vector2()}});
  const STREAK = mkPass('uniform sampler2D tS;uniform vec2 uPx;uniform float uSp;varying vec2 v;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-10;i<=10;i++){float k=exp(-abs(float(i))*.2);c+=texture2D(tS,v+vec2(float(i)*uSp*uPx.x,0.)).rgb*k;w+=k;}gl_FragColor=vec4(c/w,1.);}', {tS: {value: null}, uPx: {value: new THREE.Vector2()}, uSp: {value: 1}});
  const FINAL = new THREE.ShaderMaterial({vertexShader: QVS, depthTest: false, depthWrite: false,
    uniforms: {tC: {value: rtComp.texture}, tB: {value: null}, tS: {value: rtS2.texture}, uT: {value: 0}, uExp: {value: 1.12}, uBloom: {value: .2}, uStreak: {value: .05}, uR: {value: new THREE.Vector2(1, 1)}},
    fragmentShader: `uniform sampler2D tC,tB,tS;uniform float uT,uExp,uBloom,uStreak;uniform vec2 uR;varying vec2 v;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    vec3 c=texture2D(tC,v).rgb;
    c+=texture2D(tB,v).rgb*uBloom+texture2D(tS,v).rgb*uStreak*vec3(.7,.86,1.);
    c*=uExp;
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,.88);
    c*=mix(vec3(.9,.97,1.1),vec3(1.),smoothstep(0.,.3,l));
    vec2 d=v-.5;c*=1.-dot(d,d)*1.1;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(h(v*uR+fract(uT*7.3))-.5)*.016;
  }`});

  // the game's high tier; the experiment changes these per lighting rig
  const P = {lens: null, vs: .5, vSteps: 64, ao: 12, ssr: 28, nb: 5, vol: 1, vKey: .72, dir: {on: false, light: null, mult: 1, steps: 40, len: 120, den: .0003, g: .3, h: .02, tail: .012}, time: false, passMs: {}};
  let W2 = 0, H2 = 0;
  const fit = () => { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); if (s.x === W2 && s.y === H2) return; W2 = s.x; H2 = s.y;
    rtScene.setSize(W2, H2); rtComp.setSize(W2, H2);
    const vw = Math.max(1, Math.round(W2 * P.vs)), vh = Math.max(1, Math.round(H2 * P.vs)); rtVol.setSize(vw, vh); rtVol2.setSize(vw, vh);
    [rtAO, rtAO2, rtSSR, rtSSR2].forEach(t => t.setSize(Math.max(1, W2 >> 1), Math.max(1, H2 >> 1)));
    let bw = W2 >> 1, bh = H2 >> 1; for (let i = 0; i < 5; i++) { bDown[i].setSize(Math.max(1, bw), Math.max(1, bh)); bUp[i].setSize(Math.max(1, bw), Math.max(1, bh)); bw >>= 1; bh >>= 1; }
    rtLens.setSize(W2, H2); rtS1.setSize(Math.max(1, W2 >> 3), Math.max(1, H2 >> 3)); rtS2.setSize(Math.max(1, W2 >> 3), Math.max(1, H2 >> 3)); FINAL.uniforms.uR.value.set(W2, H2); };

  // per-pass GPU time, only while P.time is on (one timer query per pass; results arrive a few frames later)
  const gl = renderer.getContext(), TQ = gl.getExtension('EXT_disjoint_timer_query_webgl2'), pend = [];
  const timed = (name, fn) => { if (!P.time || !TQ) return fn(); const q = gl.createQuery(); gl.beginQuery(TQ.TIME_ELAPSED_EXT, q); fn(); gl.endQuery(TQ.TIME_ELAPSED_EXT); pend.push([name, q]); };
  const poll = () => { while (pend.length) { const [n, q] = pend[0]; if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break; pend.shift();
    const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); (P.passMs[n] = P.passMs[n] || []).push(ms); } };
  const run = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };
  const spotU = (L, Pp, D, C, mult) => { Pp.copy(L.position); D.copy(L.target.position).sub(L.position).normalize(); C.set(L.color.r, L.color.g, L.color.b).multiplyScalar(L.intensity * mult); };

  // render scene through the pipeline. key: the shadowed spot (the shaft), hole: an optional second one. the final pass honours the renderer's scissor
  P.render = (scene, cam, t, {key = null, hole = null} = {}) => {
    fit(); poll();
    timed('scene', () => { renderer.setRenderTarget(rtScene); renderer.render(scene, cam); });
    const U = VOL.uniforms;
    U.uPI.value.copy(cam.projectionMatrixInverse); U.uCW.value.copy(cam.matrixWorld); U.uCP.value.copy(cam.position); U.uT.value = t;
    U.uSM.value = key && key.visible && key.shadow.map ? key.shadow.map.texture : null; U.uSteps.value = U.uSM.value ? P.vSteps : 0;
    if (U.uSM.value) { U.uSMat.value.copy(key.shadow.matrix); spotU(key, U.uLP.value, U.uLD.value, U.uLC.value, P.vKey); U.uCos.value = Math.cos(key.angle); U.uCosIn.value = Math.cos(key.angle * (1 - key.penumbra)); U.uLen.value = key.position.y + 1; }
    U.uSM2.value = hole && hole.visible && hole.shadow.map ? hole.shadow.map.texture : null; U.uSteps2.value = U.uSM2.value ? 28 : 0;
    if (U.uSM2.value) { U.uSMat2.value.copy(hole.shadow.matrix); spotU(hole, U.uLP2.value, U.uLD2.value, U.uLC2.value, 2.2); U.uCos2.value = Math.cos(hole.angle); U.uCosIn2.value = Math.cos(hole.angle * (1 - hole.penumbra)); }
    const D = P.dir, L = D.light; U.uDOn.value = D.on && L && L.shadow.map ? 1 : 0;
    if (U.uDOn.value) { U.uSMD.value = L.shadow.map.texture; U.uSMatD.value.copy(L.shadow.matrix); U.uDD.value.copy(L.target.position).sub(L.position).normalize();
      U.uDC.value.set(L.color.r, L.color.g, L.color.b).multiplyScalar(L.intensity * D.mult); U.uDSteps.value = D.steps; U.uDLen.value = D.len; U.uDDen.value = D.den; U.uDG.value = D.g; U.uDH.value = D.h; U.uDTail.value = D.tail; }
    const volOn = U.uSteps.value + U.uSteps2.value + U.uDOn.value > 0;
    COMP.uniforms.uVol.value = volOn ? P.vol : 0;
    if (volOn) timed('vol', () => { run(VOL, rtVol); BLUR.uniforms.tS.value = rtVol.texture; BLUR.uniforms.uPx.value.set(1 / rtVol.width, 1 / rtVol.height); run(BLUR, rtVol2); });
    COMP.uniforms.uAO.value = P.ao ? 1 : 0; COMP.uniforms.uSSR.value = P.ssr ? .85 : 0;
    if (P.ao) timed('ao', () => { AO.uniforms.uN.value = P.ao; AO.uniforms.uP.value.copy(cam.projectionMatrix); AO.uniforms.uPI.value.copy(cam.projectionMatrixInverse); AO.uniforms.uTex.value.set(2 / rtAO.width, 2 / rtAO.height); run(AO, rtAO);
      BLUR.uniforms.tS.value = rtAO.texture; BLUR.uniforms.uPx.value.set(1 / rtAO.width, 1 / rtAO.height); run(BLUR, rtAO2); });
    if (P.ssr) timed('ssr', () => { const S = SSR.uniforms; S.uSteps.value = P.ssr; S.uP.value.copy(cam.projectionMatrix); S.uPI.value.copy(cam.projectionMatrixInverse); S.uCW.value.copy(cam.matrixWorld); S.uTex.value.set(2 / rtSSR.width, 2 / rtSSR.height); S.uT.value = t; run(SSR, rtSSR);
      BLUR.uniforms.tS.value = rtSSR.texture; BLUR.uniforms.uPx.value.set(1 / rtSSR.width, 1 / rtSSR.height); run(BLUR, rtSSR2); });
    timed('comp+bloom+grade', () => { run(COMP, rtComp); const Ls = P.lens, lensOn = Ls && Ls.k > 0, src = lensOn ? rtLens.texture : rtComp.texture;
      if (lensOn) { const U = LENS.uniforms; U.uPI.value.copy(cam.projectionMatrixInverse); U.uC.value.copy(Ls.c); U.uAsp.value = W2 / H2; U.uE.value = Ls.e; U.uK.value = Ls.k; U.uR.value = Ls.r; U.uFar.value = Ls.far; run(LENS, rtLens); }   // not timed on its own: timer queries cannot nest; measured by toggling it
      BRIGHT.uniforms.tS.value = src; FINAL.uniforms.tC.value = src; run(BRIGHT, bDown[0]);
      for (let i = 1; i < P.nb; i++) { DOWN.uniforms.tS.value = bDown[i - 1].texture; DOWN.uniforms.uPx.value.set(1 / bDown[i - 1].width, 1 / bDown[i - 1].height); run(DOWN, bDown[i]); }
      let lo = bDown[P.nb - 1];
      for (let i = P.nb - 2; i >= 0; i--) { UP.uniforms.tS.value = bDown[i].texture; UP.uniforms.tL.value = lo.texture; UP.uniforms.uPx.value.set(1 / lo.width, 1 / lo.height); run(UP, bUp[i]); lo = bUp[i]; }
      STREAK.uniforms.tS.value = bDown[2].texture; STREAK.uniforms.uPx.value.set(1 / rtS1.width, 1 / rtS1.height); STREAK.uniforms.uSp.value = 1.5; run(STREAK, rtS1);
      STREAK.uniforms.tS.value = rtS1.texture; STREAK.uniforms.uSp.value = 5; run(STREAK, rtS2);
      FINAL.uniforms.tB.value = bUp[0].texture; FINAL.uniforms.uT.value = t; run(FINAL, null); });
  };
  P.uniforms = {VOL: VOL.uniforms, FINAL: FINAL.uniforms, BRIGHT: BRIGHT.uniforms, AO: AO.uniforms};
  P.resize = () => { W2 = H2 = 0; fit(); };
  return P;
}
