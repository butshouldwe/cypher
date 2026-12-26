import { tv, type VariantProps } from 'tailwind-variants';

/*
 * The ambience axis (ARGUS-PRD §4, §11.B item 6 — prop name fixed at
 * `ambience`): planetarium (default) is a deep theater dark, gallery is a
 * bright museum wall. Both are fixed, theme-independent oklch values, not
 * derived from --cy-accent or any theme token — PRD §5: "Chrome must remain
 * legible against arbitrary host theming; contrast can't depend on a
 * specific theme's token values." Set as custom properties on the popup
 * (and the scrim on the backdrop, its portal sibling) so every descendant
 * — chrome, arrows, filmstrip, the plain-CSS filmstrip paging buttons in
 * styles.css — reads one source of truth via var(--cy-lbx-*).
 */
const AMBIENCE_VARS = {
  planetarium: [
    '[--cy-lbx-scrim:oklch(8%_0.01_260_/_calc(1-0.06*var(--cy-transparency)))]',
    '[--cy-lbx-chrome:oklch(93%_0.005_260)]',
    '[--cy-lbx-chrome-soft:oklch(70%_0.01_260)]',
    '[--cy-lbx-line:oklch(45%_0.01_260_/_0.5)]',
    '[--cy-lbx-shadow:0_20px_60px_-20px_oklch(0%_0_0_/_0.7)]',
  ],
  gallery: [
    '[--cy-lbx-scrim:oklch(97%_0.003_260_/_calc(1-0.03*var(--cy-transparency)))]',
    '[--cy-lbx-chrome:oklch(18%_0.01_260)]',
    '[--cy-lbx-chrome-soft:oklch(38%_0.01_260)]',
    '[--cy-lbx-line:oklch(55%_0.01_260_/_0.45)]',
    '[--cy-lbx-shadow:0_20px_50px_-18px_oklch(20%_0.01_260_/_0.35)]',
  ],
} as const;

export const lightboxV2 = tv({
  slots: {
    backdrop: [
      'cy-lightbox-v2-backdrop fixed inset-0 bg-[var(--cy-lbx-scrim)] backdrop-blur-[calc(6px*var(--cy-transparency))]',
      'transition-opacity duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
      'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
    ],
    // The room: fixed full-viewport column. No FLIP/VT anchor exists for a
    // fully-controlled open (no Argus.Trigger — see the component doc
    // comment), so the entrance is a plain settle, not a thumbnail morph.
    popup: [
      'cy-lightbox-v2 fixed inset-0 flex flex-col outline-none',
      '[--argus-settle-duration:var(--cy-dur-base)] [--argus-settle-easing:var(--cy-ease-settle)]',
      'transition-[opacity,transform] duration-[var(--cy-dur-base)] ease-cy motion-reduce:transition-none',
      'data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0',
      'data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0',
    ],
    chrome: [
      'flex shrink-0 items-center justify-between gap-4 px-5 py-3',
      'pt-[max(0.75rem,env(safe-area-inset-top))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]',
    ],
    counter:
      'font-mono text-[length:var(--cy-type-meta-size)] tracking-[var(--cy-type-meta-tracking)] text-[var(--cy-lbx-chrome-soft)] tabular-nums',
    controls: 'flex items-center gap-2',
    ambienceToggle: [
      'inline-flex size-11 cursor-pointer items-center justify-center rounded-control border border-[var(--cy-lbx-line)] bg-transparent',
      'text-[1rem] text-[var(--cy-lbx-chrome)] transition-colors duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-[var(--cy-lbx-chrome)]',
    ],
    close: [
      'inline-flex size-11 cursor-pointer items-center justify-center rounded-control border border-[var(--cy-lbx-line)] bg-transparent',
      'font-mono text-[0.85rem] text-[var(--cy-lbx-chrome)] transition-colors duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-[var(--cy-lbx-chrome)]',
    ],
    // Row (top/bottom filmstrip) or column (left/right filmstrip) is decided
    // by the component from the `filmstripSide` prop — a data axis, not a
    // second tv() axis, to keep this file scoped to the one fixed axis (§4).
    body: 'flex min-h-0 flex-1',
    stage: 'relative flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden px-14',
    previous: [
      'absolute top-1/2 left-3 z-10 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-control border border-[var(--cy-lbx-line)] bg-transparent',
      'font-mono text-[var(--cy-lbx-chrome)] transition-colors duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-[var(--cy-lbx-chrome)] disabled:pointer-events-none disabled:opacity-35',
    ],
    next: [
      'absolute top-1/2 right-3 z-10 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-control border border-[var(--cy-lbx-line)] bg-transparent',
      'font-mono text-[var(--cy-lbx-chrome)] transition-colors duration-[var(--cy-dur-fast)] ease-cy',
      'hover:border-[var(--cy-lbx-chrome)] disabled:pointer-events-none disabled:opacity-35',
    ],
    media: [
      // Measure the space left after the controls, caption and filmstrip. Keep the
      // gesture frame content-sized; Argus's inline image max-height needs the !.
      'relative flex h-full w-full min-h-0 min-w-0 flex-1 items-center justify-center [container-type:size]',
      '[&_[data-argus-frame]]:relative [&_[data-argus-frame]]:max-h-full [&_[data-argus-frame]]:max-w-full [&_[data-argus-frame]]:will-change-transform',
      '[&_[data-argus-frame]_img]:max-h-[min(70vh,100cqh)]! [&_[data-argus-frame]_img]:max-w-full [&_[data-argus-frame]_img]:rounded-plate [&_[data-argus-frame]_img]:object-contain',
      '[&_[data-argus-frame]_video]:max-h-[min(70vh,100cqh)] [&_[data-argus-frame]_video]:max-w-full [&_[data-argus-frame]_video]:rounded-plate',
      '[&_[data-argus-frame]_img]:shadow-[var(--cy-lbx-shadow)] [&_[data-argus-frame]_video]:shadow-[var(--cy-lbx-shadow)]',
    ],
    error: [
      'flex h-[40vh] w-[min(60vw,28rem)] items-center justify-center rounded-plate p-6 text-center',
      'bg-[repeating-linear-gradient(45deg,transparent,transparent_6px,var(--cy-lbx-line)_6px,var(--cy-lbx-line)_7px)]',
      'text-[length:var(--cy-type-meta-size)] tracking-[var(--cy-type-meta-tracking)] text-[var(--cy-lbx-chrome-soft)]',
    ],
    // min-h reserves the row so paging between a captioned and uncaptioned
    // plate never shifts the stage (mirrors lightbox.tsx's apparatus).
    apparatus:
      'flex min-h-[2.5rem] shrink-0 flex-col items-center justify-center gap-1 px-6 py-2 text-center',
    captionText:
      'max-w-[42rem] overflow-hidden text-[length:var(--cy-type-annotation-size)] leading-[var(--cy-type-annotation-leading)] text-[var(--cy-lbx-chrome)]',
    // Base layout only — the prev/next paging buttons Filmstrip renders
    // content-less (aria-label only, no className hook) are styled in
    // styles.css alongside the phone-landscape hide rule.
    // p-2: the rail must never sit flush against the viewport edge (left/right
    // sides) or the caption row (top/bottom) — caught in the visual round.
    filmstrip: 'relative flex shrink-0 items-center justify-center gap-1 p-2',
    filmstripTrack: '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
    thumb: [
      'relative h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-control border border-[var(--cy-lbx-line)] p-0',
      // Keep the ring over the image, inside the cell. Padding the track
      // would change the viewport used for paging and centering.
      'cy-focus-inset focus-visible:shadow-none focus-visible:after:absolute focus-visible:after:inset-[6px] focus-visible:after:rounded-[inherit] not-forced-colors:focus-visible:after:shadow-[var(--cy-focus-ring)]',
      'opacity-60 transition-opacity duration-[var(--cy-dur-fast)] ease-cy',
      'data-[selected]:border-[var(--cy-lbx-chrome)] data-[selected]:opacity-100',
      '[&_img]:h-full [&_img]:w-full [&_img]:object-cover',
    ],
  },
  variants: {
    ambience: {
      planetarium: { backdrop: AMBIENCE_VARS.planetarium, popup: AMBIENCE_VARS.planetarium },
      gallery: { backdrop: AMBIENCE_VARS.gallery, popup: AMBIENCE_VARS.gallery },
    },
  },
  defaultVariants: { ambience: 'planetarium' },
});

export type LightboxV2Variants = VariantProps<typeof lightboxV2>;
