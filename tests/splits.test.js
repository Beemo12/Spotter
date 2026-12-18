const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try {
 const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=function(){};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 await sleep(400); w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) click('[data-a="wznext"]');
 w.eval('S.settings.seenNew="3.0.0"; save()');
 // every preset × profile: caps hold
 const profs=[{exp:'beginner',goal:'muscle',minutes:60},{exp:'intermediate',goal:'muscle',minutes:75},{exp:'advanced',goal:'muscle',minutes:90},{exp:'intermediate',goal:'fatloss',minutes:45}];
 let bad=[]; const rows=[];
 for(const pr of profs){ w.eval(`Object.assign(P(),${JSON.stringify(pr)}); P().maxEx=0; P().setsMode='auto'`);
  const res=JSON.parse(w.eval(`JSON.stringify(SPLIT_PRESETS.map(x=>{ const ws=splitWorkouts(x.d).map(([k,n],i)=>buildWorkout(k,n,i)); balanceWeek(ws); const f=planFrac(ws);
    const capBad=ws.flatMap(w=>[...new Set(w.slots.map(sl=>SESS_G(MG(sl.ex))))].filter(sg=>sgSets(w,sg)>sessCap(ws,sg)).map(sg=>w.name+':'+sg+'='+sgSets(w,sg)));
    const tot=ws.map(w=>wTotal(w)); const over=WEEK_GROUPS.filter(g=>f[g]>partMax(g)+.01); const low=WEEK_GROUPS.filter(g=>f[g]<partMin(g)-.01);
    return {id:x.id,capBad,maxTot:Math.max(...tot),over,low}; }))`));
  res.forEach(r=>{ if(r.capBad.length||r.maxTot>25||r.over.length) bad.push(pr.exp+'/'+pr.goal+' '+r.id+' '+JSON.stringify(r)); rows.push(`${pr.exp[0]}${pr.goal[0]} ${r.id.padEnd(8)} max/wo ${r.maxTot}  low:${r.low.join(',')}`); });
 }
 console.log(rows.join('\n')); ok('no workout above its per-muscle or total cap, no part above max', !bad.length); if(bad.length) console.log(bad.slice(0,8).join('\n'));
 // auto picks
 w.eval(`Object.assign(P(),{exp:'intermediate',goal:'muscle',minutes:75,focus:[]})`);
 const picks={}; for(const n of [2,3,4,5,6]) picks[n]=w.eval(`bestSplit(${n}).id`); console.log('picks',JSON.stringify(picks));
 ok('4 days → upper/lower', picks[4]==='ul4'); ok('3 days → full body', picks[3]==='full3'); ok('6 days → a 2× split', ['ppl6','arnold6'].includes(picks[6]));
 w.eval(`P().focus=['arms']`); console.log('5 days arms focus →', w.eval('bestSplit(5).id'));
 w.eval(`P().focus=['glutes']`); console.log('5 days glutes focus →', w.eval('bestSplit(5).id'));
 w.eval(`P().focus=[]`);
 // UI: pick bro split
 w.eval('UI.tab="plan"; render()'); click('[data-a="split"]'); ok('split sheet opens', !!d.querySelector('.sp-auto'));
 click('[data-a="splitpick"][data-v="bro5"]'); await sleep(500);
 ok('bro split chosen: 5 days, '+w.eval('S.program.workouts.map(x=>wTitle(x)).join(", ")'), w.eval('P().days')===5 && /Chest/.test(w.eval('S.program.name+S.program.workouts.map(x=>wTitle(x)).join()')));
 ok('chest day ≤10 chest sets: '+w.eval('sgSets(S.program.workouts[0],"chest")'), w.eval('sgSets(S.program.workouts[0],"chest")')<=10);
 // custom
 click('[data-a="split"]'); click('[data-a="splitown"]'); click('[data-a="spadd"][data-v="push"]'); click('[data-a="spadd"][data-v="pull"]'); click('[data-a="spadd"][data-v="push"]'); click('[data-a="spadd"][data-v="legs"]');
 ok('custom note shows', /ideal range/.test(d.querySelector('.note').textContent)); console.log('  ', d.querySelector('.note').textContent);
 d.getElementById('spname').value='PPPL'; click('[data-a="spsave"]'); await sleep(500);
 ok('custom split used: '+w.eval('S.program.name')+' / '+w.eval('S.program.workouts.map(x=>x.name).join(", ")'), w.eval('S.program.name')==='PPPL' && w.eval('P().days')===4);
 click('[data-a="split"]'); click('[data-a="splitpick"][data-v="auto"]'); await sleep(500); ok('back to auto: '+w.eval('S.program.name'), w.eval('P().split')==='auto');
 w.eval('UI.tab="profileedit"; render()'); ok('profile settings shows split row', !!d.querySelector('#view [data-a="split"]'));
 w.eval('P().split="ppl"'); ok('old saved split still works: '+w.eval('currentSplit().id'), w.eval('currentSplit().id')==='ppl6');
 ok('no errors '+JSON.stringify(errs), !errs.length);
 console.log(fails? fails+' FAILED':'ALL PASS');
} catch(e){ console.log('CRASH', e.stack); } process.exit(0); })();
