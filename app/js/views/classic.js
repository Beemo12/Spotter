'use strict';
/* ---------- views: today ---------- */
function nextDayLabel(){
  const wd = P().weekdays; if (!wd.length) return null;
  const now = new Date();
  for (let i = 1; i <= 7; i++){ const d = addDays(now, i); if (wd.includes(d.getDay())) return i === 1 ? 'tomorrow' : DOWL[d.getDay()]; }
  return null;
}
function missedDay(){
  const wd = P().weekdays; const now = new Date();
  for (let b = 1; b <= 2; b++){
    const d = addDays(now, -b);
    if (wd.includes(d.getDay())){ const k = dkey(d); if (S.program && k < dkey(new Date(S.program.built))) return null; return S.sessions.some(s => s.date >= k) ? null : d.getDay(); }
  }
  return null;
}
function weekStrip(){
  const now = new Date(); const mon = addDays(now, -((now.getDay() + 6) % 7)); const tk = dkey(now);
  let h = '<div class="week" aria-label="This week. Underlined days are gym days, filled days are done.">';
  for (let i = 0; i < 7; i++){
    const d = addDays(mon, i), k = dkey(d), dow = d.getDay();
    const cls = [P().weekdays.includes(dow) ? 'plan' : '', S.sessions.some(s => s.date === k) ? 'done' : '', k === tk ? 'today' : ''].join(' ');
    h += `<div class="day ${cls}">${DOW[dow]}<b>${d.getDate()}</b></div>`;
  }
  return h + '</div>';
}
function previewList(w){
  return `<ol class="preview">${w.slots.map(s => `<li>${esc(EXM[s.ex].n)} <span>${s.sets} × ${s.rep[0]}–${s.rep[1]}${EXM[s.ex].k === 't' ? ' s' : ''}</span></li>`).join('')}</ol>`;
}
function lastWorkoutText(){
  if (!S.sessions.length) return 'Your first workout is ready.';
  const days = Math.round((parseKey(dkey()) - parseKey(S.sessions[0].date)) / 864e5);
  return days === 0 ? 'You trained today.' : days === 1 ? 'Your last workout was yesterday.' : `Your last workout was ${days} days ago.`;
}
function weighCard(){
  const tk = dkey(); const today = S.bw.find(b => b.d === tk);
  if (today && !UI.bwEdit){
    const wk = dkey(addDays(new Date(), -7));
    const older = S.bw.filter(b => b.d <= wk).sort((a, b) => a.d < b.d ? 1 : -1)[0];
    const diff = older ? Math.round((today.kg - older.kg) * 10) / 10 : null;
    const txt = diff === null ? 'Logged today' : diff === 0 ? 'Same as a week ago' : `${diff > 0 ? '+' : ''}${wfmt(diff)} since a week ago`;
    return `<div class="row-card"><span class="grow"><b>${wfmt(today.kg)} today</b><small>${txt}</small></span><button class="btn sm ghost" data-a="bwedit">Edit</button></div>`;
  }
  return `<div class="row-card"><span class="grow"><b>Today’s weight</b><small>Weigh in each morning</small></span><input class="num" id="bwin" inputmode="decimal" placeholder="${wNum(P().weight)}" aria-label="Today’s weight in ${U()}"><button class="btn sm primary" data-a="bwsave">Save</button></div>`;
}
function todayList(w){
  return `<ol class="tlist">${w.slots.map(s => { const e = EXM[s.ex]; return `<li><button class="trow" data-a="learn" data-id="${e.id}"><span class="tname">${esc(e.n)}</span><span class="tmeta">${s.sets} × ${s.rep[0]}–${s.rep[1]}${e.k === 't' ? ' s' : ''}</span></button></li>`; }).join('')}</ol>`;
}
function quickTiles(){
  const tk = dkey(), bw = S.bw.find(b => b.d === tk), prof = P();
  const cmin = cardioOn(tk).reduce((a, c) => a + num(c.min), 0);
  const tiles = [`<button class="tile ${bw ? 'ok' : ''}" data-a="weigh"><span class="tl">Weight</span><b>${bw ? wfmt(bw.kg) : 'Log'}</b></button>`,
    `<button class="tile ${cmin ? 'ok' : ''}" data-a="cardio"><span class="tl">Cardio</span><b>${cmin ? cmin + ' min' : 'Log'}</b></button>`];
  { const sl = sleepOn(tk); tiles.splice(1, 0, `<button class="tile ${sl ? 'ok' : ''}" data-a="sleep"><span class="tl">Sleep</span><b>${sl ? fmtKg(sl.h) + ' h' : 'Log'}</b></button>`); }
  return `<div class="tiles ${tiles.length > 3 ? 'four' : ''}" style="grid-template-columns:repeat(${tiles.length},1fr)">${tiles.join('')}</div>`;
}

/* ---------- views: workout ---------- */
const andList = a => a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function exHint(x, ei, firstMain){
  const e = EXM[x.ex]; const hist = S.lastSets[x.ex]; const out = [];
  if (!hist || !hist.length) out.push(isBW(e) ? 'First time. Find your reps.' : 'First time. The weights are a starting guess.');
  else {
    const up = x.sets.filter(isWorkSet).map((s, i) => target(x.ex, i, x.rep).st === 'up' ? i + 1 : 0).filter(Boolean);
    if (up.length) out.push(`<b>${up.length === 1 ? 'Set ' + up[0] : 'Sets ' + andList(up)} earned ${isBW(e) ? 'a step up' : 'more weight'}.</b>`);
    out.push(`Last time: ${setsText(e, hist.slice(0, x.sets.length))}.`);
  }
  if (ei === firstMain && P().ramp !== false){ const t0 = target(x.ex, 0, x.rep), st = inc(e); if (t0.w > st * 2) out.push(`Ramp up first: 10 × ${wfmt(roundTo(t0.w * .5, st))}, then 5 × ${wfmt(roundTo(t0.w * .75, st))}.${x.sets.some(z => kindOf(z) === 'warm') ? '' : ` <button class="link inl" data-a="addramp" data-e="${ei}">Add as warm-up sets</button>`}`); }
  if (S.exNotes[x.ex]) out.push(`Note: ${esc(S.exNotes[x.ex])}`);
  return out.join(' ');
}

/* ---------- views: plan ---------- */
const KIND_T = {full:'Full body', upper:'Upper body', lower:'Legs and glutes', push:'Chest and shoulders', pull:'Back and biceps', arms:'Arms'};
const MUS_KID = {chest:'chest', back:'back', shoulders:'shoulders', traps:'shoulders', biceps:'biceps', triceps:'triceps', quads:'thighs', hamstrings:'hamstrings', glutes:'glutes', adductors:'thighs', calves:'calves', core:'abs'};
function wTitle(w){ return KIND_T[w.k] || w.name; }
function wMuscles(w){
  const list = [...new Set(w.slots.map(s => MUS_KID[EXM[s.ex].m]))];
  if (!list.length) return '';
  const t = andList(list); return t.charAt(0).toUpperCase() + t.slice(1);
}
function weekPlan(){
  const pg = S.program, wd = P().weekdays, now = new Date(), tk = dkey(now), mon = addDays(now, -((now.getDay() + 6) % 7));
  let next = pg.next; const out = [];
  for (let i = 0; i < 7; i++){
    const d = addDays(mon, i), k = dkey(d), dow = d.getDay(); const sess = S.sessions.find(s => s.date === k);
    const o = {k, dow, today:k === tk};
    if (sess){ o.type = 'done'; o.sess = sess; }
    else if (!wd.includes(dow)) o.type = 'rest';
    else if (k < tk) o.type = k < dkey(new Date(pg.built)) ? 'rest' : 'missed';
    else { o.type = 'plan'; o.wi = next; next = (next + 1) % pg.workouts.length; }
    out.push(o);
  }
  return out;
}

/* ---------- views: library ---------- */
function libList(){
  const q = UI.q.trim().toLowerCase(), g = UI.g;
  if (g === 'Warm-up'){
    return Object.values(WUL).filter(w => !q || w.n.toLowerCase().includes(q)).map(w => `<div class="libitem"><span><b>${esc(w.n)}</b><small>${esc(w.dose)}. ${esc(w.c)}</small></span></div>`).join('') || '<p class="note">No drills match that search.</p>';
  }
  const list = EXL.filter(e => !e.hidden && (g === 'All' || GROUP[e.m] === g) && (!q || e.n.toLowerCase().includes(q) || MUS[e.m].toLowerCase().includes(q)));
  if (!list.length) return '<p class="note">No exercises match that search.</p>';
  return list.map(e => {
    const b = blockedBy(e); const off = !avail(e) || b || (P().avoid || []).includes(e.id);
    const flag = (P().avoid || []).includes(e.id) ? 'Hidden by you' : !avail(e) ? 'Not in your gym' : b ? `Skipped for your ${ISSN[b]}` : '';
    return `<button class="libitem ${off ? 'off' : ''}" data-a="info" data-id="${e.id}"><span><b>${esc(e.n)}</b><small>${GN(MG(e.id))} · ${EQN[e.eq]}</small></span>${flag ? `<span class="flag">${flag}</span>` : ''}</button>`;
  }).join('');
}
function vLib(){
  let h = `<h1 class="pagetitle">Exercises</h1><input class="t" type="search" placeholder="Search ${EXL.length} exercises" data-in="q" value="${esc(UI.q)}" aria-label="Search exercises">`;
  h += `<div class="chips mt">${['All','Chest','Back','Shoulders','Arms','Legs','Core','Warm-up'].map(g => `<button class="chip" aria-pressed="${UI.g === g}" data-a="grp" data-g="${g}">${g}</button>`).join('')}</div>`;
  h += `<div id="liblist" class="mt">${libList()}</div>`;
  return h;
}

/* ---------- views: progress ---------- */

/* ---------- views: settings ---------- */

/* ---------- views: notes, more, music ---------- */
function vNotes(){
  let h = `<h1 class="pagetitle">Notes</h1><div class="card"><textarea class="t ta" id="notein" placeholder="Seat height, how you felt, what to try next time" aria-label="New note"></textarea><button class="btn primary block mt" data-a="notesave">Save note</button></div>`;
  if (!S.notes.length) h += `<p class="note">No notes yet.</p>`;
  S.notes.forEach((n, i) => {
    h += `<div class="note-item"><div class="spread"><span class="small muted">${new Date(n.d).toLocaleDateString(undefined, {weekday:'short', day:'numeric', month:'short'})}</span><button class="link" style="min-height:32px;padding:2px 4px" data-a="notedel" data-i="${i}">Delete</button></div><p>${esc(n.t)}</p></div>`;
  });
  const ex = Object.keys(S.exNotes).filter(k => S.exNotes[k] && EXM[k]);
  h += `<h2>Exercise notes</h2>`;
  h += ex.length ? ex.map(k => `<button class="navrow" data-a="info" data-id="${k}"><span>${esc(EXM[k].n)}<small>${esc(S.exNotes[k])}</small></span></button>`).join('') : `<p class="note">Tap an exercise name during a workout to add a note, like seat height. It shows up every time you do it.</p>`;
  return h;
}
