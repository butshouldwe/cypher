import babelParser from '@babel/eslint-parser';
import reactHooks from 'eslint-plugin-react-hooks';

// Oxlint owns the two original Hooks rules. Only enable Compiler diagnostics here.
const {
  'react-hooks/rules-of-hooks': _rulesOfHooks,
  'react-hooks/exhaustive-deps': _exhaustiveDeps,
  ...compilerRules
} = reactHooks.configs.flat['recommended-latest'].rules;

export default [
  {
    files: ['packages/cypher/src/**/*.{js,jsx,ts,tsx,mjs,mts,cjs,cts}'],
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {
          babelrc: false,
          configFile: false,
          parserOpts: { plugins: ['typescript', 'jsx'] },
        },
      },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: Object.fromEntries(Object.keys(compilerRules).map((rule) => [rule, 'error'])),
  },
];
