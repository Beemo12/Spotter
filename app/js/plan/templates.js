'use strict';
/* ---------- patterns, templates, splits ---------- */
const PAT = {
  squat:['bb_squat','smith_squat','hack_squat','leg_press','goblet','front_squat','bw_bulgarian','bw_split_squat','box_pistol','bw_squat'],
  legpress:['leg_press','hack_squat','smith_squat','goblet','single_leg_press','bw_split_squat','bw_squat'],
  lunge:['bulgarian','reverse_lunge','smith_split','walking_lunge','step_up','smith_reverse_lunge','bw_reverse_lunge','bw_split_squat','bw_bulgarian'],
  quadiso:['leg_ext','goblet','step_up','single_leg_ext','heel_goblet','box_pistol','bw_split_squat'],
  hinge:['bb_rdl','smith_rdl','db_rdl','single_rdl','back_ext','bb_deadlift','smith_good_morning','sumo_deadlift','bw_single_rdl','slider_curl'],
  hamiso:['leg_curl','db_leg_curl','db_rdl','single_leg_curl','nordic','slider_curl','bw_single_rdl'],
  glute:['bb_hip_thrust','smith_hip_thrust','glute_machine','db_glute_bridge','cable_pullthrough','single_hip_thrust','glute_bridge'],
  abd:['hip_abd','cable_kickback','hip_add','cable_abd'],
  calf:['calf_machine','leg_press_calf','smith_calf','db_calf','seated_db_calf','single_calf','bw_calf'],
  hpush:['bb_bench','db_bench','smith_bench','machine_chest','pushup','decline_db','deficit_pushup','incline_pushup','archer_pushup'],
  hpushB:['db_bench','machine_chest','smith_bench','bb_bench','pushup','decline_db','deficit_pushup','incline_pushup','archer_pushup'],
  ipush:['incline_db','incline_smith','incline_bb','pushup','low_incline_db','incline_machine','feet_up_pushup'],
  chestiso:['pec_deck','cable_fly','low_cable_fly','db_fly','single_cable_fly','high_low_fly','incline_db_fly'],
  vpush:['db_ohp','machine_ohp','smith_ohp','bb_ohp','arnold','pike_pushup','wall_hspu'],
  latraise:['cable_lat_raise','db_lat_raise','lean_lat_raise','cable_y_raise','band_lat_raise'],
  reardelt:['rev_pec_deck','face_pull','db_rear_fly','cable_rear_fly','rear_delt_row','band_face_pull','band_pull_apart','prone_yt'],
  vpull:['lat_pulldown','pullup','assisted_pullup','neutral_pulldown','single_arm_pulldown','chinup','cg_pulldown','neg_pullup'],
  vpull2:['neutral_pulldown','single_arm_pulldown','lat_pulldown','assisted_pullup','pullup','cg_pulldown','chinup','neg_pullup'],
  hpull:['seated_row','machine_row','cs_db_row','one_arm_row','bb_row','single_cable_row','smith_row','pendlay_row','ring_row','band_row','table_row'],
  hpull2:['cs_db_row','one_arm_row','machine_row','seated_row','single_cable_row','inverted_row','ring_row','band_row','table_row'],
  latiso:['straight_arm','db_pullover','single_arm_pulldown','rope_pullover'],
  bi:['incline_curl','db_curl','ez_curl','cable_curl','bayesian','single_cable_curl','drag_curl','band_curl'],
  bi2:['hammer_curl','rope_hammer','bayesian','spider_curl','conc_curl','cross_hammer','zottman','band_curl'],
  bi3:['bayesian','spider_curl','cable_curl','ez_curl','db_curl','preacher_ez','db_preacher','band_curl'],
  tri:['oh_cable_ext','db_oh_ext','ez_skull','db_skull','ez_oh_ext','diamond_pushup','band_pushdown'],
  tri2:['rope_pushdown','bar_pushdown','kickback','dip','assisted_dip','single_pushdown','cross_pushdown','band_pushdown','diamond_pushup'],
  tri3:['cg_bench','dip','assisted_dip','db_skull','bar_pushdown','jm_press','bench_dip','diamond_pushup','ring_dip'],
  core:['cable_crunch','hanging_knee','reverse_crunch','plank','dead_bug','hanging_leg_raise','weighted_crunch','ab_wheel','lying_leg_raise'],
  core2:['pallof','side_plank','dead_bug','bird_dog','woodchop','hollow_hold','copenhagen'],
  traps:['db_shrug','smith_shrug','cable_shrug','bb_shrug']
};
const ISSUE_PREF = {
  apt:{core:['dead_bug','reverse_crunch','plank'], core2:['dead_bug','plank','pallof'], glute:['bb_hip_thrust','smith_hip_thrust','glute_machine','db_glute_bridge']},
  ppt:{core:['hanging_knee','cable_crunch'], hinge:['back_ext','db_rdl']},
  rounded:{reardelt:['face_pull','rev_pec_deck'], hpull:['cs_db_row','machine_row','seated_row']},
  knee:{squat:['leg_press','smith_squat','goblet'], lunge:['reverse_lunge','step_up'], legpress:['leg_press']},
  lowback:{core:['dead_bug','pallof','bird_dog'], core2:['pallof','side_plank','bird_dog'], hpull:['cs_db_row','machine_row','seated_row'], squat:['leg_press','hack_squat','goblet'], hinge:['db_rdl','back_ext']},
  shoulder:{hpush:['machine_chest','db_bench'], hpushB:['machine_chest','db_bench'], vpush:['machine_ohp','db_ohp'], ipush:['incline_db']}
};
const TPL = {
  FA:{k:'full',s:[['squat',1,'main'],['hpush',1,'main'],['hpull',1,'main'],['hamiso',2,'acc'],['latraise',2,'acc'],['bi',2,'acc'],['tri2',2,'acc'],['core',3,'acc']]},
  FB:{k:'full',s:[['hinge',1,'main'],['ipush',1,'main'],['vpull',1,'main'],['lunge',2,'acc'],['reardelt',2,'acc'],['bi2',2,'acc'],['tri',2,'acc'],['calf',3,'acc']]},
  FC:{k:'full',s:[['legpress',1,'main'],['hpushB',1,'main'],['hpull2',1,'main'],['glute',2,'acc'],['latraise',2,'acc'],['bi3',2,'acc'],['tri3',2,'acc'],['core2',3,'acc'],['traps',3,'acc']]},
  // Upper days: one chest press each (incline on A, flat on B), and every vertical pull gets a row to balance it.
  UA:{k:'upper',s:[['ipush',1,'main'],['vpull',1,'main'],['hpull2',1,'acc'],['latraise',2,'acc'],['tri',2,'acc'],['bi',2,'acc'],['chestiso',3,'acc']]},
  UB:{k:'upper',s:[['hpush',1,'main'],['hpull',1,'main'],['vpull2',2,'acc'],['latraise',2,'acc'],['reardelt',2,'acc'],['tri2',2,'acc'],['bi2',2,'acc']]},
  LA:{k:'lower',s:[['squat',1,'main'],['lunge',2,'acc'],['quadiso',2,'acc'],['hamiso',2,'acc'],['calf',2,'acc'],['core',3,'acc']]},
  LB:{k:'lower',s:[['hinge',1,'main'],['legpress',1,'main'],['glute',2,'acc'],['hamiso',2,'acc'],['calf',2,'acc'],['abd',3,'acc'],['core2',3,'acc']]},
  PA:{k:'push',s:[['hpush',1,'main'],['vpush',1,'main'],['ipush',2,'acc'],['chestiso',2,'acc'],['latraise',2,'acc'],['tri2',2,'acc'],['tri',3,'acc']]},
  PB:{k:'push',s:[['vpush',1,'main'],['ipush',1,'main'],['hpushB',2,'acc'],['latraise',2,'acc'],['tri3',2,'acc'],['tri2',2,'acc'],['chestiso',3,'acc'],['reardelt',3,'acc']]},
  QA:{k:'pull',s:[['vpull',1,'main'],['hpull',1,'main'],['latiso',2,'acc'],['reardelt',2,'acc'],['bi',2,'acc'],['bi2',2,'acc'],['traps',3,'acc']]},
  QB:{k:'pull',s:[['hpull2',1,'main'],['vpull2',1,'main'],['latiso',2,'acc'],['reardelt',2,'acc'],['bi3',2,'acc'],['bi2',2,'acc'],['traps',3,'acc']]},
  AR:{k:'arms',s:[['bi',1,'main'],['tri',1,'main'],['latraise',1,'acc'],['bi2',2,'acc'],['tri2',2,'acc'],['reardelt',2,'acc'],['bi3',3,'acc'],['tri3',3,'acc']]}
};
const SPLITS = {
  '2':{n:'Full body, twice a week', w:[['FA','Full body A'],['FB','Full body B']]},
  '3':{n:'Full body, three times a week', w:[['FA','Full body A'],['FB','Full body B'],['FC','Full body C']]},
  '4':{n:'Upper and lower body split', w:[['UA','Upper A'],['LA','Lower A'],['UB','Upper B'],['LB','Lower B']]},
  '5':{n:'Push, pull, legs, then upper and lower', w:[['PA','Push'],['QA','Pull'],['LA','Legs'],['UB','Upper'],['LB','Lower']]},
  '5arms':{n:'Upper and lower split with an arm day', w:[['UA','Upper A'],['LA','Lower A'],['AR','Arms and shoulders'],['UB','Upper B'],['LB','Lower B']]},
  '6':{n:'Push, pull, legs, twice a week', w:[['PA','Push A'],['QA','Pull A'],['LA','Legs A'],['PB','Push B'],['QB','Pull B'],['LB','Legs B']]},
  '6arms':{n:'Push, pull, legs, arm day, upper and lower', w:[['PA','Push'],['QA','Pull'],['LA','Legs'],['AR','Arms and shoulders'],['UB','Upper'],['LB','Lower']]}
};
const FOCUS_PAT = {
  arms:['bi','bi2','bi3','tri','tri2','tri3'], chest:['hpush','hpushB','ipush','chestiso'],
  back:['vpull','vpull2','hpull','hpull2','latiso'], shoulders:['vpush','latraise','reardelt'],
  legs:['squat','legpress','lunge','quadiso','hinge','hamiso','calf'], glutes:['glute','abd','hinge','lunge']
};
const AUTO = {2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,5,6],6:[1,2,3,4,5,6]};
