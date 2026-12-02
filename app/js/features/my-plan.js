'use strict';
/* =====================================================================
   Milestone 2: your own exercises, plan edits that last, multiple plans,
   supersets and drop sets.
   ===================================================================== */

/* ---------- your own exercises ----------
   Saved in S.myEx and added to the same tables as the built-in ones, so they work everywhere:
   the library, adding and swapping, Focus mode, the muscle map and your progress. */
const COARSE_OF = {chestU:'chest', chestM:'chest', delt_f:'shoulders', delt_s:'shoulders', delt_r:'shoulders', lats:'back', upperback:'back',
  traps:'traps', lowback:'back', biceps:'biceps', forearms:'biceps', triceps:'triceps', quads:'quads', hams:'hamstrings', glutes:'glutes',
  adductors:'adductors', calves:'calves', abs:'core', obliques:'core'};
const KINDS = [['c','Compound'],['i','Isolation'],['t','Timed (seconds)']];
function registerMyEx(){
  (S.myEx || []).forEach(x => {
    const e = {id:x.id, n:x.name, m:COARSE_OF[x.main] || 'core', eq:x.equip, k:x.kind, s:num(x.start), c:(x.notes || '').split('\n').map(l => l.trim()).filter(Boolean), a:[], r:[num(x.lo), num(x.hi)], rest:num(x.rest), step:num(x.step) || 0, mine:true, hidden:!!x.deleted};
    if (EXM[x.id]) Object.assign(EXM[x.id], e); else { EXL.push(e); EXM[x.id] = e; }
    TGT[x.id] = {p:x.main, s:x.helpers || {}};
  });
}
registerMyEx();
{ const incBase = inc; inc = e => e && e.step ? e.step : incBase(e); }
{ const restBase = restFor; restFor = (e, role) => e && e.mine && e.rest ? e.rest : restBase(e, role); }
SHEETS.myex = s => {
  const x = UI.myDraft, parts = [...WEEK_GROUPS, ...OPT_GROUPS.filter(g => !WEEK_GROUPS.includes(g))];
  const chip = (a, v, on, l, extra = '') => `<button class="chip" aria-pressed="${on}" data-a="${a}" data-v="${v}" ${extra}>${l}</button>`;
  return `<h2>${x.isNew ? 'Create an exercise' : 'Edit your exercise'}</h2>
  <label class="f"><span>Name</span><input class="t" data-in="mx" data-k="name" value="${esc(x.name)}" placeholder="For example Landmine press"></label>
  <p class="small mt"><b>Main muscle</b> <span class="muted">counts as 1 set</span></p><div class="chips">${parts.map(g => chip('mxmain', g, x.main === g, GN(g))).join('')}</div>
  <p class="small mt"><b>Helper muscles</b> <span class="muted">each counts as half a set</span></p><div class="chips">${parts.filter(g => g !== x.main).map(g => chip('mxhelp', g, !!(x.helpers || {})[g], GN(g))).join('')}</div>
  <p class="small mt"><b>Equipment</b></p><div class="chips">${Object.entries(EQN).map(([k, l]) => chip('mxeq', k, x.equip === k, esc(l))).join('')}</div>
  <p class="small mt"><b>Type</b></p><div class="chips">${KINDS.map(([k, l]) => chip('mxkind', k, x.kind === k, l)).join('')}</div>
  <div class="g2 mt"><label class="f"><span>${x.kind === 't' ? 'Seconds' : 'Reps'} from</span><input class="t" inputmode="numeric" data-in="mx" data-k="lo" value="${esc(x.lo)}"></label><label class="f"><span>to</span><input class="t" inputmode="numeric" data-in="mx" data-k="hi" value="${esc(x.hi)}"></label>
  <label class="f"><span>Start weight (kg)</span><input class="t" inputmode="decimal" data-in="mx" data-k="start" value="${esc(x.start)}"></label><label class="f"><span>Weight jumps (kg)</span><input class="t" inputmode="decimal" data-in="mx" data-k="step" value="${esc(x.step)}" placeholder="Same as the equipment"></label></div>
  <p class="small mt"><b>Rest between sets</b></p><div class="chips">${[60,90,120,150,180].map(r => chip('mxrest', r, num(x.rest) === r, restLabel(r))).join('')}</div>
  <label class="f mt"><span>How to do it (optional, one step per line)</span><textarea class="t" rows="3" data-in="mx" data-k="notes">${esc(x.notes || '')}</textarea></label>
  <button class="btn primary block mt" data-a="mxsave">Save</button>${x.isNew ? '' : `<button class="btn block mt" data-a="mxdel">Delete</button>`}<button class="btn block mt" data-a="sclose">Cancel</button>`;
};
{ const libBase = vLib;
  vLib = () => { const mine = (S.myEx || []).filter(x => !x.deleted);
    return libBase().replace('</h1>', `</h1><button class="btn primary block" data-a="mxnew" style="margin-bottom:12px">+ Create your own exercise</button>${mine.length ? `<h2 style="margin-top:4px">Your exercises</h2><div class="pl3-menu" style="margin:0 0 8px">${mine.map(x => `<button class="navrow" data-a="mxedit" data-id="${x.id}"><span>${esc(x.name)}<small>${GN(x.main)} · ${esc(EQN[x.equip] || x.equip)}</small></span></button>`).join('')}</div>` : ''}`); }; }

/* ---------- plan edits that last ----------
   Every change you make to your plan is remembered as a small instruction ("swap A for B on
   Upper A"). When Spotter rebuilds the plan (new settings, days or goal), it applies them again. */
const planOps = () => (S.planOps = S.planOps || []);
function recordOp(op){
  const ops = planOps();
  if (op.t === 'swap'){ const prev = ops.find(o => o.t === 'swap' && o.wk === op.wk && o.to === op.from); if (prev){ prev.to = op.to; if (prev.from === prev.to) ops.splice(ops.indexOf(prev), 1); save(); return; } }
  if (op.t === 'rm'){ const add = ops.findIndex(o => o.t === 'add' && o.wk === op.wk && o.ex === op.ex); if (add >= 0){ ops.splice(add, 1); save(); return; } }
  if (op.t === 'ss'){ const i = ops.findIndex(o => o.t === 'ss' && o.wk === op.wk && o.ex === op.ex); if (i >= 0) ops.splice(i, 1); }
  ops.push(op); save();
}
function applyPlanOps(ws){
  planOps().forEach(o => {
    const w = ws.find(x => x.key === o.wk); if (!w || (o.ex && !EXM[o.ex]) || (o.to && !EXM[o.to])) return;
    if (o.t === 'swap'){ const sl = w.slots.find(s => s.ex === o.from); if (sl && !w.slots.some(s => s.ex === o.to)){ const e = EXM[o.to]; sl.ex = o.to; sl.rep = repsFor(e, sl.role); sl.rest = restFor(e, sl.role); } }
    if (o.t === 'rm') w.slots = w.slots.filter(s => s.ex !== o.ex);
    if (o.t === 'add' && !w.slots.some(s => s.ex === o.ex)){ const e = EXM[o.ex]; w.slots.push({p:'custom', ex:e.id, pr:2, role:'acc', f:false, sets:setsFor('acc', 2, false), rep:repsFor(e, 'acc'), rest:restFor(e, 'acc')}); }
    if (o.t === 'ss'){ const sl = w.slots.find(s => s.ex === o.ex); if (sl){ if (o.on) sl.ss = true; else delete sl.ss; } }
  });
}
{ const base = makeProgram; makeProgram = function(){ const pg = base(); applyPlanOps(pg.workouts); return pg; }; }
{ const base = applySwap; applySwap = (s, id) => { if (s.ctx === 'plan'){ const w = S.program.workouts[s.wi]; recordOp({t:'swap', wk:w.key, from:s.ex, to:id}); } base(s, id); }; }
Object.assign(ACT, {
  premove: t => {
    const wi = +t.dataset.w, si = +t.dataset.s, w = S.program.workouts[wi], ex = w.slots[si].ex, n = EXM[ex].n;
    confirmSheet(`Remove ${n} from your ${wTitle(w).toLowerCase()} days?`, 'Remove it', () => { w.slots.splice(si, 1); recordOp({t:'rm', wk:w.key, ex}); save(); render(); toast(`${n} removed`); });
  },
  addexdo: t => {
    const e = EXM[t.dataset.id], w = S.program.workouts[+t.dataset.w];
    w.slots.push({p:'custom', ex:e.id, pr:2, role:'acc', f:false, sets:setsFor('acc', 2, false), rep:repsFor(e, 'acc'), rest:restFor(e, 'acc')});
    recordOp({t:'add', wk:w.key, ex:e.id}); save(); closeSheet(); render(); toast(`${e.n} added`);
  },
  rebuild: () => openSheet({type:'rebuild'})
});
SHEETS.rebuild = () => { const n = planOps().length;
  return `<h2>Rebuild your plan?</h2><p class="muted">Spotter builds your plan again from your profile settings. Your history and weights always stay.</p>${n ? `<p class="small">You made ${n} change${n === 1 ? '' : 's'} yourself (swaps, added or removed exercises, supersets).</p><button class="btn primary block mt" data-a="rbkeep">Rebuild and keep my changes</button><button class="btn block mt" data-a="rbfresh">Start fresh without my changes</button>` : `<button class="btn primary block mt" data-a="rbkeep">Rebuild</button>`}<button class="btn block mt" data-a="sclose">Cancel</button>`; };
Object.assign(ACT, {
  rbkeep: () => { closeSheet(); buildProgram(); render(); toast('Plan rebuilt'); },
  rbfresh: () => { S.planOps = []; closeSheet(); buildProgram(); render(); toast('Plan rebuilt from scratch'); }
});

/* ---------- multiple plans ----------
   A plan is its settings (days, split, workout size, goal…) plus your own changes. Switching
   saves the current one and builds the other. */
const PLAN_KEYS2 = ['days','weekdays','autoDays','split','maxEx','setsMode','minutes','focus','goal','repStyle','restStyle'];
function planSnap(){ const p = P(), o = {}; PLAN_KEYS2.forEach(k => o[k] = JSON.parse(JSON.stringify(p[k] === undefined ? null : p[k]))); return {settings:o, ops:JSON.parse(JSON.stringify(planOps())), tweaks:JSON.parse(JSON.stringify(S.tweaks || {}))}; }
function plansInit(){ if (!S.plans || !S.plans.length){ S.plans = [{id:'p1', name:'My plan', ...planSnap()}]; S.planId = 'p1'; } }
SHEETS.plans = () => { plansInit();
  return `<h2>Your plans</h2><p class="small muted" style="margin-top:0">Keep a plan for every goal, like one for cutting and one for bulking. Switching keeps your history and weights.</p>
  ${S.plans.map(pl => `<div class="pln3 ${pl.id === S.planId ? 'on' : ''}"><span class="grow"><b>${esc(pl.name)}</b><small>${pl.settings.days} days · ${GOALS.find(g => g[0] === pl.settings.goal) ? GOALS.find(g => g[0] === pl.settings.goal)[1] : ''}${pl.id === S.planId ? ' · in use' : ''}</small></span>${pl.id === S.planId ? `<span class="pl3-check">${CHECK_I}</span>` : `<button class="btn sm primary" data-a="plnuse" data-id="${pl.id}">Use</button><button class="ic3 sm" data-a="plndel" data-id="${pl.id}" aria-label="Delete ${esc(pl.name)}">✕</button>`}</div>`).join('')}
  <label class="f mt"><span>Save your current plan as a new one</span><input class="t" data-in="plnname" placeholder="For example Summer cut" value="${esc(UI.plnName || '')}"></label><button class="btn block mt" data-a="plnnew">Save as a new plan</button><button class="btn block mt" data-a="sclose">Done</button>`; };
Object.assign(ACT, {
  plans: () => { plansInit(); openSheet({type:'plans'}); },
  plnnew: () => { const name = (UI.plnName || '').trim(); if (!name){ toast('Give your plan a name first.'); return; }
    const cur = S.plans.find(p => p.id === S.planId); if (cur) Object.assign(cur, planSnap());
    const id = 'p' + Date.now(); S.plans.push({id, name, ...planSnap()}); S.planId = id; UI.plnName = ''; save(); renderSheet(); toast(`Saved as ${name}`); },
  plnuse: t => { const cur = S.plans.find(p => p.id === S.planId); if (cur) Object.assign(cur, planSnap());
    const pl = S.plans.find(p => p.id === t.dataset.id); const p = P();
    PLAN_KEYS2.forEach(k => { if (pl.settings[k] !== null && pl.settings[k] !== undefined) p[k] = JSON.parse(JSON.stringify(pl.settings[k])); });
    S.planOps = JSON.parse(JSON.stringify(pl.ops || [])); S.tweaks = JSON.parse(JSON.stringify(pl.tweaks || {})); S.planId = pl.id;
    buildProgram(); S.food.target = null; save(); closeSheet(); render(); toast(`Now using ${pl.name}`); },
  plndel: t => { const pl = S.plans.find(p => p.id === t.dataset.id); confirmSheet(`Delete the plan “${pl.name}”? Your history stays.`, 'Delete plan', () => { S.plans = S.plans.filter(p => p.id !== pl.id); save(); openSheet({type:'plans'}); }); }
});
document.addEventListener('input', ev => { const t = ev.target; if (t.dataset.in === 'plnname') UI.plnName = t.value; if (t.dataset.in === 'mx' && UI.myDraft) UI.myDraft[t.dataset.k] = t.value; });

/* ---------- supersets ----------
   Mark an exercise as a superset with the next one: you do a set of each back to back,
   and only rest after the second. */
function ssPartner(ei){ const a = S.active; if (!a) return null; if (a.ex[ei] && a.ex[ei].ss && a.ex[ei + 1]) return ei + 1; if (ei > 0 && a.ex[ei - 1].ss) return ei - 1; return null; }
function ssChip(ei){ const p = ssPartner(ei); return p == null ? '' : `<span class="ss3">⇄ Superset with ${esc(EXM[S.active.ex[p].ex].n)}</span>`; }
{ const base = makeEx; makeEx = (id, slot) => { const x = base(id, slot); if (slot && slot.ss) x.ss = true; return x; }; }
const hasPending = ei => { const x = S.active && S.active.ex[ei]; return !!x && x.sets.some(s => !s.done); };
['set', 'csave'].forEach(k => { const orig = ACT[k]; ACT[k] = t => {
  const ei = k === 'set' ? +t.dataset.e : (S.flow || {}).ei, si = k === 'set' ? +t.dataset.s : (S.flow || {}).si;
  const wasDone = S.active && S.active.ex[ei] && S.active.ex[ei].sets[si] && S.active.ex[ei].sets[si].done;
  orig(t);
  const a = S.active; if (!a || wasDone || !a.ex[ei] || !a.ex[ei].sets[si] || !a.ex[ei].sets[si].done) return;
  const x = a.ex[ei], nextSet = x.sets[si + 1];
  if (nextSet && !nextSet.done && kindOf(nextSet) === 'drop'){ stopRest(); render(); return; }   // straight into the drop set
  if (x.ss && hasPending(ei + 1)){ stopRest(); UI.wFocus = ei + 1; render(); return; }            // first of a superset: go to the second
  if (ei > 0 && a.ex[ei - 1].ss && hasPending(ei - 1)){ UI.wFocus = ei - 1; render(); }            // second of a superset: rest, then back
}; });

/* ---------- drop sets ----------
   Straight after a set, drop the weight by about 20% and do as many reps as you can.
   Like warm-up and test sets, they don't change your progression. */
{ const base = setTarget; setTarget = (x, si) => {
    if (kindOf(x.sets[si]) !== 'drop') return base(x, si);
    const e = EXM[x.ex], prev = x.sets.slice(0, si).reverse().find(s => s.done && num(s.w) > 0) || x.sets.slice(0, si).reverse()[0], st = inc(e);
    const pw = prev ? (num(prev.w) || (base(x, x.sets.indexOf(prev)).w || 0)) : (target(x.ex, 0, x.rep).w || 0);
    return {w:isBW(e) ? 0 : Math.max(0, roundTo(pw * .78, st)), r:null, st:'drop', msg:'Drop set: about 20% lighter, as many reps as you can'};
  }; }
{ const base = setRest; setRest = (x, si) => kindOf(x.sets[si]) === 'drop' ? x.rest : base(x, si); }
{ const base = setTag; setTag = (ei, si) => kindOf(S.active.ex[ei].sets[si]) === 'drop' ? `${EXM[S.active.ex[ei].ex].n}, drop set` : base(ei, si); }
Object.assign(ACT, {
  adddrop: t => { const x = S.active.ex[+t.dataset.e]; let pos = -1; x.sets.forEach((s, i) => { if (isWorkSet(s)) pos = i; }); x.sets.splice(pos + 1, 0, {w:'', r:'', done:false, kind:'drop'}); save(); render(); toast('Drop set added'); }
});

/* ---------- actions for your own exercises and supersets ---------- */
const blankMyEx = () => ({isNew:true, id:'my_' + Date.now(), name:'', main:'chestM', helpers:{}, equip:Object.keys(EQN)[0], kind:'i', lo:'10', hi:'15', start:'10', step:'', rest:90, notes:''});
Object.assign(ACT, {
  mxnew: () => { UI.myDraft = blankMyEx(); openSheet({type:'myex'}); },
  mxedit: t => { const x = (S.myEx || []).find(y => y.id === t.dataset.id); UI.myDraft = JSON.parse(JSON.stringify(x)); openSheet({type:'myex'}); },
  mxmain: t => { const d = UI.myDraft; d.main = t.dataset.v; delete (d.helpers || {})[d.main]; renderSheet(); },
  mxhelp: t => { const d = UI.myDraft; d.helpers = d.helpers || {}; if (d.helpers[t.dataset.v]) delete d.helpers[t.dataset.v]; else d.helpers[t.dataset.v] = .5; renderSheet(); },
  mxeq: t => { UI.myDraft.equip = t.dataset.v; renderSheet(); },
  mxkind: t => { const d = UI.myDraft; d.kind = t.dataset.v; if (d.kind === 't'){ d.lo = d.lo || '20'; d.hi = d.hi || '45'; } renderSheet(); },
  mxrest: t => { UI.myDraft.rest = +t.dataset.v; renderSheet(); },
  mxsave: () => {
    const d = UI.myDraft, lo = num(d.lo), hi = num(d.hi);
    if (!d.name.trim()){ toast('Give your exercise a name.'); return; }
    if (!(lo > 0 && hi >= lo && hi <= 300)){ toast('Check the rep range: from must be at most to.'); return; }
    const clean = {id:d.id, name:d.name.trim(), main:d.main, helpers:d.helpers || {}, equip:d.equip, kind:d.kind, lo:String(lo), hi:String(hi), start:String(num(d.start) || 0), step:String(num(d.step) || ''), rest:d.rest, notes:d.notes || ''};
    S.myEx = S.myEx || []; const i = S.myEx.findIndex(y => y.id === clean.id); if (i >= 0) S.myEx[i] = clean; else S.myEx.push(clean);
    registerMyEx(); save(); closeSheet(); render(); toast(`${clean.name} saved`);
  },
  mxdel: () => { const d = UI.myDraft; confirmSheet(`Delete ${d.name}? It disappears from your plan, but your history keeps it.`, 'Delete', () => {
    const x = S.myEx.find(y => y.id === d.id); x.deleted = true; registerMyEx();
    S.program.workouts.forEach(w => { if (w.slots.some(s => s.ex === d.id)){ w.slots = w.slots.filter(s => s.ex !== d.id); recordOp({t:'rm', wk:w.key, ex:d.id}); } });
    save(); render(); toast('Exercise deleted'); }); },
  pss: t => { const wi = +t.dataset.w, si = +t.dataset.s, w = S.program.workouts[wi], sl = w.slots[si];
    if (!w.slots[si + 1] && !sl.ss){ toast('Supersets pair an exercise with the next one. Move it up first, or pick an exercise that has one after it.'); return; }
    if (sl.ss) delete sl.ss; else sl.ss = true; recordOp({t:'ss', wk:w.key, ex:sl.ex, on:!!sl.ss}); save(); closeSheet(); render(); toast(sl.ss ? `Superset with ${EXM[w.slots[si + 1].ex].n}` : 'Superset removed'); }
});
