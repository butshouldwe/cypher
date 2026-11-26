import type { Preview } from '@storybook/react';
import '../src/demo.css';

const preview: Preview = {
  parameters: {
    backgrounds: { disabled: true },
    a11y: { test: 'error' },
  },
  globalTypes: {
    palette: {
      description: 'Reference palette (data-palette on :root)',
      toolbar: {
        title: 'Palette',
        icon: 'paintbrush',
        items: ['planetarium', 'hermes'],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { palette: 'planetarium' },
  decorators: [
    (Story, context) => {
      document.documentElement.dataset.palette = context.globals['palette'] ?? 'planetarium';
      return Story();
    },
  ],
};

export default preview;
