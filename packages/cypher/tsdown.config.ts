import { defineConfig } from 'tsdown';
import { entries } from './scripts/families.ts';

export default defineConfig({
  entry: [
    './src/index.ts',
    './src/icons.ts',
    './src/app-shell.tsx',
    ...entries.map((entry) => `./src/entries/${entry}.ts`),
  ],
  format: ['esm'],
  tsconfig: './tsconfig.lib.json',
  dts: true,
  treeshake: true,
  // Per-module output mirroring src/: consumers' bundlers drop unused
  // modules whole, so one barrel import stops costing the entire system
  // (measured 1.17 MB for a single Button against the bundled dist).
  unbundle: true,
  sourcemap: true,
  clean: true,
  platform: 'browser',
  deps: {
    neverBundle: ['react', 'react-dom', 'tailwindcss'],
    // @butshouldwe/argus is a workspace package no registry serves — leaving
    // it external makes every packed tarball uninstallable outside the
    // monorepo (bun/npm try to resolve argus@0.1.0 and fail). Inline it into
    // the one module that uses it (media/lightbox-v2).
    alwaysBundle: ['@butshouldwe/argus'],
  },
});
