'use strict';
/* One menu button (☰), top right on the four main screens: it opens Settings, the one place for everything else. */
const MENU_I = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const menuBtn = () => `<button class="topmenu" data-a="menu" aria-label="Settings">${MENU_I}</button>`;
ACT.menu = () => { if (UI.sheet) closeSheet(); if (UI.tab !== 'settings') UI.setFrom = ['today', 'plan', 'progress', 'profile'].includes(UI.tab) ? UI.tab : 'today'; UI.tab = 'settings'; render(); window.scrollTo(0, 0); };
