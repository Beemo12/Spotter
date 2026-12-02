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
  const st = JSON.stringify({on:geoOn(), gyms:S.gyms.filter(g => g.lat != null).map(g => ({id:g.id, name:g.name, lat:g.lat, lng:g.lng})), next:nx ? wTitle(nx) : '', active:!!S.active});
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
    <p><b>When you arrive:</b> a nudge to start today’s workout, and Spotter switches to that gym’s equipment.</p>
    <p><b>When you leave</b> with a workout still open: a reminder to finish and save it.</p>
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

/* Your gyms: the switch and a location per gym */
{ const base = VIEWS.gyms; VIEWS.gyms = () => {
    let h = base();
    const card = NATIVE ? `<div class="card"><div class="tog"><span>Know when I’m at the gym<small>A nudge when you arrive, the right gym’s equipment, and a reminder to finish when you leave</small></span>${sw(geoOn(), 'geotog')}</div></div>`
      : `<p class="note">In the Android app, Spotter can notice when you arrive at your gym.</p>`;
    h = h.replace(/(<\/p>)(<section class="card gym)/, `$1${card}$2`);
    if (NATIVE && geoOn()) (S.gyms || []).forEach(g => {
      const row = `<div class="gym-loc small">${g.lat != null ? `Location saved${g.acc ? ` (±${g.acc} m)` : ''} · <button class="link" data-a="geohere" data-id="${g.id}">Set again</button> · <button class="link" data-a="geoclear" data-id="${g.id}">Remove</button>` : `<button class="btn sm" data-a="geohere" data-id="${g.id}">Set location: I’m here now</button>`}</div>`;
      h = h.replace(new RegExp(`(data-a="gymren" data-id="${g.id}">Rename</button>[^]*?</div>)(</section>)`), `$1${row}$2`);
    });
    return h; }; }
