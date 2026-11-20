import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['./src/index.ts'],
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
  deps: { neverBundle: ['react', 'react-dom'] },
});
