import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * A warning triangle that marks a fugitive pigment (one that fades), shown behind its name in the
 * chips and in both pigment lists. Takes the text color, so it reads on any pigment-colored chip.
 */
@Component({
  selector: 'app-fugitive-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 24 24" role="img" aria-label="Fugitive pigment">
    <path d="M12 3.5L22 20.5H2z" />
    <path d="M12 10v5M12 17.4v.1" />
  </svg>`,
  host: { title: 'Fugitive pigment' },
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      vertical-align: middle;
      margin-left: 0.35em;
    }
    svg {
      width: 1.1em;
      height: 1.1em;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class FugitiveMark {}
