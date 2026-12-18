'use strict';
/* ===================== Plan 3.0 ===================== */
const CAL_I = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
const SIZE_I = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
const BOOK_I = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>';

SHEETS.plansize = () => {
  const pg = S.program, prof = P(), total = pg.workouts.length ? Math.round(pg.workouts.reduce((a, w) => a + w.slots.reduce((b, s) => b + s.sets, 0), 0) / pg.workouts.length) : 0;
  const cov = weekCover(pg.workouts), miss = WEEK_GROUPS.filter(g => !cov[g]), f = planFrac(pg.workouts), lo = WEEK_GROUPS.filter(g => f[g] < lowLine(g));
  const status = miss.length ? `<p class="small pl3-msg bad">Not trained: ${andList(miss.map(g => GN(g).toLowerCase()))}. ${volumeAdvice()}</p>`
    : lo.length ? `<p class="small pl3-msg warn">Below the minimum for ${andList(lo.map(g => `${GN(g).toLowerCase()} (${halfs(f[g])} of ${partMin(g)})`))}. ${volumeAdvice()}</p>`
    : (() => { const hi = SUB_ORDER.filter(g => f[g] > partMax(g)); return hi.length ? `<p class="small pl3-msg warn">More sets than most people recover from for ${andList(hi.map(g => `${GN(g).toLowerCase()} (${halfs(f[g])} of max ${partMax(g)})`))}. Try fewer exercises or sets.</p>` : `<p class="small pl3-msg good">✓ All ${WEEK_GROUPS.length} muscle parts get their own exercise and enough sets, without too many.</p>`; })();
  return `<h2>Workout size</h2><p class="small muted" style="margin-top:0">Right now: about ${total} sets per workout.</p>${status}
    <p class="small mt"><b>Exercises per workout</b></p><div class="chips mt">${[0,3,4,5,6,7].map(n => `<button class="chip" aria-pressed="${(prof.maxEx || 0) === n}" data-a="wsize" data-k="maxEx" data-v="${n}">${n || 'Auto'}</button>`).join('')}</div>
    <p class="small mt"><b>Sets per exercise</b></p><div class="chips mt">${SETS_OPTS.map(([v, l]) => `<button class="chip" aria-pressed="${String(prof.setsMode || 'auto') === String(v)}" data-a="wsize" data-k="setsMode" data-v="${v}">${l}</button>`).join('')}</div><p class="note" style="margin-top:6px">${SETS_NOTE}</p>
    <p class="small mt"><b>Time per workout</b></p><div class="chips mt">${[45,60,75,90].map(n => `<button class="chip" aria-pressed="${prof.minutes === n}" data-a="wsize" data-k="minutes" data-v="${n}">${n} min</button>`).join('')}</div>
    <p class="note">Auto fits as many exercises as your time allows. Changing these rebuilds your plan: your history and weights stay, but swaps and removed exercises reset.</p><button class="btn block mt" data-a="sclose">Done</button>`;
};
SHEETS.plandays = () => {
  const prof = P();
  return `<h2>Gym days</h2><div class="chips">${[1,2,3,4,5,6,0].map(d => `<button class="chip" aria-pressed="${prof.weekdays.includes(d)}" data-a="wday" data-d="${d}">${DOW[d]}</button>`).join('')}</div><div class="tog"><span>Let Spotter pick my days<small>Spreads your workouts out so you recover in between</small></span>${sw(prof.autoDays, 'autodays')}</div>${b2bNote()}<button class="btn block mt" data-a="sclose">Done</button>`;
};
SHEETS.planhow = () => `<h2>How you get stronger</h2><div class="prose"><p>Every set has a goal, like 10 to 15 reps.</p><p>Hit the top number, and that set gets a little heavier next time. Didn’t hit it? Keep the same weight and try to do one more rep.</p><p>The last rep of each set should feel really hard, but your form should stay clean.</p></div><button class="btn block mt" data-a="sclose">Got it</button>`;
Object.assign(ACT, {
  plansize: () => openSheet({type:'plansize'}),
  plandays: () => openSheet({type:'plandays'}),
  planhow: () => openSheet({type:'planhow'})
});
['wsize', 'wday', 'autodays'].forEach(k => { const orig = ACT[k]; if (!orig) return; ACT[k] = t => { orig(t); if (UI.sheet && ['plansize', 'plandays'].includes(UI.sheet.type)) renderSheet(); }; });

/* ---------- every workout in the plan gets its own photo ---------- */
const PHOTO_PREF = {upper:['lat-pulldown','dumbbell-press'], lower:['deadlift','gym-floor'], push:['dumbbell-press','gym-interior'], pull:['pull-up','lat-pulldown'], arms:['arms-curl','dumbbell-rack'], full:['gym-interior','gym-floor','dumbbell-rack']};
const PHOTO_ALL = ['gym-interior','lat-pulldown','dumbbell-press','deadlift','pull-up','arms-curl','gym-floor','dumbbell-rack','stairs-sprint','gear-flatlay'];
function wPhoto(wi){
  const pg = S.program; if (!pg || !pg.workouts.length) return 'gym-interior';
  if (UI._phFor !== pg.built + ':' + pg.workouts.length){
    const used = new Set(); UI._phMap = pg.workouts.map(w => { const p = [...(PHOTO_PREF[w.k] || []), ...PHOTO_ALL].find(x => !used.has(x)) || 'gym-interior'; used.add(p); return p; });
    UI._phFor = pg.built + ':' + pg.workouts.length;
  }
  return UI._phMap[wi] || 'gym-interior';
}

/* ---------- Plan: a calm list of your week ---------- */
function vPlan(){
  const pg = S.program, prof = P(), wk = weekPlan();
  if (UI.planOpen === undefined) UI.planOpen = null;
  const avgMin = pg.workouts.length ? Math.round(pg.workouts.reduce((a, w) => a + estMin(w), 0) / pg.workouts.length) : 0;
  let h = `<div class="topbar">${menuBtn()}</div><header class="pl3-head"><h1 class="pagetitle">Your week</h1><p class="pl3-sub">${esc(pg.name)} · ${prof.days} days · about ${avgMin} min</p></header>${slot('plan.top')}<div class="pl4">`;
  const mon = addDays(new Date(), -((new Date().getDay() + 6) % 7));
  wk.forEach((o, i) => {
    const date = addDays(mon, i).getDate(), dayc = `<span class="pl4-day"><b>${DOW[o.dow]}</b><small>${date}</small></span>`;
    if (o.type === 'rest') { h += `<div class="pl4-row rest ${o.today ? 'today' : ''}">${dayc}<span class="grow">Rest day</span></div>`; return; }
    if (o.type === 'missed') { h += `<div class="pl4-row rest">${dayc}<span class="grow">Missed</span></div>`; return; }
    if (o.type === 'done') { h += `<div class="pl4-row done">${dayc}<span class="grow"><b>${esc(o.sess.name)}</b><small>Done</small></span><span class="pl3-check">${CHECK_I}</span></div>`; return; }
    const w = pg.workouts[o.wi], open = UI.planOpen === o.k;
    h += `<button class="pl4-row plan ${o.today ? 'today' : ''} ${open ? 'open' : ''}" data-a="pday" data-k="${o.k}" aria-expanded="${open}">${dayc}<span class="grow"><b>${esc(wTitle(w))}</b><small>${w.slots.length} exercises · ${estMin(w)} min</small></span>${o.today ? '<span class="pl4-today">Today</span>' : ''}<span class="pl4-chev" aria-hidden="true">›</span></button>`;
    if (open) h += `<div class="pl3-list">${w.slots.map((s, si) => { const e = EXM[s.ex]; return `<button class="pl3-ex" data-a="pswap" data-w="${o.wi}" data-s="${si}"><span class="pl3-n">${si + 1}</span><span class="grow"><b>${esc(e.n)}</b><small>${GN(MG(e.id))} · ${s.sets} × ${s.rep[0]}–${s.rep[1]}${e.k === 't' ? ' s' : ''}${s.ss ? ' · ⇄ superset with next' : ''}</small></span><span class="muted" aria-hidden="true">⋯</span></button>`; }).join('')}<div class="pl4-acts"><button class="pill3b" data-a="addex" data-w="${o.wi}">+ Add an exercise</button>${o.today ? `<button class="btn primary sm" data-a="start" data-w="${o.wi}">Start workout</button>` : ''}</div></div>`;
  });
  h += `</div>${setsCard()}<div class="pl3-menu">${splitRow()}
    ${extraOn('plans') ? `<button class="navrow ic" data-a="plans">${BOOK_I}<span>Your plans<small>${(S.plans && S.plans.length > 1) ? `${esc((S.plans.find(p => p.id === S.planId) || {}).name || 'My plan')} · ${S.plans.length} plans` : 'Save this plan, or make one for another goal'}</small></span></button>` : ''}
    <button class="navrow ic" data-a="planhow">${BOOK_I}<span>How you get stronger<small>How Spotter picks your weights</small></span></button>
  </div><button class="link" data-a="rebuild">Rebuild my plan</button>`;
  return h;
}

/* Sets per muscle: your plan or what you did this week, against each muscle's sweet spot */
function muscleBars(f){
  const rows = WEEK_GROUPS.map(g => { const v = f[g] || 0, lo = partIdeal(g), hi = partIdealHi(g), mn = partMin(g), mx = partMax(g), top = Math.max(mx, v) * 1.05;
    const st = v < mn - 0.01 ? 'low' : v > mx + 0.01 ? 'high' : v >= lo - 0.01 ? 'good' : 'ok';
    return `<div class="mv-row ${st}"><span>${GN(g)}</span><span class="mv-track"><i class="mv-zone" style="left:${lo / top * 100}%;width:${(hi - lo) / top * 100}%"></i><i class="mv-fill" style="width:${Math.min(100, v / top * 100)}%"></i></span><b>${halfs(v)}</b></div>`; }).join('');
  return `<div class="mv">${rows}</div>`;
}
function setsCard(){
  const mode = UI.mvMode || 'plan', pg = S.program;
  const mon = weekMon(new Date()), f = mode === 'plan' ? planFrac(pg.workouts) : fracSets(S.sessions.filter(s => s.date >= mon && !s.deload));
  const low = WEEK_GROUPS.filter(g => (f[g] || 0) < partMin(g) - 0.01), high = WEEK_GROUPS.filter(g => (f[g] || 0) > partMax(g) + 0.01);
  const msg = mode === 'week' ? 'What you’ve done since Monday. It fills up as the week goes on.'
    : low.length ? `${andList(low.map(g => GN(g).toLowerCase()))} ${low.length === 1 ? 'gets' : 'get'} fewer sets than the minimum. ${volumeAdvice()}`
    : high.length ? `${andList(high.map(g => GN(g).toLowerCase()))} ${high.length === 1 ? 'gets' : 'get'} more than most people recover from.`
    : 'Every muscle part gets enough sets, and none too many.';
  return `<h2>Sets per muscle</h2><div class="card"><div class="seg3 mv-seg" role="tablist"><button role="tab" aria-selected="${mode === 'plan'}" data-a="mvmode" data-v="plan">Your plan</button><button role="tab" aria-selected="${mode === 'week'}" data-a="mvmode" data-v="week">Done this week</button></div>
    ${muscleBars(f)}<p class="mv-key small"><span><i class="mv-k zone"></i>Sweet spot</span><span><i class="mv-k low"></i>Too few</span><span><i class="mv-k high"></i>Too many</span></p><p class="small" style="margin-bottom:0">${msg}</p></div>`;
}
ACT.mvmode = t => keepScroll(() => { UI.mvMode = t.dataset.v; });
