# Rays Arcade 3.7.1 performance pass

3.7.1 is 3.7.0 with code-only changes. Artwork, typography, colours, cabinet sizes and positions, animations and layouts are unchanged.

The full-redraw screenshot test (`tools/tests/all_views.js`) covers every home focus, My Apps, HDMI, Settings, TV options and the gallery, in both shifts and two focus colours. It shows **0 changed pixels** against 3.7.0. The one visible behaviour change is in My Apps scrolling, which the plan asked for.

## What changed

1. **My Apps scrolls by the smallest step.**
   - In 3.7.0, `focus()` left a half-visible cabinet where it was. One press later the row jumped a whole screen (about 1,400 px).
   - In held-arrow tests, 304 of 1,408 My Apps presses ended on a cabinet that was partly off-screen.
   - 3.7.1 scrolls just enough to show the whole cabinet and its margin. Result: 0 of 1,408.
   - Cabinet bounds are read once per list or theme change, so a press reads no layout.
   - Opening My Apps still centres a remembered app that is off-screen.
2. **Idle preparation runs one item at a time** (`warm()` in `launcher.js`).
   - Each item waits for 700 ms without remote input and an idle period, and the check repeats before every item.
   - Order:
     1. The focused cabinet's loop.
     2. The app list and cabinets.
     3. Cabinet fonts and art.
     4. Menu fonts.
     5. The Settings backdrop.
     6. HDMI art (night feeds, day portraits).
     7. Screen loops.
     8. The other shift's art.
   - 3.7.0 started everything at once about 1.5 s after launch. That made a 160–170 ms frame a press could land in. That frame is gone.
3. **The app list is requested at launch.** The request costs the page nothing while it waits, so an early My Apps press no longer waits for the system service. Building the cabinets stays idle work.
4. **First Settings and HDMI opens are prepared.** Fonts, the backdrop, the night security-feed art and the day portraits are ready before the first open.
5. **Cold My Apps build is cheaper.**
   - Titles are sorted with one shared `Intl.Collator` instead of `localeCompare` on every comparison. The order is the same; 30 → 3 ms at 4× for 50 apps.
   - Each crest SVG is parsed once and cloned.
   - Title scales are cached by theme, title and screen width, so a list rebuilt after an app returns skips measurement.
6. **Obsolete preview work is cancelled.** A My Apps reel that is still loading when focus moves stops loading.

## Timing, before and after

**Test conditions:**
- Headless Chromium, 1920×1080, CPU slowed 4× to approximate the TV, real keyboard input through the DevTools protocol.
- Mock catalogues of 20 and 50 apps, both shifts, cold (0.4 s after launch) and warmed runs, each repeated.
- In headless Chromium, raster runs in software and the main thread waits for it. Key-to-frame times therefore include raster that runs on the GPU and in parallel on the G6.
- Repeated runs of the same build vary by about ±15 ms.

### Held-arrow browsing

`tools/tests/menu_browsing.js`, 16 runs per build, arrow keys only.

| Menu | Handler p50 / p95 / worst | Next frame p50 / p95 / worst | Missed or off-screen steps |
|---|---|---|---|
| Home, 3.7.0 | 5.0 / 8.9 / 16.4 ms | 14.9 / 32.9 / 50.6 ms | 0 of 336 |
| Home, 3.7.1 | 5.0 / 8.5 / 14.5 ms | 14.7 / 33.8 / 53.0 ms | 0 of 336 |
| My Apps, 3.7.0 | 3.8 / 6.3 / 13.9 ms | 15.4 / 24.7 / 33.2 ms | **304** of 1,408 |
| My Apps, 3.7.1 | 4.4 / 6.9 / 16.2 ms | 17.1 / 27.5 / 38.8 ms | **0** of 1,408 |
| Settings, 3.7.0 | 4.1 / 7.4 / 10.9 ms | 10.6 / 18.8 / 22.5 ms | 0 of 224 |
| Settings, 3.7.1 | 4.4 / 7.8 / 11.7 ms | 11.9 / 19.9 / 27.0 ms | 0 of 224 |

**Long frames over 50 ms in the same runs:**

| Phase | 3.7.0 | 3.7.1 |
|---|---|---|
| Cold My Apps open | 10 frames, worst 299 ms | 23 frames, worst 199 ms |
| Warm My Apps open | 7 frames | 10 frames |
| Around Settings | 17 frames | 7 frames |
| Back home | 0 frames | 3 frames, 54–60 ms |

The cold open does about the same total work, split into smaller frames.

### Single actions

`tools/tests/menu_latency.js`. Time from the key to the end of the first frame showing the result.

| Action | 3.7.0 p50 / p95 / worst | 3.7.1 p50 / p95 / worst |
|---|---|---|
| Home step | 37 / 52 / 66 ms | 36 / 53 / 55 ms |
| My Apps step | 15 / 21 / 22 ms | 17 / 23 / 34 ms |
| Settings step | 14 / 18 / 19 ms | 15 / 19 / 21 ms |
| Open Settings | 30 / **171** / 198 ms | 30 / **46** / 53 ms |
| Open HDMI inputs | 64 / 92 / 101 ms | 52 / 78 / 83 ms |
| Open My Apps, cold | 336 / 367 / 367 ms | 308 / 399 / 399 ms |
| Open My Apps, warmed | 43 / 52 / 56 ms | 41 / 68 / 94 ms |
| Back home from My Apps | 93 / 110 / 113 ms | 104 / 122 / 163 ms |
| Close Settings | 77 / 96 / 116 ms | 78 / 98 / 101 ms |

Two rows came out worse in that run: warmed My Apps open and back home. I re-measured both with an interleaved, repeated benchmark (`tools/tests/open_close_bench.js`, 25–30 samples per build). The builds come out the same:
- **Open My Apps:** 56.8 ms (3.7.0) vs 52.8 ms (3.7.1).
- **Back home:** 113.7 vs 110.3 ms.

The trace backs this up. On the back-home path, main-thread time is lower in 3.7.1 (event 44.6 → 40.5 ms at 4×). On Settings open and close it is 41.8 → 23.9 ms.

### Against the targets

- **Directional input changes focus whenever movement is available:** 0 missed steps in every menu.
- **Held Back and held OK do not repeat their action:** covered by `tools/tests/smoke_nav.js`.
- **App-side handling under 10 ms:**
  - At p95: met in every menu.
  - Worst cases: 14.5 ms (Home), 16.2 ms (My Apps) and 11.7 ms (Settings) at 4× slowdown. That is about 3–4 ms on this machine at full speed.
  - The press that opens Settings is not a directional step and costs 30–50 ms at 4×, most of it in the browser's own modal dialog layout.
- **Display cadence:** headless Chromium here renders at 60 Hz with software raster. I have not measured the G6's real remote-to-screen time (see below).

## Idle and memory

`tools/tests/idle_memory.js`:
- **Idle on Home** with the focused screen loop playing: main thread about 0.3% busy, same as 3.7.0.
- **Idle in My Apps:** about 2% busy (the preview reel).
- **Memory:** after 20 My Apps open/close cycles, DOM nodes and listeners don't grow. Heap is 0.97 → 1.03 MB after forced GC (3.7.0: 0.89 → 0.94 MB). The extra 88 nodes are the parsed crest copies.

## Profiled and not kept

| Idea | Result |
|---|---|
| Each home screen on its own compositor layer, so loop frames repaint only the screen | Changes stacking; about 200k pixels differ per view |
| Settings, TV options and gallery dialogs on their own layer, so the home picture underneath is not re-rastered | 300–450k pixels differ per dialog view |
| `content-visibility:auto` on off-screen My Apps title screens | Slower: warm open 45 → 57 ms, cold 350 → 392 ms |

**Paint check** (`tools/tests/paint_regions.js` and paint flashing):
- **Home focus change:** repaints only the two cabinets involved and the label, about 17% of the screen.
- **Settings:** two rows and the preview panel.
- **My Apps:** the two cabinets.

The full background is never repainted by a focus change.

## For the owner (visual ideas, not applied)

- **Home cabinet effects** carry most of the raster cost when a cabinet is focused or a loop frame changes. These are the blurred box shadows on the focus frame, the `drop-shadow` filters on the arrow and crest, and the brightness filter on the screen. Sharper shadows or pre-rendered glows would cut that on the TV GPU.
- **The Settings, TV options and gallery backdrops** are full-screen image-plus-gradient layers. Opening or closing a dialog redraws the whole screen. A darker solid backdrop, or one baked into a single image, would make that cheaper.
- **A loop frame on Home** redraws the room art tile behind the screen. A screen whose art doesn't overlap the cabinet frame or glow could be layered without the stacking changes above.

## Physical G6

Not tested: no TV is attached to this environment. Every number above is from Chromium on the build machine. On the TV, raster runs on the GPU in parallel, so absolute times will differ. Remote-to-screen latency should be measured on the set separately.

## Reproduce

```sh
cd rays-arcade-370
node tools/tests/menu_browsing.js . 2      # held arrows: RATE, APPS, ROOMS, MODES, OUT env
node tools/tests/menu_latency.js . 2       # single actions
node tools/tests/open_close_bench.js <3.7.0 dir> .
node tools/tests/my_apps_checks.js .       # far-end remembered app, wrap, pointer, theme cycle, long names, catalogue change
node tools/tests/smoke_nav.js <unpacked package>
node tools/tests/all_views.js <dir> <tag> <outdir>; python3 tools/tests/strict_diff.py <new tag> <old tag> <outdir>
node tools/tests/idle_memory.js . ; node tools/tests/paint_regions.js . ; node tools/tests/menu_profile.js .
ARES=<path>/ares-package tools/package.sh dist   # Glasshouse ZIP + webOS IPK (npm install @webos-tools/cli)
```

The supplied `tools/tests/menu_browsing.py` and `menu_latency.py` were not in RaysArcade370.zip. The Node scripts above replace them. They use the Playwright and Chromium already installed here.
