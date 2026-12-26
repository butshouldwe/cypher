import { useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface BloomMenuItem {
  id: string;
  label: string;
  icon: ReactNode;
  onSelect?: () => void;
}

export interface BloomMenuProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  items: BloomMenuItem[];
  /** Radius of the bloom, px. */
  radius?: number;
  triggerLabel?: string;
}

/**
 * Radial quick-actions: options bloom from the trigger on a staggered
 * arc. Pure CSS transitions on custom-property positions; collapses to
 * an instant toggle under reduced motion. Keyboard users get a plain
 * focus order.
 */
export function BloomMenu({
  items,
  radius = 84,
  triggerLabel = 'Actions',
  className,
  ...props
}: BloomMenuProps) {
  const [open, setOpen] = useState(false);
  const arc = Math.PI * 0.9;
  const start = Math.PI * 1.05;
  return (
    <div className={cn('relative isolate inline-flex', className)} {...props}>
      <button
        type="button"
        aria-expanded={open}
        aria-label={triggerLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'relative z-[1] inline-flex size-12 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-paper-raised shadow-card',
          'font-mono text-[1rem] text-ink transition-transform duration-[var(--cy-dur-base)] ease-settle',
          open && 'rotate-45',
          'motion-reduce:transition-none',
        )}
      >
        +
      </button>
      {items.map((item, index) => {
        const angle = start + (arc * index) / Math.max(1, items.length - 1);
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        return (
          <button
            key={item.id}
            type="button"
            title={item.label}
            aria-label={item.label}
            tabIndex={open ? 0 : -1}
            aria-hidden={!open}
            onClick={() => {
              item.onSelect?.();
              setOpen(false);
            }}
            style={{
              transform: open ? `translate(${x}px, ${y}px)` : 'translate(0,0)',
              transitionDelay: open ? `${index * 40}ms` : `${(items.length - index) * 25}ms`,
            }}
            className={cn(
              'absolute top-1/2 left-1/2 -mt-4.5 -ml-4.5 inline-flex size-9 items-center justify-center',
              'cursor-pointer rounded-full border border-line-strong bg-paper-raised shadow-card',
              'text-[0.85rem] text-ink-soft transition-[transform,opacity] duration-[var(--cy-dur-base)] ease-settle',
              'hover:border-accent hover:text-accent',
              open ? 'opacity-100' : 'pointer-events-none opacity-0',
              'motion-reduce:transition-none',
            )}
          >
            {item.icon}
          </button>
        );
      })}
    </div>
  );
}

BloomMenu.displayName = 'BloomMenu';
