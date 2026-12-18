'use strict';
/* ===================== Progress 3.0 ===================== */
const TROPHY_I = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/></svg>';
/* every personal record, newest first */
function prEvents(){
  const best = {}, out = [];
  [...S.sessions].filter(s => !s.deload).reverse().forEach(s => s.ex.forEach(x => {
    if (!EXM[x.ex] || !x.sets.length) return;
    const sc = bestScore(x.ex, x.sets);
    if (best[x.ex] && sc > best[x.ex] + .01){ const top = x.sets.reduce((a, b) => bestScore(x.ex, [b]) > bestScore(x.ex, [a]) ? b : a); out.push({date:s.date, ex:x.ex, set:top, gain:(sc / best[x.ex] - 1) * 100}); }
    best[x.ex] = Math.max(best[x.ex] || 0, sc);
  }));
  return out.reverse();
}
const setLabel = (e, s) => isBW(e) && !num(s.w) ? `${s.r} ${e.k === 't' ? 'sec' : 'reps'}` : `${wfmt(s.w)} × ${s.r}`;
const agoLabel = k => { const d = Math.round((parseKey(dkey()) - parseKey(k)) / 864e5); return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 7 ? parseKey(k).toLocaleDateString(undefined, {weekday:'long'}) : parseKey(k).toLocaleDateString(undefined, {day:'numeric', month:'short'}); };
/* a clean area chart: line, soft fill, last point marked, first and last date underneath */
function chart3(pts, unit, label){
  if (pts.length < 2) return `<p class="note">Log at least two ${unit === 'kg' && label.includes('weight') ? 'weigh-ins' : 'sessions'} to see a chart.</p>`;
  pts = pts.slice(-30);
  const W = 340, H = 150, pl = 6, pr = 6, pt = 14, pb = 6, ys = pts.map(p => p.y);
  let min = Math.min(...ys), max = Math.max(...ys); if (max - min < 1e-6){ max += 1; min -= 1; }
  const padv = (max - min) * .15; min -= padv; max += padv;
  const x = i => pl + i * (W - pl - pr) / (pts.length - 1), y = v => pt + (1 - (v - min) / (max - min)) * (H - pt - pb);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  const area = `${line} L${x(pts.length - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`, id = 'g' + Math.random().toString(36).slice(2, 7), L = pts[pts.length - 1];
  const fmtD = d => d ? parseKey(d).toLocaleDateString(undefined, {day:'numeric', month:'short'}) : '';
  return `<div class="ch3"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc)" stop-opacity=".32"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#${id})"/><path d="${line}" fill="none" stroke="var(--acc)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
    <span class="ch3-dot" style="left:${(x(pts.length - 1) / W * 100).toFixed(2)}%;top:${(y(L.y) / H * 100).toFixed(2)}%"></span>
    <div class="ch3-x"><span>${fmtD(pts[0].d)}</span><span>${fmtD(L.d)}</span></div></div>`;
}
function progressOverview(){
  const now = new Date(), mon = dkey(addDays(now, -((now.getDay() + 6) % 7)));
  const wkN = new Set(S.sessions.filter(s => s.date >= mon).map(s => s.date)).size, prs = prEvents();
  let h = `<div class="pg3-stats"><div><small>This week</small><b>${wkN}<span> of ${P().weekdays.length}</span></b></div><div><small>Week streak</small><b>${weekStreak()}</b></div><div><small>All workouts</small><b>${S.sessions.length}</b></div></div>`;
  h += `<h2>Latest records</h2>`;
  h += prs.length ? `<div class="card pg3-prs">${prs.slice(0, 3).map(p => `<div class="pg3-pr"><span class="pg3-tr">${TROPHY_I}</span><span class="grow"><b>${esc(EXM[p.ex].n)}</b><small>${agoLabel(p.date)} · +${Math.max(1, Math.round(p.gain))}%</small></span><b class="pg3-val">${setLabel(EXM[p.ex], p.set)}</b></div>`).join('')}${prs.length > 3 ? `<button class="link" data-a="ptab" data-v="lifts">See all your lifts</button>` : ''}</div>`
    : `<p class="note">Beat your best set on any exercise and it shows up here.</p>`;
  h += `<h2>Calendar</h2>` + calendarHTML();
  const lastWk = dkey(addDays(parseKey(mon), -7));
  return h;
}
function progressLifts(){
  const count = {}; S.sessions.forEach(s => s.ex.forEach(x => { if (EXM[x.ex]) count[x.ex] = (count[x.ex] || 0) + 1; }));
  const done = Object.keys(count).sort((a, b) => count[b] - count[a]);
  if (!done.length) return `<p class="note">Finish your first workout and your lifts show up here.</p>`;
  if (!done.includes(UI.pex)) UI.pex = done[0];
  const e = EXM[UI.pex], hist = exHistory(UI.pex).filter(x => !x.deload).reverse(), bw = isBW(e);
  const scores = hist.map(x => bestScore(UI.pex, x.sets)), first = scores[0], cur = Math.max(...scores), change = first ? (cur / first - 1) * 100 : 0;
  const sm = strengthMap(), cm = PART_COARSE[MG(UI.pex)], sv = cm && sm[cm];
  let h = `<div class="pg3-chips" role="tablist">${done.map(id => `<button class="chip" aria-pressed="${id === UI.pex}" data-a="pexpick" data-id="${id}">${esc(EXM[id].n)}</button>`).join('')}</div>`;
  h += `<div class="card pg3-lift"><p class="small muted" style="margin:0">${bw ? 'Best set' : 'Estimated one-rep max'}</p><div class="pg3-big"><b>${bw ? Math.round(cur) : wNum(Math.round(cur * 2) / 2)}<span>${bw ? (e.k === 't' ? ' sec' : ' reps') : ' ' + U()}</span></b>${hist.length > 1 ? `<em class="${change >= 0 ? 'up' : 'down'}">${change >= 0 ? '+' : ''}${Math.round(change)}% since you started</em>` : ''}</div>`;
  h += chart3(hist.map((x, i) => ({y:scores[i], d:x.date})), bw ? 'reps' : 'kg', `${e.n} over time`);
  if (sv) h += `<p class="small" style="margin:10px 0 0"><span class="tierpill" style="background:${tierOf(sv.ratio).c}">${tierOf(sv.ratio).n}</span> ${MNAME[cm].toLowerCase()} strength</p>`;
  h += `</div><h2>Last sessions</h2><div class="card">${hist.slice(-6).reverse().map(x => `<div class="foodline"><span>${agoLabel(x.date)}</span><span class="small muted">${setsText(e, x.sets)}</span></div>`).join('')}</div>`;
  if (!bw) h += `<p class="note">The one-rep max is estimated from your best set, so both weight and reps count.</p>`;
  return h;
}
function progressBody(){
  const bw = [...S.bw].sort((a, b) => a.d < b.d ? -1 : 1), p = P();
  let h = `<div class="card pg3-lift"><div class="spread"><p class="small muted" style="margin:0">Body weight</p><button class="btn sm" data-a="weigh">Log weight</button></div>`;
  if (bw.length){
    const cur = bw[bw.length - 1].kg, ch = cur - bw[0].kg;
    h += `<div class="pg3-big"><b>${wNum(cur)}<span> ${U()}</span></b>${bw.length > 1 ? `<em class="neutral">${ch > 0 ? '+' : ''}${wfmt(Math.round(ch * 10) / 10)} since ${parseKey(bw[0].d).toLocaleDateString(undefined, {day:'numeric', month:'short'})}</em>` : ''}</div>`;
    h += chart3(bw.map(b => ({y:b.kg, d:b.d})), 'kg', 'Body weight over time');
    if (p.goalWeight){
      const start = bw[0].kg, total = p.goalWeight - start, doneKg = cur - start, k = total ? Math.max(0, Math.min(1, doneKg / total)) : 1;
      h += `<div class="pg3-goal"><div class="spread small"><span>Goal: ${wfmt(p.goalWeight)}</span><b>${Math.abs(p.goalWeight - cur) < .3 ? 'Reached!' : `${wfmt(Math.round(Math.abs(p.goalWeight - cur) * 10) / 10)} to go`}</b></div><span class="st3-bar"><i style="width:${(k * 100).toFixed(0)}%"></i></span></div>`;
    }
  } else h += `<p class="note">Log your weight to see it here.</p>`;
  h += `</div>` + photosCard() + cardioWeekHTML();
  return h;
}
function progressHistory(){
  if (!S.sessions.length) return `<button class="btn block mb" data-a="selog">+ Log a past workout</button><p class="note">No workouts yet. Your first one is waiting on the Today tab.</p>`;
  return `<button class="btn block mb" data-a="selog">+ Log a past workout</button>` + S.sessions.slice(0, 60).map((s, i) => { const d = parseKey(s.date), sets = s.ex.reduce((a, x) => a + x.sets.length, 0);
    return `<details class="pg3-h"><summary><span class="pl4-day"><b>${DOW[d.getDay()]}</b><small>${d.getDate()}</small></span><span class="grow"><b>${esc(s.name)}</b><small>${d.toLocaleDateString(undefined, {month:'short', year:'numeric'})} · ${Math.round(s.dur / 60)} min · ${sets} sets${s.deload ? ' · deload' : ''}</small></span>${s.prs ? `<span class="pg3-badge">${TROPHY_I}${s.prs}</span>` : ''}</summary>
      <div class="pg3-hb">${s.ex.map(x => EXM[x.ex] ? `<div class="foodline"><span>${esc(EXM[x.ex].n)}</span><span class="small muted">${setsText(EXM[x.ex], x.sets)}</span></div>` : '').join('')}<div class="row mt"><button class="btn sm" data-a="sedit" data-i="${i}">Edit</button><button class="btn sm danger" data-a="delsess" data-i="${i}">Delete</button></div></div></details>`; }).join('');
}
function recapsBody(){
  const t = UI.rcTab || 'week';
  return `<div class="seg3 rc-sub" role="tablist">${[['week','Weekly'],['month','Monthly'],['year','Yearly']].map(([k, l]) => `<button role="tab" aria-selected="${t === k}" data-a="rctab" data-v="${k}">${l}</button>`).join('')}</div>`
    + (t === 'month' ? monthlyList() : t === 'year' ? yearlyList() + `<button class="navrow" data-a="review"><span>Your review<small>Everything since your first workout</small></span></button>` : weeklyList());
}
function vProgress(){
  const tab = UI.ptab || 'overview';
  const tabs = [['overview','Overview'],['lifts','Lifts'],['body','Body'],['history','History'],['recaps','Recaps']];
  let h = `<div class="topbar">${menuBtn()}</div><h1 class="pagetitle">Progress</h1><div class="seg3 pg-tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" data-a="ptab" data-v="${k}">${l}</button>`).join('')}</div>`;
  return h + (tab === 'lifts' ? progressLifts() : tab === 'body' ? progressBody() : tab === 'history' ? progressHistory() : tab === 'recaps' ? recapsBody() : progressOverview());
}
Object.assign(ACT, {
  ptab: t => { UI.ptab = t.dataset.v; render(); window.scrollTo(0, 0); },
  pexpick: t => keepScroll(() => { UI.pex = t.dataset.id; })
});
