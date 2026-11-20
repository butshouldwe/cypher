import { useEffect, type RefObject } from 'react';
import { isRegistered, propsFor, register, type Source } from 'prop-for-that';

/*
 * Bind prop-for-that sources for a component's lifetime. Ensures plugin
 * sources are registered (idempotent), attaches on mount, disposes on
 * unmount. Element sources bind to `ref`; pass `global: true` for
 * root-scoped sources (pointer, scroll-velocity, network, …). Binding is
 * best-effort: an environment a source can't survive in (jsdom, old
 * engines) must degrade to the CSS fallback values, never crash.
 */
export function useLiveProps(
  keys: string[],
  options: {
    plugins?: Source[];
    ref?: RefObject<HTMLElement | null>;
    global?: boolean;
  } = {},
) {
  const { plugins, ref, global = false } = options;
  useEffect(() => {
    try {
      for (const plugin of plugins ?? []) {
        if (!isRegistered(plugin.key)) register(plugin);
      }
      if (global) return propsFor(keys);
      const element = ref?.current;
      if (!element) return;
      return propsFor(element, keys);
    } catch {
      return;
    }
    // keys/plugins are stable per call site by convention
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [global, ref]);
}
