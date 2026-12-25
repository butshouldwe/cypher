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
          async storyTree({ context, page, frame }) {
            // CDP defaults to the runner page, not the frame rendering the story.
            const session = await context.newCDPSession(page);
            try {
              const url = (await frame()).url();
              const { frameTree } = await session.send('Page.getFrameTree');
              const story = frameTree.childFrames?.find((child) => child.frame.url === url);
              if (!story) throw new Error('Story frame not found');
              return await session.send('Accessibility.getFullAXTree', { frameId: story.frame.id });
            } finally {
              await session.detach();
            }
          },
          async touchPointer({ provider, sessionId }, enabled: boolean) {
            const session = await provider.getCDPSession?.(sessionId);
            if (!session) throw new Error('Touch emulation requires Chromium');
            await session.send('Emulation.setTouchEmulationEnabled', { enabled });
          },
          async forcedColors(
            { page },
            active: boolean,
            colorScheme: 'light' | 'dark' | null = null,
          ) {
            await page.emulateMedia({
              forcedColors: active ? 'active' : null,
              colorScheme,
              reducedMotion: colorScheme ? 'reduce' : null,
            });
          },
        },
        instances: [{ browser: 'chromium' as const }],
      },
    },
  };
});
