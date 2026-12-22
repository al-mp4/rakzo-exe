import {chunk} from './lib.js';

// noise for materials and motion. all lattice noise is seeded (uint s) so two uses never correlate by accident.

// 1-D smooth value noise in [-1,1]: the basis of irregular drift and modulated periods in gfx/motion.js (which has the same function)
chunk('noise.value1', ['core.hash', 'core.remap'], `
float rkNoise1(float x,uint s){float i=floor(x),f=x-i;int k=int(i);
  return mix(rkHashI(k,s),rkHashI(k+1,s),rkSmoother(f))*2.-1.;}`);

// 3-D gradient noise in about [-1,1], quintic fade
chunk('noise.grad3', ['core.hash'], `
vec3 rkGrad3(ivec3 c,uint s){return normalize(rkHash33(c,s)*2.-1.+1e-4);}
float rkNoise3(vec3 p,uint s){ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  float n000=dot(rkGrad3(i,s),f),n100=dot(rkGrad3(i+ivec3(1,0,0),s),f-vec3(1,0,0)),n010=dot(rkGrad3(i+ivec3(0,1,0),s),f-vec3(0,1,0)),n110=dot(rkGrad3(i+ivec3(1,1,0),s),f-vec3(1,1,0));
  float n001=dot(rkGrad3(i+ivec3(0,0,1),s),f-vec3(0,0,1)),n101=dot(rkGrad3(i+ivec3(1,0,1),s),f-vec3(1,0,1)),n011=dot(rkGrad3(i+ivec3(0,1,1),s),f-vec3(0,1,1)),n111=dot(rkGrad3(i+ivec3(1,1,1),s),f-vec3(1,1,1));
  return 1.6*mix(mix(mix(n000,n100,u.x),mix(n010,n110,u.x),u.y),mix(mix(n001,n101,u.x),mix(n011,n111,u.x),u.y),u.z);}`);

// multi-octave gradient noise: oct octaves (at most 8), each rotated and offset so the lattice never lines up between octaves
chunk('noise.fbm3', ['noise.grad3'], `
float rkFbm3(vec3 p,int oct,float gain,uint s){float a=.5,sum=0.,norm=0.;
  for(int i=0;i<8;i++){if(i>=oct)break;sum+=a*rkNoise3(p,s+uint(i)*0x68e31da4u);norm+=a;
    p=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64)*p*2.03+vec3(1.7,9.2,3.1);a*=gain;}
  return sum/norm;}`);

// domain warp: displace the lookup by a noise field before sampling (one level, as in Quilez' warping); strength in input units
chunk('noise.warp3', ['noise.fbm3'], `
vec3 rkWarp3(vec3 p,float strength,int oct,uint s){
  vec3 q=vec3(rkFbm3(p,oct,.5,s),rkFbm3(p+vec3(5.2,1.3,2.8),oct,.5,s+11u),rkFbm3(p+vec3(1.7,9.2,4.1),oct,.5,s+23u));
  return p+q*strength;}`);
