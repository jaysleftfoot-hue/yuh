# Rays Arcade 3.8.2: code optimization sweep

The profile was re-run across Home, My Apps, HDMI and Settings, in both shifts, at 4× CPU slowdown.
Script time is now small everywhere (focus() and showModal() are native). The real remaining code-side waste was a **style restyle of the whole My Apps row**.
It was fixed with three CSS/JS changes and no visual change: 0 changed pixels across all 48 views against 3.8.1.

## Fixed
1. **Hidden rows no longer change inherited styles.** `nav.away` used `visibility:hidden`, an inherited property.
   - Showing My Apps flipped it on all ~370 cabinet elements, so every open restyled the whole row.
   - The style kept by `content-visibility` and by the idle rehearsal was thrown away each time.
   - Now: `nav.away{content-visibility:hidden;z-index:-1}`. content-visibility already hides the contents from drawing, hits and focus; z-index keeps the empty box under the visible row.
2. **`--shade` no longer inherits.** It is the My Apps darkening gradient, set on `main` only for My Apps.
   - As a normal custom property it inherited into every element, so adding `main.library` restyled the row again.
   - Now it is registered with `@property --shade{syntax:'*';inherits:false}`. It is only used by main's own background.
3. **HDMI white text lives on the HDMI row.** `main.inputs{color:white}` changed an inherited colour on main and marked the hidden My Apps row dirty.
   - Now `nav.inrow, .inputs #message{color:white}`. Nothing else on the HDMI screen used the inherited colour; pixels confirm it.
4. **Menu fonts load before the idle rehearsal.** Each web font that finishes loading restyles the whole document, so six menu fonts arriving after the rehearsal undid it.
   - They are small and now load right after the cabinet fonts.
   - If a font ever loads later anyway, the rehearsal is redone at idle.
5. **Per-key script trims.**
   - `tvValue()` reads a Map instead of searching the settings table. It is called about 4 times per key.
   - The idle dimmer no longer cancels and recreates its timer on every key press or repeat. Each input just moves the due time, and the one pending timer checks it when it fires.

## Measured (headless Chromium, 4× CPU slowdown, 50 apps)
| | 3.8.1 | 3.8.2 |
|---|---|---|
| Elements restyled, first My Apps open after warm-up | 370 | **12** |
| Elements restyled, later opens (also after HDMI / Home steps) | 66–68 | **17–19** |
| First My Apps open after warm-up: key → frame | 45 ms | **40 ms** |
| … of which style | 12 ms | **5 ms** |
| Warmed open / back home (medians of 20) | 22.0 / 16.7 ms | 21.4 / 15.6 ms |

An open right after Settings still restyles about 66 elements. A modal dialog makes the page inert while open, and that is built into `showModal()`; non-modal was measured in 3.7.10 and rejected.

## Checks
- **New:** `tools/tests/restyle_counts.js` (8 checks; fails on 3.8.1 with 370/68 elements) and `tools/tests/dimmer.js` (10 checks with a fake clock).
  - dimmer.js passes on 3.8.1 and 3.8.2: same behaviour.
- cameras, nav_issues, my_apps_checks, perf_behaviour and smoke_nav all pass.
- all_views vs 3.8.1: **0 changed pixels**.

## Left for graphics (Astra)
The largest remaining costs are raster (drawing), not code. See `ASTRA_HANDOFF_3.8.2.md`.
