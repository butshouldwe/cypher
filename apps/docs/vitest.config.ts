import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig(() => {
  // The addon sets VITEST_STORYBOOK for its runner. Plain `vitest run` must
  // keep using Vitest's defaults: CI runs it before installing Chromium.
  if (process.env.VITEST_STORYBOOK !== 'true') return {};

  return {
    plugins: [storybookTest({ initialGlobals: { shaderQuality: 0.2 } })],
    test: {
      ...(process.env.CYPHER_STORY_CI === 'true' && {
        setupFiles: ['./story-setup.mjs'],
        reporters: ['default', './story-reporter.mjs'],
      }),
      browser: {
        enabled: true,
        headless: true,
        screenshotFailures: false,
        provider: playwright(),
        commands: {
          async forcedColors({ page }, active: boolean) {
            await page.emulateMedia({ forcedColors: active ? 'active' : null });
          },
        },
        instances: [{ browser: 'chromium' as const }],
      },
    },
  };
});
