import type { StorybookConfig } from '@storybook/react-vite';

// @storybook/react-vite wires @vitejs/plugin-react internally — it stays a
// direct devDependency (per the demo's own dependency list) but isn't
// re-registered here to avoid a duplicate React plugin instance.
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
};

export default config;
