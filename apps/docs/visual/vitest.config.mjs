import { join } from 'node:path';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { compareRevisions } from './run.mjs';

export default defineConfig({
  cacheDir: process.env.CYPHER_VISUAL_TOOLS && join(process.env.CYPHER_VISUAL_TOOLS, 'vite'),
  test: {
    include: ['compare.browser.mjs'],
    // A cold full audit performs 1,140 sequential settle checks in one test.
    testTimeout: (process.env.CYPHER_VISUAL_ALL === '1' ? 20 : 15) * 60_000,
    browser: {
      enabled: true,
      headless: true,
      // Reused raster tiles can change antialiasing at backdrop-filter edges
      // between identical story renders. Rasterize the whole tile for captures.
      provider: playwright({ launchOptions: { args: ['--disable-partial-raster'] } }),
      instances: [{ browser: 'chromium' }],
      commands: { compareRevisions },
      screenshotFailures: false,
    },
  },
});
