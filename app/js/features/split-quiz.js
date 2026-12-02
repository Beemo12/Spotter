'use strict';
/* =====================================================================
   Find your best split: a short story you tap through, like the weekly
   recap. It asks about your history and your week, builds every split
   that fits, and explains the result in plain words.
   ===================================================================== */
const SQ_DARK = {bg:'#101215', fg:'#F2F3F5'}, SQ_VOLT = {bg:'#D7FF3E', fg:'#111316'};
const sqA = () => UI.sq.a;

/* ---------- the questions ---------- */
function sqSteps(){
  const a = sqA(), s = ['intro', 'history'];
  if (a.history === 'onoff') s.push('now', 'usual');
  if (a.history === 'steady') s.push('years');
  s.push('days', 'minutes', 'goal', 'focus', 'style', 'sleep', 'thinking', 'result', 'week', 'sets', 'todo', 'stay');
  return s;
}
const SQ_Q = {
  history:{q:'Have you trained in a gym before?', opts:[['new', 'I’m new', 'Never really trained, or only a few times'], ['onoff', 'On and off', 'I start, stop, and start again'], ['steady', 'Yes, steadily', 'I’ve been training without long breaks']]},
  now:{q:'How long have you been going this time?', opts:[['0', 'I’m just starting again', ''], ['1', '2 to 4 weeks', ''], ['2', '1 to 3 months', ''], ['3', 'Longer than 3 months', '']]},
  usual:{q:'Before, how long did you usually keep it up?', opts:[['w', 'A few weeks', ''], ['m', '1 to 3 months', ''], ['l', 'Longer than that', '']]},
  years:{q:'For how long?', opts:[['0', 'Less than a year', ''], ['1', '1 to 3 years', ''], ['2', 'More than 3 years', '']]},
  days:{q:'How many days a week can you really train?', sub:'Pick what you can keep up in a busy week, not your best week.', opts:[[2, '2 days', ''], [3, '3 days', ''], [4, '4 days', ''], [5, '5 days', ''], [6, '6 days', '']]},
  minutes:{q:'How long can a workout be?', sub:'Including warming up.', opts:[[45, '45 minutes', ''], [60, '1 hour', ''], [75, '1 hour 15', ''], [90, '1 hour 30', '']]},
  goal:{q:'What do you want most?', opts:GOALS.map(([v, l, d]) => [v, l, d])},
  focus:{q:'Anything you want to grow most?', sub:'Pick up to 3, or none.', multi:true, opts:FOCUSES.map(([v, l]) => [v, l, ''])},
  style:{q:'What sounds more like you?', opts:[['short', 'Shorter workouts, the whole body more often', ''], ['pump', 'One or two muscle groups a day, a big pump', ''], ['any', 'I don’t mind, whatever works best', '']]},
  sleep:{q:'How do you usually sleep?', sub:'Sleep is when your muscles recover and grow.', opts:[['low', 'Less than 6 hours', ''], ['mid', '6 to 7 hours', ''], ['good', '7 hours or more', '']]}
};
const PUMP = ['bro3', 'arnold3', 'sulek4', 'bro5', 'arnold6'], SHORT = ['full2', 'full3', 'ul4', 'ularms5', 'ullegs5', 'pplul5'];

/* ---------- what the answers mean ---------- */
function sqProfile(){
  const a = sqA(), p = clone(P());
  p.exp = a.history === 'new' ? 'beginner' : a.history === 'steady' ? ['beginner', 'intermediate', 'advanced'][+a.years || 0]
    : (+a.now >= 2 || a.usual === 'l') ? 'intermediate' : 'beginner';
  Object.assign(p, {days:+a.days || p.days, minutes:+a.minutes || p.minutes, goal:a.goal || p.goal, focus:(a.focus || []).slice(0, 3), sleepQ:a.sleep || 'mid', maxEx:0, setsMode:'auto'});
  return p;
}
const comebackNeeded = () => sqA().history === 'onoff' && +sqA().now <= 1;
function sqCompute(){
  const real = S.profile, p = sqProfile(), a = sqA();
  S.profile = p;
  try {
    const list = SPLIT_PRESETS.filter(x => x.d.length === p.days), sc = {}, plans = {};
    list.forEach(x => { const r = scoreDays(x.d); sc[x.id] = r; plans[x.id] = r.ws; });
    const byScore = list.slice().sort((x, y) => sc[y.id].score - sc[x.id].score);
    const pool = a.style === 'pump' ? byScore.filter(x => PUMP.includes(x.id)) : a.style === 'short' ? byScore.filter(x => SHORT.includes(x.id)) : byScore;
    const pick = (pool[0] || byScore[0]), top = byScore[0];
    const f = planFrac(plans[pick.id]);
    UI.sq.res = {p, pick, top, r:sc[pick.id], f, ws:plans[pick.id].map(w => ({name:wTitle(w), k:w.k, n:w.slots.length, sets:wTotal(w), min:estMin(w)}))};
  } finally { S.profile = real; }
}

/* ---------- the cards ---------- */
function sqCard(step){
  const a = sqA(), q = SQ_Q[step];
  if (q){
    const cur = a[step], multi = q.multi;
    const on = v => multi ? (cur || []).includes(v) : String(cur) === String(v);
    return {...SQ_DARK, html:`<p class="st-kick rise">${step === 'history' ? 'About you' : step === 'focus' || step === 'style' ? 'What you like' : step === 'sleep' ? 'Recovery' : 'Your week'}</p><h2 class="st-mid rise d1">${q.q}</h2>${q.sub ? `<p class="st-text rise d2" style="margin-top:0">${q.sub}</p>` : ''}
      <div class="sq-opts rise d2">${q.opts.map(([v, l, d]) => `<button class="sq-opt" aria-pressed="${on(v)}" data-a="sqpick" data-k="${step}" data-v="${v}"><b>${l}</b>${d ? `<small>${d}</small>` : ''}</button>`).join('')}</div>
      ${multi ? `<button class="st-btn sq-next" data-a="sqnext">${(cur || []).length ? 'Next' : 'No preference'}</button>` : ''}`};
  }
  const R = UI.sq.res, p = P();
  if (step === 'intro') return {...SQ_VOLT, html:`<p class="st-kick rise">2 minutes</p><h2 class="st-big st-title rise d1">Find your best split</h2><p class="st-text rise d2">A few questions about you and your week. Spotter then builds every split that fits and tells you, in plain words, which one gets you the most out of your time.</p><button class="st-btn sq-dark rise d3" data-a="sqnext">Let’s go</button>`};
  if (step === 'thinking') return {...SQ_DARK, html:`<p class="st-kick rise">One moment</p><h2 class="st-mid rise d1">Building ${SPLIT_PRESETS.filter(x => x.d.length === +a.days).length} splits for your ${a.days} days…</h2><p class="st-text rise d2">Every one gets the same research-based rules: enough sets for every muscle, never too many in one workout, and the most important lifts first.</p><button class="st-btn rise d3" data-a="sqnext">Show my split</button>`};
  if (!R) return {...SQ_DARK, html:''};
  const n = WEEK_GROUPS.length;
  if (step === 'result'){
    const twice = R.r.twice >= n - 1 ? 'Every muscle gets trained twice a week.' : R.r.twice >= n / 2 ? `${R.r.twice} of ${n} muscle parts get trained twice a week.` : 'Each muscle gets one big session a week.';
    const why = [twice, `${R.r.ideal} of ${n} muscle parts land in their best range of sets.`];
    if (R.pick.id !== R.top.id) why.push(`You prefer ${a.style === 'pump' ? 'one or two muscle groups a day' : 'shorter, whole-body workouts'}, so this is the best of those. By the research alone, ${esc(R.top.n)} scores a little higher.`);
    if (PUMP.includes(R.pick.id)) why.push('Training a muscle twice a week grows it a bit more than once. Spotter makes up for it by giving that one day a few more sets, but never so many that they’re wasted.');
    if ((a.focus || []).length) why.push(`Your priority (${andList((a.focus || []).map(f => (FOCUS_N[f] || f).toLowerCase()))}) goes first in the workout, while you’re fresh, and gets an extra set.`);
    return {...SQ_VOLT, html:`<p class="st-kick rise">Your best split</p><h2 class="st-mid rise d1">${esc(R.pick.n)}</h2><p class="st-text rise d2">${esc(R.pick.about)}</p><div class="sq-why rise d3">${why.map(t => `<p>${t}</p>`).join('')}</div>`};
  }
  if (step === 'week'){
    const days = [...AUTO[+a.days]].sort((x, y) => (x + 6) % 7 - (y + 6) % 7);
    return {...SQ_DARK, html:`<p class="st-kick rise">Your week</p><h2 class="st-mid rise d1">${a.days} workouts, about ${Math.round(R.ws.reduce((s, w) => s + w.min, 0) / R.ws.length)} minutes each</h2><div class="st-list rise d2">${R.ws.map((w, i) => `<div><span><b>${DOWL[days[i % days.length]]}</b> · ${esc(w.name)}</span><span>${w.n} exercises</span></div>`).join('')}</div><p class="st-text rise d3">The days in between are for recovery. You can move them around in Plan.</p>`};
  }
  if (step === 'sets'){
    const low = WEEK_GROUPS.filter(g => R.f[g] < partMin(g) - 0.01);
    const real = S.profile; S.profile = R.p;
    let bars = '';
    try { const top = Math.max(...WEEK_GROUPS.map(g => Math.max(R.f[g], partMax(g))));
      bars = WEEK_GROUPS.map(g => { const v = R.f[g], lo = partIdeal(g), hi = partIdealHi(g), isLow = v < partMin(g) - 0.01;
        return `<div class="${isLow ? 'low' : ''}"><span>${GN(g)}</span><span class="st-track"><i class="zone" style="left:${lo / top * 100}%;width:${(hi - lo) / top * 100}%"></i><i class="fill" style="width:${Math.min(100, v / top * 100)}%"></i></span><b>${halfs(v)}</b></div>`; }).join('');
    } finally { S.profile = real; }
    return {...SQ_DARK, html:`<p class="st-kick rise">Sets per muscle, every week</p><div class="st-bars-m sq-bars rise d1">${bars}</div><p class="st-text rise d2">${low.length ? `<b>${andList(low.map(g => GN(g).toLowerCase()))} ${low.length === 1 ? 'is' : 'are'} a bit short.</b> ${sqFix(R)}` : 'Every muscle part gets enough. The light band is the sweet spot: enough to grow, not so much that you can’t recover.'}</p>`};
  }
  if (step === 'todo'){
    const t = [];
    if (comebackNeeded()) t.push(['Start easy for 2 weeks', 'Spotter gives you fewer sets the first 2 weeks. Coming back too hard is the main reason people get sore, skip a day and stop.']);
    if (R.p.exp === 'beginner') t.push(['Learn the moves first', 'Pick weights you can do 2–3 more reps with. Good form now means more weight later.']);
    t.push(['Stop 1–2 reps before failure', 'That’s where most of the growth is. Going all the way to failure every set mostly adds fatigue.']);
    t.push(['Beat last time, a little', 'When you hit the top of the rep range, Spotter adds weight. Otherwise, one more rep is a win.']);
    if (a.sleep === 'low') t.push(['Sleep is your secret weapon', 'With under 6 hours you recover less. Spotter keeps your sets at the lower end of the range. 30 minutes more sleep helps more than any supplement.']);
    if (R.p.goal === 'fatloss') t.push(['Keep lifting heavy on a cut', 'Lifting is what tells your body to keep its muscle while you lose fat. Eat enough protein.']);
    return {...SQ_DARK, html:`<p class="st-kick rise">What to do</p><div class="sq-todo rise d1">${t.slice(0, 4).map(([h, d]) => `<div><b>${h}</b><p>${d}</p></div>`).join('')}</div>`};
  }
  if (step === 'stay'){
    let msg;
    if (a.history === 'onoff'){
      const usual = {w:'a few weeks', m:'one to three months', l:'a while'}[a.usual] || 'a while', now = ['You’re just starting again', 'You’re 2 to 4 weeks in', 'You’re 1 to 3 months in', 'You’re more than 3 months in'][+a.now || 0];
      msg = `${now}. Before, you usually kept it up for ${usual}. This time Spotter keeps it doable: ${a.days} days you said you can really make, workouts that fit your time, and a weekly recap so you can see it working. Miss a day? Just do the next workout, nothing’s lost.`;
    } else if (a.history === 'new') msg = 'Starting is the hardest part, and you’re doing it. Spotter tells you what to do on every set, so all you have to do is show up.';
    else msg = 'You already know how to show up. Spotter makes sure every set counts, and tells you when it’s time for a lighter week.';
    return {...SQ_VOLT, html:`<p class="st-kick rise">${a.history === 'steady' ? 'Keep it going' : 'This time is different'}</p><h2 class="st-mid rise d1">${a.history === 'steady' ? 'Let’s make every set count.' : 'We hope to make sure you stay this time.'}</h2><p class="st-text rise d2">${msg}</p><button class="st-btn sq-dark rise d3" data-a="sqapply">Use ${esc(R.pick.n.toLowerCase())}</button><button class="st-btn sq-ghost rise d3" data-a="sqother">See other splits</button>`};
  }
  return {...SQ_DARK, html:''};
}
function sqFix(R){
  const a = sqA(), tips = [];
  if (+a.minutes <= 45) tips.push('a bit more time per workout (1 hour)');
  if (+a.days <= 3 && !['full2', 'full3'].includes(R.pick.id)) tips.push('a full body split');
  if (+a.days === 2) tips.push('a third day if you can');
  return tips.length ? `To fix it: ${andList(tips)}. If that’s not possible, this is still the best you can do with your time, and much better than nothing.` : 'It’s close. Spotter adds sets there when your workouts have room.';
}

/* ---------- the overlay ---------- */
function renderSq(){
  let root = document.getElementById('story');
  if (!root){ root = document.createElement('div'); root.id = 'story'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); document.body.appendChild(root); }
  const z = UI.sq; if (!z){ root.className = ''; root.innerHTML = ''; return; }
  const steps = sqSteps(), step = steps[z.i], c = sqCard(step), tapNext = !SQ_Q[step] && !['intro', 'thinking', 'stay'].includes(step);
  root.setAttribute('aria-label', 'Find your best split'); root.className = 'on sq';
  root.innerHTML = `<div class="st-card" ${tapNext ? 'data-a="sqtap"' : ''} style="background:${c.bg};color:${c.fg}"><div class="st-bars">${steps.map((_, i) => `<i class="${i < z.i ? 'done' : i === z.i ? 'cur' : ''}"></i>`).join('')}</div><button class="st-close" data-a="sqclose" aria-label="Close" style="color:${c.fg}">✕</button>${z.i > 0 ? `<button class="sq-back" data-a="sqback" aria-label="Back" style="color:${c.fg}">‹</button>` : ''}<div class="st-inner">${c.html}</div>${tapNext ? '<p class="st-hint">Tap to continue</p>' : ''}</div>`;
}
const sqGo = d => { const z = UI.sq, n = sqSteps().length; z.i = Math.max(0, Math.min(n - 1, z.i + d)); if (sqSteps()[z.i] === 'result' && !z.res) sqCompute(); renderSq(); };
Object.assign(ACT, {
  splitquiz: () => { if (UI.sheet) closeSheet(); const p = P(); UI.sq = {i:0, a:{days:p.days, minutes:p.minutes, goal:p.goal, focus:(p.focus || []).filter(f => FOCUS_N[f])}, res:null}; renderSq(); },
  sqpick: t => { const k = t.dataset.k, q = SQ_Q[k], a = sqA(); let v = t.dataset.v;
    if (q.multi){ const l = a[k] || []; a[k] = l.includes(v) ? l.filter(x => x !== v) : l.length >= 3 ? l : [...l, v]; UI.sq.res = null; renderSq(); return; }
    a[k] = v; UI.sq.res = null; setTimeout(() => sqGo(1), 160); renderSq(); },
  sqnext: () => sqGo(1),
  sqtap: (t, ev) => { if (ev && ev.clientX < window.innerWidth * 0.25) sqGo(-1); else sqGo(1); },
  sqback: () => sqGo(-1),
  sqclose: () => { UI.sq = null; renderSq(); },
  sqother: () => { UI.sq = null; renderSq(); ACT.split(); },
  sqapply: () => {
    const R = UI.sq.res, p = P(), a = sqA();
    Object.assign(p, {exp:R.p.exp, days:R.p.days, minutes:R.p.minutes, goal:R.p.goal, focus:R.p.focus, sleepQ:R.p.sleepQ, maxEx:0, setsMode:'auto', split:R.pick.id,
      history:{type:a.history, now:a.now, usual:a.usual, years:a.years, at:dkey()}, quizDone:dkey()});
    if (comebackNeeded()) p.comebackUntil = dkey(addDays(new Date(), 14)); else delete p.comebackUntil;
    if (p.autoDays) p.weekdays = [...AUTO[p.days]];
    UI.sq = null; renderSq(); buildProgram(); save(); UI.tab = 'plan'; render(); window.scrollTo(0, 0); toast(`${R.pick.n}: your plan is ready`);
  }
});
document.addEventListener('keydown', ev => { if (!UI.sq) return; if (ev.key === 'Escape') ACT.sqclose(); });

/* ---------- comeback weeks and sleep ----------
   Coming back after a break: two weeks at beginner volume, so you're not wrecked and skipping days.
   Poor sleep: Auto sets aim for the bottom of the ideal range instead of the middle. */
{ const base = volScale; volScale = () => { const p = P(), x = base();
    if (p.comebackUntil && dkey() <= p.comebackUntil && p.exp !== 'beginner') Object.assign(x, {min:x.min * .7, lo:x.lo * .7, hi:x.hi * .75, max:x.max * .8});
    return x; }; }
['sleepQ', 'comebackUntil'].forEach(k => { if (!PLAN_KEYS.includes(k)) PLAN_KEYS.push(k); });
// when the two easy weeks are over, the plan goes up to your normal sets by itself
{ const base = vToday; vToday = () => { const p = P();
    if (p.comebackUntil && dkey() > p.comebackUntil && !S.active){ delete p.comebackUntil; buildProgram(); save(); setTimeout(() => toast('Your 2 easy weeks are done. Full sets from now on.'), 300); }
    return base(); }; }

/* ---------- where to start it ---------- */
{ const base = SHEETS.split; SHEETS.split = s => base(s).replace('<button class="navrow sp-row sp-auto"', `<button class="btn primary block sq-start" data-a="splitquiz">Find my best split<small>2 minutes · questions about you and your week</small></button><button class="navrow sp-row sp-auto"`); }
