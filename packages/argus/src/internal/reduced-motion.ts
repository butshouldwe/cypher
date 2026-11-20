/**
 * Every animated property in the Aperture (VT, FLIP, and the paging
 * crossfade) gates on this. SSR-safe; jsdom's matchMedia stub reports
 * `matches: false` by default (see vitest.setup.ts) — tests opt into the
 * reduced-motion branch by stubbing `matchMedia` to return `matches: true`.
 */
export const prefersReducedMotion = (): boolean =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
