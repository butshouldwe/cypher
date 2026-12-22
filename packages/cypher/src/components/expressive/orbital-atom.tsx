import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

export interface OrbitalAtomProps extends ComponentPropsWithoutRef<'span'> {
  /** Rendered width and height in px (the atom is square). */
  size?: number;
  /** How many electrons ride their own tilted orbit (1 to 3). */
  electrons?: 1 | 2 | 3;
  /** Seconds per orbit lap. */
  speed?: number;
  /** Add a soft accent glow to the nucleus and electrons. */
  glow?: boolean;
  /**
   * Freeze the orbits to a composed still frame, each electron parked at its
   * designed rest phase. This is the same pose reduced motion resolves to, made
   * available on demand for static contexts (print, dense lists, snapshots).
   */
  paused?: boolean;
}

// One ellipse, centered in the 40x40 viewBox; each orbit rotates it into place.
const ELLIPSE = "path('M 3.5 20 A 16.5 6 0 1 0 36.5 20 A 16.5 6 0 1 0 3.5 20')";
// Orbit tilts per electron count; 3 lands the classic symmetric atom (0/60/120).
const TILTS: Record<number, number[]> = { 1: [90], 2: [62, -62], 3: [0, 60, -60] };
// Where each electron parks when motion is off: distinct phases, so the still
// frame reads as a scattered constellation rather than a stack at one point.
const REST: Record<number, number[]> = { 1: [30], 2: [30, 72], 3: [22, 55, 84] };

/*
 * OrbitalAtom is the "many worlds" mark: one nucleus, several electrons riding
 * tilted elliptical orbits. Motion is a single CSS keyframe (cy-orbit) driving
 * offset-distance along a shared motion path, so it is transform/offset only,
 * never layout. Every world re-pigments it through currentColor to --cy-accent,
 * and a few worlds take a distinct signature in styles.css. Decorative by
 * default (aria-hidden); pass aria-label to render it as a labelled logo
 * (role="img"). Reduced motion and the `paused` prop settle the electrons onto
 * their rest phases.
 */
/** @summary Draws a nucleus with particles moving along elliptical paths. */
export const OrbitalAtom = forwardRef<HTMLSpanElement, OrbitalAtomProps>(
  (
    {
      size = 40,
      electrons = 2,
      speed = 3,
      glow = false,
      paused = false,
      className,
      style,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      ...props
    },
    ref,
  ) => {
    // TILTS[2] and REST[2] are literal keys always present on these Records, so the fallback is safe.
    const tilts = TILTS[electrons] ?? TILTS[2]!;
    const rests = REST[electrons] ?? REST[2]!;
    // A name promotes the mark from decoration to a labelled image.
    const labelled = ariaLabel != null || ariaLabelledby != null;
    return (
      <span
        ref={ref}
        data-cy-orbital=""
        data-glow={glow ? '' : undefined}
        data-paused={paused ? '' : undefined}
        aria-hidden={labelled ? undefined : true}
        role={labelled ? 'img' : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        className={cn('inline-flex text-accent', className)}
        style={{ width: size, height: size, ['--cy-orbit-path' as string]: ELLIPSE, ...style }}
        {...props}
      >
        <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" focusable="false">
          {tilts.map((angle, i) => (
            <g key={i} transform={`rotate(${angle} 20 20)`}>
              <ellipse
                className="cy-orbital-ring"
                cx="20"
                cy="20"
                rx="16.5"
                ry="6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                opacity="0.34"
              />
              <circle
                className="cy-orbital-electron"
                r="2"
                fill="currentColor"
                style={{
                  ['--cy-orbit-dur' as string]: `${speed + i * 0.6}s`,
                  ['--cy-orbit-delay' as string]: `${-i * 1.2}s`,
                  ['--cy-orbit-rest' as string]: `${rests[i]}%`,
                }}
              />
            </g>
          ))}
          {/* nucleus: a lit core, a soft aura behind a solid seat */}
          <circle
            className="cy-orbital-aura"
            cx="20"
            cy="20"
            r="4.6"
            fill="currentColor"
            opacity="0.16"
          />
          <circle className="cy-orbital-nucleus" cx="20" cy="20" r="2.8" fill="currentColor" />
        </svg>
      </span>
    );
  },
);

OrbitalAtom.displayName = 'OrbitalAtom';
