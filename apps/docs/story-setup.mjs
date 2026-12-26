import { afterEach, beforeEach, expect } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import './chat-announcements.mjs';
import './tap-areas.mjs';
import './focus-edges.mjs';
import { expectedFailures } from './story-failures.mjs';

// Storybook creates the tests. Apply Vitest's expected-failure flag only once
// the specific play assertion has failed, never on a render or setup error.
beforeEach(({ onTestFailed }) => {
  onTestFailed(({ task }) => {
    const reason = expectedFailures.get(task.meta.storyId);
    const errors = task.result.errors;
    if (
      reason &&
      errors?.length === 1 &&
      errors[0].message.includes(reason) &&
      errors[0].message.includes('expected document not to contain element')
    ) {
      task.fails = true;
      task.meta.expectedFailure = reason;
    }
  });
});
// R3: forced colors removes shadow-only focus rings. Exercise real Tab stops
// after the ordinary story assertions and restore media before the next story.
const focusCases = new Map([
  ['primitives-button--intents', ['button', 'button']],
  ['primitives-slider--single', ['input[type=range]']],
  ['media-gallery--gallery-mode', ['button[data-media-id]']],
  ['ai-chat-kit--reasoned', ['button', 'button']],
  ['stretch-swipe-stage--four-stages', ['[role=group]']],
  ['charts-cypherlinechart--tooltip', ['[role=application]']],
]);

afterEach(async ({ task }) => {
  const stops = focusCases.get(task.meta.storyId);
  if (!stops) return;
  const start = document.createElement('span');
  start.tabIndex = -1;
  document.body.prepend(start);
  try {
    await commands.forcedColors(true);
    expect(matchMedia('(forced-colors: active)').matches).toBe(true);
    start.focus();
    for (const [index, selector] of stops.entries()) {
      await userEvent.tab();
      const target = document.activeElement;
      expect(target.matches(`${selector}:focus-visible`)).toBe(true);
      // The range input is visually hidden; its thumb must carry the ring.
      const box = target.matches('input[type=range]') ? target.parentElement : target;
      const style = getComputedStyle(box);
      expect(style.outlineStyle).toBe('solid');
      expect(parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2);
      // The image frame, tool panel and viewport clip an outside outline.
      if (
        target.matches('[data-media-id], [aria-roledescription="paged stages"]') ||
        (task.meta.storyId === 'ai-chat-kit--reasoned' && index === 1)
      ) {
        expect(parseFloat(style.outlineOffset)).toBeLessThanOrEqual(-2);
      }
    }
  } finally {
    start.remove();
    await commands.forcedColors(false);
  }
});
