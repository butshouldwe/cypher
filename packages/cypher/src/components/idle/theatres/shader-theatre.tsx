import type { ComponentType } from 'react';
import type { ThemeId } from '../../../tokens/tokens.gen';
import { ThemeShader } from '../../expressive/theme-shader';

/*
 * Shader-backed theatre: the theme's signature ambient (ThemeShader) takes
 * the stage while the page dims into its own ghost underneath. The shader
 * inherits every ShaderCanvas discipline (DPR cap, tab/viewport pause,
 * reduced-motion still, WebGL fallback → the scrim alone still reads as a
 * first-sign dim). Wave-3 worlds whose idle metaphor IS their signature
 * (the cloister sings, the proof runs overnight) stage this way instead of
 * carrying a bespoke canvas sim.
 */
export function makeShaderTheatre(theme: ThemeId): ComponentType {
  function ShaderTheatre() {
    return (
      <div data-theme={theme} className="absolute inset-0">
        <div
          className="absolute inset-0 transition-opacity duration-1000"
          style={{ background: 'color-mix(in srgb, var(--cy-surface-canvas) 78%, transparent)' }}
        />
        <ThemeShader theme={theme} quality={0.8} className="absolute inset-0 opacity-[0.84]" />
      </div>
    );
  }
  ShaderTheatre.displayName = `ShaderTheatre(${theme})`;
  return ShaderTheatre;
}
