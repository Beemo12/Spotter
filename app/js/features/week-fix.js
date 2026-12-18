'use strict';
/* =====================================================================
   Missed a day? No problem. When a planned gym day this week went by
   without a workout, Spotter re-plans the rest of the week: it tries every
   way to fit the workouts that are left into the days that are left (two
   workouts can become one combined workout) and keeps the one that trains
   your muscles closest to their weekly targets, without long workouts or
   the same muscles on back-to-back days. Only for this week: next week your
   normal plan is back. One tap undoes it.
   ===================================================================== */
const wkMonday = () => weekMon(new Date());
function weekInfo(){
  const p = P(), today = new Date(), tk = dkey(), mon = parseKey(wkMonday());
  const built = S.program && S.program.built ? dkey(new Date(S.program.built)) : '';
  const plannedPast = [], remaining = [];
  for (let i = 0; i < 7; i++){ const d = addDays(mon, i), k = dkey(d); if (!p.weekdays.includes(d.getDay())) continue;
    if (k < tk || (k === tk && S.skipDay === tk)){ if (k >= built || k === tk) plannedPast.push(k); } else remaining.push(k); }
  const doneWeek = S.sessions.filter(s => s.date >= dkey(mon) && s.date <= tk);
  if (doneWeek.some(s => s.date === tk) && remaining[0] === tk) remaining.shift();
  const doneDays = new Set(doneWeek.filter(s => s.date < tk).map(s => s.date)).size;
  return {missed:Math.max(0, plannedPast.length - doneDays), remaining, doneWeek};
}
// The done part of this week, as workouts the planner can count
const asWorkouts = sess => sess.map(s => ({k:'full', slots:s.ex.filter(x => EXM[x.ex]).map(x => ({ex:x.ex, sets:x.sets.length}))}));

// Two workouts in one: the main lifts first, then what the week still needs most, inside a normal workout's limits
function mergeWorkouts(A, B, need){
  const lim = Math.max(5, P().maxEx || autoMaxEx('full')), w = {id:A.id, key:A.key, k:'full', name:wTitle(A) === wTitle(B) ? `${wTitle(A)}, catch-up` : `${wTitle(A)} + ${wTitle(B)}`, catchup:true, slots:[], cut:[]};
  const pool = [...A.slots, ...B.slots].filter((s, i, a) => a.findIndex(x => x.ex === s.ex) === i).map(s => ({...s}));
  const used = new Set();
  const gain = s => setW(s.ex).reduce((t, [g, x]) => t + (WEEK_GROUPS.includes(g) ? Math.min(need[g] || 0, x * 3) : 0), 0);
  const add = s => { if (w.slots.length >= lim || !pressOk(w, s.ex) || used.has(MG(s.ex)) && s.role !== 'main') return false;
    const sets = Math.min(s.sets, s.role === 'main' ? 4 : 3), ns = {...s, sets};
    if (wTotal(w) + sets > sessMax(w) || estMin({slots:[...w.slots, ns]}) > (P().minutes || 60) + 10) return false;
    w.slots.push(ns); used.add(MG(s.ex)); setW(s.ex).forEach(([g, x]) => { if (need[g] != null) need[g] = Math.max(0, need[g] - x * sets); }); return true; };
  pool.filter(s => s.role === 'main').sort((a, b) => gain(b) - gain(a)).forEach(s => { if (!used.has(MG(s.ex))) add(s); });
  for (let guard = 0; guard < 12; guard++){
    const cs = pool.filter(s => !w.slots.some(x => x.ex === s.ex) && !used.has(MG(s.ex)) && gain(s) > 0).sort((a, b) => gain(b) - gain(a));
    if (!cs.some(c => add(c))) break;
  }
  // room left? the main lifts get a 4th set where the week needs it
  w.slots.filter(s => s.role === 'main').forEach(s => { if (wTotal(w) < sessMax(w) - 2 && gain(s) > 1 && estMin({slots:w.slots}) < (P().minutes || 60)) s.sets++; });
  orderWorkout(w);
  return w;
}

// Every way to fit the L workouts left into R days, in order: each day gets 1 or 2 of them (2 = one combined workout),
// and a workout may drop out this week if that trains the week better.
function plansFor(L, R){ const out = [];
  const rec = (i, days) => { if (days.length > R) return; if (i === L){ if (days.length === R && days.every(d => d.length)) out.push(days); return; }
    rec(i + 1, [...days, [i]]);                                                       // its own day
    if (days.length && days[days.length - 1].length === 1) rec(i + 1, [...days.slice(0, -1), [...days[days.length - 1], i]]); // combined with the one before
    rec(i + 1, days); };                                                              // skipped this week
  rec(0, []); return out; }

function bestWeekFix(){
  const pg = S.program; if (!pg || pg.fixed || !pg.workouts || pg.workouts.length < 2 || S.active) return null;
  const {missed, remaining, doneWeek} = weekInfo(); const R = remaining.length;
  if (!missed || !R) return null;
  const n = pg.workouts.length, L = Math.min(R + missed, n); if (L <= R) return null;
  const seq = Array.from({length:L}, (_, i) => (pg.next + i) % n);
  const wd = remaining.map(k => parseKey(k).getDay()), base = asWorkouts(doneWeek);
  const score = ws => { const f = planFrac([...base, ...ws]);
    return WEEK_GROUPS.reduce((t, g) => t + Math.min(1, (f[g] || 0) / Math.max(1, partTarget(g))), 0) - 0.6 * b2bCost(ws, ws.map((_, i) => i), wd); };
  const keep = seq.slice(0, R).map(i => pg.workouts[i]), keepScore = score(keep);
  let best = null;
  plansFor(L, R).forEach(days => {
    if (days.every((d, k) => d.length === 1 && d[0] === k)) return; // that's just carrying on
    const ws = [], pairs = [];
    days.forEach(d => { if (d.length === 1){ ws.push(pg.workouts[seq[d[0]]]); return; }
      const f = planFrac([...base, ...ws]), need = {}; WEEK_GROUPS.forEach(x => { need[x] = Math.max(0, partTarget(x) - (f[x] || 0)); });
      pairs.push([seq[d[0]], seq[d[1]]]); ws.push(mergeWorkouts(pg.workouts[seq[d[0]]], pg.workouts[seq[d[1]]], need)); });
    // workouts can only drop out at the end, so next week simply starts with them
    const used = days.flat(), last = Math.max(...used); if (used.length !== last + 1) return;
    const sc = score(ws); if (!best || sc > best.score) best = {score:sc, pairs, ws, days, skip:seq.filter((_, k) => !used.includes(k))};
  });
  if (!best || best.score < keepScore + 0.3) return null; // not clearly better than just carrying on
  return {wk:wkMonday(), pairs:best.pairs, skip:best.skip, days:best.days.map((d, j) => ({day:remaining[j], size:d.length, w:best.ws[j]})), missed};
}

/* ---------- applying it: only this week, until the combined workout is done ---------- */
const fixValid = () => S.weekFix && S.weekFix.wk === wkMonday() && S.weekFix.pairs && S.weekFix.pairs.length;
function applyWeekFix(pg){ if (!fixValid()) return;
  const ws = pg.workouts, need = {}, f = planFrac(asWorkouts(weekInfo().doneWeek)); WEEK_GROUPS.forEach(x => { need[x] = Math.max(0, partTarget(x) - (f[x] || 0)); });
  S.weekFix.pairs.forEach(([a, b]) => { if (ws[a] && ws[b]) ws[a] = mergeWorkouts(ws[a], ws[b], {...need}); }); }
{ const base = wTitle; wTitle = w => w && w.catchup ? w.name : base(w); }
// After the combined workout, the plan moves past both workouts
on('finish', (sess, a) => {
  const pair = fixValid() && S.weekFix.pairs.find(([x]) => x === a.wi); if (!pair) return;
  S.weekFix.pairs = S.weekFix.pairs.filter(p => p !== pair);
  if (!S.weekFix.pairs.length) S.weekFix = {wk:S.weekFix.wk, done:true};
  buildProgram(); S.program.next = (pair[1] + 1) % S.program.workouts.length;
});
function weekFixTick(){
  if (S.weekFix && S.weekFix.wk !== wkMonday()){ S.weekFix = null; if (S.program) { const nx = S.program.next; buildProgram(); S.program.next = nx; } save(); }
  if (S.weekFix || S.active || !S.onboarded || (S.weekFixOff === wkMonday())) return;
  const fx = bestWeekFix(); if (!fx) return;
  S.weekFix = {wk:fx.wk, pairs:fx.pairs, note:fx.days.filter(d => d.size === 2).map(d => [d.day, d.w.name]), missed:fx.missed, fresh:true};
  const nx = S.program.next; buildProgram(); S.program.next = nx; save();
}
function weekFixCard(){
  if (!fixValid() || !S.weekFix.fresh) return '';
  const notes = (S.weekFix.note || []).map(([k, n]) => `<b>${DOWL[parseKey(k).getDay()]}</b>: ${esc(n)} in one workout`).join(', ');
  return `<section class="card wfix"><h3 style="margin:0 0 6px">Missed a day? No problem</h3><p class="small" style="margin:0">Spotter re-planned the rest of your week so every muscle still gets trained: ${notes}. Next week your normal plan is back.</p>
    <div class="row2 mt"><button class="btn primary" data-a="wfixok">Sounds good</button><button class="btn" data-a="wfixundo">Keep my plan</button></div></section>`;
}
on('today.before', () => { try { weekFixTick(); } catch (e) {} });
on('today.top', weekFixCard);
Object.assign(ACT, {
  wfixok: () => { if (S.weekFix) S.weekFix.fresh = false; save(); render(); },
  wfixundo: () => { S.weekFix = null; S.weekFixOff = wkMonday(); const nx = S.program.next; buildProgram(); S.program.next = nx; save(); render(); toast('Your normal plan it is. The next workout just waits for you.'); }
});

/* ---------- Skip today: counts as a missed day right away, so the week is re-planned now ---------- */
Object.assign(ACT, {
  skipday: () => confirmSheet('Skip today? If there’s time left this week, Spotter fits the rest of your week around it. If not, your next workout moves to your next gym day.', 'Skip today', () => {
    S.skipDay = dkey(); S.skipped = [...new Set([...(S.skipped || []), dkey()])].slice(-60); S.weekFix = null; S.weekFixOff = null; weekFixTick(); save(); render();
    toast(fixValid() ? 'Skipped. Your week is re-planned.' : 'Skipped. Your next workout just moves to your next gym day.'); }, false),
  unskip: () => { S.skipDay = null; S.skipped = (S.skipped || []).filter(k => k !== dkey()); if (S.weekFix && S.weekFix.fresh !== undefined){ S.weekFix = null; const nx = S.program.next; buildProgram(); S.program.next = nx; } save(); render(); toast('Back on for today.'); }
});
