# Tests

Each test loads the built app in [jsdom](https://github.com/jsdom/jsdom) and clicks through it like a person would.

```bash
python3 tools/build.py          # builds dist/index.html
npm install jsdom               # once
node tests/splits.test.js       # one test
for t in tests/*.test.js; do node "$t"; done
```

| Test | What it checks |
|---|---|
| `audit.test.js` | Builds plans for about 2,500 random profiles and checks every set rule: weekly minimum and maximum per muscle part, sets per muscle per workout, workout totals, exercise count, time and equipment |
| `longrun.test.js` | Follows a plan for 12 weeks and looks for bad targets and weight jumps |
| `splits.test.js` | Every split against the limits, Spotter's pick, the split picker and building your own |
| `hist.test.js` | Editing past workouts and logging a missed one |
| `sets.test.js` | Rest-pause, pyramid sets and reps in reserve |
| `gyms.test.js` | Several gyms with their own equipment |
| `geo.test.js` | Arriving at and leaving the gym, with a fake Android bridge |
| `csv.test.js` | CSV export and import from Strong and Hevy |
| `weekfix.test.js` | Missed days: re-planning the rest of the week on a fake Thursday, limits, undo, next week |
| `i18n.test.js` | Every translation has all five languages with matching placeholders, dates and exercise names inside sentences, and no untranslated text on the main screens in Dutch, German, French, Spanish and Russian |
| `new34.test.js` | Muscle feel ratings and their safety limits, famous programs, the extra day, Health Connect and steps with a fake Android bridge, back-to-back gym days, recap sharing and the tour |
| `recov.test.js` | Overreaching warnings |
| `m3.test.js`, `edit.test.js` | kg and lbs, plate calculator, fixing a logged set |
| `exnew.test.js` | All 149 exercises load, have muscles and show up as swaps |
| `sweep.test.js` | Opens every screen in kg and lbs and fails on any error |
