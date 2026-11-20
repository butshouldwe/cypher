import { forwardRef, useCallback, type MutableRefObject, type Ref } from 'react';
import { renderSlot, type RenderProp } from '../internal/render-slot';
import { useArgusBaseContext } from '../internal/context';

export interface TriggerState {
  selected: boolean;
}

export interface TriggerProps {
  /** Matches an item's `id` — Trigger opens the Viewer on that item. */
  itemId: string;
  className?: string;
  /** Base UI-style render prop — wraps an existing element (e.g. an `<img>`) instead of injecting a wrapper. */
  render?: RenderProp<TriggerState>;
}

export const Trigger = forwardRef<HTMLElement, TriggerProps>(function Trigger(
  { itemId, className, render },
  ref,
) {
  const ctx = useArgusBaseContext('Trigger');
  const index = ctx.items.findIndex((item) => item.id === itemId);
  // Gated on open: activeIndex initializes to 0, so an unopened gallery
  // must not ring item 0's trigger (Fable round, twin-demo capture 01).
  const selected = ctx.open && index !== -1 && index === ctx.activeIndex;

  // The Aperture's anchor source: registers this rendered element under itemId on mount,
  // unregisters on unmount, composed with the consumer's own forwarded ref by renderSlot below.
  const setTriggerRef = useCallback(
    (node: HTMLElement | null) => {
      if (node) ctx.triggerRegistry.set(itemId, node);
      else ctx.triggerRegistry.delete(itemId);
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as MutableRefObject<HTMLElement | null>).current = node;
    },
    [itemId, ref, ctx.triggerRegistry],
  );

  const internalProps: Record<string, unknown> = {
    type: 'button',
    className,
    'aria-haspopup': 'dialog',
    'data-argus-base-trigger': '',
    'data-selected': selected ? '' : undefined,
    onClick: () => {
      if (index !== -1) ctx.openItem(index);
    },
  };

  return renderSlot('button', internalProps, render, { selected }, setTriggerRef as Ref<unknown>);
});
