import { describe, expect, it } from 'vitest';
import { FULL_VIEW, MAX_ZOOM, panBy, viewBoxOf, zoomAt, zoomOf } from './plot-zoom';

describe('plot zoom', () => {
  it('starts with the whole plot', () => {
    expect(zoomOf(FULL_VIEW)).toBe(1);
  });

  it('cannot zoom out past the whole plot, nor in past the limit', () => {
    expect(zoomAt(FULL_VIEW, 0, 0, 0.5)).toEqual(FULL_VIEW);
    let view = FULL_VIEW;
    for (let i = 0; i < 20; i++) view = zoomAt(view, 100, 100, 2);
    expect(zoomOf(view)).toBeCloseTo(MAX_ZOOM);
  });

  it('keeps the point under the cursor in place', () => {
    const view = zoomAt(FULL_VIEW, 100, 200, 2);
    // The plot point (100, 200) sits at the same fraction of the window as before.
    const before = (100 - FULL_VIEW.x) / FULL_VIEW.size;
    expect((100 - view.x) / view.size).toBeCloseTo(before);
    expect((200 - view.y) / view.size).toBeCloseTo((200 - FULL_VIEW.y) / FULL_VIEW.size);
    expect(zoomOf(view)).toBeCloseTo(2);
  });

  it('never shows anything outside the plot', () => {
    const corner = zoomAt(FULL_VIEW, FULL_VIEW.x, FULL_VIEW.y, 4);
    expect(corner.x).toBe(FULL_VIEW.x);
    const panned = panBy(corner, -1000, 5000);
    expect(panned.x).toBe(FULL_VIEW.x);
    expect(panned.y + panned.size).toBeCloseTo(FULL_VIEW.y + FULL_VIEW.size);
  });

  it('formats the view box', () => {
    expect(viewBoxOf({ x: 1, y: 2, size: 3 })).toBe('1 2 3 3');
  });
});
