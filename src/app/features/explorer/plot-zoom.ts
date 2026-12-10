import { MARGIN, SIZE } from './plot-geometry';

/** The part of the 2D plot that is shown: a square window in SVG units. */
export interface ZoomView {
  x: number;
  y: number;
  size: number;
}

/** Side of the whole plot, hue labels included. */
const FULL_SIZE = SIZE + 2 * MARGIN;
export const FULL_VIEW: ZoomView = { x: -MARGIN, y: -MARGIN, size: FULL_SIZE };
export const MAX_ZOOM = 16;

export const zoomOf = (view: ZoomView): number => FULL_SIZE / view.size;

/** Keeps the window inside the plot. */
function clamp(view: ZoomView): ZoomView {
  const free = FULL_SIZE - view.size;
  return {
    size: view.size,
    x: Math.min(Math.max(view.x, FULL_VIEW.x), FULL_VIEW.x + free),
    y: Math.min(Math.max(view.y, FULL_VIEW.y), FULL_VIEW.y + free),
  };
}

/** Zooms by `factor` (above 1 zooms in), keeping the plot point (px, py) where it is on screen. */
export function zoomAt(view: ZoomView, px: number, py: number, factor: number): ZoomView {
  const size = Math.min(Math.max(view.size / factor, FULL_SIZE / MAX_ZOOM), FULL_SIZE);
  const k = size / view.size;
  return clamp({ size, x: px - (px - view.x) * k, y: py - (py - view.y) * k });
}

/** Moves the window by a distance in SVG units. */
export const panBy = (view: ZoomView, dx: number, dy: number): ZoomView =>
  clamp({ ...view, x: view.x + dx, y: view.y + dy });

export const viewBoxOf = (view: ZoomView): string =>
  `${view.x} ${view.y} ${view.size} ${view.size}`;
