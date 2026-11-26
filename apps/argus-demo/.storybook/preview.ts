import type { Preview } from '@storybook/react';
import '../src/demo.css';

const preview: Preview = {
  parameters: {
    backgrounds: { disabled: true },
    docs: { codePanel: false },
    layout: 'fullscreen',
    a11y: { test: 'error' },
  },
  globalTypes: {
    palette: {
      description: 'Argus demo palette (data-palette on the gallery wrapper)',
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
      document.documentElement.dataset['palette'] = String(
        context.globals['palette'] ?? 'planetarium',
      );
      return Story();
    },
  ],
  tags: ['autodocs'],
};

export default preview;
