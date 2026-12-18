const {JSDOM}=require('jsdom'); const fs=require('fs');
const w=new JSDOM(fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'),{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}).window; w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=function(){};
const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
setTimeout(()=>{ try{ w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) w.document.querySelector('[data-a="wznext"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 for (const u of ['kg','lb']) { w.eval(`S.settings.unit="${u}"`);
  for (const t of ['today','plan','progress','profile','more','look','settings','lib','supps','food','learn','notes','profileedit']) w.eval(`UI.tab="${t}"; render()`);
  for (const pt of ['overview','lifts','body','history']) w.eval(`UI.tab="progress"; UI.ptab="${pt}"; render()`);
  for (const lay of ['focus','list']) { w.eval(`look().workout="${lay}"; startWorkout(S.program.next); S.active.ex.forEach(x=>x.sets.forEach(s=>{s.done=true;s.w=s.w||"20";s.r=s.r||"10"})); finishWorkout(); closeSheet()`); }
 }
 w.eval('S.settings.unit="kg"; buildProgram(); UI.tab="plan"; render(); ACT.plansize(); closeSheet()');
 console.log('sessions', w.eval('S.sessions.length'), '| records', w.eval('prEvents().length'), '| errors', errs);
 } catch(e){ console.log('FAIL', e.message, errs); } process.exit(0);},400);
