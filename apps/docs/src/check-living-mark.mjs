import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'vite';

// R2: exercise the package entry after both the library and consumer builds.
// A source-only test misses a development check folded by the library build.
const mode = process.argv[2];
assert(['development', 'production'].includes(mode));
process.env.NODE_ENV = mode;
const bundle = await build({
  root: import.meta.dirname,
  mode,
  configFile: false,
  build: {
    write: false,
    rolldownOptions: {
      input: `${import.meta.dirname}/living-mark-consumer.mjs`,
      output: { format: 'iife' },
    },
  },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  const warnings = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'warning' && message.text().startsWith('LivingMark:')) {
      warnings.push(message.text());
    }
  });
  await page.setContent('<main></main>');
  assert.equal(await page.evaluate(() => typeof globalThis.process), 'undefined');
  await page.addScriptTag({ content: bundle.output[0].code });
  assert.deepEqual(errors, []);
  assert.equal(await page.getByRole('img', { name: '?' }).count(), 1);
  console.log(`${mode}: rendered without process; ${warnings.length} LivingMark warnings`);
  assert.equal(warnings.length, mode === 'development' ? 1 : 0);
} finally {
  await browser.close();
}
