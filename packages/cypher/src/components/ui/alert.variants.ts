import { tv, type VariantProps } from 'tailwind-variants';

const accent = { mark: 'text-accent', root: 'border-accent/30' };
const affirm = { mark: 'text-affirm', root: 'border-affirm/30' };
const flag = { mark: 'text-flag', root: 'border-flag/40' };

/**
 * Inline notice. Each severity resolves from semantic --cy-* tokens, so a
 * data-theme swap re-pigments it with no per-theme code. Tone rides on three
 * carriers at once and never on colour alone (WCAG 1.4.1): a distinct glyph
 * SHAPE (the mark), a hairline tone edge, and a spoken word. Text stays on the
 * neutral paper surface, so contrast is the token layer's job, not the tint's.
 */
export const alert = tv({
  slots: {
    root: 'relative flex items-start gap-3 rounded-surface border border-line bg-paper px-4.5 py-4',
    // The severity mark: a stroked glyph whose silhouette differs per tone.
    mark: 'mt-px inline-block size-[1.05rem] shrink-0',
    content: 'min-w-0 flex-1',
    title:
      'font-body text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,var(--leading-snug))] font-semibold text-ink',
    body: 'mt-1 font-body text-[length:var(--cy-type-compact-size,0.9rem)] leading-[var(--cy-type-compact-leading,1.55)] text-ink-soft',
    // Optional dismiss: a real control, floored to the touch target on coarse pointers.
    dismiss: [
      '-my-1 -mr-1.5 inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-focus',
      'text-ink-faint outline-none transition-colors duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'hover:text-ink focus-visible:text-ink focus-visible:shadow-[var(--cy-focus-ring)]',
      'pointer-coarse:size-[var(--cy-target-min)]',
    ],
  },
  variants: {
    /** The severity: recolours the mark and the hairline edge only. */
    tone: {
      neutral: { mark: 'text-ink', root: 'border-line' },
      accent,
      affirm,
      warning: { mark: 'text-status-proposed', root: 'border-status-proposed/35' },
      flag,
      /** @deprecated Use accent. */
      info: accent,
      /** @deprecated Use affirm. */
      success: affirm,
      /** @deprecated Use flag. */
      error: flag,
    },
  },
  defaultVariants: { tone: 'info' },
});

export type AlertVariants = VariantProps<typeof alert>;
