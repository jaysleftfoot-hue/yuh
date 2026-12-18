# Rays Arcade main menu: art brief for ChatGPT

Paste everything below the line into ChatGPT, and attach these four images:

- `clean-plate-day.jpg`: the current menu art with all labels removed (Day Shift)
- `clean-plate-night.jpg`: the same for Night Shift
- `mockup-day.jpg`: the redesign layout I want (Day Shift, YouTube selected)
- `mockup-night.jpg`: the redesign layout I want (Night Shift, MLB selected)

---

I'm building a TV launcher for an LG webOS TV called **Rays Arcade**. It's a 1920×1080 screen. The top half is a party room with a stage of three animatronic band members. The bottom half is a row of 8 arcade cabinets, and each cabinet opens a TV app. The app comes in two looks: **Day Shift** (a warm pizza-party room) and **Night Shift** (the same room abandoned, with horror and gore).

I've attached clean versions of the current art, with no menu text on them. I've also attached two mockups showing how the new menu should be laid out. I need you to paint **overlay art pieces** that match the existing painted style, so the menu looks hand-made instead of flat.

## Rules: do not break these

1. **Do not redraw, restyle, move or crop the cabinets, the animatronics or the room.** They stay exactly as they are in the clean plates. Everything you make sits on top of them.
2. Every piece must be a **separate PNG with a transparent background**. Don't send one flattened screenshot.
3. No website or app-style UI. That means no rounded cards, pill buttons, sliders, flat panels or glassy dashboards. Use arcade and baseball materials instead: marquee bulbs, brass, enamel, painted wood, neon, stitched leather, ticket stock.
4. Text has to be readable from across a living room, about 3 metres away on a 65-inch TV.
5. Make a **Day** version and a **Night** version of every piece. Day is warm gold (#ffce42) with a red drop shadow (#e23b55). Night is blood red (#ff4b4b) on near-black, grimy and worn, matching the night plate.

## Pieces to paint

All sizes are in pixels at 1920×1080.

| # | Piece | Size | Where it goes | Notes |
|---|---|---|---|---|
| 1 | **Marquee bulb frame** | 9-slice, 96×96 corners, with a straight edge segment tile you can repeat | Around whichever cabinet is selected | Brass or painted-metal rail with round bulbs about every 22 px. Bulbs lit warm white. Also make a second copy with every other bulb dimmed, so the frame can blink between the two. Night: rusted rail, red-tinted bulbs, a few dead ones. |
| 2 | **Selection pointer** | 64×52 | Centred above the selected cabinet | A downward arrow or pennant with a bulb in it. Gold enamel by day, chipped red by night. |
| 3 | **Bottom rail** | 1920×170 | Across the bottom of the screen | Dark at the bottom, fading to fully transparent at the top. Along the top edge runs a baseball-stitch seam: a thin gold line with red V-stitches every ~20 px. Night: dirtier, with a stain or two. Keep the middle 880 px fairly plain so text can sit on it. |
| 4 | **Remote button icons** | 44×44 each | Bottom-left and bottom-right legend | Up arrow, Down arrow, BACK (a left-pointing tag shape), and a **green arcade push-button**. They should look like real cabinet buttons: domed, glossy, with a highlight. |
| 5 | **Shift sign** | about 420×64 | Top-right corner | Either a neon sign or an enamel plaque saying **DAY SHIFT**, with a baseball icon on the left. Night version says **NIGHT SHIFT**, with a flickering, broken-neon look. Leave a blank area at the right end about 140 px wide, where the TV clock gets printed. |
| 6 | **App name lettering style** | one sample word, about 700×90 | Bottom centre, the name of the selected app | Paint the word **YOUTUBE** in Day style: chunky arcade lettering (like Bungee), gold, with a stacked red and dark-maroon 3D drop. Paint **MLB** in Night style: dripping horror lettering (like Creepster), red. I'll reproduce the style in code for every app name, so these are style samples. |

## Positions (for reference only, don't change them)

Cabinet boxes, as left x, top y and width, each running down to the bottom of the screen:

- YouTube 0, 458, 238
- HDMI 2 238, 489, 264
- Live TV 502, 477, 218
- MLB 720, 426, 274
- Prime Video 994, 464, 230
- My Apps 1224, 496, 235
- Netflix 1459, 439, 214
- IPTV 1673, 470, 247

The bulb frame wraps the selected cabinet from 12 px above its top down to y = 945. The bottom rail covers y = 910 to 1080.

## What to send back

A zip of transparent PNGs, named like `frame-corner-day.png`, `frame-edge-day.png`, `frame-edge-day-alt.png`, `pointer-night.png`, `rail-day.png`, `btn-green.png`, `sign-night.png`, `lettering-sample-day.png` and so on. Then I'll have them wired into the launcher code.
