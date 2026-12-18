// Languages: every translation is complete, and the main screens show no English left in Dutch, German, French, Spanish or Russian.
const {JSDOM}=require('jsdom'); const fs=require('fs'); const path=require('path');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try {
 /* ---- 1. the translation files ---- */
 const dir = path.join(__dirname, '../app/i18n'); let n = 0, bad = [];
 for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))) {
   if (k.startsWith('_')) continue; n++;
   const ph = s => (s.match(/\{\d\}/g) || []).sort().join();
   if (!Array.isArray(v) || v.length !== 5 || v.some(x => !x || ph(x) !== ph(k))) bad.push(f + ': ' + k);
 }
 ok(`${n} texts, each in 5 languages with the same {0} placeholders ${bad.slice(0, 3).join(' | ')}`, n > 1500 && !bad.length);

 const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 await sleep(400);
 ok('welcome screen offers the 6 languages', d.querySelectorAll('[data-a="lang"]').length === 6);
 w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) click('[data-a="wznext"]'); w.eval('S.settings.seenNew="9.9.9"; S.settings.tourDone=true; save(); closeSheet()');

 /* ---- 2. the translator itself ---- */
 const T = (s, l) => w.eval(`T(${JSON.stringify(s)}, ${JSON.stringify(l)})`);
 ok('English stays English', T('Start workout', 'en') === 'Start workout');
 ok('plain text', T('Start workout', 'nl') === 'Training starten');
 ok('numbers come back in place', T('3 of 4 sets', 'de') === '3 von 4 Sätzen');
 ok('exercise names inside a sentence are translated too', T('Swap Leg press', 'de') === 'Beinpresse tauschen');
 ok('a lone exercise name', T('Barbell bench press', 'fr') === 'Développé couché à la barre');
 ok('short dates put the day first', T('Dec 6', 'nl') === '6 dec');
 ok('month and year keep their order', T('December 2026', 'de') === 'Dezember 2026');
 ok('long dates', T('Thursday, Dec 17', 'es') === 'jueves, 17 de dic');
 ok('parts joined with · are translated one by one', T('Chest · Dumbbells', 'ru') === 'Грудь · Гантели');
 ok('unknown text is left alone', T('Qwerty zork', 'nl') === 'Qwerty zork');

 /* ---- 3. every main screen, in every language ---- */
 const KEEP = /^(Spotter.*|PHUL|GZCLP|Reddit PPL|XP|lb|kg|English|Nederlands|Deutsch|Français|Español|Русский|[\d\s.,:%×/+–\-‹›·kgbhlmsXP]*)$/;
 const screens = ['today', 'plan', 'progress', 'profile', 'settings', 'learn', 'look', 'profileedit', 'gyms'];
 for (const l of ['nl', 'de', 'fr', 'es', 'ru']) {
   // switching language reloads the app; here we start from an empty screen instead
   w.eval(`S.settings.lang=${JSON.stringify(l)}; document.getElementById('view').innerHTML=''; i18nStart();`);
   const left = new Set();
   for (const t of screens) {
     w.eval(`UI.tab=${JSON.stringify(t)}; render();`); await sleep(20);
     const tw = d.createTreeWalker(d.getElementById('view'), w.NodeFilter.SHOW_TEXT); let x;
     while ((x = tw.nextNode())) { const v = x.nodeValue.replace(/\s+/g, ' ').trim(); if (!v || !/[A-Za-z]/.test(v) || KEEP.test(v) || x.parentElement.closest('[translate="no"]')) continue; if (w.eval(`(I18N_DATA[${JSON.stringify(v)}] || [])[LANG_I[${JSON.stringify(l)}]]`) && T(v, l) !== v) left.add(t + ': ' + v); }
   }
   ok(`${l}: no screen shows a text that has a translation but stayed English ${[...left].slice(0, 4).join(' | ')}`, !left.size);
   w.eval(`UI.tab='today'; render();`); await sleep(20); const today = d.getElementById('view').textContent;
   ok(`${l}: Today has no English left in its main words`, !/Start workout|Rest day|Skip today|Your week|Train anyway|tomorrow/.test(today) || console.log(today.slice(0, 400)));
 }
 w.eval(`S.settings.lang='nl'; i18nStart(); UI.tab='settings'; render();`); await sleep(20);
 ok('Settings has the language picker, current language marked', d.querySelector('[data-a="lang"][data-v="nl"]').getAttribute('aria-pressed') === 'true');
 ok('language names are never translated', d.querySelector('[data-a="lang"][data-v="de"]').textContent === 'Deutsch');
 ok('page language is set for screen readers', d.documentElement.lang === 'nl');
 w.eval(`S.settings.lang='en'; i18nStart();`);
 ok('no script errors '+errs.join(' | '), !errs.length);
 } catch(e){ console.log('CRASH', e.stack); fails++; }
 console.log(fails ? `\n${fails} failed` : '\nall passed'); process.exit(fails ? 1 : 0);
})();
