const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try { const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true}); const w=dom.window,d=w.document; w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=function(){};
 const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 await sleep(400); w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) d.querySelector('[data-a="wznext"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true})); w.eval('S.settings.seenNew="9"; save()');
 ok('179 exercises: '+w.eval('EXL.length'), w.eval('EXL.length')===179);
 const bad=w.eval(`JSON.stringify(EXL.filter(e=>(!MNAME[e.m]&&!["traps","adductors"].includes(e.m))||!EQN[e.eq]||!TGT[e.id]||!SUBN[TGT[e.id].p]).map(e=>e.id))`); ok('every exercise has a known muscle, equipment and part '+bad, bad==='[]');
 // open learn page + swap list for each new exercise
 const ids=JSON.parse(w.eval(`JSON.stringify(EXL.slice(93).map(e=>e.id))`));
 for(const id of ids){ w.eval(`UI.tab="learn"; openSheet({type:"learn", id:"${id}"}); closeSheet(); altsFor("${id}","x")`); }
 w.eval('UI.tab="lib"; render()'); ok('library lists them', /Single-arm cable pushdown/.test(d.querySelector('#view').textContent));
 ok('swap options for rope pushdown include single-arm', w.eval('altsFor("rope_pushdown","tri2").includes("single_pushdown")'));
 ok('swap options for cable curl include single-arm', w.eval('altsFor("cable_curl","bi").includes("single_cable_curl")'));
 ok('no errors '+JSON.stringify(errs), !errs.length); console.log(fails? fails+' FAILED':'ALL PASS');
} catch(e){ console.log('CRASH', e.stack); } process.exit(0); })();
