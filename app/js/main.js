'use strict';
/* Start Spotter: everything above is loaded, so draw the first screen. */
render();
if (S.active && wantAwake()) requestWake();
setTimeout(() => autoBackup(), 1500);
