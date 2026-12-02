'use strict';
/* ---------- render ---------- */
const ICONS = {
  profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  today:'<path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/>',
  plan:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 11h16"/>',
  lib:'<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19"/>',
  progress:'<path d="M3 20h18M6 16v-4M11 16V7M16 16v-6M20 16V4"/>',
  food:'<path d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M17 21V3c-2 1.5-3 4-3 8h3"/>',
  notes:'<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 19h4"/>',
  more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  settings:'<path d=""M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'
};

const VIEWS = {}; // screens added by later files: VIEWS.name = () => html
function render(){
  applyTheme();
  if (!S.onboarded && !UI.wiz) UI.wiz = {i:0, d:clone(S.profile), food:S.food.enabled, edit:false};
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
