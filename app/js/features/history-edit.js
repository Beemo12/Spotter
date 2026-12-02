'use strict';
/* =====================================================================
   Fix a past workout, or log one you did without the app.
   Progression reads your latest sets per exercise (S.lastSets), so after
   every change those are rebuilt from history.
   ===================================================================== */
function rebuildLastSets(ids){
  ids.forEach(id => {
    const s = S.sessions.find(x => !x.deload && x.ex.some(y => y.ex === id && y.sets.length));
    if (s) S.lastSets[id] = s.ex.find(y => y.ex === id).sets.map(st => ({w:num(st.w), r:num(st.r)}));
    else delete S.lastSets[id];
  });
}
const sortSessions = () => S.sessions.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.t || 0) - (a.t || 0));
const seDraftEx = (id, n, rep) => { const last = S.lastSets[id] || [], e = EXM[id];
  return {ex:id, rep:rep || repsFor(e, 'acc'), sets:Array.from({length:n}, (_, i) => { const l = last[i] || last[last.length - 1]; return {w:l ? wNum(l.w) : '', r:l ? String(l.r) : ''}; })}; };

function startSessEdit(i){
  const s = i >= 0 ? S.sessions[i] : null;
  UI.se = {i, q:'', adding:false, from:UI.tab, pick:i < 0,
    d:s ? {date:s.date, name:s.name, dur:Math.round((s.dur || 0) / 60), ex:s.ex.filter(x => EXM[x.ex]).map(x => ({ex:x.ex, rep:x.rep, sets:x.sets.map(st => ({w:wNum(st.w), r:String(st.r)}))}))}
       : {date:dkey(addDays(new Date(), -1)), name:'Workout', dur:60, ex:[]}};
  UI.tab = 'sedit'; render(); window.scrollTo(0, 0);
}
VIEWS.sedit = () => {
  const se = UI.se; if (!se) return '';
  const d = se.d, isNew = se.i < 0;
  let h = `<button class="back" data-a="secancel">‹ History</button><h1 class="pagetitle">${isNew ? 'Log a past workout' : 'Edit workout'}</h1>`;
  h += `<div class="card"><label class="f"><span>Date</span><input class="t se-f" type="date" data-f="date" value="${d.date}" max="${dkey()}"></label>
    <label class="f"><span>Name</span><input class="t se-f" data-f="name" value="${esc(d.name)}" maxlength="40"></label>
    <label class="f"><span>How long (minutes)</span><input class="t se-f" data-f="dur" inputmode="numeric" value="${d.dur || ''}"></label></div>`;
  if (isNew && se.pick){
    h += `<h2>Which workout was it?</h2><div class="chips">${S.program.workouts.map((w, wi) => `<button class="chip" data-a="sefrom" data-w="${wi}">${esc(wTitle(w))}</button>`).join('')}<button class="chip" data-a="sefrom" data-w="-1">Start empty</button></div>`;
  }
  d.ex.forEach((x, xi) => { const e = EXM[x.ex], bw = isBW(e), wl = bw ? '+' + U() : U(), rl = e.k === 't' ? 'sec' : 'reps';
    h += `<section class="card se-ex"><div class="spread"><b>${esc(e.n)}</b><button class="ic3" data-a="seexdel" data-x="${xi}" aria-label="Remove ${esc(e.n)}">✕</button></div>
      ${x.sets.map((st, si) => `<div class="se-set"><span class="small muted">Set ${si + 1}</span>
        <label><input class="num se-in" inputmode="decimal" data-x="${xi}" data-s="${si}" data-k="w" value="${esc(st.w)}" placeholder="0" aria-label="Set ${si + 1} weight"><small>${wl}</small></label>
        <label><input class="num se-in" inputmode="numeric" data-x="${xi}" data-s="${si}" data-k="r" value="${esc(st.r)}" placeholder="0" aria-label="Set ${si + 1} ${rl}"><small>${rl}</small></label>
        <button class="ic3" data-a="sesetdel" data-x="${xi}" data-s="${si}" aria-label="Remove set ${si + 1}">−</button></div>`).join('')}
      <button class="btn sm mt" data-a="sesetadd" data-x="${xi}">+ Add set</button></section>`;
  });
  if (se.adding){
    h += `<div class="card"><input class="t" type="search" id="seq" placeholder="Search exercises or muscles" value="${esc(se.q)}"><div id="seqres" class="mt">${seResults()}</div><button class="btn block mt" data-a="seaddcancel">Cancel</button></div>`;
  } else if (!(isNew && se.pick)) h += `<button class="btn block mt" data-a="seaddex">+ Add exercise</button>`;
  h += `<button class="btn primary block mt" data-a="sesave">${isNew ? 'Save workout' : 'Save changes'}</button>`;
  if (!isNew) h += `<button class="btn block mt danger" data-a="sedel">Delete workout</button>`;
  return h + `<p class="note">Spotter uses your latest sets to pick your next weights, so fixing a mistake here also fixes your next suggestions.</p>`;
};
function seResults(){
  const q = (UI.se.q || '').toLowerCase().trim(), cur = new Set(UI.se.d.ex.map(x => x.ex));
  return EXL.filter(e => !cur.has(e.id) && okEx(e) && (!q || e.n.toLowerCase().includes(q) || GN(MG(e.id)).toLowerCase().includes(q))).slice(0, 25)
    .map(e => `<button class="libitem" data-a="seaddpick" data-id="${e.id}"><span><b>${esc(e.n)}</b><small>${GN(MG(e.id))}</small></span></button>`).join('') || '<p class="small muted">No exercises found.</p>';
}
document.addEventListener('input', ev => {
  const t = ev.target; if (!UI.se || !t.classList) return;
  if (t.classList.contains('se-in')) UI.se.d.ex[+t.dataset.x].sets[+t.dataset.s][t.dataset.k] = t.value;
  else if (t.classList.contains('se-f')) UI.se.d[t.dataset.f] = t.dataset.f === 'dur' ? t.value.replace(/\D/g, '') : t.value;
  else if (t.id === 'seq'){ UI.se.q = t.value; const r = document.getElementById('seqres'); if (r) r.innerHTML = seResults(); }
});
const seRedraw = () => keepScroll(() => {});
Object.assign(ACT, {
  sedit: t => startSessEdit(+t.dataset.i),
  selog: () => startSessEdit(-1),
  secancel: () => { UI.tab = UI.se ? UI.se.from || 'progress' : 'progress'; UI.ptab = 'history'; UI.se = null; render(); window.scrollTo(0, 0); },
  sefrom: t => { const se = UI.se, wi = +t.dataset.w; se.pick = false;
    if (wi >= 0){ const w = S.program.workouts[wi]; se.wi = wi; se.d.name = wTitle(w); se.d.dur = estMin(w); se.d.ex = w.slots.map(sl => seDraftEx(sl.ex, sl.sets, sl.rep)); }
    seRedraw(); },
  seexdel: t => { UI.se.d.ex.splice(+t.dataset.x, 1); seRedraw(); },
  sesetdel: t => { const x = UI.se.d.ex[+t.dataset.x]; x.sets.splice(+t.dataset.s, 1); if (!x.sets.length) UI.se.d.ex.splice(+t.dataset.x, 1); seRedraw(); },
  sesetadd: t => { const x = UI.se.d.ex[+t.dataset.x], l = x.sets[x.sets.length - 1]; x.sets.push(l ? {...l} : {w:'', r:''}); seRedraw(); },
  seaddex: () => { UI.se.adding = true; UI.se.q = ''; seRedraw(); setTimeout(() => { const q = document.getElementById('seq'); if (q) q.focus(); }, 50); },
  seaddcancel: () => { UI.se.adding = false; seRedraw(); },
  seaddpick: t => { UI.se.d.ex.push(seDraftEx(t.dataset.id, 3)); UI.se.adding = false; seRedraw(); },
  sesave: () => {
    const se = UI.se, d = se.d;
    if (!/^\d{4}-\d\d-\d\d$/.test(d.date) || d.date > dkey()){ toast('Pick a date that isn’t in the future.'); return; }
    const ex = d.ex.map(x => ({ex:x.ex, rep:x.rep, sets:x.sets.filter(st => num(st.r) > 0).map(st => ({w:toKg(st.w || 0), r:num(st.r)}))})).filter(x => x.sets.length);
    if (!ex.length){ toast('Add at least one set with reps.'); return; }
    const old = se.i >= 0 ? S.sessions[se.i] : null, ids = new Set([...ex.map(x => x.ex), ...(old ? old.ex.map(x => x.ex) : [])]);
    const dur = Math.max(1, num(d.dur) || 60) * 60;
    if (old){
      const keepWarm = id => (old.ex.find(y => y.ex === id) || {}).warm;
      Object.assign(old, {date:d.date, name:(d.name || 'Workout').trim(), dur, edited:true, ex:ex.map(x => keepWarm(x.ex) ? {...x, warm:keepWarm(x.ex)} : x)});
    } else {
      const newest = S.sessions[0];
      S.sessions.push({id:'s' + Date.now(), date:d.date, name:(d.name || 'Workout').trim(), wi:se.wi ?? -1, dur, prs:0, t:parseKey(d.date).getTime() + 12 * 3600e3, manual:true, ex});
      if (se.wi >= 0 && (!newest || d.date >= newest.date)) S.program.next = (se.wi + 1) % S.program.workouts.length;
    }
    sortSessions(); rebuildLastSets([...ids]);
    const from = se.from || 'progress'; UI.se = null; UI.tab = from; UI.ptab = 'history'; save(); render(); window.scrollTo(0, 0);
    toast(old ? 'Workout updated' : 'Workout logged');
  },
  sedel: () => confirmSheet('Delete this workout from your history?', 'Delete workout', () => {
    const se = UI.se, old = S.sessions[se.i]; S.sessions.splice(se.i, 1); rebuildLastSets(old.ex.map(x => x.ex));
    UI.se = null; UI.tab = 'progress'; UI.ptab = 'history'; save(); render(); toast('Workout deleted');
  })
});
// Deleting from the list also fixes your next suggestions
ACT.delsess = t => { const i = +t.dataset.i; confirmSheet('Delete this workout from your history?', 'Delete workout', () => { const old = S.sessions.splice(i, 1)[0]; rebuildLastSets(old.ex.map(x => x.ex)); save(); render(); }); };
// History: an Edit button on every workout, and Log a past workout at the top
{ const base = progressHistory; progressHistory = () => {
    const h = base().replace(/<button class="btn sm danger" data-a="delsess" data-i="(\d+)">Delete workout<\/button>/g, '<div class="row mt"><button class="btn sm" data-a="sedit" data-i="$1">Edit</button><button class="btn sm danger" data-a="delsess" data-i="$1">Delete</button></div>');
    return `<button class="btn block mb" data-a="selog">+ Log a past workout</button>` + h; }; }
