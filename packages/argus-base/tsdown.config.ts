import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['./src/index.ts'],
  format: ['esm'],
  tsconfig: './tsconfig.lib.json',
  dts: true,
  treeshake: true,
  unbundle: true,
  sourcemap: true,
  clean: true,
  platform: 'browser',
  deps: { neverBundle: ['react', 'react-dom'] },
});
