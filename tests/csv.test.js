const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
const strong=`Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2026-10-01 18:03:21,"Push Day",1h 5m,"Bench Press (Barbell)",1,80,8,0,0,"","",8
2026-10-01 18:03:21,"Push Day",1h 5m,"Bench Press (Barbell)",2,80,7,0,0,"","",9
2026-10-01 18:03:21,"Push Day",1h 5m,"Lateral Raise (Dumbbell)",1,10,15,0,0,"","",
2026-10-01 18:03:21,"Push Day",1h 5m,"Triceps Pushdown (Cable - Straight Bar)",1,30,12,0,0,"","",
2026-10-01 18:03:21,"Push Day",1h 5m,"Zercher Carry",1,60,20,0,0,"","",
2026-10-03 18:00:00,"Leg Day",50m,"Squat (Barbell)",1,100,5,0,0,"","",
2026-10-03 18:00:00,"Leg Day",50m,"Leg Extension (Machine)",1,50,12,0,0,"","",
2026-10-03 18:00:00,"Leg Day",50m,"Romanian Deadlift (Barbell)",1,90,8,0,0,"","",`;
const hevy=`"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Pull","5 Oct 2026, 18:00","5 Oct 2026, 19:10","","Lat Pulldown (Cable)",,"",0,"warmup",30,12,,,
"Pull","5 Oct 2026, 18:00","5 Oct 2026, 19:10","","Lat Pulldown (Cable)",,"",1,"normal",60,10,,,8
"Pull","5 Oct 2026, 18:00","5 Oct 2026, 19:10","","Seated Cable Row - V Grip (Cable)",,"",0,"normal",55,10,,,
"Pull","5 Oct 2026, 18:00","5 Oct 2026, 19:10","","Bicep Curl (Dumbbell)",,"",0,"normal",14,10,,,
"Pull","5 Oct 2026, 18:00","5 Oct 2026, 19:10","","Hammer Curl (Dumbbell)",,"",0,"dropset",10,12,,,`;
(async()=>{ try { const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 await sleep(400); w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) click('[data-a="wznext"]'); w.eval('S.settings.seenNew="3.0.0"; save()');
 w.STRONG=strong; w.HEVY=hevy;
 const r=JSON.parse(w.eval('JSON.stringify(readHistoryCSV(STRONG,"kg"))'));
 console.log('  strong match:', r.sessions.map(s=>s.ex.map(x=>x.ex).join('/')).join(' | '), 'unknown:', Object.keys(r.unknown));
 ok('Strong: 2 workouts', r.fmt==='Strong' && r.sessions.length===2);
 ok('Strong: duration 65 min', r.sessions.find(s=>s.name==='Push Day').dur===3900);
 ok('Strong: RPE 8 → RIR 2', r.sessions.find(s=>s.name==='Push Day').ex[0].sets[0].rir===2);
 ok('unknown exercise listed', 'Zercher Carry' in r.unknown);
 const h=JSON.parse(w.eval('JSON.stringify(readHistoryCSV(HEVY,"kg"))'));
 console.log('  hevy match:', h.sessions.map(s=>s.ex.map(x=>x.ex+':'+x.sets.length+'+'+(x.warm||[]).length).join('/')).join(' | '), 'unknown:', Object.keys(h.unknown));
 ok('Hevy: date and 70 min', h.sessions[0].date==='2026-10-05' && h.sessions[0].dur===4200);
 ok('Hevy: warm-up kept out of working sets', h.sessions[0].ex[0].sets.length===1);
 w.eval('UI.csvRes=readHistoryCSV(STRONG,"kg"); openSheet({type:"csvimport"})'); click('[data-a="csvdo"]');
 ok('imported into history', w.eval('S.sessions.length')===2 && w.eval('!!S.lastSets.bb_squat || Object.keys(S.lastSets).length>0'));
 w.eval('UI.csvRes=readHistoryCSV(STRONG,"kg"); openSheet({type:"csvimport"})'); ok('second time: nothing new', /0 workouts/.test(d.querySelector('#sheetroot').textContent));
 w.eval('closeSheet()'); const out=w.eval('historyCSV()'); ok('export CSV has rows: '+out.split('\n').length, out.split('\n').length>=7 && /Weight \(kg\)/.test(out));
 const back=JSON.parse(w.eval('JSON.stringify(readHistoryCSV(historyCSV(),"kg"))')); ok('own CSV reads back: '+back.sessions.length, back.fmt==='Spotter' && back.sessions.length===2);
 w.eval('UI.tab="mydata"; render()'); ok('Settings › Your data has CSV rows', !!d.querySelector('[data-a="csvexport"]') && !!d.querySelector('[data-a="csvimport"]'));
 ok('no errors '+JSON.stringify(errs), !errs.length); console.log(fails? fails+' FAILED':'ALL PASS');
} catch(e){ console.log('CRASH', e.stack); } process.exit(0); })();
