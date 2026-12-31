import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import remarkGfm from 'remark-gfm';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const config: StorybookConfig = {
  features: { componentsManifest: true },
  // React's extractor groups every local JSX binding under the nearest package,
  // including snapshot scaffolding and private implementation details.
  experimental_storyDocsProvider(next) {
    if (!next) throw new Error('Expected the React story docs provider');
    return {
      ...next,
      async extract(input) {
        const docs = await next.extract(input);
        if (!docs?.import) return docs;
        // The root AppShell loads its drawer eagerly, unlike the subpath example.
        if (docs.id === 'complex-on-demand-app-shell') {
          return { ...docs, import: "import { AppShell } from '@butshouldwe/cypher/app-shell';" };
        }
        const internal = new Set(['FamilyMatrix', 'PropMatrix', 'Specimen', 'MenuEntries']);
        // The snapshot layout and the media component have the same name.
        if (docs.id !== 'media-gallery') internal.add('Gallery');
        const imports = docs.import.replace(
          /import \{([^}]+)\} from ['"]@butshouldwe\/cypher['"];?/g,
          (statement, bindings: string) => {
            const names = bindings
              .split(',')
              .map((name) => name.trim())
              .filter(Boolean);
            const visible = names.filter((name) => !internal.has(name.split(' ')[0]!));
            if (visible.length === names.length) return statement;
            return visible.length
              ? `import { ${visible.join(', ')} } from '@butshouldwe/cypher';`
              : '';
          },
        );
        return { ...docs, import: imports.trim() };
      },
    };
  },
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
