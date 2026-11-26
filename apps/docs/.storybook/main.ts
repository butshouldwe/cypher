import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import remarkGfm from 'remark-gfm';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const config: StorybookConfig = {
  staticDirs: ['../public'],
  stories: ['../src/**/*.mdx', '../../../packages/cypher/src/**/*.stories.@(ts|tsx)'],
  addons: [
    {
      name: '@storybook/addon-docs',
      // MDX needs remark-gfm to render pipe-tables (and strikethrough,
      // task lists). Without it, the tokens/themes tables render as raw
      // "| … |" text.
      options: {
        mdxPluginOptions: {
          mdxCompileOptions: {
            remarkPlugins: [remarkGfm],
          },
        },
      },
    },
    '@storybook/addon-a11y',
    '@storybook/addon-mcp',
    '@storybook/addon-vitest',
    '@github-ui/storybook-addon-performance-panel',
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  // TypeScript 7.0 has no compiler API; keep it for tsc and use 6 for Storybook metadata.
  typescript: { docgenSpecifier: 'typescript-docgen' },
  async viteFinal(baseConfig) {
    return {
      ...baseConfig,
      plugins: [...(baseConfig.plugins ?? []), tailwindcss()],
      resolve: {
        ...baseConfig.resolve,
        alias: {
          ...baseConfig.resolve?.alias,
          '@': resolve(__dirname, '../../../packages/cypher/src'),
        },
      },
    };
  },
  storySorts: [
    {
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
  ],
};

export default config;
