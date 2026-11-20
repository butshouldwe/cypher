import { useRender, type UseRenderParameters } from '@base-ui/react/use-render';
import type { ComponentPropsWithRef } from 'react';
import { useArgusContext } from '../internal/context';

export interface ArgusCloseProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'className' | 'onClick'
> {
  render?: UseRenderParameters<Record<string, never>, HTMLElement, true>['render'];
  className?: string;
}

export const Close = ({ render, className, ref, ...rest }: ArgusCloseProps) => {
  const { close } = useArgusContext('Close');

  return useRender({
    defaultTagName: 'button',
    render,
    state: {},
    ref,
    props: {
      type: 'button',
      'aria-label': 'Close',
      'data-argus-close': '',
      className,
      onClick: close,
      ...rest,
    },
  });
};
