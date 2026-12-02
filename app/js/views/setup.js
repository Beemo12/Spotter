'use strict';
/* ---------- wizard ---------- */
const WSTEPS = ['welcome','you','level','schedule','focus','body','gym','food','done'];
function startWizard(edit){
  UI.wiz = {i: edit ? 1 : 0, d: clone(S.profile), food: S.food.enabled, edit};
  render(); window.scrollTo(0, 0);
}
function wzOpt(k, v, title, sub, multi){
  const d = UI.wiz.d; const on = multi ? d[k].includes(v) : d[k] === v;
  return `<button class="opt" aria-pressed="${on}" data-a="${multi ? 'wzmulti' : 'wzset'}" data-k="${k}" data-v="${v}"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;
}
function wzChip(k, v, label){
  const on = UI.wiz.d[k] == v;
  return `<button class="chip" aria-pressed="${on}" data-a="wzset" data-k="${k}" data-v="${v}" data-n="1">${label}</button>`;
}
function vWizard(){
  const z = UI.wiz, d = z.d, step = WSTEPS[z.i];
  let h = z.i > 0 ? `<div class="wzprog"><i style="width:${(z.i / (WSTEPS.length - 1)) * 100}%"></i></div>` : '';
  let next = 'Continue';
  if (step === 'welcome'){
    h += welcome3();
    next = 'Set up my plan';
  } else if (step === 'you'){
    h += `<h1 class="pagetitle">About you</h1><p class="muted">Used for starting weights and calories.</p>
      <label class="f"><span>First name (optional)</span><input class="t" data-wz="name" value="${esc(d.name)}" autocomplete="given-name"></label>
      <div class="chips">${wzChip('sex','m','Male')}${wzChip('sex','f','Female')}</div>
      <p class="small muted mt">Units</p>${unitChips()}<div class="g3 mt"><label class="f"><span>Age</span><input class="t" inputmode="numeric" data-wz="age" value="${d.age}"></label><label class="f"><span>Height (cm)</span><input class="t" inputmode="numeric" data-wz="height" value="${d.height}"></label><label class="f"><span>Weight (${U()})</span><input class="t" inputmode="decimal" data-wz="weight" value="${wNum(d.weight)}"></label></div>`;
  } else if (step === 'level'){
    h += `<h1 class="pagetitle">Experience</h1>${EXPS.map(([v, t, s]) => wzOpt('exp', v, t, s)).join('')}<h2>Main goal</h2>${GOALS.map(([v, t, s]) => wzOpt('goal', v, t, s)).join('')}`;
  } else if (step === 'schedule'){
    h += `<h1 class="pagetitle">Schedule</h1><h2>Days per week</h2><div class="chips">${[2,3,4,5,6].map(n => wzChip('days', n, n + ' days')).join('')}</div>
      <h2>Time per session</h2><div class="chips">${[45,60,75,90].map(n => wzChip('minutes', n, n + ' min')).join('')}</div>
      <h2>Which days?</h2><div class="tog"><span>Let Spotter pick<small>${d.autoDays ? AUTO[d.days].map(x => DOWL[x]).join(', ') : 'You choose below.'}</small></span>${sw(d.autoDays, 'wzauto')}</div>`;
    if (!d.autoDays) h += `<div class="chips mt">${[1,2,3,4,5,6,0].map(x => `<button class="chip" aria-pressed="${d.weekdays.includes(x)}" data-a="wzday" data-d="${x}">${DOW[x]}</button>`).join('')}</div><p class="note">Pick ${d.days}. Spread them out when you can.</p>`;
  } else if (step === 'focus'){
    h += `<h1 class="pagetitle">Priority muscles</h1><p class="muted">Pick up to two. They go first in your workouts, while you’re fresh, and get an extra set. Choosing arms with 5 or 6 days adds a dedicated arm day.</p><div class="chips mt">${FOCUSES.map(([v, l]) => `<button class="chip" aria-pressed="${d.focus.includes(v)}" data-a="wzmulti" data-k="focus" data-v="${v}">${l}</button>`).join('')}</div>`;
  } else if (step === 'body'){
    h += `<h1 class="pagetitle">Body check</h1><p class="muted">Tick anything that applies. Spotter adds fitting warm-up drills and swaps out exercises that tend to aggravate it. Skip this if nothing fits.</p>${ISSUES.map(([v, t, s]) => wzOpt('issues', v, t, s, true)).join('')}<p class="note">Not sure which pelvic tilt you have? Stand side-on to a mirror. A big arch in your lower back is usually anterior; a flat, tucked lower back is usually posterior. This isn’t a diagnosis. If anything hurts, see a physio.</p>`;
  } else if (step === 'gym'){
    h += `<h1 class="pagetitle">Your gym</h1><p class="muted">Defaults match a typical Basic-Fit club. Switch off anything yours doesn’t have.</p><div class="card">${EQL.map(([k, l]) => `<div class="tog"><span>${l}</span>${sw(d.equip[k], 'wzeq', `data-k="${k}"`)}</div>`).join('')}</div>
      <div class="g2"><label class="f"><span>Heaviest dumbbell (${U()})</span><input class="t" inputmode="decimal" data-wz="dbMax" value="${wNum(d.dbMax)}"></label><label class="f"><span>Dumbbell jumps (${U()})</span><input class="t" inputmode="decimal" data-wz="dbStep" value="${wNum(d.dbStep)}"></label></div>`;
  } else if (step === 'food'){
    h += `<h1 class="pagetitle">Calorie tracker</h1><p class="muted">Optional. Log what you eat and see calories and protein against a target worked out from your profile. You can turn it on or off later in Settings.</p>
      <button class="opt" aria-pressed="${z.food}" data-a="wzfood" data-v="1"><b>Yes, track my food</b><span>Calories, macros, meals and water.</span></button><button class="opt" aria-pressed="${!z.food}" data-a="wzfood" data-v="0"><b>No thanks</b><span>Just the training.</span></button>`;
  } else if (step === 'done'){
    const saved = S.profile; S.profile = d; const pg = makeProgram(); const days = [...(d.autoDays ? AUTO[d.days] : d.weekdays)].sort((a, b) => (a + 6) % 7 - (b + 6) % 7); S.profile = saved;
    h += `<h1 class="pagetitle">Your plan</h1><p class="muted">${esc(pg.name)}. Gym days: ${days.map(x => DOWL[x]).join(', ') || 'whenever you go'}.</p>`;
    pg.workouts.forEach((w, i) => { h += `<div class="card"><p class="pd-name">${days[i] != null ? DOWL[days[i]] : ''}</p><h3 class="wname">${esc(wTitle(w))}</h3><p class="meta">About ${estMin(w)} min</p>${previewList(w)}</div>`; });
    next = z.edit ? 'Save plan' : 'Start training';
  }
  h += `<div class="wzfoot"><div class="row">${z.i > (z.edit ? 1 : 0) ? '<button class="btn ghost" data-a="wzback">Back</button>' : (z.edit ? '<button class="btn ghost" data-a="wzcancel">Cancel</button>' : '')}<button class="btn primary" data-a="wznext">${next}</button></div></div>`;
  return h;
}
function wzValidate(){
  const z = UI.wiz, d = z.d, step = WSTEPS[z.i];
  if (step === 'you'){
    if (!(d.age >= 13 && d.age <= 99)) return 'Enter an age between 13 and 99.';
    if (!(d.height >= 120 && d.height <= 230)) return 'Enter your height in centimetres, between 120 and 230.';
    if (!(d.weight >= 30 && d.weight <= 250)) return 'Enter your weight in kilograms, between 30 and 250.';
  }
  if (step === 'schedule' && !d.autoDays && !d.weekdays.length) return 'Pick at least one gym day, or let Spotter pick.';
  if (step === 'gym' && !(d.dbMax > 0 && d.dbStep > 0)) return 'Enter your heaviest dumbbell and the jump between dumbbells.';
  return null;
}
function wzFinish(){
  const z = UI.wiz;
  S.profile = clone(z.d);
  S.profile.weekdays.sort();
  S.food.enabled = z.food;
  buildProgram();
  if (!S.bw.length) S.bw.push({d:dkey(), kg:S.profile.weight});
  S.onboarded = true; UI.wiz = null; UI.tab = 'today';
  save(); render(); window.scrollTo(0, 0);
  toast(z.edit ? 'Plan saved' : 'Plan ready. Let’s go.');
}
