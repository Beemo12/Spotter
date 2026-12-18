'use strict';
/* =====================================================================
   At the gym: Spotter notices when you arrive at one of your gyms (a nudge
   to start, and the right gym's equipment) and when you leave with a
   workout still open. Android app only. Locations never leave your phone.
   ===================================================================== */
const geoOn = () => !!S.settings.geo;
const geoStatus = () => nat('geoStatus') || 'none';
let geoLastSent = '';
function geoSync(){
  if (!NATIVE || !S.gyms) return;
  const nx = S.program && S.program.workouts[S.program.next];
  const st = JSON.stringify({on:geoOn(), gyms:S.gyms.filter(g => g.lat != null).map(g => ({id:g.id, name:g.name, lat:g.lat, lng:g.lng})), next:nx ? T(wTitle(nx)) : '', active:!!S.active});
  if (st !== geoLastSent){ geoLastSent = st; nat('geoSet', st); }
}
{ const base = save; save = () => { base(); try { geoSync(); } catch(e) {} }; }

/* coming in from a notification, or opening the app at the gym */
window.onGeo = act => {
  const [kind, id] = String(act || '').split(':'); gymsInit(); const g = S.gyms.find(x => x.id === id);
  if (kind === 'enter'){ if (g && g.id !== S.gymId) switchGym(g.id); UI.tab = 'today'; render(); window.scrollTo(0, 0); toast(`At ${g ? g.name : 'the gym'}. Ready when you are.`); }
  if (kind === 'leave' && S.active){ UI.tab = 'today'; render(); setTimeout(() => ACT.finish && ACT.finish({dataset:{}}), 200); }
};
function geoAutoGym(){
  if (!NATIVE || !geoOn() || S.active) return;
  const take = nat('geoTake'); if (take){ window.onGeo(take); return; }
  const [id, t] = String(nat('geoLast') || '').split('|'), g = (S.gyms || []).find(x => x.id === id);
  if (g && g.id !== S.gymId && Date.now() - num(t) < 3 * 3600e3){ switchGym(g.id); render(); toast(`You’re at ${g.name}: switched to its equipment.`); }
}
setTimeout(geoAutoGym, 800);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(geoAutoGym, 300); });

/* permissions, one clear step at a time */
SHEETS.geoinfo = s => {
  const st = geoStatus();
  if (s.step === 'bg') return `<h2>One more step</h2><p>To notice when you arrive while your phone is in your pocket, Android needs location <b>Allow all the time</b>.</p><p class="small muted">On the next screen, choose <b>Allow all the time</b>. Spotter only checks if you’re near one of your gyms, using Android’s low-power location. Nothing is sent anywhere.</p>
    <button class="btn primary block mt" data-a="geobg">Open the setting</button><button class="btn block mt" data-a="geofg">Only while the app is open</button>`;
  return `<h2>Know when I’m at the gym</h2>
    <p><b>When you arrive:</b> “Welcome!”, a gym timer on your lock screen, and Spotter switches to that gym’s equipment.</p>
    <p><b>When you leave:</b> the timer stops and you see how long you trained. With a workout still open, a reminder to finish and save it.</p>
    <p class="small muted">Your gyms’ locations stay on this phone and are never sent anywhere. It works within about 150 m, so it may also trigger if you live right next to your gym. You can turn it off any time.</p>
    ${st === 'none' ? '' : `<p class="small">Location access: <b>${st === 'bg' ? 'all the time' : 'only while the app is open'}</b></p>`}
    <button class="btn primary block mt" data-a="geostart">Turn on</button><button class="btn block mt" data-a="sclose">Not now</button>`;
};
window.onGeoPerm = st => {
  if (st === 'fg-only'){ S.settings.geo = true; save(); closeSheet(); render(); toast('On while the app is open. Set the location of your gym.'); return; } // chose not to allow all the time
  if (st === 'none'){ closeSheet(); toast('Spotter needs location access for this. You can allow it in Android settings › Apps › Spotter.'); return; }
  if (st === 'fg' && UI.sheet && UI.sheet.type === 'geoinfo' && UI.sheet.step !== 'bg'){ UI.sheet.step = 'bg'; renderSheet(); return; }
  S.settings.geo = true; save(); closeSheet(); render();
  toast(st === 'bg' ? 'On. Now set the location of your gym.' : 'On while the app is open. Set the location of your gym.');
};
window.onGeoHere = (lat, lng, acc) => {
  const g = (S.gyms || []).find(x => x.id === UI.geoFor); UI.geoFor = null;
  if (lat == null){ toast(acc === 'off' ? 'Turn on location in your phone’s settings first.' : acc === 'permission' ? 'Spotter needs location access first.' : 'Couldn’t find your location. Try again outside or near a window.'); return; }
  if (!g) return;
  Object.assign(g, {lat:Math.round(lat * 1e6) / 1e6, lng:Math.round(lng * 1e6) / 1e6, acc}); save(); render();
  toast(acc > 200 ? `Saved, but only accurate to about ${acc} m. Try again near a window for a better fix.` : `Location saved for ${g.name}.`);
};
Object.assign(ACT, {
  geotog: () => { if (geoOn()){ S.settings.geo = false; save(); render(); toast('Off'); return; } openSheet({type:'geoinfo'}); },
  geostart: () => nat('geoAsk'),
  geobg: () => nat('geoAskBackground'),
  geofg: () => window.onGeoPerm('fg-only'),
  geohere: t => { UI.geoFor = t.dataset.id; if (geoStatus() === 'none'){ openSheet({type:'geoinfo'}); return; } toast('Finding your location…'); nat('geoHere'); },
  geoclear: t => { const g = S.gyms.find(x => x.id === t.dataset.id); delete g.lat; delete g.lng; delete g.acc; save(); render(); }
});

/* Your gyms: where each gym is (the on/off switch is in Settings › Extras) */
function gymLocRow(g){
  if (!ANDROID_() || !geoOn()) return '';
  return `<div class="gym-loc small">${g.lat != null ? `Location saved${g.acc ? ` (±${g.acc} m)` : ''} · <button class="link" data-a="geohere" data-id="${g.id}">Set again</button> · <button class="link" data-a="geoclear" data-id="${g.id}">Remove</button>` : `<button class="btn sm" data-a="geohere" data-id="${g.id}">Set location: I’m here now</button>`}</div>`;
}

/* ---------- your gym visit ----------
   Arrive: "Welcome to Basic-Fit!" and a gym timer (on your lock screen too).
   Leave: the timer stops and you get "Nice work! 1 h 12 min. Have a good rest."
   Android's arrival alerts can be slow in your pocket, so when you open Spotter
   Spotter also checks where you are and starts or ends the visit itself. */
const visitNow = () => { const [id, t] = String(nat('geoVisit') || '').split('|'); return id && t ? {id, start:+t, gym:(S.gyms || []).find(g => g.id === id)} : null; };
const visitMins = v => Math.max(0, Math.round((Date.now() - v.start) / 60000));
const fmtMins = m => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
function geoDist(a, b, c, d){ const R = 6371000, r = x => x * Math.PI / 180, dl = r(c - a), dg = r(d - b);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
let geoChecked = 0;
function geoCheck(force){
  if (!ANDROID_() || !geoOn() || geoStatus() === 'none' || UI.geoFor) return;
  if (!(S.gyms || []).some(g => g.lat != null)) return;
  if (!force && Date.now() - geoChecked < 4 * 60e3) return;
  geoChecked = Date.now(); UI.geoCheck = true; nat('geoHere');
}
{ const base = window.onGeoHere; window.onGeoHere = (lat, lng, acc) => {
  if (!UI.geoCheck) return base(lat, lng, acc);
  UI.geoCheck = false; if (lat == null) return;
  const near = (S.gyms || []).filter(g => g.lat != null).map(g => ({g, d:geoDist(lat, lng, g.lat, g.lng)})).sort((a, b) => a.d - b.d)[0];
  const v = visitNow();
  if (!v && near && near.d <= 200 + Math.min(acc || 0, 150)){
    nat('geoVisitStart', near.g.id); if (near.g.id !== S.gymId) switchGym(near.g.id);
    toast(`Welcome to ${near.g.name}! Your gym timer is running.`); render();
  } else if (v && (!near || near.g.id !== v.id || near.d > 400) && (acc || 999) < 150 && !S.active){
    const name = v.gym ? v.gym.name : 'the gym', m = Math.round(num(nat('geoVisitEnd')) / 60000);
    if (m >= 10) toast(`Nice work! ${fmtMins(m)} at ${name}. Have a good rest.`); render();
  }
}; }
setTimeout(() => geoCheck(true), 1500);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(() => geoCheck(), 600); });
setInterval(() => { if (document.visibilityState === 'visible' && visitNow() && UI.tab === 'today' && !UI.sheet && !S.active) render(); }, 30e3);

// the timer on Today
function visitBar(){
  const v = window.Android && geoOn() ? visitNow() : null; if (!v) return '';
  return `<div class="visit3"><span class="visit3-dot" aria-hidden="true"></span><span><small>At ${esc(v.gym ? v.gym.name : 'the gym')}</small><b>${fmtMins(visitMins(v))}</b></span><button class="btn sm" data-a="visitend">I’m done</button></div>`;
}
on('today.top', visitBar);
ACT.visitend = () => { const v = visitNow(); if (!v) return; const name = v.gym ? v.gym.name : 'the gym', m = Math.round(num(nat('geoVisitEnd')) / 60000);
  toast(S.active ? `${fmtMins(m)} at ${name}. Don’t forget to finish your workout.` : `Nice work! ${fmtMins(m)} at ${name}. Have a good rest.`); render(); };
{ const base = window.onGeo; window.onGeo = act => { const [kind, id] = String(act || '').split(':');
  if (kind === 'enter'){ gymsInit(); const g = S.gyms.find(x => x.id === id); if (g && g.id !== S.gymId) switchGym(g.id); UI.tab = 'today'; render(); window.scrollTo(0, 0); toast(`Welcome to ${g ? g.name : 'the gym'}! Ready when you are.`); return; }
  if (kind === 'bye'){ UI.tab = 'today'; render(); return; }
  return base(act); }; }
