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
// Levels and badges are an Extra: when it's off, XP stays out of sight everywhere
function xpOn(){ return extraOn('xp') && !simple(); }
function totalXP(){
  let x = 0;
  S.sessions.forEach(s => { x += 50 + 10 * s.ex.reduce((a, e) => a + e.sets.length, 0) + 25 * (s.prs || 0); });
  return x + 5 * S.bw.length + 5 * (S.massageLog || []).length + (S.cardio || []).reduce((a, c) => a + 20 + Math.min(60, num(c.min)), 0) + 30 * (S.checkins || []).length;
}
function levelInfo(xp = totalXP()){ let lv = 1, need = 250, rest = xp; while (rest >= need){ rest -= need; lv++; need = 250 + (lv - 1) * 100; } return {lv, into:rest, need, xp}; }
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
const MNAME = {chest:'Chest', shoulders:'Shoulders', back:'Back', biceps:'Biceps', triceps:'Triceps', core:'Core', quads:'Quads', hamstrings:'Hamstrings', glutes:'Glutes', calves:'Calves'};
