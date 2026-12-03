'use strict';
/* =====================================================================
   Show me around: a short tour that lights up where everything is, one
   thing at a time. Runs once after setup (and once for everyone on 3.4),
   and any time from Settings › About › Show me around.
   ===================================================================== */
const TOUR = [
  {sel:'.h3', t:'Today’s workout', b:'Tap Start when you’re at the gym. On a rest day you can still train, or make an Extra day for the muscles you want. ⇄ picks a different workout.'},
  {sel:'.wk3', t:'Your week', b:'Dots are your gym days, outlined days are done. Tap Plan to change your days.'},
  {sel:'#tabs [data-t="plan"]', t:'Plan', b:'Your split, every workout and exercise, and how many sets each muscle gets. Swap exercises and change your split or days here.'},
  {sel:'#tabs [data-t="progress"]', t:'Progress', b:'Your muscle map, strength, history and recaps. Share a recap to your story from there.'},
  {sel:'#tabs [data-t="profile"]', t:'Profile', b:'You and your gym: body, equipment, weights, and anything that hurts.'},
  {sel:'[data-a="menu"]', t:'Settings', b:'Everything else lives here: Extras like food, steps and supplements, how Spotter looks, and your backups.'},
  {sel:'[data-a="fab"]', t:'Quick add', b:'Start a workout, or log your body weight or sleep in two taps.'},
  {sel:null, t:'That’s it', b:'Every feature has one place. You can see this tour again in Settings › About › Show me around.'}
];
function tourEl(){ let el = document.getElementById('tour'); if (!el){ el = document.createElement('div'); el.id = 'tour'; document.body.appendChild(el); } return el; }
function tourShow(){
  const z = UI.tour, el = tourEl(); if (!z){ el.innerHTML = ''; el.className = ''; document.removeEventListener('keydown', tourKey); return; }
  const st = TOUR[z.i], tg = st.sel && document.querySelector(st.sel);
  if (tg && tg.scrollIntoView) tg.scrollIntoView({block:'center', behavior:'instant'});
  const last = z.i === TOUR.length - 1, vw = window.innerWidth, vh = window.innerHeight, pad = 8;
  const r = tg ? tg.getBoundingClientRect() : null;
  const hole = r && r.width ? `<div class="tour-hole" style="left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px"></div>` : '<div class="tour-dim"></div>';
  const w = Math.min(360, vw - 32), below = r && r.bottom + 220 < vh, top = !r || !r.width ? Math.max(16, vh / 2 - 120) : below ? r.bottom + pad + 14 : Math.max(16, r.top - pad - 14 - 210);
  const left = r && r.width ? Math.min(Math.max(16, r.left + r.width / 2 - w / 2), vw - w - 16) : (vw - w) / 2;
  el.className = 'on';
  el.innerHTML = `${hole}<div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tourT" style="left:${left}px;top:${top}px;width:${w}px${r && r.width && !below ? ';transform:translateY(0)' : ''}">
    <small>${z.i + 1} of ${TOUR.length}</small><h3 id="tourT">${st.t}</h3><p>${st.b}</p>
    <div class="tour-btns">${last ? '' : '<button class="btn" data-tour="skip">Skip</button>'}${z.i ? '<button class="btn" data-tour="back">Back</button>' : ''}<button class="btn primary" data-tour="next">${last ? 'Done' : 'Next'}</button></div></div>`;
  // keep the card under its spot when it sits above the target
  if (r && r.width && !below){ const c = el.querySelector('.tour-card'); c.style.top = Math.max(16, r.top - pad - 14 - c.offsetHeight) + 'px'; }
  const nb = el.querySelector('[data-tour="next"]'); if (nb) nb.focus({preventScroll:true});
}
function tourKey(e){ if (!UI.tour) return; if (e.key === 'Escape') tourEnd(); else if (e.key === 'ArrowRight') tourStep(1); else if (e.key === 'ArrowLeft') tourStep(-1); }
function tourStart(){
  if (S.active) { toast('Finish your workout first.'); return; }
  UI.sheet = null; renderSheet(); UI.tab = 'today'; render(); window.scrollTo(0, 0);
  UI.tour = {i:0}; document.addEventListener('keydown', tourKey); setTimeout(tourShow, 120);
}
function tourStep(d){ const z = UI.tour; if (!z) return; z.i += d; if (z.i >= TOUR.length) return tourEnd(); if (z.i < 0) z.i = 0; tourShow(); }
function tourEnd(){ UI.tour = null; S.settings.tourDone = true; save(); tourShow(); window.scrollTo(0, 0); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tour]'); if (!b) return; e.preventDefault(); e.stopPropagation();
  const a = b.dataset.tour; if (a === 'next') tourStep(1); else if (a === 'back') tourStep(-1); else tourEnd(); }, true);
window.addEventListener('resize', () => { if (UI.tour) tourShow(); });
ACT.tour = () => tourStart();

// New users get the tour instead of "What's new"; everyone gets it once
{ const base = vToday; vToday = () => {
  if (S.onboarded && !S.sessions.length && !S.settings.seenNew) S.settings.seenNew = WHATSNEW.v;
  const h = base();
  if (S.onboarded && !S.settings.tourDone && !UI.tour && !UI.sheet && !UI.sq && !UI.wiz && !S.active && UI.tab === 'today' && S.settings.seenNew === WHATSNEW.v && !UI.tourSoon){
    UI.tourSoon = true; setTimeout(() => { UI.tourSoon = false; if (!UI.sheet && !UI.sq && !S.active && UI.tab === 'today' && !S.settings.tourDone && !UI.tour) tourStart(); }, 700); }
  return h; }; }
// Settings › About
{ const base = vSettings; vSettings = function(){ return base().replace('<h2>About</h2><div class="pl3-menu">', `<h2>About</h2><div class="pl3-menu"><button class="navrow ic" data-a="tour">${MORE_I.learn}<span>Show me around<small>A quick tour of where everything is</small></span></button>`); }; }
