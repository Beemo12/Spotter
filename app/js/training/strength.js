'use strict';
/* ---------- strength levels and XP ---------- */

const STD_BW = {pushup:[.64, 30], pullup:[1, 12], dip:[1, 15], back_ext:[.5, 20], hanging_knee:[.35, 15]};
const STD_AS = {assisted_pullup:'pullup', assisted_dip:'dip'};
const TIERS = [{n:'Iron', min:0, c:'#7A828C'}, {n:'Bronze', min:.6, c:'#B8733A'}, {n:'Silver', min:.9, c:'#B9C2CC'}, {n:'Gold', min:1.25, c:'#E3B21E'}, {n:'Diamond', min:1.6, c:'#46CBE0'}];
const BODY_M = ['chest','shoulders','back','biceps','triceps','core','quads','hamstrings','glutes','calves'];
const M_OF = m => ({traps:'shoulders', adductors:'quads'}[m] || m);
const LOWER = ['quads','hamstrings','glutes','calves'];
function effBW(){ const p = P(); const h = (p.height || 175) / 100; const cap = 27 * h * h; return p.weight <= cap ? p.weight : cap + .35 * (p.weight - cap); }
function ageF(a){ return a < 16 ? .75 : a < 18 ? .88 : a < 40 ? 1 : a < 50 ? .93 : a < 60 ? .85 : .75; }
function stdFor(id){
  const e = EXM[id], p = P(); if (!e) return null;
  const sexF = p.sex === 'f' ? (LOWER.includes(M_OF(e.m)) ? .7 : .55) : 1;
  if (STD[id]) return STD[id] * Math.pow(effBW() / 75, .67) * sexF * ageF(p.age);
  const b = STD_BW[id] || (STD_AS[id] && STD_BW[STD_AS[id]]);
  if (b) return p.weight * b[0] * (1 + b[1] / 30) * sexF * ageF(p.age);
  return null;
}
function liftScore(id, sets){
  const p = P(), b = STD_BW[id], as = STD_AS[id];
  return Math.max(0, ...sets.map(s => {
    const w = num(s.w), r = num(s.r); if (!r) return 0;
    if (b) return (p.weight * b[0] + w) * (1 + r / 30);
    if (as) return Math.max(0, p.weight * STD_BW[as][0] - w) * (1 + r / 30);
    return e1(w, r);
  }));
}
function tierOf(r){ let t = TIERS[0]; TIERS.forEach(x => { if (r >= x.min) t = x; }); return t; }
function strengthMap(){
  const best = {};
  S.sessions.forEach(s => s.ex.forEach(x => { if (!EXM[x.ex] || stdFor(x.ex) == null) return; const sc = liftScore(x.ex, x.sets); if (!best[x.ex] || sc > best[x.ex]) best[x.ex] = sc; }));
  const res = {}; BODY_M.forEach(m => res[m] = null);
  Object.entries(best).forEach(([id, sc]) => {
    const m = M_OF(EXM[id].m); if (!(m in res) || sc <= 0) return;
    const std = stdFor(id), ratio = sc / std;
    if (!res[m] || ratio > res[m].ratio) res[m] = {ratio, id, score:sc, std};
  });
  return res;
}
function totalXP(){
  let x = 0;
  S.sessions.forEach(s => { x += 50 + 10 * s.ex.reduce((a, e) => a + e.sets.length, 0) + 25 * (s.prs || 0); });
  return x + 5 * S.bw.length + 5 * (S.massageLog || []).length + (S.cardio || []).reduce((a, c) => a + 20 + Math.min(60, num(c.min)), 0) + 30 * (S.checkins || []).length;
}
function levelInfo(xp = totalXP()){ let lv = 1, need = 100, rest = xp; while (rest >= need){ rest -= need; lv++; need = 100 + (lv - 1) * 60; } return {lv, into:rest, need, xp}; }
const TITLES = [[1,'Rookie'],[3,'Gym regular'],[6,'Grinder'],[10,'Iron addict'],[15,'Beast'],[20,'Titan'],[30,'Legend']];
function titleOf(lv){ let t = TITLES[0][1]; TITLES.forEach(([l, n]) => { if (lv >= l) t = n; }); return t; }
function weighStreak(){
  const days = [...new Set(S.bw.map(b => b.d))].sort(); let best = 0, cur = 0;
  days.forEach((d, i) => { cur = i && dkey(addDays(parseKey(days[i-1]), 1)) === d ? cur + 1 : 1; best = Math.max(best, cur); });
  return best;
}
function perfectWeek(){
  const w = {}; S.sessions.forEach(s => { const d = parseKey(s.date); const k = dkey(addDays(d, -((d.getDay() + 6) % 7))); w[k] = (w[k] || 0) + 1; });
  return Object.values(w).some(c => c >= P().days);
}
function achievements(sm){
  const n = S.sessions.length, sets = S.sessions.reduce((a, s) => a + s.ex.reduce((b, e) => b + e.sets.length, 0), 0), prs = S.sessions.reduce((a, s) => a + (s.prs || 0), 0);
  const best = Math.max(-1, ...Object.values(sm).filter(Boolean).map(v => TIERS.indexOf(tierOf(v.ratio))));
  const allSilver = BODY_M.every(m => sm[m] && sm[m].ratio >= TIERS[2].min);
  return [
    ['First step','Finish your first workout', n >= 1], ['Regular','Finish 10 workouts', n >= 10], ['Dedicated','Finish 50 workouts', n >= 50], ['Centurion','Finish 100 workouts', n >= 100],
    ['Volume','Log 500 sets', sets >= 500], ['New record','Set your first personal best', prs >= 1], ['Record breaker','Set 25 personal bests', prs >= 25],
    ['Perfect week','Do all your planned workouts in one week', perfectWeek()], ['On the scale','Weigh in 7 days in a row', weighStreak() >= 7],
    ['Golden','Get a muscle to Gold', best >= 3], ['Diamond','Get a muscle to Diamond', best >= 4], ['All-rounder','Get every muscle to Silver or better', allSilver],
    ['Recovery fan','Log your sleep 14 times', (S.sleep || []).length >= 14], ['Cardio fan','Log 10 cardio sessions', (S.cardio || []).length >= 10]
  ];
}
function bodySVG(sm){
  const col = m => sm[m] ? tierOf(sm[m].ratio).c : 'var(--line)';
  const glow = m => sm[m] && sm[m].ratio >= TIERS[3].min ? ' filter="url(#glow)"' : '';
  const g = (m, shapes) => `<g class="mus" data-a="muscle" data-m="${m}" fill="${col(m)}"${glow(m)}>${shapes}</g>`;
  const base = `<g fill="var(--surface2)"><circle cx="100" cy="34" r="18"/><rect x="92" y="48" width="16" height="16" rx="4"/><rect x="66" y="64" width="68" height="140" rx="22"/><rect x="72" y="188" width="56" height="36" rx="14"/><rect x="40" y="72" width="22" height="82" rx="11"/><rect x="138" y="72" width="22" height="82" rx="11"/><rect x="36" y="148" width="20" height="68" rx="10"/><rect x="144" y="148" width="20" height="68" rx="10"/><circle cx="46" cy="224" r="8"/><circle cx="154" cy="224" r="8"/><rect x="72" y="216" width="26" height="104" rx="13"/><rect x="102" y="216" width="26" height="104" rx="13"/><rect x="75" y="314" width="20" height="78" rx="10"/><rect x="105" y="314" width="20" height="78" rx="10"/><ellipse cx="85" cy="396" rx="12" ry="6"/><ellipse cx="115" cy="396" rx="12" ry="6"/></g>`;
  const front = base
    + g('shoulders', '<ellipse cx="62" cy="82" rx="15" ry="13"/><ellipse cx="138" cy="82" rx="15" ry="13"/>')
    + g('chest', '<rect x="70" y="74" width="29" height="32" rx="11"/><rect x="101" y="74" width="29" height="32" rx="11"/>')
    + g('biceps', '<ellipse cx="51" cy="118" rx="9" ry="24"/><ellipse cx="149" cy="118" rx="9" ry="24"/>')
    + g('core', '<rect x="84" y="110" width="32" height="74" rx="10"/>')
    + g('quads', '<ellipse cx="85" cy="262" rx="12" ry="40"/><ellipse cx="115" cy="262" rx="12" ry="40"/>')
    + g('calves', '<ellipse cx="85" cy="346" rx="7" ry="20"/><ellipse cx="115" cy="346" rx="7" ry="20"/>');
  const back = base
    + g('shoulders', '<polygon points="100,56 124,74 100,96 76,74"/><ellipse cx="62" cy="84" rx="14" ry="12"/><ellipse cx="138" cy="84" rx="14" ry="12"/>')
    + g('back', '<polygon points="70,92 98,102 98,170 78,152 68,120"/><polygon points="130,92 102,102 102,170 122,152 132,120"/>')
    + g('triceps', '<ellipse cx="51" cy="114" rx="9" ry="24"/><ellipse cx="149" cy="114" rx="9" ry="24"/>')
    + g('glutes', '<ellipse cx="86" cy="208" rx="15" ry="15"/><ellipse cx="114" cy="208" rx="15" ry="15"/>')
    + g('hamstrings', '<ellipse cx="85" cy="264" rx="12" ry="36"/><ellipse cx="115" cy="264" rx="12" ry="36"/>')
    + g('calves', '<ellipse cx="85" cy="344" rx="10" ry="24"/><ellipse cx="115" cy="344" rx="10" ry="24"/>');
  return `<svg class="body" viewBox="0 0 420 430" role="img" aria-label="Body map coloured by strength level"><defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g>${front}</g><g transform="translate(220 0)">${back}</g><text x="100" y="424" text-anchor="middle" font-size="14" fill="var(--muted)">Front</text><text x="320" y="424" text-anchor="middle" font-size="14" fill="var(--muted)">Back</text></svg>`;
}
const MNAME = {chest:'Chest', shoulders:'Shoulders', back:'Back', biceps:'Biceps', triceps:'Triceps', core:'Core', quads:'Quads', hamstrings:'Hamstrings', glutes:'Glutes', calves:'Calves'};
function muscleRow(m, v){
  const t = tierOf(v.ratio);
  return `<button class="navrow" data-a="muscle" data-m="${m}"><span>${GN(m)}<small>Best: ${esc(EXM[v.id].n)}</small></span><span class="tierpill" style="background:${t.c}">${t.n}</span></button>`;
}
