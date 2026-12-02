'use strict';
/* =====================================================================
   One menu button, top right on every main screen: settings, your split,
   your gyms, recaps and the rest are always one tap away.
   ===================================================================== */
const MENU_I = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const menuBtn = () => `<button class="topmenu" data-a="menu" aria-label="Menu: settings, recaps and more">${MENU_I}</button>`;
SHEETS.menu = () => {
  const row = (a, extra, icon, t, sub) => `<button class="navrow ic" data-a="${a}" ${extra}>${icon}<span>${t}<small>${sub}</small></span></button>`;
  const sp = currentSplit(), gym = typeof curGym === 'function' ? curGym() : null;
  return `<h2>Menu</h2><div class="pl3-menu">`
    + row('menugo', 'data-go="profileedit"', SIZE_I, 'Profile settings', 'Goal, schedule, training style and more')
    + row('menugo', 'data-go="split"', CAL_I, 'Your split', `${esc(sp.n)}${sp.auto ? ' (Spotter’s pick)' : ''}`)
    + (gym ? row('menugo', 'data-go="gyms"', MORE_I.lib, 'Your gyms', `Training at ${esc(gym.name)}`) : '')
    + row('menugo', 'data-go="recaps"', BOOK_I, 'Recaps', 'Every week, month and year')
    + row('menugo', 'data-go="tab:look"', MORE_I.look, 'Look and feel', 'Colours, style, light or dark')
    + row('menugo', 'data-go="tab:settings"', MORE_I.settings, 'Settings', 'Units, features, backups')
    + row('menugo', 'data-go="tab:lib"', MORE_I.lib, 'Exercises', `${EXL.length} exercises with how-to`)
    + row('menugo', 'data-go="tab:supps"', MORE_I.supps, 'Supplements', 'Creatine and more, with reminders')
    + row('menugo', 'data-go="tab:more"', MORE_I.news, 'More', 'What’s new, learn, notes')
    + `</div><button class="btn block mt" data-a="sclose">Close</button>`;
};
Object.assign(ACT, {
  menu: () => openSheet({type:'menu'}),
  menugo: t => {
    const g = t.dataset.go; closeSheet();
    if (g.startsWith('tab:')) { UI.tab = g.slice(4); render(); window.scrollTo(0, 0); }
    else if (g === 'split') ACT.split();
    else ACT[g](t);
  }
});
// on the four main screens
{ const base = vToday; vToday = () => { const h = base(); return S.active ? h : h.replace(/<button class="t3-av"[^>]*>[^<]*<\/button>/, menuBtn()); }; }
[['vPlan', v => vPlan = v, () => vPlan], ['vProgress', v => vProgress = v, () => vProgress], ['vProfile', v => vProfile = v, () => vProfile]].forEach(([, set, get]) => {
  const base = get(); set(() => `<div class="topbar">${menuBtn()}</div>` + base());
});
