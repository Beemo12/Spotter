'use strict';
/* =====================================================================
   Recaps: every past week, plus monthly and yearly. The current week is
   never graded until it's over: it shows how you're doing so far.
   ===================================================================== */
const liftedKg = sets => sets.reduce((a, st) => a + num(st.w) * num(st.r), 0);
function periodStats(from, to){
  const ses = S.sessions.filter(s => s.date >= from && s.date <= to);
  let sets = 0, vol = 0, mins = 0; const days = new Set(), gains = {};
  ses.forEach(s => { days.add(s.date); mins += Math.round((s.dur || 0) / 60);
    s.ex.forEach(x => { const e = EXM[x.ex]; if (!e) return; sets += x.sets.length; if (!isBW(e) && e.eq !== 'assist') vol += liftedKg(x.sets); }); });
  // strength: best in this period against your best before it
  ses.filter(s => !s.deload).forEach(s => s.ex.forEach(x => { if (!EXM[x.ex]) return; gains[x.ex] = Math.max(gains[x.ex] || 0, bestScore(x.ex, x.sets)); }));
  const moved = Object.entries(gains).map(([id, now]) => {
    const before = S.sessions.filter(o => o.date < from && !o.deload).flatMap(o => o.ex.filter(y => y.ex === id));
    if (!before.length) return null; const prev = Math.max(...before.map(y => bestScore(id, y.sets)));
    return prev > 0 ? [id, (now / prev - 1) * 100] : null;
  }).filter(Boolean).sort((a, b) => b[1] - a[1]);
  const bw = S.bw.filter(b => b.d >= from && b.d <= to).sort((a, b) => a.d < b.d ? -1 : 1);
  const wDelta = bw.length >= 2 ? Math.round((avgOver(bw.slice(-3).map(b => b.kg)) - avgOver(bw.slice(0, 3).map(b => b.kg))) * 10) / 10 : null;
  const prs = ses.reduce((a, s) => a + (s.prs || 0), 0);
  return {ses:ses.length, days:days.size, sets, vol, mins, prs, moved, wDelta, mus:fracSets(ses.filter(s => !s.deload))};
}
const monthKey = d => dkey(d).slice(0, 7);
const monthName = k => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, 1).toLocaleDateString(undefined, {month:'long', year:'numeric'});
const lastDay = k => dkey(new Date(+k.slice(0, 4), +k.slice(5, 7), 0));
const firstDate = () => S.sessions.length ? S.sessions[S.sessions.length - 1].date : dkey();

/* ---------- this week, so far ---------- */
function weekSoFar(){
  const wk = weekMon(new Date()), r = weekStats(wk), p = P();
  const elapsed = Math.floor((parseKey(dkey()) - parseKey(wk)) / 864e5) + 1;
  const left = p.weekdays.filter(d => { const i = (d + 6) % 7; return i >= elapsed - 1; }).length - (S.sessions.some(s => s.date === dkey()) ? 1 : 0);
  const need = Math.max(0, r.planned - r.ses);
  const msg = need === 0 ? 'All your workouts are done this week. Nice.' : need <= Math.max(0, left) ? `On track: ${need} more to go, and ${left} gym day${left === 1 ? '' : 's'} left in your plan.` : `${need} more to go. Fit one in on a free day if you can.`;
  return `<div class="card rc-now"><p class="small muted" style="margin:0">This week so far</p><p class="big" style="margin:4px 0"><b>${r.ses} of ${r.planned} workouts</b></p><p class="small">${msg}</p><p class="small muted">${r.sets} sets${r.prs ? `, ${r.prs} personal best${r.prs > 1 ? 's' : ''}` : ''}. Your week gets a score once it’s over, on Sunday evening.</p></div>`;
}

/* ---------- the three lists ---------- */
function weeklyList(){
  const now = weekMon(new Date()), first = weekMon(parseKey(firstDate())); const out = [];
  for (let wk = dkey(addDays(parseKey(now), -7)); wk >= first && out.length < 52; wk = dkey(addDays(parseKey(wk), -7))){
    const r = weekStats(wk), ck = (S.checkins || []).find(c => c.wk === wk);
    out.push(`<button class="navrow rc-row" data-a="checkin" data-wk="${wk}"><span>Week of ${parseKey(wk).toLocaleDateString(undefined, {day:'numeric', month:'short'})}<small>${r.ses} of ${r.planned} workouts · ${r.sets} sets${ck ? ' · checked in' : ''}</small></span><b class="rc-score" style="color:${r.score >= 70 ? 'var(--acc-ink)' : 'var(--muted)'}">${r.score}</b></button>`);
  }
  return weekSoFar() + (out.length ? `<h2>Past weeks</h2>${out.join('')}` : `<p class="note">Your first weekly recap shows up here after your first full week.</p>`);
}
const bigW = kg => { const v = isLb() ? kg * LB : kg; return v >= 10000 ? `${fmtKg(Math.round(v / 100) / 10)} ${isLb() ? 'k lb' : 't'}` : `${kfmt(v)} ${U()}`; };
function statGrid(st){
  const t = (l, v) => `<div><small>${l}</small><b>${v}</b></div>`;
  return `<div class="rc-grid">${t('Workouts', st.ses)}${t('Sets', st.sets)}${t('Lifted', bigW(st.vol))}${t('Time', `${Math.round(st.mins / 6) / 10} h`)}</div>`;
}
function movedList(st){
  const up = st.moved.filter(m => m[1] > 0.5).slice(0, 3);
  return up.length ? `<p class="small mt"><b>Biggest gains:</b> ${up.map(([id, ch]) => `${esc(EXM[id].n)} +${Math.round(ch)}%`).join(', ')}</p>` : '';
}
function monthlyList(){
  const out = []; let d = new Date(); d = new Date(d.getFullYear(), d.getMonth(), 1);
  const first = firstDate().slice(0, 7);
  for (let i = 0; i < 24; i++){
    const k = monthKey(d); if (k < first) break;
    const st = periodStats(k + '-01', lastDay(k)), cur = i === 0;
    const weeks = cur ? Math.max(1, new Date().getDate() / 7) : (+lastDay(k).slice(8)) / 7;
    out.push(`<details class="card rc-card" ${cur ? 'open' : ''}><summary><span><b>${monthName(k)}${cur ? ' (so far)' : ''}</b><small>${st.ses} workout${st.ses === 1 ? '' : 's'} · ${fmtKg(Math.round(st.ses / weeks * 10) / 10)} a week</small></span></summary>
      ${statGrid(st)}${movedList(st)}${st.prs ? `<p class="small">${st.prs} personal best${st.prs > 1 ? 's' : ''}.</p>` : ''}${st.wDelta != null ? `<p class="small">Body weight ${st.wDelta > 0 ? '+' : ''}${wfmt(st.wDelta)}.</p>` : ''}</details>`);
    d = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  }
  return out.join('') || `<p class="note">Train a bit and your monthly recap shows up here.</p>`;
}
function heatmap(year){
  const jan1 = new Date(year, 0, 1), start = addDays(jan1, -((jan1.getDay() + 6) % 7)), sets = {};
  S.sessions.forEach(s => { if (s.date.startsWith(String(year))) sets[s.date] = (sets[s.date] || 0) + s.ex.reduce((a, x) => a + x.sets.length, 0); });
  let cells = '';
  for (let i = 0; i < 53 * 7; i++){
    const d = addDays(start, i), k = dkey(d), v = sets[k] || 0, out = d.getFullYear() !== year || k > dkey();
    cells += `<i class="${out ? 'x' : v > 20 ? 'l3' : v > 12 ? 'l2' : v ? 'l1' : ''}" title="${k}${v ? `: ${v} sets` : ''}"></i>`;
  }
  return `<div class="rc-heat" role="img" aria-label="Days you trained in ${year}">${cells}</div><p class="small muted rc-legend">Less <i></i><i class="l1"></i><i class="l2"></i><i class="l3"></i> More</p>`;
}
function strengthVsBody(){
  const bw = num(P().weight); if (!bw) return '';
  const best = {}; S.sessions.forEach(s => s.ex.forEach(x => { const e = EXM[x.ex]; if (!e || isBW(e) || e.k === 'i' || !['bb','db','smith','ez','kb'].includes(e.eq)) return; /* free weights and Smith only: machines aren't comparable */ best[x.ex] = Math.max(best[x.ex] || 0, bestScore(x.ex, x.sets) + baseRes(x.ex)); }));
  const top = Object.entries(best).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return top.length ? `<h2>Strength vs body weight</h2><div class="card">${top.map(([id, v]) => `<div class="foodline"><span>${esc(EXM[id].n)}<small class="muted" style="display:block">Estimated 1 rep max ${wfmt(Math.round(v))}</small></span><b>${fmtKg(Math.round(v / bw * 100) / 100)}×</b></div>`).join('')}<p class="small muted">Your best estimated 1 rep max divided by your body weight.</p></div>` : '';
}
function yearlyList(){
  const y0 = new Date().getFullYear(), first = +firstDate().slice(0, 4), out = [];
  const life = S.sessions.reduce((a, s) => a + s.ex.reduce((b, x) => { const e = EXM[x.ex]; return b + (e && !isBW(e) && e.eq !== 'assist' ? liftedKg(x.sets) : 0); }, 0), 0);
  out.push(`<div class="card rc-life"><small>Lifted since you started</small><b>${kfmt(isLb() ? life * LB : life)} ${U()}</b><p class="small muted">${liftLike(life)}</p></div>`);
  for (let y = y0; y >= first; y--){
    const st = periodStats(`${y}-01-01`, `${y}-12-31`);
    out.push(`<section class="card rc-card"><b>${y}${y === y0 ? ' so far' : ''}</b>${heatmap(y)}${statGrid(st)}${movedList(st)}${st.wDelta != null ? `<p class="small">Body weight ${st.wDelta > 0 ? '+' : ''}${wfmt(st.wDelta)}.</p>` : ''}</section>`);
  }
  return out.join('') + strengthVsBody();
}
VIEWS.recaps = () => {
  const t = UI.rcTab || 'week', tabs = [['week','Weekly'],['month','Monthly'],['year','Yearly']];
  return `<button class="back" data-a="tab" data-t="${UI.rcFrom || 'progress'}">‹ Back</button><h1 class="pagetitle">Recaps</h1><div class="seg3" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${t === k}" data-a="rctab" data-v="${k}">${l}</button>`).join('')}</div>`
    + (t === 'month' ? monthlyList() : t === 'year' ? yearlyList() : weeklyList());
};
Object.assign(ACT, {
  recaps: t => { if (UI.tab !== 'recaps') UI.rcFrom = ['checkin', 'sedit'].includes(UI.tab) ? 'progress' : UI.tab; UI.rcTab = (t && t.dataset && t.dataset.v) || UI.rcTab || 'week'; UI.tab = 'recaps'; render(); window.scrollTo(0, 0); },
  rctab: t => { UI.rcTab = t.dataset.v; render(); window.scrollTo(0, 0); }
});
// Opening a past week from Recaps comes back to Recaps
{ const base = backFor; backFor = t => t === 'checkin' && UI.ckFrom === 'recaps' ? '<button class="back" data-a="recaps">‹ Recaps</button>' : base(t); }
// The current week isn't graded yet; the recap button opens your last full week
{ const base = vCheckin; vCheckin = () => {
    const wk = UI.ckWk || checkinWeek() || weekMon(new Date());
    if (wk !== weekMon(new Date()) || dkey(addDays(parseKey(wk), 6)) < dkey()) return base();
    return `<h1 class="pagetitle">This week</h1>${weekSoFar()}<button class="btn primary block mt" data-a="checkin" data-wk="${dkey(addDays(parseKey(wk), -7))}">See last week’s recap</button><button class="btn block mt" data-a="recaps">All recaps</button>`;
  }; }
ACT.wrapped = t => openStory(t.dataset.wk || checkinWeek() || dkey(addDays(parseKey(weekMon(new Date())), -7)));
// Progress: one clear way in
{ const base = progressOverview; progressOverview = () => base().replace(/<button class="navrow ic" data-a="wrapped" data-wk="[^"]*">([\s\S]*?)<span>Your weekly recap<small>[^<]*<\/small><\/span><\/button>/, `<button class="navrow ic" data-a="recaps">$1<span>Recaps<small>Every week, month and year</small></span></button>`); }
