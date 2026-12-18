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
on('exmenu.rows', ei => { const x = S.active && S.active.ex[ei], e = x && EXM[x.ex]; if (!e || isBW(e)) return '';
  return `<div class="tog"><span>Pyramid sets<small>Heavier with fewer reps every set</small></span>${sw(isPyr(e.id), 'pyrtog', `data-id="${e.id}"`)}</div>`; });
ACT.pyrtog = t => { const id = t.dataset.id; S.pyramid = S.pyramid || {}; if (S.pyramid[id]) delete S.pyramid[id]; else S.pyramid[id] = true; save(); renderSheet(); render(); toast(S.pyramid[id] ? 'Pyramid sets on' : 'Pyramid sets off'); };

/* ---------- reps in reserve (optional) ----------
   How many more reps you could have done. Spotter's targets aim for 1–2 left; logging it shows
   whether you're really training hard enough, and it's saved with your workout. */
const rirOn = () => !!S.settings.rir;
on('focus.beforeLog', (ei, si) => { if (!rirOn()) return '';
  const st = S.active.ex[ei].sets[si]; if (kindOf(st) === 'warm') return '';
  return `<div class="fm-rir"><span class="small muted">Reps left in the tank</span><div class="chips">${[0, 1, 2, 3, 4].map(v => `<button class="chip" aria-pressed="${st.rir === v}" data-a="rirset" data-e="${ei}" data-s="${si}" data-v="${v}">${v === 4 ? '4+' : v}</button>`).join('')}</div></div>`; });
ACT.rirset = t => { const st = S.active.ex[+t.dataset.e].sets[+t.dataset.s], v = +t.dataset.v; st.rir = st.rir === v ? undefined : v; save(); render(); };
// reps left (rir) are saved with each set by finishWorkout
{ const base = setsText; setsText = (e, sets) => rirOn() && sets.some(s => s.rir != null) ? sets.map(s => base(e, [s]) + (s.rir != null ? ` @${s.rir}` : '')).join(', ') : base(e, sets); }
ACT.rirtog = () => { S.settings.rir = !rirOn(); save(); keepScroll(() => {}); };
// the + buttons for rest-pause
