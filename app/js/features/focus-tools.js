'use strict';
/* =====================================================================
   Focus mode tools: change your workout without leaving it.
   - Under Log set: − Set, + Set and Remove exercise (for today only), in views/workout.js.
   - ⋯ at the top (both views): make today's workout a deload (half the sets left,
     lighter weights, doesn't count against your progress), or the whole week.
   ===================================================================== */
const DOTS_TOP = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
function deloadToday(on){
  const a = S.active; if (!a) return;
  a.ex.forEach(x => {
    const work = x.sets.filter(s => isWorkSet(s));
    if (on){
      x._full = work.length; const keep = Math.max(1, Math.ceil(work.length / 2));
      for (let i = x.sets.length - 1, n = work.length; i >= 0 && n > keep; i--){ const s = x.sets[i]; if (isWorkSet(s) && !s.done){ x.sets.splice(i, 1); n--; } }
    } else if (x._full){
      for (let n = work.length; n < x._full; n++) x.sets.push({w:'', r:'', done:false});
      delete x._full;
    }
  });
  a.deload = on || undefined; if (!on) delete a.deload;
  S.flow = S.flow && S.flow.mode === 'rest' ? S.flow : {mode:'idle'};
}
SHEETS.wkmenu = () => {
  const a = S.active, week = S.deload && !a.deload && isDeload();
  return `<h2>${esc(a.name)}</h2>`
    + (week ? `<p class="note">You’re in a deload week: every workout is already lighter.</p>`
      : a.deload ? `<button class="navrow" data-a="dltoday" data-v="0"><span>Back to a normal workout<small>Your sets and weights come back</small></span></button>`
      : `<button class="navrow" data-a="dltoday" data-v="1"><span>Make today a deload<small>Half the sets that are left, about 15% lighter, and it won’t count against your progress</small></span></button>`
        + (S.deload ? '' : `<button class="navrow" data-a="dlweek"><span>Make the whole week a deload<small>Every workout for 7 days, then back to normal</small></span></button>`))
    + `<button class="navrow" data-a="woverview2"><span>See all exercises<small>Change, swap or skip any of them</small></span></button>`
    + `<button class="navrow danger" data-a="cancelw"><span>Cancel workout<small>Nothing is saved</small></span></button><button class="btn block mt" data-a="sclose">Close</button>`;
};
Object.assign(ACT, {
  wkmenu: () => openSheet({type:'wkmenu'}),
  dltoday: t => { const on = t.dataset.v === '1'; deloadToday(on); save(); closeSheet(); render(); toast(on ? 'Deload today: lighter and fewer sets. Take it easy.' : 'Back to your normal workout.'); },
  dlweek: () => { closeSheet(); ACT.dlstart(); if (S.active){ deloadToday(true); delete S.active.deload; save(); render(); } },
  woverview2: () => { closeSheet(); UI.wOverview = true; render(); window.scrollTo(0, 0); },
  fmrmset: t => { const x = S.active.ex[+t.dataset.e]; if (x.sets.length < 2) return;
    let i = -1; for (let j = x.sets.length - 1; j >= 0; j--) if (!x.sets[j].done){ i = j; break; }
    if (i < 0) return; x.sets.splice(i, 1); if (!x.sets.some(s => !s.done)) S.flow = {mode:'idle'}; save(); render(); }
});
