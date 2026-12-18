# TV performance pass (code only, no graphics changes)

The original 3.5.0 zip is the first commit that adds `rays-arcade/`. The changes below are in later commits.

1. **Saved focus without disk writes** (`launcher.js`): the `lastApp` and `lastDock` settings change on every remote press.
   They now stay in memory and are written once, 0.9 s after the cursor stops.
   They are also written before launching an app, when the app is hidden and on `pagehide`.
   Before this change, holding an arrow made one localStorage write and one Glasshouse `storage.set` bridge call for each repeat.
2. **Shared app list** (`launcher.js`): quick launches from the shortcut row, the HDMI screen and My Apps now reuse one app-list request for up to 15 s.
   The saved list is thrown away on a Glasshouse change or Home notice, a webOS relaunch, a return to the launcher or any failure.
   Example: two MLB launches made 2 listApps calls before and 0 after.
3. **Pacing for held remote buttons** (`launcher.js`): when an arrow is held, auto-repeat moves the focus at most once every 60 ms.
   This keeps the focus on the cabinet the button is at on slower TV chips.
   Single presses are not affected.
4. **Mini-game loop** (`tapes.js`): the 40 ms `setInterval` is now a `requestAnimationFrame` loop that keeps the same fixed 25 Hz game steps.
   Frames are drawn in step with the display, and the loop stops completely while the app is in the background.
   After a stall it catches up by at most 2 steps.

Checked in headless Chromium against the original. The home screen and My Apps screenshots match pixel for pixel in Day and Night Shift.
The Home Run Derby game draws at the same rate, pauses while the screen is dimmed and resumes after. No console errors.

# Second pass: bug hunt across the whole package

**Method.** A fuzz test made 32,000 random remote presses (arrows, OK, Back, red, green, yellow and blue keys, plus clicks).
It ran in Day and Night Shift, on both the plain webOS path and a mocked Glasshouse path. After every press it checked that:

- no script error occurred
- focus never stayed off-screen or outside an open panel for more than 250 ms

I also read every script, and checked that each image, GIF and font the code references exists in the package.

**Fixed**

- **HDMI screen lost focus.** It happened when the input list failed to load or the TV reported no HDMI inputs. OK then did nothing.
  Focus now lands on the Home control, and the message says "Press Up or OK to return". During a normal load nothing changes.

**Checked and left alone (works as designed)**

- **Tapes panel clears focus on purpose** so OK can't press Back by accident. Keys still reach the game.
- **No missing assets.**
- **No CSS animations, and filters only on static art.**

**Speed under a 6× CPU slowdown, roughly a TV chip.** Most actions finish in under 100 ms.
Opening My Apps with 60 apps has one ~180 ms step. Building the cabinets in script takes about 20 ms and fitting the titles about 5 ms; the rest is the browser laying out the cabinet art for the first time.
The usual fix of skipping off-screen cabinets would clip the crests above them, so that cost stays.

**Tests** live in `tests/`. Run each with `node tests/<file> <path to this folder>`; it uses the preinstalled Playwright.

- `fuzz-remote.js`: random remote presses
- `perf-tv.js`: timings under a 6× slowdown
- `save-on-exit.js`: the deferred focus save survives an instant exit
- `hdmi-focus.js`: HDMI screen focus when the input list fails or loads
- `game-loop.js`: the mini-game loop runs and pauses while the screen is dimmed

# Third pass: hardcore launcher optimization

Every measurement below was made with a 6× CPU slowdown, to approximate a TV chip.
Output stays pixel-identical to the original 3.5.0: home and My Apps screenshots were compared in both shifts.

| Action (60 apps) | Before | After |
|---|---|---|
| Open My Apps, first time | 606 ms (65 ms style, 73 ms layout, plus waiting for the TV's app list) | **143 ms**, with no call to the TV |
| Open the HDMI screen | 195 ms | 153 ms |
| Back to home from My Apps | 91 ms | 58 ms |
| 7 moves along the home row | 136 ms | 127 ms |

**What changed**

1. **My Apps is built in the background** (`launcher.js`). While the TV is idle on the home screen, the launcher does this ahead of time:
   - fetches the app list
   - builds the cabinets
   - loads the 12 cabinet fonts, the 14 cabinet screen graphics (`crt*.svg`) and the `second.webp` sprite sheet

   It starts 1.5 s after startup and after each return to the launcher, using `requestIdleCallback`.
   A cold first open used to wait for the system service, then lay the row out twice as the fonts and art arrived. Now it is one layout of a ready list.

   The prebuilt list is thrown away and rebuilt in these cases:
   - Glasshouse reports an app change, or sends you Home
   - webOS relaunches the launcher
   - you change the sort order
   - Glasshouse's saved settings arrive with a different sort

   Nothing runs on a plain browser, or while the launcher is hidden, covered or busy.
2. **No scroll checks on the home row.** Focus calls on the home row pass `preventScroll`, because the row always fits the screen.
   Older webOS browsers ignore the option, so behaviour there is unchanged. My Apps and HDMI keep normal scrolling.
3. **One redundant startup focus removed.** `launcher.js` focused a cabinet before the other scripts had built their parts of the page. Startup now focuses once, from `office.sync`, after everything is built.

**Tried and rejected**

- **A GPU layer for each front-row screen** (`will-change: transform`). It would make GIF frames cheaper to draw, but it moved the pixel art onto a different subpixel grid, which visibly changes pixels. Reverted.
- **Skipping off-screen cabinets** (`content-visibility`). It would clip the crests above each cabinet.

**Limit reached:** on this Chrome, `focus()` itself forces a style and layout check on every press. What's left is about 3–5 ms per press under the 6× slowdown, which is under 1 ms on a real chip.

**New tests**

- `tests/warm-up.js`: the background build, sort changes, the startup cabinet and the plain-browser case
- `tests/perf-breakdown.js`: script, style and layout time for each action
- `tests/forced-layouts.js`: lists every forced layout with the line that caused it
