# Spotter's source code

Open `index.html` in a browser to run Spotter straight from these files. For Android and the web version, `tools/build.py` bundles everything into one file, `dist/index.html`.

## Where things are

| Folder | What's in it |
|---|---|
| `css/` | `base.css` (original styles), `fonts.css`, `design.css` (the 3.0 look and tab bar), `screens.css` (one section per screen), `touch.css` (every tap target at least 48 × 48 px) |
| `js/data/` | Content you can edit: **`exercises.js`**, `warmups.js`, `foods.js`, `preworkouts.js`, `learn.js`, and `musclemap.js` (generated, don't edit) |
| `js/core/` | State and saving, small helpers, how screens are drawn (`render.js`, `morph.js`) |
| `js/training/` | The training logic: progression and plan building (`rules.js`), strength ranks, muscle parts and weekly sets, deloads |
| `js/plan/` | Workout templates (`templates.js`) and splits: presets, build your own, Spotter's pick (`splits.js`) |
| `js/views/` | One file per screen: `today.js`, `workout.js`, `plan.js`, `progress.js`, `profile.js`, `muscle-map.js`, `setup.js`, settings and more |
| `js/actions/` | What happens when you tap something |
| `js/features/` | Check-ins, the weekly recap, reviews, cardio, photos, barcodes, the Android bridge, and `my-plan.js` (your own exercises, plan edits, multiple plans, supersets, drop sets), `history-edit.js`, `recaps.js`, `recovery.js`, `set-types.js`, `gyms.js`, `csv.js`, `menu.js`, `geo.js` (at the gym), `split-quiz.js` (find your best split), `simplify.js` (loaded last: decides what shows where, Extras, the one Settings screen) |
| `js/ui/` | Theme colours, Look and feel, the tab bar |
| `js/main.js` | Starts the app |
| `img/` | The gym photos (credits in `img/CREDITS.md`) |

## Adding an exercise

Open `js/data/exercises.js`. The comment at the top explains every field. Copy a similar exercise, give it a new `id`, and change what's different. For example:

```js
{id:'cable_curl_single', name:'Single-arm cable curl', muscle:'biceps', equip:'cable', kind:'isolation', start:5,
 main:'biceps',
 steps:['Stand side-on to the cable, arm straight down',
        'Curl up without moving your elbow',
        'Lower slowly until your arm is straight'],
 why:'Training one arm at a time evens out a weaker side.'},
```

To have Spotter put it in plans automatically, also add its `id` to a list in `js/plan/templates.js` (for example `bi:` for biceps).

The files load in the order `index.html` lists them, so a file can use anything from the files above it.
