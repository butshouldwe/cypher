// TODO(token): allow 1px — component-specific geometry or concrete data has no semantic token equivalent.
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { chartColor } from './chart-color-scale';

export interface ChartLegendItem {
  label: ReactNode;
  color?: string;
  /** Dim this series (interactive legends). */
  muted?: boolean;
}

export interface ChartLegendProps extends ComponentPropsWithoutRef<'div'> {
  items: ChartLegendItem[];
  onItemClick?: (index: number) => void;
}

/**
 * Swatch row beneath the plate; clickable when a handler is given.
 * @summary Connects series labels to colors and optionally handles selection.
 */
export const ChartLegend = forwardRef<HTMLDivElement, ChartLegendProps>(
  ({ items, onItemClick, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex flex-wrap items-center gap-x-5 gap-y-1.5', className)}
      {...props}
    >
      {items.map((item, index) => {
        const swatch = (
          <>
            <span
              aria-hidden="true"
              className="inline-block size-2.5 rounded-[1px]"
              style={{ background: item.color ?? chartColor(index) }}
            />
            <span className="font-mono text-[0.66rem] tracking-[0.08em] text-ink-muted uppercase">
              {item.label}
            </span>
          </>
        );
        return onItemClick ? (
          <button
            key={index}
            type="button"
            aria-pressed={!item.muted}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0',
              'transition-opacity duration-[var(--cy-dur-fast)] ease-cy',
              item.muted && 'opacity-40',
            )}
            onClick={() => onItemClick(index)}
          >
            {swatch}
          </button>
        ) : (
          <span
            key={index}
            className={cn('inline-flex items-center gap-1.5', item.muted && 'opacity-40')}
          >
            {swatch}
          </span>
        );
      })}
    </div>
  ),
);

ChartLegend.displayName = 'ChartLegend';
