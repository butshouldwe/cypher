import { forwardRef, type ComponentPropsWithoutRef, type ElementType } from 'react';
import { cn } from '@/lib/cn';
import { text, type TextVariants } from './text.variants';

export interface TextProps extends ComponentPropsWithoutRef<'p'>, TextVariants {
  /** Neutral uses full ink for every role. Default keeps the role's own color. */
  tone?: TextVariants['tone'];
  /** Rendered element; pick for semantics (h1–h6, p, span…), not style. */
  as?: ElementType;
}

/**
 * The system's typographic voice. Roles resolve from the active theme's
 * type scale (--cy-type-*), so the same markup re-voices per data-theme.
 * @summary Applies the theme's type scale by text role.
 */
export const Text = forwardRef<HTMLElement, TextProps>(
  ({ as: Tag = 'p', variant, tone, className, ...props }, ref) => {
    return (
      <Tag
        // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- polymorphic ref
        ref={ref as any}
        className={cn(text({ variant, tone }), className)}
        {...props}
      />
    );
  },
);

Text.displayName = 'Text';
