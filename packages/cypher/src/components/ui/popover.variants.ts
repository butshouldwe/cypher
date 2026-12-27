import { tv, type VariantProps } from 'tailwind-variants';

export const popover = tv({
  slots: {
    positioner: 'z-50 outline-none',
    popup: [
      // Sizing. Caps to a readable measure on a wide screen; on a narrow phone
      // it shrinks to the space the trigger leaves (--available-width, already
      // net of collisionPadding) and the body scrolls, so it never runs off a
      // 375px viewport. A flex column keeps the eyebrow pinned above the scroll.
      'flex max-h-[var(--available-height)] max-w-[min(20rem,var(--available-width))] flex-col',
      // Surface. Raised paper, a hairline border and the theme's own popover
      // elevation (--cy-shadow-popover), rounded to the theme's surface radius.
      'origin-[var(--transform-origin)] rounded-surface border border-line bg-paper-raised p-4 shadow-popover',
      // Enter / exit. opacity, translate and scale as STANDALONE properties so
      // Tailwind v4 emits them individually; a combined `transform` would never
      // transition translate or scale, and the note would snap instead of grow.
      // It scales up from the anchor origin and slides a hair off the anchored
      // side, settles on the theme easing, and snaps flat under reduced motion.
      'transition-[opacity,translate,scale] duration-[var(--cy-dur-fast)] ease-settle motion-reduce:transition-none',
      'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
      'data-[ending-style]:scale-97 data-[ending-style]:opacity-0',
      'data-[side=bottom]:data-[starting-style]:-translate-y-1 data-[side=top]:data-[starting-style]:translate-y-1',
      'data-[side=right]:data-[starting-style]:-translate-x-1 data-[side=left]:data-[starting-style]:translate-x-1',
      'outline-none',
    ],
    // A small nub of the same paper that ties the note back to its trigger. A
    // 45deg-rotated rounded square is symmetric, so one rule serves all four
    // sides; Base UI centres it on the anchor and flips data-side on collision,
    // so it always points at the real anchor even after a flip.
    arrow: [
      'size-2.5 rotate-45 rounded-[2px] bg-paper-raised',
      'data-[side=bottom]:top-[-5px] data-[side=top]:bottom-[-5px]',
      'data-[side=left]:right-[-5px] data-[side=right]:left-[-5px]',
    ],
    // The eyebrow: a mono record label, the note's printed heading.
    title:
      'shrink-0 font-mono text-[0.68rem] font-medium tracking-[0.14em] text-ink-muted uppercase',
    // The reading body. It is the scroll region (see popover.tsx), so a long
    // note scrolls here between the eyebrow and the edge; the focus ring draws
    // when a keyboard user tabs in to scroll it.
    body: [
      'min-h-0 overflow-y-auto overscroll-contain rounded-plate font-body text-[length:var(--cy-type-compact-size,0.95rem)] leading-[var(--cy-type-compact-leading,1.6)] text-ink-soft',
      'outline-none focus-visible:shadow-[var(--cy-focus-ring)]',
    ],
  },
  variants: {},
});

export type PopoverVariants = VariantProps<typeof popover>;
