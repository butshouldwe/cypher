import { MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';

interface MotionProviderProps {
  children: ReactNode;
}

/**
 * Wraps the app with Motion's reduced-motion-aware config.
 * Respects OS-level motion preferences automatically.
 *
 * Animation tokens (defined in tokens.css):
 *   Durations: 100ms (micro), 150ms (fast), 200ms (default), 300ms (slow), 400ms (page)
 *   Easings: ease-out-quart, ease-out-expo, ease-in-out-cubic, ease (hover), linear (avoid)
 *   Springs: subtle (bounce=0.1), standard (bounce=0.2), bouncy (bounce=0.3)
 */
export function MotionProvider({ children }: MotionProviderProps) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
