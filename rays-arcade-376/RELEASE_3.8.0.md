# Rays Arcade 3.8.0: "Last Seen on Camera" recents, and Settings above the clock

## What's new
- **Last Seen on Camera.** The top-right corner of Home lists the last four things you opened, newest first.
  - It covers shortcuts, My Apps and HDMI inputs: `CAM 1   YouTube   9:42 PM`.
  - The heading is "● LAST SEEN ON CAMERA" by night and "▶ CAMERA REPLAY" by day.
  - A row reopens what it shows through the same routing as the original button: the Paramount+ resolver, the HDMI 2 port lookup and live Glasshouse inputs.
  - Only launches that worked are recorded. Opening something again moves it to CAM 1, with no duplicates.
  - Times follow the clock's 12/24-hour setting and change to "YESTERDAY" or "THU 12/17" as they age.
  - The list is saved in Glasshouse storage and localStorage, like the other settings. Bad stored data is ignored.
- **Settings has its own sign above the Art Deco clock** (top-right), with the list beneath the clock.
  - While the list is shown it covers the east wall painting, so the painting is hidden. The gallery still opens with Blue or from Settings.
  - With no history, nothing changes: no list, the painting stays, and the footer and Up work as before.

## Remote
| On | Key | Does |
|---|---|---|
| Cabinets | Up | Into the list (CAM 1). Opens Settings directly if there is no history |
| Cabinets / list | Yellow | Settings |
| List | Up / Down | Move between rows. Up past CAM 1 opens Settings |
| List | Down past the last row, Left, Right, Back | Back to the same cabinet |
| List | OK | Reopen (Confirm HDMI still asks twice for inputs) |
| Pointer | Settings sign / row / ▲ CAMERAS | Open Settings / reopen / focus the list |

Held keys stop at the edges: holding Up never runs on into Settings, and holding Down never runs on into HDMI.

## Art
The list panel and the Settings sign are CSS placeholders. The art is handed to Astra in `ASTRA_HANDOFF_3.8.0_CAMERAS.md`.
Screenshots: `docs/rays-arcade-3.8.0-*.jpg`.

## Checks
- **New:** `tools/tests/cameras.js`, 71 checks on Glasshouse and standalone, all pass. They cover:
  - recording, ordering, the limit, de-duplication, failed launches and routing;
  - every key path, held keys and the pointer;
  - Confirm HDMI, both shifts, clock on/off/24 h, reload persistence and bad storage;
  - layout: Settings above the clock, the list below, above the cabinets.
- nav_issues, perf_behaviour, my_apps_checks and smoke_nav pass.
  - smoke_nav's Up step now goes through the list.
  - Its existing "shift persists across a reload" check is flaky one run in three. It does the same on 3.7.10: the value is saved before the reload, so the harness is at fault.
- **Pixels vs 3.7.10 (all_views):**
  - Home views differ only by the new Settings sign (3,803 px in the top-right corner). With no history there is no list.
  - My Apps, HDMI, Settings, TV options and the gallery are identical.
- **Cost:** no new listeners on the cabinets.
  - The list is rebuilt only when a launch, the shift, the clock format or the day changes it.
  - No new images.
