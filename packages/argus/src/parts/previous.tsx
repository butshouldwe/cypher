import { useRender, type UseRenderParameters } from '@base-ui/react/use-render';
import type { ComponentPropsWithRef } from 'react';
import { useArgusContext } from '../internal/context';

export interface ArgusPreviousProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'className' | 'onClick'
> {
  render?: UseRenderParameters<Record<string, never>, HTMLElement, true>['render'];
  className?: string;
}

export const Previous = ({ render, className, ref, disabled, ...rest }: ArgusPreviousProps) => {
  const { previous, loop, activeIndex } = useArgusContext('Previous');

  return useRender({
    defaultTagName: 'button',
    render,
    state: {},
    ref,
    props: {
      type: 'button',
      'aria-label': 'Previous item',
      'data-argus-previous': '',
      className,
      disabled: disabled ?? (!loop && activeIndex <= 0),
      onClick: previous,
      ...rest,
    },
  });
};
