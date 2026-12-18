'use strict';
/* =====================================================================
   Progress photos: Before and now.
   The photos page opens on your first and your latest photo side by side
   (same pose), with how long ago and, if you like, how much your weight
   changed. Compare shows them side by side or with a slider, and Share to
   your story makes a 1080 × 1920 picture: "This was me before. This is me
   now." with a small Spotter mark in the bottom right corner.
   Nothing leaves the phone unless you tap Share and pick an app.
   ===================================================================== */
const byDate = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.id - b.id;
const pDate = (d, long) => parseKey(d).toLocaleDateString(undefined, long ? {day:'numeric', month:'long', year:'numeric'} : {day:'numeric', month:'short', year:'numeric'});
function pSpan(a, b){
  const days = Math.max(0, Math.round((parseKey(b.d) - parseKey(a.d)) / 864e5));
  if (days < 14) return `${days} day${days === 1 ? '' : 's'}`;
  if (days < 120) return `${Math.round(days / 7)} weeks`;
  const m = Math.round(days / 30.4); return m < 24 ? `${m} months` : `${Math.round(days / 365 * 10) / 10} years`;
}
const pKgDiff = (a, b) => { const d = Math.round((num(b.kg) - num(a.kg)) * 10) / 10; return `${d > 0 ? '+' : d < 0 ? '−' : '±'}${wfmt(Math.abs(d))}`; };
// The pair on show: the one you picked, or your first and latest photo of the same pose
function pPair(all){
  const list = all.slice().sort(byDate), by = id => list.find(p => p.id === id);
  const pk = UI.pPair || {}; let a = by(pk.a), b = by(pk.b);
  if (!b) b = list[list.length - 1];
  if (!a && b){ a = list.find(p => p.pose === b.pose && p.id !== b.id) || list.find(p => p.id !== b.id); }
  if (a && b && byDate(a, b) > 0) [a, b] = [b, a];
  return a && b && a.id !== b.id ? [a, b] : null;
}
function pHero(pair){
  if (!pair) return `<section class="card pc-hero"><b>Before and now</b><p class="small muted">Take at least two photos, a few weeks apart, and your before and now shows up here. Same spot, same light and the same pose makes the difference easiest to see.</p></section>`;
  const [a, b] = pair;
  return `<section class="card pc-hero"><div class="spread"><b>Before and now</b><small class="muted">${pSpan(a, b)} apart</small></div>
    <div class="pc-two">${[[a, 'Before'], [b, 'Now']].map(([p, l]) => `<figure><img src="${p.thumb}" alt="${l}: ${esc(p.pose)} photo from ${pDate(p.d)}"><span class="pc-tag">${l}</span><figcaption>${pDate(p.d)}</figcaption></figure>`).join('')}</div>
    <div class="row mt"><button class="btn primary" data-a="pcopen">Compare</button><button class="btn share-btn" data-a="pcshare">${typeof SHARE_I !== 'undefined' ? SHARE_I : ''}<span>Share to your story</span></button></div>
    <button class="link" data-a="pcpick" data-v="a">${UI.pPick ? 'Tap a photo below' : 'Pick other photos'}</button></section>`;
}
vPhotos = function(){
  if (!UI.vaultOpen) return `<p class="note">Locked.</p>`;
  setTimeout(async () => {
    const g = $('#pgrid'), hero = $('#phero'); if (!g) return;
    try {
      const all = await pAll(); UI.photoCount = all.length; UI.pcache = all;
      const pair = pPair(all), sel = pair ? {[pair[0].id]:'Before', [pair[1].id]:'Now'} : {};
      if (hero) hero.innerHTML = pHero(pair);
      const poses = [...new Set(all.map(p => p.pose))], f = UI.pPose && poses.includes(UI.pPose) ? UI.pPose : 'all';
      const shown = all.slice().sort(byDate).reverse().filter(p => f === 'all' || p.pose === f);
      const chips = poses.length > 1 ? `<div class="chips">${[['all', 'All'], ...poses.map(p => [p, p])].map(([v, l]) => `<button class="chip" aria-pressed="${f === v}" data-a="pcpose" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>` : '';
      g.innerHTML = all.length ? chips + `<div class="phgrid">${shown.map(p => `<button class="ph ${sel[p.id] ? 'sel' : ''}" data-a="photo" data-id="${p.id}"><img src="${p.thumb}" alt="${esc(p.pose)} photo from ${p.d}">${sel[p.id] ? `<i class="pc-tag">${sel[p.id]}</i>` : ''}<span>${pDate(p.d)}, ${esc(p.pose)}</span></button>`).join('')}</div>`
        : '<p class="note">No photos yet. Take your first one: future you will thank you.</p>';
    } catch(e){ g.innerHTML = '<p class="note">Couldn’t open photo storage on this device.</p>'; }
  }, 0);
  const pk = UI.pPick;
  return `<h1 class="pagetitle">Progress photos</h1><p class="muted small">Private to Spotter: not in your gallery, not in backups. They lock again when you leave.</p>
    ${pk ? `<div class="card pc-pickbar"><b>${pk === 'a' ? 'Tap your before photo' : 'Now tap your now photo'}</b><button class="link" data-a="pcpickcancel">Cancel</button></div>` : '<div id="phero"></div>'}
    <h2>Add a photo</h2><p class="small muted">This photo is:</p><div class="chips">${['Front', 'Side', 'Back'].map(p => `<button class="chip" aria-pressed="${(UI.pose || 'Front') === p}" data-a="pose" data-v="${p}">${p}</button>`).join('')}</div>
    <div class="row mt"><button class="btn primary" data-a="camopen">Take photo</button><label class="btn" style="display:grid;place-items:center">From gallery<input type="file" accept="image/*" id="photoin" hidden></label></div><input type="file" accept="image/*" capture="user" id="photocam" hidden>
    <p class="note">A photo from your gallery keeps the day it was taken, so an old photo can be your before.</p>
    <h2>All photos</h2><div id="pgrid"><p class="note">Loading…</p></div>
    <div class="spread mt"><button class="link" data-a="pinchange">Change PIN</button><button class="link" data-a="lock">Lock</button></div>`;
};

/* ---------- compare: side by side, or a slider ---------- */
SHEETS.pcmp = () => {
  const pair = UI.pcache && pPair(UI.pcache); if (!pair) return `<p class="note">Loading…</p>`;
  const [a, b] = pair, mode = UI.pcMode || 'side';
  const top = `<h2>Before and now</h2><p class="small muted" style="margin-top:0">${pDate(a.d)} → ${pDate(b.d)} · ${pSpan(a, b)}${UI.pShowKg ? ` · ${pKgDiff(a, b)}` : ''}</p>
    <div class="seg3">${[['side', 'Side by side'], ['slide', 'Slider']].map(([v, l]) => `<button role="tab" aria-selected="${mode === v}" data-a="pcmode" data-v="${v}">${l}</button>`).join('')}</div>`;
  const body = mode === 'slide'
    ? `<div class="pc-slide" style="--x:${UI.pcX ?? 50}%"><img src="${a.full}" alt="Before"><img class="pc-top" src="${b.full}" alt="Now"><span class="pc-tag l">Before</span><span class="pc-tag r">Now</span><i class="pc-bar"></i></div>
       <input type="range" min="0" max="100" value="${UI.pcX ?? 50}" class="pc-range" data-in="pcx" aria-label="Slide between before and now">`
    : `<div class="pc-two big">${[[a, 'Before'], [b, 'Now']].map(([p, l]) => `<figure><img src="${p.full}" alt="${l}"><span class="pc-tag">${l}</span><figcaption>${pDate(p.d)}${UI.pShowKg ? `<br>${wfmt(p.kg)}` : ''}</figcaption></figure>`).join('')}</div>`;
  return top + body + `<div class="tog mt"><span>Show my weight<small>On the screen and in the picture you share</small></span>${sw(!!UI.pShowKg, 'pckg')}</div>
    <button class="btn primary block mt" data-a="pcshare">Share to your story</button><button class="btn block mt" data-a="sclose">Close</button>`;
};
document.addEventListener('input', ev => {
  const t = ev.target; if (t.dataset.in !== 'pcx') return;
  UI.pcX = +t.value; const box = document.querySelector('.pc-slide'); if (box) box.style.setProperty('--x', t.value + '%');
});

/* ---------- the story picture ---------- */
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
function drawCover(c, img, x, y, w, h, r){
  const s = Math.max(w / img.width, h / img.height), iw = img.width * s, ih = img.height * s;
  c.save(); shRound(c, x, y, w, h, r); c.clip();
  c.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2.6, iw, ih); // a little above centre: faces and shoulders stay in
  c.restore();
}
async function drawBeforeNow(a, b, showKg){
  try { if (document.fonts) await Promise.all([document.fonts.load(shFont(800, 80)), document.fonts.load(shFont(600, 32))]); } catch (e) {}
  const [ia, ib] = await Promise.all([loadImg(a.full), loadImg(b.full)]);
  const cv = document.createElement('canvas'); cv.width = SHARE_W; cv.height = SHARE_H;
  const c = cv.getContext('2d'), acc = shareAcc(), ink = '#F4F5F7', mut = '#9097A1', X = 72, W = SHARE_W - 2 * X;
  c.fillStyle = '#0B0C0E'; c.fillRect(0, 0, SHARE_W, SHARE_H);
  const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, acc); g.addColorStop(1, '#0B0C0E');
  c.globalAlpha = 0.22; c.fillStyle = g; c.fillRect(0, 0, SHARE_W, 900); c.globalAlpha = 1;
  c.textBaseline = 'alphabetic';
  c.fillStyle = mut; c.font = shFont(700, 34); c.fillText(T('MY PROGRESS'), X, 170);
  c.fillStyle = ink; let l1 = T('This was me before.'), l2 = T('This is me now.');
  shFit(c, l1, W, 800, 78); c.fillText(l1, X, 268);
  c.fillStyle = acc; shFit(c, l2, W, 800, 78); c.fillText(l2, X, 360);
  // the two photos
  const gap = 24, pw = (W - gap) / 2, ph = 860, py = 450;
  [[ia, a, 'BEFORE', X], [ib, b, 'NOW', X + pw + gap]].forEach(([img, p, lab, x]) => {
    drawCover(c, img, x, py, pw, ph, 36);
    const tl = T(lab); c.font = shFont(800, 30); const tw = c.measureText(tl).width + 40;
    c.fillStyle = lab === 'NOW' ? acc : 'rgba(11,12,14,.78)'; shRound(c, x + 20, py + 20, tw, 56, 28); c.fill();
    c.fillStyle = lab === 'NOW' ? '#0B0C0E' : ink; c.fillText(tl, x + 40, py + 59);
    c.fillStyle = ink; c.font = shFont(700, 34); c.fillText(T(pDate(p.d)), x + 4, py + ph + 60);
    if (showKg){ c.fillStyle = mut; c.font = shFont(600, 30); c.fillText(T(wfmt(p.kg)), x + 4, py + ph + 104); }
  });
  // how long, and the weight change if you chose to share it
  let y = py + ph + (showKg ? 290 : 250);
  const span = T(pSpan(a, b)); c.fillStyle = acc; shFit(c, span, W, 800, 120); c.fillText(span, X - 4, y);
  c.fillStyle = ink; c.font = shFont(700, 40); const bt = T('between these photos'); c.fillText(bt, X, y + 64);
  if (showKg){ c.fillStyle = mut; c.fillText(` · ${pKgDiff(a, b)}`, X + c.measureText(bt).width, y + 64); }
  // the Spotter mark, bottom right
  c.textAlign = 'right'; c.fillStyle = 'rgba(244,245,247,.85)'; c.font = shFont(800, 40); c.fillText('Spotter', SHARE_W - X, SHARE_H - 92);
  c.fillStyle = mut; c.font = shFont(600, 26); c.fillText(T('Your gym coach'), SHARE_W - X, SHARE_H - 56);
  c.fillStyle = acc; c.beginPath(); c.arc(SHARE_W - X - c.measureText(T('Your gym coach')).width - 26, SHARE_H - 65, 9, 0, Math.PI * 2); c.fill();
  c.textAlign = 'left';
  return cv;
}
async function shareCanvas(cv, file){
  if (NATIVE){ nat('shareImage', cv.toDataURL('image/png').split(',')[1], ''); return; }
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) return;
  const f = new File([blob], file, {type:'image/png'});
  try { if (navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f]}); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = file; document.body.appendChild(el); el.click(); el.remove();
  setTimeout(() => URL.revokeObjectURL(el.href), 5000); toast('Picture saved. Add it to your story from your gallery.');
}

Object.assign(ACT, {
  pcopen: () => openSheet({type:'pcmp'}),
  pcmode: t => { UI.pcMode = t.dataset.v; renderSheet(); },
  pckg: () => { UI.pShowKg = !UI.pShowKg; renderSheet(); },
  pcpose: t => { UI.pPose = t.dataset.v; render(); },
  pcpick: () => { UI.pPick = 'a'; UI.pNew = {}; render(); window.scrollTo(0, 0); },
  pcpickcancel: () => { UI.pPick = null; render(); },
  pcshare: async () => {
    const all = UI.pcache || await pAll(), pair = pPair(all); if (!pair) return;
    toast('Making your picture…');
    try { await shareCanvas(await drawBeforeNow(pair[0], pair[1], !!UI.pShowKg), 'spotter-before-now.png'); } catch (e) { toast('Couldn’t make the picture. Try again.'); }
  }
});
// While picking, tapping a photo makes it your before, then your now
{ const base = ACT.photo; ACT.photo = t => {
  if (!UI.pPick) return base(t);
  const id = +t.dataset.id;
  if (UI.pPick === 'a'){ UI.pNew = {a:id}; UI.pPick = 'b'; render(); return; }
  if (id === UI.pNew.a){ toast('Pick a different photo for now.'); return; }
  UI.pPair = {a:UI.pNew.a, b:id}; UI.pPick = null; render(); window.scrollTo(0, 0);
}; }
// Photos from the gallery keep the day they were taken (the file's date), so an old photo can be your before
document.addEventListener('change', ev => { const t = ev.target;
  if (t.id === 'photoin' && t.files && t.files[0]){ const lm = t.files[0].lastModified, k = lm ? dkey(new Date(lm)) : null; UI.photoDate = k && k < dkey() && k > dkey(addDays(new Date(), -3650)) ? k : null; }
  if (t.id === 'photocam') UI.photoDate = null;
}, true);
savePhoto = async function(src){
  const d = UI.photoDate || dkey(); UI.photoDate = null;
  const bw = [...S.bw].filter(x => x.d <= d).sort((a, b) => a.d < b.d ? 1 : -1)[0] || [...S.bw].sort((a, b) => a.d < b.d ? -1 : 1)[0];
  await pPut({id:Date.now(), d, pose:UI.pose || 'Front', kg:bw ? bw.kg : P().weight, full:resizeTo(src, 1600, .85), thumb:resizeTo(src, 360, .7)});
  toast(d === dkey() ? 'Photo saved privately' : 'Photo saved privately, with the day it was taken'); closeSheet(); UI.pcache = null; UI.tab = 'photos'; render();
};
// In the photo viewer: change the date of a photo (for old photos)
{ const base = photoStep; photoStep = function(){
  base(); const s = UI.sheet, v = $('#pv'); if (!s || !v || !UI.pcache) return;
  const list = s.ids.map(id => UI.pcache.find(x => x.id === id)).filter(Boolean), p = list[s.i]; if (!p) return;
  v.insertAdjacentHTML('beforeend', `<label class="f mt"><span>Date of this photo</span><input class="t" type="date" id="pvdate" value="${p.d}" max="${dkey()}" data-id="${p.id}"></label>`);
}; }
document.addEventListener('change', async ev => { const t = ev.target; if (t.id !== 'pvdate' || !t.value) return;
  const all = await pAll(), p = all.find(x => x.id === +t.dataset.id); if (!p) return;
  p.d = t.value; await pPut(p); UI.pcache = await pAll(); toast('Date changed'); photoStep(); render();
});
