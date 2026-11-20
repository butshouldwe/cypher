import { useRender, type UseRenderParameters } from '@base-ui/react/use-render';
import { useCallback, type ComponentPropsWithRef, type MouseEvent, type Ref } from 'react';
import { useArgusContext } from '../internal/context';

export interface ArgusTriggerProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'className' | 'ref'
> {
  itemId: string;
  render?: UseRenderParameters<Record<string, never>, HTMLElement, true>['render'];
  className?: string;
  /** The rendered element is generically `HTMLElement` — `render` can swap the
   *  default `<button>` for any tag. */
  ref?: Ref<HTMLElement>;
}

/**
 * The transition anchor the Aperture measures from — data-argus-trigger is
 * a styling hook only; the registry (instance-scoped, on context) is the
 * lookup. Registers its rendered element under itemId on mount, unregisters
 * on unmount, composed with the consumer's own ref.
 */
export const Trigger = ({
  itemId,
  render,
  className,
  onClick,
  ref,
  ...rest
}: ArgusTriggerProps) => {
  const { activeId, openItem, triggerRegistry } = useArgusContext('Trigger');

  const setTriggerRef = useCallback(
    (node: HTMLElement | null) => {
      if (node) triggerRegistry.set(itemId, node);
      else triggerRegistry.delete(itemId);
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [itemId, ref, triggerRegistry],
  );

  return useRender({
    defaultTagName: 'button',
    render,
    state: {},
    ref: setTriggerRef,
    props: {
      type: 'button',
      'aria-haspopup': 'dialog',
      'data-argus-trigger': itemId,
      'data-selected': itemId === activeId ? '' : undefined,
      className,
      onClick: (event: MouseEvent<HTMLElement>) => {
        onClick?.(event as never);
        // Base UI convention: a consumer preventDefault suppresses the action.
        if (!event.defaultPrevented) openItem(itemId);
      },
      ...rest,
    },
  });
};
