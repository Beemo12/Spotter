'use strict';
/* =====================================================================
   Steps: your daily steps from Samsung Health, Google Fit or a watch, read
   through Health Connect (Android 14 and newer, built into phones like the
   Galaxy A56). An Extra, off until you switch it on. Shows today's steps
   under your week on Today, and the last 7 days when you tap it.
   Goal: 8,000 a day by default. In a big 2022 analysis of 15 studies
   (Paluch et al., Lancet Public Health) the health benefit levelled off
   around 6,000–8,000 steps a day for people over 60 and 8,000–10,000 for younger adults.
   ===================================================================== */
if (NATIVE) EXTRAS.push(['steps', 'Steps', 'Your daily steps from Samsung Health or Google Fit, through Health Connect']);
const stepsOn = () => !!window.Android && extraOn('steps');
const stepGoal = () => num(S.settings.stepGoal) || 8000;
const stepsDay = (k = dkey()) => (S.steps || {})[k];
const fmtSteps = n => Math.round(n || 0).toLocaleString('en-US');
let stepsAsked = 0;
function stepsRefresh(force){
  if (!stepsOn() || (!force && Date.now() - stepsAsked < 60e3)) return;
  stepsAsked = Date.now(); nat('stepsRead', 7);
}
window.onSteps = list => {
  if (!list){ if (nat('stepsStatus') !== 'granted' && S.settings.extras){ S.settings.extras.steps = false; save(); render(); } return; }
  S.steps = S.steps || {}; let changed = false;
  list.forEach(x => { if (S.steps[x.d] !== x.n){ S.steps[x.d] = x.n; changed = true; } });
  const keep = dkey(addDays(new Date(), -60)); Object.keys(S.steps).forEach(k => { if (k < keep) delete S.steps[k]; });
  if (changed){ save(); if (!S.active) render(); if (UI.sheet && UI.sheet.type === 'steps') renderSheet(); }
};
window.onStepsPerm = st => {
  if (st === 'granted'){ S.settings.extras.steps = true; save(); toast('Steps are on. They show under your week on Today.'); stepsRefresh(true); }
  else if (st === 'unsupported') toast('Steps need Android 14 or newer.');
  else toast('Not allowed. You can allow steps in Health Connect.');
  render();
};
{ const base = setExtra; setExtra = (k, on) => {
  if (k !== 'steps') return base(k, on);
  if (!on){ S.settings.extras.steps = false; save(); render(); toast('Off'); return; }
  if (nat('stepsStatus') === 'granted') window.onStepsPerm('granted'); else nat('stepsAsk');
}; }
setTimeout(() => stepsRefresh(true), 900);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') stepsRefresh(); });

/* ---------- on Today, under your week ---------- */
function stepsTile(){
  const n = stepsDay(), g = stepGoal();
  if (n == null) return `<button class="steps3" data-a="steps"><span><small>Steps today</small><b>…</b></span><em>Waiting for Health Connect</em></button>`;
  return `<button class="steps3" data-a="steps" aria-label="${fmtSteps(n)} steps today, goal ${fmtSteps(g)}"><span><small>Steps today</small><b>${fmtSteps(n)}</b></span><span class="steps3-bar"><i style="width:${Math.min(100, n / g * 100)}%"></i></span><em>${n >= g ? 'Goal reached' : `${fmtSteps(g - n)} to go`}</em></button>`;
}
{ const base = weekStrip3; weekStrip3 = () => base() + (stepsOn() ? stepsTile() : ''); }

SHEETS.steps = () => {
  const g = stepGoal(), days = Array.from({length:7}, (_, i) => addDays(new Date(), i - 6)), vals = days.map(d => stepsDay(dkey(d)));
  const known = vals.filter(v => v != null), avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 0, top = Math.max(g, ...known, 1);
  return `<h2>Steps</h2><p class="muted" style="margin-top:0">From Health Connect. 7-day average: <b>${fmtSteps(avg)}</b> a day.</p>
    <div class="stp7" role="img" aria-label="Steps for the last 7 days">${days.map((d, i) => { const v = vals[i] || 0;
      return `<div class="stp7-d"><span class="stp7-v">${v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v}</span><div class="stp7-c"><i style="height:${v / top * 100}%" class="${v >= g ? 'ok' : ''}"></i><s style="bottom:${g / top * 100}%"></s></div><small>${DOW[d.getDay()].slice(0, 2)}</small></div>`; }).join('')}</div>
    <p class="small muted mt">Daily goal</p><div class="chips">${[6000, 8000, 10000, 12000].map(v => `<button class="chip" aria-pressed="${g === v}" data-a="stepgoal" data-v="${v}">${fmtSteps(v)}</button>`).join('')}</div>
    <p class="note">Around 8,000 steps a day is where most of the health benefit is reached. More is fine, but it won’t build muscle: the gym does that.</p>
    <p class="small muted">Steps missing? In Samsung Health, open Settings › Health Connect and allow it to share steps.</p>
    <button class="btn block mt" data-a="hcopen">Open Health Connect permissions</button><button class="btn primary block mt" data-a="sclose">Close</button>`;
};
Object.assign(ACT, {
  steps: () => { stepsRefresh(true); openSheet({type:'steps'}); },
  stepgoal: t => { S.settings.stepGoal = +t.dataset.v; save(); renderSheet(); render(); }
});
