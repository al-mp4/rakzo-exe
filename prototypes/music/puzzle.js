// THE RIFF (Music Room brief, stage 6): the old riffs_to_practice/ puzzle from version-C2, presented as a score on the stand by the piano.
// four tabs, one wrong note, a sealed check (VAULT.riff via unseal), the same messages. since 2026-12-21 the tabs are the owner's own
// transcriptions (docs/review-2026-12-21c/report.md), with their rhythm, palm mutes, slides and harmonics; the answer is still a 6, in its new place.
// a tab staff you can read, a fret you select and hear, a value you type and hear before you apply it, a playhead that follows the passage
import {mtof, pluck, warmAmp} from './synth.js';
import {paper} from './room.js';

// the first of the three numbers (owner, 2026-12-21: the code is 704, one number for each task); null shows none
export const RIFF_CONFIG = {reward: 7};

// sealed answers, as in version-C2 (hashes only): fnv, unseal copied from it unchanged; the riff's hash moved with the note
const fnv = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const VAULT = {riff: [[0x74e4f03b, 1]]};
const unseal = (id, v) => { const a = String(v || '').trim().toLowerCase().replace(/\s+/g, ''), hit = VAULT[id].find(([h]) => h === fnv('rk:' + a)); return !hit ? -1 : hit.length > 1 ? (fnv('~q' + a) % 10 + hit[1]) % 10 : 0; };

// the tabs. one token a note: its frets from the higher string down to the lowest ('^3': a pinch harmonic on the fourth string), its marks, ':' its length in
// sixteenths. m palm mute · s staccato · h hammered or pulled from the note before · g slid into · b quarter bend · v vibrato · r rest · | bar (always 16)
// an event is [time, [[string, fret], ...], length, marks]; string 0 is the high e
const tab = (d, src) => { let t = 0; const ev = []; for (const k of src.trim().split(/\s+/)) { if (k === '|') { console.assert(t % 16 === 0, 'tab: bar', t); continue; }
  const [, ph, f, m, n] = k.match(/^(\^?)(r|\d+(?:\/\d+)*)([a-z]*)(?::(\d+))?$/), len = +(n || d), fr = f.split('/');
  if (f !== 'r') ev.push([t, fr.map((x, i) => [ph ? 3 : 6 - fr.length + i, +x]), len, m + (ph ? 'p' : '')]); t += len; } return ev; };
const O3 = '0/0/0', S3 = '6/6/6', F3 = '5/5/5', SONNE = `${O3} ${O3} ${S3} ${O3} ${S3} ${F3} ${O3}s:2 ${O3} ${O3} ${S3} ${O3} ${S3}`, BIF = '0 2h 0m 0 2h 0m 3 2g 0m 0 2h 0m 0 3h 2g:2';
const RIFFS = {
  'master_of_puppets.tab': {tuning: 'E A D G B e', midi: [64, 59, 55, 50, 45, 40], bpm: 210, beam: 8, row: 32, ev: tab(2, '0m 0m 12 0m 0m 11 0m 0m | 12/10s:4 11/9s:4 10/8:8 | 0m 0m 7 0m 0m 5 0m 0m | 5 0m 4 0m 3 0m 2m 1m |')},
  'sonne.tab': {tuning: 'C G C F A D', midi: [62, 57, 53, 48, 43, 36], bpm: 75, beam: 4, row: 16, ev: tab(1, `${SONNE} ${O3} r:2 | ${SONNE} ${F3} ${F3} ${F3} |`)},
  'before_i_forget.tab': {tuning: 'B F# B E G# C#', midi: [61, 56, 52, 47, 42, 35], bpm: 132, beam: 4, row: 16, ev: tab(1, `${BIF} | ${BIF} |`)},
  'psychosocial.tab': {tuning: 'A E A D F# B', midi: [59, 54, 50, 45, 40, 33], bpm: 135, beam: 4, row: 16, ev: tab(1, '0m:2 0m:2 5m 0m 0m ^3v:3 0m:2 3 5g 0m 0m | 0m 0m 0m 0m 5m 0m 0m ^3bv:3 0m:2 3 5g r:2 | r:2 0m:2 5m 0m 0m ^3bv:3 0m:2 3 5g 0m 0m |')},
};
const joined = e => /[hg]/.test(e[3]);   // sounds on from the note before: no new pick
const MOP = 'master_of_puppets.tab';
const WRONG_SPOT = ['no, that note was fine. listen again.', 'still wrong, just not there.'];

export function createPuzzle(ctx){
  // ctx: {openPanel(html, onOpen), closePanel(), isOpen(), audio() -> {AC, out} | null, hush(), onSolved(), sheet: {canvas texture target}}
  const data = JSON.parse(JSON.stringify(RIFFS)), names = Object.keys(data);
  const S = {cur: MOP, sel: null, fixedAt: -1, solved: false, msg: '', msgK: '', voice: null, play: null, raf: 0, log: []};
  const $ = q => document.querySelector('#riff ' + q);

  // ---- sound ----
  function bus(){ const a = ctx.audio(); if (!a) return null; if (!S.voice || S.voice.AC !== a.AC) S.voice = {AC: a.AC, in: warmAmp(a.AC, a.out)}; return S.voice; }
  // one note. a pinch harmonic rings two octaves up over a thin body, bent and shaken as marked
  function note(r, s, f, t, len, m = ''){ const v = bus(); if (!v) return; const hz = mtof(r.midi[s] + f);
    if (!m.includes('p')) return pluck(v.AC, v.in, hz, t, {gain: .5, len, mute: m.includes('m'), bright: .4});
    const N = 64, D = Math.max(len, .3), c = Float32Array.from({length: N}, (_, i) => { const u = i / (N - 1); return Math.pow(2, ((m.includes('b') ? 50 * Math.min(1, u * 3) : 0) + (m.includes('v') ? 22 * Math.min(1, u * 2) * Math.sin(u * D * 6.283 * 5.5) : 0)) / 1200); });
    for (const [k, g] of [[1, .22], [4, .24]]) pluck(v.AC, v.in, hz * k, t, {gain: g, len, bright: .4}).playbackRate.setValueCurveAtTime(c, t, D); }
  const marksAt = (r, e) => r.ev[e][3];
  function hear(s, f, m = ''){ const v = bus(); if (!v) return; note(data[S.cur], s, f, v.AC.currentTime + .02, .9, m.replace(/[ms]/g, '')); }
  function playRiff(name = S.cur){
    const v = bus(); if (!v) return 0; stop(); const r = data[name], step = 15 / r.bpm, t0 = v.AC.currentTime + .08, L = r.ev[r.ev.length - 1]; S.voices = [];
    r.ev.forEach((e, i) => { if (joined(e)) return; const [t, ns, len, m] = e; let j = i + 1, to = t + len; while (r.ev[j] && joined(r.ev[j])) { to = r.ev[j][0] + r.ev[j][2]; j++; }
      ns.forEach(([s, f], q) => { const src = note(r, s, f, t0 + t * step + (ns.length - 1 - q) * .006, (to - t) * step * (m.includes('s') ? .45 : .96), m); if (!src) return; S.voices.push(src);
        // hammered and slid notes: the same string goes on ringing at a new pitch
        for (let k = i + 1, was = 1; k < j; k++) { const at = t0 + r.ev[k][0] * step, to = Math.pow(2, (r.ev[k][1][0][1] - f) / 12), p = src.playbackRate; if (r.ev[k][3].includes('g')) { p.setValueAtTime(was, at - step * .45); p.linearRampToValueAtTime(to, at); } else p.setValueAtTime(to, at); was = to; } }); });
    const end = t0 + (L[0] + L[2]) * step; S.play = {name, t0, step, end}; S.log.push(['play', name]);
    const tick = () => { if (!S.play) return; const now = v.AC.currentTime; const ph = $('.ph'); if (ph && S.cur === S.play.name) { const x = Math.max(0, (now - S.play.t0) / S.play.step); ph.setAttribute('x', colX(r, x)); ph.setAttribute('y', Math.floor(x / r.row) * RH + TOP - 8); ph.style.opacity = now >= S.play.t0 && now < S.play.end ? 1 : 0; }
      if (now < S.play.end) S.raf = requestAnimationFrame(tick); else { S.play = null; if (ph) ph.style.opacity = 0; } };
    tick(); return end - v.AC.currentTime;
  }
  function stop(){ cancelAnimationFrame(S.raf); S.play = null; for (const v of S.voices || []) try { v.stop(); } catch (_) {} S.voices = []; const ph = $('.ph'); if (ph) ph.style.opacity = 0; }

  // ---- the score ----
  // laid out as the owner's tabs are: marks above the staff, stems and beams under it; one or two bars a line
  const SW = 860, X0 = 50, LS = 12, TOP = 40, RH = 136, B0 = TOP + LS * 5;
  const colX = (r, t) => X0 + 16 + (t % r.row) * (SW - X0 - 22) / r.row;
  const where = (r, e) => { const t = r.ev[e][0], b = t / 16 | 0; return `bar ${b + 1}, note ${r.ev.filter(q => (q[0] / 16 | 0) === b && q[0] <= t).length}`; };
  function svg(name){
    const r = data[name], strings = r.tuning.split(' ').reverse(), L = r.ev[r.ev.length - 1], total = Math.ceil((L[0] + L[2]) / 16) * 16, rows = Math.ceil(total / r.row), H = rows * RH;
    const X = t => colX(r, t), Y = t => Math.floor(t / r.row) * RH; let g = '';
    const ln = (x1, y1, x2, y2, c) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${c}"/>`;
    for (let k = 0; k < rows; k++) { const y0 = k * RH; strings.forEach((nm, s) => g += `<text x="8" y="${y0 + TOP + s * LS + 4}" class="sn">${nm}</text>` + ln(X0 - 12, y0 + TOP + s * LS, SW - 4, y0 + TOP + s * LS, 'ln')); g += ln(SW - 4, y0 + TOP, SW - 4, y0 + B0, 'bar'); }
    for (let b = 0; b < total; b += 16) { const x = b % r.row ? X(b) - 16 : X0 - 12; g += ln(x, Y(b) + TOP, x, Y(b) + B0, 'bar') + `<text x="${x + 3}" y="${Y(b) + TOP - 6}" class="mk">${b / 16 + 1}</text>`; }
    // the rhythm under the staff, beamed by the beat
    const groups = new Map(); r.ev.forEach(e => { const [t, , len] = e, x = X(t), y = Y(t) + B0 + 10; g += ln(x, len >= 8 ? y + 12 : y, x, y + 20, 'st'); if (len === 3) g += `<circle cx="${x + 5}" cy="${y + 17}" r="1.4" class="dt"/>`;
      if (len < 4) { const k = t / r.beam | 0; groups.has(k) ? groups.get(k).push(e) : groups.set(k, [e]); } });
    for (const q of groups.values()) { const y = Y(q[0][0]) + B0 + 30, a = X(q[0][0]); g += q.length > 1 ? ln(a, y, X(q[q.length - 1][0]), y, 'bm') : ln(a, y, a + 8, y, 'bm'); for (let i = 1; i < q.length; i++) if (q[i - 1][2] === 1 && q[i][2] === 1) g += ln(X(q[i - 1][0]), y - 6, X(q[i][0]), y - 6, 'bm'); }
    // rests: where one note's end is not the next one's start
    [[-1, 0, 0, ''], ...r.ev].forEach((e, i) => { const a = i ? e[0] + e[2] : 0, z = i < r.ev.length ? r.ev[i][0] : total; for (let t = a; t < z; t += 2) g += `<path d="M${X(t) - 3} ${Y(t) + TOP + 24} m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 q5 5 9 -1 l-5 15" class="rs"/>`; });
    // the marks above: palm mutes as a dashed run, harmonics, bends, vibrato, staccato; slurs and slides on the string itself
    r.ev.forEach((e, i) => { const [t, ns, , m] = e, x = X(t), y = Y(t) + TOP - 18, pv = r.ev[i - 1], nx = r.ev[i + 1], run = q => q && q[3].includes('m') && Y(q[0]) === Y(t);
      if (m.includes('m') && !run(pv)) { let j = i; while (run(r.ev[j + 1])) j++; const x2 = X(r.ev[j][0]) + 6; g += `<text x="${x - 7}" y="${y}" class="mk">P.M.</text>`; if (j > i) g += ln(x + 22, y - 3, x2, y - 3, 'pm') + ln(x2, y - 7, x2, y + 1, 'st'); }
      if (m.includes('p')) g += `<text x="${x - 9}" y="${y}" class="mk">P.H.${m.includes('b') ? ' ¼' : ''}</text><path d="M${x - 8} ${y - 12} ${'q3 -5 6 0 q3 5 6 0 '.repeat(4)}" class="vb"/><path d="M${x - 15} ${Y(t) + TOP + 3 * LS} l4 -4 l4 4 l-4 4 z" class="dt"/>`;
      if (m.includes('s')) g += `<circle cx="${x}" cy="${y + 9}" r="1.8" class="dt"/>`;
      if (joined(e)) { const sy = Y(t) + TOP + ns[0][0] * LS, d = Math.sign(pv[1][0][1] - ns[0][1]) * 3; if (m.includes('g')) g += ln(X(pv[0]) + 9, sy - d, x - 9, sy + d, 'sl');
        if (!nx || !joined(nx)) { let j = i; while (joined(r.ev[j])) j--; const a = X(r.ev[j][0]); g += `<path d="M${a} ${sy - 8} Q${(a + x) / 2} ${sy - 19} ${x} ${sy - 8}" class="su"/>`; } } });
    r.ev.forEach(([t, ns], e) => ns.forEach(([s, f]) => { const x = X(t), y = Y(t) + TOP + s * LS, cls = ['fr', S.sel && S.sel.name === name && S.sel.e === e && S.sel.s === s ? 'sel' : '', name === MOP && S.fixedAt === e ? 'ok' : ''].join(' ');
      g += `<g class="${cls}" data-e="${e}" data-s="${s}" tabindex="0" role="button" aria-label="string ${strings[s]}, ${where(r, e)}, fret ${f}"><rect x="${x - 8}" y="${y - 6}" width="16" height="12" rx="2"/><text x="${x}" y="${y + 4}">${f}</text></g>`; }));
    g += `<rect class="ph" x="${X0}" y="${TOP - 8}" width="2" height="${LS * 5 + 16}" style="opacity:0"/>`;
    return `<svg viewBox="0 0 ${SW} ${H}" aria-label="${name}, ${r.bpm} beats a minute">${g}</svg>`;
  }
  function editor(){
    if (!S.sel || S.sel.name !== S.cur) return '<div class="ed dim">select a fret number to hear it and change it</div>';
    const r = data[S.cur], strings = r.tuning.split(' ').reverse(), n = r.ev[S.sel.e][1].find(([s]) => s === S.sel.s);
    return `<div class="ed"><span class="dim">string</span> ${strings[S.sel.s]} <span class="dim">·</span> ${where(r, S.sel.e)} <span class="dim">· fret</span>
      <input id="rf" inputmode="numeric" maxlength="2" value="${n[1]}" aria-label="fret" autocomplete="off"><button class="b" id="rh">hear</button><button class="b" id="ra">apply</button></div>`;
  }
  function draw(){
    const root = document.querySelector('#riff'); if (!root) return;
    $('.files').innerHTML = names.map(n => `<button class="${n === S.cur ? 'on' : ''}" data-n="${n}">${n}</button>`).join('');
    $('.score').innerHTML = svg(S.cur); $('.edit').innerHTML = editor(); $('.msg').className = 'msg ' + S.msgK; $('.msg').textContent = S.msg;
    const inp = $('#rf'); if (inp) { inp.focus(); inp.select(); }
  }
  function say(m, k = ''){ S.msg = m; S.msgK = k; }
  // the check, as version-C2's commit(): same tests in the same order
  function commit(v){
    const r = data[S.cur], sel = S.sel; if (!sel) return; const note = r.ev[sel.e][1].find(([s]) => s === sel.s); v = String(v).trim();
    S.log.push(['commit', S.cur, sel.e, v]);
    if (!/^\d{1,2}$/.test(v) || +v === note[1]) { S.sel = null; return draw(); }
    if (S.cur !== MOP) { say('that one was already right. listen to the others.', 'dim'); S.sel = null; return draw(); }
    const d = unseal('riff', sel.e + ':' + v);
    if (d < 0) { say(WRONG_SPOT[Math.random() * 2 | 0], 'bad'); S.sel = null; return draw(); }
    note[1] = d; S.fixedAt = sel.e; S.solved = true; S.sel = null;
    say('fixed.' + (RIFF_CONFIG.reward != null ? ` the number is ${RIFF_CONFIG.reward}.` : ''), 'ok'); draw(); drawSheet(); playRiff(MOP); ctx.onSolved && ctx.onSolved();
  }
  function onClick(e){
    const f = e.target.closest('[data-n]'); if (f) { S.cur = f.dataset.n; S.sel = null; stop(); return draw(); }
    const fr = e.target.closest('.fr'); if (fr) { if (S.cur === MOP && S.solved) { hear(+fr.dataset.s, data[S.cur].ev[+fr.dataset.e][1].find(([s]) => s === +fr.dataset.s)[1], marksAt(data[S.cur], +fr.dataset.e)); return; }
      S.sel = {name: S.cur, e: +fr.dataset.e, s: +fr.dataset.s}; const n = data[S.cur].ev[S.sel.e][1].find(([s]) => s === S.sel.s); hear(S.sel.s, n[1], marksAt(data[S.cur], S.sel.e)); return draw(); }
    if (e.target.id === 'rp') return S.play ? stop() : playRiff();
    if (e.target.id === 'rh') { const v = $('#rf').value.trim(); if (/^\d{1,2}$/.test(v)) hear(S.sel.s, +v); return; }
    if (e.target.id === 'ra') return commit($('#rf').value);
    if (e.target.id === 'rx') return ctx.closePanel();
  }
  function onKey(e){
    if (e.target.id === 'rf') { e.stopPropagation(); if (e.key === 'Enter') commit(e.target.value); else if (e.key === 'Escape') { S.sel = null; draw(); }
      else if (/^\d$/.test(e.key)) setTimeout(() => { const v = e.target.value.trim(); if (/^\d{1,2}$/.test(v) && S.sel) hear(S.sel.s, +v); }, 0); return; }   // a value you type, you hear
    const fr = e.target.closest && e.target.closest('.fr'); if (fr && (e.key === 'Enter' || e.key === ' ')) { e.stopPropagation(); e.preventDefault(); onClick({target: fr}); }
  }
  function open(){
    const html = `<div id="riff"><div class="src">riffs_to_practice/ · the archive</div><p>One of these tabs has a wrong note in it. Play them, find it, click the number and fix it.</p>
      <div class="files"></div><div class="score"></div><div class="edit"></div>
      <div class="row"><button class="b" id="rp">▶ play</button><span class="msg" aria-live="polite"></span></div><div class="x"><button class="b ghost" id="rx">close</button> <span>esc</span></div></div>`;
    ctx.openPanel(html, () => { const root = document.querySelector('#riff'); root.addEventListener('click', onClick); root.addEventListener('keydown', onKey); root.addEventListener('pointerup', e => e.stopPropagation()); draw(); ctx.hush(); });
    S.log.push(['open']);
  }
  // the sheet on the stand shows the riff: its left page the title and the four names, its right page the tab, a bar to a line, engraved as the panel draws it; after the
  // fix the corrected note is marked and the number pencilled in
  function drawSheet(){
    const t = ctx.sheet; if (!t) return; const c = t.image, g = c.getContext('2d'), r = data[MOP], ink = '#262523'; g.setTransform(c.width / 1024, 0, 0, c.width / 1024, 0, 0); paper(g, 1024, 716);
    const line = (x0, y0, x1, y1, w = 1) => { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }, txt = (s, x, y, f, al = 'center') => { g.font = f; g.textAlign = al; g.fillText(s, x, y); };
    g.fillStyle = g.strokeStyle = ink; const serif = 'Georgia, serif', mono = 'ui-monospace, Consolas, monospace';
    txt('riffs to practice', 258, 118, '600 34px ' + serif); txt('(one of them has a wrong note)', 258, 148, 'italic 17px ' + serif); line(158, 176, 358, 176, .8);
    names.forEach((n, i) => { txt(String(i + 1), 128, 226 + i * 38, 'italic 15px ' + serif, 'left'); txt(n, 156, 226 + i * 38, '17px ' + mono, 'left'); });
    if (!S.solved) for (let k = 0; k < 5; k++) line(120, 452 + k * 9, 396, 452 + k * 9, .5);   // an empty staff, waiting
    txt('Master of Puppets', 766, 62, '600 26px ' + serif); txt(`${r.tuning}   ·   ${r.bpm} beats a minute   ·   all down-strokes`, 766, 86, 'italic 13px ' + serif);
    const strings = r.tuning.split(' ').reverse(), x0 = 584, w = 392, LS = 14, RG = 146, bars = r.ev.reduce((m, [t]) => Math.max(m, (t / 16 | 0) + 1), 0);
    for (let b = 0; b < bars; b++) { const y0 = 128 + b * RG, X = q => x0 + 16 + (q % 16) * (w - 24) / 16; g.strokeStyle = g.fillStyle = ink;
      strings.forEach((nm, s) => { txt(nm, 562, y0 + s * LS + 4, '11px ' + mono); line(x0 - 8, y0 + s * LS, x0 + w, y0 + s * LS, .7); }); line(x0 - 8, y0, x0 - 8, y0 + 5 * LS, 1.6); line(x0 + w, y0, x0 + w, y0 + 5 * LS, 1.6); txt(String(b + 1), x0 - 2, y0 - 7, 'italic 11px ' + serif, 'left');
      const E = r.ev.map((e, i) => [e, i]).filter(([e]) => (e[0] / 16 | 0) === b), y = y0 + 5 * LS; let from = null;
      E.forEach(([[q, ns, len, m], i], k) => { const x = X(q); g.fillStyle = g.strokeStyle = ink; line(x, y + 9, x, y + 25, 1.1); const nx = E[k + 1]; if (len < 4 && nx && (nx[0][0] / 8 | 0) === (q / 8 | 0) && nx[0][2] < 4) line(x, y + 25, X(nx[0][0]), y + 25, 3.4);
        if (m.includes('m') && from === null) { from = x; txt('P.M.', x - 6, y0 - 9, 'italic 10px ' + serif, 'left'); } if (from !== null && (!m.includes('m') || !nx)) { from = null; }
        ns.forEach(([s, f]) => { const yy = y0 + s * LS, on = i === S.fixedAt, fw = String(f).length * 9 + 5; g.fillStyle = '#efeadf'; g.fillRect(x - fw / 2, yy - 7, fw, 14); g.fillStyle = on ? '#9a4a1c' : ink; txt(String(f), x, yy + 5.5, `${on ? 700 : 600} 15px ` + mono); if (on) { g.strokeStyle = '#9a4a1c'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, yy, 13, 11, -.2, 0, 7); g.stroke(); } }); }); }
    if (S.solved && RIFF_CONFIG.reward != null) { g.fillStyle = '#8a3a24'; g.save(); g.translate(262, 590); g.rotate(-.05); txt(String(RIFF_CONFIG.reward), 0, 0, 'italic 220px ' + serif); g.restore(); }   // pencilled on the title page
    t.needsUpdate = true;
  }
  drawSheet();
  return {open, close: stop, isSolved: () => S.solved, glow: () => S.solved ? .03 : .16, playRiff, state: S, data,
    test: {unseal, commitAt(name, e, s, v){ S.cur = name; S.sel = {name, e, s}; commit(v); return S.msg; }}};
}

// the score's look: the panel's own language, a little wider; a paper-dark staff, frets that light when chosen
export const RIFF_CSS = `
#panel .in:has(#riff){max-width:min(900px,82vw)}
#riff .files{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 16px}
#riff .files button,#riff .b{font:11px var(--mono);letter-spacing:.06em;color:var(--mute);background:none;border:1px solid var(--faint);padding:6px 10px;cursor:pointer}
#riff .files button.on{color:var(--ink);border-color:#6f6a62}
#riff .b:hover,#riff .files button:hover{color:var(--ink)}
#riff .score{overflow-x:auto;padding:10px 0 4px;border-top:1px solid var(--faint);border-bottom:1px solid var(--faint)}
#riff svg{display:block;width:100%;min-width:640px;max-height:54vh;font:12px var(--mono)}
#riff .ln{stroke:#55585c;stroke-width:1}#riff .bar{stroke:#6a6d70;stroke-width:1}#riff .st,#riff .bm{stroke:#9a978f;stroke-width:1.3}#riff .bm{stroke-width:3}#riff .pm{stroke:#7d7a73;stroke-dasharray:5 4}#riff .su,#riff .rs,#riff .vb{fill:none;stroke:#9a978f;stroke-width:1.3}#riff .sl{stroke:#9a978f;stroke-width:1.3}#riff .dt{fill:#9a978f}#riff .mk{fill:var(--mute);font-size:10px}
#riff .sn{fill:var(--mute);font-size:11px}
#riff .fr{cursor:pointer}#riff .fr rect{fill:#0b0b0c;stroke:none}#riff .fr text{fill:var(--ink);text-anchor:middle;font-weight:500}
#riff .fr:hover rect,#riff .fr:focus rect{fill:#1b1c1e;outline:none}#riff .fr.sel rect{fill:#3a2f22;stroke:#d9b98a}#riff .fr.ok text{fill:#e8c48c}#riff .fr:focus{outline:none}
#riff .ph{fill:#d9b98a;transition:opacity .2s}
#riff .ed{font:12px var(--mono);color:var(--ink);margin:14px 0 4px;min-height:30px;display:flex;align-items:center;gap:8px}
#riff .ed input{width:42px;font:600 14px var(--mono);color:var(--ink);background:#111214;border:1px solid #6f6a62;padding:5px 6px;text-align:center}
#riff .dim{color:var(--mute)}
#riff .row{display:flex;align-items:center;gap:16px;margin-top:10px}
#riff .msg{font:12px var(--mono);color:var(--ink)}#riff .msg.bad{color:#c9a27a}#riff .msg.ok{color:#e8c48c}#riff .msg.dim{color:var(--mute)}
#riff .x{font:10px var(--mono);letter-spacing:.14em;color:var(--faint);margin-top:26px}#riff .b.ghost{border-color:transparent;padding-left:0}`;
