'use strict';
/* =====================================================================
   Several gyms, each with its own equipment, weights, plates and machine
   weights. The gym you train at lives in your profile as always; switching
   saves it and loads the other one, then rebuilds your plan.
   ===================================================================== */
const GYM_P = ['equip', 'dbMax', 'dbStep', 'barStep', 'cableStep', 'machineStep'], GYM_S = ['plates', 'bar', 'baseRes'];
const cl = v => v === undefined ? undefined : clone(v);
const gymSnap = () => ({...Object.fromEntries(GYM_P.map(k => [k, cl(P()[k])])), ...Object.fromEntries(GYM_S.map(k => [k, cl(S.settings[k])]))});
function gymsInit(){
  if (!S.gyms || !S.gyms.length){ S.gyms = [{id:'g1', name:'My gym', ...gymSnap()}]; S.gymId = 'g1'; }
  if (!S.gyms.find(g => g.id === S.gymId)) S.gymId = S.gyms[0].id;
}
function curGym(){ gymsInit(); return S.gyms.find(g => g.id === S.gymId); }
function gymSummary(g){
  const eq = g.equip || {}, on = EQL.filter(([k]) => eq[k]).map(([, l]) => l);
  return `${on.length} kinds of equipment${eq.db ? `, dumbbells up to ${wfmt(g.dbMax)}` : ''}`;
}
function switchGym(id){
  gymsInit(); const cur = curGym(), to = S.gyms.find(g => g.id === id); if (!to || to === cur) return;
  Object.assign(cur, gymSnap());                                   // keep what you changed here
  GYM_P.forEach(k => { if (to[k] !== undefined) P()[k] = cl(to[k]); });
  GYM_S.forEach(k => { if (to[k] === undefined) delete S.settings[k]; else S.settings[k] = cl(to[k]); });
  S.gymId = id; save(); buildProgram();
  if (S.active && !S.active.ex.some(x => x.sets.some(s => s.done))){ const w = S.program.workouts[S.active.wi]; if (w){ S.active.ex = w.slots.map(s => makeEx(s.ex, s)); S.active.name = wTitle(w); } }
  save();
}
VIEWS.gyms = () => {
  gymsInit(); const cur = curGym();
  let h = `<button class="back" data-a="tab" data-t="${UI.gymFrom || 'today'}">‹ Back</button><h1 class="pagetitle">Your gyms</h1><p class="muted">Every gym has its own equipment and weights. Switch and Spotter rebuilds your plan with what that gym has.</p>`;
  S.gyms.forEach(g => { const on = g.id === cur.id;
    h += `<section class="card gym ${on ? 'on' : ''}"><div class="spread"><span><b>${esc(g.name)}</b><small>${on ? 'Training here · ' : ''}${gymSummary(on ? {...g, ...gymSnap()} : g)}</small></span>${on ? CHECK_I : ''}</div>`
      + (UI.gymRen === g.id ? `<div class="row mt"><input class="t" id="gymname" value="${esc(g.name)}" maxlength="30" aria-label="Gym name"><button class="btn primary" data-a="gymrensave" data-id="${g.id}">Save</button></div>` : '')
      + `<div class="row mt">${on ? `<button class="btn sm" data-a="gymedit">Equipment and weights</button>` : `<button class="btn sm primary" data-a="gymuse" data-id="${g.id}">Train here</button>`}<button class="btn sm" data-a="gymren" data-id="${g.id}">Rename</button>${S.gyms.length > 1 && !on ? `<button class="btn sm danger" data-a="gymdel" data-id="${g.id}">Delete</button>` : ''}</div></section>`;
  });
  h += UI.gymAdd ? `<div class="card"><label class="f"><span>Name of the gym</span><input class="t" id="gymnew" placeholder="For example Basic-Fit or SportCity" maxlength="30"></label><p class="small muted">It starts with the equipment of ${esc(cur.name)}. Change it after.</p><div class="row mt"><button class="btn primary" data-a="gymaddsave">Add gym</button><button class="btn" data-a="gymaddcancel">Cancel</button></div></div>`
    : `<button class="btn block mt" data-a="gymadd">+ Add a gym</button>`;
  return h;
};
Object.assign(ACT, {
  gyms: () => { if (UI.tab !== 'gyms') UI.gymFrom = UI.tab === 'profileedit' ? 'profileedit' : UI.tab; UI.tab = 'gyms'; render(); window.scrollTo(0, 0); },
  gymuse: t => { switchGym(t.dataset.id); render(); toast(`Training at ${curGym().name}. Plan updated.`); },
  gymedit: () => { UI.psOpen = {...(UI.psOpen || {}), gym:true}; UI.peFrom = 'gyms'; UI.tab = 'profileedit'; render(); setTimeout(() => { const el = document.querySelector('[data-sec="gym"]'); if (el) el.scrollIntoView(); }, 30); },
  gymren: t => { UI.gymRen = UI.gymRen === t.dataset.id ? null : t.dataset.id; keepScroll(() => {}); setTimeout(() => { const i = document.getElementById('gymname'); if (i) i.focus(); }, 30); },
  gymrensave: t => { const g = S.gyms.find(x => x.id === t.dataset.id), v = ($('#gymname').value || '').trim(); if (!v){ toast('Type a name.'); return; } g.name = v.slice(0, 30); UI.gymRen = null; save(); render(); },
  gymadd: () => { UI.gymAdd = true; keepScroll(() => {}); setTimeout(() => { const i = document.getElementById('gymnew'); if (i) i.focus(); }, 30); },
  gymaddcancel: () => { UI.gymAdd = false; render(); },
  gymaddsave: () => { const v = ($('#gymnew').value || '').trim(); if (!v){ toast('Type a name.'); return; }
    gymsInit(); const g = {id:'g' + Date.now(), name:v.slice(0, 30), ...gymSnap()}; S.gyms.push(g); UI.gymAdd = false; switchGym(g.id); render(); toast(`${g.name} added. Set its equipment next.`); },
  gymdel: t => { const g = S.gyms.find(x => x.id === t.dataset.id); confirmSheet(`Delete ${g.name}?`, 'Delete gym', () => { S.gyms = S.gyms.filter(x => x !== g); save(); render(); }); }
});
// Profile settings: the gym section shows which gym, with a way to switch
{ const base = vProfileEdit; vProfileEdit = () => { gymsInit(); return base().replace(/<b>Your gym<\/b><small>[^<]*<\/small>/, `<b>Your gym: ${esc(curGym().name)}</b><small>Equipment and weight jumps</small>`)
    .replace(/(<details class="pset" data-sec="gym"[^>]*>[\s\S]*?<div class="pset-body">)/, `$1<button class="navrow" data-a="gyms"><span>Switch or add a gym<small>${S.gyms.length} gym${S.gyms.length > 1 ? 's' : ''}: ${esc(S.gyms.map(g => g.name).join(', '))}</small></span></button>`); }; }
{ const base = backFor; backFor = t => t === 'profileedit' && UI.peFrom === 'gyms' ? '<button class="back" data-a="gyms">‹ Your gyms</button>' : base(t); }
// Today: when you have more than one gym, show where you train and switch in one tap
{ const base = vToday; vToday = () => { const h = base(); if (S.active || !S.gyms || S.gyms.length < 2) return h;
    return h.replace(/(<\/header>)/, `$1<button class="gymchip" data-a="gyms">At ${esc(curGym().name)} <span aria-hidden="true">⇄</span></button>`); }; }
