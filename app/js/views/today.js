'use strict';
/* ---- Today ---- */
function heroCard(){
  const pg = S.program, prof = P(), now = new Date(), tk = dkey(), L = look();
  const planned = prof.weekdays.includes(now.getDay()), doneToday = S.sessions.some(s => s.date === tk), nw = pg.workouts[pg.next];
  const nd = nextDayLabel(), when = T(!nd ? 'your next gym day' : nd), nextW = T('next {0}').replace('{0}', when);
  let tag, title, meta, act = '', photo = 'gym-interior';
  if (!nw || !nw.slots.length){ tag = 'Heads up'; title = 'No exercises fit'; meta = 'Switch some equipment back on in Profile settings.'; act = `<button class="btn primary" data-a="profileedit">Open settings</button>`; }
  else {
    const sets = nw.slots.reduce((a, s) => a + s.sets, 0), m = missedDay(); photo = wPhoto(pg.next);
    meta = `${nw.slots.length} exercises · ${estMin(nw)} min · ${sets} sets`;
    if (doneToday){ tag = 'Done for today'; title = 'Nice work'; meta = T('Next up: {0}, {1}.').replace('{0}', esc(T(wTitle(nw)))).replace('{1}', when); act = `<button class="btn glass" data-a="pickw">Train again</button>`; photo = 'dumbbell-rack'; }
    else if (planned && S.skipDay === tk){ tag = `${T('Skipped today')} · ${nextW}`; title = esc(wTitle(nw)); act = `<button class="btn glass" data-a="unskip">Undo skip</button>`; }
    else if (planned){ tag = 'Today'; title = esc(wTitle(nw)); act = `<button class="btn primary" data-a="start" data-w="${pg.next}">Start workout</button><button class="btn glass" data-a="skipday">Skip today</button>`; }
    else if (m !== null){ tag = `You missed ${DOWL[m]}`; title = esc(wTitle(nw)); act = `<button class="btn primary" data-a="start" data-w="${pg.next}">Catch up now</button>`; }
    else { tag = `${T('Rest day')} · ${nextW}`; title = esc(wTitle(nw)); act = `<button class="btn glass" data-a="start" data-w="${pg.next}">Train anyway</button><button class="btn glass" data-a="xday">Extra day</button>`; }
  }
  // labelled, so nobody has to guess what the two small buttons do
  const icons = nw && nw.slots.length ? `<div class="h3-sub"><button class="h3-lnk" data-a="herolist" aria-expanded="${!!UI.heroOpen}">${LIST_I}<span>${UI.heroOpen ? 'Hide exercises' : 'See exercises'}</span></button>${doneToday ? '' : `<button class="h3-lnk" data-a="pickw">${SWAP_I}<span>Change workout</span></button>`}</div>` : '';
  return `<section class="h3 ${L.photos ? 'h3ph' : ''}" ${L.photos ? `style="--img:url('${IMG(photo)}')"` : ''}><div class="h3-in"><span class="h3-tag">${tag}</span><h2>${title}</h2><p class="h3-meta">${meta}</p><div class="h3-act">${act}</div>${icons}</div></section>${UI.heroOpen && nw && nw.slots.length ? `<div class="card h3-list">${todayList(nw)}</div>` : ''}`;
}
function weekStrip3(){
  const now = new Date(), mon = addDays(now, -((now.getDay() + 6) % 7)), tk = dkey(now);
  let h = '<div class="wk3" aria-label="This week. Outlined days are done, dots are gym days, crossed-out days were skipped.">';
  for (let i = 0; i < 7; i++){
    const d = addDays(mon, i), k = dkey(d), dow = d.getDay();
    const done = S.sessions.some(s => s.date === k), skip = !done && (S.skipped || []).includes(k);
    const cls = [P().weekdays.includes(dow) ? 'plan' : '', done ? 'done' : '', skip ? 'skip' : '', k === tk ? 'now' : ''].join(' ');
    h += `<div class="d3 ${cls}"><span translate="no">${T(DOW[dow]).charAt(0).toUpperCase()}</span><i>${d.getDate()}</i></div>`;
  }
  return h + '</div>';
}
function statTiles(){
  const now = new Date(), mon = dkey(addDays(now, -((now.getDay() + 6) % 7)));
  const done = new Set(S.sessions.filter(s => s.date >= mon && !s.deload).map(s => s.date)).size, planned = P().weekdays.length;
  let second;
  if (S.food.enabled){
    const t = foodTarget(), pr = (S.food.log[dkey()] || []).reduce((a, f) => a + num(f.p), 0);
    second = `<button class="st3" data-a="tab" data-t="food"><small>Protein today</small><b>${Math.round(pr)} g</b><span class="st3-bar"><i style="width:${Math.min(100, pr / Math.max(1, t.p) * 100)}%"></i></span></button>`;
  } else {
    const sets = S.sessions.filter(s => s.date >= mon).reduce((a, s) => a + s.ex.reduce((b, x) => b + x.sets.length, 0), 0);
    second = `<div class="st3"><small>Sets this week</small><b>${sets}</b><em>hard sets</em></div>`;
  }
  return `<div class="st3s"><div class="st3"><small>This week</small><b>${done} of ${planned}</b><em>workouts</em></div>${second}</div>`;
}
function fuelPart(){
  const pg = S.program, nw = pg.workouts[pg.next], now = new Date();
  if (!nw || !nw.slots.length || S.sessions.some(s => s.date === dkey())) return '';
  const planned = P().weekdays.includes(now.getDay());
  return (planned || missedDay() !== null || (S.fuel || []).some(f => Date.now() - f.t < 4 * H)) ? fuelCard(nw) : '';
}
function foodCard3(){
  if (!S.food.enabled) return '';
  const t = foodTarget(), list = S.food.log[dkey()] || [], kc = list.reduce((a, f) => a + num(f.kcal), 0);
  return `<button class="row-card" style="width:100%;border:0;text-align:left" data-a="tab" data-t="food"><span class="grow"><b>Food</b><small>${Math.round(kc)} of ${t.kcal} kcal</small><span class="st3-bar"><i style="width:${Math.min(100, kc / Math.max(1, t.kcal) * 100)}%"></i></span></span><span aria-hidden="true">›</span></button>`;
}
function vToday(){
  if (S.active) return vWorkout();
  run('today.before'); // checks that can change the plan first (easy weeks over, a missed day)
  const prof = P(), now = new Date(), hr = now.getHours(), L = look();
  const greet = hr < 5 ? 'Good night' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  let h = `<header class="t3-top"><div><small>${now.toLocaleDateString(undefined, {weekday:'long', day:'numeric', month:'short'})}</small><h1>${greet}${prof.name ? ', ' + esc(prof.name) : ''}</h1></div>${menuBtn()}</header>${slot('today.header')}`;
  const parts = {whatsnew:whatsNewCard, recap:() => { const w = checkinDue(); return w ? checkinCard(w) : ''; }, deload:deloadCard, hero:() => slot('today.top') + heroCard(), week:() => weekStrip3() + slot('today.afterWeek'), stats:statTiles, fuel:fuelPart, supps:suppCard, quick:quickTiles, food:foodCard3};
  L.cards.forEach(c => { if (c.on && parts[c.id] && !(simple() && SIMPLE_HIDE.includes(c.id)) && cardAllowed(c.id)) h += parts[c.id](); });
  run('today.after'); // popups: What's new, the tour
  return h;
}

/* ---- Look and feel settings ---- */
function vLook(){
  const L = look(), mode = S.settings.theme || 'auto';
  const row = (title, sub, body) => `<section class="lk"><div class="lk-h"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${body}</section>`;
  let h = `<h1 class="pagetitle">Look and feel</h1><p class="muted small">Changes show right away, everywhere in the app.</p>`;
  h += row('Style', 'A starting point. Change anything below afterwards.', `<div class="lk-presets">${Object.entries(PRESETS).map(([k, p]) => `<button class="lk-pre ${k}" aria-pressed="${L.preset === k}" data-a="lkpreset" data-v="${k}"><span class="lk-mini"><i></i><i></i><i></i></span><b>${p.n}</b><small>${p.d}</small></button>`).join('')}</div>`);
  h += row('Mode', 'Device follows your phone’s setting.', `<div class="chips">${[['auto','Device'],['dark','Dark'],['light','Light']].map(([v, l]) => `<button class="chip" aria-pressed="${mode === v}" data-a="lkmode" data-v="${v}">${l}</button>`).join('')}</div>`);
  h += row('Accent colour', 'Buttons, highlights and progress.', `<div class="lk-sw">${ACCENTS.map(([c, n]) => `<button class="sw3" style="--c:${c}" aria-pressed="${L.accent.toLowerCase() === c.toLowerCase()}" data-a="lkacc" data-v="${c}" aria-label="${n}"></button>`).join('')}<label class="sw3 custom" aria-label="Pick your own colour"><input type="color" data-in="lkacc" value="${L.accent}"><span>+</span></label></div><p class="small muted" style="margin:8px 0 0">${(ACCENTS.find(([c]) => c.toLowerCase() === L.accent.toLowerCase()) || [0, 'Your own: ' + L.accent.toUpperCase()])[1]}</p>`);
  h += row('Background', 'In light mode you get a light version of it.', `<div class="lk-sw">${Object.entries(BGS).map(([k, b]) => `<button class="sw3 bg" style="--c:${b.d[0]};--c2:${b.d[1]}" aria-pressed="${L.bg === k}" data-a="lkbg" data-v="${k}" aria-label="${b.n}"></button>`).join('')}<label class="sw3 bg custom" style="--c:${L.bgCustom}" aria-label="Pick your own background"><input type="color" data-in="lkbg" value="${L.bgCustom || '#0B0C0E'}"><span>+</span></label></div><p class="small muted" style="margin:8px 0 0">${L.bg === 'custom' ? 'Your own' : BGS[L.bg].n}</p>`);
  h += row('Corners', '', `<div class="chips">${Object.entries(RADII).map(([k, r]) => `<button class="chip lk-rad" style="--rr:${r.c}px" aria-pressed="${L.radius === k}" data-a="lkrad" data-v="${k}"><span class="lk-corner"></span>${r.n}</button>`).join('')}</div>`);
  h += row('Icons', '', `<div class="chips">${[['outline','Outline'],['filled','Filled'],['bold','Bold']].map(([v, l]) => `<button class="chip" aria-pressed="${L.icons === v}" data-a="lkicon" data-v="${v}">${l}</button>`).join('')}</div>`);
  h += row('Details', '', `<div class="tog"><span>Photos<small>Gym photos on Today and your workouts</small></span>${sw(L.photos, 'lktog', 'data-k="photos"')}</div><div class="tog"><span>Effects<small>Glass, glow and smooth motion</small></span>${sw(L.fx, 'lktog', 'data-k="fx"')}</div>`);
  h += row('Text size', 'Everything in the app gets bigger, buttons too.', `<div class="chips">${[['m','Normal'],['l','Large'],['xl','Extra large']].map(([v, l]) => `<button class="chip" aria-pressed="${(L.text || 'm') === v}" data-a="lktext" data-v="${v}">${l}</button>`).join('')}</div>`);
  h += row('Workout screen', 'Focus mode shows one exercise at a time with big buttons. List shows all exercises at once.', `<div class="chips">${[['focus','Focus mode'],['list','List']].map(([v, l]) => `<button class="chip" aria-pressed="${(L.workout || 'focus') === v}" data-a="lkworkout" data-v="${v}">${l}</button>`).join('')}</div>`);
  h += row('Animations', deviceReducesMotion() ? 'Your device asks apps to reduce motion, so with “Follow my device” animations are off. Pick “Always on” to see them.' : 'Zooming, sliding and fading.', `<div class="chips">${[['auto','Follow my device'],['on','Always on'],['off','Off']].map(([v, l]) => `<button class="chip" aria-pressed="${(L.motion || 'auto') === v}" data-a="lkmotion" data-v="${v}">${l}</button>`).join('')}</div>`);
  h += row('Tab order', 'The first tab is where Spotter opens.', L.tabs.map((k, i) => `<div class="lk-ord"><span>${navIcon(k)}${TABN[k]}</span><span><button class="ic3 sm" data-a="lktab" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Move ${TABN[k]} up">↑</button><button class="ic3 sm" data-a="lktab" data-i="${i}" data-d="1" ${i < 3 ? '' : 'disabled'} aria-label="Move ${TABN[k]} down">↓</button></span></div>`).join(''));
  h += row('Cards on Today', 'Turn cards on or off and change their order. Some only show up when they’re useful, like the weekly recap.', L.cards.map((c, i) => !cardAllowed(c.id) ? '' : `<div class="lk-ord"><span>${sw(c.on, 'lkcard', `data-i="${i}"`)}${(TODAY_CARDS.find(([id]) => id === c.id) || [0, c.id])[1]}</span><span><button class="ic3 sm" data-a="lkcardmv" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button class="ic3 sm" data-a="lkcardmv" data-i="${i}" data-d="1" ${i < L.cards.length - 1 ? '' : 'disabled'} aria-label="Move down">↓</button></span></div>`).join(''));
  h += `<button class="btn block mt" data-a="lkreset">Reset to the default look</button>`;
  return h;
}
const keepScroll = fn => { const y = window.scrollY; fn(); render(); window.scrollTo(0, y); };
Object.assign(ACT, {
  fab: () => openSheet({type:'fab'}),
  fabgo: t => {
    const go = t.dataset.go; closeSheet();
    if (go === 'tab'){ ACT.tab(t); return; }
    if (go === 'water'){ UI.foodDate = dkey(); ACT.water(t); toast('+250 ml water'); return; }
    ACT[go](t);
  },
  herolist: () => keepScroll(() => { UI.heroOpen = !UI.heroOpen; }),
  wnopen: () => openSheet({type:'whatsnew'}),
  wnclose: () => { S.settings.seenNew = WHATSNEW.v; save(); closeSheet(); render(); },
  wnlook: () => { S.settings.seenNew = WHATSNEW.v; save(); closeSheet(); UI.tab = 'look'; render(); window.scrollTo(0, 0); },
  lkpreset: t => keepScroll(() => { const L = look(), p = PRESETS[t.dataset.v]; Object.assign(L, {preset:t.dataset.v, radius:p.radius, photos:p.photos, fx:p.fx}); save(); }),
  lktext: t => keepScroll(() => { look().text = t.dataset.v; save(); }),
  lkmode: t => keepScroll(() => { S.settings.theme = t.dataset.v; save(); }),
  lkacc: t => keepScroll(() => { look().accent = t.dataset.v; save(); }),
  lkbg: t => keepScroll(() => { look().bg = t.dataset.v; save(); }),
  lkrad: t => keepScroll(() => { look().radius = t.dataset.v; save(); }),
  lkicon: t => keepScroll(() => { look().icons = t.dataset.v; save(); }),
  lkmotion: t => keepScroll(() => { look().motion = t.dataset.v; save(); }),
  lktog: t => keepScroll(() => { const L = look(), k = t.dataset.k; L[k] = !L[k]; save(); }),
  lktab: t => keepScroll(() => { const L = look(), i = +t.dataset.i, j = i + +t.dataset.d; if (j < 0 || j > 3) return; [L.tabs[i], L.tabs[j]] = [L.tabs[j], L.tabs[i]]; save(); }),
  lkcard: t => keepScroll(() => { const c = look().cards[+t.dataset.i]; c.on = !c.on; save(); }),
  lkcardmv: t => keepScroll(() => { const L = look(), i = +t.dataset.i, j = i + +t.dataset.d; if (j < 0 || j >= L.cards.length) return; [L.cards[i], L.cards[j]] = [L.cards[j], L.cards[i]]; save(); }),
  lkreset: () => confirmSheet('Go back to the default look? Your training data isn’t touched.', 'Reset the look', () => { S.settings.look = null; S.settings.theme = 'auto'; look(); save(); render(); })
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.in === 'lkacc' && /^#[0-9a-f]{6}$/i.test(t.value)) keepScroll(() => { look().accent = t.value; save(); });
  if (t.dataset.in === 'lkbg' && /^#[0-9a-f]{6}$/i.test(t.value)) keepScroll(() => { const L = look(); L.bg = 'custom'; L.bgCustom = t.value; save(); });
});
