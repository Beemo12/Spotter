'use strict';
/* =====================================================================
   Health Connect (Android 14 and newer): every finished workout is saved
   there as a strength training session, so it shows up in Samsung Health,
   Google Fit, Fitbit and other apps that read Health Connect. Spotter writes
   workouts, and reads only your steps if you switch Steps on (steps.js). Off until you switch it on.
   ===================================================================== */
const hcStatus = () => nat('hcStatus') || 'unsupported';
const hcOn = () => !!S.settings.hc && hcStatus() === 'granted';
function hcRecord(s){
  const start = s.t || parseKey(s.date).getTime() + 12 * 3600e3, end = start + (s.dur || 3600) * 1000;
  const lines = s.ex.filter(x => EXM[x.ex]).map(x => { const e = EXM[x.ex]; return `${e.n}: ${x.sets.map(st => isBW(e) || !num(st.w) ? `${st.r}` : `${fmtKg(st.w)}×${st.r}`).join(', ')}`; });
  return {id:s.id, start, end, title:`Spotter: ${s.name}`, notes:lines.join('\n').slice(0, 900)};
}
function hcSend(list){ if (list.length) nat('hcWrite', JSON.stringify(list.map(hcRecord))); }
{ const base = finishWorkout; finishWorkout = function(){ const had = S.sessions[0]; base(); const s = S.sessions[0]; if (s && s !== had && hcOn()) hcSend([s]); }; }

window.onHealth = (st, n, msg) => {
  if (st === 'ok' && UI.hcBulk){ UI.hcBulk = false; toast(`${n} workout${n === 1 ? '' : 's'} saved to Health Connect.`); }
  if (st === 'error') toast('Health Connect didn’t save this workout. Try again in Settings.');
  if (st === 'denied'){ S.settings.hc = false; save(); }
};
window.onHealthPerm = st => {
  if (st === 'granted'){ S.settings.hc = true; save(); UI.hcBulk = true;
    hcSend(S.sessions.filter(s => (s.t || parseKey(s.date).getTime()) > Date.now() - 30 * 864e5));
    toast('Health Connect is on.'); }
  else if (st === 'unsupported') toast('Health Connect needs Android 14 or newer.');
  else { S.settings.hc = false; toast('Not allowed. You can allow it in Health Connect.'); }
  save(); if (UI.sheet && UI.sheet.type === 'health') renderSheet(); render();
};
window.onHealthPrivacy = () => openSheet({type:'health', privacy:true});
setTimeout(() => { if (nat('hcPrivacyTake')) window.onHealthPrivacy(); }, 600);

SHEETS.health = s => {
  const st = hcStatus(), on = hcOn();
  const privacy = `<p class="small muted">Spotter only <b>writes</b> your finished workouts (name, start and end time, and your sets as a note). It only reads your steps, and only if you switch on Steps in Settings › Extras. Nothing is sent to a server.</p>`;
  if (s.privacy) return `<h2>Spotter and your health data</h2>${privacy}<button class="btn primary block mt" data-a="sclose">OK</button>`;
  let h = `<h2>Health Connect</h2><p class="muted" style="margin-top:0">Save every workout to Health Connect, so it shows up in Samsung Health, Google Fit, Fitbit and other apps that read it.</p>${privacy}`;
  if (st === 'unsupported') return h + `<p class="note">Your phone needs Android 14 or newer for this.</p><button class="btn block mt" data-a="sclose">Close</button>`;
  h += `<div class="tog"><span>Save my workouts<small>${on ? 'On. New workouts are saved when you finish.' : st === 'granted' ? 'Allowed, but switched off' : 'Asks for permission first'}</small></span>${sw(on, 'hctoggle')}</div>`;
  if (on) h += `<button class="btn block mt" data-a="hcsync">Send my last 30 days again</button>`;
  h += `<button class="btn block mt" data-a="hcopen">Open Health Connect permissions</button>`;
  return h + `<button class="btn block mt" data-a="sclose">Close</button>`;
};
Object.assign(ACT, {
  health: () => openSheet({type:'health'}),
  hctoggle: () => {
    if (hcOn()){ S.settings.hc = false; save(); renderSheet(); render(); return; }
    if (hcStatus() === 'granted') window.onHealthPerm('granted'); else nat('hcAsk');
  },
  hcsync: () => { UI.hcBulk = true; hcSend(S.sessions.filter(s => (s.t || parseKey(s.date).getTime()) > Date.now() - 30 * 864e5)); },
  hcopen: () => nat('hcOpen')
});
// One row in Settings › Your data, Android app only
{ const base = vSettings; vSettings = function(){ const h = base(); if (!NATIVE) return h;
  const on = hcOn(), row = `<button class="navrow ic" data-a="health">${MORE_I.notes}<span>Health Connect<small>${on ? 'On: workouts go to Samsung Health, Google Fit and more' : 'Send your workouts to Samsung Health, Google Fit and more'}</small></span></button>`;
  return h.replace('<h2>Your data</h2><div class="pl3-menu">', '<h2>Your data</h2><div class="pl3-menu">' + row); }; }
