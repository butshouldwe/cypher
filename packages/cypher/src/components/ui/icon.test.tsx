import { render } from '@testing-library/react';
import { expect, expectTypeOf, it } from 'vitest';
import * as paths from '../../icons';
import { Icon, type IconName } from './icon';

// R2: a decorative path must not become a second accessible name or focus target.
it('draws a decorative SVG at the requested size without adding a tab stop', () => {
  const { container } = render(
    <Icon name="home" paths={{ home: paths.home }} size={16} className="mark" />,
  );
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

it.each(Object.keys(paths).filter((name): name is IconName => Object.hasOwn(paths, name)))(
  'renders the %s path',
  (name) => {
    const { container } = render(<Icon name={name} paths={paths} />);
    expect(paths[name]).toMatch(/^[Mm].+[zZ]$/);
    expect(container.querySelector('svg > path')?.getAttribute('d')).toBe(paths[name]);
  },
);

it('limits names to the catalogue and the chosen subset', () => {
  expectTypeOf<'house'>().not.toExtend<IconName>();
  expectTypeOf<'home'>().toExtend<IconName>();
  // @ts-expect-error An extra path cannot introduce an unknown name.
  expectTypeOf(<Icon name="house" paths={{ house: paths.home }} />).toBeObject();
  // @ts-expect-error A valid name still needs its own path.
  expectTypeOf(<Icon name="home" paths={{ search: paths.search }} />).toBeObject();
});
