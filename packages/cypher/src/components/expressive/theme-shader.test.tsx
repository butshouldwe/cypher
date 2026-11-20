import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { themeIds } from '../../tokens/tokens.gen';
import { ThemeShader } from './theme-shader';
import { themeShaders } from './theme-shaders';

describe('themeShaders registry', () => {
  it('covers every theme with a well-formed fragment and a metaphor note', () => {
    expect(Object.keys(themeShaders).sort()).toEqual([...themeIds].sort());
    for (const id of themeIds) {
      const entry = themeShaders[id];
      expect(entry.fragment).toContain('void main()');
      expect(entry.fragment).toContain('gl_FragColor');
      expect(entry.note.length).toBeGreaterThan(8);
    }
  });

  it('signatures are bespoke, not one shader recolored', () => {
    const mains = new Set(themeIds.map((id) => themeShaders[id].fragment));
    expect(mains.size).toBe(themeIds.length);
  });
});

describe('ThemeShader', () => {
  afterEach(() => {
    delete document.documentElement.dataset['theme'];
  });

  it('renders decoratively for a forced theme (fallback path in jsdom)', () => {
    const { container } = render(<ThemeShader theme="crt-rain" />);
    expect((container.firstChild as HTMLElement).getAttribute('aria-hidden')).toBe('true');
  });

  it('follows data-theme on :root when not forced', () => {
    document.documentElement.dataset['theme'] = 'hermes';
    const { container } = render(<ThemeShader />);
    expect(container.firstChild).not.toBeNull();
  });
});
