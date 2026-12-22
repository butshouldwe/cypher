import { Button as BaseButton } from '@base-ui/react/button';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { button, type ButtonVariants } from './button.variants';

export interface ButtonProps extends ComponentPropsWithoutRef<typeof BaseButton>, ButtonVariants {
  /**
   * Reports work in flight: swallows activation, sets `aria-busy`, and swaps
   * the label for the warm-ink working sweep with no layout shift.
   */
  loading?: boolean;
}

/**
 * The workshop's control: a mono instrument label in a themed shape — a pill
 * in Core, chamfered chrome in Architect/Cypher. Every value resolves from
 * semantic tokens, and the press/hover physics are the active theme's own:
 * hover lifts by `--cy-hover-lift`, press settles by `--cy-press-shift`, both
 * gated on `--cy-motion` so reduced-motion holds it flat. Focus draws the
 * theme's `--cy-focus-ring`; `loading` reports busy without shifting layout.
 * @summary Triggers an action and can show progress while it runs.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, intent, size, loading = false, disabled, children, ...props }, ref) => {
    const slots = button({ intent, size, loading });
    return (
      <BaseButton
        ref={ref}
        className={cn(slots.root(), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        <span className={slots.label()}>{children}</span>
        {loading ? (
          <span className={slots.spinner()} aria-hidden="true">
            <span className={slots.spinnerTrack()}>
              <span className={slots.spinnerInk()} />
            </span>
          </span>
        ) : null}
      </BaseButton>
    );
  },
);

Button.displayName = 'Button';
