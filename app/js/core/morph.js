'use strict';
/* ---------- updating the screen: change only what's different ----------
   Spotter builds each screen as HTML. Instead of replacing the whole screen every time,
   morph() compares the new HTML with what's on screen and only touches what changed,
   so photos, drawings, animations and the text field you're typing in are left alone. */
function morph(el, html){
  const t = document.createElement('template'); t.innerHTML = html;
  morphKids(el, t.content);
}
const sameNode = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || (a.id || '') === (b.id || ''));
function morphKids(a, b){
  const an = [...a.childNodes], bn = [...b.childNodes];
  bn.forEach((y, i) => {
    const x = an[i];
    if (!x){ a.appendChild(y); return; }
    if (!sameNode(x, y)){ a.replaceChild(y, x); return; }
    if (x.nodeType !== 1){ if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
    morphAttrs(x, y);
    morphKids(x, y);
  });
  for (let i = an.length - 1; i >= bn.length; i--) a.removeChild(an[i]);
}
function morphAttrs(x, y){
  [...x.attributes].forEach(at => { if (!y.hasAttribute(at.name)) x.removeAttribute(at.name); });
  [...y.attributes].forEach(at => { if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value); });
  if ((x.tagName === 'INPUT' || x.tagName === 'TEXTAREA' || x.tagName === 'SELECT') && x !== document.activeElement){
    if (x.type === 'checkbox' || x.type === 'radio') x.checked = y.hasAttribute('checked');
    else { const v = x.tagName === 'TEXTAREA' ? y.textContent : (y.getAttribute('value') || ''); if (x.value !== v) x.value = v; }
  }
}

/* Today: show or hide the exercise list without touching the photo */
ACT.herolist = () => {
  UI.heroOpen = !UI.heroOpen;
  const hero = document.querySelector('.h3'), pg = S.program, nw = pg && pg.workouts[pg.next];
  if (!hero || !nw){ keepScroll(() => {}); return; }
  const btn = hero.querySelector('[data-a="herolist"]');
  if (btn){ btn.setAttribute('aria-expanded', String(UI.heroOpen)); btn.setAttribute('aria-label', `${UI.heroOpen ? 'Hide' : 'Show'} the exercises`); }
  const next = hero.nextElementSibling, open = next && next.classList.contains('h3-list');
  if (UI.heroOpen && !open) hero.insertAdjacentHTML('afterend', `<div class="card h3-list">${todayList(nw)}</div>`);
  if (!UI.heroOpen && open){
    if (reduceMotion()) next.remove();
    else { next.classList.add('closing'); setTimeout(() => next.remove(), 220); }
  }
};

/* Muscle map: back to both sides plays the opening animation in reverse */
ACT.mmpair = () => {
  const sd = UI.mm.side; UI.mm = {stage:'pair', side:sd, part:null}; mmSwapCard();
  const p = document.getElementById('mmpair'); if (!p || reduceMotion()) return;
  p.classList.add('notrans', 'focus-' + sd);
  void p.offsetWidth;
  p.classList.remove('notrans');
  requestAnimationFrame(() => p.classList.remove('focus-' + sd));
};
