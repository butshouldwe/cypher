import { useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { truncated } from 'prop-for-that/plugins';
import { cn } from '@/lib/cn';
import { useLiveProps } from '@/lib/live-props';

export interface TruncationTooltipProps extends ComponentPropsWithoutRef<'div'> {
  text: string;
}

/*
 * TruncationTooltip — prop-for-that's truncated source promoted: an
 * "…more" affordance that exists only while the ellipsis is actually
 * showing. CSS can't ask "is my text clipped?"; the source writes
 * --live-truncated-x (1/0, recomputed on resize) onto the clipped line.
 * The chip is a *descendant* of that line, so it inherits the var (opacity)
 * and a container style query arms its pointer-events; it escapes the
 * line's clipping through the outer positioning context. Activating it
 * expands to the full text. Engines without style queries degrade to the
 * title-attribute tooltip.
 */
/** @summary Offers the full text when its visible label is truncated. */
export function TruncationTooltip({ text, className, ...props }: TruncationTooltipProps) {
  const lineRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  useLiveProps(['truncated'], { plugins: [truncated], ref: lineRef });

  if (expanded) {
    return (
      <div className={cn('min-w-0 text-ink-soft break-words', className)} {...props}>
        {text}
      </div>
    );
  }

  return (
    <div className={cn('relative min-w-0', className)} {...props}>
      <div
        ref={lineRef}
        title={text}
        className="pointer-coarse:min-h-[calc(var(--cy-target-min)*var(--live-truncated-x,0))] pointer-coarse:content-center overflow-hidden pr-14 text-ellipsis whitespace-nowrap text-ink-soft"
      >
        {text}
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className={cn(
            'cy-tap-target absolute top-1/2 right-0 -translate-y-1/2 cursor-pointer',
            'rounded-control border-0 bg-pressed px-1.5 py-0.5',
            'font-mono text-[0.6rem] tracking-[0.08em] text-ink-muted hover:text-ink',
            'transition-colors duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
            // present only while the ellipsis is real
            'opacity-[var(--live-truncated-x,0)]',
            'invisible [@container_style(--live-truncated-x:1)]:visible',
            'pointer-events-none [@container_style(--live-truncated-x:1)]:pointer-events-auto',
          )}
        >
          …more
        </button>
      </div>
    </div>
  );
}
