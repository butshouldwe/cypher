import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { themeIds, type ThemeId } from '../../tokens/tokens.gen';
import { ThemeShader } from './theme-shader';
import { themeShaders } from './theme-shaders';

/*
 * ThemeShader — every world's signature ambient. The gallery mounts ONE
 * WebGL canvas at a time (browsers cap live contexts around a dozen) and
 * scopes data-theme so tokens re-dye the same runtime. Animated GPU
 * canvases: never snapshot.
 */
const meta = {
  title: 'Expressive/Ambient/Theme Shader',
  component: ThemeShader,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof ThemeShader>;
export default meta;
type Story = StoryObj<typeof meta>;

function GalleryDemo() {
  const [theme, setTheme] = useState<ThemeId>('core');
  useEffect(() => {
    const previous = document.documentElement.dataset['theme'];
    document.documentElement.dataset['theme'] = theme;
    return () => {
      if (previous) document.documentElement.dataset['theme'] = previous;
      else delete document.documentElement.dataset['theme'];
    };
  }, [theme]);
  return (
    <div className="bg-canvas min-h-screen p-8">
      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Signature by theme">
        {themeIds.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={theme === id}
            onClick={() => setTheme(id)}
            className="cursor-pointer rounded-control border border-line-strong px-2.5 py-1.5 font-mono text-[0.62rem] tracking-[0.05em] text-ink-muted uppercase transition-colors hover:border-ink hover:text-ink aria-pressed:border-transparent aria-pressed:bg-accent aria-pressed:text-on-accent"
          >
            {id}
          </button>
        ))}
      </div>
      <ThemeShader
        theme={theme}
        className="h-[22rem] w-full rounded-surface border border-line-strong"
      />
      <p className="mt-3 font-mono text-[0.62rem] tracking-[0.12em] text-ink-faint uppercase">
        {theme} · {themeShaders[theme].note}
      </p>
    </div>
  );
}

/** All twenty-one signatures, one live canvas at a time. */
export const Gallery: Story = {
  render: () => <GalleryDemo />,
};

/** Following the live data-theme with no forced prop — the ambient dressing. */
export const FollowsTheme: Story = {
  render: () => (
    <div className="bg-canvas p-8">
      <ThemeShader className="h-[22rem] w-full rounded-surface border border-line" />
      <p className="mt-3 font-mono text-[0.62rem] tracking-[0.12em] text-ink-faint uppercase">
        switches with the toolbar theme
      </p>
    </div>
  ),
};
