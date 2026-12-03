'use strict';
/* =====================================================================
   Famous programs: well-known free programs, done as written (exercises,
   sets and reps), with Spotter's own weight progression: hit the top of the
   rep range and that set gets heavier next time. Missing equipment is swapped
   for the closest exercise your gym has. Pick one in Your split.
   ===================================================================== */
// day: [name, kind, [[exercise, sets, low reps, high reps, rest in seconds (optional)], ...]]
const FAMOUS = {
  sl5x5: {n:'StrongLifts 5×5', lvl:'Beginner · strength', days:3,
    about:'Three big lifts a day, 5 sets of 5, two workouts that alternate. Simple and great for getting strong fast in your first year.',
    w:[['Workout A', 'full', [['bb_squat', 5, 5, 5, 180], ['bb_bench', 5, 5, 5, 180], ['bb_row', 5, 5, 5, 180]]],
       ['Workout B', 'full', [['bb_squat', 5, 5, 5, 180], ['bb_ohp', 5, 5, 5, 180], ['bb_deadlift', 1, 5, 5, 180]]]]},
  gzclp: {n:'GZCLP', lvl:'Beginner · strength and size', days:4,
    about:'One heavy lift (5 × 3), one medium lift (3 × 10) and one light exercise (3 × 15) every day. Strength plus more muscle than a pure 5×5.',
    w:[['Day 1', 'full', [['bb_squat', 5, 3, 3, 180], ['bb_bench', 3, 10, 10, 120], ['lat_pulldown', 3, 15, 25, 75]]],
       ['Day 2', 'full', [['bb_ohp', 5, 3, 3, 180], ['bb_deadlift', 3, 10, 10, 150], ['one_arm_row', 3, 15, 25, 75]]],
       ['Day 3', 'full', [['bb_bench', 5, 3, 3, 180], ['bb_squat', 3, 10, 10, 150], ['lat_pulldown', 3, 15, 25, 75]]],
       ['Day 4', 'full', [['bb_deadlift', 5, 3, 3, 180], ['bb_ohp', 3, 10, 10, 120], ['one_arm_row', 3, 15, 25, 75]]]]},
  phul: {n:'PHUL', lvl:'Intermediate · strength and size', days:4,
    about:'Power Hypertrophy Upper Lower: two heavy days (3–5 reps) and two muscle days (8–12 reps) a week.',
    w:[['Upper power', 'upper', [['bb_bench', 4, 3, 5, 180], ['incline_db', 3, 6, 10], ['bb_row', 4, 3, 5, 180], ['lat_pulldown', 3, 6, 10], ['bb_ohp', 3, 5, 8], ['ez_curl', 3, 6, 10], ['ez_skull', 3, 6, 10]]],
       ['Lower power', 'lower', [['bb_squat', 4, 3, 5, 180], ['bb_deadlift', 3, 3, 5, 180], ['leg_press', 4, 10, 15], ['leg_curl', 3, 6, 10], ['calf_machine', 4, 6, 10]]],
       ['Upper muscle', 'upper', [['incline_bb', 4, 8, 12], ['db_fly', 3, 8, 12], ['seated_row', 4, 8, 12], ['one_arm_row', 3, 8, 12], ['db_lat_raise', 3, 8, 12], ['incline_curl', 3, 8, 12], ['rope_pushdown', 3, 8, 12]]],
       ['Lower muscle', 'lower', [['front_squat', 4, 8, 12], ['walking_lunge', 3, 8, 12], ['leg_ext', 3, 10, 15], ['leg_curl', 3, 10, 15], ['seated_db_calf', 3, 8, 12], ['leg_press_calf', 3, 8, 12]]]]},
  rppl: {n:'Reddit PPL', lvl:'Beginner to intermediate · size', days:6,
    about:'The free push, pull, legs program from r/Fitness: every muscle twice a week, a heavy 5×5 lift each day, then muscle work.',
    w:[['Pull A', 'pull', [['bb_deadlift', 1, 5, 5, 180], ['lat_pulldown', 3, 8, 12], ['seated_row', 3, 8, 12], ['face_pull', 5, 15, 20, 60], ['hammer_curl', 4, 8, 12], ['db_curl', 4, 8, 12]]],
       ['Push A', 'push', [['bb_bench', 5, 5, 5, 180], ['bb_ohp', 3, 8, 12], ['incline_db', 3, 8, 12], ['rope_pushdown', 3, 8, 12], ['oh_cable_ext', 3, 8, 12], ['db_lat_raise', 3, 15, 20, 60]]],
       ['Legs A', 'lower', [['bb_squat', 3, 5, 5, 180], ['bb_rdl', 3, 8, 12], ['leg_press', 3, 8, 12], ['leg_curl', 3, 8, 12], ['calf_machine', 5, 8, 12]]],
       ['Pull B', 'pull', [['bb_row', 5, 5, 5, 180], ['lat_pulldown', 3, 8, 12], ['seated_row', 3, 8, 12], ['face_pull', 5, 15, 20, 60], ['hammer_curl', 4, 8, 12], ['db_curl', 4, 8, 12]]],
       ['Push B', 'push', [['bb_ohp', 5, 5, 5, 180], ['bb_bench', 3, 8, 12], ['incline_db', 3, 8, 12], ['rope_pushdown', 3, 8, 12], ['oh_cable_ext', 3, 8, 12], ['db_lat_raise', 3, 15, 20, 60]]],
       ['Legs B', 'lower', [['bb_squat', 3, 5, 5, 180], ['bb_rdl', 3, 8, 12], ['leg_press', 3, 8, 12], ['leg_curl', 3, 8, 12], ['calf_machine', 5, 8, 12]]]]}
};
const famKey = (p = P()) => { const k = String(p.split || ''); return k.startsWith('fam:') && FAMOUS[k.slice(4)] ? k.slice(4) : null; };
const patOf = id => Object.keys(PAT).find(k => PAT[k].includes(id)) || '';

function famProgram(key){
  const f = FAMOUS[key];
  const ws = f.w.map(([name, k, list], i) => {
    const used = new Set(), slots = [];
    list.forEach(([id, sets, lo, hi, rest], j) => {
      let ex = EXM[id] && okEx(EXM[id]) ? id : (altsFor(id, patOf(id)).filter(x => !used.has(x))[0] || null);
      if (!ex) return; used.add(ex);
      const e = EXM[ex], role = j < 2 && e.k !== 'i' ? 'main' : 'acc';
      slots.push({p:patOf(ex) || patOf(id), ex, pr:1, role, f:false, sets, rep:[lo, hi], rest:rest || restFor(e, role), ...(ex !== id ? {was:id} : {})});
    });
    return {id:'fam_' + key + i, key:'fam_' + key + i, name, k, slots, cut:[], fam:true};
  });
  applyPlanOps(ws);
  return {name:f.n, workouts:ws, next:0, built:Date.now(), v:3, fixed:key};
}
{ const base = makeProgram; makeProgram = function(){ const k = famKey(); return k ? famProgram(k) : base(); }; }
{ const base = wTitle; wTitle = w => w && w.fam ? w.name : base(w); }
{ const base = currentSplit; currentSplit = p => { const k = famKey(p || P()); if (!k) return base(p);
  const f = FAMOUS[k]; return {id:'fam:' + k, n:f.n, d:f.w.map(x => ({upper:'upper', lower:'lower', push:'push', pull:'pull'}[x[1]] || 'full')), fam:true}; }; }
{ const base = volumeAdvice; volumeAdvice = (...a) => famKey() ? 'This program is done as written. Add an extra day for these muscles, or switch to a Spotter split.' : base(...a); }

/* ---------- picking one, in Your split ---------- */
{ const base = SHEETS.split; SHEETS.split = s => {
  const cur = famKey(), rows = Object.entries(FAMOUS).map(([k, f]) => { const on = cur === k;
    return `<button class="navrow sp-row" data-a="splitpick" data-v="fam:${k}" aria-pressed="${on}"><span>${esc(f.n)}<small>${esc(f.about)}</small><small class="sp-meta">${f.days} days · ${esc(f.lvl)}</small></span>${on ? CHECK_I : ''}</button>`; }).join('');
  return base(s).replace('<h3 class="sp-h">Your own</h3>', `<h3 class="sp-h">Famous programs</h3><p class="small muted" style="margin:0 0 8px">Done exactly as written, with Spotter’s weight progression. Your own sets per muscle rules don’t apply.</p>${rows}<h3 class="sp-h">Your own</h3>`);
}; }
{ const base = ACT.splitpick; ACT.splitpick = t => {
  const v = t.dataset.v; if (!String(v).startsWith('fam:')) return base(t);
  const p = P(), f = FAMOUS[v.slice(4)]; p.split = v; const msg = setDays(f.days);
  save(); closeSheet(); replan(); render(); toast(`${f.n} it is.${msg}`);
}; }
