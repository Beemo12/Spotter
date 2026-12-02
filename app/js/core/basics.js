'use strict';
/* ---------- basics ---------- */
const KEY = 'spotter.v1';
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const DOWL = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y,m,d] = k.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const fmtKg = w => String(Math.round((+w || 0) * 100) / 100);
const mmss = s => `${Math.floor(s/60)}:${pad(Math.floor(s%60))}`;
const restLabel = s => s >= 60 ? (s % 60 ? `${Math.floor(s/60)}:${pad(s%60)}` : `${s/60} min`) : `${s} s`;
const e1 = (w, r) => (+w||0) * (1 + (+r||0)/30);
const roundTo = (w, step) => step > 0 ? Math.round(Math.round(w/step) * step * 100) / 100 : w;
