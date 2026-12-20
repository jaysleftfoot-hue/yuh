# Rays Arcade 3.7.8: code optimizations (plan: OPTIMIZATION_PLAN_3.7.8.md)

The graphics are unchanged: the strict pixel diff against the supplied 3.7.6 shows **0 changed pixels in all 48 views**, and the Day and Night
screenshots are identical to 3.7.7. Graphics work is handed to Astra in ASTRA_HANDOFF_3.7.8.md.

## What changed
1. **Persistent rows** (launcher.js, attract.js, index.html, CSS).
   - Home, My Apps and HDMI each have their own row: `nav.dock`, `nav.apps` and `nav.inrow`.
   - Rows that are off screen are `content-visibility:hidden`, so they keep their style and layout. Changing screens is now a class toggle instead of tearing down and rebuilding up to 50 cabinets.
   - 96 CSS selectors were rewritten from `main.library … nav` / `main:not(.library) nav` to the row classes. Each new selector has *exactly* the old specificity, so the cascade resolves as before.
   - `nav` in the code always means the row on screen.
2. **Idle rehearsal of My Apps.** Once the app list is built and the cabinet fonts are loaded, an idle job lays out My Apps once while it is still invisible and fits its titles.
   - The first open then costs much less, close to later opens.
   - The job is one main-thread task of about 6–12 ms at 4× slowdown. In the long-frame trace it shows up as one frame of about 50 ms, about 0.9 s after start.
   - It runs once per app-list build, only after 700 ms with no remote input.
3. **HDMI tiles are reused** while the input list is unchanged: standalone ports are fixed, and Glasshouse's cached catalogue is used for up to 15 s.
   - A real catalogue request still clears the row and puts focus on ▲ HOME, so stale tiles are never reachable while it loads.
   - A Glasshouse change notification rebuilds the tiles.
4. **Screen loops are reused.** A loop decoded once is applied at once when its cabinet is focused again, instead of creating and decoding a new image.
5. **The other shift's art waits for Settings.** Settings is the only place the shift changes, so that art is decoded only after Settings has been opened once. By then the idle warm-up has time to finish before a flip.
   - Decoded-image memory at idle: **171 → 116 MiB (Day), 171 → 128 MiB (Night)**.
   - After Settings has been opened, everything is warmed as before (171 MiB).
6. **Investigated, not changed:**
   - **Settings open.** `showModal` is about 12 ms after the first open and about 24 ms the first time (cold caches).
     - Making the dialog non-modal would save 3 ms but loses the `::backdrop` art.
     - Keeping the closed dialog's layout cached gave no gain, because the top layer re-attaches it.
   - **Home `focus()`.** It costs 2.8 ms at 4× slowdown even with every listener disabled. That is Chromium restyling the `:focus` rules, so it is now a CSS/graphics item.

## Results (headless Chromium, 4× CPU slowdown; interleaved or serial runs as noted)

**My Apps open and back home** (`open_close_bench.js`, interleaved, 50 apps, 20 runs each, medians):

| | 3.7.7 | 3.7.8 |
|---|---|---|
| My Apps open, key to frame | 28.6 ms | **20.1 ms** |
| main thread / style / layout | 30.6 / 7.4 / 4.6 ms | 22.2 / 3.2 / 1.2 ms |
| Back home, key to frame | 25.1 ms | **14.0 ms** |
| First My Apps open after idle warm-up (`cold_open.js`) | 68 ms | **48 ms** |

**Per step** (`menu_profile.js`): Back home + reopen main-thread event time 29.7 → 13.3 ms (Day) and 32.1 → 14.2 ms (Night). HDMI open/close 12.5 → 10.1 ms (Day).

**Browsing harness** (`menu_browsing.js`): run serially, 2 runs per configuration. Each cell gives handler p50 / p95 / max | Event Timing p95 | next-frame p95 | missed steps.

| view | shift | apps | start | 3.7.7 | | | | 3.7.8 | | | |
|---|---|---|---|---|---|---|---|---|---|---|---|
| home | Day | 20 | cold | 5.5 / 7.5 / 10.2 | 24 | 20.1 | 0/42 | 3.9 / 7 / 8.9 | 24 | 14.6 | 0/42 |
| home | Day | 20 | warm | 4.4 / 7.3 / 9.9 | 24 | 13 | 0/42 | 3.2 / 5.5 / 8.8 | 16 | 14.8 | 0/42 |
| home | Day | 50 | cold | 5 / 7.6 / 11.9 | 24 | 15.3 | 0/42 | 3.6 / 6.8 / 10.3 | 24 | 19.7 | 0/42 |
| home | Day | 50 | warm | 4.2 / 6.5 / 8.7 | 24 | 12 | 0/42 | 3.2 / 4.9 / 8.2 | 16 | 10 | 0/42 |
| home | Night | 20 | cold | 5.3 / 7.8 / 12.2 | 24 | 20.7 | 0/42 | 4.4 / 6.5 / 11.3 | 24 | 16.8 | 0/42 |
| home | Night | 20 | warm | 4.5 / 6.1 / 7.7 | 24 | 13.8 | 0/42 | 2.9 / 5.7 / 9.2 | 16 | 11.8 | 0/42 |
| home | Night | 50 | cold | 5.7 / 7.6 / 8.6 | 16 | 16.5 | 0/42 | 4.9 / 7.4 / 10 | 24 | 20 | 0/42 |
| home | Night | 50 | warm | 3.9 / 6.9 / 8.8 | 24 | 14.8 | 0/42 | 4.2 / 5.6 / 7.8 | 16 | 14.8 | 0/42 |
| myApps | Day | 20 | cold | 3.7 / 5.4 / 7.5 | 24 | 12.2 | 0/116 | 2.7 / 4.3 / 5 | 24 | 10.6 | 0/116 |
| myApps | Day | 20 | warm | 3.7 / 5.1 / 6 | 24 | 11.5 | 0/116 | 2.9 / 4.5 / 7.2 | 24 | 10.6 | 0/116 |
| myApps | Day | 50 | cold | 3.8 / 5 / 8.5 | 24 | 13.5 | 0/236 | 2.5 / 4.3 / 6.4 | 24 | 12.3 | 0/236 |
| myApps | Day | 50 | warm | 3.7 / 4.8 / 6.2 | 32 | 13.6 | 0/236 | 3 / 4.1 / 5.5 | 24 | 12.1 | 0/236 |
| myApps | Night | 20 | cold | 3.6 / 5 / 6.3 | 24 | 11.6 | 0/116 | 2.8 / 4.1 / 5.3 | 24 | 10.1 | 0/116 |
| myApps | Night | 20 | warm | 3.2 / 4.2 / 4.8 | 24 | 10.6 | 0/116 | 2.2 / 3.1 / 4.2 | 16 | 8.8 | 0/116 |
| myApps | Night | 50 | cold | 4 / 5.3 / 8.5 | 24 | 14.1 | 0/236 | 3.9 / 5.1 / 8.6 | 24 | 13.6 | 0/236 |
| myApps | Night | 50 | warm | 3.1 / 4.6 / 5.5 | 24 | 12 | 0/236 | 3.2 / 4.7 / 11.4 | 24 | 12.9 | 0/236 |
| settings | Day | 20 | cold | 4.4 / 11.6 / 36.2 | 64 | 20.6 | 0/32 | 3.7 / 9.9 / 33.2 | 56 | 14.8 | 0/32 |
| settings | Day | 20 | warm | 4.3 / 9.4 / 30.2 | 56 | 16.2 | 0/32 | 3.7 / 9.3 / 26.2 | 48 | 16.2 | 0/32 |
| settings | Day | 50 | cold | 4.6 / 11.4 / 30.5 | 48 | 19.8 | 0/32 | 2.7 / 10.3 / 32.5 | 56 | 15.8 | 0/32 |
| settings | Day | 50 | warm | 4.7 / 8.9 / 26.7 | 56 | 16.4 | 0/32 | 3.8 / 9.7 / 25.5 | 48 | 15.1 | 0/32 |
| settings | Night | 20 | cold | 3.9 / 10.6 / 35.9 | 56 | 17 | 0/32 | 3.1 / 10.7 / 36.5 | 56 | 16.7 | 0/32 |
| settings | Night | 20 | warm | 3.5 / 8.9 / 24.7 | 48 | 20 | 0/32 | 2.5 / 7.7 / 25.2 | 40 | 13.4 | 0/32 |
| settings | Night | 50 | cold | 3.3 / 10.7 / 35.1 | 56 | 17.5 | 0/32 | 4 / 11.7 / 34.1 | 56 | 17.7 | 0/32 |
| settings | Night | 50 | warm | 3.4 / 8.2 / 25.9 | 56 | 14.3 | 0/32 | 3.6 / 9.4 / 25.1 | 48 | 14.5 | 0/32 |

- **Home steps:** handler p50 4.6 → 3.6 ms, p95 7.5 → 6.9 ms.
- **My Apps steps:** handler p50 3.6 → 3.0 ms, p95 5.1 → 4.6 ms.
- **Settings:** p50 4.0 → 3.3 ms. Its p95 is the first open, which is unchanged.
- Missed steps: 0 in both builds.
- The 3.7.7 run had one long frame on Back (52 ms); 3.7.8 has none. The remaining long frames are cold first opens of My Apps (0.4 s after load, before the idle warm-up).
- **Leaks:** after 20 My Apps open/close cycles, DOM nodes, listeners and heap are unchanged (idle_memory.js).
- **Idle main thread:** 0.14% on Home, 1.3–1.5% in My Apps with the attract reel.

## Tests (all pass on the source and on the extracted release ZIP)
- nav_issues.js (59 checks)
- **perf_behaviour.js (13 checks, new):**
  - HDMI tile reuse, rebuild on change and the empty row while loading;
  - the rehearsal;
  - deferred shift art;
  - hidden rows can't be focused or clicked;
  - loop reuse.
- smoke_nav.js, my_apps_checks.js
- all_views.js + strict_diff.py (0 changed pixels)

The tests now find the on-screen row with `nav:not(.away)`, which works on older builds too.

**New measurement tools:** js_profile.js, cold_open.js, image_memory.js (with memdump.js). menu_profile.js gained an HDMI scenario.

## Release
`python3 tools/release.py` produced `RaysArcade-3.7.8.zip` (168 files, flat) and `com.rays.arcade.home_3.7.8_all.ipk`. The IPK's app folder is identical to the ZIP, and SHA256SUMS lists both.

## Needs the TV
On the real G6, check:
- `content-visibility` support and its gain on the TV's Chromium build;
- the rehearsal frame's cost at real CPU speed;
- GPU raster;
- memory pressure behaviour;
- the IPK install.

The G6's webOS ships a Chromium new enough for `content-visibility`. If it were missing, hidden rows would still be hidden by `visibility:hidden`: correct, just without the speed-up.
