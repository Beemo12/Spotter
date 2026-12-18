'use strict';
/* =====================================================================
   "Something hurts today": pick where, and today's workout swaps every exercise
   that tends to load that spot for one that doesn't (the same swaps the Body check
   makes), or skips it when there's no safe swap. Only today: your plan stays as it is.
   ===================================================================== */
const HURT_AREAS = [
  ['shoulder', 'Shoulder', 'Pressing, dips and deep stretches'],
  ['lowback', 'Lower back', 'Heavy bending, deadlifts and barbell squats'],
  ['knee', 'Knee', 'Deep squats, lunges and jumps']
];
function hurtToday(area){
  const a = S.active, p = P(), changes = [];
  const keepIssues = p.issues; p.issues = [...new Set([...keepIssues, area])];
  try {
    const used = new Set(a.ex.map(x => x.ex));
    for (let i = a.ex.length - 1; i >= 0; i--){
      const x = a.ex[i], e = EXM[x.ex];
      if (!e || !e.a.includes(area) || x.sets.some(s => s.done)) continue;
      const id = x.p && pick(x.p, used);
      if (id && id !== x.ex && !EXM[id].a.includes(area)){
        const n = EXM[id], role = x.role || 'acc';
        changes.unshift(`${e.n} → ${n.n}`); used.add(id);
        Object.assign(x, {ex:id, rep:repsFor(n, role), rest:restFor(n, role)});
        x.sets = x.sets.filter(s => kindOf(s) === 'work').map(() => ({w:'', r:'', done:false}));
      } else { changes.unshift(`${e.n}: skipped today`); a.ex.splice(i, 1); }
    }
  } finally { p.issues = keepIssues; }
  a.hurt = area; autoRamp(a); S.flow = {mode:'idle'}; UI.wFocus = null; save();
  return changes;
}
SHEETS.hurt = () => `<h2>Something hurts today?</h2><p class="muted">Pick where. Spotter swaps the exercises that load it for ones that don’t, just for today.</p>`
  + HURT_AREAS.map(([k, n, s]) => `<button class="navrow" data-a="hurtpick" data-v="${k}"><span>${n}<small>${s}</small></span></button>`).join('')
  + `<button class="navrow" data-a="dltoday" data-v="1"><span>Sore or tired all over<small>Make today a deload: fewer sets, lighter</small></span></button>`
  + `<p class="note">Sharp pain, or pain that doesn’t go away? Stop and see a physio or doctor. If it keeps coming back, add it to your Body check in Settings.</p><button class="btn block mt" data-a="sclose">Close</button>`;
SHEETS.hurtdone = () => { const z = UI.hurtRes || []; return `<h2>Today’s workout is changed</h2>${z.length ? `<ul>${z.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : '<p class="muted">Nothing in today’s workout loads that spot. Go easy, and stop if it hurts.</p>'}<p class="note">Only today. Your plan stays the same.</p><button class="btn primary block mt" data-a="sclose">OK</button>`; };
Object.assign(ACT, {
  hurt: () => openSheet({type:'hurt'}),
  hurtpick: t => { UI.hurtRes = hurtToday(t.dataset.v); render(); openSheet({type:'hurtdone'}); }
});
// In the workout menu, next to the deload options
{ const base = SHEETS.wkmenu; SHEETS.wkmenu = s => base(s).replace('<button class="navrow" data-a="woverview2">', `<button class="navrow" data-a="hurt"><span>Something hurts today<small>Swap the exercises that load it, just for today</small></span></button><button class="navrow" data-a="woverview2">`); }
