'use strict';
/* Start Spotter: everything above is loaded, so draw the first screen. */
i18nStart(); // translate everything that reaches the screen
render();
if (S.active && wantAwake()) requestWake();
setTimeout(() => autoBackup(), 1500);
