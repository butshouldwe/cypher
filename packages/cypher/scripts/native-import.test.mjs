import { execFileSync } from 'node:child_process';
import { test } from 'node:test';

// Run after tsdown. Give each entry a fresh Node module graph without Vite transforms.
for (const [component, entry, tag] of [
  ['Button', '@butshouldwe/cypher/ui', 'button'],
  ['Button', '@butshouldwe/cypher', 'button'],
  ['CypherMap', '@butshouldwe/cypher', 'div'],
  ['CypherMap', '@butshouldwe/cypher/stretch', 'div'],
]) {
  void test(`native ESM renders ${component} from ${entry}`, () => {
    const script = `
      import assert from 'node:assert/strict';
      import { createElement } from 'react';
      import { renderToStaticMarkup } from 'react-dom/server';
      import { ${component} } from '${entry}';

      assert.match(renderToStaticMarkup(createElement(${component})), /^<${tag}\\b/);
    `;
    execFileSync(process.execPath, ['--input-type=module', '--eval', script], {
      cwd: import.meta.dirname,
      stdio: 'pipe',
    });
  });
}
