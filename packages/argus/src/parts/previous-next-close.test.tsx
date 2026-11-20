import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Root } from './root';
import { Previous } from './previous';
import { Next } from './next';
import { Close } from './close';
import { Media } from './media';
import type { ArgusItem } from '../types';

const items: ArgusItem[] = [
  { id: 'a', src: 'a.jpg', alt: 'Item A' },
  { id: 'b', src: 'b.jpg', alt: 'Item B' },
  { id: 'c', src: 'c.jpg', alt: 'Item C' },
];

const Gallery = (props: { defaultOpen?: string; loop?: boolean }) => (
  <Root items={items} defaultOpen={props.defaultOpen ?? 'b'} loop={props.loop}>
    <Media />
    <Previous />
    <Next />
    <Close />
  </Root>
);

describe('Previous / Next / Close', () => {
  it('aria-labels and data attributes', () => {
    render(<Gallery />);
    expect(
      screen.getByRole('button', { name: 'Previous item' }).getAttribute('data-argus-previous'),
    ).toBe('');
    expect(screen.getByRole('button', { name: 'Next item' }).getAttribute('data-argus-next')).toBe(
      '',
    );
    expect(screen.getByRole('button', { name: 'Close' }).getAttribute('data-argus-close')).toBe('');
  });

  it('Previous/Next move the active item', () => {
    render(<Gallery />);
    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    expect(screen.getByAltText('Item C')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Previous item' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous item' }));
    expect(screen.getByAltText('Item A')).toBeDefined();
  });

  it('Close clears the active item', () => {
    render(<Gallery />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByAltText('Item B')).toBeNull();
  });

  it('disables Previous/Next at boundaries only when loop is false', () => {
    render(<Gallery defaultOpen="a" loop={false} />);
    expect(
      (screen.getByRole('button', { name: 'Previous item' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect((screen.getByRole('button', { name: 'Next item' }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it('does not disable at boundaries when loop is true (default)', () => {
    render(<Gallery defaultOpen="a" />);
    expect(
      (screen.getByRole('button', { name: 'Previous item' }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it('applies className to the default element for Previous, Next, and Close', () => {
    render(
      <Root items={items} defaultOpen="b">
        <Previous className="prev" />
        <Next className="next" />
        <Close className="close" />
      </Root>,
    );
    expect(screen.getByRole('button', { name: 'Previous item' }).className.split(' ')).toContain(
      'prev',
    );
    expect(screen.getByRole('button', { name: 'Next item' }).className.split(' ')).toContain(
      'next',
    );
    expect(screen.getByRole('button', { name: 'Close' }).className.split(' ')).toContain('close');
  });

  it('merges className with a render element that carries its own className for Previous, Next, and Close', () => {
    render(
      <Root items={items} defaultOpen="b">
        <Previous className="prev" render={<a href="#" className="prev-theirs" />} />
        <Next className="next" render={<a href="#" className="next-theirs" />} />
        <Close className="close" render={<a href="#" className="close-theirs" />} />
      </Root>,
    );
    const prevClasses = screen.getByRole('link', { name: 'Previous item' }).className.split(' ');
    expect(prevClasses).toContain('prev');
    expect(prevClasses).toContain('prev-theirs');

    const nextClasses = screen.getByRole('link', { name: 'Next item' }).className.split(' ');
    expect(nextClasses).toContain('next');
    expect(nextClasses).toContain('next-theirs');

    const closeClasses = screen.getByRole('link', { name: 'Close' }).className.split(' ');
    expect(closeClasses).toContain('close');
    expect(closeClasses).toContain('close-theirs');
  });
});
