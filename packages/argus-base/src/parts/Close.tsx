import { forwardRef } from 'react';
import { renderSlot, type RenderProp } from '../internal/render-slot';
import { useArgusBaseContext } from '../internal/context';

export interface CloseProps {
  className?: string;
  render?: RenderProp<Record<string, never>>;
}

export const Close = forwardRef<HTMLElement, CloseProps>(function Close(
  { className, render },
  ref,
) {
  const ctx = useArgusBaseContext('Close');

  const internalProps: Record<string, unknown> = {
    type: 'button',
    className,
    'aria-label': 'Close',
    'data-argus-base-close': '',
    onClick: () => ctx.close(),
  };

  return renderSlot('button', internalProps, render, {}, ref);
});
