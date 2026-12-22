// TODO(token): allow 3px — component-specific geometry or concrete data has no semantic token equivalent.
import { useRef, type ComponentPropsWithoutRef } from 'react';
import { clock } from 'prop-for-that/plugins';
import { cn } from '@/lib/cn';
import { useLiveProps } from '@/lib/live-props';

export interface ClockFaceProps extends ComponentPropsWithoutRef<'span'> {
  /** Face diameter in px. */
  size?: number;
}

const HANDS = [
  {
    key: 'hour',
    length: '26%',
    width: 2,
    cls: 'bg-ink',
    deg: 'calc(var(--live-hours, 0) * 30deg + var(--live-minutes, 0) * 0.5deg)',
  },
  {
    key: 'minute',
    length: '38%',
    width: 1.5,
    cls: 'bg-ink-soft',
    deg: 'calc(var(--live-minutes, 0) * 6deg)',
  },
  {
    key: 'second',
    length: '42%',
    width: 1,
    cls: 'bg-accent',
    deg: 'calc(var(--live-seconds, 0) * 6deg)',
  },
] as const;

// 12 / 3 / 6 / 9 markers, placed with plain positioning (no rotation math).
const MARKS = [
  'top-1 left-1/2 -translate-x-1/2',
  'right-1 top-1/2 -translate-y-1/2',
  'bottom-1 left-1/2 -translate-x-1/2',
  'left-1 top-1/2 -translate-y-1/2',
];

/*
 * ClockFace — prop-for-that's clock source promoted: three hands rotating on
 * --live-hours / --live-minutes / --live-seconds, no rAF and no re-render —
 * the source writes the time and CSS turns the hands. The hands jump per tick
 * (no transition, so 59→0 never unwinds a full turn). Decorative: the real
 * time is the system clock, so the face is aria-hidden. Without the source the
 * hands rest at twelve.
 */
/** @summary Displays the time on an analog dial. */
export function ClockFace({ size = 72, className, style, ...props }: ClockFaceProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useLiveProps(['clock'], { plugins: [clock], ref, global: true });
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn(
        'relative inline-block shrink-0 rounded-full border border-line-strong bg-paper',
        className,
      )}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      {MARKS.map((pos) => (
        <span key={pos} className={cn('absolute size-[3px] rounded-full bg-line-strong', pos)} />
      ))}
      {HANDS.map((hand) => (
        <span
          key={hand.key}
          className={cn('absolute bottom-1/2 left-1/2 origin-bottom rounded-full', hand.cls)}
          style={{
            height: hand.length,
            width: hand.width,
            transform: `translateX(-50%) rotate(${hand.deg})`,
          }}
        />
      ))}
      <span className="absolute top-1/2 left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
    </span>
  );
}
