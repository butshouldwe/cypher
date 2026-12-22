import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { link, type LinkVariants } from './link.variants';

export interface LinkProps extends ComponentPropsWithoutRef<'a'>, LinkVariants {
  /** External links get rel/target and the departure mark. */
  external?: boolean;
}

/**
 * The reading path — evidence-blue with a soft printed underline.
 * @summary Navigates to another page or location.
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  (
    {
      tone,
      disabled,
      external,
      className,
      children,
      href,
      onClick,
      tabIndex,
      'aria-disabled': ariaDisabled,
      ...props
    },
    ref,
  ) => (
    <a
      ref={ref}
      className={cn(link({ tone, disabled }), className)}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      {...props}
      aria-disabled={disabled ? true : ariaDisabled}
      tabIndex={disabled ? -1 : tabIndex}
      href={disabled ? undefined : href}
      onClick={
        disabled
          ? (event) => {
              event.preventDefault();
            }
          : onClick
      }
    >
      {children}
      {external && (
        <span aria-hidden="true" className="font-mono text-[0.75em]">
          ↗
        </span>
      )}
    </a>
  ),
);

Link.displayName = 'Link';
