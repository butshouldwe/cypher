import { useEffect, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { switchTheme } from '../../theme/switch';
import { stableThemeIds } from '../../tokens/switch-data.gen';
import type { ThemeId } from '../../tokens/tokens.gen';
import { themeSwitcher } from './theme-switcher.variants';

export interface ThemeSwitcherProps extends ComponentPropsWithoutRef<'div'> {
  /** Which themes to offer (default: the stable set — experimental themes opt in by id). */
  themes?: ThemeId[];
  /** Persist the choice to localStorage under this key. */
  storageKey?: string;
  /** Compact = a single cycling button; full = a segmented picker. */
  variant?: 'full' | 'compact';
  onThemeChange?: (theme: ThemeId) => void;
}

/**
 * The five-worlds switch, extracted. Reads the live data-theme, drives
 * switchTheme (font staging + View Transition), and optionally persists.
 * Compact cycles; full is a segmented picker.
 * @summary Lets readers cycle through themes or choose one from a list.
 */
export function ThemeSwitcher({
  themes = stableThemeIds,
  storageKey,
  variant = 'full',
  onThemeChange,
  className,
  ...props
}: ThemeSwitcherProps) {
  const [theme, setTheme] = useState<ThemeId>(() => {
    // `themes` is documented as a non-empty list of theme ids (defaults to
    // stableThemeIds); index 0 is always present in practice.
    if (typeof document === 'undefined') return themes[0]!;
    const current = document.documentElement.dataset['theme'] as ThemeId | undefined;
    return current && themes.includes(current) ? current : themes[0]!;
  });

  const pick = (next: ThemeId) => {
    setTheme(next);
    switchTheme(next);
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // State and callbacks still advance when persistence is unavailable.
      }
    }
    onThemeChange?.(next);
  };

  useEffect(() => {
    if (!storageKey) return;
    let saved: ThemeId | null = null;
    try {
      saved = localStorage.getItem(storageKey) as ThemeId | null;
    } catch {
      // Storage can be denied by browser policy; the component remains in-memory.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore the saved browser theme using the same state, DOM and callback path as a user choice.
    if (saved && themes.includes(saved) && saved !== theme) pick(saved);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slots = themeSwitcher();

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={() => pick(themes[(themes.indexOf(theme) + 1) % themes.length]!)}
        aria-label={`Theme: ${theme}. Click to cycle.`}
        className={cn(slots.compact(), className)}
        {...(props as ComponentPropsWithoutRef<'button'>)}
      >
        <span aria-hidden="true" className={slots.dot()} />
        {theme}
      </button>
    );
  }

  return (
    <div role="group" aria-label="Theme" className={cn(slots.group(), className)} {...props}>
      {themes.map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => pick(id)}
          aria-pressed={theme === id}
          className={slots.segment({ active: theme === id })}
        >
          {id}
        </button>
      ))}
    </div>
  );
}

ThemeSwitcher.displayName = 'ThemeSwitcher';
