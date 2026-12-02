'use strict';
/* ---------- Settings: only what isn't somewhere else ---------- */
const GEAR_I = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
const MI = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MORE_I = {
  look:MI('<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3" fill="currentColor"/><circle cx="12" cy="7.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="10" r="1.3" fill="currentColor"/><path d="M12 21a3 3 0 0 1 0-6h1.5a2.5 2.5 0 0 0 0-5"/>'),
  news:MI('<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'),
  learn:BOOK_I,
  lib:MI('<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>'),
  supps:MI('<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>'),
  notes:MI('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  settings:GEAR_I
};
function vMore(){
  const row = (a, extra, icon, t, sub) => `<button class="navrow ic" data-a="${a}" ${extra}>${icon}<span>${t}<small>${sub}</small></span></button>`;
  return `<h1 class="pagetitle">More</h1><div class="pl3-menu" style="margin-top:8px">`
    + row('tab', 'data-t="look"', MORE_I.look, 'Look and feel', 'Colours, style, corners, icons, tabs and Today cards')
    + row('wnopen', '', MORE_I.news, 'What’s new', `Spotter ${APP_VERSION}`)
    + row('tab', 'data-t="lib"', MORE_I.lib, 'Exercises', `${EXL.length} exercises with how-to and science`)
    + row('tab', 'data-t="supps"', MORE_I.supps, 'Supplements', 'Creatine and more, with reminders')
    + row('tab', 'data-t="learn"', MORE_I.learn, 'Learn', 'How a workout works, and your body check explained')
    + row('tab', 'data-t="notes"', MORE_I.notes, 'Notes', 'Quick notes for yourself')
    + row('tab', 'data-t="settings"', MORE_I.settings, 'Settings', 'Calorie tracker, AI export, backups') + `</div>`;
}
function vSettings(){
  let h = `<h1 class="pagetitle">Settings</h1><div class="pl3-menu" style="margin-top:8px">
    <button class="navrow ic" data-a="profileedit">${SIZE_I}<span>Profile settings<small>Goal, schedule, training style, your gym and its weights</small></span></button>
    <button class="navrow ic" data-a="tab" data-t="look">${MORE_I.look}<span>Look and feel<small>Light or dark, colours, workout screen and more</small></span></button></div>`;
  h += `<h2>Features</h2><div class="card">
    <div class="tog"><span>Calorie tracker<small>Calories and macros on the Food page and Today</small></span>${sw(S.food.enabled, 'foodtoggle')}</div>
    <div class="tog"><span>Vibrate when rest is over<small>No sound, just a short buzz</small></span>${sw(S.settings.vibrate, 'stoggle', 'data-k="vibrate"')}</div></div>`;
  if ((S.wuHidden || []).length) h += `<h2>Hidden warm-up drills</h2><div class="card"><p class="small muted" style="margin-top:0">${andList(S.wuHidden.map(id => WUL[id] ? WUL[id].n : id))}</p><button class="btn block mt" data-a="showwu">Show them again</button></div>`;
  h += dataSectionExtra();
  h += `<h2>Share with an AI</h2><button class="navrow" data-a="aiexport"><span>Copy my profile for AI<small>Your profile, plan and progress as text, for feedback from Claude or another AI</small></span></button>`;
  h += `<h2>Your data</h2><div class="card"><p class="small muted" style="margin-top:0">No account, no ads, no tracking. Everything is saved only on this phone, so make a backup now and then.</p><div class="row mt"><button class="btn" data-a="export">Back up</button><button class="btn" data-a="import">Restore</button></div><button class="btn danger block mt" data-a="reset">Delete all data</button></div>`;
  h += `<p class="note">Spotter gives general training guidance, not medical advice. If something hurts, stop and see a physio or doctor.</p><p class="note" style="text-align:center">Spotter ${APP_VERSION}</p>`;
  return h;
}

/* ---------- exercise info: which muscles it trains, on your muscle map ---------- */
function zoomPic(exId, id, mini){
  if (typeof MUSCLEMAP === 'undefined') return '';
  const main = MG(exId), helpers = setW(exId).filter(([, w]) => w < 1).map(([g]) => g), side = PART_SIDE[main] || 'front';
  const fill = (g, c) => g === main ? c.acc : helpers.includes(g) ? c.heat[2] : c.dim;
  const key = `${mmSex()}-${side}-fm-${main}${mini ? (mini === 'info' ? '-i' : '-m') : ''}`;
  const vb = mini ? (UI.fmBox || {})[key] : (UI.fmCurSide === side && UI.fmCurVB) || null;
  return `<div class="${mini ? 'fm-mini' : 'fm-pic'}${mini === 'info' ? ' info3-pic' : ''} fm-zoom" data-key="${key}" data-part="${main}" data-side="${side}" ${mini ? 'data-mini="1"' : ''}>${mmBody(side, fill, {id, still:true, vb:vb || undefined})}</div>`;
}
{ const base = SHEETS.info; SHEETS.info = s => {
    const e = EXM[s.id]; if (!e) return base(s);
    const helpers = setW(e.id).filter(([, w]) => w < 1).map(([g]) => GN(g).toLowerCase());
    return zoomPic(e.id, 'infofig', 'info') + `<p class="info3-mus"><span class="tierpill" style="background:var(--acc)">${GN(MG(e.id))}</span>${helpers.length ? `<span class="muted small">with help from ${andList(helpers)}</span>` : ''}</p>` + base(s);
  }; }
{ const orig = ACT.info; ACT.info = t => { orig(t); setTimeout(fmFrame, 0); }; }

/* ---------- the welcome screen ---------- */
const LOGO_I = '<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true"><rect width="48" height="48" rx="14" fill="var(--acc)"/><g fill="var(--on-acc)"><rect x="9" y="17" width="5" height="14" rx="2"/><rect x="34" y="17" width="5" height="14" rx="2"/><rect x="14" y="20" width="3" height="8" rx="1"/><rect x="31" y="20" width="3" height="8" rx="1"/><rect x="17" y="22.5" width="14" height="3" rx="1"/></g></svg>';
function welcome3(){
  const L = look();
  return `<div class="wel3 ${L.photos ? 'ph' : ''}" ${L.photos ? `style="--img:url('${IMG('gym-interior')}')"` : ''}><div class="wel3-in">${LOGO_I}<h1>Spotter</h1><p class="wel3-lead">Your gym plan, built around you.</p>
    <ul class="wel3-pts"><li>${CHECK_I}What to train, every day</li><li>${CHECK_I}How heavy, set by set</li><li>${CHECK_I}How long to rest</li></ul>
    <p class="wel3-small">No account. No ads. Everything stays on this phone.</p></div></div>`;
}

function partAdvice(g, v){
  const mn = partMin(g), lo = partIdeal(g), hi = partIdealHi(g), mx = partMax(g);
  const pick = (SUB_PICK[g] || []).find(id => EXM[id] && okEx(EXM[id]) && !(S.disliked || []).includes(id));
  if (v > mx) return `<b>More than most people recover from.</b> Above ${mx} sets a week, extra sets mostly add fatigue. Try fewer next week.`;
  if (v < mn) return `<b>Below the minimum.</b> Add ${Math.ceil(mn - v)} or more sets a week${pick ? `, for example ${esc(EXM[pick].n.toLowerCase())}` : ''}.`;
  if (v < lo) return `<b>Growing.</b> For the most growth per set, aim for ${lo}–${hi} sets a week.`;
  if (v <= hi) return `<b>In the ideal range.</b> Keep it up, and try to beat your reps next time.`;
  return `<b>High but fine.</b> You’re above the ideal range (${lo}–${hi}). More sets here give smaller and smaller returns.`;
}
