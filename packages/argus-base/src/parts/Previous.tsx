import { forwardRef } from 'react';
import { renderSlot, type RenderProp } from '../internal/render-slot';
import { useArgusBaseContext } from '../internal/context';

export interface PreviousState {
  disabled: boolean;
}

export interface PreviousProps {
  className?: string;
  render?: RenderProp<PreviousState>;
}

/** Disabled at the first item only when `loop` is off — with `loop` on (the default) it wraps. */
export const Previous = forwardRef<HTMLElement, PreviousProps>(function Previous(
  { className, render },
  ref,
) {
  const ctx = useArgusBaseContext('Previous');
  const disabled = !ctx.canGoPrevious;

  const internalProps: Record<string, unknown> = {
    type: 'button',
    className,
    disabled,
    'aria-label': 'Previous',
    'data-argus-base-previous': '',
    onClick: () => ctx.previous(),
  };

  return renderSlot('button', internalProps, render, { disabled }, ref);
});
