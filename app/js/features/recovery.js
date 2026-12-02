'use strict';
/* =====================================================================
   Early warnings for overreaching. Research red flags: weights or reps
   going down, workouts feeling too hard, poor sleep, feeling worn out.
   Two or more of these (or several lifts going down) → Spotter suggests a
   deload week: lighter weights and half the sets (research: cut sets 40–60%).
   ===================================================================== */
function droppingLifts(){
  const cut = dkey(addDays(new Date(), -21)), by = {};
  [...S.sessions].filter(s => !s.deload).reverse().forEach(s => s.ex.forEach(x => {
    if (!EXM[x.ex] || !x.sets.some(st => st.done !== false)) return;
    (by[x.ex] = by[x.ex] || []).push({date:s.date, score:bestScore(x.ex, x.sets)});
  }));
  // going down: the last two times both at least 5% under your best before them, and recent
  return Object.entries(by).filter(([, a]) => a.length >= 4 && a[a.length - 1].date >= cut).filter(([, a]) => {
    const best = Math.max(...a.slice(0, -2).map(v => v.score)); return best > 0 && a.slice(-2).every(v => v.score < best * 0.95);
  }).map(([id]) => id);
}
function redFlags(){
  const flags = [], d14 = dkey(addDays(new Date(), -13)), d7 = dkey(addDays(new Date(), -6));
  const drop = droppingLifts();
  if (drop.length) flags.push({k:'drop', n:drop.length, t:`${andList(drop.slice(0, 3).map(id => EXM[id].n.toLowerCase()))}${drop.length > 3 ? ' and more' : ''} went down the last two times`});
  const hard = S.sessions.filter(s => s.date >= d14 && s.fb && s.fb.rate === 'hard').length;
  if (hard >= 2) flags.push({k:'hard', t:`${hard} workouts felt too hard in the last 2 weeks`});
  const sl = (S.sleep || []).filter(s => s.d >= d7).map(s => num(s.h));
  if (sl.length >= 3 && sl.reduce((a, b) => a + b, 0) / sl.length < 6) flags.push({k:'sleep', t:`you slept under 6 hours a night this week`});
  const ck = (S.checkins || []).slice().sort((a, b) => a.wk < b.wk ? 1 : -1)[0];
  if (ck && ck.wk >= dkey(addDays(new Date(), -10)) && num(ck.feel) && num(ck.feel) <= 2) flags.push({k:'feel', t:`you felt ${num(ck.feel) === 1 ? 'exhausted' : 'tired'} last week`});
  return flags;
}
function overreaching(){
  if (!S.onboarded || isDeload() || S.active) return null;
  const last = (S.deloadLog || []).slice(-1)[0];
  if (last && (parseKey(dkey()) - parseKey(last.end)) / 864e5 < 21) return null;
  if (S.deloadSnooze && dkey() < S.deloadSnooze) return null;
  const f = redFlags(), drop = f.find(x => x.k === 'drop');
  return f.length >= 2 || (drop && drop.n >= 2) ? f : null;
}
{ const base = deloadCard; deloadCard = () => {
    const h = base(); if (h || simple()) return h;
    const f = overreaching(); if (!f) return '';
    return `<section class="card dlcard"><h3>Your body could use a break</h3><p class="small">Spotter noticed: ${f.map(x => x.t).join('; ')}. These are early signs of doing more than you recover from. One easier week, with lighter weights and half the sets, usually fixes it, and most people come back stronger.</p><div class="row mt"><button class="btn primary" data-a="dlstart">Start a deload week</button><button class="btn" data-a="dlsnooze">Not now</button></div></section>`;
  }; }
