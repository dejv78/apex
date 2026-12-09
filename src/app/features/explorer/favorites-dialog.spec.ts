import { TestBed } from '@angular/core/testing';
import { PIGMENTS } from '../../../core/pigments/pigments';
import { Explorer } from './explorer';
import { ExplorerState } from './explorer-state';

describe('favorites dialog', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Explorer);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const dialog = () => document.querySelector('app-favorites-dialog') as HTMLElement | null;
    const settle = async () => {
      await fixture.whenStable();
      await new Promise((r) => setTimeout(r));
      await fixture.whenStable();
    };
    const open = async () => {
      el.querySelector<HTMLButtonElement>('button.edit-favorites')!.click();
      await vi.waitFor(() => expect(dialog()).not.toBeNull());
      await settle();
    };
    const rows = () => Array.from(dialog()!.querySelectorAll<HTMLButtonElement>('button.row'));
    const row = (id: string) => {
      const p = PIGMENTS.find((x) => x.id === id)!;
      return rows().find(
        (r) =>
          r.querySelector('.code')!.textContent!.trim() === p.code &&
          r.textContent!.includes(p.name),
      )!;
    };
    const reset = () => dialog()!.querySelector<HTMLButtonElement>('button.reset')!;
    const state = fixture.debugElement.injector.get(ExplorerState);
    return { el, open, rows, row, reset, settle, state, dialog };
  }

  afterEach(() => document.querySelectorAll('app-favorites-dialog').forEach((d) => d.remove()));

  it('marks extinct pigments with an "e" in a circle behind the name, and only those', async () => {
    const { open, dialog } = await setup();
    await open();
    const marks = dialog()!.querySelectorAll('button.row app-extinct-mark');
    expect(marks).toHaveLength(PIGMENTS.filter((p) => p.extinct).length);
    expect(marks[0].getAttribute('title')).toBe('Extinct pigment (No longer in production)');
    expect(marks[0].parentElement!.classList).toContain('name');
  });

  it('marks fugitive pigments with a warning triangle behind the name, and only those', async () => {
    const { open, dialog } = await setup();
    await open();
    const marks = dialog()!.querySelectorAll('button.row app-fugitive-mark');
    expect(marks).toHaveLength(PIGMENTS.filter((p) => p.fugitive).length);
    expect(marks[0].getAttribute('title')).toBe('Fugitive pigment');
    expect(marks[0].parentElement!.classList).toContain('name');
  });

  it('lists every pigment and stars the default favorites', async () => {
    const { open, rows } = await setup();
    await open();
    expect(rows()).toHaveLength(PIGMENTS.length);
    const starred = rows().filter((r) => r.getAttribute('aria-pressed') === 'true');
    expect(starred).toHaveLength(PIGMENTS.filter((p) => p.defaultFavorite).length);
  });

  it('applies a toggled star to the plot at once, and reset brings the defaults back', async () => {
    const { open, row, reset, settle, state } = await setup();
    const id = PIGMENTS.find((p) => p.defaultFavorite)!.id;
    const before = state.visible().length;
    await open();
    expect(reset().disabled).toBe(true);
    row(id).click();
    await settle();
    expect(row(id).getAttribute('aria-pressed')).toBe('false');
    expect(state.visible().length).toBe(before - 1);
    expect(reset().disabled).toBe(false);
    reset().click();
    await settle();
    expect(state.visible().length).toBe(before);
    expect(row(id).getAttribute('aria-pressed')).toBe('true');
    expect(reset().disabled).toBe(true);
  });
});
