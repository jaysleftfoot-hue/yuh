# Rays Arcade 3.8.1: the camera list is see-through until it's focused

- The Last Seen on Camera list under the clock has no panel behind it until the remote (Up) or the pointer moves into it.
  - When idle, the rows float on the wall art with a dark text shadow, and the times turn brighter so they stay readable.
  - When focused, the panel, its brass edges and the focus bar appear as in 3.8.0.
- **CSS only:** a short block at the end of `office.css`, `main #seen:not(:focus-within)`.
- **Screenshots:** `docs/rays-arcade-3.8.0-day.jpg` and `-night.jpg` (idle), `-night-list-focus.jpg` (focused).
- **Checks:** cameras.js and nav_issues pass. Nothing else on screen changes. With no history the list is not shown, as before.
- **Known test flake (not new):** smoke_nav's "shift persists across a reload" check fails in about 1 run in 3.
  - It fails the same way on 3.7.10.
  - The page switches shift and the value is written, but in headless Chromium the reload sometimes reads the older stored value.
  - Waiting longer or reading the value back before the reload did not fix it. Still to investigate.
  - Glasshouse storage also keeps the shift.
- **For Astra:** the panel art should also have this idle (see-through) state and a focused state. See `ASTRA_HANDOFF_3.8.0_CAMERAS.md`.
