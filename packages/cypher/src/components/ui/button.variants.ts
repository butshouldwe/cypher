import { tv, type VariantProps } from 'tailwind-variants';

export const button = tv({
  slots: {
    /**
     * The control shell. Flat by design — in this system surfaces (Card)
     * carry shadow; controls carry motion. Elevation would clobber the
     * token focus ring (a single box-shadow), so press reads as translate +
     * color and focus reads as the theme's `--cy-focus-ring`.
     */
    root: [
      'relative inline-flex max-w-full cursor-pointer items-center justify-center select-none',
      // Control typography: a theme may set --cy-control-*; absent, the fallbacks keep
      // mono / 500 / 0.04em and the inherited case (no fallback = inherit).
      'font-[family-name:var(--cy-control-font,var(--font-mono))] font-[weight:var(--cy-control-weight,500)] leading-[1.15] tracking-[var(--cy-control-tracking,0.04em)]',
      '[text-transform:var(--cy-control-case)] no-underline',
      'rounded-control border border-transparent',
      'outline-none focus-visible:shadow-[var(--cy-focus-ring)]',
      // Productive motion (Carbon): button feedback should get out of the way.
      // box-shadow is excluded so the focus ring lands instantly instead of
      // fading in on Tab (a keyboard cue should not lag the keypress) — matching
      // Tabs/Dialog/Calendar. Nothing else on this control animates box-shadow.
      'transition-[background-color,border-color,color,transform]',
      'duration-[var(--cy-dur-productive)] ease-productive motion-reduce:transition-none',
      // Hover/press physics come from the theme's interaction group; distances
      // multiply by --cy-motion so both the OS query and the prop-for-that
      // runtime flag flatten them to zero.
      'hover:translate-y-[calc(var(--cy-hover-lift)*var(--cy-motion))]',
      'active:translate-y-[calc(var(--cy-press-shift)*var(--cy-motion))]',
      'disabled:pointer-events-none disabled:opacity-45',
    ],
    /** Holds the children so loading can hide them without dimming the sweep. */
    label: 'inline-flex min-w-0 items-center justify-center gap-2.5 break-words text-center',
    /** Centered overlay for the working indicator; clips an oversized track. */
    spinner:
      'pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden',
    /** The warm-ink track (canon: a line of thought, not a spinner). */
    spinnerTrack: 'relative h-[2px] w-8 overflow-hidden rounded-control bg-current/25',
    /** The sweeping segment — currentColor, so it reads on every intent. */
    spinnerInk: [
      'absolute inset-y-0 left-0 w-1/3 rounded-control bg-current',
      'animate-[cy-indeterminate_1.4s_var(--cy-ease)_infinite]',
      'motion-reduce:left-0 motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-60',
    ],
  },
  variants: {
    intent: {
      primary: { root: 'bg-accent text-on-accent hover:bg-accent-deep' },
      secondary: {
        root: 'border-line-strong bg-transparent text-ink hover:border-ink hover:bg-paper-raised',
      },
      ghost: {
        root: 'bg-transparent text-ink-muted hover:bg-paper-raised hover:text-ink',
      },
      flag: { root: 'bg-flag text-on-accent hover:bg-flag/85' },
    },
    size: {
      // Coarse pointers floor every size at the theme target (>=44px); fine
      // pointers keep the tighter editorial density.
      sm: { root: 'min-h-8 px-4 text-[0.72rem] pointer-coarse:min-h-[var(--cy-target-min)]' },
      md: { root: 'min-h-[var(--cy-target-min)] px-6 text-[0.8rem]' },
      lg: {
        root: 'min-h-12 px-7 text-[length:var(--cy-type-compact-size,0.85rem)] leading-[var(--cy-type-compact-leading,inherit)]',
      },
    },
    /** Working: the label is held in place (no layout shift) but hidden. */
    loading: {
      true: { root: 'disabled:opacity-100', label: 'opacity-0' },
      false: {},
    },
  },
  defaultVariants: {
    intent: 'primary',
    size: 'md',
    loading: false,
  },
});

export type ButtonVariants = VariantProps<typeof button>;
