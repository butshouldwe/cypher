import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig(() => {
  // The addon sets VITEST_STORYBOOK for its runner. Plain `vitest run` must
  // keep using Vitest's defaults: CI runs it before installing Chromium.
  if (process.env.VITEST_STORYBOOK !== 'true') return {};

  return {
    plugins: [storybookTest()],
    test: {
      browser: {
        enabled: true,
        headless: true,
        provider: playwright(),
        instances: [{ browser: 'chromium' as const }],
      },
    },
  };
});
