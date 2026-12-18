// Builds the plan for many profiles and checks every rule.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ try { const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 await sleep(400); w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) d.querySelector('[data-a="wznext"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
 const res=JSON.parse(w.eval(`(() => {
  const out=[]; const p=P(); const save0=JSON.stringify(p);
  const exps=['beginner','intermediate','advanced'], goals=['muscle','strength','fatloss'], mins=[45,60,75,90], focuses=[[],['arms'],['glutes'],['chest','back'],['shoulders']], maxExs=[0,4,6], setsModes=['auto',3];
  const gyms={full:defaultEquip(), dbonly:Object.fromEntries(EQL.map(([k])=>[k,k==='db'||k==='pullbar'])), nobb:Object.assign(defaultEquip(),{bb:false,smith:false})};
  let n=0;
  for (const sp of SPLIT_PRESETS) for (const exp of exps) for (const goal of goals) for (const minutes of mins) for (const focus of focuses) for (const maxEx of maxExs) for (const setsMode of setsModes) for (const [gk,eq] of Object.entries(gyms)) {
    if (Math.random() > 0.06) continue; // sample
    Object.assign(p,{exp,goal,minutes,focus,maxEx,setsMode,equip:eq,split:sp.id,days:sp.d.length});
    let ws; try { ws=splitWorkouts(sp.d).map(([k,nm],i)=>buildWorkout(k,nm,i)); balanceWeek(ws); } catch(e){ out.push({sp:sp.id,err:String(e)}); continue; }
    n++;
    const f=planFrac(ws), issues=[];
    WEEK_GROUPS.forEach(g=>{ if (f[g] < partMin(g)-0.01) issues.push('LOW '+g+' '+f[g]+'<'+partMin(g)); if (f[g] > partMax(g)+0.01) issues.push('HIGH '+g+' '+f[g]+'>'+partMax(g)); });
    ws.forEach(wk=>{
      const lim = maxEx || autoMaxEx(wk.k);
      if (wk.slots.length > lim) issues.push('EX '+wk.name+' '+wk.slots.length);
      if (setsMode==='auto' && wTotal(wk) > sessMax(wk)) issues.push('TOT '+wk.name+' '+wTotal(wk));
      if (estMin(wk) > minutes + 3) issues.push('TIME '+wk.name+' '+estMin(wk)+'>'+minutes);
      [...new Set(wk.slots.map(sl=>SESS_G(MG(sl.ex))))].forEach(sg=>{ if (sgSets(wk,sg) > sessCap(ws,sg)) issues.push('CAP '+wk.name+' '+sg+' '+sgSets(wk,sg)); });
      wk.slots.forEach(sl=>{ if (!okEx(EXM[sl.ex])) issues.push('EQUIP '+sl.ex); if (sl.sets<1||sl.sets>5) issues.push('SETS '+sl.ex+' '+sl.sets); });
      if (!wk.slots.length) issues.push('EMPTY '+wk.name);
    });
    if (issues.length) out.push({sp:sp.id,exp,goal,minutes,focus:focus.join('+'),maxEx,setsMode,gym:gk,issues});
  }
  Object.assign(p, JSON.parse(save0));
  return JSON.stringify({n,out});
 })()`));
 console.log('plans checked:', res.n, '| with issues:', res.out.length);
 const cnt={}; res.out.forEach(o=>(o.issues||[o.err]).forEach(i=>{ const k=i.split(' ').slice(0,2).join(' '); cnt[k]=(cnt[k]||0)+1; }));
 console.log(Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,30).map(([k,v])=>v+'  '+k).join('\n'));
 fs.writeFileSync('/tmp/audit.json', JSON.stringify(res.out,null,1));
 console.log('errors', errs);
} catch(e){ console.log('CRASH', e.stack); } process.exit(0); })();
