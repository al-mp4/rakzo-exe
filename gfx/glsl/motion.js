import {chunk} from './lib.js';

// MOTION CURVES, GLSL side. every function is a pure function of absolute time (and constants): no state, no accumulation,
// so a timestamp always gives the same pose. gfx/motion.js has the same functions, with the same names minus the rk prefix,
// for objects animated from JavaScript; lab/tests/motion.html checks that the two agree.

chunk('motion.periodic', ['core.const', 'core.remap'], `
// position inside a repeating cycle, 0..1
float rkCycle(float t,float period,float phase){return fract(t/period+phase);}
// smooth periodic motion in [-1,1]. dwell=0 is a sine; dwell>0 lingers at the extremes and moves briskly between them
float rkOsc(float t,float period,float phase,float dwell){return rkDwell(sin(RK_TAU*(t/period+phase)),dwell);}`);

chunk('motion.settle', ['core.const'], `
// step response of a damped spring released at x=0: 0 before, rising to 1, overshooting by about exp(-damp*pi/w)
// freq = oscillations per second, damp = decay per second. this is what makes a move look driven and then caught, not floated
float rkSettle(float x,float freq,float damp){if(x<=0.)return 0.;float w=RK_TAU*freq;return 1.-exp(-damp*x)*(cos(w*x)+damp/w*sin(w*x));}
// out and back: settle up at 0, settle back down after hold seconds
float rkPulse(float tau,float hold,float freq,float damp){return rkSettle(tau,freq,damp)-rkSettle(tau-hold,freq,damp);}`);

chunk('motion.travel', [], `
// travelling wave: seconds since the latest front passed position x. a front leaves x=0 every period seconds and moves at speed.
// feed the result to rkPulse / rkSettle, so every element responds to the same front with its own mechanics
float rkTravel(float x,float t,float speed,float period,float phase){return mod(t-x/speed+phase*period,period);}
// staggered start: element starts at 'start' and finishes 'dur' later, eased
float rkStagger(float t,float start,float dur){float x=clamp((t-start)/dur,0.,1.);return x<.5?4.*x*x*x:1.-pow(-2.*x+2.,3.)*.5;}`);

chunk('motion.state', ['core.hash', 'motion.settle'], `
// occasional discrete changes: every period seconds the element picks one of n states (0..1, from its seed) and settles into it.
// continuous as long as a move has settled before the next one starts (damp*period well above 10)
float rkState(float t,float period,float phase,uint s,float n,float freq,float damp){
  float c=t/period+phase,k=floor(c),tc=(c-k)*period;int ki=int(k);
  float a=floor(rkHash1(uint(ki-1),s)*n)/max(n-1.,1.),b=floor(rkHash1(uint(ki),s)*n)/max(n-1.,1.);
  return mix(a,b,rkSettle(tc,freq,damp));}`);

chunk('motion.drift', ['noise.value1'], `
// irregular, smooth wandering in [-1,1]: never repeats, never accumulates
float rkDrift(float t,float rate,uint s){return rkNoise1(t*rate,s);}`);
