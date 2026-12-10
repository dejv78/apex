# 0024: Zoom and pan in the 2D plot

Status: Accepted (2026-12-10). Follows up ADR 0014, which named zoom and pan as the real fix for
crowded markers.

## Context

The 3D view already zooms and pans (orbit controls, ADR 0010); the 2D plot was fixed. Many pigments
sit within a few pixels of each other, which makes them hard to pick and to tell apart.

## Decision

- The mouse wheel zooms at the cursor, a drag pans, two fingers pinch and pan. Zoom is limited to
  1x (the whole plot) to 16x. A round reset button (the same icon as the 3D view's) appears while
  zoomed in.
- It is done by changing the SVG `viewBox` (`plot-zoom.ts`, pure and tested), so the existing
  picking through `getScreenCTM` keeps working unchanged.
- Markers, hit areas, line widths and labels keep their size on screen (radii divided by the zoom,
  `vector-effect: non-scaling-stroke`, font size divided by `--zoom`), so zooming in pulls crowded
  pigments apart instead of enlarging them.
- A drag that moved more than 4 px never ends as a click, so panning does not select pigments.
- The zoom is local to the component: it is not in the URL (ADR 0021) and resets on reload.
- The plot sets `touch-action: none`, so a finger on the 2D plot no longer scrolls the page; it can
  still be scrolled from the edges, as in 3D on phones.
