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

Targets: a whole muscle aims for 10–20 hard sets a week (6–20 on a cut). Muscles split into parts share that, so upper chest and mid chest each aim for half.

## Deload weeks

A lift counts as stalled when its best set of the last three sessions is no better than before. When at least 3 lifts you trained in the last 3 weeks stall, and they're at least 30% of your regular lifts, Spotter suggests a deload week (at most once every 4 weeks). During it, every exercise gets half its sets and about 85% of the weight, deload workouts don't count toward records or progression, and your normal weights return afterwards.

## Supplement reminders

Reminders are scheduled by the phone itself (Android: exact alarms, saved and scheduled again after a restart or update; iPhone: repeating calendar notifications), so they arrive even when Spotter is closed. On Android, ticking a supplement off tells the reminder to stay quiet that day.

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
