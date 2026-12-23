import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { readSavedTheme } from '../../theme/saved';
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
  // Hydrate with the server's selection, then reflect the page before repaint.
  const [theme, setTheme] = useState<ThemeId>(themes[0]!);
  const initialized = useRef(false);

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

  useLayoutEffect(() => {
    // Strict Mode can replay the effect before switchTheme finishes loading fonts.
    if (initialized.current) return;
    initialized.current = true;
    const current = document.documentElement.dataset['theme'] as ThemeId | undefined;
    const saved = storageKey && readSavedTheme(storageKey, themes);
    if (saved && saved !== current) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore through the user choice path when no bootstrap ran.
      pick(saved);
    } else if (current && themes.includes(current)) {
      setTheme(current);
    }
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
