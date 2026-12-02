'use strict';
/* =====================================================================
   More ways to train: rest-pause sets, pyramid sets, and (optional)
   logging how many reps you had left in the tank (RIR).
   ===================================================================== */

/* ---------- rest-pause ----------
   Straight after a working set: rest about 15 seconds, then as many reps as you can with the same weight.
   Like drop sets, it doesn't change your progression. */
{ const base = setTarget; setTarget = (x, si) => {
    if (kindOf(x.sets[si]) !== 'rp') return base(x, si);
    const prev = x.sets.slice(0, si).reverse().find(s => kindOf(s) !== 'warm' && kindOf(s) !== 'rp');
    const pi = prev ? x.sets.indexOf(prev) : -1, w = prev ? (String(prev.w).trim() !== '' ? num(prev.w) : base(x, pi).w) : target(x.ex, 0, x.rep).w;
    return {w:isBW(EXM[x.ex]) ? 0 : w, r:null, st:'rp', msg:'Rest-pause: same weight after 15 seconds, as many reps as you can'};
  }; }
{ const base = setRest; setRest = (x, si) => { const nx = x.sets[si + 1]; return nx && !nx.done && kindOf(nx) === 'rp' ? 15 : kindOf(x.sets[si]) === 'rp' ? x.rest : base(x, si); }; }
{ const base = setTag; setTag = (ei, si) => kindOf(S.active.ex[ei].sets[si]) === 'rp' ? `${EXM[S.active.ex[ei].ex].n}, rest-pause set` : base(ei, si); }
{ const base = SHEETS.setkind; SHEETS.setkind = s => { const k = kindOf(S.active.ex[s.ei].sets[s.si]);
    const extra = [['drop', 'Drop set', 'About 20% lighter straight after a set, as many reps as you can. Doesn’t change your progress.'], ['rp', 'Rest-pause set', '15 seconds rest, then as many reps as you can with the same weight. Doesn’t change your progress.']]
      .filter(([v]) => !base(s).includes(`data-v="${v}"`)).map(([v, t, sub]) => `<button class="opt" aria-pressed="${k === v}" data-a="setkindset" data-v="${v}"><b>${t}</b><span>${sub}</span></button>`).join('');
    return base(s).replace(/(<\/button>)(?![\s\S]*<button class="opt")/, '$1' + extra); }; }
ACT.addrp = t => { const x = S.active.ex[+t.dataset.e]; let pos = -1; x.sets.forEach((s, i) => { if (isWorkSet(s)) pos = i; }); x.sets.splice(pos + 1, 0, {w:'', r:'', done:false, kind:'rp'}); save(); render(); toast('Rest-pause set added'); };
// straight into the rest-pause set after its working set: a 15 second rest, set by setRest above

/* ---------- pyramid sets ----------
   Turn it on per exercise: weight goes up and reps go down every set. Spotter shapes your first pyramid
   from your normal targets; after that, every set keeps progressing on its own as usual. */
const isPyr = id => !!(S.pyramid || {})[id];
const pyrShaped = id => { const l = S.lastSets[id] || []; return l.length > 1 && l.every((s, i) => !i || num(s.w) >= num(l[i - 1].w)) && num(l[l.length - 1].w) > num(l[0].w); };
{ const base = target; target = (id, i, rep) => {
    const t = base(id, i, rep); if (!isPyr(id) || pyrShaped(id) || !S.active) return t;
    const x = S.active.ex.find(y => y.ex === id), n = x ? workCount(x) : 3; if (n < 2 || !t.w) return t;
    const e = EXM[id], k = i / (n - 1), top = t.w; // the heaviest set is your normal target
    return {...t, w:roundTo(top * (0.85 + 0.15 * k), inc(e)), r:Math.round(rep[1] - (rep[1] - rep[0]) * k), rr:false, msg:`Pyramid: set ${i + 1} of ${n}, heavier with fewer reps each set`};
  }; }
{ const base = SHEETS.exmenu; SHEETS.exmenu = s => { const x = S.active && S.active.ex[s.ei], e = x && EXM[x.ex]; if (!e || isBW(e)) return base(s);
    const row = `<div class="tog"><span>Pyramid sets<small>Heavier with fewer reps every set</small></span>${sw(isPyr(e.id), 'pyrtog', `data-id="${e.id}"`)}</div>`;
    return base(s).replace('<button class="btn block mt" data-a="sclose">', row + '<button class="btn block mt" data-a="sclose">'); }; }
ACT.pyrtog = t => { const id = t.dataset.id; S.pyramid = S.pyramid || {}; if (S.pyramid[id]) delete S.pyramid[id]; else S.pyramid[id] = true; save(); renderSheet(); render(); toast(S.pyramid[id] ? 'Pyramid sets on' : 'Pyramid sets off'); };

/* ---------- reps in reserve (optional) ----------
   How many more reps you could have done. Spotter's targets aim for 1–2 left; logging it shows
   whether you're really training hard enough, and it's saved with your workout. */
const rirOn = () => !!S.settings.rir;
{ const base = vWorkoutFocus; vWorkoutFocus = (...a) => { const h = base(...a); if (!rirOn()) return h;
    const m = h.match(/<button class="fm-go" data-a="set" data-e="(\d+)" data-s="(\d+)"/); if (!m) return h;
    const st = S.active.ex[+m[1]].sets[+m[2]]; if (kindOf(st) === 'warm') return h;
    const chips = `<div class="fm-rir"><span class="small muted">Reps left in the tank</span><div class="chips">${[0, 1, 2, 3, 4].map(v => `<button class="chip" aria-pressed="${st.rir === v}" data-a="rirset" data-e="${m[1]}" data-s="${m[2]}" data-v="${v}">${v === 4 ? '4+' : v}</button>`).join('')}</div></div>`;
    return h.replace('<button class="fm-go"', chips + '<button class="fm-go"'); }; }
ACT.rirset = t => { const st = S.active.ex[+t.dataset.e].sets[+t.dataset.s], v = +t.dataset.v; st.rir = st.rir === v ? undefined : v; save(); render(); };
{ const base = finishWorkout; finishWorkout = () => {
    const a = S.active, rir = a ? a.ex.map(x => ({ex:x.ex, list:x.sets.filter(s => isWorkSet(s) && s.done).map(s => s.rir)})) : [];
    const n0 = S.sessions.length; base();
    if (S.sessions.length === n0 + 1) S.sessions[0].ex.forEach(x => { const r = rir.find(y => y.ex === x.ex); if (r) x.sets.forEach((st, i) => { if (r.list[i] != null) st.rir = r.list[i]; }); });
    if (S.sessions.length === n0 + 1) save();
  }; }
{ const base = setsText; setsText = (e, sets) => rirOn() && sets.some(s => s.rir != null) ? sets.map(s => base(e, [s]) + (s.rir != null ? ` @${s.rir}` : '')).join(', ') : base(e, sets); }
ACT.rirtog = () => { S.settings.rir = !rirOn(); save(); keepScroll(() => {}); };
{ const base = vSettings; vSettings = () => base().replace('<h2>Features</h2><div class="card">', `<h2>Features</h2><div class="card"><div class="tog"><span>Log reps left in the tank<small>After each set, tap how many more reps you could have done (RIR). 1–2 is the sweet spot.</small></span>${sw(rirOn(), 'rirtog')}</div>`); }
// the + buttons for rest-pause
{ const base = vWorkoutFocus; vWorkoutFocus = (...a) => base(...a).replace(/(<button class="pill3b" data-a="adddrop" data-e="(\d+)">\+ Drop set<\/button>)/, '$1<button class="pill3b" data-a="addrp" data-e="$2">+ Rest-pause</button>'); }
{ const base = vWorkoutList; vWorkoutList = (...a) => base(...a).replace(/(<button class="pill3b" data-a="adddrop" data-e="(\d+)">\+ Drop set<\/button>)/g, '$1<button class="pill3b" data-a="addrp" data-e="$2">+ Rest-pause</button>'); }
