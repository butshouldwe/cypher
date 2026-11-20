import { tv, type VariantProps } from 'tailwind-variants';

export const tiltCard = tv({
  slots: {
    root: [
      'relative rounded-surface border border-line bg-paper-raised text-ink shadow-rest will-change-transform',
      // Pointer offsets from the card's centre, pre-signed so the card leans
      // TOWARD the pointer (the corner under the cursor lifts): --dx = 0.5 - x,
      // --dy = y - 0.5, read by rotateY / rotateX below.
      '[--dx:calc(0.5_-_var(--live-local-pointer-x-ratio,0.5))]',
      '[--dy:calc(var(--live-local-pointer-y-ratio,0.5)_-_0.5)]',
      // One gate for everything: pointer-inside × reduced-motion (--cy-motion)
      // × hover-capability (--tilt-enabled). Any zero holds the card flat.
      '[--tilt-on:calc(var(--live-local-pointer-inside,0)*var(--cy-motion,1)*var(--tilt-enabled,1))]',
      // Tilt is a hover + fine-pointer affordance only. Off by default; armed
      // solely where a pointer can hover, so touch and no-hover devices keep a
      // flat static card with no stuck transform. (JS gates the source too.)
      '[--tilt-enabled:0] [@media(hover:hover)_and_(pointer:fine)]:[--tilt-enabled:1]',
      '[transform:perspective(800px)_rotateX(calc(var(--dy)*var(--tilt-max,12deg)*var(--tilt-on)))_rotateY(calc(var(--dx)*var(--tilt-max,12deg)*var(--tilt-on)))]',
      // Tight follow while the pointer rides the surface (strong ease-out, so
      // the card stays locked to the cursor); a spring settle on leave: the
      // base timing (the sampled spring) governs the return to flat. --cy-motion
      // still gates the transform, so the spring describes the path, never the
      // permission.
      'transition-transform duration-[var(--cy-spring-dur,320ms)] ease-[var(--cy-spring-ease,var(--cy-ease-settle))]',
      'hover:duration-[var(--cy-dur-fast)] hover:ease-cy motion-reduce:transition-none',
      // Depth: the raised elevation cross-fades in with tilt magnitude
      // (distance from centre, squared so it is always positive, no abs()).
      // A grounded, deepening cast that reads as the card lifting off the page.
      'before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:-z-10 before:shadow-raised',
      'before:opacity-[calc((var(--dx)*var(--dx)_+_var(--dy)*var(--dy))*2*var(--tilt-on))]',
      'before:transition-opacity before:duration-[var(--cy-dur-productive)] before:ease-productive before:motion-reduce:transition-none',
    ],
    glare: [
      // Optional sheen: the theme's own hover tint pooled under the pointer,
      // riding the same live ratios and the same --tilt-on gate as the tilt.
      'pointer-events-none absolute inset-0 rounded-[inherit]',
      'bg-[radial-gradient(220px_circle_at_calc(var(--live-local-pointer-x-ratio,0.5)*100%)_calc(var(--live-local-pointer-y-ratio,0.5)*100%),var(--cy-state-hover),transparent_70%)]',
      'opacity-[calc(var(--tilt-on,0))]',
      'transition-opacity duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
    ],
  },
  variants: {
    intensity: {
      subtle: { root: '[--tilt-max:6deg]' },
      standard: { root: '[--tilt-max:12deg]' },
      dramatic: { root: '[--tilt-max:18deg]' },
    },
  },
  defaultVariants: { intensity: 'standard' },
});

export type TiltCardVariants = VariantProps<typeof tiltCard>;
