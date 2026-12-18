'use strict';
/* ---------- native bridge (Android app only) ---------- */
const NATIVE = !!window.Android;
const ANDROID_ = () => !!window.Android && !window.SPOTTER_IOS; // Health Connect, steps and gym visits are Android only
function nat(fn, ...args){ try { if (window.Android && typeof Android[fn] === 'function') return Android[fn](...args); } catch(e) {} return undefined; }
function restNextText(){ const p = pending(); return p ? `${T('Start next set:')} ${T(setTag(p.ei, p.si))}` : T('Rest is over'); }
function autoBackup(force){
  if (!NATIVE || !S.onboarded) return;
  if (!force && S.lastBackup === dkey()) return;
  nat('saveBackup', JSON.stringify(S), `spotter-backup-${dkey()}.json`);
  S.lastBackup = dkey(); save();
}
window.onBackupSaved = (ok, name) => { if (UI.manualBackup){ toast(ok ? `Saved to Downloads/Spotter` : 'Backup failed. Try Copy backup instead.'); UI.manualBackup = false; } };

/* ---------- cardio ---------- */
const CARDIO = [['treadmill','Treadmill',[3.5,5,9]],['bike','Exercise bike',[4,6.8,8.8]],['cross','Cross-trainer',[5,7,9]],['rower','Rowing machine',[4.8,7,8.5]],['stairs','Stair climber',[4,7,9]],['walk','Walk outside',[3,3.8,5]],['run','Run outside',[7,9.8,11.5]],['swim','Swimming',[5.8,8,10]],['other','Other',[4,6,8]]];
const INTS = [['easy','Easy'],['mod','Medium'],['hard','Hard']];
const cardioName = t => (CARDIO.find(c => c[0] === t) || CARDIO[8])[1];
function cardioKcal(type, int, min){
  const c = CARDIO.find(x => x[0] === type) || CARDIO[8];
  return Math.round(c[2][INTS.findIndex(i => i[0] === int)] * P().weight * num(min) / 60);
}
const cardioOn = k => (S.cardio || []).filter(c => c.date === k);

/* ---------- calendar ---------- */
function weekStreak(){
  const has = new Set(S.sessions.map(s => { const d = parseKey(s.date); return dkey(addDays(d, -((d.getDay() + 6) % 7))); }));
  const now = new Date(); let mon = addDays(now, -((now.getDay() + 6) % 7)); let n = 0;
  if (!has.has(dkey(mon))) mon = addDays(mon, -7);
  while (has.has(dkey(mon))){ n++; mon = addDays(mon, -7); }
  return n;
}
function calendarHTML(){
  const base = UI.calMonth ? parseKey(UI.calMonth) : new Date(); const y = base.getFullYear(), mo = base.getMonth();
  const off = (new Date(y, mo, 1).getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate(), tk = dkey();
  const ws = new Set(S.sessions.map(s => s.date)), cs = new Set((S.cardio || []).map(c => c.date));
  const pre = `${y}-${pad(mo + 1)}`;
  const wN = S.sessions.filter(s => s.date.startsWith(pre)).length, cN = (S.cardio || []).filter(c => c.date.startsWith(pre)).length;
  let h = `<div class="card"><div class="datenav"><button class="btn sm ghost" data-a="calnav" data-d="-1" aria-label="Previous month">‹</button><b>${base.toLocaleDateString(undefined, {month:'long', year:'numeric'})}</b><button class="btn sm ghost" data-a="calnav" data-d="1" aria-label="Next month">›</button></div><div class="cal">`;
  ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach(d => h += `<span class="cal-h" translate="no">${T(d).charAt(0).toUpperCase()}</span>`);
  for (let i = 0; i < off; i++) h += '<span></span>';
  for (let d = 1; d <= days; d++){
    const k = `${pre}-${pad(d)}`; const sk = !ws.has(k) && (S.skipped || []).includes(k), cls = [ws.has(k) ? 'w' : '', cs.has(k) ? 'c' : '', sk ? 'sk' : '', k === tk ? 'today' : ''].join(' ');
    h += `<button class="cal-d ${cls}" data-a="calday" data-k="${k}" aria-label="${k}${ws.has(k) ? ', workout' : ''}${cs.has(k) ? ', cardio' : ''}${sk ? ', skipped' : ''}">${d}</button>`;
  }
  const cdOn = extraOn('cardio') || cN > 0; // cardio only shows once you use it
  h += `</div><div class="legend"><span><i style="background:var(--blue)"></i>Workout</span>${cdOn ? '<span><i style="background:transparent;box-shadow:inset 0 0 0 3px var(--green)"></i>Cardio</span>' : ''}${(S.skipped || []).some(k => k.startsWith(pre)) ? '<span class="lg-sk">Skipped</span>' : ''}</div>`;
  h += cdOn ? `<p class="note" style="text-align:center">${wN} workout${wN === 1 ? '' : 's'} and ${cN} cardio session${cN === 1 ? '' : 's'} this month. Week streak: ${weekStreak()}.</p></div>`
    : `<p class="note" style="text-align:center">${wN} workout${wN === 1 ? '' : 's'} this month. Week streak: ${weekStreak()}.</p></div>`;
  return h;
}
function cardioWeekHTML(){
  if (!extraOn('cardio')) return '';
  const wk = dkey(addDays(new Date(), -6)); const list = (S.cardio || []).filter(c => c.date >= wk);
  const min = list.reduce((a, c) => a + num(c.min), 0);
  return `<h2>Cardio this week</h2><div class="card"><p><b>${min} min</b> <span class="muted">of 150</span></p><div class="bar"><i style="width:${Math.min(100, min / 150 * 100)}%;top:0;bottom:0;background:var(--green)"></i></div><p class="note">Health guidelines suggest at least 150 minutes of moderate cardio a week. Your gym workouts count toward fitness too.</p><button class="btn block" data-a="cardio">Log cardio</button></div>`;
}

/* ---------- progress photos (private, PIN locked) ---------- */
let idbP = null;
function idb(){ return idbP || (idbP = new Promise((res, rej) => { const r = indexedDB.open('spotter-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', {keyPath:'id'}); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); }
function idbRun(mode, fn){ return idb().then(db => new Promise((res, rej) => { const t = db.transaction('p', mode); const st = t.objectStore('p'); const q = fn(st); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); })); }
const pAll = () => idbRun('readonly', st => st.getAll()).then(a => (a || []).sort((x, y) => y.id - x.id));
const pPut = o => idbRun('readwrite', st => st.put(o));
const pDel = id => idbRun('readwrite', st => st.delete(id));
const pClear = () => idbRun('readwrite', st => st.clear());
async function sha(str){
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch(e){ let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return 'f' + h.toString(16); }
}
function photosCard(){
  if (!extraOn('photos')) return '';
  return `<h2>Progress photos</h2><button class="row-card" style="width:100%;border:0;text-align:left" data-a="vault"><span class="grow"><b>🔒 Private photos</b><small>${S.pin ? 'Locked with your PIN' : 'Set a PIN to start'}. Only stored inside Spotter, not in your gallery.</small></span><span class="muted" aria-hidden="true">›</span></button>`;
}
function pinPad(title, sub){
  const v = UI.pin.val;
  return `<h2 style="text-align:center">${title}</h2><p class="muted" style="text-align:center">${sub}</p><div class="pindots">${[0,1,2,3].map(i => `<i class="${i < v.length ? 'on' : ''}"></i>`).join('')}</div><div class="pinpad">${[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(k => k === '' ? '<span></span>' : `<button data-a="pinkey" data-k="${k}" aria-label="${k === '⌫' ? 'Delete' : k}">${k}</button>`).join('')}</div>`;
}
function resizeTo(img, max, q){
  const s = Math.min(1, max / Math.max(img.width || img.videoWidth, img.height || img.videoHeight));
  const w = Math.round((img.width || img.videoWidth) * s), h = Math.round((img.height || img.videoHeight) * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/jpeg', q);
}
async function savePhoto(src){
  const lastBw = [...S.bw].sort((a, b) => a.d < b.d ? 1 : -1)[0];
  await pPut({id:Date.now(), d:dkey(), pose:UI.pose || 'Front', kg:lastBw ? lastBw.kg : P().weight, full:resizeTo(src, 1600, .85), thumb:resizeTo(src, 360, .7)});
  toast('Photo saved privately'); closeSheet(); UI.tab = 'photos'; render();
}
let camStream = null, zxReader = null, scanLoop = null, camTimer = null;
function stopCam(){
  clearTimeout(scanLoop); clearInterval(camTimer);
  try { if (zxReader) zxReader.reset(); } catch(e) {}
  zxReader = null;
  if (camStream){ camStream.getTracks().forEach(t => t.stop()); camStream = null; }
}
async function startPhotoCam(){
  const v = $('#camvid'), st = $('#camst'); if (!v) return;
  stopCam();
  try {
    camStream = await navigator.mediaDevices.getUserMedia({video:{facingMode:UI.facing || 'user', width:{ideal:1920}, height:{ideal:1920}}, audio:false});
    v.srcObject = camStream; v.classList.toggle('mirror', (UI.facing || 'user') === 'user'); await v.play(); st.textContent = '';
  } catch(e){ st.textContent = 'The camera isn’t available here. Choose a photo from your gallery instead.'; }
}
function vPhotos(){
  if (!UI.vaultOpen) return `<p class="note">Locked.</p>`;
  setTimeout(async () => {
    const g = $('#pgrid'); if (!g) return;
    try {
      const all = await pAll(); UI.photoCount = all.length;
      g.innerHTML = all.length ? all.map(p => `<button class="ph ${UI.cmp && UI.cmp.includes(p.id) ? 'sel' : ''}" data-a="photo" data-id="${p.id}"><img src="${p.thumb}" alt="${esc(p.pose)} photo from ${p.d}"><span>${parseKey(p.d).toLocaleDateString(undefined, {day:'numeric', month:'short'})}, ${esc(p.pose)}</span></button>`).join('') : '<p class="note">No photos yet. Take your first one: future you will thank you.</p>';
    } catch(e){ g.innerHTML = '<p class="note">Couldn’t open photo storage on this device.</p>'; }
  }, 0);
  return `<h1 class="pagetitle">Progress photos</h1><p class="muted small">Private to Spotter: not in your gallery, not in backups. They lock again when you leave.</p>
    <div class="row mt"><button class="btn primary" data-a="camopen">Take photo</button><label class="btn" style="display:grid;place-items:center">Gallery<input type="file" accept="image/*" id="photoin" hidden></label></div><input type="file" accept="image/*" capture="user" id="photocam" hidden>
    ${UI.cmp ? `<p class="note">Tap the photos you want to compare, then tap Compare. ${UI.cmp.length} picked.</p><div class="spread"><button class="btn sm primary" data-a="cmpgo" ${UI.cmp.length < 2 ? 'disabled' : ''}>Compare${UI.cmp.length > 1 ? ' ' + UI.cmp.length + ' photos' : ''}</button><button class="link" data-a="cmpcancel">Cancel</button></div>` : `<div class="spread"><button class="link" data-a="cmpstart">Compare photos</button><button class="link" data-a="lock">Lock</button></div>`}
    <div class="phgrid" id="pgrid"><p class="note">Loading…</p></div>
    <button class="link" data-a="pinchange">Change PIN</button>`;
}

/* ---------- barcode ---------- */
async function startScan(){
  if (window.SPOTTER_IOS){ const s0 = $('#scanst'); if (s0) s0.textContent = 'Point the camera at the barcode, or type the number below.'; nat('scanNative'); return; }
  const v = $('#scanvid'), st = $('#scanst'); if (!v) return;
  stopCam();
  const formats = ['ean_13','ean_8','upc_a','upc_e'];
  try {
    let det = null;
    if ('BarcodeDetector' in window){ try { const sup = await BarcodeDetector.getSupportedFormats(); if (sup.includes('ean_13')) det = new BarcodeDetector({formats:formats.filter(f => sup.includes(f))}); } catch(e) {} }
    if (det){
      camStream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}, audio:false});
      v.srcObject = camStream; await v.play(); st.textContent = 'Point the camera at the barcode.';
      const loop = async () => { if (!camStream) return; try { const r = await det.detect(v); if (r.length){ onScanned(r[0].rawValue); return; } } catch(e) {} scanLoop = setTimeout(loop, 200); };
      loop(); return;
    }
    if (window.ZXing){
      const hints = new Map(); hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.UPC_E]);
      zxReader = new ZXing.BrowserMultiFormatReader(hints, 200);
      await zxReader.decodeFromConstraints({video:{facingMode:'environment'}, audio:false}, v, res => { if (res) onScanned(res.getText()); });
      camStream = v.srcObject; st.textContent = 'Point the camera at the barcode.'; return;
    }
    st.textContent = 'Scanning isn’t available here. Type the number under the barcode instead.';
  } catch(e){ st.textContent = 'The camera didn’t start. Allow camera access, or type the number instead.'; }
}
function onScanned(code){
  stopCam(); code = String(code).replace(/\D/g, '');
  if (navigator.vibrate) try { navigator.vibrate(60); } catch(e) {}
  const mine = (S.food.custom || []).find(f => f.code === code);
  if (mine){ UI.fa.sel = mine; UI.fa.g = fmtKg(mine.g); UI.fa.mode = 'portion'; openSheet({type:'fadd'}); return; }
  if (!NATIVE){ UI.fa.code = code; UI.fa.cname = ''; UI.fa.mode = 'custom'; openSheet({type:'fadd'}); toast('Enter the label values once and Spotter remembers this barcode.'); return; }
  const st = $('#scanst'); if (st) st.textContent = `Looking up ${code}…`;
  UI.scanCode = code; nat('lookupBarcode', code);
}
window.onBarcode = (code, body) => {
  if (!UI.sheet || UI.sheet.type !== 'scan' || UI.scanCode !== code) return;
  let prod = null; try { const j = JSON.parse(body); if (j && j.status === 1) prod = j.product; } catch(e) {}
  UI.fa.code = code;
  if (!prod){ UI.fa.cname = ''; UI.fa.mode = 'custom'; openSheet({type:'fadd'}); toast(body ? 'Not in the food database yet. Copy the label once.' : 'No internet. Copy the label once instead.'); return; }
  const n = prod.nutriments || {};
  let kcal = num(n['energy-kcal_100g']); if (!kcal && n.energy_100g) kcal = Math.round(num(n.energy_100g) / 4.184);
  const name = [prod.product_name, prod.brands ? prod.brands.split(',')[0] : ''].filter(Boolean).join(', ') || `Product ${code}`;
  if (!kcal){ UI.fa.cname = name; UI.fa.mode = 'custom'; openSheet({type:'fadd'}); toast('Found it, but without nutrition info. Copy the label once.'); return; }
  const f = {n:name, kcal:Math.round(kcal), p:Math.round(num(n.proteins_100g) * 10) / 10, c:Math.round(num(n.carbohydrates_100g) * 10) / 10, f:Math.round(num(n.fat_100g) * 10) / 10, g:num(prod.serving_quantity) || 100, u:'serving', code};
  S.food.custom = [...(S.food.custom || []).filter(x => x.code !== code), f]; save();
  UI.fa.sel = f; UI.fa.g = fmtKg(f.g); UI.fa.mode = 'portion'; openSheet({type:'fadd'});
};
