'use strict';
/* ---------- sets per exercise: Auto or a fixed number ---------- */
if (S.profile && !('setsMode' in S.profile)) S.profile.setsMode = ({light:2, more:4})[S.profile.volume] || 'auto';
function setsFor(role, pr, focused){
  const x = P().exp, fixed = num(P().setsMode);
  if (fixed >= 2) return focused ? Math.min(5, fixed + 1) : fixed;
  let n = role === 'main' ? (x === 'advanced' ? 4 : 3) : (x === 'beginner' ? 2 : 3);
  if (pr === 3) n = 2;
  if (focused) n = Math.min(4, n + 1);
  return n;
}
const SETS_OPTS = [['auto','Auto'],[2,'2 sets'],[3,'3 sets'],[4,'4 sets']];
const SETS_NOTE = 'Auto gives each exercise 2–5 sets, so every muscle part reaches its weekly target: big lifts get 3–4, small muscles up to 5.';
function volumeAdvice(){
  const p = P(), tips = [], fixed = num(p.setsMode);
  if (fixed >= 2 && fixed < 4) tips.push('Auto sets per exercise');
  if (p.maxEx && p.maxEx < 7) tips.push(`${p.maxEx + 1} exercises per workout`);
  if (!p.maxEx && p.minutes < 90) tips.push('a longer time per workout');
  if (num(p.days) < 6) tips.push('one more gym day');
  if (!tips.length) return 'You’re already at the maximum. Make them a priority muscle to give them an extra set.';
  return `Try ${tips.length > 1 ? tips.slice(0, -1).join(', ') + ' or ' + tips[tips.length - 1] : tips[0]}.`;
}

/* ---------- quick feedback after a workout ---------- */
// "Too hard" or "too easy" changes the sets of that workout next time; tapping an exercise once
// swaps it out (didn't like it), twice makes it a favourite (went great).
function applyTweakOnce(w, sign){
  const acc = w.slots.filter(sl => sl.role !== 'main');
  const list = sign < 0 ? acc.filter(sl => sl.sets > 2).sort((a, b) => b.sets - a.sets) : acc.filter(sl => sl.sets < 5).sort((a, b) => a.sets - b.sets);
  list.slice(0, 2).forEach(sl => { sl.sets += sign; });
}
function applyTweaks(ws){ ws.forEach(w => { const n = (S.tweaks || {})[w.key] || 0; for (let i = 0; i < Math.abs(n); i++) applyTweakOnce(w, Math.sign(n)); }); }
const RATE_V = {easy:1, ok:0, hard:-1};
function fbSwapOut(id){
  const done = [];
  S.program.workouts.forEach((w, wi) => w.slots.forEach((sl, si) => {
    if (sl.ex !== id) return;
    const favs = P().fav || [], bad = S.disliked || [];
    const alts = altsFor(id, sl.p).filter(x => !bad.includes(x) && !w.slots.some(o => o.ex === x)).sort((a, b) => (favs.includes(b) ? 1 : 0) - (favs.includes(a) ? 1 : 0));
    if (!alts.length) return;
    const to = alts[0], e = EXM[to];
    done.push({wi, si, from:id, to});
    sl.ex = to; sl.rep = repsFor(e, sl.role); sl.rest = restFor(e, sl.role);
  }));
  return done;
}
function fbHTML(){
  const s = S.sessions[0]; if (!s) return '';
  const fb = s.fb || {}, notes = [];
  if (fb.rate === 'hard') notes.push(`Next ${esc(s.name)}: 2 exercises get one set less.`);
  if (fb.rate === 'easy') notes.push(`Next ${esc(s.name)}: 2 exercises get one more set.`);
  Object.entries(fb.swaps || {}).forEach(([id, list]) => { if (list.length) notes.push(`${esc(EXM[id].n)} is swapped for ${esc(EXM[list[0].to].n)}.`); else notes.push(`${esc(EXM[id].n)}: there’s no other exercise for this muscle in your gym, so it stays.`); });
  Object.entries(fb.ex || {}).forEach(([id, v]) => { if (v > 0) notes.push(`${esc(EXM[id].n)} is now a favourite.`); });
  return `<div class="fbbox"><h3>How did it feel?</h3><div class="chips">${[['easy','Too easy'],['ok','Just right'],['hard','Too hard']].map(([v, l]) => `<button class="chip" aria-pressed="${fb.rate === v}" data-a="fbrate" data-v="${v}">${l}</button>`).join('')}</div>
    <p class="small muted mt">Tap an exercise once if you didn’t like it, twice if it went great.</p><div class="chips">${s.ex.filter(x => EXM[x.ex]).map(x => { const v = (fb.ex || {})[x.ex] || 0; return `<button class="chip fbx ${v < 0 ? 'neg' : v > 0 ? 'pos' : ''}" data-a="fbex" data-id="${x.ex}">${v < 0 ? '✕ ' : v > 0 ? '✓ ' : ''}${esc(EXM[x.ex].n)}</button>`; }).join('')}</div>
    ${notes.length ? `<p class="small mt" style="color:var(--blue)">${notes.join(' ')}</p>` : ''}</div>`;
}

/* ---------- supplements ---------- */
const SUPP_PRESETS = [
  ['creatine','Creatine','5 g','Take 3–5 g every day, also on rest days. The time of day doesn’t matter, taking it every day does. It takes about 3–4 weeks to fully kick in.'],
  ['protein','Protein shake','1 scoop','Log it in the Food tab too, so it counts toward your protein.'],
  ['vitd','Vitamin D','','Mostly useful in winter or when you get little sun. Use the dose on the label.'],
  ['omega3','Omega-3 (fish oil)','',''],
  ['magnesium','Magnesium','',''],
  ['multi','Multivitamin','',''],
  ['custom','Something else','','']
];
function ensureSupp(){ S.supps = S.supps || []; S.suppLog = S.suppLog || {}; S.suppSeq = S.suppSeq || 0; }
ensureSupp();
const suppToday = (d = new Date()) => S.supps.filter(x => (x.days || [0,1,2,3,4,5,6]).includes(d.getDay()));
const suppTaken = (id, k = dkey()) => (S.suppLog[k] || []).includes(id);
function suppStreak(x){
  let n = 0, d = new Date(); if (!suppTaken(x.id, dkey(d))) d = addDays(d, -1);
  for (let i = 0; i < 400; i++){
    const days = x.days || [0,1,2,3,4,5,6];
    if (!days.includes(d.getDay())){ d = addDays(d, -1); continue; }
    if (!suppTaken(x.id, dkey(d))) break;
    n++; d = addDays(d, -1);
  }
  return n;
}
function syncSupp(x){
  (x.rids || []).forEach(r => nat('cancelDaily', r)); x.rids = [];
  if (!x.remind || !(x.times || []).length) return;
  const mask = (x.days || [0,1,2,3,4,5,6]).reduce((a, d) => a | (1 << d), 0);
  x.times.forEach(t => {
    const [h, m] = String(t).split(':').map(Number); if (isNaN(h)) return;
    const rid = ++S.suppSeq; x.rids.push(rid);
    nat('scheduleDaily', rid, x.id, h, m || 0, mask, `Time for your ${x.name.toLowerCase()}`, `${x.dose ? x.dose + '. ' : ''}Tap to tick it off in Spotter.`);
  });
}
function syncAllSupps(){ ensureSupp(); if (!window.Android) return; S.supps.forEach(syncSupp); S.supps.forEach(x => nat('suppTaken', x.id, suppTaken(x.id) ? dkey() : '')); save(); }
function suppCard(){
  ensureSupp();
  const list = suppToday(); if (!list.length) return '';
  const cr = list.find(x => x.key === 'creatine'), st = cr ? suppStreak(cr) : 0;
  return `<section class="card"><div class="spread" style="align-items:center"><h3 style="margin:0">Supplements</h3><button class="link" data-a="tab" data-t="supps">Edit</button></div><div class="chips mt">${list.map(x => { const on = suppTaken(x.id); return `<button class="chip" aria-pressed="${on}" data-a="supptick" data-id="${x.id}">${on ? '✓ ' : ''}${esc(x.name)}${x.dose ? ' ' + esc(x.dose) : ''}</button>`; }).join('')}</div>${st > 1 ? `<p class="small muted" style="margin:8px 0 0">Creatine: ${st} days in a row.</p>` : ''}</section>`;
}
function vSupps(){
  ensureSupp();
  let h = `<h1 class="pagetitle">Supplements</h1><p class="muted">Tick them off each day. Spotter can remind you at the times you choose.</p>`;
  if (!window.Android) h += `<p class="note">Reminders work in the Android and iPhone apps. Here you can still tick them off.</p>`;
  if (!S.supps.length) h += `<div class="card"><p style="margin:0">No supplements yet.</p></div>`;
  h += S.supps.map(x => `<button class="row-card" data-a="suppedit" data-id="${x.id}" style="width:100%;border:0;text-align:left"><span class="grow"><b>${esc(x.name)}${x.dose ? ', ' + esc(x.dose) : ''}</b><small>${x.remind && (x.times || []).length ? `Reminder at ${x.times.join(' and ')}` : 'No reminder'}${(x.days || []).length && x.days.length < 7 ? ', ' + x.days.map(d => DOW[d]).join(' ') : ', every day'}. ${suppStreak(x)} day streak.</small></span><span aria-hidden="true">›</span></button>`).join('');
  h += `<button class="btn primary block mt" data-a="suppnew">Add a supplement</button>`;
  h += `<h2>About creatine</h2><div class="card"><p class="small" style="margin:0">Creatine monohydrate is one of the best-researched supplements for strength and muscle. Most people take 3–5 g a day, every day, at any time. Drink enough water. If you have kidney problems, ask your doctor first.</p></div>`;
  return h;
}
SHEETS.suppnew = () => `<h2>Add a supplement</h2>${SUPP_PRESETS.map(([k, n, d]) => `<button class="libitem" data-a="supppreset" data-k="${k}"><span><b>${n}</b>${d ? `<small>${d}</small>` : ''}</span></button>`).join('')}<button class="btn block mt" data-a="sclose">Cancel</button>`;
SHEETS.suppedit = s => {
  const x = UI.suppDraft, pre = SUPP_PRESETS.find(p => p[0] === x.key);
  return `<h2>${x.isNew ? 'Add' : 'Edit'} ${esc(x.name || 'supplement')}</h2>${pre && pre[3] ? `<p class="note" style="margin-top:0">${pre[3]}</p>` : ''}
  <div class="g2"><label class="f"><span>Name</span><input class="t" data-in="sd" data-k="name" value="${esc(x.name)}"></label><label class="f"><span>Dose</span><input class="t" data-in="sd" data-k="dose" value="${esc(x.dose)}" placeholder="For example 5 g"></label></div>
  <div class="tog"><span>Remind me<small>A notification at the times below</small></span>${sw(x.remind, 'sdremind')}</div>
  ${x.remind ? `<p class="small muted">When do you want the reminder?</p><div class="chips">${[['08:00','Morning'],['12:30','Lunch'],['18:00','After work'],['21:00','Evening']].map(([t, l]) => `<button class="chip" aria-pressed="${x.times.includes(t)}" data-a="sdtime" data-t="${t}">${l} ${t}</button>`).join('')}</div>
  <label class="f mt"><span>Or pick your own time</span><input class="t" type="time" data-in="sdtime" value=""></label>
  ${x.times.length ? `<p class="small">Reminders at ${x.times.slice().sort().join(' and ')}.</p>` : `<p class="small" style="color:var(--red)">Pick at least one time.</p>`}` : ''}
  <p class="small muted mt">Which days?</p><div class="chips">${[1,2,3,4,5,6,0].map(d => `<button class="chip" aria-pressed="${x.days.includes(d)}" data-a="sdday" data-d="${d}">${DOW[d]}</button>`).join('')}</div>
  <button class="btn primary block mt" data-a="suppsave">Save</button>${x.isNew ? '' : `<button class="btn block mt" data-a="suppdel">Delete</button>`}<button class="btn block mt" data-a="sclose">Cancel</button>`;
};

/* ---------- deload weeks ---------- */
const isDeload = () => !!(S.deload && dkey() >= S.deload.start && dkey() <= S.deload.end);
function deloadTick(){ if (S.deload && dkey() > S.deload.end){ (S.deloadLog = S.deloadLog || []).push(S.deload); S.deload = null; save(); } }
function stalledNow(){
  const cut = dkey(addDays(new Date(), -21));
  const recent = new Set(S.sessions.filter(s => !s.deload && s.date >= cut).flatMap(s => s.ex.map(x => x.ex)));
  const pr = exProgress().filter(x => recent.has(x.id));
  return {st:pr.filter(x => x.stalled), elig:pr.filter(x => x.n >= 4)};
}
function deloadDue(){
  if (!S.onboarded || isDeload() || S.active) return null;
  const last = (S.deloadLog || []).slice(-1)[0];
  if (last && (parseKey(dkey()) - parseKey(last.end)) / 864e5 < 28) return null;
  if (S.deloadSnooze && dkey() < S.deloadSnooze) return null;
  const {st, elig} = stalledNow();
  return st.length >= 3 && st.length >= elig.length * 0.3 ? st : null;
}
function deloadCard(){
  deloadTick();
  if (isDeload()){
    const left = Math.round((parseKey(S.deload.end) - parseKey(dkey())) / 864e5) + 1;
    return `<section class="card dlcard"><h3>Deload week</h3><p class="small">${left} day${left === 1 ? '' : 's'} left. Lighter weights and half the sets, so your body can recover. After this week your weights pick up where they left off.</p><button class="link" data-a="dlend">End it early</button></section>`;
  }
  const st = deloadDue(); if (!st) return '';
  return `<section class="card dlcard"><h3>Time for a deload week?</h3><p class="small">${st.length} of your lifts have stopped going up: ${andList(st.slice(0, 4).map(x => EXM[x.id].n.toLowerCase()))}${st.length > 4 ? ' and more' : ''}. One easier week lets your body recover, and most people come back stronger.</p><div class="row mt"><button class="btn primary" data-a="dlstart">Start a deload week</button><button class="btn" data-a="dlsnooze">Not now</button></div></section>`;
}

Object.assign(ACT, {
  fbrate: t => {
    const s = S.sessions[0]; s.fb = s.fb || {};
    const old = s.fb.rate || null, nw = old === t.dataset.v ? null : t.dataset.v;
    const delta = (RATE_V[nw] || 0) - (RATE_V[old] || 0);
    s.fb.rate = nw;
    const w = S.program.workouts[s.wi];
    if (delta && w){
      S.tweaks = S.tweaks || {};
      const before = S.tweaks[w.key] || 0, after = Math.max(-2, Math.min(2, before + delta));
      S.tweaks[w.key] = after;
      for (let i = 0; i < Math.abs(after - before); i++) applyTweakOnce(w, Math.sign(after - before));
    }
    save(); renderSheet();
  },
  fbex: t => {
    const s = S.sessions[0], id = t.dataset.id; s.fb = s.fb || {}; s.fb.ex = s.fb.ex || {}; s.fb.swaps = s.fb.swaps || {};
    const p = P(), cur = s.fb.ex[id] || 0, next = cur === 0 ? -1 : cur === -1 ? 1 : 0;
    if (cur === -1){ // undo the swap
      (s.fb.swaps[id] || []).forEach(sw => { const sl = S.program.workouts[sw.wi] && S.program.workouts[sw.wi].slots[sw.si]; if (sl && sl.ex === sw.to){ sl.ex = id; sl.rep = repsFor(EXM[id], sl.role); sl.rest = restFor(EXM[id], sl.role); } });
      delete s.fb.swaps[id]; S.disliked = (S.disliked || []).filter(x => x !== id);
    }
    if (cur === 1 && s.fb.favAdded && s.fb.favAdded.includes(id)){ p.fav = (p.fav || []).filter(x => x !== id); s.fb.favAdded = s.fb.favAdded.filter(x => x !== id); }
    if (next === -1){ S.disliked = [...new Set([...(S.disliked || []), id])]; p.fav = (p.fav || []).filter(x => x !== id); s.fb.swaps[id] = fbSwapOut(id); }
    if (next === 1 && !(p.fav || []).includes(id)){ p.fav = [...(p.fav || []), id]; s.fb.favAdded = [...(s.fb.favAdded || []), id]; }
    if (next) s.fb.ex[id] = next; else delete s.fb.ex[id];
    save(); renderSheet();
  },
  supptick: t => {
    ensureSupp();
    const id = t.dataset.id, k = dkey(); S.suppLog[k] = S.suppLog[k] || [];
    const on = S.suppLog[k].includes(id);
    S.suppLog[k] = on ? S.suppLog[k].filter(x => x !== id) : [...S.suppLog[k], id];
    nat('suppTaken', id, on ? '' : k); save(); render();
  },
  suppnew: () => openSheet({type:'suppnew'}),
  supppreset: t => {
    const pre = SUPP_PRESETS.find(p => p[0] === t.dataset.k);
    UI.suppDraft = {isNew:true, id:'sp' + Date.now(), key:pre[0], name:pre[0] === 'custom' ? '' : pre[1], dose:pre[2], remind:true, times:['08:00'], days:[0,1,2,3,4,5,6]};
    UI.sheet = {type:'suppedit'}; renderSheet();
  },
  suppedit: t => { const x = S.supps.find(y => y.id === t.dataset.id); UI.suppDraft = JSON.parse(JSON.stringify({...x, times:x.times || [], days:x.days || [0,1,2,3,4,5,6]})); openSheet({type:'suppedit'}); },
  sdremind: () => { UI.suppDraft.remind = !UI.suppDraft.remind; renderSheet(); },
  sdtime: t => { const x = UI.suppDraft, v = t.dataset.t; x.times = x.times.includes(v) ? x.times.filter(y => y !== v) : [...x.times, v].slice(-3); renderSheet(); },
  sdday: t => { const x = UI.suppDraft, d = +t.dataset.d; x.days = x.days.includes(d) ? x.days.filter(y => y !== d) : [...x.days, d]; renderSheet(); },
  suppsave: () => {
    ensureSupp();
    const x = UI.suppDraft;
    if (!x.name.trim()){ toast('Give it a name first.'); return; }
    if (!x.days.length){ toast('Pick at least one day.'); return; }
    if (x.remind && !x.times.length){ toast('Pick a time for the reminder.'); return; }
    if (x.remind) nat('askNotify');
    const keep = S.supps.find(y => y.id === x.id), clean = {id:x.id, key:x.key, name:x.name.trim(), dose:(x.dose || '').trim(), remind:x.remind, times:x.times.slice().sort(), days:x.days, rids:keep ? keep.rids : []};
    syncSupp(clean);
    S.supps = keep ? S.supps.map(y => y.id === x.id ? clean : y) : [...S.supps, clean];
    save(); closeSheet(); render(); toast(clean.remind && window.Android ? `Saved. Reminder at ${clean.times.join(' and ')}.` : 'Saved');
  },
  suppdel: () => confirmSheet(`Delete ${UI.suppDraft.name}?`, 'Delete', () => { const x = S.supps.find(y => y.id === UI.suppDraft.id); if (x){ x.remind = false; syncSupp(x); } S.supps = S.supps.filter(y => y.id !== UI.suppDraft.id); save(); render(); }),
  dlstart: () => { S.deload = {start:dkey(), end:dkey(addDays(new Date(), 6))}; S.deloadSnooze = null; save(); render(); toast('Deload week started: lighter weights, half the sets'); },
  dlend: () => confirmSheet('End your deload week now? Your normal weights come back right away.', 'End deload', () => { S.deload.end = dkey(addDays(new Date(), -1)); deloadTick(); render(); }),
  dlsnooze: () => { S.deloadSnooze = dkey(addDays(new Date(), 7)); save(); render(); toast('Okay. Spotter will check again next week.'); }
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.dataset.in === 'sd' && UI.suppDraft) UI.suppDraft[t.dataset.k] = t.value;
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.in === 'sdtime' && UI.suppDraft && t.value){ const x = UI.suppDraft; if (!x.times.includes(t.value)) x.times = [...x.times, t.value].slice(-3); renderSheet(); }
});
setTimeout(syncAllSupps, 1500);
