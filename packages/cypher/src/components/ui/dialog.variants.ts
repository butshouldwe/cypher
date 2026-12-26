import { tv, type VariantProps } from 'tailwind-variants';

/*
 * Surface shared by every size: the raised sheet itself. A column so the
 * header and footer stay put while a long body scrolls between them; the
 * overlay elevation and the paper come from the active theme's own tokens.
 * Motion transitions opacity, translate and scale (Tailwind v4 emits those
 * as standalone properties, so `transform` alone would never animate them),
 * settles on the theme easing, and snaps flat under reduced motion.
 */
const surface = [
  'fixed flex flex-col bg-paper-raised text-ink shadow-overlay',
  'px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-7 sm:pt-7 sm:pb-7',
  'transition-[opacity,translate,scale] duration-[var(--cy-dur-base)] ease-settle motion-reduce:transition-none',
];

/*
 * The default placement. On a narrow viewport the sheet is bottom-anchored
 * and full-width, rising from below with the safe-area held clear (the native
 * phone gesture). From `sm` up it becomes a centered modal that scales and
 * fades from just below center. Height is capped so it never overflows a
 * short viewport (mobile keyboard, landscape) and the body scrolls instead.
 */
const centeredSheet = [
  // Narrow: bottom sheet, full width, top corners only, slides up and down.
  // Per-side insets (not inset-x) so each side overrides cleanly at sm.
  'right-0 bottom-0 left-0 max-h-[88svh] rounded-t-surface border-t border-line',
  'data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
  // sm and up: centered card that scales + fades in, and shrinks + fades out.
  'sm:top-1/2 sm:right-auto sm:bottom-auto sm:left-1/2 sm:max-h-[85svh]',
  'sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-b-surface sm:border-x sm:border-b',
  'sm:data-[starting-style]:translate-y-[calc(-50%+10px)] sm:data-[starting-style]:scale-[0.96] sm:data-[starting-style]:opacity-0',
  'sm:data-[ending-style]:translate-y-[calc(-50%+6px)] sm:data-[ending-style]:scale-[0.98] sm:data-[ending-style]:opacity-0',
];

export const dialog = tv({
  slots: {
    backdrop: [
      'cy-modal-backdrop fixed inset-0 bg-[color-mix(in_oklab,var(--cy-ink)_calc(100%-55%*var(--cy-transparency)),transparent)] backdrop-blur-[calc(5px*var(--cy-transparency))]',
      'transition-opacity duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
      'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
    ],
    popup: surface,
    // A quiet corner dismiss. The glyph stays small; the tap area is floored
    // at the theme target (>=44px) so a thumb always lands it. text-ink-muted
    // holds >=4.5:1 on the sheet in every theme, and focus draws the token ring.
    close: [
      'absolute top-2.5 right-2.5 grid place-items-center',
      'min-h-[var(--cy-target-min)] min-w-[var(--cy-target-min)] rounded-control',
      'cursor-pointer bg-transparent font-mono text-[1.2rem] leading-none text-ink-muted select-none',
      'outline-none focus-visible:shadow-[var(--cy-focus-ring)]',
      'transition-[color,background-color] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'hover:bg-pressed hover:text-ink',
    ],
    title: 'shrink-0 font-display text-[1.35rem] leading-[1.2] font-medium text-ink',
    description:
      'mt-2.5 max-w-[46ch] shrink-0 font-body text-[0.98rem] leading-[1.6] text-ink-soft',
    // Borrow 6px from the surrounding space for the widest focus ring.
    // Scroll padding keeps that clearance when Tab reveals another field.
    body: 'mt-[calc(1rem-6px)] -mx-[6px] -mb-[6px] min-h-0 flex-1 overflow-y-auto overscroll-contain p-[6px] scroll-p-[6px]',
    footer: 'mt-7 flex shrink-0 flex-wrap items-center justify-end gap-3',
  },
  variants: {
    size: {
      md: { popup: [...centeredSheet, 'sm:w-[min(92vw,30rem)]'] },
      lg: { popup: [...centeredSheet, 'sm:w-[min(94vw,44rem)]'] },
      // Edge-to-edge reading view, pinned to the safe-area on every side so it
      // clears the notch and the home indicator; the body carries the scroll.
      full: {
        popup: [
          'top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))]',
          'bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))]',
          'w-auto max-h-none rounded-surface border border-line',
          'data-[starting-style]:translate-y-3 data-[starting-style]:opacity-0',
          'data-[ending-style]:translate-y-2 data-[ending-style]:opacity-0',
        ],
      },
    },
    // Reserve the title's right edge for the corner close so a long title never
    // runs under the glyph. Only Dialog sets this; AlertDialog has no close.
    hasClose: {
      true: { title: 'pr-11' },
    },
  },
  defaultVariants: { size: 'md' },
});

export type DialogVariants = VariantProps<typeof dialog>;
