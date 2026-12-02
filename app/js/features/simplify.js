'use strict';
/* =====================================================================
   Simpler Spotter: every feature in one place, and extras off until you
   want them. Loaded last, so it decides what shows where.
   ===================================================================== */

/* ---------- Extras: off by default, one switch each ---------- */
const EXTRAS = [
  ['food', 'Food tracker', 'Calories, macros, water and the barcode scanner'],
  ['caffeine', 'Pre-workout caffeine', 'Track your pre-workout and caffeine, with safety warnings'],
  ['supps', 'Supplements', 'Creatine and more, with reminders'],
  ['cardio', 'Cardio', 'Log treadmill, bike and other cardio'],
  ['photos', 'Progress photos', 'Private photos behind a PIN'],
  ['xp', 'Levels and badges', 'XP, levels and 14 badges to earn'],
  ['plans', 'Several plans', 'Save more than one plan and switch between them'],
  ['rir', 'Reps left in the tank', 'Log how many more reps you could have done (RIR)'],
  ['geo', 'Know when I’m at the gym', 'Android app: a nudge when you arrive, a reminder when you leave']
];
function extrasInit(){
  if (S.settings.extras) return;
  const ses = S.sessions.length > 0; // existing users keep what they already use
  S.settings.extras = {
    caffeine:(S.fuel || []).length > 0, supps:(S.supps || []).length > 0, cardio:(S.cardio || []).length > 0,
    photos:!!S.pin, xp:false, plans:(S.plans || []).length > 1
  };
  if (!ses) S.food.enabled = false;
}
const extraOn = k => { extrasInit(); return k === 'food' ? !!S.food.enabled : k === 'rir' ? !!S.settings.rir : k === 'geo' ? !!S.settings.geo : !!S.settings.extras[k]; };
function setExtra(k, on){
  if (k === 'food') S.food.enabled = on;
  else if (k === 'rir') S.settings.rir = on;
  else if (k === 'geo'){ if (on){ ACT.geotog(); return; } S.settings.geo = false; }
  else S.settings.extras[k] = on;
  save(); keepScroll(() => {}); toast(on ? 'On' : 'Off');
}
ACT.extra = t => setExtra(t.dataset.k, !extraOn(t.dataset.k));

/* ---------- Today: the workout, the week, and only what you switched on ---------- */
function cardAllowed(id){
  if (id === 'whatsnew' || id === 'recap' || id === 'quick') return false; // What's new pops up once; recaps live in Progress; + does quick logging
  if (id === 'stats' || id === 'food') return extraOn('food');
  if (id === 'fuel') return extraOn('caffeine');
  if (id === 'supps') return extraOn('supps');
  return true;
}
// What's new: shown once after an update, then only in Settings › About
{ const base = vToday; vToday = () => {
    const h = base();
    if (!S.active && S.onboarded && S.settings.seenNew !== WHATSNEW.v && !UI.sheet && !UI.sq){ S.settings.seenNew = WHATSNEW.v; save(); setTimeout(() => openSheet({type:'whatsnew'}), 400); }
    return h; }; }
// + button: start, weight, sleep, and the extras you use
SHEETS.fab = () => {
  const pg = S.program, items = [];
  if (!S.active && pg && pg.workouts[pg.next]) items.push(['start', 'Start workout', esc(wTitle(pg.workouts[pg.next])), `data-w="${pg.next}"`]);
  if (S.active) items.push(['tab', 'Back to your workout', esc(S.active.name), 'data-t="today"']);
  items.push(['weigh', 'Weight', 'Today’s weigh-in', ''], ['sleep', 'Sleep', 'Last night', '']);
  if (extraOn('food')) items.push(['tab', 'Log food', 'Meals, barcode or quick add', 'data-t="food"'], ['water', 'Water', '+250 ml', 'data-d="250"']);
  if (extraOn('cardio')) items.push(['cardio', 'Cardio', 'Treadmill, bike and more', '']);
  if (extraOn('supps')) items.push(['tab', 'Supplements', 'Tick off today’s', 'data-t="supps"']);
  return `<h2>Quick add</h2><div class="fabgrid">${items.map(([a, t, s, x]) => `<button class="fabitem" data-a="fabgo" data-go="${a}" ${x}><b>${t}</b><small>${s}</small></button>`).join('')}</div>`;
};

/* ---------- During a workout: weight, reps, Log set. The rest is in ⋯ ---------- */
const stripExtraPills = h => h.replace(/<button class="pill3b" data-a="(adddrop|addrp)" data-e="\d+">[^<]*<\/button>/g, '').replace(/<div class="fm-more"><\/div>/g, '');
{ const base = vWorkoutFocus; vWorkoutFocus = (...a) => stripExtraPills(base(...a)); }
{ const base = vWorkoutList; vWorkoutList = (...a) => stripExtraPills(base(...a)); }
{ const base = SHEETS.exmenu; SHEETS.exmenu = s => {
    const x = S.active && S.active.ex[s.ei]; if (!x) return base(s);
    const rows = `<button class="navrow" data-a="exadd" data-k="drop" data-e="${s.ei}"><span>Add a drop set<small>About 20% lighter straight after your last set</small></span></button><button class="navrow" data-a="exadd" data-k="rp" data-e="${s.ei}"><span>Add a rest-pause set<small>15 seconds rest, then as many reps as you can</small></span></button>`;
    return base(s).replace('<button class="btn block mt" data-a="sclose">', rows + '<button class="btn block mt" data-a="sclose">'); }; }
ACT.exadd = t => { closeSheet(); (t.dataset.k === 'rp' ? ACT.addrp : ACT.adddrop)({dataset:{e:t.dataset.e}}); };

/* ---------- Plan: your week, sets per muscle, one place for your split ---------- */
function muscleBars(f){
  const rows = WEEK_GROUPS.map(g => { const v = f[g] || 0, lo = partIdeal(g), hi = partIdealHi(g), mn = partMin(g), mx = partMax(g), top = Math.max(mx, v) * 1.05;
    const st = v < mn - 0.01 ? 'low' : v > mx + 0.01 ? 'high' : v >= lo - 0.01 ? 'good' : 'ok';
    return `<div class="mv-row ${st}"><span>${GN(g)}</span><span class="mv-track"><i class="mv-zone" style="left:${lo / top * 100}%;width:${(hi - lo) / top * 100}%"></i><i class="mv-fill" style="width:${Math.min(100, v / top * 100)}%"></i></span><b>${halfs(v)}</b></div>`; }).join('');
  return `<div class="mv">${rows}</div>`;
}
function setsCard(){
  const mode = UI.mvMode || 'plan', pg = S.program;
  const mon = weekMon(new Date()), f = mode === 'plan' ? planFrac(pg.workouts) : fracSets(S.sessions.filter(s => s.date >= mon && !s.deload));
  const low = WEEK_GROUPS.filter(g => (f[g] || 0) < partMin(g) - 0.01), high = WEEK_GROUPS.filter(g => (f[g] || 0) > partMax(g) + 0.01);
  const msg = mode === 'week' ? 'What you’ve done since Monday. It fills up as the week goes on.'
    : low.length ? `${andList(low.map(g => GN(g).toLowerCase()))} ${low.length === 1 ? 'gets' : 'get'} fewer sets than the minimum. ${volumeAdvice()}`
    : high.length ? `${andList(high.map(g => GN(g).toLowerCase()))} ${high.length === 1 ? 'gets' : 'get'} more than most people recover from.`
    : 'Every muscle part gets enough sets, and none too many.';
  return `<h2>Sets per muscle</h2><div class="card"><div class="seg3 mv-seg" role="tablist"><button role="tab" aria-selected="${mode === 'plan'}" data-a="mvmode" data-v="plan">Your plan</button><button role="tab" aria-selected="${mode === 'week'}" data-a="mvmode" data-v="week">Done this week</button></div>
    ${muscleBars(f)}<p class="mv-key small"><span><i class="mv-k zone"></i>Sweet spot</span><span><i class="mv-k low"></i>Too few</span><span><i class="mv-k high"></i>Too many</span></p><p class="small" style="margin-bottom:0">${msg}</p></div>`;
}
ACT.mvmode = t => keepScroll(() => { UI.mvMode = t.dataset.v; });
{ const base = vPlan; vPlan = () => {
    let h = base();
    h = h.replace(/<button class="navrow ic" data-a="plansize">[\s\S]*?<\/button>/, '').replace(/<button class="navrow ic" data-a="plandays">[\s\S]*?<\/button>/, '');
    if (!extraOn('plans')) h = h.replace(/<button class="navrow ic" data-a="plans">[\s\S]*?<\/button>/, '');
    h = h.replace(/<button class="pl3-status[^>]*>[\s\S]*?<\/button>|<span class="pl3-status[^>]*>[\s\S]*?<\/span>/, ''); // the chart below says it better
    return h.replace(/(<\/div>)(<div class="pl3-menu">)(?![\s\S]*<div class="pl3-menu">)/, `$1${setsCard()}$2`); }; }
{ const base = SHEETS.split; SHEETS.split = s => { const p = P();
    const days = `<h3 class="sp-h">Days and time</h3><button class="navrow" data-a="plandays"><span>Gym days<small>${p.weekdays.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DOW[d]).join(', ')}</small></span></button><button class="navrow" data-a="plansize"><span>Workout size<small>${p.maxEx ? p.maxEx + ' exercises' : 'Auto exercises'}, ${p.setsMode === 'auto' || !p.setsMode ? 'auto sets' : p.setsMode + ' sets each'}, up to ${p.minutes} min</small></span></button>`;
    return base(s).replace('<button class="navrow sp-row sp-auto"', days + '<h3 class="sp-h">Pick a split</h3><button class="navrow sp-row sp-auto"'); }; }

/* ---------- Progress: recaps are a tab, not a separate place ---------- */
function recapsBody(){
  const t = UI.rcTab || 'week';
  return `<div class="seg3 rc-sub" role="tablist">${[['week','Weekly'],['month','Monthly'],['year','Yearly']].map(([k, l]) => `<button role="tab" aria-selected="${t === k}" data-a="rctab" data-v="${k}">${l}</button>`).join('')}</div>`
    + (t === 'month' ? monthlyList() : t === 'year' ? yearlyList() + `<button class="navrow" data-a="review"><span>Your review<small>Everything since your first workout</small></span></button>` : weeklyList());
}
vProgress = function(){
  const tab = UI.ptab || 'overview';
  const tabs = [['overview','Overview'],['lifts','Lifts'],['body','Body'],['history','History'],['recaps','Recaps']];
  let h = `<h1 class="pagetitle">Progress</h1><div class="seg3 pg-tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" data-a="ptab" data-v="${k}">${l}</button>`).join('')}</div>`;
  return h + (tab === 'lifts' ? progressLifts() : tab === 'body' ? progressBody() : tab === 'history' ? progressHistory() : tab === 'recaps' ? recapsBody() : progressOverview());
};
{ const base = vProgress; vProgress = () => `<div class="topbar">${menuBtn()}</div>` + base(); }
{ const base = progressOverview; progressOverview = () => base().replace(/<div class="pl3-menu">(?![\s\S]*<div class="pl3-menu">)[\s\S]*$/, ''); }
ACT.recaps = t => { UI.rcTab = (t && t.dataset && t.dataset.v) || UI.rcTab || 'week'; UI.tab = 'progress'; UI.ptab = 'recaps'; render(); window.scrollTo(0, 0); };
VIEWS.recaps = () => { UI.tab = 'progress'; UI.ptab = 'recaps'; return vProgress(); };
{ const base = backFor; backFor = t => t === 'checkin' ? '<button class="back" data-a="recaps">‹ Recaps</button>' : base(t); }
{ const base = photosCard; photosCard = () => extraOn('photos') ? base() : ''; }
{ const base = cardioWeekHTML; cardioWeekHTML = () => extraOn('cardio') ? base() : ''; }

/* ---------- Profile: you and your muscles. Settings are behind ☰ ---------- */
{ const base = vProfile; vProfile = () => {
    let h = base().replace(/<div class="pl3-menu"><button class="navrow ic" data-a="profileedit">[\s\S]*$/, '');
    if (!extraOn('xp')) h = h.replace(/<p class="pf3-xp">[\s\S]*?<\/p>/, '').replace(/<h2>Badges<\/h2><div class="pf3-badges">[\s\S]*?<\/button><\/div>(?=<)/, '').replace(/<div><small>Badges<\/small>[\s\S]*?<\/b><\/div>/, '').replace(/<span class="pf3-lv">\d+<\/span>/, '').replace(/<p>Level \d+ · [^<]*<\/p>/, '');
    return h; }; }

/* ---------- Settings: the one place for everything else ---------- */
const BASE_SETTINGS = vSettings;
const backupHTML = () => { const all = BASE_SETTINGS(), m = all.match(/<h2>Your data<\/h2><div class="card">[\s\S]*?<\/div><\/div>|<h2>Your data<\/h2><div class="card">[\s\S]*?Delete all data<\/button><\/div>/); return (m ? m[0].replace('<h2>Your data</h2>', '') : '') + dataSectionExtra(); };
vSettings = function(){
  extrasInit();
  const row = (a, x, icon, t, sub) => `<button class="navrow ic" data-a="${a}" ${x}>${icon}<span>${t}<small>${sub}</small></span></button>`;
  const sp = currentSplit(), gym = curGym();
  let h = `<h1 class="pagetitle">Settings</h1>`;
  h += `<h2>Your training</h2><div class="pl3-menu">`
    + row('profileedit', '', SIZE_I, 'Profile', 'Goal, experience, priority muscles, body check and more')
    + row('split', '', CAL_I, 'Your split', `${esc(sp.n)}${sp.auto ? ' (Spotter’s pick)' : ''} · days and workout size`)
    + row('gyms', '', MORE_I.lib, 'Your gyms', `Training at ${esc(gym.name)}`)
    + row('tab', 'data-t="lib"', MORE_I.lib, 'Exercises', `${EXL.length} exercises, plus your own`) + `</div>`;
  h += `<h2>Workouts</h2><div class="card">${unitChips()}${simpleToggles()}<div class="tog"><span>Vibrate when rest is over<small>No sound, just a short buzz</small></span>${sw(S.settings.vibrate, 'stoggle', 'data-k="vibrate"')}</div></div>`;
  h += `<h2>Extras</h2><p class="small muted" style="margin:-4px 0 8px">Off unless you want them. Turn one on and it shows up where it belongs.</p><div class="card">${EXTRAS.filter(([k]) => k !== 'geo' || NATIVE).map(([k, t, d]) => `<div class="tog"><span>${t}<small>${d}</small></span>${sw(extraOn(k), 'extra', `data-k="${k}"`)}</div>`).join('')}</div>`;
  const open = [extraOn('supps') && row('tab', 'data-t="supps"', MORE_I.supps, 'Supplements', 'Your list and reminders'), extraOn('food') && row('tab', 'data-t="food"', MORE_I.supps, 'Food', 'Today’s food and targets'), (S.notes || []).length && row('tab', 'data-t="notes"', MORE_I.notes, 'Your notes', 'Notes you wrote before')].filter(Boolean);
  if (open.length) h += `<div class="pl3-menu mt">${open.join('')}</div>`;
  h += row('tab', 'data-t="look"', MORE_I.look, 'Look and feel', 'Colours, light or dark, style, tabs and Today cards').replace('class="navrow ic"', 'class="navrow ic mt"');
  if ((S.wuHidden || []).length) h += `<h2>Hidden warm-up drills</h2><div class="card"><p class="small muted" style="margin-top:0">${andList(S.wuHidden.map(id => WUL[id] ? WUL[id].n : id))}</p><button class="btn block mt" data-a="showwu">Show them again</button></div>`;
  h += `<h2>Your data</h2><div class="pl3-menu">${row('csvexport', '', MORE_I.notes, 'Save history as CSV', 'Every set, for Excel or Google Sheets')}${row('csvimport', '', MORE_I.notes, 'Bring your history', 'From Strong, Hevy or FitNotes')}${row('aiexport', '', MORE_I.news, 'Copy my profile for AI', 'Your plan and progress as text, to ask an AI for feedback')}</div>${backupHTML()}`;
  h += `<h2>About</h2><div class="pl3-menu">${row('wnopen', '', MORE_I.news, 'What’s new', `Spotter ${APP_VERSION}`)}${row('tab', 'data-t="learn"', MORE_I.learn, 'Learn the basics', 'How a workout works, and your body check explained')}${row('planhow', '', BOOK_I, 'How Spotter picks your weights', 'Progression in plain words')}</div>`;
  return h + `<p class="note">No account, no ads, no tracking. Spotter gives general training guidance, not medical advice. If something hurts, stop and see a physio or doctor.</p>`;
};
vMore = function(){ UI.tab = 'settings'; return vSettings(); };
ACT.menu = () => { if (UI.sheet) closeSheet(); if (UI.tab !== 'settings') UI.setFrom = ['today', 'plan', 'progress', 'profile'].includes(UI.tab) ? UI.tab : 'today'; UI.tab = 'settings'; render(); window.scrollTo(0, 0); };
// Your gyms: the location switch lives in Extras now
{ const base = VIEWS.gyms; VIEWS.gyms = () => base().replace(/<div class="card"><div class="tog"><span>Know when I’m at the gym[\s\S]*?<\/div><\/div>/, '').replace(/<p class="note">In the Android app, Spotter can notice[^<]*<\/p>/, '').replace(/data-t="(today|profileedit)">‹ Back/, `data-t="${UI.gymFrom === 'profileedit' ? 'profileedit' : 'settings'}">‹ Back`); }
{ const base = ACT.gyms; ACT.gyms = t => { if (UI.sheet) closeSheet(); base(t); }; }
// Look and feel: only the Today cards that can show up
{ const base = vLook; vLook = () => { const L = look(), keep = L.cards; L.cards = keep.filter(c => cardAllowed(c.id)); try { return base(); } finally { L.cards = keep; } }; }

// Back buttons: everything opened from Settings goes back to Settings
{ const base = backFor; backFor = t => {
    const b = (to, label) => `<button class="back" data-a="tab" data-t="${to}">‹ ${label}</button>`;
    if (t === 'settings' || t === 'more') return b(UI.setFrom || 'today', 'Back');
    if (['lib','notes','learn','supps','look','food'].includes(t)) return b('settings', 'Settings');
    if (t === 'profileedit' && UI.peFrom !== 'gyms') return b('settings', 'Settings');
    if (t === 'review') return '<button class="back" data-a="recaps" data-v="year">‹ Recaps</button>';
    return base(t); }; }
