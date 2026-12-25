import { forwardRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface RatingProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
  value: number;
  onChange?: (next: number) => void;
  max?: number;
  label?: string;
  /** Custom glyph; defaults to the verdict star. */
  icon?: ReactNode;
  readOnly?: boolean;
}

/** A scored verdict — radio semantics, keyboard-native. */
export const Rating = forwardRef<HTMLDivElement, RatingProps>(
  (
    { value, onChange, max = 5, label = 'Rating', icon = '★', readOnly, className, ...props },
    ref,
  ) => {
    const [hover, setHover] = useState(0);
    const shown = hover || value;
    return (
      <div
        ref={ref}
        role="radiogroup"
        aria-label={label}
        className={cn(
          'inline-flex items-center gap-0.5',
          !readOnly && 'pointer-coarse:flex-wrap',
          className,
        )}
        onPointerLeave={() => setHover(0)}
        {...props}
      >
        {Array.from({ length: max }, (_, index) => {
          const score = index + 1;
          const active = score <= shown;
          return (
            <button
              key={score}
              type="button"
              role="radio"
              aria-checked={score === value}
              aria-label={`${score} of ${max}`}
              disabled={readOnly}
              tabIndex={score === Math.max(1, value) ? 0 : -1}
              onPointerEnter={() => !readOnly && setHover(score)}
              onClick={() => onChange?.(score)}
              onKeyDown={(event) => {
                if (readOnly) return;
                if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  onChange?.(Math.min(max, value + 1));
                }
                if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
                  event.preventDefault();
                  onChange?.(Math.max(1, value - 1));
                }
              }}
              className={cn(
                'cursor-pointer border-0 bg-transparent p-0.5 text-[1.1rem] leading-none',
                'transition-[color,transform] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
                active ? 'text-accent' : 'text-line-strong',
                // Mark the whole score, including custom icons, without moving the glyph.
                active &&
                  'forced-colors:relative forced-colors:after:absolute forced-colors:after:inset-x-0.5 forced-colors:after:bottom-0 forced-colors:after:border-b-2',
                !readOnly && 'cy-tap-target hover:scale-110 pointer-coarse:hover:scale-100',
                readOnly && 'cursor-default',
              )}
            >
              <span aria-hidden="true">{icon}</span>
            </button>
          );
        })}
      </div>
    );
  },
);

Rating.displayName = 'Rating';
