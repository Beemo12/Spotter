# How Spotter works

This document explains the architecture and the main algorithms. All of the logic lives in [`app/index.html`](../app/index.html).

## Architecture

Spotter is a single-page web app with no framework. The UI is rendered from plain functions that return HTML strings (`vToday()`, `vWorkout()`, `vPlan()` and so on). A single delegated click listener looks up `data-a="action"` attributes and calls the matching function in the `ACT` object. Bottom sheets work the same way through the `SHEETS` object.

```mermaid
flowchart TB
  subgraph Web app [app/index.html]
    S[(S: app state<br>localStorage)] --> R[render]
    R --> V[view functions<br>vToday, vWorkout, vFood...]
    V -->|HTML| DOM
    DOM -->|click data-a| ACT[ACT actions]
    ACT --> S
    ACT --> R
  end
  subgraph Native [Android / iPhone shell]
    B[window.Android bridge]
  end
  ACT -->|nat 'scheduleRest'| B
  B -->|evaluateJavascript| ACT
```

### Native bridge
The web app calls `nat('method', ...args)`, which calls `window.Android.method` if it exists and silently does nothing otherwise. That way the same file runs in a browser, on Android and on iPhone.

| Method | Android | iPhone |
|---|---|---|
| `scheduleRest(end, text)` | `AlarmManager.setExactAndAllowWhileIdle` + notification | `UNTimeIntervalNotificationTrigger` |
| `cancelRest()` | Cancels the alarm and countdown notification | Removes the pending notification |
| `vibrate(ms)` | `Vibrator` | `UINotificationFeedbackGenerator` |
| `keepAwake(on)` | `FLAG_KEEP_SCREEN_ON` | `isIdleTimerDisabled` |
| `setSecure(on)` | `FLAG_SECURE` (blocks screenshots of photos) | Blurs the app switcher snapshot |
| `saveBackup(json, name)` | MediaStore → `Downloads/Spotter`, keeps 7 | `Documents/Backups`, visible in the Files app |
| `lookupBarcode(code)` | Open Food Facts over `HttpURLConnection` | Open Food Facts over `URLSession` |
| `scanNative()` | (uses ZXing in the WebView) | `AVCaptureMetadataOutput` scanner |

Results come back by calling global functions such as `onBarcode(code, body)` and `onBackupSaved(ok, name)`.

On iPhone, `window.Android` is created by a small user script injected at document start, so the web app doesn't need to know which platform it's on. The app is served from a custom `spotter://` URL scheme, so localStorage and IndexedDB work normally.

### Storage
- **localStorage** (`spotter.v1`): profile, plan, workouts, food, sleep, settings. Saved after every change.
- **IndexedDB** (`spotter-photos`): progress photos as compressed JPEGs, separate from backups so they stay private.
- **Backups:** the whole state as JSON, once a day and after every workout.

## Progression: dynamic double progression

Every exercise has a rep range, for example 8–12. For each working set, Spotter looks at the same set from last time (`target(exercise, setIndex, range)`):

| Last time | This time |
|---|---|
| Reps at the top of the range | Smallest weight jump, aim for the bottom of the range ("+2.5 kg earned") |
| Reps inside the range | Same weight, beat the reps by one |
| Reps just below the range | Same weight, reach the bottom of the range |
| Reps more than 2 below | One weight step lighter |

Weight jumps come from your gym's settings: dumbbell steps, machine stack steps, cable steps and barbell plates. Assisted machines go the other way (less help = harder). Bodyweight exercises progress in reps, then suggest holding a dumbbell.

Warm-up and test sets are stored separately and never touch these numbers.

## Building the plan

1. **Split:** 2–3 days gets full body, 4 gets upper/lower, 5–6 get push/pull/legs or an arm day when arms are a priority.
2. **Slots:** each workout template is a list of movement patterns (horizontal press, vertical pull, hinge, curl…) with a priority.
3. **Exercise choice:** for each pattern, Spotter picks the first exercise that your gym has, that isn't on your body check's avoid list, and that isn't already in that workout. Beginners get machines before barbells.
4. **Sets, reps and rest** depend on the role (main lift or accessory), your goal and experience. Priority muscles get an extra set and go first.
5. **Trimming:** if a workout is too long for your time, or has more exercises than you allow, Spotter removes exercises in this order: not a priority muscle → a muscle that already has another exercise that day → extras before big lifts.
6. **Week balancing:** every muscle part that needs its own exercise must appear at least once a week. If trimming cut it everywhere, Spotter brings it back, or adds a new exercise for it, in place of an exercise for a part that's already trained elsewhere that week. Every day keeps at least one big lift, and priority muscles are only touched when they're trained twice.
7. **Rebalance:** if a muscle part can't reach its weekly target even with extra sets, it gets a second exercise on another fitting day, replacing an exercise for a part with more than enough.
8. **Top-up (Auto sets only):** a muscle part below its weekly minimum gets extra sets: big lifts up to 4, isolation exercises up to 5. A workout never goes past your time limit, or 4 sets per exercise on average. On a full day, a set moves from a muscle part with plenty to spare.
9. **Feedback:** "too hard" or "too easy" after a workout takes away or adds a set on two of its accessory exercises, next time and in every rebuilt plan. Exercises you didn't like are swapped out and picked last from then on.

## Muscle parts and weekly sets

Every exercise has a main muscle part and helper muscles. Bench press, for example, trains mid chest (1 set) with help from the front delts and triceps (½ set each). Weekly volume is counted that way, which is how training research usually counts sets.

| Muscle | Parts |
|---|---|
| Chest | Upper chest, mid chest |
| Shoulders | Front delts, side delts, rear delts |
| Back | Lats, upper back, traps, lower back |
| Arms | Biceps, triceps, forearms |
| Legs | Quads, hamstrings, glutes, inner thighs, calves |
| Core | Abs, obliques |

Fourteen of these need their own exercise every week: upper and mid chest, side and rear delts, lats, upper back, traps, biceps, triceps, quads, hamstrings, glutes, calves and abs. Front delts, lower back, forearms, inner thighs and obliques get enough work from other exercises.

Every muscle part has its own weekly range, because muscles differ: side delts recover fast and grow with lots of sets, while front delts already get plenty from every press. Ranges follow Renaissance Periodization's volume landmarks (Dr. Mike Israetel), adjusted for counting helper muscles as half a set, the method that best predicted growth in the largest meta-regression on training volume so far (Pelland et al., 2024, 67 studies).

Weekly hard sets (0–4 reps in reserve). Research groups are split over Spotter's parts: chest 6–8 / 10–16 / 18–22 over upper and mid chest, back 6–8 / 12–18 / 20–24 over lats and upper back.

Flat presses also count half a set for upper chest, and incline presses half a set for mid chest: both heads work in every press.

| Part | Minimum | Ideal | Maximum |
|---|---|---|---|
| Upper chest | 3 | 5–8 | 11 |
| Mid chest | 4 | 6–9 | 12 |
| Front delts | 0 | 4–8 | 12 |
| Side delts | 6 | 8–14 | 22 |
| Rear delts | 4 | 6–12 | 20 |
| Lats | 4 | 7–11 | 14 |
| Upper back | 3 | 5–9 | 12 |
| Traps | 2 | 4–10 | 16 |
| Biceps | 4 | 8–14 | 20 |
| Triceps | 4 | 8–14 | 20 |
| Quads | 6 | 10–16 | 24 |
| Hamstrings | 4 | 8–14 | 20 |
| Glutes | 4 | 8–14 | 20 |
| Calves | 4 | 6–12 | 20 |
| Abs | 0 | 4–10 | 16 |

These are for an intermediate lifter. Beginners need about 30% less, on a cut the minimum drops by 40% (less is enough to keep muscle), and advanced lifters get about 10–15% more room. Spotter warns below the minimum and above the maximum. With Auto sets, the plan builder aims for the ideal range, as long as it fits your workout time, and never plans more than the maximum. The full table is `VOLUME` in `app/js/training/muscle-parts.js`.

### Per workout

- **Exercises:** at most 7 on upper body days, 6 on leg days (Auto). Upper A starts with a press, Upper B with a row; Lower A with a squat, Lower B with a hinge.
- **Working sets:** at most 22 on upper days, 18 on leg days (2 fewer for beginners).
- **Per muscle:** 6–8 direct sets when it's trained twice a week (back 8, chest, quads and side delts 7, the rest 6). Once a week: 8, or 10 for a big muscle.
- **Per exercise:** 2–4 sets. Big lifts keep at least 3 (2 for beginners).
- **Order:** big lifts first, isolation after, abs last. Priority muscles go first within each group.
- **Filling sets:** two rounds. First every muscle to the bottom of its ideal range, then toward a target (beginners low, intermediates middle, advanced high). Full days move sets from muscles with plenty to muscles that need them.
- **Cutting sets:** fewer accessory sets first, priority muscles last. Above the weekly maximum, an extra exercise is dropped if the muscle still stays in range.
- Traps no longer need their own exercise: rows, raises and deadlifts cover them.

Sources: Pelland et al. 2024 (PMC8884877 and follow-ups), RP Strength volume landmarks and frequency guide.

## Splits

Pick a known split (full body, upper/lower, push/pull/legs, Arnold, bro split, Sam Sulek style and more), build your own from 18 day types, or let Spotter choose. Every split runs through the same volume rules above.

**Let Spotter choose** builds every split that fits your days and scores it: muscle parts in their ideal range, muscles trained twice a week (2× beats 1× at the same weekly sets), priority muscles count double and like 3×, nothing above its maximum. Beginners get a small bonus for simple splits (full body, upper/lower). The code is in `app/js/plan/splits.js`.

## Find your best split

Questions: training history (new, on and off with how long this time and how long you usually lasted, or steady with years), days, minutes, goal, priority muscles, style (whole body more often or one or two muscle groups a day) and sleep. Experience follows from the history. Spotter builds every split for your days with the real planner, scores them (see Splits), and picks the best, within your style if you chose one. On and off and back less than a month: 2 comeback weeks at beginner volume (`comebackUntil`). Under 6 hours of sleep: Auto sets aim for the bottom of the ideal range. Code: `app/js/features/split-quiz.js`.

## At the gym (Android)

Android's built-in proximity alerts (`LocationManager.addProximityAlert`, 150 m) in `android/src/app/spotter/gym/Geo.java`. Arriving: a notification to start the next workout (at most once per gym per 3 hours, not during a workout), and the app switches to that gym when opened. Leaving with a workout open: a reminder to finish. Needs location "Allow all the time" to work in the background. Locations are stored only on the phone. JS side: `app/js/features/geo.js`.

## How sets are filled

1. Templates give each exercise its starting sets.
2. Missing muscle parts get an exercise (on a day with room first, otherwise in place of something with sets to spare; abs, with no weekly minimum, go first).
3. Every workout is brought under its limits.
4. Three rounds of top-up: every part to its minimum, then its ideal range, then its target. When a day is full, sets move from parts that are above the round's level.
5. Parts above the maximum lose sets, then a duplicate exercise.
6. Big lifts first, isolation after, abs last.

Tested with `tests/audit.js`-style runs over about 2,500 random profiles: with Auto settings, misses remain only where time or days make the minimum impossible (mostly 45-minute workouts or splits that train a muscle once a week on 2–3 days), and Spotter says so with a fix it has tested.

## How each muscle felt
After a workout you rate up to 6 muscles you trained (the ones with the most sets): **Easy** (barely felt it, recovered well), **Good** or **Too much** (still sore from last time, or wiped out). This follows the idea behind RP Hypertrophy's pump, soreness and workload check-ins, folded into one question so it takes seconds.

Spotter works the result out again from your last 8 weeks of ratings every time the plan builds, so editing or deleting a workout keeps it right:
- Easy: +1 set a week for that muscle, up to +4.
- Good: no change.
- Too much: back off at once, to 1 set below where you were (down to −3).
- A deload week starts it over.

Extra sets go to isolation exercises with the fewest sets first, and only while the exercise stays at 4 sets or fewer (5 for an isolation exercise), the workout stays under its per-muscle and total limits, and no muscle part (including helper muscles) passes its weekly maximum. Fewer sets come off accessories first, never below an exercise's minimum. Famous programs skip this: they are done as written.

## Famous programs
StrongLifts 5×5, GZCLP, PHUL and Reddit PPL are stored as fixed workouts: exercise, sets, rep range and rest. If your gym lacks the equipment, Spotter swaps in the closest exercise for the same muscle part. Progression is Spotter's own (hit the top of the rep range and that set gets heavier), which for 5 × 5 works like the original: 5 reps on every set, then more weight. AMRAP sets and the original failure stages of GZCLP are not copied.

## Exercise rules
- **One chest press per upper or full-body workout.** Two presses on one day tire your triceps and front delts before the rest of the workout. Upper day A gets the incline dumbbell press, upper day B the flat press. If chest needs more sets, the planner adds a fly, never a second press. Push and chest days may have two.
- **Pulls balance presses.** An upper day with a pulldown always gets a row, and an upper or full-body day with a press always has a pull. If there is no room, the row replaces the accessory with the most sets to spare that week.
- **Triceps:** overhead cable extensions come first (they train the long head in a stretch), lighter pushdowns second.
- **Only one chest day a week?** Then a second press is allowed, so chest still gets enough work.
- **Swap for good:** swapping with "Never give me … again" puts the old exercise on your never list and the new one on your favourites, so it replaces it in every workout and after every rebuild.
- **Shorter workouts:** Your split › Workout size › Exercises per workout can cap every workout at 4 or 5 exercises. The rules above still hold.

## Split vs. how often you really train
A 5-day rotation done 3–4 times a week slides across the calendar: each workout comes round every 9–10 days, so most muscles are trained less than twice a week. Once you have 4 weeks of history, Spotter compares your workouts per week with your plan. If you train at least one day a week less than planned, Plan shows how many days you really train and the best split for that number. One tap switches it and keeps the gym days you already use, as spread out as possible. "Keep" hides it for 4 weeks.

## Back-to-back days
A muscle needs about 48–72 hours to recover from a hard workout. When two of your gym days follow each other (Sunday to Monday counts too), Spotter counts how many muscle parts get at least 1.5 sets on both days. It tries every order of your workouts (the first one stays first) and keeps the one with the least overlap. "Let Spotter choose" takes 0.8 points off a split for every overlapping muscle part, so with Monday, Tuesday and Wednesday it picks a split like Push/Pull/Legs or Arnold over 3 full-body days. If you choose a split that still overlaps, the Gym days sheet says so.

## Sharing recaps
A recap picture is drawn on a 1080 × 1920 canvas (story size): the big number, four stats, the days you trained and your biggest gains. On Android it is written to Spotter's private cache and handed to the app you pick through a small read-only content provider, so no storage permission is needed. On the web it uses the Web Share API, or downloads the picture.

## Extra day
Pick muscles and Spotter takes 2 exercises per muscle when you pick 1 or 2, otherwise 1 (6 at most), favourites first, each at 3 sets. You can add your own and save the day. It is logged like any workout (so it counts in your week, your recovery and the muscle map) but doesn't move the plan to the next workout. Muscles that are still recovering are marked.

## Health Connect
Android 14 and newer have Health Connect built in. Spotter writes each finished workout as an `ExerciseSessionRecord` of type strength training, with its title and the sets as a note. Each record has a client id (`spotter-<workout id>`), so sending it again updates it instead of duplicating it. The Java code uses reflection, so the app still builds against an older `android.jar` and runs on older phones, where the option says it needs Android 14. Spotter asks for `WRITE_EXERCISE`, and for `READ_STEPS` only when you switch on Steps.

**Steps** are read with Health Connect's `aggregate` call (`StepsRecord.STEPS_COUNT_TOTAL`) for each of the last 7 days, local midnight to midnight. Health Connect merges steps from Samsung Health, Google Fit and watches without counting them twice. Spotter reads them when the app opens or comes back to the front, at most once a minute, and keeps 60 days. The default goal is 8,000 a day: in Paluch et al. (2022, Lancet Public Health, 15 studies) the drop in mortality levelled off around 6,000–8,000 steps a day for people over 60 and 8,000–10,000 for younger adults.

## Missed a day
When a planned gym day this week went by without a workout, Spotter looks at the days left this week (R) and the next workouts in your rotation (one per day, plus one per missed day). It tries every plan that keeps them in order: each day gets one workout or two combined, and the last ones may wait until next week. A combined workout takes the main lifts of both, then the exercises for the muscles that still need the most sets this week, within the normal limits (6 exercises, 20–22 sets, your time plus 10 minutes, one chest press). Each plan is scored by how close every muscle part gets to its weekly target (counting what you already did this week), minus a penalty for the same muscles on back-to-back days. Spotter only changes your week when the best plan beats simply carrying on. After the combined workout, the rotation moves past both workouts. The change ends with the week.

## Gym visits
Arriving within about 150 m of a gym (Android proximity alert) starts a visit: a "Welcome" notification with a running timer (an ongoing notification with a chronometer). Leaving ends it with a goodbye and the time spent, if it lasted 10 minutes or more. Coming back within 10 minutes continues the same visit, so GPS jumps don't split it. Because background location checks are infrequent on modern Android, the app also takes one location fix when it opens (at most every 4 minutes): within 200 m of a gym starts a visit, more than 400 m away (with an accurate fix) ends it. The last 60 visits are kept on the phone.

## Deload today
From the ⋯ menu in a workout. The undone working sets of every exercise are cut to half (rounded up, done sets stay), targets drop about 15% like in a deload week, and the workout is saved as a deload: no personal bests, no weight increases, and your normal targets come back next time.

## Recovery

Per muscle part, Spotter looks at the last 4 days: sets on that part in each workout (helpers count half) and the hours since. A big muscle (chest, back, quads, hamstrings, glutes) needs about 72 hours after hard training, a small one about 48, scaled by sets (×0.5 for 3 sets up to ×1.5 for 9 or more). Under 60% of that is Recovering, 60–99% Almost ready, then Ready. Code: `app/js/features/recovery.js`.

## Overreaching warnings

Red flags from research: lifts going down (the last two times both 5% under your best before), 2 workouts that felt too hard in 2 weeks, under 6 hours of sleep a night, or feeling tired or exhausted in the weekly recap. Two flags, or 2 lifts going down, suggest a deload week (lighter weights, half the sets). Not within 3 weeks of the last deload.

## Deload weeks

A lift counts as stalled when its best set of the last three sessions is no better than before. When at least 3 lifts you trained in the last 3 weeks stall, and they're at least 30% of your regular lifts, Spotter suggests a deload week (at most once every 4 weeks). During it, every exercise gets half its sets and about 85% of the weight, deload workouts don't count toward records or progression, and your normal weights return afterwards.

## Supplement reminders

Reminders are scheduled by the phone itself (Android: exact alarms, saved and scheduled again after a restart or update; iPhone: repeating calendar notifications), so they arrive even when Spotter is closed. On Android, ticking a supplement off tells the reminder to stay quiet that day.

## Your plan, your way

- **Your own exercises** are saved with their main muscle part, helper muscles, equipment, type, rep range, rest and weight jumps, and work everywhere built-in exercises do. Deleting one removes it from your plan but keeps your history.
- **Your changes last.** Every swap, added or removed exercise and superset is remembered as a small instruction (for example "swap A for B on Upper A"). When the plan rebuilds because you changed your days, goal or workout size, Spotter applies them again. Rebuild lets you keep them or start fresh.
- **Multiple plans.** A plan is its settings (days, split, workout size, goal, training style) plus your changes. Switching saves the current plan and builds the other one. History and weights are shared.
- **Supersets** pair an exercise with the next one: after a set of the first you go straight to the second, and rest only after that.
- **Drop sets** come straight after your last set, about 20% lighter, for as many reps as you can. Like warm-up and test sets, they don't change your progression.

## Focus mode

During a workout, Spotter shows one exercise at a time by default:

- **The muscle map, zoomed in** on the exercise's main muscle (in your accent colour) with its helper muscles in a softer shade. It's the same drawing as on the Profile tab: Spotter measures the muscle with `getBBox()` and moves the SVG's `viewBox` onto it, so when the next exercise trains a different muscle, the camera glides over.
- **Big − and + buttons** for weight and reps, pre-filled with your target. The weight changes by your gym's real weight steps (for example 2 kg dumbbells), seconds by 5 for timed exercises. You can still tap the number to type.
- **One Log set button.** It uses exactly the same logging, progression and rest timer as the list, so both views always agree.
- **A rest screen** with a countdown ring, −15/+15/Skip and a preview of your next set.
- **Swipe** left or right to change exercise, or open the Overview (the full list) with ☰.

Look and feel › Workout screen lets you choose Focus mode or List as the default.

## How the screen updates

Every screen is a function that returns HTML for the current state. Replacing the whole screen with that HTML on every change is simple, but you can see it: photos flash, drawings are rebuilt, and a text field loses your cursor while you type.

So Spotter uses a small DOM diff, `morph()`, of about 30 lines. It parses the new HTML into a `<template>`, walks it next to what's on screen, and only changes what differs: text, attributes, or a node that's really new. Everything else, like the photo on Today or the muscle map drawing, stays the same element. A text field you're typing in is never overwritten. Events are handled once on the whole document, so nothing needs to be re-attached after an update.

## Strength ranks

```
estimated 1RM  = weight × (1 + reps / 30)                       (Epley)
your standard  = standard(exercise) × (effectiveBW / 75)^0.67 × sex × age
ratio          = your best estimated 1RM / your standard
```

- `standard(exercise)` is a typical intermediate lift for a 75 kg man aged 18–39.
- The 0.67 power (allometric scaling) reflects that strength grows with body size, but less than linearly.
- `effectiveBW` uses height: weight above a BMI of 27 only counts for 35%, so extra fat doesn't inflate the standard.
- Sex factor: 0.55 for upper body, 0.7 for legs. Age factor: lower under 18 and from 40.

| Ratio | Rank |
|---|---|
| < 0.6 | Iron |
| 0.6 – 0.9 | Bronze |
| 0.9 – 1.25 | Silver |
| 1.25 – 1.6 | Gold |
| ≥ 1.6 | Diamond |

## Insights

For each workout, Spotter compares every exercise with your best on it so far, and averages that into a performance score. It then splits workouts into groups using your logs:

- slept 7+ hours that night, or less
- ate in the 4 hours before, or not
- took a pre-workout, or not

A difference is only reported when both groups have at least two workouts, and only when it's bigger than 2%. For weaker days (more than 3% below your best), it compares sleep, food and calories with your good days and reports the differences it finds.

Other checks: stalled lifts (no improvement in the last 3 sessions), weight change per week against your goal, protein against your target, average sleep, late caffeine and consistency.

## Caffeine safety

| Rule | Source |
|---|---|
| Up to 200 mg at once for healthy adults | EFSA (2015) |
| Up to 400 mg a day for healthy adults | EFSA (2015) |
| Up to 3 mg per kg a day for under-18s | EFSA (2015) |
| About half is still in your body after ~5 hours | Typical caffeine half-life |

## Weekly check-in score

| Part | Points |
|---|---|
| Workouts done out of planned (counted so far, for a week in progress) | 40 |
| Average sleep compared with 7.5 hours | 20 |
| Average protein compared with your target | 20 |
| Exercises that went up or stayed the same | 20 |

Parts without data count as half points, so not logging isn't punished too hard.
