import { tv, type VariantProps } from 'tailwind-variants';

export const treeView = tv({
  slots: {
    root: 'font-body text-[length:var(--cy-type-compact-size,0.92rem)] leading-[var(--cy-type-compact-leading,inherit)] text-ink',
    item: '',
    row: [
      'group flex w-full cursor-pointer items-center gap-1.5 rounded-plate border border-transparent bg-transparent px-2 py-1.5 text-left',
      // Dense on pointer devices (matches menu/select rows); grows to the
      // system tap-target minimum on touch so phone taps stay >=44px.
      'pointer-coarse:min-h-[var(--cy-target-min)]',
      'transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:bg-accent-soft/50',
      'aria-[selected=true]:bg-accent-soft aria-[selected=true]:text-ink',
      'aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent',
      'focus-visible:relative',
    ],
    twist: [
      'inline-flex w-4 shrink-0 justify-center font-mono text-[0.7rem] text-ink-faint',
      'transition-transform duration-[var(--cy-dur-fast)] ease-cy group-aria-expanded:rotate-90 motion-reduce:transition-none',
    ],
    label: 'truncate',
    meta: 'ml-auto pl-4 font-mono text-[0.66rem] tracking-[0.06em] text-ink-faint uppercase',
    children: 'ml-[calc(0.5rem+2px)] border-l border-line pl-2.5',
  },
  variants: {},
});

export type TreeViewVariants = VariantProps<typeof treeView>;
