/**
 * SSR-safe `?<param>=<id>` read/write for Root's optional `urlParam` deep link. The read seeds
 * uncontrolled initial state at mount; the write keeps the URL truthful afterward — present while
 * open, gone once closed — via `history.replaceState` (never a new history entry).
 */

/** Index of the item whose `id` matches `?param=` in the current URL, or `-1` when the param is
 *  unset, absent, points at no known item, or there is no `window` to read from (SSR). */
export function readDeepLinkIndex(param: string | undefined, itemIds: readonly string[]): number {
  if (!param || typeof window === 'undefined') return -1;
  let value: string | null;
  try {
    value = new URLSearchParams(window.location.search).get(param);
  } catch {
    return -1;
  }
  if (!value) return -1;
  return itemIds.indexOf(value);
}

/** Keeps `?param=<id>` in sync with the open item: present while open, removed once closed.
 *  Silently no-ops if `window`/`history` aren't writable (SSR, sandboxed frames). */
export function writeDeepLink(param: string | undefined, id: string | null): void {
  if (!param || typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set(param, id);
    else url.searchParams.delete(param);
    window.history.replaceState(window.history.state, '', url);
  } catch {
    // URL not writable (e.g. about:blank / sandboxed frames) — argus-base still works.
  }
}
