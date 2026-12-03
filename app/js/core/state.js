'use strict';
/* ---------- labels ---------- */
const MUS = {chest:'Chest',back:'Back',shoulders:'Shoulders',traps:'Traps',biceps:'Biceps',triceps:'Triceps',quads:'Quads',hamstrings:'Hamstrings',glutes:'Glutes',adductors:'Adductors',calves:'Calves',core:'Core'};
const GROUP = {chest:'Chest',back:'Back',shoulders:'Shoulders',traps:'Shoulders',biceps:'Arms',triceps:'Arms',quads:'Legs',hamstrings:'Legs',glutes:'Legs',adductors:'Legs',calves:'Legs',core:'Core'};
const EQL = [
  ['db','Dumbbells'],['bb','Barbell and squat rack'],['smith','Smith machine'],['ez','EZ curl bar'],['cable','Cable station'],['kb','Kettlebells'],
  ['chestpress','Chest press machine'],['shoulderpress','Shoulder press machine'],['pecdeck','Pec deck and rear delt machine'],
  ['pulldown','Lat pulldown'],['rowmachine','Seated row machine'],['assist','Assisted pull-up and dip machine'],['pullbar','Pull-up bar and dip bars'],
  ['legpress','Leg press'],['hacksquat','Hack squat machine'],['legext','Leg extension'],['legcurl','Leg curl'],['hipab','Hip abductor and adductor'],
  ['glutemachine','Glute machine'],['calf','Calf raise machine'],['backext','Back extension bench'],['cardio','Bike, treadmill or cross-trainer']
];
const EQN = Object.fromEntries(EQL); EQN.none = 'Bodyweight';
const ISSUES = [
  ['apt','Anterior pelvic tilt','Hips tip forward, big arch in your lower back, belly pushes out.'],
  ['ppt','Posterior pelvic tilt','Hips tuck under, flat lower back, often tight hamstrings.'],
  ['rounded','Rounded shoulders or forward head','Shoulders roll forward and your head sits in front of your body.'],
  ['knee','Sensitive knees','Deep lunges or squats bother your knees.'],
  ['lowback','Sensitive lower back','Heavy bending or barbell squats bother your back.'],
  ['shoulder','Sensitive shoulders','Pressing or deep stretches bother your shoulders.']
];
const ISSN = {apt:'pelvic tilt',ppt:'pelvic tilt',rounded:'posture',knee:'knees',lowback:'lower back',shoulder:'shoulders'};
const GOALS = [['muscle','Build muscle','Bigger arms, chest, back, the lot.'],['strength','Get stronger','Heavier weights, lower reps.'],['fatloss','Lose fat','Keep your muscle while you lean out.'],['general','Stay fit','Feel good and stay consistent.']];
const EXPS = [['beginner','New to the gym','Less than a year of regular training. More machines to start with.'],['intermediate','Some experience','One to three years, comfortable with most exercises.'],['advanced','Experienced','Three years or more of steady training.']];
const FOCUSES = [['arms','Arms'],['chest','Chest'],['back','Back'],['shoulders','Shoulders'],['legs','Legs'],['glutes','Glutes']];
const TIPS = [
  ['Every set earns its own increase','Don’t hold back on set 1 to save energy for set 3. Each set moves up on its own once it hits the top of the range.'],
  ['Train close to failure','The last rep of a set should be slow and hard, with clean form. Aim to finish 0–2 reps short of failure.'],
  ['Small jumps win','Going up too fast makes your reps sloppy and stalls you sooner. Take the smallest weight jump your gym allows.'],
  ['Pushing hard is a skill','If you never fail a rep, you probably have more in the tank. Practise grinding out that last rep safely.'],
  ['Priorities go first','Your focus muscles come early in the workout, while you’re fresh. That’s where the extra growth comes from.'],
  ['Keep it simple','Stick with the same exercises for a while. Progress is easier to earn and to see on lifts you know.'],
  ['Log every set','Beating what you did last time is the whole game. Tap the tick, and Spotter remembers for you.']
];

/* ---------- state ---------- */
function defaultEquip(){ const e = {}; EQL.forEach(([k]) => e[k] = true); e.hacksquat = false; e.glutemachine = false; e.calf = false; return e; }
function defaultProfile(){
  return {name:'', sex:'m', age:25, height:178, weight:75, exp:'beginner', goal:'muscle', days:3, minutes:60,
    autoDays:false, weekdays:[1,3,5], focus:['arms'], issues:[], equip:defaultEquip(), dbMax:40, dbStep:2, barStep:2.5, cableStep:5, machineStep:5};
}
function fresh(){
  return {v:1, onboarded:false, profile:defaultProfile(), program:null, sessions:[], lastSets:{}, bw:[],
    food:{enabled:false, target:null, log:{}, saved:[], water:{}, custom:[]}, active:null, rest:null, notes:[], exNotes:{}, massage:null, massageLog:[], wuHidden:[], settings:{theme:'auto', sound:true, vibrate:true}};
}
function migrate(o){
  const f = fresh();
  o = Object.assign(f, o);
  o.profile = Object.assign(defaultProfile(), o.profile || {});
  o.profile.equip = Object.assign(defaultEquip(), o.profile.equip || {});
  o.food = Object.assign(fresh().food, o.food || {});
  o.settings = Object.assign(fresh().settings, o.settings || {});
  return o;
}
function load(){ try { const raw = localStorage.getItem(KEY); if (raw) return migrate(JSON.parse(raw)); } catch(e) {} return fresh(); }
let S = load();
let UI = {tab:'today', wiz:null, sheet:null, q:'', g:'All', pex:'', foodDate:null, wuOpen:null, swapKeep:true};
let storageOk = true;
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; } catch(e) { if (storageOk) toast('Couldn’t save. Your browser is blocking storage.'); storageOk = false; } }
const P = () => S.profile;
