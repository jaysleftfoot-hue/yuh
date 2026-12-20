# Rays Arcade 3.7.8 optimization plan

Starting point: 3.7.7. Graphics stay exactly as approved; every code step must pass the strict pixel diff (0 changed pixels, 48 views),
nav_issues.js, smoke_nav.js and my_apps_checks.js. Graphics work is handed to Astra in ASTRA_HANDOFF_3.7.8.md.

## Where the time goes now (headless Chromium, 4× CPU slowdown, 50 apps)

| Step | Main thread | Biggest native cost (CPU profile) | Raster (GPU on the TV) |
|---|---|---|---|
| Home, one step | handler p50 4.5 ms | `focus()` forced style 3.7 ms; `setScreen` 0.7 ms (new Image + decode every step) | 2–7 ms |
| My Apps, first open after warm-up | 68 ms (148 ms cold) | `focus()` 24 ms: first style and layout of 50 new cabinets | 29 ms |
| My Apps, later opens / Back | 29 ms / 26 ms | `replaceChildren` (removing the focused cabinet forces a style pass, 2.8 ms) + full re-style and re-layout of the row | — |
| HDMI open | about 13 ms | rebuilds all tiles every time; `focus()` 5 ms | 32 ms day, 55 ms night |
| Settings open | 27 ms | `showModal` 14.5 ms (3 ms of it is making the page inert), `close` 7.4 ms | 13–19 ms per Settings step |
| Idle warm-up | — | decoded-image cache 31 → 168 MiB; about 17 MiB of it is the other shift's art | — |

## Code work (Claude), in order

1. **Home row: reuse decoded loops.** `setScreen` creates and decodes a new Image every time a cabinet is focused.
   Keep one decoded loop per file, so focusing the same cabinet again costs only a style write. Clear the loops when the shift changes.
   Target: setScreen under 0.1 ms per step.
2. **Hand focus over before a row is torn down** (`showLibrary`, `restore`, `showInputs`). Move focus to a control that stays on the page
   (with `preventScroll`) while styles are still clean. Then removing the old row no longer forces a style pass. Target: about −3 ms per open and per Back.
3. **Persistent rows.** Home cabinets, My Apps and HDMI inputs each get their own row element. The inactive rows sit at the same place
   with `content-visibility:hidden`, which keeps their style and layout. Switching screens becomes a toggle instead of tearing down and rebuilding 50 cabinets.
   - Row CSS selectors change from `main.library … nav button` to row ids. Toggling `.library` on `main` then restyles only the header controls, not the cabinets.
   - The HDMI row keeps its tiles while the catalogue is unchanged.
   - Idle rehearsal: once My Apps is built, an idle job lays it out once while it is invisible, so the first open costs the same as later ones.
   - Target: My Apps open and Back under 15 ms, first open close to later opens, HDMI reopen under 8 ms.
   - Highest-risk step: needs the pixel diff, both shifts, both wrap modes, and the pointer and loading tests.
4. **Warm the other shift's art only after Settings has been opened.** Settings is the only place the shift changes, and an open dialog
   gives the warm-up idle time before a flip. Target: about −17 MiB decoded image memory in a normal session, with a flip still painting from warm art.
5. **Settings open:** keep `showModal`. Its `::backdrop` draws the diamond/blackout art, and the non-modal version saves only 3 ms.
   Remove any repeated work on open (preview `describe()` and the segment readout run once per open, not twice).
6. **Measurement kept in Git:** `tools/tests/js_profile.js` (CPU self time per step), `cold_open.js`, the HDMI scenario in `menu_profile.js`,
   and a before/after run of `menu_browsing.js` and `open_close_bench.js` in RELEASE_3.7.8.md.

Each step is measured on its own against 3.7.7 with interleaved runs, because headless timing is noisy (about ±15%).
A step that changes pixels or does not beat noise is reverted, and the report says so.

## Graphics work (Astra), see ASTRA_HANDOFF_3.7.8.md
Raster is now the largest per-step cost. Most of it is art and CSS painting: full-screen backdrops, the rotated Settings preview,
the 18,000 px My Apps strip, and the GIF frame rate. Those are art decisions, so they go to Astra with measured numbers and exact files.

## Outcome (see RELEASE_3.7.8.md)
1. Loop reuse: done. Home handler p50 4.6 → 3.6 ms.
2. Focus hand-off: no longer needed. Persistent rows never remove the focused cabinet.
3. Persistent rows: done, 0 changed pixels.
   - My Apps open 28.6 → 20.1 ms; Back 25.1 → 14.0 ms.
   - First open after warm-up 68 → 48 ms.
   - HDMI tiles are reused.
4. Deferred other-shift art: done. Idle decoded images 171 → 116 MiB (Day) and 171 → 128 MiB (Night).
5. Settings open: investigated and kept. Non-modal saves only 3 ms and loses `::backdrop`; a cached closed dialog gives no gain.
6. Measurement tools: committed.
