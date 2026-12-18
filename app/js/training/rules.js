'use strict';
/* ---------- rules ---------- */
const avail = e => e.eq === 'none' || !!P().equip[e.eq];
const blockedBy = e => e.a.find(x => P().issues.includes(x));
const okEx = e => !e.hidden && avail(e) && !blockedBy(e) && !(P().avoid || []).includes(e.id);
const isBW = e => e.k === 'b' || e.k === 't';
function inc(e){
  const p = P();
  switch (e.eq){
    case 'db': return p.dbStep; case 'bb': case 'smith': case 'ez': return p.barStep;
    case 'cable': return p.cableStep; case 'kb': return 4; case 'none': case 'pullbar': case 'backext': return p.dbStep;
    default: return p.machineStep;
  }
}
function startGuess(e){
  if (isBW(e)) return 0;
  const p = P(); const step = inc(e);
  const bwf = Math.min(1.3, Math.max(0.75, (p.weight || 75) / 75));
  let w;
  if (e.eq === 'assist') w = e.s * ({beginner:1, intermediate:.6, advanced:.3}[p.exp]) * bwf;
  else w = e.s * ({beginner:1, intermediate:1.5, advanced:2}[p.exp]) * (p.sex === 'f' ? .6 : 1) * bwf;
  w = Math.max(step, roundTo(w, step));
  if (e.eq === 'db') w = Math.min(w, p.dbMax);
  return w;
}
// Dynamic double progression: every set progresses on its own.
function target(exId, idx, rep){
  const t = target0(exId, idx, rep);
  if (!isDeload() || !t) return t;
  const e = EXM[exId];
  if (isBW(e)) return {...t, r:Math.max(rep[0], Math.round(num(t.r) * .7)), st:'deload', msg:'Deload: easy reps'};
  const stp = inc(e), w = e.eq === 'assist' ? roundTo(num(t.w) + stp, stp) : Math.max(0, roundTo(num(t.w) * .85, stp));
  return {...t, w, r:rep[0], rr:false, st:'deload', msg:'Deload: lighter, stop well before failure'};
}
function target0(exId, idx, rep){
  if (P().prog === 'classic'){
    const e0 = EXM[exId], hs = S.lastSets[exId];
    if (hs && hs.length && !isBW(e0)){
      const h0 = hs[idx] || hs[hs.length - 1], s0 = inc(e0);
      if (hs.every(x => num(x.r) >= rep[1])){
        const nw = e0.eq === 'assist' ? Math.max(0, roundTo(num(h0.w) - s0, s0)) : roundTo(num(h0.w) + s0, s0);
        if (!(e0.eq === 'db' && nw > P().dbMax)) return {w:nw, r:rep[0], rr:true, st:'up', msg:'All sets hit the top: more weight'};
      } else if (num(h0.r) < rep[1]) return {w:num(h0.w), r:Math.max(rep[0], num(h0.r) + 1), st:'reps', msg:'Beat your reps on every set first'};
      else return {w:num(h0.w), r:rep[1], st:'hold', msg:'Hold until every set reaches the top'};
    }
  }
  const e = EXM[exId]; const hist = S.lastSets[exId];
  const h = hist && hist.length ? (hist[idx] || hist[hist.length-1]) : null;
  const [lo, hi] = rep; const unit = e.k === 't' ? ' s' : '';
  if (!h) return {w:startGuess(e), r:lo, rr:true, st:'new', msg: isBW(e) ? (e.k === 't' ? 'Find your time' : 'Find your reps') : 'Starting guess, adjust freely'};
  const w = num(h.w), r = num(h.r);
  if (isBW(e)){
    if (r >= hi) return {w, r:hi, st:'up', msg: e.k === 't' ? 'Top of range: squeeze harder' : 'Top of range: hold a dumbbell'};
    return {w, r:Math.max(lo, r+1), st:'reps', msg:`Beat ${r}${unit}`};
  }
  const s = inc(e);
  if (r >= hi){
    if (e.eq === 'assist') { const nw = Math.max(0, Math.round((w - s) * 100) / 100); return {w:nw, r:lo, rr:true, st:'up', msg:`${wfmt(w-nw)} less help, earned`}; }
    if (e.eq === 'db' && w + s > P().dbMax) return {w, r:r+1, st:'reps', msg:'Heaviest dumbbell: add reps'};
    // A big jump (more than 12% heavier, like 5 kg on a 20 kg cable raise): earn it with 2 extra reps first,
    // so the heavier weight doesn't drop you far below the range.
    if (w > 0 && s / w > 0.12 && r < hi + 2) return {w, r:r + 1, st:'reps', msg:`The next step is a big jump: get ${hi + 2} reps first`};
    return {w:Math.round((w + s) * 100) / 100, r:lo, rr:true, st:'up', msg:`+${wfmt(s)} earned`};
  }
  if (r < lo - 2 && !prevAlsoLow(exId, idx, lo)) return {w, r:lo, st:'hold', msg:`Same weight, reach ${lo}. One off day doesn’t count`};
  if (r < lo - 2){
    const nw = Math.max(0, Math.round((w + (e.eq === 'assist' ? s : -s)) * 100) / 100);
    return {w:nw, r:lo, rr:true, st:'down', msg:'Lighter: own the range first'};
  }
  if (r < lo) return {w, r:lo, st:'hold', msg:`Same weight, reach ${lo}`};
  return {w, r:r+1, st:'reps', msg:`Beat ${r} reps`};
}

// The workout before your last one: was this set also below the range? Only then does the weight go down.
function prevAlsoLow(exId, idx, lo){
  const prev = S.sessions.filter(s => s.ex.some(x => x.ex === exId))[1]; if (!prev) return false;
  const sets = prev.ex.find(x => x.ex === exId).sets.filter(st => isWorkSet(st));
  const st = sets[idx] || sets[sets.length - 1]; return !!st && num(st.r) < lo;
}
const slotTime = s => s.sets * (45 + s.rest);
function estMin(w){ return Math.round((600 + w.slots.reduce((a, s) => a + slotTime(s), 0)) / 60); }
function buildWorkout(key, name, i){
  const prof = P(); const t = TPL[key]; const k = t.k;
  let slots = t.s.map(([p, pr, role, x]) => ({p, pr, role, top:x === 'top'}));
  const has = p => slots.some(s => s.p === p);
  if (prof.issues.includes('rounded') && ['upper','push','full','arms'].includes(k) && !has('reardelt')) slots.push({p:'reardelt', pr:2, role:'acc'});
  if ((prof.issues.includes('apt') || prof.focus.includes('glutes')) && ['lower','full'].includes(k) && !has('glute')) slots.push({p:'glute', pr:prof.focus.includes('glutes') ? 1 : 2, role:'acc'});
  const fset = new Set(prof.focus.flatMap(f => FOCUS_PAT[f] || []));
  slots.forEach(s => { s.f = fset.has(s.p); if (s.f) s.pr = 1; });
  slots = [...slots.filter(s => s.f), ...slots.filter(s => !s.f)];
  const used = new Set(); const out = [];
  for (const s of slots){
    const id = pick(s.p, used); if (!id) continue; used.add(id); const e = EXM[id];
    const top = s.top && !isBW(e) && P().goal === 'strength'; // a heavy top lift in the strength plan
    out.push({p:s.p, ex:id, pr:s.pr, role:s.role, f:s.f, top:top || undefined, sets:setsFor(s.role, s.pr, s.f), rep:top ? topReps() : repsFor(e, s.role), rest:top ? Math.max(210, restFor(e, s.role)) : restFor(e, s.role)});
  }
  const budget = (prof.minutes - 10) * 60;
  const est = () => out.reduce((a, s) => a + slotTime(s), 0);
  const cut = [];
  const drop = j => cut.push(out.splice(j, 1)[0]);
  let guard = 0;
  while (est() > budget && out.length > 4 && guard++ < 20){
    const j = dropIndex(out, false); if (j < 0) break; drop(j);
  }
  guard = 0;
  while (est() > budget && guard++ < 30){
    const c = out.filter(s => s.sets > 2).sort((a, b) => (a.role === 'main') - (b.role === 'main') || (a.f - b.f) || b.sets - a.sets)[0];
    if (!c) break; c.sets--;
  }
  const maxEx = prof.maxEx || autoMaxEx(k);
  while (out.length > maxEx) drop(dropIndex(out, true));
  return {id:key + i, key, name, k, slots:out, cut};
}
const WEEK_GROUPS = ['chestU','chestM','delt_s','delt_r','lats','upperback','biceps','triceps','quads','hams','glutes','calves','abs'];
// When a workout is too long: keep priority muscles, drop a muscle's second exercise before a muscle's only one,
// and drop extras before big lifts.
function dropIndex(out, force){
  const cnt = {}; out.forEach(s => { const g = MG(s.ex); cnt[g] = (cnt[g] || 0) + 1; });
  const c = out.map((s, j) => ({j, f:s.f ? 1 : 0, dup:cnt[MG(s.ex)] > 1 ? 1 : 0, req:WEEK_GROUPS.includes(MG(s.ex)) ? 1 : 0, pr:s.pr}))
    .filter(x => (force || (!x.f && (x.pr >= 2 || x.dup || !x.req))) && !out[x.j].top) // a strength plan's heavy lift of the day always stays
    .sort((a, b) => (a.f - b.f) || (b.dup - a.dup) || (a.req - b.req) || (b.pr - a.pr) || (b.j - a.j));
  return c.length ? c[0].j : -1;
}
function weekCover(ws){ const c = {}; ws.forEach(w => w.slots.forEach(s => { const g = MG(s.ex); c[g] = (c[g] || 0) + 1; })); return c; }
// Make sure every muscle group is trained at least once a week: if trimming cut a muscle from every day,
// swap it back in on a fitting day in place of a muscle that is already trained elsewhere that week.

/* How a week's plan is made, start to finish. A famous program is done as written; anything else:
   1. build the split's workouts and fill every muscle's sets (balanceWeek, muscle-parts.js)
   2. your old "too easy / too hard" tweaks, then your own edits (swaps, removals: my-plan.js)
   3. push/pull balance: a row for every pulldown (workout-rules.js)
   4. your muscle ratings: more or fewer sets per muscle (feel.js)
   5. order the workouts so back-to-back days train different muscles (schedule.js)
   6. a missed day this week: combined workouts (week-fix.js) */
function makeProgram(){
  const fk = famKey();
  if (fk) return famProgram(fk);
  const sp = SPLITS[splitKey(P())];
  const ws = sp.w.map(([k, n], i) => buildWorkout(k, n, i));
  balanceWeek(ws);
  applyTweaks(ws);
  applyPlanOps(ws);
  balancePushPull(ws);
  const pg = {name:sp.n, workouts:ws, next:0, built:Date.now(), v:3};
  pg.feel = feelTweak(ws);
  if (!num(P().setsMode)) trimOverMax(pg.workouts); // whatever came before, no muscle part ends up over its weekly maximum
  fitTime(pg.workouts); // and no workout runs longer than the time you picked
  orderForDays(pg);
  applyWeekFix(pg);
  return pg;
}
function buildProgram(){
  const prevNext = S.program ? S.program.next : 0;
  S.program = makeProgram();
  S.program.next = Math.min(prevNext, S.program.workouts.length - 1);
  if (P().autoDays) P().weekdays = [...AUTO[P().days]];
  save();
}
function foodAuto(){
  const p = P();
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'f' ? -161 : 5);
  const tdee = bmr * ({sit:1.4, mixed:1.55, active:1.7, very:1.85}[p.activity] || (1.2 + .075 * p.days));
  const adj = {muscle:250, strength:200, fatloss:-450, general:0}[p.goal] || 0;
  const kcal = Math.round((tdee + adj) / 10) * 10, pr = Math.round(p.weight * (p.protein || (p.goal === 'fatloss' ? 2 : 1.8)));
  const f = Math.round(kcal * .28 / 9), c = Math.max(0, Math.round((kcal - pr * 4 - f * 9) / 4));
  return {kcal, p:pr, c, f};
}
function foodTarget(){ const a = foodAuto(), t = S.food.target; return t ? {kcal:t.kcal, p:t.p || a.p, c:t.c != null ? t.c : a.c, f:t.f != null ? t.f : a.f} : a; }
