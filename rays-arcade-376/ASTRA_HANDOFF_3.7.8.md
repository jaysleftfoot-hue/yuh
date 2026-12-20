# Rays Arcade 3.7.8: graphics handoff for Astra

**Goal:** make the launcher draw faster on the LG G6 by changing how the artwork and CSS effects are built, while keeping the approved look.
The code side of 3.7.8 is done: switching screens no longer rebuilds rows, and key handling is 3–5 ms. What remains is mostly **raster**,
the drawing of pixels, which runs on the TV's GPU. The browser can only make it cheaper if the art and effects are cheaper to draw.

Start from `RaysArcade-3.7.8.zip` (or `rays-arcade-376/` in the repository). The earlier guide, `rays-arcade-370/GRAPHICS_HANDOFF.md`,
still applies to the Home focus effects (glow blurs, crest drop-shadows, screen brightness filter). This document adds what is new
in 3.7.6–3.7.8 and re-measures everything.

## Measured raster cost per step (3.7.8)
Measured in Chromium at 1920×1080 with software raster and 4× CPU slowdown, 50 apps. The G6 GPU will be faster in absolute terms, but the ranking holds.
Reproduce with `ROOM=classic node tools/tests/menu_profile.js <dir>` (and `ROOM=night`).

| What happens | Raster per step, Day | Night | What is drawn |
|---|---|---|---|
| HDMI open / close | 32 ms | **56 ms** | Four tiles, each drawing `feeds.webp` (night) or a conic pattern (day) behind scanline and shade gradients, plus the full-screen backdrop |
| Back to Home from My Apps, and reopening | 28 ms | 26 ms | Whole screen: hall art, stage, eight cabinets with rings |
| Settings open / close | 16 ms | 15 ms | Backdrop art, dialog, rotated preview |
| Settings: move between rows | 13–19 ms | 13–18 ms | Two rows and the rotated preview panel |
| My Apps: held arrow | 15 ms (7.5 ms in 3.7.9) | 14 ms (7.7 ms in 3.7.9) | Cabinets scrolling into an 18,051 px wide strip; since 3.7.9 each cabinet is its own GPU layer |
| Home: one step | 6 ms | 6 ms | Old and new cabinet, ring, arrow, label |
| Home idle, focused screen looping | 5.6 ms per second | | The GIF frame and what lies under it |

Main-thread (CPU) costs are now small and are not the target here. The one CSS-related CPU cost left is that each Home step restyles
the `:focus` rules of two cabinets: about 2.8 ms at 4× slowdown, measured with every script turned off. Fewer focus-only pseudo-elements and filters lower it.

## Priorities, highest impact first

### 1. Night HDMI tiles (Security Feeds), 56 ms per open
`arcade.css`, `.night nav.inrow button` draws, in every tile:
- a 2 px repeating scanline gradient;
- a four-stop shade gradient;
- `feeds.webp` (1774×887) scaled to **400 %** of the tile and offset per slot.

A focused tile adds an outline plus a 1 vw blurred `box-shadow`.

Since 3.7.10 each tile is its own GPU layer (`will-change:opacity` in `nav.inrow button`; keep it). Moving between tiles now costs 10 ms by day and 11–14 ms by night, down from 19 and 35–40 ms. Opening HDMI still costs the full amount.

**Suggested fix:** export four pre-cropped tile images at the exact tile size (about 384×614 px at 1080p), with the scanlines and shading
baked in, e.g. `feed-0.webp` … `feed-3.webp`. Then each tile draws a single image at 100 %.
- Bake the focus glow into a second set of images, or use a solid outline with no blur.
- **Day tiles** (`nav.inrow button`) use a `repeating-conic-gradient` with a hard `box-shadow`. Bake the pattern into one small tile image the same way.

### 2. Back to Home: full-screen redraw, 26–28 ms
The whole Home screen is redrawn after My Apps, HDMI or Settings closes:
- the hall (`hall-d.webp` / `hall-n.webp`, 1920×1080);
- the stage;
- eight cabinets, each with ring art (`ring-0..7.webp`), box-shadows and crest filters.

**Suggested fix:** bake the static parts that never change on focus into the hall art: cabinet body shadows, the stage glow and the crest drop-shadows.
Fewer stacked transparent layers mean each pixel is drawn fewer times.

### 3. Settings preview panel, 13–19 ms per row change
`console.css` `.glass`:
- rotated `2deg` by day and `-2deg` by night, so every redraw has to resample;
- three-layer `box-shadow` (`.deck .glass`);
- an inset shadow plus a 1 px scanline gradient (`.glass:after`);
- the preview image is a crop of a large sheet: `party-room.webp` at `auto 200%`, `murals.webp` at `400% auto`, or a cabinet still.

**Suggested fix:** export the five previews per shift at the exact panel size, with the rotation, scanlines and inner shadow baked in, e.g.
`preview-d0.webp` … `preview-d4.webp` and `preview-n0.webp` … `preview-n4.webp`.
- Remove `transform:rotate` from `.glass` once the images carry the tilt.
- **Claude wires these in:** `console.js` `describe()` picks the preview image; switching it to the new files is a two-line code change.

### 4. My Apps cabinets, 14–15 ms per held step (7–8 ms since 3.7.9)
- 3.7.9 gives each cabinet `will-change:opacity`, so the 73 % dimming is applied by the GPU. **Keep that line** in `nav.apps.apps button`.
- Cabinet art `app-d*.webp` / `app-n*.webp` is about 340×650 px and drawn smaller. `second.webp` (2172×724) is a sprite sheet sized by `--sheet`.
- **Suggested fix:** export cabinet art at its displayed size, and bake the cabinet shadows into it.

### 5. Screen loops and the My Apps reel
- **My Apps reel:** while a reel plays in the focused My Apps cabinet, each GIF frame redraws that cabinet's layer, about 6 ms of raster per second at idle.
  - Code-side layers were tested and rejected: they blur the pixel-art scaling, or change text rendering on every cabinet.
  - Fewer reel frames, or a lower frame rate, is the remaining lever.
- **Settings preview:** a GPU layer on the rotated `.glass` panel was also tested and rejected, because it visibly re-samples the rotation. Pre-baked preview images (priority 3) remain the fix.
- **Home screen loops:**
- Each GIF frame (160×166) redraws its tile, about 5.6 ms of raster per second at idle.
- The YouTube loops (`front-d0/n0.gif`, 96 frames, 192 KiB) are the largest.
- **Suggested fix:** fewer frames or a lower frame rate for idle-only motion, and a smaller palette. Keep the 160×166 size and the slot order.

### 6. Memory: full-screen art
Each of these decodes to about 7.9 MiB: `hall-d.webp`, `hall-n.webp`, `diamond.webp`, `blackout.webp`.
`feeds.webp`, `murals.webp`, `postcards.webp`, `party-room.webp` and `second.webp` decode to about 6 MiB each.

3.7.8 already decodes the other shift's art only after Settings has been opened: idle decoded memory went from 171 MiB to 116 MiB (Day) and 128 MiB (Night).
- **Suggested fix:** crop art to the area actually visible. For example, the backdrop behind the Settings dialog is mostly covered.
- Prefer images without an alpha channel where nothing shows through.

## Rules (do not break these)
- **Row selectors.** The three rows are `nav.dock` (Home), `nav.apps` (My Apps) and `nav.inrow` (HDMI).
  - Inactive rows are hidden with `nav.away{content-visibility:hidden;z-index:-1}` (since 3.8.2; no inherited properties there), so they keep their style and layout. See `ASTRA_HANDOFF_3.8.2.md` for the inherited-property rule.
  - Style a row only through its own class (`main nav.dock button…`, `nav.apps.apps button…`, `.inrow …`).
  - **Do not** add row rules that depend on `main.library`, `main.inputs` or `:not(.library)`. They would restyle hidden rows on every screen change and undo the 3.7.8 speed-up.
  - Header controls (`#label`, `#switch`, `h1`, `#cycle`, `#cams`, `#lg`, and since 3.8.0 the top-right `#corner` with `#settings`, `#clock` and `#seen`) may still use `.library` / `.inputs`. See `ASTRA_HANDOFF_3.8.0_CAMERAS.md`.
  - The doubled `.apps.apps` keeps the old specificity: the cascade resolves exactly as it did before the rows were split.
- Keep the playable layout, dock order and IDs, the Art Deco clock, both shifts and all text legible at TV distance.
- No website-style buttons, rounded cards or flat overlays (see the project's art direction).
- **New files must be added to `tools/release/files.txt`;** `python3 tools/release.py` refuses unlisted or missing files.
  - Shift art is checked by name: `front-{d,n}0-7.png/.gif`, `{d,n}0-14.gif`, `app-d0-14`, `app-n0/1/2/4/5/6`, `hall-d/n` and `ring-0-7`.
  - If a file is renamed, tell Claude so the warm-up list and the check are updated.
- **New per-shift images:** tell Claude, so they join the right warm-up group (current shift at idle, other shift after Settings opens).

## How to check your work
```sh
ROOM=classic node tools/tests/menu_profile.js <dir>     # raster per step; also ROOM=night. The raster figures should drop.
node tools/tests/menu_browsing.js <dir> 2               # handler, frame, missed steps: must not get worse
node tools/tests/all_views.js <dir> new && node tools/tests/all_views.js <3.7.8 dir> old   # screenshots of every view, both shifts
node tools/tests/nav_issues.js <dir>; node tools/tests/perf_behaviour.js <dir>; node tools/tests/smoke_nav.js <dir>; node tools/tests/my_apps_checks.js <dir>
python3 tools/release.py                                # builds the ZIP and IPK and checks every file
```
For graphics changes, the screenshots are expected to differ, so review them side by side rather than with the strict pixel diff.

## What to deliver
- The changed art files and CSS.
- Before/after screenshots of Home, My Apps, HDMI, Settings and the gallery, in both shifts.
- The `menu_profile.js` output before and after, for both shifts.
- A list of new or renamed files.
