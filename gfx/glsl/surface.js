import {chunk} from './lib.js';

// surface detail for procedural materials (gfx/materials.js): bump from a height, detail faded by pixel footprint, thin-film colour.

// perturb a view-space normal by a height field in metres, from screen-space derivatives (the game's archMat does the same inline).
// needs no tangents or uv, so it works on any instanced box or cylinder; call it outside non-uniform branches
chunk('surface.bump', [], `
vec3 rkBump(vec3 n,vec3 vpos,float h){vec3 dpx=dFdx(-vpos),dpy=dFdy(-vpos);float dhx=dFdx(h),dhy=dFdy(h);
  vec3 r1=cross(dpy,n),r2=cross(n,dpx);float det=dot(dpx,r1);return normalize(abs(det)*n-sign(det)*(dhx*r1+dhy*r2));}`);

// how much of a detail of frequency f (cycles per metre) to keep when one pixel covers px metres: 1 well below Nyquist, 0 before it aliases.
// callers skip the noise entirely where this is 0, so distant surfaces don't pay for detail they can't show
chunk('surface.lod', [], `
float rkLod(float px,float f){return 1.-smoothstep(.12,.45,px*f);}`);

// two-beam thin-film interference: the reflected colour of a film d nanometres thick, index n, seen at cosI (cosine of the view angle).
// each channel averages three wavelengths spread apart, which keeps higher orders pastel instead of a saturated rainbow
chunk('surface.film', [], `
vec3 rkThinFilm(float cosI,float d,float n,float spread){float s2=(1.-cosI*cosI)/(n*n);float opd=2.*n*d*sqrt(max(1.-s2,0.));
  vec3 c=vec3(0.);for(int k=-1;k<=1;k++){vec3 lam=vec3(640.,540.,460.)+float(k)*spread;c+=.5-.5*cos(6.2832*opd/lam);}
  return c/3.;}`);
