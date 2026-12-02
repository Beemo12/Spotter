'use strict';
/* ---------- warm-up drills ---------- */
const WUL = {};
function W(id, n, dose, c){ WUL[id] = {id, n, dose, c}; }
W('w_bike','Easy bike, cross-trainer or treadmill','5 min','Easy pace, you can still talk.');
W('w_arms','Arm circles and shoulder rolls','30 s','Small to big circles, both directions.');
W('w_thoracic','Upper back extension over a bench','8 reps','Elbows on the bench, let your chest sink down.');
W('w_extrot','Cable external rotation','12 each side','Elbow at your side, rotate out slowly, very light.');
W('w_facepull','Light face pulls','15 reps','Very light, just wake up your upper back.');
W('w_legswing','Leg swings','10 each way','Front-to-back and side-to-side. Hold on to something.');
W('w_9090','90/90 hip switches','8 each side','Sit tall, rotate your knees side to side.');
W('w_bridge','Glute bridge with a pause','10 reps','Pause 2 seconds at the top, ribs down.');
W('w_ankle','Knee-to-wall ankle mobility','8 each side','Heel stays down, knee slides past your toes.');
W('w_hipflex','Half-kneeling hip flexor stretch','30 s each side','Squeeze the glute of the back leg and tuck your tailbone under.');
W('w_ppt','Pelvic tilt drill, lying','10 reps','Flatten your lower back into the floor, then relax.');
W('w_deadbug','Dead bug','6 each side','Lower back stays glued to the floor.');
W('w_catcow','Cat-cow','8 reps','Slow, move through your whole spine.');
W('w_hamstr','Lying hamstring stretch','30 s each side','Leg up, knee slightly bent.');
W('w_march','Standing knee march','10 each side','Drive your knee high, stand tall.');
W('w_superman','Lying back extension hold','3 × 10 s','Lift your chest and legs gently, squeeze your glutes.');
W('w_chintuck','Chin tucks','10 reps','Make a double chin, hold 2 seconds.');
W('w_pecstretch','Doorway or bench chest stretch','30 s each side','Arm at 90°, lean gently forward.');
W('w_wallsit','Wall sit','2 × 30 s','At a depth that feels fine for your knees.');
W('w_boxsquat','Bodyweight squat to a bench','10 reps','Sit back to the bench and stand up slowly.');
W('w_birddog','Bird dog','6 each side','Slow, no rotation.');
const WU_BASE = {
  upper:['w_bike','w_arms','w_thoracic','w_facepull'], push:['w_bike','w_arms','w_thoracic','w_facepull'],
  pull:['w_bike','w_arms','w_thoracic','w_extrot'], arms:['w_bike','w_arms','w_extrot'],
  lower:['w_bike','w_legswing','w_9090','w_bridge','w_ankle'], full:['w_bike','w_arms','w_legswing','w_9090','w_bridge']
};
const WU_ISSUE = {
  apt:['w_hipflex','w_ppt','w_deadbug'], ppt:['w_catcow','w_hamstr','w_march','w_superman'],
  rounded:['w_chintuck','w_pecstretch','w_thoracic','w_facepull'], knee:['w_wallsit','w_boxsquat'],
  lowback:['w_catcow','w_birddog','w_deadbug'], shoulder:['w_extrot','w_arms']
};
function warmupFor(k){
  if (P().autoWarm === false) return [];
  let list = [...(WU_BASE[k] || WU_BASE.full)];
  P().issues.forEach(i => { if (i === 'knee' && !['lower','full'].includes(k)) return; list.push(...(WU_ISSUE[i] || [])); });
  return [...new Set(list)].filter(id => !(S.wuHidden || []).includes(id)).slice(0, 9);
}
