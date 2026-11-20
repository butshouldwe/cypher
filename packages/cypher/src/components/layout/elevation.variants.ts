import { tv, type VariantProps } from 'tailwind-variants';

/*
 * Elevation — the named shadow scale (rest → raised → overlay → popover →
 * toast) as a variants surface. Each level resolves to a per-theme token,
 * so the same level reads as soft ink on Core, deep black on Architect,
 * and a hard 3D offset on Cypher. Compose it into any surface:
 *
 *   <div className={elevation({ level: 'popover' })} …
 *
 * `interactive` opts a surface into the rest→raised hover/active lift,
 * riding the theme's productive motion tokens.
 */
export const elevation = tv({
  base: '',
  variants: {
    level: {
      rest: 'shadow-rest',
      raised: 'shadow-raised',
      overlay: 'shadow-overlay',
      popover: 'shadow-popover',
      toast: 'shadow-toast',
    },
    interactive: {
      true: [
        'shadow-rest hover:shadow-raised active:shadow-rest',
        'transition-shadow duration-[var(--cy-dur-productive)] ease-productive',
        'motion-reduce:transition-none',
      ],
    },
  },
  defaultVariants: { level: 'rest' },
});

export type ElevationVariants = VariantProps<typeof elevation>;
