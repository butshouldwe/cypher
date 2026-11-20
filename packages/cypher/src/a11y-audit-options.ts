/*
 * The ONE axe options object every jsdom a11y audit in this package uses —
 * the story suite, the red-state proof, and the exclusion ratchet all import
 * this module, so the excluded-rule set cannot drift between them (Lyra's
 * review of #142: the "mirrored" copies were only coincidentally equal).
 *
 * Excluded rules, with rationale:
 * - color-contrast: axe cannot compute contrast in jsdom — covered by the
 *   Storybook addon-a11y gate in a real browser.
 * - region / landmark-one-main / page-has-heading-one / bypass: page-level
 *   rules; stories are fragments, not documents.
 *
 * Adding an exclusion here is a reviewed act: the ratchet test in
 * tokens/a11y-gates.test.ts pins this exact set.
 */
export const A11Y_AUDIT_OPTIONS = {
  rules: {
    'color-contrast': { enabled: false },
    region: { enabled: false },
    'landmark-one-main': { enabled: false },
    'page-has-heading-one': { enabled: false },
    bypass: { enabled: false },
  },
} as const;

export const EXCLUDED_A11Y_RULES = Object.keys(A11Y_AUDIT_OPTIONS.rules).sort();
