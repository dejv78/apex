import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import type { Oklab } from '../../../core/color/color';
import { AnchoredModel } from '../../../core/mixing/anchored-model';
import { MixboxModel } from '../../../core/mixing/mixbox-model';
import type { MixingModel } from '../../../core/mixing/mixing-model';
import {
  type CurvePoint,
  abDistance,
  evenlySpacedMixCurve,
  labDistance,
  samplePairMixtures,
} from '../../../core/mixing/sampling';
import { PIGMENTS, pigmentById, type Pigment } from '../../../core/pigments/pigments';
import { DEFAULT_SNAPSHOT, type ExplorerSnapshot } from './explorer-url';
import { FavoritesStore } from './favorites';
import { MAX_CONNECTIONS, canAddPigment, selectionHelp, togglePigment } from './selection';

export type ViewMode = ExplorerSnapshot['mode'];

/** Camera controls of the 3D view, appended to the help line there: mouse and touch versions. */
const CAMERA_HELP = '*Drag* to rotate, *scroll* to zoom, *right-drag* to pan.';
const CAMERA_HELP_TOUCH = '*Drag* to rotate, *pinch* to zoom, *two-finger drag* to pan.';

/** Ratio steps per pigment pair when sampling the mixture gamut. */
export const MIXTURE_STEPS = 8;
/**
 * OKLab distance on the a/b plane between neighboring dots of a transition. Close pigments get
 * few dots, distant pigments many (0.006 is 6 SVG units in the 2D plot).
 */
export const DOT_SPACING = 0.006;
/** Cached trails kept before the cache is emptied; bounds memory for long sessions. */
const TRAIL_CACHE_LIMIT = 5000;

/**
 * State shared by the 2D and 3D plots and the control panel: the pigment selection, the mixing
 * model and the view toggles. Provided by `Explorer`, so each explorer has its own.
 */
@Injectable()
export class ExplorerState {
  readonly allPigments = PIGMENTS;
  readonly mode = signal<ViewMode>(DEFAULT_SNAPSHOT.mode);

  private readonly rawModel: MixingModel = new MixboxModel();
  private readonly anchoredModel: MixingModel = new AnchoredModel(this.rawModel);
  /** Pin mixes to the pigments' true OKLab colors (the raw model clamps them to sRGB). */
  readonly anchored = signal(DEFAULT_SNAPSHOT.anchored);
  readonly model = computed<MixingModel>(() =>
    this.anchored() ? this.anchoredModel : this.rawModel,
  );

  readonly showHidden = signal(DEFAULT_SNAPSHOT.showHidden);
  /** The hull around all mixtures: the outline in 2D, a translucent solid in 3D. */
  readonly showMixtureGamut = signal(DEFAULT_SNAPSHOT.showMixtureGamut);
  readonly showLinear = signal(DEFAULT_SNAPSHOT.showLinear);
  readonly showSrgb = signal(DEFAULT_SNAPSHOT.showSrgb);
  /** 3D only: every sampled mixture as a point, in its own color. */
  readonly showMixtureCloud = signal(DEFAULT_SNAPSHOT.showMixtureCloud);

  /** Ids of the pigments to mix, each with every other (see `selection.ts` for the rules). */
  readonly selection = signal<string[]>([...DEFAULT_SNAPSHOT.selection]);
  /** The selected pigments, in selection order (the chips in the panel). */
  readonly selected = computed<Pigment[]>(() => this.selection().map(pigmentById));
  /** The selection cannot grow: one more pigment would exceed `MAX_CONNECTIONS` trails. */
  readonly atLimit = computed(() => !canAddPigment(this.selection()));
  readonly maxConnections = MAX_CONNECTIONS;
  /**
   * The main pointer is a finger: the 3D camera help then talks about pinching, not scrolling.
   * Follows the `(pointer: coarse)` media query; stays false where it does not exist (tests,
   * server).
   */
  readonly touchOnly = signal(false);

  /** What a click can do now (plus how to move the camera in 3D), for the help line under the plot. */
  readonly help = computed(() => {
    const lines = selectionHelp(this.selection());
    if (this.mode() !== '3d') return lines;
    return [...lines, this.touchOnly() ? CAMERA_HELP_TOUCH : CAMERA_HELP];
  });

  /** The part of the state that goes into the address (see `explorer-url.ts`). */
  readonly snapshot = computed<ExplorerSnapshot>(() => ({
    selection: this.selection(),
    mode: this.mode(),
    showHidden: this.showHidden(),
    showMixtureGamut: this.showMixtureGamut(),
    showLinear: this.showLinear(),
    showSrgb: this.showSrgb(),
    showMixtureCloud: this.showMixtureCloud(),
    anchored: this.anchored(),
  }));

  /** The user's favorites (stored), absent in tests that do not provide the store. */
  readonly favorites = inject(FavoritesStore, { optional: true }) ?? new FavoritesStore();

  /** The pigments on the plots: the favorites, or all of them while "show all" is on. */
  readonly visible = computed(() =>
    this.showHidden() ? PIGMENTS : PIGMENTS.filter((p) => this.favorites.isFavorite(p.id)),
  );

  /** The lone selected pigment (nothing to mix with yet). */
  readonly solo = computed<Pigment | null>(() => {
    const [id, other] = this.selection();
    return id && !other ? pigmentById(id) : null;
  });

  /** Trails already computed, keyed by model, mode and pigment pair (see `pairs`). */
  private readonly trailCache = new Map<string, CurvePoint[]>();

  /**
   * A trail for every two selected pigments (N(N-1)/2), each with mixes equally spaced along the
   * path, ends included. `a` comes before `b` in the selection. The
   * path is measured on the a/b plane in 2D (what that plot shows) and in full OKLab in 3D, where a
   * difference in lightness is as visible as one in hue or chroma. Trails are cached per pair, so
   * adding a pigment only computes its own new trails.
   */
  readonly pairs = computed(() => {
    const ids = this.selection();
    const model = this.model();
    const mode = this.mode();
    const distance = mode === '3d' ? labDistance : abDistance;
    const prefix = `${this.anchored() ? 'anchored' : 'raw'}|${mode}|`;
    if (this.trailCache.size > TRAIL_CACHE_LIMIT) this.trailCache.clear();
    const pairs: { a: Pigment; b: Pigment; samples: CurvePoint[] }[] = [];
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = pigmentById(ids[i]);
        const b = pigmentById(ids[j]);
        const key = `${prefix}${a.id}|${b.id}`;
        let samples = this.trailCache.get(key);
        if (!samples) {
          samples = evenlySpacedMixCurve(model, a, b, DOT_SPACING, undefined, distance);
          this.trailCache.set(key, samples);
        }
        pairs.push({ a, b, samples });
      }
    }
    return pairs;
  });

  /**
   * Every two-pigment mixture of the visible pigments. Computed only while something needs them:
   * the mixture gamut (its hull), or (in 3D) the point cloud, which works without the hull.
   */
  readonly mixtureSamples = computed<Oklab[]>(() => {
    const needed = this.showMixtureGamut() || (this.mode() === '3d' && this.showMixtureCloud());
    return needed ? samplePairMixtures(this.model(), this.visible(), MIXTURE_STEPS) : [];
  });

  constructor() {
    const query = typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)') : null;
    if (!query) return;
    this.touchOnly.set(query.matches);
    const onChange = (e: MediaQueryListEvent) => this.touchOnly.set(e.matches);
    query.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', onChange));
  }

  /** Takes over a state read from the address. */
  restore(state: ExplorerSnapshot): void {
    this.selection.set([...state.selection]);
    this.mode.set(state.mode);
    this.showHidden.set(state.showHidden);
    this.showMixtureGamut.set(state.showMixtureGamut);
    this.showLinear.set(state.showLinear);
    this.showSrgb.set(state.showSrgb);
    this.showMixtureCloud.set(state.showMixtureCloud);
    this.anchored.set(state.anchored);
  }

  /** Unselects every pigment (the "Unselect all" button). */
  clearSelection(): void {
    this.selection.set([]);
  }

  /** A pigment was clicked on a plot  the selection, or leaves it if it was selected. */
  pick(pigment: Pigment): void {
    this.selection.update((sel) => togglePigment(sel, pigment.id));
  }

  /** A pigment's chip was removed (the cross on the chip). */
  unselect(id: string): void {
    this.selection.update((sel) => sel.filter((s) => s !== id));
  }
}
