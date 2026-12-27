import { forwardRef, useId, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type PlaygroundValue = number | boolean | string;

export type PlaygroundControl =
  | {
      kind: 'range';
      id: string;
      label: string;
      min: number;
      max: number;
      step?: number;
      defaultValue: number;
      /** Value readout formatting, e.g. v => `${v}px`. */
      format?: (value: number) => string;
    }
  | { kind: 'toggle'; id: string; label: string; defaultValue?: boolean }
  | {
      kind: 'select';
      id: string;
      label: string;
      options: { value: string; label: string }[];
      defaultValue?: string;
    };

export interface PlaygroundProps extends Omit<
  ComponentPropsWithoutRef<'section'>,
  'children' | 'title'
> {
  /** What the reader is exploring. */
  title?: ReactNode;
  controls: PlaygroundControl[];
  /** The live demo, re-rendered with the current control values. */
  children: (values: Record<string, PlaygroundValue>) => ReactNode;
}

function defaults(controls: PlaygroundControl[]): Record<string, PlaygroundValue> {
  const values: Record<string, PlaygroundValue> = {};
  for (const control of controls) {
    values[control.id] =
      control.kind === 'toggle'
        ? (control.defaultValue ?? false)
        : control.kind === 'select'
          ? (control.defaultValue ?? control.options[0]?.value ?? '')
          : control.defaultValue;
  }
  return values;
}

/*
 * The explorable: readers manipulate the concept instead of reading about
 * it. Typed controls (range / toggle / select) drive a render-prop stage;
 * everything is native inputs under plate chrome, so the keyboard and
 * screen-reader story is the platform's own.
 */
export const Playground = forwardRef<HTMLElement, PlaygroundProps>(
  ({ title, controls, children, className, ...props }, ref) => {
    const [values, setValues] = useState(() => defaults(controls));
    const baseId = useId();
    const set = (id: string, value: PlaygroundValue) =>
      setValues((current) => ({ ...current, [id]: value }));

    return (
      <section
        ref={ref}
        className={cn('my-7 overflow-hidden rounded-surface border border-line-strong', className)}
        {...props}
      >
        <div className="flex items-baseline justify-between gap-4 border-b border-line bg-paper-raised px-4 py-2.5">
          <span className="font-mono text-[0.6rem] font-medium tracking-[0.16em] text-accent uppercase">
            Explore
          </span>
          {title && (
            <span className="text-[length:var(--cy-type-compact-size,0.85rem)] leading-[var(--cy-type-compact-leading,inherit)] text-ink-muted">
              {title}
            </span>
          )}
        </div>
        <div className="bg-canvas p-5">{children(values)}</div>
        <div className="flex flex-wrap gap-x-7 gap-y-3 border-t border-line bg-paper-raised px-4 py-3">
          {controls.map((control) => {
            const inputId = `${baseId}-${control.id}`;
            if (control.kind === 'range') {
              const value = values[control.id] as number;
              return (
                <label key={control.id} htmlFor={inputId} className="flex items-center gap-2.5">
                  <span className="font-mono text-[0.62rem] tracking-[0.08em] text-ink-muted uppercase">
                    {control.label}
                  </span>
                  <input
                    id={inputId}
                    type="range"
                    min={control.min}
                    max={control.max}
                    step={control.step ?? 1}
                    value={value}
                    onChange={(event) => set(control.id, Number(event.target.value))}
                    className="w-32 accent-[var(--cy-accent)]"
                  />
                  <output
                    htmlFor={inputId}
                    className="min-w-10 font-mono text-[0.68rem] text-ink tabular-nums"
                  >
                    {control.format ? control.format(value) : value}
                  </output>
                </label>
              );
            }
            if (control.kind === 'toggle') {
              return (
                <label
                  key={control.id}
                  htmlFor={inputId}
                  className="flex cursor-pointer items-center gap-2"
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={values[control.id] as boolean}
                    onChange={(event) => set(control.id, event.target.checked)}
                    className="size-3.5 accent-[var(--cy-accent)]"
                  />
                  <span className="font-mono text-[0.62rem] tracking-[0.08em] text-ink-muted uppercase">
                    {control.label}
                  </span>
                </label>
              );
            }
            return (
              <label key={control.id} htmlFor={inputId} className="flex items-center gap-2">
                <span className="font-mono text-[0.62rem] tracking-[0.08em] text-ink-muted uppercase">
                  {control.label}
                </span>
                <select
                  id={inputId}
                  value={values[control.id] as string}
                  onChange={(event) => set(control.id, event.target.value)}
                  className="rounded-control border border-line-strong bg-paper px-2 py-1 font-mono text-[0.72rem] text-ink"
                >
                  {control.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>
      </section>
    );
  },
);
Playground.displayName = 'Playground';
