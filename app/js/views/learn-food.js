'use strict';
/* ---------- views: profile ---------- */

/* ---------- views: learn ---------- */
function guideHTML(){ return `<ol class="guide">${GUIDE.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>`; }
function issueHTML(k){ const i = ISSUE_INFO[k]; return `<h3 class="mt">What it is</h3><p>${i.what}</p><h3 class="mt">What the science says</h3><p>${i.why}</p><h3 class="mt">What Spotter does about it</h3><p>${i.how}</p>`; }
function vLearn(){
  let h = `<h1 class="pagetitle">Learn</h1><h2>How a workout works</h2><div class="card">${guideHTML()}</div><h2>Body check, explained</h2>`;
  Object.keys(ISSUE_INFO).forEach(k => {
    const mine = P().issues.includes(k);
    h += `<details class="plain" ${mine ? 'open' : ''}><summary>${ISSUE_INFO[k].t}${mine ? ' (yours)' : ''}</summary><div class="card prose">${issueHTML(k)}</div></details>`;
  });
  h += `<p class="note">This is general information, not medical advice. If something hurts, see a physio or doctor.</p>`;
  return h;
}

/* ---------- views: food ---------- */
const water = k => (S.food.water || {})[k] || 0;
const waterTarget = () => Math.round(P().weight * 35 / 250) * 250;
function dayTotals(k){
  const t = {kcal:0, p:0, c:0, f:0};
  (S.food.log[k] || []).forEach(e => { t.kcal += num(e.kcal); t.p += num(e.p); t.c += num(e.c); t.f += num(e.f); });
  return t;
}
function macroBar(label, v, goal, color){
  return `<div class="macro"><span>${label}</span><span class="bar"><i style="width:${Math.min(100, goal ? v / goal * 100 : 0)}%;top:0;bottom:0;background:${color}"></i></span><span class="small muted">${Math.round(v)}/${goal} g</span></div>`;
}
function weekBars(endKey){
  const t = foodTarget(); const end = parseKey(endKey); const days = [];
  for (let i = 6; i >= 0; i--){ const d = addDays(end, -i); days.push({d, k:dkey(d), kc:dayTotals(dkey(d)).kcal}); }
  const max = Math.max(t.kcal * 1.3, ...days.map(x => x.kc)); const H = 110, bw = 30, gap = 14;
  const ty = H - t.kcal / max * H;
  let s = `<svg class="chart" viewBox="0 0 ${7 * (bw + gap)} ${H + 22}" role="img" aria-label="Calories over the last 7 days">`;
  days.forEach((x, i) => { const h = x.kc / max * H; s += `<rect x="${i * (bw + gap) + gap / 2}" y="${H - h}" width="${bw}" height="${Math.max(h, 0)}" rx="6" fill="${x.kc > t.kcal * 1.1 ? 'var(--red)' : 'var(--blue)'}" opacity="${x.kc ? 1 : .25}"/><text x="${i * (bw + gap) + gap / 2 + bw / 2}" y="${H + 16}" text-anchor="middle" font-size="12" fill="var(--muted)">${DOW[x.d.getDay()].charAt(0)}</text>`; });
  s += `<line x1="0" x2="${7 * (bw + gap)}" y1="${ty}" y2="${ty}" stroke="var(--ink)" stroke-dasharray="4 4" opacity=".5"/></svg>`;
  const logged = days.filter(x => x.kc > 0);
  const avg = logged.length ? Math.round(logged.reduce((a, x) => a + x.kc, 0) / logged.length) : 0;
  return s + `<p class="note">${logged.length ? `Average ${avg} kcal on the ${logged.length} day${logged.length > 1 ? 's' : ''} you logged. The dashed line is your target.` : 'Nothing logged this week yet.'}</p>`;
}
function vFood(){
  if (!S.food.enabled) return `<h1 class="pagetitle">Food</h1><div class="card"><h3>Track what you eat</h3><p class="muted mt">Calories, protein, carbs and fat, split into meals. Scan barcodes, save your usual meals and track your water, with targets based on your goal.</p><button class="btn primary block mt" data-a="foodon">Turn on food tracking</button></div><p class="note">You can turn it off again in Settings.</p>`;
  const k = UI.foodDate || dkey(), t = foodTarget(), tot = dayTotals(k), isToday = k === dkey();
  const label = isToday ? 'Today' : k === dkey(addDays(new Date(), -1)) ? 'Yesterday' : parseKey(k).toLocaleDateString(undefined, {weekday:'long', day:'numeric', month:'short'});
  const frac = Math.min(1, tot.kcal / t.kcal), R = 54, C = 2 * Math.PI * R; const left = t.kcal - Math.round(tot.kcal);
  let h = `<h1 class="pagetitle">Food</h1><div class="datenav fd3-nav"><button class="ic3" data-a="fday" data-d="-1" aria-label="Previous day">‹</button><b>${label}</b><button class="ic3" data-a="fday" data-d="1" ${isToday ? 'disabled' : ''} aria-label="Next day">›</button></div>`;
  h += `<div class="card"><div class="ringwrap"><svg class="ring" viewBox="0 0 128 128" role="img" aria-label="${Math.round(tot.kcal)} of ${t.kcal} kcal"><circle cx="64" cy="64" r="${R}" fill="none" stroke="var(--surface2)" stroke-width="12"/><circle cx="64" cy="64" r="${R}" fill="none" stroke="${tot.kcal > t.kcal ? 'var(--red)' : 'var(--acc)'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 64 64)"/><text x="64" y="62" text-anchor="middle" font-weight="800" font-size="28" fill="var(--ink)">${Math.round(tot.kcal)}</text><text x="64" y="82" text-anchor="middle" font-size="12" fill="var(--muted)">of ${t.kcal} kcal</text></svg>`;
  h += `<div style="flex:1;min-width:0"><p><b>${Math.abs(left)}</b> kcal ${left >= 0 ? 'left' : 'over'}</p>${macroBar('Protein', tot.p, t.p, 'var(--acc)')}${macroBar('Carbs', tot.c, t.c, '#F2A93B')}${macroBar('Fat', tot.f, t.f, '#7FA2FF')}</div></div><button class="link" data-a="ftarget">Change my targets</button></div>`;
  const wv = water(k), wt = waterTarget();
  h += `<div class="row-card"><span class="grow"><b>Water</b><small>${fmtKg(wv / 1000)} of ${fmtKg(wt / 1000)} litres</small><span class="bar" style="display:block;margin-top:6px"><i style="width:${Math.min(100, wv / wt * 100)}%;top:0;bottom:0"></i></span></span><button class="iconbtn" data-a="water" data-d="-250" aria-label="Remove a glass">−</button><button class="btn sm primary" data-a="water" data-d="250">+ Glass</button></div>`;
  if (isToday && extraOn('caffeine')){ const caf = cafToday(); h += `<div class="row-card"><span class="grow"><b>Before training</b><small class="${caf > cafLimit() ? 'warn' : ''}">Caffeine today: ${caf} of ${cafLimit()} mg</small></span><button class="btn sm" data-a="pwopen">Pre-workout</button><button class="btn sm" data-a="snackopen">Snack</button></div>`; }
  MEALS.forEach(([m, ml]) => {
    const list = (S.food.log[k] || []).map((e, i) => ({e, i})).filter(x => (x.e.meal || 'snack') === m);
    const kc = list.reduce((a, x) => a + num(x.e.kcal), 0);
    h += `<section class="card meal"><div class="spread"><h3>${ml}</h3><span class="muted small">${Math.round(kc)} kcal</span></div>`;
    h += list.map(x => `<button class="foodrow" data-a="fedit" data-i="${x.i}"><span>${esc(x.e.name)}<small>${x.e.g ? fmtKg(x.e.g) + ' g, ' : ''}${Math.round(num(x.e.p))} g protein</small></span><span>${Math.round(num(x.e.kcal))}</span></button>`).join('');
    h += `<div class="fd3-foot"><button class="pill3b" data-a="faddopen" data-m="${m}">+ Add food</button>${list.length ? `<button class="link fd3-save" data-a="msave" data-m="${m}">Save as a meal</button>` : ''}</div></section>`;
  });
  const yk = dkey(addDays(parseKey(k), -1));
  if ((S.food.log[yk] || []).length) h += `<button class="btn ghost block" data-a="fcopy">Copy everything from ${k === dkey() ? 'yesterday' : 'the day before'}</button>`;
  h += `<h2>Last 7 days</h2><div class="card">${weekBars(k)}</div>`;
  return h;
}
function foodFromEntry(e){ return e.per ? {n:e.name, ...e.per, g:e.g, u:'portion'} : null; }
function recentFoods(){
  const seen = new Set(), out = [];
  Object.keys(S.food.log).sort().reverse().slice(0, 21).forEach(k => (S.food.log[k] || []).slice().reverse().forEach(e => {
    const key = (e.name || '').toLowerCase(); if (!key || seen.has(key)) return; seen.add(key); out.push(e);
  }));
  return out.slice(0, 8);
}
function fresHTML(){
  const q = (UI.fa.q || '').trim().toLowerCase(); let h = '';
  const row = (src, i, name, sub) => `<button class="libitem" data-a="fpick" data-src="${src}" data-i="${i}"><span><b>${esc(name)}</b><small>${sub}</small></span></button>`;
  const per = f => `${Math.round(f.kcal * f.g / 100)} kcal per ${f.u} (${fmtKg(f.g)} g)`;
  if (!q){
    if ((S.food.meals || []).length) h += `<h3 class="mt">Saved meals</h3>` + S.food.meals.map((m, i) => `<div class="wurow"><button class="libitem" style="border:0" data-a="mlog" data-i="${i}"><span><b>${esc(m.name)}</b><small>${m.items.length} items, ${Math.round(m.items.reduce((a, e) => a + num(e.kcal), 0))} kcal</small></span></button><button class="qbtn sm" data-a="mdel" data-i="${i}" aria-label="Delete saved meal">✕</button></div>`).join('');
    const rec = recentFoods();
    if (rec.length) h += `<h3 class="mt">Recent</h3>` + rec.map((e, i) => row('recent', i, e.name, `${Math.round(num(e.kcal))} kcal${e.g ? ', ' + fmtKg(e.g) + ' g' : ''}`)).join('');
    if ((S.food.custom || []).length) h += `<h3 class="mt">Your foods</h3>` + S.food.custom.map((f, i) => row('custom', i, f.n, per(f))).join('');
    h += `<p class="note">Search ${FOODS.length} common foods above, or add your own.</p>`;
  } else {
    const cu = (S.food.custom || []).map((f, i) => ({f, i, s:'custom'})).filter(x => x.f.n.toLowerCase().includes(q));
    const db = FOODS.map((f, i) => ({f, i, s:'db'})).filter(x => x.f.n.toLowerCase().includes(q));
    const all = [...cu, ...db];
    h += all.length ? all.slice(0, 30).map(x => row(x.s, x.i, x.f.n, per(x.f))).join('') : `<p class="note">No match. Use quick add or create your own food below.</p>`;
  }
  return h;
}
function portionMacros(f, g){ const k = g / 100; return {kcal:Math.round(f.kcal * k), p:Math.round(f.p * k * 10) / 10, c:Math.round(f.c * k * 10) / 10, f:Math.round(f.f * k * 10) / 10}; }
function macroLine(m){ return `<b>${m.kcal} kcal</b>, ${fmtKg(m.p)} g protein, ${fmtKg(m.c)} g carbs, ${fmtKg(m.f)} g fat`; }
function mealChips(cur){ return `<div class="chips mt">${MEALS.map(([m, l]) => `<button class="chip" aria-pressed="${cur === m}" data-a="fmeal" data-m="${m}">${l}</button>`).join('')}</div>`; }

/* ---------- sheets ---------- */
const SHEETS = {
  info: s => {
    const e = EXM[s.id], fam = FAMILY[FAM_OF[e.id]] || FAMILY.core, hist = exHistory(s.id), b = blockedBy(e);
    let h = `<h2>${esc(e.n)}</h2><p class="muted">${MUS[e.m]}, ${EQN[e.eq]}</p>`;
    if (b) h += `<p class="note">Left out of your plan because of your ${ISSN[b]}. Fine to use if it feels good.</p>`;
    h += `<h3 class="mt">Why it’s good for you</h3><p>${WHY[e.id] || 'A solid exercise for this muscle.'}</p>`;
    h += `<h3 class="mt">How to do it</h3><ol>${e.c.map(c => `<li>${esc(c)}</li>`).join('')}</ol>`;
    h += `<h3 class="mt">Breathing and speed</h3><p>${fam.breathe} ${fam.tempo}</p>`;
    h += `<h3 class="mt">Common mistakes</h3><ul>${fam.mistakes.map(m => `<li>${m}</li>`).join('')}</ul>`;
    h += `<h3 class="mt">Picking the weight</h3><p>${isBW(e) ? 'Use your bodyweight. When you reach the top of the rep range, make it harder by holding a dumbbell or lowering more slowly.' : 'Pick a weight you can lift for the rep range with good form, stopping 0–2 reps before you can’t do another. Spotter raises it when you’ve earned it.'}</p>`;
    h += `<h3 class="mt">Your note</h3><textarea class="t ta mt" data-in="exnote" data-id="${e.id}" placeholder="Seat height, grip, anything to remember" aria-label="Note for this exercise">${esc(S.exNotes[e.id] || '')}</textarea>`;
    if (hist.length){
      h += `<h3 class="mt">Your recent sets</h3>${hist.slice(0, 5).map(x => `<div class="foodline"><span>${parseKey(x.date).toLocaleDateString(undefined, {day:'numeric', month:'short'})}</span><span class="small muted">${setsText(e, x.sets)}</span></div>`).join('')}`;
      h += chart(hist.slice().reverse().map(x => ({y:bestScore(s.id, x.sets)})), isBW(e) ? 'reps' : 'kg', 'Progress over time');
    }
    return h + `<button class="btn block mt" data-a="sclose">Close</button>`;
  },
  guide: () => `<h2>How a workout works</h2>${guideHTML()}<button class="btn primary block mt" data-a="sclose">Got it</button>`,
  wuinfo: s => {
    const w = WUL[s.id]; const iss = Object.keys(WU_ISSUE).filter(k => WU_ISSUE[k].includes(s.id) && P().issues.includes(k));
    let h = `<h2>${esc(w.n)}</h2><p class="muted">${esc(w.dose)}</p><h3 class="mt">How to do it</h3><p>${esc(w.c)}</p><h3 class="mt">Why it helps</h3><p>${WU_WHY[s.id] || ''}</p>`;
    iss.forEach(k => { h += `<details class="plain"><summary>Why this helps your ${ISSUE_INFO[k].t.toLowerCase()}</summary><div class="card prose">${issueHTML(k)}</div></details>`; });
    return h + `<button class="btn block mt" data-a="sclose">Close</button>`;
  },
  wuskip: s => { const w = WUL[S.active.wu[s.i].id]; return `<h2>Skip ${esc(w.n)}?</h2><p class="muted">Skip it just for today, or never show it in your warm-up again. You can bring hidden drills back in Settings.</p><button class="btn block mt" data-a="wuskipdo" data-mode="today">Just today</button><button class="btn danger block mt" data-a="wuskipdo" data-mode="always">Never show it again</button><button class="link" style="display:block;margin:6px auto 0" data-a="sclose">Keep it</button>`; },
  exmenu: s => {
    const x = S.active.ex[s.ei], e = EXM[x.ex], anyDone = x.sets.some(st => st.done);
    return `<h2>${esc(e.n)}</h2><button class="navrow" data-a="learn" data-id="${e.id}"><span>How to do it<small>Steps, science and common mistakes</small></span></button>${anyDone ? '' : `<button class="navrow" data-a="swap" data-e="${s.ei}"><span>Swap it<small>Pick a different exercise for the same muscle</small></span></button>`}<button class="navrow" data-a="exskip" data-e="${s.ei}"><span>Skip it today<small>It stays in your plan for next time</small></span></button><button class="navrow danger" data-a="exremove" data-e="${s.ei}"><span>Remove it from my plan<small>It won’t come back in future workouts</small></span></button>${slot('exmenu.rows', s.ei)}<button class="btn block mt" data-a="sclose">Cancel</button>`;
  },
  slotmenu: s => {
    const w = S.program.workouts[s.wi], sl = w.slots[s.si], e = EXM[sl.ex];
    return `<h2>${esc(e.n)}</h2><p class="muted">${sl.sets} sets of ${sl.rep[0]}–${sl.rep[1]} ${e.k === 't' ? 'seconds' : 'reps'}, rest ${restLabel(sl.rest)}</p><button class="navrow" data-a="learn" data-id="${e.id}"><span>How to do it<small>Steps, science and common mistakes</small></span></button><button class="navrow" data-a="pswapdo" data-w="${s.wi}" data-s="${s.si}"><span>Swap it<small>Pick a different exercise for the same muscle</small></span></button>${w.slots[s.si + 1] || sl.ss ? `<button class="navrow" data-a="pss" data-w="${s.wi}" data-s="${s.si}"><span>${sl.ss ? 'Remove the superset' : 'Superset with the next exercise'}<small>${sl.ss ? 'Rest after each exercise again' : `Do ${esc(EXM[w.slots[s.si + 1].ex].n)} right after, then rest`}</small></span></button>` : ''}<button class="navrow danger" data-a="premove" data-w="${s.wi}" data-s="${s.si}"><span>Remove it from my plan<small>Take it out of ${esc(wTitle(w).toLowerCase())} days</small></span></button><button class="btn block mt" data-a="sclose">Cancel</button>`;
  },
  addex: s => `<h2>Add an exercise</h2><input class="t" type="search" placeholder="Search exercises" data-in="aq" value="${esc(UI.aq || '')}" aria-label="Search exercises"><div id="aqres" class="mt">${addexList(s.wi)}</div><button class="btn block mt" data-a="sclose">Cancel</button>`,
  muscle: s => {
    const sm = strengthMap(), v = sm[s.m];
    let h = `<h2>${GN(s.m)}</h2>`;
    if (!v){
      const ids = [...new Set(S.program.workouts.flatMap(w => w.slots.map(x => x.ex)))].filter(id => M_OF(EXM[id].m) === s.m && stdFor(id) != null);
      return h + `<p>Not tested yet. Log ${ids.length ? andList(ids.slice(0, 3).map(id => EXM[id].n)) : 'an exercise for this muscle'} to get your first rating.</p><button class="btn block mt" data-a="sclose">Close</button>`;
    }
    const t = tierOf(v.ratio), ti = TIERS.indexOf(t), next = TIERS[ti + 1], e = EXM[v.id];
    h += `<p><span class="tierpill" style="background:${t.c}">${t.n}</span></p><p class="mt">Your best lift is <b>${esc(e.n)}</b>, which works out to an estimated one-rep max of <b>${wfmt(Math.round(v.score))}</b>${STD_BW[v.id] || STD_AS[v.id] ? ' including your bodyweight' : ''}.</p>`;
    if (next){
      const need = v.std * next.min;
      const msg = STD_BW[v.id] ? `about ${Math.max(1, Math.ceil((need / (P().weight * STD_BW[v.id][0]) - 1) * 30))} bodyweight reps` : STD_AS[v.id] ? `fewer kg of help` : `an estimated max of ${wfmt(Math.ceil(need))} (for example ${wfmt(Math.ceil(need / (1 + 10 / 30)))} for 10 reps)`;
      h += `<p class="mt">To reach <b>${next.n}</b> on ${esc(e.n)}, aim for ${msg}.</p>`;
    } else h += `<p class="mt">Diamond is the top tier. Elite strength.</p>`;
    return h + `<p class="note">Compared with typical standards for your body weight, height, age and sex.</p><button class="btn block mt" data-a="sclose">Close</button>`;
  },
  summary: s => {
    let h = `<h2 style="font-size:40px">Workout done</h2>`;
    if (xpOn() && s.lvA > s.lvB) h += `<div class="levelup">Level up! You’re now level ${s.lvA}, ${titleOf(s.lvA)}.</div>`;
    h += `<div class="stats">${xpOn() ? `<div class="stat"><b>+${s.xp}</b><span>XP</span></div>` : `<div class="stat"><b>${(S.sessions[0] && S.sessions[0].ex.length) || 0}</b><span>Exercises</span></div>`}<div class="stat"><b>${s.sets}</b><span>Sets</span></div><div class="stat"><b>${Math.round(s.dur / 60)}</b><span>Minutes</span></div></div>`;
    h += fbHTML();
    if (s.prs.length) h += `<h3>New personal bests</h3><ul>${s.prs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    h += `<h3 class="mt">Earned for next time</h3>`;
    h += s.ups.length ? `<ul>${s.ups.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="note">No weight jumps yet. Beat your reps next time and they’ll come.</p>`;
    h += `<button class="btn block mt" data-a="cardio">Log cardio</button>`;
    return h + `<button class="btn primary block mt" data-a="sclose">Close</button>`;
  },
  fadd: () => {
    const fa = UI.fa;
    if (fa.mode === 'portion'){
      const f = fa.sel, m = portionMacros(f, num(fa.g));
      return `<button class="back" data-a="fmode" data-mode="search">‹ Search</button><h2>${esc(f.n)}</h2><label class="f"><span>How much? (grams)</span><input class="t" inputmode="decimal" data-in="fg" value="${esc(fa.g)}"></label><div class="chips">${[[.5, 'Half'], [1, `1 ${f.u}`], [2, `2 × ${f.u}`]].map(([x, l]) => `<button class="chip" data-a="fport" data-x="${x}">${esc(l)}</button>`).join('')}</div><p class="mt" id="fmac">${macroLine(m)}</p>${mealChips(fa.meal)}<button class="btn primary block mt" data-a="faddsave">Add to ${MEALS.find(x => x[0] === fa.meal)[1].toLowerCase()}</button>`;
    }
    if (fa.mode === 'quick') return `<button class="back" data-a="fmode" data-mode="search">‹ Search</button><h2>Quick add</h2><label class="f"><span>Name (optional)</span><input class="t" id="qn" placeholder="Restaurant meal"></label><div class="g2"><label class="f"><span>Calories</span><input class="t" id="qk" inputmode="numeric"></label><label class="f"><span>Protein (g)</span><input class="t" id="qp" inputmode="decimal"></label><label class="f"><span>Carbs (g)</span><input class="t" id="qc" inputmode="decimal"></label><label class="f"><span>Fat (g)</span><input class="t" id="qf" inputmode="decimal"></label></div>${mealChips(fa.meal)}<button class="btn primary block mt" data-a="fquicksave">Add</button>`;
    if (fa.mode === 'custom') return `<button class="back" data-a="fmode" data-mode="search">‹ Search</button><h2>Create a food</h2><p class="small muted">Copy the numbers per 100 g from the package label.</p>${fa.code ? `<p class="small muted">Barcode ${esc(fa.code)}. Next time you scan it, Spotter will know it.</p>` : ''}<label class="f"><span>Name</span><input class="t" id="cn" value="${esc(fa.cname || '')}"></label><div class="g2"><label class="f"><span>kcal per 100 g</span><input class="t" id="ck" inputmode="decimal"></label><label class="f"><span>Protein per 100 g</span><input class="t" id="cp" inputmode="decimal"></label><label class="f"><span>Carbs per 100 g</span><input class="t" id="cc" inputmode="decimal"></label><label class="f"><span>Fat per 100 g</span><input class="t" id="cf" inputmode="decimal"></label><label class="f"><span>Usual portion (g)</span><input class="t" id="cg" inputmode="decimal" value="100"></label></div><button class="btn primary block mt" data-a="fcustomsave">Save food</button>`;
    return `<h2>Add to ${MEALS.find(x => x[0] === fa.meal)[1].toLowerCase()}</h2>${NATIVE ? '<button class="btn primary block" data-a="scan" style="margin-bottom:10px">Scan a barcode</button>' : ''}<input class="t" type="search" placeholder="Search foods" data-in="fq" value="${esc(fa.q || '')}" aria-label="Search foods"><div id="fres">${fresHTML()}</div><div class="row mt"><button class="btn" data-a="fmode" data-mode="quick">Quick add</button><button class="btn" data-a="fmode" data-mode="custom">Create a food</button></div>`;
  },
  fedit: s => {
    const k = UI.foodDate || dkey(), e = S.food.log[k][s.i];
    let h = `<h2>${esc(e.name)}</h2>`;
    if (e.per) h += `<label class="f"><span>Grams</span><input class="t" inputmode="decimal" data-in="feg" value="${fmtKg(UI.feG != null ? UI.feG : e.g)}"></label>`;
    else h += `<p class="muted">${macroLine({kcal:Math.round(num(e.kcal)), p:num(e.p), c:num(e.c), f:num(e.f)})}</p>`;
    UI.feMeal = UI.feMeal || e.meal || 'snack';
    h += mealChips(UI.feMeal).replace(/data-a="fmeal"/g, 'data-a="femeal"');
    return h + `<button class="btn primary block mt" data-a="fesave" data-i="${s.i}">Save</button><button class="btn danger block mt" data-a="fedel" data-i="${s.i}">Delete</button>`;
  },
  ftarget: () => {
    const t = foodTarget(), a = foodAuto();
    return `<h2>Daily targets</h2><p class="small muted">Worked out from your profile: ${a.kcal} kcal, ${a.p} g protein, ${a.c} g carbs, ${a.f} g fat.</p><div class="g2"><label class="f"><span>Calories</span><input class="t" id="tk" inputmode="numeric" value="${t.kcal}"></label><label class="f"><span>Protein (g)</span><input class="t" id="tp" inputmode="numeric" value="${t.p}"></label><label class="f"><span>Carbs (g)</span><input class="t" id="tc" inputmode="numeric" value="${t.c}"></label><label class="f"><span>Fat (g)</span><input class="t" id="tf" inputmode="numeric" value="${t.f}"></label></div><div class="row mt"><button class="btn ghost" data-a="ftauto">Use calculated</button><button class="btn primary" data-a="ftsave">Save targets</button></div>`;
  }
};
function addexList(wi){
  const q = (UI.aq || '').trim().toLowerCase(); const used = new Set(S.program.workouts[wi].slots.map(s => s.ex));
  const list = EXL.filter(e => okEx(e) && !used.has(e.id) && (!q || e.n.toLowerCase().includes(q) || MUS[e.m].toLowerCase().includes(q)));
  return list.slice(0, 40).map(e => `<button class="libitem" data-a="addexdo" data-id="${e.id}" data-w="${wi}"><span><b>${esc(e.n)}</b><small>${MUS[e.m]}, ${EQN[e.eq]}</small></span></button>`).join('') || '<p class="note">No matches.</p>';
}

/* ---------- new actions ---------- */
function addEntry(entry){ const k = UI.foodDate || dkey(); (S.food.log[k] = S.food.log[k] || []).push({...entry, t:Date.now()}); save(); closeSheet(); render(); toast(`Added ${entry.name}`); }
Object.assign(ACT, {
  learn: t => openSheet({type:'info', id:t.dataset.id}),
  guide: () => openSheet({type:'guide'}),
  wuinfo: t => openSheet({type:'wuinfo', id:t.dataset.id}),
  wuskip: t => openSheet({type:'wuskip', i:+t.dataset.i}),
  wuskipdo: t => {
    const i = UI.sheet.i, id = S.active.wu[i].id;
    if (t.dataset.mode === 'always'){ S.wuHidden = [...new Set([...(S.wuHidden || []), id])]; toast('Hidden from your warm-ups'); }
    S.active.wu.splice(i, 1); save(); closeSheet(); render();
  },
  wuskipall: () => confirmSheet('Skip the whole warm-up today? Warming up helps you lift more and feel better.', 'Skip warm-up', () => { S.active.wu = []; save(); render(); }),
  exmenu: t => openSheet({type:'exmenu', ei:+t.dataset.e}),
  exskip: t => { const ei = +t.dataset.e, n = EXM[S.active.ex[ei].ex].n; confirmSheet(`Skip ${n} today? It stays in your plan for next time.`, 'Skip it', () => { S.active.ex.splice(ei, 1); S.flow = {mode:'idle'}; save(); render(); }, false); },
  exremove: t => {
    const ei = +t.dataset.e, x = S.active.ex[ei], n = EXM[x.ex].n;
    confirmSheet(`Are you sure you want to remove ${n} from your plan? It won’t come back unless you add it again or rebuild your plan.`, 'Remove it', () => {
      const w = S.program.workouts[S.active.wi]; if (w){ const si = w.slots.findIndex(s => s.ex === x.ex); if (si >= 0) w.slots.splice(si, 1); }
      S.active.ex.splice(ei, 1); S.flow = {mode:'idle'}; save(); render(); toast(`${n} removed from your plan`);
    });
  },
  pswap: t => openSheet({type:'slotmenu', wi:+t.dataset.w, si:+t.dataset.s}),
  pswapdo: t => { const wi = +t.dataset.w, si = +t.dataset.s; const s = S.program.workouts[wi].slots[si]; openSheet({type:'swap', ctx:'plan', wi, si, ex:s.ex, p:s.p}); },
  premove: t => {
    const wi = +t.dataset.w, si = +t.dataset.s, w = S.program.workouts[wi], n = EXM[w.slots[si].ex].n;
    confirmSheet(`Are you sure you want to remove ${n} from your ${wTitle(w).toLowerCase()} days?`, 'Remove it', () => { w.slots.splice(si, 1); save(); render(); toast(`${n} removed`); });
  },
  addex: t => { UI.aq = ''; openSheet({type:'addex', wi:+t.dataset.w}); },
  addexdo: t => {
    const e = EXM[t.dataset.id], w = S.program.workouts[+t.dataset.w];
    w.slots.push({p:'custom', ex:e.id, pr:2, role:'acc', f:false, sets:setsFor('acc', 2, false), rep:repsFor(e, 'acc'), rest:restFor(e, 'acc')});
    save(); closeSheet(); render(); toast(`${e.n} added`);
  },
  showwu: () => { S.wuHidden = []; save(); render(); toast('All warm-up drills are back'); },
  muscle: t => openSheet({type:'muscle', m:t.dataset.m}),
  // food
  water: t => { const k = UI.foodDate || dkey(); S.food.water = S.food.water || {}; S.food.water[k] = Math.max(0, water(k) + num(t.dataset.d)); save(); render(); },
  faddopen: t => { UI.fa = {meal:t.dataset.m, q:'', mode:'search', code:null}; openSheet({type:'fadd'}); },
  fmode: t => { UI.fa.mode = t.dataset.mode; renderSheet(); },
  fmeal: t => { UI.fa.meal = t.dataset.m; renderSheet(); },
  fpick: t => {
    const i = +t.dataset.i, src = t.dataset.src;
    if (src === 'recent'){
      const e = recentFoods()[i]; const f = foodFromEntry(e);
      if (!f){ addEntry({name:e.name, kcal:e.kcal, p:e.p, c:e.c || 0, f:e.f || 0, meal:UI.fa.meal}); return; }
      UI.fa.sel = f; UI.fa.g = fmtKg(e.g);
    } else { const f = src === 'custom' ? S.food.custom[i] : FOODS[i]; UI.fa.sel = f; UI.fa.g = fmtKg(f.g); }
    UI.fa.mode = 'portion'; renderSheet();
  },
  fport: t => { UI.fa.g = fmtKg(UI.fa.sel.g * num(t.dataset.x)); renderSheet(); },
  faddsave: () => {
    const f = UI.fa.sel, g = num(UI.fa.g); if (!(g > 0)){ toast('Enter how many grams.'); return; }
    const m = portionMacros(f, g); addEntry({name:f.n, g, ...m, per:{kcal:f.kcal, p:f.p, c:f.c, f:f.f}, meal:UI.fa.meal});
  },
  fquicksave: () => {
    const kcal = num($('#qk').value); if (!kcal){ toast('Enter the calories.'); return; }
    addEntry({name:$('#qn').value.trim() || 'Quick add', kcal, p:num($('#qp').value), c:num($('#qc').value), f:num($('#qf').value), meal:UI.fa.meal});
  },
  fcustomsave: () => {
    const n = $('#cn').value.trim(), kcal = num($('#ck').value);
    if (!n || !kcal){ toast('Enter at least a name and calories.'); return; }
    const f = {n, kcal, p:num($('#cp').value), c:num($('#cc').value), f:num($('#cf').value), g:num($('#cg').value) || 100, u:'portion', code:UI.fa.code || null}; UI.fa.code = null;
    S.food.custom = [...(S.food.custom || []), f]; save(); UI.fa.sel = f; UI.fa.g = fmtKg(f.g); UI.fa.mode = 'portion'; renderSheet(); toast('Food saved');
  },
  fedit: t => { UI.feMeal = null; UI.feG = null; openSheet({type:'fedit', i:+t.dataset.i}); },
  femeal: t => { UI.feMeal = t.dataset.m; renderSheet(); },
  fesave: t => {
    const k = UI.foodDate || dkey(), e = S.food.log[k][+t.dataset.i];
    if (e.per){ const g = num(UI.feG != null ? UI.feG : e.g); if (g > 0){ Object.assign(e, portionMacros(e.per, g)); e.g = g; } }
    e.meal = UI.feMeal; save(); closeSheet(); render();
  },
  fedel: t => { const k = UI.foodDate || dkey(), i = +t.dataset.i; confirmSheet(`Delete ${S.food.log[k][i].name}?`, 'Delete', () => { S.food.log[k].splice(i, 1); save(); render(); }); },
  fcopy: () => { const k = UI.foodDate || dkey(), yk = dkey(addDays(parseKey(k), -1)); const items = (S.food.log[yk] || []).map(e => clone(e)); S.food.log[k] = [...(S.food.log[k] || []), ...items]; save(); render(); toast(`Copied ${items.length} item${items.length === 1 ? '' : 's'}`); },
  ftsave: () => {
    const kc = num($('#tk').value); if (!(kc >= 800 && kc <= 8000)){ toast('Enter a calorie target between 800 and 8000.'); return; }
    S.food.target = {kcal:Math.round(kc), p:Math.round(num($('#tp').value)), c:Math.round(num($('#tc').value)), f:Math.round(num($('#tf').value))}; save(); closeSheet(); render();
  },
  ftauto: () => { S.food.target = null; save(); closeSheet(); render(); }
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.dataset.in === 'fq'){ UI.fa.q = t.value; const r = $('#fres'); if (r) r.innerHTML = fresHTML(); }
  else if (t.dataset.in === 'fg'){ UI.fa.g = t.value; const m = $('#fmac'); if (m) m.innerHTML = macroLine(portionMacros(UI.fa.sel, num(t.value))); }
  else if (t.dataset.in === 'cstep'){ if (S.flow && S.flow.mode === 'log'){ S.flow[t.dataset.k] = num(t.value); save(); } }
  else if (t.dataset.in === 'feg'){ UI.feG = t.value; }
  else if (t.dataset.in === 'aq'){ UI.aq = t.value; const r = $('#aqres'); if (r && UI.sheet) r.innerHTML = addexList(UI.sheet.wi); }
});
