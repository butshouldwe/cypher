// TODO(token): allow 2px, 2px, 2px — fixture and contract values have no semantic token equivalent.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Card, CardContent, CardFooter, CardHeader } from './card';

describe('Card', () => {
  it('renders root, header, content, and footer with merged custom classes', () => {
    const html = renderToStaticMarkup(
      <Card className="custom-card">
        <CardHeader className="custom-header">Header</CardHeader>
        <CardContent className="custom-content">Content</CardContent>
        <CardFooter className="custom-footer">Footer</CardFooter>
      </Card>,
    );
    for (const cls of ['custom-card', 'custom-header', 'custom-content', 'custom-footer']) {
      expect(html).toContain(cls);
    }
    expect(html).toContain('bg-paper-raised');
    expect(html).toContain('shadow-card');
  });

  it('resolves the surface variants from semantic tokens', () => {
    expect(renderToStaticMarkup(<Card variant="dashed">x</Card>)).toContain('border-dashed');
    const flat = renderToStaticMarkup(<Card variant="flat">x</Card>);
    expect(flat).toContain('bg-paper');
    expect(flat).toContain('shadow-none');
  });

  it('gives interactive cards a full pointer, keyboard, and press state model', () => {
    const html = renderToStaticMarkup(<Card interactive>x</Card>);
    expect(html).toContain('cursor-pointer');
    // lift on hover, on the card's own keyboard focus, and on a focus-visible descendant
    expect(html).toContain('hover:translate-y-[calc(var(--cy-hover-lift)*var(--cy-motion))]');
    expect(html).toContain(
      'focus-visible:translate-y-[calc(var(--cy-hover-lift)*var(--cy-motion))]',
    );
    expect(html).toContain(
      'has-[:focus-visible]:translate-y-[calc(var(--cy-hover-lift)*var(--cy-motion))]',
    );
    // an accent ring that survives overflow-hidden (outline, not the clipped box-shadow ring)
    expect(html).toContain('focus-visible:[outline:2px_solid_var(--cy-accent)]');
    expect(html).toContain('has-[:focus-visible]:[outline:2px_solid_var(--cy-accent)]');
    // press settles toward the surface by the theme's own shift
    expect(html).toContain('active:translate-y-[calc(var(--cy-press-shift)*var(--cy-motion))]');
    expect(html).toContain('active:shadow-card');
    expect(html).toContain('motion-reduce:transition-none');
  });

  it('holds every animated distance flat under reduced motion (gated by --cy-motion)', () => {
    const html = renderToStaticMarkup(<Card interactive>x</Card>);
    // never the ungated form that would jump instantly under prefers-reduced-motion
    expect(html).not.toContain('translate-y-[var(--cy-hover-lift)]');
    expect(html).not.toContain('translate-y-[var(--cy-press-shift)]');
    expect(html).toContain('*var(--cy-motion))]');
  });

  it('does not leak interactive-only affordances onto a static card', () => {
    const html = renderToStaticMarkup(<Card>x</Card>);
    expect(html).not.toContain('cursor-pointer');
    expect(html).not.toContain('outline:2px_solid');
    expect(html).not.toContain('active:translate-y');
  });

  it('draws the accent spine from the accent token, only when asked', () => {
    const on = renderToStaticMarkup(<Card accent>x</Card>);
    expect(on).toContain('before:bg-accent');
    expect(on).toContain('before:w-[var(--cy-border-heavy)]');
    expect(renderToStaticMarkup(<Card>x</Card>)).not.toContain('before:bg-accent');
  });

  it('keeps header and footer wrap-safe and re-resolves padding through density', () => {
    const html = renderToStaticMarkup(
      <Card>
        <CardHeader>h</CardHeader>
        <CardContent>c</CardContent>
        <CardFooter>f</CardFooter>
      </Card>,
    );
    // header and footer wrap instead of overflowing at narrow widths
    expect(html.match(/flex-wrap/g)?.length).toBe(2);
    // padding multiplies by the runtime density mode
    expect(html).toContain('var(--cy-density');
  });

  it('forwards arbitrary props so callers can make the card a real control', () => {
    const html = renderToStaticMarkup(
      <Card role="button" tabIndex={0} aria-label="Open note" data-testid="note">
        x
      </Card>,
    );
    expect(html).toContain('role="button"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-label="Open note"');
    expect(html).toContain('data-testid="note"');
  });

  it('does not spread the accent variant prop onto the DOM', () => {
    const html = renderToStaticMarkup(<Card accent>x</Card>);
    // the boolean drives styling; it must never become a stray DOM attribute
    expect(html).not.toContain(' accent=');
  });
});
