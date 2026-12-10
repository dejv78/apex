# Roadmap

Work proceeds one milestone at a time; each is reviewed and approved before the next starts.

- [x] **M0 Foundation**: Angular scaffold, lint/format/test, CI + Pages deploy, CLAUDE.md, ADRs, docs skeleton, PR template.
- [x] **M1 Core + first view**: `core/color` wrapper with tests; validated pigment dataset (unique ids, provenance); SVG OKLab hue wheel with pigment markers and gamut hull; Mixbox-backed mixer.
- [x] **M2 Exploration**: mixing-ratio visualization, gamut comparison, performance measurement (decides WebGL).
- [ ] **Deferred (nice to have): physical model**: implement Kubelka-Munk behind `MixingModel` and compare with Mixbox. Decided 2026-11-26 that Mixbox is good enough for the project's purposes for now. Research on spectral data sources is in `docs/domain/spectral-data.md`; resume from there.
- [x] **M3 Polish**: done 2026-12-10, in small steps agreed with the author: two-pigment mixing shown as a series of sampled dots (replaces the weight sliders; the dot series and true-color ring follow Artist Pigments); mixes anchored to the pigments' true OKLab colors (ADR 0008); dots equally spaced along the path, so the count follows the pigment distance; diagram axes (gradient a/b axes with end names, faint grid lines, hue angles every 30°); simpler controls: the mixture gamut is shown by default, the pigment hull toggle was removed; basic controls plus a collapsed "Advanced" accordion, and an anchor-first click workflow with dynamic dropdowns (ADR 0009); 3D color cylinder with Three.js, lazy-loaded, switchable with the 2D view (ADR 0010), which answers the lightness question; mixture gamut as a point cloud plus optional hull, sRGB gamut as a 3D solid, and a line where the mixture hull crosses it; "Mixture gamut" is the hull in both views, the point cloud is an Advanced 3D toggle; multi-pigment selection with trails between all pairs, capped at 200 connections (ADR 0012), then made modifier-free (click or tap toggles a pigment, no anchor, no Shift/Ctrl) so it works on phones (ADR 0013); on touch devices larger markers and a tap that picks the nearest pigment within 22 px (ADR 0014); an "Unselect all" button; selected pigments shown as removable chips in their own color instead of dropdowns (ADR 0017); shareable mixes: the selection, view and settings live in the address, with a "Copy link" button (ADR 0021); an "Add pigment…" dialog with full-text search, a color family filter and hue or alphabetical order (ADR 0020); a context-aware help line under the plot that lists only the clicks available in the current selection state (`selectionHelp` in `selection.ts`); self-hosted fonts (ADR 0019); installable offline-capable PWA with service worker, manifest and icons (ADR 0018); branding: title "Artists Palette Explorer" (ADR 0016), white palette logo with yellow, magenta and cyan splashes, Fraunces title font, toolbar hint naming the OKLab view (ADR 0011); editable favorite pigments with a star editor, persisted locally (ADR 0022); default mix of yellow, magenta and cyan (ADR 0023); zoom and pan in the 2D plot (ADR 0024); fugitive (warning triangle) and extinct (gravestone) marks next to pigment names; hue angle labels on the plot; component tests for the explorer.
- [ ] **M4 README**: a real README: live link, screenshots, license credits (Mixbox and the pigment data are CC BY-NC 4.0), what the app is for and how to run it.
- [ ] **M5 Lightness view**: a second 2D view with chroma on the x axis and lightness on the y axis, hue ignored (the markers keep their colors). It is a different way to read the data, not a rotated slice of the 3D cylinder. Switchable inside the 2D view with a button group in the style of the 3D view's Top/Front/Side, not shown beside the a/b plane. Zoom and pan as in the a/b plot (ADR 0024).
- [ ] **M6 UI cleanup**: move "Straight OKLab line" out of the Advanced section to just under "Show all available pigments"; hide the whole Advanced section. The code and state behind the hidden controls (anchoring, mixture point cloud, sRGB gamut) stay, so the controls can come back; the sRGB gamut and the point cloud matter little for simulating physical pigments. Note that hiding the section also hides "Correct mixes to true pigment colors", which stays at its default (on).
- [ ] **M7 Pigment code labels**: a toggle that shows each pigment's code (the code only, not the name) as a label on every plot: the 2D a/b plot, the lightness view (M5) and the 3D view, behaving the same in all of them. The label sits below its dot, offset vertically downwards so the dot never covers it. Like the dots, the labels keep a constant size on screen while zooming (ADR 0024). Overlapping labels are accepted: the user can show fewer pigments with the favorites or zoom in.
- [ ] **M8 Tint ladder**: mixing a pigment with white or black, as a ladder of tints and shades. Only in the 2D hue-chroma (a/b) diagram. Details to be filled in just before implementation.
- [ ] **M9 Legend**: a legend for the dashed outline that marks fugitive pigments on the plot (the fugitive and extinct marks already exist in the chips and dialogs).
- [ ] **M10 Phone layout**: a better layout on phones.
- [ ] **M11 Lightness-sliced gamut**: the mixture gamut cut at a chosen lightness, shown on the a/b plot, so one can see which hues and chromas the palette reaches at that lightness (a mid-tone green, a deep dark, and so on). The current outline squashes all lightnesses together. Probably a slider through the lightness levels, or a few fixed slices (light, mid, dark); to be settled before implementation. Needs a new slice computation in `core/gamut`.

## Backlog (proposed 2026-11-26, to consider later)

- Understanding colors: three-pigment mixtures.
- Project health: browser smoke test in CI against the deployed page.

## Out of scope

- Keyboard access and screen-reader support for the plots: the app is a visual tool for painters, so visually impaired users are not its audience (decided 2026-12-10).
- A pigment detail card: everything known about a pigment is already shown by its icons (fugitive, extinct) and name (decided 2026-12-10).
- Dependabot: dependency updates are made by hand, at the author's discretion (decided 2026-12-10).

M1 delivered: `core/color`, `core/pigments` (97 pigments, schema-validated), `core/gamut`
(convex hull), `core/mixing` (Mixbox), and an explorer page (SVG a/b wheel, hull toggle, 3-slot mixer).

M2 delivered: ratio curve and gradient strip (vs. straight OKLab interpolation), sRGB and mixture
gamut overlays with hull areas, measured performance (ADR 0007: no WebGL).

## Open questions

- Source and license of spectral reflectance data for KM (deferred; see `docs/domain/spectral-data.md`).
- Whether photo (image gamut) analysis is in scope.
