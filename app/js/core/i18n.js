'use strict';
/* =====================================================================
   Languages: English, Dutch, German, French, Spanish and Russian.
   The app is written in English. Everything that reaches the screen is
   translated on the way in: a watcher looks at every new piece of text
   and the labels screen readers use, and swaps in the translation from
   I18N_DATA (data/i18n.js, made by tools/i18n_build.py from i18n/*.json).
   Text with numbers or exercise names in it is matched as a pattern:
   "Swap {0}" or "{0} of {1} workouts", and the numbers and names are put
   back in (exercise names translated too). Text without a translation
   simply stays English, so nothing ever breaks.
   ===================================================================== */
const LANGS = [['en', 'English'], ['nl', 'Nederlands'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['ru', 'Русский']];
const LANG_I = {nl:0, de:1, fr:2, es:3, ru:4};
function langDetect(){ const l = String((navigator.languages && navigator.languages[0]) || navigator.language || 'en').slice(0, 2).toLowerCase(); return LANG_I[l] != null ? l : 'en'; }
const curLang = () => (typeof S !== 'undefined' && S && S.settings && S.settings.lang) || langDetect();

// Names that change inside a sentence: exercises, months and days (translated on their own), and numbers (kept)
const I18N_WORDS = ['January','February','March','April','May','June','July','August','September','October','November','December','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday','Jan','Feb','Mar','Apr','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
let I18N_RX = null;
function i18nRx(){
  if (I18N_RX) return I18N_RX;
  const q = n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const names = (typeof EXL !== 'undefined' ? EXL.map(e => e.n) : []).sort((a, b) => b.length - a.length).map(q);
  return (I18N_RX = new RegExp(`(${[...names, ...I18N_WORDS.map(w => `\\b${w}\\b`)].join('|')})|(\\d+(?:[.,]\\d+)?)`, 'g'));
}
const I18N_MUSCLES = ['Upper chest','Mid chest','Lower chest','Upper back','Lower back','Front delts','Side delts','Rear delts','Inner thighs','Chest','Back','Shoulders','Biceps','Triceps','Forearms','Quads','Hamstrings','Glutes','Calves','Abs','Core','Traps','Lats','Obliques','Adductors','Arms','Legs','kg','lb'];
let I18N_RX2 = null;
function i18nRx2(){
  if (I18N_RX2) return I18N_RX2;
  const q = n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const names = (typeof EXL !== 'undefined' ? EXL.map(e => e.n) : []).sort((a, b) => b.length - a.length).map(q);
  const words = I18N_MUSCLES.flatMap(w => [w, w.toLowerCase()]).map(q);
  return (I18N_RX2 = new RegExp(`((?<=“)[^”]*(?=”))|\\b(${words.join('|')})\\b|(${[...names, ...I18N_WORDS.map(w => `\\b${w}\\b`)].join('|')})|(\\d+(?:[.,]\\d+)?)`, 'g'));
}
// A muscle name inside a sentence: lower case stays lower case (except in German, where nouns are capitalised)
function i18nWord(w, li, l){
  const hit = I18N_DATA[w] && I18N_DATA[w][li]; if (hit) return hit;
  const cap = w.charAt(0).toUpperCase() + w.slice(1), t = I18N_DATA[cap] && I18N_DATA[cap][li];
  return t ? (l === 'de' ? t : t.charAt(0).toLowerCase() + t.slice(1)) : w;
}
// One string, in the current language. Placeholders {0}, {1}… in the translation are filled in order of appearance in English.
function T(text, l = curLang()){
  if (l === 'en' || text == null) return text;
  const li = LANG_I[l]; if (li == null || typeof I18N_DATA === 'undefined') return text;
  const s = String(text), core = s.trim(); if (!core) return s;
  const pre = s.slice(0, s.indexOf(core)), post = s.slice(s.indexOf(core) + core.length);
  const hit = I18N_DATA[core]; if (hit && hit[li]) return pre + hit[li] + post;
  const vals = []; const key = core.replace(i18nRx(), (m, ex, n) => { vals.push(ex ? ((I18N_DATA[ex] && I18N_DATA[ex][li]) || ex) : m); return `{${vals.length - 1}}`; });
  if (key === '{0} {1}' && /^\d{4}$/.test(vals[1])) return pre + vals.join(' ') + post; // "December 2026": month and year keep their order
  const t = vals.length && I18N_DATA[key];
  if (t && t[li]) return pre + t[li].replace(/\{(\d+)\}/g, (m, i) => vals[+i] != null ? vals[+i] : m) + post;
  // Second try: muscle names, units and “quoted names” can sit inside a sentence too ("Your chest get trained 1× a week")
  const vals2 = []; const key2 = core.replace(i18nRx2(), (m, q, w, ex, n) => { vals2.push(q ? m : w ? i18nWord(w, li, l) : ex ? ((I18N_DATA[ex] && I18N_DATA[ex][li]) || ex) : m); return `{${vals2.length - 1}}`; });
  const t2 = vals2.length && key2 !== key && I18N_DATA[key2];
  if (t2 && t2[li]) return pre + t2[li].replace(/\{(\d+)\}/g, (m, i) => vals2[+i] != null ? vals2[+i] : m) + post;
  // "Full body B", "Push A": the workout name, then its letter
  const lt = core.match(/^(.+) ([A-G])$/);
  if (lt && I18N_DATA[lt[1]] && I18N_DATA[lt[1]][li]) return pre + I18N_DATA[lt[1]][li] + ' ' + lt[2] + post;
  // "Chest · Dumbbells", "Back, Cable station": translate each part
  if (/ · |, /.test(core)){ const parts = core.split(/( · |, )/), out = parts.map((x, i) => i % 2 ? x : T(x, l)); if (out.some((x, i) => x !== parts[i])) return pre + out.join('') + post; }
  return s;
}

/* ---------- translating the page as it changes ---------- */
const I18N_DONE = new WeakMap(), I18N_ATTRS = ['aria-label', 'placeholder', 'title'];
function i18nNode(n){
  if (n.nodeType === 3){
    const v = n.nodeValue; if (!v || !/[A-Za-z]/.test(v) || I18N_DONE.get(n) === v) return;
    const p = n.parentNode; if (p && (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA')) return;
    const t = T(v); I18N_DONE.set(n, t); if (t !== v) n.nodeValue = t;
    return;
  }
  if (n.nodeType !== 1 || (n.getAttribute && n.getAttribute('translate') === 'no')) return;
  I18N_ATTRS.forEach(a => { const v = n.getAttribute && n.getAttribute(a); if (v && /[A-Za-z]/.test(v)){ const t = T(v); if (t !== v) n.setAttribute(a, t); } });
  for (let c = n.firstChild; c; c = c.nextSibling) i18nNode(c);
}
let i18nObs = null;
// Texts the Android app shows in notifications by itself (Notify.java, Geo.java): sent over once per start.
const NATIVE_TXT = ['Rest is over', 'Start your next set', 'Resting', 'Start next set:', 'Next:', 'Welcome to {0}!', 'At {0}', 'Gym timer running. Your workout is open.', 'Gym timer running. Tap to start your workout.', 'Gym timer running. Today: {0}.', 'Done at {0}?', 'You were there for {0}. Your workout is still open: tap to finish and save it.', 'Nice work!', '{0} at {1}. Have a good rest, eat well and sleep well.'];
function i18nStart(){
  document.documentElement.lang = curLang();
  try { if (window.Android && Android.setTexts) Android.setTexts(JSON.stringify(curLang() === 'en' ? {} : Object.fromEntries(NATIVE_TXT.map(k => [k, T(k)])))); } catch (e) {}
  if (i18nObs){ i18nObs.disconnect(); i18nObs = null; }
  if (curLang() === 'en') return;
  i18nObs = new MutationObserver(ms => ms.forEach(m => {
    if (m.type === 'characterData') i18nNode(m.target);
    else if (m.type === 'attributes') i18nNode(m.target);
    else m.addedNodes.forEach(i18nNode);
  }));
  i18nObs.observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:I18N_ATTRS});
  i18nNode(document.body);
}
function setLang(l){
  S.settings.lang = l; save();
  location.reload(); // simplest way to make every screen, timer and notification text start fresh in the new language
}
// Dates are written in English (en-US) everywhere, so the translator can turn "Thursday, Dec 17" into any language the same way.
['toLocaleDateString', 'toLocaleString', 'toLocaleTimeString'].forEach(f => { const o = Date.prototype[f]; Date.prototype[f] = function(loc, opt){ return o.call(this, loc === undefined ? 'en-US' : loc, opt); }; });

/* ---------- picking a language (Settings and the welcome screen) ---------- */
// Language names are written in their own language, so they never get translated.
const langChips = () => `<div class="chips langs" translate="no">${LANGS.map(([v, n]) => `<button class="chip" aria-pressed="${curLang() === v}" data-a="lang" data-v="${v}">${n}</button>`).join('')}</div>`;
