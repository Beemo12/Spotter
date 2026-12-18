'use strict';
/* ---------- detailed muscles: what each exercise really trains ---------- */
// p = the muscle part it mainly trains (counts as 1 set), s = helper muscles (count as part of a set).

const SUBN = {chestU:'Upper chest', chestM:'Mid chest', delt_f:'Front delts', delt_s:'Side delts', delt_r:'Rear delts', lats:'Lats', upperback:'Upper back', traps:'Traps', lowback:'Lower back',
  biceps:'Biceps', triceps:'Triceps', forearms:'Forearms', quads:'Quads', hams:'Hamstrings', glutes:'Glutes', adductors:'Inner thighs', calves:'Calves', abs:'Abs', obliques:'Obliques'};
const SUB_ORDER = ['chestU','chestM','delt_f','delt_s','delt_r','lats','upperback','traps','lowback','biceps','triceps','forearms','quads','hams','glutes','adductors','calves','abs','obliques'];
const OPT_GROUPS = ['delt_f','traps','lowback','forearms','adductors','obliques']; // rows, raises and deadlifts already train traps // trained enough by other exercises
const MG = id => (TGT[id] || {}).p || (EXM[id] ? EXM[id].m : '');
const GN = g => SUBN[g] || MNAME[g] || g;
const setW = id => { const t = TGT[id]; return t ? [[t.p, 1], ...Object.entries(t.s)] : [[EXM[id] ? EXM[id].m : '', 1]]; };
function fracSets(sessions){
  const m = {}; SUB_ORDER.forEach(g => m[g] = 0);
  sessions.forEach(s => s.ex.forEach(x => { if (!EXM[x.ex]) return; setW(x.ex).forEach(([g, w]) => { m[g] = (m[g] || 0) + w * x.sets.length; }); }));
  return m;
}
const showGroups = mus => SUB_ORDER.filter(g => !OPT_GROUPS.includes(g) || mus[g] > 0);
const halfs = v => fmtKg(Math.round(v * 2) / 2);
const SUB_PICK = {
  chestU:['low_cable_fly','incline_db_fly','incline_db','incline_smith','incline_bb','feet_up_pushup'], chestM:['pec_deck','cable_fly','machine_chest','db_bench','pushup','incline_pushup'],
  delt_s:['cable_lat_raise','db_lat_raise','band_lat_raise','pike_pushup'], delt_r:['face_pull','rev_pec_deck','db_rear_fly','band_face_pull','band_pull_apart','prone_yt'],
  lats:['lat_pulldown','straight_arm','neutral_pulldown','single_arm_pulldown','assisted_pullup','pullup','neg_pullup','chinup'], upperback:['seated_row','cs_db_row','machine_row','bb_row','ring_row','band_row','inverted_row','table_row'],
  traps:['db_shrug','smith_shrug'], biceps:['db_curl','cable_curl','incline_curl','ez_curl','hammer_curl','band_curl','chinup'], triceps:['oh_cable_ext','rope_pushdown','db_oh_ext','bar_pushdown','diamond_pushup','band_pushdown','bench_dip'],
  quads:['leg_ext','leg_press','goblet','bw_split_squat','bw_squat'], hams:['leg_curl','db_leg_curl','db_rdl','slider_curl','bw_single_rdl'], glutes:['bb_hip_thrust','glute_machine','smith_hip_thrust','db_glute_bridge','hip_abd','glute_bridge','single_hip_thrust'],
  calves:['calf_machine','leg_press_calf','smith_calf','db_calf','bw_calf','single_calf'], abs:['cable_crunch','hanging_knee','reverse_crunch','dead_bug','plank','lying_leg_raise']
};
/* One chest press per upper or full-body workout (two on push and chest days): a second press
   wears out your triceps and shoulders before the rest of the workout. Extra chest sets go to flyes. */
const isPress = id => ['hpush', 'hpushB', 'ipush'].some(k => PAT[k].includes(id));
const pressCap = w => ['upper', 'full'].includes(w.k) && (w._chestDays || 2) > 1 ? 1 : 2; // only one day a week for chest: two presses are allowed
const pressOk = (w, id, skip = -1) => !isPress(id) || w.slots.filter((sl, j) => j !== skip && isPress(sl.ex)).length < pressCap(w);
const UPPER_G = ['chestU','chestM','delt_s','delt_r','lats','upperback','traps','biceps','triceps'], LOWER_G = ['quads','hams','glutes','calves'];
/* ---------- weekly sets per muscle part ----------
   Each part has its own range, in sets per week, counted the Spotter way: an exercise's main
   muscle counts as 1 set, helper muscles as half (the "fractional" method, which best predicted
   growth in Pelland et al. 2024, a meta-regression of 67 studies).
   The ranges follow Renaissance Periodization's volume landmarks (Dr. Mike Israetel), adjusted for
   fractional counting: muscles that compound lifts already train (front delts, glutes, triceps)
   need less direct work; side delts, biceps and calves need more.
     min    below this a muscle barely grows: Spotter warns
     lo–hi  the ideal range for the most growth per set: Gold on the muscle map
     max    about the most most people can recover from: Spotter warns above it and never plans more */
const VOLUME = {
  // Weekly hard sets (stopped 0–3 reps before failure, most sets 1–2). Groups from the research are split over Spotter's parts:
  // chest 6–8 / 10–16 / 18–22 over upper and mid chest, back 6–8 / 12–18 / 20–24 over lats and upper back.
  //         min  lo  hi  max
  chestU:    [3,  5,  8,  11],
  chestM:    [4,  6,  9,  12],
  delt_f:    [0,  4,  8,  12],
  delt_s:    [6,  8,  14, 22],
  delt_r:    [4,  6,  12, 20],
  lats:      [4,  7,  11, 14],
  upperback: [3,  5,  9,  12],
  traps:     [2,  4,  10, 16],
  lowback:   [0,  2,  8,  12],
  biceps:    [4,  8,  14, 20],
  triceps:   [4,  8,  14, 20],
  forearms:  [0,  2,  8,  16],
  quads:     [6,  10, 16, 24],
  hams:      [4,  8,  14, 20],
  glutes:    [4,  8,  14, 20],
  adductors: [0,  2,  8,  12],
  calves:    [4,  6,  12, 20],
  abs:       [0,  4,  10, 16],
  obliques:  [0,  2,  8,  12]
};
// Beginners grow on less; on a cut, less keeps your muscle; advanced lifters can handle more.
function volScale(){
  const p = P(), x = {min:1, lo:1, hi:1, max:1};
  if (p.exp === 'beginner') Object.assign(x, {min:.7, lo:.7, hi:.75, max:.8});
  if (p.exp === 'advanced') Object.assign(x, {lo:1.1, hi:1.15, max:1.1});
  if (p.goal === 'fatloss'){ x.min *= .6; x.lo *= .8; x.hi *= .85; x.max *= .9; }
  if (p.goal === 'strength'){ x.lo *= .85; x.hi *= .85; }
  return x;
}
const volOf = (g, k) => { const v = VOLUME[g] || [2, 4, 10, 16], i = {min:0, lo:1, hi:2, max:3}[k]; return Math.round(v[i] * volScale()[k] * 2) / 2; };
// "Stay fit" only asks for the big muscle groups; small ones (side delts, arms, calves) get what the big lifts give them
const fitSkip = g => typeof FIT_NEED !== 'undefined' && P().goal === 'general' && !FIT_NEED.includes(g);
const partMin = g => fitSkip(g) ? 0 : volOf(g, 'min');
const partIdeal = g => fitSkip(g) ? 0 : volOf(g, 'lo');
const partIdealHi = g => fitSkip(g) ? 0 : volOf(g, 'hi');
// A priority muscle may go about 20% above the usual maximum: extra work for one lagging muscle while the rest stay normal (specialisation)
const partMax = g => { const m = volOf(g, 'max'); return typeof focusParts === 'function' && focusParts().includes(g) ? Math.round(m * 1.2 * 2) / 2 : m; };
const lowLine = g => partMin(g);
function planFrac(ws){ const m = {}; SUB_ORDER.forEach(g => m[g] = 0); ws.forEach(w => w.slots.forEach(sl => setW(sl.ex).forEach(([g, x]) => { m[g] = (m[g] || 0) + x * sl.sets; }))); return m; }

// Make sure every muscle part that needs its own exercise gets one each week.
// 1) bring back an exercise that trimming cut, 2) otherwise add a new one, replacing an exercise
//    for a muscle part that's already trained elsewhere that week (never your priority muscles,
//    and every day keeps at least one big lift).
/* ---------- which muscles fit which day ---------- */
const PUSH_G = ['chestU','chestM','delt_f','delt_s','triceps'], PULL_G = ['lats','upperback','traps','delt_r','biceps','forearms','lowback'];
const CHEST_G = ['chestU','chestM','delt_f'], BACK_G = ['lats','upperback','traps','delt_r','lowback'], DELT_G = ['delt_f','delt_s','delt_r','traps'], ARM_G = ['biceps','triceps','forearms'];
const KIND_FIT = {
  full:SUB_ORDER, upper:UPPER_G, lower:[...LOWER_G, 'adductors', 'lowback'], push:PUSH_G, pull:PULL_G, arms:[...ARM_G, 'delt_s', 'delt_r'],
  chest:CHEST_G, back:BACK_G, shoulders:DELT_G, armsonly:ARM_G, chestback:[...CHEST_G, ...BACK_G], shoarms:[...DELT_G, ...ARM_G],
  chesttri:[...CHEST_G, 'triceps', 'delt_s'], backbi:[...BACK_G, 'biceps', 'forearms'], legsho:[...LOWER_G, 'adductors', ...DELT_G],
  chestside:[...CHEST_G, 'delt_s'], backrear:BACK_G
};
const dayFits = (w, g) => g === 'abs' || g === 'obliques' || (KIND_FIT[w.k] || SUB_ORDER).includes(g);

/* ---------- sets per muscle in one workout ----------
   Research: 3–8 hard sets per muscle per session, up to about 10 for a big muscle trained once a
   week. Past that, extra sets in the same session add fatigue but little growth (junk volume).
   A whole workout stays at about 12–25 hard sets. */
const SESS_G = g => ({chestU:'chest', chestM:'chest', lats:'back', upperback:'back'}[g] || g);
const BIG_SG = ['chest','back','quads','hams','glutes'];
const sessFreq = (ws, sg) => ws.filter(w => w.slots.some(sl => SESS_G(MG(sl.ex)) === sg)).length;
// Trained twice a week or more: 2–5 direct sets per session is the sweet spot, so caps are 6–8.
// Once a week: up to 8, or 10 for a big muscle.
const SESS_CAP2 = {back:8, chest:7, quads:7, delt_s:7};
const focusSG = sg => focusParts().some(g => g === sg || SESS_G(g) === sg); // a priority muscle may take one set more per session
const sessCap = (ws, sg) => (sessFreq(ws, sg) >= 2 ? (SESS_CAP2[sg] || 6) : BIG_SG.includes(sg) ? 10 : 8) + (focusSG(sg) ? 1 : 0);
// The key exercise of a priority muscle (hip thrusts for glutes, for example) is the last to lose sets
const starSlot = sl => !!sl.f && (P().focus || []).some(f => (FOCUS_PAT[f] || [])[0] === sl.p);
// Fewest sets an exercise keeps: big lifts keep 3 (2 for beginners), the rest 2.
const minSets = sl => sl.role === 'main' && P().exp !== 'beginner' ? 3 : 2;
// Where Auto sets aim inside the ideal range: beginners near the bottom, intermediates the middle, advanced near the top.
const partTarget = g => { const lo = partIdeal(g), hi = partIdealHi(g); if (P().sleepQ === 'low') return lo; // short on sleep: the bottom of the range
  return Math.round((lo + (hi - lo) * ({beginner:.25, advanced:.75}[P().exp] ?? .5)) * 2) / 2; };
// Working sets per workout: at most 20 on upper body days, 18 on leg days, 22 full body (heavy leg lifts tire you out more).
const LEG_KINDS = ['lower', 'legsho'];
// Full body days cover everything, so they get the top of the research range (12–25).
const sessMax = w => (w && LEG_KINDS.includes(w.k) && !w._legOnce ? 18 : w && w.k === 'full' ? 22 : 20) - (P().exp === 'beginner' ? 2 : 0);
// Auto exercise count: at most 7 per workout. Past that you get junk volume at the end of a long session.
const autoMaxEx = k => 6; // 4–6 exercises keeps every set good; past that you get junk volume at the end
const sgSets = (w, sg) => w.slots.filter(sl => SESS_G(MG(sl.ex)) === sg).reduce((a, sl) => a + sl.sets, 0);
const wTotal = w => w.slots.reduce((a, sl) => a + sl.sets, 0);
const sessOk = (ws, w, sl) => sgSets(w, SESS_G(MG(sl.ex))) + 1 <= sessCap(ws, SESS_G(MG(sl.ex))) && wTotal(w) + 1 <= sessMax(w);
// Bring every workout back under the per-muscle and per-workout limits: first fewer sets (never below 2),
// then, if needed, drop the least important extra exercise for that muscle.
function fitSessions(ws){
  const fixed = num(P().setsMode) >= 2, keep = sl => sl.f || sl.role === 'main';
  ws.forEach(w => {
    for (let guard = 0; guard < 40; guard++){
      const over = [...new Set(w.slots.map(sl => SESS_G(MG(sl.ex))))].find(sg => sgSets(w, sg) > sessCap(ws, sg));
      if (!over) break;
      const mine = w.slots.filter(sl => SESS_G(MG(sl.ex)) === over);
      const c = fixed ? null : mine.filter(sl => sl.sets > minSets(sl)).sort((a, b) => keep(a) - keep(b) || starSlot(a) - starSlot(b) || b.sets - a.sets)[0];
      if (c){ c.sets--; continue; }
      if (mine.length < 2) break;
      const d = mine.slice().sort((a, b) => keep(a) - keep(b) || starSlot(a) - starSlot(b) || b.pr - a.pr)[0];
      (w.cut = w.cut || []).push(w.slots.splice(w.slots.indexOf(d), 1)[0]);
    }
    for (let guard = 0; guard < 40 && wTotal(w) > sessMax(w); guard++){
      const f = planFrac(ws);
      const extra = sl => f[MG(sl.ex)] - partIdeal(MG(sl.ex)) - (sl.f ? 2 : 0) - (sl.role === 'main' ? 1 : 0) + (sl.role !== 'main' && sl.sets > 3 ? 3 : 0) - (sl.role === 'main' && sl.sets <= 3 ? 3 : 0); // most above its range loses first; a 4th or 5th accessory set goes before a big lift's 3rd
      const c = fixed ? null : w.slots.filter(sl => sl.sets > minSets(sl)).sort((a, b) => extra(b) - extra(a))[0];
      if (c){ c.sets--; continue; }
      const j = dropIndex(w.slots, false); if (j < 0 || w.slots.length <= 3) break;
      (w.cut = w.cut || []).push(w.slots.splice(j, 1)[0]);
    }
  });
}
// A muscle part above its weekly maximum loses sets where it has the most, down to 2 per exercise.
function trimAboveMax(ws){
  const fixed = num(P().setsMode) >= 2;
  for (let guard = 0; guard < 60; guard++){
    const f = planFrac(ws), g = WEEK_GROUPS.find(x => f[x] > partMax(x) + 0.01); if (!g) break;
    // A priority muscle over its maximum loses sets from other exercises that also train it (an extra leg press for
    // glutes) before its own key exercise (hip thrusts) does
    if (!fixed && focusSG(g)){
      const wOf = sl => (setW(sl.ex).find(([gg]) => gg === g) || [0, 0])[1];
      const o = ws.flatMap(w => w.slots).filter(sl => MG(sl.ex) !== g && wOf(sl) > 0 && !sl.f && sl.role !== 'main' && sl.sets > minSets(sl)).sort((a, b) => wOf(b) - wOf(a) || b.sets - a.sets)[0];
      if (o){ o.sets--; continue; }
    }
    const c = fixed ? null : ws.flatMap(w => w.slots).filter(sl => MG(sl.ex) === g && sl.sets > 2).sort((a, b) => (sl2 => sl2.sets > minSets(sl2) ? 0 : 1)(a) - (sl2 => sl2.sets > minSets(sl2) ? 0 : 1)(b) || starSlot(a) - starSlot(b) || (a.f ? 1 : 0) - (b.f ? 1 : 0) || b.sets - a.sets)[0]; // extras first, big lifts to 2 only if needed, priority muscles last
    if (c){ c.sets--; continue; }
    // every exercise is at 2 sets: drop the least important one, if the part still reaches its ideal range
    const own = ws.flatMap(w => w.slots.map(sl => ({w, sl}))).filter(x => MG(x.sl.ex) === g && !x.sl.top && (x.sl.role !== 'main' || x.w.slots.filter(o => o.role === 'main').length > 1));
    const d = own.sort((a, b) => (a.sl.role === 'main') - (b.sl.role === 'main') || (a.sl.f ? 1 : 0) - (b.sl.f ? 1 : 0) || b.sl.pr - a.sl.pr || b.w.slots.length - a.w.slots.length)[0];
    if (!d || own.length < 2 || f[g] - d.sl.sets < partIdeal(g)) break;
    (d.w.cut = d.w.cut || []).push(d.w.slots.splice(d.w.slots.indexOf(d.sl), 1)[0]);
  }
}
function balanceWeek(ws){ const legDays = ws.filter(w => LEG_KINDS.includes(w.k)).length, chestDays = ws.filter(w => dayFits(w, 'chestM')).length; ws.forEach(w => { w._legOnce = legDays < 2; w._chestDays = chestDays; }); balanceWeekCore(ws); fitSessions(ws); trimAboveMax(ws); ws.forEach(orderWorkout); }
// Exercise order: big lifts first (priority ones before the rest), then isolation exercises (priority first), abs last.
// Heavy presses and rows after tiring curls or pushdowns would mean weaker big lifts.
function orderWorkout(w){
  const rank = sl => { const e = EXM[sl.ex], core = ['abs','obliques'].includes(MG(sl.ex)), big = sl.role === 'main' || (e.k !== 'i' && e.k !== 't' && !core);
    return core ? 4 : big ? (sl.f ? 0 : 1) : (sl.f ? 2 : 3); };
  w.slots = w.slots.map((sl, i) => ({sl, i})).sort((a, b) => rank(a.sl) - rank(b.sl) || a.i - b.i).map(x => x.sl);
}
function balanceWeekCore(ws){
  const maxEx = P().maxEx || 7;
  const fits = dayFits;
  WEEK_GROUPS.forEach(g => {
    const c = weekCover(ws); if (c[g] || fitSkip(g)) return;
    const victim = w => {
      const mains = w.slots.filter(s => s.role === 'main').length;
      return w.slots.map((s, j) => ({s, j, n:c[MG(s.ex)] || 0, req:WEEK_GROUPS.includes(MG(s.ex)) ? 1 : 0, main:s.role === 'main' ? 1 : 0}))
        .filter(x => (!x.req || x.n > 1) && (!x.main || mains > 2) && (!x.s.f || x.n > 1) && !x.s.top)
        .sort((a, b) => ((a.s.f ? 1 : 0) - (b.s.f ? 1 : 0)) || (a.main - b.main) || (a.req - b.req) || (b.s.pr - a.s.pr) || (b.n - a.n) || (b.j - a.j))[0];
    };
    const place = (w, slot) => {
      w.cut = w.cut || [];
      if (!pressOk(w, slot.ex)) return false;
      const fitsTime = w.slots.length < (P().maxEx || autoMaxEx(w.k)) && estMin({slots:[...w.slots, slot]}) <= P().minutes; // room left: just add it
      if (!fitsTime){ const v = victim(w); if (!v) return false; w.cut.push(w.slots.splice(v.j, 1)[0]); }
      w.slots.push(slot); return true;
    };
    const days = [...ws.filter(w => fits(w, g)), ...ws.filter(w => !fits(w, g))];
    for (const w of days){
      const ci = (w.cut || []).findIndex(s => MG(s.ex) === g); if (ci < 0) continue;
      const slot = w.cut[ci];
      if (place(w, slot)){ w.cut.splice(w.cut.indexOf(slot), 1); return; }
    }
    for (const w of days){
      const used = new Set(w.slots.map(s => s.ex));
      const id = [...(P().fav || []).filter(x => EXM[x] && MG(x) === g), ...(SUB_PICK[g] || [])].find(x => EXM[x] && okEx(EXM[x]) && !used.has(x) && !(S.disliked || []).includes(x) && pressOk(w, x)); if (!id) continue;
      const e = EXM[id];
      if (place(w, {p:'sub_' + g, ex:id, pr:2, role:'acc', f:false, sets:setsFor('acc', 2, false), rep:repsFor(e, 'acc'), rest:restFor(e, 'acc')})) return;
    }
  });
  // Rebalance: a muscle part that can't reach its weekly target even with extra sets gets a second
  // exercise on another fitting day, in place of an exercise for a part that has more than enough.
  const partFreq = g => ws.filter(w => w.slots.some(x => MG(x.ex) === g)).length;
  const capOf = () => 4; // 2–4 hard sets per exercise. A part that needs more gets a second exercise on another day, not a 5th set (5 sets of raises next to 2 of bench looks and feels lopsided)
  const all = () => ws.flatMap(w => w.slots);
  for (let round = 0; round < 8; round++){
    const f = planFrac(ws); let did = false;
    const def = WEEK_GROUPS.filter(g => f[g] < partMin(g) - 0.01).sort((a, b) => f[a] / partMin(a) - f[b] / partMin(b));
    for (const g of def){
      const room = all().filter(sl => MG(sl.ex) === g).reduce((a, sl) => a + capOf(sl) - sl.sets, 0);
      if (f[g] + room >= partMin(g)) continue;
      const lim = w => P().maxEx || autoMaxEx(w.k);
      const pickFor = w => { const used = new Set(w.slots.map(sl => sl.ex)); return [...(P().fav || []).filter(x => EXM[x] && MG(x) === g), ...(SUB_PICK[g] || [])].find(x => EXM[x] && okEx(EXM[x]) && !used.has(x) && !(S.disliked || []).includes(x) && pressOk(w, x)); };
      const roomDay = ws.filter(w => fits(w, g) && w.slots.length < lim(w) && pickFor(w)).sort((a, b) => (a.slots.some(sl => MG(sl.ex) === g) - b.slots.some(sl => MG(sl.ex) === g)) || estMin(a) - estMin(b))[0];
      if (roomDay && estMin(roomDay) + 8 <= P().minutes){ const id = pickFor(roomDay), e = EXM[id];
        roomDay.slots.push({p:'sub_' + g, ex:id, pr:2, role:'acc', f:false, sets:setsFor('acc', 2, false), rep:repsFor(e, 'acc'), rest:restFor(e, 'acc')}); did = true; break; }
      let best = null;
      ws.forEach(w => {
        if (!fits(w, g)) return;
        const hasG = w.slots.some(sl => MG(sl.ex) === g), mains = w.slots.filter(sl => sl.role === 'main').length;
        w.slots.forEach((sl, j) => {
          const pp = MG(sl.ex); if (pp === g || sl.f || sl.top || (sl.role === 'main' && mains <= 2)) return;
          let score;
          if (!WEEK_GROUPS.includes(pp) || (partMin(pp) === 0 && !sl.f)) score = 0.5; // abs have no weekly minimum: the first thing to make room
          else {
            const after = f[pp] - sl.sets, cnt = all().filter(x => MG(x.ex) === pp).length;
            if (cnt < 2 || after < partMin(pp)) return;
            score = (after - partMin(pp)) / partMin(pp);
          }
          score -= (hasG ? 1 : 0) + (sl.role === 'main' ? 5 : 0); // a big lift is the last thing to swap out
          if (!best || score > best.score) best = {w, j, score};
        });
      });
      if (!best) continue;
      const used = new Set(best.w.slots.map(sl => sl.ex));
      const id = [...(P().fav || []).filter(x => EXM[x] && MG(x) === g), ...(SUB_PICK[g] || [])].find(x => EXM[x] && okEx(EXM[x]) && !used.has(x) && !(S.disliked || []).includes(x) && pressOk(best.w, x, best.j)); if (!id) continue;
      const e = EXM[id];
      (best.w.cut = best.w.cut || []).push(best.w.slots.splice(best.j, 1, {p:'sub_' + g, ex:id, pr:2, role:'acc', f:false, sets:setsFor('acc', 2, false), rep:repsFor(e, 'acc'), rest:restFor(e, 'acc')})[0]);
      did = true; break;
    }
    if (!did) break;
  }
  if (num(P().setsMode) >= 2) return;
  fitSessions(ws); // get every workout under its limits first, so the top-up shares what's left fairly
  // Top up: a muscle part just below its weekly minimum gets extra sets (big lifts up to 4, isolation exercises up to 5).
  const f = planFrac(ws);
  const wSets = w => w.slots.reduce((a, sl) => a + sl.sets, 0);
  const roomy = w => wSets(w) < sessMax(w) && estMin(w) + 2 <= P().minutes; // at most 4 sets per exercise on average, never longer than your time
  const addF = (sl, sign) => setW(sl.ex).forEach(([gg, ww]) => { f[gg] = (f[gg] || 0) + sign * ww; });
  const fitsMax = sl => setW(sl.ex).every(([gg, ww]) => !WEEK_GROUPS.includes(gg) || (f[gg] || 0) + ww <= partMax(gg) + 0.01); // one more set keeps every part it trains under its maximum
  let level = partIdeal;
  const spare = sl => { const pp = MG(sl.ex); if (!WEEK_GROUPS.includes(pp)) return 99; return f[pp] - 1 - level(pp) - (sl.f ? 2 : 0); }; // priority muscles keep at least their target + 1
  // Three rounds: first every muscle part to its minimum, then the bottom of its ideal range, then its target.
  // That way one muscle can't take all the sets before the others get enough.
  [partMin, partIdeal, partTarget].forEach(aim => { level = aim;
    WEEK_GROUPS.slice().sort((a, b) => f[a] / aim(a) - f[b] / aim(b)).forEach(g => {
      const slots = ws.flatMap(w => w.slots.filter(sl => MG(sl.ex) === g).map(sl => ({w, sl})));
      let guard = 0;
      while (aim(g) - f[g] > (aim === partMin ? 0.01 : 0.99) && guard++ < 16){  // Auto sets aim for the ideal range
        const c = slots.filter(x => x.sl.sets < capOf(x.sl) && roomy(x.w) && sessOk(ws, x.w, x.sl) && f[g] + 1 <= partMax(g) && fitsMax(x.sl)).sort((a, b) => a.sl.sets - b.sl.sets)[0];
        if (c){ c.sl.sets++; addF(c.sl, 1); continue; }
        // The day is full: move a set from a muscle part with plenty to spare on that same day.
        let moved = false;
        for (const x of slots.filter(y => !roomy(y.w) && y.sl.sets < capOf(y.sl) && fitsMax(y.sl) && sgSets(y.w, SESS_G(g)) + 1 <= sessCap(ws, SESS_G(g)))){
          const donor = x.w.slots.filter(o => o !== x.sl && o.sets > minSets(o) && MG(o.ex) !== g && spare(o) >= 0 && !starSlot(o) && !(o.f && !x.sl.f)) // a priority exercise never gives its sets away to a non-priority one.sort((a, b) => spare(b) - spare(a))[0];
          if (donor){ donor.sets--; addF(donor, -1); x.sl.sets++; addF(x.sl, 1); moved = true; break; }
        }
        if (!moved) break;
      }
    });
  });
  trimOverMax(ws);
}
// Last check: no muscle part over its weekly maximum (helper muscles add up too). Take sets from the exercise that
// adds the most to it, never below its minimum, big lifts last.
// Your time per workout is a promise: after every other step, a workout that would run over loses its least-needed sets
// (a 4th set of an extra before a big lift's 3rd), then, if it still runs over, its least important exercise.
function fitTime(ws){
  const lim = num(P().minutes) || 60, fixed = num(P().setsMode) >= 2;
  ws.forEach(w => {
    for (let guard = 0; guard < 40 && estMin(w) > lim; guard++){
      const f = planFrac(ws);
      const extra = sl => (WEEK_GROUPS.includes(MG(sl.ex)) ? f[MG(sl.ex)] - partIdeal(MG(sl.ex)) : 3) - (sl.f ? 2 : 0) - (starSlot(sl) ? 3 : 0) - (sl.role === 'main' ? 1 : 0) + (sl.role !== 'main' && sl.sets > 3 ? 3 : 0) + (!sl.f && sl.sets > 3 ? 3 : 0); // a 4th set of a non-priority lift goes before a priority lift's 3rd
      const c = fixed ? null : w.slots.filter(sl => sl.sets > minSets(sl)).sort((a, b) => extra(b) - extra(a))[0];
      if (c){ c.sets--; continue; }
      const j = dropIndex(w.slots, false); if (j < 0 || w.slots.length <= 3) break;
      (w.cut = w.cut || []).push(w.slots.splice(j, 1)[0]);
    }
  });
}
function trimOverMax(ws){
  for (let guard = 0; guard < 40; guard++){
    const f = planFrac(ws), over = WEEK_GROUPS.find(g => f[g] > partMax(g) + 0.01); if (!over) return;
    const c = ws.flatMap(w => w.slots.map(sl => ({sl, wt:(setW(sl.ex).find(([g]) => g === over) || [0, 0])[1]})))
      .filter(x => x.wt > 0 && x.sl.sets > minSets(x.sl))
      .sort((a, b) => starSlot(a.sl) - starSlot(b.sl) || (a.sl.f ? 1 : 0) - (b.sl.f ? 1 : 0) || (a.sl.role === 'main') - (b.sl.role === 'main') || b.wt - a.wt || b.sl.sets - a.sl.sets)[0];
    if (!c) return; c.sl.sets--;
  }
}
function altsFor(exId, p){
  const g = MG(exId);
  const ids = [...new Set([...(PAT[p] || []), ...(SUB_PICK[g] || []), ...EXL.filter(x => MG(x.id) === g).map(x => x.id)])];
  return ids.filter(id => id !== exId && EXM[id] && okEx(EXM[id]) && MG(id) === g);
}
