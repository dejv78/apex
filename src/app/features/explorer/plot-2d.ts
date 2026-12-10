import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { convexHull, type Point } from '../../../core/gamut/convex-hull';
import { srgbSurfaceSamples } from '../../../core/gamut/srgb-gamut';
import { oklabToHex, type Oklab } from '../../../core/color/color';
import { linearOklabCurve } from '../../../core/mixing/sampling';
import type { Pigment } from '../../../core/pigments/pigments';
import { ExplorerState } from './explorer-state';
import {
  TOUCH_MARKER_SCALE,
  TOUCH_PICK_RADIUS,
  nearestTarget,
  type PickTarget,
} from './pick-nearest';
import { SIZE, aTicks, axisColors, bTicks, hueMarks, rings, toSvg } from './plot-geometry';
import { FULL_VIEW, panBy, viewBoxOf, zoomAt, zoomOf, type ZoomView } from './plot-zoom';

/** Screen pixels a pointer may move during a click before it counts as a drag. */
const DRAG_THRESHOLD = 4;

/** Resolution of the straight-line baseline. */
const LINEAR_STEPS = 60;
/** Distance in SVG units below which a pigment's true color and its model output look the same. */
const RING_MIN_DISTANCE = 4;

const toPolygon = (hull: readonly Point[]): string =>
  hull
    .map((p) => toSvg(p.x, p.y))
    .map((p) => `${p.x},${p.y}`)
    .join(' ');

interface End {
  pigment: Pigment;
  dot: { x: number; y: number; hex: string };
  truth: { x: number; y: number } | null;
}

/** The OKLab a/b plane as an SVG plot: pigments, mixing path, gamut outlines and axes. */
@Component({
  selector: 'app-plot-2d',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconButton],
  templateUrl: './plot-2d.html',
  // Taps are handled here, not on the <svg>, because they pick the pigment nearest to the tap.
  host: {
    '(click)': 'pickNear($event)',
    '(wheel)': 'onWheel($event)',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerEnd($event)',
    '(pointercancel)': 'onPointerEnd($event)',
    '(pointerleave)': 'onPointerEnd($event)',
  },
  styleUrl: './plot-2d.scss',
})
export class Plot2d {
  protected readonly state = inject(ExplorerState);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly size = SIZE;

  /** The part of the plot in view (zoom and pan); not part of the shared link. */
  private readonly view = signal<ZoomView>(FULL_VIEW);
  protected readonly viewBox = computed(() => viewBoxOf(this.view()));
  protected readonly zoom = computed(() => zoomOf(this.view()));
  protected readonly zoomed = computed(() => this.zoom() > 1);
  protected readonly rings = rings;
  protected readonly hueMarks = hueMarks;
  protected readonly aTicks = aTicks;
  protected readonly bTicks = bTicks;
  protected readonly axisColors = axisColors;

  /** Marker size factor: larger on touch devices, where a fingertip is far bigger than a mouse. */
  private readonly scale = computed(() => (this.state.touchOnly() ? TOUCH_MARKER_SCALE : 1));
  // Markers keep their size on screen while zooming, so zooming in pulls crowded ones apart.
  protected readonly markerR = computed(() => (7 * this.scale()) / this.zoom());
  protected readonly endR = computed(() => (8 * this.scale()) / this.zoom());
  protected readonly truthR = computed(() => (11 * this.scale()) / this.zoom());
  protected readonly dotR = computed(() => 4.5 / this.zoom());
  protected readonly hitR = computed(() => 9 / this.zoom());

  protected readonly markers = computed(() =>
    this.state.visible().map((p) => ({ pigment: p, ...toSvg(p.oklab.a, p.oklab.b) })),
  );

  private readonly srgbHull = computed(() =>
    convexHull(srgbSurfaceSamples().map((c) => ({ x: c.a, y: c.b }))),
  );
  protected readonly srgbPoints = computed(() => toPolygon(this.srgbHull()));

  /** Outline of all two-pigment mixtures of the visible pigments. */
  protected readonly mixturePoints = computed(() => {
    if (!this.state.showMixtureGamut()) return '';
    const samples = this.state.mixtureSamples();
    return samples.length ? toPolygon(convexHull(samples.map((c) => ({ x: c.a, y: c.b })))) : '';
  });

  /**
   * The trails between every two selected pigments: all their dots on the a/b plane (the ends
   * excluded), a straight-line baseline per pair, and one end marker per selected pigment.
   */
  protected readonly transition = computed(() => {
    const pairs = this.state.pairs();
    if (!pairs.length) return null;
    const dots: { x: number; y: number; hex: string; tip: string }[] = [];
    const linear: string[] = [];
    const dotAt = (c: Oklab) => ({ ...toSvg(c.a, c.b), hex: oklabToHex(c) });
    const ends = new Map<string, End>();
    const end = (pigment: Pigment, c: Oklab) => {
      if (ends.has(pigment.id)) return;
      const dot = dotAt(c);
      const truth = toSvg(pigment.oklab.a, pigment.oklab.b);
      const gap = Math.hypot(truth.x - dot.x, truth.y - dot.y);
      ends.set(pigment.id, { pigment, dot, truth: gap > RING_MIN_DISTANCE ? truth : null });
    };
    for (const { a, b, samples } of pairs) {
      end(a, samples[0].color);
      end(b, samples[samples.length - 1].color);
      for (const s of samples.slice(1, -1)) {
        dots.push({
          ...dotAt(s.color),
          tip: `${Math.round((1 - s.t) * 100)}% ${a.name} + ${Math.round(s.t * 100)}% ${b.name} · ${oklabToHex(s.color)}`,
        });
      }
      if (this.state.showLinear()) {
        linear.push(
          linearOklabCurve(a, b, LINEAR_STEPS)
            .map((s) => toSvg(s.color.a, s.color.b))
            .map((p) => `${p.x},${p.y}`)
            .join(' '),
        );
      }
    }
    const list = [...ends.values()];
    return { dots, linear, ends: list };
  });

  /** The lone selected pigment, shown at its true color. */
  protected readonly solo = computed(() => {
    const pigment = this.state.solo();
    return pigment
      ? { pigment, ...toSvg(pigment.oklab.a, pigment.oklab.b), hex: pigment.hex }
      : null;
  });

  /** A click on a pigment's own marker. On touch devices `pickNear` handles every tap instead. */
  protected pick(pigment: Pigment): void {
    if (!this.state.touchOnly()) this.state.pick(pigment);
  }

  /**
   * Touch devices: a tap selects the pigment nearest to it within `TOUCH_PICK_RADIUS` screen
   * pixels, so a finger does not have to land exactly on a small marker. The candidates are every
   * visible pigment plus the selected ones (which may be hidden from the plot).
   */
  protected pickNear(event: MouseEvent): void {
    if (!this.state.touchOnly()) return;
    const ctm = this.host.nativeElement.querySelector('svg')?.getScreenCTM();
    if (!ctm) return;
    const targets: PickTarget<Pigment>[] = [];
    const add = (pigment: Pigment, x: number, y: number) =>
      targets.push({ x: ctm.a * x + ctm.e, y: ctm.d * y + ctm.f, item: pigment });
    for (const m of this.markers()) add(m.pigment, m.x, m.y);
    for (const end of this.transition()?.ends ?? []) add(end.pigment, end.dot.x, end.dot.y);
    const solo = this.solo();
    if (solo) add(solo.pigment, solo.x, solo.y);
    const hit = nearestTarget(targets, event.clientX, event.clientY, TOUCH_PICK_RADIUS);
    if (hit) this.state.pick(hit);
  }

  private readonly pointers = new Map<number, { x: number; y: number }>();
  /** Screen distance moved by the current press, to tell a drag from a click. */
  private moved = 0;

  constructor() {
    // A drag must not end as a click on whatever is under the pointer: swallow it before any
    // marker sees it.
    const el = this.host.nativeElement;
    const swallow = (e: MouseEvent) => {
      if (this.moved > DRAG_THRESHOLD) {
        e.stopPropagation();
        e.preventDefault();
      }
      this.moved = 0;
    };
    el.addEventListener('click', swallow, true);
    inject(DestroyRef).onDestroy(() => el.removeEventListener('click', swallow, true));
  }

  /** The plot point under a screen position, and the screen size of one SVG unit. */
  private toPlot(clientX: number, clientY: number): { x: number; y: number; unit: number } | null {
    const ctm = this.host.nativeElement.querySelector('svg')?.getScreenCTM();
    if (!ctm?.inverse) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y, unit: ctm.a };
  }

  protected onWheel(event: WheelEvent): void {
    const at = this.toPlot(event.clientX, event.clientY);
    if (!at) return;
    event.preventDefault();
    const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    this.view.update((v) => zoomAt(v, at.x, at.y, Math.exp(-pixels * 0.0015)));
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (this.pointers.size === 0) this.moved = 0;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  protected onPointerMove(event: PointerEvent): void {
    const last = this.pointers.get(event.pointerId);
    if (!last) return;
    const now = { x: event.clientX, y: event.clientY };
    const others = [...this.pointers].filter(([id]) => id !== event.pointerId).map(([, p]) => p);
    this.moved += Math.hypot(now.x - last.x, now.y - last.y);
    this.pointers.set(event.pointerId, now);
    if (this.moved <= DRAG_THRESHOLD) return;
    const unit = this.toPlot(now.x, now.y)?.unit;
    if (!unit) return;
    if (others.length === 0) {
      // One pointer: pan, while zoomed in.
      this.view.update((v) => panBy(v, -(now.x - last.x) / unit, -(now.y - last.y) / unit));
    } else {
      // Two pointers: pinch, plus the pan of their midpoint.
      const other = others[0];
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      const after = Math.hypot(now.x - other.x, now.y - other.y);
      const mid = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
      const pan = { x: (now.x - last.x) / 2, y: (now.y - last.y) / 2 };
      const at = this.toPlot(mid.x, mid.y);
      if (!at || !before) return;
      this.view.update((v) =>
        panBy(zoomAt(v, at.x, at.y, after / before), -pan.x / unit, -pan.y / unit),
      );
    }
  }

  protected onPointerEnd(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
  }

  protected resetZoom(): void {
    this.view.set(FULL_VIEW);
  }

  protected label(p: Pigment): string {
    return `${p.name} (${p.code})`;
  }
}
