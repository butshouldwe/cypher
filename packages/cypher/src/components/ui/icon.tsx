import type { ReactElement } from 'react';

import type { IconName } from '../../icons';

export type { IconName } from '../../icons';

export interface IconProps<Name extends IconName = IconName> {
  /** Name of an icon in the imported subset. */
  name: Name;
  /** Only import the paths this screen needs from `@butshouldwe/cypher/icons`. */
  paths: Record<Name, string>;
  /** Width and height in CSS pixels. Defaults to 20. */
  size?: number;
  /** Classes on the SVG. The path inherits the text color. */
  className?: string;
}

/**
 * Import paths by name. Passing the whole namespace keeps every path in your bundle.
 * The SVG is decorative: put the accessible name on the button, not the icon.
 *
 * ```tsx
 * import { Button, Icon } from '@butshouldwe/cypher';
 * import { search } from '@butshouldwe/cypher/icons';
 *
 * <Button aria-label="Search">
 *   <Icon name="search" paths={{ search }} />
 * </Button>
 * ```
 * @summary Draws a named Material Symbol inline in the surrounding text color.
 */
export function Icon<Name extends IconName>({
  name,
  paths,
  size = 20,
  className,
}: IconProps<Name>): ReactElement {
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
      <path d={paths[name]} />
    </svg>
  );
}
