'use strict';
/* =====================================================================
   Training at home or with bodyweight only (calisthenics).
   Where you train is a choice in the setup and for every gym in Your gyms:
     gym    a commercial gym: machines, cables and free weights
     home   what you have at home: dumbbells, bands, a pull-up bar…
     bw     bodyweight only, plus a pull-up bar, rings or bands if you have them
   Spotter picks exercises from what's available, so a home plan uses push-ups,
   split squats and band rows where a gym plan uses machines.
   ===================================================================== */
const PLACES = [
  ['gym', 'At a gym', 'Machines, cables and free weights.'],
  ['home', 'At home', 'Dumbbells, bands or a pull-up bar. Tick what you have.'],
  ['bw', 'Bodyweight only', 'Calisthenics: push-ups, pull-ups, squats. No weights needed.']
];
// The equipment worth asking about in each place
const PLACE_EQ = {home:['db', 'kb', 'bb', 'ez', 'pullbar', 'band', 'rings', 'cardio'], bw:['pullbar', 'rings', 'band']};
function placeEquip(place){
  if (place === 'home') return Object.fromEntries(EQL.map(([k]) => [k, ['db', 'pullbar', 'band'].includes(k)]));
  if (place === 'bw') return Object.fromEntries(EQL.map(([k]) => [k, k === 'pullbar']));
  return defaultEquip();
}
const placeOf = p => (p || P()).place || 'gym';
const placeName = pl => pl === 'home' ? 'Home' : pl === 'bw' ? 'Bodyweight' : 'My gym';
function equipToggles(eq, place, act){
  const keys = PLACE_EQ[place] || EQL.map(([k]) => k);
  return EQL.filter(([k]) => keys.includes(k)).map(([k, l]) => `<div class="tog"><span>${l}</span>${sw(!!eq[k], act, `data-k="${k}"`)}</div>`).join('');
}
GYM_P.push('place');

/* ---------- picking the right difficulty ----------
   Bodyweight exercises can't get heavier, so they get harder by switching to a tougher version.
   0 = easiest. A beginner starts low, someone experienced starts higher. */
const BW_LEVEL = {
  bw_squat:0, bw_split_squat:1, bw_reverse_lunge:1, bw_bulgarian:2, box_pistol:3,
  incline_pushup:0, pushup:1, deficit_pushup:2, feet_up_pushup:2, archer_pushup:3,
  pike_pushup:1, wall_hspu:3, neg_pullup:0, chinup:1, pullup:2, table_row:0, ring_row:1,
  glute_bridge:0, single_hip_thrust:1, bench_dip:0, dip:2, ring_dip:3, diamond_pushup:1,
  lying_leg_raise:1, hanging_knee:1, hanging_leg_raise:2, slider_curl:1, nordic:3
};
function bwLevelScore(id){
  const lv = BW_LEVEL[id]; if (lv == null) return 0;
  const want = {beginner:0, intermediate:1.5, advanced:2.5}[P().exp] ?? 1;
  return Math.abs(lv - want) * 3;
}
// The next step up once the top of the rep range is easy
const HARDER = {
  bw_squat:'bw_split_squat', bw_split_squat:'bw_bulgarian', bw_reverse_lunge:'bw_bulgarian', bw_bulgarian:'box_pistol',
  incline_pushup:'pushup', pushup:'deficit_pushup', deficit_pushup:'archer_pushup', pike_pushup:'wall_hspu',
  neg_pullup:'pullup', glute_bridge:'single_hip_thrust', bench_dip:'dip', dip:'ring_dip', bw_calf:'single_calf',
  lying_leg_raise:'hanging_leg_raise', hanging_knee:'hanging_leg_raise'
};
const harderOf = id => { const h = HARDER[id]; return h && EXM[h] && okEx(EXM[h]) ? h : null; };

/* ---------- warm-up without a bike ---------- */
W('w_jacks', 'Jumping jacks or marching on the spot', '2 min', 'Easy pace, just get warm.');
{ const base = warmupFor; warmupFor = k => base(k).map(id => id === 'w_bike' && !P().equip.cardio ? 'w_jacks' : id); }

/* ---------- choosing the place: setup, profile settings and Your gyms ---------- */
{ const base = ACT.wzset; ACT.wzset = t => {
  if (t.dataset.k === 'place'){ const d = UI.wiz.d; d.place = t.dataset.v; d.equip = placeEquip(d.place); if (d.place !== 'gym') d.dbMax = Math.min(d.dbMax || 20, 20); render(); return; }
  base(t);
}; }
const placeChips = (cur, act) => `<div class="chips">${PLACES.map(([v, l]) => `<button class="chip" aria-pressed="${cur === v}" data-a="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
Object.assign(ACT, {
  pplace: t => { const p = P(); if (placeOf() === t.dataset.v) return; p.place = t.dataset.v; p.equip = placeEquip(p.place); save(); buildProgram(); keepScroll(() => {}); toast('Plan updated'); },
  gymaddplace: t => { UI.gymAddPlace = t.dataset.v; keepScroll(() => {}); }
});
// A new gym can start as a home or bodyweight setup instead of a copy of this one
{ const base = ACT.gymaddsave; ACT.gymaddsave = () => {
  const pl = UI.gymAddPlace; base(); if (!pl || pl === 'copy') return;
  const p = P(); p.place = pl; p.equip = placeEquip(pl); Object.assign(curGym(), gymSnap()); UI.gymAddPlace = null; save(); buildProgram(); render();
}; }
