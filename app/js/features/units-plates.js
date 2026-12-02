'use strict';
/* =====================================================================
   Milestone 3: kg or lbs, the plate calculator, machine weight, and
   "just let me log" mode.
   ===================================================================== */

/* ---------- kg or lbs ----------
   Spotter always stores kg. Only what you see and type is converted, so progression,
   strength ranks and your history work the same in both. */
const LB = 2.20462;
const isLb = () => (S.settings.unit || 'kg') === 'lb';
const U = () => isLb() ? 'lb' : 'kg';
const wNum = kg => { if (kg === '' || kg == null) return ''; const v = num(kg); return isLb() ? String(Math.round(v * LB * 2) / 2) : fmtKg(v); };
const wfmt = kg => `${wNum(kg)} ${U()}`;
const toKg = v => isLb() ? Math.round(num(v) / LB * 1000) / 1000 : num(v);
const toKgStr = v => String(v).trim() === '' ? '' : String(toKg(String(v).replace(',', '.')));
// In lbs, weight steps become real plate steps: 2 kg dumbbell jumps become 5 lb.
const lbStep = kgStep => Math.max(2.5, Math.round(kgStep * LB / 2.5) * 2.5);
{ const base = inc; inc = e => isLb() ? lbStep(base(e)) / LB : base(e); }
ACT.unitset = t => { S.settings.unit = t.dataset.v; save(); if (UI.sheet) renderSheet(); keepScroll(() => {}); toast(t.dataset.v === 'lb' ? 'Showing pounds' : 'Showing kilos'); };
const unitChips = () => `<div class="chips">${[['kg','Kilograms (kg)'],['lb','Pounds (lb)']].map(([v, l]) => `<button class="chip" aria-pressed="${U() === v}" data-a="unitset" data-v="${v}">${l}</button>`).join('')}</div>`;

/* ---------- the plate calculator ----------
   For barbells (total includes the bar), Smith machines and plate-loaded machines (you log
   what you load). Shows the plates for one side, using the plates your gym has. */
const PLATES_DEF = {kg:[25, 20, 15, 10, 5, 2.5, 1.25], lb:[45, 35, 25, 10, 5, 2.5]};
const BAR_DEF = {kg:20, lb:45};
const PLATE_EQ = ['bb', 'smith', 'legpress', 'hacksquat'];
const platesHave = () => ((S.settings.plates || {})[U()] || PLATES_DEF[U()]).slice().sort((a, b) => b - a);
const barWeight = () => num((S.settings.bar || {})[U()] ?? BAR_DEF[U()]);
function platesFor(e, kg){
  if (!e || !PLATE_EQ.includes(e.eq) || !(num(kg) > 0)) return null;
  const total = num(wNum(kg)), bar = e.eq === 'bb' ? barWeight() : 0;
  let side = (total - bar) / 2; if (side < 0) return {bar, side:0, list:[], left:0, tooLight:true};
  const list = []; platesHave().forEach(p => { while (side >= p - 1e-6){ list.push(p); side -= p; } });
  return {bar, list, left:Math.round(side * 2 * 100) / 100};
}
const plateColors = {25:'#E5484D', 20:'#3E63DD', 15:'#F5D90A', 10:'#30A46C', 5:'#ECEDEE', 2.5:'#8E8C99', 1.25:'#C2C0CC', 45:'#3E63DD', 35:'#F5D90A'};
function plateLine(e, kg){
  const r = platesFor(e, kg); if (!r) return '';
  if (r.tooLight) return `<button class="pl8" data-a="plates" data-id="${e.id}" data-w="${kg}">Lighter than the bar alone</button>`;
  return `<button class="pl8" data-a="plates" data-id="${e.id}" data-w="${kg}">${r.list.length ? `Per side: ${r.list.join(' + ')} ${U()}` : 'Just the bar'}${r.left ? ` (+${r.left} ${U()} you can’t make)` : ''}</button>`;
}
SHEETS.plates = s => {
  const e = EXM[s.id], r = platesFor(e, s.w); if (!r) return '';
  const pic = r.list.map(p => { const h = 40 + Math.min(1, p / (isLb() ? 45 : 25)) * 70; return `<i style="height:${h}px;background:${plateColors[p] || '#888'}" title="${p} ${U()}"></i>`; }).join('');
  return `<h2>${wfmt(s.w)}</h2><p class="muted" style="margin-top:0">${esc(e.n)}${e.eq === 'bb' ? ` · bar ${r.bar} ${U()}` : ''}</p>
    <div class="pl8-pic"><span class="pl8-bar"></span><span class="pl8-plates">${pic}</span><span class="pl8-sleeve"></span></div>
    <p><b>On each side:</b> ${r.list.length ? r.list.map(p => `${p} ${U()}`).join(' + ') : 'no plates'}</p>${r.left ? `<p class="small muted">${r.left} ${U()} can’t be made with your plates. Change which plates your gym has in Profile settings › Your gym.</p>` : ''}
    <button class="btn block mt" data-a="sclose">Close</button>`;
};
ACT.plates = t => openSheet({type:'plates', id:t.dataset.id, w:t.dataset.w});
ACT.platetog = t => { const v = +t.dataset.v, u = U(); S.settings.plates = S.settings.plates || {}; const have = platesHave(); S.settings.plates[u] = have.includes(v) ? have.filter(x => x !== v) : [...have, v]; save(); keepScroll(() => {}); };

/* ---------- a machine's own weight ----------
   A Smith bar or a leg press sled weighs something before you add plates. You log what you
   load; Spotter adds the machine's weight for strength ranks and records. */
const baseRes = id => num((S.settings.baseRes || {})[id]);
{ const base = bestScore; bestScore = (id, sets) => { const b = baseRes(id); return b && EXM[id] && !isBW(EXM[id]) ? base(id, sets.map(s => ({...s, w:num(s.w) + b}))) : base(id, sets); }; }
SHEETS.baseres = s => { const e = EXM[s.id], v = baseRes(s.id);
  return `<h2>Machine’s own weight</h2><p class="muted" style="margin-top:0">${esc(e.n)}</p><p class="small">Smith bars and leg press sleds weigh something before you add plates. Keep logging what you load: Spotter adds this weight for your strength ranks and records.</p>
  <label class="f"><span>Weight of the machine (${U()})</span><input class="t" id="brin" inputmode="decimal" value="${v ? wNum(v) : ''}" placeholder="For example ${isLb() ? 35 : 15}"></label>
  <button class="btn primary block mt" data-a="brsave" data-id="${s.id}">Save</button>${v ? `<button class="btn block mt" data-a="brclear" data-id="${s.id}">Remove</button>` : ''}<button class="btn block mt" data-a="sclose">Cancel</button>`; };
Object.assign(ACT, {
  baseres: t => openSheet({type:'baseres', id:t.dataset.id}),
  brsave: t => { const v = toKg($('#brin').value); if (!(v >= 0 && v <= 300)){ toast('Enter a weight between 0 and 300.'); return; } S.settings.baseRes = S.settings.baseRes || {}; S.settings.baseRes[t.dataset.id] = v; save(); closeSheet(); render(); toast('Saved'); },
  brclear: t => { delete (S.settings.baseRes || {})[t.dataset.id]; save(); closeSheet(); render(); }
});
{ const base = SHEETS.exmenu; SHEETS.exmenu = s => { const x = S.active && S.active.ex[s.ei], e = x && EXM[x.ex];
    const row = e && (PLATE_EQ.includes(e.eq) || e.eq === 'machine') ? `<button class="navrow" data-a="baseres" data-id="${e.id}"><span>Machine’s own weight<small>${baseRes(e.id) ? `${wfmt(baseRes(e.id))}, added for strength ranks and records` : 'For Smith bars and plate-loaded machines'}</small></span></button>` : '';
    return base(s).replace('<button class="btn block mt" data-a="sclose">', row + '<button class="btn block mt" data-a="sclose">'); }; }

/* ---------- just let me log ----------
   For people who know what they're doing: no XP or badges, no tips, no check-ins or recaps,
   no feedback questions. Weight suggestions stay unless you turn those off too. */
const simple = () => !!S.settings.simple;
const noSuggest = () => !!S.settings.noSuggest;
const SIMPLE_HIDE = ['whatsnew', 'recap', 'deload', 'fuel'];
{ const base = exHint; exHint = (...a) => simple() ? '' : base(...a); }
{ const base = fbHTML; fbHTML = () => simple() ? '' : base(); }
{ const base = vProfile; vProfile = () => { let h = base(); if (!simple()) return h;
    h = h.replace(/<p class="pf3-xp">[\s\S]*?<\/p>/, '').replace(/<h2>Badges<\/h2><div class="pf3-badges">[\s\S]*?<\/button><\/div>(?=<div class="pl3-menu">)/, '');
    h = h.replace(/<div><small>Badges<\/small>[\s\S]*?<\/b><\/div>/, '');
    return h.replace(/<span class="pf3-lv">\d+<\/span>/, '').replace(/<p>Level \d+ · [^<]*<\/p>/, ''); }; }
{ const base = setTarget; setTarget = (x, si) => { const t = base(x, si); return noSuggest() && kindOf(x.sets[si]) === 'work' ? {...t, w:null, r:null, st:'free', msg:''} : t; }; }
{ const orig = ACT.set; ACT.set = t => { if (noSuggest()){ const st = S.active.ex[+t.dataset.e].sets[+t.dataset.s], e = EXM[S.active.ex[+t.dataset.e].ex];
    if (!st.done && (String(st.r).trim() === '' || (!isBW(e) && String(st.w).trim() === ''))){ toast('Type your weight and reps first.'); return; } } orig(t); }; }
const simpleToggles = () => `<div class="tog"><span>Just let me log<small>No XP, badges, tips, check-ins or recaps. Only your workouts.</small></span>${sw(simple(), 'simpletog')}</div><div class="tog"><span>Weight suggestions<small>Spotter fills in the weight and reps for every set</small></span>${sw(!noSuggest(), 'suggesttog')}</div>`;
Object.assign(ACT, {
  simpletog: () => { S.settings.simple = !simple(); save(); keepScroll(() => {}); },
  suggesttog: () => { S.settings.noSuggest = !noSuggest(); save(); keepScroll(() => {}); }
});
{ const base = vSettings; vSettings = () => base().replace('<h2>Features</h2><div class="card">', `<h2>Units</h2><div class="card">${unitChips()}</div><h2>Features</h2><div class="card">${simpleToggles()}`); }

/* ---------- going back to a logged set ---------- */
Object.assign(ACT, {
  fmedit: t => { stopRest(); UI.wFocus = +t.dataset.e; UI.fmEdit = {ei:+t.dataset.e, si:+t.dataset.s}; render(); },
  fmsave: () => { UI.fmEdit = null; save(); render(); toast('Set updated'); },
  fmundo: t => { const st = S.active.ex[+t.dataset.e].sets[+t.dataset.s]; st.done = false; UI.fmEdit = null; save(); render(); toast('Set undone'); }
});
/* the plate calculator follows what you type, not only − and + */
document.addEventListener('input', ev => {
  const t = ev.target; if (!t.classList || !t.classList.contains('fm-num') || t.dataset.in !== 'w' || !S.active) return;
  const box = document.getElementById('fm-plates'), x = S.active.ex[+t.dataset.e]; if (!box || !x) return;
  const si = +t.dataset.s, w = String(x.sets[si].w).trim() !== '' ? x.sets[si].w : setTarget(x, si).w;
  box.innerHTML = plateLine(EXM[x.ex], w);
});
