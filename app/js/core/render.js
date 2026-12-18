'use strict';
/* ---------- render ---------- */

const VIEWS = {}; // screens added by later files: VIEWS.name = () => html
function render(){
  applyTheme();
  if (!S.onboarded && !UI.wiz) wizInit(false); // new user: same start as everywhere, with empty About you fields
  if (S.onboarded && !S.program) buildProgram();
  else if (S.onboarded && S.program.v !== 3){ buildProgram(); setTimeout(() => toast('Plan updated: every part of every muscle now gets trained each week'), 400); }
  const v = $('#view');
  if (UI.wiz) morph(v, vWizard());
  else {
    const sub = backFor(UI.tab);
    morph(v, sub + ({today:vToday, plan:vPlan, lib:vLib, progress:vProgress, food:vFood, settings:vSettings, notes:vNotes, more:vMore, profile:vProfile, learn:vLearn, photos:vPhotos, review:vReview, checkin:vCheckin, profileedit:vProfileEdit, supps:vSupps, look:vLook}[UI.tab] || VIEWS[UI.tab] || vToday)());
  }
  renderNav(); renderCoach(); tick(); updateSecure();
}
function tick(){
  tickCoach();
  document.querySelectorAll('[data-cd]').forEach(el => { const ms = +el.dataset.cd - Date.now(); el.textContent = ms > 60000 ? 'in ' + Math.ceil(ms / 60000) + ' min' : ms > 0 ? 'in under a minute' : (el.dataset.done || 'now'); });
  const el = document.getElementById('elapsed');
  if (el && S.active) el.textContent = mmss(Math.floor((Date.now() - S.active.start) / 1000));
}
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible'){ if (S.active && wantAwake()) requestWake(); tick(); } });
