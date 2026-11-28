import { join } from 'node:path';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { compareRevisions } from './run.mjs';

export default defineConfig({
  cacheDir: process.env.CYPHER_VISUAL_TOOLS && join(process.env.CYPHER_VISUAL_TOOLS, 'vite'),
  test: {
    include: ['compare.browser.mjs'],
    testTimeout: 15 * 60_000,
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
