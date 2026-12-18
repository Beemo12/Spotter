'use strict';
/* ===================== Spotter 3.0: look and feel ===================== */
const APP_VERSION = '3.4.0';
const IMG = n => (window.SPOTTER_IMG && window.SPOTTER_IMG[n]) || `img/${n}.webp`;

/* ---- colour helpers ---- */
const hx = h => { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 0); };
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hx(a), y = hx(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const rgba = (h, a) => { const [r, g, b] = hx(h); return `rgba(${r},${g},${b},${a})`; };
const lumOf = h => { const c = hx(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const contrast = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

/* ---- choices ---- */
const ACCENTS = [['#D7FF3E','Volt'],['#FF6A2B','Ember'],['#8F7DFF','Pulse'],['#4FD1FF','Ice'],['#3DDC97','Mint'],['#FF5C8A','Rose'],['#FFC233','Gold'],['#EDEDED','Chalk']];
const BGS = {
  graphite:{n:'Graphite', d:['#0B0C0E','#16181C','#202329'], l:['#F3F4F0','#FFFFFF','#E8EAE4']},
  black:{n:'Pure black', d:['#000000','#111214','#1C1E21'], l:['#FFFFFF','#F3F4F6','#E6E8EB']},
  slate:{n:'Slate', d:['#0D1116','#171C23','#222932'], l:['#EEF1F5','#FFFFFF','#E1E6EE']},
  navy:{n:'Navy', d:['#0A0E1A','#141A2B','#1F2740'], l:['#EEF0F7','#FFFFFF','#E0E4F0']},
  warm:{n:'Warm', d:['#0E0C0A','#191613','#24201C'], l:['#F5F2EE','#FFFFFF','#EAE5DF']}
};
const PRESETS = {
  default:{n:'Default', d:'Photos, clean and smooth', radius:'round', photos:true, fx:false},
  light:{n:'Light', d:'Simple and fast: no photos, no effects', radius:'soft', photos:false, fx:false},
  fx:{n:'Effects', d:'Glass, glow and motion', radius:'round', photos:true, fx:true}
};
const RADII = {sharp:{n:'Sharp', c:8, b:10}, soft:{n:'Soft', c:16, b:14}, round:{n:'Round', c:24, b:999}};
const TABN = {today:'Today', plan:'Plan', progress:'Progress', profile:'Profile'};
const TODAY_CARDS = [['whatsnew','What’s new'],['recap','Weekly recap'],['deload','Deload week'],['hero','Today’s workout'],['week','This week'],['stats','Week and protein'],['fuel','Before you train'],['supps','Supplements'],['quick','Quick log'],['food','Food']];
function look(){
  const d = {preset:'default', accent:'#D7FF3E', bg:'graphite', bgCustom:'#0B0C0E', radius:'round', icons:'outline', photos:true, fx:false, tabs:['today','plan','progress','profile'], cards:TODAY_CARDS.map(([id]) => ({id, on:true}))};
  const L = S.settings.look = Object.assign(d, S.settings.look || {});
  TODAY_CARDS.forEach(([id]) => { if (!L.cards.some(c => c.id === id)) L.cards.push({id, on:true}); });
  L.cards = L.cards.filter(c => TODAY_CARDS.some(([id]) => id === c.id));
  if (!Array.isArray(L.tabs) || L.tabs.length !== 4 || !Object.keys(TABN).every(k => L.tabs.includes(k))) L.tabs = ['today','plan','progress','profile'];
  return L;
}
function isDarkMode(){
  const t = S.settings.theme;
  if (t === 'dark') return true;
  if (t === 'light') return false;
  if (window.Android && Android.isDark) try { return !!Android.isDark(); } catch (e) {}
  return !window.matchMedia || window.matchMedia('(prefers-color-scheme: dark)').matches;
}
/* Every colour comes from three choices: accent, background and light or dark.
   Contrast is checked, so text on and in the accent colour stays readable whatever you pick. */
function themeVars(){
  const L = look(), dark = isDarkMode();
  let [bg, s1, s2] = (BGS[L.bg] || BGS.graphite)[dark ? 'd' : 'l'];
  if (L.bg === 'custom' && /^#[0-9a-f]{6}$/i.test(L.bgCustom || '')){
    if (dark){ bg = L.bgCustom; if (lumOf(bg) > .2) bg = mix(bg, '#000000', .7); s1 = mix(bg, '#ffffff', .065); s2 = mix(bg, '#ffffff', .115); }
    else { bg = mix(L.bgCustom, '#ffffff', .9); s1 = '#FFFFFF'; s2 = mix(bg, '#000000', .06); }
  }
  const tx = dark ? '#F3F4F6' : '#121418', mu = mix(tx, bg, dark ? .43 : .42), line = mix(bg, dark ? '#ffffff' : '#000000', dark ? .1 : .09);
  const acc = /^#[0-9a-f]{6}$/i.test(L.accent) ? L.accent : '#D7FF3E';
  const onAcc = contrast(acc, '#0B0C0E') >= contrast(acc, '#FFFFFF') ? '#0B0C0E' : '#FFFFFF';
  let ink = acc; for (let i = 0; i < 24 && contrast(ink, bg) < 4.5; i++) ink = mix(ink, dark ? '#ffffff' : '#000000', .1);
  const green = dark ? '#3DDC97' : '#178A50', red = dark ? '#FF5A6E' : '#C42039', R = RADII[L.radius] || RADII.round;
  return {dark, v:{
    '--bg':bg, '--surface':s1, '--surface2':s2, '--ink':tx, '--muted':mu, '--line':line,
    '--acc':acc, '--on-acc':onAcc, '--acc-ink':ink, '--acc-soft':mix(s1, acc, dark ? .16 : .2), '--acc-glow':rgba(acc, .45),
    '--blue':ink, '--on-blue':onAcc, '--blue-soft':mix(s1, acc, dark ? .16 : .2),
    '--yellow':acc, '--yellow-ink':ink, '--yellow-soft':mix(s1, acc, .16),
    '--green':green, '--on-green':dark ? '#06200F' : '#FFFFFF', '--red':red, '--red-soft':mix(s1, red, .18),
    '--glass':rgba(s1, dark ? .62 : .72), '--glass-line':rgba(tx, dark ? .08 : .07), '--nav':rgba(s1, .86),
    '--r':R.c + 'px', '--rb':R.b + 'px', '--rc':(L.radius === 'round' ? 999 : R.b) + 'px', '--ri':Math.max(8, Math.round(R.c * .55)) + 'px'
  }};
}
function applyTheme(){
  const {dark, v} = themeVars(), r = document.documentElement, L = look();
  Object.entries(v).forEach(([k, val]) => r.style.setProperty(k, val));
  r.setAttribute('data-theme', dark ? 'dark' : 'light'); r.style.colorScheme = dark ? 'dark' : 'light';
  const b = document.body; if (b){ b.classList.toggle('fx', !!L.fx); b.classList.toggle('nophotos', !L.photos); b.dataset.icons = L.icons; }
  applyMotion();
  r.style.zoom = {l:1.1, xl:1.2}[L.text] || ''; if (L.text && L.text !== 'm') r.dataset.text = L.text; else delete r.dataset.text; // Text size: Large or Extra large scales the whole app, so nothing gets cut off
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', v['--bg']);
  if (window.Android) try { if (Android.setBarColor) Android.setBarColor(v['--bg'], dark); else Android.setBars(dark); } catch (e) {}
}
if (window.matchMedia) try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.settings.theme === 'auto') render(); }); } catch (e) {}

/* ---- icons ---- */
const NAVI = {
  today:{o:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>', f:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" fill="currentColor"/>'},
  plan:{o:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', f:'<rect x="3" y="5" width="18" height="16" rx="3" fill="currentColor"/><path d="M3 10h18" stroke="var(--nav-cut)"/><path d="M8 3v4M16 3v4"/>'},
  progress:{o:'<path d="M5 20V11M12 20V4M19 20v-7"/>', f:'<rect x="3" y="10" width="4" height="11" rx="1.5" fill="currentColor"/><rect x="10" y="3" width="4" height="18" rx="1.5" fill="currentColor"/><rect x="17" y="12" width="4" height="9" rx="1.5" fill="currentColor"/>'},
  profile:{o:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', f:'<circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6z" fill="currentColor"/>'}
};
function navIcon(k){ const L = look(), st = L.icons === 'filled' ? 'f' : 'o', w = L.icons === 'bold' ? 2.4 : 1.8; return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAVI[k][st]}</svg>`; }
const PLUS_I = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const LIST_I = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>';
const SWAP_I = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>';

/* ---- navigation: four tabs and a + button ---- */
function curTab(){
  const t = UI.tab;
  if (t === 'food') return 'today';
  if (t === 'checkin') return UI.ckFrom === 'today' ? 'today' : 'progress';
  if (t === 'review') return 'progress';
  // Settings and its pages belong to the tab you opened them from
  if (['profileedit','more','lib','settings','notes','learn','supps','look','gyms','xtras','mydata'].includes(t)){ const f = UI.setFrom; return f && TABN[f] ? f : 'today'; }
  if (t === 'photos') return 'progress';
  return TABN[t] ? t : 'today';
}
function renderNav(){
  const nav = $('#tabs');
  if (!S.onboarded || UI.wiz){ nav.hidden = true; return; }
  nav.hidden = false;
  const L = look(), cur = curTab();
  morph(nav, `<div class="pill3">${L.tabs.map(k => `<button data-a="tab" data-t="${k}" ${cur === k ? 'aria-current="page"' : ''} aria-label="${TABN[k]}">${navIcon(k)}<span>${TABN[k]}</span></button>`).join('')}</div><button class="fab3" data-a="fab" aria-label="Quick add">${PLUS_I}</button>`);
  if (L.fx && UI._lastTab !== UI.tab){ const v = $('#view'); v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); }
  UI._lastTab = UI.tab;
}
function backFor(t){
  const b = (to, label) => `<button class="back" data-a="tab" data-t="${to}">‹ ${label}</button>`;
  if (t === 'settings' || t === 'more') return b(UI.setFrom || 'today', 'Back');
  const MAIN = {today:'Today', plan:'Plan', progress:'Progress', profile:'Profile'};
  if (['lib', 'notes', 'learn', 'supps', 'food'].includes(t) && MAIN[UI.subFrom]) return b(UI.subFrom, MAIN[UI.subFrom]); // opened from a card: back to where you were
  if (['lib', 'notes', 'learn', 'supps', 'look', 'food', 'xtras', 'mydata'].includes(t)) return b('settings', 'Settings');
  if (t === 'profileedit') return UI.peFrom === 'gyms' ? '<button class="back" data-a="gyms">‹ Your gyms</button>' : b('settings', 'Settings');
  if (t === 'review') return '<button class="back" data-a="recaps" data-v="year">‹ Recaps</button>';
  if (t === 'checkin') return '<button class="back" data-a="recaps">‹ Recaps</button>';
  if (t === 'photos') return b('progress', 'Progress');
  return '';
}

/* ---- What's new ---- */
const WHATSNEW = {v:'3.4.0', title:'Spotter 3.4', tag:'Your coach listens', items:[
  ['Progress photos: before and now', 'Your first and latest photo side by side, or with a slider. Share to your story: “This was me before. This is me now.” Gallery photos keep the day they were taken.'],
  ['Train at home', 'Pick At home or Bodyweight only in the setup or in Your gyms. Push-ups, pull-ups, split squats and band exercises, and a harder version once one gets easy.'],
  ['Something hurts today', 'In the ⋯ menu during a workout: pick where, and today’s exercises that load it are swapped. Your plan stays the same.'],
  ['A real strength plan', 'Experienced and want to get stronger? A squat, bench, deadlift and press day, each starting heavy at 3–5 reps.'],
  ['Warm-up sets', 'Your first heavy lift of the day starts with lighter warm-up sets. The exercises after it go straight to work.'],
  ['Text size', 'Large and Extra large text in Settings › Look and feel.'],
  ['Your language', 'Spotter now speaks Dutch, German, French, Spanish and Russian. Pick yours in Settings › Language.'],
  ['How did each muscle feel?', 'After a workout, rate each muscle: Easy, Good or Too much. Spotter adds or takes away sets for that muscle next week.'],
  ['Extra day', 'On a rest day, hit the muscles you want or use your own exercises. Save it to do again with one tap. Find it on Today or in Pick a workout.'],
  ['Famous programs', 'StrongLifts 5×5, GZCLP, PHUL and Reddit PPL, done as written. Find them in Your split.'],
  ['Health Connect', 'Android 14 and newer: your workouts show up in Samsung Health, Google Fit and Fitbit. Switch it on in Settings › Your data.'],
  ['Steps', 'Your daily steps from Samsung Health or Google Fit, under your week on Today. Switch it on in Settings › Extras.'],
  ['Swap for good', 'Tap any exercise under today’s workout to swap or remove it, no need to start. “Never give me … again” removes it from every workout.'],
  ['Missed a day?', 'No problem. Spotter re-plans the rest of your week, combining workouts when that’s better, so every muscle still gets trained.'],
  ['Gym visits', 'Arrive at your gym: a welcome and a gym timer. Leave: how long you trained. Switch it on in Settings › Extras.'],
  ['Focus mode tools', '− Set, + Set and Remove exercise under Log set. ⋯ at the top makes today a deload.'],
  ['Share to your story', 'Every weekly, monthly and yearly recap turns into a picture for Instagram, WhatsApp or Snapchat.'],
  ['Smarter plans', 'One chest press per upper day, a row for every pulldown, and back-to-back days that train different muscles. Train fewer days than planned? Plan offers a split that fits.']
]};
function whatsNewCard(){
  if (S.settings.seenNew === WHATSNEW.v) return '';
  return `<div class="wn"><button class="wn-main" data-a="wnopen"><i>NEW</i><span><b>${WHATSNEW.title}</b> · ${WHATSNEW.tag.toLowerCase()}</span></button><button class="wn-x" data-a="wnclose" aria-label="Close What’s new">✕</button></div>`;
}
SHEETS.whatsnew = () => `<p class="small muted" style="margin:0">What’s new</p><h2 style="margin-top:2px">${WHATSNEW.title}</h2>${WHATSNEW.items.map(([t, d]) => `<div class="wn-item"><b>${t}</b><span>${d}</span></div>`).join('')}<button class="btn primary block mt" data-a="wnlook">Customize the look</button><button class="btn block mt" data-a="wnclose">Got it</button>`;
