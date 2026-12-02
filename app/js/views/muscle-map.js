'use strict';
/* ===================== Muscle map =====================
   Body drawing: MuscleMap by Melih Colpan (MIT), converted by tools/musclemap_convert.py.
   Colours, heat levels, strength view and the zoom panel are Spotter's own. */
const PART_COARSE = {chestU:'chest', chestM:'chest', delt_f:'shoulders', delt_s:'shoulders', delt_r:'shoulders', traps:'back', lats:'back', upperback:'back', lowback:'back',
  biceps:'biceps', triceps:'triceps', abs:'core', obliques:'core', quads:'quads', hams:'hamstrings', glutes:'glutes', calves:'calves'};
const HEAT_N = ['Not trained', 'A little', 'Getting close', 'On target', 'Lots'];
function mmPalette(){
  const {v} = themeVars(), s2 = v['--surface2'], ink = v['--ink'], acc = v['--acc'];
  const idle = mix(s2, ink, .17);
  return {skin:mix(s2, ink, .07), hair:mix(v['--bg'], ink, .04), neutral:mix(s2, ink, .11), idle, seam:v['--surface'], acc,
    heat:[idle, mix(idle, acc, .32), mix(idle, acc, .58), mix(idle, acc, .82), acc], dim:mix(s2, ink, .1)};
}
const mmSex = () => P().sex === 'f' ? 'female' : 'male';
function mmBody(side, fillOf, opts = {}){
  const D = MUSCLEMAP[mmSex()][side], [x, y, w, h] = D.vb, c = mmPalette();
  let g = '', sheen = '';
  D.areas.forEach(([slug, part, kind, L, R]) => {
    const fill = kind === 'skin' ? c.skin : kind === 'hair' ? c.hair : part ? fillOf(part, c) : c.neutral;
    const tap = part && !opts.still ? ` data-a="mpart" data-p="${part}" data-side="${side}"` : ` data-p="${part}"`;
    [...L, ...R].forEach(d => { g += `<path d="${d}" fill="${fill}"${tap}/>`; if (part) sheen += `<path d="${d}"/>`; });
  });
  const id = opts.id || 'mm' + side;
  return `<svg class="mm ${opts.cls || ''}" id="${id}" viewBox="${opts.vb || `${x} ${y} ${w} ${h}`}" role="img" aria-label="${side === 'front' ? 'Front' : 'Back'} of the body"><defs><linearGradient id="${id}-sh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs><g stroke="${c.seam}" stroke-width="3.2" stroke-linejoin="round">${g}</g><g fill="url(#${id}-sh)" pointer-events="none">${sheen}</g></svg>`;
}
/* what each view colours */
function weekParts(){ const cut = dkey(addDays(new Date(), -6)); return fracSets(S.sessions.filter(s => s.date >= cut && !s.deload)); }
const heatLevel = (g, v) => v <= 0 ? 0 : v < partMin(g) ? 1 : v < partIdeal(g) ? 2 : v <= partIdealHi(g) ? 3 : 4;

/* the zoom panel */
function partStats(g){
  const cut = dkey(addDays(new Date(), -6)), ex = {};
  let last = null;
  S.sessions.forEach(s => { if (s.deload) return; s.ex.forEach(x => { if (!EXM[x.ex]) return; const w = (setW(x.ex).find(([p]) => p === g) || [0, 0])[1]; if (!w) return;
    if (!last || s.date > last) last = s.date;
    if (s.date >= cut){ const e = ex[x.ex] = ex[x.ex] || {sets:0, w}; e.sets += x.sets.length; } }); });
  return {last, ex:Object.entries(ex).sort((a, b) => b[1].sets * b[1].w - a[1].sets * a[1].w)};
}

SHEETS.mpart = s => {
  const g = s.p, v = weekParts()[g] || 0, st = partStats(g), mn = partMin(g), mx = partMax(g), c = mmPalette();
  const sm = strengthMap(), cm = PART_COARSE[g], sv = cm && sm[cm];
  const ago = st.last ? (() => { const d = Math.round((parseKey(dkey()) - parseKey(st.last)) / 864e5); return d === 0 ? 'today' : d === 1 ? 'yesterday' : d < 7 ? parseKey(st.last).toLocaleDateString(undefined, {weekday:'long'}) : `${d} days ago`; })() : 'not yet';
  const zoom = mmBody(s.side, p => p === g ? c.acc : c.dim, {id:'mmzoom', cls:'mm-zoom', still:true});
  let h = `<div class="mz"><div class="mz-pic">${zoom}</div><div class="mz-txt"><p class="small muted" style="margin:0">${s.side === 'front' ? 'Front' : 'Back'}</p><h2 style="margin:2px 0 6px">${GN(g)}</h2>
    <p class="small" style="margin:0">Last trained: <b>${ago}</b></p>${sv ? `<p class="small" style="margin:6px 0 0"><span class="tierpill" style="background:${tierOf(sv.ratio).c}">${tierOf(sv.ratio).n}</span> ${MNAME[cm].toLowerCase()} strength</p>` : ''}</div></div>`;
  h += `<div class="mz-sets"><div class="spread"><span class="small muted">This week</span><b>${halfs(v)} of ${mn}–${mx} sets</b></div><span class="st3-bar"><i style="width:${Math.min(100, v / mx * 100)}%"></i></span></div>`;
  h += `<p class="small mz-advice">${partAdvice(g, v)}</p>`;
  if (st.ex.length) h += `<h3 class="mt">What you did this week</h3>${st.ex.slice(0, 5).map(([id, e]) => `<div class="foodline"><span>${esc(EXM[id].n)}</span><b>${halfs(e.sets * e.w)} set${e.sets * e.w === 1 ? '' : 's'}${e.w < 1 ? ' <small class="muted">(helper)</small>' : ''}</b></div>`).join('')}`;
  return h + `<button class="btn block mt" data-a="sclose">Close</button>`;
};
function zoomToPart(g){
  const svg = document.getElementById('mmzoom'); if (!svg || !svg.getBBox) return;
  let b = null;
  svg.querySelectorAll(`[data-p="${g}"]`).forEach(p => { try { const r = p.getBBox(); b = b ? {x1:Math.min(b.x1, r.x), y1:Math.min(b.y1, r.y), x2:Math.max(b.x2, r.x + r.width), y2:Math.max(b.y2, r.y + r.height)} : {x1:r.x, y1:r.y, x2:r.x + r.width, y2:r.y + r.height}; } catch (e) {} });
  if (!b) return;
  const w = b.x2 - b.x1, h = b.y2 - b.y1, side = Math.max(w, h) * 1.5 + 80, cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
  svg.setAttribute('viewBox', `${cx - side / 2} ${cy - side / 2} ${side} ${side}`);
  requestAnimationFrame(() => svg.classList.add('in'));
}
Object.assign(ACT, {
  bodymode: t => keepScroll(() => { UI.bodyMode = t.dataset.v; }),
  mpart: t => { openSheet({type:'mpart', p:t.dataset.p, side:t.dataset.side}); zoomToPart(t.dataset.p); }
});

/* ---------- muscle map, step by step: both sides › one side › one muscle ---------- */
const HEAT_LABELS = ['Rested', 'Light', 'Building', 'On target', 'Above target'];
UI.mm = UI.mm || {stage:'pair', side:'front', part:null};
UI.mmBox = UI.mmBox || {};

const mmFull = side => MUSCLEMAP[mmSex()][side].vb.join(' ');

/* smooth camera moves: animate the viewBox */
const deviceReducesMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const reduceMotion = () => { const m = (S.settings.look || {}).motion || 'auto'; return m === 'on' ? false : m === 'off' ? true : deviceReducesMotion(); };
/* CSS follows the same switch: the "reduce motion" rules in the stylesheet are turned off when animations are
   always on, and turned on for everyone when animations are off. */
let lastMotion = null;
function applyMotion(){
  const m = (S.settings.look || {}).motion || 'auto'; if (m === lastMotion) return; lastMotion = m;
  [...document.styleSheets].forEach(sh => { let rules; try { rules = sh.cssRules; } catch (e) { return; }
    [...rules].forEach(r => { if (!r.media || !/prefers-reduced-motion/.test(r.__orig || r.media.mediaText)) return;
      r.__orig = r.__orig || r.media.mediaText; r.media.mediaText = m === 'on' ? 'not all' : m === 'off' ? 'all' : r.__orig; }); });
}
function animateVB(svg, to, ms, done){
  const from = (svg.getAttribute('viewBox') || to).split(/\s+/).map(Number), end = to.split(/\s+/).map(Number);
  if (reduceMotion() || !window.requestAnimationFrame){ svg.setAttribute('viewBox', to); done && done(); return; }
  const t0 = performance.now();
  const step = now => { const k = Math.max(0, Math.min(1, (now - t0) / ms)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    svg.setAttribute('viewBox', from.map((v, i) => (v + (end[i] - v) * e).toFixed(1)).join(' '));
    if (k < 1) requestAnimationFrame(step); else done && done(); };
  requestAnimationFrame(step);
}
function partBox(svg, g){
  const key = `${mmSex()}-${UI.mm.side}-${g}`; if (UI.mmBox[key]) return UI.mmBox[key];
  let b = null;
  svg.querySelectorAll(`[data-p="${g}"]`).forEach(p => { try { const r = p.getBBox(); b = b ? {x1:Math.min(b.x1, r.x), y1:Math.min(b.y1, r.y), x2:Math.max(b.x2, r.x + r.width), y2:Math.max(b.y2, r.y + r.height)} : {x1:r.x, y1:r.y, x2:r.x + r.width, y2:r.y + r.height}; } catch (e) {} });
  if (!b) return null;
  const box = svg.getBoundingClientRect(), ar = box.width && box.height ? box.width / box.height : .75;
  let w = (b.x2 - b.x1) * 1.6 + 60, h = (b.y2 - b.y1) * 1.6 + 60;
  if (w / h > ar) h = w / ar; else w = h * ar;
  const cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
  return (UI.mmBox[key] = `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
}
function mmZoomTo(g){
  const svg = document.getElementById('mmone'), c = mmPalette();
  const go = () => { UI.mm = {stage:'muscle', side:UI.mm.side, part:g}; keepScroll(() => {}); };
  if (!svg){ go(); return; }
  const to = partBox(svg, g);
  svg.querySelectorAll('path[data-p]').forEach(p => { if (p.dataset.p) p.setAttribute('fill', p.dataset.p === g ? c.acc : c.dim); });
  if (!to){ go(); return; }
  svg.parentElement.classList.add('zoomed');
  animateVB(svg, to, 620, go);
}
Object.assign(ACT, {
  mmside: t => {
    const sd = t.dataset.side, pair = document.getElementById('mmpair');
    if (UI.mm.stage === 'pair' && pair && !reduceMotion()){
      pair.classList.add('focus-' + sd);
      setTimeout(() => { UI.mm = {stage:'body', side:sd, part:null}; keepScroll(() => {}); }, 400);
      return;
    }
    UI.mm = {stage:'body', side:sd, part:null}; keepScroll(() => {});
  },
  mmpair: () => { UI.mm = {stage:'pair', side:UI.mm.side, part:null}; keepScroll(() => {}); const p = document.getElementById('mmpair'); if (p) p.classList.add('enter'); },
  mpart: t => {
    const g = t.dataset.p; if (!g) return;
    if (UI.mm.stage === 'muscle' && UI.mm.part === g) return;
    if (UI.mm.stage === 'muscle'){ const svg = document.getElementById('mmone'); if (svg) svg.setAttribute('viewBox', svg.getAttribute('viewBox')); }
    mmZoomTo(g);
  },
  mmout: () => {
    const svg = document.getElementById('mmone'), sd = UI.mm.side;
    const go = () => { UI.mm = {stage:'body', side:sd, part:null}; keepScroll(() => {}); };
    const info = document.querySelector('.mm-info'); if (info) info.classList.add('leaving');
    if (svg) animateVB(svg, mmFull(sd), 520, go); else go();
  }
});

/* ---------- muscle map: update in place, never redraw the page ---------- */
function mmHead(){
  const z = UI.mm, focus = z.stage === 'muscle' && z.part;
  if (focus) return `<button class="back mm-back" data-a="mmout">‹ Body</button><b class="mm-title">${GN(z.part)}</b>`;
  return `<button class="back mm-back" data-a="mmpair">‹ Both sides</button><div class="chips mm-sides">${['front','back'].map(s2 => `<button class="chip" aria-pressed="${z.side === s2}" data-a="mmside" data-side="${s2}">${s2 === 'front' ? 'Front' : 'Back'}</button>`).join('')}</div>`;
}

/* small, local updates */
function mmSwapCard(){ const el = document.getElementById('mmcard'); if (el) el.outerHTML = bodyCard(); else keepScroll(() => {}); }

function mmSetHead(){ const el = document.getElementById('mmhead'); if (el) el.innerHTML = mmHead(); }
function mmSetInfo(){
  const el = document.getElementById('mminfo'); if (!el) return;
  if (reduceMotion()){ el.innerHTML = mmInfo(); return; }
  el.classList.add('fade');
  clearTimeout(mmSetInfo.t); mmSetInfo.t = setTimeout(() => { el.innerHTML = mmInfo(); el.classList.remove('fade'); }, 170);
}
Object.assign(ACT, {
  bodymode: t => { UI.bodyMode = t.dataset.v; mmSwapCard(); },
  mmside: t => {
    const sd = t.dataset.side, pair = document.getElementById('mmpair');
    if (UI.mm.stage === 'pair' && pair && !reduceMotion()){
      pair.classList.add('focus-' + sd);
      setTimeout(() => { UI.mm = {stage:'body', side:sd, part:null}; mmSwapCard(); }, 400);
      return;
    }
    UI.mm = {stage:'body', side:sd, part:null}; mmSwapCard();
  },
  mmpair: () => { UI.mm = {stage:'pair', side:UI.mm.side, part:null}; mmSwapCard(); const p = document.getElementById('mmpair'); if (p && !reduceMotion()) p.classList.add('enter'); },
  mpart: t => {
    const g = t.dataset.p, svg = document.getElementById('mmone'); if (!g) return;
    if (UI.mm.stage === 'muscle' && UI.mm.part === g) return;
    UI.mm = {stage:'muscle', side:UI.mm.side, part:g};
    if (!svg){ keepScroll(() => {}); return; }
    mmSetFills((p, c) => p === g ? c.acc : c.dim); mmSetHead(); mmSetInfo();
    svg.parentElement.classList.add('zoomed');
    const to = partBox(svg, g); if (to) animateVB(svg, to, 620);
  },
  mmout: () => {
    const svg = document.getElementById('mmone'), sd = UI.mm.side;
    UI.mm = {stage:'body', side:sd, part:null};
    if (!svg){ keepScroll(() => {}); return; }
    mmSetFills(mmFills().fill); mmSetHead(); mmSetInfo();
    svg.parentElement.classList.remove('zoomed');
    animateVB(svg, mmFull(sd), 520);
  }
});
