// TODO(token): allow 24px, 1px — component-specific geometry or concrete data has no semantic token equivalent.
import { createElement, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface LampHeadingProps extends ComponentPropsWithoutRef<'div'> {
  children: ReactNode;
  /** Heading level for the real element underneath the light. */
  level?: 1 | 2 | 3;
  /** Small mono kicker above the lamp line. */
  eyebrow?: string;
}

/*
 * LampHeading — one dramatic section header: a lit filament line with a
 * cone of light falling onto the heading. The Architect theme's
 * operations-room voice, spoken in tokens (accent + accent-soft washes).
 * The only motion is a slow breathe on the glow, cut under reduced motion.
 * The heading itself is a real h1–h3.
 */
export function LampHeading({
  children,
  level = 2,
  eyebrow,
  className,
  ...props
}: LampHeadingProps) {
  return (
    <div
      className={cn('relative flex flex-col items-center px-6 pt-10 text-center', className)}
      {...props}
    >
      {eyebrow ? (
        <span className="mb-4 font-mono text-[length:var(--cy-type-label-size)] tracking-[var(--cy-type-label-tracking)] text-ink-muted uppercase">
          {eyebrow}
        </span>
      ) : null}
      <div aria-hidden="true" className="relative h-px w-full max-w-md">
        {/* filament */}
        <div className="absolute inset-0 bg-accent motion-safe:animate-[cy-lamp-breathe_6s_ease-in-out_infinite] [box-shadow:0_0_24px_1px_var(--cy-accent)]" />
        {/* cone of light falling downward */}
        <div
          className="absolute left-1/2 top-0 h-40 w-[130%] -translate-x-1/2 opacity-70 blur-2xl motion-safe:animate-[cy-lamp-breathe_6s_ease-in-out_infinite]"
          style={{
            background:
              'linear-gradient(to bottom, color-mix(in srgb, var(--cy-accent) 28%, transparent), transparent 70%)',
            clipPath: 'polygon(38% 0, 62% 0, 100% 100%, 0 100%)',
          }}
        />
      </div>
      {createElement(
        `h${level}`,
        {
          className:
            'relative mt-8 max-w-[var(--cy-measure)] font-display text-[length:var(--cy-type-headline-size)] leading-[var(--cy-type-headline-leading)] tracking-[var(--cy-type-headline-tracking)] text-ink',
        },
        children,
      )}
    </div>
  );
}
