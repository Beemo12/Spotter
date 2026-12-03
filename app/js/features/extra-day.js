'use strict';
/* =====================================================================
   Extra day: on a rest day (or any day) put together a quick workout for
   the muscles you want to hit, or with your own exercises. Save it to do
   again with one tap. It counts toward your week like any other workout,
   but doesn't move your plan along.
   ===================================================================== */
const XD_G = [
  ['chest', ['chestU', 'chestM'], 'Chest'], ['back', ['lats', 'upperback'], 'Back'], ['shoulders', ['delt_s', 'delt_r'], 'Shoulders'],
  ['biceps', ['biceps'], 'Biceps'], ['triceps', ['triceps'], 'Triceps'], ['forearms', ['forearms'], 'Forearms'], ['traps', ['traps'], 'Traps'],
  ['abs', ['abs'], 'Abs'], ['quads', ['quads'], 'Quads'], ['hams', ['hams'], 'Hamstrings'], ['glutes', ['glutes'], 'Glutes'], ['calves', ['calves'], 'Calves']
];
const XD_LEGS = ['quads', 'hams', 'glutes', 'calves'];
const xdState = () => (UI.xd = UI.xd || {mus:[], ex:[], name:'', save:false});

// Exercises for the picked muscles: 2 per muscle when you pick 1 or 2, otherwise 1. At most 6.
function xdSuggest(mus){
  const per = mus.length <= 2 ? 2 : 1, out = [], liked = P().fav || [], bad = S.disliked || [];
  mus.forEach(m => {
    const parts = (XD_G.find(x => x[0] === m) || [0, []])[1];
    const pool = parts.map(p => [...liked.filter(id => EXM[id] && MG(id) === p), ...(SUB_PICK[p] || []), ...EXL.filter(e => MG(e.id) === p).map(e => e.id)]
      .filter((id, i, a) => a.indexOf(id) === i && EXM[id] && okEx(EXM[id]) && !bad.includes(id) && !out.includes(id)));
    for (let i = 0, n = 0; n < per && i < 6; i++){ const p = pool[i % pool.length]; const id = p && p.find(x => !out.includes(x)); if (id){ out.push(id); n++; } }
  });
  return out.slice(0, 6);
}
const xdName = (mus, ex) => mus.length ? andList(mus.map((m, i) => { const n = (XD_G.find(x => x[0] === m) || [0, 0, m])[2]; return i ? n.toLowerCase() : n; })) : ex.length ? 'Extra workout' : '';
const xdRec = m => { const parts = (XD_G.find(x => x[0] === m) || [0, []])[1]; const r = parts.map(p => recState(recoveryOf(p))); return r.includes('busy') ? 'busy' : r.includes('soon') ? 'soon' : ''; };

function xdSlots(ids){
  return ids.filter(id => EXM[id]).map(id => { const e = EXM[id], role = e.k === 'i' || e.k === 't' ? 'acc' : 'main';
    return {p:patOf(id), ex:id, pr:2, role, f:false, sets:3, rep:repsFor(e, role), rest:restFor(e, role)}; });
}
function startExtra(ids, name){
  const slots = xdSlots(ids); if (!slots.length){ toast('Add at least one exercise.'); return; }
  const legs = slots.filter(s => XD_LEGS.includes(MG(s.ex))).length, k = legs > slots.length / 2 ? 'lower' : 'upper';
  nat('askNotify');
  S.active = {wi:-1, xday:true, name:name || 'Extra workout', k, start:Date.now(), wu:warmupFor(k).map(id => ({id, done:false})), ex:slots.map(s => makeEx(s.ex, s))};
  UI.sheet = null; UI.xd = null; S.flow = {mode:'idle'}; renderSheet();
  save(); if (wantAwake()) requestWake(); UI.tab = 'today'; render(); window.scrollTo(0, 0);
}
// Finishing an extra day doesn't move your plan along.
{ const base = finishWorkout; finishWorkout = function(){ const a = S.active, keep = S.program && S.program.next; base(); if (a && a.xday && S.program && !S.active) { S.program.next = keep; save(); render(); } }; }

const xdMin = ids => estMin({slots:xdSlots(ids)});
SHEETS.xday = () => {
  const x = xdState(), saved = S.xdays || [];
  let h = `<h2>Extra day</h2><p class="muted" style="margin-top:0">Hit the muscles you want today. It counts toward your week and doesn’t change your plan.</p>`;
  if (saved.length && !x.mus.length && !x.ex.length) h += `<h3 class="sp-h">Your saved days</h3>${saved.map((d, i) => `<div class="xd-saved"><button class="libitem grow" data-a="xdgo" data-i="${i}"><span><b>${esc(d.name)}</b><small>${d.ex.filter(id => EXM[id]).map(id => esc(EXM[id].n)).join(', ')}</small></span></button><button class="ic3" data-a="xddel" data-i="${i}" aria-label="Delete ${esc(d.name)}">✕</button></div>`).join('')}<h3 class="sp-h">Or make a new one</h3>`;
  h += `<p class="small muted">Which muscles?</p><div class="chips">${XD_G.map(([k, , n]) => { const r = xdRec(k); return `<button class="chip" aria-pressed="${x.mus.includes(k)}" data-a="xdmus" data-v="${k}">${n}${r === 'busy' ? ' · recovering' : ''}</button>`; }).join('')}</div>`;
  const busy = x.mus.filter(m => xdRec(m) === 'busy');
  if (busy.length) h += `<p class="note">${esc(andList(busy.map(m => XD_G.find(g => g[0] === m)[2])))} ${busy.length === 1 ? 'is' : 'are'} still recovering from your last workout. Fine to train light, but your next planned workout may suffer.</p>`;
  h += `<p class="small muted mt">Exercises</p>`;
  h += x.ex.length ? `<div class="xd-list">${x.ex.map((id, i) => `<div class="xd-ex"><span><b>${esc(EXM[id].n)}</b><small>3 sets · ${GN(MG(id))}</small></span><button class="ic3" data-a="xdrm" data-i="${i}" aria-label="Remove ${esc(EXM[id].n)}">✕</button></div>`).join('')}</div>` : '<p class="small muted">Pick muscles above, or add your own exercises.</p>';
  if (UI.xdAdd) h += `<input class="t mt" type="search" placeholder="Search exercises" data-in="xdq" value="${esc(UI.xdq || '')}" aria-label="Search exercises"><div id="xdres" class="mt">${xdResults()}</div>`;
  else h += `<button class="pill3b mt" data-a="xdadd">+ Add an exercise</button>`;
  if (x.ex.length){
    h += `<label class="f mt"><span>Name</span><input class="t" id="xdname" value="${esc(x.name || xdName(x.mus, x.ex))}" maxlength="30"></label>`;
    h += `<div class="tog"><span>Save it for next time</span>${sw(x.save, 'xdsave')}</div>`;
    h += `<button class="btn primary block mt" data-a="xdstart">Start · about ${xdMin(x.ex)} min</button>`;
  }
  return h + `<button class="btn block mt" data-a="sclose">Cancel</button>`;
};
function xdResults(){
  const q = (UI.xdq || '').trim().toLowerCase(), x = xdState();
  const list = EXL.filter(e => okEx(e) && !x.ex.includes(e.id) && (!q || e.n.toLowerCase().includes(q) || MUS[e.m].toLowerCase().includes(q))).slice(0, 30);
  return list.map(e => `<button class="libitem" data-a="xdpick" data-id="${e.id}"><span><b>${esc(e.n)}</b><small>${MUS[e.m]}, ${EQN[e.eq]}</small></span></button>`).join('') || '<p class="note">No matches.</p>';
}
const xdKeepName = () => { const i = $('#xdname'); if (i) xdState().name = i.value; };
Object.assign(ACT, {
  xday: () => { UI.xd = null; UI.xdAdd = false; UI.xdq = ''; openSheet({type:'xday'}); },
  xdmus: t => { xdKeepName(); const x = xdState(), m = t.dataset.v, mine = x.ex.filter(id => !xdSuggest(x.mus).includes(id));
    x.mus = x.mus.includes(m) ? x.mus.filter(v => v !== m) : [...x.mus, m];
    x.ex = [...xdSuggest(x.mus), ...mine].filter((id, i, a) => a.indexOf(id) === i).slice(0, 8); x.name = ''; renderSheet(); },
  xdrm: t => { xdKeepName(); xdState().ex.splice(+t.dataset.i, 1); renderSheet(); },
  xdadd: () => { xdKeepName(); UI.xdAdd = true; renderSheet(); const i = $('[data-in="xdq"]'); if (i) i.focus(); },
  xdpick: t => { xdKeepName(); const x = xdState(); if (x.ex.length >= 10){ toast('10 exercises is the most.'); return; } x.ex.push(t.dataset.id); UI.xdAdd = false; UI.xdq = ''; renderSheet(); },
  xdsave: () => { xdKeepName(); const x = xdState(); x.save = !x.save; renderSheet(); },
  xdstart: () => { xdKeepName(); const x = xdState(), name = (x.name || xdName(x.mus, x.ex)).trim().slice(0, 30) || 'Extra workout';
    if (x.save){ S.xdays = [{id:'xd' + Date.now(), name, ex:[...x.ex]}, ...(S.xdays || [])].slice(0, 6); }
    startExtra(x.ex, name); },
  xdgo: t => { const d = (S.xdays || [])[+t.dataset.i]; if (d) startExtra(d.ex, d.name); },
  xddel: t => confirmSheet('Delete this saved day?', 'Delete', () => { S.xdays.splice(+t.dataset.i, 1); save(); openSheet({type:'xday'}); })
});
document.addEventListener('input', e => { const t = e.target; if (t && t.dataset && t.dataset.in === 'xdq'){ UI.xdq = t.value; const r = $('#xdres'); if (r) r.innerHTML = xdResults(); } });

/* ---------- where you find it: the rest-day card, and "Pick a workout" ---------- */
{ const base = heroCard; heroCard = () => base().replace(/(<button class="btn glass" data-a="start" data-w="\d+">Train anyway<\/button>)/, '$1<button class="btn glass" data-a="xday">Extra day</button>'); }
SHEETS.pickw = () => `<h2>Pick a workout</h2>${S.program.workouts.map((w, i) => `<button class="libitem" data-a="start" data-w="${i}"><span><b>${esc(wTitle(w))}</b><small>${wMuscles(w)}. About ${estMin(w)} min.</small></span>${i === S.program.next ? '<span class="flag">Next up</span>' : ''}</button>`).join('')}
  <button class="libitem" data-a="xday"><span><b>Extra day</b><small>Pick muscles or your own exercises${(S.xdays || []).length ? `, or a saved day` : ''}</small></span></button><button class="btn block mt" data-a="sclose">Cancel</button>`;
