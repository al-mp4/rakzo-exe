// small synthesis kit for the Music Room: a plucked string (Karplus-Strong with fractional tuning), a warm amp for the riff
// puzzle, a two-layer piano and a soft pad. everything is generated here; no samples, no recordings
const cache = new Map();
export const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

// a string, rendered once per (pitch, character) into a buffer and cached
export function ksBuffer(AC, f, o = {}){
  const dur = o.dur ?? 2.2, damp = o.damp ?? .996, bright = o.bright ?? .5, pick = o.pick ?? .13, key = [f.toFixed(3), dur, damp, bright, pick].join('|');
  if (cache.has(key)) return cache.get(key);
  const sr = AC.sampleRate, n = Math.ceil(dur * sr), out = new Float32Array(n);
  const D = sr / f - .5; let L = Math.floor(D), fr = D - L; if (fr < .15) { L--; fr += 1; }   // loop: L samples + the average's half + the allpass's fr = sr / f
  const C = (1 - fr) / (1 + fr), line = new Float32Array(L);
  let lp = 0; const ex = new Float32Array(L); for (let i = 0; i < L; i++) { lp += (Math.random() * 2 - 1 - lp) * (.2 + .75 * bright); ex[i] = lp; }
  const pp = Math.max(1, Math.round(L * pick)); for (let i = 0; i < L; i++) line[i] = ex[i] - .85 * ex[(i + pp) % L];   // where it was picked: a comb on the burst
  let idx = 0, prev = 0, ax = 0, ay = 0, peak = 1e-6;
  for (let i = 0; i < n; i++) { const x = line[idx], avg = (x + prev) * .5 * damp; prev = x; const y = C * avg + ax - C * ay; ax = avg; ay = y; line[idx] = y; out[i] = x; idx = idx + 1 === L ? 0 : idx + 1; if (i < sr * .05) peak = Math.max(peak, Math.abs(x)); }
  for (let i = 0; i < n; i++) out[i] /= peak;
  const b = AC.createBuffer(1, n, sr); b.copyToChannel(out, 0); cache.set(key, b); return b;
}
// play a string into `dest` at time t; gain, length (s) and a mute (palm on the strings: darker, shorter)
export function pluck(AC, dest, f, t, {gain = .5, len = 2, mute = false, bright = .55} = {}){
  const s = AC.createBufferSource(); s.buffer = ksBuffer(AC, f, {damp: mute ? .955 : .9965, bright: mute ? .3 : bright, dur: Math.min(2.4, len + .3)});
  const g = AC.createGain(); g.gain.setValueAtTime(gain, t); g.gain.setTargetAtTime(0, t + len, mute ? .02 : .08);
  s.connect(g); g.connect(dest); s.start(t); s.stop(t + len + .6); return s;
}
// the riffs' amp (owner, 2026-12-21: "more pleasing to the ear, but still recognisable"): a valve amp just past clean, so the notes of a chord stay
// notes instead of buzzing against each other; a dark cabinet, a slow stereo doubling, a small room
export function warmAmp(AC, dest){
  const eq = (type, f, q, g = 0) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; }, amp = v => { const g = AC.createGain(); g.gain.value = v; return g; };
  const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[n.length - 1]; };
  const ws = AC.createWaveShaper(), c = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const x = i / 1024 - 1; c[i] = Math.tanh(x * 1.7 + .12) - Math.tanh(.12); } ws.curve = c; ws.oversample = '4x';
  const pre = amp(.75), post = amp(.33), cab = chain(pre, eq('highpass', 55, .7), ws, eq('peaking', 190, .8, 2.5), eq('peaking', 1500, .9, 2), eq('lowpass', 3300, .7), eq('lowpass', 4200, .6)); cab.connect(post);
  for (const [t, hz, p] of [[.013, .31, -.7], [.019, .23, .7]]) { const d = AC.createDelay(.05), l = AC.createOscillator(), lg = amp(.0011), pan = AC.createStereoPanner(); d.delayTime.value = t; l.frequency.value = hz; l.connect(lg); lg.connect(d.delayTime); l.start(); pan.pan.value = p; chain(cab, d, amp(.42), pan, post); }
  chain(cab, hall(AC, 1.7), amp(.3), post); post.connect(dest); return pre;
}
// piano: a bright layer that dies quickly over a mellow one that sustains, both slightly inharmonic, and a felt-soft hammer
const waves = new Map();
function pwave(AC, bright){ const k = bright ? 'b' : 'm'; if (waves.has(k)) return waves.get(k); const N = 12, re = new Float32Array(N + 1), im = new Float32Array(N + 1);
  for (let i = 1; i <= N; i++) im[i] = Math.pow(i, bright ? -1.05 : -2.2) * (i % 7 === 0 ? .3 : 1); const w = AC.createPeriodicWave(re, im); waves.set(k, w); return w; }
export function piano(AC, dest, midi, t, {vel = .6, len = 3} = {}){
  const f = mtof(midi), out = AC.createGain(); out.gain.value = vel * .26 * Math.min(1.4, Math.pow(220 / f, .25)); out.connect(dest);
  const life = 1.5 + 6 * Math.pow(110 / f, .6);   // low notes ring longer
  for (const [bright, amp, dec, det] of [[true, .55, .35 * life, 3], [false, .9, life, -2]]) {
    const o = AC.createOscillator(), g = AC.createGain(); o.setPeriodicWave(pwave(AC, bright)); o.frequency.value = f; o.detune.value = det;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + .006); g.gain.setTargetAtTime(0, t + .006, dec / 4);
    g.gain.setTargetAtTime(0, t + len, .25); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 1.5); }
  const nb = AC.createBuffer(1, AC.sampleRate * .03 | 0, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const n = AC.createBufferSource(), nf = AC.createBiquadFilter(), ng = AC.createGain(); n.buffer = nb; nf.type = 'bandpass'; nf.frequency.value = f * 3; nf.Q.value = .8; ng.gain.value = .12 * vel;
  n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t);
}
// a pad: detuned saws under a slow low-pass, fading in and out over seconds
export function pad(AC, dest, midis, t, len, {gain = .05, cut = 520} = {}){
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .4; const g = AC.createGain(); g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + len * .35); g.gain.setValueAtTime(gain, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len); f.connect(g); g.connect(dest);
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = .07; lg.gain.value = cut * .35; lfo.connect(lg); lg.connect(f.frequency); lfo.start(t); lfo.stop(t + len + .1);
  for (const m of midis) for (const det of [-7, 6]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; const og = AC.createGain(); og.gain.value = 1 / midis.length; o.connect(og); og.connect(f); o.start(t); o.stop(t + len + .1); }
}
// a room: generated impulse, warm and long
export function hall(AC, sec = 4.2){
  const n = AC.sampleRate * sec | 0, b = AC.createBuffer(2, n, AC.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += (Math.random() * 2 - 1 - lp) * (.55 - k * .45); d[i] = lp * Math.pow(1 - k, 2.2) * (i < 300 ? i / 300 : 1); } }
  const cv = AC.createConvolver(); cv.buffer = b; return cv;
}
