import type { Preview } from '@storybook/react';
import '../../../packages/cypher/src/styles.css';
// Registers the theme faces under the names the token layer uses
// ('Literata' / 'Red Hat Mono' — fontsource's own CSS would register
// '<Family> Variable', which the tokens don't reference). Used to be a
// hand-rolled FontFace-JS workaround here (see git history); the package
// now owns the fix as a real export, see packages/cypher/src/fonts.css
// and its contract test at packages/cypher/src/fonts.test.ts.
import '../../../packages/cypher/src/fonts.css';

const preview: Preview = {
  parameters: {
    backgrounds: { disabled: true },
    controls: { matchers: { color: /(background|color)$/i } },
    options: {
      storySort: {
        order: [
          'Overview',
          ['Welcome', 'Principles', 'Getting Started', 'AI Workflow'],
          'Foundations',
          [
            'Design Tokens',
            'Themes',
            'Theme Switcher',
            'Theme Frontier',
            'Theme Proof',
            'Idle Theatre',
          ],
          'Brand',
          'Primitives',
          'Layout',
          'Navigation',
          'Overlays',
          'Feedback',
          'Content',
          'Media',
          'Complex',
          'Charts',
          'AI',
          'Diagrams',
          'Expressive',
          ['Ambient', 'Interaction', 'Motion', 'Gauges', 'Showcase'],
          'Stretch',
          'Prototypes',
          'Experimental',
        ],
      },
    },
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
      document.documentElement.dataset.theme = context.globals.theme ?? 'cypher';
      return Story();
    },
  ],
  tags: ['autodocs'],
};

export default preview;
