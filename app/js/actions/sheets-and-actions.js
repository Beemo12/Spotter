'use strict';
/* ---------- sheets ---------- */

function renderSheet(){
  const root = $('#sheetroot'); const s = UI.sheet;
  if (!s){ root.innerHTML = ''; return; }
  let h = '';
  if (SHEETS[s.type]){ h = SHEETS[s.type](s); } else if (s.type === 'confirm'){
    h = `<p style="font-size:18px">${esc(s.text)}</p><div class="row mt"><button class="btn ghost" data-a="sclose">Keep it</button><button class="btn ${s.danger ? 'danger' : 'primary'}" data-a="sok">${esc(s.ok)}</button></div>`;
  } else if (s.type === 'info'){
    const e = EXM[s.id]; const hist = exHistory(s.id); const b = blockedBy(e);
    h = `<h2>${esc(e.n)}</h2><p class="muted">${MUS[e.m]}, ${EQN[e.eq]}</p>`;
    if (!avail(e)) h += `<p class="note">You marked this equipment as not in your gym.</p>`;
    if (b) h += `<p class="note">Left out of your plan because of your ${ISSN[b]}. Fine to use if it feels good.</p>`;
    h += `<h3 class="mt">How to do it</h3><ul>${e.c.map(c => `<li>${esc(c)}</li>`).join('')}</ul><h3 class="mt">Your note</h3><textarea class="t ta mt" data-in="exnote" data-id="${e.id}" placeholder="Seat height, grip, anything to remember" aria-label="Note for this exercise">${esc(S.exNotes[e.id] || '')}</textarea>`;
    if (hist.length){
      h += `<h3 class="mt">Your recent sets</h3>${hist.slice(0, 5).map(x => `<div class="foodline"><span>${parseKey(x.date).toLocaleDateString(undefined, {day:'numeric', month:'short'})}</span><span class="small muted">${setsText(e, x.sets)}</span></div>`).join('')}`;
      h += chart(hist.slice().reverse().map(x => ({y:bestScore(s.id, x.sets)})), isBW(e) ? 'reps' : 'kg', 'Progress over time');
    } else h += `<p class="note">You haven’t done this one yet.</p>`;
    h += `<button class="btn block mt" data-a="sclose">Close</button>`;
  } else if (s.type === 'swap'){
    const alts = altsFor(s.ex, s.p);
    h = `<h2>Swap ${esc(EXM[s.ex].n)}</h2>`;
    if (s.ctx === 'active') h += `<div class="tog"><span>Also change it in my plan</span>${sw(UI.swapKeep, 'swapkeep')}</div>`;
    h += alts.length ? alts.map(id => `<button class="libitem" data-a="doswap" data-id="${id}"><span><b>${esc(EXM[id].n)}</b><small>${MUS[EXM[id].m]}, ${EQN[EXM[id].eq]}</small></span></button>`).join('') : '<p class="note">No alternatives with your equipment.</p>';
    h += `<button class="btn block mt" data-a="sclose">Cancel</button>`;
  } else if (s.type === 'pickw'){
    h = `<h2>Pick a workout</h2>${S.program.workouts.map((w, i) => `<button class="libitem" data-a="start" data-w="${i}"><span><b>${esc(wTitle(w))}</b><small>${wMuscles(w)}. About ${estMin(w)} min.</small></span>${i === S.program.next ? '<span class="flag">Next up</span>' : ''}</button>`).join('')}<button class="btn block mt" data-a="sclose">Cancel</button>`;
  } else if (s.type === 'summary'){
    h = `<h2 style="font-size:40px">Workout done</h2><div class="stats"><div class="stat"><b>${Math.round(s.dur / 60)}</b><span>Minutes</span></div><div class="stat"><b>${s.sets}</b><span>Sets</span></div><div class="stat"><b>${Math.round(s.vol)}</b><span>kg lifted</span></div></div>`;
    if (s.prs.length) h += `<h3>New personal bests</h3><ul>${s.prs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    h += `<h3 class="mt">Earned for next time</h3>`;
    h += s.ups.length ? `<ul>${s.ups.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="note">No weight jumps yet. Next time, beat your reps and they’ll come.</p>`;
    h += `<button class="btn primary block mt" data-a="sclose">Close</button>`;
  } else if (s.type === 'export'){
    h = `<h2>Back up</h2><p class="small muted">Copy this text and keep it somewhere safe, like a note or an email to yourself. Paste it into Restore to get everything back.</p><textarea class="t" id="exbox" readonly>${esc(JSON.stringify(S))}</textarea><div class="row mt"><button class="btn primary" data-a="copyex">Copy backup</button><button class="btn" data-a="sclose">Close</button></div>`;
  } else if (s.type === 'import'){
    h = `<h2>Restore</h2><p class="small muted">Paste a backup below. This replaces everything currently in Spotter.</p><textarea class="t" id="imbox" placeholder="Paste backup here"></textarea><div class="row mt"><button class="btn ghost" data-a="sclose">Cancel</button><button class="btn primary" data-a="doimport">Restore backup</button></div>`;
  } else if (s.type === 'ftarget'){
    const t = foodTarget(), a = foodAuto();
    h = `<h2>Daily target</h2><p class="small muted">Worked out from your profile: ${a.kcal} kcal and ${a.p} g protein.</p><div class="g2"><label class="f"><span>Calories (kcal)</span><input class="t" id="tk" inputmode="numeric" value="${t.kcal}"></label><label class="f"><span>Protein (g)</span><input class="t" id="tp" inputmode="numeric" value="${t.p}"></label></div><div class="row mt"><button class="btn ghost" data-a="ftauto">Use calculated</button><button class="btn primary" data-a="ftsave">Save target</button></div>`;
  }
  root.innerHTML = `<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${h}</div></div>`;
}

/* ---------- workout actions ---------- */
let wake = null;
async function requestWake(){ try { if ('wakeLock' in navigator && S.active && !wake){ wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch(e) { wake = null; } }
function releaseWake(){ try { if (wake) wake.release(); } catch(e) {} wake = null; }
function makeEx(exId, slot){ return {ex:exId, rep:slot.rep, rest:slot.rest, role:slot.role, p:slot.p, sets:Array.from({length:isDeload() ? Math.max(1, Math.ceil(slot.sets / 2)) : slot.sets}, () => ({w:'', r:'', done:false}))}; }
function startWorkout(wi){
  nat('askNotify');
  const w = S.program.workouts[wi]; if (!w || !w.slots.length) return;
  S.active = {wi, name:wTitle(w), k:w.k, start:Date.now(), wu:warmupFor(w.k).map(id => ({id, done:false})), ex:w.slots.map(s => makeEx(s.ex, s))};
  autoRamp(S.active);
  UI.wuOpen = false; UI.sheet = null; S.flow = {mode:'idle'}; renderSheet();
  save(); if (wantAwake()) requestWake(); UI.tab = 'today'; render(); window.scrollTo(0, 0);
}
function startRest(sec){ S.flow = {mode:'rest', end:Date.now() + sec * 1000, total:sec}; save(); renderCoach(); nat('scheduleRest', String(S.flow.end), restNextText()); }
function stopRest(){ S.flow = {mode:'idle'}; save(); renderCoach(); nat('cancelRest'); }
// No sound: the panel turns green and says "Start next set". Optional vibration only.
function restDone(){ if (S.settings.vibrate && navigator.vibrate) try { navigator.vibrate([200, 100, 200]); } catch(e) {} }
function pending(){
  const a = S.active; if (!a) return null;
  for (let ei = 0; ei < a.ex.length; ei++){ const si = a.ex[ei].sets.findIndex(s => !s.done); if (si >= 0) return {ei, si}; }
  return null;
}
function nextAfter(ei, si){
  const a = S.active;
  for (let e = 0; e < a.ex.length; e++) for (let k = 0; k < a.ex[e].sets.length; k++) if ((e !== ei || k !== si) && !a.ex[e].sets[k].done) return true;
  return false;
}
function setInfo(ei, si){
  const x = S.active.ex[ei], e = EXM[x.ex], t = target(x.ex, si, x.rep), bw = isBW(e);
  const w = bw ? (t.w > 0 ? `+${wfmt(t.w)}` : 'Bodyweight') : e.eq === 'assist' ? `${wfmt(t.w)} help` : `${wfmt(t.w)}`;
  const r = t.rr ? `${x.rep[0]}–${x.rep[1]}` : String(t.r);
  return {x, e, t, label:`${w} × ${r} ${e.k === 't' ? 'seconds' : 'reps'}`, of:`Set ${si + 1} of ${x.sets.length}`};
}
function stepper(k, label, v){
  return `<div class="stp"><span class="c-sub">${label}</span><div class="stp-row"><button data-a="fstep" data-k="${k}" data-d="-1" aria-label="${label} down">−</button><input class="stp-in" inputmode="decimal" data-in="cstep" data-k="${k}" value="${esc(v)}" aria-label="${label}, type a number"><button data-a="fstep" data-k="${k}" data-d="1" aria-label="${label} up">+</button></div></div>`;
}
function renderCoach(){
  const c = $('#coach');
  if (!S.active || UI.wiz){ c.hidden = true; document.body.classList.remove('coaching'); return; }
  c.hidden = false; document.body.classList.add('coaching');
  const f = S.flow || {mode:'idle'}; let h = ''; c.className = '';
  if (f.mode === 'set'){
    const i = setInfo(f.ei, f.si); c.className = 'live';
    h = `<div class="c-main"><span class="c-sub">${esc(i.e.n)}, ${i.of}</span><span class="c-big" id="c-time">0:00</span><span class="c-sub">Target: ${i.label}</span></div><button class="c-btn stop" data-a="cstop">Stop</button>`;
  } else if (f.mode === 'log'){
    const i = setInfo(f.ei, f.si), bw = isBW(i.e);
    const more = nextAfter(f.ei, f.si);
    h = `<div class="c-log"><span class="c-name">${esc(i.e.n)}, ${i.of}</span><span class="c-sub" style="display:block">${f.secs ? `That set took ${mmss(f.secs)}. ` : ''}Tap a number to type it, like 4.8 ${U()}.</span><div class="c-steps">${stepper('w', bw ? 'Extra ' + U() : i.e.eq === 'assist' ? 'Help ' + U() : U(), wNum(f.w))}${stepper('r', i.e.k === 't' ? 'Seconds' : 'Reps', f.r)}</div>`
      + `<button class="c-btn wide" data-a="csave">${more ? `Save and start rest timer, ${restLabel(setRest(i.x, f.si))}` : 'Save last set'}</button></div>`;
  } else if (f.mode === 'rest'){
    const p = pending(); const nx = p ? setTag(p.ei, p.si) : '';
    h = `<div class="c-main"><span class="c-sub">Rest</span><span class="c-big" id="c-time">0:00</span><span class="c-sub">Next: ${esc(nx)}</span></div><div class="c-side"><button data-a="rest" data-d="-15" aria-label="15 seconds less">−15</button><button data-a="rest" data-d="15" aria-label="15 seconds more">+15</button><button data-a="restskip">Skip</button></div><span id="c-p"></span>`;
  } else {
    const p = pending();
    if (!p) h = `<div class="c-main"><span class="c-big sm">All sets done</span><span class="c-sub">Save your workout.</span></div><button class="c-btn" data-a="finish">Finish</button>`;
    else {
      const i = setInfo(p.ei, p.si); if (f.mode === 'ready') c.className = 'ready';
      h = `<div class="c-main">${f.mode === 'ready' ? '<span class="c-big sm">Start next set</span>' : `<span class="c-sub">${i.of}</span>`}<span class="c-name">${esc(i.e.n)}</span><span class="c-sub">${i.label}</span></div><button class="c-btn" data-a="cstart" data-e="${p.ei}" data-s="${p.si}">Start set</button>`;
    }
  }
  c.innerHTML = h; tickCoach();
}
function tickCoach(){
  const f = S.flow; if (!f || !S.active) return;
  const el = document.getElementById('c-time');
  if (f.mode === 'set'){ if (el) el.textContent = mmss(Math.floor((Date.now() - f.t0) / 1000)); }
  else if (f.mode === 'rest'){
    const left = Math.max(0, Math.ceil((f.end - Date.now()) / 1000));
    if (el) el.textContent = mmss(left);
    const pb = document.getElementById('c-p'); if (pb) pb.style.width = `${Math.min(100, (1 - left / f.total) * 100)}%`;
    if (left === 0){ S.flow = {mode:'ready'}; save(); restDone(); renderCoach(); nat('cancelRest'); }
  }
}
function finishWorkout(){
  const a = S.active; const lvBefore = levelInfo().lv;
  const done = a.ex.map(x => ({ex:x.ex, rep:x.rep, all:x.sets.filter(isWorkSet).map(s => s.done ? {w:num(s.w), r:num(s.r), ...(s.rir != null ? {rir:s.rir} : {})} : null), extra:x.sets.filter(s => !isWorkSet(s) && s.done).map(s => ({w:num(s.w), r:num(s.r), k:s.kind}))})).filter(x => x.all.some(Boolean));
  if (!done.length){ confirmSheet('No working sets are logged yet. Discard this workout?', 'Discard workout', () => { S.active = null; S.flow = null; nat('cancelRest'); releaseWake(); save(); render(); }); return; }
  const prs = [], ups = []; let vol = 0, sets = 0;
  done.forEach(x => {
    const e = EXM[x.ex]; const ds = x.all.filter(Boolean);
    const prev = bestEver(x.ex), now = bestScore(x.ex, ds);
    if (!isDeload() && prev > 0 && now > prev + .01) prs.push(e.n);
    ds.forEach(s => { sets++; if (!isBW(e) && e.eq !== 'assist') vol += s.w * s.r; });
    const old = S.lastSets[x.ex] || [];
    if (!isDeload()) S.lastSets[x.ex] = x.all.map((s, i) => s || old[i] || ds[ds.length - 1]);
    if (!isDeload()) x.all.forEach((s, i) => { if (!s) return; const t = target(x.ex, i, x.rep); if (t.st === 'up') ups.push(isBW(e) ? (harderOf(x.ex) ? `${e.n}, set ${i + 1}: top of the range. Ready for ${EXM[harderOf(x.ex)].n}: swap it in from the exercise menu.` : `${e.n}, set ${i + 1}: top of the range. Hold a dumbbell or slow the reps down.`) : e.eq === 'assist' ? `${e.n}, set ${i + 1}: ${wfmt(t.w)} of help` : `${e.n}, set ${i + 1}: ${wfmt(t.w)}`); });
  });
  const dur = Math.round((Date.now() - a.start) / 1000);
  S.sessions.unshift({id:'s' + Date.now(), date:dkey(), name:a.name, wi:a.wi, dur, prs:prs.length, t:a.start, ...(isDeload() ? {deload:true} : {}), ex:done.map(x => ({ex:x.ex, rep:x.rep, sets:x.all.filter(Boolean), ...(x.extra.length ? {warm:x.extra} : {})}))});
  if (!a.xday) S.program.next = (a.wi + 1) % S.program.workouts.length; // an extra day doesn't move your plan along
  S.active = null; S.flow = null; nat('cancelRest'); releaseWake();
  run('finish', S.sessions[0], a);
  save(); render(); window.scrollTo(0, 0);
  autoBackup(true);
  openSheet({type:'summary', dur, sets, vol, prs, ups, xp:50 + sets * 10 + prs.length * 25, lvB:lvBefore, lvA:levelInfo().lv});
}

/* ---------- actions ---------- */
const ACT = {
  tab: t => { if (UI.tab === 'photos' && t.dataset.t !== 'photos') lockVault(); if (t.dataset.t !== UI.tab) UI.subFrom = UI.tab; UI.tab = t.dataset.t; render(); window.scrollTo(0, 0); },
  start: t => startWorkout(+t.dataset.w),
  pickw: () => openSheet({type:'pickw'}),
  wutoggle: () => { UI.wuOpen = !UI.wuOpen; render(); },
  wupast: () => { S.active.wuPast = true; save(); render(); window.scrollTo(0, 0); },
  prev: () => { UI.prev = !UI.prev; render(); },
  bwedit: () => { UI.bwEdit = true; render(); const i = $('#bwin'); if (i) i.focus(); },
  notesave: () => { const v = $('#notein').value.trim(); if (!v){ toast('Type a note first.'); return; } S.notes.unshift({t:v, d:Date.now()}); save(); render(); toast('Note saved'); },
  notedel: t => confirmSheet('Delete this note?', 'Delete note', () => { S.notes.splice(+t.dataset.i, 1); save(); render(); }),
  wu: t => { const x = S.active.wu[+t.dataset.i]; x.done = !x.done; save(); render(); },
  set: t => {
    const ei = +t.dataset.e, si = +t.dataset.s; const x = S.active.ex[ei]; const st = x.sets[si];
    if (st.done){ st.done = false; save(); render(); return; }
    const tg = target(x.ex, si, x.rep);
    if (String(st.w).trim() === '') st.w = fmtKg(tg.w);
    if (String(st.r).trim() === '') st.r = String(tg.r);
    st.done = true; save(); render();
    if (pending()) startRest(x.rest); else stopRest();
  },
  addset: t => { const x = S.active.ex[+t.dataset.e]; x.sets.push({w:'', r:'', done:false}); save(); render(); },
  rmset: t => { const x = S.active.ex[+t.dataset.e]; if (x.sets.length > 1 && !x.sets[x.sets.length - 1].done) x.sets.pop(); save(); render(); },
  swap: t => { const ei = +t.dataset.e; const x = S.active.ex[ei]; openSheet({type:'swap', ctx:'active', ei, ex:x.ex, p:x.p}); },
  pswap: t => { const wi = +t.dataset.w, si = +t.dataset.s; const s = S.program.workouts[wi].slots[si]; openSheet({type:'swap', ctx:'plan', wi, si, ex:s.ex, p:s.p}); },
  swapkeep: () => { UI.swapKeep = !UI.swapKeep; renderSheet(); },
  doswap: t => {
    const id = t.dataset.id, s = UI.sheet, e = EXM[id];
    const applySlot = slot => { slot.ex = id; slot.rep = repsFor(e, slot.role); slot.rest = restFor(e, slot.role); };
    if (s.ctx === 'active'){
      const x = S.active.ex[s.ei]; applySlot(x); x.sets.forEach(st => { st.w = ''; st.r = ''; st.done = false; });
      if (UI.swapKeep){ const w = S.program.workouts[S.active.wi]; const slot = w && w.slots.find(sl => sl.ex === s.ex && sl.p === s.p); if (slot) applySlot(slot); }
    } else applySlot(S.program.workouts[s.wi].slots[s.si]);
    save(); closeSheet(); render(); toast(`Swapped to ${e.n}`);
  },
  info: t => openSheet({type:'info', id:t.dataset.id}),
  finish: () => finishWorkout(),
  cancelw: () => confirmSheet('Cancel this workout? Nothing from it will be saved.', 'Cancel workout', () => { S.active = null; S.flow = null; nat('cancelRest'); releaseWake(); save(); render(); }),
  rest: t => { const f = S.flow; if (!f || f.mode !== 'rest') return; const d = num(t.dataset.d); f.end += d * 1000; f.total = Math.max(1, f.total + d); save(); tickCoach(); nat('scheduleRest', String(f.end), restNextText()); },
  cstart: t => { S.flow = {mode:'set', ei:+t.dataset.e, si:+t.dataset.s, t0:Date.now()}; save(); renderCoach(); },
  cstop: () => {
    const f = S.flow; const x = S.active.ex[f.ei], st = x.sets[f.si], t = target(x.ex, f.si, x.rep);
    S.flow = {mode:'log', ei:f.ei, si:f.si, secs:Math.floor((Date.now() - f.t0) / 1000), w:String(st.w).trim() !== '' ? num(st.w) : t.w, r:String(st.r).trim() !== '' ? num(st.r) : t.r};
    save(); renderCoach();
  },
  fstep: t => {
    const f = S.flow; const e = EXM[S.active.ex[f.ei].ex]; const d = +t.dataset.d;
    if (t.dataset.k === 'w'){ const st = isBW(e) ? P().dbStep : inc(e); f.w = Math.max(0, Math.round((f.w + d * st) * 100) / 100); }
    else f.r = Math.max(0, f.r + d * (e.k === 't' ? 5 : 1));
    save(); renderCoach();
  },
  csave: () => {
    const f = S.flow; const x = S.active.ex[f.ei], st = x.sets[f.si];
    st.w = fmtKg(f.w); st.r = String(f.r); st.done = true; S.flow = {mode:'idle'}; save(); render();
    if (pending()) startRest(x.rest); else renderCoach();
  },

  restskip: () => stopRest(),
  // plan
  autodays: () => { const p = P(); p.autoDays = !p.autoDays; if (p.autoDays) p.weekdays = [...AUTO[p.days]]; save(); render(); },
  wday: t => { const p = P(), d = +t.dataset.d; p.autoDays = false; p.weekdays = p.weekdays.includes(d) ? p.weekdays.filter(x => x !== d) : [...p.weekdays, d].sort(); save(); render(); },
  pday: t => { UI.planOpen = UI.planOpen === t.dataset.k ? null : t.dataset.k; render(); },
  wsize: t => {
    const p = P(), k = t.dataset.k, v = k === 'volume' ? t.dataset.v : k === 'setsMode' ? (t.dataset.v === 'auto' ? 'auto' : +t.dataset.v) : +t.dataset.v;
    if (p[k] === v || (k === 'maxEx' && (p.maxEx || 0) === v)) return;
    p[k] = v; buildProgram();
    if (S.active && !S.active.ex.some(x => x.sets.some(s => s.done))){
      const w = S.program.workouts[S.active.wi];
      if (w){ S.active.ex = w.slots.map(s => makeEx(s.ex, s)); S.active.name = wTitle(w); S.flow = {mode:'idle'}; }
    }
    save(); render(); toast('Plan updated');
  },
  setnext: t => { S.program.next = +t.dataset.w; save(); render(); toast('Done. That one is next up.'); },
  rebuild: () => confirmSheet('Rebuild your plan from your profile? Your history and weights are kept.', 'Rebuild plan', () => { buildProgram(); render(); toast('Plan rebuilt'); }, false),
  // library
  grp: t => { UI.g = t.dataset.g; render(); },
  // progress
  bwsave: () => {
    const v = toKg($('#bwin').value); if (!(v >= 30 && v <= 250)){ toast(`Enter your weight, between ${wfmt(30)} and ${wfmt(250)}.`); return; }
    const k = dkey(); S.bw = S.bw.filter(b => b.d !== k); S.bw.push({d:k, kg:v}); P().weight = v; UI.bwEdit = false; save(); render(); toast('Weight saved');
  },
  delsess: t => { const i = +t.dataset.i; confirmSheet('Delete this workout from your history?', 'Delete workout', () => { S.sessions.splice(i, 1); save(); render(); }); },
  // food
  fday: t => { const cur = parseKey(UI.foodDate || dkey()); const n = addDays(cur, +t.dataset.d); if (dkey(n) > dkey()) return; UI.foodDate = dkey(n); render(); },
  fsave: () => { UI.fsave = !UI.fsave; render(); },
  fadd: () => {
    const name = $('#fn').value.trim(), kcal = num($('#fk').value), p = num($('#fp').value);
    if (!kcal && !p){ toast('Enter the calories, the protein, or both.'); return; }
    const k = UI.foodDate || dkey(); (S.food.log[k] = S.food.log[k] || []).push({name: name || 'Food', kcal, p});
    if (UI.fsave && name && !S.food.saved.some(f => f.name.toLowerCase() === name.toLowerCase())) S.food.saved.push({name, kcal, p});
    save(); render(); toast('Added');
  },
  fquick: t => { const f = S.food.saved[+t.dataset.i]; const k = UI.foodDate || dkey(); (S.food.log[k] = S.food.log[k] || []).push({...f}); save(); render(); toast(`Added ${f.name}`); },
  fsavedclear: () => confirmSheet('Clear your quick add list?', 'Clear list', () => { S.food.saved = []; save(); render(); }),
  fdel: t => { const k = UI.foodDate || dkey(); S.food.log[k].splice(+t.dataset.i, 1); save(); render(); },
  ftarget: () => openSheet({type:'ftarget'}),
  ftsave: () => { const kc = num($('#tk').value), p = num($('#tp').value); if (!(kc >= 800 && kc <= 8000)){ toast('Enter a calorie target between 800 and 8000.'); return; } S.food.target = {kcal:Math.round(kc), p:Math.round(p)}; save(); closeSheet(); render(); },
  ftauto: () => { S.food.target = null; save(); closeSheet(); render(); },
  // settings
  editprofile: () => startWizard(true),
  foodtoggle: () => { S.food.enabled = !S.food.enabled; save(); render(); },
  foodon: () => { S.food.enabled = true; save(); render(); toast('Food tracking is on'); },
  stoggle: t => { const k = t.dataset.k; S.settings[k] = !S.settings[k]; save(); render(); },
  theme: t => { S.settings.theme = t.dataset.k; save(); render(); },
  export: () => openSheet({type:'export'}),
  copyex: async () => {
    const box = $('#exbox');
    try { await navigator.clipboard.writeText(box.value); toast('Backup copied'); }
    catch(e) { box.focus(); box.select(); try { document.execCommand('copy'); toast('Backup copied'); } catch(err) { toast('Select the text and copy it by hand.'); } }
  },
  import: () => openSheet({type:'import'}),
  doimport: () => {
    try { const o = JSON.parse($('#imbox').value); if (!o || !o.profile || !Array.isArray(o.sessions)) throw 0; S = migrate(o); save(); closeSheet(); UI.tab = 'today'; render(); toast('Backup restored'); }
    catch(e) { toast('That isn’t a Spotter backup. Paste the whole text.'); }
  },
  reset: () => confirmSheet('Delete all your workouts, plan and settings from this phone? This can’t be undone.', 'Delete everything', () => { try { localStorage.removeItem(KEY); } catch(e) {} S = fresh(); UI.tab = 'today'; UI.wiz = null; render(); }),
  // sheets
  sclose: () => { closeSheet(); render(); },
  scrim: (t, ev) => { if (ev.target === t) closeSheet(); },
  sok: () => { const fn = UI.sheet.fn; closeSheet(); fn(); },
  // wizard
  wznext: () => {
    const err = wzValidate(); if (err){ toast(err); return; }
    if (WSTEPS[UI.wiz.i] === 'done'){ wzFinish(); return; }
    UI.wiz.i++; render(); window.scrollTo(0, 0);
  },
  wzback: () => { UI.wiz.i = Math.max(0, UI.wiz.i - 1); render(); window.scrollTo(0, 0); },
  wzcancel: () => { UI.wiz = null; render(); },
  wzset: t => { const d = UI.wiz.d; d[t.dataset.k] = t.dataset.n ? (isNaN(+t.dataset.v) ? t.dataset.v : +t.dataset.v) : t.dataset.v; if (t.dataset.k === 'days' && d.autoDays) d.weekdays = [...AUTO[d.days]]; render(); },
  wzmulti: t => {
    const d = UI.wiz.d, k = t.dataset.k, v = t.dataset.v;
    if (d[k].includes(v)) d[k] = d[k].filter(x => x !== v);
    else { if (k === 'focus' && d.focus.length >= 2){ toast('Pick up to two. Untick one first.'); return; } d[k] = [...d[k], v]; }
    render();
  },
  wzauto: () => { const d = UI.wiz.d; d.autoDays = !d.autoDays; if (d.autoDays) d.weekdays = [...AUTO[d.days]]; render(); },
  wzday: t => { const d = UI.wiz.d, x = +t.dataset.d; d.weekdays = d.weekdays.includes(x) ? d.weekdays.filter(y => y !== x) : [...d.weekdays, x]; render(); },
  wzeq: t => { const d = UI.wiz.d; d.equip[t.dataset.k] = !d.equip[t.dataset.k]; render(); },
  wzfood: t => { UI.wiz.food = t.dataset.v === '1'; render(); },
  wzlook: t => { const L = UI.wiz.look, k = t.dataset.k, v = t.dataset.v; L[k] = k === 'simple' ? v === 'true' : v; L.set = true;
    if (k === 'text' || k === 'theme'){ look().text = L.text; S.settings.theme = L.theme; applyTheme(); } render(); } // see the text size and colours right away
};
document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-a]'); if (!t) return;
  const fn = ACT[t.dataset.a]; if (fn) fn(t, ev);
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.dataset.in === 'w' || t.dataset.in === 'r'){ const st = S.active && S.active.ex[+t.dataset.e].sets[+t.dataset.s]; if (st){ st[t.dataset.in] = t.dataset.in === 'w' ? toKgStr(t.value) : t.value.replace(',', '.'); save(); } }
  else if (t.dataset.in === 'q'){ UI.q = t.value; const l = $('#liblist'); if (l) l.innerHTML = libList(); }
  else if (t.dataset.in === 'exnote'){ S.exNotes[t.dataset.id] = t.value.trim(); save(); }
  else if (t.dataset.wz){ const k = t.dataset.wz; UI.wiz.d[k] = k === 'name' || k === 'gymName' ? t.value : ['weight','dbMax','dbStep'].includes(k) ? toKg(t.value) : num(t.value); }
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.in === 'pex'){ UI.pex = t.value; render(); }
  else if (t.dataset.in === 'pf'){ const v = num(t.value); if (v > 0){ P()[t.dataset.k] = v; save(); toast('Saved'); } else { toast('Enter a number above 0.'); render(); } }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && UI.sheet) closeSheet(); });
