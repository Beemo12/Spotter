// A 24-year-old woman, 2 years of training, cutting, glutes as priority, anterior pelvic tilt, 5 days.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try { const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 await sleep(400);
 w.eval("Object.assign(UI.wiz.d,{age:24,height:168,weight:64,sex:'f',exp:'intermediate',goal:'fatloss',days:5,minutes:60,focus:['glutes'],issues:['apt']}); UI.wiz.food=true");
 for(let i=0;i<10;i++) click('[data-a="wznext"]'); w.eval('S.settings.seenNew="9.9.9"; save(); render()');
 ok('food tracker stays on after setup', w.eval('extraOn("food")'));
 ok('food card on Today', /kcal/.test(d.getElementById('view').textContent));
 const ht = JSON.parse(w.eval(`JSON.stringify(S.program.workouts.flatMap(x=>x.slots).filter(sl=>sl.ex==='bb_hip_thrust'||sl.p==='glute').map(sl=>sl.sets))`));
 ok('priority glute exercise keeps 3+ sets most days: '+ht, ht.length && ht.filter(n=>n>=3).length >= Math.ceil(ht.length/2));
 ok('glutes within their (priority) maximum', w.eval('planFrac(S.program.workouts).glutes <= partMax("glutes")+.01'));
 w.eval('startWorkout(S.program.next)');
 ok('warm-up comes first in Focus mode, with the pelvic tilt drills', !!d.querySelector('[data-a="wupast"]') && w.eval('S.active.wu.some(x=>x.id==="w_hipflex"||x.id==="w_ppt")'));
 click('[data-a="wupast"]');
 ok('then the first exercise', !!d.querySelector('.fm-go[data-a="set"]'));
 w.eval('S.active.ex.forEach(x=>x.sets.forEach(s=>{s.done=true;s.w="20";s.r="10"})); finishWorkout()');
 if (w.eval('S.sessions[0].ex.some(x=>MG(x.ex)==="glutes")')) ok('glutes asked first in “How did each muscle feel?”', w.eval('feelGroups(S.sessions[0])[0]')==='glutes');
 const over = w.eval(`(()=>{const out=[], keep=JSON.stringify(P());
   for(let i=0;i<30;i++){ Object.assign(P(), {days:2+i%5, autoDays:true, weekdays:[...AUTO[2+i%5]], minutes:[45,60,75,90][i%4], exp:['beginner','intermediate','advanced'][i%3], goal:['muscle','strength','fatloss','general'][i%4], split:'auto'}); buildProgram();
     S.program.workouts.forEach(x=>{ if(estMin(x)>P().minutes) out.push(i+':'+x.name+' '+estMin(x)+'>'+P().minutes); }); }
   Object.assign(P(), JSON.parse(keep)); buildProgram(); return out.join(', ');})()`);
 ok('30 profiles: no workout runs over the time you picked '+over, !over);
 ok('no errors '+errs, !errs.length);
 } catch(e){ fails++; console.log('FAIL '+e.stack); } console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(fails?1:0); })();
