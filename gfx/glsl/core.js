import {chunk} from './lib.js';

// constants, hashing, remapping and easing. the hashes are integer hashes (no sin()), so they are stable across GPUs and precisions,
// and gfx/motion.js reproduces them exactly in JavaScript.

chunk('core.const', [], `
const float RK_PI=3.14159265359;
const float RK_TAU=6.28318530718;`);

// lowbias32 (Chris Wellons): a good-quality 32-bit integer hash. rkHash1 maps it to [0,1)
chunk('core.hash', [], `
uint rkHashU(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
uint rkHashU(uint a,uint b){return rkHashU(a^rkHashU(b)+0x9e3779b9u);}
float rkHash1(uint x){return float(rkHashU(x))*(1./4294967296.);}
float rkHash1(uint a,uint b){return float(rkHashU(a,b))*(1./4294967296.);}
// an integer id for anything that already carries a random float (the kit's aSeed): its exact bits
uint rkId(float seed){return floatBitsToUint(seed);}
// lattice hashes for noise: integer cell coordinates (negatives wrap, as in JS (n|0)>>>0)
float rkHashI(int x,uint s){return rkHash1(uint(x),s);}
float rkHash3(ivec3 c,uint s){return rkHash1(rkHashU(uint(c.x),rkHashU(uint(c.y),uint(c.z))),s);}
vec3 rkHash33(ivec3 c,uint s){uint h=rkHashU(uint(c.x),rkHashU(uint(c.y),uint(c.z)))^s;
  return vec3(rkHash1(h,1u),rkHash1(h,2u),rkHash1(h,3u));}`);

chunk('core.remap', [], `
float rkRemap(float x,float a,float b,float c,float d){return c+(x-a)*(d-c)/(b-a);}
float rkLinstep(float a,float b,float x){return clamp((x-a)/(b-a),0.,1.);}
float rkSmoother(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
float rkEaseInOut(float x){x=clamp(x,0.,1.);return x<.5?4.*x*x*x:1.-pow(-2.*x+2.,3.)*.5;}
float rkEaseOut(float x){x=clamp(x,0.,1.);return 1.-pow(1.-x,3.);}
// dwell: k=0 leaves a wave as it is; k>0 makes it linger at its extremes and pass quickly through the middle (mechanical, not floaty)
float rkDwell(float s,float k){return sign(s)*pow(abs(s),1./(1.+k));}`);
