import { tv, type VariantProps } from 'tailwind-variants';
import { chipStyles } from './toggle-group.variants';

export const radioGroup = tv({
  slots: {
    root: '',
    item: '',
    indicator: 'size-[8px] rounded-full bg-accent data-[unchecked]:hidden forced-colors:border-4',
  },
  variants: {
    variant: {
      dot: {
        root: 'flex gap-[var(--cy-stack-tight)] flex-col',
        item: [
          'relative inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border border-line-strong bg-paper-raised',
          'transition-[border-color] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
          // Expand the tap target to the theme minimum (44/48px) without growing the 18px visual (mobile hit area).
          "before:absolute before:left-1/2 before:top-1/2 before:size-[var(--cy-target-min)] before:-translate-x-1/2 before:-translate-y-1/2 before:content-['']",
          'hover:border-ink data-[checked]:border-accent',
          'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
        ],
      },
      chip: {
        root: chipStyles.root,
        item: [
          ...chipStyles.item,
          chipStyles.focus,
          '[&:not([data-checked]):hover]:bg-paper-raised [&:not([data-checked]):hover]:text-ink',
          'data-[checked]:border-accent-deep data-[checked]:bg-accent data-[checked]:font-[weight:var(--cy-control-weight-pressed,600)] data-[checked]:text-on-accent',
          'data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
          // Forced colors removes the fill. Leave the outline for keyboard focus.
          'forced-colors:data-[checked]:underline forced-colors:data-[checked]:decoration-2 forced-colors:data-[checked]:underline-offset-4',
        ],
      },
    },
    orientation: {
      vertical: { root: 'flex-col' },
      horizontal: { root: 'flex-row flex-wrap' },
    },
  },
  compoundVariants: [
    { variant: 'dot', orientation: 'horizontal', class: { root: 'gap-x-[var(--cy-stack-loose)]' } },
  ],
  defaultVariants: { variant: 'dot' },
});

export type RadioGroupVariants = VariantProps<typeof radioGroup>;
