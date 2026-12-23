// THE CLUB (owner brief 2026-12-23): the room the Music Archives are in, an underground jazz club after two photographs the owner described. two storeys of dark panelling, a
// horseshoe balcony on iron columns, a coffered ceiling, a raised stage between velvet curtains, booths, burl tables with a brass lamp on each, a staircase up the side and,
// under its landing, the Vault's door. all of it is made here, once, and merged: one mesh for each kind of surface.
// lit by its own function (CLUB_GLSL): the chandelier, every small lamp, the footlights and what a polished surface gives back of them. those are no lights of three's, because
// each of those costs every shader in the room and in the Vault. room.js says how bright each is, and where the tables and the microphone stand (CLUB, at its top)
import {NOISE} from './gate.js';

// where things stand: dx from the dock's centre line, z of the world. C: the stage's and the hall's middle
export const PLAN = {C: -6.5, XL: -20, XR: 7, ZV: -1055.2, ZI: -1056.4, ZS: -1083, ZB: -1108, H: 10.4, UNDER: 4.78, DECK: 5.2, STAGE: .6, HALF: 5.9, SIDE: -.1, LOBBY: -1098, DOORSTEP: -1105.1, JOG: -2.6,
  WAY: [-10.5, 4.5, 4.4], BACK: -1090.3, DX: -6.4, GW: .46, BX: [-9.9, -2.9], BTOP: 7.6, SILL: -1108.45, QUAY: -1109.2, GHOST: [-8.15, -1102.2], SEVEN: [-6.9, -1080.4, 7], CHAND: [-6.5, 7.1, -1070], PIANO: [-10.6, -1086.95, 1.25], STAND: [-8.9, -1084.85], DRUMS: [-3.45, -1088.2, 1.22], WEDGE: [-4.55, -1082.75, -1.95, .68], POOL: [-9.0, -1086.1]};
// WAY: the audience's way in, its curtains drawn. BACK: the curtain behind the band; DX: the line of the dock, the passage behind the stage and the gap in that curtain; GW: half that gap. BX, BTOP: the passage's walls
// and its opening's top, SILL: its last step, QUAY: the dock's wall. GHOST: the lamp left burning backstage. SEVEN: where the 7 is thrown on the floor: its middle, its foot, how long (seven.js). the piano, the drums, the small amplifier by the microphone: dx, z, (turn), size
const {C, XL, XR, ZV, ZI, ZS, ZB, H, UNDER, DECK, STAGE, HALF, SIDE, LOBBY, DOORSTEP, JOG, WAY, CHAND, POOL, BACK, DX, GW, BX, BTOP, SILL, QUAY, GHOST, SEVEN} = PLAN;
export const apron = dx => ZS + 1.65 * Math.max(0, 1 - ((dx - C) / 6.4) ** 2);   // the stage's curved front edge
const GAPS = {l: [-1060.2, -1064.85, -1069.55, -1074.25, -1079], r: [-1061.6, -1066.35, -1071.05, -1075.8, -1080.4]};   // between the booths: where you get to the wall
export const PLATES = GAPS.l.flatMap((z, i) => [[-1, z], [1, GAPS.r[i]]]);
const BOOTHS = [...[-1062.5, -1067.2, -1071.9, -1076.6].map(z => [XL + 1.55, z, 1]), ...[-1064, -1068.7, -1073.4, -1078.1].map(z => [XR - 1.55, z, -1])];   // dx, z, which way it opens
export const POSTERS = BOOTHS.flatMap(([, z, s], i) => [-1, 1].map(e => [s, z + e * 1.0, .24 + .03 * ((i * 5 + e) % 3), .34 + .04 * ((i * 5 + e) % 3), (i % 3 - 1) * e * .012])).filter((_, i) => i % 5 !== 3);   // the frames either side of a booth's lamp: which wall, z, half as wide, half as high, how far askew
const BEAMS = [-1059.65, -1066.5, -1073.5, -1080.35], RIBS = [C - 9.6, C - 4.7, C + 4.7, C + 9.6];   // the ceiling's: across, and along. the chandelier hangs in the middle of a bay, the microphone's lamp from the last beam
// where people walk: worn into the floor, and kept clear. in from the curtains and down between the tables to the stage; along its foot to the stairs and the Vault; past the booths; on the stage
const LANES = [[[0, -1055], [-1.2, -1060], [-4.9, -1065.8], [-6.6, -1071], [-7.3, -1076.5], [-6.9, -1081]], [[-12.4, -1081.9], [-6.9, -1080.6], [-2.6, -1080.6], [1.5, -1083.2], [1.2, -1092], [.3, -1100], [0, -1107]], [[-6, -1058.6], [-14.9, -1060.4], [-15.3, -1068], [-15.3, -1080.4]], [[-1.2, -1059.4], [2.3, -1063], [2.35, -1076], [1.5, -1083]], [[-6.6, -1081.6], [-6.9, -1083.6], [-8.7, -1083.9]], [[DX, -1108], [DX, -1100], [DX, -1091], [-6.1, -1087], [-6.5, -1083.8]]];
const TOP = .745, BULB = TOP + .30;
const SCONCES = [...BOOTHS.map(([dx, z, s]) => [s > 0 ? XL : XR, 2.3, z, s]), ...[-1063, -1070, -1077].flatMap(z => [[XL, 7.3, z, 1], [XR, 7.3, z, -1]])];
const f = v => { const s = String(+v.toFixed(4)); return /\./.test(s) ? s : s + '.'; };

// the 7 the projector throws (seven.js): how far a point is from its edge, inside below 0. one high, its foot at y 0; heavy across, because it is read from the stage, along the floor
export const SEVEN_GLSL = `const vec2 SV[7]=vec2[7](vec2(-.27,1.),vec2(.27,1.),vec2(.27,.80),vec2(-.035,0.),vec2(-.185,0.),vec2(.095,.765),vec2(-.27,.765));
float seven(vec2 p){float d=dot(p-SV[0],p-SV[0]),s=1.;for(int i=0,j=6;i<7;j=i,i++){vec2 e=SV[j]-SV[i],w=p-SV[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(b,b));bvec3 c=bvec3(p.y>=SV[i].y,p.y<SV[j].y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;}return s*sqrt(d);}`;
const CLUB_GLSL = (NL, UP, MIC) => `
#define NL ${NL}
uniform vec4 uLa[NL];uniform float uB;uniform vec2 uSv;uniform vec4 uK;uniform vec4 uJ;   // uK: chandelier, table lamps, curtain, wall lamps. uJ: what comes back off the microphone's pool of light, the piano's, the way out, and the lamps at the curtain's foot. uB: what burns behind the stage. uSv: the projector, how bright, and how far out of focus, in metres
float clubAO=1.,clubSh=1.;   // the floor sets them from its map: what stands on it, and what stands between it and the chandelier
const vec3 AM=vec3(1.,.585,.255);const vec3 CHA=vec3(${CHAND.map(f)});const float HX=__HX__;
float bx2(vec2 p,vec2 c,vec2 e){vec2 q=abs(p-c)-e;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float well(vec2 p){return min(bx2(p,vec2(${f(C)},-1079.6),vec2(2.6,13.))-7.,bx2(p,vec2(3.45,-1090.5),vec2(3.55,7.5)));}   // the opening between the balconies, and the stairs': below 0 inside
// what the room gives back along r: its panelling with the wall lamps' pools, the curtain, the chandelier
vec3 glint(vec3 p,vec3 r,float ro){
  vec3 q=r+vec3(1e-4),t=max((vec3(${f(XL)},0.,-1092.6)-p)/q,(vec3(${f(XR)},${f(H)},${f(ZI)})-p)/q);float k=min(t.x,min(t.y,t.z));vec3 h=p+r*k;
  vec3 c=AM*(.0042*uK.x+.004*uK.w);
  if(k==t.x)c+=AM*(uK.w*.10*exp(-(h.y-2.3)*(h.y-2.3)*.8)*(.5+.5*cos((h.z+1062.5)*1.3368))+.016*uK.x*step(5.,h.y));
  if(r.z<0.){float u=(-1087.-p.z)/q.z;vec2 g=vec2(p.x+r.x*u,p.y+r.y*u);if(u>0.){float e=smoothstep(6.3+ro*4.,5.7-ro*5.,abs(g.x-(${f(C)})))*smoothstep(7.6+ro*3.,6.8-ro*4.,g.y)*smoothstep(-.2-ro*2.,.6+ro*2.,g.y);
    c+=e*vec3(.115,.0085,.0095)*uK.z*(1.15-.09*g.y)*(1.+.55*sin(g.x*15.)*smoothstep(.55,.1,ro))+e*AM*.05*uJ.x*exp(-dot(g-vec2(${f(C)},1.2),g-vec2(${f(C)},1.2))*.5);}}
  if(r.y<0.&&p.z<-1080.){vec2 g=p.xz+r.xz*((.6-p.y)/q.y),a=g-vec2(${POOL.map(f)}),m=g-vec2(${f(MIC[0])},${f(MIC[1])});c+=(1.-ro)*vec3(.46,.185,.07)*(uJ.y*exp(-dot(a,a)*.2)+uJ.x*exp(-dot(m,m)*.9));}   // the lit boards of the stage, in the piano's side
  vec3 M=CHA-p;float b=dot(M,r),d=dot(M,M),w=.75+ro*.9*sqrt(d);if(b>0.)c+=AM*uK.x*2.1*(.56/(w*w))*exp(-(d-b*b)/(w*w));
  return c;}
// the 7 the projector throws (seven.js): how far a point is from its edge, inside below 0. one high, its foot at y 0; drawn long and heavy across, because it is read from the stage, along the floor
${SEVEN_GLSL}
// light on smoke, from a lamp at L, seen along the ray o + d * T
float smoke(vec3 o,vec3 d,float T,vec3 L){vec3 q=o-L;float b=dot(d,q),s=1./sqrt(max(dot(q,q)-b*b,.12));return s*(atan((T+b)*s)-atan(b*s));}
// alb, ro, me: the surface. sheen: velvet's bright edge. fine: 1 where the reflections are drawn sharp
vec3 club(vec3 W,vec3 N,vec3 V,vec3 alb,float ro,float me,vec3 sheen){
  vec3 p=vec3(W.x-HX,W.yz),R=reflect(-V,N),E=vec3(0.);float nv=max(dot(N,V),0.),in_=smoothstep(${f(ZV + .1)},${f(ZI - .2)},p.z);
  // bk: 1 behind the curtain at the back of the stage. the curtain itself is lit from the side you see it from
  float side=step(p.x,p.z<${f(LOBBY)}?${f(JOG)}:${f(SIDE)}),bk=side*mix(step(p.z,${f(BACK)}),smoothstep(${f(BACK + .35)},${f(BACK - .35)},cameraPosition.z),step(abs(p.z-(${f(BACK)})),.35));
  // the chandelier; the balcony keeps it off what is under it
  vec3 L=CHA-p;float d2=dot(L,L);vec3 l=L/sqrt(d2);vec2 q=p.xz+L.xz*clamp((5.-p.y)/max(L.y,.1),0.,1.);
  float wl=well(p.xz),open=clubSh*(p.y<5.?1.-smoothstep(-.45,.55,well(q)):1.),roomy=p.y<5.?1.-smoothstep(-3.,3.5,wl):1.;
  E+=AM*uK.x*(112./(d2+9.)*open*(.88*max(dot(N,l),0.)+.12)+(.085+.045*N.y)*mix(.55,1.,roomy)+.09*max(-N.y,0.)*roomy);
  // the small lamps: strong under and over the shade, a glow through its cloth, and round each table a tight warm pool on the floor (a real lamp there would leave it in the tabletop's shadow)
  // and each of them mirrored, as wide as the surface is rough
  float gl=0.;int i0=p.y>5.4?${UP}:0,i1=p.y>5.4?NL:${UP};   // the balcony's own lamps, or those below it
  for(int i=i0;i<i1;i++){vec3 M=uLa[i].xyz-p;float e=dot(M,M),r=uLa[i].w,k=r>0.?uK.y:uK.w,sv=1.,b=dot(M,R),w=.0095+ro*ro*.42*e;bool far=e>26.,off=b<0.||e-b*b>w*5.;if(far&&off)continue;
    if(r>0.&&p.y<${f(TOP - .015)})sv=smoothstep(.10,.62,length(M.xz));
    if(!off)gl+=k*sv*(.0095/w)*exp((b*b-e)/w);if(far)continue;
    float up=abs(M.y)/sqrt(e);E+=AM*k*sv*(.34+1.5*smoothstep(.55,.93,up))*(.86*max(dot(N,M)/sqrt(e),0.)+.14)*smoothstep(26.,9.,e)*(r>0.&&p.y<.7?2.6*exp(-.95*dot(M.xz,M.xz))*(1.-1.15*p.y)+.42/(e+.3):.85/(e+.22));}
  // the brackets on the columns, as one band of light under the balcony's lip
  if(p.y<5.2&&p.z>-1083.5){float a=abs(wl+.1),y=p.y-3.05;E+=AM*uK.w*.34/(a*a+y*y+.55)*(.62+.38*N.y*-sign(y))*smoothstep(-1083.4,-1081.,p.z);}
  // the stage: footlights along its edge, and a little from above
  float st=smoothstep(6.9,6.2,abs(p.x-(${f(C)})))*smoothstep(-1080.8,-1082.4,p.z);
  if(st>0.){vec2 g=vec2(.72-p.y,-1081.9-p.z);float e=length(g);E+=AM*uK.z*st*(2.1/(e+1.1)*(.8*max(dot(N,vec3(0.,g/e)),0.)+.2)+.16*max(N.y,0.));
    // and lamps at the foot of the curtain behind the band, one every 3.2 m: they rake up its folds, and draw an edge on whatever stands before it
    if(p.z<-1086.){float u=(p.x-(${f(C)}))/3.2,i=floor(u);for(int j=0;j<2;j++){vec3 M=vec3((i+float(j)-u)*3.2,.72-p.y,${f(BACK + .85)}-p.z);float e=dot(M,M);E+=vec3(1.,.40,.17)*uJ.w*(8.5/(e+1.4)*max(dot(N,M)/sqrt(e),0.)+.35/(e+1.))*exp(-.05*e)*smoothstep(-1086.,-1087.5,p.z);}}}
  // what the pools on the stage throw back at the room
  if(uJ.x>0.){vec3 M=vec3(${f(MIC[0])},.95,${f(MIC[1])})-p;float e=dot(M,M);E+=vec3(1.,.72,.42)*uJ.x*.62/(e+1.1)*(.7*max(dot(N,M)/sqrt(e),0.)+.3);}
  if(uJ.y>0.){vec3 M=vec3(${f(POOL[0])},1.5,${f(POOL[1])})-p;float e=dot(M,M);E+=AM*uJ.y*.42/(e+1.)*(.7*max(dot(N,M)/sqrt(e),0.)+.3);}
  // the microphone never stands dark, from whichever side you look
  {float m=smoothstep(.5,.2,length(p.xz-vec2(${f(MIC[0])},${f(MIC[1])})))*step(.75,p.y)*step(p.y,2.6);E+=m*(AM*uK.x*.46+AM*uJ.x*1.15)*(.35+.65*abs(N.z)+.4*max(N.y,0.));}
  // the way out: a lantern before the Vault's door, and one over the stairs
  if(uJ.z>0.&&p.z<-1081.&&p.x>-3.){vec3 M=vec3(.2,3.75,-1103.6)-p;float e=dot(M,M);E+=AM*uJ.z*13./(e+1.2)*(.8*max(dot(N,M)/sqrt(e),0.)+.2)*smoothstep(4.9,4.6,p.y)*smoothstep(-1093.,-1098.,p.z);
    M=vec3(clamp(p.x,-1.25,1.25),4.32,${f(ZB - .30)})-p;e=dot(M,M);E+=AM*uJ.z*1.5/(e+.22)*smoothstep(${f(ZB + 1.6)},${f(ZB)},p.z);   // and the slot of light in the door's own head
    M=vec3(3.1,7.4,-1093.2)-p;e=dot(M,M);E+=AM*uJ.z*42./(e+3.)*(.8*max(dot(N,M)/sqrt(e),0.)+.2)*smoothstep(-.4,.1,p.x)*smoothstep(-1081.,-1085.,p.z);}
  // the projector's 7: light on whatever is there, sharp when it is in focus, its edge warmer than its middle, and a little of it astray in the smoke
  if(uSv.x>0.&&p.y<1.3&&abs(p.x-(${f(SEVEN[0])}))<5.&&abs(p.z-(${f(SEVEN[1] + SEVEN[2] / 2)}))<6.5){float d=seven(vec2(${f(SEVEN[0])}-p.x,p.z-(${f(SEVEN[1])}))/${f(SEVEN[2])})*${f(SEVEN[2])},k=smoothstep(uSv.y,-uSv.y,d);
    E+=uSv.x*(.3+.7*max(N.y,0.))*(mix(vec3(1.,.50,.17),vec3(1.,.86,.62),smoothstep(.02,-.16,d))*k*(1.+.18*smoothstep(-.34,-.05,d))+vec3(1.,.62,.32)*.030*exp(-max(d,0.)*1.3));}
  // behind the curtain: what comes through its gap, a wedge that widens over the boards; lamps on the floor raking up its back; the lamp left burning on its stand; and those over the name
  if(bk>0.){float t=max(${f(BACK)}-p.z,0.),fr=t/(t+${f(CHAND[2] - BACK)}),gw=${f(GW)}*(1.-.85*smoothstep(2.5,8.1,mix(p.y,CHA.y,fr))),pe=.05+.03*t;
    vec3 B=vec3(1.,.66,.36)*uK.x*(1150./(d2+9.))*smoothstep(gw+pe,gw-pe,abs(mix(p.x,CHA.x,fr)-(${f(DX)})))*(.88*max(dot(N,l),0.)+.06)+vec3(1.,.56,.30)*.016*uB;gl*=1.-bk;
    for(int i=0;i<4;i++){vec3 M=vec3(${f(DX)}+(float(i)-1.5)*3.1,.82,${f(BACK - 1.05)})-p;float e=dot(M,M);B+=vec3(1.,.42,.18)*uB*(3.4/(e+.9)*max(dot(N,M)/sqrt(e),0.)+.14/(e+.8));}
    {vec3 M=vec3(${f(GHOST[0])},2.30,${f(GHOST[1])})-p;float e=dot(M,M),b=dot(M,R),w=.0095+ro*ro*.42*e;B+=AM*uB*(6.5/(e+.5)*(.8*max(dot(N,M)/sqrt(e),0.)+.2));if(b>0.)gl+=bk*uB*(.0095/w)*exp((b*b-e)/w);}
    if(p.z<${f(QUAY + .3)}){vec3 M=vec3(clamp(p.x,${f(DX - 3.6)},${f(DX + 3.6)}),9.35,${f(QUAY - .5)})-p;float e=dot(M,M);B+=AM*uB*1.1/(e+.2)*(.8*max(dot(N,M)/sqrt(e),0.)+.2);}
    E=mix(E,B,bk);}
  // what it gives back: rough things a broad sheen, polished ones the lamps themselves
  // and all of it goes dim where things meet the floor
  {float fl=p.z<-1081.35&&abs(p.x-(${f(C)}))<6.4&&p.y>.59?.6:0.;E*=clubAO*(abs(N.y)<.75?mix(.42,1.,smoothstep(0.,.3,p.y-fl)):1.);gl*=clubAO;}
  vec3 f0=mix(vec3(.04),alb,me),F=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);
  vec3 G=(glint(p,R,ro)*clubAO*(1.-bk)+vec3(1.,.40,.10)*gl*2.4)*smoothstep(0.,abs(N.y)>.7?.05:.30,nv);   // nothing on an edge seen side-on: it mirrored the lamps behind it, as a line of white dashes
  vec3 c=alb*(1.-me)*E+F*(G+E*ro*(.10+.55*me))+sheen*E*pow(1.-nv,2.6);
  // smoke in the light
  vec3 o=vec3(cameraPosition.x-HX,cameraPosition.yz),D=p-o;float T=length(D);D/=T;
  c+=(AM*(uK.x*.0105*smoke(o,D,T,CHA)+uK.z*.0022*smoke(o,D,T,vec3(${f(C)},2.2,-1084.)))+vec3(1.,.74,.46)*uJ.x*.0018*smoke(o,D,T,vec3(${f(MIC[0])},1.7,${f(MIC[1])}))+AM*uJ.z*.0050*smoke(o,D,T,vec3(.2,3.75,-1103.6)))*smoothstep(-1040.,-1056.,o.z);
  if(o.z<${f(BACK)}&&o.x<${f(SIDE)})c+=(vec3(1.,.62,.32)*uK.x*.0050*smoke(o,D,T,vec3(${f(DX)},2.2,${f(BACK - .5)}))+AM*uB*.0024*smoke(o,D,T,vec3(${f(GHOST[0])},2.3,${f(GHOST[1])})))*smoothstep(0.,1.2,${f(BACK)}-o.z);
  return c*in_;}`;

// each kind of surface: q, metres on the piece, its grain along q.x; sd, which piece; W, the world; px, metres to a pixel. sets hg (its relief, in metres) and may change
// diffuseColor, roughnessFactor, metalnessFactor and sheen. everything finer than a pixel is let go first
const WOODY = `float woody(vec3 q,float sd,float px){float kf=smoothstep(.006,.0012,px),a=n2(vec2(q.x*.9+sd*17.,(q.y+q.z*.8)*26.+sd*5.)+n2(q.xy*vec2(.7,3.)+sd)*2.6),c=n2(vec2(q.x*2.1+sd*9.,(q.y+q.z*.8)*74.)),b=n2(vec2(q.x*7.+sd*3.,(q.y-q.z)*230.));return a*.42+c*.30+mix(.5,b,kf)*.28;}`;
const SURF = {
  wood: `float g=woody(q,sd,px);diffuseColor.rgb=mix(vec3(.026,.0108,.0054),vec3(.104,.045,.020),g)*(.78+.44*h(vec2(sd,3.)));diffuseColor.rgb*=1.-.45*smoothstep(9.2,9.7,W.y);roughnessFactor=.30+.16*g;hg=g*.0004*smoothstep(.004,.001,px);`,   // the ceiling's beams are darker than what is within reach
  // panels raised in their frames: q.x along the wall, q.y up from this storey's floor, q.z how wide a panel is
  panel: `float m=q.z,lo=step(q.y,1.1),cy=mix(2.76,.66,lo),hy=mix(1.50,.31,lo);vec2 e=vec2(m*.5-.082-abs(fract(q.x/m)-.5)*m,0.);e.x=m*.5-.082-abs((fract(q.x/m)-.5)*m);e.y=hy-abs(q.y-cy);float d=min(e.x,e.y),id=floor(q.x/m)+lo*37.,on=step(0.,d);
    vec3 gq=on>.5||e.x<e.y?vec3(q.y,q.x,0.):vec3(q.x,q.y,0.);float g=woody(gq,on>.5?id*.137:sd+step(e.x,e.y)*floor(q.x/m+.5)*.31+floor(q.y)*.07*step(e.y,e.x),px),kf=smoothstep(.030,.006,px);
    diffuseColor.rgb=mix(vec3(.024,.0098,.0048),vec3(.096,.041,.0178),g)*(.84+.32*h(vec2(id,sd)*on));
    float bev=smoothstep(.012,.02,d)*smoothstep(.075,.060,d);diffuseColor.rgb*=1.+bev*(e.y<e.x?(q.y<cy?.75:-.45):-.12);
    float gr=smoothstep(-.004,.002,d)*smoothstep(.016+px,.006,d);diffuseColor.rgb*=1.-.72*gr*clamp(.012/px,0.,1.);hg=(-.010*smoothstep(0.,.007,d)+.015*smoothstep(.012,.075,d))*kf+g*.0003*smoothstep(.004,.001,px);roughnessFactor=.32+.16*g;`,
  // walnut burl under lacquer: the figure bent round itself, dark eyes in it, a band of straight wood round the rim
  burl: `vec2 b=q.xz*6.+h(vec2(sd,1.))*40.;b+=vec2(n2(b*1.1+3.),n2(b*1.1+19.))*2.2;b+=vec2(n2(b*2.3+7.),n2(b*2.3+31.))*.9;float v=n2(b*1.4),s=.5+.5*sin(v*34.+n2(b*5.)*3.),kf=smoothstep(.006,.0015,px);
    vec2 c=q.xz*17.+h(vec2(sd,5.))*30.,ci=floor(c);float eye=length(fract(c)-.5-(vec2(h(ci),h(ci+7.))-.5)*.6),ey=step(.72,h(ci+2.))*smoothstep(.22,.05,eye);
    vec3 w=mix(vec3(.022,.0058,.0019),vec3(.160,.060,.0165),mix(.5,s,.55+.4*kf)*.62+v*.42);w*=1.-.72*ey;float r=length(q.xz);
    if(r>.36){float t=fract(atan(q.z,q.x)*2.546+.5);w=mix(vec3(.040,.014,.006),vec3(.125,.05,.019),woody(vec3(r,t*.4,0.),floor(atan(q.z,q.x)*2.546+.5)+sd,px));}
    w=mix(w,vec3(.010,.005,.003),smoothstep(.0035+px,.0015,abs(r-.36)));diffuseColor.rgb=w;roughnessFactor=.21+.05*n2(q.xz*23.+sd);`,
  velvet: `float k=n2(vec2(q.x*9.,q.y*1.1))*.6+n2(vec2(q.x*41.,q.y*5.))*.4;float fo=smoothstep(-1.05,.55,q.z*(cameraPosition.z<${f(BACK)}&&abs(W.z-(${f(BACK)}))<.5?-1.:1.));diffuseColor.rgb=vec3(.092,.0066,.0098)*(.62+.72*k)*mix(.24,1.12,fo);roughnessFactor=1.;sheen=vec3(.30,.020,.027)*(.7+.6*k)*mix(.15,1.,fo);hg=n2(q.xy*vec2(700.,520.))*.0006*smoothstep(.0022,.0006,px);`,
  leather: `float kf=smoothstep(.0035,.0009,px),a=n2(q.xy*260.+q.z*31.),wear=smoothstep(.55,.85,n2(q.xy*5.+sd));diffuseColor.rgb=mix(vec3(.060,.0070,.0082),vec3(.105,.020,.016),wear*.7+.3*a*kf)*(.8+.4*h(vec2(sd,2.)));roughnessFactor=.40+.12*mix(.5,a,kf)-.08*wear;hg=a*.0008*kf;`,
  brass: `float t=n2(W.xz*7.+W.y*5.)*.6+n2(q.xy*37.+sd)*.4;diffuseColor.rgb=mix(vec3(.62,.37,.115),vec3(.36,.19,.062),smoothstep(.35,.85,t));roughnessFactor=.22+.22*t;metalnessFactor=1.;`,
  iron: `float t=mix(.5,n2(W.xz*260.+W.y*190.),smoothstep(.003,.0008,px));diffuseColor.rgb=vec3(.034,.029,.026)*(.8+.4*t);roughnessFactor=.42+.16*t;metalnessFactor=.75;`,
  plaster: `float t=n2(W.xz*.55)*.5+n2(W.xz*2.3+W.y)*.3+n2(W.xz*9.)*.2;diffuseColor.rgb=vec3(.052,.036,.027)*(.72+.55*t);roughnessFactor=.92;`,
  // backstage: bricks painted black long ago, the paint gone in patches. q.x along the wall, q.y up
  brick: `vec2 b=q.xy/vec2(.225,.075);b.x+=.5*mod(floor(b.y),2.);vec2 id=floor(b),u=(fract(b)-.5)*vec2(.225,.075);float kf=smoothstep(.016,.004,px),jo=smoothstep(.0025,.0070+px,min(.1125-abs(u.x),.0375-abs(u.y))),t=h(id+floor(sd*9.)),n=n2(q.xy*43.)*.5+n2(q.xy*11.)*.5;
    float paint=smoothstep(.36,.50,n2(q.xy*vec2(.55,.8)+sd*9.)*.55+n2(q.xy*3.3)*.3+.15*t);diffuseColor.rgb=mix(mix(vec3(.105,.034,.019),vec3(.185,.076,.041),t)*(.6+.7*n),vec3(.030,.025,.023)*(.75+.5*n)*(.85+.3*t),paint)*mix(.78,mix(.40,1.,jo),kf);roughnessFactor=mix(.92,.58,paint);hg=(.0045*jo+.0012*n)*kf;`,
  // parquet laid in a herringbone where the light of the hall falls, carpet under the balcony, a strip of brass between them, and boards on the stage, with a scuffed rail along its lip.
  // uFm, its map: r what stands on it, g where people walk, b the chandelier's shadows. uFl: how rough it is where nobody walks, and where it is worn
  floor: `vec2 w=vec2(W.x-HX,W.z);float o=well(w),kf=smoothstep(.010,.002,px);vec3 fm=W.y<4.?texture2D(uFm,vec2((w.x-(${f(XL)}))/${f(XR - XL)},(w.y-(${f(ZB)}))/${f(ZI - ZB)})).rgb:vec3(1.,0.,1.);clubAO=fm.r;clubSh=fm.b;
    if(W.y>.16){float bi=floor(w.x/.145),fx=fract(w.x/.145)*.145,g=woody(vec3(w.y+h(vec2(bi,1.))*9.,w.x,0.),bi*.17,px),j=smoothstep(.0035+px,.001,min(fx,.145-fx))*clamp(.004/px,0.,1.);
      diffuseColor.rgb=mix(vec3(.020,.0095,.0055),vec3(.088,.040,.019),g)*(.76+.5*h(vec2(bi,4.)))*(1.-.7*j);float worn=fm.g*(.4+.9*n2(w*5.));diffuseColor.rgb*=1.+.35*worn;roughnessFactor=.37+.16*g+.16*worn;hg=-.0012*j;
      if(W.y>.5&&W.y<.7&&w.y>-1083.6){float le=${f(ZS)}+1.65*max(0.,1.-pow((w.x-(${f(C)}))/6.4,2.))-w.y,rl=smoothstep(.150+px,.146,le),gp=smoothstep(.003+px,.001,abs(le-.148)),ge=woody(vec3(w.x,le*1.2,0.),.61,px),sf=smoothstep(.52,.86,n2(vec2(w.x*2.3,le*34.))*.45+n2(vec2(w.x*13.,le*120.))*.35+n2(w*61.)*.2+.20*smoothstep(.045,.0,le));   // the rail: dark, rubbed bare by shoes
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(vec3(.018,.0078,.0042),vec3(.060,.026,.012),ge),vec3(.120,.062,.031),sf*.62),rl)*(1.-.75*gp);roughnessFactor=mix(roughnessFactor,.34+.22*sf,rl);hg=mix(hg,-.0006*sf,rl)-.0014*gp;}}
    else if(o<0.){vec2 r=vec2(w.x+w.y,w.x-w.y)*.70711/.105,c=floor(r);float m=mod(c.x-c.y,12.),a=step(6.,m);vec2 al=a<.5?vec2(r.x-(c.x-m),fract(r.y)):vec2(r.y-(c.y-(11.-m)),fract(r.x)),id=a<.5?vec2(c.x-m,c.y):vec2(c.x,c.y-(11.-m))+91.;
      float ed=min(min(al.y,1.-al.y),min(al.x,6.-al.x))*.105,j=smoothstep(.0030+px,.0008,ed)*clamp(.0035/px,0.,1.),t=h(id),g=woody(vec3(al.x*.105+t*31.,al.y*.105,0.),t,px),scuff=n2(w*1.3)*.6+n2(w*6.1)*.4;
      diffuseColor.rgb=mix(vec3(.026,.0095,.0042),vec3(.128,.050,.0185),g*.75+.25*t)*(.68+.62*t)*(1.-.75*j);float wr=clamp(fm.g*(.45+1.1*smoothstep(.3,.75,scuff)),0.,1.),fine=n2(w*vec2(47.,41.)+n2(w*9.)*3.);diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.4))*vec3(1.35,.98,.74),wr*.34);   // rubbed dull, a little grey
      roughnessFactor=mix(uFl.x,uFl.y,wr)+.07*g+.09*smoothstep(.42,.85,scuff)+.06*(t-.5)+.07*wr*(fine-.4);hg=(-.0010*j+.0005*t)*kf;}
    else{vec2 c=w/.74;c.x+=.5*mod(floor(c.y),2.);vec2 u=(fract(c)-.5)*2.;float a=atan(u.y,abs(u.x)),r=length(u),leaf=smoothstep(.07,.0,abs(r-.52-.20*cos(a*3.+.6))-.055)+smoothstep(.05,.0,abs(r-.17)-.045),pile=n2(w*330.);
      vec3 k=mix(vec3(.060,.0062,.0082),vec3(.125,.026,.018),clamp(leaf,0.,1.)*.75);diffuseColor.rgb=k*(.72+.5*mix(.5,pile,smoothstep(.003,.0008,px)))*(.8+.35*n2(w*1.7));roughnessFactor=.97;sheen=k*.7;hg=pile*.0011*smoothstep(.003,.0008,px);}
    float s=smoothstep(.020+px,.014,abs(o+.03))*step(W.y,.16);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.29,.09),s);metalnessFactor=s;roughnessFactor=mix(roughnessFactor,.34,s);`,
  // woven wire over the microphone: q.xy on its face
  mesh: `float kf=smoothstep(.0034,.0011,px);vec2 c=q.xy/.0052;c.x+=.5*mod(floor(c.y),2.);vec2 u=fract(c)-.5;float ho=smoothstep(.36,.26,length(u)),t=n2(q.xy*150.+sd*7.)*.5+n2(q.xy*37.+sd*3.)*.5;diffuseColor.rgb=mix(vec3(.70,.50,.24),vec3(.54,.36,.16),smoothstep(.35,.8,t))*(1.-mix(.42,.94*ho,kf));roughnessFactor=mix(.42,.24+.5*ho,kf);metalnessFactor=1.;hg=-.0012*ho*kf;`,
  // sd < .5: napkins and cards. over it: the braided cord. over .9: what is left in a glass
  cloth: `float k=n2(q.xy*61.)*.5+n2(q.xy*9.)*.5;if(sd<.5){diffuseColor.rgb=mix(vec3(.36,.30,.22),vec3(.50,.44,.34),k);float w=smoothstep(.0012,.0004,px);hg=sin(q.x*5200.)*sin(q.y*5200.)*.00006*w;}else{float w=smoothstep(.0034,.0010,px),b=sin((W.x+W.y+W.z)*760.)*sin((W.x-W.z-W.y)*760.);diffuseColor.rgb=mix(vec3(.030,.014,.010),vec3(.17,.090,.036),smoothstep(-.25,.45,b)*w+.32*(1.-w));hg=b*.0006*w;}roughnessFactor=.92;if(sd>.9){diffuseColor.rgb=vec3(.115,.030,.0035);hg=0.;roughnessFactor=.09;}`,
  // drawn over what is behind it: only what it gives back of the light, brightest along its edges
  glass: `diffuseColor.rgb=vec3(.010,.0095,.009);roughnessFactor=.07;sheen=vec3(.62,.52,.40);`,
  runner: `float b=smoothstep(.008+px,.002,abs(abs(q.x)-.60)),p=n2(q.xy*330.);diffuseColor.rgb=mix(vec3(.084,.0075,.0105),vec3(.21,.105,.030),b*.8)*(.74+.5*mix(.5,p,smoothstep(.003,.0008,px)));roughnessFactor=.97;sheen=vec3(.10,.012,.015);`,
};

// cfg: CLUB, at the top of room.js
export function buildClub({THREE, scene, HX, X, cfg}){
  const MIC = PLAN.MIC = cfg.mic.at, TABLES = cfg.tables.map(([x, z]) => [x, z, Math.atan2(x - MIC[0], z - MIC[1])]);   // the last: which way the stage is, from behind the table
  // every small lamp: dx, y, z, and the radius of the table under it (0: on a wall)
  const LAMPS = [...TABLES.map(([dx, z]) => [dx, BULB, z, .46]), ...BOOTHS.map(([dx, z]) => [dx, BULB, z, .46]), ...SCONCES.map(([dx, y, z, s]) => [dx + s * .2, y, z, 0])];
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V3(), _w = V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const at = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')).clone(), V3(1, 1, 1));   // dx, y, z
  let k = 11; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- putting pieces together: position (dx in place of x), normal, metres on the piece, and which piece it is ----------
  const BAG = {};
  function raw(kind, P, N, U, I, seed = rnd()){ const b = BAG[kind] ??= {P: [], N: [], U: [], I: []}, o = b.P.length / 3;
    for (let i = 0; i < P.length; i++) { b.P.push(P[i]); b.N.push(N[i]); } for (let i = 0; i < U.length; i += 3) b.U.push(U[i], U[i + 1], U[i + 2], seed);
    for (let i = 0; i < I.length; i += 3) { const [a, c, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];   // wound so that its front is the side its normals point to
      const x1 = P[c] - P[a], y1 = P[c + 1] - P[a + 1], z1 = P[c + 2] - P[a + 2], x2 = P[d] - P[a], y2 = P[d + 1] - P[a + 1], z2 = P[d + 2] - P[a + 2];
      const s = (y1 * z2 - z1 * y2) * (N[a] + N[c] + N[d]) + (z1 * x2 - x1 * z2) * (N[a + 1] + N[c + 1] + N[d + 1]) + (x1 * y2 - y1 * x2) * (N[a + 2] + N[c + 2] + N[d + 2]);
      b.I.push(o + I[i], o + (s < 0 ? I[i + 2] : I[i + 1]), o + (s < 0 ? I[i + 1] : I[i + 2])); } }
  // a geometry of three's, put in place. ax: which of its own axes the grain runs along
  function add(kind, g, M, ax = 0, seed){ const p = g.attributes.position, n = g.attributes.normal, P = [], N = [], U = [], nm = new THREE.Matrix3().getNormalMatrix(M);
    for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); const a = [_v.x, _v.y, _v.z]; U.push(a[ax], a[(ax + 1) % 3], a[(ax + 2) % 3]); _v.applyMatrix4(M); P.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(_v.x, _v.y, _v.z); }
    raw(kind, P, N, U, g.index ? [...g.index.array] : [...Array(p.count).keys()], seed); }
  const memo = new Map(), keep = (key, make) => { if (!memo.has(key)) memo.set(key, make()); return memo.get(key); };
  // a box with its edges taken off
  const box = (w, h, d, c = .008) => keep(['b', w, h, d, c].map(v => v.toFixed ? v.toFixed(3) : v).join(), () => { const E = [w / 2, h / 2, d / 2], P = [], N = [], I = []; c = Math.min(c, ...E.map(e => e * .45));
    const face = (pts, n) => { const b = P.length / 3, l = Math.hypot(...n); pts.forEach(p => { P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); }); for (let i = 2; i < pts.length; i++) I.push(b, b + i - 1, b + i); };
    const pt = (a, va, u, vu, v, vv) => { const q = [0, 0, 0]; q[a] = va; q[u] = vu; q[v] = vv; return q; };
    for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, v = (a + 2) % 3, U = E[u] - c, W = E[v] - c;
      for (const s of [-1, 1]) { const n = [0, 0, 0]; n[a] = s; face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => pt(a, s * E[a], u, i * U, v, j * W)), n); }
      for (const s of [-1, 1]) for (const r of [-1, 1]) { const n = [0, 0, 0], L = E[a] - c; n[u] = s; n[v] = r; face([pt(a, -L, u, s * E[u], v, r * W), pt(a, L, u, s * E[u], v, r * W), pt(a, L, u, s * U, v, r * E[v]), pt(a, -L, u, s * U, v, r * E[v])], n); } }
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const m of [-1, 1]) face([[i * E[0], j * (E[1] - c), m * (E[2] - c)], [i * (E[0] - c), j * E[1], m * (E[2] - c)], [i * (E[0] - c), j * (E[1] - c), m * E[2]]], [i, j, m]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; });
  // a box given by its sides, the grain along its longest
  const block = (kind, x0, x1, y0, y1, z0, z1, c) => { const w = Math.abs(x1 - x0), t = Math.abs(y1 - y0), d = Math.abs(z1 - z0); add(kind, box(w, t, d, c), at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), w >= t && w >= d ? 0 : t >= d ? 1 : 2); };
  // turned from its bottom up, or its rim in, so that its front is outside: three's lathe goes by the order of the points
  const lathe = (prof, seg = 24, a0 = 0, a1 = Math.PI * 2) => new THREE.LatheGeometry((prof[prof.length - 1][1] < prof[0][1] || (prof[prof.length - 1][1] === prof[0][1] && prof[prof.length - 1][0] > prof[0][0]) ? [...prof].reverse() : prof).map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg, a0, a1);
  const tube = (pts, r, seg, rad = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), closed, 'centripetal'), seg, r, rad, closed);
  // a skin over (u, v) in 0..1: at(u, v) -> [x, y, z], on(u, v) -> metres on the piece. its normals point where u x v does, or the other way with flip
  function skin(kind, nu, nv, pos, on, {M = null, flip = false, seed} = {}){ const P = [], U = [], I = [], g = new THREE.BufferGeometry();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...pos(i / nu, j / nv)); const u = on(i / nu, j / nv); U.push(u[0], u[1], u[2] || 0); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; flip ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); if (M) g.applyMatrix4(M); g.computeVertexNormals(); raw(kind, [...g.attributes.position.array], [...g.attributes.normal.array], U, I, seed); }
  // a profile [[out, up], ...] drawn along a path of {p, n: out, b: up}: mouldings, rails, fronts
  function sweep(kind, path, prof, seed = rnd()){ let y = 0;
    for (let j = 0; j < prof.length - 1; j++) { const [a0, h0] = prof[j], [a1, h1] = prof[j + 1], l = Math.hypot(a1 - a0, h1 - h0), P = [], N = [], U = [], I = []; let s = 0;
      path.forEach((q, i) => { if (i) { s += q.p.distanceTo(path[i - 1].p); const b = i * 2; I.push(b - 2, b - 1, b, b - 1, b + 1, b); }
        for (const [a, h, o] of [[a0, h0, 0], [a1, h1, l]]) { _v.copy(q.p).addScaledVector(q.n, a).addScaledVector(q.b, h); P.push(_v.x, _v.y, _v.z); _w.set(0, 0, 0).addScaledVector(q.n, (h1 - h0) / l).addScaledVector(q.b, -(a1 - a0) / l); N.push(_w.x, _w.y, _w.z); U.push(s, y + o, 0); } });
      raw(kind, P, N, U, I, seed); y += l; } }
  const line = (pts, n, b = V3(0, 1, 0)) => pts.map(p => ({p: V3(...p), n: V3(...n), b}));   // a straight path
  const round = (r, m = 8, a0 = 0, cx = 0, cy = 0) => [...Array(m + 1)].map((_, i) => { const a = a0 - i / m * Math.PI * 2; return [cx + Math.cos(a) * r, cy - Math.sin(a) * r]; });
  // a wall of panels from (x0, z0) to (x1, z1), its face toward n; base: the floor its panels are measured from
  function wall(x0, z0, x1, z1, y0, y1, n, base = y0, kind = 'panel'){ const L = Math.hypot(x1 - x0, z1 - z0), m = L / Math.max(1, Math.round(L / 1.18)); raw(kind, [x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0], [...n, ...n, ...n, ...n], [0, y0 - base, m, L, y0 - base, m, L, y1 - base, m, 0, y1 - base, m], [0, 1, 2, 0, 2, 3]); }
  // a flat piece cut to an outline of [dx, z]
  function flat(kind, pts, y, up){ const T = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []); raw(kind, pts.flatMap(p => [p[0], y, p[1]]), pts.flatMap(() => [0, up, 0]), pts.flatMap(p => [p[0], p[1], 0]), T.flat()); }
  const glow = (g, M, group) => add('glow', g, M, 0, group);   // what shines by itself; which light it belongs to in place of a seed: 0 chandelier, 1 table lamps, 2 footlights, 3 wall lamps, 4 the microphone's lantern, 5 the piano's, 6 the way out, 7 behind the stage, 8 the projector. +.5: a cloth shade

  // ---------- the floor's map (SURF.floor): drawn once from everything that stands on it ----------
  const PPM = 44, mapC = document.createElement('canvas'), mg = mapC.getContext('2d'); mapC.width = Math.round((XR - XL) * PPM); mapC.height = Math.round((ZI - ZB) * PPM); mg.fillStyle = '#f0f'; mg.fillRect(0, 0, mapC.width, mapC.height); mg.scale(PPM, PPM); mg.translate(-XL, -ZB); mg.lineJoin = mg.lineCap = 'round';
  // a soft round shadow: k of the light is left out to r0, all of it at r1. in b too: the chandelier's
  const shade = (x, z, r0, r1, k, b = false) => { const e = mg.createRadialGradient(x, z, 0, x, z, r1), c = v => b ? `rgb(255,255,${v * 255 | 0})` : `rgb(${v * 255 | 0},255,255)`; mg.globalCompositeOperation = 'multiply'; for (let i = 0; i <= 6; i++) e.addColorStop(Math.min(1, r0 / r1 + (1 - r0 / r1) * i / 6), c(k + (1 - k) * ss(0, 1, i / 6))); mg.fillStyle = e; mg.fillRect(x - r1, z - r1, 2 * r1, 2 * r1); };
  const path = pts => { mg.beginPath(); pts.forEach(([x, z], i) => i ? mg.lineTo(x, z) : mg.moveTo(x, z)); };
  // a soft shadow along a line, w wide in all
  const seam = (pts, w, k) => { path(pts); mg.globalCompositeOperation = 'multiply'; const c = 255 * k ** (1 / 7) | 0; mg.strokeStyle = `rgb(${c},255,255)`; for (let i = 1; i <= 7; i++) { mg.lineWidth = w * i / 7; mg.stroke(); } };
  const lane = (pts, w) => { const Q = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], 0, p[1]))).getPoints(40).map(p => [p.x, p.z]); path(Q); mg.globalCompositeOperation = 'lighter'; mg.strokeStyle = 'rgb(0,26,0)'; for (let i = 1; i <= 9; i++) { mg.lineWidth = w * i / 9; mg.stroke(); } };
  for (const l of LANES) lane(l, l[0][1] < -1081.5 && l.length < 4 ? 1.3 : 2.5);

  // ---------- the hall ----------
  // the balcony's edge: down the left side, round the front in two wide curves, up the right side
  const EDGE = (() => { const P = [], put = (x, z, nx, nz) => P.push({p: V3(x, 0, z), n: V3(nx, 0, nz), b: V3(0, 1, 0)}), a = 9.6, r = 7, zc = -1066.6;
    for (let i = 0; i <= 8; i++) put(C - a, ZS + (zc - ZS) * i / 8, 1, 0);
    for (let i = 1; i <= 16; i++) { const t = Math.PI - i / 16 * Math.PI / 2; put(C - a + r + Math.cos(t) * r, zc + Math.sin(t) * r, -Math.cos(t), -Math.sin(t)); }
    for (let i = 1; i <= 16; i++) { const t = Math.PI / 2 - i / 16 * Math.PI / 2; put(C + a - r + Math.cos(t) * r, zc + Math.sin(t) * r, -Math.cos(t), -Math.sin(t)); }
    for (let i = 1; i <= 8; i++) put(C + a, zc + (ZS - zc) * i / 8, -1, 0); return P; })();
  const LAND = line([[SIDE, 0, LOBBY], [4.62, 0, LOBBY]], [0, 0, 1]), END = line([[C + 9.6, 0, ZS], [XR, 0, ZS]], [0, 0, -1]);   // the landing's edge over the Vault's door, and the right balcony's end by the stairs
  // floors
  flat('floor', [[XL, ZI], [XR, ZI], [XR, ZS], [XL, ZS]], 0, 1); flat('floor', [[SIDE, ZS], [XR, ZS], [XR, LOBBY], [SIDE, LOBBY]], 0, 1); flat('floor', [[JOG, LOBBY], [XR, LOBBY], [XR, ZB], [JOG, ZB]], 0, 1); flat('floor', [[WAY[0], ZV], [WAY[1], ZV], [WAY[1], ZI], [WAY[0], ZI]], .004, 1);
  for (const [z, y] of [[DOORSTEP + .5, .3], [DOORSTEP, .6]]) { flat('floor', [[JOG, z], [XR, z], [XR, ZB - .6], [JOG, ZB - .6]], y, 1); block('wood', JOG, XR, y - .3, y - .002, z - .02, z + .012, .006); }
  // the last step ends under the Vault's door: past it, it was a lit strip of boards in the dark there (owner, 2026-12-23)
  // walls: two storeys of panels, a skirting, a rail at the waist, a cornice at each floor
  const walls = [[XL, ZI, XL, ZS, [1, 0, 0]], [XR, ZI, XR, ZB, [-1, 0, 0]], [XL, ZS, C - HALF, ZS, [0, 0, 1]], [SIDE, ZS, SIDE, LOBBY, [1, 0, 0]], [XL, ZI, WAY[0], ZI, [0, 0, -1]], [WAY[1], ZI, XR, ZI, [0, 0, -1]], [JOG, LOBBY, JOG, ZB, [1, 0, 0]], [JOG, LOBBY, SIDE, LOBBY, [0, 0, -1]], [JOG, ZB, -1.85, ZB, [0, 0, 1]], [1.85, ZB, XR, ZB, [0, 0, 1]]];
  const SKIRT = [[.035, 0], [.035, .15], [.018, .19], [0, .19]], DADO = [[0, 1.06], [.03, 1.075], [.045, 1.10], [.045, 1.125], [.02, 1.15], [0, 1.15]], CORN = [[0, 4.42], [.03, 4.45], [.05, 4.55], [.12, 4.66], [.15, 4.70], [.15, 4.78]];
  walls.forEach(([x0, z0, x1, z1, n], i) => { const path = line([[x0, 0, z0], [x1, 0, z1]], n), low = z1 < LOBBY && i !== 1; wall(x0, z0, x1, z1, 0, UNDER, n); for (const pr of [SKIRT, DADO, CORN]) sweep('wood', path, pr);
    seam([[x0, z0], [x1, z1]], .7, .3);
    if (!low) { wall(x0, z0, x1, z1, UNDER, H, n, DECK); for (const pr of [DADO, CORN]) sweep('wood', path, pr.map(([a, y]) => [a, y + DECK + (pr === CORN ? .42 : 0)])); } });
  wall(WAY[0], ZI, WAY[1], ZI, WAY[2], H, [0, 0, -1], DECK); wall(SIDE, ZB, XR, ZB, DECK, H, [0, 0, 1], DECK); wall(-1.85, ZB, 1.85, ZB, 4.66, UNDER, [0, 0, 1], 0); block('panel', C - HALF, C + HALF, 7.35, H, ZS - .25, ZS, .004);
  // pilasters either side of every booth, with a base and a cap; on the upper storey above them
  for (const [s, zs] of [[1, GAPS.l], [-1, GAPS.r]]) for (const z of zs) for (const e of [-.62, .62]) { const x = s > 0 ? XL : XR; for (const y of [0, DECK]) { block('wood', x, x + s * .07, y + .2, y + 4.42, z + e - .11, z + e + .11, .012); block('wood', x, x + s * .1, y, y + .2, z + e - .14, z + e + .14, .01); block('wood', x, x + s * .1, y + 4.28, y + 4.44, z + e - .14, z + e + .14, .012); } }
  // the ceiling: plaster between dark beams, with a rose where the chandelier hangs
  flat('plaster', [[XL, ZI], [XR, ZI], [XR, ZB], [SIDE, ZB], [SIDE, ZS], [XL, ZS]], H, -1);
  add('plaster', lathe([[2.25, 0], [2.25, -.05], [2.12, -.1], [2.05, -.06], [1.95, -.06], [1.9, -.12], [1.78, -.05], [.62, -.05], [.5, -.12], [.36, -.16], [.2, -.2], [.001, -.2]], 64), at(CHAND[0], H, CHAND[2]));
  { const beam = (x0, x1, z0, z1, w, d) => { const a = z0 === z1, L = a ? [x0, x1] : [z0, z1], put = (p0, p1, y0, y1, c) => a ? block('wood', L[0], L[1], y0, y1, z0 + p0, z0 + p1, c) : block('wood', x0 + p0, x0 + p1, y0, y1, L[0], L[1], c); put(-w / 2, w / 2, H - d, H + .02, .03); put(-w / 2 - .025, w / 2 + .025, H - d + .07, H - d + .11, .012);   // a beam, a bead along it, and where it meets the ceiling a moulding on either side
      for (const s of [-1, 1]) sweep('wood', a ? line([[x0, H, z0 + s * w / 2], [x1, H, z0 + s * w / 2]], [0, 0, s]) : line([[x0 + s * w / 2, H, z0], [x0 + s * w / 2, H, z1]], [s, 0, 0]), [[0, -.20], [.03, -.19], [.045, -.13], [.11, -.06], [.17, -.045], [.17, 0]]); };
    for (const z of BEAMS) beam(XL, XR, z, z, .44, .50); for (const z of [-1089.5, -1098.5]) beam(SIDE, XR, z, z, .36, .42); for (const x of RIBS) [ZI, ...BEAMS, ZS].slice(1).forEach((z, i) => beam(x, x, [ZI, ...BEAMS][i] - (i ? .22 : 0), z + (i < BEAMS.length ? .22 : 0), .28, .30));
    for (const x of RIBS) for (const z of BEAMS) block('wood', x - .27, x + .27, H - .56, H - .30, z - .27, z + .27, .03); }   // a boss where they cross
  // the balcony: its floor, the boards under it, its curved front with a brass bead, and the same for the landing
  const deck = [...EDGE.map(q => [q.p.x, q.p.z]), [XR, ZS], [XR, ZI], [XL, ZI], [XL, ZS]], land = [[JOG, LOBBY], [XR, LOBBY], [XR, ZB], [JOG, ZB]];
  for (const [pts, y] of [[deck, 0], [land, 0]]) { flat('wood', pts, UNDER, -1); flat('floor', pts, DECK, 1); }
  const FRONT = [[-.02, UNDER], [.05, UNDER], [.05, 4.86], [.018, 4.89], [.018, 5.14], [.05, 5.17], [.075, 5.24], [.075, 5.29], [.03, 5.31], [-.16, 5.31]], bead = y => round(.013, 6).map(([a, b]) => [a + .052, b + y]);
  for (const path of [EDGE, LAND, END]) { sweep('wood', path, FRONT); sweep('brass', path, bead(4.905)); sweep('brass', path, bead(5.12)); }
  // iron railings: a rail of wood, two flat bars, balusters with a collar, and between every eight of them a pair of scrolls
  const SCROLL = (() => { const spiral = (x, y, s, t) => [...Array(15)].map((_, i) => { const u = i / 14, a = u * 8.2, r = .118 * (1 - u * .82); return [x + s * (Math.cos(a) * r - .118), y + t * Math.sin(a) * r, 0]; }), g = [];
    for (const s of [-1, 1]) for (const t of [-1, 1]) g.push(tube(spiral(0, .42 + t * .01, -s, t).map(([x, y]) => [x + 0, y, 0]), .0065, 26, 4)); g.push(new THREE.TorusGeometry(.05, .007, 4, 18).translate(0, .42, 0), new THREE.TorusGeometry(.028, .006, 4, 14).translate(0, .74, 0), new THREE.TorusGeometry(.028, .006, 4, 14).translate(0, .10, 0)); return g; })();
  const BAL = [new THREE.BoxGeometry(.013, .80, .013).translate(0, .42, 0), new THREE.OctahedronGeometry(.019).translate(0, .42, 0)];
  function railing(path, y = DECK + .11){ let L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + path[i].p.distanceTo(path[i - 1].p)); const T = L[L.length - 1], n = Math.max(8, Math.round(T / .118)), pos = s => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1]), a = path[i - 1], b = path[i]; return [a.p.x + (b.p.x - a.p.x) * t, a.p.z + (b.p.z - a.p.z) * t, Math.atan2(a.n.x + (b.n.x - a.n.x) * t, a.n.z + (b.n.z - a.n.z) * t)]; };
    for (let i = 0; i <= n; i++) { const [x, z, r] = pos(i / n * T), m = i % 11, M = at(x, y, z, r); if (m === 5 && i + 3 < n) for (const g of SCROLL) add('iron', g, M); if (m < 4 || m > 6 || i + 3 >= n) for (const g of BAL) add('iron', g, M); }
    for (const h of [.02, .82]) sweep('iron', path, [[-.012, y + h - .005], [.012, y + h - .005], [.012, y + h + .005], [-.012, y + h + .005], [-.012, y + h - .005]]);
    sweep('wood', path, [[-.03, y + .83], [.03, y + .83], [.036, y + .85], [.03, y + .88], [.012, y + .893], [-.012, y + .893], [-.03, y + .88], [-.036, y + .85], [-.03, y + .83]]); }
  for (const path of [EDGE, LAND, END]) railing(path);
  // the iron columns that carry it, brass at the neck
  const COLS = [...[-1069.55, -1074.25, -1079].map(z => [C - 9.95, z]), [C - 2.6 - 7.35 * Math.cos(.35), -1066.6 + 7.35 * Math.sin(.35)], [C - 2.6 - 7.35 * Math.cos(1.1), -1066.6 + 7.35 * Math.sin(1.1)], [C + 2.6 + 7.35 * Math.cos(.78), -1066.6 + 7.35 * Math.sin(.78)], [C + 2.6 + 7.35 * Math.cos(.2), -1066.6 + 7.35 * Math.sin(.2)], ...[-1071.05, -1075.8, -1081.4].map(z => [C + 9.95, z])];
  { const shaft = lathe([[.19, 0], [.19, .06], [.165, .09], [.165, .16], [.125, .22], [.105, .3], [.105, 1.05], [.128, 1.09], [.128, 1.15], [.098, 1.2], [.086, 4.05], [.11, 4.08], [.11, 4.14], [.09, 4.18], [.105, 4.3], [.17, 4.5], [.21, 4.6], [.21, UNDER]], 20), ring = lathe([[.1, 4.06], [.122, 4.08], [.122, 4.12], [.1, 4.14]], 20), low = lathe([[.12, 1.07], [.137, 1.09], [.137, 1.13], [.12, 1.15]], 20), leaf = new THREE.TorusGeometry(.05, .012, 5, 12, 4.6);
    for (const [x, z] of COLS) { add('iron', shaft, at(x, 0, z), 1); for (const g of [ring, low]) add('brass', g, at(x, 0, z)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; add('iron', leaf, at(x + Math.sin(a) * .15, 4.42, z + Math.cos(a) * .15, a + Math.PI / 2)); } shade(x, z, .2, .62, .18);
      const a = Math.atan2(Math.max(C - 2.6, Math.min(C + 2.6, x)) - x, Math.max(ZS, Math.min(-1066.6, z)) - z), M = at(x, 3.05, z, a); add('brass', new THREE.CylinderGeometry(.106, .106, .12, 20), M); add('brass', tube([[0, -.02, .09], [0, -.10, .16], [0, -.09, .25], [0, .0, .27]], .009, 14, 6), M); add('brass', lathe([[.001, -.01], [.026, 0], [.02, .02], [.01, .05]], 14), at(x + Math.sin(a) * .27, 3.05, z + Math.cos(a) * .27)); glow(lathe([[.088, -.03], [.050, .11]], 26), at(x + Math.sin(a) * .27, 3.05, z + Math.cos(a) * .27), 3.5); } }   // and on each, a lamp on a bracket: its light is in CLUB_GLSL

  // ---------- the audience's way in, under the balcony: a frame of dark wood, its curtains drawn ----------
  for (const s of [0, 1]) { const x = WAY[s], o = s ? 1 : -1; block('wood', x, x + o * .5, 0, 5.0, ZV + .14, ZI, .02); } block('wood', WAY[0], WAY[1], WAY[2], 5.0, ZV + .14, ZI, .02);

  // ---------- behind the stage (owner, 2026-12-23: "it should open to the curtain side"): from the dock a frame with the name over it, two steps, and a passage of black-painted
  // brick between hanging legs of velvet, to the back of the curtain and the gap in it ----------
  { const [x0, x1] = BX, z0 = -1093.4, dock = [0, 0, -1];
    for (const [x, n] of [[x0, 1], [x1, -1]]) { wall(x, z0, x, QUAY, 0, 9.2, [n, 0, 0], 0, 'brick'); seam([[x, z0], [x, ZB]], .8, .3); }
    wall(C - 6.6, z0, x0, z0, STAGE, 9.2, [0, 0, 1], 0, 'brick'); wall(x1, z0, C + 6.4, z0, STAGE, 9.2, [0, 0, 1], 0, 'brick'); wall(x0, ZB, x1, ZB, BTOP, 9.2, [0, 0, 1], 0, 'brick'); flat('plaster', [[x0, -1093.9], [x1, -1093.9], [x1, ZB], [x0, ZB]], 9.2, -1);
    flat('floor', [[x0, -1093.9], [x1, -1093.9], [x1, SILL], [x0, SILL]], STAGE, 1); flat('floor', [[x0, SILL + .1], [x1, SILL + .1], [x1, SILL - .45], [x0, SILL - .45]], .3, 1); block('wood', x0, x1, -.1, .003, QUAY, SILL, .002);
    for (const [z, y] of [[SILL, .6], [SILL - .45, .3]]) block('wood', x0, x1, y - .3, y - .002, z - .012, z + .02, .006);
    for (const [x, o] of [[x0, -1], [x1, 1]]) { block('wood', x + o * -.03, x + o * .42, 0, BTOP + .1, QUAY - .16, QUAY + .5, .02); block('wood', x + o * -.06, x + o * .46, 0, .36, QUAY - .21, QUAY + .5, .015); block('iron', x + o * -.045, x + o * -.028, .7, 2.3, QUAY - .1, QUAY + .4, .004); }
    block('wood', x0 - .42, x1 + .42, BTOP, BTOP + .42, QUAY - .16, ZB + .1, .02); block('wood', x0 - .56, x1 + .56, BTOP + .42, BTOP + .56, QUAY - .28, QUAY, .02);
    block('wood', DX - 4.1, DX + 4.1, 8.36, 9.16, QUAY - .10, QUAY, .02); for (const y of [8.48, 9.04]) sweep('brass', line([[DX - 3.98, y, QUAY - .1], [DX + 3.98, y, QUAY - .1]], dock), round(.012, 6));
    for (const x of [DX - 2.7, DX, DX + 2.7]) { add('brass', tube([[0, 9.16, .02], [0, 9.40, .06], [0, 9.48, .2], [0, 9.40, .34]], .012, 14, 6), at(x, 0, QUAY - .1, Math.PI)); add('brass', lathe([[.012, .1], [.03, .09], [.085, .02], [.10, 0]], 18), at(x, 9.30, QUAY - .44, 0, -.35)); glow(new THREE.SphereGeometry(.035, 10, 8), at(x, 9.32, QUAY - .435), 7); }
    // four lamps on the boards, their backs to you, raking up the curtain
    for (let i = 0; i < 4; i++) { const x = DX + (i - 1.5) * 3.1, z = BACK - 1.12; add('iron', new THREE.CylinderGeometry(.15, .15, .34, 16, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), at(x, STAGE + .17, z)); block('iron', x - .19, x + .19, STAGE, STAGE + .03, z - .12, z + .10, .006); glow(new THREE.CylinderGeometry(.016, .016, .22, 8).rotateZ(Math.PI / 2), at(x, STAGE + .20, z + .02), 7); shade(x, z, .16, .34, .3); }
    // the lamp nobody turns off: a bulb in a cage on an iron stand
    { const [x, z] = GHOST, y = STAGE, cage = []; add('iron', lathe([[.001, 0], [.21, 0], [.215, .012], [.19, .03], [.05, .05], [.026, .09], [.016, .12], [.016, 1.50], [.03, 1.51], [.034, 1.57], [.001, 1.58]], 28), at(x, y, z)); add('brass', new THREE.CylinderGeometry(.024, .026, .07, 14), at(x, y + 1.60, z)); glow(new THREE.SphereGeometry(.047, 16, 12).scale(1, 1.25, 1), at(x, y + 1.70, z), 7);
      for (let i = 0; i < 6; i++) add('iron', tube([[.03, 1.57, 0], [.085, 1.63, 0], [.092, 1.72, 0], [.055, 1.82, 0], [0, 1.845, 0]], .0028, 16, 5), at(x, y, z, i * Math.PI / 3)); for (const [r, h] of [[.090, 1.68], [.078, 1.77]]) add('iron', new THREE.TorusGeometry(r, .0026, 5, 28).rotateX(Math.PI / 2), at(x, y + h, z)); shade(x, z, .19, .42, .35);
      add('cloth', tube([[x, y + .03, z - .2], [x - .3, y + .009, z - .55], [x - .9, y + .009, z - .3], [x - 1.25, y + .009, z + .3], [x - 1.6, y + .01, z + .9]], .008, 60, 6), at(0, 0, 0), 0, .8); }
    // the fly rail along one wall: a beam of iron pins, ropes made fast to them and going up out of sight, coils, bags of sand
    { const z = i => -1095.9 - i * .40, x = x0 + .16; block('wood', x - .08, x + .08, 1.66, 1.80, -1095.6, -1099.55, .015); block('wood', x - .08, x + .08, 4.5, 4.62, -1095.6, -1099.55, .015); for (const w of [-1095.7, -1097.6, -1099.45]) block('iron', x - .12, x + .02, .6, 4.62, w - .035, w + .035, .006);
      const pin = lathe([[.001, -.17], [.011, -.16], [.011, .03], [.02, .04], [.022, .10], [.017, .17], [.001, .18]], 12), coil = new THREE.TorusGeometry(.105, .030, 7, 26).scale(1, 1.75, .8), bag = lathe([[.001, 0], [.12, .01], [.155, .08], [.15, .19], [.085, .30], [.03, .34], [.035, .40], [.001, .41]], 18);
      for (let i = 0; i < 9; i++) { const w = z(i), l = .05 * Math.sin(i * 2.3); add('iron', pin, at(x + .02, 1.80, w)); add('cloth', tube([[x + .045, 1.70, w], [x + .05, 2.2, w + l * .2], [x + .03, 4.6, w + l], [x + .02, 9.2, w + l * 1.2]], .0105, 26, 6), at(0, 0, 0), 0, .8); if (i % 4 !== 2) add('cloth', coil, at(x + .10, 1.50 - .02 * (i % 3), w, Math.PI / 2 + .12 * Math.sin(i * 5), 0, .06 * Math.sin(i * 3)), 0, .8); if (i % 3 === 1) add('cloth', bag, at(x + .02, 2.62 + .5 * (i % 2), w + l * .4, i), 0, .75); }
      for (const [a, b, q] of [[.42, -1096.6, .4], [.50, -1097.0, 1.9], [.36, -1099.0, 3.1]]) { add('cloth', bag, at(x0 + a, STAGE, b, q, 0, .1), 0, .75); shade(x0 + a, b, .14, .30, .3); } }
    // painted scenery with its face to the other wall: canvas on frames of timber, leaning
    [[2.5, 5.3, -1096.9, .60, .10], [2.2, 4.6, -1097.7, .86, .13], [1.7, 5.0, -1098.7, .74, .11]].forEach(([w, h, z, d, lean], i) => { const M = at(x1 - d, STAGE + .01, z, -Math.PI / 2 + .03 * (i - 1), -lean), on = (kind, g, x, y, q, rz = 0, ax = 0, sd) => add(kind, g, new THREE.Matrix4().multiplyMatrices(M, at(x, y, q, 0, 0, rz)), ax, sd), t = .075;
      on('cloth', box(w, h, .006, .001), 0, h / 2, -.02, 0, 0, .21); for (const s of [-1, 1]) { on('wood', box(t, h, .024, .003), s * (w - t) / 2, h / 2, 0, 0, 1); const l = Math.hypot(.62, .62); for (const e of [0, 1]) on('wood', box(l, t * .8, .022, .003), s * (w / 2 - .33), e ? h - .33 : .33, .018, (e ? 1 : -1) * s * -Math.PI / 4); }
      for (const y of [t / 2, h * .36, h * .68, h - t / 2]) on('wood', box(w - 2 * t, t, .024, .003), 0, y, 0); for (const y of [.36, .68]) for (const s of [-1, 1]) on('iron', box(.16, .12, .004, .001), s * (w / 2 - .12), h * y, .015); });
    seam([[x1 - .74, -1095.7], [x1 - .8, -1099.6]], .7, .35);
    // two travelling cases, one on the other, and a smaller one by them
    const trunk = (x, z, y, ry, w, h, d) => { const M = at(x, y, z, ry), on = (kind, g, a, b, c, ax = 0) => add(kind, g, new THREE.Matrix4().multiplyMatrices(M, at(a, b, c)), ax), e = .028; on('leather', box(w, h, d, .01), 0, h / 2, 0); on('wood', box(w + .012, .035, d + .012, .004), 0, h * .68, 0);
      for (const a of [-1, 1]) for (const b of [0, 1]) { on('iron', box(w + .01, e, .008, .002), 0, b ? h - e / 2 : e / 2, a * d / 2); on('iron', box(.008, e, d + .01, .002), a * w / 2, b ? h - e / 2 : e / 2, 0, 2); for (const c of [-1, 1]) on('brass', box(.075, .075, .075, .012), a * (w / 2 - .03), b ? h - .032 : .032, c * (d / 2 - .03)); } for (const a of [-1, 1]) for (const c of [-1, 1]) on('iron', box(e, h, e, .003), a * (w / 2 - .008), h / 2, c * (d / 2 - .008), 1);
      for (const a of [-.27, .27]) { on('brass', box(.07, .11, .014, .003), a * w, h * .68, d / 2 + .008); on('brass', box(.07, .11, .014, .003), a * w, h * .68, -d / 2 - .008); } };
    trunk(-3.55, -1102.2, STAGE, Math.PI / 2 + .05, 1.25, .62, .72); trunk(-3.50, -1102.12, STAGE + .62, Math.PI / 2 - .09, 1.05, .50, .62); trunk(-3.62, -1103.35, STAGE, Math.PI / 2 - .35, .62, .42, .46); shade(-3.55, -1102.2, .5, 1.0, .25); shade(-3.62, -1103.35, .26, .5, .3); }

  // ---------- velvet ----------
  // a curtain from x0 to x1 (x0 the side it is fastened to). tie: how far it is drawn in at that height. its folds deepen as it is gathered
  function drape({x0, x1, y0, y1, z, folds, depth, tie = null, hem = () => 0, nv = 10, seed = rnd()}){ const w = x1 - x0, ph = [...Array(6)].map(() => rnd() * 6.28);
    const in_ = y => !tie ? 1 : y > tie.y ? 1 - (1 - tie.k) * (1 - ss(tie.y, y1 - .3, y)) ** 1.6 : tie.k + (tie.low - tie.k) * ss(tie.y, y0, y);
    let fv = 0; skin('velvet', folds * 11, nv, (u, v) => { const y = y1 + (y0 + hem(u) - y1) * v, k = in_(y), a = u * folds * 6.283 + .5 * Math.sin(u * 9 + ph[0]) + .35 * Math.sin(u * 23 + ph[1]) + v * .5 * Math.sin(u * 14 + ph[2]);
        const s = Math.sin(a), fold = fv = s + .20 * Math.sin(2 * a + ph[3]) * (1 - s * s) + .12 * Math.sin(u * 31 + ph[5]), d = depth * (.62 + .38 * Math.sin(u * 17 + ph[4])) * (.45 + .55 * ss(0, .3, v)) * (1 + .7 * (1 - k)) * Math.min(1, 1.2 / folds ** .1);
        return [x0 + w * u * k + (1 - k) * .1 * Math.sin(a * .5) + w * .012 * Math.cos(a), y, z + d * fold]; }, (u, v) => [u * Math.abs(w) * 1.5, (1 - v) * (y1 - y0), fv], {seed, flip: w > 0}); }
  const tassel = (x, y, z, s) => { add('brass', tube([[-s * .42, .16, .06], [0, -.06, .2], [s * .40, .10, .1]], .017, 16, 6), at(x, y, z)); const c = lathe([[.001, .06], [.02, .05], [.03, .02], [.02, 0], [.034, -.02], [.04, -.16], [.001, -.165]], 12); for (const d of [0, .07]) { add('brass', tube([[0, 0, 0], [.01, -.14, .01], [d * .5, -.30 - d, .02]], .008, 8, 5), at(x + d, y - .02, z + .19)); add('brass', c, at(x + d * 1.5, y - .38 - d, z + .21)); } };
  // behind the band, in two halves that meet at the top and part from a man's height down, as if somebody had just gone through; fastened inside the stage's walls, not through them (owner, 2026-12-23: "curtains have a small gap in it")
  for (const [x0, x1, n] of [[C - HALF - .4, DX - .03, 13], [C + HALF + .3, DX + .03, 12]]) { const k = 1 - (GW - .03) / Math.abs(x1 - x0); drape({x0, x1, y0: STAGE + .02, y1: 8.4, z: BACK, folds: n, depth: .155, tie: {y: 2.7, k, low: k}, nv: 16}); }
  for (const z of [-1095.1, -1100.1, -1104.9]) for (const [x0, o] of [[BX[0] + .04, 1], [BX[1] - .04, -1]]) drape({x0, x1: x0 + o * 1.4, y0: STAGE + .02, y1: 9.15, z, folds: 5, depth: .13, nv: 8});   // the legs down the passage
  for (const s of [-1, 1]) { const x = C + s * (HALF + .2); drape({x0: x, x1: x - s * 3.7, y0: STAGE + .015, y1: 7.9, z: ZS - 1.0, folds: 15, depth: .19, tie: {y: 2.75, k: .30, low: .40}, nv: 26}); tassel(x - s * .62, 2.75, ZS - .80, s);
    drape({x0: x, x1: x - s * 1.5, y0: STAGE + .015, y1: 8.2, z: s < 0 ? -1088.8 : -1087.4, folds: 7, depth: .16, nv: 8}); }   // and a pair of legs behind them; the left one hangs behind the piano's bench, it used to cut through it
  drape({x0: C - HALF - .1, x1: C + HALF + .1, y0: 5.0, y1: 7.9, z: ZS - .62, folds: 34, depth: .13, nv: 8, hem: u => .95 * Math.abs(Math.sin(u * Math.PI * 5)) ** .8 * -1 + .55});
  skin('brass', 300, 2, (u, v) => { const x = C - HALF - .1 + (2 * HALF + .2) * u, y = 5.0 - .95 * Math.abs(Math.sin(u * Math.PI * 5)) ** .8 + .55; return [x, y - .11 * v, ZS - .60 + .10 * Math.sin(u * 34 * 6.283) + .012 * Math.sin(u * 2400)]; }, (u, v) => [u * 60, v * .1, 0], {flip: false});   // its fringe
  for (const [x0, x1, n, z] of [[WAY[0] + .02, -2.7, 28, .62], [WAY[1] - .02, -3.1, 28, .74]]) drape({x0, x1, y0: .02, y1: WAY[2] - .02, z: ZV - z, folds: n, depth: .13, nv: 9});   // drawn across the audience's way in, one half over the other
  drape({x0: WAY[0], x1: WAY[1], y0: 3.98, y1: WAY[2] - .01, z: ZV - .52, folds: 74, depth: .055, nv: 5, hem: u => -.12 * Math.abs(Math.sin(u * Math.PI * 7))});

  // ---------- the stage ----------
  const A = [...Array(41)].map((_, i) => { const x = C - 6.4 + 12.8 * i / 40, z = apron(x), g = -3.3 * (x - C) / 6.4 ** 2, l = Math.hypot(g, 1); return {p: V3(x, 0, z), n: V3(-g / l, 0, 1 / l), b: V3(0, 1, 0)}; });
  flat('floor', [...A.map(q => [q.p.x, q.p.z]), [C + 6.4, ZS], [C + 6.4, -1094], [C - 6.6, -1094], [C - 6.6, ZS]], STAGE, 1);
  sweep('wood', A, [[0, 0], [0, .06], [.0, .30], [.0, .50], [.03, .52], [.045, .55], [.045, .585], [.03, STAGE], [-.03, STAGE + .001]]); sweep('brass', A, round(.011, 6).map(([a, y]) => [a + .046, y + .568]));
  { const out = A.map(q => ({...q, p: q.p.clone().addScaledVector(q.n, .42)})); flat('floor', [...out.map(q => [q.p.x, q.p.z]), ...[...A].reverse().map(q => [q.p.x, q.p.z])], .3, 1); sweep('wood', out, [[0, 0], [0, .26], [.012, .275], [.012, .292], [0, .3]]); seam(out.map(q => [q.p.x + q.n.x * .05, q.p.z + q.n.z * .05]), .62, .22); seam(A.map(q => [q.p.x + q.n.x * .07, q.p.z + q.n.z * .07]), .2, .35); }   // the step along it
  wall(C - 6.6, ZS, C - 6.6, -1094, STAGE, H, [1, 0, 0], 0, 'plaster'); wall(C + 6.35, ZS, C + 6.35, -1094, STAGE, H, [-1, 0, 0], 0, 'plaster'); flat('plaster', [[C - 6.6, ZS], [C + 6.4, ZS], [C + 6.4, -1094], [C - 6.6, -1094]], 9.2, -1);
  // its frame: a deep moulding of dark wood with a brass bead inside it, on two plinths
  { const x0 = C - HALF, x1 = C + HALF, y1 = 7.45, r = .5, P = [], b = V3(0, 0, 1), put = (x, y, nx, ny) => P.push({p: V3(x, y, ZS), n: V3(nx, ny, 0), b}); put(x0, .02, -1, 0); put(x0, y1 - r, -1, 0); for (let i = 1; i <= 8; i++) { const t = Math.PI - i / 8 * Math.PI / 2; put(x0 + r + Math.cos(t) * r, y1 - r + Math.sin(t) * r, Math.cos(t), Math.sin(t)); }
    for (let i = 0; i <= 8; i++) { const t = Math.PI / 2 - i / 8 * Math.PI / 2; put(x1 - r + Math.cos(t) * r, y1 - r + Math.sin(t) * r, Math.cos(t), Math.sin(t)); } put(x1, .02, 1, 0);
    sweep('wood', P, [[0, -.3], [0, .05], [.05, .09], [.09, .07], [.12, .07], [.2, .16], [.24, .17], [.34, .17], [.38, .12], [.40, .12], [.44, .15], [.47, .15], [.47, 0]]); sweep('brass', P, round(.018, 8).map(([a, z]) => [a + .105, z + .085])); sweep('brass', P, round(.012, 6).map(([a, z]) => [a + .39, z + .13])); }
  for (const s of [-1, 1]) block('wood', C + s * (HALF - .03), C + s * (HALF + .5), 0, 1.15, ZS - .28, ZS + .24, .025);
  // footlights under brass shells, along the edge
  { const shell = new THREE.SphereGeometry(.125, 20, 10, 0, Math.PI, .25, Math.PI / 2 - .25).rotateX(-.2), lampG = new THREE.SphereGeometry(.026, 10, 8), plinth = box(.27, .016, .15, .005); for (let i = 1; i < 14; i++) { const x = C - 5.3 + 10.6 * i / 14; if (Math.abs(x - C) < .5) continue; const z = apron(x) - .13; add('brass', shell, at(x, STAGE, z, 0)); glow(lampG, at(x, STAGE + .045, z - .035), 2); add('brass', plinth, at(x, STAGE + .008, z + .01)); shade(x, z, .11, .2, .4); } }
  // the two lanterns: the microphone's on the balcony's front, the piano's on a bar over the stage. a barrel, a yoke, shutters, a lens
  const lantern = (p, t, group) => { const d = V3(...t).sub(V3(...p)).normalize(), M = new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), d), V3(1, 1, 1)); add('iron', new THREE.CylinderGeometry(.085, .085, .42, 18).rotateX(Math.PI / 2).translate(0, 0, -.24), M); add('iron', new THREE.CylinderGeometry(.11, .085, .10, 18).rotateX(Math.PI / 2), M); add('iron', new THREE.TorusGeometry(.13, .009, 5, 18, Math.PI).rotateZ(0).translate(0, 0, -.24), M);
    for (const s of [-1, 1]) add('iron', new THREE.BoxGeometry(.2, .14, .003).translate(0, s * .14, .10), M); glow(new THREE.CircleGeometry(.082, 20).translate(0, 0, .052), M, group); };

  // ---------- the stairs: they sweep out into the room at the foot, run up along the wall, and end on the landing ----------
  const STEPS = 29, RISE = DECK / STEPS, way = [[4.3, -1088.4], [5.55, -1090.1], [5.78, -1092.5]], stair = (() => { const P = [], bz = t => [0, 1].map(k => (1 - t) ** 2 * way[0][k] + 2 * t * (1 - t) * way[1][k] + t * t * way[2][k]);
    for (let i = 0; i <= 40; i++) P.push(bz(i / 40)); for (let i = 1; i <= 20; i++) P.push([5.78, -1092.5 + (LOBBY + 1092.5) * i / 20]);
    const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L[L.length - 1];
    return i => { const s = i / (STEPS - 1) * T; let j = 1; while (j < L.length - 1 && L[j] < s) j++; const t = (s - L[j - 1]) / (L[j] - L[j - 1]), a = P[j - 1], b = P[j], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), x = a[0] + dx * t, z = a[1] + dz * t, hw = 1.16 + .85 * (1 - ss(0, 6, i)) ** 2;
      const R = [Math.min(XR - .02, x - dz / l * hw), z + dx / l * hw]; return {l: V3(x + dz / l * hw, 0, z - dx / l * hw), r: V3(R[0], 0, R[1]), c: V3(x, 0, z), d: V3(dx / l, 0, dz / l)}; }; })();
  { const quad = (kind, a, b, c, d, n, u) => raw(kind, [a, b, c, d].flatMap(p => [p.x, p.y, p.z]), [...n, ...n, ...n, ...n], u, [0, 1, 2, 0, 2, 3]), y = (p, h) => p.clone().setY(h), mid = (q, w) => [q.c.clone().lerp(q.l, w), q.c.clone().lerp(q.r, w)];
    for (let i = 0; i < STEPS; i++) { const a = stair(i), b = stair(Math.min(i + 1, STEPS - 1)), h0 = i * RISE, h1 = (i + 1) * RISE, wl = a.l.distanceTo(a.r), dep = a.c.distanceTo(b.c), n = [-a.d.x, 0, -a.d.z], nose = q => q.clone().addScaledVector(a.d, -.025);
      quad('wood', y(a.l, h0), y(a.r, h0), y(a.r, h1), y(a.l, h1), n, [0, h0, 0, wl, h0, 0, wl, h1, 0, 0, h1, 0]);
      if (i < STEPS - 1) { quad('wood', y(nose(a.l), h1), y(nose(a.r), h1), y(b.r, h1), y(b.l, h1), [0, 1, 0], [0, 0, 0, wl, 0, 0, wl, dep, 0, 0, dep, 0]); quad('wood', y(nose(a.l), h1 - .03), y(nose(a.r), h1 - .03), y(nose(a.r), h1), y(nose(a.l), h1), n, [0, 0, 0, wl, 0, 0, wl, .03, 0, 0, .03, 0]);
        const [ml, mr] = mid(a, .62), [nl, nr] = mid(b, .62), up = p => p.setY(h1 + .009); quad('runner', up(nose(ml)), up(nose(mr)), up(nr), up(nl), [0, 1, 0], [-.68, 0, 0, .68, 0, 0, .68, dep, 0, -.68, dep, 0]);
        const e = -.034, fr = p => p.clone().addScaledVector(a.d, e); quad('runner', y(fr(ml), h0 + .009), y(fr(mr), h0 + .009), y(fr(mr), h1 + .009), y(fr(ml), h1 + .009), n, [-.68, 0, 0, .68, 0, 0, .68, RISE, 0, -.68, RISE, 0]);
        add('brass', new THREE.CylinderGeometry(.007, .007, ml.distanceTo(mr) + .1, 6).rotateZ(Math.PI / 2), at((ml.x + mr.x) / 2 - a.d.x * .045, h0 + .02, (ml.z + mr.z) / 2 - a.d.z * .045, Math.atan2(-a.d.x, -a.d.z)));   // the rod that holds it
        glow(new THREE.BoxGeometry(.10, .018, .012), at(a.l.x + (a.r.x - a.l.x) * .06 - a.d.x * .006, h0 + RISE * .55, a.l.z + (a.r.z - a.l.z) * .06 - a.d.z * .006, Math.atan2(-a.d.x, -a.d.z)), 6); } }
    // the closed side: panels below, a string that follows the steps, balusters and a rail
    const S = [...Array(STEPS)].map((_, i) => { const q = stair(i); return {p: q.l.clone().setY(i * RISE + .06), n: V3(q.d.z, 0, -q.d.x), b: V3(0, 1, 0)}; }); let s = 0;
    for (let i = 1; i < STEPS; i++) { const a = S[i - 1], b = S[i], l = Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z), n = [a.n.x, 0, a.n.z]; raw('wood', [a.p.x, 0, a.p.z, b.p.x, 0, b.p.z, b.p.x, b.p.y + .1, b.p.z, a.p.x, a.p.y + .1, a.p.z], [...n, ...n, ...n, ...n], [0, s, 0, 0, s + l, 0, b.p.y, s + l, 0, a.p.y, s, 0], [0, 1, 2, 0, 2, 3], .37); s += l; }
    sweep('wood', S, [[-.05, .26], [.05, .26], [.05, .24], [.03, .21], [.03, -.02], [.05, -.05], [.0, -.07]].reverse()); sweep('brass', S, round(.011, 6).map(([a, h]) => [a + .034, h + .0]));
    const R = S.map(q => ({...q, p: q.p.clone().setY(q.p.y + 1.02)})); sweep('wood', R, [[-.03, 0], [.03, 0], [.036, .02], [.03, .05], [.012, .063], [-.012, .063], [-.03, .05], [-.036, .02], [-.03, 0]]);
    for (let i = 0; i < STEPS - 1; i++) for (const t of [.25, .75]) { const p = S[i].p.clone().lerp(S[i + 1].p, t), r = Math.atan2(S[i].n.x, S[i].n.z); if (i % 5 === 2 && t < .5) { for (const g of SCROLL) add('iron', g, at(p.x, p.y + .24, p.z, r)); } add('iron', new THREE.BoxGeometry(.013, .8, .013).translate(0, .62, 0), at(p.x, p.y, p.z, r)); add('iron', BAL[1], at(p.x, p.y + .24, p.z, r)); }
    const N = S[0], newel = lathe([[.10, 0], [.10, .10], [.075, .13], [.055, .2], [.05, .6], [.062, .66], [.045, .72], [.045, 1.02], [.07, 1.06], [.075, 1.14], [.03, 1.17]], 18); add('wood', newel, at(N.p.x - .04, 0, N.p.z + .1), 1); add('brass', new THREE.SphereGeometry(.07, 20, 14), at(N.p.x - .04, 1.24, N.p.z + .1));
    // a velvet rope across the foot of them
    const a0 = stair(0), p0 = a0.l.clone().addScaledVector(a0.d, -.42), p1 = a0.r.clone().addScaledVector(a0.d, -.42), post = lathe([[.15, 0], [.15, .012], [.13, .03], [.03, .05], [.017, .08], [.017, .92], [.03, .94], [.03, .97], [.017, .98], [.036, 1.0], [.036, 1.03], [.001, 1.05]], 18); for (const p of [p0, p1]) add('brass', post, at(p.x, 0, p.z)); const m = p0.clone().lerp(p1, .5);
    add('velvet', tube([[p0.x, .93, p0.z], [p0.x + (m.x - p0.x) * .5, .72, p0.z + (m.z - p0.z) * .5], [m.x, .645, m.z], [p1.x + (m.x - p1.x) * .5, .72, p1.z + (m.z - p1.z) * .5], [p1.x, .93, p1.z]], .02, 32, 8), at(0, 0, 0)); }

  // ---------- the Vault's door, under the landing ----------
  for (const s of [-1, 1]) { block('wood', s * 1.45, s * 1.85, .6, 4.62, ZB - .3, ZB + .13, .02); block('wood', s * 1.42, s * 1.88, .6, .95, ZB, ZB + .17, .015); block('iron', s * 1.40, s * 1.47, .6, 4.4, ZB - .45, ZB + .15, .008); } block('wood', -1.92, 1.92, 4.4, 4.66, ZB - .3, ZB + .2, .02); block('iron', -1.47, 1.47, 4.34, 4.41, ZB - .45, ZB + .16, .008);
  glow(box(2.5, .022, .05, .004), at(0, 4.325, ZB - .30), 6);   // a slot of light in its head: a glimmer until the riff is fixed
  add('brass', new THREE.CylinderGeometry(.008, .008, .62, 6), at(.2, UNDER - .31, -1103.6)); add('brass', lathe([[.001, .2], [.03, .19], [.05, .15], [.13, .1], [.135, .08], [.12, .07]], 20), at(.2, 3.98, -1103.6)); glow(lathe([[.05, .0], [.10, .03], [.115, .12], [.10, .22], [.06, .25]], 20), at(.2, 3.83, -1103.6), 6); add('brass', lathe([[.001, -.05], [.02, -.04], [.05, 0], [.06, .02]], 14), at(.2, 3.8, -1103.6));

  // ---------- furniture ----------
  const TABLE = [['burl', lathe([[.001, TOP], [.2, TOP], [.425, TOP]], 48)], ['brass', lathe([[.424, TOP], [.4245, TOP + .0008], [.431, TOP + .0008], [.432, TOP]], 48)], ['wood', lathe([[.431, TOP], [.452, TOP - .003], [.460, TOP - .013], [.456, TOP - .024], [.435, TOP - .031], [.40, TOP - .034], [.12, TOP - .036]], 48)],
    ['wood', lathe([[.12, TOP - .036], [.10, TOP - .06], [.045, TOP - .09], [.036, TOP - .13], [.05, TOP - .19], [.066, TOP - .28], [.055, TOP - .38], [.036, TOP - .46], [.036, TOP - .5], [.055, TOP - .53], [.055, TOP - .56], [.045, .14]], 20), 1], ['iron', lathe([[.045, .14], [.07, .12], [.10, .07], [.21, .038], [.25, .03], [.26, .012], [.26, 0]], 30)], ['brass', lathe([[.056, .14], [.062, .15], [.062, .165], [.05, .175]], 20)]];
  const PLEAT = lathe([[.128, 0], [.066, .135]], 40), LAMP = [['brass', lathe([[.001, .0], [.072, .0], [.075, .006], [.070, .013], [.045, .021], [.020, .028], [.013, .04], [.017, .05], [.017, .056], [.008, .064], [.0065, .19], [.013, .195], [.015, .24], [.008, .25], [.003, .375], [.009, .382], [.010, .392], [.001, .402]], 22)], ['brass', new THREE.TorusGeometry(.128, .0022, 4, 40).rotateX(Math.PI / 2).translate(0, .235, 0)], ['brass', new THREE.TorusGeometry(.066, .0020, 4, 28).rotateX(Math.PI / 2).translate(0, .37, 0)]];
  const lampAt = (x, y, z, g = 1) => { for (const [kd, geo] of LAMP) add(kd, geo, at(x, y, z)); glow(PLEAT, at(x, y + .235, z), g + .5); glow(new THREE.SphereGeometry(.026, 10, 8), at(x, y + .275, z), g); };
  const tableAt = (x, z) => { const r = rnd() * 6.28, sd = rnd(); for (const [kd, geo, ax] of TABLE) add(kd, geo, at(x, 0, z, r), ax || 0, kd === 'burl' ? sd : undefined); lampAt(x, TOP, z);
    shade(x, z, .255, .50, .16); shade(x, z, .2, .85, .72); const t = (TOP - .02) / (CHAND[1] - TOP); shade(x + (x - CHAND[0]) * t, z + (z - CHAND[2]) * t, .30, .66, .22, true); return r; };   // its foot, what is dark under it, and the shadow the chandelier throws
  // what is still on some of the tables: a tumbler with a finger left in it, on a napkin; a folded one; a card in a brass foot
  const TUMBLER = lathe([[.030, .010], [.034, .012], [.0385, .086], [.0365, .087], [.0325, .016], [.001, .015]], 24), DRINK = lathe([[.001, .016], [.0322, .016], [.0338, .040], [.001, .040]], 22), FOLD = new THREE.BufferGeometry();
  { const P = [], I = [], w = .062; for (const [y, k] of [[.0, 1], [.0016, .96], [.0075, .92]]) { const b = P.length / 3; P.push(-w * k, y, -w * k, w * k, y + (y ? .001 : 0), -w * k, w * k, y + (y ? .004 : 0), w * k, -w * k, y, w * k); I.push(b, b + 2, b + 1, b, b + 3, b + 2); } FOLD.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); FOLD.setIndex(I); FOLD.computeVertexNormals(); }
  const foot = lathe([[.034, 0], [.034, .004], [.026, .009], [.006, .013], [.005, .05]], 20), clip = box(.05, .012, .012, .003), card = box(.088, .125, .0016, .0005);
  const dress = (x, z, r, i) => { const on = (a, d, y, ry = 0, rx = 0) => at(x + Math.sin(r + a) * d, TOP + .001 + y, z + Math.cos(r + a) * d, ry, rx), g = r * 3;
    add('cloth', FOLD, on(.5, .27, 0, g), 0, .2); if (i % 3 === 0) { add('glass', TUMBLER, on(.5, .27, 0, g), 0, .1); add('cloth', DRINK, on(.5, .27, 0, g), 0, .95); add('glass', TUMBLER, on(2.5, .25, -.009), 0, .1); } else add('glass', TUMBLER, on(3.4, .24, -.009), 0, .1);
    if (i % 2 === 0) { add('brass', foot, on(4.2, .20, 0)); add('brass', clip, on(4.2, .20, .052, g)); add('cloth', card, on(4.2, .20, .112, g, -.06), 0, .3); } };
  // bentwood: one bent rod is the back and its two legs, another inside it, a ring for the seat, a hoop round the legs
  const CHAIR = [tube([[-.175, 0, -.235], [-.165, .25, -.195], [-.168, .46, -.178], [-.190, .68, -.225], [-.155, .85, -.268], [0, .925, -.287], [.155, .85, -.268], [.190, .68, -.225], [.168, .46, -.178], [.165, .25, -.195], [.175, 0, -.235]], .0145, 44, 7), tube([[-.095, .455, -.180], [-.118, .62, -.212], [-.092, .76, -.243], [0, .822, -.258], [.092, .76, -.243], [.118, .62, -.212], [.095, .455, -.180]], .0105, 26, 6),
    ...[-1, 1].map(s => tube([[s * .150, .45, .135], [s * .162, .25, .160], [s * .182, 0, .200]], .0145, 10, 7)), new THREE.TorusGeometry(.200, .0175, 8, 36).rotateX(Math.PI / 2).translate(0, .455, 0), new THREE.TorusGeometry(.172, .0085, 6, 30).rotateX(Math.PI / 2).translate(0, .235, -.012), lathe([[.2, .455], [.185, .464], [.10, .4655], [.001, .466]], 30)];
  const chairAt = (x, z, r) => { const M = at(x, 0, z, r), sd = rnd(); CHAIR.forEach((g, i) => add(i === CHAIR.length - 1 ? 'leather' : 'wood', g, M, 0, sd)); shade(x, z, .08, .40, .60); const t = .46 / (CHAND[1] - .46); shade(x + (x - CHAND[0]) * t, z + (z - CHAND[2]) * t, .13, .33, .35, true);
    for (const [a, b] of [[-.175, -.235], [.175, -.235], [-.182, .2], [.182, .2]]) { _v.set(a, 0, b).applyMatrix4(M); shade(_v.x, _v.z, .018, .085, .12); } };
  // how a chair was left: pushed in, drawn up, or shoved back as somebody got up. [how far from the table's middle, turned by]
  const LEFT = [[.60, .06], [.74, .22], [.98, .75], [.66, -.18], [.58, 0], [.80, -.35], [.90, .95]];
  const SEATS = []; TABLES.forEach(([x, z, a], i) => { const r = tableAt(x, z), n = i % 4 === 1 ? 3 : 2;
    for (let j = 0; j < n; j++) { const [d, turn] = LEFT[(i * 3 + j * 2) % 7], b = a + [-1, 1, 3.0][j] * (.98 + .22 * (rnd() - .5)), cx = x + Math.sin(b) * d, cz = z + Math.cos(b) * d; chairAt(cx, cz, Math.atan2(x - cx, z - cz) + turn * (j % 2 ? -1 : 1) + .12 * (rnd() - .5)); SEATS.push([cx, cz]); }
    if (i % 3 !== 2) dress(x, z, r, i); });
  // the booths: a bow of seat and buttoned back, fluted, in oxblood leather, on a plinth, with a wooden cap
  const SEAT = [[.735, .13], [.72, .28], [.70, .36], [.71, .42], [.75, .462], [.86, .478], [1.02, .468], [1.13, .455], [1.165, .47]], REST = [[1.165, .47], [1.16, .56], [1.185, .72], [1.215, .92], [1.225, 1.04], [1.245, 1.095], [1.28, 1.115]];
  const bow = (kd, prof, a0, a1, M, flute, nu, seed) => { const L = [0]; for (let i = 1; i < prof.length; i++) L.push(L[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1])); const n = prof.length - 1;
    skin(kd, nu, n, (u, v) => { const j = Math.round(v * n), a = a0 + (a1 - a0) * u, r = prof[j][0] + flute * (j && j < n ? 1 : .3) * (1 - Math.abs(Math.cos(u * 17 * Math.PI)) ** .55); return [Math.cos(a) * r, prof[j][1], Math.sin(a) * r]; }, (u, v) => [u * (a1 - a0) * prof[0][0], L[Math.round(v * n)], 0], {M, seed}); };
  for (const [x, z, s] of BOOTHS) { const M = at(x, 0, z, s > 0 ? 0 : Math.PI), a0 = 1.32, a1 = 2 * Math.PI - 1.32, sd = rnd(); tableAt(x + s * .05, z); { const arc = r => [...Array(25)].map((_, i) => { const t = a0 + (a1 - a0) * i / 24; _v.set(Math.cos(t) * r, 0, Math.sin(t) * r).applyMatrix4(M); return [_v.x, _v.z]; }); seam(arc(1.05), .95, .3); seam(arc(.74), .34, .3); }   // its plinth's shadow
    bow('leather', SEAT, a0, a1, M, 0, 60, sd); bow('leather', REST, a0, a1, M, .034, 170, sd); bow('wood', [[.77, 0], [.77, .13]], a0, a1, M, 0, 40, sd);
    bow('wood', [[1.265, 1.105], [1.265, 1.135], [1.285, 1.155], [1.35, 1.155], [1.37, 1.135], [1.37, 1.09], [1.35, 1.07], [1.35, 0]], a0, a1, M, 0, 50, sd);
    const end = [[.77, 0], [.77, .13], ...SEAT, ...REST.slice(1), [1.35, 1.115], [1.35, 0]], T = THREE.ShapeUtils.triangulateShape(end.map(p => new THREE.Vector2(...p)), []).flat(); for (const [a, d] of [[a0, 1], [a1, -1]]) { const P = [], N = [], U = []; for (const [r, y] of end) { _v.set(Math.cos(a) * r, y, Math.sin(a) * r).applyMatrix4(M); P.push(_v.x, _v.y, _v.z); _v.set(Math.sin(a) * d, 0, -Math.cos(a) * d).transformDirection(M); N.push(_v.x, _v.y, _v.z); U.push(y, r, 0); } raw('wood', P, N, U, T, sd); } }
  // the wall lamps: a plate, an arm, a cloth shade
  { const plate = box(.02, .24, .10, .008), arm = tube([[.01, -.03, 0], [.10, -.07, 0], [.19, -.05, 0], [.2, .0, 0]], .008, 14, 6), cup = lathe([[.001, -.01], [.026, 0], [.02, .02], [.01, .05]], 14), shade = lathe([[.098, -.03], [.056, .125]], 30);
    for (const [x, y, z, s] of SCONCES) { const M = at(x, y, z, s > 0 ? 0 : Math.PI); add('brass', plate, M); add('brass', arm, M); add('brass', cup, at(x + s * .2, y, z)); glow(shade.clone().scale(1, 1, 1), at(x + s * .2, y, z), 3.5); glow(new THREE.SphereGeometry(.022, 8, 6), at(x + s * .2, y + .04, z), 3); } }
  // old bills in dark frames either side of the booths' lamps (their faces are room.js's)
  for (const [s, z, w, h, t] of POSTERS) { const x = (s > 0 ? XL : XR) + s * .035, M = at(x, 2.32, z, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0, t); for (const e of [-1, 1]) { add('wood', box(2 * w + .09, .045, .035, .008), new THREE.Matrix4().multiplyMatrices(M, at(0, e * (h + .022), 0))); add('wood', box(.045, 2 * h, .035, .008), new THREE.Matrix4().multiplyMatrices(M, at(e * (w + .022), 0, 0)), 1); add('brass', box(2 * w, .006, .006, .002), new THREE.Matrix4().multiplyMatrices(M, at(0, e * (h - .003), .010))); add('brass', box(.006, 2 * h, .006, .002), new THREE.Matrix4().multiplyMatrices(M, at(e * (w - .003), 0, .010))); } }
  for (const i of [3, 7, 19, 29, 33, 37, 44]) { const q = EDGE[i]; if (q) lampAt(q.p.x - q.n.x * .75, DECK + .72, q.p.z - q.n.z * .75); }   // and a few on the tables upstairs, over the rail

  // ---------- the chandelier: two rings of candles under cloth caps, arms, a turned stem, strings of cut glass ----------
  { const [x, y, z] = CHAND, M = at(x, y, z); add('brass', lathe([[.001, -.62], [.03, -.6], [.055, -.55], [.03, -.5], [.05, -.46], [.13, -.38], [.16, -.30], [.12, -.22], [.05, -.16], [.045, .1], [.08, .16], [.11, .24], [.08, .32], [.04, .38], [.035, .9], [.07, .95], [.09, 1.02], [.05, 1.1], [.02, 1.16], [.001, 1.18]], 24), M);
    for (let i = 0; i < 20; i++) add('brass', new THREE.TorusGeometry(.038, .008, 5, 10).scale(.7, 1.15, 1), at(x, y + 1.24 + i * .105, z, i % 2 ? Math.PI / 2 : 0));
    const cap = lathe([[.072, 0], [.040, .085]], 18), cup = lathe([[.001, -.02], [.03, -.01], [.055, .015], [.058, .03], [.02, .032], [.014, .09]], 14);
    for (const [n, r, h, o] of [[16, 1.18, -.22, 0], [8, .66, .30, .2]]) { add('brass', new THREE.TorusGeometry(r - .02, .013, 6, 72).rotateX(Math.PI / 2), at(x, y + h - .03, z)); for (let i = 0; i < n; i++) { const a = o + i / n * Math.PI * 2, R = at(x, y + h, z, -a);
        if (i % 2 === 0 || n === 8) add('brass', tube([[.06, -.02 + (n === 8 ? -.2 : -.1), 0], [r * .45, n === 8 ? -.24 : -.26, 0], [r * .85, -.16, 0], [r, -.02, 0]], .0105, 18, 6), R); add('brass', cup, at(x + Math.cos(a) * r, y + h, z + Math.sin(a) * r)); glow(cap, at(x + Math.cos(a) * r, y + h + .10, z + Math.sin(a) * r), .5); glow(new THREE.SphereGeometry(.019, 8, 6), at(x + Math.cos(a) * r, y + h + .125, z + Math.sin(a) * r), 0); } }
    const bd = new THREE.OctahedronGeometry(.017); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; for (let j = 1; j < 12; j++) { const t = j / 12, r = .66 + (1.16 - .66) * t, h = .27 - .52 * t - .22 * Math.sin(t * Math.PI); add('brass', bd, at(x + Math.cos(a) * r, y + h, z + Math.sin(a) * r, a + j)); } add('brass', new THREE.OctahedronGeometry(.03).scale(.7, 1.6, .7), at(x + Math.cos(a) * 1.16, y - .34, z + Math.sin(a) * 1.16, a)); } }

  // ---------- the microphone: the one thing on the stage that matters. a big ribbon microphone of the forties: eight-sided, bevelled all round, woven wire in a frame of brass, a
  // plain band across its middle, hung in a fork on a stand with a heavy foot. its cord wanders over the boards to a small amplifier ----------
  { const [x, z] = MIC, y = STAGE, k = cfg.mic.size, q = V3(1, 1, 1).setScalar(k), B = 1.56, M = at(x, y, z), HM = at(x, y + B, z, 0, -.07).scale(q), W = .062, HH = .150, D = .046;   // B: its middle, over the stage
    add('brass', lathe([[.001, 0], [.165, 0], [.168, .008], [.160, .018], [.135, .024], [.130, .032], [.095, .038], [.045, .052], [.028, .075], [.024, .10], [.0135, .115], [.0135, .78], [.022, .79], [.024, .80], [.024, .85], [.020, .87], [.0095, .88], [.0095, B - k * .222], [.018, B - k * .220], [.021, B - k * .212], [.021, B - k * .196], [.012, B - k * .190]], 36), M);
    // its rings of eight corners, front to back: [how deep, how much of the outline]
    const OUT = [[-.040, 1], [.040, 1], [.062, .74], [.062, -.74], [.040, -1], [-.040, -1], [-.062, -.74], [-.062, .74]], RINGS = [[D, .74], [D * .52, 1], [-D * .52, 1], [-D, .74]], pt = (i, j) => { const [d, f] = RINGS[j], [a, b] = OUT[i % 8]; return V3(a * f, b * HH * (f + (1 - f) * .45), d); };
    const quad = (kind, P) => { const n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize(), c = P.reduce((s, p) => s.add(p), V3()).divideScalar(P.length); if (n.dot(c) < 0) n.negate(); const u = P[1].clone().sub(P[0]).normalize(), v = n.clone().cross(u), n2 = n.clone().transformDirection(HM); raw(kind, P.flatMap(p => { const w = p.clone().applyMatrix4(HM); return [w.x, w.y, w.z]; }), P.flatMap(() => [n2.x, n2.y, n2.z]), P.flatMap(p => [p.dot(u) * k, p.dot(v) * k, 0]), P.length === 4 ? [0, 1, 2, 0, 2, 3] : [...Array(P.length - 2)].flatMap((_, i) => [0, i + 1, i + 2])); };
    for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) quad('mesh', [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]); for (const j of [0, 3]) quad('mesh', [...Array(8)].map((_, i) => pt(i, j)));
    const rod = (a, b, r) => add('brass', new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), new THREE.Matrix4().multiplyMatrices(HM, new THREE.Matrix4().compose(a.clone().lerp(b, .5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()), V3(1, 1, 1)))), knob = new THREE.SphereGeometry(.0036, 8, 6);
    for (let i = 0; i < 8; i++) { for (let j = 0; j < 4; j++) { rod(pt(i, j), pt(i + 1, j), .0032); add('brass', knob, new THREE.Matrix4().multiplyMatrices(HM, new THREE.Matrix4().makeTranslation(...pt(i, j)))); } for (let j = 0; j < 3; j++) rod(pt(i, j), pt(i, j + 1), .0026); }
    const band = (h, y0, g, kind = 'brass') => add(kind, box((W + g) * 2, h, D * 1.04 + g, .012), new THREE.Matrix4().multiplyMatrices(HM, new THREE.Matrix4().makeTranslation(0, y0, 0))), face = (w, h, y0, kind, d = .003) => { for (const s of [-1, 1]) add(kind, box(w, h, .006, .002), new THREE.Matrix4().multiplyMatrices(HM, new THREE.Matrix4().makeTranslation(0, y0, s * (D + d)))); };
    band(.030, 0, .0035); face(.098, .030, 0, 'brass'); face(.050, .016, 0, 'iron', .0055); for (const h of [-.0125, .0125]) face(.090, .0022, h, 'brass', .006);   // the band, its plate, two beads
    for (const a of [-1, 0, 1]) for (const s of [-1, 1]) rod(V3(a * .021, HH * .74 - .004, s * (D + .0015)), V3(a * .021, .018, s * (D + .0015)), .0016), rod(V3(a * .021, -.018, s * (D + .0015)), V3(a * .021, -HH * .74 + .004, s * (D + .0015)), .0016);   // three wires down each face
    add('iron', box(.074, .042, .060, .012), new THREE.Matrix4().multiplyMatrices(HM, new THREE.Matrix4().makeTranslation(0, -HH - .016, 0))); add('brass', box(.080, .007, .066, .003), new THREE.Matrix4().multiplyMatrices(HM, new THREE.Matrix4().makeTranslation(0, -HH - .036, 0)));   // what is under it
    const F = at(x, y + B, z).scale(q); for (const s of [-1, 1]) { add('brass', tube([[0, -.196, 0], [s * .045, -.196, 0], [s * .078, -.176, 0], [s * .084, -.12, 0], [s * .084, -.01, 0]], .0062, 26, 8), F); add('brass', new THREE.CylinderGeometry(.015, .015, .012, 18).rotateZ(Math.PI / 2).translate(s * .088, 0, 0), F); add('brass', new THREE.CylinderGeometry(.0055, .0055, .026, 10).rotateZ(Math.PI / 2).translate(s * .074, 0, 0), F); }   // the fork, and the screws it hangs on
    // the cord: down the stand, then in loose loops over the boards
    const [wx, wz] = PLAN.WEDGE; add('cloth', tube([[x, y + B - k * .19, z - .020], [x + .035, y + 1.18, z - .03], [x + .022, y + .95, z - .026], [x - .024, y + .62, z - .022], [x + .022, y + .30, z - .026], [x + .05, y + .07, z - .10], [x + .10, y + .009, z - .24], [x + .42, y + .008, z - .46], [x + .86, y + .008, z - .22], [x + .98, y + .008, z + .16], [x + .70, y + .008, z + .26], [x + .60, y + .017, z - .02], [x + .96, y + .010, z - .44], [x + 1.42, y + .008, z - .62], [wx - .1, y + .008, wz - .52], [wx + .16, y + .008, wz - .24], [wx + .12, y + .14, wz + .03]], .0062, 260, 7), at(0, 0, 0), 0, .8);
    shade(x, z, .15, .30, .2); shade(wx, wz, .16, .42, .2); }

  const mapT = new THREE.CanvasTexture(mapC); mapT.flipY = false; mapT.anisotropy = 4;
  const LIT = {uLa: {value: LAMPS.map(l => new THREE.Vector4(...l))}, uK: {value: new THREE.Vector4()}, uJ: {value: new THREE.Vector4()}, uB: {value: 1}, uSv: {value: new THREE.Vector2(0, .04)}, uFm: {value: mapT}, uFl: {value: new THREE.Vector2(...cfg.floor)}}, LGLSL = CLUB_GLSL(LAMPS.length, LAMPS.findIndex(l => l[1] > 5), MIC).replace('__HX__', f(HX));
  // puts the club's light on a material of three's. surf: GLSL run on its surface first. mine: it has the pieces' own attribute
  function lit(m, key, surf = '', mine = false){ m.customProgramCacheKey = () => 'club_' + key; m.onBeforeCompile = s => { Object.assign(s.uniforms, LIT);
      s.vertexShader = `varying vec3 vWo;varying vec3 vPo;varying vec3 vNo;${mine ? 'attribute vec4 aU;varying vec4 vU;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        ${mine ? 'vU=aU;' : ''}vPo=position;vNo=normal;
        #ifdef USE_INSTANCING
        vWo=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        #else
        vWo=(modelMatrix*vec4(position,1.)).xyz;
        #endif`);
      s.fragmentShader = `varying vec3 vWo;varying vec3 vPo;varying vec3 vNo;${mine ? 'varying vec4 vU;' : ''}${mine ? 'uniform sampler2D uFm;uniform vec2 uFl;' : ''}\n${NOISE}${LGLSL}${WOODY}\n` + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 sheen=vec3(0.);${surf && `{vec3 W=vWo;float hg=0.;${surf}
        vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float dhx=dFdx(hg),dhy=dFdy(hg);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);normal=normalize(abs(det)*normal-sign(det)*(dhx*r1+dhy*r2));}`}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=club(vWo,inverseTransformDirection(normal,viewMatrix),normalize(cameraPosition-vWo),diffuseColor.rgb,clamp(roughnessFactor,.05,1.),metalnessFactor,sheen);`)
        .replace('#include <dithering_fragment>', m0 => m0 + (mine ? '\ngl_FragColor.a=smoothstep(.70,.18,roughnessFactor);' : '')); }; return m; }   // alpha: how much the page's reflections may show (none on carpet)
  // the lamps' own light, seen: a cloth shade is brightest round its bulb, a bulb white
  const GL = {value: new Float32Array(9)}, glowM = new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {uG: GL}, vertexShader: 'attribute vec4 aU;varying vec4 vU;void main(){vU=aU;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uG[9];varying vec4 vU;void main(){int i=int(floor(vU.w+.01));float g=uG[i],c=step(.25,fract(vU.w+.01)-.0);vec3 b=mix(vec3(1.,.46,.13),vec3(1.,.74,.42),clamp(g,0.,1.));
      float y=vU.y/.135,s=exp(-(y-.36)*(y-.36)*3.2);vec3 cloth=mix(vec3(1.,.27,.045),vec3(1.,.36,.075),clamp(g,0.,1.))*(.26+.95*s)*(.9+.1*sin(atan(vU.z,vU.x)*40.));gl_FragColor=vec4(mix(i==6?vec3(1.,.40,.10)*1.3:i==2?vec3(1.,.21,.028)*.8:b*3.2,cloth*.50,c)*g+vec3(.010,.006,.004),1.);}`});
  const MESH = {}, mesh = kind => { const b = BAG[kind], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(b.U, 4)); g.setIndex(b.I);
    const m = new THREE.Mesh(g, MAT[kind]); m.receiveShadow = true; m.castShadow = kind === 'brass' || kind === 'iron' || kind === 'mesh'; delete BAG[kind]; return m; };
  // all but what room.js still adds to
  const MAT = {};
  function finish(){ for (const kind in BAG) { MAT[kind] = kind === 'glow' ? glowM : lit(new THREE.MeshStandardMaterial({roughness: .5, metalness: 0, envMapIntensity: 0, side: kind === 'velvet' || kind === 'brass' || kind === 'cloth' ? THREE.DoubleSide : THREE.FrontSide, ...(kind === 'glass' ? {transparent: true, depthWrite: false, blending: THREE.AdditiveBlending} : {})}), kind, `vec3 q=vU.xyz;float sd=vU.w,px=max(length(dFdx(vWo)),length(dFdy(vWo)));${SURF[kind]}`, true); const m = MESH[kind] = mesh(kind); m.position.x = HX; scene.add(m); } memo.clear(); }
  // one half of the Vault's door as the club sees it, w by h about its own middle (vault.js slides it): planks between rails, two iron straps, a plate at its foot, a long brass handle. s: which half
  function leaf(s, w, h){ const G = new THREE.Group(), z = .15, x0 = -w / 2, n = 6;
    for (let i = 0; i < n; i++) block('wood', x0 + w * i / n + .004, x0 + w * (i + 1) / n - .004, -h / 2, h / 2, z - .01, z + .025, .007); for (const y of [-h / 2 + .13, 0, h / 2 - .13]) block('wood', x0, -x0, y - .13, y + .13, z + .025, z + .055, .01);
    for (const y of [-.95, .95]) { block('iron', x0, -x0, y - .045, y + .045, z + .02, z + .034, .004); for (let i = 0; i < n; i++) add('iron', new THREE.SphereGeometry(.016, 10, 6), at(x0 + w * (i + .5) / n, y, z + .034)); }
    block('brass', x0 + .05, -x0 - .05, -h / 2 + .02, -h / 2 + .24, z + .055, z + .059, .002); const hx = -s * (w / 2 - .17), hy = -.42;
    block('brass', hx - .045, hx + .045, hy - .42, hy + .42, z + .02, z + .062, .006); add('brass', tube([[hx, hy - .30, z + .05], [hx, hy - .30, z + .105], [hx, hy - .24, z + .13], [hx, hy + .24, z + .13], [hx, hy + .30, z + .105], [hx, hy + .30, z + .05]], .0125, 40, 10), at(0, 0, 0));
    for (const kind in BAG) G.add(mesh(kind)); memo.clear(); return G; }

  // ---------- where you can walk: round things as [dx, z, radius], with room for you in it ----------
  const ROUND = [...TABLES.map(([x, z]) => [x, z, .74]), ...SEATS.map(([x, z]) => [x, z, .46]), ...BOOTHS.map(([x, z, s]) => [x - s * .1, z, 1.62]), ...COLS.map(([x, z]) => [x, z, .46]), [MIC[0], MIC[1], .46], [PLAN.WEDGE[0], PLAN.WEDGE[1], .52]];
  const treads = [...Array(STEPS)].map((_, i) => stair(i));
  // on the stairs, or against them
  const onStairs = (dx, z) => dx > 2 && z < -1086.6 && z > LOBBY - .4 && treads.some(q => { const ex = q.r.x - q.l.x, ez = q.r.z - q.l.z, t = Math.max(0, Math.min(1, ((dx - q.l.x) * ex + (z - q.l.z) * ez) / (ex * ex + ez * ez))); return Math.hypot(dx - q.l.x - ex * t, z - q.l.z - ez * t) < (q === treads[0] ? .85 : .42); });
  return {lit, finish, leaf, add, at, block, box, lathe, lantern, glow, shade, LIT, GL, LAMPS, TABLES, LANES, ROUND, onStairs, MESH};
}
