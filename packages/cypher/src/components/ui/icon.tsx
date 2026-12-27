import type { ReactElement } from 'react';

import type { IconData } from '../../icons';

export type { IconData } from '../../icons';

export interface IconProps {
  /** Import the symbol by name from `@butshouldwe/cypher/icons`. */
  icon: IconData;
  /** Width and height in CSS pixels. Defaults to 20. */
  size?: number;
  /** Classes on the SVG. The path inherits the text color. */
  className?: string;
}

/**
 * Use a named import so the bundler can drop the other symbols.
 * The SVG is decorative: put the accessible name on the button, not the icon.
 *
 * ```tsx
 * import { Button, Icon } from '@butshouldwe/cypher';
 * import { search } from '@butshouldwe/cypher/icons';
 *
 * <Button aria-label="Search">
 *   <Icon icon={search} />
 * </Button>
 * ```
 * @summary Draws a Material Symbol inline in the surrounding text color.
 */
export function Icon({ icon, size = 20, className }: IconProps): ReactElement {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
      viewBox="0 -960 960 960"
      width={size}
      height={size}
      className={className}
    >
      <path d={icon.path} />
    </svg>
  );
}
