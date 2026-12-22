import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/*
 * The mark exploration: ten riffs on the cypher circle and the microphone,
 * every one carrying the question. All stroke-built in a 48-box from
 * --cy-ink and --cy-accent only, so every world dresses the
 * same silhouette in its own voice. Static by construction: snapshot-safe.
 */

const INK = 'var(--cy-ink)';
const ACCENT = 'var(--cy-accent)';

/** Closed polar wave (the voice going around) — deterministic path data. */
function polarWavePath(cx: number, cy: number, base: number, amp: number, lobes: number): string {
  const steps = 96;
  const points: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const r = base + amp * Math.sin(lobes * theta);
    const x = (cx + r * Math.cos(theta)).toFixed(2);
    const y = (cy + r * Math.sin(theta)).toFixed(2);
    points.push(`${i === 0 ? 'M' : 'L'}${x},${y}`);
  }
  return points.join(' ') + ' Z';
}

export interface BrandMarkVariant {
  id: string;
  name: string;
  /** One line: what this mark argues. */
  thesis: string;
  art: ReactNode;
}

const stroke = { fill: 'none', stroke: INK, strokeWidth: 3, strokeLinecap: 'round' as const };

/** Arc segment on the r=17 ring, degrees — construction-exact dash geometry. */
function ringArc(startDeg: number, endDeg: number, r = 17): string {
  const point = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return `${(24 + r * Math.cos(rad)).toFixed(2)},${(24 + r * Math.sin(rad)).toFixed(2)}`;
  };
  return `M${point(startDeg)} A${r},${r} 0 0 1 ${point(endDeg)}`;
}

export const brandMarks: BrandMarkVariant[] = [
  {
    id: 'ring-of-voices',
    name: 'Ring of Voices',
    thesis: 'The cypher itself: a circle of turns, one voice lit, the question at center.',
    art: (
      <>
        {/* Six explicit turn-arcs, no dash math: five ink, the lit turn accent.
            Same r, same spans — nothing to drift out of register. */}
        {[-30, 30, 90, 150, 210].map((center) => (
          <path key={center} d={ringArc(center - 17, center + 17)} {...stroke} />
        ))}
        <path
          d={ringArc(-107, -73)}
          fill="none"
          stroke={ACCENT}
          strokeWidth={3.6}
          strokeLinecap="round"
        />
        <circle cx="24" cy="24" r="3.5" fill={ACCENT} />
      </>
    ),
  },
  {
    id: 'open-mic',
    name: 'Open Mic',
    thesis: 'The instrument, honest: a mic waiting, hot light on.',
    art: (
      <>
        <rect x="19" y="8" width="10" height="16" rx="5" {...stroke} />
        <path d="M13,21 a11,11 0 0 0 22,0" {...stroke} />
        <path d="M24,32.5 V39 M17.5,41 H30.5" {...stroke} />
        <circle cx="24" cy="14" r="2.4" fill={ACCENT} />
      </>
    ),
  },
  {
    id: 'the-turn',
    name: 'The Turn',
    thesis: 'The circle opens; the question steps in to take its turn.',
    art: (
      <>
        <path d="M12.5,10.5 A17,17 0 1 0 30.3,9.2" {...stroke} />
        {/* The hook grows exactly out of the rim's open end — a weld, not a graze:
            the question takes its turn FROM the circle. */}
        <path
          d="M12.5,10.5 C18.2,4.3 25,6.8 25,14.3 L25,21"
          fill="none"
          stroke={ACCENT}
          strokeWidth={3.4}
          strokeLinecap="round"
        />
        <circle cx="25" cy="29.5" r="3" fill={ACCENT} />
      </>
    ),
  },
  {
    id: 'signal-ring',
    name: 'Signal Ring',
    thesis: 'One voice, rippling outward until the outermost ring asks.',
    art: (
      <>
        <circle cx="24" cy="24" r="3" fill={ACCENT} />
        <circle
          cx="24"
          cy="24"
          r="9"
          {...stroke}
          strokeDasharray="42.4 14.1"
          transform="rotate(30 24 24)"
        />
        <circle
          cx="24"
          cy="24"
          r="14"
          {...stroke}
          strokeDasharray="66 22"
          transform="rotate(150 24 24)"
        />
        <path
          d="M9.4,15.6 A17,17 0 1 0 38.6,15.6"
          fill="none"
          stroke={INK}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <path
          d="M38.6,15.6 C40.5,11.5 37.5,8 33.8,8.6"
          fill="none"
          stroke={ACCENT}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
      </>
    ),
  },
  {
    id: 'cipher-dial',
    name: 'Cipher Dial',
    thesis: 'The other cypher: a code wheel one click from opening.',
    art: (
      <>
        <circle cx="24" cy="24" r="17.5" fill="none" stroke={INK} strokeWidth={2.6} />
        <circle
          cx="24"
          cy="24"
          r="13.5"
          fill="none"
          stroke={INK}
          strokeWidth={4.2}
          strokeDasharray="2 5.07"
          transform="rotate(-4 24 24)"
        />
        <path
          d="M24,3.5 V9.5"
          stroke={ACCENT}
          strokeWidth={3.4}
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="24" cy="24" r="6.5" {...stroke} />
        <circle cx="24" cy="24" r="2.2" fill={ACCENT} />
      </>
    ),
  },
  {
    id: 'mic-drop',
    name: 'Mic Drop',
    thesis: 'The question so good the dot is the dropped mic.',
    art: (
      <>
        <path
          d="M14,16 C14,7.5 34,7.5 34,16 C34,22.5 25,21.5 25,29"
          fill="none"
          stroke={INK}
          strokeWidth={3.6}
          strokeLinecap="round"
        />
        <rect
          x="21.8"
          y="34.5"
          width="6.4"
          height="9"
          rx="3.2"
          fill={ACCENT}
          transform="rotate(22 25 39)"
        />
      </>
    ),
  },
  {
    id: 'the-huddle',
    name: 'The Huddle',
    thesis: 'Five in the round; the question holds the middle.',
    art: (
      <>
        {[90, 162, 234, 306, 18].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <circle
              key={deg}
              cx={(24 + 16.5 * Math.cos(rad)).toFixed(2)}
              cy={(24 + 16.5 * Math.sin(rad)).toFixed(2)}
              r="2.7"
              fill={INK}
            />
          );
        })}
        <path
          d="M19.5,20.5 C19.5,15.5 29,15.5 29,20.5 C29,24 24.5,23.2 24.5,27"
          fill="none"
          stroke={ACCENT}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <circle cx="24.5" cy="31.5" r="2.1" fill={ACCENT} />
      </>
    ),
  },
  {
    id: 'waveform-o',
    name: 'Waveform O',
    thesis: 'The circle drawn by the voice itself.',
    art: (
      <>
        <path
          d={polarWavePath(24, 24, 15.5, 1.9, 9)}
          fill="none"
          stroke={INK}
          strokeWidth={2.8}
          strokeLinejoin="round"
        />
        <circle cx="24" cy="24" r="3.2" fill={ACCENT} />
      </>
    ),
  },
  {
    id: 'question-in-the-round',
    name: 'Question in the Round',
    thesis: 'The whole circle is one question mark, bent to hold the room.',
    art: (
      <>
        <path
          d="M10.2,32 A16,16 0 1 1 33,37.2 C28.5,40.5 24,38.5 24,33.5 L24,30"
          fill="none"
          stroke={INK}
          strokeWidth={3.6}
          strokeLinecap="round"
        />
        {/* Dot hangs clear below-left of the hook's descender. */}
        <circle cx="21.6" cy="43.2" r="3" fill={ACCENT} />
      </>
    ),
  },
  {
    id: 'the-stand',
    name: 'The Stand',
    thesis: 'The stage before the show: a mic stand, floor to voice.',
    art: (
      <>
        <circle cx="24" cy="13" r="6.5" {...stroke} />
        <path d="M24,19.5 V35.5 M24,35.5 L16.5,43 M24,35.5 L31.5,43" {...stroke} />
        <circle cx="24" cy="13" r="2.3" fill={ACCENT} />
      </>
    ),
  },
];

export interface BrandMarkProps extends Omit<ComponentPropsWithoutRef<'svg'>, 'children'> {
  variant: string;
  /** Rendered size in px (square). */
  size?: number;
  /** Accessible name; omit for decorative use. */
  label?: string;
}

/**
 * One mark from the exploration, dressed by the live theme's tokens.
 * @summary Draws a selected brand mark in the current theme.
 */
export const BrandMark = forwardRef<SVGSVGElement, BrandMarkProps>(
  ({ variant, size = 48, label, className, ...props }, ref) => {
    const mark = brandMarks.find((entry) => entry.id === variant) ?? brandMarks[0];
    if (!mark) return null;
    return (
      <svg
        ref={ref}
        viewBox="0 0 48 48"
        width={size}
        height={size}
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        className={cn('shrink-0', className)}
        {...props}
      >
        {mark.art}
      </svg>
    );
  },
);

BrandMark.displayName = 'BrandMark';
