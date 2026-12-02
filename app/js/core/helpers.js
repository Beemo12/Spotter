'use strict';
/* ---------- history helpers ---------- */
function exHistory(exId){
  const out = [];
  S.sessions.forEach(s => s.ex.forEach(x => { if (x.ex === exId) out.push({date:s.date, sets:x.sets}); }));
  return out; // newest first
}
function bestScore(exId, sets){
  const e = EXM[exId];
  return Math.max(0, ...sets.map(s => isBW(e) ? num(s.r) + num(s.w) / 2 : e1(s.w, s.r)));
}
function bestEver(exId){ return Math.max(0, ...exHistory(exId).map(h => bestScore(exId, h.sets))); }
function setsText(e, sets){
  return sets.map(s => isBW(e) ? (num(s.w) ? `+${wNum(s.w)}×${s.r}` : `${s.r}${e.k === 't' ? ' s' : ''}`) : `${wNum(s.w)}×${s.r}`).join(', ');
}

/* ---------- small UI helpers ---------- */
let toastT;
function toast(msg){
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role','status'); d.textContent = msg;
  document.body.appendChild(d); clearTimeout(toastT); toastT = setTimeout(() => d.remove(), 2600);
}
function openSheet(s){ UI.sheet = s; renderSheet(); }
function closeSheet(){ UI.sheet = null; renderSheet(); }
function confirmSheet(text, ok, fn, danger = true){ openSheet({type:'confirm', text, ok, fn, danger}); }
function sw(on, a, extra = ''){ return `<button class="sw" role="switch" aria-checked="${!!on}" data-a="${a}" ${extra}></button>`; }
function greet(){ const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
function chart(pts, unit, label){
  if (pts.length < 2) return '<p class="note">Log at least two sessions to see a chart.</p>';
  pts = pts.slice(-24);
  const Wd = 320, H = 120, pd = 8; const ys = pts.map(p => p.y);
  let min = Math.min(...ys), max = Math.max(...ys); const lo = min, hi = max; if (max === min){ max += 1; min -= 1; }
  const x = i => pd + i * (Wd - 2*pd) / (pts.length - 1);
  const y = v => H - pd - (v - min) * (H - 2*pd) / (max - min);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  return `<svg class="chart" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="${esc(label)}"><path d="${d}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.y).toFixed(1)}" r="3.2" fill="var(--blue)"/>`).join('')}</svg><div class="chartlbl"><span>Low ${fmtKg(Math.round(lo*10)/10)} ${unit}</span><span>High ${fmtKg(Math.round(hi*10)/10)} ${unit}</span></div>`;
}
