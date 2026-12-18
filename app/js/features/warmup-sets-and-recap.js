'use strict';
/* ---------- warm-up and test sets (they don't count toward progress) ---------- */
const kindOf = s => s.kind || 'work';
const isWorkSet = s => kindOf(s) === 'work';
function workIdx(x, si){ let n = 0; for (let i = 0; i < si; i++) if (isWorkSet(x.sets[i])) n++; return n; }
function workCount(x){ return x.sets.filter(isWorkSet).length; }
const WARM_STEPS = [[.5, 10], [.75, 5], [.9, 2]];
/* Warm-up sets go on the first heavy lift of the workout only: 2 lighter sets (3 when the working sets are 6 reps
   or fewer). After that your body is warm, so the exercises that follow start straight with their working sets. */
function firstHeavy(a){ return a.ex.findIndex(x => x.role === 'main' && EXM[x.ex] && !isBW(EXM[x.ex]) && EXM[x.ex].eq !== 'assist'); }
function autoRamp(a){
  if (!a || P().ramp === false || S.settings.noSuggest) return; // suggestions off: you pick every weight yourself
  const ei = firstHeavy(a); if (ei < 0) return;
  const x = a.ex[ei], e = EXM[x.ex], t0 = target(x.ex, 0, x.rep);
  if (!(t0.w > inc(e) * 2) || x.sets.some(s => kindOf(s) === 'warm')) return; // too light to need it, or already there
  const n = x.rep && x.rep[1] <= 6 ? 3 : 2;
  x.sets.unshift(...Array.from({length:n}, () => ({w:'', r:'', done:false, kind:'warm'})));
}
function setTarget(x, si){
  const s = x.sets[si], k = kindOf(s);
  if (k === 'work') return target(x.ex, workIdx(x, si), x.rep);
  const e = EXM[x.ex], t0 = target(x.ex, 0, x.rep), st = inc(e);
  if (k === 'warm'){
    const n = x.sets.slice(0, si).filter(z => kindOf(z) === 'warm').length, [f, r] = WARM_STEPS[Math.min(n, 2)];
    return {w:isBW(e) ? 0 : Math.max(0, roundTo(t0.w * f, st)), r, st:'warm', msg:'Warm-up set: doesn’t count toward your progress'};
  }
  return {w:null, r:null, st:'test', msg:'Test set: you choose the weight to check, it doesn’t count'};
}
function setTag(ei, si){ const x = S.active.ex[ei], k = kindOf(x.sets[si]); return `${EXM[x.ex].n}, ${k === 'warm' ? 'warm-up set' : k === 'test' ? 'test set' : 'set ' + (workIdx(x, si) + 1)}`; }
function setRest(x, si){ const k = kindOf(x.sets[si]); return k === 'warm' ? 60 : k === 'test' ? 90 : x.rest; }
// After a test set: if you tested a different weight than planned, offer to use it for today's working sets.
function afterTest(x, si){
  const tw = num(x.sets[si].w), plan = target(x.ex, 0, x.rep).w;
  const open = x.sets.filter(z => isWorkSet(z) && !z.done);
  if (!open.length || isBW(EXM[x.ex]) || Math.abs(tw - plan) < 0.01){ toast('Test set logged. It doesn’t count toward your progress.'); return; }
  UI.testApply = {ei:S.active.ex.indexOf(x), w:tw, plan}; openSheet({type:'testapply'});
}
SHEETS.testapply = () => { const z = UI.testApply; return `<h2>Use ${wfmt(z.w)} today?</h2><p class="muted">Your plan says ${wfmt(z.plan)} for your working sets. You tested ${wfmt(z.w)}.</p><button class="btn primary block mt" data-a="testuse">Yes, use ${wfmt(z.w)} for my working sets</button><button class="btn block mt" data-a="sclose">No, keep ${wfmt(z.plan)}</button>`; };
ACT.testuse = () => { const z = UI.testApply, x = S.active.ex[z.ei]; x.sets.forEach(st => { if (isWorkSet(st) && !st.done) st.w = fmtKg(z.w); }); save(); closeSheet(); render(); toast(`Working sets set to ${wfmt(z.w)}`); };
setInfo = function(ei, si){
  const x = S.active.ex[ei], e = EXM[x.ex], k = kindOf(x.sets[si]), t = setTarget(x, si), bw = isBW(e);
  const w = bw ? (t.w > 0 ? `+${wfmt(t.w)}` : 'Bodyweight') : e.eq === 'assist' ? `${wfmt(t.w)} help` : `${wfmt(t.w)}`;
  const r = t.rr ? `${x.rep[0]}–${x.rep[1]}` : String(t.r);
  const of = k === 'warm' ? 'Warm-up set, doesn’t count' : k === 'test' ? 'Test set: is this weight right?' : `Set ${workIdx(x, si) + 1} of ${workCount(x)}`;
  return {x, e, t, label:k === 'test' ? (String(x.sets[si].w).trim() !== '' ? `${wfmt(x.sets[si].w)}, your choice` : 'You choose the weight to check') : `${w} × ${r} ${e.k === 't' ? 'seconds' : 'reps'}`, of};
};
SHEETS.setkind = s => {
  const x = S.active.ex[s.ei], k = kindOf(x.sets[s.si]);
  const opt = (v, title, sub) => `<button class="opt" aria-pressed="${k === v}" data-a="setkindset" data-v="${v}"><b>${title}</b><span>${sub}</span></button>`;
  return `<h2>What kind of set?</h2>${opt('work', 'Working set', 'A real, hard set. Counts for your progress, records and XP.')}${opt('warm', 'Warm-up set', 'A lighter set to get ready. Doesn’t count.')}${opt('drop', 'Drop set', 'About 20% lighter straight after a set, as many reps as you can. Doesn’t change your progress.')}${opt('rp', 'Rest-pause set', '15 seconds rest, then as many reps as you can with the same weight. Doesn’t change your progress.')}${opt('test', 'Test set', 'You pick a weight to check before your working sets. Doesn’t count.')}${x.sets.length > 1 ? `<button class="btn danger block mt" data-a="setdel">Delete this set</button>` : ''}<button class="btn block mt" data-a="sclose">Cancel</button>`;
};
Object.assign(ACT, {
  set: t => {
    const ei = +t.dataset.e, si = +t.dataset.s, x = S.active.ex[ei], st = x.sets[si];
    if (st.done){ st.done = false; save(); render(); return; }
    const tg = setTarget(x, si);
    if (kindOf(st) === 'test' && (String(st.w).trim() === '' || String(st.r).trim() === '')){ toast('Type the weight and reps you tested first.'); return; }
    if (String(st.w).trim() === '') st.w = fmtKg(tg.w);
    if (String(st.r).trim() === '') st.r = String(tg.r);
    st.done = true; save(); render();
    if (pending() && S.settings.autoRest !== false) startRest(setRest(x, si)); else stopRest();
    if (kindOf(st) === 'test') afterTest(x, si);
  },
  cstop: () => {
    const f = S.flow, x = S.active.ex[f.ei], st = x.sets[f.si], t = setTarget(x, f.si);
    S.flow = {mode:'log', ei:f.ei, si:f.si, secs:Math.floor((Date.now() - f.t0) / 1000), w:String(st.w).trim() !== '' ? num(st.w) : (t.w == null ? 0 : t.w), r:String(st.r).trim() !== '' ? num(st.r) : (t.r == null ? 0 : t.r)};
    save(); renderCoach();
  },
  csave: () => {
    const f = S.flow, x = S.active.ex[f.ei], st = x.sets[f.si];
    if (kindOf(st) === 'test' && !(num(f.r) > 0)){ toast('Type the weight and reps you tested first.'); return; }
    st.w = fmtKg(f.w); st.r = String(f.r); st.done = true; S.flow = {mode:'idle'}; save(); render();
    if (pending() && S.settings.autoRest !== false) startRest(setRest(x, f.si)); else renderCoach();
    if (kindOf(st) === 'test') afterTest(x, f.si);
  },
  setkind: t => openSheet({type:'setkind', ei:+t.dataset.e, si:+t.dataset.s}),
  setkindset: t => { const s = UI.sheet, st = S.active.ex[s.ei].sets[s.si]; if (t.dataset.v === 'work') delete st.kind; else st.kind = t.dataset.v; save(); closeSheet(); render(); },
  setdel: () => { const s = UI.sheet, x = S.active.ex[s.ei]; x.sets.splice(s.si, 1); S.flow = {mode:'idle'}; save(); closeSheet(); render(); toast('Set deleted'); },
  addwarm: t => { const x = S.active.ex[+t.dataset.e], pos = x.sets.findIndex(isWorkSet); x.sets.splice(pos < 0 ? x.sets.length : pos, 0, {w:'', r:'', done:false, kind:'warm'}); save(); render(); },
  addramp: t => { const x = S.active.ex[+t.dataset.e], pos = x.sets.findIndex(isWorkSet); x.sets.splice(pos < 0 ? 0 : pos, 0, {w:'', r:'', done:false, kind:'warm'}, {w:'', r:'', done:false, kind:'warm'}); save(); render(); toast('2 warm-up sets added'); }
});

/* ---------- weekly wrapped: deep stats ---------- */
function weekDeep(wk){
  const from = wk, to = dkey(addDays(parseKey(wk), 6));
  const best = {}, last = {}, comps = [], prs = [], mus = {}, exSets = {};
  let vol = 0, mins = 0, sets = 0;
  SUB_ORDER.forEach(g => mus[g] = 0);
  [...S.sessions].reverse().forEach(s => {
    const inW = s.date >= from && s.date <= to;
    if (s.deload){
      if (inW){ s.ex.forEach(x => { const e = EXM[x.ex]; if (!e) return; x.sets.forEach(st => { sets++; if (!isBW(e) && e.eq !== 'assist') vol += num(st.w) * num(st.r); }); setW(e.id).forEach(([g, w]) => { mus[g] = (mus[g] || 0) + w * x.sets.length; }); }); mins += Math.round(s.dur / 60); }
      return;
    }
    s.ex.forEach(x => {
      const e = EXM[x.ex]; if (!e) return;
      const sc = bestScore(x.ex, x.sets);
      if (inW){
        const prev = last[x.ex];
        const rows = x.sets.map((st, i) => {
          const p = prev && prev[i];
          if (!p) return {now:st, prev:null, st:'new'};
          const w = num(st.w), r = num(st.r), pw = num(p.w), pr = num(p.r), eqW = Math.abs(w - pw) < 0.001;
          const stt = (w > pw + 0.001 || (eqW && r > pr)) ? 'up' : (w < pw - 0.001 || (eqW && r < pr)) ? 'down' : 'same';
          return {now:st, prev:p, st:stt};
        });
        comps.push({ex:x.ex, date:s.date, rows});
        if (best[x.ex] && sc > best[x.ex] + 0.01){
          const top = x.sets.reduce((a, b) => bestScore(x.ex, [b]) > bestScore(x.ex, [a]) ? b : a);
          prs.push({ex:x.ex, date:s.date, set:top, gain:(sc / best[x.ex] - 1) * 100});
        }
        x.sets.forEach(st => { sets++; if (!isBW(e) && e.eq !== 'assist') vol += num(st.w) * num(st.r); });
        setW(e.id).forEach(([g, w]) => { mus[g] = (mus[g] || 0) + w * x.sets.length; });
        exSets[x.ex] = (exSets[x.ex] || 0) + x.sets.length;
      }
      best[x.ex] = Math.max(best[x.ex] || 0, sc); last[x.ex] = x.sets;
    });
    if (inW) mins += Math.round(s.dur / 60);
  });
  const cnt = st => comps.reduce((a, c) => a + c.rows.filter(r => r.st === st).length, 0);
  const min = P().goal === 'fatloss' ? 6 : 10, max = 20;
  const byEx = {};
  comps.forEach(c => { const b = byEx[c.ex] = byEx[c.ex] || {up:0, total:0}; c.rows.forEach(r => { if (r.st !== 'new'){ b.total++; if (r.st === 'up') b.up++; } }); });
  const topUp = Object.entries(byEx).filter(([, v]) => v.up).sort((a, b) => b[1].up - a[1].up).slice(0, 3);
  return {from, to, comps, prs:prs.sort((a, b) => b.gain - a.gain), vol, mins, sets, mus, min, max,
    low:WEEK_GROUPS.filter(g => mus[g] < lowLine(g)).sort((a, b) => mus[a] / partMin(a) - mus[b] / partMin(b)), high:WEEK_GROUPS.filter(g => mus[g] > partMax(g)),
    up:cnt('up'), down:cnt('down'), same:cnt('same'), fresh:cnt('new'), topUp, exSets};
}
const LIFT_THINGS = [[6000,'African elephant','African elephants'],[1300,'car','cars'],[400,'grand piano','grand pianos'],[200,'motorbike','motorbikes']];
function liftLike(kg){
  for (const [w, one, many] of LIFT_THINGS){ const n = kg / w; if (n >= 1){ const r = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10; return `That’s like lifting ${fmtKg(r)} ${r === 1 ? one : many}.`; } }
  return 'Every kilo counts.';
}
const kfmt = n => Math.round(n).toLocaleString('en-US').replace(/,/g, ' ');
function setCmp(e, r){ const t = s => isBW(e) && !num(s.w) ? `${s.r}${e.k === 't' ? ' s' : ''}` : `${fmtKg(s.w)}×${s.r}`; return r.prev ? `${t(r.prev)} → ${t(r.now)}` : t(r.now); }

/* ---------- the story ---------- */
function wrappedCards(wk){
  const d = weekDeep(wk), r = weekStats(wk), p = P();
  const fmt = x => parseKey(x).toLocaleDateString(undefined, {day:'numeric', month:'short'});
  const C = [];
  const card = (bg, fg, html, extra) => C.push({bg, fg, html, extra:extra || ''});
  card('#1F4FD1', '#fff', `<p class="st-kick rise">${fmt(d.from)} to ${fmt(d.to)}</p><h2 class="st-big st-title rise d1">Your weekly recap</h2><p class="st-text rise d2">${p.name ? esc(p.name) + ', h' : 'H'}ere’s how your week went. Tap to continue.</p>`, '<i class="st-blob" style="width:420px;height:420px;right:-160px;top:-120px;background:#7FA2FF"></i><i class="st-blob" style="width:260px;height:260px;left:-90px;bottom:-60px;background:#E3B21E"></i>');
  card('#0E1B33', '#fff', `<p class="st-kick rise">You showed up</p><h2 class="st-big rise d1"><span data-count="${r.ses}">${r.ses}</span> of ${r.planned}</h2><p class="st-mid rise d2">workouts</p><p class="st-text rise d3">${d.mins} minutes of training and ${d.sets} hard sets. ${r.ses >= r.planned ? 'You didn’t miss a single one.' : r.ses ? 'Next week, let’s get every one in.' : 'Next week is a fresh start.'}</p>`, '<i class="st-blob" style="width:360px;height:360px;right:-140px;bottom:-100px;background:#1F4FD1"></i>');
  if (d.vol > 0) card('#E8542B', '#fff', `<p class="st-kick rise">In total you lifted</p><h2 class="st-big rise d1"><span data-count="${Math.round(d.vol)}">${kfmt(d.vol)}</span></h2><p class="st-mid rise d2">kilos</p><p class="st-text rise d3">${liftLike(d.vol)}</p>`, '<i class="st-blob" style="width:300px;height:300px;left:-100px;top:-80px;background:#FFB199"></i>');
  const compared = d.up + d.down + d.same;
  card('#1D7F47', '#fff', compared ? `<p class="st-kick rise">Sets that beat last time</p><h2 class="st-big rise d1"><span data-count="${d.up}">${d.up}</span></h2><p class="st-text rise d2">out of ${compared} sets you could compare. ${d.up >= compared / 2 ? 'That’s progressive overload in action.' : 'Every rep you add counts.'}</p>${d.topUp.length ? `<div class="st-list rise d3">${d.topUp.map(([id, v]) => `<div><span>${esc(EXM[id].n)}</span><b>${v.up} of ${v.total} better</b></div>`).join('')}</div>` : ''}<button class="st-btn rise d4" data-a="wrapdetail">See every set</button>`
    : `<p class="st-kick rise">Sets that beat last time</p><h2 class="st-mid rise d1">First time for these</h2><p class="st-text rise d2">This was the first time you logged these exercises. Next week, Spotter compares every set with this week.</p>`, '<i class="st-blob" style="width:340px;height:340px;right:-120px;top:-100px;background:#7FE3A8"></i>');
  if (d.prs.length){
    const t = d.prs[0], e = EXM[t.ex];
    card('#B0236F', '#fff', `<p class="st-kick rise">New personal best</p><h2 class="st-mid rise d1">${esc(e.n)}</h2><p class="st-big rise d2">${isBW(e) && !num(t.set.w) ? `${t.set.r} reps` : `${fmtKg(t.set.w)}×${t.set.r}`}</p><p class="st-text rise d3">About ${Math.max(1, Math.round(t.gain))}% stronger than ever before.${d.prs.length > 1 ? ` Plus ${d.prs.length - 1} more record${d.prs.length > 2 ? 's' : ''}: ${andList(d.prs.slice(1, 4).map(x => EXM[x.ex].n))}.` : ''}</p>`, '<i class="st-blob" style="width:380px;height:380px;left:-150px;bottom:-140px;background:#F27BBE"></i>');
  } else if (r.moved.length && r.moved[0][1] > 0){
    const [id, ch] = r.moved[0];
    card('#B0236F', '#fff', `<p class="st-kick rise">Your biggest jump</p><h2 class="st-mid rise d1">${esc(EXM[id].n)}</h2><p class="st-big rise d2">+${Math.round(ch)}%</p><p class="st-text rise d3">compared with before this week.</p>`, '<i class="st-blob" style="width:380px;height:380px;left:-150px;bottom:-140px;background:#F27BBE"></i>');
  }
  const top = Math.max(d.max, ...WEEK_GROUPS.map(g => d.mus[g]));
  card('#14244A', '#fff', `<p class="st-kick rise">Sets per muscle</p><div class="st-bars-m rise d1">${showGroups(d.mus).map(g => { const v = d.mus[g], lowg = WEEK_GROUPS.includes(g) && v < lowLine(g); return `<div class="${lowg ? 'low' : ''}"><span>${GN(g)}</span><span class="st-track"><i class="zone" style="left:${partMin(g) / top * 100}%;width:${(partMax(g) - partMin(g)) / top * 100}%"></i><i class="fill" style="width:${Math.min(100, v / top * 100)}%"></i></span><b>${halfs(v)}</b></div>`; }).join('')}</div>
    <p class="st-text rise d2">${d.low.length ? `<b>Needs more: ${andList(d.low.map(g => GN(g).toLowerCase()))}.</b> Aim for the shaded part, the sweet spot${p.goal === 'fatloss' ? ' on your cut' : ''}.` : 'Every muscle part got enough work. The shaded part is the sweet spot.'}</p>`);
  if (r.sleepN || r.fdays){
    card('#E3B21E', '#1B1500', `<p class="st-kick rise">Recovery</p>${r.sleepN ? `<h2 class="st-big rise d1">${fmtKg(Math.round(r.sleep * 10) / 10)} h</h2><p class="st-mid rise d2">of sleep a night</p>` : ''}${r.fdays ? `<p class="st-text rise d3">You ate ${Math.round(r.kcal)} kcal and ${Math.round(r.prot)} g of protein a day${r.prot >= r.t.p * 0.85 ? ', right on target.' : `, below your ${r.t.p} g target.`}</p>` : ''}${r.sleepN ? `<p class="st-text rise d4">${r.sleep >= 7 ? 'Great sleep. That’s when your muscles grow.' : 'Try for 7 or more hours. It’s free strength.'}</p>` : ''}`, '<i class="st-blob" style="width:320px;height:320px;right:-110px;top:-90px;background:#FFF0C4"></i>');
  }
  const done = (S.checkins || []).find(c => c.wk === wk);
  card('#1F4FD1', '#fff', `<p class="st-kick rise">Your week score</p><div class="rise d1">${scoreRing(r.score).replace('class="ring"', 'class="ring st-ring"')}</div><p class="st-mid rise d2">${r.grade}</p><p class="st-text rise d3"><b>Next week:</b> ${esc(done ? done.focus : r.focus)}</p><button class="st-btn rise d4" data-a="wrapdetail">${done ? 'See the full breakdown' : 'Finish your check-in'}</button>`, '<i class="st-blob" style="width:420px;height:420px;left:-160px;top:-140px;background:#7FA2FF"></i>');
  return C;
}
function renderStory(){
  let root = document.getElementById('story');
  if (!root){ root = document.createElement('div'); root.id = 'story'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Your weekly recap'); document.body.appendChild(root); }
  const z = UI.story; if (!z){ root.className = ''; root.innerHTML = ''; return; }
  const c = z.cards[z.i];
  root.className = 'on';
  root.innerHTML = `<div class="st-card" data-a="storytap" style="background:${c.bg};color:${c.fg}">${c.extra}<div class="st-bars">${z.cards.map((_, i) => `<i class="${i < z.i ? 'done' : i === z.i ? 'cur' : ''}"></i>`).join('')}</div><button class="st-close" data-a="storyclose" aria-label="Close" style="color:${c.fg}">✕</button><div class="st-inner">${c.html}</div><p class="st-hint">${z.i + 1} of ${z.cards.length}</p></div>`;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    root.querySelectorAll('[data-count]').forEach(el => {
      const target = +el.dataset.count, t0 = performance.now();
      const step = now => { const k = Math.min(1, (now - t0) / 900), v = Math.round(target * (1 - Math.pow(1 - k, 3))); el.textContent = target >= 1000 ? kfmt(v) : v; if (k < 1) requestAnimationFrame(step); };
      el.textContent = '0'; requestAnimationFrame(step);
    });
  }
}
function openStory(wk){ UI.story = {wk, i:0, cards:wrappedCards(wk)}; renderStory(); }
function closeStory(){ UI.story = null; renderStory(); }
Object.assign(ACT, {
  wrapped: t => openStory(t.dataset.wk || checkinWeek() || weekMon(new Date())),
  storytap: (t, ev) => {
    const z = UI.story; if (!z) return;
    const back = ev.clientX < window.innerWidth * 0.3;
    if (back){ if (z.i > 0){ z.i--; renderStory(); } return; }
    if (z.i < z.cards.length - 1){ z.i++; renderStory(); } else { const wk = z.wk; closeStory(); ACT.checkin({dataset:{wk}}); }
  },
  storyclose: () => closeStory(),
  wrapdetail: () => { const wk = UI.story.wk; closeStory(); ACT.checkin({dataset:{wk}}); setTimeout(() => { const el = document.getElementById('ck-deep'); if (el) el.scrollIntoView(); }, 50); }
});
document.addEventListener('keydown', ev => {
  if (!UI.story) return;
  if (ev.key === 'Escape') closeStory();
  else if (ev.key === 'ArrowRight' || ev.key === ' '){ ev.preventDefault(); if (UI.story.i < UI.story.cards.length - 1){ UI.story.i++; renderStory(); } }
  else if (ev.key === 'ArrowLeft' && UI.story.i > 0){ UI.story.i--; renderStory(); }
});
let stX = null;
document.addEventListener('touchstart', ev => { if (UI.story) stX = ev.touches[0].clientX; }, {passive:true});
document.addEventListener('touchend', ev => {
  if (!UI.story || stX == null) return; const dx = ev.changedTouches[0].clientX - stX; stX = null;
  if (Math.abs(dx) > 60){ const z = UI.story; if (dx < 0 && z.i < z.cards.length - 1) z.i++; else if (dx > 0 && z.i > 0) z.i--; renderStory(); }
});

/* ---------- in-depth breakdown on the check-in page ---------- */
function weekDeepHTML(wk){
  const d = weekDeep(wk), p = P();
  const top = Math.max(d.max, ...WEEK_GROUPS.map(g => d.mus[g]));
  let h = `<div id="ck-deep"></div><h2>Sets per muscle</h2><div class="card"><p class="small muted" style="margin-top:0">Working sets this week: the main muscle of an exercise counts as 1 set, helper muscles as half. The shaded part is the sweet spot. Whole muscles like biceps aim for ${partMin('biceps')}–20 sets${p.goal === 'fatloss' ? ' on a cut' : ''}; muscles split into parts, like the chest or delts, share that between their parts.</p>`;
  h += showGroups(d.mus).map(g => { const v = d.mus[g], req = WEEK_GROUPS.includes(g), cls = req && v < lowLine(g) ? 'low' : v > partMax(g) ? 'high' : 'ok'; return `<div class="mrow2 ${cls}"><span>${GN(g)}</span><span class="bar"><span class="zone" style="left:${partMin(g) / top * 100}%;right:auto;width:${(partMax(g) - partMin(g)) / top * 100}%"></span><i style="width:${Math.min(100, v / top * 100)}%"></i></span><b>${halfs(v)}</b></div>`; }).join('');
  if (d.low.length) h += `<div class="warnbox"><p><b>Too little: ${andList(d.low.map(g => `${GN(g).toLowerCase()} (${halfs(d.mus[g])})`))}.</b></p><p>${volumeAdvice()}</p></div>`;
  if (d.high.length) h += `<p class="note">${andList(d.high.map(g => GN(g).toLowerCase()))} got more than the sweet spot. That’s fine if you recover well, but more isn’t always better.</p>`;
  h += `</div>`;
  h += `<h2>Every set, compared</h2>`;
  if (!d.comps.length) h += `<p class="note">No workouts logged this week.</p>`;
  else {
    h += `<p class="note" style="margin-top:0">${d.up} better, ${d.same} the same, ${d.down} lower than the same set last time${d.fresh ? `, ${d.fresh} new` : ''}.</p>`;
    h += d.comps.map(c => {
      const e = EXM[c.ex], up = c.rows.filter(r => r.st === 'up').length, tot = c.rows.filter(r => r.st !== 'new').length;
      return `<details class="hist cmp-ex"><summary><span><b>${esc(e.n)}</b><br><span class="small muted">${parseKey(c.date).toLocaleDateString(undefined, {weekday:'short', day:'numeric', month:'short'})}</span></span><span class="tierpill" style="background:${tot ? (up ? 'var(--green)' : 'var(--surface2)') : 'var(--blue-soft)'};color:${tot && up ? 'var(--on-green)' : 'var(--ink)'}">${tot ? `${up} of ${tot} better` : 'First time'}</span></summary>${c.rows.map((r, i) => `<div class="cmp-row ${r.st}"><span>Set ${i + 1}</span><span>${setCmp(e, r)}</span><b>${r.st === 'up' ? '↑ better' : r.st === 'down' ? '↓ lower' : r.st === 'same' ? '= same' : 'new'}</b></div>`).join('')}</details>`;
    }).join('');
  }
  if (d.prs.length) h += `<h2>Personal records</h2><div class="card">${d.prs.map(x => `<div class="foodline"><span>${esc(EXM[x.ex].n)}<small class="muted" style="display:block">${parseKey(x.date).toLocaleDateString(undefined, {weekday:'short', day:'numeric', month:'short'})}</small></span><b>${isBW(EXM[x.ex]) && !num(x.set.w) ? `${x.set.r} reps` : `${fmtKg(x.set.w)}×${x.set.r}`}</b></div>`).join('')}</div>`;
  return h;
}
