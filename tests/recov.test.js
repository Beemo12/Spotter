const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try { const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 await sleep(400); w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) d.querySelector('[data-a="wznext"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 w.eval('S.settings.seenNew="3.0.0"; save()');
 ok('no warning on a fresh start', !w.eval('overreaching()'));
 // bench and squat going down
 w.eval(`const mk=(days,ex,wt)=>({id:'s'+days+ex, date:dkey(addDays(new Date(),-days)), name:'x', ex:[{ex, sets:[{w:wt,r:8,done:true},{w:wt,r:8,done:true}]}]});
   S.sessions=[]; [[20,100],[16,102],[12,104],[8,95],[4,94]].forEach(([dd,wt])=>{ S.sessions.unshift(mk(dd,'bb_bench',wt)); S.sessions.unshift(mk(dd,'bb_squat',wt+40)); }); save();`);
 ok('2 lifts going down → warning: '+w.eval('JSON.stringify((overreaching()||[]).map(x=>x.k))'), !!w.eval('overreaching()'));
 w.eval('UI.tab="today"; render()'); ok('card on Today', /could use a break/.test(d.querySelector('#view').textContent));
 w.eval('S.sessions=S.sessions.filter(s=>!/squat/.test(s.id)); save()'); ok('1 lift alone is not enough', !w.eval('overreaching()'));
 w.eval(`S.sleep=[0,1,2,3].map(i=>({d:dkey(addDays(new Date(),-i)),h:5})); save()`); ok('…plus poor sleep is', !!w.eval('overreaching()'));
 w.eval('S.deloadSnooze=dkey(addDays(new Date(),7)); save()'); ok('Not now hides it', !w.eval('overreaching()'));
 ok('no errors '+JSON.stringify(errs), !errs.length); console.log(fails? fails+' FAILED':'ALL PASS');
} catch(e){ console.log('CRASH', e.stack); } process.exit(0); })();
