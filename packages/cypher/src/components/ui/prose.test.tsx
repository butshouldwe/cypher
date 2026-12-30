// TODO(token): allow 375px — fixture and contract values have no semantic token equivalent.
import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Prose } from './prose';
import { prose } from './prose.variants';

// A phone-width slice of everything markdown/MDX/CMS can emit.
const KITCHEN_SINK = `
  <h1>Title</h1>
  <h2>Section</h2><h3>Sub</h3><h4>Minor</h4><h5>Tiny</h5><h6>Eyebrow</h6>
  <p>Body with <a href="https://example.com/a/very/long/unbroken/path/that/would/overflow">a long link</a>, <strong>bold</strong>, <em>italic</em>, <mark>marked</mark> and <code>inline_code_that_is_quite_long</code>.</p>
  <ul><li>one<ul><li>nested</li></ul></li><li>two</li></ul>
  <ol><li>first</li><li>second</li></ol>
  <blockquote>quote</blockquote>
  <pre><code>const wide = "a line of code long enough to need horizontal scrolling on a phone";</code></pre>
  <table><caption>cap</caption><thead><tr><th>Col A</th><th>Col B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>
  <figure><img src="x.png" alt="figure" /><figcaption>caption</figcaption></figure>
  <hr />
`;

describe('Prose', () => {
  it('caps the measure and applies the container reading defaults', () => {
    render(<Prose data-testid="p">x</Prose>);
    const el = screen.getByTestId('p');
    expect(el.tagName).toBe('DIV');
    expect(el.className).toContain('max-w-[var(--cy-measure-essay)]');
    expect(el.className).toContain('font-body');
  });

  it('forwards the ref and merges caller className over the base', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Prose ref={ref} className="mt-10" data-testid="p" id="essay" />);
    const el = screen.getByTestId('p');
    expect(ref.current).toBe(el);
    expect(el.id).toBe('essay');
    expect(el.className).toContain('mt-10');
    expect(el.className).toContain('max-w-[var(--cy-measure-essay)]');
  });

  it('renders arbitrary markup (headings, table, pre, figure, nested list) without crashing', () => {
    render(<Prose dangerouslySetInnerHTML={{ __html: KITCHEN_SINK }} data-testid="p" />);
    const el = screen.getByTestId('p');
    for (const level of [1, 2, 3, 4, 5, 6]) {
      expect(el.querySelectorAll(`h${level}`)).toHaveLength(1);
    }
    expect(el.querySelector('table')).not.toBeNull();
    expect(el.querySelector('caption')).not.toBeNull();
    expect(el.querySelector('pre code')).not.toBeNull();
    expect(el.querySelector('figure figcaption')).not.toBeNull();
    expect(el.querySelector('img')?.getAttribute('alt')).toBe('figure');
    // Nested list survives the flex-column list structure.
    expect(el.querySelectorAll('ul ul li')).toHaveLength(1);
  });

  it('styles every heading level, not just h2/h3', () => {
    const classes = prose();
    for (const level of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']) {
      expect(classes).toContain(`[&_${level}]:`);
    }
    // The h6 eyebrow is the mono half of the literary-technical voice.
    expect(classes).toContain('[&_h6]:font-mono');
    expect(classes).toContain('[&_h6]:uppercase');
  });

  it('guards wide content from overflowing the page at 375px', () => {
    const classes = prose();
    expect(classes).toContain('[&_pre]:overflow-x-auto');
    expect(classes).toContain('[&_table]:overflow-x-auto');
    expect(classes).toContain('[&_table]:max-w-full');
    expect(classes).toContain('[&_img]:max-w-full');
    expect(classes).toContain('[&_img]:h-auto');
    expect(classes).toContain('break-words');
    // Inline-code chrome must not leak onto block code inside <pre>.
    expect(classes).toContain('[&_pre_code]:bg-transparent');
  });

  it('draws code surfaces from the theme code tokens, not a generic surface', () => {
    const classes = prose();
    expect(classes).toContain('[&_code]:bg-[var(--cy-code-bg)]');
    expect(classes).toContain('[&_pre]:bg-[var(--cy-code-bg)]');
  });

  it('keeps links distinguishable by more than colour', () => {
    const classes = prose();
    expect(classes).toContain('[&_a]:underline');
    expect(classes).toContain('[&_a]:text-accent');
  });

  it('runs single-direction rhythm: flush first child, tight gap after a heading', () => {
    const classes = prose();
    expect(classes).toContain('[&>:first-child]:mt-0');
    expect(classes).toContain('[&_:is(h1,h2,h3,h4,h5,h6)+*]:mt-3');
    expect(classes).toContain('[&_p]:mt-6');
  });

  it('reads numerals as oldstyle in prose and tabular in tables', () => {
    const classes = prose();
    expect(classes).toContain('oldstyle-nums');
    expect(classes).toContain('[&_table]:tabular-nums');
  });

  it('references the shipped .cy-prose list contract instead of re-declaring it', () => {
    // CYPHER-LIST-STYLING: the marker grammar (hyphen bullet, mono accent
    // ordinal, mid-dot nesting) lives once, as plain CSS under `.cy-prose`
    // in styles.css. Prose carries that literal class name so it inherits
    // the contract rather than duplicating it as Tailwind arbitrary
    // variants — see cy-prose-list-contract.test.tsx for the CSS-side half
    // of this parity guarantee.
    const classes = prose();
    expect(classes).toContain('cy-prose');
    expect(classes).not.toContain('list-["-_"]');
    expect(classes).not.toContain('list-["·_"]');
    expect(classes).not.toContain('list-decimal');
  });

  it('styles figures and table captions', () => {
    const classes = prose();
    expect(classes).toContain('[&_figcaption]:');
    expect(classes).toContain('[&_caption]:');
  });

  it('references the shipped .cy-prose blockquote contract instead of re-declaring it', () => {
    // CYPHER-BLOCKQUOTE-STYLING: the hanging-mark pull-quote grammar lives
    // once, as plain CSS under `.cy-prose` in styles.css. Prose carries that
    // literal class name so it inherits the contract rather than duplicating
    // it as Tailwind arbitrary variants — see cy-prose-blockquote-contract.test.tsx
    // for the CSS-side half of this parity guarantee.
    const classes = prose();
    expect(classes).toContain('cy-prose');
    expect(classes).not.toContain('[&_blockquote]:');
  });
});

const content = (text: string) => (
  <Prose>
    <pre>{text}</pre>
  </Prose>
);

it('keeps one observer and tracks scrolling when only the text changes', async () => {
  const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
  try {
    const { container, rerender } = render(content('short'));
    const pre = container.querySelector('pre')!;
    Object.defineProperties(pre, {
      clientWidth: { value: 100 },
      scrollWidth: { get: () => (pre.textContent === 'wide' ? 200 : 80) },
    });
    rerender(content('short'));
    expect(observe).toHaveBeenCalledTimes(1);
    pre.textContent = 'wide';
    await Promise.resolve();
    expect(pre.tabIndex).toBe(0);
    pre.textContent = 'short';
    await Promise.resolve();
    expect(pre.hasAttribute('tabindex')).toBe(false);
  } finally {
    observe.mockRestore();
  }
});
