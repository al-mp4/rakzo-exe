import * as THREE from '../vendor/three.module.min.js';
import {HAZE} from './haze.js';

// GPU PARTICLES, stateless: every particle's position is a closed-form function of its four seeds and the clock, evaluated in
// the vertex shader. no buffers are written after creation, no per-particle CPU work, nothing integrates over frames, so any
// time t renders exactly (the lab's fixed and paused clocks work, a frame can be reproduced).
// what that rules out: true integration through a flow field (a particle cannot remember where the flow took it). motion is
// built instead from displacement fields that are themselves smooth in space and time (a curl field: divergence-free, so
// neighbours move together and nothing jitters), paths with a moving parameter, and wrap-around volumes.
//
// particleSystem(max, body, {uniforms, shared}) -> THREE.Points. `body` is GLSL that sets `vec3 P` (world position),
// `vec3 COL` (linear radiance before fog), `float SIZE` (metres) and optionally `vec3 VEL` (metres over the streak length,
// for elongated motes), from `vec4 sd` (seeds in 0..1) and `uT`; `fns` is GLSL functions the body needs. drawRange sets how many of `max` are drawn: the seeds are
// random, so any prefix is a uniform sample of the population.

// shared GLSL: light at a point as the scene would deliver it (shaft cone and its shadow map, moon through its shadow map
// with a forward-scattering phase, three local sources), haze transmittance, a curl field
export const PGLSL = `#include <packing>
#define HZK 1.
${HAZE}
uniform float uT,uPx,uCos,uKA,uMA,uFog,uLit,uGain,uKeyI,uSpd,uT0,uSpeed,uReach,uVO;uniform vec2 uRes;uniform vec3 uLP,uMD,uMC,uKC;
uniform vec4 uEv;uniform float uEvA,uDCy;   // Assignment 07 hooks: an event front (centre, radius) that pushes motes, and an override for D's cycle; off by default
uniform sampler2D uSM,uMSM;uniform mat4 uSMat,uMMat;uniform vec3 uLp[3],uLc[3];uniform float uLr[3];
float psh(sampler2D M,mat4 X,vec3 p,float b){vec4 s=X*vec4(p,1.);s.xyz/=s.w;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;return step(s.z-b,unpackRGBAToDepth(texture2D(M,s.xy)));}
vec3 lightAt(vec3 p,vec3 rd){
  float cone=smoothstep(uCos,uCos+.004,dot(normalize(p-uLP),vec3(0.,-1.,0.)));
  float k=(uKA>0.&&cone>0.)?cone*psh(uSM,uSMat,p,.0008):0.;
  float ph=.12+2.4*pow(max(dot(rd,-uMD),0.),8.);
  float m=uMA>0.?psh(uMSM,uMMat,p,.001)*ph:ph*.5;
  vec3 c=uKC*k*uKeyI*2.5+uMC*m*.03;   // the shaft is the stage: motes in it read ~40x the moonlit ones, so the air glitters in the beam and not everywhere
  for(int i=0;i<3;i++){vec3 d=p-uLp[i];c+=uLc[i]/(1.+dot(d,d)*uLr[i]);}
  return mix(vec3(.35),c,uLit);}
float hazeT(vec3 p){vec3 d=p-cameraPosition;float L=length(d);return 1.-hazeAmt(d/L,L,cameraPosition.y,uFog);}   // the game's haze, as transmittance (additive motes fade out, they do not turn fog-coloured)
vec3 curlA(vec3 p,float t){return vec3(-1.7*cos(p.z*1.7+t*.23),-1.1*cos(p.x*1.1+t*.37),-1.3*cos(p.y*1.3+t*.31));}
const mat3 PR=mat3(.6,.8,0.,-.64,.48,.6,.48,-.36,.8);
vec3 swirl(vec3 p,float t){return curlA(p,t)+.5*(PR*curlA(PR*p*2.03+3.1,t*1.6));}
float h1(float x){return fract(sin(x*127.1)*43758.5453);}`;

// the same curl field on the CPU, for the CPU-simulated baseline (column-major, as GLSL's mat3)
const R = [.6, .8, 0, -.64, .48, .6, .48, -.36, .8];
export function swirlCPU(x, y, z, t, o){   // allocation-free
  const ax = -1.7 * Math.cos(z * 1.7 + t * .23), ay = -1.1 * Math.cos(x * 1.1 + t * .37), az = -1.3 * Math.cos(y * 1.3 + t * .31);
  const qx = (R[0] * x + R[3] * y + R[6] * z) * 2.03 + 3.1, qy = (R[1] * x + R[4] * y + R[7] * z) * 2.03 + 3.1, qz = (R[2] * x + R[5] * y + R[8] * z) * 2.03 + 3.1, t2 = t * 1.6;
  const bx = -1.7 * Math.cos(qz * 1.7 + t2 * .23), by = -1.1 * Math.cos(qx * 1.1 + t2 * .37), bz = -1.3 * Math.cos(qy * 1.3 + t2 * .31);
  o[0] = ax + .5 * (R[0] * bx + R[3] * by + R[6] * bz); o[1] = ay + .5 * (R[1] * bx + R[4] * by + R[7] * bz); o[2] = az + .5 * (R[2] * bx + R[5] * by + R[8] * bz); return o;
}

// a dot, or a streak along the screen-space motion. each mote is a gaussian whose energy is fixed (its footprint's area, dimmed
// below a pixel, and growing only linearly past 3 px so motes near the lens soften instead of turning into bright blobs), with a width of at least .6 px: a 1-2 px mote drawn with a narrower gaussian samples almost nothing at the
// one pixel centre it lands on, and most motes vanish (found in the first stills)
const EMIT = `vec4 mv=modelViewMatrix*vec4(P,1.);
  if(mv.z>-.1){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vC=vec3(0.);return;}
  float px=SIZE*uPx/-mv.z;vec4 c0=projectionMatrix*mv,c1=projectionMatrix*(modelViewMatrix*vec4(P+VEL,1.));
  vec2 sv=(c1.xy/c1.w-c0.xy/c0.w)*uRes*.5;float L=length(sv),d=max(px,1.),Ls=max(L,d);
  float sA=max(.19*Ls,.6),sB=max(.19*d,.6),S=clamp(6.*sA,3.,64.);sA=min(sA,S/6.);
  vDir=L>.01?sv/L:vec2(1.,0.);vA=S/sA;vB=S/sB;
  vC=COL*min(px,1.)*d*min(d,3.)*.0366/(sA*sB)*hazeT(P)*uGain*smoothstep(.6,2.5,-mv.z);gl_PointSize=uVO>.5?0.:S;gl_Position=c0;`;   // uVO: vertex work only (motion + lighting), for measuring it apart from rasterising
const FRAG = `varying vec3 vC;varying vec2 vDir;varying float vA,vB;
void main(){vec2 q=gl_PointCoord-.5;q.y=-q.y;float a=dot(q,vDir)*vA,b=dot(q,vec2(-vDir.y,vDir.x))*vB;float f=exp(-.5*(a*a+b*b));if(f<.01)discard;gl_FragColor=vec4(vC*f,1.);}`;

export function particleSystem(max, body, {uniforms = {}, shared, seed = 1, cpu = false, fns = ''} = {}){
  const sd = new Float32Array(max * 4); let s = seed >>> 0 || 1;
  const r = () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, ((s >>> 0) % 1000003) / 1000003);
  for (let i = 0; i < sd.length; i++) sd[i] = r();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
  if (cpu) g.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {...shared, ...uniforms},
    vertexShader: `${PGLSL}\n${fns}\nattribute vec4 sd;varying vec3 vC;varying vec2 vDir;varying float vA,vB;\nvoid main(){vec3 P,COL,VEL=vec3(0.);float SIZE;\n${body}\n${EMIT}}`, fragmentShader: FRAG});
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; g.setDrawRange(0, max); pts.userData.max = max;
  return pts;
}
