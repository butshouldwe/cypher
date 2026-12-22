/// <reference path="./styles.d.ts" />
import performancePanel from '@github-ui/storybook-addon-performance-panel';
import a11y from '@storybook/addon-a11y';
import docs from '@storybook/addon-docs';
import { definePreview } from '@storybook/react-vite';
import '../../../packages/cypher/src/styles.css';
// Registers the theme faces under the names the token layer uses
// ('Literata' / 'Red Hat Mono' — fontsource's own CSS would register
// '<Family> Variable', which the tokens don't reference). Used to be a
// hand-rolled FontFace-JS workaround here (see git history); the package
// now owns the fix as a real export, see packages/cypher/src/fonts.css
// and its contract test at packages/cypher/src/fonts.test.ts.
import '../../../packages/cypher/src/fonts.css';

// The panel tracks one story per page. Portable specimens must not replace
// its active story or start observers while waiting for a canvas of their own.
function canvasPanel(): ReturnType<typeof performancePanel> {
  const panel = performancePanel();
  const decorators = [panel.decorators ?? []].flat();
  return {
    ...panel,
    decorators: decorators.map(
      (decorate) => (Story, context) =>
        context.canvasElement ? decorate(Story, context) : Story(),
    ),
  };
}

const preview = definePreview({
  addons: [docs(), a11y(), canvasPanel()],
  parameters: {
    backgrounds: { disable: true },
    chromatic: { diffThreshold: 0.045 },
    docs: { codePanel: false },
    controls: { matchers: { color: /(background|color)$/i } },
    // test:'error' fails the story-test run on any violation. target-size
    // (SC 2.5.8 AA, 24x24) is off by default in axe and needs real layout,
    // so it lives HERE in the browser lane — jsdom cannot measure it.
    a11y: { test: 'error', config: { rules: [{ id: 'target-size', enabled: true }] } },
  },
  globalTypes: {
    theme: {
      description: 'Cypher theme (data-theme on :root)',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        items: [
          'core',
          'cypher',
          'architect',
          'hermes',
          'teaching',
          'creation-engine',
          'crt-rain',
          'marble-circuit',
          'bubblegum',
          'daydream',
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'cypher' },
  decorators: [
    (Story, context) => {
      // Nested composeStory specimens have no canvas and only know the default theme.
      if (context.canvasElement) {
        document.documentElement.dataset['theme'] = context.globals['theme'] ?? 'cypher';
      }
      return Story();
    },
  ],
  tags: ['autodocs'],
});

export default preview;
