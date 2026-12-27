import { render } from '@testing-library/react';
import { expect, expectTypeOf, it } from 'vitest';
import * as icons from '../../icons';
import { Icon, type IconData } from './icon';

// R2: a decorative path must not become a second accessible name or focus target.
it('draws a decorative SVG at the requested size without adding a tab stop', () => {
  const { container } = render(<Icon icon={icons.home} size={16} className="mark" />);
  const svg = container.querySelector('svg');
  expect(svg?.getAttribute('aria-hidden')).toBe('true');
  expect(svg?.getAttribute('focusable')).toBe('false');
  expect(svg?.hasAttribute('tabindex')).toBe(false);
  expect(svg?.getAttribute('viewBox')).toBe('0 -960 960 960');
  expect(svg?.getAttribute('fill')).toBe('currentColor');
  expect(svg?.getAttribute('width')).toBe('16');
  expect(svg?.getAttribute('height')).toBe('16');
  expect(svg?.classList.contains('mark')).toBe(true);
  expect(svg?.textContent).toBe('');
});

it.each(Object.entries(icons))('renders the %s path', (_, icon) => {
  const { container } = render(<Icon icon={icon} />);
  expect(icon.path).toMatch(/^[Mm].+[zZ]$/);
  expect(container.querySelector('svg > path')?.getAttribute('d')).toBe(icon.path);
  expect(container.querySelector('svg')?.getAttribute('width')).toBe('20');
});

it('accepts exported icons, not names or misspelled imports', () => {
  expectTypeOf(icons.search).toExtend<IconData>();
  expectTypeOf(<Icon icon={icons.search} />).toBeObject();
  // @ts-expect-error A string is not a symbol imported from the icons entry.
  expectTypeOf(<Icon icon="search" />).toBeObject();
  // @ts-expect-error Arbitrary SVG data is not an exported icon.
  expectTypeOf(<Icon icon={{ path: 'M0 0Z' }} />).toBeObject();
  // @ts-expect-error A misspelled export cannot be imported.
  expectTypeOf<typeof import('../../icons').serach>().toBeObject();
});
