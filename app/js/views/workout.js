'use strict';
/* ===================== Workout screen 3.0 ===================== */
const CHECK_I = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const DOTS_I = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
const workDone = x => x.sets.filter(s => s.done && isWorkSet(s)).length;
function wFocus(){
  const a = S.active; if (!a) return 0;
  if (UI.wFocusFor !== a.start){ UI.wFocusFor = a.start; UI.wFocus = null; }
  if (UI.wFocus != null && a.ex[UI.wFocus]) return UI.wFocus;
  const p = pending(); return p ? p.ei : a.ex.length - 1;
}
function ring(done, total, size = 40){
  const r = size / 2 - 3, c = 2 * Math.PI * r, k = total ? done / total : 0;
  return `<svg class="ring3" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="3"/>${k > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(c * k).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ''}</svg>`;
}
function setRow3(x, ei, s, si, e){
  const bw = isBW(e), k = kindOf(s), t = setTarget(x, si), wn = workIdx(x, si);
  const ph = t.r == null ? 'reps' : t.rr ? `${x.rep[0]}–${x.rep[1]}` : String(t.r);
  const badge = k === 'warm' ? 'W' : k === 'test' ? 'T' : k === 'drop' ? 'D' : k === 'rp' ? 'RP' : String(wn + 1), label = k === 'warm' ? 'Warm-up set' : k === 'test' ? 'Test set' : k === 'drop' ? 'Drop set' : k === 'rp' ? 'Rest-pause set' : `Set ${wn + 1}`;
  const wl = bw ? '+' + U() : e.eq === 'assist' ? 'help ' + U() : U(), rl = e.k === 't' ? 'sec' : 'reps';
  const p = pending(), nx = p && p.ei === ei && p.si === si;
  return `<div class="set3 ${s.done ? 'done' : ''} ${nx ? 'next' : ''} ${k !== 'work' ? 'xk ' + k : ''}" data-st="${t.st}">`
    + `<button class="n3" data-a="setkind" data-e="${ei}" data-s="${si}" title="${esc(t.msg)}" aria-label="${label}. Tap to change the set type">${badge}</button>`
    + `<label class="f3"><input class="num" inputmode="decimal" data-in="w" data-e="${ei}" data-s="${si}" value="${esc(wNum(s.w))}" placeholder="${t.w == null ? U() : bw && !t.w ? '0' : wNum(t.w)}" aria-label="Weight, ${label}"><span>${wl}</span></label>`
    + `<span class="x3" aria-hidden="true">×</span>`
    + `<label class="f3"><input class="num" inputmode="numeric" data-in="r" data-e="${ei}" data-s="${si}" value="${esc(s.r)}" placeholder="${ph}" aria-label="${e.k === 't' ? 'Seconds' : 'Reps'}, ${label}"><span>${rl}</span></label>`
    + `<button class="chk3" data-a="set" data-e="${ei}" data-s="${si}" aria-pressed="${!!s.done}" aria-label="${s.done ? 'Undo ' + label : 'Log ' + label}">${CHECK_I}</button></div>`;
}
function vWorkoutList(){
  const a = S.active, L = look(), fi = wFocus();
  const total = a.ex.reduce((n, x) => n + workCount(x), 0), done = a.ex.reduce((n, x) => n + workDone(x), 0);
  const photo = wPhoto(a.wi || 0);
  let h = `<section class="wk3 ${L.photos ? 'wk3ph' : ''}" ${L.photos ? `style="--img:url('${IMG(photo)}')"` : ''}><div class="wk3-in">
    <div class="wk3-top"><button class="ic3" data-a="guide" aria-label="How a workout works">?</button><span class="wk3-tr">${wLayout() === 'focus' ? '<button class="btn sm glassy" data-a="wfocusmode">Focus mode</button>' : ''}<button class="ic3 glassy" data-a="wkmenu" aria-label="Workout options">${DOTS_TOP}</button><button class="btn primary sm" data-a="finish">Finish</button></span></div>
    <h1 class="wk3-title">${esc(a.name)}</h1>
    <div class="wk3-meta"><span id="elapsed">0:00</span><span>·</span><span>${done} of ${total} sets</span></div>
    <span class="wk3-bar"><i style="width:${total ? done / total * 100 : 0}%"></i></span>
    <p class="wk3-effort">${EFFORT[P().effort || 'rir2'] || ''}</p></div></section>`;
  if (a.wu.length){
    const wdone = a.wu.filter(x => x.done).length, wuOpen = !!UI.wuOpen;
    h += `<section class="card wu3"><button class="collapser" data-a="wutoggle" aria-expanded="${wuOpen}"><span class="wu3-h">${ring(wdone, a.wu.length, 34)}<span><b>Warm-up</b><small>${wdone} of ${a.wu.length} done</small></span></span><span class="muted" aria-hidden="true">${wuOpen ? '▴' : '▾'}</span></button>`;
    if (wuOpen){
      h += a.wu.map((x, i) => { const wl = WUL[x.id]; return `<div class="wurow"><button class="wu ${x.done ? 'done' : ''}" data-a="wu" data-i="${i}" aria-pressed="${x.done}"><span class="box" aria-hidden="true">${x.done ? '✓' : ''}</span><span><b>${esc(wl.n)}</b>, ${esc(wl.dose)}<br><span class="small muted">${esc(wl.c)}</span></span></button></div>`; }).join('');
      h += `<button class="link" data-a="wuskipall">Skip the whole warm-up today</button>`;
    }
    h += `</section>`;
  }
  const firstMain = a.ex.findIndex(x => x.role === 'main' && !isBW(EXM[x.ex]) && EXM[x.ex].eq !== 'assist');
  a.ex.forEach((x, ei) => {
    const e = EXM[x.ex], wc = workCount(x), wd = workDone(x), complete = wc && wd >= wc;
    if (ei !== fi){
      h += `<button class="ex3row ${complete ? 'complete' : ''}" data-a="wfocus" data-e="${ei}"><span class="ex3-ring">${ring(wd, wc)}<b>${complete ? CHECK_I : ei + 1}</b></span><span class="grow"><b>${esc(e.n)}</b><small>${wd ? `${wd} of ${wc} sets done` : `${wc} × ${x.rep[0]}–${x.rep[1]}${e.k === 't' ? ' s' : ''}`}</small></span><span aria-hidden="true" class="muted">›</span></button>`;
      return;
    }
    h += `<section class="ex3 card" id="exfocus"><div class="ex3-head"><span class="ex3-ring">${ring(wd, wc)}<b>${complete ? CHECK_I : ei + 1}</b></span><button class="ex3-name" data-a="info" data-id="${e.id}">${esc(e.n)}</button><span class="ex3-btns"><button class="ic3 sm" data-a="learn" data-id="${e.id}" aria-label="How to do ${esc(e.n)}">?</button><button class="ic3 sm" data-a="exmenu" data-e="${ei}" aria-label="More options for ${esc(e.n)}">${DOTS_I}</button></span></div>`;
    h += `<div class="ex3-chips">${ssChip(ei)}<span>${GN(MG(e.id))}</span><span>${wc} × ${x.rep[0]}–${x.rep[1]} ${e.k === 't' ? 'sec' : 'reps'}</span><span>Rest ${restLabel(x.rest)}</span></div>`;
    const hint = exHint(x, ei, firstMain); if (hint) h += `<p class="ex3-hint">${hint}</p>`;
    h += `<div class="sets3">${x.sets.map((s, si) => setRow3(x, ei, s, si, e)).join('')}</div>`;
    if (x.sets.some(z => !isWorkSet(z))) h += `<p class="small muted" style="margin:6px 0 0">W = warm-up, T = test set, D = drop set. They don’t change your progression.</p>`;
    const last = x.sets[x.sets.length - 1];
    h += `<div class="ex3-foot"><button class="pill3b" data-a="addwarm" data-e="${ei}">+ Warm-up</button><button class="pill3b" data-a="addset" data-e="${ei}">+ Set</button>${x.sets.length > 1 && !last.done ? `<button class="pill3b" data-a="rmset" data-e="${ei}">− Set</button>` : ''}</div></section>`;
  });
  h += `<button class="btn primary block mt" data-a="finish">Finish workout</button><button class="link" style="display:block;margin:10px auto 0;color:var(--red)" data-a="cancelw">Cancel workout</button>`;
  return h;
}
/* focus follows your progress: when the exercise you're on is done, the next one opens */
function focusScroll(){ const el = document.getElementById('exfocus'); if (el && el.scrollIntoView) el.scrollIntoView({behavior:reduceMotion() ? 'auto' : 'smooth', block:'start'}); }
function afterSetChange(before){
  const a = S.active; if (!a) return;
  if (UI.wFocus != null){ const x = a.ex[UI.wFocus]; if (x && x.sets.every(s => s.done) && pending()) UI.wFocus = null; }
  const after = wFocus();
  if (after !== before){ render(); setTimeout(focusScroll, 30); }
}
['set', 'csave'].forEach(k => { const orig = ACT[k]; ACT[k] = t => { const before = S.active ? wFocus() : null; orig(t); afterSetChange(before); }; });
ACT.wfocus = t => { UI.wFocus = +t.dataset.e; render(); setTimeout(focusScroll, 30); };

/* ===================== Workout: Focus mode =====================
   One exercise at a time: your muscle map zoomed in on what you train, big − and + buttons,
   one Log set button, and a full rest screen. The list stays available as the Overview. */
const PART_SIDE = {traps:'back', delt_r:'back', lats:'back', upperback:'back', lowback:'back', triceps:'back', glutes:'back', hams:'back', calves:'back'};
const REST_TIPS = ['Shake out your arms and breathe.', 'Take a sip of water.', 'Breathe slowly through your nose.', 'Same form next set, and one more rep if you can.'];
const wLayout = () => look().workout || 'focus';
const inFocus = () => !!S.active && wLayout() === 'focus' && !UI.wOverview;

function fmFrame(){
  UI.fmBox = UI.fmBox || {};
  document.querySelectorAll('.fm-zoom').forEach(wrap => {
    const svg = wrap.querySelector('svg'), g = wrap.dataset.part, key = wrap.dataset.key, mini = !!wrap.dataset.mini;
    if (!svg) return;
    if (!UI.fmBox[key]){
      let b = null;
      svg.querySelectorAll(`[data-p="${g}"]`).forEach(p => { try { const r = p.getBBox(); b = b ? {x1:Math.min(b.x1, r.x), y1:Math.min(b.y1, r.y), x2:Math.max(b.x2, r.x + r.width), y2:Math.max(b.y2, r.y + r.height)} : {x1:r.x, y1:r.y, x2:r.x + r.width, y2:r.y + r.height}; } catch (e) {} });
      if (!b) return;
      const rc = wrap.getBoundingClientRect(), ar = rc.width && rc.height ? rc.width / rc.height : 1;
      let h = (b.y2 - b.y1) * (mini ? 1.5 : 2.4) + 80, w = (b.x2 - b.x1) * (mini ? 1.5 : 1.7) + 80;
      if (w / h > ar) h = w / ar; else w = h * ar;
      const cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2 + (mini ? 0 : h * .06);
      UI.fmBox[key] = `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
    }
    const to = UI.fmBox[key];
    if (mini){ svg.setAttribute('viewBox', to); return; }
    UI.fmCurSide = wrap.dataset.side;
    if (svg.getAttribute('viewBox') !== to) animateVB(svg, to, 650, () => { UI.fmCurVB = to; }); else UI.fmCurVB = to;
  });
}
function fmTop(a){
  const total = a.ex.reduce((n, x) => n + workCount(x), 0), done = a.ex.reduce((n, x) => n + workDone(x), 0);
  return `<div class="fm-top"><button class="ic3" data-a="woverview" aria-label="Show all exercises">${LIST_I}</button><span class="fm-t"><b>${esc(a.name)}</b><small><span id="elapsed">0:00</span> · ${done} of ${total} sets</small></span><button class="ic3" data-a="wkmenu" aria-label="Workout options">${DOTS_TOP}</button><button class="btn primary sm" data-a="finish">Finish</button></div>`
    + (a.deload ? '<p class="fm-dl">Deload today: lighter weights, half the sets. Stop well before failure.</p>' : '')
    + `<div class="fm-seg" aria-hidden="true">${a.ex.map(x => `<i style="--k:${workCount(x) ? workDone(x) / workCount(x) : 0}"></i>`).join('')}</div>`
    + `<p class="fm-effort">${EFFORT[P().effort || 'rir2'] || ''}</p>`;
}
function fmRest(a){
  const f = S.flow, p = pending(), left = Math.max(0, Math.ceil((f.end - Date.now()) / 1000)), C = 2 * Math.PI * 118, k = f.total ? left / f.total : 0;
  let nextCard = '';
  if (p){
    const x = a.ex[p.ei], e = EXM[x.ex], t = setTarget(x, p.si), wn = workIdx(x, p.si), kind = kindOf(x.sets[p.si]);
    const tw = t.w == null ? '' : isBW(e) && !t.w ? '' : `${wfmt(t.w)} × `, tr = t.r == null ? `${x.rep[0]}–${x.rep[1]}` : t.r;
    nextCard = `<div class="fm-next">${zoomPic(x.ex, 'fmmini', true)}<div><small>Next · ${kind === 'warm' ? 'warm-up set' : kind === 'test' ? 'test set' : kind === 'drop' ? 'drop set' : kind === 'rp' ? 'rest-pause set' : `set ${wn + 1} of ${workCount(x)}`}</small><b>${esc(e.n)}</b><em>${tw}${tr}${e.k === 't' ? ' sec' : ''}</em></div></div>`;
  }
  const tip = REST_TIPS[a.ex.reduce((n, x) => n + x.sets.filter(s => s.done).length, 0) % REST_TIPS.length];
  return `<div class="fm-rest"><div class="fm-ring"><svg viewBox="0 0 260 260" aria-hidden="true"><circle cx="130" cy="130" r="118" fill="none" stroke="var(--surface2)" stroke-width="12"/><circle id="fm-rp" cx="130" cy="130" r="118" fill="none" stroke="var(--acc)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - k)).toFixed(1)}" transform="rotate(-90 130 130)"/></svg><div><span><small>Rest</small><b id="fm-rt">${mmss(left)}</b></span></div></div>
    <div class="fm-rbtns"><button data-a="rest" data-d="-15" aria-label="15 seconds less">−15</button><button data-a="rest" data-d="15" aria-label="15 seconds more">+15</button><button data-a="restskip">Skip</button></div>
    ${nextCard}<p class="fm-tipx">${tip}${S.settings.vibrate ? '<br>Spotter vibrates when it’s time.' : ''}</p></div>`;
}
function vWorkoutFocus(){
  const a = S.active, f = S.flow || {mode:'idle'};
  let h = `<div class="fm" id="fm">` + fmTop(a);
  if (f.mode === 'rest') return h + fmRest(a) + `</div>`;
  if (!pending()) return h + `<div class="fm-done"><div class="fm-donei">${CHECK_I}</div><p class="big">All sets done</p><p class="muted">Great work. Save your workout to see how it went.</p><button class="fm-go" data-a="finish">Finish workout</button><button class="link" data-a="woverview" style="margin-top:12px">Check or change your sets</button></div></div>`;
  // Warm-up first: your drills (for a pelvic tilt or sore knees, for example) as one checklist before the first exercise
  if (a.wu.length && !a.wuPast && !a.ex.some(y => y.sets.some(z => z.done))){
    const wdone = a.wu.filter(y => y.done).length;
    return h + `<section class="card wu3 fm-wu"><div class="wu3-h">${ring(wdone, a.wu.length, 34)}<span><b>Warm-up</b><small>${wdone} of ${a.wu.length} done · about ${Math.max(4, a.wu.length)} min</small></span></div>`
      + a.wu.map((y, i) => { const wl = WUL[y.id]; return `<div class="wurow"><button class="wu ${y.done ? 'done' : ''}" data-a="wu" data-i="${i}" aria-pressed="${y.done}"><span class="box" aria-hidden="true">${y.done ? '✓' : ''}</span><span><b>${esc(wl.n)}</b>, ${esc(wl.dose)}<br><span class="small muted">${esc(wl.c)}</span></span></button></div>`; }).join('')
      + `</section><button class="fm-go" data-a="wupast">${wdone ? 'On to the first exercise' : 'Skip warm-up, start lifting'}</button></div>`;
  }
  const ei = wFocus(), x = a.ex[ei], e = EXM[x.ex];
  let si = x.sets.findIndex(s => !s.done);
  const ed = UI.fmEdit, editing = !!(ed && ed.ei === ei && x.sets[ed.si] && x.sets[ed.si].done);
  if (editing) si = ed.si;
  const dots = cur => `<div class="fm-dots">${x.sets.map((z, j) => { const kk = kindOf(z), lab = z.done ? '✓' : kk === 'warm' ? 'W' : kk === 'test' ? 'T' : kk === 'drop' ? 'D' : kk === 'rp' ? 'RP' : k === 'rp' ? 'RP' : workIdx(x, j) + 1, cls = `${z.done ? 'd' : ''} ${j === cur ? 'c' : ''} ${kk !== 'work' ? 'xk' : ''}`;
    return z.done ? `<button class="fm-dotb" data-a="fmedit" data-e="${ei}" data-s="${j}" aria-label="Change set ${j + 1}"><i class="${cls}">${lab}</i></button>` : `<i class="${cls}">${lab}</i>`; }).join('')}<span>${editing ? 'Changing a logged set' : cur < 0 ? 'Tap a ✓ to change a set' : ''}</span></div>`;
  const prev = a.ex[ei - 1], next = a.ex[ei + 1];
  const nav = `<div class="fm-nav">${prev ? `<button data-a="wfocus" data-e="${ei - 1}">‹ ${esc(EXM[prev.ex].n)}</button>` : '<span></span>'}${next ? `<button data-a="wfocus" data-e="${ei + 1}">${esc(EXM[next.ex].n)} ›</button>` : '<span></span>'}</div>`;
  if (f.mode === 'ready') h += `<p class="fm-ready">Rest is over. Next set!</p>`;
  h += zoomPic(x.ex, 'fmfig', false);
  h += `<div class="fm-namerow"><button class="fm-name" data-a="info" data-id="${e.id}">${esc(e.n)}</button><button class="ic3 sm" data-a="learn" data-id="${e.id}" aria-label="How to do ${esc(e.n)}">?</button><button class="ic3 sm" data-a="exmenu" data-e="${ei}" aria-label="More options for ${esc(e.n)}">${DOTS_I}</button></div>`;
  h += `<div class="ex3-chips">${ssChip(ei)}<span>${GN(MG(e.id))}</span><span>${workCount(x)} × ${x.rep[0]}–${x.rep[1]} ${e.k === 't' ? 'sec' : 'reps'}</span><span>Rest ${restLabel(x.rest)}</span></div>`;
  if (si < 0) return h + dots(-1) + `<div class="fm-done"><div class="fm-donei">${CHECK_I}</div><p class="big">${esc(e.n)} done</p>${next ? `<button class="fm-go" data-a="wfocus" data-e="${ei + 1}">Next: ${esc(EXM[next.ex].n)}</button>` : ''}</div>${nav}</div>`;
  const s = x.sets[si], t = setTarget(x, si), k = kindOf(s), bw = isBW(e), wn = workIdx(x, si);
  const label = k === 'warm' ? 'Warm-up set' : k === 'test' ? 'Test set' : k === 'drop' ? 'Drop set' : k === 'rp' ? 'Rest-pause set' : `Set ${wn + 1} of ${workCount(x)}`;
  h += dots(si).replace('<span></span>', `<span>${label}</span>`);
  const wph = t.w == null ? '0' : bw && !t.w ? '0' : wNum(t.w), rph = t.r == null ? String(x.rep[0]) : String(t.r);
  const stepper = (fld, title, ph, unit, mode) => `<div class="fm-st"><small>${title}</small><label class="fm-val"><input class="fm-num" inputmode="${mode}" data-in="${fld}" data-e="${ei}" data-s="${si}" value="${esc(fld === 'w' ? wNum(s[fld]) : s[fld])}" placeholder="${ph}" aria-label="${title}, ${label}">${unit ? `<span class="fm-unit">${unit}</span>` : ''}</label><div class="fm-pm"><button data-a="fmstep" data-f="${fld}" data-d="-1" data-e="${ei}" data-s="${si}" aria-label="Less ${title.toLowerCase()}">−</button><button data-a="fmstep" data-f="${fld}" data-d="1" data-e="${ei}" data-s="${si}" aria-label="More ${title.toLowerCase()}">+</button></div></div>`;
  h += `<div class="fm-steps">${stepper('w', bw ? 'Extra weight' : e.eq === 'assist' ? 'Help' : 'Weight', wph, U(), 'decimal')}${stepper('r', e.k === 't' ? 'Seconds' : 'Reps', rph, '', 'numeric')}</div>`;
  h += `<div id="fm-plates">${plateLine(e, String(s.w).trim() !== '' ? s.w : t.w)}</div>`;
  const hint = exHint(x, ei, wFocusFirstMain(a));
  // each hint on its own line; "Starting guess" adds nothing when the hint already says it's a first time
  const tip = t.msg && !/Last time/.test(t.msg) && t.st !== 'new' ? `<span class="hl"><b>${esc(t.msg)}.</b></span>` : '';
  h += `<div class="fm-note">${hint}${tip}</div>`;
  if (editing) return h + `<button class="fm-go" data-a="fmsave">${CHECK_I}Save changes</button><div class="fm-more"><button class="pill3b" data-a="fmundo" data-e="${ei}" data-s="${si}">Undo this set</button><button class="pill3b" data-a="fmsave">Back</button></div>` + nav + `</div>`;
  const undone = x.sets.filter(st => !st.done).length;
  h += slot('focus.beforeLog', ei, si);
  h += `<button class="fm-go" data-a="set" data-e="${ei}" data-s="${si}">${CHECK_I}Log ${k === 'warm' ? 'warm-up set' : k === 'test' ? 'test set' : k === 'drop' ? 'drop set' : k === 'rp' ? 'rest-pause set' : 'set'}</button>`
    + `<div class="fm-more">${x.sets.length > 1 && undone ? `<button class="pill3b" data-a="fmrmset" data-e="${ei}">− Set</button>` : ''}<button class="pill3b" data-a="addset" data-e="${ei}">+ Set</button><button class="pill3b" data-a="exskip" data-e="${ei}">Remove exercise</button></div>` + nav + `</div>`;
  return h;
}
const wFocusFirstMain = a => a.ex.findIndex(x => x.role === 'main' && !isBW(EXM[x.ex]) && EXM[x.ex].eq !== 'assist');
function vWorkout(){ return inFocus() ? vWorkoutFocus() : vWorkoutList(); }

/* actions */
Object.assign(ACT, {
  fmstep: t => {
    const ei = +t.dataset.e, si = +t.dataset.s, x = S.active.ex[ei], st = x.sets[si], e = EXM[x.ex], tg = setTarget(x, si), d = +t.dataset.d;
    if (t.dataset.f === 'w'){
      const step = inc(e) || 2.5, base = String(st.w).trim() !== '' ? num(st.w) : (tg.w == null ? 0 : tg.w);
      st.w = fmtKg(Math.max(0, roundTo(base + d * step, step)));
    } else {
      const step = e.k === 't' ? 5 : 1, base = String(st.r).trim() !== '' ? num(st.r) : (tg.r == null ? x.rep[0] : tg.r);
      st.r = String(Math.max(0, base + d * step));
    }
    save(); render();
  },
  woverview: () => { UI.wOverview = true; render(); window.scrollTo(0, 0); },
  wfocusmode: () => { UI.wOverview = false; render(); window.scrollTo(0, 0); },
  lkworkout: t => keepScroll(() => { look().workout = t.dataset.v; UI.wOverview = false; save(); })
});
{ const orig = ACT.wfocus; ACT.wfocus = t => { if (wLayout() === 'focus' && UI.wOverview){ UI.wOverview = false; UI.wFocus = +t.dataset.e; render(); window.scrollTo(0, 0); return; } if (inFocus()){ UI.wFocus = +t.dataset.e; render(); return; } orig(t); }; }
// after logging a set or ending rest, Focus mode starts again at the top, so the rest timer or the next set is fully in view
['set', 'rest', 'restskip'].forEach(k => { const orig = ACT[k]; ACT[k] = t => { orig(t); if (inFocus()){ render(); window.scrollTo(0, 0); } }; });

/* after every render: zoom the muscle map, and tell the page when Focus mode is on */
const renderBase = render;
render = function(){
  renderBase();
  const on = inFocus() && UI.tab === 'today' && !UI.wiz;
  document.body.classList.toggle('fmode', on);
  if (on){ if (UI.fmFor !== S.active.start){ UI.fmFor = S.active.start; UI.fmCurVB = null; UI.fmCurSide = null; } fmFrame(); }
};
/* the rest ring counts down, and the screen switches when rest is over */
setInterval(() => {
  if (!inFocus() || UI.tab !== 'today') { UI.fmMode = null; return; }
  const f = S.flow || {mode:'idle'};
  if (UI.fmMode && UI.fmMode !== f.mode){ UI.fmMode = f.mode; render(); return; }
  UI.fmMode = f.mode;
  if (f.mode === 'rest'){
    const left = Math.max(0, Math.ceil((f.end - Date.now()) / 1000)), C = 2 * Math.PI * 118;
    const t = document.getElementById('fm-rt'), r = document.getElementById('fm-rp');
    if (t) t.textContent = mmss(left);
    if (r) r.setAttribute('stroke-dashoffset', (C * (1 - (f.total ? left / f.total : 0))).toFixed(1));
  }
}, 250);
/* swipe left or right to change exercise */
let fmX = null, fmY = null;
document.addEventListener('touchstart', ev => { if (!inFocus() || !ev.target.closest || !ev.target.closest('#fm')) { fmX = null; return; } fmX = ev.touches[0].clientX; fmY = ev.touches[0].clientY; }, {passive:true});
document.addEventListener('touchend', ev => {
  if (fmX == null || !S.active) return;
  const dx = ev.changedTouches[0].clientX - fmX, dy = ev.changedTouches[0].clientY - fmY; fmX = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > 60 || (S.flow && S.flow.mode === 'rest')) return;
  const ei = wFocus() + (dx < 0 ? 1 : -1);
  if (S.active.ex[ei]){ UI.wFocus = ei; render(); }
});
