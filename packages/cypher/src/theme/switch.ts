import { themeFonts } from '../tokens/switch-data.gen';
import type { ThemeId } from '../tokens/tokens.gen';

export interface SwitchThemeOptions {
  /** Element carrying data-theme; defaults to <html>. */
  root?: HTMLElement;
}

const requestGenerations = new WeakMap<HTMLElement, number>();

/**
 * Theme switching per PRD §6.2: stage the target theme's web fonts with
 * document.fonts.load() BEFORE the data-theme flip, then apply the flip
 * inside a View Transition crossfade. Typefaces never interpolate; the
 * swap lands with the fonts already resident so there is no layout jank.
 * Reduced motion (or no View Transitions support) gets an instant flip.
 */
export async function switchTheme(next: ThemeId, { root }: SwitchThemeOptions = {}): Promise<void> {
  const target = root ?? document.documentElement;
  const generation = (requestGenerations.get(target) ?? 0) + 1;
  requestGenerations.set(target, generation);

  try {
    await Promise.all(
      themeFonts[next].flatMap((font) =>
        font.styles.map((style) =>
          document.fonts.load(`${style === 'italic' ? 'italic ' : ''}500 1rem "${font.family}"`),
        ),
      ),
    );
  } catch {
    // font staging is best-effort; the flip must never be blocked by it
  }

  if (requestGenerations.get(target) !== generation) return;

  const apply = () => {
    if (requestGenerations.get(target) === generation) target.dataset['theme'] = next;
  };

  const reduced =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (document.startViewTransition && !reduced) {
    await document.startViewTransition(apply).finished.catch(() => {});
  } else {
    apply();
  }
}
