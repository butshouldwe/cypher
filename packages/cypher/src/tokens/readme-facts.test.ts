import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import facts from '../../surface-facts.json';

const root = '../../README.md';
const npm = 'README.md';

describe('README inventory claims match the generated package facts', () => {
  it.each([
    [root, /\*\*Theme inventory:\*\* (\d+) complete themes\./],
    [root, /holds all (\d+) themes to it\./],
    [npm, /each of the (\d+) themes fills/],
  ])('%s states the theme count (%s)', (path, claim) => {
    expect(readFileSync(path, 'utf8').match(claim)?.[1]).toBe(String(facts.themes.count));
  });

  it('the repository README states the UI-module count', () => {
    const claim = /\*\*Public component inventory:\*\* (\d+) `components\/ui` modules/;
    expect(readFileSync(root, 'utf8').match(claim)?.[1]).toBe(
      String(facts.components.uiModules.count),
    );
  });
});
