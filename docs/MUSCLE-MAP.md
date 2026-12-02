# The muscle map

<p align="center">
  <img src="screenshots/muscle-map.png" width="240" alt="Both sides of the body, coloured by this week's training">
  <img src="screenshots/muscle-front.png" width="240" alt="The front of the body on its own">
  <img src="screenshots/muscle-zoom.png" width="240" alt="Zoomed in on the upper chest, with progress underneath">
</p>

Spotter's Profile tab shows your body, coloured by how much you trained each muscle this week, or by your strength rank. It works in three steps:

1. **Both sides.** Front and back next to each other. Tap one.
2. **One side.** It glides to the centre and grows while the other fades away. Switch with the Front and Back tabs.
3. **One muscle.** Tap a muscle and the view zooms in on it, the other muscles fade, and your progress appears underneath. Tap another muscle and the camera glides over to it. "‹ Body" zooms back out.

## Where the drawing comes from

The body drawings come from **[MuscleMap](https://github.com/melihcolpan/MuscleMap)** by Melih Colpan, an open-source SwiftUI library under the MIT License. MuscleMap is built for iPhone, so Spotter can't use its code directly. Instead, Spotter converts its drawings into JavaScript and renders them itself. Licence and credits are in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## 1. Converting the drawings

```bash
python3 tools/musclemap_convert.py path/to/MuscleMap-main app/musclemap.js
```

[`tools/musclemap_convert.py`](../tools/musclemap_convert.py) reads MuscleMap's four drawing files (male and female, front and back), which store every muscle area as SVG paths inside Swift code. It:

1. **Extracts** each area's SVG paths for the left and right side, plus each drawing's canvas size.
2. **Maps** every MuscleMap area to one of Spotter's muscle parts (table below).
3. **Orders** the areas so sub-areas (like the upper chest) are drawn on top of their parent (the whole chest), the same way MuscleMap does it.
4. **Writes** one compact file, `app/musclemap.js` (about 110 KB for both bodies), which the app loads next to `index.html`.

If a new MuscleMap version adds an area the script doesn't know, it stops with a clear message instead of guessing.

| MuscleMap area | Spotter muscle part |
|---|---|
| upperChest | Upper chest |
| chest, lowerChest | Mid chest |
| frontDeltoid | Front delts |
| deltoids (the rest of the shoulder) | Side delts |
| rearDeltoid | Rear delts |
| trapezius, upperTrapezius, lowerTrapezius | Traps |
| rhomboids, rotatorCuff | Upper back |
| upperBack | Lats |
| lowerBack | Lower back |
| biceps · triceps · forearm | Biceps · Triceps · Forearms |
| abs, upperAbs, lowerAbs · obliques | Abs · Obliques |
| quadriceps, innerQuad, outerQuad, hipFlexors | Quads |
| hamstring · gluteal · adductors · calves | Hamstrings · Glutes · Inner thighs · Calves |
| serratus, tibialis | Shown, but not a trained part |
| head, hair, neck, hands, knees, ankles, feet | Skin and hair colours |

## 2. Rendering it Spotter's way

`mmBody()` turns the data into an SVG:

- **Colours come from your theme.** Skin, untrained muscles and seams are mixed from your background colours, and the heat colours from your accent, so the map matches every theme you can pick in Look and feel, in dark and light mode.
- **Seams** between muscles are strokes in the card's colour, and a soft diagonal gradient on every muscle gives it depth.
- **Your body.** The male or female drawing follows the sex in your profile.

### This week

Spotter counts your sets of the last 7 days per muscle part: an exercise's main muscle counts as 1 set, helper muscles as half. Each part then gets a weekly rank on the same Iron-to-Diamond scale as strength, relative to its own weekly target:

| Rank | Sets this week |
|---|---|
| Iron | none (rested) |
| Bronze | below the part's minimum |
| Silver | growing: between the minimum and the ideal range |
| Gold | in the ideal range |
| Diamond | above the ideal range |

Each part has its own minimum and ideal range (see [HOW-IT-WORKS.md](HOW-IT-WORKS.md#muscle-parts-and-weekly-sets)).

### Strength

The strength view colours each muscle by its rank, Iron to Diamond, which comes from your best estimated one-rep max compared with standards for your body weight, age and sex (see [HOW-IT-WORKS.md](HOW-IT-WORKS.md)).

## 3. Zooming in

The zoom is a camera move on the SVG's `viewBox`, not a scaled image, so the drawing stays sharp at every zoom level:

1. Spotter measures every shape of the tapped muscle with `getBBox()` and combines them into one box.
2. It widens that box with some room around it and matches it to the shape of the screen area, so the muscle sits in the middle.
3. `requestAnimationFrame` moves the `viewBox` from where it is to that box in about half a second, with an ease-out curve. The same happens when you tap another muscle, or zoom back out.
4. The box is remembered, so returning to the same muscle doesn't need measuring again.

All three steps are **one card with both drawings in it**. The step only decides how much room each side gets: half each, or everything for one side while the other shrinks to zero and fades out. Moving between steps is a CSS grid transition on that same card, so the drawing is never replaced, and switching from front to back slides one side away while the other grows. The figure is capped at its final size, so it grows in one smooth motion. Animations follow the device's "reduce motion" setting by default. In Look and feel, users can pick **Always on** or **Off** instead: Spotter then switches the stylesheet's reduce-motion rules on or off at runtime (`CSSMediaRule.media.mediaText`), so CSS and JavaScript animations always agree.

Nothing else on the page is redrawn while you explore. Spotter normally updates a screen by rebuilding it, but here that would make the drawing flash and the panel pop in again on every tap. So the muscle map updates in place: muscle colours change on the existing drawing (with a CSS fade), the heading is swapped, and the progress panel crossfades. Switching between front and back, or between the two views, only replaces the body card itself.

Underneath the zoomed muscle, Spotter shows:

- **This week:** your sets against the muscle's target range.
- **Last trained:** today, yesterday, a weekday, or how many days ago.
- **Strength rank** for that muscle group.
- **Advice:** how many sets to add with an example exercise, whether it's already in your plan, or that you're in the sweet spot.
- **This week's exercises** for that muscle and how many sets each gave it, including helper sets from compound lifts.
