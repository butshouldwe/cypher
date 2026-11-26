import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { compareRevisions } from './run.mjs';

export default defineConfig({
  test: {
    include: ['visual/compare.browser.mjs'],
    testTimeout: 15 * 60_000,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
      commands: { compareRevisions },
      screenshotFailures: false,
    },
  },
});
