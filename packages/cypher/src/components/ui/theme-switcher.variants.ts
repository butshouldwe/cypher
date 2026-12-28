import { tv, type VariantProps } from 'tailwind-variants';

/** The five-worlds switch: compact cycling button or segmented picker. */
export const themeSwitcher = tv({
  slots: {
    compact: [
      'inline-flex cursor-pointer items-center gap-2 rounded-control border border-line-strong bg-transparent px-3 py-1.5',
      'font-mono text-[0.64rem] font-medium tracking-[0.1em] text-ink-muted uppercase',
      'transition-colors duration-[var(--cy-dur-productive)] ease-productive hover:border-ink hover:text-ink',
    ],
    dot: 'inline-block size-2 rounded-full bg-accent',
    // Cap pill corners so the border stays outside the first and last rows.
    group:
      'flex flex-wrap gap-0.5 rounded-[min(var(--cy-radius-control),--spacing(4))] border border-line-strong p-0.5',
    segment: [
      'cursor-pointer rounded-[calc(var(--cy-radius-control)-2px)] border-0 px-2.5 py-1 focus-visible:z-10',
      'font-mono text-[0.6rem] tracking-[0.08em] uppercase',
      'transition-colors duration-[var(--cy-dur-productive)] ease-productive',
    ],
  },
  variants: {
    active: {
      true: { segment: 'bg-accent text-on-accent' },
      false: { segment: 'bg-transparent text-ink-muted hover:text-ink' },
    },
  },
  defaultVariants: { active: false },
});

export type ThemeSwitcherVariants = VariantProps<typeof themeSwitcher>;
