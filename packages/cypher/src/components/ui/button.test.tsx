import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('renders semantic-token classes for every intent', () => {
    expect(renderToStaticMarkup(<Button>Go</Button>)).toContain('bg-accent');
    expect(renderToStaticMarkup(<Button intent="secondary">Go</Button>)).toContain(
      'border-line-strong',
    );
    expect(renderToStaticMarkup(<Button intent="ghost">Go</Button>)).toContain('text-ink-muted');
    expect(renderToStaticMarkup(<Button intent="flag">Go</Button>)).toContain('bg-flag');
  });

  it('meets the theme target-size token at md and floors small on touch', () => {
    expect(renderToStaticMarkup(<Button size="md">Go</Button>)).toContain(
      'min-h-[var(--cy-target-min)]',
    );
    expect(renderToStaticMarkup(<Button size="sm">Go</Button>)).toContain(
      'pointer-coarse:min-h-[var(--cy-target-min)]',
    );
  });

  it('wires theme hover/press physics gated on --cy-motion', () => {
    const markup = renderToStaticMarkup(<Button>Go</Button>);
    expect(markup).toContain('hover:translate-y-[calc(var(--cy-hover-lift)*var(--cy-motion))]');
    expect(markup).toContain('active:translate-y-[calc(var(--cy-press-shift)*var(--cy-motion))]');
  });

  it('defaults to type=button and honors an explicit type', () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole('button', { name: 'Go' }).getAttribute('type')).toBe('button');
    render(<Button type="submit">Send</Button>);
    expect(screen.getByRole('button', { name: 'Send' }).getAttribute('type')).toBe('submit');
  });

  it('forwards refs and disabled state', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button ref={ref} disabled>
        Go
      </Button>,
    );
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
    expect(ref.current?.disabled).toBe(true);
  });

  it('announces loading, keeps the accessible name, and swallows activation', () => {
    const onClick = vi.fn<() => void>();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    // Accessible name survives the loading swap (label stays in the DOM).
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Save' });
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('carries no busy state when idle', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('aria-busy')).toBeNull();
  });
});
