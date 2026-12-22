import {chunk} from './lib.js';

// distances, rotations, anti-aliased steps and the few procedural patterns architecture keeps needing (panels, grids, cells, bands).

chunk('geo.rotate', [], `
vec3 rkRotAxis(vec3 v,vec3 a,float th){float c=cos(th),s=sin(th);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}
vec2 rkRot2(vec2 v,float th){float c=cos(th),s=sin(th);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}`);

chunk('geo.sdf', [], `
float rkSdBox(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float rkSdBox2(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float rkSdSegment(vec3 p,vec3 a,vec3 b){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}`);

chunk('shade.fresnel', [], `
float rkFresnel(float cosT,float f0){return f0+(1.-f0)*pow(1.-clamp(cosT,0.,1.),5.);}
float rkRim(float ndv,float power){return pow(1.-clamp(ndv,0.,1.),power);}`);

// anti-aliased step and lines: width in the same units as x; fwidth keeps them one pixel soft at any distance
chunk('pattern.aa', [], `
float rkAaStep(float edge,float x){float w=max(fwidth(x),1e-5);return clamp((x-edge)/w+.5,0.,1.);}
float rkLine(float x,float width){float w=max(fwidth(x),1e-5);return 1.-clamp((abs(x)-width*.5)/w+.5,0.,1.);}`);

// a grid of cells: integer cell id, position inside the cell (0..1), and an anti-aliased line on the cell borders
chunk('pattern.grid', ['pattern.aa'], `
vec2 rkCellId(vec2 p,vec2 size){return floor(p/size);}
vec2 rkCellUv(vec2 p,vec2 size){return fract(p/size);}
float rkGridLines(vec2 p,vec2 size,float width){vec2 q=(fract(p/size+.5)-.5)*size;return max(rkLine(q.x,width),rkLine(q.y,width));}`);

// cellular (Worley) noise in 2-D: x = distance to the nearest feature point, y = to the second nearest, z = the nearest cell's random id
chunk('pattern.cells', ['core.hash'], `
vec3 rkCells2(vec2 p,uint s){ivec2 i=ivec2(floor(p));vec2 f=fract(p);float d1=8.,d2=8.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 c=i+ivec2(x,y);uint h=rkHashU(uint(c.x),rkHashU(uint(c.y),s));
    vec2 o=vec2(rkHash1(h,1u),rkHash1(h,2u));float d=length(vec2(x,y)+o-f);
    if(d<d1){d2=d1;d1=d;id=rkHash1(h,3u);}else if(d<d2)d2=d;}
  return vec3(d1,d2,id);}`);
