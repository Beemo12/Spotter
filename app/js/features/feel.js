'use strict';
/* =====================================================================
   How did each muscle feel? After a workout you rate every muscle you
   trained: Easy, Good or Too much. Spotter turns that into more or fewer
   weekly sets for that muscle, like RP Hypertrophy's pump and soreness check:
   - Easy (barely felt it, recovered well): +1 set a week.
   - Good: keep it.
   - Too much (still sore next time, or wiped out): back off right away, 1 set below where you were.
   It's worked out again from your history every time, so editing or deleting a
   workout keeps it right. A deload week starts it over. Never past a muscle's
   weekly maximum or the limits for one workout.
   ===================================================================== */
const FEEL_G = [
  ['chest', ['chestU', 'chestM'], 'Chest'], ['back', ['lats', 'upperback'], 'Back'],
  ['delt_s', ['delt_s'], 'Side delts'], ['delt_r', ['delt_r'], 'Rear delts'],
  ['biceps', ['biceps'], 'Biceps'], ['triceps', ['triceps'], 'Triceps'],
  ['quads', ['quads'], 'Quads'], ['hams', ['hams'], 'Hamstrings'], ['glutes', ['glutes'], 'Glutes'],
  ['calves', ['calves'], 'Calves'], ['abs', ['abs'], 'Abs']
];
const FEEL_MAX = 4, FEEL_MIN = -3;
const feelParts = g => (FEEL_G.find(x => x[0] === g) || [0, []])[1];
const feelName = g => (FEEL_G.find(x => x[0] === g) || [0, 0, g])[2];

// Muscles worth asking about: 2 or more direct sets in this workout.
function feelGroups(s){
  const n = {};
  s.ex.forEach(x => { if (!EXM[x.ex]) return; const g = FEEL_G.find(f => f[1].includes(MG(x.ex))); if (g) n[g[0]] = (n[g[0]] || 0) + x.sets.length; });
  return FEEL_G.filter(f => n[f[0]] >= 2).sort((a, b) => n[b[0]] - n[a[0]]).slice(0, 6).map(f => f[0]); // the 6 that worked most
}

// Extra sets a week for a muscle, from your ratings of the last 8 weeks.
function feelAdj(g){
  const since = Date.now() - 56 * 864e5; let v = 0;
  S.sessions.slice().reverse().forEach(s => {
    if ((s.t || 0) < since) return;
    if (s.deload){ v = 0; return; }
    const r = s.fb && s.fb.mus && s.fb.mus[g];
    if (r === 'easy') v = Math.min(FEEL_MAX, v + 1);
    else if (r === 'hard') v = Math.max(FEEL_MIN, Math.min(v, 0) - 1);
  });
  return v;
}

// Add or take away the sets in the week's plan, inside every safety limit.
function feelTweak(ws){
  const done = {};
  FEEL_G.forEach(([g, parts]) => {
    const adj = feelAdj(g); if (!adj) return;
    const mine = () => ws.flatMap(w => w.slots.filter(sl => parts.includes(MG(sl.ex))).map(sl => ({w, sl})));
    let n = 0;
    for (let i = 0; i < Math.abs(adj); i++){
      const f = planFrac(ws);
      if (adj > 0){
        const c = mine().filter(({w, sl}) => sl.sets < (EXM[sl.ex].k === 'i' ? 5 : 4) && sessOk(ws, w, sl) && setW(sl.ex).every(([pg, x]) => !WEEK_GROUPS.includes(pg) || f[pg] + x <= partMax(pg) + 0.01))
          .sort((a, b) => (EXM[b.sl.ex].k === 'i') - (EXM[a.sl.ex].k === 'i') || a.sl.sets - b.sl.sets)[0];
        if (c){ c.sl.sets++; n++; continue; }
        // every exercise for it is full: add one on another day it fits, at 2 sets
        const pt = parts.find(x => f[x] + 2 <= partMax(x)); if (!pt) break;
        const w = ws.filter(x => dayFits(x, pt) && !x.slots.some(sl => MG(sl.ex) === pt) && x.slots.length < (P().maxEx || autoMaxEx(x.k)) && wTotal(x) + 2 <= sessMax(x)).sort((a, b) => wTotal(a) - wTotal(b))[0];
        const used = new Set(ws.flatMap(x => x.slots.map(sl => sl.ex)));
        const id = w && [...(P().fav || []), ...(SUB_PICK[pt] || [])].find(x => EXM[x] && MG(x) === pt && okEx(EXM[x]) && !used.has(x) && !(S.disliked || []).includes(x));
        if (!id) break;
        const e = EXM[id], sl = {p:patOf(id), ex:id, pr:2, role:'acc', f:false, sets:2, rep:repsFor(e, 'acc'), rest:restFor(e, 'acc')};
        if (sgSets(w, SESS_G(pt)) + 2 > sessCap(ws, SESS_G(pt)) || !setW(id).every(([pg, x]) => !WEEK_GROUPS.includes(pg) || f[pg] + 2 * x <= partMax(pg) + 0.01)) break;
        w.slots.push(sl); orderWorkout(w); n += 2; i++;
      } else {
        const c = mine().filter(({sl}) => sl.sets > minSets(sl)).sort((a, b) => (a.sl.role === 'main') - (b.sl.role === 'main') || b.sl.sets - a.sl.sets)[0];
        if (!c) break; c.sl.sets--; n--;
      }
    }
    if (n) done[g] = n;
  });
  return done;
}
{ const base = makeProgram; makeProgram = function(){ const pg = base(); if (!pg.fixed) pg.feel = feelTweak(pg.workouts); return pg; }; }

/* ---------- the questions, in the workout summary ---------- */
const FEEL_OPT = [['easy', 'Easy'], ['ok', 'Good'], ['hard', 'Too much']];
const fbHTMLBase = fbHTML;
fbHTML = function(){
  const s = S.sessions[0]; if (!s) return '';
  const groups = feelGroups(s), fb = s.fb || {}, mus = fb.mus || {};
  let h = '';
  if (groups.length && !(S.program && S.program.fixed)){
    h += `<div class="fbbox"><h3>How did each muscle feel?</h3><p class="small muted" style="margin-top:0">Easy: barely felt it. Too much: still sore from last time, or wiped out. Spotter changes your sets for next week.</p>`
      + groups.map(g => `<div class="feel-row"><span>${esc(feelName(g))}</span><div class="chips">${FEEL_OPT.map(([v, l]) => `<button class="chip" aria-pressed="${mus[g] === v}" data-a="feelset" data-g="${g}" data-v="${v}">${l}</button>`).join('')}</div></div>`).join('');
    const notes = UI.feelNote || '';
    h += notes ? `<p class="small mt" style="color:var(--blue)">${esc(notes)}</p>` : '';
    h += `</div>`;
  }
  // the exercise likes and dislikes stay; the old whole-workout rating is replaced by the muscle ratings above
  return h + fbHTMLBase().replace(/<h3>How did it feel\?<\/h3><div class="chips">[\s\S]*?<\/div>\s*/, '<h3>Exercises</h3>');
};

Object.assign(ACT, {
  feelset: t => {
    const s = S.sessions[0]; if (!s) return;
    const g = t.dataset.g; s.fb = s.fb || {}; s.fb.mus = s.fb.mus || {};
    s.fb.mus[g] = s.fb.mus[g] === t.dataset.v ? undefined : t.dataset.v;
    if (!s.fb.mus[g]) delete s.fb.mus[g];
    const parts = feelParts(g), sum = pg => pg ? parts.reduce((a, p) => a + planFrac(pg.workouts)[p], 0) : 0;
    const before = sum(S.program);
    buildProgram();
    const diff = Math.round((sum(S.program) - before) * 2) / 2, nm = feelName(g);
    UI.feelNote = diff > 0 ? `${nm}: +${halfs(diff)} set${diff === 1 ? '' : 's'} a week from now on.`
      : diff < 0 ? `${nm}: ${halfs(-diff)} set${diff === -1 ? '' : 's'} a week less from now on.`
      : s.fb.mus[g] === 'easy' && feelAdj(g) >= FEEL_MAX ? `${nm} is at the most extra sets Spotter adds. Keep pushing the weights up.`
      : s.fb.mus[g] === 'easy' ? `${nm} is already at its safe limit for this plan.`
      : `${nm}: sets stay the same.`;
    save(); renderSheet();
  }
});
{ const base = openSheet; openSheet = (...a) => { if (a[0] && a[0].type === 'summary') UI.feelNote = ''; return base(...a); }; }
