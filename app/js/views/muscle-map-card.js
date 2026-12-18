'use strict';
/* ---------- muscle map: one card for every step ----------
   Both drawings always exist. The step only decides how much room each side gets, so going
   from both sides to one side, switching sides, or zooming never replaces the drawing. */
const mmSvg = () => document.getElementById('mm' + UI.mm.side);
function bodyCard(){
  if (typeof MUSCLEMAP === 'undefined') return '';
  const z = UI.mm, mode = UI.bodyMode || 'week', c = mmPalette(), F = mmFills(), pair = z.stage === 'pair', focus = z.stage === 'muscle' && z.part;
  const tabs = `<div class="chips mm-tabs">${[['week','This week'],['strength','Strength'],['recovery','Recovery']].map(([k, l]) => `<button class="chip" aria-pressed="${mode === k}" data-a="bodymode" data-v="${k}">${l}</button>`).join('')}</div>`;
  const head = pair ? `<span class="mm-hint">Tap the front or the back</span>` : mmHead();
  const figs = ['front','back'].map(sd => {
    const mine = !pair && sd === z.side;
    const fill = mine && focus ? (g, cc) => g === z.part ? cc.acc : cc.dim : F.fill;
    const vb = mine && focus ? UI.mmBox[`${mmSex()}-${sd}-${z.part}`] || mmFull(sd) : mmFull(sd);
    const tap = pair ? `data-a="mmside" data-side="${sd}" role="button" tabindex="0" aria-label="Show the ${sd}"` : `aria-hidden="${mine ? 'false' : 'true'}"`;
    return `<div class="mm-fig" ${tap}>${mmBody(sd, fill, {still:!mine, id:'mm' + sd, vb})}<span class="mm-cap">${sd === 'front' ? 'Front' : 'Back'}</span></div>`;
  }).join('');
  return `<div class="card mmcard" id="mmcard">${tabs}<div class="spread mm-head" id="mmhead">${head}</div><div class="mm-pair ${pair ? '' : 'focus-' + z.side}" id="mmpair">${figs}</div><div id="mminfo">${pair ? `<div class="legend mm-legend">${F.legend(c)}</div>` : mmInfo()}</div></div>`;
}
function morphEl(el, html){
  const t = document.createElement('template'); t.innerHTML = html.trim();
  const y = t.content.firstElementChild;
  if (!el || !y) return;
  if (!sameNode(el, y)){ el.replaceWith(y); return; }
  morphAttrs(el, y); morphKids(el, y);
}
const mmUpdate = () => { const el = document.getElementById('mmcard'); if (el) morphEl(el, bodyCard()); else keepScroll(() => {}); };
function mmSetFills(fn){ const svg = mmSvg(), c = mmPalette(); if (svg) svg.querySelectorAll('path[data-p]').forEach(p => { if (p.dataset.p) p.setAttribute('fill', fn(p.dataset.p, c)); }); }
Object.assign(ACT, {
  bodymode: t => { UI.bodyMode = t.dataset.v; mmUpdate(); },
  mmside: t => { const sd = t.dataset.side; if (UI.mm.stage !== 'pair' && UI.mm.side === sd) return; UI.mm = {stage:'body', side:sd, part:null}; mmUpdate(); },
  mmpair: () => { UI.mm = {stage:'pair', side:UI.mm.side, part:null}; mmUpdate(); },
  mpart: t => {
    const g = t.dataset.p, svg = mmSvg(); if (!g || UI.mm.stage === 'pair') return;
    if (UI.mm.stage === 'muscle' && UI.mm.part === g) return;
    UI.mm = {stage:'muscle', side:UI.mm.side, part:g};
    if (!svg){ keepScroll(() => {}); return; }
    mmSetFills((p, c) => p === g ? c.acc : c.dim); mmSetHead(); mmSetInfo();
    const to = partBox(svg, g); if (to) animateVB(svg, to, 620);
  },
  mmout: () => {
    const svg = mmSvg(), sd = UI.mm.side;
    UI.mm = {stage:'body', side:sd, part:null};
    if (!svg){ keepScroll(() => {}); return; }
    mmSetFills(mmFills().fill); mmSetHead(); mmSetInfo();
    animateVB(svg, mmFull(sd), 520);
  }
});
