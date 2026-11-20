import { tv, type VariantProps } from 'tailwind-variants';

export const navigationMenu = tv({
  slots: {
    root: 'relative',
    list: 'flex list-none items-center gap-1 p-0',
    trigger: [
      'inline-flex min-h-[var(--cy-target-min)] cursor-pointer items-center gap-1.5 rounded-control border border-transparent bg-transparent px-3.5',
      'font-mono text-[0.7rem] font-medium tracking-[0.1em] text-ink-muted uppercase no-underline',
      'transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:text-ink',
      'data-[popup-open]:text-accent',
      // Current-page link (Base UI sets aria-current="page"); matches the sidebar active idiom.
      'aria-[current=page]:bg-accent-soft aria-[current=page]:text-ink',
      // Disabled link or trigger (Base UI emits aria-disabled, not the native attribute).
      'aria-[disabled=true]:pointer-events-none aria-[disabled=true]:opacity-45',
    ],
    icon: 'font-mono text-[0.75rem] transition-transform duration-[var(--cy-dur-fast)] ease-cy data-[popup-open]:rotate-180 motion-reduce:transition-none',
    positioner: 'z-10',
    popup: [
      'origin-[var(--transform-origin)] rounded-surface border border-line bg-paper-raised p-5 shadow-card-hover',
      // Clamp to the space the positioner measured so the panel never runs off a phone viewport.
      'w-[var(--popup-width,20rem)] max-w-[var(--available-width)]',
      'transition-[opacity,scale] duration-[var(--cy-dur-fast)] ease-settle motion-reduce:transition-none',
      'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
      'data-[ending-style]:opacity-0',
    ],
  },
  variants: {},
});

export type NavigationMenuVariants = VariantProps<typeof navigationMenu>;
