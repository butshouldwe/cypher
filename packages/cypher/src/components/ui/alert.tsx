import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { alert, type AlertVariants } from './alert.variants';

type Tone = NonNullable<AlertVariants['tone']>;

export interface AlertProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title'>, AlertVariants {
  title: ReactNode;
  /** When provided, renders a real, labelled dismiss control. */
  onDismiss?: () => void;
  /** Accessible name for the dismiss control. */
  dismissLabel?: string;
}

/**
 * One severity language, shared with Toast. Each tone pairs a plain word (the
 * assistive-tech signal) with a glyph whose SHAPE differs per severity (the
 * signal for a colour-blind reader), so the notice never rests on colour alone
 * (WCAG 1.4.1). FLAG: this map is duplicated in toast.tsx by design, because
 * the two components may not import one another today. It wants a shared `severity`
 * module (word + glyph + tone token) once the system allows it, to stop drift.
 */
const severity: Record<Tone, { word: string; glyph: ReactNode }> = {
  info: {
    word: 'Note',
    glyph: (
      <>
        <circle cx="8" cy="8" r="6.25" />
        <path d="M8 5.25h.01M8 7.75v3" />
      </>
    ),
  },
  success: {
    word: 'Success',
    glyph: <path d="M3.25 8.5l3.25 3.25L12.75 4.75" />,
  },
  warning: {
    word: 'Warning',
    glyph: (
      <>
        <path d="M8 2.5l5.9 10.75H2.1L8 2.5Z" />
        <path d="M8 6.75v3M8 11.75h.01" />
      </>
    ),
  },
  error: {
    word: 'Error',
    glyph: (
      <>
        <path d="M5.4 2.3h5.2L14 5.7v5.2L10.6 14H5.4L2 10.6V5.7L5.4 2.3Z" />
        <path d="M8 5.4v3.4M8 11.3h.01" />
      </>
    ),
  },
};

/**
 * Inline notice: a severity mark, plain words, no shouting.
 * @summary Calls attention to a message with a severity indicator.
 */
export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  (
    { tone = 'info', title, onDismiss, dismissLabel = 'Dismiss', className, children, ...props },
    ref,
  ) => {
    const slots = alert({ tone });
    // Urgent tones interrupt (assertive); the rest wait their turn (polite).
    const role = tone === 'error' || tone === 'warning' ? 'alert' : 'status';
    return (
      <div ref={ref} role={role} className={cn(slots.root(), className)} {...props}>
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={slots.mark()}
        >
          {severity[tone].glyph}
        </svg>
        <div className={slots.content()}>
          <p className={cn(slots.title(), 'm-0')}>
            <span className="sr-only">{severity[tone].word}: </span>
            {title}
          </p>
          {children && <div className={slots.body()}>{children}</div>}
        </div>
        {onDismiss && (
          <button
            type="button"
            aria-label={dismissLabel}
            onClick={onDismiss}
            className={slots.dismiss()}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[0.9rem]">
              <path
                d="M4.5 4.5l7 7m0-7l-7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}
      </div>
    );
  },
);

Alert.displayName = 'Alert';
