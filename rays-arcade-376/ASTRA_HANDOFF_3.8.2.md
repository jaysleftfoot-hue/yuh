# Rays Arcade 3.8.2: graphics handoff for Astra (addendum)

The code sweep in 3.8.2 is done (see `RELEASE_3.8.2.md`). Script and style are now small on every screen.
What is left is **raster**: the time to draw pixels, which is GPU work on the G6.
Code can't lower it any further without changing the look, so it is yours.

This adds to `ASTRA_HANDOFF_3.7.8.md` (priorities and rules) and `ASTRA_HANDOFF_3.8.0_CAMERAS.md` (camera list art).
Those still apply.

## Re-measured raster per step (3.8.2, 4× CPU slowdown, 50 apps)
From `ROOM=classic|night node tools/tests/menu_profile.js <dir>`.

| What happens | Day | Night | Main cause (see the 3.7.8 handoff for details) |
|---|---|---|---|
| HDMI open / close | 38 ms | **61 ms** | Full-screen backdrop gradients, plus four tiles that each scale `feeds.webp` (night) or a conic sunburst (day) under scanline and shade gradients |
| Back to Home from My Apps / reopen | 23 ms | 23 ms | Whole screen: hall art, eight cabinets with rings |
| Settings open / close | 19 ms | 20 ms | Backdrop art (`diamond.webp` / `blackout.webp`), dialog, rotated preview |
| My Apps held arrow | 8.9 ms | 8.8 ms | Already on GPU layers since 3.7.9 |
| Home step | 7.9 ms | 7.4 ms | Two cabinets' focus effects |

**Priority is unchanged: 1) night HDMI tiles, 2) the Back-to-Home full redraw, 3) Settings backdrop and preview.**

Suggestions that keep the look:
- **Night HDMI.** Pre-bake the scanlines and the top/bottom shade into `feeds.webp`, so each tile is one image draw, not an image plus two gradients.
  - Make each tile's frame 1:1 with its on-screen size (384 × 614): today a 400%-wide sheet is scaled per tile.
- **Day HDMI.** Replace the `repeating-conic-gradient` sunburst with a small pre-rendered WebP per colour. Conic gradients are among the slowest fills.
- **HDMI backdrop.** `main.inputs` and `main.inputs.night` stack a repeating scanline gradient on a radial gradient across the full screen.
  - One pre-rendered 1920 × 1080 WebP per shift (it could include the scanlines) draws faster.
- **Back to Home.** The hall art and the eight ring images are drawn every return.
  - Merging the rings into the hall art, if they never change, saves eight image draws.
- **Settings.** The ±rotated preview panel is re-sampled on every row change. A version without rotation (or with the rotation baked into the art) is cheaper.

## New rule from 3.8.2 (please keep)
**Don't put inherited properties on screen-state classes or on hidden rows.**
- Inherited means things like `color`, `font`, `visibility`, `pointer-events`, `line-height`, `letter-spacing`, `text-shadow`, and plain custom properties `--x`.
- Screen-state classes are `main.library`, `main.inputs` and `nav.away`.
- When such a value changes on `main` or a row, Chromium restyles every element below it. My Apps has about 370, and that was the 3.8.1 slowdown.
- Set colours and fonts on the elements themselves: `#label`, `h1`, `nav.inrow strong`…
- For a custom property that only `main` uses, register it as non-inherited like `--shade`: `@property --name{syntax:'*';inherits:false}`.
- `main.night` and `main.large` are fine: they change rarely.
- `node tools/tests/restyle_counts.js <dir>` checks this. It must stay ALL PASSED (40 elements or fewer per My Apps open).

## New fonts
- A web font that finishes loading restyles the whole page.
- If you add a font, tell Claude, so it joins the warm-up font list that loads before the idle rehearsal.
- Font families today: 12 cabinet faces and 6 menu faces, all in the two lists in `launcher.js` (`cabinetFonts`, `menuFonts`).

## Checks to run with art changes
```sh
node tools/tests/restyle_counts.js <dir>      # style guard (new)
ROOM=night node tools/tests/menu_profile.js <dir>   # raster should fall
node tools/tests/all_views.js <dir> new        # review screenshots side by side
node tools/tests/cameras.js <dir>; node tools/tests/smoke_nav.js <dir>
```
