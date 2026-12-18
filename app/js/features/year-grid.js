'use strict';
/* =====================================================================
   Your year: 12 small months, one square per day, lit on the days you
   trained. On Profile (with ‹ › to look at other years) and in the yearly
   recap, the same picture in both places. Tap a month for its recap.
   ===================================================================== */
const MON3 = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
function yearGrid(year, nav){
  const trained = new Set(S.sessions.map(s => s.date)), tk = dkey(), now = new Date();
  let total = 0;
  const months = MON3.map((m, mi) => {
    const first = new Date(year, mi, 1), n = new Date(year, mi + 1, 0).getDate(), off = (first.getDay() + 6) % 7;
    let cells = '<i class="yg-pad"></i>'.repeat(off), cnt = 0;
    for (let d = 1; d <= n; d++){ const k = dkey(new Date(year, mi, d)), on = trained.has(k); if (on) cnt++;
      cells += `<i class="${on ? 'on' : ''}${k === tk ? ' today' : ''}${k > tk ? ' fut' : ''}"></i>`; }
    total += cnt; const cur = year === now.getFullYear() && mi === now.getMonth(), future = new Date(year, mi, 1) > now;
    return `<button class="yg-m${cur ? ' cur' : ''}" data-a="ygmonth" data-v="${year}-${String(mi + 1).padStart(2, '0')}" ${future ? 'disabled' : ''} aria-label="${monthName(`${year}-${String(mi + 1).padStart(2, '0')}`)}: ${cnt} day${cnt === 1 ? '' : 's'} trained"><span class="yg-h"><b>${m}</b><small>${cnt}</small></span><span class="yg-d" aria-hidden="true">${cells}</span></button>`;
  }).join('');
  const first = S.sessions.length ? +S.sessions[S.sessions.length - 1].date.slice(0, 4) : now.getFullYear();
  const head = nav ? `<div class="yg-top"><div class="yg-year"><button class="ic3" data-a="ygyear" data-v="${year - 1}" ${year <= first ? 'disabled' : ''} aria-label="Previous year">‹</button><b>${year}</b><button class="ic3" data-a="ygyear" data-v="${year + 1}" ${year >= now.getFullYear() ? 'disabled' : ''} aria-label="Next year">›</button></div><b class="yg-total">${total}</b></div><p class="small muted" style="margin:2px 0 14px">One square per day, lit on the days you trained.</p>`
    : `<div class="yg-top"><span></span><span class="small muted">${total} day${total === 1 ? '' : 's'} trained</span></div>`;
  return `<div class="yg">${head}<div class="yg-grid">${months}</div></div>`;
}
// Profile: right under your numbers
on('profile.top', () => `<section class="card yg-card">${yearGrid(UI.ygYear || new Date().getFullYear(), true)}</section>`);
// The yearly recap uses the same picture instead of the old heatmap
heatmap = year => yearGrid(year, false);
Object.assign(ACT, {
  ygyear: t => { UI.ygYear = +t.dataset.v; render(); },
  ygmonth: t => { UI.rcOpen = t.dataset.v; ACT.recaps({dataset:{v:'month'}}); setTimeout(() => { const el = document.getElementById('rc-' + UI.rcOpen); if (el && el.scrollIntoView) el.scrollIntoView({block:'start'}); }, 60); }
});

