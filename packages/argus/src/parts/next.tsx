import { useRender, type UseRenderParameters } from '@base-ui/react/use-render';
import type { ComponentPropsWithRef } from 'react';
import { useArgusContext } from '../internal/context';

export interface ArgusNextProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'className' | 'onClick'
> {
  render?: UseRenderParameters<Record<string, never>, HTMLElement, true>['render'];
  className?: string;
}

export const Next = ({ render, className, ref, disabled, ...rest }: ArgusNextProps) => {
  const { next, loop, activeIndex, items } = useArgusContext('Next');

  return useRender({
    defaultTagName: 'button',
    render,
    state: {},
    ref,
    props: {
      type: 'button',
      'aria-label': 'Next item',
      'data-argus-next': '',
      className,
      disabled: disabled ?? (!loop && activeIndex >= items.length - 1),
      onClick: next,
      ...rest,
    },
  });
};
