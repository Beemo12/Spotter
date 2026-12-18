// Before and now photos, feet and inches, and the Stay fit plan.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try { const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 await sleep(400);
 // feet and inches
 w.eval("Object.assign(UI.wiz.d,{age:63,sex:'f',exp:'beginner',goal:'general',days:2,minutes:45}); S.settings.unit='lb'");
 click('[data-a="wznext"]');
 ok('pounds: height asked in feet and inches', !!d.querySelector('[data-ht="ft"]') && !d.querySelector('[data-wz="height"]'));
 const ft=d.querySelector('[data-ht="ft"]'), inch=d.querySelector('[data-ht="in"]'); ft.value='5'; inch.value='4'; inch.dispatchEvent(new w.Event('input',{bubbles:true}));
 ok('5 ft 4 in is stored as 163 cm: '+w.eval('UI.wiz.d.height'), w.eval('UI.wiz.d.height')===163);
 w.eval("UI.wiz.d.weight=toKg(155)");
 for(let i=0;i<9;i++) click('[data-a="wznext"]');
 // Stay fit
 ok('Stay fit gets its own plan: '+w.eval('currentSplit().id'), w.eval('currentSplit().fit===true'));
 ok('cardio is switched on for Stay fit', w.eval("extraOn('cardio')"));
 ok('63 years old: balance or carrying in the week', w.eval("S.program.workouts.some(x=>x.slots.some(s=>['single_leg_balance','farmer_carry','bird_dog'].includes(s.ex)))"));
 ok('no isolation exercises just for side delts, biceps or calves', w.eval("!S.program.workouts.some(x=>x.slots.some(s=>['delt_s','biceps','calves'].includes(MG(s.ex)) && EXM[s.ex].k==='i'))"));
 ok('no warnings about too few sets', w.eval("WEEK_GROUPS.every(g=>planFrac(S.program.workouts)[g]>=partMin(g)-.01)"));
 ok('workouts fit 45 minutes', w.eval('S.program.workouts.every(x=>estMin(x)<=45)'));
 // before and now: the pair
 const P=[{id:1,d:'2026-03-01',pose:'Side'},{id:2,d:'2026-01-10',pose:'Front'},{id:3,d:'2026-12-01',pose:'Front'},{id:4,d:'2026-06-01',pose:'Front'}];
 ok('default pair: first and latest photo of the same pose', w.eval(`pPair(${JSON.stringify(P)}).map(p=>p.id).join()`)==='2,3');
 w.eval('UI.pPair={a:4,b:1}'); ok('a picked pair is shown in date order', w.eval(`pPair(${JSON.stringify(P)}).map(p=>p.id).join()`)==='1,4'); w.eval('UI.pPair=null');
 ok('time between photos in words', w.eval("pSpan({d:'2026-01-10'},{d:'2026-12-01'})")==='11 months' && w.eval("pSpan({d:'2026-01-10'},{d:'2026-02-21'})")==='6 weeks');
 ok('one photo: no pair yet', w.eval(`pPair([${JSON.stringify(P[0])}])`)===null);
 ok('no errors '+errs, !errs.length);
 } catch(e){ fails++; console.log('FAIL '+e.stack); } console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(fails?1:0); })();
