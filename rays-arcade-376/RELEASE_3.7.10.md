# Rays Arcade 3.7.10: HDMI tiles on GPU layers, plus an optimization sweep

## Shipped
`nav.inrow button{will-change:opacity}`: each HDMI tile is its own GPU layer, so moving between tiles redraws only the two tiles involved.
The backdrop and the other tiles are no longer redrawn.

| HDMI, move between tiles (raster per step) | 3.7.9 | 3.7.10 |
|---|---|---|
| Day (Player Select) | 19 ms | **9–10 ms** |
| Night (Security Feeds) | 35–40 ms | **11–14 ms** |

These are headless Chromium figures at 4× CPU slowdown, from two rounds. Opening HDMI is unchanged, because its cost is the full-screen backdrop.

**Look:** only the HDMI screenshots change. By day, every changed pixel is within 2/255. By night, 8 pixels are off by at most 6/255. Everything else is identical to 3.7.9.
**Tests:** nav_issues, perf_behaviour, smoke_nav and my_apps_checks all pass.

## Measured and rejected (kept out because they cost pixels or gave no gain)
| Idea | Result |
|---|---|
| GPU layer on the rotated Settings preview (`.glass`) | Settings step raster 15 → 9 ms, but the rotation is re-sampled: up to 123/255 visible change |
| Layer on the unrotated preview container (`#scene`) | No gain, and the text pixels change |
| Layers on the Home cabinets | No gain: a Home step is already about 6 ms raster |
| Keeping hidden rows drawn (opacity 0 instead of content-visibility) | Inconsistent gain on HDMI open, worse main thread on back home |
| GPU layer on the My Apps reel | Idle raster 6.5 → 2.3 ms/s, but the pixel-art reel is smoothed (about 29k px changed) |
| Layer on the reel's screen area | Idle raster 6 → 3.3 ms/s, but text rendering changes on every cabinet (about 360k px) |
| Startup | First paint about 110–145 ms at 4×. Script is about 58 ms, most of it the unavoidable first style pass. Nothing worth changing |

## Where the remaining cost is
At this point the code is near its floor, and what is left is in the art:
- opening HDMI (32 ms by day, 53 ms by night): the full-screen backdrop;
- the Settings preview;
- the My Apps reel frames;
- the Home `:focus` effects.

ASTRA_HANDOFF_3.7.8.md is updated with these findings.
