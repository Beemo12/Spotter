// 3.4: muscle feel ratings, famous programs, extra day, Health Connect bridge.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try { const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 await sleep(400); w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) click('[data-a="wznext"]'); w.eval('S.settings.seenNew="9.9.9"; save()');
 const doAll='S.active.ex.forEach(x=>x.sets.forEach(s=>{s.done=true;s.w="40";s.r="10"}))';

 /* ---- 1. how each muscle felt ---- */
 w.eval(`startWorkout(0); S.active.wuPast=true; render(); ${doAll}; finishWorkout()`);
 ok('summary asks per muscle', d.querySelectorAll('[data-a="feelset"]').length >= 6);
 ok('old whole-workout rating is gone', !d.querySelector('[data-a="fbrate"]'));
 ok('exercise like/dislike chips stay', !!d.querySelector('[data-a="fbex"]'));
 const g = w.eval(`(()=>{ const s=S.sessions[0]; for (const g of feelGroups(s)){ const parts=feelParts(g), sum=()=>{const f=planFrac(S.program.workouts);return parts.reduce((a,p)=>a+f[p],0)}; const b=sum(); s.fb={mus:{[g]:'easy'}}; buildProgram(); const a=sum(); s.fb={}; buildProgram(); if (a>b) return g; } return feelGroups(s)[0]; })()`);
 const sum = () => w.eval(`(()=>{const f=planFrac(S.program.workouts);return feelParts("${g}").reduce((a,p)=>a+f[p],0)})()`);
 const s0 = sum();
 click(`[data-a="feelset"][data-g="${g}"][data-v="easy"]`);
 const s1 = sum(), why = d.querySelector('.fbbox').textContent; ok(`Easy adds sets for ${g} (${s0} → ${s1}), or says why it can't`, s1 > s0 || /workouts are full|most extra sets/.test(why));
 ok('note says what changed', /set/.test(d.querySelector('.fbbox').textContent));
 click(`[data-a="feelset"][data-g="${g}"][data-v="hard"]`);
 const s2 = sum(); ok(`Too much takes sets away: ${s2} < ${s0}`, s2 < s0);
 click(`[data-a="feelset"][data-g="${g}"][data-v="hard"]`); // tap again: undo
 ok('tapping again undoes it', sum() === s0);
 // safety: many Easy ratings never pass the weekly max or the per-workout limits
 w.eval(`closeSheet(); for(let i=0;i<8;i++){ startWorkout(S.program.next); S.active.wuPast=true; render(); ${doAll}; finishWorkout(); const s=S.sessions[0]; s.fb={mus:{}}; feelGroups(s).forEach(x=>s.fb.mus[x]='easy'); closeSheet(); } buildProgram();`);
 const bad = w.eval(`(()=>{const ws=S.program.workouts,f=planFrac(ws),out=[];WEEK_GROUPS.forEach(g=>{if(f[g]>partMax(g)+.01)out.push(g+' over max')});ws.forEach(x=>{if(wTotal(x)>sessMax(x))out.push(x.name+' too long')});return out.join(', ')})()`);
 ok('after 8 Easy workouts: within all limits '+bad, !bad);
 ok('extra sets capped at +4 a muscle', w.eval('Math.max(...FEEL_G.map(x=>feelAdj(x[0])))') <= 4);
 const sweep = w.eval(`(()=>{const out=[], keep=JSON.stringify(P()); const now=Date.now();
   S.sessions.slice(0,4).forEach(s=>{ s.t=now-864e5; s.fb={mus:{}}; FEEL_G.forEach(g=>s.fb.mus[g[0]]='easy'); });
   for(let i=0;i<40;i++){ Object.assign(P(), {days:2+i%5, autoDays:true, weekdays:[...AUTO[2+i%5]], minutes:[45,60,75,90][i%4], exp:['beginner','intermediate','advanced'][i%3], split:'auto'}); buildProgram();
     const ws=S.program.workouts,f=planFrac(ws); WEEK_GROUPS.forEach(g=>{if(f[g]>partMax(g)+.01)out.push(i+':'+g)}); ws.forEach(x=>{if(wTotal(x)>sessMax(x))out.push(i+':'+x.name+' sets'); new Set(x.slots.map(sl=>SESS_G(MG(sl.ex)))).forEach(sg=>{ if(sgSets(x,sg)>sessCap(ws,sg)) out.push(i+':'+sg+' per workout'); }); }); }
   Object.assign(P(), JSON.parse(keep)); return out.join(', ');})()`);
 ok('40 profiles, every muscle rated Easy: all limits kept '+sweep, !sweep);
 w.eval('S.sessions.forEach(s=>{delete s.fb}); buildProgram()');

 /* ---- 2. famous programs ---- */
 w.eval('openSheet({type:"split"})');
 ok('split sheet lists famous programs', d.querySelectorAll('[data-v^="fam:"]').length === 4);
 click('[data-v="fam:rppl"]'); await sleep(700);
 ok('Reddit PPL: 6 workouts', w.eval('S.program.workouts.length') === 6);
 ok('days set to 6', w.eval('P().days') === 6);
 ok('titles kept: '+w.eval('wTitle(S.program.workouts[0])'), w.eval('wTitle(S.program.workouts[0])') === 'Pull A');
 ok('done as written: Push A starts with bench 5×5', w.eval('JSON.stringify([S.program.workouts[1].slots[0].ex,S.program.workouts[1].slots[0].sets,S.program.workouts[1].slots[0].rep])') === '["bb_bench",5,[5,5]]');
 w.eval('P().equip.bb=false; buildProgram()');
 ok('no barbell: swapped for what the gym has', w.eval('S.program.workouts.every(x=>x.slots.every(s=>EXM[s.ex].eq!=="bb"))'));
 w.eval('P().equip.bb=true; buildProgram()');
 w.eval(`startWorkout(1); S.active.wuPast=true; render(); ${doAll}; finishWorkout()`);
 ok('no muscle questions on a fixed program', !d.querySelector('[data-a="feelset"]'));
 w.eval('closeSheet(); openSheet({type:"split"})'); click('[data-a="splitpick"][data-v="auto"]'); await sleep(700);
 ok('back to Spotter’s pick', !w.eval('S.program.fixed') && w.eval('S.program.workouts.length') >= 2);
 for (const k of ['sl5x5','gzclp','phul']){ w.eval(`P().split="fam:${k}"; buildProgram()`); ok(`${k} builds (${w.eval('S.program.workouts.map(x=>x.slots.length).join("/")')})`, w.eval('S.program.workouts.every(x=>x.slots.length>=3)')); }
 w.eval('P().split="auto"; P().days=4; buildProgram()');

 /* ---- 3. extra day ---- */
 const next0 = w.eval('S.program.next'), n0 = w.eval('S.sessions.length');
 w.eval('openSheet({type:"pickw"})'); ok('Pick a workout offers Extra day', !!d.querySelector('[data-a="xday"]'));
 click('[data-a="xday"]'); click('[data-a="xdmus"][data-v="biceps"]'); click('[data-a="xdmus"][data-v="triceps"]');
 ok('2 muscles → 4 exercises', w.eval('UI.xd.ex.length') === 4);
 ok('picked exercises train them', w.eval('UI.xd.ex.every(id=>["biceps","triceps"].includes(MG(id)))'));
 click('[data-a="xdadd"]'); click('[data-a="xdpick"]'); ok('own exercise added', w.eval('UI.xd.ex.length') === 5);
 click('[data-a="xdrm"][data-i="4"]'); ok('and removed', w.eval('UI.xd.ex.length') === 4);
 ok('name made from muscles: '+d.querySelector('#xdname').value, /Biceps and triceps/i.test(d.querySelector('#xdname').value));
 click('[data-a="xdsave"]'); click('[data-a="xdstart"]');
 ok('extra workout started', w.eval('S.active && S.active.xday && S.active.ex.length === 4'));
 w.eval(`${doAll}; finishWorkout(); closeSheet()`);
 ok('logged in history', w.eval('S.sessions.length') === n0 + 1 && w.eval('S.sessions[0].wi') === -1);
 ok('plan did not move along', w.eval('S.program.next') === next0);
 ok('saved for next time', w.eval('(S.xdays||[]).length') === 1);
 w.eval('openSheet({type:"xday"})'); ok('saved day shows', !!d.querySelector('[data-a="xdgo"]'));
 click('[data-a="xdgo"]'); ok('one tap starts it', w.eval('S.active && S.active.xday'));
 w.eval('S.active=null; save(); closeSheet()');
 // rest day card
 w.eval('P().weekdays=[]; missedDay=()=>null; S.sessions.forEach(s=>s.date="2020-01-01"); UI.tab="today"; render()');
 ok('rest day card has Extra day', !!d.querySelector('.h3 [data-a="xday"]'));

 /* ---- 4. Health Connect (fake Android bridge) ---- */
 const sent = []; let perm = 'denied';
 w.Android = {hcStatus:()=>perm, hcAsk:()=>{ perm='granted'; w.onHealthPerm('granted'); }, hcWrite:j=>sent.push(JSON.parse(j)), hcOpen:()=>{}, hcPrivacyTake:()=>false};
 w.eval('openSheet({type:"health"})'); ok('Health Connect sheet', /Health Connect/.test(d.querySelector('.sheet').textContent));
 click('[data-a="hctoggle"]');
 ok('asks permission, then sends the last 30 days ('+(sent[0]||[]).length+')', perm === 'granted' && sent.length === 1 && sent[0].length >= 1);
 const r = sent[0][0]; ok('record has id, times, title and sets: '+r.title, r.id && r.end > r.start && /^Spotter: /.test(r.title) && /×|\d/.test(r.notes));
 w.eval(`closeSheet(); startWorkout(0); S.active.wuPast=true; render(); ${doAll}; finishWorkout(); closeSheet()`);
 ok('finishing a workout sends it', sent.length === 2 && sent[1].length === 1);
 w.eval('openSheet({type:"health"})'); click('[data-a="hctoggle"]');
 w.eval(`startWorkout(0); S.active.wuPast=true; render(); ${doAll}; finishWorkout(); closeSheet()`);
 ok('switched off: nothing sent', sent.length === 2);
 delete w.Android;

 /* ---- 5. steps (fake Android bridge) ---- */
 let sp = 'denied', reads = 0;
 w.Android = {stepsStatus:()=>sp, stepsAsk:()=>{ sp='granted'; w.onStepsPerm('granted'); }, stepsRead:()=>{ reads++; const t=w.eval('dkey()'), y=w.eval('dkey(addDays(new Date(),-1))'); w.onSteps([{d:t,n:6214},{d:y,n:9100}]); }, hcStatus:()=>'denied', hcOpen:()=>{}};
 w.eval('if(!EXTRAS.some(x=>x[0]==="steps")) EXTRAS.push(["steps","Steps",""]); P().weekdays=[1,3,5]; UI.tab="today"; render()');
 ok('steps off by default', !d.querySelector('.steps3'));
 w.eval('setExtra("steps", true)');
 ok('switching on asks permission and reads steps', sp === 'granted' && reads >= 1);
 w.eval('render()'); const tile = d.querySelector('.steps3');
 ok('Today shows steps: '+(tile && tile.textContent), tile && /6,214/.test(tile.textContent) && /1,786 to go/.test(tile.textContent));
 click('.steps3'); ok('tap: 7 days', d.querySelectorAll('.stp7-d').length === 7);
 click('[data-a="stepgoal"][data-v="6000"]'); w.eval('closeSheet(); render()');
 ok('goal changes: goal reached', /Goal reached/.test(d.querySelector('.steps3').textContent));
 w.eval('setExtra("steps", false); render()'); ok('switch off hides it', !d.querySelector('.steps3'));
 delete w.Android;

 /* ---- 6. gym days ---- */
 ok('new users pick their own days', w.eval('fresh().profile.autoDays') === false);
 const b2b = w.eval(`(()=>{ const p=P(); Object.assign(p,{split:'auto', days:3, weekdays:[1,2,3], autoDays:false, exp:'intermediate'}); buildProgram();
   const ws=S.program.workouts, big=ws.map(bigGroups); return [currentSplit().n, overlapOf(big[0],big[1]), overlapOf(big[1],big[2])].join('|'); })()`);
 ok('Mon-Tue-Wed: Spotter picks a split with different muscles on back-to-back days ('+b2b+')', +b2b.split('|')[1] <= 4 && +b2b.split('|')[2] <= 4);
 const ul = w.eval(`(()=>{ const p=P(); Object.assign(p,{split:'ul4', days:4, weekdays:[1,2,4,5]}); buildProgram(); return S.program.workouts.map(x=>x.k).join(','); })()`);
 ok('upper/lower on Mon Tue Thu Fri alternates: '+ul, !/(upper,upper|lower,lower)/.test(ul));
 w.eval(`P().split='full3'; P().weekdays=[1,2,3]; buildProgram(); openSheet({type:'plandays'})`);
 ok('full body on back-to-back days: the days sheet says so', /back to back/.test(d.querySelector('.sheet').textContent));
 w.eval(`closeSheet(); Object.assign(P(),{split:'auto', days:4, weekdays:[1,2,4,5]}); buildProgram()`);

 /* ---- 7. share recaps ---- */
 const rd = w.eval(`JSON.stringify([recapData('week', weekMon(new Date())).days.list.length, recapData('month', monthKey(new Date())).days.cells.length >= 28, recapData('year', String(new Date().getFullYear())).days.cells.length >= 365])`);
 ok('recap pictures: week, month and year data '+rd, rd === '[7,true,true]');
 w.eval('UI.rcTab="week"; UI.tab="recaps"; render()'); ok('weekly recap has a share button', !!d.querySelector('[data-a="rcshare"][data-k="week"]'));
 w.eval('UI.rcTab="month"; render()'); ok('monthly recap has a share button', !!d.querySelector('[data-a="rcshare"][data-k="month"]'));
 w.eval('UI.rcTab="year"; render()'); ok('yearly recap has a share button', !!d.querySelector('[data-a="rcshare"][data-k="year"]'));
 w.eval('UI.tab="today"; render()');

 /* ---- 8. tour ---- */
 w.eval('S.settings.tourDone=false; tourStart()'); await sleep(200);
 ok('tour opens on step 1', /1 of 8/.test(d.getElementById('tour').textContent));
 for (let i = 0; i < 7; i++) d.querySelector('[data-tour="next"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 ok('every step finds its spot', /8 of 8/.test(d.getElementById('tour').textContent));
 d.querySelector('[data-tour="next"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 ok('done: closed and remembered', !d.getElementById('tour').textContent && w.eval('S.settings.tourDone') === true);
 w.eval('UI.tab="settings"; render()'); ok('replay from Settings', !!d.querySelector('[data-a="tour"]'));

 /* ---- 9. workout rules: one press, balanced pulls ---- */
 const rules = w.eval(`(()=>{ const out=[]; const keep=JSON.stringify(P());
   for (let i=0;i<60;i++){ const sp=['ul4','pplul5','ularms5','ullegs5','full3','full2','auto'][i%7];
     Object.assign(P(),{split:sp, days:sp==='auto'?2+i%5:SPLIT_PRESETS.find(x=>x.id===sp).d.length, minutes:[45,60,75,90][i%4], maxEx:[0,0,4,5][i%4], exp:['beginner','intermediate','advanced'][i%3]});
     P().weekdays=[...AUTO[P().days]]; buildProgram();
     S.program.workouts.forEach(x=>{ const pr=x.slots.filter(s=>isPress(s.ex)).length;
       if (['upper','full'].includes(x.k) && pr>1) out.push(i+' '+x.name+' '+pr+' presses');
       if (x.k==='upper' && x.slots.some(s=>isVPull(s.ex)) && !x.slots.some(s=>MG(s.ex)==='upperback')) out.push(i+' '+x.name+' pulldown without a row');
       if (['upper','full'].includes(x.k) && pr && !x.slots.some(s=>['upperback','lats'].includes(MG(s.ex)))) out.push(i+' '+x.name+' press without a pull'); }); }
   Object.assign(P(), JSON.parse(keep)); buildProgram(); return out.join(', '); })()`);
 ok('60 plans: one chest press per upper/full day, every pulldown has a row '+rules, !rules);
 ok('upper days prefer overhead triceps', w.eval(`SUB_PICK.triceps[0]==='oh_cable_ext' && TPL.UA.s.some(x=>x[0]==='tri')`));

 /* ---- 10. split vs. how often you really train ---- */
 w.eval(`(()=>{ Object.assign(P(),{split:'pplul5',days:5,weekdays:[1,2,3,5,6],autoDays:false,maxEx:0}); buildProgram();
   const base=JSON.parse(JSON.stringify(S.sessions[0])); S.sessions=[]; for(let i=0;i<14;i++){ const s=JSON.parse(JSON.stringify(base)); s.id='h'+i; s.date=dkey(addDays(new Date(), -Math.round(i*27/13))); s.t=parseKey(s.date).getTime(); S.sessions.push(s);} 
   S.sessions.push(Object.assign(JSON.parse(JSON.stringify(base)),{id:'old',date:dkey(addDays(new Date(),-40))})); S.sessions.sort((a,b)=>a.date<b.date?1:-1); UI.tab='plan'; render(); })()`);
 ok('14 workouts in 4 weeks on a 5-day plan: Plan says so ('+w.eval('realDays()')+'/week)', !!d.querySelector('[data-a="driftfix"]'));
 click('[data-a="driftfix"]');
 ok('one tap: '+w.eval('P().days')+' days on '+w.eval('JSON.stringify(P().weekdays)'), w.eval('P().days')===3 || w.eval('P().days')===4);
 ok('kept your own days', w.eval('P().weekdays.every(d=>[1,2,3,5,6].includes(d))'));
 ok('card gone', !d.querySelector('[data-a="driftfix"]'));

 /* ---- 11. Gemini review fixes ---- */
 w.eval("P().goal='fatloss'");
 ok('fat loss: compounds keep 90 s rest or more', w.eval("restFor(EXM.bb_bench,'main')") >= 90 && w.eval("restFor(EXM.cable_lat_raise,'acc')") < 90);
 w.eval("P().goal='muscle'");
 ok('only one chest day: two presses allowed', w.eval("pressCap({k:'upper',_chestDays:1})") === 2 && w.eval("pressCap({k:'upper',_chestDays:2})") === 1);
 ok('at most 6 exercises by default', w.eval("S.program.workouts.every(x=>x.slots.length<=6)"));
 const prog = w.eval(`(()=>{ const id='bb_bench', mk=(r,days)=>({id:'p'+days, date:dkey(addDays(new Date(),-days)), t:Date.now()-days*864e5, name:'x', ex:[{ex:id, rep:[6,10], sets:[{w:'60',r:String(r),done:true}]}]});
   const keep=S.sessions, ls=S.lastSets[id]; S.sessions=[mk(3,2), mk(8,5)]; S.lastSets[id]=[{w:'60',r:'3'}];
   const one=target(id,0,[6,10]); S.sessions=[mk(3,2), mk(5,5)]; const two=target(id,0,[6,10]);
   const lc=S.lastSets.cable_lat_raise; S.lastSets.cable_lat_raise=[{w:'10',r:'15'}]; const big=target('cable_lat_raise',0,[10,15]); if (lc) S.lastSets.cable_lat_raise=lc; else delete S.lastSets.cable_lat_raise;
   S.sessions=keep; if (ls) S.lastSets[id]=ls; else delete S.lastSets[id];
   return JSON.stringify([one.w, two.w, big.msg]); })()`);
 const pr = JSON.parse(prog);
 ok('one bad workout: same weight '+pr[0], +pr[0] === 60);
 ok('two bad workouts in a row: lighter '+pr[1], +pr[1] < 60);
 ok('big jump asks for 2 extra reps: '+pr[2], /17 reps/.test(pr[2]) || /more weight|earned/.test(pr[2]));

 /* ---- 12. change today's workout from the home screen ---- */
 w.eval("S.active=null; UI.sheet=null; UI.tab='today'; UI.heroOpen=true; P().weekdays=[0,1,2,3,4,5,6]; render()");
 const firstEx = w.eval("S.program.workouts[S.program.next].slots[0].ex");
 click('.h3-list .trow'); ok('tap an exercise on Today: its menu opens', w.eval("UI.sheet&&UI.sheet.type")==='slotmenu');
 click('[data-a="pswapdo"]'); ok('swap sheet offers "never again"', !!d.querySelector('[data-a="swapnever"]'));
 click('[data-a="swapnever"]'); const pick = d.querySelector('[data-a="swappick"]'); const newEx = pick.dataset.id; click('[data-a="swappick"]');
 if (w.eval("UI.sheet&&UI.sheet.type")==='swapwarn') click('[data-a="swapconfirm"]');
 ok('swapped for good: gone from every workout', w.eval(`S.program.workouts.every(x=>!x.slots.some(s=>s.ex==="${firstEx}"))`));
 ok('in the never list, new one is a favourite', w.eval(`P().avoid.includes("${firstEx}") && P().fav.includes("${newEx}")`));
 w.eval('buildProgram()'); ok('stays gone after a rebuild', w.eval(`S.program.workouts.every(x=>!x.slots.some(s=>s.ex==="${firstEx}"))`));
 w.eval("UI.heroOpen=true; render()"); const n0x = w.eval("S.program.workouts[S.program.next].slots.length");
 click('.h3-list .trow'); click('[data-a="premove"]'); click('[data-a="sok"]');
 ok('remove from Today without starting', w.eval("S.program.workouts[S.program.next].slots.length") === n0x - 1);

 /* ---- 13. focus mode tools ---- */
 w.eval("S.active=null; closeSheet(); look().workout='focus'; UI.wOverview=false; startWorkout(0); S.active.wuPast=true; render(); UI.tab='today'; render()");
 ok('focus mode: − Set, + Set, Remove exercise', ['fmrmset','addset','exskip'].every(k=>!!d.querySelector('.fm [data-a="'+k+'"]')));
 const n1 = w.eval('S.active.ex[0].sets.length'); click('.fm [data-a="fmrmset"]');
 ok('− Set removes one', w.eval('S.active.ex[0].sets.length') === n1 - 1);
 const e1 = w.eval('S.active.ex.length'); click('.fm [data-a="exskip"]'); click('[data-a="sok"]');
 ok('Remove exercise takes it out of today', w.eval('S.active.ex.length') === e1 - 1);
 const total = () => w.eval('S.active.ex.reduce((n,x)=>n+x.sets.length,0)'); const t0 = total();
 click('.fm [data-a="wkmenu"]'); click('[data-a="dltoday"][data-v="1"]');
 ok('deload today: about half the sets '+t0+' → '+total(), total() < t0 && w.eval('S.active.deload===true'));
 ok('deload today: lighter targets', w.eval('setTarget(S.active.ex[0],0).st') === 'deload' || w.eval('isDeload()'));
 click('.fm [data-a="wkmenu"]'); click('[data-a="dltoday"][data-v="0"]');
 ok('and back to normal', total() === t0 && !w.eval('S.active.deload'));
 w.eval('S.active=null; S.flow=null; save(); render()');

 /* ---- 14. gym visit ---- */
 let visit = '', ended = 0;
 w.Android = {geoVisit:()=>visit, geoVisitStart:id=>{ visit = id+'|'+(Date.now()-42*60e3); }, geoVisitEnd:()=>{ const t=+visit.split('|')[1]; visit=''; ended++; return String(Date.now()-t); }, geoStatus:()=>'bg', geoHere:()=>{}, geoSet:()=>{}, geoTake:()=>'', geoLast:()=>'', hcStatus:()=>'denied', stepsStatus:()=>'denied'};
 w.eval(`gymsInit(); S.settings.geo=true; S.gyms[0].lat=52.37; S.gyms[0].lng=4.89;`);
 w.eval('UI.geoCheck=true; onGeoHere(52.3701, 4.8901, 20)');
 ok('at the gym when you open Spotter: visit starts', visit.startsWith(w.eval('S.gyms[0].id')));
 w.eval("UI.tab='today'; render()"); const vb = d.querySelector('.visit3');
 ok('Today shows the gym timer: '+(vb&&vb.textContent), vb && /42 min/.test(vb.textContent));
 click('[data-a="visitend"]'); ok('I’m done ends it', ended === 1 && !d.querySelector('.visit3'));
 w.eval('UI.geoCheck=true; onGeoHere(52.3701, 4.8901, 20)'); w.eval('geoChecked=0; UI.geoCheck=true; onGeoHere(52.40, 4.95, 20)');
 ok('left the gym: visit ends on its own', ended === 2 && visit === '');
 delete w.Android; w.eval('S.settings.geo=false');

 /* ---- 15. your year ---- */
 w.eval("UI.tab='profile'; render()");
 ok('Profile shows 12 months', d.querySelectorAll('.yg-card .yg-m').length === 12);
 ok('lit squares = days trained this year', d.querySelectorAll('.yg-card .yg-d i.on').length === w.eval(`new Set(S.sessions.filter(s=>s.date.startsWith(String(new Date().getFullYear()))).map(s=>s.date)).size`));
 w.eval("UI.rcTab='year'; ACT.recaps({dataset:{v:'year'}})"); ok('yearly recap uses the same picture', !!d.querySelector('.yg') && !d.querySelector('.rc-heat'));
 w.eval("UI.tab='today'; render()");

 ok('no errors '+JSON.stringify(errs), !errs.length); console.log(fails? fails+' FAILED':'ALL PASS');
} catch(e){ console.log('CRASH', e.stack); } process.exit(0); })();
