// TODO(token): allow 12px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Checkpoint } from './checkpoint';
import { CodeBlock } from './code-block';
import { Figure } from './figure';
import { Footnote, Footnotes } from './footnotes';
import { Playground } from './playground';
import { TableOfContents } from './table-of-contents';
import { Step, Walkthrough } from './walkthrough';
import { TLDR } from './tldr';

describe('TLDR', () => {
  it('renders the summary with read time', () => {
    render(<TLDR readTime="5 min">the verdict</TLDR>);
    expect(screen.getByText('the verdict')).toBeDefined();
    expect(screen.getByText('5 min read')).toBeDefined();
  });
});

describe('CodeBlock', () => {
  it('numbers lines and copies the source', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<CodeBlock filename="x.ts" code={'a\nb\nc'} />);
    expect(screen.getByText('x.ts')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /copy/i }));
    expect(writeText).toHaveBeenCalledWith('a\nb\nc');
  });
});

describe('Checkpoint', () => {
  it('reveals the answer on demand', () => {
    render(<Checkpoint answer="because tokens">the question</Checkpoint>);
    expect(screen.queryByText('because tokens')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /reveal answer/i }));
    expect(screen.getByText('because tokens')).toBeDefined();
  });
});

describe('Walkthrough', () => {
  it('renders numbered steps with a nav rail', () => {
    render(
      <Walkthrough>
        <Step title="First">a</Step>
        <Step title="Second">b</Step>
      </Walkthrough>,
    );
    expect(screen.getByRole('navigation', { name: 'Steps' })).toBeDefined();
    expect(screen.getAllByText('First').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: 'Second' })).toBeDefined();
  });
});

describe('TableOfContents', () => {
  it('renders the labeled rail with anchor links', () => {
    render(
      <TableOfContents
        items={[
          { id: 'a', label: 'The claim' },
          { id: 'b', label: 'The receipt', depth: 1 },
        ]}
      />,
    );
    expect(screen.getByRole('navigation', { name: 'On this page' })).toBeDefined();
    const link = screen.getByRole('link', { name: 'The claim' });
    expect(link.getAttribute('href')).toBe('#a');
  });

  it('activates the last entry when the reader reaches the page bottom', () => {
    const root = document.documentElement;
    const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(root), 'scrollHeight');
    Object.defineProperty(root, 'scrollHeight', { configurable: true, value: 2000 });
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 1300, writable: true });
    render(
      <TableOfContents
        items={[
          { id: 'top', label: 'Top' },
          { id: 'end', label: 'The end' },
        ]}
      />,
    );
    fireEvent.scroll(window);
    expect(screen.getByRole('link', { name: 'The end' }).getAttribute('aria-current')).toBe(
      'location',
    );
    // The round trip: back at the top, the first entry takes over again.
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0, writable: true });
    fireEvent.scroll(window);
    expect(screen.getByRole('link', { name: 'Top' }).getAttribute('aria-current')).toBe('location');
    if (descriptor) Object.defineProperty(Object.getPrototypeOf(root), 'scrollHeight', descriptor);
    else Object.defineProperty(root, 'scrollHeight', { configurable: true, value: 0 });
  });

  it('lights the first entry from the first paint', () => {
    render(
      <TableOfContents
        items={[
          { id: 'x', label: 'Opening' },
          { id: 'y', label: 'Later' },
        ]}
      />,
    );
    expect(screen.getByRole('link', { name: 'Opening' }).getAttribute('aria-current')).toBe(
      'location',
    );
  });
});

describe('Footnotes', () => {
  it('numbers notes in order and toggles them as disclosures', () => {
    render(
      <Footnotes>
        <p>
          first
          <Footnote note="alpha note" /> then second
          <Footnote note="beta note" />
        </p>
      </Footnotes>,
    );
    const first = screen.getByRole('button', { name: 'Note 1' });
    const second = screen.getByRole('button', { name: 'Note 2' });
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('alpha note')).toBeNull();
    fireEvent.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('note').textContent).toContain('alpha note');
    fireEvent.click(second);
    expect(screen.getAllByRole('note')).toHaveLength(2);
    fireEvent.click(first);
    expect(screen.queryByText('alpha note')).toBeNull();
  });
});

describe('Figure', () => {
  it('plates content with the numbered caption line', () => {
    render(
      <Figure number={3} caption="The decision map" source="survey">
        <svg aria-label="map" role="img" />
      </Figure>,
    );
    expect(screen.getByRole('figure')).toBeDefined();
    expect(screen.getByText('FIG. 03')).toBeDefined();
    expect(screen.getByText('The decision map')).toBeDefined();
    expect(screen.getByText('· survey')).toBeDefined();
  });
});

describe('Playground', () => {
  it('drives the stage through typed native controls', () => {
    render(
      <Playground
        title="shadow"
        controls={[
          {
            kind: 'range',
            id: 'lift',
            label: 'Lift',
            min: 0,
            max: 20,
            defaultValue: 5,
            format: (v) => `${v}px`,
          },
          { kind: 'toggle', id: 'hued', label: 'Hued', defaultValue: true },
          {
            kind: 'select',
            id: 'surface',
            label: 'Surface',
            options: [
              { value: 'paper', label: 'Paper' },
              { value: 'canvas', label: 'Canvas' },
            ],
          },
        ]}
      >
        {(values) => (
          <output data-testid="stage">{`${values['lift']}|${values['hued']}|${values['surface']}`}</output>
        )}
      </Playground>,
    );
    expect(screen.getByTestId('stage').textContent).toBe('5|true|paper');
    fireEvent.change(screen.getByLabelText(/Lift/), { target: { value: '12' } });
    fireEvent.click(screen.getByLabelText('Hued'));
    fireEvent.change(screen.getByLabelText(/Surface/), { target: { value: 'canvas' } });
    expect(screen.getByTestId('stage').textContent).toBe('12|false|canvas');
    expect(screen.getByText('12px')).toBeDefined();
  });
});
