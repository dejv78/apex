import { TestBed } from '@angular/core/testing';
import { PIGMENTS } from '../../../core/pigments/pigments';
import { FAVORITES_KEY, FAVORITES_STORAGE, FavoritesStore } from './favorites';

class MemoryStorage {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

describe('FavoritesStore', () => {
  function setup(storage: MemoryStorage | null = new MemoryStorage()) {
    TestBed.configureTestingModule({
      providers: [{ provide: FAVORITES_STORAGE, useValue: storage }, FavoritesStore],
    });
    return { storage, store: TestBed.inject(FavoritesStore) };
  }
  const defaults = PIGMENTS.filter((p) => p.defaultFavorite).map((p) => p.id);

  it('starts with the default favorites and stores nothing', () => {
    const { storage, store } = setup();
    expect([...store.ids()].sort()).toEqual([...defaults].sort());
    expect(store.isCustomized()).toBe(false);
    expect(storage!.data.size).toBe(0);
  });

  it('stores a change, starting from the defaults', () => {
    const { storage, store } = setup();
    store.toggle('lemon-yellow');
    expect(store.isFavorite('lemon-yellow')).toBe(!defaults.includes('lemon-yellow'));
    expect(store.isCustomized()).toBe(true);
    const saved = JSON.parse(storage!.getItem(FAVORITES_KEY)!) as string[];
    expect(saved.length).toBe(store.count());
  });

  it('restores the stored list in a new session, taking precedence over the defaults', () => {
    const storage = new MemoryStorage();
    storage.setItem(FAVORITES_KEY, JSON.stringify(['viridian']));
    const { store } = setup(storage);
    expect([...store.ids()]).toEqual(['viridian']);
    expect(store.isCustomized()).toBe(true);
  });

  it('reset removes the stored list and brings the defaults back', () => {
    const { storage, store } = setup();
    store.toggle('viridian');
    store.reset();
    expect(storage!.getItem(FAVORITES_KEY)).toBeNull();
    expect(store.isCustomized()).toBe(false);
    expect(store.count()).toBe(defaults.length);
  });

  it('keeps an empty list', () => {
    const { store } = setup();
    for (const id of [...store.ids()]) store.toggle(id);
    expect(store.count()).toBe(0);
    expect(store.isCustomized()).toBe(true);
  });

  it('ignores corrupt data and unknown ids', () => {
    const bad = new MemoryStorage();
    bad.setItem(FAVORITES_KEY, '{nope');
    expect(setup(bad).store.isCustomized()).toBe(false);
    TestBed.resetTestingModule();
    const unknown = new MemoryStorage();
    unknown.setItem(FAVORITES_KEY, JSON.stringify(['viridian', 'no-such-pigment', 3]));
    expect([...setup(unknown).store.ids()]).toEqual(['viridian']);
  });

  it('works without storage', () => {
    const { store } = setup(null);
    store.toggle('viridian');
    expect(store.isCustomized()).toBe(true);
  });
});
