'use strict';
/* =====================================================================
   Your history as a spreadsheet (CSV), and bringing it in from Strong,
   Hevy, FitNotes or a Spotter CSV. Exercises are matched by name;
   anything Spotter doesn't know is listed and skipped.
   ===================================================================== */
const csvCell = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function historyCSV(){
  const rows = [['Date', 'Workout', 'Exercise', 'Set', 'Type', 'Weight (kg)', 'Reps', 'RIR', 'Duration (min)']];
  [...S.sessions].reverse().forEach(s => s.ex.forEach(x => { const e = EXM[x.ex]; if (!e) return;
    (x.warm || []).forEach((st, i) => rows.push([s.date, s.name, e.n, i + 1, st.k || 'warm', num(st.w), num(st.r), '', Math.round((s.dur || 0) / 60)]));
    x.sets.forEach((st, i) => rows.push([s.date, s.name, e.n, i + 1, s.deload ? 'deload' : 'work', num(st.w), num(st.r), st.rir ?? '', Math.round((s.dur || 0) / 60)]));
  }));
  return rows.map(r => r.map(csvCell).join(',')).join('\n');
}
function parseCSV(text){
  const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++){
    const c = text[i];
    if (q){ if (c === '"'){ if (text[i + 1] === '"'){ cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep){ row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r'){ if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); if (row.some(x => x.trim() !== '')) rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  row.push(cell); if (row.some(x => x.trim() !== '')) rows.push(row);
  return rows;
}
/* ---------- matching exercise names ---------- */
const EQ_WORDS = {barbell:'bb', dumbbell:'db', cable:'cable', machine:'machine', smith:'smith', 'smith machine':'smith', kettlebell:'kb', 'ez bar':'ez', ez:'ez', bodyweight:'none', assisted:'assist'};
const STOP = new Set(['the', 'a', 'with', 'on', 'and', 'exercise']);
const toks = s => s.toLowerCase().replace(/[’']/g, '').replace(/pull[\s-]?ups?/g, 'pullup').replace(/chin[\s-]?ups?/g, 'chinup').replace(/push[\s-]?ups?/g, 'pushup').replace(/\bdb\b/g, 'dumbbell').replace(/\bbb\b/g, 'barbell')
  .replace(/press(es)?/g, 'press').replace(/curls?/g, 'curl').replace(/raises?/g, 'raise').replace(/rows?\b/g, 'row').replace(/extensions?/g, 'extension').replace(/flyes|flys|flies/g, 'fly').replace(/squats?/g, 'squat').replace(/lunges?/g, 'lunge').replace(/deadlifts?/g, 'deadlift')
  .split(/[^a-z0-9]+/).filter(t => t && !STOP.has(t));
const matchMemo = {};
function matchExercise(name){
  if (name in matchMemo) return matchMemo[name];
  const m = name.match(/^(.*?)\s*\(([^)]*)\)\s*$/), base = m ? m[1] : name, eqHint = m ? EQ_WORDS[m[2].toLowerCase().trim()] : null;
  const want = new Set(toks(base + (m ? ' ' + m[2] : ''))), wantBase = toks(base);
  let best = null;
  EXL.forEach(e => {
    const have = new Set(toks(e.n)); let inter = 0; have.forEach(t => { if (want.has(t)) inter++; });
    const baseHit = wantBase.filter(t => have.has(t)).length / Math.max(1, wantBase.length);
    const sc = inter / (want.size + have.size - inter) + baseHit * 0.6 + (eqHint && e.eq === eqHint ? 0.25 : 0) + (eqHint && e.eq !== eqHint && ['bb', 'db', 'smith', 'cable'].includes(eqHint) && ['bb', 'db', 'smith', 'cable'].includes(e.eq) ? -0.2 : 0);
    if (!best || sc > best.sc) best = {id:e.id, sc};
  });
  return matchMemo[name] = best && best.sc >= 0.75 ? best.id : null;
}
/* ---------- reading the formats ---------- */
function parseDateAny(s){
  s = String(s).trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d\d)-(\d\d)/))) return `${m[1]}-${m[2]}-${m[3]}`;
  if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/))) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; // day first, as in Europe
  const d = new Date(s.replace(',', '')); return isNaN(d) ? null : dkey(d);
}
function readHistoryCSV(text, unit){
  const rows = parseCSV(text.replace(/^﻿/, '')); if (rows.length < 2) return null;
  const H = rows[0].map(h => h.trim().toLowerCase()), col = (...names) => names.map(n => H.indexOf(n)).find(i => i >= 0) ?? -1;
  let fmt, c;
  if (H.includes('exercise_title')) { fmt = 'Hevy'; c = {date:col('start_time'), name:col('title'), ex:col('exercise_title'), w:col('weight_kg'), lb:col('weight_lbs'), r:col('reps'), type:col('set_type'), rir:-1, rpe:col('rpe'), end:col('end_time')}; }
  else if (H.includes('exercise name')) { fmt = 'Strong'; c = {date:col('date'), name:col('workout name'), ex:col('exercise name'), w:col('weight'), r:col('reps'), type:-1, rir:-1, rpe:col('rpe'), dur:col('duration')}; }
  else if (H.includes('weight (kgs)') || H.includes('weight (lbs)') || (H.includes('exercise') && H.includes('category'))) { fmt = 'FitNotes'; c = {date:col('date'), name:-1, ex:col('exercise'), w:col('weight (kgs)', 'weight (kg)'), lb:col('weight (lbs)'), r:col('reps'), type:-1, rir:-1}; }
  else if (H.includes('exercise') && H.includes('weight (kg)')) { fmt = 'Spotter'; c = {date:col('date'), name:col('workout'), ex:col('exercise'), w:col('weight (kg)'), r:col('reps'), type:col('type'), rir:col('rir'), mins:col('duration (min)')}; }
  else return {error:'Spotter doesn’t recognise this file. Export a CSV from Strong, Hevy or FitNotes and try again.'};
  const byS = {}, unknown = {};
  rows.slice(1).forEach(r => {
    const date = parseDateAny(r[c.date] || ''), exName = (r[c.ex] || '').trim(); if (!date || !exName) return;
    const reps = num(r[c.r]); if (!(reps > 0)) return;
    const id = matchExercise(exName); if (!id){ unknown[exName] = (unknown[exName] || 0) + 1; return; }
    let w = c.w >= 0 && String(r[c.w]).trim() !== '' ? num(String(r[c.w]).replace(',', '.')) : c.lb >= 0 ? num(String(r[c.lb]).replace(',', '.')) / LB : 0;
    if (fmt === 'Strong' && unit === 'lb') w = w / LB; // Strong saves weights in the unit you used
    const type = c.type >= 0 ? String(r[c.type]).toLowerCase() : '', warm = /warm/.test(type), extra = warm || /drop|rp|rest-pause/.test(type);
    const key = date + '|' + (c.name >= 0 ? r[c.name] : 'Workout');
    const s = byS[key] = byS[key] || {date, name:(c.name >= 0 ? r[c.name] : '') || 'Workout', ex:{}, mins:c.mins >= 0 ? num(r[c.mins]) : 0, raw:c.dur >= 0 ? r[c.dur] : '', start:c.date >= 0 ? r[c.date] : '', end:c.end >= 0 ? r[c.end] : ''};
    const x = s.ex[id] = s.ex[id] || {ex:id, sets:[], warm:[]};
    const st = {w:Math.round(w * 100) / 100, r:reps};
    const rir = c.rir >= 0 && String(r[c.rir]).trim() !== '' ? num(r[c.rir]) : c.rpe >= 0 && num(r[c.rpe]) ? Math.max(0, Math.round(10 - num(r[c.rpe]))) : null;
    if (rir != null && !extra) st.rir = rir;
    if (extra) x.warm.push({...st, k:warm ? 'warm' : 'drop'}); else x.sets.push(st);
  });
  const sessions = Object.values(byS).map(s => {
    let dur = s.mins ? s.mins * 60 : 0;
    if (!dur && s.raw){ const h = String(s.raw).match(/(\d+)\s*h/), mm = String(s.raw).match(/(\d+)\s*m/); dur = (h ? +h[1] * 3600 : 0) + (mm ? +mm[1] * 60 : 0) || (num(s.raw) > 0 ? num(s.raw) : 0); }
    if (!dur && s.end){ const a = new Date(s.start.replace(',', '')), b = new Date(s.end.replace(',', '')); if (!isNaN(a) && !isNaN(b) && b > a) dur = (b - a) / 1000; }
    const ex = Object.values(s.ex).filter(x => x.sets.length).map(x => ({ex:x.ex, rep:repsFor(EXM[x.ex], 'acc'), sets:x.sets, ...(x.warm.length ? {warm:x.warm} : {})}));
    return {id:'i' + s.date.replace(/-/g, '') + Math.random().toString(36).slice(2, 7), date:s.date, name:s.name, wi:-1, dur:Math.round(dur) || 3600, prs:0, t:parseKey(s.date).getTime() + 12 * 3600e3, imported:fmt, ex};
  }).filter(s => s.ex.length);
  return {fmt, sessions, unknown};
}
/* ---------- screens ---------- */
SHEETS.csvimport = s => {
  const r = UI.csvRes;
  if (!r) return `<h2>Bring your history</h2><p class="small muted" style="margin-top:0">From Strong, Hevy, FitNotes or a Spotter CSV. In those apps, look for Export data or Export to CSV in the settings.</p>
    <p class="small"><b>Weights in Strong are in</b></p><div class="chips">${[['kg', 'Kilograms'], ['lb', 'Pounds']].map(([v, l]) => `<button class="chip" aria-pressed="${(UI.csvUnit || U()) === v}" data-a="csvunit" data-v="${v}">${l}</button>`).join('')}</div>
    <input type="file" id="csvin" accept=".csv,text/csv,text/plain" hidden><button class="btn primary block mt" data-a="csvpick">Choose a CSV file</button><button class="btn block mt" data-a="sclose">Cancel</button>`;
  if (r.error) return `<h2>Bring your history</h2><p>${esc(r.error)}</p><button class="btn block mt" data-a="csvagain">Try another file</button><button class="btn block mt" data-a="sclose">Close</button>`;
  const have = new Set(S.sessions.map(x => x.date + '|' + x.name)), fresh = r.sessions.filter(x => !have.has(x.date + '|' + x.name));
  const unk = Object.entries(r.unknown).sort((a, b) => b[1] - a[1]);
  return `<h2>${r.fmt} file</h2><p><b>${fresh.length} workout${fresh.length === 1 ? '' : 's'}</b> to add${r.sessions.length > fresh.length ? ` (${r.sessions.length - fresh.length} already in Spotter)` : ''}, from ${fresh.length ? fresh.map(x => x.date).sort()[0] : '–'} to ${fresh.length ? fresh.map(x => x.date).sort().pop() : '–'}.</p>
    ${unk.length ? `<p class="small">${unk.length} exercise${unk.length === 1 ? '' : 's'} Spotter doesn’t know will be skipped: ${esc(unk.slice(0, 6).map(([n]) => n).join(', '))}${unk.length > 6 ? ' and more' : ''}. You can add them as your own exercises later.</p>` : '<p class="small">Every exercise was matched.</p>'}
    <button class="btn primary block mt" data-a="csvdo" ${fresh.length ? '' : 'disabled'}>Add ${fresh.length} workout${fresh.length === 1 ? '' : 's'}</button><button class="btn block mt" data-a="sclose">Cancel</button>`;
};
Object.assign(ACT, {
  csvexport: () => {
    const csv = historyCSV(), name = `spotter-history-${dkey()}.csv`;
    if (NATIVE){ UI.manualBackup = true; nat('saveBackup', csv, name); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('History saved as a CSV file');
  },
  csvimport: () => { UI.csvRes = null; openSheet({type:'csvimport'}); },
  csvunit: t => { UI.csvUnit = t.dataset.v; renderSheet(); },
  csvpick: () => { const i = $('#csvin'); if (i) i.click(); },
  csvagain: () => { UI.csvRes = null; renderSheet(); },
  csvdo: () => {
    const r = UI.csvRes, have = new Set(S.sessions.map(x => x.date + '|' + x.name)), fresh = r.sessions.filter(x => !have.has(x.date + '|' + x.name));
    S.sessions.push(...fresh); sortSessions(); rebuildLastSets([...new Set(fresh.flatMap(s => s.ex.map(x => x.ex)))]);
    UI.csvRes = null; save(); closeSheet(); render(); toast(`${fresh.length} workouts added`);
  }
});
document.addEventListener('change', ev => {
  const t = ev.target; if (t.id !== 'csvin' || !t.files || !t.files[0]) return;
  const fr = new FileReader(); fr.onload = () => { try { UI.csvRes = readHistoryCSV(String(fr.result), UI.csvUnit || U()) || {error:'This file is empty.'}; } catch(e){ UI.csvRes = {error:'Spotter couldn’t read this file.'}; } renderSheet(); };
  fr.readAsText(t.files[0]);
});
// Settings › Your data
{ const base = vSettings; vSettings = () => base().replace('<h2>Your data</h2>', `<h2>Spreadsheet</h2><div class="pl3-menu"><button class="navrow" data-a="csvexport"><span>Save history as CSV<small>Every set, for Excel or Google Sheets</small></span></button><button class="navrow" data-a="csvimport"><span>Bring your history<small>From Strong, Hevy or FitNotes</small></span></button></div><h2>Your data</h2>`); }
