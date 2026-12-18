# Spotter's source code

Open `index.html` in a browser to run Spotter straight from these files. For Android and the web version, `tools/build.py` bundles everything into one file, `dist/index.html`.

## Where things are

| Folder | What's in it |
|---|---|
| `css/` | `base.css` (original styles), `fonts.css`, `design.css` (the 3.0 look and tab bar), `screens.css` (one section per screen), `touch.css` (every tap target at least 48 × 48 px) |
| `js/data/` | Content you can edit: **`exercises.js`**, `warmups.js`, `foods.js`, `preworkouts.js`, `learn.js`, and two generated files you don't edit: `musclemap.js` and `i18n.js` |
| `js/core/` | State and saving, small helpers, how screens are drawn (`render.js`, `morph.js`), `hooks.js` (how features add themselves to a screen) and `i18n.js` (languages) |
| `js/training/` | The training logic: progression and plan building (`rules.js`), strength ranks, muscle parts and weekly sets, deloads |
| `js/plan/` | Workout templates (`templates.js`) and splits: presets, build your own, Spotter's pick (`splits.js`) |
| `js/views/` | One file per screen: `today.js`, `workout.js`, `plan.js`, `progress.js`, `profile.js`, `muscle-map.js`, `setup.js`, settings and more |
| `js/actions/` | What happens when you tap something |
| `js/features/` | Check-ins, the weekly recap, reviews, cardio, photos, barcodes, the Android bridge, and `my-plan.js` (your own exercises, plan edits, multiple plans, supersets, drop sets), `history-edit.js`, `recaps.js`, `recovery.js`, `set-types.js`, `gyms.js`, `csv.js`, `menu.js`, `geo.js` (at the gym), `split-quiz.js` (find your best split), `extras-switches.js` (the Extras switches and what shows where) and one file per 3.4 feature |
| `js/ui/` | Theme colours, Look and feel, the tab bar |
| `js/main.js` | Starts the app |
| `img/` | The gym photos (credits in `img/CREDITS.md`) |
| `i18n/` | Translations: Dutch, German, French, Spanish and Russian |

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

## How a feature adds itself to a screen

Screens leave named spots open, and features fill them from their own file with `on(name, fn)` (see `js/core/hooks.js`). For example `on('today.top', () => '<section>…</section>')` puts a card above today's workout, and `on('finish', (session) => …)` runs after every finished workout. The list of spots is at the top of `hooks.js`.

## Translating

Spotter is written in English and translated while it runs: every text that reaches the screen is looked up in `js/data/i18n.js`. Numbers, exercise names, muscle names and dates inside a sentence become `{0}`, `{1}`… so one translation covers every value.

1. Translations live in `i18n/*.json`, one English text per line with its Dutch, German, French, Spanish and Russian version, in that order: `"Start workout": ["Training starten", "Training starten", "Commencer la séance", "Empezar entrenamiento", "Начать тренировку"]`.
2. Run `python3 tools/i18n_build.py` to rebuild `js/data/i18n.js`.
3. `tests/i18n.test.js` checks that every text has all five languages with the same placeholders, and that the main screens show no English that has a translation.

A text without a translation simply stays English. Language names in the picker are never translated.
