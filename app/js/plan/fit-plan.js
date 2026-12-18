'use strict';
/* =====================================================================
   "Stay fit": a plan for feeling good and staying strong, not for maximum
   muscle. It follows the WHO and ACSM advice for adults (and older adults):
   strength training for every big muscle group 2–3 times a week, plus balance
   work and carrying, with fewer sets than a muscle-building plan.
   Each full-body workout has a squat or leg press, a push, a pull, a carry or
   a balance exercise, and core. Cardio is switched on so you also see your
   150 minutes of walking or other cardio a week.
   ===================================================================== */
Object.assign(PAT, {
  carry:['farmer_carry','single_leg_balance'],
  balance:['single_leg_balance','bird_dog','step_up','bw_reverse_lunge']
});
Object.assign(TPL, {
  FIT1:{k:'full', s:[['squat',1,'main'],['hpush',1,'main'],['hpull',1,'main'],['hamiso',2,'acc'],['carry',2,'acc'],['core',3,'acc']]},
  FIT2:{k:'full', s:[['hinge',1,'main'],['ipush',1,'main'],['vpull',1,'main'],['lunge',2,'acc'],['balance',2,'acc'],['core2',3,'acc']]},
  FIT3:{k:'full', s:[['legpress',1,'main'],['hpushB',1,'main'],['hpull2',1,'main'],['glute',2,'acc'],['carry',2,'acc'],['reardelt',3,'acc']]}
});
DAYS.fit = {n:'Full body', t:['FIT1','FIT2','FIT3']};
SPLIT_PRESETS.push(
  {id:'fit2', n:'Stay fit, full body', d:['fit','fit'], fit:true, about:'Every big muscle, balance and core, twice a week.'},
  {id:'fit3', n:'Stay fit, full body', d:['fit','fit','fit'], fit:true, about:'Every big muscle, balance and core, three times a week.'},
  {id:'fit4', n:'Stay fit, full body', d:['fit','fit','fit','fit'], fit:true, about:'Four short full-body workouts with balance and core.'}
);
const FIT_NEED = ['chestM','lats','upperback','quads','hams','glutes','abs'];
const wantsFitPlan = p => (p || P()).goal === 'general';
{ const base = bestSplit; bestSplit = days => wantsFitPlan() ? (SPLIT_PRESETS.find(x => x.fit && x.d.length === days) || base(days)) : base(days); }
// Fewer sets: enough to stay strong, never wiped out
{ const base = volScale; volScale = () => { const x = base(); if (P().goal === 'general') Object.assign(x, {min:x.min * .5, lo:x.lo * .75, hi:x.hi * .8, max:x.max * .9}); return x; }; }
// 55 and older: balance and carrying matter as much as the lifts (fewer falls), so they're never the first thing cut for time
{ const base = buildWorkout; buildWorkout = (key, name, i) => {
  const t = TPL[key]; if (!/^FIT/.test(key) || !(num(P().age) >= 55)) return base(key, name, i);
  TPL[key] = {...t, s:t.s.map(([p, pr, role, x]) => ['carry', 'balance'].includes(p) ? [p, 1, role, x] : [p, pr, role, x])};
  try { return base(key, name, i); } finally { TPL[key] = t; }
}; }
