import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { kbd } from './kbd.variants';

export interface KbdProps extends ComponentPropsWithoutRef<'kbd'> {
  /** Render a key combo, e.g. ['⌘','K'] — separated with hairline plus marks. */
  combo?: string[];
}

/**
 * A printed keycap.
 * @summary Identifies a keyboard key or shortcut in text.
 */
export const Kbd = forwardRef<HTMLElement, KbdProps>(
  ({ combo, className, children, ...props }, ref) => {
    if (combo && combo.length > 0) {
      return (
        <span className="inline-flex items-center gap-1">
          {combo.map((key, index) => (
            <span key={`${key}-${index}`} className="inline-flex items-center gap-1">
              {index > 0 && (
                <span aria-hidden="true" className="font-mono text-[0.62rem] text-ink-faint">
                  +
                </span>
              )}
              <kbd ref={index === 0 ? ref : undefined} className={cn(kbd(), className)} {...props}>
                {key}
              </kbd>
            </span>
          ))}
        </span>
      );
    }
    return (
      <kbd ref={ref} className={cn(kbd(), className)} {...props}>
        {children}
      </kbd>
    );
  },
);

Kbd.displayName = 'Kbd';
