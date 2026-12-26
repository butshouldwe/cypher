import { type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface OrbitCloudProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The constellation — tags, icons, small chips. */
  items: ReactNode[];
  /** Something to orbit around (a wordmark, the ? sign). */
  center?: ReactNode;
  /** Orbit ring count; items distribute round-robin. */
  rings?: number;
  /** Seconds per revolution of the outermost ring. */
  speed?: number;
  /** Diameter, px. */
  size?: number;
}

/*
 * OrbitCloud — the many-worlds constellation: items ride slow orbit rings
 * around a center, alternating direction per ring. Rings rotate on the
 * compositor (cy-beam); each item counter-rotates so it stays upright —
 * the static placement angle is cancelled with the independent `rotate`
 * property, the ring's spin with a reversed animation (2D rotations
 * commute). Items are a real list; reduced motion holds the constellation
 * still.
 */
/** @summary Arranges items on rotating rings around a central element. */
export function OrbitCloud({
  items,
  center,
  rings = 3,
  speed = 40,
  size = 340,
  className,
  style,
  ...props
}: OrbitCloudProps) {
  const ringCount = Math.max(1, rings);
  const buckets: ReactNode[][] = Array.from({ length: ringCount }, () => []);
  // i % ringCount is always 0..ringCount-1, and buckets has exactly ringCount entries.
  items.forEach((item, i) => buckets[i % ringCount]!.push(item));

  return (
    <div
      className={cn('relative isolate', className)}
      style={{ width: size, height: size, ...style }}
      {...props}
    >
      {center ? (
        <div className="absolute inset-0 z-10 grid place-items-center">{center}</div>
      ) : null}
      {buckets.map((ringItems, ringIndex) => {
        const radius = (size / 2) * ((ringIndex + 1) / ringCount) - 18;
        const duration = speed * (0.55 + (0.45 * (ringIndex + 1)) / ringCount);
        const reverse = ringIndex % 2 === 1;
        return (
          <div key={ringIndex} className="absolute inset-0">
            {/* the drawn orbit */}
            <div
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line"
              style={{ width: radius * 2, height: radius * 2 }}
            />
            <ul
              className={cn(
                'absolute inset-0 m-0 list-none p-0 will-change-transform',
                'animate-[cy-beam_var(--orbit-dur)_linear_infinite]',
                reverse && '[animation-direction:reverse]',
                'motion-reduce:animate-none',
              )}
              style={{ '--orbit-dur': `${duration}s` } as CSSProperties}
            >
              {ringItems.map((item, itemIndex) => {
                const angle = (360 / ringItems.length) * itemIndex;
                return (
                  <li
                    key={itemIndex}
                    className="absolute top-1/2 left-1/2"
                    style={{
                      // centering lives HERE: the span's transform is owned by
                      // its counter-spin animation and would clobber a translate
                      transform: `rotate(${angle}deg) translateX(${radius}px) translate(-50%, -50%)`,
                    }}
                  >
                    {/* stay upright: the reversed animation cancels the ring's
                        spin; the independent rotate property cancels the
                        placement angle (2D rotations commute) */}
                    <span
                      className={cn(
                        'block',
                        'animate-[cy-beam_var(--orbit-dur)_linear_infinite]',
                        !reverse && '[animation-direction:reverse]',
                        'motion-reduce:animate-none',
                      )}
                      style={{ rotate: `${-angle}deg` } as CSSProperties}
                    >
                      {item}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
