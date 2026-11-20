import { tv, type VariantProps } from 'tailwind-variants';

export const breadcrumb = tv({
  slots: {
    root: '',
    list: 'm-0 flex list-none flex-wrap items-center gap-x-2.5 gap-y-1 p-0 font-mono text-[0.72rem] tracking-[0.08em] uppercase',
    item: 'inline-flex items-center gap-2.5',
    // min-h-8 gives the tap target a comfortable thumb size on mobile (matches
    // the toolbar/nav-menu controls) while the mono text stays visually compact.
    link: 'inline-flex min-h-8 items-center text-ink-muted no-underline transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:text-accent motion-reduce:transition-none',
    current: 'inline-flex min-h-8 items-center text-accent',
    separator: 'text-ink-faint select-none',
  },
  variants: {},
});

export type BreadcrumbVariants = VariantProps<typeof breadcrumb>;
