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
