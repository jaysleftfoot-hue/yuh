# Rays Arcade 3.7.9: smoother My Apps (held arrows and single presses)

## Cause
Unfocused My Apps cabinets are dimmed to 73% opacity. Before 3.7.9, the browser redrew every visible cabinet through an offscreen buffer on
every step to apply that dimming, and a focus change also repainted the neighbouring cabinets. All of it was on one 18,051 px wide drawing layer.

## Change (one CSS line)
`nav.apps.apps button{will-change:opacity}` gives each cabinet its own GPU layer.
- The dimming is applied when the GPU composites the layers, instead of being re-drawn.
- Moving focus redraws only the two cabinets involved.
- Total drawn layer area falls from 16.5 to 7.1 Mpx, because the giant strip no longer needs a drawn layer.

## Results (headless Chromium, 4× CPU slowdown, 50 apps; menu_profile.js)
| My Apps step | 3.7.8 raster | 3.7.9 raster |
|---|---|---|
| Held arrow, Day / Night | 13.7 / 13.3 ms | **7.5 / 7.7 ms** |
| Single press, Day / Night | 9.7 / 10.3 ms | **4.7 / 4.6 ms** |

Before choosing this, I tested each candidate fix on its own (diagnosis only, not shipped). The dimming was about half of the raster cost, and the focus glow and lift about 3 ms.

Main-thread work is unchanged: the browsing harness shows My Apps handler p50 2.8 → 3.1 ms, which is noise, and 0 missed steps in 1408 presses. Home and Settings are unchanged.

## Look
Only the four My Apps screenshots change.
- 99.9% of the changed pixels are within 2 colour levels out of 255 (opacity rounding on the GPU).
- About 145 pixels per screen differ by more than 2 levels, as thin slivers at the focus-glow edge. The largest difference is 56/255 on one hairline.
- `my-apps-layer-compare.png` shows the worst spot at 3× zoom, with the difference ×20.

A `will-change:transform` variant was rejected: it visibly re-rasterized text, with differences up to 255.

## Tests
nav_issues, perf_behaviour, smoke_nav and my_apps_checks all pass on the source and on the release ZIP.
The release is built with `tools/release.py`, and the IPK's app folder is identical to the ZIP.

## Needs the TV
The GPU-side gain should be larger on the G6, because the offscreen buffers were GPU render passes there, but that is not measured.
Watch GPU memory with many apps installed: about 50 small layers, of which only the cabinets near the screen are drawn.
