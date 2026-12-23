import * as THREE from '../vendor/three.module.min.js';
import {archMat} from './arch.js';
import {glsl, inject} from './glsl/index.js';
import {noiseTexture, concreteTexture, CONCRETE_GLSL} from './noisetex.js';
export {concreteTexture, CONCRETE_GLSL};

// FOUR ARCHITECTURAL MATERIALS (lab assignment 04). each is the game's archMat (same vertex code: motion, pulses lifting cells,
// the corruption wave, haze) with archMat's per-kind surface section replaced by a new one. what every game material does on top
// of its surface is kept: pulses conduct along seams and edges, the corruption wave lights cell rims, labels and glyphs still glow.
//   concrete   drawers and walls: the pour, the face, grain, bugholes, chipped arrises, run-off, the game's cells and zone finishes
//   metal      fins and drums: dark machined metal or glazed ceramic, brushing with anisotropic highlights, polished chamfers, clearcoat
//   film       monoliths: polished black with a thin interference film, colour by view angle; light travels the engraved courses
//   signal     glass panels: semi-transparent, layered interior lit from inside (parallax layers, no transmission pass), lit edges
// every material reads its parameters from its own uniforms (U), so presets and sliders never recompile a shader.

const SPAN0 = '#include <normal_fragment_maps>', SPAN1 = '#include <clearcoat_normal_fragment_begin>';
const LIB = glsl('geo.sdf', 'pattern.cells', 'pattern.grid', 'shade.fresnel', 'surface.bump', 'surface.lod', 'surface.film') + `
// noise from the baked texture (gfx/noisetex.js), p in lattice units as rkNoise3's. rkTN one octave; rkTF two or three octaves,
// rotated and offset as rkFbm3's; rkT3 is continuous over a box's edges (three planar lookups), for detail that wraps an arris.
// s picks a decorrelated offset, like rkNoise3's seed.
uniform sampler2D uRkN;
vec4 rkT(vec2 p){return texture(uRkN,p*.125)*2.-1.;}
float rkTN(vec2 p,float s){return rkT(p+s*vec2(3.71,5.37)).w;}
float rkTF(vec2 p,int oct,float s){const mat2 R=mat2(.8,.6,-.6,.8);vec2 q=p+s*vec2(2.93,4.41);float n=rkT(q).x*.5,w=.5;
  q=R*q*2.03+vec2(1.7,9.2);n+=rkT(q).y*.25;w+=.25;if(oct>2){q=R*q*2.03+vec2(3.1,5.3);n+=rkT(q).z*.125;w+=.125;}return n/w;}
// what polish and damp have to mirror here: the pale haze over the far end of the causeway, brightest at the horizon, with the seam's thin line in it (owner, 2026-12-21:
// without it every polished face went flat grey). r: roughness, which spreads and dims it
vec3 rkHorizon(vec3 R,float r){float s=max(-R.z,0.),a=abs(R.y-.015),w=.035+r*.55,az=atan(R.x,-R.z)*8.,f=abs(fract(az)-.5),e=.03+r*.5;
  vec3 c=(R.y>0.?vec3(.115,.150,.210)*exp(-R.y*1.5):vec3(.085,.075,.140)*exp(R.y*1.2))*(.22+.78*s*s)+vec3(.30,.40,.56)*exp(-a*a/(w*w))*(.055/(.02+w))*(.12+.88*s*s*s);
  float tw=smoothstep(e,-e,R.y-.62*pow(h2(vec2(floor(az),3.)),2.5))*smoothstep(.5,.46-r*.8,f);   // towers against it
  return c*(1.-.62*tw)+vec3(1.1,.07,.10)*pow(s,24.)*exp(-a*a/(w*w*.10))*max(0.,1.-r*3.)*(1.-tw);}
float rkT3(vec3 p,float s){p+=s*vec3(3.71,5.37,2.13);return (rkT(p.xy).w+rkT(p.yz+vec2(3.1,1.7)).z+rkT(p.zx+vec2(5.3,2.9)).y)*.6;}
`;

// the face a fragment lies on, as archMat finds it (local box axes): fuv/fw face coordinates in metres, fs face size, e distance to the
// nearest edge, vert/top orientation; op object-space metres (detail moves with moving parts), pxs metres per pixel
const FACE = `
vec3 al=abs(vLocal);vec2 fuv;vec2 fs;float vert;float top=0.;
if(al.x>=al.y&&al.x>=al.z){fuv=vec2(vLocal.z*vScale.z,vLocal.y*vScale.y);fs=vScale.zy;vert=1.;}
else if(al.y>=al.z){fuv=vec2(vLocal.x*vScale.x,vLocal.z*vScale.z);fs=vScale.xz;vert=0.;top=step(0.,vLocal.y);}
else{fuv=vec2(vLocal.x*vScale.x,vLocal.y*vScale.y);fs=vScale.xy;vert=1.;}
vec2 ed=fs*.5-abs(fuv);
#ifdef CYL
// a cylinder (the kit's unit cylinder): the curved side unrolled (x = arc length), edges only at the caps; caps by radius
if(abs(vLocal.y)<.4999){fuv=vec2(atan(vLocal.z,vLocal.x)*.5*vScale.x,vLocal.y*vScale.y);fs=vec2(3.1416*vScale.x,vScale.y);vert=1.;top=0.;ed=vec2(1e3,fs.y*.5-abs(fuv.y));}
else{fuv=vLocal.xz*vScale.xz;fs=vScale.xz;vert=0.;top=step(0.,vLocal.y);ed=vec2(.5*vScale.x-length(fuv));}
#endif
fuv=clamp(fuv,-.5*fs,.5*fs);ed=max(ed,0.);   // a face seen edge on has its place on the block carried far outside it, and exp() of that was infinite: black pixels in a white glow (owner, 2026-12-23)
float e=min(ed.x,ed.y);vec2 fw=fuv;fuv+=vec2(vSeed*37.,vSeed*11.);
vec3 Vv=normalize(vViewPosition);float ndv=clamp(abs(dot(normal,Vv)),0.,1.);
vec3 op=vLocal*vScale+vec3(vSeed*37.,vSeed*11.,vSeed*23.);float pxs=length(fwidth(vLocal*vScale));
float hgt=0.,glow=0.,cond=0.,gate=step(.5,h1(vSeed*4.7+.3));
float mir=0.,mir0=.04;vec3 mirC=vec3(1.),mirJ=vec3(0.);   // how much of the horizon it mirrors, face on (mir0) to edge on, in what colour; mirJ leans the mirror
`;
// the game's own answers, unchanged: pulses conduct where cond says, height becomes relief, the corruption wave lights rims and seams
const TAIL = `
totalEmissiveRadiance+=pulseC(vWorld)*min(cond,1.5)*gate;
normal=rkBump(normal,vViewPosition,hgt);
if(mir>0.){vec3 Nw=normalize(transpose(mat3(viewMatrix))*normal+mirJ),Vw=normalize(vWorld-cameraPosition);
  totalEmissiveRadiance+=rkHorizon(reflect(Vw,Nw),roughnessFactor)*mirC*mir*(mir0+(1.-mir0)*pow(1.-clamp(-dot(Vw,Nw),0.,1.),2.6));}
float rim=1.-smoothstep(0.,.12,e);
totalEmissiveRadiance+=uSigCol*max(glow,rim*.4)*vCorr*.9;
`;
// after three has filled in its PhysicalMaterial: the surface may set a specular colour (film), anisotropy direction, clearcoat
const LIGHT = `
if(sF0.x>=0.){material.specularColor=sF0;material.specularF90=sF90;}
#ifdef USE_ANISOTROPY
material.anisotropy=sAn;material.alphaT=mix(pow2(material.roughness),1.,pow2(sAn));
if(sAn>0.){material.anisotropyT=sT;material.anisotropyB=normalize(cross(normal,sT));}
#endif
#ifdef USE_CLEARCOAT
if(sCC>=0.){material.clearcoat=sCC;material.clearcoatRoughness=clamp(sCCR,.0525,1.);}
#endif
`;

// the game builds these on its own archMat (its own shared clock, pulses and corruption wave); the lab uses gfx/arch.js's copy
let AM = archMat; export const useArch = f => { AM = f; };
function surface(kind, params, physical, key, U, block, {decl = '', vertex = null, defines = {}} = {}){
  const m = AM(kind, params, physical), base = m.onBeforeCompile; Object.assign(m.defines, defines); const tex = {uRkN: {value: noiseTexture()}, uCN: {value: concreteTexture()}};
  m.customProgramCacheKey = () => 'surf_' + key;
  m.onBeforeCompile = sh => { base(sh); Object.assign(sh.uniforms, U, tex);
    let f = sh.fragmentShader; const i = f.indexOf(SPAN0), j = f.indexOf(SPAN1);
    if (i < 0 || j < i || f.indexOf(SPAN0, i + 1) >= 0) throw new Error('materials: archMat surface section not found');
    const uni = Object.entries(U).map(([k, u]) => `uniform ${u.value.isVector3 || u.value.isColor ? 'vec3' : u.value.isVector2 ? 'vec2' : 'float'} ${k};`).join('');
    f = f.slice(0, i) + SPAN0 + '\nvec3 sF0=vec3(-1.),sT=vec3(0.);float sF90=1.,sAn=0.,sCC=-1.,sCCR=0.;\n{' + FACE + block + TAIL + '}\n' + f.slice(j);
    f = inject(f, 'void main() {', uni + decl + LIB + '\n', 'before');
    sh.fragmentShader = inject(f, '#include <lights_physical_fragment>', LIGHT, 'after');
    if (decl.includes('cGl')) sh.fragmentShader = inject(sh.fragmentShader, '#include <opaque_fragment>', '\ngl_FragColor.a=cGl;', 'after');   // how much it may mirror: the game's screen reflections read it
    if (vertex) sh.vertexShader = vertex(sh.vertexShader);
  };
  return m;
}
const u = v => ({value: v});

// ---- A. CONCRETE ----
export function concreteMaterial(){
  const U = {uCMacro: u(1), uCPores: u(1), uCGrain: u(1), uCWear: u(1), uCStreak: u(1), uCBump: u(1)};
  const m = surface('CONCRETE', {color: '#6a6c6e', roughness: .87, metalness: .03, envMapIntensity: 2.2}, false, 'concrete', U, `
// layout, as the game's drawers: staggered cells, seams, handle grooves, rare lit labels, ledges
float px=mix(1.6,3.4,h1(vSeed*7.1)),py=mix(1.,2.6,h1(vSeed*3.7));
float row=floor(fuv.y/py);vec2 cu=vec2((fuv.x+h2(vec2(row,vSeed))*px)/px,fuv.y/py);
vec2 g=fract(cu);float sd=min(min(g.x,1.-g.x)*px,min(g.y,1.-g.y)*py);
float seam=(1.-smoothstep(.006,.026,sd))*step(3.,max(fs.x,fs.y));
float pt=h2(floor(cu)+vSeed);
float drawer=vert*step(max(fs.x,fs.y),7.)*step(1.2,fs.y);
vec2 hc=fw-vec2(0.,fs.y*.5-.42);
float handle=drawer*step(abs(hc.x),min(.45,fs.x*.2))*lineAA(hc.y,.035);
vec2 lc=fw-vec2(-fs.x*.5+.5,fs.y*.5-.42);
float label=drawer*step(.97,h1(vSeed*13.7))*step(abs(lc.x),.18)*step(abs(lc.y),.07);
// 1 the pour: broad cloudy tone, metres across
float mac=rkTF(fuv*vec2(.16,.22),3,1.);
// 2 the face: trowel and formwork mottling, decimetres
float lm=rkLod(pxs,3.);float mes=lm>0.?rkTF(fuv*1.4,2,2.)*lm:0.;
// 3, 4 the skin (owner, 2026-12-22, his picture of a dark causeway): cloudy cement, sand, stones and air holes from the baked texture, at two scales.
//   laid in the world on what stands still, so it runs on from block to block and no block repeats its neighbour; moving parts carry theirs along
float fz=h2(floor(vec2((vCtr.y+12.)/24.,(vCtr.x+vCtr.z)/18.))+3.1),castF=step(fz,.91);   // zone finish (below); steel fronts are not cast
vec2 wuv=vMvT>.5?fuv:vert<.5?vWorld.xz:vec2(al.x>=al.z?vWorld.z:vWorld.x,vWorld.y);
vec4 wn=rkT(wuv*vec2(.10,.13)+vec2(2.7,6.1)),wm=rkT(wuv*.47+vec2(4.9,1.3));   // one lookup holds four noises
vec4 cd=cDetail(wuv,clamp(.5+.8*wn.x,0.,1.))*castF;float gr=cd.z*2.*uCGrain,pore=clamp(cd.w,0.,1.)*uCPores;
// 5 edge wear: arrises chipped irregularly, worse on some blocks; every edge also slightly rounded, so it catches grazing light
float lc26=rkLod(pxs,26.);float chipN=rkT3(op*8.,1.)*.65+(lc26>0.?rkT3(op*26.,2.)*.35*lc26:0.);   // continuous round the arris: a chip takes from both faces
float ww=.04*uCWear*(.4+1.1*h1(vSeed*5.3));
float chip=uCWear>0.?castF-castF*smoothstep(0.,ww,e+(chipN-.15)*ww*1.1):0.;
float aw=max(.006,pxs*2.);float arris=1.-smoothstep(0.,aw,e);
// 6 weathering: run-off below each top edge, longer on some blocks; darker and a little smoother where water ran
float runN=rkTF(vec2(fuv.x*3.,fuv.y*.1),2,6.);
float run=vert*smoothstep(.12,.5,runN)*smoothstep(.2,.6,h1(vSeed*6.1)+.3*rkTN(fuv*.4,7.))*exp(-(fs.y*.5-fw.y)/(.25+1.1*h1(vSeed*2.9)))*uCStreak;
// 7 what reads from across the gap (owner, 2026-12-21: "better materials for each area"): the lifts it was cast in, and damp that has run down the walls for years,
//   dark and glossy, with a pale edge of lime. laid in the world, so a run crosses from block to block; parts that move stay dry
float still=vert*castF*(1.-step(.5,vMvT)),wh=al.x>=al.z?vWorld.z:vWorld.x;
float dq=rkTF(vec2(wh*.62,vWorld.y*.021),3,11.)+rkTF(vec2(wh*.075,vWorld.y*.045),2,12.)*1.1-.10;
float damp=still*smoothstep(.0,.30,dq)*uCStreak,lime=still*smoothstep(-.10,-.01,dq)*smoothstep(.10,.01,dq)*smoothstep(-.1,.3,rkTN(vec2(wh*2.3,vWorld.y*.4),13.))*uCStreak;
float lft=vWorld.y/.9+rkTN(vec2(wh*.3,1.),14.)*.03,lid=h2(vec2(floor(lft),floor(vSeed*9.)));
// 8 the formwork (owner, 2026-12-22, his picture of a wet concrete hall): the big walls were cast against panels 2.4 by 1.2 m. each took the pour a little differently,
//   left its joint and four tie holes; iron in some of the holes has bled rust down the face for years
float big=still*step(7.,max(fs.x,fs.y)),old=smoothstep(-.22,.25,wn.y+.3*wm.z);   // old: where the face has weathered, its joints and holes have closed up
vec2 pq=vec2(wh/2.4,vWorld.y/1.2);vec2 pid=floor(pq),pf=fract(pq);
vec2 pj=min(pf,1.-pf)*vec2(2.4,1.2);float pjl=big*(1.-smoothstep(.004,.014+pxs,min(pj.x,pj.y)))*min(1.,.03/pxs)*(1.-.85*old);
float ph=h2(pid+floor(vSeed*7.)),pt4=0.,rust=0.;
if(big>.5){vec2 tc=(fract(pf*2.)-.5)*vec2(1.2,.6);vec2 tid=floor(pq*2.);float tr=length(tc);pt4=(1.-smoothstep(.026,.034+pxs,tr))*min(1.,.05/pxs)*step(.30,h2(tid+1.3))*(1.-old);
 // the stain runs on past its own cell: this one's, and the one above it
 for(int i=0;i<3;i++){vec2 ti=tid+vec2(0.,float(i));float on=step(.80,h2(ti+3.7)),dy=float(i)*.6-tc.y,l=.25+1.3*h2(ti+9.1),wd=.018+.05*dy/l;
  float xo=tc.x+.02*rkTN(vec2(vWorld.y*2.,ti.x),15.);rust+=on*step(0.,dy)*exp(-xo*xo/(wd*wd))*pow(max(1.-dy/l,0.),1.3);}
 rust*=.55+.45*rkTN(vec2(wh*26.,vWorld.y*1.3),16.);}
seam*=1.-big;pt=mix(pt,.5,big);   // the drawers' joints belong to the drawers
vec3 col=diffuseColor.rgb;
col*=1.+still*(lid-.5)*.20;
col*=1.+big*(ph-.5)*mix(.34,.10,old);
col*=(1.+mac*.5*uCMacro)*(1.+(mes*.26+(wm.x*.62+rkT(vec2(wuv.y,-wuv.x)*1.13).y*.38)*.42)*uCMacro)*(1.+gr*.62)*(.86+.28*pt);
col*=mix(vec3(1.015,1.,.985),vec3(.985,1.,1.015),clamp(.5+mac,0.,1.));
col*=(1.-.4*run)*(1.-.55*pore);
col=mix(col,col*1.18+.01,max(chip*.85,arris*.45));
col*=(1.-.45*seam)*(1.-.55*handle);
// dry and porous, .82 to .92; only damp shines (below)
float rough=clamp(.87+big*(h2(pid+5.)-.5)*.04+mes*.04+chip*.02+pore*.05-gr*.06+mac*.02,.82,.92);float metal=metalnessFactor;
// finishes by zone, as the game assigns them: raw (most), honed dark, pale mineral, brushed steel fronts
if(fz>.6&&fz<.82)col*=.50;
else if(fz>=.82&&fz<.91){float av=dot(col,vec3(.333));col=mix(col,vec3(av),.6)*1.06+vec3(.016,.015,.013);}
else if(fz>=.91){float br=vn(vec2(fw.x*50.,fw.y*.6+vSeed*9.));col=vec3(.46,.48,.51)*(.8+.3*br)*(1.-.5*seam);metal=.82;rough=.28+br*.16+chip*.1;}
col=mix(col*(1.-.52*damp),col*1.2+vec3(.030,.032,.035),lime*.65);
// where water lies and creeps: along the lip of every ledge, up from the foot of a wall, out of the joints. darker, and smoother, .35 to .48
float seep=clamp(.5+.6*wm.w,0.,1.),lay=castF*(1.-step(.5,vMvT))*max(top*(1.-smoothstep(.10,.30+.9*seep,e)),
  vert*step(1.,fs.y)*max(exp(-(fw.y+fs.y*.5)/(.10+.55*seep*seep)),.8*exp(-(fs.y*.5-fw.y)/(.05+.30*seep*seep))));
lay=max(lay*smoothstep(.18,.55,seep),big*exp(-pj.y/.07)*smoothstep(.5,.8,seep)*(1.-old)*.8);
col*=1.-.42*lay;rough=mix(rough,clamp(.415+mes*.07-gr*.10,.35,.48),clamp(max(damp,lay),0.,1.));
col=mix(col,vec3(.20,.082,.034)*(.8+.6*mes),clamp(rust,0.,1.)*.8);rough=mix(rough,.85,rust*.6);
col*=(1.-.5*pjl)*(1.-.78*pt4);
// grime gathers at the foot of every wall and under every ledge
col*=1.-.42*still*exp(-(fw.y+fs.y*.5)/.9)*step(2.,fs.y);
float dust=top*smoothstep(.3,.75,fb(fuv*.7+vSeed*5.))*(1.-lay);col=mix(col,col*1.25+.02,dust*.6);rough=mix(rough,.92,dust*.8);
diffuseColor.rgb=col;roughnessFactor=clamp(rough,.05,1.);metalnessFactor=metal;mir=(.05+.75*max(damp,lay))*(1.-.8*dust);mir0=.07;cGl=castF>.5?.06+.6*lay:1.;
hgt=uCBump*(mes*.0016-chip*.003*(.6+.4*chipN)-arris*aw*.5*clamp(.006/(pxs*2.),0.,1.)-run*.0003)-seam*vert*.016-handle*.02-pjl*.006-pt4*.02;   // the joint's relief on walls only: on a level face, seen low, it broke into dashes
{vec3 ta=al.x>=al.y&&al.x>=al.z?vec3(0.,0.,1.):vec3(1.,0.,0.),tb=vert<.5?vec3(0.,0.,1.):vec3(0.,1.,0.);normal=cBend(normal,mat3(viewMatrix)*ta,mat3(viewMatrix)*tb,cd.xy*1.1*uCBump*(1.-.55*max(damp,lay)));}
glow+=seam+handle;float ledge=step(fs.y,1.6)*step(9.,fs.x);
cond=(1.-smoothstep(.03,.1,e))*step(.84,h1(vSeed*8.9))*1.2+ledge*(.35+.65*(1.-smoothstep(.05,.3,e)));gate=1.;
totalEmissiveRadiance+=vec3(.35,.85,1.1)*label*.5*(.7+.3*sin(uTime*1.3+vSeed*40.));
float sig=step(.97,h1(vSeed*3.3))*pow(fract(vWorld.y*.02-uTime*.05+vSeed*5.),30.)*.25;
totalEmissiveRadiance+=uSigCol*seam*sig*.6;
`, {decl: CONCRETE_GLSL + 'float cGl=1.;'});
  return {m, U};
}

// ---- B. DARK METAL / CERAMIC ----
export function metalMaterial(){
  const U = {uMCol: u(new THREE.Color(.2, .205, .22)), uMMetal: u(.95), uMRough: u(.3), uMAniso: u(.6), uMBrush: u(1), uMImperf: u(1),
    uMEdge: u(1), uMEdgeR: u(.08), uMClear: u(0), uMClearR: u(.05)};
  const make = cyl => surface('METALM', {color: '#4a4e55', roughness: .36, metalness: .92, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: .05, anisotropy: 1},
    true, cyl ? 'metal_cyl' : 'metal', U, `
float bid=h1(vSeed*3.17);
vec3 col=uMCol*(.94+.12*bid);float rough=uMRough+(bid-.5)*.06*uMImperf;
// brushing along the part's length (local y): fine streaks that become a directional sheen at distance
float lb=rkLod(pxs,60.);
#ifdef CYL
float br=lb>0.?rkTN(vec2(fuv.x*.8,fw.y*60.),8.)*lb:0.;   // lathe-turned: rings around the drum
#else
float br=lb>0.?rkTN(vec2(fuv.x*60.,fuv.y*.8),8.)*lb:0.;
#endif
rough+=br*.07*uMBrush;
// handling and oxidation: broad soft patches of a different sheen, a hair darker
float sm=smoothstep(.15,.75,.5+.5*rkTF(fuv*.55,3,9.));
rough+=sm*.12*uMImperf;col*=1.-.07*sm*uMImperf;
// fine scratches: at most one short straight mark per 25 cm cell, any direction; they glint
vec2 sq=fw*4.+vSeed*7.;vec2 cid=floor(sq),cf=fract(sq)-.5;float hs=h2(cid+vSeed*13.),an=h2(cid+5.1)*6.2832;vec2 dd=vec2(cos(an),sin(an));
float ls=rkLod(pxs,30.);float scr=ls>0.?step(.6,hs)*(1.-smoothstep(.15,.4,abs(dot(cf,dd))))*rkLine(dot(cf,vec2(-dd.y,dd.x))*.25,.0006)*ls*uMImperf:0.;
#ifdef CYL
scr=0.;   // the unrolled side wraps at one seam, where the scratch lines' anti-aliasing breaks
#endif
rough=mix(rough,.12,scr*.7);
// polished chamfers: every arris a narrow mirror, slightly brighter
float aw=max(.01,pxs*1.6);float edge=(1.-smoothstep(0.,aw,e))*uMEdge*clamp(.01/aw,.25,1.);   // a chamfer under ~1 px fades to a quarter: a sub-pixel mirror strip aliases into dashes under a raking moon
rough=mix(rough,uMEdgeR,edge);col=mix(col,col*1.25,edge);
// machined joints every 3 m along the part (game)
float panel=lineAA(fract(fw.y/3.)-.5,.004)*vert;rough+=panel*.25;col*=1.-.4*panel;
float dust=top*smoothstep(.35,.8,fb(fuv*.9+vSeed*3.))*.8;col=mix(col,vec3(.3,.31,.32),dust*.5);rough=mix(rough,.85,dust);
diffuseColor.rgb=col;roughnessFactor=clamp(rough,.04,1.);metalnessFactor=uMMetal*(1.-dust*.6);
mir=.55*(1.-dust);mir0=.35;mirC=vec3(.72,.76,.84);
hgt=br*.00006*uMBrush-scr*.0001-panel*.004;   // no chamfer bump: its screen-space derivative breaks into dashes along every lit edge
cond=edge*.9+panel;
// anisotropy along the brushing; clearcoat (ceramic glaze) as the preset asks
#ifdef USE_ANISOTROPY
{
#ifdef CYL
mat3 tf=getTangentFrame(-vViewPosition,normal,fw);   // highlights run around the drum
#else
mat3 tf=getTangentFrame(-vViewPosition,normal,vert>.5?fw.yx:fw);
#endif
vec3 t0=tf[0]-normal*dot(normal,tf[0]);
 sT=dot(t0,t0)>1e-12?normalize(t0):normalize(cross(normal,vec3(1.,0.,0.)));}
#endif
sAn=uMAniso*(1.-edge)*(1.-dust);sCC=uMClear*(1.-dust);sCCR=uMClearR;
`, {defines: cyl ? {CYL: ''} : {}});
  const m = make(false), cyl = make(true);   // drums are cylinders: their own program, same uniforms
  return {m, U, cyl};
}

// ---- C. IRIDESCENT FILM ----
export function filmMaterial(){
  const U = {uIThick: u(new THREE.Vector2(265, 345)), uIIor: u(1.38), uISpread: u(40), uISat: u(.6), uIStr: u(1), uIScale: u(.12), uIDrift: u(.004),
    uIPanel: u(.3), uIRough: u(.16), uIHaze: u(1), uIEmit: u(1), uISweepT: u(38), uISheen: u(2)};
  const m = surface('VOIDM', {color: '#0e0f12', roughness: .3, metalness: 0, envMapIntensity: 1.2, ior: 1.5}, true, 'film', U, `
float n=rkTF(fuv*.3,2,10.);
diffuseColor.rgb*=.85+.3*n;
float course=lineAA(fract(fw.y/1.6)-.5,.008)*vert;
float joint=lineAA(fract(fw.x/12.+.5)-.5,.004)*vert;
float lf=rkLod(pxs,14.);float fine=lf>0.?rkTN(fuv*14.,11.)*lf:0.;
roughnessFactor=clamp(uIRough+n*.05+course*.25+abs(fine)*.05*uIHaze,.04,1.);metalnessFactor=0.;
hgt=-(course+joint)*.006+fine*.00015*uIHaze;
// the film: thickness drifts over metres and, very slowly, in time; every 1.6 m course is its own panel with its own offset
vec2 pid=vec2(floor(fw.x/12.+.5),floor(fw.y/1.6));float ph=h2(pid+vSeed*3.);
float tf=clamp(.5+.6*rkTF(fuv*uIScale+vec2(0.,uTime*uIDrift),3,12.)+(ph-.5)*.35*uIPanel,0.,1.);
vec3 film=rkThinFilm(ndv,mix(uIThick.x,uIThick.y,tf),uIIor,uISpread);film=mix(vec3(dot(film,vec3(.3333))),film,uISat);
// reflectance carries the film's colour and rises toward grazing; three's own Schlick whitening is off (F90 0) so the colour holds
sF0=film*uIStr*mix(.06,1.,rkFresnel(ndv,.0))+vec3(.015);sF90=0.;
// the world has little light to reflect, so the film also glows faintly toward grazing angles: an oily sheen that moves as you walk
totalEmissiveRadiance+=film*pow(1.-ndv,2.5)*uISheen*.045;
mir=1.35*(1.-.7*(course+joint));mir0=.24;mirC=mix(vec3(1.),film/max(dot(film,vec3(.3333)),.05),.55*uISat);mirJ=(vec3(h2(pid+1.7),h2(pid+4.1),h2(pid+7.3))-.5)*.030+vec3(0.,rkTF(fuv*.22,2,21.)*.022,0.);
float outline=step(.965,h1(vSeed*2.3))*(1.-smoothstep(.02,.05,e))*vert;
vec2 gc=fw-vec2(-fs.x*.5+1.4,-fs.y*.5+2.2);
float glyph=step(.62,h1(vSeed*5.7))*step(abs(gc.y),.35)*step(0.,gc.x)*step(gc.x,2.6)*step(.45,h2(floor(gc*vec2(6.,8.))+vSeed))*step(.3,fract(gc.x*6.))*vert;
glow+=outline*.5+glyph*.6;cond=course*.7+joint+outline;
// accents: the engraved courses hold a trace of the film's colour at grazing angles, and now and then a band of light climbs the face
vec3 fc=film/max(max(film.r,max(film.g,film.b)),.05);
float sw=fract(uTime/uISweepT+vSeed*.37);float yb=mix(-fs.y*.5-2.,fs.y*.5+2.,sw/.4);float band=exp(-pow((fw.y-yb)/1.1,2.))*step(sw,.4);
totalEmissiveRadiance+=fc*(course+joint)*(band*.7+.05*pow(1.-ndv,3.))*uIEmit*.5;
if(vMvT>6.5&&vMvT<7.5){float fl=smoothstep(.6,1.,sin(fw.y*.21-uTime*.28+fw.x*.04+sin(fw.x*.11+uTime*.05)*2.))*.5+.5*smoothstep(.85,1.,sin(fw.y*.07+uTime*.11));
  totalEmissiveRadiance+=vec3(.25,.6,.85)*fl*.07;}
totalEmissiveRadiance+=vec3(.28,.75,1.)*(outline*.18+glyph*.12)*(.85+.15*sin(uTime*.4+vSeed*20.));
`);
  return {m, U};
}

// ---- D. SIGNAL GLASS ----
// a box of dark glass seen into: four layers at increasing depth are found along the view ray inside the box (parallax, in the box's
// own metres), each with its own pattern and an absorption tint; nothing behind is refracted, so it costs no extra pass.
// alpha blending lets what stands behind show through where the glass faces the viewer; at grazing angles it turns to reflection.
export function signalMaterial(){
  const U = {uSCol: u(new THREE.Color(.55, .82, 1.1)), uSDepth: u(1.2), uSAbs: u(1.1), uSAlpha: u(.72), uSEmit: u(1), uSEdge: u(1), uSRim: u(1),
    uSSpeed: u(1), uSRough: u(.05)};
  const m = surface('VOIDM', {color: '#06080b', roughness: .06, metalness: 0, envMapIntensity: 1.3, transparent: true}, false, 'signal', U, `
vec3 P=vLocal*vScale,C=vCamL*vScale,dir=normalize(P-C);vec3 nL,a1,a2;float thick;
if(al.x>=al.y&&al.x>=al.z){nL=vec3(sign(vLocal.x),0.,0.);thick=vScale.x;a1=vec3(0.,0.,1.);a2=vec3(0.,1.,0.);}
else if(al.y>=al.z){nL=vec3(0.,sign(vLocal.y),0.);thick=vScale.y;a1=vec3(1.,0.,0.);a2=vec3(0.,0.,1.);}
else{nL=vec3(0.,0.,sign(vLocal.z));thick=vScale.z;a1=vec3(1.,0.,0.);a2=vec3(0.,1.,0.);}
float cin=max(dot(dir,-nL),.12),dmax=thick*.9,t=uTime*uSSpeed;
vec3 em=vec3(0.);vec3 deep=vec3(.25,.42,1.);
// layer 1, just under the skin: a fine structural grid
{float d=min(.06*uSDepth,dmax);vec3 Q=P+dir*d/cin;vec2 q=vec2(dot(Q,a1),dot(Q,a2));
 em+=uSCol*rkGridLines(q,vec2(.6,1.2),.004)*.018*exp(-d*uSAbs);}
// layer 2: strata, dashed horizontal lines; a slow front of light rises through them
{float d=min(.3*uSDepth,dmax);vec3 Q=P+dir*d/cin;vec2 q=vec2(dot(Q,a1),dot(Q,a2));
 float ln=rkLine((fract(q.y/.18+.5)-.5)*.18,.006)*step(.55,h2(floor(vec2(q.x/2.3,q.y/.18))+vSeed));
 float fr=mod(t*.9+vSeed*40.,fs.y+24.)-fs.y*.5-12.;float lit=.04+exp(-pow((q.y-fr)/2.2,2.));
 em+=mix(uSCol,deep,.25)*ln*lit*.45*exp(-d*uSAbs);}
// layer 3: data cells, a few lit at a time, changing every few seconds
{float d=min(.65*uSDepth,dmax);vec3 Q=P+dir*d/cin;vec2 q=vec2(dot(Q,a1),dot(Q,a2));vec2 ci=floor(q/vec2(.45,.18)),cq=(fract(q/vec2(.45,.18))-.5)*vec2(.45,.18);
 float on=step(.975,h2(ci+floor(t*.2+h2(ci)*7.)*1.37+vSeed));float sq=1.-smoothstep(-.006,.006,rkSdBox2(cq,vec2(.19,.012)));
 em+=mix(uSCol,deep,.5)*on*sq*.5*exp(-d*uSAbs);}
// layer 4, deep: the light inside, brighter low down, drifting
{float d=min(1.1*uSDepth,dmax);vec3 Q=P+dir*d/cin;vec2 q=vec2(dot(Q,a1),dot(Q,a2));
 float body=exp(-(dot(P,a2)+fs.y*.5)/7.)*(.6+.4*rkTN(q*.18+vec2(t*.03,-t*.021),13.));
 em+=mix(uSCol,deep,.85)*body*.06*exp(-d*uSAbs*.5);}
// the skin: dark glass, a faint haze in its polish; edges carry light like light pipes; a rim at grazing angles
float n=rkTF(fuv*.5,2,14.);roughnessFactor=clamp(uSRough+max(n,0.)*.05,.03,1.);metalnessFactor=0.;
float aw=max(.015,pxs*1.5);float edge=1.-smoothstep(0.,aw,e);
em+=uSCol*(edge*.9*uSEdge+pow(1.-ndv,4.)*.35*uSRim);
float alpha=mix(uSAlpha,1.,rkFresnel(ndv,.04)*.85+edge*.5);diffuseColor.a=clamp(alpha,0.,1.);
totalEmissiveRadiance+=em*uSEmit/max(diffuseColor.a,.05);   // blending scales emission by alpha: undo it, light from inside is not dimmed by the glass being clear
hgt=n*.0002;cond=edge;gate=1.;
`, {decl: 'varying vec3 vCamL;', vertex: v => inject(inject(v, 'void main() {', 'varying vec3 vCamL;\n', 'before'),
    'vec4 mvPosition=viewMatrix*wp;', '\n#ifdef USE_INSTANCING\nvCamL=(inverse(modelMatrix*instanceMatrix)*vec4(cameraPosition,1.)).xyz;\n#else\nvCamL=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;\n#endif\n', 'after')});
  return {m, U};
}

// presets: values for the uniforms above. the first of each is the material's default
export const PRESETS = {
  concrete: {'cast, fair-faced': {uCMacro: 1, uCPores: 1, uCGrain: 1, uCWear: 1, uCStreak: 1, uCBump: 1},
    'weathered': {uCMacro: 1.4, uCPores: 1.3, uCGrain: 1.2, uCWear: 1.8, uCStreak: 2.2, uCBump: 1.3},
    'clean, precise': {uCMacro: .6, uCPores: .4, uCGrain: .7, uCWear: .35, uCStreak: .3, uCBump: .8}},
  metal: {'dark titanium, satin': {uMCol: [.2, .205, .22], uMMetal: .95, uMRough: .3, uMAniso: .6, uMBrush: 1, uMImperf: 1, uMEdge: 1, uMEdgeR: .08, uMClear: 0, uMClearR: .05},
    'blackened steel': {uMCol: [.12, .122, .127], uMMetal: .9, uMRough: .42, uMAniso: .25, uMBrush: .7, uMImperf: 1.4, uMEdge: .8, uMEdgeR: .12, uMClear: 0, uMClearR: .05},
    'black ceramic, glazed': {uMCol: [.03, .032, .036], uMMetal: 0, uMRough: .55, uMAniso: 0, uMBrush: 0, uMImperf: .6, uMEdge: .5, uMEdgeR: .2, uMClear: 1, uMClearR: .04},
    'polished graphite': {uMCol: [.3, .31, .33], uMMetal: 1, uMRough: .16, uMAniso: .85, uMBrush: 1.2, uMImperf: .7, uMEdge: 1, uMEdgeR: .05, uMClear: 0, uMClearR: .05}},
  // thicknesses chosen so the colours seen at oblique angles stay cold: 265-345 nm runs indigo, blue, cyan; head-on (where reflectance is low) it is a faint green-gold
  film: {'cold film': {uIThick: [265, 345], uIIor: 1.38, uISpread: 40, uISat: .6, uIStr: 1, uIScale: .12, uIPanel: .3, uIRough: .16, uIEmit: 1, uISheen: 2},
    'nacre': {uIThick: [620, 900], uIIor: 1.45, uISpread: 55, uISat: .5, uIStr: .8, uIScale: .2, uIPanel: .2, uIRough: .2, uIEmit: .8, uISheen: 2.2},
    'deep violet': {uIThick: [230, 290], uIIor: 1.38, uISpread: 35, uISat: .55, uIStr: 1, uIScale: .08, uIPanel: .5, uIRough: .12, uIEmit: .6, uISheen: 1.6}},
  signal: {'ice': {uSCol: [.55, .82, 1.1], uSDepth: 1.2, uSAbs: 1.1, uSAlpha: .72, uSEmit: 1, uSEdge: 1, uSRim: 1, uSSpeed: 1, uSRough: .05},
    'clear': {uSCol: [.55, .82, 1.1], uSDepth: 1.2, uSAbs: .9, uSAlpha: .4, uSEmit: 1, uSEdge: 1, uSRim: 1, uSSpeed: 1, uSRough: .05},
    'deep, quiet': {uSCol: [.4, .55, 1.], uSDepth: 1.6, uSAbs: 1.6, uSAlpha: .85, uSEmit: .6, uSEdge: .5, uSRim: .6, uSSpeed: .5, uSRough: .08},
    'opaque monolith': {uSCol: [.6, .8, 1.], uSDepth: 1, uSAbs: .8, uSAlpha: 1, uSEmit: .9, uSEdge: .8, uSRim: .8, uSSpeed: 1, uSRough: .04}},
};
export function applyPreset(U, values){ for (const [k, v] of Object.entries(values)) { const t = U[k].value; Array.isArray(v) ? (t.isColor ? t.setRGB(...v) : t.set(...v)) : (U[k].value = v); } }
