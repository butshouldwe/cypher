import { Slider as BaseSlider } from '@base-ui/react/slider';
import { Fragment, forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { slider } from './slider.variants';

/** A graduation on the slider's printed scale: a bare value, or a value with a label. */
export type SliderMark = number | { value: number; label?: ReactNode };

export interface SliderProps extends ComponentPropsWithoutRef<typeof BaseSlider.Root> {
  /**
   * Accessible name for the thumb(s), preferred over `aria-label`. Base UI
   * hangs a Root `aria-label` on the wrapping group, never on the focusable
   * inputs, so the name has to be set on the thumbs directly. Range thumbs are
   * suffixed " 1" / " 2" so each thumb has a unique name.
   */
  label?: string;
  /**
   * A printed graduation scale beneath the rail. `true` derives a tick at each
   * `step`; an array places explicit ticks, each optionally labelled. Purely
   * visual: the thumb still announces its own (optionally `format`ted) value,
   * so the scale is `aria-hidden`.
   */
  marks?: boolean | ReadonlyArray<SliderMark>;
}

interface ResolvedMark {
  value: number;
  label?: ReactNode;
  pct: number;
}

/** Resolve the `marks` prop to positioned ticks; empty when there is nothing to draw. */
function resolveMarks(
  marks: SliderProps['marks'],
  min: number,
  max: number,
  step: number,
): ResolvedMark[] {
  if (!marks || max <= min) return [];
  const span = max - min;
  const toPct = (value: number) => ((Math.min(Math.max(value, min), max) - min) / span) * 100;
  if (marks === true) {
    const count = step > 0 ? Math.floor(span / step) : 0;
    // A tick per step, but never a picket fence: a fine step draws no auto scale.
    if (count < 1 || count > 40) return [];
    return Array.from({ length: count + 1 }, (_, i) => {
      const value = min + i * step;
      return { value, pct: toPct(value) };
    });
  }
  return marks.map((mark) =>
    typeof mark === 'number'
      ? { value: mark, pct: toPct(mark) }
      : { value: mark.value, label: mark.label, pct: toPct(mark.value) },
  );
}

/**
 * A calibrated control: a single value or a range (array value), drawn as a
 * printed rail with accent ink and a distinctive index thumb. The thumb takes
 * the theme's own control shape (a circle in Core, a chamfered key in Architect
 * and CRT-Rain) and carries a centered caliper hairline. Rest reads as a lift,
 * hover and drag bloom an accent halo, keyboard focus draws the theme's
 * `--cy-focus-ring`, and every motion holds still under reduced motion.
 *
 * Pass `label` (or `aria-label`) to name the thumb(s); pass `format` to have
 * screen readers announce a formatted `aria-valuetext`; pass `marks` to print a
 * graduation scale. Mobile-first: the drag surface clears the 44px touch floor
 * while the rail stays slim.
 * @summary Selects a value or range by moving handles along a track.
 */
export const Slider = forwardRef<HTMLDivElement, SliderProps>(
  ({ className, label, marks, ...props }, ref) => {
    const slots = slider();
    const value = props.value ?? props.defaultValue;
    const thumbCount = Array.isArray(value) ? value.length : 1;
    // Accessible name: `label` wins, then `aria-label`. Range thumbs are
    // numbered so each focusable input has a unique name.
    const name = label ?? props['aria-label'] ?? undefined;
    const getThumbLabel =
      name == null
        ? undefined
        : (index: number) => (thumbCount > 1 ? `${name} ${index + 1}` : name);
    const resolvedMarks = resolveMarks(marks, props.min ?? 0, props.max ?? 100, props.step ?? 1);

    return (
      <BaseSlider.Root ref={ref} className={cn(slots.root(), className)} {...props}>
        <BaseSlider.Control className={slots.control()}>
          <BaseSlider.Track className={slots.track()}>
            <BaseSlider.Indicator className={slots.indicator()} />
            {Array.from({ length: thumbCount }).map((_, index) => (
              <BaseSlider.Thumb
                key={index}
                index={index}
                className={slots.thumb()}
                getAriaLabel={getThumbLabel}
              />
            ))}
          </BaseSlider.Track>
        </BaseSlider.Control>
        {resolvedMarks.length > 0 && (
          <div className={slots.marks()} aria-hidden="true">
            {resolvedMarks.map((mark) => {
              const align = mark.pct <= 0 ? 'start' : mark.pct >= 100 ? 'end' : 'center';
              return (
                <Fragment key={mark.value}>
                  <span className={slots.tick()} style={{ left: `${mark.pct}%` }} />
                  {mark.label != null && (
                    <span className={slots.markLabel({ align })} style={{ left: `${mark.pct}%` }}>
                      {mark.label}
                    </span>
                  )}
                </Fragment>
              );
            })}
          </div>
        )}
      </BaseSlider.Root>
    );
  },
);

Slider.displayName = 'Slider';
