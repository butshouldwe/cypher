import { cloneElement, createElement, isValidElement, type ReactElement, type Ref } from 'react';

/**
 * argus-base's only "framework" — a hand-rolled Base UI-style `render` prop, not `useRender`.
 * A part is either a plain element (a static override) or a function of (computed props, state)
 * returning one (a dynamic override, e.g. wrapping an existing `<img>`).
 */
export type RenderProp<State> =
  | ReactElement<Record<string, unknown>>
  | ((props: Record<string, unknown>, state: State) => ReactElement<Record<string, unknown>>);

function composeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref && 'current' in ref) (ref as { current: T | null }).current = node;
    }
  };
}

/**
 * Renders `defaultTag` with `internalProps`, unless `render` supplies an element/function — in
 * which case the consumer's element wins: its props override internal ones, `className`
 * concatenates, refs compose, and its `onClick` runs before the internal one (which is skipped
 * if the consumer calls `preventDefault()`).
 */
export function renderSlot<State>(
  defaultTag: string,
  internalProps: Record<string, unknown>,
  render: RenderProp<State> | undefined,
  state: State,
  ref: Ref<unknown>,
): ReactElement {
  if (render === undefined) {
    return createElement(defaultTag, { ...internalProps, ref });
  }

  const consumerElement = typeof render === 'function' ? render(internalProps, state) : render;
  if (!isValidElement<Record<string, unknown>>(consumerElement)) {
    throw new Error('argus-base: render prop must return a valid element');
  }
  const consumerProps = consumerElement.props;
  const finalProps: Record<string, unknown> = { ...internalProps, ...consumerProps };

  const classNames = [internalProps['className'], consumerProps['className']].filter(Boolean);
  if (classNames.length > 0) finalProps['className'] = classNames.join(' ');

  const internalOnClick = internalProps['onClick'] as ((event: unknown) => void) | undefined;
  const consumerOnClick = consumerProps['onClick'] as
    | ((event: { defaultPrevented?: boolean }) => void)
    | undefined;
  if (internalOnClick) {
    finalProps['onClick'] = (event: { defaultPrevented?: boolean }) => {
      consumerOnClick?.(event);
      if (!event?.defaultPrevented) internalOnClick(event);
    };
  }

  const consumerRef = (consumerElement as unknown as { ref?: Ref<unknown> }).ref;
  finalProps['ref'] = composeRefs(ref, consumerRef);

  return cloneElement(consumerElement, finalProps);
}
