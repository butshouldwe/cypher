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
    // LightboxV2 ships with the workspace copy of Argus, including its types.
    // Consumers should not have to install a separate lightbox package.
    alwaysBundle: ['@butshouldwe/argus'],
  },
});
