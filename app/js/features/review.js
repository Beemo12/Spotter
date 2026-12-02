'use strict';
/* ---------- sleep ---------- */
const sleepOn = k => (S.sleep || []).find(s => s.d === k);

/* ---------- review and insights ---------- */
function exProgress(){
  const by = {};
  [...S.sessions].filter(s => !s.deload).reverse().forEach(s => s.ex.forEach(x => { if (!EXM[x.ex]) return; (by[x.ex] = by[x.ex] || []).push({date:s.date, score:bestScore(x.ex, x.sets), sets:x.sets}); }));
  return Object.entries(by).filter(([, a]) => a.length >= 2).map(([id, a]) => {
    const f = a[0], l = a[a.length - 1]; const scores = a.map(v => v.score);
    const stalled = a.length >= 4 && Math.max(...scores.slice(-3)) <= Math.max(...scores.slice(0, -3)) * 1.005;
    return {id, n:a.length, first:f, last:l, pct:f.score ? (l.score / f.score - 1) * 100 : 0, stalled};
  }).sort((x, y) => y.pct - x.pct);
}
function sessionRows(){
  const best = {}, rows = [];
  [...S.sessions].filter(s => !s.deload).reverse().forEach(s => {
    const rs = [];
    s.ex.forEach(x => { if (!EXM[x.ex]) return; const sc = bestScore(x.ex, x.sets); if (best[x.ex]) rs.push(sc / best[x.ex]); best[x.ex] = Math.max(best[x.ex] || 0, sc); });
    const t = s.t || null, sl = sleepOn(s.date);
    const fuel = (S.fuel || []).filter(f => t ? f.t <= t && t - f.t <= 3 * H : dkey(new Date(f.t)) === s.date);
    const dayKcal = (S.food.log[s.date] || []).reduce((a, e) => a + num(e.kcal), 0);
    rows.push({s, perf:rs.length ? (rs.reduce((a, b) => a + b, 0) / rs.length - 1) * 100 : null,
      f:{sleep:sl ? sl.h : null, ate:t ? recentFoodBefore(t, 4) : (fuel.some(f => f.type === 'snack') ? true : null), pw:fuel.some(f => f.type === 'pw'), kcal:S.food.enabled && dayKcal ? dayKcal : null}});
  });
  return rows;
}
function groupDiff(rows, key, test){
  const r = rows.filter(x => x.perf != null && x.f[key] != null);
  const a = r.filter(x => test(x.f[key])), b = r.filter(x => !test(x.f[key]));
  if (a.length < 2 || b.length < 2) return null;
  const m = x => x.reduce((s, y) => s + y.perf, 0) / x.length;
  return {diff:m(a) - m(b), na:a.length, nb:b.length};
}
function weightTrend(){
  const bw = [...S.bw].sort((a, b) => a.d < b.d ? -1 : 1); if (bw.length < 2) return null;
  const f = bw[0], l = bw[bw.length - 1], days = Math.max(1, (parseKey(l.d) - parseKey(f.d)) / 864e5);
  const change = Math.round((l.kg - f.kg) * 10) / 10, perWeek = change / days * 7;
  return {f, l, days:Math.round(days), change, perWeek, pctWeek:perWeek / f.kg * 100};
}
function avgOver(list){ return list.length ? list.reduce((a, b) => a + b, 0) / list.length : null; }
function insights(){
  const good = [], better = [], p = P(), rows = sessionRows(), prog = exProgress();
  const sd = groupDiff(rows, 'sleep', h => h >= 7);
  if (sd){ if (sd.diff > 2) good.push(`You lift about ${Math.round(sd.diff)}% more after sleeping 7 hours or more (${sd.na} workouts) than after shorter nights (${sd.nb}). Sleep clearly works for you.`); else if (sd.diff < -2) good.push('Short nights haven’t hurt your lifts so far, but sleep still matters for recovery and muscle growth over time.'); }
  const fd = groupDiff(rows, 'ate', v => v === true);
  if (fd){ if (fd.diff > 2) good.push(`Eating in the 4 hours before training makes you about ${Math.round(fd.diff)}% stronger in your sessions. Keep doing that.`); else if (fd.diff < -2) good.push('You seem to train fine without eating right before. Do what feels best.'); }
  const pd = groupDiff(rows, 'pw', v => v === true);
  if (pd){ if (pd.diff > 2) good.push(`You lift about ${Math.round(pd.diff)}% more on days with a pre-workout.`); else if (Math.abs(pd.diff) <= 2) good.push('Your lifts are about the same with or without a pre-workout. You could save the caffeine for hard days.'); }
  const perfRows = rows.filter(r => r.perf != null);
  const weak = perfRows.filter(r => r.perf < -3), strong = perfRows.filter(r => r.perf >= -3);
  if (weak.length && strong.length){
    const diffs = [];
    const sw = avgOver(weak.map(r => r.f.sleep).filter(v => v != null)), ss = avgOver(strong.map(r => r.f.sleep).filter(v => v != null));
    if (sw != null && ss != null && ss - sw >= 0.5) diffs.push(`you slept ${fmtKg(Math.round(sw * 10) / 10)} hours on average, against ${fmtKg(Math.round(ss * 10) / 10)} on your good days`);
    const aw = weak.filter(r => r.f.ate === true).length, as = strong.filter(r => r.f.ate === true).length;
    if (weak.some(r => r.f.ate != null) && aw / weak.length < as / Math.max(1, strong.length) - 0.25) diffs.push(`you ate beforehand ${aw} of ${weak.length} times, against ${as} of ${strong.length} on good days`);
    const kw = avgOver(weak.map(r => r.f.kcal).filter(v => v != null)), ks = avgOver(strong.map(r => r.f.kcal).filter(v => v != null));
    if (kw != null && ks != null && ks - kw >= 300) diffs.push(`you ate about ${Math.round(ks - kw)} kcal less that day`);
    if (diffs.length) better.push(`On your weaker days (${weak.map(r => parseKey(r.s.date).toLocaleDateString(undefined, {day:'numeric', month:'short'})).join(', ')}) ${diffs.join(', and ')}. That’s the most likely reason you were weaker.`);
    else better.push(`Some days you were weaker than the session before (${weak.length} of ${perfRows.length} workouts). Log your sleep and food so Spotter can find out why.`);
  }
  prog.filter(x => x.stalled).slice(0, 3).forEach(x => better.push(`${EXM[x.id].n} hasn’t gone up in your last 3 workouts. Check sleep and food first. If those are fine, drop the weight about 10% for one week and build back up, or swap it for a similar exercise.`));
  const wt = weightTrend();
  if (wt && wt.days >= 10){
    if (p.goal === 'fatloss'){
      if (wt.pctWeek < -1) better.push(`You’re losing ${wfmt(Math.abs(Math.round(wt.perWeek * 10) / 10))} a week. That’s over 1% of your body weight, which risks losing muscle. Eat about 200 kcal more a day.`);
      else if (wt.pctWeek <= -0.25) good.push(`You’re losing ${wfmt(Math.abs(Math.round(wt.perWeek * 10) / 10))} a week, a healthy pace for keeping your muscle.`);
      else better.push('Your weight isn’t really going down. Eat about 200 kcal less a day, or add 3,000 steps a day.');
    } else if (p.goal === 'muscle'){
      if (wt.pctWeek < 0) better.push('You’re losing weight while trying to build muscle. Eat about 300 kcal more a day.');
      else if (wt.pctWeek > 0.75) better.push('You’re gaining weight quickly, so part of it is likely fat. Eat about 200 kcal less a day.');
      else good.push('Your weight is going up slowly, a good pace for building muscle with little fat.');
    }
  }
  const sl = (S.sleep || []).slice(-14).map(s => s.h);
  if (sl.length >= 3){ const a = avgOver(sl); if (a < 7) better.push(`You sleep ${fmtKg(Math.round(a * 10) / 10)} hours a night on average. Aim for 7–9: muscles recover and grow while you sleep${p.goal === 'fatloss' ? ', and on a cut it helps you keep muscle' : ''}.`); else good.push(`You average ${fmtKg(Math.round(a * 10) / 10)} hours of sleep a night. Great for recovery.`); }
  if (S.food.enabled){
    const days = Object.keys(S.food.log).sort().slice(-14).map(k => dayTotals(k)).filter(t => t.kcal > 300);
    if (days.length >= 3){
      const t = foodTarget(), pr = avgOver(days.map(d => d.p));
      if (pr < t.p * 0.85) better.push(`You eat about ${Math.round(pr)} g of protein a day, below your ${t.p} g target. Add a protein source to each meal, like quark, chicken or a shake.`);
      else good.push(`You hit your protein (about ${Math.round(pr)} g a day). That’s one of the most important things for muscle.`);
    }
  }
  const late = (S.fuel || []).filter(f => f.type === 'pw' && new Date(f.t).getHours() >= 17);
  if (late.length >= 2) better.push(`You took a pre-workout after 17:00 ${late.length} times. Caffeine can cut your sleep short, so try a lower dose or a caffeine-free option for evening workouts.`);
  const last28 = S.sessions.filter(s => s.date >= dkey(addDays(new Date(), -27))).length;
  const firstD = S.sessions.length ? S.sessions[S.sessions.length - 1].date : null;
  if (firstD && (parseKey(dkey()) - parseKey(firstD)) / 864e5 >= 21){
    const exp = Math.round(p.days * Math.min(4, ((parseKey(dkey()) - parseKey(firstD)) / 864e5 + 1) / 7));
    if (last28 >= exp * 0.85) good.push(`You did ${last28} workouts in the last 4 weeks. Consistency is the biggest driver of progress.`);
    else better.push(`You did ${last28} of about ${exp} planned workouts in the last 4 weeks. If your schedule is busy, choose fewer days in your plan: 3 days you always make beats 5 you often skip.`);
  }
  const stronger = prog.filter(x => x.pct > 2).length;
  if (stronger) good.push(`${stronger} exercise${stronger > 1 ? 's have' : ' has'} gone up since you started.`);
  return {good, better};
}
function vReview(){
  const p = P(), prog = exProgress(), wt = weightTrend(), L = levelInfo();
  const all = [...S.sessions.map(s => s.date), ...S.bw.map(b => b.d)].sort();
  if (!S.sessions.length) return `<h1 class="pagetitle">Your review</h1><p class="note">Finish your first workout and your review starts here. From your second workout on, Spotter compares everything.</p>`;
  const start = all[0], days = Math.round((parseKey(dkey()) - parseKey(start)) / 864e5) + 1;
  const sets = S.sessions.reduce((a, s) => a + s.ex.reduce((b, e) => b + e.sets.length, 0), 0), prs = S.sessions.reduce((a, s) => a + (s.prs || 0), 0);
  let h = `<h1 class="pagetitle">Your review</h1><p class="muted">Since ${parseKey(start).toLocaleDateString(undefined, {day:'numeric', month:'long', year:'numeric'})}: ${days} day${days > 1 ? 's' : ''}.</p>`;
  h += `<div class="stats"><div class="stat"><b>${S.sessions.length}</b><span>Workouts</span></div><div class="stat"><b>${sets}</b><span>Sets</span></div><div class="stat"><b>${prs}</b><span>Records</span></div></div>`;
  h += `<h2>Body weight</h2><div class="card">`;
  if (wt){ const sign = wt.change > 0 ? '+' : ''; h += `<p class="big"><b>${sign}${wfmt(wt.change)}</b></p><p class="muted">${wfmt(wt.f.kg)} → ${wfmt(wt.l.kg)} in ${wt.days} days${wt.days >= 7 ? `, ${sign}${wfmt(Math.round(wt.perWeek * 100) / 100)} a week` : ''}.</p>`; }
  else h += `<p class="note">Log your weight on at least two days to see how it’s changing.</p>`;
  if (P().goalWeight && wt){ const left = Math.round((P().goalWeight - wt.l.kg) * 10) / 10; h += `<p class="small">${Math.abs(left) < 0.3 ? `You’re at your goal weight of ${wfmt(P().goalWeight)}.` : `${wfmt(Math.abs(left))} to ${left < 0 ? 'lose' : 'gain'} to reach your goal of ${wfmt(P().goalWeight)}.`}</p>`; }
  h += `</div><h2>Strength</h2><div class="card">`;
  if (prog.length){
    const up = prog.filter(x => x.pct > 2).length, down = prog.filter(x => x.pct < -2).length, same = prog.length - up - down;
    const avg = avgOver(prog.map(x => x.pct));
    h += `<p class="big"><b>${avg > 0 ? '+' : ''}${fmtKg(Math.round(avg * 10) / 10)}%</b> <span class="muted">average</span></p><p class="muted">${up} stronger, ${same} about the same, ${down} weaker${p.goal === 'fatloss' ? '. On a cut, keeping your strength is already a win' : ''}.</p>`;
    h += prog.map(x => { const e = EXM[x.id]; const c = x.pct > 2 ? 'up' : x.pct < -2 ? 'down' : ''; return `<div class="foodline"><span>${esc(e.n)}<small class="muted" style="display:block">${setsText(e, [x.first.sets.reduce((a, b) => bestScore(x.id, [b]) > bestScore(x.id, [a]) ? b : a)])} → ${setsText(e, [x.last.sets.reduce((a, b) => bestScore(x.id, [b]) > bestScore(x.id, [a]) ? b : a)])}</small></span><span class="pct ${c}">${x.pct > 0 ? '+' : ''}${Math.round(x.pct)}%</span></div>`; }).join('');
  } else h += `<p class="note">Do an exercise twice and Spotter compares your first and latest time. Your workouts so far had different exercises.</p>`;
  h += `</div>`;
  const sl = (S.sleep || []).slice(-14);
  h += `<h2>Sleep</h2><div class="card">${sl.length ? `<p class="big"><b>${fmtKg(Math.round(avgOver(sl.map(s => s.h)) * 10) / 10)} h</b> <span class="muted">a night, last ${sl.length} nights</span></p>` : '<p class="note">Log your sleep on the Today screen each morning.</p>'}</div>`;
  const ins = insights();
  h += `<h2>What works for you</h2>` + (ins.good.length ? `<div class="card"><ul class="tips">${ins.good.map(t => `<li>${t}</li>`).join('')}</ul></div>` : `<p class="note">Keep logging your workouts, sleep and food. After a few more workouts, Spotter shows what works best for you.</p>`);
  h += `<h2>What to do better</h2>` + (ins.better.length ? `<div class="card"><ul class="tips better">${ins.better.map(t => `<li>${t}</li>`).join('')}</ul></div>` : `<p class="note">Nothing to fix right now. Keep it up.</p>`);
  h += `<h2>Weekly check-ins</h2><button class="btn block" data-a="checkinnow">Check in on this week so far</button>` + checkinHistory();
  h += `<button class="btn primary block mt" data-a="aiexport">Copy my profile for AI feedback</button>`;
  return h;
}

/* ---------- export everything for an AI ---------- */
function aiExport(){
  const p = P(), L = levelInfo(), sm = strengthMap(), wt = weightTrend(), ins = insights(), t = foodTarget();
  const lines = [];
  const add = s => lines.push(s);
  add(`# My gym profile (exported from the Spotter app on ${new Date().toLocaleDateString('en-GB')})`);
  add('Please review my training, nutrition, sleep and progress. Tell me what is going well, what I should change, and why. Be specific.');
  add('');
  add('## About me');
  add(`- ${p.age} years old, ${p.sex === 'f' ? 'female' : 'male'}, ${p.height} cm, ${wfmt(p.weight)} now${wt ? ` (${wfmt(wt.f.kg)} on ${wt.f.d})` : ''}.`);
  add(`- Goal: ${GOALS.find(x => x[0] === p.goal)[1]}. Experience: ${EXPS.find(x => x[0] === p.exp)[1]}.`);
  add(`- Trains ${p.days} days a week, about ${p.minutes} min per session, at a budget gym (Basic-Fit style equipment). Split: ${SPLITS[splitKey(p)].n}${p.maxEx ? `, ${p.maxEx} exercises per workout` : ''}.`);
  if (p.bodyFat || p.years || p.goalWeight) add(`- ${[p.bodyFat ? `About ${p.bodyFat}% body fat` : '', p.years ? `${p.years} years of training` : '', p.goalWeight ? `goal weight ${p.goalWeight} kg` : ''].filter(Boolean).join(', ')}.`);
  add(`- Training style: ${({auto:'rep ranges based on goal', heavy:'heavier, fewer reps', pump:'lighter, more reps'})[p.repStyle || 'auto']}; ${(EFFORT[p.effort || 'rir2'] || '').toLowerCase()}; ${p.prog === 'classic' ? 'classic double progression' : 'per-set progression'}; protein target ${foodTarget().p} g a day.`);
  add(`- Priority muscles: ${p.focus.length ? p.focus.join(', ') : 'none'}. Body check: ${p.issues.length ? p.issues.map(i => ISSUES.find(x => x[0] === i)[1]).join(', ') : 'nothing flagged'}.`);
  add(`- App level ${L.lv} (${titleOf(L.lv)}), ${S.sessions.length} workouts logged.`);
  add('');
  add('## Current plan');
  add('Progression: dynamic double progression. Each set progresses on its own: when a set hits the top of its rep range, that set gets the smallest weight jump next time. Sets are taken to 0–2 reps from failure.');
  S.program.workouts.forEach(w => add(`- ${wTitle(w)}: ${w.slots.map(s => `${EXM[s.ex].n} ${s.sets}×${s.rep[0]}–${s.rep[1]}`).join(', ')}`));
  add('');
  add('## Strength ratings (best estimated 1RM vs. standards for my body weight, age and sex)');
  BODY_M.forEach(m => add(`- ${GN(m)}: ${sm[m] ? `${tierOf(sm[m].ratio).n} (${Math.round(sm[m].ratio * 100)}% of an intermediate standard; best lift ${EXM[sm[m].id].n}, est. 1RM ${wfmt(Math.round(sm[m].score))})` : 'not tested'}`));
  add('');
  add('## Progress per exercise (first time → latest, best set)');
  const prog = exProgress();
  if (prog.length) prog.forEach(x => { const e = EXM[x.id]; add(`- ${e.n}: ${x.first.date} ${setsText(e, x.first.sets)} → ${x.last.date} ${setsText(e, x.last.sets)} (${x.pct > 0 ? '+' : ''}${Math.round(x.pct)}% est. strength, ${x.n} sessions${x.stalled ? ', stalled for 3 sessions' : ''})`); });
  else add('- Not enough repeated exercises yet.');
  add('');
  add('## All workouts (weight in kg × reps per set)');
  [...S.sessions].reverse().forEach(s => {
    const f = sessionRows().find(r => r.s === s);
    add(`- ${s.date}${s.t ? ' ' + hm(s.t) : ''}, ${s.name}, ${Math.round(s.dur / 60)} min${f && f.f.sleep != null ? `, slept ${f.f.sleep} h` : ''}${f && f.f.pw ? ', pre-workout' : ''}${f && f.f.ate === true ? ', ate before' : f && f.f.ate === false ? ', no food logged before' : ''}: ${s.ex.map(x => EXM[x.ex] ? `${EXM[x.ex].n} ${setsText(EXM[x.ex], x.sets)}` : '').filter(Boolean).join('; ')}`);
  });
  add('');
  add('## Body weight log');
  const bw = [...S.bw].sort((a, b) => a.d < b.d ? -1 : 1); add(bw.length ? bw.map(b => `${b.d}: ${fmtKg(b.kg)}`).join(', ') : 'none');
  add('');
  add('## Sleep log (hours)');
  add((S.sleep || []).length ? S.sleep.map(s => `${s.d}: ${s.h}`).join(', ') : 'none');
  add('');
  add(`## Nutrition (targets: ${t.kcal} kcal, ${t.p} g protein, ${t.c} g carbs, ${t.f} g fat)`);
  const fdays = Object.keys(S.food.log).sort().filter(k => dayTotals(k).kcal > 0);
  if (fdays.length) fdays.forEach(k => { const d = dayTotals(k); add(`- ${k}: ${Math.round(d.kcal)} kcal, ${Math.round(d.p)} g protein, ${Math.round(d.c)} g carbs, ${Math.round(d.f)} g fat`); });
  else add('- No food logged.');
  add('');
  add('## Pre-workouts, snacks and caffeine');
  if ((S.fuel || []).length) S.fuel.slice().sort((a, b) => a.t - b.t).forEach(f => add(`- ${new Date(f.t).toISOString().slice(0, 16).replace('T', ' ')}: ${f.type === 'pw' ? `${f.name}, ${f.scoops} ${f.u || 'scoop'}(s), ${f.mg} mg caffeine` : `${f.name}, ${Math.round(f.g)} g, ${Math.round(f.carbs)} g carbs`}`));
  else add('- None logged.');
  add('');
  add('## Cardio');
  add((S.cardio || []).length ? S.cardio.map(c => `${c.date}: ${cardioName(c.type)} ${c.min} min, ${c.int}, ~${c.kcal} kcal`).join('; ') : 'none');
  add('');
  if ((S.checkins || []).length){ add('## Weekly check-ins (score out of 100: workouts, sleep, protein, progress)'); S.checkins.slice().sort((a, b) => a.wk < b.wk ? -1 : 1).forEach(c => add(`- Week of ${c.wk}: score ${c.score}, felt ${FEELS.find(x => x[0] === String(c.feel))[1].toLowerCase()}${c.note ? `, note: ${c.note.replace(/\n/g, ' ')}` : ''}. Focus set: ${c.focus}`)); add(''); }
  add('## The app’s own observations');
  ins.good.forEach(x => add(`- Going well: ${x.replace(/<[^>]+>/g, '')}`));
  ins.better.forEach(x => add(`- To improve: ${x.replace(/<[^>]+>/g, '')}`));
  if (!ins.good.length && !ins.better.length) add('- Not enough data yet.');
  const notes = (S.notes || []).slice(0, 15);
  if (notes.length){ add(''); add('## My notes'); notes.forEach(n => add(`- ${new Date(n.d).toLocaleDateString('en-GB')}: ${n.t.replace(/\n/g, ' ')}`)); }
  return lines.join('\n');
}

/* ---------- sheets ---------- */
function photoStep(){
  const s = UI.sheet, v = $('#pv'); if (!s || s.type !== 'pview' || !v || !UI.pcache) return;
  const list = s.ids.map(id => UI.pcache.find(x => x.id === id)).filter(Boolean); if (!list.length){ closeSheet(); return; }
  s.i = Math.max(0, Math.min(list.length - 1, s.i)); const p = list[s.i], first = list[0];
  const diff = Math.round((p.kg - first.kg) * 10) / 10;
  v.innerHTML = `<div class="pvtop"><span><b>${parseKey(p.d).toLocaleDateString(undefined, {weekday:'short', day:'numeric', month:'long', year:'numeric'})}</b><br><span class="small muted">${esc(p.pose)}, ${wfmt(p.kg)}${s.i ? `, ${diff > 0 ? '+' : ''}${wfmt(diff)} since the first` : ''}</span></span><span class="small muted">${s.i + 1} of ${list.length}</span></div><img class="pvimg" src="${p.full}" alt="${esc(p.pose)} photo from ${p.d}">`;
  const img = v.querySelector('img'); let x0 = null;
  img.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive:true});
  img.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50){ s.i += dx < 0 ? 1 : -1; photoStep(); } x0 = null; });
  const prev = $('[data-a="pvstep"][data-d="-1"]'), next = $('[data-a="pvstep"][data-d="1"]');
  if (prev) prev.disabled = s.i === 0; if (next) next.disabled = s.i === list.length - 1;
  const del = $('[data-a="phdel"]'); if (del) del.dataset.id = p.id;
}
Object.assign(SHEETS, {
  pw: () => {
    const z = UI.pw;
    if (z.mode === 'custom') return `<button class="back" data-a="pwmode" data-mode="list">‹ Back</button><h2>Add your pre-workout</h2>${z.code ? `<p class="small muted">Barcode ${esc(z.code)}. Next time you scan it, Spotter will know it.</p>` : ''}<label class="f"><span>Name</span><input class="t" id="pwn" value="${esc(z.cname || '')}"></label><div class="g2"><label class="f"><span>Caffeine per scoop (mg)</span><input class="t" id="pwmg" inputmode="numeric"></label><label class="f"><span>Scoops per serving</span><input class="t" id="pwsc" inputmode="decimal" value="1"></label></div><p class="note">You’ll find the caffeine on the label, often written as “mg caffeine per serving”. If it’s per serving of 2 scoops, divide by 2.</p><button class="btn primary block mt" data-a="pwcustomsave">Save</button>`;
    if (z.mode === 'dose'){
      const pr = preById(z.id), mg = Math.round(pr.mg * z.scoops), warns = pwWarnings(mg);
      return `<button class="back" data-a="pwmode" data-mode="list">‹ Back</button><h2>${esc(pr.n)}</h2><p class="muted">${esc(pr.b)}. ${pr.mg} mg caffeine per ${pr.u}. ${pr.note ? esc(pr.note) : ''}</p>
        <div class="stepbig"><button data-a="pwsc" data-d="-0.5" aria-label="Less">−</button><span><b>${fmtKg(z.scoops)}</b> ${pr.u}${z.scoops === 1 ? '' : 's'}<br><small>${mg} mg caffeine</small></span><button data-a="pwsc" data-d="0.5" aria-label="More">+</button></div>
        <p class="small muted mt">When did you take it?</p><div class="chips mt">${[[0,'Now'],[10,'10 min ago'],[20,'20 min ago'],[30,'30 min ago']].map(([m, l]) => `<button class="chip" aria-pressed="${z.ago === m}" data-a="pwago" data-v="${m}">${l}</button>`).join('')}</div>
        ${warns.length ? `<div class="warnbox">${warns.map(w => `<p>${w}</p>`).join('')}</div>` : ''}
        <p class="note">It kicks in after about 20 minutes and is strongest after about 45. Taking it 30 minutes before you start works best.</p>
        <button class="btn primary block mt" data-a="pwsave">Log it</button>`;
    }
    const q = (z.q || '').trim().toLowerCase();
    const list = preAll().filter(p => !q || (p.n + ' ' + p.b).toLowerCase().includes(q));
    const last = (S.fuel || []).filter(f => f.type === 'pw').sort((a, b) => b.t - a.t)[0];
    return `<h2>Pre-workout</h2>${NATIVE ? '<button class="btn primary block" data-a="prescan" style="margin-bottom:10px">Scan the tub</button>' : ''}<input class="t" type="search" placeholder="Search pre-workouts" data-in="pwq" value="${esc(z.q || '')}" aria-label="Search pre-workouts">
      ${last && !q ? `<h3 class="mt">Last time</h3><button class="libitem" data-a="pwpick" data-id="${last.pid}"><span><b>${esc(last.name)}</b><small>${fmtKg(last.scoops)} ${last.u || 'scoop'}, ${last.mg} mg</small></span></button>` : ''}
      <div id="pwres">${pwList(list)}</div><button class="btn block mt" data-a="pwmode" data-mode="custom">Add a pre-workout that isn’t listed</button>`;
  },
  snack: () => {
    const z = UI.sn, f = z.food ? FOODS.find(x => x.n === z.food) : null;
    let h = `<h2>Pre-workout snack</h2><p class="note" style="margin-top:0">Best: 20–40 g of fast carbs 30–60 min before you train, like a banana or 2–3 dates. A full meal works best 2–3 hours before.</p><div class="chips">${SNACKS.map(n => `<button class="chip" aria-pressed="${z.food === n}" data-a="snpick" data-v="${esc(n)}">${n}</button>`).join('')}</div>`;
    if (f){
      const g = num(z.g), c = Math.round(f.c * g / 100), kc = Math.round(f.kcal * g / 100);
      h += `<div class="stepbig mt"><button data-a="snstep" data-d="-1" aria-label="Less">−</button><span><b>${z.n} × ${esc(f.u)}</b><br><small>${fmtKg(g)} g, ${c} g carbs, ${kc} kcal</small></span><button data-a="snstep" data-d="1" aria-label="More">+</button></div>
        <p class="small muted mt">When did you eat it?</p><div class="chips mt">${[[0,'Now'],[15,'15 min ago'],[30,'30 min ago'],[60,'1 hour ago']].map(([m, l]) => `<button class="chip" aria-pressed="${z.ago === m}" data-a="snago" data-v="${m}">${l}</button>`).join('')}</div>
        <p class="note">Fast carbs like this give you energy after about 20 minutes. ${c < 15 ? 'That’s a small amount: fine as a top-up.' : c > 60 ? 'That’s a lot of carbs for right before training. Eat it a bit earlier if you can.' : 'A good amount for a workout.'}</p>
        <button class="btn primary block mt" data-a="snsave">Log it${S.food.enabled ? ' (also adds it to your food)' : ''}</button>`;
    }
    return h;
  },
  sleep: () => {
    const cur = sleepOn(dkey());
    return `<h2>How long did you sleep?</h2><div class="chips">${[5,5.5,6,6.5,7,7.5,8,8.5,9,9.5].map(v => `<button class="chip" aria-pressed="${cur && cur.h === v}" data-a="sleepset" data-v="${v}">${fmtKg(v)} h</button>`).join('')}</div><div class="row mt"><input class="t" id="slin" inputmode="decimal" placeholder="Other, like 6.75"><button class="btn primary" data-a="sleepset" style="flex:none">Save</button></div><p class="note">Most adults need 7–9 hours, teens 8–10. Spotter uses this to see how sleep affects your lifts.</p>`;
  },
  pview: () => `<div id="pv"><p class="note">Loading…</p></div><div class="row mt"><button class="btn" data-a="pvstep" data-d="-1">‹ Back</button><button class="btn" data-a="pvstep" data-d="1">Next ›</button></div><div class="row mt"><button class="btn danger" data-a="phdel">Delete</button><button class="btn" data-a="sclose">Close</button></div>`,
  ai: () => `<h2>Copy for AI feedback</h2><p class="small muted">Everything about your training, food, sleep and progress, written so an AI understands it. Paste it into Claude or another AI and ask for feedback. Your progress photos are not included.</p><textarea class="t" id="aibox" readonly style="min-height:240px">${esc(aiExport())}</textarea><div class="row mt"><button class="btn primary" data-a="aicopy">Copy</button><button class="btn" data-a="sclose">Close</button></div>`
});
function pwList(list){
  return list.map(p => `<button class="libitem" data-a="pwpick" data-id="${p.id}"><span><b>${esc(p.n)}</b><small>${esc(p.b)}, ${p.mg * p.sc} mg per serving${p.sc > 1 ? ` (${p.sc} ${p.u}s)` : ''}</small></span></button>`).join('') || '<p class="note">Not in the list. Add it yourself below.</p>';
}
const _renderSheet8 = renderSheet;
renderSheet = function(){
  _renderSheet8();
  const s = UI.sheet; if (!s || s.type !== 'pview') return;
  const root = $('#sheetroot .sheet'); if (root) root.classList.add('tall');
  if (UI.pcache) photoStep(); else pAll().then(a => { UI.pcache = a; photoStep(); });
};
function preScanned(code){
  code = String(code).replace(/\D/g, '');
  const hit = preAll().find(p => (p.codes || []).includes(code));
  UI.pw = {mode:'list', q:'', scoops:1, ago:0};
  if (hit){ UI.pw = {mode:'dose', id:hit.id, scoops:hit.sc, ago:0}; openSheet({type:'pw'}); return; }
  if (!NATIVE){ UI.pw = {mode:'custom', code, cname:''}; openSheet({type:'pw'}); return; }
  UI.preCode = code; UI.scanCode = code; const st = $('#scanst'); if (st) st.textContent = `Looking up ${code}…`;
  nat('lookupBarcode', code);
}
const _onBarcode = window.onBarcode;
window.onBarcode = (code, body) => {
  if (UI.preCode !== code) return _onBarcode(code, body);
  UI.preCode = null;
  let name = ''; try { const j = JSON.parse(body); if (j && j.status === 1) name = [j.product.product_name, j.product.brands ? j.product.brands.split(',')[0] : ''].filter(Boolean).join(', '); } catch(e) {}
  const lname = name.toLowerCase();
  const match = name && preAll().find(p => p.n.toLowerCase().split(/\s+/).filter(w => w.length > 2).every(w => lname.includes(w)));
  if (match){ match.codes = [...(match.codes || []), code]; if (!PRE.includes(match)) save(); else { S.preCodes = {...(S.preCodes || {}), [code]:match.id}; save(); } UI.pw = {mode:'dose', id:match.id, scoops:match.sc, ago:0}; openSheet({type:'pw'}); toast(`Found ${match.n}`); return; }
  UI.pw = {mode:'custom', code, cname:name}; openSheet({type:'pw'}); toast(name ? 'Found the name. Add the caffeine from the label once.' : 'Not found. Add it from the label once.');
};
// remember barcodes that were matched to built-in pre-workouts
(S.preCodes ? Object.entries(S.preCodes) : []).forEach(([c, id]) => { const p = PRE.find(x => x.id === id); if (p && !p.codes.includes(c)) p.codes.push(c); });
const _onScanned = onScanned;
onScanned = function(code){
  if (UI.scanFor === 'pre'){ stopCam(); UI.scanFor = null; preScanned(code); return; }
  _onScanned(code);
};
window.onScanned = onScanned;
Object.assign(ACT, {
  pwopen: () => { UI.pw = {mode:'list', q:'', scoops:1, ago:0}; openSheet({type:'pw'}); },
  pwmode: t => { UI.pw.mode = t.dataset.mode; renderSheet(); },
  pwpick: t => { const p = preById(t.dataset.id); if (!p){ toast('That pre-workout was removed.'); return; } UI.pw = {mode:'dose', id:p.id, scoops:p.sc, ago:0}; renderSheet(); },
  pwsc: t => { UI.pw.scoops = Math.max(0.5, Math.min(4, UI.pw.scoops + num(t.dataset.d))); renderSheet(); },
  pwago: t => { UI.pw.ago = +t.dataset.v; renderSheet(); },
  pwsave: () => {
    const z = UI.pw, p = preById(z.id), mg = Math.round(p.mg * z.scoops);
    S.fuel = [...(S.fuel || []), {t:Date.now() - z.ago * MIN, type:'pw', pid:p.id, name:p.n, scoops:z.scoops, u:p.u, mg}];
    save(); closeSheet(); render(); toast(`${p.n} logged: ${mg} mg`);
  },
  pwcustomsave: () => {
    const n = $('#pwn').value.trim(), mg = num($('#pwmg').value), sc = num($('#pwsc').value) || 1;
    if (!n || !(mg >= 0)){ toast('Enter a name and the caffeine per scoop.'); return; }
    const p = {id:'c' + Date.now(), n, b:'Your own', mg:Math.round(mg), sc, u:'scoop', note:'', codes:UI.pw.code ? [UI.pw.code] : []};
    S.preCustom = [...(S.preCustom || []), p]; save(); UI.pw = {mode:'dose', id:p.id, scoops:sc, ago:0}; renderSheet();
  },
  prescan: () => { UI.scanFor = 'pre'; UI.scanCode = null; openSheet({type:'scan'}); },
  snackopen: () => { UI.sn = {food:'Banana', n:1, g:FOODS.find(f => f.n === 'Banana').g, ago:0}; openSheet({type:'snack'}); },
  snpick: t => { const f = FOODS.find(x => x.n === t.dataset.v); const n = f.n === 'Dates' ? 2 : f.n === 'Rice cake' ? 2 : 1; UI.sn = {...UI.sn, food:f.n, n, g:f.g * n}; renderSheet(); },
  snstep: t => { const f = FOODS.find(x => x.n === UI.sn.food); UI.sn.n = Math.max(1, UI.sn.n + num(t.dataset.d)); UI.sn.g = f.g * UI.sn.n; renderSheet(); },
  snago: t => { UI.sn.ago = +t.dataset.v; renderSheet(); },
  snsave: () => {
    const z = UI.sn, f = FOODS.find(x => x.n === z.food), g = num(z.g), m = portionMacros(f, g), tt = Date.now() - z.ago * MIN;
    S.fuel = [...(S.fuel || []), {t:tt, type:'snack', name:f.n, g, carbs:m.c, kcal:m.kcal}];
    if (S.food.enabled){ const k = dkey(); (S.food.log[k] = S.food.log[k] || []).push({name:f.n, g, ...m, per:{kcal:f.kcal, p:f.p, c:f.c, f:f.f}, meal:'snack', t:tt}); }
    save(); closeSheet(); render(); toast(`${f.n} logged: ${Math.round(m.c)} g carbs`);
  },
  sleep: () => openSheet({type:'sleep'}),
  sleepset: t => {
    const v = t.dataset.v ? num(t.dataset.v) : num(($('#slin') || {}).value);
    if (!(v >= 2 && v <= 16)){ toast('Enter between 2 and 16 hours.'); return; }
    const k = dkey(); S.sleep = [...(S.sleep || []).filter(s => s.d !== k), {d:k, h:v}].sort((a, b) => a.d < b.d ? -1 : 1);
    save(); closeSheet(); render(); toast(`${fmtKg(v)} hours of sleep saved`);
  },
  review: () => { UI.tab = 'review'; render(); window.scrollTo(0, 0); },
  aiexport: () => openSheet({type:'ai'}),
  aicopy: async () => {
    const box = $('#aibox');
    if (window.Android && Android.copy){ Android.copy(box.value); toast('Copied. Paste it into your AI chat.'); return; }
    try { await navigator.clipboard.writeText(box.value); toast('Copied. Paste it into your AI chat.'); }
    catch(e){ box.focus(); box.select(); try { document.execCommand('copy'); toast('Copied. Paste it into your AI chat.'); } catch(err) { toast('Select the text and copy it by hand.'); } }
  },
  photo: t => {
    const id = +t.dataset.id;
    if (UI.cmp){ UI.cmp = UI.cmp.includes(id) ? UI.cmp.filter(x => x !== id) : [...UI.cmp, id]; render(); return; }
    pAll().then(a => { UI.pcache = a; const ids = a.map(x => x.id).reverse(); openSheet({type:'pview', ids, i:ids.indexOf(id)}); });
  },
  cmpgo: () => { const ids = [...UI.cmp].sort((a, b) => a - b); UI.cmp = null; render(); pAll().then(a => { UI.pcache = a; openSheet({type:'pview', ids, i:0}); }); },
  fmodeback: () => { if (UI.scanFor === 'pre'){ UI.scanFor = null; UI.pw = UI.pw || {mode:'list', q:''}; UI.pw.mode = 'list'; openSheet({type:'pw'}); return; } UI.fa.mode = 'search'; openSheet({type:'fadd'}); },
  pvstep: t => { UI.sheet.i += num(t.dataset.d); photoStep(); },
  phdel: t => confirmSheet('Delete this photo for good?', 'Delete photo', async () => { await pDel(+t.dataset.id); UI.pcache = null; render(); })
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.dataset.in === 'pwq'){ UI.pw.q = t.value; const r = $('#pwres'), q = t.value.trim().toLowerCase(); if (r) r.innerHTML = pwList(preAll().filter(p => !q || (p.n + ' ' + p.b).toLowerCase().includes(q))); }
});
