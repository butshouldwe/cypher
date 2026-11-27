import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

export function canAffectPreview(file) {
  if (/\.(?:test|spec|types|d)\.[cm]?tsx?$/.test(file) || /\.mdx?$/.test(file)) return false;
  return /^(?:packages\/|apps\/docs\/(?:\.storybook\/|public\/|src\/|package\.json$|tsconfig\.json$)|package\.json$|pnpm-(?:lock|workspace)\.yaml$)/.test(
    file,
  );
}

function withoutVisualScript(manifest) {
  const { scripts = {}, ...rest } = manifest;
  const remaining = { ...scripts };
  delete remaining['visual:check'];
  return { ...rest, scripts: remaining };
}

export function previewPaths(paths, baseManifest, headManifest) {
  return paths.filter(
    (file) =>
      canAffectPreview(file) &&
      (file !== 'package.json' ||
        !isDeepStrictEqual(withoutVisualScript(baseManifest), withoutVisualScript(headManifest))),
  );
}

export function baseCacheKey(base, chromium, fonts) {
  // Bump the capture revision whenever screenshot settings or stabilization change.
  return createHash('sha256')
    .update(JSON.stringify([3, base, chromium, fonts]))
    .digest('hex');
}

export function selectCaptures(base, head, affected) {
  return [...new Set([...Object.keys(base), ...Object.keys(head)])]
    .filter(
      (id) =>
        !affected || affected.includes(id) || Object.hasOwn(base, id) !== Object.hasOwn(head, id),
    )
    .sort();
}
