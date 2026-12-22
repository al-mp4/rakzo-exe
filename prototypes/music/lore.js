// THE ARCHIVE'S TEXT (Music Room brief, stage 8). DRAFTS FOR THE OWNER'S REVIEW: none of this wording is approved yet.
// pick one with ?lore=1..4 (default 1), edit the strings here; nothing else in the game depends on the words.
// shown once on the first arrival, after the piano's light comes up; read again at the plaque by the dock.
// a small card, not a panel: it never stops you moving, x (or a tap) puts it away, and it leaves on its own
export const LORE_DRAFTS = [
  {name: 'the README voice',   // the same person who wrote README.txt, a little quieter
    head: 'sector 01 · the archive of unplayed songs',
    lines: ['this is where the songs go that nobody got around to playing.', 'I filled it with your things. the guitars, the drums, the piano. it seemed less empty that way.', 'one of the scores by the piano has a wrong note in it. you will hear it.']},
  {name: 'the archive, plainly',
    head: 'the archive of unplayed songs',
    lines: ['Every song that was almost played ends up somewhere. Down here, apparently.', 'The instruments were chosen for you. Someone left them where the light could find them.', 'One riff on the stand is wrong.']},
  {name: 'someone was here',
    head: 'the archive of unplayed songs',
    lines: ['The archive keeps every song that was never played.', 'Someone has been here before you. They set out the stands, tuned the strings, and left the lights for you to find.', 'They also left one note wrong. On purpose, probably.']},
  {name: 'minimal',
    head: 'sector 01',
    lines: ['the archive of unplayed songs.', 'assembled for rakzo, from things rakzo loves.', 'listen before you touch anything.']},
];

export function createLore({touch = false} = {}){
  const pick = clampI(+(new URLSearchParams(location.search).get('lore') || 1), 1, LORE_DRAFTS.length) - 1, D = LORE_DRAFTS[pick];
  const el = document.createElement('div'); el.id = 'lore'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="h">${D.head}</div>${D.lines.map(l => `<p>${l}</p>`).join('')}<div class="k">${touch ? 'tap to put away' : 'x · put away'}</div>`;
  document.body.appendChild(el);
  let timer = 0, shown = 0;
  function show(again = false){
    clearTimeout(timer); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); shown++;
    [...el.querySelectorAll('p')].forEach((p, i) => p.style.transitionDelay = (again ? .2 + i * .5 : 1.2 + i * 2.2) + 's');
    timer = setTimeout(hide, (again ? 18 : 30) * 1000);
  }
  function hide(){ clearTimeout(timer); el.classList.remove('on'); }
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'x' && el.classList.contains('on')) hide(); });
  el.addEventListener('pointerup', e => { e.stopPropagation(); hide(); });
  return {show, hide, get open(){ return el.classList.contains('on'); }, get shown(){ return shown; }, draft: D, pick};
}
const clampI = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : a;

export const LORE_CSS = `
#lore{position:fixed;left:50%;bottom:9vh;transform:translate(-50%,8px);max-width:min(560px,84vw);padding:20px 26px 16px;background:linear-gradient(180deg,rgba(8,8,9,.72),rgba(8,8,9,.6));border-left:1px solid rgba(232,196,140,.35);opacity:0;visibility:hidden;pointer-events:none;transition:opacity 1.6s var(--ease),transform 1.6s var(--ease),visibility 0s 1.6s;z-index:5}
#lore.on{opacity:1;visibility:visible;transform:translate(-50%,0);pointer-events:auto;transition-delay:0s}
#lore .h{font:10px var(--mono);letter-spacing:.16em;color:#b9a888;text-transform:uppercase;margin-bottom:12px}
#lore p{font:300 16px/1.55 var(--disp);color:var(--ink);margin:0 0 8px;opacity:0;transition:opacity 1.8s var(--ease)}
#lore.on p{opacity:1}
#lore .k{font:10px var(--mono);letter-spacing:.14em;color:var(--faint);margin-top:12px}`;
