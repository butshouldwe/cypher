import { forwardRef } from 'react';
import { renderSlot, type RenderProp } from '../internal/render-slot';
import { useArgusBaseContext } from '../internal/context';

export interface NextState {
  disabled: boolean;
}

export interface NextProps {
  className?: string;
  render?: RenderProp<NextState>;
}

/** Disabled at the last item only when `loop` is off — with `loop` on (the default) it wraps. */
export const Next = forwardRef<HTMLElement, NextProps>(function Next({ className, render }, ref) {
  const ctx = useArgusBaseContext('Next');
  const disabled = !ctx.canGoNext;

  const internalProps: Record<string, unknown> = {
    type: 'button',
    className,
    disabled,
    'aria-label': 'Next',
    'data-argus-base-next': '',
    onClick: () => ctx.next(),
  };

  return renderSlot('button', internalProps, render, { disabled }, ref);
});
