import { forwardRef, type ComponentPropsWithoutRef, type CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { gradientField, type GradientFieldVariants } from './gradient-field.variants';

export interface GradientFieldProps extends ComponentPropsWithoutRef<'div'>, GradientFieldVariants {
  /** Seconds per orbit of the slow layer (the counter-layer runs 1.4×). */
  speed?: number;
}

// Accent-derived washes only — the field re-tints with the theme. Kept as
// style constants (not utility soup): two layers of off-center radial
// pools that orbit the center when animated.
const LAYER_A: CSSProperties = {
  backgroundImage: [
    'radial-gradient(40% 35% at 30% 30%, var(--cy-accent-soft), transparent 70%)',
    'radial-gradient(32% 30% at 70% 64%, color-mix(in srgb, var(--cy-accent) 35%, transparent), transparent 72%)',
  ].join(', '),
};
const LAYER_B: CSSProperties = {
  backgroundImage: [
    'radial-gradient(36% 32% at 66% 28%, color-mix(in srgb, var(--cy-accent-deep) 30%, transparent), transparent 70%)',
    'radial-gradient(28% 26% at 28% 70%, color-mix(in srgb, var(--cy-affirm) 16%, transparent), transparent 75%)',
  ].join(', '),
};

/*
 * GradientField — the Stripe lesson (ambient depth), spent Cypher's way:
 * strictly opt-in, never ambient-by-default. Two counter-rotating pools of
 * accent-derived color drift behind content; under prefers-reduced-motion
 * the same field holds still. Decorative only (aria-hidden). Mount inside
 * a `position: relative` container, content above it.
 */
/** @summary Layers rotating gradients behind content. */
export const GradientField = forwardRef<HTMLDivElement, GradientFieldProps>(
  ({ intensity, speed = 48, className, style, ...props }, ref) => {
    const slots = gradientField({ intensity });
    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={cn(slots.root(), className)}
        style={{ '--gf-speed': `${speed}s`, ...style } as CSSProperties}
        {...props}
      >
        <div className={slots.layer()} style={LAYER_A} />
        <div className={slots.counterLayer()} style={LAYER_B} />
      </div>
    );
  },
);

GradientField.displayName = 'GradientField';
