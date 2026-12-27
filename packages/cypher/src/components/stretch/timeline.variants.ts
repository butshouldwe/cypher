import { tv, type VariantProps } from 'tailwind-variants';

export const timeline = tv({
  slots: {
    root: 'relative isolate flex flex-col',
    item: 'relative flex gap-4 pb-7 last:pb-0',
    rail: 'absolute top-[16px] bottom-0 left-[5.5px] w-px bg-line',
    dot: 'relative z-[1] mt-[5px] size-[11px] shrink-0 rounded-full border-[1.5px] border-accent bg-paper-raised',
    content: 'min-w-0 flex-1 -mt-0.5',
    when: 'font-mono text-[0.64rem] font-medium tracking-[0.12em] text-ink-faint uppercase',
    title:
      'mt-0.5 font-body text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,var(--leading-snug))] font-semibold text-ink',
    body: 'mt-1 font-body text-[length:var(--cy-type-compact-size,0.88rem)] leading-[var(--cy-type-compact-leading,1.55)] text-ink-soft',
  },
  variants: {
    flag: {
      true: { dot: 'border-flag' },
      false: {},
    },
    alternating: {
      true: {
        item: 'even:flex-row-reverse even:text-right',
        rail: 'left-1/2',
        dot: 'even:order-none',
      },
      false: {},
    },
  },
  defaultVariants: { flag: false, alternating: false },
});

export type TimelineVariants = VariantProps<typeof timeline>;
