const { components } = require('./test/perf/manifest.json');

// Whole-family and compatibility-barrel checks keep their existing budgets.
const barrel = [
  ['Button', '25 KB'],
  ['CommandPalette', '70 KB'],
  ['Flowchart', '40 KB'],
];
const families = {
  ui: '216 KB',
  ai: '21 KB',
  brand: '15 KB',
  charts: '46 KB',
  diagrams: '51 KB',
  experimental: '19 KB',
  expressive: '49 KB',
  idle: '27 KB',
  layout: '17 KB',
  media: '66 KB',
  stretch: '73 KB',
  teaching: '14 KB',
  theme: '24 KB',
  tokens: '24 KB',
  text: '14 KB',
  providers: '1 KB',
  reading: '10 KB',
};

module.exports = [
  { name: 'app-shell entry', path: 'dist/app-shell.js', limit: '60 KB' },
  ...barrel.map(([component, limit]) => ({
    name: `${component} via barrel`,
    path: 'dist/index.js',
    import: `{ ${component} }`,
    limit,
  })),
  ...Object.entries(families).map(([entry, limit]) => ({
    name: `${entry} entry`,
    path: `dist/entries/${entry}.js`,
    limit,
  })),
  ...components.map(({ component, entry, sizeLimitBytes }) => ({
    name: `${component} via /${entry}`,
    path: `dist/entries/${entry}.js`,
    import: `{ ${component} }`,
    limit: `${sizeLimitBytes} B`,
  })),
].map((check) => Object.assign(check, { ignore: ['react', 'react-dom'] }));
