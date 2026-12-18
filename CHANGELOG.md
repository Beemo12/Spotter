# Changelog

## 3.4.0
Your coach listens.

- **Progress photos: before and now.** The photos page opens on your first and latest photo (same pose) side by side, with how long between them. Compare shows them side by side or with a slider. **Share to your story** makes a story picture: "This was me before. This is me now." with a small Spotter mark in the bottom right. Your weight is only shown if you switch it on. Pick any two photos yourself, filter by pose, and photos from your gallery keep the day they were taken (or change the date in the viewer).
- **Stay fit** is now its own plan: full-body workouts with a squat, a push, a pull, balance or a farmer's walk, and core, with fewer sets than a muscle plan (WHO and ACSM advice for adults and older adults). Side delts, arms and calves no longer get their own exercises just to hit a number. 55 and older: balance and carrying are never the first thing cut for time. Cardio is switched on, so the 150 minutes a week show up too.
- **Feet and inches:** using pounds? Your height is asked in feet and inches.
- **iPhone app updated to 3.4.0** (from 2.3): everything above, plus the iPhone share sheet for Share to your story, notifications in your language, and a status bar that follows your theme. Health Connect, steps and gym visits stay Android only. `bash tools/ios_sync.sh` updates the iPhone app files.
- **Train at home or with bodyweight only:** the setup (and Your gyms) asks where you train: a gym, at home, or bodyweight only. 28 new exercises for home and calisthenics (push-up and squat versions from easy to hard, table rows, band work, rings). Spotter picks a version that fits your level, and when you hit the top of the reps it tells you the harder version to move to. No bike? The warm-up starts with jumping jacks.
- **Something hurts today:** in the ⋯ menu during a workout. Pick shoulder, lower back or knee and today's exercises that load it are swapped (or skipped when there's no safe swap). Only today: your plan stays the same. Sore all over? Make it a deload.
- **A real strength plan:** experienced and want to get stronger? Spotter's pick is now a squat day, bench day, deadlift day and press day (or 2, 3, 5 or 6 days), each starting with its big lift heavy at 3–5 reps (4–6 for intermediates) with long rests, then a lighter version of another big lift and accessories.
- **Warm-up sets on your first heavy lift:** 2 lighter sets (3 when you work at 6 reps or fewer) are added to the first heavy exercise of the day. The exercises after it go straight to working sets.
- **How Spotter looks, in the setup:** coach me or keep it simple, one exercise at a time or a list, text size (Normal, Large, Extra large) and light or dark. Text size is also in Look and feel.
- **How did each muscle feel?** After a workout you rate up to 6 muscles you trained: Easy, Good or Too much. Easy adds a set a week for that muscle (up to 4 extra), Too much takes sets away right away. Always inside the weekly maximum and the limits for one workout. A deload week starts it over. This replaces the old "Too easy / Too hard" rating for the whole workout.
- **Extra day:** on a rest day, pick the muscles you want to hit (Spotter picks the exercises) or add your own. Shows which muscles are still recovering. Save it and start it again with one tap. It counts toward your week but doesn't move your plan along. On the rest-day card and in Pick a workout.
- **Famous programs** in Your split: StrongLifts 5×5, GZCLP, PHUL and Reddit PPL, done as written with Spotter's weight progression. Missing equipment is swapped for the closest exercise your gym has.
- **Health Connect** (Android 14 and newer): every finished workout is saved as a strength training session, so it shows up in Samsung Health, Google Fit, Fitbit and other apps. Spotter only writes, never reads. Settings › Your data.
- **Steps** (an Extra, Android 14 and newer): today's steps from Samsung Health, Google Fit or a watch through Health Connect, under your week on Today. Tap for the last 7 days and a daily goal (8,000 by default).
- **Share to your story:** every weekly, monthly and yearly recap has a Share button that makes a story-sized picture (1080 × 1920) and opens the share sheet for Instagram, WhatsApp, Snapchat and more.
- **Show me around:** a short tour that lights up where everything is. Runs once after setup (and once after this update), and any time from Settings › About.
- **Gym days:** new users pick their own days ("Let Spotter pick" is off by default), and tapping days sets how many. Workouts on back-to-back days now train different muscles: Spotter orders them that way, prefers splits that allow it, and warns you when it can't.
- **Smarter upper days:** one chest press per upper or full-body workout (incline on one upper day, flat on the other), so you don't run out of steam halfway. Extra chest work goes to flyes. Every upper day with a pulldown also gets a row, and a chest press always comes with a pull. Overhead triceps extensions come first.
- **Your split follows how often you really train:** if the last 4 weeks show clearly fewer workouts than your plan has days (like 14 workouts on a 5-day plan), Plan says so and switches you to a split for the days you actually make in one tap, keeping your own gym days.
- **Swap an exercise for good, right from Today:** open the exercise list under today's workout and tap an exercise to swap, superset or remove it without starting. Swapping can be for good ("Never give me … again"): it's replaced in every workout and Spotter won't pick it again.
- **Reviewed against the research (with Gemini's audit):**
  - fat loss keeps 90 s or more of rest on compound lifts
  - a big weight jump now asks for 2 extra reps first instead of 3
  - the weight only goes down after 2 bad workouts in a row
  - "Easy" ratings add up to 3 extra sets (was 4), counted over the last 6 weeks (was 8)
  - at most 6 exercises and 20 sets on upper days (22 full body) by default
  - a second chest press is allowed when chest has only one day a week
  - muscle recovery is labelled as an estimate
- **Gym visits:** when you arrive at your gym, "Welcome to Basic-Fit!" and a gym timer on your lock screen and on Today. When you leave, the timer stops: "Nice work! 1 h 12 min at Basic-Fit. Have a good rest." Spotter also checks your location when you open the app, because Android's arrival alerts can be slow when the phone is in your pocket. "I'm done" ends it by hand.
- **Focus mode tools:** − Set, + Set and Remove exercise right under Log set, and a ⋯ menu to make today a deload (half the sets left, about 15% lighter, doesn't count against your progress) or the whole week.
- **Missed a day? No problem:** when a planned gym day goes by, Spotter re-plans the rest of the week. It tries every way to fit the workouts that are left into the days that are left (two can become one combined workout, like Push + Pull, or a catch-up full body), keeps the one that trains your muscles closest to their weekly targets without long workouts or the same muscles on back-to-back days, and only changes anything when that's clearly better than carrying on. Only for that week, with one tap to keep your normal plan.
- **Your year:** Profile shows 12 small months with a square for every day, lit on the days you trained, with the count per month and for the year. ‹ › flips years, and tapping a month opens its recap. The yearly recap uses the same picture.
- **Fixes from a 5-person test run:**
  - Workouts now fit the time you picked (a 45-minute plan was coming out at 55–65 minutes).
  - The Progress tabs no longer push the page sideways in longer languages.
  - The ramp-up tip and the "Not tested yet" list are translated.
- **Fixes from a glute-focused test run:**
  - Saying yes to food tracking in the setup now keeps it on.
  - Your warm-up (with your pelvic tilt drills) is the first step of a Focus-mode workout.
  - Priority muscles keep their extra sets: the key exercise (hip thrusts for glutes) loses sets last, and a priority muscle may go about 20% above the usual weekly maximum.
  - "How did each muscle feel?" asks about your priority muscles first.
  - Back on Food goes to where you came from. Cardio and pre-workout only show once you turn them on. Estimated maxes are rounded.
- **Fixes from a new-user test run:**
  - During a workout the tab bar steps aside, so Log set is always in reach, and the screen starts at the top after every set.
  - Levels and XP stay hidden when Levels and badges is off, and levels take longer to earn.
  - Settings shows the tab you came from, and Extras and Your data have their own pages, so Settings is one screen.
  - Workouts with the same name are called A, B and C. The Today card has labelled See exercises and Change workout buttons.
  - Setup starts with empty age, height and weight fields instead of guesses, and asks your gym's name.
  - After a workout you rate 3 muscles instead of 6, and each exercise has clear Not for me and Loved it buttons.
  - Skipped days are crossed out in your week and calendar, and Skip today says honestly what will happen.
  - No exercise gets more than 4 sets, and no muscle goes over its weekly maximum.
  - A new lifter's profile shows total sets instead of 0 records, and explains that everyone starts at Iron.
- **Your language:** Spotter speaks Dutch, German, French, Spanish and Russian, with English as before. It follows your phone's language, and you can pick another one on the welcome screen or in Settings › Language. Almost everything is translated, including exercise instructions, notifications and the pictures you share.
- **Skip today:** a button next to Start workout on a planned day. Spotter fits the rest of your week around it, and Undo skip brings the day back.
- **Android 16:** Spotter targets Android 16. The app draws behind the status and navigation bars the way new Android versions require, and the back gesture uses the new system.
- New users no longer see "What's new" right after setup.
- Under the hood: the code was cleaned up. Features add themselves to screens through named spots instead of rewriting other code, and unused code was removed.
- The Android build now stops on a Java compile error instead of packing old code.

## 3.3.0
A cleaner Spotter: every feature has one place, and less on every screen.

- **One Settings screen** behind ☰ on Today, Plan, Progress and Profile. It replaces the menu, More, and the separate settings screens.
- **Today** shows your workout and your week, nothing else unless you switch it on.
- **Extras** stay off until you want them, one switch each in Settings: food tracker, pre-workout caffeine, supplements, cardio, progress photos, levels and badges, several plans, reps in reserve, and gym detection. Existing users keep what they already use.
- **Workout screen:** weight, reps and Log set. Drop sets and rest-pause sets moved into the ⋯ menu of each exercise.
- **Plan:** a sets-per-muscle chart for your plan and for this week. Gym days and workout size moved into Your split.
- **Progress:** Recaps are a tab (weekly, monthly, yearly). Your review is in the yearly recap.
- **What's new** pops up once after an update, then lives in Settings › About.
- Removed: the Quick log card, the More page and the duplicate menu links. Notes are no longer offered; old notes stay readable in Settings.

## 3.2.0
Your best split, and Spotter knows when you're at the gym.

**Find your best split**
- A short story you tap through, like the weekly recap: have you trained before, on and off or steadily, how long you've been going this time, your days, time, goal, priority muscles, what you like and how you sleep.
- Spotter builds every split that fits and explains the best one in plain words: why it fits, your week, sets per muscle, and what to do.
- Coming back after a break: your first 2 weeks get fewer sets, so you don't get wrecked and quit.
- Short on sleep: sets aim for the bottom of the ideal range.

**At the gym (Android)**
- Save your gym's location once. When you arrive: a nudge to start today's workout, and Spotter switches to that gym's equipment. When you leave with a workout open: a reminder to finish it.
- Off by default. Your locations never leave your phone.

**Smarter sets**
- Every muscle part gets its weekly minimum first, then its ideal range, then its target.
- Leg days get room for every leg muscle when you train legs once a week. Full body days can have up to 25 sets.
- Abs (no weekly minimum) make room first when a workout is full.
- A muscle that's short on sets gets an extra exercise on a day with room, instead of swapping out a big lift.
- "Too easy" after a workout only adds sets where they're safe: never past a muscle's maximum or the workout limits.
- When a muscle is short, Spotter tries each fix for real and only suggests the ones that work.
- Big weight jumps (more than 12% heavier) wait until you can do 3 extra reps.

## 3.1.0
Easier to find, and more ways to train.

**Easier to find**
- One menu button, top right on Today, Plan, Progress and Profile: profile settings, your split, your gyms, recaps, look and feel, settings and more.

**Your history**
- Edit any past workout: weights, reps, sets, exercises, date and length. Your next weight suggestions update with it.
- Log a workout you did without your phone, starting from one of your plan's workouts.
- Recaps for every week, month and year. The current week isn't graded until it's over.
- A year of training at a glance, lifetime kilos lifted, and your strength compared with your body weight.
- Save your history as a CSV, and bring it in from Strong, Hevy or FitNotes.

**Training**
- 56 new exercises (149 in total): single-arm pushdowns and cable curls, preacher curls, chin-ups, close-grip pulldowns, Pendlay rows, deadlifts, sumo deadlifts, front squats, Nordic curls, cable pull-throughs, ab wheel, woodchops and more.
- Recovery on the muscle map: recovering, almost ready or ready, per muscle part.
- Rest-pause sets: 15 seconds rest, then as many reps as you can with the same weight.
- Pyramid sets, per exercise: heavier with fewer reps every set.
- Optional: log how many reps you had left in the tank (RIR) after each set.

**Gyms**
- Several gyms, each with its own name, equipment, dumbbells, plates and weight jumps. Switch and your plan rebuilds with what that gym has.

## 3.0.0
The biggest update yet: a new look, splits you can pick or build, and training volume based on research.

**New look**
- Dark first with a Volt accent, real gym photos, and bigger buttons (at least 48 px) that are easy to tap mid-set.
- Make it yours: accent colour, light or dark, corners, tab order, cards on Today, and three styles: Default, Light and Effects.
- New app icon.

**Splits**
- 13 known splits: full body, upper/lower, push/pull/legs, PPL x2, PPL + upper/lower, upper/lower + arm day or leg day, Arnold, bro split, and Sam Sulek style.
- Build your own split from 18 day types.
- Let Spotter choose: it scores every split for your days, goal, experience and priority muscles, and tells you why it picked one.

**Sets that fit you**
- Weekly sets per muscle part follow training research: a minimum, an ideal range and a maximum.
- Per workout: at most 6–8 sets per muscle, 22 sets on upper days, 18 on leg days, and 7 exercises.
- Big lifts come first. Sets are shared fairly, so one muscle can't take them all.
- Early warnings: if lifts go down, workouts feel too hard, or sleep drops, Spotter suggests a deload week.

**Workouts**
- Focus mode: one exercise at a time with big numbers. Tap a finished set to fix it.
- Supersets, drop sets, warm-up and test sets.
- kg or lbs, a plate calculator that follows what you type, and a machine's own weight for records.
- Just let me log: no XP, badges, tips or recaps.

**Your plan, your way**
- Your own exercises, edits that stay when the plan rebuilds, and several plans.
- Muscle map with 19 muscle parts, front and back, on one Iron to Diamond scale.

**Removed**
- The massage chair timer.

**Note:** the iPhone app stays on 2.3 for now.

## 2.3.0
**Profile settings**
- A new Profile settings page with everything in one place: about you, goal and nutrition, schedule and split, training style, priority muscles, exercises, body check, your gym, and what happens during workouts. Changes apply right away.
- Choose your own split: full body, upper and lower, push/pull/legs, or upper and lower with an arm day.
- Training style: heavier or lighter rep ranges, how hard to push each set, shorter or longer rests, free weights or machines, and per-set or classic progression.
- Up to 3 priority muscles, including muscle parts like side delts or upper chest.
- Favourite exercises are picked first; exercises on your "never give me" list are never used.
- Optional body fat, years of training, goal weight, activity outside the gym and protein target (1.6–2.2 g per kg).

**After every workout**
- Two-tap feedback: how it felt (too easy, just right, too hard) and which exercises you didn't like or loved. Spotter swaps out exercises you didn't like, adds the ones you loved to your favourites, and adjusts the sets of that workout next time.

**Supplements**
- Track creatine and other supplements with a daily check-off and a streak.
- Reminders at the times and days you choose, even when Spotter is closed and after a restart. A reminder stays quiet if you already ticked it off that day.

**Deload weeks**
- When several lifts stall at once, Spotter suggests an easy week: lighter weights and half the sets. Your progress picks up where it left off. You can also start one yourself.

**Smarter plans**
- Sets per exercise is now Auto (2–5 sets, so every muscle part reaches its weekly target) or a fixed 2, 3 or 4.
- When a muscle part can't reach its target with one exercise, it gets a second one on another day. On a full day, Spotter moves a set from a muscle part with plenty to spare.
- Extra sets never make a workout longer than your time limit.
- Fixed: the "not enough sets" warning stayed on even with the biggest workouts, and its advice didn't match your settings. A muscle part at 80% of its target now counts as enough.

## 2.2.0
**Your week, wrapped**
- A full-screen story you tap through, in the style of Spotify Wrapped: workouts done, total weight lifted, sets that beat last time, personal records, sets per muscle, recovery and your week score.
- The weekly check-in compares every set with last time and flags muscles that got too little.

**Muscle parts instead of muscle groups**
- Spotter now tracks 19 parts: upper and mid chest; front, side and rear delts; lats, upper back, traps and lower back; biceps, triceps, forearms; quads, hamstrings, glutes, inner thighs, calves; abs and obliques.
- Honest set counting: an exercise's main muscle counts as 1 set, helper muscles as half a set.
- Every week, 14 muscle parts get their own exercise, including traps and rear delts, and parts just below their minimum get an extra set.
- The Plan tab warns ahead of time when your workout size can't give every muscle part enough sets.
- Swapping for the "same muscle" now means the same muscle part, like upper chest.

**Other**
- Android builds use a stable Android version.

## 2.0.2
- The rest timer now names the right set when warm-up sets come first.
- First version built from this repository.

## 2.0.1
- Test sets start empty: you choose the weight you want to check.
- After a test set with a different weight, Spotter asks if you want to use it for today's working sets.

## 2.0
- Warm-up sets and test sets. They don't count toward progress, records, XP or strength ranks.
- "Add as warm-up sets" button on the ramp-up hint.

## 1.9
- Weekly check-in with a week score out of 100 and one focus for next week. +30 XP.
- Restore now opens straight to backup files.

## 1.8
- Pre-workouts: 22 popular products with caffeine per scoop, barcode scanning, EU safety warnings.
- Pre-workout snack timer and advice on carbs during your workout.
- Sleep logging.
- Your review: progress since day one, strength per exercise, and personal insights.
- Big photo compare with Back and Next.
- Copy your whole profile for AI feedback.
- New signing key (one-time reinstall needed).

## 1.7
- Swap an exercise for the same or a different muscle, with a warning that explains the trade-off.
- New home screen that shows today's exercises, with small tiles for weight, sleep, cardio and the massage chair.

## 1.6
- Every muscle group gets trained at least once a week, even with short workouts.

## 1.5
- Choose exercises per workout, sets per exercise and time per workout.

## 1.4
- Food gets its own tab.

## 1.3
- Rest timer notifications with the screen off.
- Barcode scanner for food, saved meals and automatic daily backups.
- Private progress photos behind a PIN.
- Workout calendar and cardio logging.

## 1.2
- Type any weight, like 4.8 kg on a cable.
- Music suggestions removed.

## 1.1
- The science behind every exercise, a "How a workout works" guide, and body check explanations.
- Bigger food tracker: macros, meals, water, custom foods.
- Skip or remove exercises and warm-up drills.
- Levels, XP, badges and the strength map.

## 1.0
- First Android app.

## Before 1.0 (web app)
- Plan by weekday, guided Start / Stop sets, silent rest timer.
- Massage chair timer, notes, daily weigh-ins.
- Onboarding with goal, schedule, priority muscles, body check and gym equipment.
