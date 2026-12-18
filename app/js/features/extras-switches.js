'use strict';
/* =====================================================================
   Extras: features that are off until you switch them on in Settings,
   which Today cards may show, the + button, and the What's new popup.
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
  ['geo', 'Know when I’m at the gym', 'Android app: a welcome and a gym timer when you arrive, how long you trained when you leave']
];
if (window.SPOTTER_IOS) EXTRAS.splice(EXTRAS.findIndex(x => x[0] === 'geo'), 1); // gym visits need Android
function extrasInit(){
  if (S.settings.extras) return;
  const ses = S.sessions.length > 0; // existing users keep what they already use
  S.settings.extras = {
    caffeine:(S.fuel || []).length > 0, supps:(S.supps || []).length > 0, cardio:(S.cardio || []).length > 0,
    photos:!!S.pin, xp:false, plans:(S.plans || []).length > 1
  };
  if (!ses && !S.onboarded) S.food.enabled = false; // the setup's "track my food" answer wins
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
on('today.after', () => { if (S.onboarded && S.settings.seenNew !== WHATSNEW.v && !UI.sheet && !UI.sq){ S.settings.seenNew = WHATSNEW.v; save(); setTimeout(() => openSheet({type:'whatsnew'}), 400); } });
// + button: start, weight, sleep, and the extras you use
SHEETS.fab = () => {
  const pg = S.program, items = [];
  if (!S.active && pg && pg.workouts[pg.next]) items.push(['start', 'Start workout', esc(wTitle(pg.workouts[pg.next])), `data-w="${pg.next}"`]);
  if (S.active) items.push(['tab', 'Back to your workout', esc(S.active.name), 'data-t="today"']);
  items.push(['weigh', 'Weight', 'Today’s weigh-in', ''], ['sleep', 'Sleep', 'Last night', '']);
  if (extraOn('food')) items.push(['tab', 'Log food', NATIVE ? 'Meals, barcode or quick add' : 'Search, meals or quick add', 'data-t="food"'], ['water', 'Water', '+250 ml', 'data-d="250"']);
  if (extraOn('cardio')) items.push(['cardio', 'Cardio', 'Treadmill, bike and more', '']);
  if (extraOn('supps')) items.push(['tab', 'Supplements', 'Tick off today’s', 'data-t="supps"']);
  return `<h2>Quick add</h2><div class="fabgrid">${items.map(([a, t, s, x]) => `<button class="fabitem" data-a="fabgo" data-go="${a}" ${x}><b>${t}</b><small>${s}</small></button>`).join('')}</div>`;
};

/* ---------- During a workout: weight, reps, Log set. The rest is in ⋯ ---------- */
// ⋯ menu during a workout: drop and rest-pause sets
on('exmenu.rows', ei => S.active && S.active.ex[ei] ? `<button class="navrow" data-a="exadd" data-k="drop" data-e="${ei}"><span>Add a drop set<small>About 20% lighter straight after your last set</small></span></button><button class="navrow" data-a="exadd" data-k="rp" data-e="${ei}"><span>Add a rest-pause set<small>15 seconds rest, then as many reps as you can</small></span></button>` : '');
ACT.exadd = t => { closeSheet(); (t.dataset.k === 'rp' ? ACT.addrp : ACT.adddrop)({dataset:{e:t.dataset.e}}); };

