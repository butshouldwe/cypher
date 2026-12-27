import { tv, type VariantProps } from 'tailwind-variants';

export const sidebar = tv({
  slots: {
    // Keep the sticky bar above page content but below overlays portaled
    // outside the shell.
    shell: 'isolate grid min-h-svh grid-cols-1 lg:grid-cols-[auto_1fr]',
    rail: [
      'hidden h-svh w-64 flex-col gap-1 overflow-y-auto border-r border-line bg-paper px-3 py-4 lg:sticky lg:top-0 lg:flex',
      'transition-[width] duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
    ],
    railCollapsed: 'w-16 items-center px-2',
    main: 'min-w-0',
    header: 'mb-4 flex items-center justify-between gap-2 px-2',
    group:
      'mt-5 mb-1.5 px-2 font-mono text-[0.6rem] font-medium tracking-[0.14em] text-ink-faint uppercase',
    item: [
      'flex w-full cursor-pointer items-center gap-2.5 rounded-plate border border-transparent bg-transparent px-2.5 py-2 text-left',
      'font-body text-[length:var(--cy-type-compact-size,0.9rem)] leading-[var(--cy-type-compact-leading,inherit)] pointer-coarse:min-h-[var(--cy-target-min)] text-ink-soft no-underline',
      'transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:bg-accent-soft/50 hover:text-ink',
      'aria-[current=page]:bg-accent-soft aria-[current=page]:text-ink',
    ],
    icon: 'flex w-4 shrink-0 justify-center font-mono text-[0.8rem] text-ink-muted',
    label: 'truncate',
    collapseButton: [
      'inline-flex size-8 cursor-pointer items-center justify-center rounded-control border border-line-strong bg-transparent',
      'font-mono text-[0.75rem] text-ink-muted transition-colors duration-[var(--cy-dur-fast)] ease-cy hover:border-ink hover:text-ink',
    ],
    mobileBar: [
      'sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-paper lg:hidden',
      'pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]',
      'pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]',
    ],
  },
  variants: {},
});

export type SidebarVariants = VariantProps<typeof sidebar>;
