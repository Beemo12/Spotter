'use strict';
/* ---------- pre-workouts (caffeine per scoop/shot, from the brands' labels) ---------- */
const PRE = [];
function PW(id, n, b, mg, sc, u, note, codes){ PRE.push({id, n, b, mg, sc, u:u || 'scoop', note:note || '', codes:codes || []}); }
PW('total_war','Total War','Redcon1',320,1,'scoop','1 scoop = 1 serving. US label: EU tubs can differ, check yours.',['850004759264','850004759189','850004759271']);
PW('ghost_legend','Legend','Ghost',300,1,'scoop','Current formula. Older tubs had less.');
PW('c4_original','C4 Original','Cellucor',150,1);
PW('c4_ultimate','C4 Ultimate','Cellucor',300,1);
PW('c4_ripped','C4 Ripped','Cellucor',150,1);
PW('abe','ABE Ultimate Pre-Workout','Applied Nutrition',200,1);
PW('abe_shot','ABE Pre-Workout Shot','Applied Nutrition',200,1,'shot');
PW('the_curse','The Curse','JNX Sports (Cobra Labs)',155,1,'scoop','The label allows 1 to 3 scoops.');
PW('gorilla_mode','Gorilla Mode','Gorilla Mind',200,1,'scoop','The label’s full serving is 2 scoops (400 mg).');
PW('bucked_up','Bucked Up Pre-Workout','Bucked Up',200,1);
PW('bf_ripped','Ripped Pre-Workout','Body & Fit',200,1);
PW('bf_crazy','Crazy Pre-Workout','Body & Fit',250,1);
PW('bf_shot','Pre-Workout Shot','Body & Fit',200,1,'shot');
PW('xxl_blast','Blast! Pre Workout','XXL Nutrition',300,1);
PW('xxl_advanced','Advanced Pre-Workout','XXL Nutrition',350,1);
PW('xxl_black','Black Label Pre-Workout','XXL Nutrition',330,1);
PW('mp_impact','Impact Pre-Workout','Myprotein',150,1);
PW('upfront_pro','Pre Pro 3.0','Upfront',150,2,'scoop','1 serving = 2 scoops (300 mg).');
PW('upfront_sachet','Pre-workout sachet','Upfront',230,1,'sachet');
PW('basicfit_nxt','NXT Level Pre-workout','Basic-Fit',75,1);
PW('basicfit_shot','Pre-workout Shot','Basic-Fit',75,1,'shot');
PW('on_gold','Gold Standard Pre-Workout','Optimum Nutrition',175,1);
PW('coffee','Coffee','Other caffeine',90,1,'cup','About 90 mg in a 200 ml cup of filter coffee.');
PW('energy_drink','Energy drink, 250 ml can','Other caffeine',80,1,'can');
const preAll = () => [...PRE, ...(S.preCustom || [])];
const preById = id => preAll().find(p => p.id === id);
const H = 3600e3, MIN = 60e3;
const hm = t => new Date(t).toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
const fuelToday = () => (S.fuel || []).filter(f => dkey(new Date(f.t)) === dkey());
const cafToday = () => fuelToday().filter(f => f.type === 'pw').reduce((a, f) => a + num(f.mg), 0);
const cafLimit = () => P().age < 18 ? Math.round(3 * P().weight) : 400;
const cd = (t, done) => `<span data-cd="${t}" data-done="${done || 'now'}">${t - Date.now() > MIN ? 'in ' + Math.ceil((t - Date.now()) / MIN) + ' min' : t > Date.now() ? 'in under a minute' : (done || 'now')}</span>`;
const SNACKS = ['Banana','Dates','Rice cake','White bread','Raisins','Honey','Orange juice'];
function recentFoodBefore(t, hours){
  const snack = (S.fuel || []).some(f => f.type === 'snack' && f.t <= t && t - f.t <= hours * H);
  const food = Object.values(S.food.log || {}).some(list => (list || []).some(e => e.t && e.t <= t && t - e.t <= hours * H && num(e.kcal) >= 100));
  return snack || food;
}
function intraAdvice(w){
  const est = estMin(w);
  if (est >= 75) return `This workout takes about ${est} min. Have 20–30 g of fast carbs halfway, like 2 dates or half a banana, to keep your energy up.`;
  if (!recentFoodBefore(Date.now(), 3)) return `You haven’t logged any food in the last 3 hours. Have a small carb snack now, or take 2 dates with you in case you feel flat.`;
  return `No carbs needed during this ${est}-minute workout. The food you had before covers it.`;
}
function fuelCard(w){
  const now = Date.now(), recent = (S.fuel || []).filter(f => now - f.t < 4 * H).sort((a, b) => b.t - a.t);
  let h = `<section class="card fuel"><h3>Before you train</h3><div class="row mt"><button class="btn sm" data-a="pwopen">Pre-workout</button><button class="btn sm" data-a="snackopen">Snack</button></div>`;
  recent.forEach(f => {
    if (f.type === 'pw'){
      const on = f.t + 20 * MIN, peak = f.t + 45 * MIN;
      h += `<p class="fline"><b>${esc(f.name)}, ${f.mg} mg caffeine.</b> ${now < on ? `Kicks in at ${hm(on)} (${cd(on, 'now')}).` : now < peak ? `Kicking in now, strongest at ${hm(peak)}.` : `Working now. Half is still in your body around ${hm(f.t + 5 * H)}.`}</p>`;
    } else {
      const on = f.t + 20 * MIN, best = f.t + 30 * MIN;
      h += `<p class="fline"><b>${esc(f.name)}, ${Math.round(f.carbs)} g carbs.</b> ${now < best ? `Energy from ${hm(on)} (${cd(on, 'now')}). Best time to start training: from ${hm(best)}.` : `Energy is available now. Good time to train.`}</p>`;
    }
  });
  if (w) h += `<p class="small muted mt">During your workout: ${intraAdvice(w)}</p>`;
  const caf = cafToday(); if (caf) h += `<p class="small ${caf > cafLimit() ? 'warn' : 'muted'}">Caffeine today: ${caf} of ${cafLimit()} mg.</p>`;
  return h + `</section>`;
}
function pwWarnings(mg){
  const p = P(), total = cafToday() + mg, out = [];
  if (p.age < 18) out.push(`Pre-workouts like this are made for adults. For teens, the EU food safety authority advises at most 3 mg of caffeine per kg of body weight a day: about ${cafLimit()} mg for you.`);
  else if (mg > 200) out.push(`That’s more than 200 mg in one go. The EU food safety authority considers up to 200 mg at once safe for healthy adults. More can raise your heart rate and make you jittery.`);
  if (total > cafLimit()) out.push(`This puts you at ${total} mg today, above the ${cafLimit()} mg daily limit. Skip coffee and energy drinks for the rest of the day.`);
  const hr = new Date().getHours(); if (hr >= 16) out.push('Caffeine taken now can still affect your sleep tonight. Half of it is still in your body about 5 hours later.');
  return out;
}
