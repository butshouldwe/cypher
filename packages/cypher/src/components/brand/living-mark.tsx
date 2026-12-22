import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentPropsWithoutRef,
  type RefObject,
} from 'react';
import { pageFocused, pointerLocal } from 'prop-for-that/plugins';
import { cn } from '@/lib/cn';
import { useLiveProps } from '@/lib/live-props';

export type LivingMarkChannel = 'none' | 'scroll' | 'presence' | 'custom-var';

export interface LivingMarkProps extends ComponentPropsWithoutRef<'svg'> {
  /** CSS length for the mark's height (the glyph keeps its 2:3 box). */
  size?: string | number;
  /**
   * What feeds `--cy-mark-progress` (0-1), the one custom-property contract
   * every effect rides: `scroll` = reading progress on the CSS scroll(root)
   * timeline (no listeners); `presence` = prop-for-that page focus;
   * `custom-var` = the surface sets `--cy-mark-progress` itself; `none` =
   * static. Pick once per instance; the channel is not runtime-switchable.
   */
  channel?: LivingMarkChannel;
  /**
   * The mark is decoration by default (aria-hidden). Set true only when it
   * labels a real control; the dot is the future action seat (D5). An
   * interactive mark needs an accessible name: pass `aria-label` (or
   * `aria-labelledby`); with neither, it falls back to the brand "?" and
   * warns in development.
   */
  interactive?: boolean;
  /**
   * Render as a large, high-impact ambient mark for hero/background use:
   * accent ink, a bold stroke, and a broad glow, sized to 80vmin by default.
   * Always decorative (aria-hidden, never a control) and click-through. Place
   * it in a positioned, overflow-clipped container and let it bleed off an
   * edge. Dial it toward a watermark with --cy-mark-bg-opacity / -bg-ink.
   */
  background?: boolean;
}

/*
 * The curl and the dot are separately addressable; the curl is drawn three
 * times (track = the material, fill = progress, sweep = travelling specular)
 * with pathLength=1 so per-theme dash math is normalized. Effects live in
 * styles.css under [data-theme'] scopes; this component is geometry plus
 * channel wiring only. Design law: the glyph never distorts; effects are
 * material, not morphology.
 *
 * The curl is one continuous stroke: a tucked lower-left terminal, up over a
 * flat-shouldered crown, and a swan-neck that flows into the stem with no
 * elbow. The dot sits low so the mark reads optically centered in its 2:3 box.
 */
const CURL =
  'M 32 50 C 30 27 39 14 51 14 C 66 14 78 26 78 41 C 78 55 68 61 59 66 C 53 70 50 77 50 88 L 50 100';

/** @summary Animates the mark in response to scroll, page focus or a CSS variable. */
export const LivingMark = forwardRef<SVGSVGElement, LivingMarkProps>(
  (
    {
      size,
      channel = 'none',
      interactive = false,
      background = false,
      className,
      style,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      ...props
    },
    ref,
  ) => {
    const localRef = useRef<SVGSVGElement>(null);
    useImperativeHandle(ref, () => localRef.current as SVGSVGElement, []);

    // A background mark is always ambient decoration; only a non-background
    // interactive mark is a real control, and a control needs a name.
    const isControl = interactive && !background;
    const hasName = ariaLabel != null || ariaLabelledby != null;
    const resolvedSize = size ?? (background ? '80vmin' : '4rem');

    useEffect(() => {
      // SAFETY: Vite supplies a boolean DEV at the consumer boundary. The
      // optional chain also handles native ESM without a bundler environment.
      const dev = (import.meta as ImportMeta & { env?: { DEV: boolean } }).env?.DEV;
      if (dev && isControl && !hasName) {
        console.warn(
          'LivingMark: an interactive mark needs an accessible name. Pass `aria-label` (or `aria-labelledby`); falling back to the brand "?".',
        );
      }
    }, [isControl, hasName]);

    // Pointer-proximity effects (candy gloss, gilded inlay) read the local
    // pointer; the binding is element-scoped and viewport-gated, so it costs
    // nothing off-screen and degrades to the CSS fallbacks anywhere else.
    useLiveProps(['pointer-local'], {
      plugins: [pointerLocal],
      ref: localRef as unknown as RefObject<HTMLElement | null>,
    });
    useLiveProps(channel === 'presence' ? ['page-focused'] : [], {
      plugins: [pageFocused],
      global: true,
    });

    return (
      <svg
        ref={localRef}
        viewBox="0 0 100 150"
        data-channel={channel}
        data-variant={background ? 'background' : undefined}
        aria-hidden={isControl ? undefined : true}
        role={isControl ? 'img' : undefined}
        aria-label={isControl ? (hasName ? ariaLabel : '?') : undefined}
        aria-labelledby={isControl ? ariaLabelledby : undefined}
        focusable="false"
        className={cn('cy-living-mark', className)}
        style={{
          ['--cy-mark-size' as string]:
            typeof resolvedSize === 'number' ? `${resolvedSize}px` : resolvedSize,
          ...(channel === 'presence'
            ? { ['--cy-mark-progress' as string]: 'var(--live-page-focused, 1)' }
            : {}),
          ...style,
        }}
        {...props}
      >
        <path className="cy-mark-track" d={CURL} pathLength={1} />
        <path className="cy-mark-fill" d={CURL} pathLength={1} />
        <path className="cy-mark-sweep" d={CURL} pathLength={1} />
        <circle className="cy-mark-halo" cx={50} cy={128} r={10.5} />
        <circle className="cy-mark-dot" cx={50} cy={128} r={10.5} />
      </svg>
    );
  },
);

LivingMark.displayName = 'LivingMark';
