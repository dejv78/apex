import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * A little gravestone that marks an extinct pigment (no longer in production), shown behind
 * its name like the fugitive mark. Takes the text color, so it reads on any pigment-colored chip.
 */
@Component({
  selector: 'app-extinct-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg
    viewBox="0 0 24 24"
    role="img"
    aria-label="Extinct pigment (No longer in production)"
  >
    <path d="M5 21V9a7 7 0 0 1 14 0v12M2.5 21h19" />
    <path d="M12 8v8M8.8 11.5h6.4" />
  </svg>`,
  host: { title: 'Extinct pigment (No longer in production)' },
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
export class ExtinctMark {}
