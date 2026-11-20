import { tv, type VariantProps } from 'tailwind-variants';

export const toolbar = tv({
  slots: {
    // An overflowing instrument row scrolls horizontally (momentum, hidden
    // scrollbar) instead of pushing the page wide on a narrow screen.
    root: [
      'flex items-center gap-1.5 overflow-x-auto rounded-surface border border-line bg-paper-raised px-2 py-1.5 shadow-card',
      '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
    ],
    button: [
      'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-control border border-transparent bg-transparent px-2.5',
      // Compact on desktop; full 44px touch target (incl. icon-only) on coarse pointers.
      'min-h-8 pointer-coarse:min-h-[var(--cy-target-min)] pointer-coarse:min-w-[var(--cy-target-min)]',
      'font-mono text-[0.68rem] font-medium tracking-[0.08em] text-ink-muted uppercase',
      'transition-colors duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none hover:border-line-strong hover:text-ink',
      'data-[pressed]:bg-accent data-[pressed]:text-on-accent',
      // Base UI keeps disabled items focusable (APG) and marks them with
      // data-disabled, not the native :disabled state.
      'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
    ],
    separator: 'mx-1 h-5 w-px shrink-0 self-center bg-line-strong',
    group: 'flex shrink-0 items-center gap-1',
  },
  variants: {},
});

export type ToolbarVariants = VariantProps<typeof toolbar>;
