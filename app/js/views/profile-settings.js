'use strict';
/* ---------- in-depth profile settings ---------- */
// Choose your own split
Object.assign(SPLITS, {
  c_full:{n:'Full body', w:[['FA','Full body A'],['FB','Full body B'],['FC','Full body C']]},
  c_ul:{n:'Upper and lower body split', w:[['UA','Upper A'],['LA','Lower A'],['UB','Upper B'],['LB','Lower B']]},
  c_ppl:{n:'Push, pull, legs', w:[['PA','Push A'],['QA','Pull A'],['LA','Legs A'],['PB','Push B'],['QB','Pull B'],['LB','Legs B']]},
  c_ularms:{n:'Upper and lower split with an arm day', w:[['UA','Upper A'],['LA','Lower A'],['AR','Arms and shoulders'],['UB','Upper B'],['LB','Lower B']]}
});
function splitKey(p){
  if (p.split && p.split !== 'auto' && SPLITS['c_' + p.split]) return 'c_' + p.split;
  return (p.days >= 5 && p.focus.includes('arms')) ? p.days + 'arms' : String(p.days);
}
// Priority muscles can now be muscle parts
Object.assign(FOCUS_PAT, {
  chestU:['ipush'], chestM:['hpush','hpushB','chestiso'], delt_s:['latraise'], delt_r:['reardelt'], traps:['traps'],
  lats:['vpull','vpull2','latiso'], upperback:['hpull','hpull2'], biceps:['bi','bi2','bi3'], triceps:['tri','tri2','tri3'],
  quads:['squat','legpress','quadiso','lunge'], hams:['hinge','hamiso'], calves:['calf'], abs:['core','core2']
});
// Rep ranges and rest times by training style
const STYLE_REPS = {heavy:{main:[4,6], acc:[6,10], iso:[8,12]}, pump:{main:[8,12], acc:[10,15], iso:[12,20]}};
function repsFor(e, role){
  if (e.r) return e.r;
  const st = STYLE_REPS[P().repStyle];
  if (st) return e.k === 'i' ? st.iso : role === 'main' ? st.main : st.acc;
  const g = P().goal, beg = P().exp === 'beginner';
  if (e.k === 'i') return g === 'strength' ? [8,12] : g === 'fatloss' ? [12,15] : [10,15];
  if (role === 'main'){
    if (g === 'strength') return beg ? [6,8] : [4,6];
    if (g === 'muscle') return beg ? [8,12] : [6,10];
    return [8,12];
  }
  return g === 'strength' ? [6,10] : g === 'fatloss' ? [10,15] : [8,12];
}
function restFor(e, role){
  let r = (e.k === 't' || e.m === 'core') ? 60 : e.k === 'i' ? 75 : role === 'main' ? (P().goal === 'strength' ? 180 : 150) : 120;
  // Fat loss: shorter rest on isolation only. Compounds keep 90 s or more, so you keep lifting heavy (that's what keeps your muscle in a diet).
  if (P().goal === 'fatloss') r = Math.max(e.k === 'i' || e.k === 't' || e.m === 'core' ? 45 : 90, Math.round(r * .75 / 15) * 15);
  const m = {short:.75, long:1.3}[P().restStyle];
  if (m) r = Math.max(45, Math.round(r * m / 15) * 15);
  return r;
}
// Picking exercises: favourites first, your free-weight or machine preference, never the ones you hid
const FREE_EQ = ['db','bb','ez','kb','none','pullbar'];
function pick(p, used){
  const prof = P(); let list = [...(PAT[p] || [])];
  prof.issues.forEach(i => { const pref = ISSUE_PREF[i] && ISSUE_PREF[i][p]; if (pref) list = [...pref, ...list]; });
  list = [...new Set(list)];
  const parts = new Set(list.filter(id => EXM[id]).map(MG)), first = EXM[list.find(id => EXM[id])];
  const favs = (prof.fav || []).filter(id => EXM[id] && (list.includes(id) || (parts.has(MG(id)) && first && (EXM[id].k === 'i') === (first.k === 'i'))));
  const eqPref = prof.equipPref || 'mixed';
  const score = id => {
    const e = EXM[id]; let s = list.includes(id) ? list.indexOf(id) : 3;
    if (prof.exp === 'beginner' && (e.eq === 'bb' || id === 'pullup' || id === 'dip')) s += 5;
    if (eqPref === 'free') s += FREE_EQ.includes(e.eq) ? 0 : 3;
    if (eqPref === 'machines') s += FREE_EQ.includes(e.eq) ? 3 : 0;
    s += bwLevelScore(id); // bodyweight: a version that fits your level
    if (favs.includes(id)) s -= 100;
    if ((S.disliked || []).includes(id)) s += 50;
    return s;
  };
  const cands = [...new Set([...list, ...favs])];
  let ok = cands.filter(id => EXM[id] && okEx(EXM[id]) && !used.has(id));
  if (!ok.length) ok = cands.filter(id => EXM[id] && okEx(EXM[id]));
  ok.sort((a, b) => score(a) - score(b));
  return ok[0] || null;
}
const EFFORT = {rir1:'Stop 0–1 reps before failure', rir2:'Stop 1–2 reps before failure', rir3:'Stop 2–3 reps before failure'};
const wantAwake = () => S.settings.awake !== false;

// The settings page
const PLAN_KEYS = ['sex','age','height','weight','exp','goal','days','minutes','maxEx','volume','setsMode','split','repStyle','restStyle','equipPref','focus','issues','avoid','fav','equip','autoWarm'];
let replanT = null;
function replan(){
  clearTimeout(replanT);
  replanT = setTimeout(() => {
    buildProgram();
    if (S.active && !S.active.ex.some(x => x.sets.some(s => s.done))){ const w = S.program.workouts[S.active.wi]; if (w){ S.active.ex = w.slots.map(s => makeEx(s.ex, s)); S.active.name = wTitle(w); S.flow = {mode:'idle'}; } }
    save(); toast('Plan updated');
    if (UI.tab === 'profileedit'){ const y = window.scrollY; render(); window.scrollTo(0, y); }
  }, 350);
}
function psChips(k, opts, cur){ return `<div class="chips">${opts.map(([v, l]) => `<button class="chip" aria-pressed="${String(cur) === String(v)}" data-a="pset" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`; }
function psField(label, k, val, mode, ph){ return `<label class="f"><span>${label}</span><input class="t" ${mode === 'text' ? '' : `inputmode="${mode || 'decimal'}"`} data-in="pf2" data-k="${k}" value="${esc(val == null ? '' : val)}" placeholder="${esc(ph || '')}"></label>`; }
function psSec(id, title, sub, body){ const open = (UI.psOpen || {})[id]; return `<details class="pset" data-sec="${id}" ${open ? 'open' : ''}><summary><span><b>${title}</b><small>${sub}</small></span></summary><div class="pset-body">${body}</div></details>`; }
function psTog(label, sub, on, a, k){ return `<div class="tog"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span>${sw(on, a, `data-k="${k}"`)}</div>`; }
function exListHTML(k){ const ids = (P()[k] || []).filter(id => EXM[id]); return (ids.length ? ids.map(id => `<div class="foodline"><span>${esc(EXM[id].n)}<small class="muted" style="display:block">${GN(MG(id))}</small></span><button class="btn sm ghost" data-a="psexdel" data-k="${k}" data-id="${id}">Remove</button></div>`).join('') : `<p class="note" style="margin:4px 0">None yet.</p>`) + `<button class="link" data-a="psexadd" data-k="${k}">+ Add an exercise</button>`; }
function vProfileEdit(){
  const p = P(), t = foodTarget(), sp = SPLITS[splitKey(p)];
  const focusAll = [...FOCUSES.map(([v, l]) => [v, l]), ...WEEK_GROUPS.map(g => [g, GN(g)])];
  let h = `<h1 class="pagetitle">Profile settings</h1><p class="muted">Changes save right away and update your plan. Your history and weights always stay.</p>`;
  h += `<div class="card"><p style="margin:0"><b>${esc(sp.n)}</b>, ${p.days} days a week, ${p.maxEx ? p.maxEx + ' exercises' : 'up to ' + p.minutes + ' minutes'} per workout.</p><p class="small muted" style="margin:4px 0 0"><span>${GOALS.find(x => x[0] === p.goal)[1]}</span> · <span>${EXPS.find(x => x[0] === p.exp)[1]}</span> · <span>Protein target: ${t.p} g a day.</span></p></div>`;
  h += psSec('you', 'About you', 'Name, body and experience',
    psField('First name', 'name', p.name, 'text') + psChips('sex', [['m','Male'],['f','Female']], p.sex)
    + `<div class="g3 mt">${psField('Age', 'age', p.age, 'numeric')}${psField('Height (cm)', 'height', p.height, 'numeric')}${psField(`Weight (${U()})`, 'weight', wNum(p.weight))}</div>`
    + `<div class="g2">${psField('Body fat % (optional)', 'bodyFat', p.bodyFat, 'decimal', 'For example 15')}${psField('Years of training (optional)', 'years', p.years, 'decimal', 'For example 1.5')}</div>`
    + `<p class="small muted">Experience</p>${psChips('exp', EXPS.map(([v, l]) => [v, l]), p.exp)}`);
  h += psSec('goal', 'Goal and nutrition', 'What you’re training for and how you eat',
    `<p class="small muted">Main goal</p>${psChips('goal', GOALS.map(([v, l]) => [v, l]), p.goal)}`
    + psField(`Goal weight in ${U()} (optional)`, 'goalWeight', p.goalWeight ? wNum(p.goalWeight) : '', 'decimal', `For example ${isLb() ? 175 : 80}`)
    + `<p class="small muted mt">Outside the gym, you’re…</p>${psChips('activity', [['auto','Not sure'],['sit','Mostly sitting'],['mixed','On my feet sometimes'],['active','On my feet a lot'],['very','In a physical job']], p.activity || 'auto')}`
    + `<p class="small muted mt">Protein per kg of body weight</p>${psChips('protein', [[1.6,'1.6 g'],[1.8,'1.8 g'],[2,'2.0 g'],[2.2,'2.2 g']], p.protein || (p.goal === 'fatloss' ? 2 : 1.8))}`
    + `<p class="note">That’s ${t.p} g of protein and about ${t.kcal} kcal a day. Research suggests 1.6–2.2 g per kg works well for building muscle.</p>`);
  h += psSec('sched', 'Schedule and split', 'Days, time and how workouts are split',
    `<p class="small muted">Days per week</p>${psChips('days', [2,3,4,5,6].map(n => [n, n + ' days']), p.days)}`
    + `<p class="small muted mt">Gym days</p><div class="chips">${[1,2,3,4,5,6,0].map(d => `<button class="chip" aria-pressed="${p.weekdays.includes(d)}" data-a="wday" data-d="${d}">${DOW[d]}</button>`).join('')}</div>`
    + `<div class="tog"><span>Let Spotter pick my days</span>${sw(p.autoDays, 'autodays')}</div>`
    + `<p class="small muted mt">Time per workout</p>${psChips('minutes', [45,60,75,90].map(n => [n, n + ' min']), p.minutes)}`
    + `<p class="small muted mt">Exercises per workout</p>${psChips('maxEx', [0,3,4,5,6,7].map(n => [n, n || 'Auto']), p.maxEx || 0)}`
    + `<p class="small muted mt">Sets per exercise</p>${psChips('setsMode', SETS_OPTS, p.setsMode || 'auto')}<p class="note">${SETS_NOTE}</p>`
    + `<p class="small muted mt">Split</p>${splitRow()}`);
  h += psSec('style', 'Training style', 'Reps, effort, rest and progression',
    `<p class="small muted">Rep ranges</p>${psChips('repStyle', [['auto','Based on my goal'],['heavy','Heavier, fewer reps'],['pump','Lighter, more reps']], p.repStyle || 'auto')}`
    + `<p class="small muted mt">How hard to push each set</p>${psChips('effort', [['rir1','Very hard'],['rir2','Hard'],['rir3','Moderate']], p.effort || 'rir2')}<p class="note">${EFFORT[p.effort || 'rir2']}. Spotter shows this during your workouts.</p>`
    + `<p class="small muted">Rest between sets</p>${psChips('restStyle', [['short','Shorter'],['normal','Normal'],['long','Longer']], p.restStyle || 'normal')}`
    + `<p class="small muted mt">Equipment you prefer</p>${psChips('equipPref', [['mixed','A mix'],['free','Free weights'],['machines','Machines and cables']], p.equipPref || 'mixed')}`
    + `<p class="small muted mt">When does a weight go up?</p>${psChips('prog', [['ddp','Each set on its own'],['classic','When all sets hit the top']], p.prog || 'ddp')}<p class="note">${(p.prog || 'ddp') === 'ddp' ? 'Recommended. Every set gets heavier as soon as it reaches the top of its rep range.' : 'Classic double progression: the weight only goes up once every set reaches the top of the range.'}</p>`);
  h += psSec('focus', 'Priority muscles', `${(p.focus || []).length ? (p.focus || []).map(f => (focusAll.find(x => x[0] === f) || [0, f])[1]).join(', ') : 'None'}. Up to 3`,
    `<p class="small muted">Priority muscles go first in your workouts and get an extra set.</p><p class="small muted mt">Whole muscles</p><div class="chips">${FOCUSES.map(([v, l]) => `<button class="chip" aria-pressed="${(p.focus || []).includes(v)}" data-a="psfocus" data-v="${v}">${l}</button>`).join('')}</div><p class="small muted mt">Or a specific part</p><div class="chips">${WEEK_GROUPS.map(g => `<button class="chip" aria-pressed="${(p.focus || []).includes(g)}" data-a="psfocus" data-v="${g}">${GN(g)}</button>`).join('')}</div>`);
  h += psSec('ex', 'Exercises', 'Favourites and exercises to never use',
    `<h3>Favourites</h3><p class="small muted">Spotter picks these first for their muscle.</p>${exListHTML('fav')}<h3 class="mt">Never give me</h3><p class="small muted">Spotter never puts these in your plan.</p>${exListHTML('avoid')}`);
  h += psSec('body', 'Body check', p.issues.length ? p.issues.map(i => ISSUES.find(x => x[0] === i)[1]).join(', ') : 'Nothing flagged',
    ISSUES.map(([v, tl, sub]) => `<button class="opt" aria-pressed="${p.issues.includes(v)}" data-a="psissue" data-v="${v}"><b>${tl}</b><span>${sub}</span></button>`).join('') + `<p class="note">Not medical advice. If something hurts, see a physio.</p>`);
  gymsInit();
  h += psSec('gym', `<span>Your gym:</span> <span translate="no">${esc(curGym().name)}</span>`, 'Equipment and weight jumps',
    `<button class="navrow" data-a="gyms"><span>Switch or add a gym<small translate="no">${esc(S.gyms.map(g => g.name).join(', '))}</small></span></button>`
    + `<p class="small muted">Where you train</p>${placeChips(placeOf(), 'pplace')}`
    + `<div class="card" style="padding:4px 14px">${equipToggles(p.equip, placeOf(), 'pseq')}</div>`
    + `<p class="small muted">Units</p>${unitChips()}<p class="small muted mt">Plates at your gym (${U()})</p><div class="chips">${PLATES_DEF[U()].concat(isLb() ? [] : [0.5]).map(v => `<button class="chip" aria-pressed="${platesHave().includes(v)}" data-a="platetog" data-v="${v}">${v}</button>`).join('')}</div>`
    + `<div class="g2">${psField(`Barbell weight (${U()})`, 'barW', barWeight(), 'decimal')}</div>`
    + `<div class="g2">${psField(`Heaviest dumbbell (${U()})`, 'dbMax', wNum(p.dbMax))}${psField(`Dumbbell jumps (${U()})`, 'dbStep', wNum(p.dbStep))}${psField(`Machine jumps (${U()})`, 'machineStep', wNum(p.machineStep))}${psField(`Cable jumps (${U()})`, 'cableStep', wNum(p.cableStep))}${psField(`Barbell and Smith jumps (${U()})`, 'barStep', wNum(p.barStep))}</div>`);
  h += psSec('work', 'During workouts', 'Warm-up, rest timer and screen',
    psTog('Warm-up drills', 'A short warm-up list at the start of every workout', p.autoWarm !== false, 'pstog', 'autoWarm')
    + psTog('Warm-up sets', 'Lighter sets before your first heavy exercise of the day', p.ramp !== false, 'pstog', 'ramp')
    + psTog('Start the rest timer by itself', 'After you log a set', S.settings.autoRest !== false, 'pstog2', 'autoRest')
    + psTog('Vibrate when rest is over', '', S.settings.vibrate, 'pstog2', 'vibrate')
    + psTog('Keep the screen on', 'While a workout is running', S.settings.awake !== false, 'pstog2', 'awake')
    + `<h3 class="mt">Deload week</h3><p class="small muted">An easy week with lighter weights and half the sets. Spotter suggests one when several lifts stall at once.</p>${isDeload() ? `<p class="small">You’re in a deload week until ${parseKey(S.deload.end).toLocaleDateString(undefined, {weekday:'long', day:'numeric', month:'short'})}.</p><button class="btn block" data-a="dlend">End it early</button>` : `<button class="btn block" data-a="dlstart">Start a deload week now</button>`}`);
  h += `<button class="link" data-a="editprofile">Run the setup again</button>`;
  return h;
}
SHEETS.psex = s => {
  const q = (UI.psq || '').trim().toLowerCase(), cur = new Set(P()[s.k] || []);
  const list = EXL.filter(e => !cur.has(e.id) && (!q || e.n.toLowerCase().includes(q) || GN(MG(e.id)).toLowerCase().includes(q))).slice(0, 40);
  return `<h2>${s.k === 'fav' ? 'Add a favourite' : 'Never give me…'}</h2><input class="t" type="search" placeholder="Search exercises or muscles" data-in="psq" value="${esc(UI.psq || '')}"><div id="psqres" class="mt">${list.map(e => `<button class="libitem" data-a="psexpick" data-id="${e.id}"><span><b>${esc(e.n)}</b><small>${GN(MG(e.id))}, ${EQN[e.eq]}</small></span></button>`).join('')}</div><button class="btn block mt" data-a="sclose">Cancel</button>`;
};
Object.assign(ACT, {
  profileedit: () => { if (UI.tab !== 'profileedit') UI.peFrom = UI.tab; UI.tab = 'profileedit'; render(); window.scrollTo(0, 0); },
  pset: t => {
    const p = P(), k = t.dataset.k; let v = t.dataset.v;
    if (['days','minutes','maxEx','protein'].includes(k)) v = num(v);
    if (k === 'setsMode' && v !== 'auto') v = num(v);
    p[k] = v;
    if (k === 'days' && p.autoDays) p.weekdays = [...AUTO[p.days]];
    if (k === 'protein' || k === 'activity'){ S.food.target = null; save(); render(); return; }
    save(); render();
    if (PLAN_KEYS.includes(k)) replan();
  },
  psfocus: t => {
    const p = P(), v = t.dataset.v; p.focus = p.focus || [];
    if (p.focus.includes(v)) p.focus = p.focus.filter(x => x !== v);
    else { if (p.focus.length >= 3){ toast('Pick up to 3. Untick one first.'); return; } p.focus = [...p.focus, v]; }
    save(); render(); replan();
  },
  psissue: t => { const p = P(), v = t.dataset.v; p.issues = p.issues.includes(v) ? p.issues.filter(x => x !== v) : [...p.issues, v]; save(); render(); replan(); },
  pseq: t => { const p = P(), k = t.dataset.k; p.equip[k] = !p.equip[k]; save(); render(); replan(); },
  pstog: t => { const p = P(), k = t.dataset.k; p[k] = p[k] === false; save(); render(); if (k === 'autoWarm') replan(); },
  pstog2: t => { const k = t.dataset.k; S.settings[k] = k === 'vibrate' ? !S.settings[k] : S.settings[k] === false; save(); render(); },
  psexadd: t => { UI.psq = ''; openSheet({type:'psex', k:t.dataset.k}); },
  psexpick: t => { const p = P(), k = UI.sheet.k, id = t.dataset.id; p[k] = [...new Set([...(p[k] || []), id])]; const other = k === 'fav' ? 'avoid' : 'fav'; p[other] = (p[other] || []).filter(x => x !== id); save(); closeSheet(); render(); replan(); },
  psexdel: t => { const p = P(), k = t.dataset.k; p[k] = (p[k] || []).filter(x => x !== t.dataset.id); save(); render(); replan(); }
});
document.addEventListener('toggle', ev => { const d = ev.target; if (d.classList && d.classList.contains('pset')){ UI.psOpen = UI.psOpen || {}; UI.psOpen[d.dataset.sec] = d.open; } }, true);
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.dataset.in === 'psq'){ UI.psq = t.value; renderSheet(); const i = $('[data-in="psq"]'); if (i){ i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
});
document.addEventListener('change', ev => {
  const t = ev.target; if (t.dataset.in !== 'pf2') return;
  const p = P(), k = t.dataset.k;
  if (k === 'name'){ p.name = t.value.trim(); save(); toast('Saved'); return; }
  const v = ['weight','goalWeight','dbMax','dbStep','machineStep','cableStep','barStep'].includes(k) ? toKg(t.value) : num(t.value), empty = t.value.trim() === '';
  const limits = {age:[13,99], height:[120,230], weight:[30,250], bodyFat:[3,60], years:[0,60], goalWeight:[30,250], dbMax:[1,120], dbStep:[.5,10], machineStep:[.5,20], cableStep:[.5,20], barStep:[.5,10]};
  if (empty && ['bodyFat','years','goalWeight'].includes(k)){ delete p[k]; save(); toast('Saved'); return; }
  const [lo, hi] = limits[k] || [0, 1e9];
  if (!(v >= lo && v <= hi)){ toast(`Enter a number between ${lo} and ${hi}.`); render(); return; }
  if (k === 'barW'){ S.settings.bar = S.settings.bar || {}; S.settings.bar[U()] = num(t.value); save(); toast('Saved'); return; }
  p[k] = v; if (k === 'weight'){ S.food.target = S.food.target; }
  save(); toast('Saved');
  if (PLAN_KEYS.includes(k)) replan();
});
