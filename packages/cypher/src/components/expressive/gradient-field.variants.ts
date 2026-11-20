import { tv, type VariantProps } from 'tailwind-variants';

export const gradientField = tv({
  slots: {
    root: 'pointer-events-none absolute inset-0 overflow-hidden',
    // Layers are oversized (200%) so the slow rotation never exposes a corner;
    // rotation is compositor-only, the blur is painted once. Under reduced
    // motion the drift stops but the field stays painted — a static wash,
    // not a missing feature.
    layer: [
      'absolute inset-[-50%] will-change-transform [filter:blur(56px)]',
      'animate-[cy-beam_var(--gf-speed,48s)_linear_infinite]',
      'motion-reduce:animate-none',
    ],
    counterLayer: [
      'absolute inset-[-50%] will-change-transform [filter:blur(56px)]',
      'animate-[cy-beam_calc(var(--gf-speed,48s)*1.4)_linear_infinite_reverse]',
      'motion-reduce:animate-none',
    ],
  },
  variants: {
    intensity: {
      whisper: { root: 'opacity-25' },
      ambient: { root: 'opacity-45' },
      bold: { root: 'opacity-70' },
    },
  },
  defaultVariants: { intensity: 'ambient' },
});

export type GradientFieldVariants = VariantProps<typeof gradientField>;
