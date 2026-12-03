'use strict';
/* =====================================================================
   Share to your story: turns a weekly, monthly or yearly recap into a
   1080 × 1920 picture (the size of an Instagram, WhatsApp or Snapchat story)
   and opens the phone's share sheet. Only numbers you choose to share leave
   the phone, and only to the app you pick.
   ===================================================================== */
const SHARE_W = 1080, SHARE_H = 1920;
function shareAcc(){ const v = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim(); return /^#|rgb/.test(v) ? v : '#D7FF3E'; }
const shFont = (w, px) => `${w} ${px}px 'Plus Jakarta Sans', system-ui, sans-serif`;
function shRound(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function shFit(c, text, max, w, px){ let s = px; c.font = shFont(w, s); while (c.measureText(text).width > max && s > 20){ s -= 4; c.font = shFont(w, s); } return s; }

// d: {kicker, title, big, bigSub, stats:[[label, value] x4], gains:[[name, '+12%']], days:{type:'week'|'month'|'year', ...}}
function drawRecap(d){
  const cv = document.createElement('canvas'); cv.width = SHARE_W; cv.height = SHARE_H;
  const c = cv.getContext('2d'), acc = shareAcc(), ink = '#F4F5F7', mut = '#9097A1', card = '#17191D', X = 84, W = SHARE_W - 2 * X;
  c.fillStyle = '#0B0C0E'; c.fillRect(0, 0, SHARE_W, SHARE_H);
  const g = c.createLinearGradient(0, 0, 0, 1100); g.addColorStop(0, acc); g.addColorStop(1, '#0B0C0E');
  c.globalAlpha = 0.28;
  c.fillStyle = g; c.fillRect(0, 0, SHARE_W, 1100); c.globalAlpha = 1;
  c.textBaseline = 'alphabetic';
  c.fillStyle = acc; c.font = shFont(800, 34); c.fillText('SPOTTER', X, 190);
  c.fillStyle = mut; c.font = shFont(700, 34); c.fillText(d.kicker.toUpperCase(), X, 290);
  c.fillStyle = ink; shFit(c, d.title, W, 800, 76); c.fillText(d.title, X, 380);
  // the big number
  c.fillStyle = acc; shFit(c, d.big, W * 0.75, 800, 260); c.fillText(d.big, X - 6, 640);
  c.fillStyle = ink; c.font = shFont(700, 48); c.fillText(d.bigSub, X, 715);
  // four stats
  let y = 790; const cw = (W - 24) / 2, ch = 200;
  d.stats.slice(0, 4).forEach(([l, v], i) => { const x = X + (i % 2) * (cw + 24), yy = y + Math.floor(i / 2) * (ch + 24);
    c.fillStyle = card; shRound(c, x, yy, cw, ch, 36); c.fill();
    c.fillStyle = mut; c.font = shFont(600, 32); c.fillText(l, x + 36, yy + 66);
    c.fillStyle = ink; shFit(c, String(v), cw - 72, 800, 76); c.fillText(String(v), x + 36, yy + 160); });
  y += 2 * ch + 24 + 70;
  // when you trained
  const dd = d.days || {};
  if (dd.type === 'week'){
    const s = (W - 6 * 18) / 7;
    dd.list.forEach(([lab, on], i) => { const x = X + i * (s + 18);
      c.fillStyle = on ? acc : card; shRound(c, x, y, s, s, s / 2); c.fill();
      c.fillStyle = on ? '#0B0C0E' : mut; c.font = shFont(800, 34); const tw = c.measureText(lab).width; c.fillText(lab, x + (s - tw) / 2, y + s / 2 + 12); });
    y += s + 70;
  } else if (dd.type === 'month' || dd.type === 'year'){
    const cols = dd.type === 'year' ? 53 : 7, gap = dd.type === 'year' ? 4 : 14, s = (W - (cols - 1) * gap) / cols;
    dd.cells.forEach(([col, row, on]) => { if (on == null) return; c.fillStyle = on ? acc : card; shRound(c, X + col * (s + gap), y + row * (s + gap), s, s, Math.min(10, s / 3)); c.fill(); });
    y += 7 * (s + gap) + 60;
  }
  // biggest gains
  if ((d.gains || []).length && y < SHARE_H - 420){
    c.fillStyle = mut; c.font = shFont(700, 32); c.fillText('BIGGEST GAINS', X, y); y += 64;
    d.gains.slice(0, 3).forEach(([n, v]) => { c.fillStyle = ink; shFit(c, n, W - 220, 700, 44); c.fillText(n, X, y);
      c.fillStyle = acc; c.font = shFont(800, 44); const tw = c.measureText(v).width; c.fillText(v, X + W - tw, y); y += 72; });
  }
  c.fillStyle = mut; c.font = shFont(600, 32); c.fillText('Planned by Spotter · free gym coach', X, SHARE_H - 120);
  return cv;
}

/* ---------- what goes on the picture ---------- */
const shGains = st => st.moved.filter(m => m[1] > 0.5).slice(0, 3).map(([id, ch]) => [EXM[id].n, `+${Math.round(ch)}%`]);
const shStats = st => [['Sets', st.sets], ['Lifted', bigW(st.vol)], ['Time', `${Math.round(st.mins / 6) / 10} h`], ['Personal bests', st.prs]];
function recapData(kind, v){
  const trained = new Set(S.sessions.map(s => s.date));
  if (kind === 'week'){
    const r = weekStats(v), st = periodStats(v, dkey(addDays(parseKey(v), 6))), cur = v === weekMon(new Date());
    return {kicker:cur ? 'My week so far' : 'My week', title:`Week of ${parseKey(v).toLocaleDateString(undefined, {day:'numeric', month:'long'})}`,
      big:`${r.ses}/${r.planned}`, bigSub:'workouts done', stats:shStats(st), gains:shGains(st),
      days:{type:'week', list:Array.from({length:7}, (_, i) => ['MTWTFSS'[i], trained.has(dkey(addDays(parseKey(v), i)))])}};
  }
  if (kind === 'month'){
    const st = periodStats(v + '-01', lastDay(v)), first = parseKey(v + '-01'), n = +lastDay(v).slice(8), off = (first.getDay() + 6) % 7, cells = [];
    for (let i = 0; i < n; i++){ const k = dkey(addDays(first, i)); cells.push([(off + i) % 7, Math.floor((off + i) / 7), k > dkey() ? false : trained.has(k)]); }
    return {kicker:'My month', title:monthName(v), big:String(st.ses), bigSub:`workout${st.ses === 1 ? '' : 's'}`, stats:shStats(st), gains:shGains(st), days:{type:'month', cells}};
  }
  const st = periodStats(`${v}-01-01`, `${v}-12-31`), jan = new Date(+v, 0, 1), off = (jan.getDay() + 6) % 7, cells = [];
  for (let i = 0; dkey(addDays(jan, i)).startsWith(v); i++){ const k = dkey(addDays(jan, i)); cells.push([Math.floor((off + i) / 7), (off + i) % 7, k > dkey() ? false : trained.has(k)]); }
  return {kicker:'My year', title:`${v} in the gym`, big:String(st.ses), bigSub:`workout${st.ses === 1 ? '' : 's'} · ${bigW(st.vol)} lifted`,
    stats:[['Training days', st.days], ['Sets', st.sets], ['Time', `${Math.round(st.mins / 6) / 10} h`], ['Personal bests', st.prs]], gains:shGains(st), days:{type:'year', cells}};
}

async function shareRecap(kind, v){
  try { if (document.fonts) await Promise.all([document.fonts.load(shFont(800, 80)), document.fonts.load(shFont(600, 32))]); } catch (e) {}
  const cv = drawRecap(recapData(kind, v)), text = 'Planned by Spotter';
  if (NATIVE){ nat('shareImage', cv.toDataURL('image/png').split(',')[1], ''); return; }
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) return;
  const file = new File([blob], 'spotter-recap.png', {type:'image/png'});
  try { if (navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text}); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'spotter-recap.png'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Picture saved. Add it to your story from your gallery.');
}
const SHARE_I = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>';
const shareBtn = (kind, v, primary) => `<button class="btn ${primary ? 'primary ' : ''}block mt share-btn" data-a="rcshare" data-k="${kind}" data-v="${v}">${SHARE_I}<span>Share to your story</span></button>`;
ACT.rcshare = t => shareRecap(t.dataset.k, t.dataset.v);

/* ---------- where the buttons go: every recap, once ---------- */
{ const base = weekSoFar; weekSoFar = () => base().replace(/<\/div>$/, `${shareBtn('week', weekMon(new Date()))}</div>`); }
{ const base = vCheckin; vCheckin = () => {
  const h = base(), wk = UI.ckWk || checkinWeek() || weekMon(new Date());
  if (wk === weekMon(new Date()) && dkey(addDays(parseKey(wk), 6)) >= dkey()) return h; // this week: the button is already on the card
  return h + shareBtn('week', wk, true);
}; }
{ const base = monthlyList; monthlyList = () => { let i = 0; const now = new Date();
  return base().replace(/<\/details>/g, () => { const d = new Date(now.getFullYear(), now.getMonth() - i++, 1); return shareBtn('month', monthKey(d)) + '</details>'; }); }; }
{ const base = yearlyList; yearlyList = () => base().replace(/<section class="card rc-card"><b>(\d{4})([\s\S]*?)<\/section>/g, (m, y, rest) => `<section class="card rc-card"><b>${y}${rest}${shareBtn('year', y)}</section>`); }
