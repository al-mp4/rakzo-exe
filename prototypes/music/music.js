// THE ARCHIVE'S MUSIC (Music Room brief, stage 7): an original theme, composed here, not generated at random. D minor (Dorian colour), 64 bpm.
// the motif (piano): D . F A | G . F E D: a rise to the fifth that settles back, the sound of something being remembered.
// it is stated, answered (ending open, on E), handed to a softly plucked guitar as arpeggios, inverted, and left to rest in long silences.
// a low electronic drone sits under all of it. each pass through the form varies: register, which sections play, the guitar's figure
import {piano, pluck, pad, hall, mtof} from './synth.js';

const BPM = 64, BEAT = 60 / BPM, BAR = BEAT * 4;
const CH = {Dm: [50, 57, 62, 65], Bb: [46, 53, 58, 62], F: [48, 53, 57, 60], C: [48, 55, 60, 64], Gm: [43, 50, 55, 58], A: [45, 52, 57, 61], Dsus: [50, 57, 62, 64]};
const ROOT = {Dm: 38, Bb: 34, F: 41, C: 36, Gm: 43, A: 45, Dsus: 38};
// motif and its variations: [beat, midi, beats]
const M = {
  state: [[[0, 74, 1.5], [1.5, 77, .5], [2, 81, 2]], [[0, 79, 1], [1, 77, .5], [1.5, 76, .5], [2, 74, 2]]],
  answer: [[[0, 74, 1.5], [1.5, 77, .5], [2, 84, 2]], [[0, 81, 1], [1, 79, .5], [1.5, 77, .5], [2, 76, 2]]],
  invert: [[[0, 74, 1.5], [1.5, 72, .5], [2, 69, 2]], [[0, 70, 1], [1, 72, .5], [1.5, 74, .5], [2, 74, 2]]],
  echo: [[[2, 81, 1], [3, 79, 1]], [[0, 77, 2], [2, 74, 2]]],
};
// the form: each bar names its chord, the piano's phrase half (motif, bar index) and the guitar's part
const FORM = [
  {ch: 'Dm', pad: 1}, {ch: 'Dm', pad: 1, gtr: 'harm'},
  {ch: 'Dm', mel: ['state', 0]}, {ch: 'Bb', mel: ['state', 1]}, {ch: 'F', mel: ['answer', 0]}, {ch: 'C', mel: ['answer', 1]},
  {ch: 'Gm', gtr: 'arp'}, {ch: 'Bb', gtr: 'arp'}, {ch: 'Dm', gtr: 'arp', mel: ['echo', 0]}, {ch: 'A', gtr: 'arp', mel: ['echo', 1]},
  {ch: 'Dm', pad: 1}, {ch: 'Dsus', pad: 1, rest: 1},
  {ch: 'Dm', mel: ['invert', 0], gtr: 'low'}, {ch: 'Gm', mel: ['invert', 1], gtr: 'low'}, {ch: 'Bb', mel: ['state', 0]}, {ch: 'A', mel: ['answer', 1]},
  {ch: 'Dm', pad: 1, rest: 1}, {ch: 'Dm', rest: 1}, {ch: 'Dm', rest: 1},
];

export function createMusic(getAudio){
  const S = {on: false, bar: 0, cycle: 0, next: 0, timer: 0, out: null, duck: 1, log: []};
  function graph(){ const a = getAudio(); if (!a) return null; if (S.out && S.AC === a.AC) return S;
    const AC = a.AC; S.AC = AC; S.out = AC.createGain(); S.out.gain.value = 0; S.out.connect(a.out);
    S.dry = AC.createGain(); S.dry.gain.value = .8; S.dry.connect(S.out); S.wetIn = AC.createGain(); S.wetIn.gain.value = .55; const cv = hall(AC, 4.6); S.wetIn.connect(cv); cv.connect(S.out);
    S.bus = AC.createGain(); S.bus.connect(S.dry); S.bus.connect(S.wetIn);
    S.gtr = AC.createGain(); S.gtr.gain.value = .55; const gl = AC.createBiquadFilter(); gl.type = 'lowpass'; gl.frequency.value = 2400; S.gtr.connect(gl); gl.connect(S.bus);
    return S; }
  // the drone: two low sines a fifth apart, breathing, and air through a band-pass; it runs as long as the room does
  function drone(t){ const AC = S.AC, g = AC.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.05, t, 4); g.connect(S.bus); S.droneG = g;
    for (const [f, a] of [[mtof(26), 1], [mtof(33), .5], [mtof(38), .25]]) { const o = AC.createOscillator(), og = AC.createGain(); o.frequency.value = f; og.gain.value = a; const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = .03 + f * .0004; lg.gain.value = a * .35; l.connect(lg); lg.connect(og.gain); o.connect(og); og.connect(g); o.start(t); l.start(t); S.droneSrc = (S.droneSrc || []).concat(o, l); }
    const n = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ns = AC.createBufferSource(), bp = AC.createBiquadFilter(), ng = AC.createGain(); ns.buffer = n; ns.loop = true; bp.type = 'bandpass'; bp.frequency.value = 260; bp.Q.value = 1.6; ng.gain.value = .05; ns.connect(bp); bp.connect(ng); ng.connect(g); ns.start(t); S.droneSrc.push(ns); }
  function bar(b, t){
    const AC = S.AC, k = S.cycle, sec = FORM[b], up = k % 3 === 2 ? 12 : 0;
    S.log.push([k, b, sec.ch, +t.toFixed(2)]);
    if (sec.rest && !sec.pad) return;
    pad(AC, S.bus, CH[sec.ch], t, BAR * 1.15, {gain: sec.pad ? .045 : .03, cut: sec.rest ? 380 : 560});
    if (sec.mel && !(k % 4 === 3 && sec.mel[0] === 'answer')) {   // every fourth pass the answer is left out: the question hangs
      piano(AC, S.bus, ROOT[sec.ch] + 12, t, {vel: .32, len: BAR});
      for (const [bt, m, len] of M[sec.mel[0]][sec.mel[1]]) piano(AC, S.bus, m + (sec.mel[0] === 'echo' ? 0 : up) - (k % 2 && sec.mel[0] === 'state' ? 12 : 0), t + bt * BEAT + (Math.random() - .5) * .012, {vel: .45 + .1 * Math.sin(bt + b), len: len * BEAT + .4});
    }
    if (sec.gtr) { const c = CH[sec.ch], fig = sec.gtr === 'arp' ? (k % 2 ? [0, 2, 3, 1, 2, 3, 1, 2] : [0, 1, 2, 3, 2, 1, 2, 3]) : sec.gtr === 'low' ? [0, -1, 1, -1, 0, -1, 2, -1] : [3, -1, -1, -1, 2, -1, -1, -1];
      fig.forEach((i, j) => { if (i < 0) return; const m = c[i] + 12 + (sec.gtr === 'harm' ? 12 : 0); pluck(AC, S.gtr, mtof(m), t + j * BEAT / 2 + (Math.random() - .5) * .01, {gain: sec.gtr === 'harm' ? .18 : .3, len: BEAT * 2.5, bright: .4}); }); }
  }
  function pump(){
    if (!S.on || !S.AC) return; const now = S.AC.currentTime;
    while (S.next < now + 1.2) { bar(S.bar, S.next); S.next += BAR; S.bar++; if (S.bar >= FORM.length) { S.bar = 0; S.cycle++; } }
  }
  return {
    start(fadeIn = 7){ if (!graph()) return false; if (S.on) return true; S.on = true; const t = S.AC.currentTime;
      S.out.gain.cancelScheduledValues(t); S.out.gain.setValueAtTime(S.out.gain.value, t); S.out.gain.linearRampToValueAtTime(S.duck, t + fadeIn);
      S.bar = 0; S.next = t + 1.5; drone(t); pump(); S.timer = setInterval(pump, 250); S.log.push(['start', +t.toFixed(2)]); return true; },
    stop(fade = 4){ if (!S.on) return; S.on = false; clearInterval(S.timer); const t = S.AC.currentTime; S.out.gain.cancelScheduledValues(t); S.out.gain.setValueAtTime(S.out.gain.value, t); S.out.gain.linearRampToValueAtTime(0, t + fade);
      const src = S.droneSrc || []; S.droneSrc = null; src.forEach(o => { try { o.stop(t + fade + .1); } catch (_) {} }); S.log.push(['stop', +t.toFixed(2)]); },
    // silent from the moment the score is opened, whether or not you step away from it (owner, 2026-12-21); it never comes back (owner, 2026-12-22)
    hush(){ S.duck = 0; if (!S.on || !S.AC) return; const t = S.AC.currentTime; S.out.gain.cancelScheduledValues(t); S.out.gain.setValueAtTime(S.out.gain.value, t); S.out.gain.setTargetAtTime(S.duck, t, .4); S.log.push(['hush']); },
    tick: pump,   // also called every frame by the page: a background tab's timers are slowed to a second
    get on(){ return S.on; }, state: S, FORM, M,
  };
}
