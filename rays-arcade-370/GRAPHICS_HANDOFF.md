# Rays Arcade 3.7.1: graphics handoff for performance

**Goal:** make the launcher feel faster on the LG G6 by changing how its graphics are built, while keeping the look the owner approved. The code side is already optimized. The remaining cost is in the artwork and CSS effects the browser has to redraw.

Start from the 3.7.1 build (`RaysArcade-3.7.1.zip`, or `rays-arcade-370/` in the repository). Keep an untouched copy for side-by-side comparison.

## The problem in one paragraph

Input handling is fast: a remote press is handled in about 5 ms. The slowness is **redrawing**. Every focus change, screen animation frame, menu open and menu close makes Chromium re-rasterize part of the screen. Some regions get expensive because:
- several blurred shadows and `filter` effects are stacked there;
- large photos are scaled at draw time;
- many cabinets are see-through.

On the TV this work runs on the GPU, so fewer, simpler effects in the redrawn regions mean faster frames.

## Measured costs

Test conditions: Chromium, 1920×1080, CPU slowed 4×, software raster. Absolute numbers will be lower on the G6 GPU; the ranking holds.

| What happens | What is redrawn | Raster cost |
|---|---|---|
| Back to Home from My Apps / HDMI / Settings | Whole screen | ~145–190 ms |
| Open + close Settings, TV options or gallery | Whole screen, twice (backdrop on, backdrop off) | ~200 ms per open/close pair |
| Home: move focus one cabinet | Old + new cabinet, arrow, crest, label (~17% of screen) | ~25–50 ms |
| Home: idle, focused screen animating (8 frames/s) | The art tile behind the screen, every frame | ~40 ms per second |
| My Apps: move focus (held) | Two cabinets + newly scrolled-in cabinet | ~25–40 ms |
| Settings: move focus | Two rows + preview panel | ~25–40 ms |

The focus change itself repaints only the affected controls, so the dirty area is already small. The cost is **what is inside those areas**.

## Priorities, highest impact first

### 1. Home cabinet focus effects

Each focused cabinet stacks four costly effects. Selectors are in `arcade.css` and `cabinet-layout.css`.

- **Focus frame:** `main:not(.library) nav button:focus:before` has `box-shadow:0 0 1vw #ff9920, inset 0 0 .7vw #ff9729`, two large blurs.
- **Focus arrow:** `main:not(.library) nav button:focus:after` uses `filter:drop-shadow(0 .2vw .2vw black)`. A filter forces an offscreen pass.
- **Crest:** `.crest` has `filter:drop-shadow(0 0 .25vw #030305)` on every cabinet, plus `filter:drop-shadow(0 0 .28vw var(--trim))` when focused. Night adds `filter:brightness(.68) saturate(.75)`.
- **Screen brightness:** `main:not(.library) button:focus .frontScreen{filter:brightness(1.13)}`.
- **Cabinet body:** each housing also has three inset/outer box-shadows (`cabinet-layout.css` line 5).

**Suggested fixes:**
- Replace the glow blurs with a pre-rendered glow image. One 9-slice PNG/WebP for the frame, or the glow baked into a sprite.
- Or use a sharper, smaller blur.
- Bake the arrow's shadow into an image or a second solid triangle.
- Bake crest shadows into the crest artwork. Swap a pre-lit crest variant on focus instead of animating a filter.
- Brighten the focused screen with a semi-transparent white overlay (`background` on `.frontScreen:after`, opacity toggle) instead of `filter`.
- Bake the night crest dimming into night colours (`--trim` values) instead of a filter.

### 2. Animated cabinet screens on Home

Each loop frame (`front-d*.gif` / `front-n*.gif`, 160×166, 120 ms per frame) dirties the screen rectangle. Chromium then re-rasterizes the whole tile around it, room art included.

**What I tried:** putting the screen on its own layer (`will-change`) changed the stacking and about 200k pixels, so it was not kept. The scanline `:after`, the rounded corners, the inset shadows and the brightness filter all interact with the cabinet behind.

**Suggested fix:** make the screen visually self-contained so it can be layered without changing the picture:
- Bake the scanlines and the inner vignette (`.frontScreen` and `.frontScreen:after` inset shadows) into the loop frames and stills.
- Drop the outer `0 0 .15vw black` shadow, or bake it into the cabinet art.
- Then `.frontScreen{will-change:transform}` becomes safe, and each loop frame redraws only 160×166 pixels.
- Keep frame 0 of each loop identical to its still PNG. The code relies on this so the swap from still to animation is invisible.

### 3. Dialog backdrops (Settings, TV options, gallery)

`console.css` lines 14–21: the `::backdrop` is a full-screen stack of two gradients plus `diamond.webp` (day) or `blackout.webp` (night), 1600×900 upscaled to 1920×1080. Opening and closing a dialog therefore re-rasterizes the entire screen, and so does every frame while it is open.

**What I tried:** giving the dialog and backdrop their own layer changed 300–450k pixels (blend rounding), so it was not kept.

**Suggested fix:**
- Bake the gradients into the backdrop image.
- Export it at exactly 1920×1080, so it is drawn unscaled.
- Use a single `background:url(...)` with no gradient layers.
- If the dialog's own translucent panels stay, consider making the panels opaque. Translucent panels over a photo are what make layering change pixels.

### 4. My Apps cabinets

`arcade.css` lines 39–62.
- **Dimming:** `opacity:.73` on every unfocused cabinet makes each one a transparency group, and focus changes toggle it. Pre-dim with a dark overlay colour instead, for example a `linear-gradient(#0004,#0004)` layer on top of the art. The cabinet then stays opaque and the focus change becomes a colour swap.
- **Background scaling:** cabinet art is cut from `room.webp` (1672×555) at `710%` size, and from `second.webp` (2172×724). Every cabinet scales a large sheet at draw time. Export one sprite per cabinet theme at its displayed size (about 17vw × 35vw ≈ 326×672 px) and use it at 100%.
- **Focus effects:** the focused cabinet adds `outline`, a `1vw` blurred `box-shadow` and a `translateY`. The same advice as Home applies: use a baked glow image.
- **Title screens:** `.cab-name` stacks scanlines, a `crt*.svg` scene, a radial gradient, an inset `.8vw` blur and title text-shadows with blur. Each theme's wordmark has 2–3 text-shadows (lines 80–93). Pre-render the static screen backdrop per theme (scanlines + scene + gradient + vignette) to one WebP. Keep the title text live (titles come from installed apps), but prefer offset shadows without blur.

### 5. Home stage and room art

- `main:not(.library)::before`: `party-room.webp` (1839×855, two panoramas stacked) drawn at 100% × 200% with an inset blurred shadow. Export each shift's panorama at the displayed size (1920 × 41.2vh ≈ 1920×445) and bake the bottom shadow into it.
- Home cabinet bodies come from `room.webp` / `night.webp` sliced with `--slice` / `--origin`. One pre-cut sprite per cabinet per shift at display size would remove the large-sheet scaling.
- Night Rays NXE / IPTV cabinets use `filter:brightness(.85) saturate(.86)` (line 111). Bake that into night variants of `mlb.webp` and `signal.webp`.

## Rules (from the owner's plan; do not break these)

**Keep the approved look:** artwork, typography, colours, cabinet sizes and positions, animations, screen layouts, Day and Night Shift.

**A baked replacement must look the same at normal viewing distance.** Small antialiasing differences are acceptable. New styles are not. Flag anything that would look different to the owner before changing it.

**Keep these features working:**
- Rays NXE handoff, HDMI 1–4, Glasshouse IPTV, the St. Pete gallery;
- My Apps order and remembered focus;
- remote arrows and pointer input.

**Keep the launcher free of mini-games and unlocks.**

**Don't touch the input and timing code:**
- `launcher.js`: focus, scroll, idle preparation;
- `attract.js`: screen loop start rules;
- `office.js`.

If an image file name changes, add the new file to the warm-up list in `nextWarmJob()` in `launcher.js` (the `art.push(...)` lines), so it is decoded before first use.

**Ship assets in the package, in WebP, PNG or GIF as now.** No external URLs: the TV can run offline.

## How to check your work

All tools are in `rays-arcade-370/tools/tests/` (Node + Playwright). Run them from `rays-arcade-370`.

```sh
# Raster and main-thread cost per step for Home, My Apps, back home and Settings. Compare before/after: the "raster" figures should drop.
SETTLE=12000 node tools/tests/menu_profile.js .
# Single-action key-to-frame timing (p50/p95/worst), 20/50 apps, both shifts
node tools/tests/menu_latency.js . 2
# Held-arrow browsing: handler time, next-frame time, missed steps, long frames over 50 ms
node tools/tests/menu_browsing.js . 2
# Interleaved My Apps open / back-home comparison against the old build
node tools/tests/open_close_bench.js <old dir> .
# What a focus change repaints
node tools/tests/paint_regions.js .
# Screenshots of every view in both shifts, for side-by-side review with the old build
node tools/tests/all_views.js <old dir> old shots ; node tools/tests/all_views.js . new shots
python3 tools/tests/strict_diff.py new old shots   # expect differences now; review them visually
# Must all pass
node tools/tests/my_apps_checks.js .
tools/package.sh dist && (cd dist && mkdir pkg && cd pkg && unzip -q ../RaysArcade-*.zip) && node tools/tests/smoke_nav.js dist/pkg
```

Headless timing varies by about ±15 ms between runs. Repeat a run before believing a difference, and use `open_close_bench.js` for interleaved comparisons.

## What to deliver

1. Updated CSS and assets in the same folder structure.
2. Before/after screenshots of every view in both shifts (`all_views.js` output), with any visible difference called out.
3. `menu_profile.js` raster numbers before and after, for Home step, My Apps step, back home and Settings open/close.
4. `menu_latency.js` and `menu_browsing.js` summaries before and after.
5. Passing `my_apps_checks.js` and `smoke_nav.js` on the packaged build.
6. The Glasshouse ZIP and webOS IPK from `tools/package.sh`.
7. If possible, remote-to-screen timing on the physical G6, reported separately from the Chromium numbers.
