import { render } from '@testing-library/react';
import { afterEach, expect, expectTypeOf, it, vi } from 'vitest';
import { ThemeShader } from '../components/expressive/theme-shader';
import { themeShaders } from '../components/expressive/theme-shaders';
import { IdleTheatre } from '../components/idle/idle-theatres';
import { ThemeSwitcher } from '../components/ui/theme-switcher';
import { grammarFor } from '../diagrams/grammar';
import { themeIds, themes, type ThemeId } from '../tokens/tokens.gen';

afterEach(() => {
  delete document.documentElement.dataset['theme'];
  vi.restoreAllMocks();
});

it('R2: exposes the ordered registry keys without widening the ID type', () => {
  expectTypeOf(themeIds).toEqualTypeOf<ThemeId[]>();
  expect(themeIds).toEqual(Object.getOwnPropertyNames(themes));
});

// Capture the fragment submitted to WebGL. A DOM fallback alone cannot tell
// the core shader from a missing fragment when WebGL is unavailable.
function liveFragment() {
  const canvas: { getContext: (kind: 'webgl') => object | null } = HTMLCanvasElement.prototype;
  const shaderSource = vi.fn<WebGLRenderingContext['shaderSource']>();
  const context = vi.spyOn(canvas, 'getContext').mockReturnValue({
    createShader: () => ({}),
    shaderSource,
    compileShader: vi.fn<WebGLRenderingContext['compileShader']>(),
    getShaderParameter: () => true,
    createProgram: () => null,
    deleteShader: vi.fn<WebGLRenderingContext['deleteShader']>(),
    getExtension: () => null,
  });
  const view = render(<ThemeShader />);
  view.unmount();
  context.mockReturnValue(null);
  return shaderSource.mock.calls.at(-1)?.[1];
}

const unknownNames = [undefined, '', 'unlisted', 'constructor', 'toString', '__proto__'];

it.each(unknownNames)('R3: retains the picker, grammar and shader defaults for %s', (id) => {
  if (id !== undefined) document.documentElement.dataset['theme'] = id;
  const picker = render(<ThemeSwitcher themes={['architect', 'cypher']} variant="compact" />);
  expect(picker.container.textContent).toBe('architect');
  expect(grammarFor(id)).toEqual(grammarFor('core'));
  expect(liveFragment()).toContain(themeShaders.core.fragment);
});

it.each(unknownNames)('R3: stages no theatre for %s', (id) => {
  if (id !== undefined) document.documentElement.dataset['theme'] = id;
  render(<IdleTheatre stage="theatre" />);
  expect(document.querySelector('.cy-idle-stage')).toBeNull();
});

it.each(themeIds)('R3: follows the registered page theme %s', (id) => {
  document.documentElement.dataset['theme'] = id;
  const picker = render(<ThemeSwitcher themes={themeIds} variant="compact" />);
  expect(picker.container.textContent).toBe(id);
  expect(grammarFor(id).nodeShape).toBe(themes[id].diagram.node.shape);
  expect(liveFragment()).toContain(themeShaders[id].fragment);
  render(<IdleTheatre stage="theatre" />);
  expect(document.querySelector('.cy-idle-stage')).not.toBeNull();
});
