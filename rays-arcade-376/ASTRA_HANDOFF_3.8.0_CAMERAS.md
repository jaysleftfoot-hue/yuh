# Rays Arcade 3.8.0: art handoff for Astra, "Last Seen on Camera" list and the Settings sign

Claude wrote the code. The look of the new top-right corner is a **placeholder** built from CSS and the existing fonts.
This handoff covers the art to replace it. The rules in `ASTRA_HANDOFF_3.7.8.md` still apply.

## What changed on Home
The top-right corner is now a column, from top to bottom:
1. **Settings sign.** Text `SETTINGS` with a small yellow dot, the yellow remote key. Yellow, Up past the top of the list, or the pointer opens Settings.
2. **Art Deco clock.** Unchanged look; optional (TV options → Home clock). When it is off, the list moves up under the sign.
3. **Last Seen on Camera list.** The last four things opened from the launcher, newest first:
   - each row: `CAM 1   YouTube   9:42 PM`;
   - the time can also read `YESTERDAY` or `THU 12/17`, and follows the 12/24-hour clock setting;
   - heading: `● LAST SEEN ON CAMERA` by night, `▶ CAMERA REPLAY` by day;
   - with no history the list is not shown at all.
- The list sits **over the east wall painting**, so the painting is hidden while the list is shown (`main.seen #east{display:none}`).
  The gallery still opens with Blue and from Settings.
- **Remote:**
  - Up from the cabinets goes into the list; Up/Down move through it; Up past the top opens Settings.
  - Down past the bottom, Left, Right or Back returns to the cabinet.
  - The footer reads `▲ CAMERAS`, or `▲ SETTINGS` when there is no history.

Placeholder screenshots:
- `docs/rays-arcade-3.8.0-day.jpg`
- `docs/rays-arcade-3.8.0-night.jpg`
- `docs/rays-arcade-3.8.0-night-list-focus.jpg` (CAM 2 focused)
- `docs/rays-arcade-3.8.0-day-no-clock.jpg`

## Art wanted
### 1. The camera list panel, both shifts (main request)
- **Since 3.8.1 the panel is see-through until focused.**
  - Idle: only the text shows, with a dark shadow, over the wall art.
  - Focused (Up or the pointer): the panel appears.
  - Design both states. An idle state could be a faint frame or just lettering; the focused state lights the monitor.
  - Hook: `main #seen:not(:focus-within)` at the end of `office.css`.
- **Night:**
  - a small CCTV monitor or security-desk log: dark glass, scanlines, a red REC lamp, the brass edge of the clock;
  - it should read as part of the Security Office, not a web panel.
- **Day:**
  - a stadium "replay board" or press-box monitor in the Rays pizza-party style, matching the navy and brass clock.
- **Size:** about 19–26vw wide (365–500 px at 1920 × 1080) and up to about 11vw (210 px) tall for four rows.
  - It must end above the cabinets: above y ≈ 440 px. Today it ends near 330 px.
  - The height shrinks with fewer rows, so a frame should be a 9-slice or a CSS border-image, or have a separate top, middle and bottom.
- **Text stays live:** the CAM number, the name and the time are text. Leave a band per row.
  - Names can be long ("HDMI 3 • PlayStation", "Glasshouse IPTV"). They are cut with … at the panel width.
- **Focus:** today the focused row gets a gold (night: green) bar on the left and a soft gradient.
  - A lamp, a tally light or a "LIVE" tag would fit the theme better.
  - It must be obvious from across the room and respect the Focus outline setting (`--ring`).
- No rounded cards, no flat dashboard overlay (art direction). Frames, bezels and screws like the cabinets.

### 2. The Settings sign above the clock
- Today: Orbit lettering with a yellow dot.
- Wanted: a small free-standing sign in the clock's Art Deco style (the same brass rules and chevrons) that reads as part of it.
  - It must fit in the top 2.7vw (52 px) of the screen.
  - It must look right alone too, because the clock can be turned off.

## Where it hooks in
- **Markup:**
  ```html
  <div id="corner"> <button id="settings"> <time id="clock"> <div id="seen"> </div>
  ```
  - `#seen` holds `<small>` (heading), then up to four `<button>` rows, each with `<i>CAM n</i><b>name</b><span>time</span>`.
  - A row's position is its order (`:nth-of-type`), if per-row art is wanted.
- **CSS:** the whole placeholder is one block at the end of `office.css` (`/* Top-right corner … */`).
  - Replace it freely, but keep `#corner`'s position and `main.seen #east{display:none}`, or move the painting on purpose.
  - Night rules use `main.night #seen …`.
- `.library #corner{display:none}`: the corner is Home-only. Keep that.
- **Performance:** the list only changes when something is launched, so a static image frame is fine.
  - One small WebP per shift (under ~60 KB) is plenty. Tell Claude the file names so they join the current-shift warm-up.
  - New files go in `tools/release/files.txt`.

## How to check
```sh
node tools/tests/cameras.js <dir>       # 71 checks for the list, keys, layout and storage: must stay ALL PASSED
node tools/tests/smoke_nav.js <dir>     # Up → list → Settings path
node tools/tests/all_views.js <dir> new # Home views now include the Settings sign
```
The layout check in `cameras.js` needs Settings above the clock, the list below it, right edges aligned, and the list ending above 440 px.
