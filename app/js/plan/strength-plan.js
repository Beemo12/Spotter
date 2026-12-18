'use strict';
/* =====================================================================
   A strength plan for experienced lifters (goal: Get stronger).
   Built around the big four: squat, bench press, deadlift and overhead press.
   Each gets a heavy day of its own as the first lift ("top" lift: 3–5 reps for
   advanced lifters, 4–6 for intermediates, long rests), then a lighter variation
   of another big lift, then the accessories that keep the rest of you growing.
   Research on strength: practising the lift you want to get better at, heavy and
   often, beats only doing similar exercises (specificity), and 2–3 heavy sessions
   per lift per week work well for trained lifters.
   ===================================================================== */
Object.assign(PAT, {
  sqmain:['bb_squat','smith_squat','hack_squat','leg_press','goblet','bw_bulgarian'],
  benchmain:['bb_bench','smith_bench','db_bench','machine_chest','pushup'],
  dlmain:['bb_deadlift','sumo_deadlift','bb_rdl','smith_rdl','db_rdl','bw_single_rdl'],
  ohpmain:['bb_ohp','smith_ohp','db_ohp','machine_ohp','pike_pushup'],
  sq2:['front_squat','hack_squat','leg_press','smith_squat','goblet','bw_split_squat'],
  bench2:['cg_bench','incline_bb','incline_db','db_bench','diamond_pushup'],
  dl2:['bb_rdl','smith_rdl','db_rdl','back_ext','bw_single_rdl'],
  ohp2:['db_ohp','machine_ohp','smith_ohp','arnold','pike_pushup'],
  row2:['bb_row','pendlay_row','cs_db_row','seated_row','machine_row','ring_row','table_row']
});
Object.assign(TPL, {
  STS:{k:'lower', s:[['sqmain',1,'main','top'],['dl2',1,'main'],['lunge',2,'acc'],['hamiso',2,'acc'],['calf',3,'acc'],['core',3,'acc']]},
  STB:{k:'upper', s:[['benchmain',1,'main','top'],['row2',1,'main'],['ohp2',2,'acc'],['vpull',2,'acc'],['tri',2,'acc'],['reardelt',3,'acc']]},
  STD:{k:'lower', s:[['dlmain',1,'main','top'],['sq2',1,'main'],['glute',2,'acc'],['hamiso',2,'acc'],['calf',3,'acc'],['core2',3,'acc']]},
  STO:{k:'upper', s:[['ohpmain',1,'main','top'],['bench2',1,'main'],['vpull',1,'main'],['hpull2',2,'acc'],['latraise',2,'acc'],['bi',2,'acc']]},
  STF1:{k:'full', s:[['sqmain',1,'main','top'],['benchmain',1,'main','top'],['row2',1,'main'],['hamiso',2,'acc'],['tri',2,'acc'],['core',3,'acc']]},
  STF2:{k:'full', s:[['dlmain',1,'main','top'],['ohpmain',1,'main','top'],['vpull',1,'main'],['lunge',2,'acc'],['latraise',2,'acc'],['bi',3,'acc']]},
  STF3:{k:'full', s:[['benchmain',1,'main','top'],['sq2',1,'main'],['hpull2',1,'main'],['glute',2,'acc'],['reardelt',2,'acc'],['calf',3,'acc']]}
});
Object.assign(DAYS, {
  ssquat:{n:'Squat day', t:['STS']}, sbench:{n:'Bench day', t:['STB']}, sdead:{n:'Deadlift day', t:['STD']}, spress:{n:'Press day', t:['STO']},
  sfull:{n:'Full body strength', t:['STF1','STF2','STF3']}
});
DAY_ORDER.push('ssquat', 'sbench', 'sdead', 'spress', 'sfull');
SPLIT_PRESETS.push(
  {id:'str2', n:'Strength, full body', d:['sfull','sfull'], strength:true, about:'Squat, bench, deadlift and press, heavy, twice a week.'},
  {id:'str3', n:'Strength, full body', d:['sfull','sfull','sfull'], strength:true, about:'The big lifts three times a week, each heavy at least once.'},
  {id:'str4', n:'Strength: squat, bench, deadlift, press', d:['ssquat','sbench','sdead','spress'], strength:true, about:'A heavy day for each big lift, plus a lighter version of another.'},
  {id:'str5', n:'Strength + upper body', d:['ssquat','sbench','sdead','spress','upper'], strength:true, about:'The four big-lift days, plus an upper-body day for muscle.'},
  {id:'str6', n:'Strength + upper and lower', d:['ssquat','sbench','sdead','spress','upper','lower'], strength:true, about:'The four big-lift days, plus an upper and a lower day for muscle.'}
);
// Experienced lifters who want to get stronger get the strength split as Spotter's pick
const wantsStrengthPlan = p => (p || P()).goal === 'strength' && (p || P()).exp !== 'beginner';
{ const base = bestSplit; bestSplit = days => wantsStrengthPlan() ? (SPLIT_PRESETS.find(x => x.strength && x.d.length === days) || base(days)) : base(days); }
const STR_T = {STS:'Squat day', STB:'Bench day', STD:'Deadlift day', STO:'Press day'};
// A "top" lift: heavier and fewer reps than other big lifts, with longer rests
const topReps = () => P().exp === 'advanced' ? [3, 5] : [4, 6];
