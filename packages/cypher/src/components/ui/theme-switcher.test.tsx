import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { themeIds, themes, type ThemeId } from '../../tokens/tokens.gen';
import { ThemeSwitcher } from './theme-switcher';

afterEach(() => {
  vi.unstubAllGlobals();
  delete document.documentElement.dataset['theme'];
});

describe('ThemeSwitcher', () => {
  it('offers the stable themes in registry order and applies the selected theme', () => {
    const stable: ThemeId[] = [];
    for (const id of themeIds) {
      const theme = themes[id];
      if (!('tier' in theme) || theme.tier !== 'experimental') stable.push(id);
    }

    render(<ThemeSwitcher />);
    fireEvent.click(screen.getByRole('button', { name: 'cypher' }));
    return waitFor(() => {
      expect(document.documentElement.dataset['theme']).toBe('cypher');
      const labels = Array.from(screen.getAllByRole('button'), (button) => button.textContent);
      expect(labels).toEqual(stable);
    });
  });

  it('renders the full picker as a labeled group and moves aria-pressed', async () => {
    render(<ThemeSwitcher themes={['core', 'cypher']} />);
    expect(screen.getByRole('group', { name: 'Theme' })).toBeDefined();
    const core = screen.getByRole('button', { name: 'core' });
    const cypher = screen.getByRole('button', { name: 'cypher' });
    expect(core.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(cypher);
    expect(cypher.getAttribute('aria-pressed')).toBe('true');
    expect(cypher.className).toContain('bg-accent');
    expect(core.getAttribute('aria-pressed')).toBe('false');
    expect(core.className).not.toContain('bg-accent');
    await waitFor(() => expect(document.documentElement.dataset['theme']).toBe('cypher'));
  });

  it('cycles themes in the compact variant', async () => {
    render(<ThemeSwitcher variant="compact" themes={['core', 'cypher']} />);
    const button = screen.getByRole('button', { name: /Theme: core/ });
    fireEvent.click(button);
    expect(await screen.findByRole('button', { name: /Theme: cypher/ })).toBeDefined();
  });

  it('skips the View Transition under prefers-reduced-motion', async () => {
    const startViewTransition = vi.fn<(cb: () => void) => { finished: Promise<void> }>((cb) => {
      cb();
      return { finished: Promise.resolve() };
    });
    vi.stubGlobal('matchMedia', ((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    })) as unknown as typeof matchMedia);
    Object.assign(document, { startViewTransition });

    render(<ThemeSwitcher themes={['core', 'cypher']} />);
    fireEvent.click(screen.getByRole('button', { name: 'cypher' }));
    await waitFor(() => expect(document.documentElement.dataset['theme']).toBe('cypher'));
    expect(startViewTransition).not.toHaveBeenCalled();

    delete (document as Partial<Record<'startViewTransition', unknown>>).startViewTransition;
  });

  it('falls back to in-memory state when storage access is denied', async () => {
    const denied = () => {
      throw new DOMException('denied', 'SecurityError');
    };
    vi.stubGlobal('localStorage', {
      getItem: vi.fn<Storage['getItem']>(denied),
      setItem: vi.fn<Storage['setItem']>(denied),
    });
    const onThemeChange = vi.fn<(theme: string) => void>();

    expect(() =>
      render(
        <ThemeSwitcher
          themes={['core', 'cypher']}
          storageKey="theme"
          onThemeChange={onThemeChange}
        />,
      ),
    ).not.toThrow();
    fireEvent.click(screen.getByRole('button', { name: 'cypher' }));

    expect(screen.getByRole('button', { name: 'cypher' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(onThemeChange).toHaveBeenCalledWith('cypher');
    await waitFor(() => expect(document.documentElement.dataset['theme']).toBe('cypher'));
  });
});
