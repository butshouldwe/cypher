import {
  Children,
  forwardRef,
  isValidElement,
  useEffect,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { WALKTHROUGH_MARGIN } from './observer-margins';

export interface StepProps {
  title: string;
  children: ReactNode;
}

/** One step in a Walkthrough — the title feeds the progress rail. */
export function Step({ children }: StepProps) {
  return <div>{children}</div>;
}
Step.displayName = 'WalkthroughStep';

export interface WalkthroughProps extends ComponentPropsWithoutRef<'div'> {
  children: ReactNode;
}

/*
 * Step-by-step navigation for a long walkthrough: numbered steps with a
 * sticky progress rail that tracks where the reader is (scroll-spy) and
 * lets them jump. Content stays fully rendered (no gated reveals) so it's
 * linkable and printable.
 */
export const Walkthrough = forwardRef<HTMLDivElement, WalkthroughProps>(
  ({ children, className, ...props }, ref) => {
    const steps = Children.toArray(children).filter(
      (c): c is React.ReactElement<StepProps> =>
        isValidElement(c) &&
        (c.type as { displayName?: string })?.displayName === 'WalkthroughStep',
    );
    const [active, setActive] = useState(0);

    useEffect(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting)
              setActive(Number((entry.target as HTMLElement).dataset['step']));
          }
        },
        { rootMargin: WALKTHROUGH_MARGIN },
      );
      document.querySelectorAll('[data-walkthrough-step]').forEach((el) => observer.observe(el));
      return () => observer.disconnect();
    }, []);

    return (
      <div
        ref={ref}
        className={cn('grid grid-cols-1 gap-8 lg:grid-cols-[13rem_1fr]', className)}
        {...props}
      >
        <nav aria-label="Steps" className="hidden lg:block">
          <ol className="sticky top-24 m-0 flex list-none flex-col gap-0 p-0">
            {steps.map((step, i) => (
              <li key={i}>
                <a
                  href={`#step-${i + 1}`}
                  aria-current={active === i ? 'step' : undefined}
                  className={cn(
                    'flex items-baseline gap-2.5 border-l-2 py-2 pl-3 font-body text-[length:var(--cy-type-compact-size,0.85rem)] leading-[var(--cy-type-compact-leading,inherit)] no-underline transition-colors duration-[var(--cy-dur-productive)] ease-productive',
                    active === i
                      ? 'border-l-accent text-ink'
                      : 'border-l-line text-ink-muted hover:text-ink',
                  )}
                >
                  <span
                    className={cn(
                      'font-mono text-[0.7rem] tabular-nums',
                      active === i ? 'text-accent' : 'text-ink-faint',
                    )}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {step.props.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex min-w-0 flex-col gap-12">
          {steps.map((step, i) => (
            <section
              key={i}
              id={`step-${i + 1}`}
              data-walkthrough-step
              data-step={i}
              className="scroll-mt-24"
            >
              <p className="m-0 mb-2 font-mono text-[0.62rem] font-medium tracking-[0.14em] text-accent uppercase">
                Step {String(i + 1).padStart(2, '0')}
              </p>
              <h2 className="m-0 mb-3 font-display text-[1.5rem] leading-tight font-medium text-ink text-balance">
                {step.props.title}
              </h2>
              <div className="font-body text-[1.02rem] leading-[1.7] text-ink-soft [&>p]:my-3">
                {step.props.children}
              </div>
            </section>
          ))}
        </div>
      </div>
    );
  },
);
Walkthrough.displayName = 'Walkthrough';
