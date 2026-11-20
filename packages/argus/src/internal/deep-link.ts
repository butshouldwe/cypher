import type { ArgusItem } from '../types';

/** SSR-safe ?param=<id> read — Root seeds its uncontrolled state with this. */
export const readDeepLink = (param: string | undefined, items: ArgusItem[]): string | null => {
  if (!param || typeof window === 'undefined') return null;
  try {
    const id = new URLSearchParams(window.location.search).get(param);
    return id && items.some((item) => item.id === id) ? id : null;
  } catch {
    return null;
  }
};

/** Keep ?param=<id> truthful while open, gone when closed. */
export const writeDeepLink = (param: string | undefined, id: string | null): void => {
  if (!param || typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set(param, id);
    else url.searchParams.delete(param);
    window.history.replaceState(window.history.state, '', url);
  } catch {
    // URL not writable (about:blank frames) — Argus still works
  }
};
