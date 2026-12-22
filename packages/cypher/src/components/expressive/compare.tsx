import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { compare } from './compare.variants';

export interface CompareProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
  before: ReactNode;
  after: ReactNode;
  beforeLabel?: string;
  afterLabel?: string;
  /** Show the Before / After tags. */
  labels?: boolean;
  /** Starting divider position, 0–100. */
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Accessible name for the slider handle. */
  label?: string;
}

const clamp = (value: number) => Math.max(0, Math.min(100, value));

/*
 * Two chevrons pointing along the drag axis: the grip's affordance, drawn in
 * currentColor (the theme accent) so it never depends on a glyph font.
 */
const GripChevrons = (
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M10.5 8 6.5 12l4 4" />
    <path d="M13.5 8l4 4-4 4" />
  </svg>
);

/*
 * Compare: same data, different question. A before/after divider you drag,
 * or drive from the keyboard (the grip is a real slider). Both sides are
 * live DOM stacked on one grid cell; the after side is clipped with a CSS
 * inset, so the content subtrees never reconcile while scrubbing. Purely
 * user-driven motion; nothing animates on its own.
 */
/** @summary Reveals two views side by side with an adjustable divider. */
export function Compare({
  before,
  after,
  beforeLabel = 'Before',
  afterLabel = 'After',
  labels = true,
  defaultValue = 50,
  onValueChange,
  label = 'Comparison',
  className,
  style,
  ...props
}: CompareProps) {
  const slots = compare();
  const rootRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(() => clamp(defaultValue));
  const valueRef = useRef(value);
  const draggingRef = useRef(false);
  const pointerRef = useRef<number | null>(null);
  const changeRef = useRef(onValueChange);
  useLayoutEffect(() => {
    changeRef.current = onValueChange;
  }, [onValueChange]);

  const commit = useCallback((next: number) => {
    const clamped = clamp(Math.round(next));
    if (valueRef.current === clamped) return;
    valueRef.current = clamped;
    setValue(clamped);
    changeRef.current?.(clamped);
  }, []);

  const valueFromPointer = (event: ReactPointerEvent) => {
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return value;
    return ((event.clientX - rect.left) / rect.width) * 100;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    // Ignore extra fingers once a drag owns the divider, so a second touch
    // never yanks it to a new position.
    if (draggingRef.current) return;
    draggingRef.current = true;
    pointerRef.current = event.pointerId;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    commit(valueFromPointer(event));
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (draggingRef.current && event.pointerId === pointerRef.current) {
      commit(valueFromPointer(event));
    }
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== pointerRef.current) return;
    draggingRef.current = false;
    pointerRef.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    const moves: Record<string, number> = {
      ArrowLeft: value - step,
      ArrowDown: value - step,
      ArrowRight: value + step,
      ArrowUp: value + step,
      Home: 0,
      End: 100,
    };
    const next = moves[event.key];
    if (next !== undefined) {
      event.preventDefault();
      commit(next);
    }
  };

  return (
    <div
      ref={rootRef}
      className={cn(slots.root(), className)}
      style={{ '--cmp': `${value}%`, ...style } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      {...props}
    >
      <div className={slots.layer()}>{before}</div>
      <div className={slots.afterLayer()}>{after}</div>
      <div className={slots.divider()} aria-hidden="true" />
      {labels && (
        <>
          <span className={cn(slots.label(), 'left-2')}>{beforeLabel}</span>
          <span className={cn(slots.label(), 'right-2')}>{afterLabel}</span>
        </>
      )}
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${value}% ${beforeLabel.toLowerCase()}`}
        className={slots.handle()}
        onKeyDown={onKeyDown}
      >
        {GripChevrons}
      </div>
    </div>
  );
}
