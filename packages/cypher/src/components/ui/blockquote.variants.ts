import { tv, type VariantProps } from 'tailwind-variants';

/**
 * The pulled claim set as editorial pull-quote. A hanging quotation mark
 * carries the gesture, the claim reads at display scale, and the source is
 * filed beneath in a mono caption like a ledger entry. `tone` swaps only the
 * framing rule and composition, never the voice.
 */
export const blockquote = tv({
  slots: {
    // The <figure>. `group` drives the resting hover flourish on the mark;
    // `@container` scopes the fluid mark/type to the quote's own column width
    // (cqw), so a narrow column never inherits a viewport-sized mark.
    root: 'group @container relative m-0 text-ink',
    // The <blockquote>. Mark and claim sit side by side; feature stacks them.
    quoteWrap: 'relative m-0 flex gap-[clamp(0.5rem,3cqw,1rem)]',
    // The oversized opening mark. Speaks each theme's display face (serif in
    // the literary themes, mono in the terminal ones). Decorative, aria-hidden.
    mark:
      'pointer-events-none shrink-0 select-none font-display leading-[0.85] not-italic text-accent ' +
      'transition-[transform,color] duration-[var(--cy-dur-base)] ease-cy ' +
      '[transform:translateY(0)] group-hover:text-accent-deep ' +
      'group-hover:[transform:translateY(calc(var(--cy-motion,1)*-0.14rem))]',
    // The claim. Measure capped for a comfortable reading line; long tokens wrap.
    quote:
      'm-0 max-w-[46ch] font-display text-[clamp(1.15rem,5cqw,1.5rem)] leading-[1.5] font-medium italic text-ink text-pretty [overflow-wrap:anywhere]',
    // The source line, filed like a ledger entry, led by a short accent rule.
    caption:
      'mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[0.7rem] leading-[1.5] tracking-[0.14em] text-ink-muted uppercase ' +
      "before:h-px before:w-6 before:shrink-0 before:bg-accent/70 before:content-['']",
    // The cited work, a hair brighter than the attribution around it.
    cite: 'not-italic text-ink-soft [overflow-wrap:anywhere]',
    // The middot between attribution and cited work.
    sep: 'text-ink-faint',
  },
  variants: {
    tone: {
      // Ruled top and bottom: the evidentiary house look.
      ledger: {
        root: 'border-y border-line-strong py-6',
        quoteWrap: 'items-start',
        mark: 'self-start text-[clamp(2.4rem,11cqw,3.4rem)]',
      },
      // An accent spine on the inline-start: a called-out aside.
      margin: {
        root: 'border-s-[3px] border-accent ps-5 py-3',
        quoteWrap: 'items-start',
        mark: 'self-start text-[clamp(2.1rem,10cqw,3rem)]',
      },
      // Centered, oversized, unruled: the standalone statement.
      feature: {
        root: 'py-8',
        quoteWrap: 'flex-col items-center text-center',
        mark: 'text-[clamp(3rem,15cqw,5rem)]',
        quote: 'max-w-[24ch] text-[clamp(1.4rem,6cqw,2.05rem)] text-balance',
        caption: 'justify-center',
      },
    },
  },
  defaultVariants: { tone: 'ledger' },
});

export type BlockquoteVariants = VariantProps<typeof blockquote>;
