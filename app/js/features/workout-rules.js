'use strict';
/* =====================================================================
   Workout rules (3.4.1)
   1. Push and pull stay balanced: an upper day with a pulldown also gets a
      row, and an upper or full-body day with a chest press always has a pull.
      (One chest press per upper or full-body day lives in muscle-parts.js.)
   2. Your split follows how often you really train: if the last 4 weeks
      show clearly fewer workouts than your plan has days, a rotation of 5
      workouts done 3–4 times a week trains each muscle less than twice a
      week and drifts. Plan then suggests a split for the days you actually make.
   ===================================================================== */
const isVPull = id => PAT.vpull.includes(id) || PAT.vpull2.includes(id);
function balancePushPull(ws){
  const f0 = () => planFrac(ws), fixedOk = ['upper', 'full'];
  ws.forEach(w => {
    if (!fixedOk.includes(w.k)) return;
    const has = g => w.slots.some(sl => MG(sl.ex) === g), press = w.slots.some(sl => isPress(sl.ex));
    const need = (w.k === 'upper' && w.slots.some(sl => isVPull(sl.ex)) && !has('upperback')) || (press && !has('upperback') && !has('lats'));
    if (!need) return;
    const usedDay = new Set(w.slots.map(sl => sl.ex));
    const id = [...(P().fav || []).filter(x => EXM[x] && MG(x) === 'upperback'), ...PAT.hpull2, ...PAT.hpull]
      .find(x => EXM[x] && MG(x) === 'upperback' && okEx(EXM[x]) && !usedDay.has(x) && !(S.disliked || []).includes(x));
    if (!id) return;
    const e = EXM[id], slot = {p:'hpull2', ex:id, pr:1, role:'acc', f:false, sets:3, rep:repsFor(e, 'acc'), rest:restFor(e, 'acc')};
    const lim = P().maxEx || autoMaxEx(w.k);
    if (w.slots.length < lim && estMin({slots:[...w.slots, slot]}) <= P().minutes && wTotal(w) + 3 <= sessMax(w)){ w.slots.push(slot); orderWorkout(w); return; }
    // no room: the row takes the place of the accessory with the most sets to spare this week
    const f = f0(), spare = ['abs', 'calves', 'traps', 'forearms', 'biceps', 'triceps', 'delt_r', 'chestM', 'chestU', 'delt_s', 'lats'];
    const v = w.slots.map((sl, j) => ({sl, j, g:MG(sl.ex)}))
      .filter(x => x.sl.role !== 'main' && (!x.sl.f || w.slots.filter(s => s.f).length >= 2) && spare.includes(x.g) && !isPress(x.sl.ex) && !(x.g === 'lats' && w.slots.filter(s => MG(s.ex) === 'lats').length < 2))
      .map(x => ({...x, room:WEEK_GROUPS.includes(x.g) ? (f[x.g] - x.sl.sets - partMin(x.g)) / Math.max(1, partMin(x.g)) : 9}))
      .sort((a, b) => b.room - a.room)[0];
    if (!v) return;
    slot.sets = Math.max(2, Math.min(4, v.sl.sets));
    (w.cut = w.cut || []).push(w.slots.splice(v.j, 1, slot)[0]); orderWorkout(w);
  });
}


/* ---------- your split vs. how often you really train ---------- */
function realDays(){
  const since = dkey(addDays(new Date(), -28)), first = S.sessions.length ? S.sessions[S.sessions.length - 1].date : dkey();
  if (first > since) return null; // need 4 weeks of history
  const n = S.sessions.filter(s => s.date > since && s.date <= dkey()).length;
  return Math.round(n / 4 * 10) / 10;
}
// Keep the days you already go, as spread out as possible.
function spreadDays(wd, n){
  if (wd.length <= n) return [...AUTO[n]];
  const order = [...wd].sort((a, b) => (a + 6) % 7 - (b + 6) % 7); let best = null;
  const gaps = c => { let m = 9; c.forEach((a, i) => { const b = c[(i + 1) % c.length], g = ((b - a + 7) % 7) || 7; m = Math.min(m, g); }); return m; };
  const rec = (start, pick) => { if (pick.length === n){ const g = gaps(pick); if (!best || g > best.g) best = {g, c:[...pick]}; return; }
    for (let i = start; i < order.length; i++) rec(i + 1, [...pick, order[i]]); };
  rec(0, []); return best ? best.c : [...AUTO[n]];
}
function driftAdvice(){
  const p = P(), real = realDays(); if (real == null || famKey()) return null;
  if (real > p.days - 1) return null;                               // close enough
  if (S.settings.driftOff && S.settings.driftOff > dkey()) return null;
  const n = Math.max(2, Math.min(6, Math.round(real))); if (n >= p.days) return null;
  return {real, n, split:bestSplit(n)};
}
function driftCard(){
  const a = driftAdvice(); if (!a) return '';
  return `<div class="card drift" style="margin:0 0 14px"><h3 style="margin:0 0 6px">Your split doesn’t match your weeks</h3>
    <p class="small" style="margin:0">The last 4 weeks you trained <b>${String(a.real).replace('.0', '')} days a week</b>, but your plan has ${P().days}. Workouts then slide to later days and your muscles get trained less than twice a week.</p>
    <p class="small" style="margin:8px 0 0">For ${a.n} days, Spotter picks <b>${esc(a.split.n)}</b>.</p>
    <div class="row2 mt"><button class="btn primary" data-a="driftfix">Switch to ${a.n} days</button><button class="btn" data-a="driftkeep">Keep ${P().days}</button></div></div>`;
}
on('plan.top', driftCard);
Object.assign(ACT, {
  driftfix: () => { const a = driftAdvice(); if (!a) return; const p = P();
    p.split = 'auto'; p.days = a.n; p.weekdays = p.autoDays ? [...AUTO[a.n]] : spreadDays(p.weekdays, a.n);
    save(); replan(); render(); toast(`${T(`${a.n} days a week`)}, ${T(a.split.n)}. ${T('Gym days:')} ${p.weekdays.slice().sort((x, y) => (x + 6) % 7 - (y + 6) % 7).map(d => T(DOW[d])).join(', ')}.`); },
  driftkeep: () => { S.settings.driftOff = dkey(addDays(new Date(), 28)); save(); render(); toast('OK. Spotter will check again in 4 weeks.'); }
});

/* ---------- change your plan from Today, and swap an exercise for good ----------
   The exercise list under today's workout opens the same menu as in Plan: how to do it, swap,
   superset, remove. Swapping can be for good: the old exercise goes to "Never give me" and the
   new one becomes a favourite, so it replaces it in every workout, now and after rebuilds. */
todayList = function(w){
  const wi = S.program.workouts.indexOf(w);
  return `<ol class="tlist">${w.slots.map((s, si) => { const e = EXM[s.ex]; return `<li><button class="trow" data-a="${wi >= 0 ? 'pswap' : 'learn'}" data-w="${wi}" data-s="${si}" data-id="${e.id}"><span class="tname">${esc(e.n)}</span><span class="tmeta">${s.sets} × ${s.rep[0]}–${s.rep[1]}${e.k === 't' ? ' s' : ''} ›</span></button></li>`; }).join('')}</ol><p class="small muted" style="margin:8px 4px 0">Tap an exercise to swap or remove it.</p>`;
};
ACT.swapnever = () => { UI.swapNever = !UI.swapNever; renderSheet(); };
{ const base = openSheet; openSheet = (...a) => { if (a[0] && a[0].type === 'swap') UI.swapNever = false; return base(...a); }; }
{ const base = applySwap; applySwap = (s, id) => {
  const never = UI.swapNever, old = s.ex; UI.swapNever = false;
  base(s, id);
  if (!never || old === id) return;
  const p = P(); p.avoid = [...new Set([...(p.avoid || []), old])]; p.fav = [...new Set([...(p.fav || []).filter(x => x !== old), id])];
  S.program.workouts.forEach(w => w.slots.forEach(sl => { if (sl.ex === old && !w.slots.some(x => x.ex === id)){ const e = EXM[id]; sl.ex = id; sl.rep = repsFor(e, sl.role); sl.rest = restFor(e, sl.role); recordOp({t:'swap', wk:w.key, from:old, to:id}); } }));
  if (S.active) S.active.ex.forEach(x => { if (x.ex === old && !x.sets.some(st => st.done)){ const e = EXM[id]; x.ex = id; x.rep = repsFor(e, x.role); x.rest = restFor(e, x.role); } });
  save(); render(); toast(`${EXM[old].n} is gone for good. You can undo it in Profile › Exercises.`);
}; }
