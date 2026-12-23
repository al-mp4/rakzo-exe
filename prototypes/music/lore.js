// THE CLUB'S TEXT, the owner's own words (2026-12-23). shown once on the first arrival; read again at the plaque by the dock.
// a small card, not a panel: it never stops you moving, x (or a tap) puts it away, and it leaves on its own
export const LORE = {head: 'sector 01 · unvisited stage',
  lines: ['this is the jazz club nobody ever got around to visiting.', 'I set it up for you anyway. the mic, the grand piano, the empty tables. it seemed less quiet that way.', 'one of the scores by the piano has a wrong note in it. you will hear it.']};

export function createLore({touch = false} = {}){
  const el = document.createElement('div'); el.id = 'lore'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="h">${LORE.head}</div>${LORE.lines.map(l => `<p>${l}</p>`).join('')}<div class="k">${touch ? 'tap to put away' : 'x · put away'}</div>`;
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
  return {show, hide, get open(){ return el.classList.contains('on'); }, get shown(){ return shown; }};
}

export const LORE_CSS = `
#lore{position:fixed;left:50%;bottom:9vh;transform:translate(-50%,8px);max-width:min(560px,84vw);padding:20px 26px 16px;background:linear-gradient(180deg,rgba(8,8,9,.72),rgba(8,8,9,.6));border-left:1px solid rgba(232,196,140,.35);opacity:0;visibility:hidden;pointer-events:none;transition:opacity 1.6s var(--ease),transform 1.6s var(--ease),visibility 0s 1.6s;z-index:5}
#lore.on{opacity:1;visibility:visible;transform:translate(-50%,0);pointer-events:auto;transition-delay:0s}
#lore .h{font:10px var(--mono);letter-spacing:.16em;color:#b9a888;text-transform:uppercase;margin-bottom:12px}
#lore p{font:300 16px/1.55 var(--disp);color:var(--ink);margin:0 0 8px;opacity:0;transition:opacity 1.8s var(--ease)}
#lore.on p{opacity:1}
#lore .k{font:10px var(--mono);letter-spacing:.14em;color:var(--faint);margin-top:12px}`;
