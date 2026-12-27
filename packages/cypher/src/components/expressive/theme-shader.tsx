import { forwardRef, useEffect, useState, type ComponentPropsWithoutRef } from 'react';
import { hasTheme } from '../../theme/has-theme';
import type { ThemeId } from '../../tokens/tokens.gen';
import { ShaderCanvas, type ShaderCanvasProps } from './shader-canvas';
import { themeShaders } from './theme-shaders';

export interface ThemeShaderProps
  extends
    Omit<ComponentPropsWithoutRef<'div'>, 'children'>,
    Pick<ShaderCanvasProps, 'quality' | 'fallback' | 'label'> {
  /** Force a theme's signature (stories/capture). Omit to follow data-theme. */
  theme?: ThemeId;
}

/*
 * ThemeShader — the signature ambient of whichever world is active. Reads
 * the live data-theme (or takes a forced one), mounts that theme's
 * registered fragment on ShaderCanvas; colors re-dye automatically because
 * the runtime re-reads tokens on theme flips. One canvas per mount: the
 * signature is a surface dressing, not a particle system to multiply.
 */
/** @summary Displays the shader associated with a theme. */
export const ThemeShader = forwardRef<HTMLDivElement, ThemeShaderProps>(
  ({ theme: forced, ...props }, ref) => {
    const [observed, setObserved] = useState<string | undefined>(undefined);

    useEffect(() => {
      if (forced !== undefined) return;
      const root = document.documentElement;
      const read = () => setObserved(root.dataset['theme']);
      read();
      const observer = new MutationObserver(read);
      observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      return () => observer.disconnect();
    }, [forced]);

    const theme = forced ?? observed ?? 'core';
    const signature = hasTheme(themeShaders, theme) ? themeShaders[theme] : themeShaders.core;
    return <ShaderCanvas ref={ref} key={theme} fragment={signature.fragment} {...props} />;
  },
);

ThemeShader.displayName = 'ThemeShader';
