'use strict';
/* ===================== Profile 3.0: level, badges, strength ===================== */
const BADGE_I = {
  step:'<path d="M5 17l5-5 4 4 5-8"/><path d="M15 8h4v4"/>',
  fire:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5"/>',
  crown:'<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
  bars:'<path d="M6 20V10M12 20V4M18 20v-7"/>',
  trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  week:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 15l2.5 2.5L16 13"/>',
  scale:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 10a4 4 0 0 1 7 0M12 10l1.5-2"/>',
  gold:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7"/>',
  diamond:'<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 18M15 3l-3 18"/>',
  star:'<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.5 6.4 20.4l1.1-6.3L3 9.7l6.2-.9z"/>',
  recap:'<path d="M4 4h16v16H4z"/><path d="M8 15l3-3 2 2 3-4"/>',
  heart:'<path d="M3 12h4l2-5 4 10 2-5h6"/>'
};
function badges(sm){
  const n = S.sessions.length, sets = S.sessions.reduce((a, s) => a + s.ex.reduce((b, e) => b + e.sets.length, 0), 0), prs = S.sessions.reduce((a, s) => a + (s.prs || 0), 0);
  const tiers = Object.values(sm).filter(Boolean).map(v => TIERS.indexOf(tierOf(v.ratio))), best = Math.max(-1, ...tiers);
  const silver = BODY_M.filter(m => sm[m] && sm[m].ratio >= TIERS[2].min).length, ck = (S.checkins || []).length, cardio = (S.cardio || []).length;
  const b = (id, icon, name, d, have, need, unit) => ({id, icon, name, d, have:Math.min(have, need), need, unit, ok:have >= need});
  return [
    b('first', 'step', 'First step', 'Finish your first workout', n, 1, 'workout'),
    b('regular', 'fire', 'Regular', 'Finish 10 workouts', n, 10, 'workouts'),
    b('dedicated', 'fire', 'Dedicated', 'Finish 50 workouts', n, 50, 'workouts'),
    b('centurion', 'crown', 'Centurion', 'Finish 100 workouts', n, 100, 'workouts'),
    b('volume', 'bars', 'Volume', 'Log 500 sets', sets, 500, 'sets'),
    b('record', 'trophy', 'New record', 'Set your first personal best', prs, 1, 'record'),
    b('breaker', 'trophy', 'Record breaker', 'Set 25 personal bests', prs, 25, 'records'),
    b('perfect', 'week', 'Perfect week', 'Do all your planned workouts in one week', perfectWeek() ? 1 : 0, 1, ''),
    b('scale', 'scale', 'On the scale', 'Weigh in 7 days in a row', weighStreak(), 7, 'days'),
    b('golden', 'gold', 'Golden', 'Get a muscle to Gold', best >= 3 ? 1 : 0, 1, ''),
    b('diamond', 'diamond', 'Diamond', 'Get a muscle to Diamond', best >= 4 ? 1 : 0, 1, ''),
    b('allround', 'star', 'All-rounder', 'Get every muscle to Silver or better', silver, BODY_M.length, 'muscles'),
    b('recap', 'recap', 'Checked in', 'Finish 4 weekly check-ins', ck, 4, 'check-ins'),
    b('cardio', 'heart', 'Cardio fan', 'Log 10 cardio sessions', cardio, 10, 'sessions')
  ];
}

function vProfile(){
  const p = P(), L = levelInfo(), sm = strengthMap(), bd = badges(sm), earned = bd.filter(x => x.ok).length;
  const prs = S.sessions.reduce((a, s) => a + (s.prs || 0), 0), C = 2 * Math.PI * 34, k = L.need ? L.into / L.need : 0;
  const xp = extraOn('xp') && !simple(); // levels and badges are an Extra
  let h = `<div class="topbar">${menuBtn()}</div><section class="pf3-head"><div class="pf3-av"><svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="34" fill="none" stroke="var(--line)" stroke-width="4"/><circle cx="38" cy="38" r="34" fill="none" stroke="var(--acc)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(C * k).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 38 38)"/></svg><b>${esc((p.name || 'You').slice(0, 1).toUpperCase())}</b>${xp ? `<span class="pf3-lv">${L.lv}</span>` : ''}</div>
    <div class="pf3-who"><h1>${esc(p.name || 'You')}</h1>${xp ? `<p>Level ${L.lv} · ${titleOf(L.lv)}</p><p class="pf3-xp">${L.into} of ${L.need} XP to level ${L.lv + 1} <button class="link" data-a="xphow">How XP works</button></p>` : ''}</div></section>`;
  h += `<div class="pg3-stats"><div><small>Workouts</small><b>${S.sessions.length}</b></div>${prs ? `<div><small>Records</small><b>${prs}</b></div>` : `<div><small>Sets</small><b>${S.sessions.reduce((a, s) => a + s.ex.reduce((b, e) => b + e.sets.length, 0), 0)}</b></div>`}${xp ? `<div><small>Badges</small><b>${earned}<span> of ${bd.length}</span></b></div>` : ''}</div>`;
  h += slot('profile.top') + `<h2>Your body</h2>` + bodyCard();
  const tested = BODY_M.filter(m => sm[m]).sort((a, b) => sm[b].ratio - sm[a].ratio), untested = BODY_M.filter(m => !sm[m]);
  h += `<h2>Strength</h2>`;
  if (tested.length) h += `<div class="pf3-str">${tested.map(m => { const t = tierOf(sm[m].ratio); return `<button class="pf3-tile" data-a="muscle" data-m="${m}"><span class="pf3-dot" style="background:${t.c}"></span><span class="grow"><b>${GN(m)}</b><small>${esc(EXM[sm[m].id].n)}</small></span><span class="pf3-tier" style="color:${t.c}">${t.n}</span></button>`; }).join('')}</div>`;
  else h += `<p class="note">Finish a workout and your muscles get their first ranks.</p>`;
  // a brand-new lifter sees only Iron: say that's the normal start, not a verdict
  if (tested.length && tested.every(m => tierOf(sm[m].ratio).n === TIERS[0].n)) h += `<p class="note">Everyone starts at Iron. Your ranks go up as your lifts do.</p>`;
  if (untested.length) h += `<p class="note"><span>Not tested yet:</span> <span translate="no">${untested.map(m => T(GN(m)).toLowerCase()).join(", ")}</span>. <button class="link" data-a="strhow">How ranks work</button></p>`;
  else h += `<p class="note"><button class="link" data-a="strhow">How ranks work</button></p>`;
  if (xp) h += `<h2>Badges</h2><div class="pf3-badges">${bd.sort((a, b) => (b.ok - a.ok) || (b.have / b.need - a.have / a.need)).map(x => `<button class="pf3-badge ${x.ok ? 'on' : ''}" style="--tc:${x.tier.c}" data-a="badge" data-id="${x.id}">${medal(x)}<b>${x.name}</b><small>${x.ok ? x.tier.n : x.need > 1 ? `${x.have} of ${x.need}` : 'Locked'}</small></button>`).join('')}</div>`;
  return h;
}
SHEETS.badge = s => { const bd = badges(strengthMap()).find(x => x.id === s.id); if (!bd) return '';
  return `<div class="pf3-bs">${medal(bd, 110)}<h2>${bd.name}</h2><p><span class="tierpill" style="background:${bd.tier.c}">${bd.tier.n} badge</span></p><p class="muted">${bd.d}.</p>${bd.ok ? `<p class="pf3-earned">${CHECK_I} Earned</p>` : bd.need > 1 ? `<div class="pf3-bprog"><div class="spread small"><span>Progress</span><b>${bd.have} of ${bd.need} ${bd.unit}</b></div><span class="st3-bar"><i style="width:${(bd.have / bd.need * 100).toFixed(0)}%"></i></span></div>` : `<p class="small muted">Not earned yet.</p>`}</div><button class="btn block mt" data-a="sclose">Close</button>`; };
SHEETS.xphow = () => `<h2>How XP works</h2><div class="pf3-xpl">${[['Finish a workout','50 XP'],['Every set','10 XP'],['Personal best','25 XP'],['Cardio','20 XP + 1 per minute'],['Weekly check-in','30 XP'],['Weigh-in','5 XP']].map(([a, b]) => `<div class="foodline"><span>${a}</span><b>${b}</b></div>`).join('')}</div><p class="note">Levels get a little longer each time. New titles at level 3, 6, 10, 15, 20 and 30.</p><button class="btn block mt" data-a="sclose">Got it</button>`;
SHEETS.strhow = () => `<h2>How ranks work</h2><div class="prose"><p>Each muscle group gets a rank from Iron to Diamond, based on your best lift for it.</p><p>Spotter compares that lift with typical standards for your body weight (${wfmt(P().weight)}), height, age and sex. Height is used to separate muscle from extra body weight.</p><p>They’re estimates, for fun and motivation.</p></div><div class="legend mm-legend" style="justify-content:flex-start">${TIERS.map(t => `<span><i style="background:${t.c}"></i>${t.n}</span>`).join('')}</div><button class="btn block mt" data-a="sclose">Got it</button>`;
Object.assign(ACT, {
  badge: t => openSheet({type:'badge', id:t.dataset.id}),
  xphow: () => openSheet({type:'xphow'}),
  strhow: () => openSheet({type:'strhow'})
});

/* ---------- one scale everywhere: Iron, Bronze, Silver, Gold, Diamond ---------- */
// This week: Iron = rested, Bronze = light, Silver = building, Gold = on target, Diamond = above target.
const WEEK_TIER_MEANING = ['rested', 'below the minimum', 'growing', 'in the ideal range', 'above the ideal range'];
function mmFills(){
  const mode = UI.bodyMode || 'week';
  const legend = (extra) => c => TIERS.map(t => `<span><i style="background:${t.c}"></i>${t.n}</span>`).join('') + (extra ? `<span><i style="background:${c.idle}"></i>${extra}</span>` : '');
  if (mode === 'week'){ const f = weekParts(); return {fill:(g, c) => TIERS[heatLevel(g, f[g] || 0)].c, legend:legend('')}; }
  const sm = strengthMap();
  return {fill:(g, c) => { const m = PART_COARSE[g], v = m && sm[m]; return v ? tierOf(v.ratio).c : c.idle; }, legend:legend('Not tested')};
}
function mmInfo(){
  const z = UI.mm;
  if (z.stage === 'muscle' && z.part) return `<div class="mm-info">${partPanel(z.part)}</div>`;
  const mode = UI.bodyMode || 'week';
  const note = mode === 'recovery' ? 'An estimate: big muscles need about 72 hours after hard training, small ones about 48, more with more sets. Tap a muscle for details.' : `${mode === 'week' ? 'Gold means a muscle is on target this week. ' : ''}Tap a muscle to zoom in.`;
  return `<div class="legend mm-legend">${mmFills().legend(mmPalette())}</div><p class="note" style="text-align:center;margin-bottom:0">${note}</p>`;
}
function partPanel(g){
  return (UI.bodyMode === 'recovery' ? recoveryLine(g) : '') + partPanelBody(g);
}
function partPanelBody(g){
  const v = weekParts()[g] || 0, st = partStats(g), mn = partMin(g), mx = partMax(g), wt = TIERS[heatLevel(g, v)];
  const sm = strengthMap(), cm = PART_COARSE[g], sv = cm && sm[cm];
  const ago = st.last ? (() => { const d = Math.round((parseKey(dkey()) - parseKey(st.last)) / 864e5); return d === 0 ? 'today' : d === 1 ? 'yesterday' : d < 7 ? parseKey(st.last).toLocaleDateString(undefined, {weekday:'long'}) : `${d} days ago`; })() : 'not yet';
  let h = `<div class="mz-row"><div><small>This week</small><b><span class="tierpill" style="background:${wt.c}">${wt.n}</span></b></div>${sv ? `<div><small>Strength</small><b><span class="tierpill" style="background:${tierOf(sv.ratio).c}">${tierOf(sv.ratio).n}</span></b></div>` : ''}<div><small>Last trained</small><b>${ago}</b></div></div>`;
  h += `<div class="spread small"><span class="muted">${halfs(v)} sets · ideal ${partIdeal(g)}–${partIdealHi(g)} · ${WEEK_TIER_MEANING[heatLevel(g, v)]}</span></div><span class="st3-bar"><i style="width:${Math.min(100, v / mx * 100)}%;background:${wt.c}"></i></span><p class="small mz-advice">${partAdvice(g, v)}</p>`;
  if (st.ex.length) h += `<h3 class="mt">This week</h3>${st.ex.slice(0, 5).map(([id, e]) => `<div class="foodline"><span>${esc(EXM[id].n)}</span><b>${halfs(e.sets * e.w)} set${e.sets * e.w === 1 ? '' : 's'}${e.w < 1 ? ' <small class="muted">(helper)</small>' : ''}</b></div>`).join('')}`;
  return h;
}
/* badges get a rank by how hard they are, and shine in that metal */
const BADGE_TIER = {first:1, record:1, perfect:1, scale:1, regular:2, volume:2, recap:2, cardio:2, golden:2, dedicated:3, breaker:3, allround:3, centurion:4, diamond:4};
{ const base = badges; badges = sm => base(sm).map(b => ({...b, tier:TIERS[BADGE_TIER[b.id] || 1]})); }
function medal(bd, size = 64){
  const C = 2 * Math.PI * 28, k = bd.need ? bd.have / bd.need : 0, tc = (bd.tier || TIERS[1]).c;
  return `<svg class="medal ${bd.ok ? 'on' : ''}" viewBox="0 0 64 64" width="${size}" height="${size}" style="--tc:${tc}" aria-hidden="true">
    ${bd.ok ? '' : `<circle cx="32" cy="32" r="28" fill="none" stroke="var(--line)" stroke-width="3"/>${k > 0 ? `<circle cx="32" cy="32" r="28" fill="none" stroke="${tc}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(C * k).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/>` : ''}`}
    <path d="M32 7l21 12v26L32 57 11 45V19z" class="medal-hex"/>
    <g transform="translate(20 20)" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="medal-i"><svg viewBox="0 0 24 24" width="24" height="24">${BADGE_I[bd.icon] || BADGE_I.star}</svg></g></svg>`;
}
