import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assert, expect, it } from 'vitest';
import { cn } from './cn';

// R2: the last utility wins, independent of the generated stylesheet's order.
it.each([
  ['bg-paper-raised', 'bg-ink'],
  ['rounded-md', 'rounded-lg'],
  ['rounded-control', 'rounded-md'],
  ['rounded-surface', 'rounded-none'],
  ['ease-cy', 'ease-in'],
  ['[font-weight:var(--cy-type-body-weight)]', 'font-bold'],
  ['text-[length:var(--cy-type-body-size)]', 'text-lg'],
  ['leading-[var(--cy-type-body-leading)]', 'leading-tight'],
  ['tracking-[var(--cy-type-body-tracking)]', 'tracking-wide'],
  ['p-[var(--cy-stack)]', 'p-4'],
  ['gap-[var(--cy-stack-tight)]', 'gap-2'],
])('merges %s with %s in either order', (first, last) => {
  expect(cn(first, last)).toBe(last);
  expect(cn(last, first)).toBe(first);
});

it('keeps independent modifiers, shadow colors and font families', () => {
  expect(cn('hover:rounded-control', 'rounded-md')).toBe('hover:rounded-control rounded-md');
  expect(cn('hover:rounded-control', 'hover:rounded-md')).toBe('hover:rounded-md');
  expect(cn('shadow-card', 'shadow-ink')).toBe('shadow-card shadow-ink');
  expect(cn('font-body', 'font-bold')).toBe('font-body font-bold');
});

it('keeps conditional inputs and interpolates tagged values in place', () => {
  expect(cn()).toBe('');
  expect(cn('p-0', [false, null, ['p-1', { 'p-2': true, 'p-3': false }]])).toBe('p-2');
  expect(cn`rounded-${'control'} ${['p-1', { 'font-bold': true }]} p-2 ${false} rounded-md`).toBe(
    'font-bold p-2 rounded-md',
  );
});

// Derive the cases from the shipped theme, including aliases, not the merge config.
const theme = readFileSync(join(import.meta.dirname, '../tokens/tailwind-theme.gen.css'), 'utf8');
const tokens = [...theme.matchAll(/^\s*--(\w+)-([\w-]+):/gm)];
const groups = new Map<string, [string, string]>([
  ['color', ['bg', 'bg-transparent']],
  ['font', ['font', 'font-sans']],
  ['radius', ['rounded', 'rounded-none']],
  ['shadow', ['shadow', 'shadow-none']],
  ['ease', ['ease', 'ease-in']],
]);

it('checks a nonempty generated theme', () => {
  expect(tokens.length).toBeGreaterThan(0);
});

for (const [, group, name] of tokens) {
  it(`merges the generated --${group}-${name} utility`, () => {
    assert.isDefined(group);
    const pair = groups.get(group);
    assert.isDefined(pair, `Add a merge check for --${group}-*`);
    const [prefix, other] = pair;
    const utility = `${prefix}-${name}`;
    expect(cn(utility, other)).toBe(other);
    expect(cn(other, utility)).toBe(utility);
  });
}
