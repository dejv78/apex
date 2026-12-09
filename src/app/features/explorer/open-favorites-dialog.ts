import type { Injector } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { FavoritesDialog } from './favorites-dialog';

/**
 * Opens the favorites editor. Its own file, loaded on demand, so the dialog is a lazy chunk.
 * `injector` is the explorer's, which provides the shared `ExplorerState`.
 */
export function openFavoritesDialog(injector: Injector): void {
  injector.get(MatDialog).open(FavoritesDialog, {
    injector,
    width: '560px',
    maxWidth: 'calc(100vw - 24px)',
    autoFocus: 'input',
  });
}
