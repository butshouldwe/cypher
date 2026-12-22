import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { link, type LinkVariants } from './link.variants';

export interface LinkProps extends ComponentPropsWithoutRef<'a'>, LinkVariants {
  /** External links get rel/target and the departure mark. */
  external?: boolean;
  /** Visually hidden suffix for external links. Defaults to "(opens in a new tab)". */
  externalLabel?: string;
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
      externalLabel = '(opens in a new tab)',
      target = external ? '_blank' : undefined,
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
      target={target}
      rel={external ? 'noreferrer' : undefined}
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
      {external && !disabled && target && /^_blank$/i.test(target) && (
        <>
          {' '}
          <span className="sr-only">{externalLabel}</span>
        </>
      )}
    </a>
  ),
);

Link.displayName = 'Link';
