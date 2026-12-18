const {JSDOM}=require('jsdom'); const fs=require('fs');
const html=fs.readFileSync(process.env.SPOTTER_HTML || __dirname + '/../dist/index.html','utf8'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0; const ok=(n,v)=>{ if(!v) fails++; console.log((v?'PASS ':'FAIL ')+n); };
(async()=>{ try {
 const calls=[]; let status='none', last='', take='';
 const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://example.test/',pretendToBeVisual:true, beforeParse(w){ w.Android={geoSet:j=>calls.push(['set',j]), geoStatus:()=>status, geoAsk:()=>{calls.push(['ask']); status='fg'; setTimeout(()=>w.onGeoPerm('fg'),10);}, geoAskBackground:()=>{calls.push(['bg']); status='bg'; setTimeout(()=>w.onGeoPerm('bg'),10);}, geoHere:()=>setTimeout(()=>w.onGeoHere(52.37,4.89,18),10), geoLast:()=>last, geoTake:()=>{const t=take; take=''; return t;}, askNotify(){}, setBars(){}, isDark:()=>false, keepAwake(){}, setSecure(){}, saveBackup(){} }; }});
 const w=dom.window,d=w.document; w.scrollTo=()=>{}; const errs=[]; w.addEventListener('error',e=>errs.push(e.message));
 const click=sel=>{const el=d.querySelector(sel);if(!el)throw new Error('missing '+sel);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
 await sleep(500); w.eval("UI.wiz&&Object.assign(UI.wiz.d,{age:25,height:178,weight:75,sex:\'m\'})"); for(let i=0;i<10;i++) click('[data-a="wznext"]'); w.eval('S.settings.seenNew="9"; save()');
 w.eval('ACT.menu(); UI.tab="xtras"; render()'); ok('switch shows in Settings › Extras', !!d.querySelector('[data-a="extra"][data-k="geo"]'));
 click('[data-a="extra"][data-k="geo"]'); ok('explains first', /stay on this phone/.test(d.querySelector('#sheetroot').textContent));
 click('[data-a="geostart"]'); await sleep(50); ok('asks all the time next', /Allow all the time/.test(d.querySelector('#sheetroot').textContent));
 click('[data-a="geobg"]'); await sleep(50); ok('turned on', w.eval('S.settings.geo')===true);
 w.eval('ACT.gyms()'); click('[data-a="geohere"]'); await sleep(50); ok('location saved', w.eval('curGym().lat')===52.37);
 const lastSet=JSON.parse(calls.filter(c=>c[0]==='set').pop()[1]); ok('sent gyms to Android: '+JSON.stringify(lastSet), lastSet.on && lastSet.gyms.length===1 && lastSet.next);
 // second gym, arrive there
 w.eval('S.gyms.push({id:"g2",name:"SportCity",...gymSnap(),lat:52.1,lng:4.3}); save()');
 w.onGeo('enter:g2'); ok('arrival switches gym', w.eval('curGym().name')==='SportCity');
 last='g1|'+Date.now(); w.eval('geoAutoGym()'); ok('opening the app near Basic gym switches back', w.eval('curGym().id')==='g1');
 w.eval('startWorkout(S.program.next); save()'); const st2=JSON.parse(calls.filter(c=>c[0]==='set').pop()[1]); ok('Android knows a workout is open', st2.active===true);
 ok('no errors '+JSON.stringify(errs), !errs.length); console.log(fails? fails+' FAILED':'ALL PASS');
} catch(e){ console.log('CRASH', e.stack); } process.exit(0); })();
