'use strict';
/* ---------- weekly check-in ---------- */
const FEELS = [['1','Exhausted'],['2','Tired'],['3','Okay'],['4','Good'],['5','Great']];
function weekMon(d){ return dkey(addDays(d, -((d.getDay() + 6) % 7))); }
function checkinWeek(){
  const now = new Date(), dow = now.getDay(), thisMon = weekMon(now);
  if (dow === 0 && now.getHours() >= 12) return thisMon;
  if (dow === 1 || dow === 2) return dkey(addDays(parseKey(thisMon), -7));
  return null;
}
function checkinDue(){
  const wk = checkinWeek(); if (!wk || !S.sessions.length) return null;
  if ((S.checkins || []).some(c => c.wk === wk)) return null;
  if (S.program && dkey(new Date(S.program.built)) > dkey(addDays(parseKey(wk), 6))) return null;
  return wk;
}
function weekStats(wk){
  const from = wk, to = dkey(addDays(parseKey(wk), 6)), pFrom = dkey(addDays(parseKey(wk), -7)), pTo = dkey(addDays(parseKey(wk), -1));
  const inW = d => d >= from && d <= to, inP = d => d >= pFrom && d <= pTo, p = P(), t = foodTarget();
  const ses = S.sessions.filter(s => inW(s.date));
  const sets = ses.reduce((a, s) => a + s.ex.reduce((b, e) => b + e.sets.length, 0), 0), prs = ses.reduce((a, s) => a + (s.prs || 0), 0);
  const cmin = (S.cardio || []).filter(c => inW(c.date)).reduce((a, c) => a + num(c.min), 0);
  const sl = (S.sleep || []).filter(s => inW(s.d)).map(s => s.h);
  const bwW = S.bw.filter(b => inW(b.d)).map(b => b.kg), bwP = S.bw.filter(b => inP(b.d)).map(b => b.kg);
  const avgW = avgOver(bwW), avgP = avgOver(bwP);
  const fdays = [];
  for (let i = 0; i < 7; i++){ const k = dkey(addDays(parseKey(wk), i)); const d = dayTotals(k); if (d.kcal > 300) fdays.push(d); }
  const caf = (S.fuel || []).filter(f => f.type === 'pw' && inW(dkey(new Date(f.t))));
  let up = 0, down = 0, same = 0; const moved = [];
  const seen = new Set();
  ses.filter(s => !s.deload).forEach(s => s.ex.forEach(x => {
    if (!EXM[x.ex] || seen.has(x.ex)) return; seen.add(x.ex);
    const before = S.sessions.filter(o => o.date < from && !o.deload).flatMap(o => o.ex.filter(y => y.ex === x.ex));
    if (!before.length) return;
    const prev = Math.max(...before.map(y => bestScore(x.ex, y.sets)));
    const now = Math.max(...ses.filter(o => !o.deload).flatMap(o => o.ex.filter(y => y.ex === x.ex)).map(y => bestScore(x.ex, y.sets)));
    const ch = (now / prev - 1) * 100;
    if (ch > 1){ up++; moved.push([x.ex, ch]); } else if (ch < -1){ down++; moved.push([x.ex, ch]); } else same++;
  }));
  const groups = new Set(ses.flatMap(s => s.ex.map(x => EXM[x.ex] ? MG(x.ex) : null)).filter(Boolean));
  const missing = WEEK_GROUPS.filter(g => !groups.has(g));
  const planned = Math.max(1, p.days);
  const r = {from, to, ses:ses.length, planned, sets, prs, cmin, sleep:avgOver(sl), sleepN:sl.length,
    wChange:avgW != null && avgP != null ? Math.round((avgW - avgP) * 10) / 10 : null, avgW,
    kcal:fdays.length ? avgOver(fdays.map(d => d.kcal)) : null, prot:fdays.length ? avgOver(fdays.map(d => d.p)) : null, fdays:fdays.length, t,
    cafAvg:caf.length ? Math.round(caf.reduce((a, f) => a + num(f.mg), 0) / caf.length) : null, cafN:caf.length,
    up, down, same, moved:moved.sort((a, b) => b[1] - a[1]), missing};
  const elapsed = Math.min(7, Math.max(0, Math.floor((parseKey(dkey()) - parseKey(wk)) / 864e5) + 1)), plannedNow = Math.floor(planned * elapsed / 7);
  r.inProgress = elapsed < 7;
  const sc = (plannedNow ? Math.min(1, r.ses / plannedNow) : 1) * 40
    + (r.sleepN ? Math.min(1, r.sleep / 7.5) * 20 : 10)
    + (r.fdays >= 3 ? Math.min(1, r.prot / t.p) * 20 : 10)
    + (up + down + same ? (up + same * 0.5) / (up + down + same) * 20 : 10);
  r.score = Math.round(sc);
  r.grade = r.score >= 85 ? 'Great week' : r.score >= 70 ? 'Good week' : r.score >= 50 ? 'Okay week' : 'Tough week';
  if (r.inProgress) r.grade = 'So far: ' + r.grade.toLowerCase();
  r.focus = weekFocus(r);
  return r;
}
function weekFocus(r){
  const p = P();
  if (r.ses < r.planned) return `Get all ${r.planned} workouts in. Put them in your calendar like appointments, at times you know you can make.`;
  if (r.sleepN && r.sleep < 7) return 'Go to bed 30 minutes earlier and aim for 7 or more hours. It’s the easiest way to recover and lift more.';
  if (r.fdays >= 3 && r.prot < r.t.p * 0.85) return `Hit ${r.t.p} g of protein a day: add quark, chicken, eggs or a shake to every meal.`;
  if (r.wChange != null && r.avgW){
    const pct = r.wChange / r.avgW * 100;
    if (p.goal === 'fatloss' && pct > -0.1) return 'Your weight didn’t go down. Eat about 200 kcal less a day, or walk 3,000 more steps.';
    if (p.goal === 'fatloss' && pct < -1) return 'You lost weight fast. Eat about 200 kcal more a day so you keep your muscle.';
    if (p.goal === 'muscle' && pct < 0) return 'You lost weight while building muscle. Eat about 300 kcal more a day.';
  }
  if (r.down > r.up) return 'More lifts went down than up. Eat a carb snack 30–60 minutes before training, and keep the same weights until you beat your reps.';
  if (r.missing.length) return `You didn’t train your ${andList(r.missing.map(g => GN(g).toLowerCase()))} this week. Make sure they get their own exercise next week.`;
  return 'Keep doing exactly this. Next week, try to beat your reps by one on every set.';
}
function checkinCard(wk){
  return `<button class="row-card ck" data-a="wrapped" data-wk="${wk}" style="width:100%;border:0;text-align:left"><span class="grow"><b>Your weekly recap</b><small>See how your week went, set by set, and finish your check-in for +30 XP.</small></span><span aria-hidden="true">›</span></button>`;
}
function scoreRing(score){
  const R = 46, C = 2 * Math.PI * R, c = score >= 85 ? 'var(--green)' : score >= 70 ? 'var(--blue)' : score >= 50 ? 'var(--yellow)' : 'var(--red)';
  return `<svg class="ring" viewBox="0 0 110 110" role="img" aria-label="Week score ${score} of 100"><circle cx="55" cy="55" r="${R}" fill="none" stroke="var(--surface2)" stroke-width="10"/><circle cx="55" cy="55" r="${R}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(C * score / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 55 55)"/><text x="55" y="63" text-anchor="middle" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="700" font-size="30" fill="var(--ink)">${score}</text></svg>`;
}
function vCheckin(){
  const wk = UI.ckWk || checkinWeek() || weekMon(new Date()), r = weekStats(wk), done = (S.checkins || []).find(c => c.wk === wk);
  const f = parseKey(r.from), tt = parseKey(r.to), fmt = d => d.toLocaleDateString(undefined, {day:'numeric', month:'short'});
  const row = (label, value, note, cls) => `<div class="foodline"><span>${label}${note ? `<small class="muted" style="display:block">${note}</small>` : ''}</span><b class="${cls || ''}">${value}</b></div>`;
  let h = `<h1 class="pagetitle">Weekly check-in</h1><p class="muted">${fmt(f)} to ${fmt(tt)}${dkey() <= r.to ? ' (so far)' : ''}</p><button class="btn primary block" data-a="wrapped" data-wk="${wk}">Play your weekly recap</button>`;
  h += `<div class="card ringwrap">${scoreRing(r.score)}<div><p class="big"><b>${r.grade}</b></p><p class="small muted">Your week score, out of 100: workouts, sleep, protein and progress.</p></div></div>`;
  h += `<h2>Your week</h2><div class="card">`;
  h += row('Workouts', `${r.ses} of ${r.planned}`, `${r.sets} sets${r.prs ? `, ${r.prs} personal best${r.prs > 1 ? 's' : ''}` : ''}`, r.ses >= r.planned ? 'good' : 'bad');
  h += row('Strength', r.up + r.down + r.same ? `${r.up} up, ${r.down} down` : 'No repeats yet', r.moved.length ? r.moved.slice(0, 3).map(([id, ch]) => `${EXM[id].n} ${ch > 0 ? '+' : ''}${Math.round(ch)}%`).join(', ') : '', r.up >= r.down ? 'good' : 'bad');
  h += row('Weight', r.wChange == null ? (r.avgW ? `${wfmt(Math.round(r.avgW * 10) / 10)}` : 'Not logged') : `${r.wChange > 0 ? '+' : ''}${wfmt(r.wChange)}`, r.wChange == null ? 'Weigh in a few mornings a week to see the change' : 'Average this week against last week');
  h += row('Sleep', r.sleepN ? `${fmtKg(Math.round(r.sleep * 10) / 10)} h` : 'Not logged', r.sleepN ? `Average of ${r.sleepN} night${r.sleepN > 1 ? 's' : ''}` : 'Log it on the Today screen', r.sleepN ? (r.sleep >= 7 ? 'good' : 'bad') : '');
  if (S.food.enabled) h += row('Food', r.fdays ? `${Math.round(r.kcal)} kcal` : 'Not logged', r.fdays ? `Average of ${r.fdays} day${r.fdays > 1 ? 's' : ''}, ${Math.round(r.prot)} of ${r.t.p} g protein` : '', r.fdays ? (r.prot >= r.t.p * 0.85 ? 'good' : 'bad') : '');
  if (r.cmin) h += row('Cardio', `${r.cmin} min`, 'Guideline: 150 min a week');
  if (r.cafN) h += row('Pre-workouts', `${r.cafN}×`, `${r.cafAvg} mg caffeine on average`);
  h += row('Muscles trained', r.missing.length ? `${WEEK_GROUPS.length - r.missing.length} of ${WEEK_GROUPS.length}` : 'All ✓', r.missing.length ? `Missed: ${andList(r.missing.map(g => GN(g).toLowerCase()))}` : '', r.missing.length ? 'bad' : 'good');
  h += `</div>` + weekDeepHTML(wk) + `<h2>Focus for next week</h2><div class="card focus"><p>${done ? esc(done.focus) : r.focus}</p></div>`;
  if (done){
    h += `<p class="note">Checked in on ${new Date(done.at).toLocaleDateString(undefined, {weekday:'long', day:'numeric', month:'short'})}. You felt: ${FEELS.find(x => x[0] === String(done.feel))[1].toLowerCase()}.${done.note ? ` Your note: “${esc(done.note)}”` : ''}</p>`;
  } else {
    h += `<h2>How did this week feel?</h2><div class="chips">${FEELS.map(([v, l]) => `<button class="chip" aria-pressed="${UI.ckFeel === v}" data-a="ckfeel" data-v="${v}">${l}</button>`).join('')}</div>`;
    h += `<label class="f mt"><span>Anything to remember? (optional)</span><textarea class="t ta" data-in="cknote" placeholder="Shoulder felt tight, busy week at work, new PR on bench…">${esc(UI.ckNote || '')}</textarea></label>`;
    h += `<button class="btn primary block mt" data-a="cksave" data-wk="${wk}">${xpOn() ? 'Finish check-in, +30 XP' : 'Finish check-in'}</button>`;
  }
  return h;
}
function checkinHistory(){
  const list = (S.checkins || []).slice().sort((a, b) => a.wk < b.wk ? 1 : -1);
  if (!list.length) return '';
  return `<h2>Past check-ins</h2>` + list.map(c => `<button class="navrow" data-a="checkin" data-wk="${c.wk}"><span>Week of ${parseKey(c.wk).toLocaleDateString(undefined, {day:'numeric', month:'short'})}<small>${esc(c.focus)}</small></span><span class="tierpill" style="background:${c.score >= 85 ? 'var(--green)' : c.score >= 70 ? 'var(--blue)' : c.score >= 50 ? 'var(--yellow)' : 'var(--red)'};color:#fff;margin-left:8px">${c.score}</span></button>`).join('');
}
Object.assign(ACT, {
  checkin: t => { UI.ckWk = t.dataset.wk || null; UI.ckFrom = UI.tab; UI.ckFeel = null; UI.ckNote = ''; UI.tab = 'checkin'; render(); window.scrollTo(0, 0); },
  checkinnow: () => { UI.ckWk = weekMon(new Date()); UI.ckFrom = UI.tab; UI.ckFeel = null; UI.ckNote = ''; UI.tab = 'checkin'; render(); window.scrollTo(0, 0); },
  ckfeel: t => { UI.ckFeel = t.dataset.v; document.querySelectorAll('[data-a="ckfeel"]').forEach(b => b.setAttribute('aria-pressed', b === t)); },
  cksave: t => {
    if (!UI.ckFeel){ toast('Pick how your week felt first.'); return; }
    const wk = t.dataset.wk, r = weekStats(wk);
    S.checkins = [...(S.checkins || []).filter(c => c.wk !== wk), {wk, score:r.score, focus:r.focus, feel:+UI.ckFeel, note:(UI.ckNote || '').trim(), at:Date.now()}];
    save(); render(); window.scrollTo(0, 0); toast(xpOn() ? 'Check-in done: +30 XP' : 'Check-in done');
  }
});
document.addEventListener('input', ev => { if (ev.target.dataset.in === 'cknote') UI.ckNote = ev.target.value; });
