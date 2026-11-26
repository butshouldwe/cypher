import { createHash } from 'node:crypto';

export function canAffectPreview(file) {
  if (/\.(?:test|spec|types|d)\.[cm]?tsx?$/.test(file) || /\.mdx?$/.test(file)) return false;
  return /^(?:packages\/|apps\/docs\/(?:\.storybook\/|public\/|src\/|package\.json$|tsconfig\.json$)|package\.json$|pnpm-(?:lock|workspace)\.yaml$)/.test(
    file,
  );
}

export function baseCacheKey(base, chromium, fonts) {
  // Bump the capture revision whenever screenshot settings or stabilization change.
  return createHash('sha256')
    .update(JSON.stringify([1, base, chromium, fonts]))
    .digest('hex');
}

export function selectCaptures(base, head, affected) {
  return [...new Set([...Object.keys(base), ...Object.keys(head)])]
    .filter((id) => !affected || affected.includes(id))
    .sort();
}
