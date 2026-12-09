import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialogModule } from '@angular/material/dialog';
import {
  COLOR_FAMILIES,
  type FamilyId,
  type PigmentOrder,
  colorFamily,
  findPigments,
  matchesQuery,
} from '../../../core/pigments/catalog';
import type { Pigment } from '../../../core/pigments/pigments';
import { ExtinctMark } from './extinct-mark';
import { FugitiveMark } from './fugitive-mark';
import { ExplorerState } from './explorer-state';

/**
 * The favorites editor (ADR 0022): every available pigment with a star. Starred pigments are the
 * ones the plots show unless "show all" is on. A click applies at once; the reset button brings
 * the default favorites back. Search, family filter and order work as in the "Add pigment" dialog,
 * and its styles are shared. Plain HTML controls for the same bundle-size reason (see there).
 */
@Component({
  selector: 'app-favorites-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ExtinctMark, FugitiveMark, MatButtonModule, MatButtonToggleModule, MatDialogModule],
  templateUrl: './favorites-dialog.html',
  styleUrls: ['./pigment-picker.scss', './favorites-dialog.scss'],
})
export class FavoritesDialog {
  protected readonly state = inject(ExplorerState);
  protected readonly favorites = this.state.favorites;

  protected readonly query = signal('');
  protected readonly family = signal<FamilyId | 'all'>('all');
  protected readonly order = signal<PigmentOrder>('hue');
  protected readonly families = COLOR_FAMILIES;

  protected readonly results = computed(() =>
    findPigments(this.state.allPigments, {
      query: this.query(),
      family: this.family(),
      order: this.order(),
    }),
  );

  protected readonly counts = computed(() => {
    const counts = new Map<FamilyId | 'all', number>();
    const query = this.query();
    for (const p of this.state.allPigments) {
      if (!matchesQuery(p, query)) continue;
      const f = colorFamily(p.code);
      counts.set(f, (counts.get(f) ?? 0) + 1);
      counts.set('all', (counts.get('all') ?? 0) + 1);
    }
    return counts;
  });

  protected toggle(p: Pigment): void {
    this.favorites.toggle(p.id);
  }
}
