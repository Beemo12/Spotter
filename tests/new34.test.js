// 3.4: muscle feel ratings, famous programs, extra day, Health Connect bridge.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try { const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 await sleep(400); for(let i=0;i<9;i++) click('[data-a="wznext"]'); w.eval('S.settings.seenNew="9.9.9"; save()');
 const doAll='S.active.ex.forEach(x=>x.sets.forEach(s=>{s.done=true;s.w="40";s.r="10"}))';

 /* ---- 1. how each muscle felt ---- */
 w.eval(`startWorkout(0); ${doAll}; finishWorkout()`);
 ok('summary asks per muscle', d.querySelectorAll('[data-a="feelset"]').length >= 6);
 ok('old whole-workout rating is gone', !d.querySelector('[data-a="fbrate"]'));
 ok('exercise like/dislike chips stay', !!d.querySelector('[data-a="fbex"]'));
 const g = d.querySelector('[data-a="feelset"]').dataset.g;
 const sum = () => w.eval(`(()=>{const f=planFrac(S.program.workouts);return feelParts("${g}").reduce((a,p)=>a+f[p],0)})()`);
 const s0 = sum();
 click(`[data-a="feelset"][data-g="${g}"][data-v="easy"]`);
 const s1 = sum(); ok(`Easy adds sets for ${g}: ${s0} → ${s1}`, s1 > s0);
 ok('note says what changed', /set/.test(d.querySelector('.fbbox').textContent));
 click(`[data-a="feelset"][data-g="${g}"][data-v="hard"]`);
 const s2 = sum(); ok(`Too much takes sets away: ${s2} < ${s0}`, s2 < s0);
 click(`[data-a="feelset"][data-g="${g}"][data-v="hard"]`); // tap again: undo
 ok('tapping again undoes it', sum() === s0);
 // safety: many Easy ratings never pass the weekly max or the per-workout limits
 w.eval(`closeSheet(); for(let i=0;i<8;i++){ startWorkout(S.program.next); ${doAll}; finishWorkout(); const s=S.sessions[0]; s.fb={mus:{}}; feelGroups(s).forEach(x=>s.fb.mus[x]='easy'); closeSheet(); } buildProgram();`);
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
 w.eval(`startWorkout(1); ${doAll}; finishWorkout()`);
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
 w.eval(`closeSheet(); startWorkout(0); ${doAll}; finishWorkout(); closeSheet()`);
 ok('finishing a workout sends it', sent.length === 2 && sent[1].length === 1);
 w.eval('openSheet({type:"health"})'); click('[data-a="hctoggle"]');
 w.eval(`startWorkout(0); ${doAll}; finishWorkout(); closeSheet()`);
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

 ok('no errors '+JSON.stringify(errs), !errs.length); console.log(fails? fails+' FAILED':'ALL PASS');
} catch(e){ console.log('CRASH', e.stack); } process.exit(0); })();
