'use strict';
/* =====================================================================
   Your gym days.
   - You pick your own days by default ("Let Spotter pick" is off for new
     users). Tapping days also sets how many days a week you train.
   - No same muscles on back-to-back days: when two gym days follow each
     other, Spotter orders your workouts so they train different muscles,
     and "Let Spotter choose" prefers splits that allow that (a muscle needs
     about 48–72 hours to recover from a hard workout).
   ===================================================================== */
const bigGroups = w => new Set(WEEK_GROUPS.filter(g => planFrac([w])[g] >= 1.5));
// Pairs of workouts that land on back-to-back days, for your gym days (Monday first; Sunday → Monday counts too).
function b2bPairs(n, wd = P().weekdays){
  const d = [...wd].sort((a, b) => (a + 6) % 7 - (b + 6) % 7); if (d.length !== n || n < 2) return [];
  const out = []; d.forEach((a, i) => { const b = d[(i + 1) % n], gap = ((b - a + 7) % 7) || 7; if (gap === 1 && (n > 2 || i === 0)) out.push([i, (i + 1) % n]); });
  return out;
}
const overlapOf = (a, b) => { let n = 0; a.forEach(g => { if (b.has(g)) n++; }); return n; };
function b2bCost(ws, order, wd){
  const big = ws.map(bigGroups); return b2bPairs(ws.length, wd).reduce((s, [i, j]) => s + overlapOf(big[order[i]], big[order[j]]), 0);
}
function bestOrder(ws, wd = P().weekdays){
  const n = ws.length, id = ws.map((_, i) => i); if (!b2bPairs(n, wd).length || n > 7) return id;
  let best = id, bestC = b2bCost(ws, id, wd);
  const perm = (pre, rest) => { if (!rest.length){ const c = b2bCost(ws, pre, wd); if (c < bestC){ bestC = c; best = pre; } return; }
    rest.forEach((x, k) => perm([...pre, x], rest.filter((_, m) => m !== k))); };
  if (bestC > 0) perm([0], id.slice(1)); // keep the first workout first
  return best;
}
{ const base = makeProgram; makeProgram = function(){ const pg = base(); if (!pg.fixed){ const o = bestOrder(pg.workouts); if (o.some((x, i) => x !== i)) pg.workouts = o.map(i => pg.workouts[i]); } return pg; }; }
// Spotter's pick: back-to-back days that hit the same muscles cost points
{ const base = scoreDays; scoreDays = days => { const r = base(days); const o = bestOrder(r.ws); r.score -= 0.8 * b2bCost(r.ws, o); return r; }; }

// The note under your gym days when back-to-back days still train the same muscles
function b2bNote(){
  if (!S.program || !S.program.workouts) return '';
  const ws = S.program.workouts, wd = [...P().weekdays].sort((a, b) => (a + 6) % 7 - (b + 6) % 7), big = ws.map(bigGroups);
  const bad = b2bPairs(ws.length).filter(([i, j]) => overlapOf(big[i], big[j]) >= 5);
  if (!bad.length) return '';
  const [i, j] = bad[0];
  return `<p class="note">${DOWL[wd[i]]} and ${DOWL[wd[j]]} are back to back and train mostly the same muscles, which need 2–3 days to recover. Spread your days out, or pick a split where back-to-back days differ, like Push, Pull, Legs.</p>`;
}
{ const base = SHEETS.plandays; SHEETS.plandays = s => base(s).replace('<button class="btn block mt" data-a="sclose">Done</button>', b2bNote() + '<button class="btn block mt" data-a="sclose">Done</button>'); }
// Changing your days rebuilds the plan, so the order follows your new days
{ const base = ACT.wday; ACT.wday = t => { base(t); buildProgram(); save(); renderSheet(); render(); }; }

/* ---------- setup: you pick the days ---------- */
Object.assign(ACT, {
  wzday: t => { const d = UI.wiz.d, x = +t.dataset.d; d.weekdays = d.weekdays.includes(x) ? d.weekdays.filter(y => y !== x) : [...d.weekdays, x];
    if (d.weekdays.length >= 2 && d.weekdays.length <= 6) d.days = d.weekdays.length; render(); }
});
{ const base = ACT.wzset; ACT.wzset = t => { base(t); const d = UI.wiz && UI.wiz.d; if (d && t.dataset.k === 'days' && !d.autoDays && d.weekdays.length !== d.days){ d.weekdays = [...AUTO[d.days]]; render(); } }; }
