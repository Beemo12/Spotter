'use strict';
/* =====================================================================
   Splits: pick a known split, build your own, or let Spotter choose.
   Every split runs through the same volume rules (muscle-parts.js), so a
   bro split still gets the right sets per muscle, per workout and per week.
   ===================================================================== */

/* ---------- day templates for the new day types ---------- */
Object.assign(TPL, {
  CH:{k:'chest',s:[['ipush',1,'main'],['hpush',1,'main'],['chestiso',2,'acc'],['chestiso',3,'acc']]},
  BK:{k:'back',s:[['vpull',1,'main'],['hpull',1,'main'],['vpull2',2,'acc'],['hpull2',2,'acc'],['latiso',3,'acc'],['traps',3,'acc']]},
  SH:{k:'shoulders',s:[['vpush',1,'main'],['latraise',1,'acc'],['reardelt',2,'acc'],['latraise',2,'acc'],['traps',3,'acc']]},
  AO:{k:'armsonly',s:[['bi',1,'main'],['tri',1,'main'],['bi2',2,'acc'],['tri2',2,'acc'],['bi3',3,'acc'],['tri3',3,'acc']]},
  LG:{k:'lower',s:[['squat',1,'main'],['hinge',1,'main'],['legpress',2,'acc'],['quadiso',2,'acc'],['hamiso',2,'acc'],['calf',2,'acc'],['glute',3,'acc']]},
  CB:{k:'chestback',s:[['hpush',1,'main'],['vpull',1,'main'],['ipush',1,'main'],['hpull',1,'main'],['chestiso',2,'acc'],['latiso',2,'acc']]},
  CB2:{k:'chestback',s:[['ipush',1,'main'],['hpull2',1,'main'],['hpushB',2,'main'],['vpull2',1,'main'],['chestiso',2,'acc'],['traps',3,'acc']]},
  SA:{k:'shoarms',s:[['vpush',1,'main'],['latraise',1,'acc'],['bi',2,'acc'],['tri',2,'acc'],['reardelt',2,'acc'],['bi2',3,'acc'],['tri2',3,'acc']]},
  SA2:{k:'shoarms',s:[['latraise',1,'acc'],['vpush',1,'main'],['bi3',2,'acc'],['tri3',2,'acc'],['reardelt',2,'acc'],['bi2',3,'acc'],['tri',3,'acc']]},
  CT:{k:'chesttri',s:[['hpush',1,'main'],['ipush',1,'main'],['chestiso',2,'acc'],['tri',2,'acc'],['tri2',2,'acc']]},
  BB:{k:'backbi',s:[['vpull',1,'main'],['hpull',1,'main'],['latiso',2,'acc'],['bi',2,'acc'],['bi2',2,'acc'],['reardelt',3,'acc']]},
  LS:{k:'legsho',s:[['squat',1,'main'],['hinge',1,'main'],['vpush',1,'main'],['latraise',2,'acc'],['hamiso',2,'acc'],['calf',2,'acc'],['reardelt',3,'acc']]},
  CS:{k:'chestside',s:[['ipush',1,'main'],['hpush',1,'main'],['chestiso',2,'acc'],['latraise',2,'acc'],['latraise',2,'acc'],['chestiso',3,'acc']]},
  BR:{k:'backrear',s:[['vpull',1,'main'],['hpull',1,'main'],['hpull2',2,'acc'],['latiso',2,'acc'],['reardelt',2,'acc'],['reardelt',3,'acc'],['traps',3,'acc']]}
});
Object.assign(KIND_T, {chest:'Chest', back:'Back', shoulders:'Shoulders', armsonly:'Arms', chestback:'Chest and back', shoarms:'Shoulders and arms',
  chesttri:'Chest and triceps', backbi:'Back and biceps', legsho:'Legs and shoulders', chestside:'Chest and side delts', backrear:'Back and rear delts'});
Object.assign(WU_BASE, {chest:WU_BASE.push, back:WU_BASE.pull, shoulders:WU_BASE.push, armsonly:WU_BASE.arms, chestback:WU_BASE.upper,
  shoarms:WU_BASE.arms, chesttri:WU_BASE.push, backbi:WU_BASE.pull, chestside:WU_BASE.push, backrear:WU_BASE.pull, legsho:WU_BASE.full});

/* ---------- the day types you can build a split from ---------- */
// t = templates used in turn when the same day comes back in a week
const DAYS = {
  full:{n:'Full body', t:['FA','FB','FC']}, upper:{n:'Upper body', t:['UA','UB']}, lower:{n:'Lower body', t:['LA','LB']},
  push:{n:'Push', t:['PA','PB']}, pull:{n:'Pull', t:['QA','QB']}, legs:{n:'Legs', t:['LG','LA','LB']},
  chest:{n:'Chest', t:['CH']}, back:{n:'Back', t:['BK']}, shoulders:{n:'Shoulders', t:['SH']}, arms:{n:'Arms', t:['AO']},
  armsdelts:{n:'Arms and shoulders', t:['AR']}, chestback:{n:'Chest and back', t:['CB','CB2']}, shoarms:{n:'Shoulders and arms', t:['SA','SA2']},
  chesttri:{n:'Chest and triceps', t:['CT']}, backbi:{n:'Back and biceps', t:['BB']}, legsho:{n:'Legs and shoulders', t:['LS']},
  chestside:{n:'Chest and side delts', t:['CS']}, backrear:{n:'Back and rear delts', t:['BR']}
};
const DAY_ORDER = ['full','upper','lower','push','pull','legs','chest','back','shoulders','arms','armsdelts','chestback','shoarms','chesttri','backbi','legsho','chestside','backrear'];

/* ---------- known splits ---------- */
const SPLIT_PRESETS = [
  {id:'full2', n:'Full body', d:['full','full'], about:'Everything, twice a week. Short on time? This is it.'},
  {id:'full3', n:'Full body', d:['full','full','full'], about:'The whole body every workout. Great for beginners.'},
  {id:'ppl3', n:'Push, pull, legs', d:['push','pull','legs'], about:'Classic, but each muscle only once a week on 3 days.'},
  {id:'bro3', n:'Bro split, 3 days', d:['chesttri','backbi','legsho'], about:'Chest and triceps, back and biceps, legs and shoulders.'},
  {id:'arnold3', n:'Arnold split, 3 days', d:['chestback','shoarms','legs'], about:'Chest with back, shoulders with arms, then legs.'},
  {id:'ul4', n:'Upper and lower', d:['upper','lower','upper','lower'], about:'Every muscle twice a week. The go-to for 4 days.'},
  {id:'sulek4', n:'Sam Sulek style', d:['chestside','backrear','arms','legs'], about:'Chest and side delts, back and rear delts, arms, legs. Each muscle once a week.'},
  {id:'pplul5', n:'Push, pull, legs + upper, lower', d:['push','pull','legs','upper','lower'], about:'Most muscles twice a week in 5 days.'},
  {id:'ularms5', n:'Upper, lower + arm day', d:['upper','lower','armsdelts','upper','lower'], about:'Upper and lower, plus a day for arms and shoulders.'},
  {id:'ullegs5', n:'Upper, lower + leg day', d:['lower','upper','lower','upper','legs'], about:'Extra leg and glute work for a lower body priority.'},
  {id:'bro5', n:'Bro split', d:['chest','back','shoulders','arms','legs'], about:'One muscle a day. Fun, but each muscle gets only one session a week.'},
  {id:'ppl6', n:'Push, pull, legs × 2', d:['push','pull','legs','push','pull','legs'], about:'Every muscle twice a week. Lots of volume.'},
  {id:'arnold6', n:'Arnold split', d:['chestback','shoarms','legs','chestback','shoarms','legs'], about:'Arnold’s classic: chest with back, shoulders with arms, legs. Twice a week.'}
];
const OLD_SPLIT = {full:'full3', ul:'ul4', ppl:'ppl6', ularms:'ularms5'};
const presetById = id => SPLIT_PRESETS.find(x => x.id === (OLD_SPLIT[id] || id));
// Day list → workouts. A day that comes back uses its next template, and gets A, B, C.
function splitWorkouts(days){
  const seen = {}, cnt = {}; days.forEach(d => cnt[d] = (cnt[d] || 0) + 1);
  return days.filter(d => DAYS[d]).map(d => { const i = seen[d] = (seen[d] ?? -1) + 1, D = DAYS[d];
    return [D.t[i % D.t.length], D.n + (cnt[d] > 1 ? ' ' + 'ABC'[i % 3] : '')]; });
}

/* ---------- Spotter's pick ----------
   Every split that fits your days is built for you and scored with the same rules as your plan:
   muscle parts in their ideal weekly range, each muscle trained twice a week (research: 2× beats 1×
   at the same weekly sets), your priority muscles counting double, nothing above its maximum. */
function scoreDays(days){
  const ws = splitWorkouts(days).map(([k, n], i) => buildWorkout(k, n, i)); balanceWeek(ws);
  const f = planFrac(ws), foc = new Set(focusParts()), p = P();
  let score = 0, ideal = 0, twice = 0, low = 0, high = 0;
  WEEK_GROUPS.forEach(g => {
    const fr = ws.filter(w => planFrac([w])[g] >= 1.5).length; // a day counts when the muscle gets at least 1.5 sets' worth, helpers included
    const wt = foc.has(g) ? 2 : 1;
    let s = f[g] >= partIdeal(g) - 0.01 ? 1 : f[g] >= partMin(g) - 0.01 ? 0.6 : 0;
    if (f[g] >= partIdeal(g) - 0.01) ideal++; if (f[g] < partMin(g) - 0.01) low++; if (f[g] > partMax(g) + 0.01) { high++; s -= 1; }
    if (fr >= 2){ twice++; s += 0.5; }
    if (foc.has(g)) s += Math.max(0, Math.min(1, (f[g] - partIdeal(g)) / Math.max(1, partIdealHi(g) - partIdeal(g)))) + (fr >= 2 ? 0.5 : 0) + (fr >= 3 ? 0.5 : 0); // priority muscles: more sets and more often is better
    score += s * wt;
  });
  const kinds = new Set(ws.map(w => w.k));
  if (p.exp === 'beginner' && [...kinds].every(k => ['full','upper','lower'].includes(k))) score += 2; // simple splits are easier to learn and recover from
  if (p.goal === 'strength' && twice >= WEEK_GROUPS.length - 2) score += 1;                         // practise the big lifts more often
  return {score, ideal, twice, low, high, ws};
}
function focusParts(){ const p = P(); return [...new Set((p.focus || []).flatMap(f => FOCUS_PARTS[f] || [f]))].filter(g => WEEK_GROUPS.includes(g)); }
const FOCUS_PARTS = {arms:['biceps','triceps'], chest:['chestU','chestM'], back:['lats','upperback'], shoulders:['delt_s','delt_r'], legs:['quads','hams','calves'], glutes:['glutes']};
let splitMemo = {sig:'', all:null};
function splitScores(){
  const p = P(), sig = JSON.stringify(PLAN_KEYS.map(k => p[k])) + JSON.stringify(p.weekdays) + JSON.stringify(S.myEx || []) + JSON.stringify(S.disliked || []);
  if (splitMemo.sig === sig) return splitMemo.all;
  const all = {}; SPLIT_PRESETS.forEach(x => { const r = scoreDays(x.d); all[x.id] = {score:r.score, ideal:r.ideal, twice:r.twice, low:r.low, high:r.high}; });
  splitMemo = {sig, all}; return all;
}
function bestSplit(days){
  const sc = splitScores(), list = SPLIT_PRESETS.filter(x => x.d.length === days && !x.strength && !x.fit);
  return list.slice().sort((a, b) => sc[b.id].score - sc[a.id].score)[0] || SPLIT_PRESETS[1];
}
function whyBest(x){
  const r = splitScores()[x.id], p = P(), n = WEEK_GROUPS.length, bits = [];
  bits.push(r.twice >= n - 1 ? 'every muscle twice a week' : `${r.twice} of ${n} muscles twice a week`);
  bits.push(`${r.ideal} of ${n} in their ideal range`);
  const foc = focusParts(); if (foc.length) bits.push(`extra care for ${[...new Set((p.focus || []).map(f => (FOCUS_N[f] || GN(f)).toLowerCase()))].join(' and ')}`);
  return `Best of the ${SPLIT_PRESETS.filter(y => y.d.length === x.d.length).length} splits for ${x.d.length} days: ${bits.join(', ')}.`;
}
const FOCUS_N = {arms:'Arms', chest:'Chest', back:'Back', shoulders:'Shoulders', legs:'Legs', glutes:'Glutes'};

/* ---------- which split you're on ---------- */
function currentSplit(p){
  p = p || P();
  if (p.split === 'custom' && (p.splitDays || []).filter(d => DAYS[d]).length) return {id:'custom', n:p.splitName || 'My split', d:p.splitDays.filter(d => DAYS[d])};
  const x = presetById(p.split); if (x) return x;
  return {...bestSplit(Math.max(2, Math.min(6, num(p.days) || 3))), auto:true};
}
function splitKey(p){
  const x = currentSplit(p), key = 'x_' + (x.auto ? 'auto' : x.id);
  SPLITS[key] = {n:x.n, w:splitWorkouts(x.d)};
  return key;
}
const freqLine = r => r.twice >= WEEK_GROUPS.length - 1 ? 'Every muscle 2× a week' : r.twice >= WEEK_GROUPS.length / 2 ? 'Most muscles 2× a week' : 'Most muscles 1× a week';

/* ---------- picking a split ---------- */
function setDays(n){
  const p = P(); if (p.days === n) return '';
  p.days = n; if (p.autoDays) p.weekdays = [...AUTO[n]];
  return p.autoDays ? ` Your gym days are now ${n} a week.` : ` Your split has ${n} days: check your gym days in Plan.`;
}
SHEETS.split = () => {
  const p = P(), cur = currentSplit(), sc = splitScores(), best = bestSplit(Math.max(2, Math.min(6, num(p.days) || 3)));
  const isAuto = !p.split || p.split === 'auto';
  const row = x => { const r = sc[x.id], on = !isAuto && cur.id === x.id;
    return `<button class="navrow sp-row" data-a="splitpick" data-v="${x.id}" aria-pressed="${on}"><span>${esc(x.n)}${x.id === best.id ? ' <em class="sp-tag">Spotter’s pick</em>' : ''}<small>${esc(x.about)}</small><small class="sp-meta">${x.d.length} days · ${freqLine(r)}${r.low ? ` · ${r.low} below minimum` : ''}</small></span>${on ? CHECK_I : ''}</button>`; };
  const groups = [2,3,4,5,6].map(n => { const l = SPLIT_PRESETS.filter(x => x.d.length === n); return l.length ? `<h3 class="sp-h">${n} days${n === p.days ? ' (your days)' : ''}</h3>${l.map(row).join('')}` : ''; }).join('');
  return `<h2>Your split</h2><p class="muted" style="margin-top:0">How your week is divided. Every split gets the same sets per muscle rules, so nothing is overworked or left out.</p>
    <button class="btn primary block sq-start" data-a="splitquiz">Find my best split<small>2 minutes · questions about you and your week</small></button>
    <h3 class="sp-h">Days and time</h3><button class="navrow" data-a="plandays"><span>Gym days<small>${p.weekdays.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DOW[d]).join(', ')}</small></span></button><button class="navrow" data-a="plansize"><span>Workout size<small>${p.maxEx ? p.maxEx + ' exercises' : 'Auto exercises'}, ${p.setsMode === 'auto' || !p.setsMode ? 'auto sets' : p.setsMode + ' sets each'}, up to ${p.minutes} min</small></span></button>
    <h3 class="sp-h">Pick a split</h3>
    <button class="navrow sp-row sp-auto" data-a="splitpick" data-v="auto" aria-pressed="${isAuto}"><span>Let Spotter choose<small>${esc(best.n)}. ${esc(whyBest(best))}</small></span>${isAuto ? CHECK_I : ''}</button>
    ${groups}
    ${slot('split.sections')}
    <h3 class="sp-h">Your own</h3>
    <button class="navrow sp-row" data-a="splitown" aria-pressed="${p.split === 'custom'}"><span>${p.split === 'custom' ? esc(cur.n) : 'Build your own split'}<small>${p.split === 'custom' ? cur.d.map(d => DAYS[d].n).join(', ') : 'Pick what you train on each day'}</small></span>${p.split === 'custom' ? CHECK_I : ''}</button>
    <button class="btn block mt" data-a="sclose">Close</button>`;
};
SHEETS.splitown = () => {
  const d = UI.spDays || [];
  return `<h2>Build your own split</h2><p class="muted" style="margin-top:0">Add your days in order. Spotter fills each day with exercises and keeps your sets per muscle in range.</p>
    <label class="f"><span>Name</span><input class="t" id="spname" value="${esc(UI.spName || '')}" placeholder="My split" maxlength="30"></label>
    <div class="sp-days">${d.length ? d.map((x, i) => `<div class="sp-day"><span><small>Day ${i + 1}</small>${esc(DAYS[x].n)}</span><button class="ic3" data-a="spdel" data-i="${i}" aria-label="Remove day ${i + 1}">✕</button></div>`).join('') : '<p class="small muted">No days yet. Add your first day below.</p>'}</div>
    ${d.length < 6 ? `<p class="small muted mt">Add a day</p><div class="chips">${DAY_ORDER.map(k => `<button class="chip" data-a="spadd" data-v="${k}">${esc(DAYS[k].n)}</button>`).join('')}</div>` : '<p class="small muted mt">6 days is the most.</p>'}
    ${d.length >= 2 ? `<p class="note">${esc(customNote(d))}</p>` : ''}
    <button class="btn primary block mt" data-a="spsave" ${d.length < 2 ? 'disabled' : ''}>Use this split</button><button class="btn block mt" data-a="split">Back</button>`;
};
function customNote(d){
  const r = scoreDays(d), n = WEEK_GROUPS.length;
  return `${freqLine(r)}. ${r.ideal} of ${n} muscle parts in their ideal range${r.low ? `, ${r.low} below minimum: add a day that trains them` : ''}.`;
}
Object.assign(ACT, {
  split: () => openSheet({type:'split'}),
  splitpick: t => {
    const p = P(), v = t.dataset.v; let msg = '';
    if (v === 'auto'){ p.split = 'auto'; }
    else { const x = presetById(v); p.split = x.id; msg = setDays(x.d.length); }
    save(); closeSheet(); replan(); render();
    toast((v === 'auto' ? 'Spotter picks your split.' : 'Split changed.') + msg);
  },
  splitown: () => { const p = P(); UI.spDays = (p.splitDays || []).filter(d => DAYS[d]); UI.spName = p.splitName || ''; openSheet({type:'splitown'}); },
  spadd: t => { UI.spName = ($('#spname') || {}).value ?? UI.spName; UI.spDays = [...(UI.spDays || []), t.dataset.v].slice(0, 6); renderSheet(); },
  spdel: t => { UI.spName = ($('#spname') || {}).value ?? UI.spName; UI.spDays.splice(+t.dataset.i, 1); renderSheet(); },
  spsave: () => {
    const p = P(), d = (UI.spDays || []).filter(x => DAYS[x]); if (d.length < 2){ toast('Add at least 2 days.'); return; }
    p.split = 'custom'; p.splitDays = d; p.splitName = (($('#spname') || {}).value || '').trim().slice(0, 30);
    const msg = setDays(d.length); save(); closeSheet(); replan(); render(); toast('Your split is ready.' + msg);
  }
});
['splitDays', 'splitName'].forEach(k => { if (!PLAN_KEYS.includes(k)) PLAN_KEYS.push(k); if (!PLAN_KEYS2.includes(k)) PLAN_KEYS2.push(k); });

/* ---------- where you change it ---------- */
const splitRow = () => { const x = currentSplit();
  return `<button class="navrow ic" data-a="split">${CAL_I}<span>Your split<small>${esc(T(x.n))}${x.auto ? ' ' + T('(Spotter’s pick)') : ''} · ${T(`${x.d.length} days`)}</small></span></button>`; };

/* ---------- "Too easy" / "Too hard" after a workout ----------
   More sets only where they help and are safe: never past a muscle's weekly maximum, the per-muscle
   limit for one workout, or the workout total. Fewer sets come off muscles with the most to spare. */
function applyTweakOnce(w, sign, ws){
  ws = ws || (S.program && S.program.workouts.includes(w) ? S.program.workouts : [w]);
  const f = planFrac(ws), acc = w.slots.filter(sl => sl.role !== 'main');
  if (sign < 0){
    acc.filter(sl => sl.sets > 2).sort((a, b) => (f[MG(b.ex)] - partMin(MG(b.ex))) - (f[MG(a.ex)] - partMin(MG(a.ex))) || b.sets - a.sets).slice(0, 2).forEach(sl => { sl.sets--; });
    return;
  }
  let n = 0;
  acc.filter(sl => sl.sets < 4).sort((a, b) => (f[MG(a.ex)] - partIdealHi(MG(a.ex))) - (f[MG(b.ex)] - partIdealHi(MG(b.ex)))).forEach(sl => {
    const g = MG(sl.ex), sg = SESS_G(g);
    if (n >= 2 || wTotal(w) + 1 > sessMax(w) || sgSets(w, sg) + 1 > sessCap(ws, sg) || (WEEK_GROUPS.includes(g) && f[g] + 1 > partMax(g))) return;
    sl.sets++; setW(sl.ex).forEach(([gg, x]) => { f[gg] = (f[gg] || 0) + x; }); n++;
  });
}
function applyTweaks(ws){ ws.forEach(w => { const n = (S.tweaks || {})[w.key] || 0; for (let i = 0; i < Math.abs(n); i++) applyTweakOnce(w, Math.sign(n), ws); }); }

/* ---------- What would fix a muscle that's short on sets? ----------
   Spotter tries each change for real (builds the plan with it) and only suggests the ones that work. */
function lowWith(changes){
  const real = S.profile; S.profile = {...clone(real), ...changes};
  try {
    const sp = currentSplit(S.profile), ws = splitWorkouts(sp.d).map(([k, n], i) => buildWorkout(k, n, i)); balanceWeek(ws);
    const f = planFrac(ws); return WEEK_GROUPS.filter(g => f[g] < partMin(g) - 0.01).length;
  } finally { S.profile = real; }
}
function volumeAdvice(){
  const p = P(), now = lowWith({}), opts = [];
  if (num(p.setsMode) >= 2) opts.push([{setsMode:'auto'}, 'Auto sets per exercise']);
  if (p.maxEx) opts.push([{maxEx:0}, 'Auto exercises per workout']);
  [60, 75, 90].filter(m => m > p.minutes).slice(0, 2).forEach(m => opts.push([{minutes:m}, `${m} minutes per workout`]));
  if (p.split && p.split !== 'auto') opts.push([{split:'auto'}, 'the split Spotter picks for your days']);
  if (num(p.days) < 6) opts.push([{days:num(p.days) + 1, split:p.split === 'custom' ? 'auto' : p.split, ...(presetById(p.split) ? {split:'auto'} : {})}, `${num(p.days) + 1} gym days`]);
  const tried = opts.map(([c, l]) => [l, lowWith(c)]).filter(([, n]) => n < now).sort((a, b) => a[1] - b[1]);
  if (!tried.length) return 'This is the most your time and days allow. It’s still a good plan: every muscle gets trained, a few just a bit less than ideal.';
  let seenMin = false; const fix = tried.filter(([, n]) => n === 0).map(([l]) => l).filter(l => !/minutes/.test(l) || (!seenMin && (seenMin = true)));
  return fix.length ? `Fix it with ${andList(fix.slice(0, 3)).replace(/ and ([^,]*)$/, ' or $1')}.` : `It gets better with ${tried[0][0]}.`;
}
