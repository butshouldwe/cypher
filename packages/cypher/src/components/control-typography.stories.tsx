import type { Meta, StoryObj } from '@storybook/react';
import { useId, type CSSProperties } from 'react';
import { expect, within } from 'storybook/test';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { ToggleGroup } from './ui/toggle-group';

const meta = {
  tags: ['!manifest'],
  parameters: { layout: 'fullscreen', throwPlayFunctionExceptions: true },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Controls() {
  const note = useId();
  return (
    <div className="flex flex-col items-start gap-4" data-testid="controls">
      <Button>Save draft</Button>
      <Badge data-testid="status">Proposed</Badge>
      <ToggleGroup
        aria-label="View layout"
        defaultValue={['grid']}
        items={[
          { value: 'grid', label: 'Grid view' },
          { value: 'list', label: 'List view' },
        ]}
      />
      <div className="grid w-full max-w-xs gap-2">
        <Label htmlFor={note}>Reviewer note</Label>
        <input id={note} className="min-h-9 rounded-control border border-line-strong px-2" />
      </div>
    </div>
  );
}

// Simulates declarations emitted by an opted-in theme without changing a shipped theme.
const optIn: CSSProperties & Record<`--cy-${string}`, string> = {
  '--cy-control-font': 'var(--cy-font-body)',
  '--cy-control-weight': '700',
  '--cy-control-weight-pressed': '800',
  '--cy-control-tracking': '0.02em',
  '--cy-control-case': 'lowercase',
};

// Computed styles can re-quote names that were unquoted in the theme token.
function unquote(value: string) {
  let result = '';
  for (const char of value) {
    if (char !== '"' && char !== "'") result += char;
  }
  return result;
}

function assertTypography(canvas: ReturnType<typeof within>, optedIn = false) {
  const cells = [
    [canvas.getByRole('button', { name: 'Save draft' }), 'BUTTON', 12.8, '500', 0.512, 'none'],
    [canvas.getByTestId('status'), 'SPAN', 10.56, '500', 0.8448, 'uppercase'],
    [
      canvas.getByRole('button', { name: 'Grid view', pressed: true }),
      'BUTTON',
      11.52,
      '600',
      1.152,
      'uppercase',
    ],
    [
      canvas.getByRole('button', { name: 'List view', pressed: false }),
      'BUTTON',
      11.52,
      '500',
      1.152,
      'uppercase',
    ],
    [
      canvas.getByText('Reviewer note', { selector: 'label' }),
      'LABEL',
      11.2,
      '500',
      1.568,
      'uppercase',
    ],
  ] as const;
  const scope = canvas.getByTestId('controls');
  const family = getComputedStyle(scope).getPropertyValue(
    optedIn ? '--cy-font-body' : '--font-mono',
  );

  const actual = [];
  const expected = [];
  for (const [cell, tag, size, weight, tracking, casing] of cells) {
    const style = getComputedStyle(cell);
    actual.push({
      control: cell.textContent,
      tag: cell.tagName,
      fontSize: style.fontSize,
      fontFamily: unquote(style.fontFamily),
      fontWeight: style.fontWeight,
      tracking: Number(Number.parseFloat(style.letterSpacing).toFixed(4)),
      casing: style.textTransform,
    });
    // A fixture can be wrong in both theme scopes. Each control has its own fixed size.
    expected.push({
      control: cell.textContent,
      tag,
      fontSize: `${size}px`,
      fontFamily: unquote(family),
      fontWeight: optedIn ? (weight === '600' ? '800' : '700') : weight,
      tracking: optedIn ? Number((size * 0.02).toFixed(4)) : tracking,
      casing: optedIn ? 'lowercase' : casing,
    });
  }
  return Promise.resolve(expect(actual, 'Control identity and typography').toEqual(expected));
}

export const Defaults: Story = {
  render: () => (
    <section className="bg-canvas p-6 text-ink">
      <Controls />
    </section>
  ),
  play: ({ canvas }) => assertTypography(canvas),
};

export const OptedInWithNestedDefaults: Story = {
  render: () => (
    <div
      data-theme="core"
      className="grid gap-4 bg-canvas p-6 text-ink md:grid-cols-2"
      style={optIn}
    >
      <section
        aria-label="Opted-in typography"
        className="grid content-start gap-4 rounded-surface border border-line-strong p-4"
      >
        <h2>Opted-in typography</h2>
        <Controls />
      </section>
      <section
        aria-label="Nested theme defaults"
        data-theme="core"
        className="grid content-start gap-4 rounded-surface border border-line-strong p-4"
      >
        <h2>Nested theme defaults</h2>
        <Controls />
      </section>
    </div>
  ),
  play: ({ canvas }) =>
    assertTypography(
      within(canvas.getByRole('region', { name: 'Opted-in typography' })),
      true,
    ).then(() =>
      assertTypography(within(canvas.getByRole('region', { name: 'Nested theme defaults' }))),
    ),
};
