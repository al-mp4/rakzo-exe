// THE CLUB BEFORE THE SHOW: the air of a room, a low hum and nothing in it, for as long as there is no file of the owner's (assets/audio/archives/preshow.mp3; score.js starts and stops
// either). it had a crackling record and somebody trying notes behind a wall; now there is no music before the microphone is touched (owner, 2026-12-23)
export function createMusic(getAudio){
  const S = {on: false, out: null, log: [], src: null};
  function graph(){ const a = getAudio(); if (!a) return false; if (S.out && S.AC === a.AC) return true; const AC = S.AC = a.AC, N = AC.sampleRate * 7, air = AC.createBuffer(1, N, AC.sampleRate), A = air.getChannelData(0); let lp = 0;
    for (let i = 0; i < N; i++) { lp += (Math.random() * 2 - 1 - lp) * .012; A[i] = lp * 5; }
    for (let i = 0; i < 2000; i++) { const k = i / 2000; A[i] = A[i] * k + A[N - 2000 + i] * (1 - k); }   // the loop's seam
    S.out = AC.createGain(); S.out.gain.value = 0; S.out.connect(a.out); S.lp = AC.createBiquadFilter(); S.lp.type = 'lowpass'; S.lp.frequency.value = 190; S.lp.connect(S.out); S.air = air; return true; }
  const fade = (to, sec) => { const g = S.out.gain, t = S.AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + sec); return t; };
  return {
    start(sec = 4, level = .18){ if (S.on || !graph()) return; S.on = true; const t = fade(level * .39, sec), s = S.src = S.AC.createBufferSource(); s.buffer = S.air; s.loop = true; s.connect(S.lp); s.start(t); S.log.push(['start', +t.toFixed(2)]); },
    stop(sec = 3){ if (!S.on) return; S.on = false; const t = fade(0, sec); S.src.stop(t + sec + .1); S.log.push(['stop', +t.toFixed(2)]); },
    get on(){ return S.on; }, state: S};
}
