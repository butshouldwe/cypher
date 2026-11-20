// TODO(token): allow 3px, 3px — component-specific geometry or concrete data has no semantic token equivalent.
import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface BorderBeamProps extends ComponentPropsWithoutRef<'div'> {
  /** Seconds per lap. */
  duration?: number;
  /** Length of the bright segment (0–1 of the perimeter). */
  segment?: number;
  /** Corner radius, px. */
  radius?: number;
}

/*
 * A bright segment travels the frame. Implemented as an SVG rounded-rect
 * with pathLength normalized to 100, an accent-fading gradient stroke, and
 * an animated dash-offset — a clean comet on the border (not a rotating
 * conic blob). Reduced motion holds a printed strong border.
 */
export const BorderBeam = forwardRef<HTMLDivElement, BorderBeamProps>(
  ({ duration = 5, segment = 0.16, radius = 10, className, children, style, ...props }, ref) => {
    const dash = Math.round(segment * 100);
    return (
      <div
        ref={ref}
        className={cn('relative', className)}
        style={{ borderRadius: radius, ...style }}
        {...props}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full overflow-visible motion-reduce:hidden"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient
              id="cy-beam-grad"
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="0"
              x2="100%"
              y2="0"
            >
              <stop offset="0%" stopColor="var(--cy-accent)" stopOpacity="0" />
              <stop offset="50%" stopColor="var(--cy-accent)" stopOpacity="1" />
              <stop offset="100%" stopColor="var(--cy-accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect
            x="1.5"
            y="1.5"
            width="calc(100% - 3px)"
            height="calc(100% - 3px)"
            rx={radius}
            ry={radius}
            fill="none"
            stroke="url(#cy-beam-grad)"
            strokeWidth="2"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${dash} ${100 - dash}`}
            style={{ animation: `cy-beam-travel ${duration}s linear infinite` }}
          />
        </svg>
        {/* the resting border, always visible; the beam rides over it */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] border border-line-strong motion-safe:opacity-60"
        />
        <div className="relative rounded-[inherit]">{children}</div>
      </div>
    );
  },
);

BorderBeam.displayName = 'BorderBeam';
