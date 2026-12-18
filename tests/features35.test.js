// Home and bodyweight training, "something hurts today", the strength plan, the look step and auto warm-up sets.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try { const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 await sleep(400);
 // setup: bodyweight only, keep it simple, large text
 w.eval("Object.assign(UI.wiz.d,{age:30,height:175,weight:75,sex:'m',exp:'beginner',days:3})");
 for(let i=0;i<6;i++) click('[data-a="wznext"]');
 ok('setup asks where you train', /Where do you train/.test(d.getElementById('view').textContent));
 click('[data-a="wzset"][data-k="place"][data-v="bw"]');
 ok('bodyweight only: just a pull-up bar on', w.eval('UI.wiz.d.equip.pullbar && !UI.wiz.d.equip.db && !UI.wiz.d.equip.cable'));
 click('[data-a="wznext"]'); click('[data-a="wznext"]');
 ok('setup asks how the app should look', /How should Spotter look/.test(d.getElementById('view').textContent));
 click('[data-a="wzlook"][data-k="simple"][data-v="true"]'); click('[data-a="wzlook"][data-k="text"][data-v="l"]');
 click('[data-a="wznext"]'); click('[data-a="wznext"]');
 ok('look answers are saved', w.eval('S.settings.simple===true && look().text==="l"'));
 ok('larger text scales the app', d.documentElement.dataset.text === 'l');
 const used = JSON.parse(w.eval('JSON.stringify(S.program.workouts.flatMap(x=>x.slots.map(s=>EXM[s.ex].eq)))'));
 ok('bodyweight plan uses no gym equipment: '+[...new Set(used)], used.every(e=>['none','pullbar'].includes(e)));
 ok('the gym is called Bodyweight', w.eval('curGym().name')==='Bodyweight');
 ok('warm-up without a bike', w.eval("warmupFor('full').includes('w_jacks') && !warmupFor('full').includes('w_bike')"));
 ok('beginner gets the easier pull-up version', w.eval("S.program.workouts.some(x=>x.slots.some(s=>s.ex==='neg_pullup')) || !S.program.workouts.some(x=>x.slots.some(s=>['pullup','chinup'].includes(s.ex)))"));
 ok('a harder version is offered when push-ups get easy', w.eval("harderOf('pushup')")==='deficit_pushup');
 // strength plan
 w.eval("Object.assign(P(),{exp:'advanced',goal:'strength',days:4,minutes:90,split:'auto',place:'gym',equip:defaultEquip()}); buildProgram()");
 ok('experienced + get stronger: the strength split', w.eval('currentSplit().id')==='str4');
 const tops = JSON.parse(w.eval('JSON.stringify(S.program.workouts.map(x=>{const t=x.slots.find(s=>s.top); return t&&[t.ex,t.rep]}))'));
 ok('each day starts with its big lift, 3–5 reps: '+JSON.stringify(tops), tops.every(t=>t && t[1][0]===3 && t[1][1]===5) && ['bb_squat','bb_bench','bb_deadlift','bb_ohp'].every(id=>tops.some(t=>t[0]===id)));
 ok('days named after the lift', w.eval('S.program.workouts.map(wTitle).sort().join()')==='Bench day,Deadlift day,Press day,Squat day');
 w.eval("Object.assign(P(),{goal:'muscle'}); buildProgram()"); ok('other goals keep the usual splits', !w.eval('currentSplit().strength'));
 // auto warm-up sets
 w.eval("Object.assign(P(),{goal:'strength'}); buildProgram(); S.settings.noSuggest=false; S.lastSets={}; startWorkout(0)");
 const kinds = JSON.parse(w.eval("JSON.stringify(S.active.ex.map(x=>x.sets.filter(s=>s.kind==='warm').length))"));
 ok('warm-up sets on the first heavy lift only: '+kinds, kinds[0]>=2 && kinds.slice(1).every(n=>n===0));
 // something hurts today
 click('[data-a="wkmenu"]'); ok('workout menu has Something hurts today', !!d.querySelector('[data-a="hurt"]'));
 click('[data-a="hurt"]'); click('[data-a="hurtpick"][data-v="knee"]');
 ok('knee: nothing left that loads the knee', w.eval("S.active.ex.every(x=>!EXM[x.ex].a.includes('knee'))"));
 ok('the plan itself is unchanged', w.eval("!P().issues.includes('knee')"));
 ok('no errors '+errs, !errs.length);
 } catch(e){ fails++; console.log('FAIL '+e.stack); } console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(fails?1:0); })();
