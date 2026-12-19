# Rays Arcade 3.7.7: usability and performance cleanup of 3.7.6

Starting point: the supplied RaysArcade376.zip, committed untouched (0a6a998) as the comparison reference.
The artwork, typography, layouts and animation timing are unchanged. The strict pixel diff across 48 views (every Home focus, My Apps,
HDMI, Settings, TV options and the gallery, both shifts) shows **0 changed pixels**. These are kept:
- Minecraft on YouTube and FNAF on Paramount+;
- HDMI 2 in the second spot;
- the Rays Sluggers cabinet opening com.rays.nxe.dashboard;
- both shifts and the Art Deco clock.

No mini-games or unlocks were added to the launcher.

## 1. Fixes

`tools/tests/nav_issues.js` reproduces every case below. It runs 59 checks: **25 fail on the supplied 3.7.6, and all 59 pass on 3.7.7**,
on both the source folder and the extracted release ZIP.

### (a) HDMI loading now has a safe place for focus
- **Reproduction:** delay the catalogue reply, press Down, then press OK at once. The row is empty, focus is on `<body>`, and OK does nothing.
- **Change (`showInputs`):** the Home control (`▲ HOME`) takes focus as soon as the cabinets leave the page, so OK, Up and Back all return home.
  - The revision check is unchanged, so a late reply never adds tiles after the user has left.
  - When the list arrives, focus moves to the preferred input (Settings › Port), but only if it is still on the Home control.
- **Validation:** checked with catalogue delays of 0, 650 and 2000 ms.
  - OK, Up and Back each leave during loading, and no tiles come back after the reply arrives.
  - Waiting lands on the preferred input (HDMI 3 in the test).
  - At 0 ms the list is already up before OK is pressed, so OK connects the preferred input.
  - In standalone mode (fixed HDMI IDs), OK straight after Down connects the input.
- **Visible difference:** while inputs are loading, the `▲ HOME` control shows its normal focus style. Before, nothing was focused.

### (b) Arrow keys recover when focus is outside the row
- **Reproduction:** focus the Settings shortcut, set Wrap On, press Left. Focus jumps to Netflix, because wrap arithmetic was applied to index −1.
  - Wrap Off with Right lands on YouTube whatever was selected before.
- **Change (key handler):** if focus is not in the row, the first Left or Right returns to the last selection in that row:
  - on Home, the last cabinet;
  - in My Apps, the last app;
  - in the HDMI row, the last input, which is now tracked.

  If that item is gone, focus goes to the end the arrow points from (Right → first, Left → last).
- **Validation:** both wrap modes, Left and Right, starting from:
  - the Settings shortcut;
  - no focus at all;
  - the My Apps row with focus lost;
  - the HDMI row from the Home control.

  Magic Remote: hovering a cabinet then pressing Right moves on from the hovered cabinet. Clicking the empty stage then pressing Left restores it.

### (c) Shortcuts and My Apps share one visibility rule
- **Reproduction:** list an invisible "Paramount+" first and a visible regional "Paramount Plus" second. The Paramount+ cabinet opens the invisible one.
  - Under Glasshouse, an invisible entry with Netflix's exact ID beats a visible Netflix.
- **Change:** a single `eligibleApp()` rule:
  - not an input;
  - has a title;
  - not hidden;
  - `visible !== false` and `launchable !== false`;
  - not the launcher itself.

  It is used by My Apps, the Paramount+ resolver and the Glasshouse regular-app shortcuts (YouTube, Netflix, Prime Video, IPTV).
  - HDMI 2 routing, the tuner path, the Rays NXE route and the IPTV notice are unchanged.
  - The startup migrations (Live TV → Paramount+, MLB → Rays NXE) are unchanged.
- **Validation (Glasshouse and standalone PalmServiceBridge):**
  - The invisible entry is skipped, the regional ID opens, and My Apps shows that same entry.
  - Hidden, unlaunchable, invisible-only and missing Paramount+ all launch nothing and show the "Paramount+ unavailable" notice.
  - Installing the app afterwards and retrying opens it.
  - Netflix's alternate ID opens.
  - Rays Sluggers, HDMI 2 and IPTV still route correctly.
  - Both startup migrations still land on the right cabinet.

## 2. Profiling the slower paint paths
These runs are headless Chromium at 4× CPU slowdown with real key input; run-to-run noise is about ±15% on frame times.

- **Settings preview art swap (console.js).** I compared the build with a copy that never swaps the preview image, using the same presses and interleaved runs:
  - with the swap: handler p50 4.4 ms, p95 5.7 ms;
  - without it: p50 4.3 ms, p95 5.5 ms.

  The swap costs nothing measurable: every preview image is already decoded, because it is shown on Home. **No change made**, so the result stays identical.
  - Browsing inside Settings has a p95 of 8.4 ms.
  - The slow step is *opening* Settings: about 27 ms handler (p50), 35 ms worst. That is the dialog's first style and layout pass.
  - The compositing hints that would speed this up changed pixels in 3.7.1 testing, so they stay out.
- **Warm-up memory (launcher.js warm queue).** Measured with a Chromium memory-infra dump.
  - On a desktop-class CPU the queue drains within about 1 s of idle. That decode grows the browser's decoded-image cache from 31 to 168 MiB (discardable, so the browser frees it under memory pressure).
  - Holding the `Image` objects keeps only the compressed bytes alive: about 4.4 MiB (web_cache 5.8 → 1.4 MiB when released). Releasing them frees **no** decoded memory.
  - The decoded memory comes from decoding at all, not from keeping references, so capping retention would save about 4 MiB and lengthen re-opens. **Not done.**
  - Total renderer+GPU resident memory stayed flat at about 380–400 MiB through these checks: cold, drained, 10 shift flips, 5 cover/uncover cycles and 60 s idle. Held images went from 52 to 68 after the other shift was warmed.
  - After all that idle, HDMI, Settings and the gallery open in 10–41 ms with no long frames.
  - **Changed:** with Attract off, the queue no longer decodes the eight screen loops, which are never shown then. That saves about 1.6 MiB of decoded image memory.
  - Turning Attract back on re-queues the loops; the test checks all 8 come back.
- **Focused animation (attract.js).** Each screen slot now keeps one load token.
  - A newer request for the same slot replaces the old one: a shift flip, the still, or a quick re-entry. The old request's `src` is cleared so the browser can drop it.
  - A superseded decode can no longer apply its loop or fall back to the still.
  - The Rays Sluggers loops (front-d3/n3.gif, about 73 KiB, 44 frames at 160×166):
    - decode the first frame in about 2.6–3.1 ms at 4× slowdown, the same as the smaller loops;
    - use 0.09% of main-thread time while playing, against 0.01% for the others. That is under 1 ms per second, mostly the NXE marquee.
  - The largest loops are actually YouTube's front-d0/n0.gif (192 KiB, 96 frames). They decode in about 3 ms.

## 3. Before and after (browsing harness, run one after another)
The test presses, in order:
- Home: hold Right ×7 and Left ×7, then 5 single presses;
- My Apps: open, hold Right and Left across all apps, then 12 single presses, then Back;
- Settings: open, hold Down ×6 and Up ×6, then Back.

Each configuration ran twice: 20 and 50 apps, both shifts, cold (0.4 s after load) and warm (4.5 s).
Each cell gives handler p50 / p95 / max in ms | Event Timing p95 in ms | missed steps.

| view | shift | apps | start | 3.7.6 | | | 3.7.7 | | |
|---|---|---|---|---|---|---|---|---|---|
| home | Day | 20 | cold | 4.8 / 7.9 / 10.2 | 16 | 0/42 | 5 / 6.8 / 10.4 | 24 | 0/42 |
| home | Day | 20 | warm | 4.3 / 8 / 10.4 | 16 | 0/42 | 4 / 5.6 / 8.7 | 16 | 0/42 |
| home | Day | 50 | cold | 4.9 / 6.9 / 9.5 | 16 | 0/42 | 4.8 / 6.5 / 10.9 | 24 | 0/42 |
| home | Day | 50 | warm | 4.3 / 7.5 / 17.5 | 24 | 0/42 | 3.7 / 5.5 / 7.8 | 16 | 0/42 |
| home | Night | 20 | cold | 4.5 / 7.2 / 9.3 | 24 | 0/42 | 4.5 / 6.4 / 9.7 | 24 | 0/42 |
| home | Night | 20 | warm | 4.4 / 6.1 / 8.8 | 16 | 0/42 | 4.6 / 6.1 / 8.1 | 16 | 0/42 |
| home | Night | 50 | cold | 4.5 / 6.4 / 8.8 | 24 | 0/42 | 4.7 / 8.4 / 9.5 | 24 | 0/42 |
| home | Night | 50 | warm | 4 / 5.5 / 8 | 16 | 0/42 | 4.2 / 7.7 / 10.9 | 24 | 0/42 |
| myApps | Day | 20 | cold | 3.5 / 4.9 / 5.4 | 24 | 0/116 | 3 / 4.9 / 5.7 | 24 | 0/116 |
| myApps | Day | 20 | warm | 3.2 / 4.1 / 4.7 | 24 | 0/116 | 3.1 / 4.1 / 5.9 | 24 | 0/116 |
| myApps | Day | 50 | cold | 3.9 / 4.9 / 5.7 | 24 | 0/236 | 3.3 / 4.3 / 5.5 | 24 | 0/236 |
| myApps | Day | 50 | warm | 3.5 / 4.7 / 7.5 | 24 | 0/236 | 3 / 4.2 / 9.4 | 24 | 0/236 |
| myApps | Night | 20 | cold | 3.4 / 4.7 / 5.8 | 24 | 0/116 | 3.6 / 5 / 6 | 24 | 0/116 |
| myApps | Night | 20 | warm | 3.1 / 4 / 5.4 | 24 | 0/116 | 3.5 / 4.6 / 5 | 24 | 0/116 |
| myApps | Night | 50 | cold | 3.3 / 4.8 / 6.1 | 24 | 0/236 | 3.2 / 4.7 / 6.3 | 24 | 0/236 |
| myApps | Night | 50 | warm | 3.4 / 4.6 / 7.3 | 24 | 0/236 | 3.5 / 4.3 / 5.9 | 24 | 0/236 |
| settings | Day | 20 | cold | 3.5 / 10 / 31.7 | 56 | 0/32 | 3.8 / 9 / 34.9 | 56 | 0/32 |
| settings | Day | 20 | warm | 4 / 8.2 / 26.2 | 48 | 0/32 | 3.8 / 9.1 / 27.9 | 48 | 0/32 |
| settings | Day | 50 | cold | 4.3 / 10.2 / 31.7 | 56 | 0/32 | 3.9 / 10.4 / 32.1 | 56 | 0/32 |
| settings | Day | 50 | warm | 4.2 / 8.3 / 24.9 | 48 | 0/32 | 3.8 / 8.4 / 25 | 48 | 0/32 |
| settings | Night | 20 | cold | 3.2 / 10 / 35.2 | 56 | 0/32 | 3.5 / 10.8 / 35.9 | 56 | 0/32 |
| settings | Night | 20 | warm | 3.5 / 10 / 26.8 | 56 | 0/32 | 3.4 / 8.6 / 26.1 | 48 | 0/32 |
| settings | Night | 50 | cold | 2.9 / 10.4 / 33.9 | 48 | 0/32 | 3 / 10.7 / 35.7 | 56 | 0/32 |
| settings | Night | 50 | warm | 3.6 / 9.3 / 25 | 48 | 0/32 | 3.6 / 9.9 / 22.9 | 48 | 0/32 |

- Missed steps: 0 in both builds.
- Long animation frames (over 50 ms): 17 in both builds, all during the My Apps *open* frame, which the harness does not count as a browsing step.
- Browsing steps inside Settings: p95 8.2 → 8.4 ms (noise).
- Settings *open*: p50 26.8 → 27.9 ms (noise). This stays above the 10 ms target; see section 2.
- The fixes are not on the hot path, so speed is unchanged.
- Every browsing step (Home, My Apps, Settings) has an app-side handler p95 under 10 ms in every configuration. The worst browse handler was 17.5 ms, a single press.
- Event Timing p95 is 16–24 ms because it includes the frame the headless software rasterizer paints.

## 4. Repeatable release
`python3 tools/release.py [outdir]` (or `tools/package.sh`) builds into a fresh temporary staging folder from explicit inputs:
- `tools/release/files.txt`, which lists the 168 shipped files;
- `appinfo.json`.

It fails, and writes nothing, if any of these checks fails:
- **Exact folder:** files are missing, or files or folders are present but not listed.
- **Shift art complete:**
  - front-{d,n}0–7 stills and loops;
  - {d,n}0–14 cabinet loops;
  - app-d0–14 and app-n0/1/2/4/5/6;
  - hall-d/n and ring-0–7;
  - every image has a valid file header.
- **References:** a file named in the HTML, CSS or JS is not shipped.
- **Staging:** the staged copy is not byte-identical (SHA-256) to the source.
- **ZIP:** not flat, or not exactly the manifest with matching hashes. Entries use fixed timestamps, so the same inputs give a byte-identical ZIP; two builds were checked with `cmp`.
- **IPK:** the files in `usr/palm/applications/com.rays.arcade.home/` differ from the ZIP, in names or content.
  - ares-package minifies scripts by default. The script passes `--no-minify` so the IPK ships the same tested source as the ZIP.

`SHA256SUMS` (files plus both packages) is written next to the packages. Running it with a stray file or a missing loop fails as expected.

Outputs: `RaysArcade-3.7.7.zip` (168 files, flat) and `com.rays.arcade.home_3.7.7_all.ipk`. The version in appinfo.json is now 3.7.7.

## 5. Not supplied, and checks that need the TV
- The handoff names `perf/run376.sh`, `perf/slugger.py`, `perf/shelf.py` and `tools/tests/launcher370.py`. They were not in the upload, so the equivalent checks live in `tools/tests/`:
  - nav_issues.js, menu_browsing.js, warm_memory.js, all_views.js with strict_diff.py, smoke_nav.js and my_apps_checks.js.
- **Needs physical webOS hardware (rooted G6):**
  - real Magic Remote pointer-to-D-pad hand-off timing;
  - Glasshouse's real catalogue latency and `visible`/`hidden` fields on regional Paramount+ builds;
  - standalone luna launch replies;
  - GPU raster cost of the Settings open and of the loops;
  - decoded-image eviction under the TV's memory pressure;
  - the IPK install itself.

  The numbers here come from desktop Chromium with CPU throttling. They rank costs reliably, but they are not TV milliseconds.
