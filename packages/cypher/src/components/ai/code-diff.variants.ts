import { tv, type VariantProps } from 'tailwind-variants';

export const codeDiff = tv({
  slots: {
    root: 'w-full overflow-hidden rounded-surface border border-line bg-[var(--cy-code-bg)]',
    bar: 'flex items-center justify-between gap-3 border-b border-line px-4 py-2',
    filename: 'truncate font-mono text-[0.7rem] text-[var(--cy-code-comment)]',
    copy: [
      'cy-tap-target cursor-pointer rounded-control border border-line-strong bg-transparent px-2.5 py-0.5',
      'font-mono text-[0.6rem] font-medium tracking-[0.1em] text-[var(--cy-code-comment)] uppercase',
      'transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:text-[var(--cy-code-fg)]',
    ],
    pre: 'm-0 overflow-x-auto p-0 font-mono text-[0.8rem] leading-[1.65]',
    line: 'block px-4 whitespace-pre',
    gutter: 'inline-block w-5 select-none',
  },
  variants: {
    kind: {
      context: { line: 'text-[var(--cy-code-fg)]' },
      add: { line: 'bg-affirm/10 text-[var(--cy-code-fg)]', gutter: 'text-affirm' },
      del: {
        line: 'bg-flag/10 text-[var(--cy-code-comment)] line-through decoration-flag/40',
        gutter: 'text-flag',
      },
    },
  },
  defaultVariants: { kind: 'context' },
});

export type CodeDiffVariants = VariantProps<typeof codeDiff>;
