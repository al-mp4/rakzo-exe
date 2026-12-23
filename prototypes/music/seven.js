// THE FIRST NUMBER (owner, 2026-12-21: a big 7 on the floor; 2026-12-23: "just like a projector"). when the riff is right a projector over the dance floor comes on: a soft blot of
// light, drawn sharp by hand, and it is a seven, seven metres long, lying on the parquet with its foot to the stage. the light itself is worked out on the floor's own surface, so
// the wood's grain and gloss are in it (seven() and uSv in club.js). here: the lamp's time, its beam in the smoke, and where to look
import {PLAN} from './club.js';

// EVERY TIME, in seconds: [from, how long]. on: the lamp warms; focus: from a blot to a figure; dim: it settles lower, and stays
export const PROJECTOR = {on: [.4, .9], focus: [.9, 2.2], dim: [16, 8], level: 15, rest: .72, blur: [1.5, .035], beam: .020};   // blur: metres out of focus, at first and at last

// lens: where the projector hangs, [dx, y, z]; LIT: the club's uniforms; glsl: its seven()
export function buildSeven({THREE, HX, lens, LIT, glsl}){
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = ([a, d], x) => { const t = clamp((x - a) / d, 0, 1); return t * t * (3 - 2 * t); }, f = v => v.toFixed(4);
  const [CX, Z0, L] = PLAN.SEVEN, P = PROJECTOR, V = LIT.uSv.value, U = {uSv: LIT.uSv};
  // the beam: a pyramid from the lens to the floor, walked through in ten steps. it is the figure's own shape all the way down
  const w = .27 * L + .5, a = [lens[0], lens[1], lens[2]], c = [[-w, -.5], [w, -.5], [w, L + .5], [-w, L + .5]].map(([x, z]) => [CX + x, .02, Z0 + z]), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, ...c].flat(), 3)); g.setIndex([0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4]);
  const G = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec2 uSv;varying vec3 vP;${glsl}
      void main(){vec3 o=cameraPosition-vec3(${f(HX)},0.,0.),d=vP-o;float s0=length(d);d/=s0;vec3 A=vec3(${lens.map(f)});
        // only from outside, and from the sheet of it nearest to you: the other one adds nothing
        vec3 q=vP+d*.05;float t0=(A.y-q.y)/A.y;vec2 F0=A.xz+(q.xz-A.xz)/max(t0,.001),m=abs(F0-vec2(${f(CX)},${f(Z0 + L / 2)}))-vec2(${f(w)},${f(L / 2 + .5)});if(max(m.x,m.y)>0.)discard;
        float len=d.y<0.?min(9.,-vP.y/d.y):9.,h=len/10.,j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),I=0.;
        for(int i=0;i<10;i++){vec3 p=vP+d*h*(float(i)+j);float t=(A.y-p.y)/A.y;if(t<.02||t>1.)continue;vec2 F=A.xz+(p.xz-A.xz)/t;I+=smoothstep(.22+uSv.y,-.12-uSv.y,seven(vec2(${f(CX)}-F.x,F.y-(${f(Z0)}))/${f(L)})*${f(L)})/(t*t+.10);}
        gl_FragColor=vec4(vec3(1.,.47,.15)*I*h*uSv.x*${f(P.beam / P.level)}*smoothstep(.6,3.,s0),1.);}`}));
  G.position.x = HX; G.renderOrder = 3; G.visible = false;
  const S = {t: null}; let at = null;
  function start(px, pz, eye){ S.t = 0; at = [px, pz, eye]; G.visible = true; }   // px, pz: where you stand, eye: how high your eyes are
  function update(t, dt){ if (S.t === null) return; const k = S.t += dt, u = clamp((k - P.focus[0]) / P.focus[1], 0, 1), past = 1 - (1 - u) ** 3 * (1 - 3.2 * u);   // turned a little past sharp, and back
    V.set(P.level * ss(P.on, k) * (1 - (1 - P.rest) * ss(P.dim, k)), P.blur[1] + P.blur[0] * Math.abs(1 - past)); }
  // which way to look, and how bright it is
  return {G, S, start, update, light: () => V.x / P.level, look: () => { const dx = HX + CX - at[0], dz = Z0 + L * .42 - at[1]; return {yaw: Math.atan2(-dx, -dz), pitch: -Math.atan2(at[2], Math.hypot(dx, dz))}; }};
}
