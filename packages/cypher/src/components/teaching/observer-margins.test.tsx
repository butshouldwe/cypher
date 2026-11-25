import { render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { TableOfContents } from './table-of-contents';
import { Step, Walkthrough } from './walkthrough';

afterEach(() => vi.unstubAllGlobals());

it.each([
  ['TableOfContents', () => <TableOfContents items={[{ id: 'intro', label: 'Intro' }]} />],
  [
    'Walkthrough',
    () => (
      <Walkthrough>
        <Step title="Intro">Intro</Step>
      </Walkthrough>
    ),
  ],
] as const)('R3: %s passes explicit units for every observer margin token', (_, component) => {
  const margins: string[] = [];
  class Observer {
    constructor(_: IntersectionObserverCallback, options: IntersectionObserverInit) {
      margins.push(options.rootMargin ?? '');
    }
    observe() {}
    disconnect() {}
  }
  vi.stubGlobal('IntersectionObserver', Observer);

  render(component());

  expect(margins).toHaveLength(1);
  for (const token of margins[0]!.trim().split(/\s+/)) {
    expect(token).toMatch(/^-?(?:\d+|\d*\.\d+)(?:px|%)$/);
  }
});
