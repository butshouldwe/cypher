import { themeFonts } from '../tokens/switch-data.gen';
import type { ThemeId } from '../tokens/tokens.gen';

export interface ApplySavedThemeOptions {
  /** The same localStorage key used by ThemeSwitcher. */
  storageKey: string;
  /** Without a saved choice, keep the page theme unless a fallback is supplied. */
  fallback?: ThemeId | { light: ThemeId; dark: ThemeId };
  /** Element carrying data-theme; defaults to <html>. */
  root?: HTMLElement;
}

// The switching data covers experimental ids too, without loading the token tables.
function isThemeId(value: unknown, themes?: readonly ThemeId[]): value is ThemeId {
  const ids: readonly unknown[] = themes ?? Object.getOwnPropertyNames(themeFonts);
  return ids.includes(value);
}

export function readSavedTheme(
  storageKey: string,
  themes?: readonly ThemeId[],
): ThemeId | undefined {
  try {
    const saved = localStorage.getItem(storageKey);
    if (isThemeId(saved, themes)) return saved;
  } catch {
    // Browser policy can deny access to localStorage itself.
  }
  return undefined;
}

/** Set the initial theme synchronously, without font staging or a View Transition. */
export function applySavedTheme({ storageKey, fallback, root }: ApplySavedThemeOptions): void {
  if (typeof document === 'undefined') return;
  let theme = readSavedTheme(storageKey);
  if (!theme && fallback) {
    if (isThemeId(fallback)) theme = fallback;
    else {
      const dark = globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;
      theme = dark ? fallback.dark : fallback.light;
    }
  }
  if (theme) (root ?? document.documentElement).dataset['theme'] = theme;
}
