import { InjectionToken, Injectable, computed, inject, signal } from '@angular/core';
import { PIGMENTS } from '../../../core/pigments/pigments';

export const FAVORITES_KEY = 'apex.favorites';

/** Where favorites are kept. None by default (tests); the app provides the page's local storage. */
export const FAVORITES_STORAGE = new InjectionToken<Storage | null>('FAVORITES_STORAGE', {
  factory: () => null,
});

/** The page's local storage, or null where it is missing or blocked. */
export function pageLocalStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

const DEFAULT_IDS: readonly string[] = PIGMENTS.filter((p) => p.defaultFavorite).map((p) => p.id);
const KNOWN_IDS = new Set(PIGMENTS.map((p) => p.id));

/**
 * The pigments the plots show unless "show all" is on (ADR 0022). Until the user edits them they
 * are the pigments marked `defaultFavorite`; after that the user's own list, kept in local storage,
 * takes precedence. Provided by the app only (`app.config.ts`); without it nothing is stored.
 */
@Injectable()
export class FavoritesStore {
  private readonly storage = inject(FAVORITES_STORAGE);
  /** The user's list, or `null` while the defaults apply. */
  private readonly custom = signal<string[] | null>(null);

  readonly ids = computed<ReadonlySet<string>>(() => new Set(this.custom() ?? DEFAULT_IDS));
  readonly count = computed(() => this.ids().size);
  /** The user has changed the favorites, so Reset has something to undo. */
  readonly isCustomized = computed(() => this.custom() !== null);

  constructor() {
    this.custom.set(this.load());
  }

  isFavorite(id: string): boolean {
    return this.ids().has(id);
  }

  toggle(id: string): void {
    const next = new Set(this.ids());
    if (!next.delete(id)) next.add(id);
    // Keep the pigment data's order, so the stored list does not depend on the click order.
    this.set(PIGMENTS.filter((p) => next.has(p.id)).map((p) => p.id));
  }

  /** Back to the default favorites. */
  reset(): void {
    this.custom.set(null);
    this.attempt((s) => s.removeItem(FAVORITES_KEY));
  }

  private set(ids: string[]): void {
    this.custom.set(ids);
    this.attempt((s) => s.setItem(FAVORITES_KEY, JSON.stringify(ids)));
  }

  private load(): string[] | null {
    let raw: string | null = null;
    this.attempt((s) => (raw = s.getItem(FAVORITES_KEY)));
    if (raw === null) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return null;
      return parsed.filter((id): id is string => typeof id === 'string' && KNOWN_IDS.has(id));
    } catch {
      return null;
    }
  }

  /** Storage can be missing or refuse (private mode, quota): favorites then last for the session. */
  private attempt(action: (storage: Storage) => void): void {
    if (!this.storage) return;
    try {
      action(this.storage);
    } catch {
      /* ignore */
    }
  }
}
