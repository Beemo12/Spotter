'use strict';
/* =====================================================================
   Hooks: how features plug into the core without rewriting it.
   on('finish', fn)       run(name, ...args): things that should happen at a moment
   on('today.top', fn)    slot(name, ...args): pieces of HTML a screen puts in a named spot
   Every hook name is listed here, so you can see where features plug in:
     finish            (session, active)  after a workout is saved
     today.top         ()                 above today's workout card
     today.afterWeek   ()                 under the week strip
     today.render      ()                 every time Today renders (popups, checks)
     plan.top          ()                 under Plan's title
     profile.top       ()                 above "Your body" on Profile
     settings.data     ()                 rows at the top of Settings › Your data
     settings.about    ()                 rows at the top of Settings › About
     split.sections    ()                 extra sections in Your split, above "Your own"
     focus.top         (ei)               buttons next to Finish in focus mode
     focus.beforeLog   (ei, si)           above the Log set button
     focus.afterLog    (ei, si)           under the Log set button
     list.top          ()                 buttons next to Finish in the list view
     exmenu.rows       (ei)               rows in an exercise's ⋯ menu during a workout
   ===================================================================== */
const HOOKS = {};
const on = (name, fn) => { (HOOKS[name] = HOOKS[name] || []).push(fn); };
const run = (name, ...a) => (HOOKS[name] || []).forEach(f => f(...a));
const slot = (name, ...a) => (HOOKS[name] || []).map(f => f(...a) || '').join('');
