'use strict';
/* ---------- learning content ---------- */
const FAMILY = {
  hpress:{breathe:'Breathe in and brace as you lower the weight. Breathe out as you press.', tempo:'Lower in about 2 seconds, then press up with force.', mistakes:['Bouncing the weight off your chest','Elbows flared straight out to the sides','Hips or shoulders lifting off the bench']},
  vpress:{breathe:'Big breath in at the bottom, hold it while you press, breathe out at the top.', tempo:'2 seconds down, strong press up.', mistakes:['Leaning far back so it turns into an incline press','Stopping high instead of lowering to ear or chin level','Shrugging your shoulders up to your ears']},
  fly:{breathe:'Breathe in as your arms open, out as you bring them together.', tempo:'2–3 seconds into the stretch, a short pause, then squeeze.', mistakes:['Bending your elbows more and more until it becomes a press','Going so heavy you lose the stretch','Letting the weight yank your arms back']},
  vpull:{breathe:'Breathe out as you pull, in as your arms straighten.', tempo:'Pull in about 1 second, return in 2–3 seconds to a full stretch.', mistakes:['Swinging your body to move the weight','Not letting your arms straighten at the top','Pulling with your hands instead of driving your elbows down']},
  row:{breathe:'Breathe out as you pull, in as the weight goes forward.', tempo:'Pull, pause 1 second, return slowly.', mistakes:['Jerking the weight with your lower back','Shrugging instead of pulling your elbows back','Skipping the stretch at the front']},
  raise:{breathe:'Breathe normally, out on the way up.', tempo:'Up in 1–2 seconds, down in 2–3 seconds.', mistakes:['Swinging the weight up with your body','Going too heavy for a small muscle','Shrugging to lift the weight']},
  shrug:{breathe:'Breathe out as you shrug up.', tempo:'Up, hold 1 second, slowly down.', mistakes:['Rolling your shoulders in circles','Bending your elbows','Going so heavy the weight barely moves']},
  curl:{breathe:'Breathe out as you curl, in as you lower.', tempo:'Up in 1 second, down in 2–3 seconds.', mistakes:['Swinging your back or hips','Elbows drifting forward','Dropping the weight instead of lowering it']},
  ext:{breathe:'Breathe out as you straighten your arms.', tempo:'Straighten in 1 second, return in 2 seconds.', mistakes:['Elbows moving around','Leaning your bodyweight onto pushdowns','Not fully straightening your arms']},
  dip:{breathe:'Breathe in on the way down, out as you push up.', tempo:'2 seconds down, then push.', mistakes:['Sinking so deep your shoulders roll forward','Bouncing at the bottom','Swinging your legs']},
  squat:{breathe:'Take a big breath into your belly and brace before you go down. Breathe out at the top.', tempo:'2–3 seconds down, drive up.', mistakes:['Knees caving inward','Heels lifting off the floor or platform','Lower back rounding at the bottom (on the leg press: hips lifting off the seat)']},
  lunge:{breathe:'Breathe in going down, out as you push up.', tempo:'Controlled down, drive up through the front foot.', mistakes:['Front knee caving inward','Pushing off the back leg too much','Steps that are too short']},
  hinge:{breathe:'Brace hard before you bend. Breathe out at the top.', tempo:'2–3 seconds down into the stretch, then stand up strongly.', mistakes:['Rounding your lower back','Bending your knees so much it turns into a squat','Letting the weight drift away from your legs']},
  thrust:{breathe:'Breathe out as you drive up.', tempo:'Drive up, hold 1 second, lower in 2 seconds.', mistakes:['Arching your lower back at the top instead of squeezing your glutes','Feet too far away or too close','Looking up at the ceiling: keep your chin tucked']},
  legiso:{breathe:'Breathe out on the hard part.', tempo:'1 second on the effort, 1 second squeeze, 2–3 seconds back.', mistakes:['Machine not adjusted to your body','Using momentum','Cutting the movement short']},
  calf:{breathe:'Breathe normally.', tempo:'Up in 1 second, lower slowly, pause 1–2 seconds at the bottom.', mistakes:['Bouncing at the bottom','Tiny half reps','Bending your knees to help']},
  core:{breathe:'Breathe out as you crunch or reach. Don’t hold your breath for long.', tempo:'Slow and controlled.', mistakes:['Pulling on your neck','Arching your lower back','Rushing through the reps']}
};
const FAM_OF = {};
Object.entries({
  hpress:'bb_bench db_bench smith_bench machine_chest incline_db incline_smith incline_bb pushup cg_bench decline_db low_incline_db incline_machine deficit_pushup', vpress:'db_ohp machine_ohp smith_ohp bb_ohp arnold',
  fly:'pec_deck cable_fly low_cable_fly db_fly single_cable_fly high_low_fly incline_db_fly', vpull:'lat_pulldown neutral_pulldown single_arm_pulldown pullup assisted_pullup straight_arm db_pullover chinup cg_pulldown rope_pullover',
  row:'seated_row machine_row cs_db_row one_arm_row bb_row single_cable_row pendlay_row smith_row inverted_row rear_delt_row', raise:'db_lat_raise cable_lat_raise rev_pec_deck face_pull db_rear_fly lean_lat_raise cable_y_raise cable_upright_row db_front_raise cable_rear_fly', shrug:'db_shrug smith_shrug cable_shrug bb_shrug',
  curl:'db_curl incline_curl hammer_curl ez_curl cable_curl bayesian rope_hammer spider_curl conc_curl single_cable_curl preacher_ez db_preacher drag_curl zottman cross_hammer rev_curl', ext:'rope_pushdown bar_pushdown oh_cable_ext db_oh_ext ez_skull db_skull kickback single_pushdown cross_pushdown ez_oh_ext jm_press',
  dip:'dip assisted_dip bench_dip', squat:'bb_squat smith_squat hack_squat leg_press goblet front_squat heel_goblet single_leg_press', lunge:'bulgarian walking_lunge reverse_lunge step_up smith_split smith_reverse_lunge',
  hinge:'bb_rdl db_rdl smith_rdl single_rdl back_ext kb_swing bb_deadlift sumo_deadlift smith_good_morning rack_pull cable_pullthrough', thrust:'bb_hip_thrust smith_hip_thrust glute_machine db_glute_bridge cable_kickback single_hip_thrust',
  legiso:'leg_ext leg_curl db_leg_curl hip_abd hip_add single_leg_ext single_leg_curl nordic cable_abd', calf:'calf_machine leg_press_calf smith_calf db_calf seated_db_calf single_calf',
  core:'cable_crunch hanging_knee reverse_crunch dead_bug plank side_plank pallof bird_dog ab_wheel woodchop hanging_leg_raise weighted_crunch copenhagen hollow_hold'
}).forEach(([f, ids]) => ids.split(' ').forEach(id => FAM_OF[id] = f));

const WU_WHY = {
  w_bike:'Raises your body temperature and heart rate. Warm muscles contract more forcefully and feel less stiff, and a short general warm-up slightly improves performance.',
  w_arms:'Moves your shoulders through their full range before you press or pull.',
  w_thoracic:'Loosens your upper back so it can straighten. A mobile upper back makes overhead pressing and the bench press position easier.',
  w_extrot:'Wakes up the rotator cuff, the small muscles that keep the ball of your shoulder centred in its socket. Strengthening them is a well-supported way to help sore shoulders.',
  w_facepull:'Activates the rear shoulders and middle traps, the muscles that pull your shoulders back.',
  w_legswing:'Dynamic stretching for your hips and hamstrings. Unlike long static stretches, moving stretches before lifting don’t reduce your strength.',
  w_9090:'Rotates your hips in and out, which helps you sit deep into squats and lunges comfortably.',
  w_bridge:'Wakes up your glutes and practises straightening your hips while keeping your lower back neutral.',
  w_ankle:'More ankle bend lets your knees travel forward in squats, so you can stay more upright.',
  w_hipflex:'Stretches the muscles at the front of your hip. When they are stiff they can pull your pelvis forward, which is part of anterior pelvic tilt.',
  w_ppt:'Teaches you to control the position of your pelvis with your abs and glutes, so you can find a neutral position when you lift.',
  w_deadbug:'Trains your deep abs to keep your lower back flat while your arms and legs move.',
  w_catcow:'Moves your spine gently forward and back. Movement like this often eases stiffness in the back.',
  w_hamstr:'Your hamstrings attach to your sit bones. When they are stiff they can pull your pelvis into a tuck, which is part of posterior pelvic tilt.',
  w_march:'Strengthens your hip flexors, which tilt your pelvis forward, helping balance out a tucked pelvis.',
  w_superman:'Trains the muscles along your spine that arch your back, encouraging a natural curve in your lower back.',
  w_chintuck:'Strengthens the deep muscles at the front of your neck. Studies show chin-tuck training can reduce a forward head position.',
  w_pecstretch:'Stretches your chest muscles, which can pull your shoulders forward when they are tight.',
  w_wallsit:'A hold that strengthens your quads without moving the knee. Holds like this can ease knee pain for a while and are often used in knee rehab.',
  w_boxsquat:'Practises the squat to a set depth, so you build confidence without bending your knees too far.',
  w_birddog:'Builds core and back control with very little load on your spine.'
};
const ISSUE_INFO = {
  apt:{t:'Anterior pelvic tilt', what:'Your pelvis tips forward, giving your lower back a bigger arch and making your belly and bum stick out. A small forward tilt is normal, and most people have some.',
    why:'Research doesn’t show that pelvic tilt by itself causes back pain, and exercise only changes your resting posture a little. What training can do is give you more control over your pelvis and strengthen the muscles around it, which many people find makes their back feel better.',
    how:'Spotter stretches the front of your hips (they pull the pelvis forward when they’re stiff), practises tilting your pelvis back with your abs and glutes, and adds dead bugs and hip thrusts to strengthen the muscles that pull the pelvis back into neutral.'},
  ppt:{t:'Posterior pelvic tilt', what:'Your pelvis tucks under, flattening the curve in your lower back. It’s often linked to stiff hamstrings and sitting a lot.',
    why:'As with any posture, the link to pain is weak and posture changes slowly. Training the opposite muscles can help you move more freely and find a more neutral position.',
    how:'Spotter stretches your hamstrings, strengthens your hip flexors with knee marches, and trains your back extensors with back extensions and holds to encourage a natural arch.'},
  rounded:{t:'Rounded shoulders or forward head', what:'Your shoulders roll forward and your head sits in front of your body, common with lots of phone and desk time.',
    why:'Studies show that strengthening the upper back and neck and stretching the chest can modestly improve shoulder and head position. Posture isn’t strongly linked to pain, but a strong upper back is useful anyway.',
    how:'Spotter adds chin tucks, a chest stretch and upper back mobility to your warm-up, a face pull or rear-shoulder exercise to every upper-body day, and chest-supported rows.'},
  knee:{t:'Sensitive knees', what:'Your knees ache with deep bending, lunges or impact.',
    why:'Strengthening your quads and hips is the best-supported treatment for the most common kind of knee pain at the front of the knee. Lowering load on irritated knees for a while, instead of resting completely, helps them settle.',
    how:'Spotter adds wall sits (holds that can ease knee pain) and controlled squats to a bench, and swaps out exercises with deep knee bends or forward lunging for the leg press, reverse lunges and step-ups.'},
  lowback:{t:'Sensitive lower back', what:'Your lower back feels sore or tight with heavy bending or barbell squats.',
    why:'Exercise is one of the most recommended treatments for ongoing lower back pain. Core endurance exercises like bird dogs and side planks load the spine very little, and movement usually helps more than rest.',
    how:'Spotter adds cat-cow, bird dogs and dead bugs to your warm-up and swaps heavy barbell squats, rows and deadlifts for the leg press, chest-supported rows and lighter dumbbell versions. You can add them back as your back feels better.'},
  shoulder:{t:'Sensitive shoulders', what:'Your shoulders bother you with pressing, dips or deep stretches.',
    why:'Strengthening the rotator cuff is one of the best-supported ways to help shoulder pain. Avoiding the positions that irritate it for a while lets it calm down while you keep training.',
    how:'Spotter adds cable external rotations to your warm-up and swaps barbell pressing, dips, flyes and overhead extensions for machines and dumbbells, which let your shoulders find a comfortable path.'}
};
const GUIDE = [
  ['Warm up','5 minutes of easy cardio, then the drills on your warm-up list. It gets your muscles warm and your joints moving.'],
  ['Ramp up','Before your first heavy exercise, do a couple of lighter sets (Spotter shows you the weights). They don’t count, they just prepare you for the heavy ones. Log them with Add warm-up, or tap a set’s number to mark it as a warm-up or test set.'],
  ['Do your sets','A rep is one movement up and down. A set is a group of reps in a row. Each exercise has a goal, like “3 sets of 8–12 reps”.'],
  ['Push hard enough','End each set when you could only do 0–2 more good reps. The last reps should feel slow and really hard. If you could easily do 5 more, the weight is too light.'],
  ['Rest','Rest between sets so you can push hard again. Big exercises need about 2–3 minutes, small ones 1–1½ minutes. Spotter times it for you.'],
  ['Log it','Tap the tick after each set. Next time, Spotter tells you whether that set earned more weight or should beat its reps.'],
  ['Form first','Control the weight, use the full range, and never let your ego pick the weight. Clean reps build more muscle and keep you safe.'],
  ['After','Eat a meal with protein in the next few hours, drink water and sleep well. Muscles grow while you recover, not while you train.']
];
