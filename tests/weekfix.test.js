// Missed a day: Spotter re-plans the rest of the week. Runs on a fake Thursday.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8');
let NOW = new Date(2026,11,10,12,0).getTime(); // Thursday 10 Dec 2026
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try {
 const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true, beforeParse(win){
   const RD = win.Date, START = RD.now(); class FD extends RD { constructor(...a){ if(!a.length) super(NOW + (RD.now()-START)); else super(...a); } static now(){ return NOW + (RD.now()-START); } }; win.Date = FD; }});
 const w=dom.window,d=w.document; w.scrollTo=()=>{}; const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 await sleep(400); w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) click('[data-a="wznext"]');
 w.eval(`S.settings.tourDone=true; S.settings.seenNew=WHATSNEW.v; closeSheet(); Object.assign(P(),{split:'ppl3',days:3,weekdays:[1,3,5],minutes:75}); buildProgram(); S.program.built=Date.now()-14*864e5; S.program.next=0; S.sessions=[];`);
 // Thursday, Monday and Wednesday missed, only Friday left
 ok('2 missed, 1 day left', w.eval('JSON.stringify([weekInfo().missed, weekInfo().remaining.length])') === '[2,1]');
 const fx = w.eval('JSON.stringify(bestWeekFix())'); ok('a re-plan is found', fx !== 'null');
 w.eval('UI.tab="today"; render()');
 ok('Today explains it', /Missed a day\? No problem/.test(d.body.textContent));
 const wf = w.eval('JSON.stringify(S.weekFix.pairs)'); ok('the plan is changed for this week '+wf, wf === '[[0,1]]');
 ok('Friday’s workout is the combined one: '+w.eval('wTitle(S.program.workouts[0])'), / \+ /.test(w.eval('wTitle(S.program.workouts[0])')));
 const big = w.eval('(()=>{ const x=S.program.workouts[0]; return [x.slots.length, wTotal(x), estMin(x), sessMax(x), x.slots.filter(s=>isPress(s.ex)).length]; })()');
 ok('combined workout stays within limits '+JSON.stringify(big), big[0] <= 6 && big[1] <= big[3] && big[2] <= 85 && big[4] <= 1);
 click('[data-a="wfixok"]'); ok('Sounds good hides the card', !d.querySelector('.wfix'));
 // do it on Friday
 NOW += 864e5;
 w.eval('startWorkout(S.program.next); S.active.ex.forEach(x=>x.sets.forEach(s=>{s.done=true;s.w="40";s.r="10"})); finishWorkout(); closeSheet()');
 ok('after it, the plan moves past both workouts (next: '+w.eval('wTitle(S.program.workouts[S.program.next])')+')', w.eval('S.program.next') === 2);
 ok('and the normal workouts are back', !w.eval('S.program.workouts.some(x=>x.catchup)'));
 ok('no second re-plan this week', w.eval('bestWeekFix()===null || S.weekFix.done===true'));
 // next week: back to normal
 NOW += 3 * 864e5; w.eval('render()');
 ok('next week the fix is gone', !w.eval('S.weekFix'));
 // undo
 NOW = new Date(2026,11,17,12,0).getTime(); w.eval('S.sessions=[]; S.weekFix=null; S.weekFixOff=null; S.program.next=0; S.program.built=Date.now()-14*864e5; UI.tab="today"; render()');
 ok('missed again: card shows', !!d.querySelector('.wfix'));
 click('[data-a="wfixundo"]');
 ok('Keep my plan undoes it', !w.eval('S.weekFix') && !w.eval('S.program.workouts.some(x=>x.catchup)') && !d.querySelector('.wfix'));
 // nothing to do when you didn't miss anything
 w.eval('S.weekFixOff=null; S.sessions=[{id:"a",date:"2026-12-14",name:"x",wi:0,ex:[]},{id:"b",date:"2026-12-16",name:"x",wi:1,ex:[]}]; S.program.next=2; S.weekFix=null');
 ok('no missed days: nothing changes', w.eval('bestWeekFix()') === null);
 // a full split audit: the re-plan never breaks the limits
 const bad = w.eval(`(()=>{ const out=[]; for (const sp of ['pplul5','ul4','full3','ppl3','ularms5','ullegs5','full2','ppl6']){ const days=SPLIT_PRESETS.find(x=>x.id===sp).d.length;
   Object.assign(P(),{split:sp,days,weekdays:[...AUTO[days]]}); S.weekFix=null; S.weekFixOff=null; buildProgram(); S.program.built=Date.now()-14*864e5; S.program.next=0; S.sessions=[];
   const fx=bestWeekFix(); if (fx) fx.days.forEach(x=>{ if (wTotal(x.w)>sessMax(x.w) || x.w.slots.length>7) out.push(sp+' too big'); }); } return out.join(', '); })()`);
 ok('8 splits: re-plans stay within limits '+bad, !bad);
 // Skip today: Thursday is a gym day, skip it, Friday gets a combined workout
 NOW = new Date(2026,11,24,12,0).getTime(); // Thursday 24 Dec
 w.eval(`S.sessions=[{id:'m',date:'2026-12-21',name:'x',wi:0,ex:[]}]; S.weekFix=null; S.weekFixOff=null; S.skipDay=null; Object.assign(P(),{split:'ppl3',days:3,weekdays:[1,4,5]}); buildProgram(); S.program.built=Date.now()-14*864e5; S.program.next=1; UI.tab='today'; render()`);
 ok('Today has Skip today', !!d.querySelector('[data-a="skipday"]'));
 click('[data-a="skipday"]'); click('[data-a="sok"]');
 ok('skipped: the card says so', /Skipped today/.test(d.querySelector('.h3').textContent));
 ok('and the week is re-planned: Friday gets '+w.eval('S.weekFix && wTitle(S.program.workouts[S.weekFix.pairs[0][0]])'), w.eval('!!(S.weekFix && S.weekFix.pairs && S.weekFix.pairs.length)'));
 click('[data-a="unskip"]'); ok('Undo skip brings today back', !!d.querySelector('[data-a="skipday"]') && !w.eval('S.weekFix'));
 ok('no errors '+JSON.stringify(errs), !errs.length); console.log(fails? fails+' FAILED':'ALL PASS');
} catch(e){ console.log('CRASH', e.stack); } process.exit(0); })();
