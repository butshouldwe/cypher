import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { registerHooks } from 'node:module';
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

// R2: exercise the emitted import, including a transient resolution failure.
void test('AppShell can retry a failed drawer load', async (t) => {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<!doctype html>', { pretendToBeVisual: true });
  const globals = [
    'window',
    'document',
    'HTMLElement',
    'Element',
    'Node',
    'getComputedStyle',
    'requestAnimationFrame',
    'cancelAnimationFrame',
  ];
  for (const key of globals) globalThis[key] = window[key];
  const { createElement } = await import('react');
  const { render, fireEvent, waitFor } = await import('@testing-library/react');
  const { AppShell } = await import('@butshouldwe/cypher/app-shell');
  const view = render(createElement(AppShell, { nav: [] }, 'Workspace'));
  t.after(async () => {
    view.unmount();
    // Let pending focus restoration finish before tearing down the DOM.
    await new Promise((resolve) => window.requestAnimationFrame(resolve));
    window.close();
    for (const key of globals) delete globalThis[key];
  });
  let requests = 0;
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier.endsWith('/drawer.js') && ++requests === 1) {
        throw new TypeError('Drawer unavailable');
      }
      return next(specifier, context);
    },
  });
  t.after(() => hooks.deregister());
  const toggle = view.getByRole('button', { name: 'Open navigation' });
  fireEvent.click(toggle);
  assert.equal(toggle.getAttribute('aria-busy'), 'true');
  await waitFor(() => assert.match(view.getByRole('alert').textContent, /try again/i));
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(requests, 1);
  assert.ok(view.getByText('Workspace'));
  assert.equal(view.queryByRole('dialog'), null);
  fireEvent.click(toggle);
  fireEvent.click(toggle);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.ok(await view.findByRole('dialog'));
  assert.equal(view.queryByRole('alert'), null);
  assert.equal(requests, 2);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
});
