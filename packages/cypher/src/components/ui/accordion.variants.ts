import { tv, type VariantProps } from 'tailwind-variants';

export const accordion = tv({
  slots: {
    root: 'flex w-full flex-col divide-y divide-line border-y border-line',
    item: '',
    header: 'm-0',
    trigger: [
      'group flex w-full cursor-pointer items-baseline justify-between gap-4 bg-transparent py-4 text-left',
      'font-display text-[1.05rem] font-medium text-ink',
      'transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:text-accent-deep',
      'disabled:pointer-events-none disabled:opacity-45',
    ],
    marker: [
      'font-mono text-[0.85rem] text-ink-faint transition-transform duration-[var(--cy-dur-base)] ease-cy',
      'group-data-[panel-open]:rotate-45 group-data-[panel-open]:text-accent',
      'motion-reduce:transition-none',
    ],
    panel: [
      'h-[var(--accordion-panel-height)] overflow-hidden',
      'transition-[height] duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
      'data-[starting-style]:h-0 data-[ending-style]:h-0',
    ],
    content: 'pb-5 font-body text-[0.98rem] leading-[1.65] text-ink-soft',
  },
  variants: {},
});

export type AccordionVariants = VariantProps<typeof accordion>;
