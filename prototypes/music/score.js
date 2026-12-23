// THE SCORE (owner, 2026-12-23): the owner's own songs, through the whole game. it lives outside the rooms and only looks at where you are and what has
// happened (tick), so changing worlds never stops or restarts a song. each file is fetched whole, because a server without range requests cannot seek, and played
// through media elements straight to the output: the compressor would pump it

// EVERY LEVEL AND TIME. levels are gains after the loudness match, times are seconds.
// a song's row: lufs, the file's integrated loudness (ITU-R BS.1770, the number ffmpeg's ebur128 prints). loop: the crossfade from its end back to its start.
// tail: the near-silence at the file's end, left out of that. or: what plays if it is missing
export const SCORE = {
  match: -14,   // LUFS: every song is brought to this first
  songs: {
    outsider: {file: 'licensed/outsider-no-more.mp3', lufs: -13.8, loop: 6, tail: 8, or: {file: 'the-cold-breath-of-giants.mp3', lufs: -11.7, tail: 10}},
    grand: {file: 'licensed/aint-life-grand.mp3', lufs: -20.8, loop: 3, tail: 4},   // missing: the archive's own theme (music.js)
    graysmith: {file: 'licensed/graysmith-obsessed.mp3', lufs: -18, loop: 4, tail: 3},
    serious: {file: 'licensed/dont-be-so-serious.mp3', lufs: -14.1},
  },
  threshold: {level: .6, in: 6, bed: .25},   // bed: what is left of the Threshold's own chord under the song
  ride: {level: .4, out: 4},   // level: reached over the length of the ride; on the way back it comes in at this. out: once the doors have shut behind you, in the closed chamber before the gate
  archives: {level: .4, in: 1.5, hush: 1.5, leave: 7},   // Ain't Life Grand, from the opening gate on, the whole time. hush: opening the score. leave: riding back
  vault: {level: .3, in: 6, lit: .42, rise: 6, out: 6},   // out: walking back into the Archives. into the tunnel it follows the light instead
  beach: {after: 10, level: .45, in: 6, solved: .65, rise: 8},
};

export function createScore(ctx){   // ctx: {audio() -> {AC} | null, synth() -> the archive's own theme, bed(k), rideT}
  const S = {}, wave = f => Float32Array.from({length: 65}, (_, i) => f(i / 64 * Math.PI / 2)), UP = wave(Math.sin), DOWN = wave(Math.cos);
  for (const [k, r] of Object.entries(SCORE.songs)) S[k] = {...r, r, state: 'idle', on: false, over: false, plays: 0, loops: 0, i: 0, el: [], from: 0, to: 0, t0: 0, sec: 0, m: 1};
  const all = Object.values(S), log = []; let AC = null, bus = null, hushed = false, arrived = null, ending = false;

  // on the first click: iPhones let a media element play later only if it was touched during one
  function open(){ const a = ctx.audio(); if (!a || AC) return; AC = a.AC; bus = AC.createGain(); bus.connect(AC.destination);
    for (const s of all) { s.g = AC.createGain(); s.g.gain.value = 0; s.g.connect(bus);
      s.el = (s.loop ? [0, 1] : [0]).map(() => { const el = new Audio(), g = AC.createGain(); el.preload = 'auto'; AC.createMediaElementSource(el).connect(g); g.connect(s.g); el.load(); return {el, g}; }); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) return kick(); for (const s of all) s.el.forEach(p => p.el.pause()); AC.suspend(); });   // the fades stand still too: they run on its clock
    for (const n of ['pointerup', 'keydown']) addEventListener(n, kick);
    kick(); load('outsider'); }
  // what should be sounding and is not: after a hidden tab, or where the browser refused to play without a touch
  function kick(){ if (document.hidden) return; if (AC.state !== 'running') AC.resume(); for (const s of all) if (s.on && s.state === 'ready') for (const el of [s.el[s.i].el, s.old && s.old.el]) if (el && el.paused && !el.ended) play(el); }
  const play = el => el.play().catch(() => {});   // refused: kick() tries again

  function load(k){ const s = S[k]; if (s.state === 'idle') { s.state = 'loading'; take(s, s.r); } }
  async function take(s, r){
    const lost = () => { if (s.or && r !== s.or) return take(s, s.or); s.state = 'missing'; s.on = false; s.to = 0; };
    try { const q = await fetch(new URL('../../assets/audio/' + r.file, import.meta.url)); if (!q.ok) throw Error(q.status);
      const url = URL.createObjectURL(await q.blob()); s.el.forEach(p => { p.el.src = url; }); s.el[0].el.onerror = lost;
    } catch (_) { return lost(); }
    s.r = r; s.m = 10 ** ((SCORE.match - r.lufs) / 20); s.state = 'ready';
    if (s.on) { s.from = 0; s.t0 = AC.currentTime; begin(s); ramp(s); }
  }
  function begin(s){ const p = s.el[s.i]; if (!s.loop) p.el.currentTime = 0; s.over = false; s.plays++; play(p.el); }   // a looping song goes on from where it was
  // worked out here, not read from gain.value: not every browser keeps that up to date during a ramp
  const level = s => s.from + (s.to - s.from) * Math.min(1, (AC.currentTime - s.t0) / Math.max(s.sec, .001));
  function ramp(s){ const g = s.g.gain, t = AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(s.from * s.m, t); g.linearRampToValueAtTime(s.to * s.m, t + s.sec); }
  // the one way a song starts, changes level and goes: the same wish again changes nothing, so it can be made every frame
  function want(k, to, sec){ const s = S[k]; if (s.state === 'missing' || (!s.on && !to)) return;
    if (!s.on) { s.on = true; s.to = 0; load(k); if (s.state === 'ready') begin(s); }
    if (s.to === to) return; log.push([k, to, sec, +AC.currentTime.toFixed(2)]); s.from = level(s); s.to = to; s.t0 = AC.currentTime; s.sec = sec; if (s.state === 'ready') ramp(s); }

  // opening the score silences the room, and the Archives' music never comes back (owner, 2026-12-21 and 22)
  function hush(){ hushed = true; if (!AC) return; const h = SCORE.archives.hush, syn = ctx.synth(); for (const k in S) want(k, 0, h); if (syn && syn.on) syn.stop(h); load('graysmith'); }

  // the songs under something louder for a while: k times their level, reached over sec; 1 gives it back. its own gain, so it never meddles with their fades
  function duck(k, sec){ if (!AC) return; const t = AC.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(k, t, Math.max(sec, .01) / 4); }

  // every frame. w: {area: 'threshold' | 'room' | 'vault' | 'shore', ride: 1 out, -1 back, 0, shut: in the closed chamber, lamps, white, solved}
  function tick(w){
    if (!AC) return; const now = AC.currentTime, C = SCORE, syn = ctx.synth(), home = w.ride < 0, room = w.area === 'room';
    for (const s of all) { if (!s.on || s.state !== 'ready') continue; const {el, g} = s.el[s.i];
      if (s.old && now > s.old.end) { s.old.el.pause(); s.old = null; }
      if (s.to === 0 && now > s.t0 + s.sec) { s.on = false; s.old = null; s.el.forEach(p => p.el.pause()); }
      else if (s.loop) { if (el.ended || el.currentTime > el.duration - s.r.tail - s.loop) { const n = s.el[s.i ^= 1]; n.el.currentTime = 0; play(n.el); g.gain.setValueCurveAtTime(DOWN, now, s.loop); n.g.gain.setValueCurveAtTime(UP, now, s.loop); s.old = {el, end: now + s.loop}; s.loops++; } }
      else if (el.ended) { s.on = false; s.to = 0; s.over = true; } }

    // the Threshold and the ride: one song all the way, until the doors shut behind you
    if ((w.area === 'threshold' && !w.shut) || (room && home)) want('outsider', w.ride ? C.ride.level : C.threshold.level, w.ride > 0 ? ctx.rideT : C.threshold.in);
    else want('outsider', 0, C.ride.out);
    ctx.bed(S.outsider.on && S.outsider.state === 'ready' && S.outsider.to ? C.threshold.bed : 1);
    if (w.ride > 0) load('grand');

    // the Archives: Ain't Life Grand, once the chamber is quiet and the gate opens, the whole time until the score is opened
    if (room && !home && !hushed && !S.outsider.on) { want('grand', C.archives.level, C.archives.in); if (S.grand.state === 'missing' && syn && !syn.on) syn.start(); }
    else { want('grand', 0, C.archives.leave); if (syn && syn.on) syn.stop(C.archives.leave); }

    // the Vault: up when the lamps blink on, and out with the tunnel's light, silent just before it is all white
    if (w.area === 'vault') { want('graysmith', (w.lamps ? C.vault.lit : C.vault.level) * Math.max(0, 1 - w.white * 1.05), w.white ? .15 : w.lamps ? C.vault.rise : C.vault.in); if (w.lamps) load('serious'); }
    else want('graysmith', 0, w.area === 'shore' ? .3 : C.vault.out);

    // the beach: over the surf, once. the dial brings it up, or starts it again if it was over
    if (w.area === 'shore') { arrived ??= now; if (w.solved) { if (!ending) { ending = true; want('serious', C.beach.solved, C.beach.rise); } } else if (now > arrived + C.beach.after && !S.serious.over) want('serious', C.beach.level, C.beach.in); }
    else want('serious', 0, 3);
  }
  return {open, tick, hush, duck, level, log, songs: S, get heard(){ const syn = ctx.synth(); return [...Object.keys(S).filter(k => S[k].on && S[k].state === 'ready'), ...(syn && syn.on ? ['theme'] : [])]; }};
}
