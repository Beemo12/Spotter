'use strict';
/* ---------- sheet and action wiring ---------- */
const _openSheet = openSheet, _closeSheet = closeSheet;
openSheet = function(s){ stopCam(); _openSheet(s); if (s.type === 'scan') startScan(); if (s.type === 'cam') startPhotoCam(); updateSecure(); };
closeSheet = function(){ stopCam(); _closeSheet(); updateSecure(); };
function updateSecure(){ nat('setSecure', UI.tab === 'photos' || !!(UI.sheet && ['photo','compare','cam'].includes(UI.sheet.type))); }
Object.assign(SHEETS, {
  cardio: () => {
    const c = UI.cd, est = cardioKcal(c.type, c.int, c.min || 0);
    return `<h2>Log cardio</h2><div class="chips">${CARDIO.map(([k, l]) => `<button class="chip" aria-pressed="${c.type === k}" data-a="cdset" data-k="type" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="g2 mt"><label class="f"><span>Minutes</span><input class="t" inputmode="numeric" data-in="cd" data-k="min" value="${esc(c.min || '')}"></label><label class="f"><span>Distance in km (optional)</span><input class="t" inputmode="decimal" data-in="cd" data-k="km" value="${esc(c.km || '')}"></label></div>
      <p class="small muted">How hard was it?</p><div class="chips">${INTS.map(([k, l]) => `<button class="chip" aria-pressed="${c.int === k}" data-a="cdset" data-k="int" data-v="${k}">${l}</button>`).join('')}</div>
      <label class="f mt"><span>Calories burned (estimate, change it if your machine shows a number)</span><input class="t" inputmode="numeric" data-in="cd" data-k="kcal" placeholder="${est}" value="${esc(c.kcal || '')}"></label>
      <button class="btn primary block mt" data-a="cdsave">Save cardio</button>`;
  },
  calday: s => {
    const ss = S.sessions.filter(x => x.date === s.k), cs = (S.cardio || []).filter(x => x.date === s.k), bw = S.bw.find(b => b.d === s.k);
    let h = `<h2>${parseKey(s.k).toLocaleDateString(undefined, {weekday:'long', day:'numeric', month:'long'})}</h2>`;
    if (!ss.length && !cs.length) h += `<p class="note">Nothing logged this day.</p>`;
    ss.forEach(x => { h += `<div class="card"><h3>${esc(x.name)}</h3><p class="small muted">${x.ex.reduce((a, e) => a + e.sets.length, 0)} sets, ${Math.round(x.dur / 60)} min</p><ul class="small">${x.ex.map(e => EXM[e.ex] ? `<li>${esc(EXM[e.ex].n)}: ${setsText(EXM[e.ex], e.sets)}</li>` : '').join('')}</ul></div>`; });
    cs.forEach(c => { h += `<div class="card"><div class="spread"><h3>${cardioName(c.type)}</h3><button class="link" style="padding:0;min-height:30px" data-a="cddel" data-id="${c.id}">Delete</button></div><p class="small muted">${c.min} min${c.km ? `, ${fmtKg(c.km)} km` : ''}, ${INTS.find(i => i[0] === c.int)[1].toLowerCase()}, about ${c.kcal} kcal</p></div>`; });
    if (bw) h += `<p class="muted">Weight: ${wfmt(bw.kg)}</p>`;
    return h + `<button class="btn block mt" data-a="sclose">Close</button>`;
  },
  msave: s => `<h2>Save as a meal</h2><p class="muted small">Log all ${(S.food.log[UI.foodDate || dkey()] || []).filter(e => (e.meal || 'snack') === s.m).length} items again later with one tap.</p><label class="f"><span>Name</span><input class="t" id="mname" value="${esc('My ' + MEALS.find(x => x[0] === s.m)[1].toLowerCase())}"></label><button class="btn primary block mt" data-a="msavedo" data-m="${s.m}">Save meal</button>`,
  scan: () => `<h2>Scan a barcode</h2>${window.SPOTTER_IOS ? '' : '<div class="camwrap"><video id="scanvid" playsinline muted autoplay></video><div class="scanline"></div></div>'}<p class="small muted mt" id="scanst">Starting the camera…</p><div class="row"><input class="t" id="bcode" inputmode="numeric" placeholder="Or type the number"><button class="btn" data-a="bcodego" style="flex:none">Look up</button></div><button class="btn block mt" data-a="fmodeback">Back</button>`,
  pin: () => pinPad(UI.pin.mode === 'set' ? 'Choose a PIN' : UI.pin.mode === 'confirm' ? 'Type it again' : 'Enter your PIN', UI.pin.mode === 'unlock' ? 'Your progress photos are locked.' : '4 digits. You’ll need it to open your photos.') + (UI.pin.mode === 'unlock' ? `<button class="link" style="display:block;margin:10px auto 0" data-a="pinforgot">Forgot PIN?</button>` : '') + `<button class="btn block mt" data-a="sclose">Cancel</button>`,
  cam: () => `<h2>Take a photo</h2><div class="camwrap tall"><video id="camvid" playsinline muted autoplay></video><div class="countdown" id="camcd"></div></div><p class="small muted" id="camst"></p>
    <div class="chips mt">${['Front','Side','Back'].map(p => `<button class="chip" aria-pressed="${(UI.pose || 'Front') === p}" data-a="pose" data-v="${p}">${p}</button>`).join('')}</div>
    <div class="chips mt">${[[0,'No timer'],[3,'3 s timer'],[10,'10 s timer']].map(([v, l]) => `<button class="chip" aria-pressed="${(UI.camDelay || 0) === v}" data-a="camdelay" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="row mt"><button class="btn" data-a="camflip">Flip camera</button><button class="btn primary" data-a="camshot">Take photo</button></div><button class="link" style="display:block;margin:6px auto 0" data-a="sclose">Cancel</button>`,
  photo: s => `<div id="phview"><p class="note">Loading…</p></div><div class="row mt"><button class="btn danger" data-a="phdel" data-id="${s.id}">Delete</button><button class="btn" data-a="sclose">Close</button></div>`,
  compare: () => `<h2>Compare</h2><div class="cmp" id="cmpview"><p class="note">Loading…</p></div><button class="btn block mt" data-a="sclose">Close</button>`
});
// fill in sheets that load images asynchronously
const _renderSheet = renderSheet;
renderSheet = function(){
  _renderSheet();
  const s = UI.sheet; if (!s) return;
  if (s.type === 'photo') pAll().then(a => { const p = a.find(x => x.id === s.id), v = $('#phview'); if (p && v) v.innerHTML = `<img class="phfull" src="${p.full}" alt="${esc(p.pose)} photo"><p class="mt"><b>${parseKey(p.d).toLocaleDateString(undefined, {weekday:'short', day:'numeric', month:'long', year:'numeric'})}</b>, ${esc(p.pose)}, ${wfmt(p.kg)}</p>`; });
  if (s.type === 'compare') pAll().then(a => {
    const ps = s.ids.map(id => a.find(x => x.id === id)).filter(Boolean).sort((x, y) => x.id - y.id), v = $('#cmpview'); if (!v || ps.length < 2) return;
    const days = Math.round((parseKey(ps[1].d) - parseKey(ps[0].d)) / 864e5), diff = Math.round((ps[1].kg - ps[0].kg) * 10) / 10;
    v.innerHTML = ps.map(p => `<figure><img src="${p.full}" alt="${esc(p.pose)} photo from ${p.d}"><figcaption>${parseKey(p.d).toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'})}<br>${wfmt(p.kg)}</figcaption></figure>`).join('') + `<p class="note" style="grid-column:1/-1">${days} days apart, ${diff > 0 ? '+' : ''}${wfmt(diff)}.</p>`;
  });
};
async function pinDone(){
  const z = UI.pin;
  if (z.mode === 'set'){ z.first = z.val; z.val = ''; z.mode = 'confirm'; renderSheet(); return; }
  if (z.mode === 'confirm'){
    if (z.val !== z.first){ z.val = ''; z.first = ''; z.mode = 'set'; toast('The PINs didn’t match. Try again.'); renderSheet(); return; }
    const salt = Math.random().toString(36).slice(2); S.pin = {salt, h:await sha(salt + z.val)}; save();
    UI.vaultOpen = true; closeSheet(); UI.tab = 'photos'; render(); toast('PIN set'); return;
  }
  if (z.locked && Date.now() < z.locked){ z.val = ''; toast('Too many tries. Wait 30 seconds.'); renderSheet(); return; }
  if (await sha(S.pin.salt + z.val) === S.pin.h){ UI.vaultOpen = true; z.tries = 0; closeSheet(); UI.tab = 'photos'; render(); window.scrollTo(0, 0); return; }
  z.tries = (z.tries || 0) + 1; z.val = '';
  if (z.tries >= 5){ z.locked = Date.now() + 30000; z.tries = 0; toast('Too many tries. Wait 30 seconds.'); } else toast('Wrong PIN');
  renderSheet();
}
function lockVault(){ UI.vaultOpen = false; UI.cmp = null; if (UI.tab === 'photos') UI.tab = 'progress'; if (UI.sheet && ['photo','compare','cam'].includes(UI.sheet.type)) closeSheet(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && UI.vaultOpen){ lockVault(); render(); } });
Object.assign(ACT, {
  cardio: () => { UI.cd = {type:'treadmill', int:'mod', min:'', km:'', kcal:''}; openSheet({type:'cardio'}); },
  cdset: t => { UI.cd[t.dataset.k] = t.dataset.v; renderSheet(); },
  cdsave: () => {
    const c = UI.cd, min = num(c.min); if (!(min > 0)){ toast('Enter how many minutes.'); return; }
    S.cardio = [{id:'c' + Date.now(), date:dkey(), type:c.type, int:c.int, min:Math.round(min), km:num(c.km) || null, kcal:num(c.kcal) || cardioKcal(c.type, c.int, min)}, ...(S.cardio || [])];
    save(); closeSheet(); render(); toast(xpOn() ? `Cardio saved: +${20 + Math.min(60, Math.round(min))} XP` : 'Cardio saved');
  },
  cddel: t => confirmSheet('Delete this cardio session?', 'Delete', () => { S.cardio = (S.cardio || []).filter(c => c.id !== t.dataset.id); save(); render(); }),
  calnav: t => { const b = UI.calMonth ? parseKey(UI.calMonth) : new Date(); const n = new Date(b.getFullYear(), b.getMonth() + num(t.dataset.d), 1); UI.calMonth = dkey(n); render(); },
  calday: t => openSheet({type:'calday', k:t.dataset.k}),
  msave: t => openSheet({type:'msave', m:t.dataset.m}),
  msavedo: t => {
    const name = $('#mname').value.trim() || 'My meal', k = UI.foodDate || dkey();
    const items = (S.food.log[k] || []).filter(e => (e.meal || 'snack') === t.dataset.m).map(e => { const c = clone(e); delete c.meal; return c; });
    S.food.meals = [...(S.food.meals || []), {name, items}]; save(); closeSheet(); render(); toast(`Saved “${name}”`);
  },
  mlog: t => {
    const m = S.food.meals[+t.dataset.i], k = UI.foodDate || dkey();
    S.food.log[k] = [...(S.food.log[k] || []), ...m.items.map(e => ({...clone(e), meal:UI.fa.meal, t:Date.now()}))]; save(); closeSheet(); render(); toast(`Added ${m.name}`);
  },
  mdel: t => { const i = +t.dataset.i, n = S.food.meals[i].name; confirmSheet(`Delete the saved meal “${n}”?`, 'Delete', () => { S.food.meals.splice(i, 1); save(); }); },
  scan: () => { UI.scanCode = null; openSheet({type:'scan'}); },
  bcodego: () => { const c = ($('#bcode').value || '').replace(/\D/g, ''); if (c.length < 8){ toast('Barcodes have 8 to 13 digits.'); return; } onScanned(c); },
  fmodeback: () => { UI.fa.mode = 'search'; openSheet({type:'fadd'}); },
  vault: () => {
    if (!S.pin){ UI.pin = {mode:'set', val:''}; openSheet({type:'pin'}); }
    else if (!UI.vaultOpen){ UI.pin = {mode:'unlock', val:'', tries:(UI.pin && UI.pin.tries) || 0, locked:UI.pin && UI.pin.locked}; openSheet({type:'pin'}); }
    else { UI.tab = 'photos'; render(); window.scrollTo(0, 0); }
  },
  pinkey: t => {
    const z = UI.pin; if (t.dataset.k === '⌫') z.val = z.val.slice(0, -1); else if (z.val.length < 4) z.val += t.dataset.k;
    renderSheet(); if (z.val.length === 4) setTimeout(pinDone, 120);
  },
  pinforgot: () => confirmSheet('Forgot your PIN? The only way to reset it is to delete all your progress photos. Are you sure?', 'Delete photos and reset', async () => { await pClear(); S.pin = null; save(); UI.vaultOpen = false; render(); toast('Photos deleted. Set a new PIN.'); }),
  pinchange: () => { UI.pin = {mode:'set', val:''}; openSheet({type:'pin'}); },
  lock: () => { lockVault(); render(); },
  camopen: () => { if (window.SPOTTER_IOS){ const i = $('#photocam'); if (i) i.click(); return; } openSheet({type:'cam'}); },
  pose: t => { UI.pose = t.dataset.v; document.querySelectorAll('[data-a="pose"]').forEach(b => b.setAttribute('aria-pressed', b === t)); },
  camdelay: t => { UI.camDelay = +t.dataset.v; document.querySelectorAll('[data-a="camdelay"]').forEach(b => b.setAttribute('aria-pressed', b === t)); },
  camflip: () => { UI.facing = (UI.facing || 'user') === 'user' ? 'environment' : 'user'; startPhotoCam(); },
  camshot: () => {
    const v = $('#camvid'); if (!camStream || !v || !v.videoWidth){ toast('The camera isn’t ready. Try Gallery instead.'); return; }
    let left = UI.camDelay || 0; const cd = $('#camcd');
    const shoot = () => { clearInterval(camTimer); if (cd) cd.textContent = ''; savePhoto(v); };
    if (!left){ shoot(); return; }
    cd.textContent = left; camTimer = setInterval(() => { left--; if (left <= 0) shoot(); else cd.textContent = left; }, 1000);
  },
  photo: t => {
    const id = +t.dataset.id;
    if (UI.cmp){ UI.cmp = UI.cmp.includes(id) ? UI.cmp.filter(x => x !== id) : [...UI.cmp, id]; if (UI.cmp.length === 2){ const ids = UI.cmp; UI.cmp = null; render(); openSheet({type:'compare', ids}); } else render(); return; }
    openSheet({type:'photo', id});
  },
  phdel: t => confirmSheet('Delete this photo for good?', 'Delete photo', async () => { await pDel(+t.dataset.id); render(); }),
  cmpstart: () => { UI.cmp = []; render(); },
  cmpcancel: () => { UI.cmp = null; render(); },
  backupnow: () => { UI.manualBackup = true; autoBackup(true); },
  restorefile: () => { const i = $('#restorein'); if (i) i.click(); }
});
document.addEventListener('input', ev => { const t = ev.target; if (t.dataset.in === 'cd'){ UI.cd[t.dataset.k] = t.value; const ki = $('[data-in="cd"][data-k="kcal"]'); if (ki) ki.placeholder = cardioKcal(UI.cd.type, UI.cd.int, UI.cd.min || 0); } });
document.addEventListener('change', ev => {
  const t = ev.target;
  if ((t.id === 'photoin' || t.id === 'photocam') && t.files && t.files[0]){
    const url = URL.createObjectURL(t.files[0]); const img = new Image();
    img.onload = async () => { UI.pose = UI.pose || 'Front'; await savePhoto(img); URL.revokeObjectURL(url); };
    img.onerror = () => toast('Couldn’t read that photo.'); img.src = url; t.value = '';
  }
  if (t.id === 'restorein' && t.files && t.files[0]){
    const r = new FileReader();
    r.onload = () => { let o = null; try { o = JSON.parse(r.result); } catch(e) {} if (!o || !o.profile || !Array.isArray(o.sessions)){ toast('That file isn’t a Spotter backup.'); return; }
      confirmSheet(`Restore this backup? It replaces everything in Spotter now (${o.sessions.length} workouts in the file).`, 'Restore', () => { S = migrate(o); save(); UI.tab = 'today'; render(); toast('Backup restored'); }); };
    r.readAsText(t.files[0]); t.value = '';
  }
});
function dataSectionExtra(){
  let h = `<input type="file" id="restorein" accept="application/json" hidden>`;
  if (NATIVE) h += `<h2>Automatic backups</h2><div class="card"><p class="small muted">Spotter saves a backup to <b>Downloads/Spotter</b> once a day and after every workout. It keeps the last 7 days. Progress photos aren’t included, to keep them private.</p><p class="small">Last backup: ${S.lastBackup ? (S.lastBackup === dkey() ? 'today' : parseKey(S.lastBackup).toLocaleDateString()) : 'not yet'}</p><div class="row mt"><button class="btn" data-a="backupnow">Back up now</button><button class="btn" data-a="restorefile">Restore a file</button></div></div>`;
  else h += `<p class="note">You can also restore from a backup file: <button class="link" data-a="restorefile">choose a file</button>.</p>`;
  return h;
}

/* ---------- swapping, with a warning for a different muscle ---------- */
function applySwap(s, id){
  const e = EXM[id], diff = MG(s.ex) !== MG(e.id);
  const applySlot = slot => { slot.ex = id; slot.rep = repsFor(e, slot.role); slot.rest = restFor(e, slot.role); if (diff){ slot.p = 'custom'; slot.f = false; } };
  if (s.ctx === 'active'){
    const x = S.active.ex[s.ei]; applySlot(x); x.sets.forEach(st => { st.w = ''; st.r = ''; st.done = false; });
    if (UI.swapKeep){ const w = S.program.workouts[S.active.wi]; const slot = w && w.slots.find(sl => sl.ex === s.ex && sl.p === s.p); if (slot) applySlot(slot); }
  } else applySlot(S.program.workouts[s.wi].slots[s.si]);
  save(); closeSheet(); render(); toast(`Swapped to ${e.n}`);
}
const swapRow = id => `<button class="libitem" data-a="swappick" data-id="${id}"><span><b>${esc(EXM[id].n)}</b><small>${MUS[EXM[id].m]}, ${EQN[EXM[id].eq]}</small></span></button>`;
Object.assign(SHEETS, {
  swap: s => {
    const cur = EXM[s.ex], g = MG(cur.id), mode = UI.swapMode || 'same';
    let h = `<h2>Swap ${esc(cur.n)}</h2><div class="chips"><button class="chip" aria-pressed="${mode === 'same'}" data-a="swapmode" data-v="same">Same muscle: ${GN(g).toLowerCase()}</button><button class="chip" aria-pressed="${mode === 'other'}" data-a="swapmode" data-v="other">Different muscle</button></div>`;
    if (s.ctx === 'active') h += `<div class="tog"><span>Also change it in my plan</span>${sw(UI.swapKeep, 'swapkeep')}</div>`;
    if (s.ctx === 'plan' || s.ctx === 'active') h += `<div class="tog"><span>Never give me ${esc(cur.n)} again<small>Swaps it in every workout, and Spotter won’t pick it any more</small></span>${sw(!!UI.swapNever, 'swapnever')}</div>`;
    if (mode === 'same'){
      const alts = altsFor(s.ex, s.p);
      h += alts.length ? alts.map(swapRow).join('') : '<p class="note">No other exercises for this muscle with your equipment.</p>';
    } else {
      const og = UI.swapGroup;
      h += `<p class="small muted mt">Which muscle do you want to train instead?</p><div class="chips mt">${SUB_ORDER.filter(x => x !== g).map(x => `<button class="chip" aria-pressed="${og === x}" data-a="swapgroup" data-v="${x}">${GN(x)}</button>`).join('')}</div>`;
      if (og){ const list = EXL.filter(e => okEx(e) && MG(e.id) === og && e.id !== s.ex).map(e => e.id); h += `<div class="mt">${list.map(swapRow).join('') || '<p class="note">No exercises for this muscle with your equipment.</p>'}</div>`; }
    }
    return h + `<button class="btn block mt" data-a="sclose">Cancel</button>`;
  },
  swapwarn: () => {
    const {ctx, id} = UI.swapPending, oldE = EXM[ctx.ex], newE = EXM[id];
    const from = MG(oldE.id), to = MG(newE.id), inPlan = ctx.ctx === 'plan' || UI.swapKeep;
    const cov = weekCover(S.program.workouts), w = S.program.workouts[ctx.ctx === 'plan' ? ctx.wi : S.active.wi];
    const pts = []; const left = (cov[from] || 0) - (inPlan ? 1 : 0);
    const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
    if (inPlan){
      if (left <= 0) pts.push(`<b>Your ${GN(from).toLowerCase()} won’t be trained at all</b> in your week anymore. Muscles you don’t train don’t grow, and slowly get weaker.`);
      else if (left === 1) pts.push(`Your ${GN(from).toLowerCase()} get trained only once a week instead of twice. Muscles tend to grow best when you train them about twice a week.`);
      else pts.push(`Your ${GN(from).toLowerCase()} get trained ${times(left)} a week instead of ${times(left + 1)}.`);
    }
    else pts.push(`Your ${GN(from).toLowerCase()} miss out today, so they get one less workout this week.`);
    const tN = cov[to] || 0;
    if (tN >= 2) pts.push(`Your ${GN(to).toLowerCase()} are already trained ${times(tN)} a week. Extra work for a muscle that already gets plenty adds fatigue without much extra growth.`);
    const legs = ['quads','hamstrings','glutes','calves'];
    if (w && ((['upper','push','pull','arms'].includes(w.k) && legs.includes(to)) || (w.k === 'lower' && !legs.includes(to) && to !== 'core'))) pts.push(`${wTitle(w)} days are meant for other muscles. A ${GN(to).toLowerCase()} exercise fits better on another day of your week.`);
    pts.push('Spotter plans your week so every muscle gets enough work. Swapping for the same muscle keeps that balance.');
    return `<h2>Are you sure?</h2><p>You’re swapping <b>${esc(oldE.n)}</b> (${GN(from).toLowerCase()}) for <b>${esc(newE.n)}</b> (${GN(to).toLowerCase()}). That’s not ideal, because:</p><ul>${pts.map(p => `<li>${p}</li>`).join('')}</ul><button class="btn primary block mt" data-a="swapback">Pick a ${GN(from).toLowerCase()} exercise instead</button><button class="btn danger block mt" data-a="swapconfirm">Swap anyway</button>`;
  },
  weigh: () => {
    const today = S.bw.find(b => b.d === dkey());
    return `<h2>Today’s weight</h2><div class="row"><input class="t" id="bwin" inputmode="decimal" placeholder="${wNum(P().weight)}" value="${today ? wNum(today.kg) : ''}" aria-label="Weight in ${U()}"><button class="btn primary" data-a="weighsave" style="flex:none">Save</button></div><p class="note">Weigh yourself in the morning, after the toilet and before eating, for the most reliable trend.</p>`;
  }
});
Object.assign(ACT, {
  swap: t => { const ei = +t.dataset.e, x = S.active.ex[ei]; UI.swapMode = 'same'; UI.swapGroup = null; openSheet({type:'swap', ctx:'active', ei, ex:x.ex, p:x.p}); },
  pswapdo: t => { const wi = +t.dataset.w, si = +t.dataset.s, s = S.program.workouts[wi].slots[si]; UI.swapMode = 'same'; UI.swapGroup = null; openSheet({type:'swap', ctx:'plan', wi, si, ex:s.ex, p:s.p}); },
  swapmode: t => { UI.swapMode = t.dataset.v; renderSheet(); },
  swapgroup: t => { UI.swapGroup = t.dataset.v; renderSheet(); },
  swappick: t => {
    const s = UI.sheet, id = t.dataset.id;
    if (MG(s.ex) === MG(id)){ applySwap(s, id); return; }
    UI.swapPending = {ctx:s, id}; openSheet({type:'swapwarn'});
  },
  swapconfirm: () => { const p = UI.swapPending; UI.swapPending = null; applySwap(p.ctx, p.id); },
  swapback: () => { const p = UI.swapPending; UI.swapPending = null; UI.swapMode = 'same'; openSheet(p.ctx); },
  weigh: () => openSheet({type:'weigh'}),
  weighsave: () => { const v = toKg($('#bwin').value); if (!(v >= 30 && v <= 250)){ toast(`Enter your weight, between ${wfmt(30)} and ${wfmt(250)}.`); return; } closeSheet(); const k = dkey(); S.bw = S.bw.filter(b => b.d !== k); S.bw.push({d:k, kg:v}); P().weight = v; save(); render(); toast('Weight saved'); }
});
