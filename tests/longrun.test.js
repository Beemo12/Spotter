// Follow the plan for 12 weeks and look for anything odd.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 await sleep(400); w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) d.querySelector('[data-a="wznext"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 const r=JSON.parse(w.eval(`(() => {
   S.settings.seenNew='9'; Object.assign(P(),{exp:'intermediate',days:4,minutes:75,split:'auto'}); buildProgram();
   const issues=[], jumps=[]; const prevW={}; let n=0;
   for (let wk=0; wk<12; wk++) for (let k=0;k<4;k++){
     startWorkout(S.program.next);
     S.active.ex.forEach(x => x.sets.forEach((s,i) => { if (!isWorkSet(s)) return; const t=setTarget(x,i);
       if (t.w==null || isNaN(num(t.w)) || (t.r!=null && isNaN(num(t.r)))) issues.push('bad target '+x.ex+' '+JSON.stringify(t));
       s.w=String(t.w ?? 0); s.r=String((t.r || x.rep[0]) + ((wk+i)%3===0?1:0)); s.done=true; }));
     S.active.ex.forEach(x => { const t=setTarget(x,0); if (prevW[x.ex] && num(t.w)>0 && prevW[x.ex]>0){ const j=num(t.w)/prevW[x.ex]-1; if (j>0.15) jumps.push(x.ex+' '+prevW[x.ex]+'→'+t.w); } prevW[x.ex]=num(t.w); });
     const d=addDays(new Date(), -(84 - wk*7 - k*2)); finishWorkout(); if (UI.sheet) closeSheet(); S.sessions[0].date=dkey(d); S.sessions[0].t=d.getTime(); n++;
   }
   const f=planFrac(S.program.workouts);
   return JSON.stringify({n, issues:issues.slice(0,5), jumps:jumps.slice(0,8), nJumps:jumps.length, low:WEEK_GROUPS.filter(g=>f[g]<partMin(g)), deload:!!deloadDue(), over:!!overreaching(), sample:S.program.workouts[0].slots.map(s=>s.ex+':'+setTarget({ex:s.ex,rep:s.rep,sets:Array(s.sets).fill({})},0).w).join(' ')});
 })()`));
 console.log(JSON.stringify(r,null,1)); console.log('errors',errs); process.exit(0); })();
