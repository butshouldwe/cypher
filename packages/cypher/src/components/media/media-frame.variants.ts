import { tv, type VariantProps } from 'tailwind-variants';

export const mediaFrame = tv({
  slots: {
    root: 'group/frame m-0 flex w-full min-w-0 flex-col gap-2',
    frame: [
      'relative w-full overflow-hidden rounded-plate bg-pressed',
      'shadow-[var(--cy-shadow-rest)]',
    ],
    media: 'absolute inset-0 h-full w-full object-cover',
    shimmer: [
      'absolute inset-0',
      'bg-[linear-gradient(100deg,transparent_30%,var(--cy-surface-paper-raised)_50%,transparent_70%)] bg-[length:200%_100%]',
      'animate-[cy-shimmer_1.6s_ease-in-out_infinite] motion-reduce:animate-none',
    ],
    broken: [
      'absolute inset-0 flex items-center justify-center',
      'bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,var(--cy-line)_6px,var(--cy-line)_7px)]',
    ],
    caption: 'flex flex-wrap items-baseline gap-x-2 gap-y-0.5',
    figNo:
      'font-mono text-[length:var(--cy-type-label-size)] tracking-[var(--cy-type-label-tracking)] font-medium text-accent uppercase',
    title:
      'text-[length:var(--cy-type-annotation-size)] leading-[var(--cy-type-annotation-leading)] text-ink-soft',
    credit:
      'text-[length:var(--cy-type-meta-size)] tracking-[var(--cy-type-meta-tracking)] text-ink-faint',
  },
});

export type MediaFrameVariants = VariantProps<typeof mediaFrame>;
