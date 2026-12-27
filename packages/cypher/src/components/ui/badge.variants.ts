import { tv, type VariantProps } from 'tailwind-variants';

/*
 * The chip is drawn from semantic tokens only, so a data-theme swap re-pigments
 * and re-shapes it (a pill in Core, a chamfer in Architect) with no per-theme
 * code. Two axes stay orthogonal: `tone` is the hue (what it means), `variant`
 * is the emphasis (how loud it is). Soft and outline labels are deepened toward
 * --cy-ink (75/25); soft warning uses 60/40 to keep its amber legible on light
 * surfaces, including Argument Transit and Pearl Protocol. Solid pairs the hue
 * fill with --cy-on-accent except for neutral, which reverses ink and canvas.
 */
export const badge = tv({
  slots: {
    root: [
      'inline-flex max-w-full items-center gap-1.5 align-middle',
      'rounded-control border px-2.5 py-0.5',
      // Control typography: --cy-control-* when a theme sets it; else mono / 500 / 0.08em / uppercase.
      'font-[family-name:var(--cy-control-font,var(--font-mono))] text-[0.66rem] leading-[1.35] font-[weight:var(--cy-control-weight,500)]',
      'tracking-[var(--cy-control-tracking,0.08em)] [text-transform:var(--cy-control-case,uppercase)]',
    ],
    /** Holds the label so long copy wraps inside the chip instead of overflowing. */
    label: 'min-w-0 [overflow-wrap:anywhere]',
    /** Leading status dot; currentColor so it reads on every tone and variant. */
    dot: 'inline-block size-[7px] shrink-0 rounded-full bg-current',
    /** Leading glyph slot; sizes an inline SVG to the label. */
    icon: 'inline-flex shrink-0 items-center leading-none [&>svg]:size-[1.15em]',
    /** Trailing count; lining figures so tallies never jitter width. */
    count: 'shrink-0 tabular-nums',
    /** Removable-chip control: a real button, touch-sized on coarse pointers. */
    dismiss: [
      '-mr-1 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full',
      'size-[1.4em] text-current/60 outline-none',
      'transition-[color,background-color] duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
      'hover:bg-current/15 hover:text-current',
      'focus-visible:text-current focus-visible:shadow-[var(--cy-focus-ring)]',
      'pointer-coarse:size-[var(--cy-target-min)]',
    ],
  },
  variants: {
    /** The hue: the semantic meaning of the chip. */
    tone: {
      neutral: {},
      accent: {},
      affirm: {},
      warning: {},
      flag: {},
    },
    /** The emphasis: how much fill the chip carries. */
    variant: {
      soft: { root: 'border-transparent' },
      solid: { root: 'border-transparent' },
      outline: { root: 'bg-transparent' },
    },
    /** Set when the chip is removable: floor it to the touch target on coarse pointers. */
    interactive: {
      true: { root: 'pointer-coarse:min-h-[var(--cy-target-min)] pointer-coarse:py-1' },
      false: {},
    },
  },
  compoundVariants: [
    // ── soft: a faint wash under an ink-deepened hue label (AA in all ten) ──
    {
      variant: 'soft',
      tone: 'neutral',
      class: { root: 'border-line bg-paper-raised text-ink-muted' },
    },
    {
      variant: 'soft',
      tone: 'accent',
      class: {
        root: 'bg-accent-soft text-[color-mix(in_srgb,var(--cy-accent)_75%,var(--cy-ink))]',
      },
    },
    {
      variant: 'soft',
      tone: 'affirm',
      class: { root: 'bg-affirm/15 text-[color-mix(in_srgb,var(--cy-affirm)_75%,var(--cy-ink))]' },
    },
    {
      variant: 'soft',
      tone: 'warning',
      class: {
        root: 'bg-status-proposed/15 text-[color-mix(in_srgb,var(--cy-status-proposed)_60%,var(--cy-ink))]',
      },
    },
    {
      variant: 'soft',
      tone: 'flag',
      class: { root: 'bg-flag/15 text-[color-mix(in_srgb,var(--cy-flag)_75%,var(--cy-ink))]' },
    },
    // Mix warning toward ink for AA on Argument Transit and Pearl Protocol.
    { variant: 'solid', tone: 'neutral', class: { root: 'bg-ink text-canvas' } },
    { variant: 'solid', tone: 'accent', class: { root: 'bg-accent text-on-accent' } },
    { variant: 'solid', tone: 'affirm', class: { root: 'bg-affirm text-on-accent' } },
    {
      variant: 'solid',
      tone: 'warning',
      class: {
        root: 'bg-[color-mix(in_srgb,var(--cy-status-proposed)_80%,var(--cy-ink))] text-on-accent',
      },
    },
    { variant: 'solid', tone: 'flag', class: { root: 'bg-flag text-on-accent' } },
    // ── outline: a hairline hue edge under the same ink-deepened label ──
    { variant: 'outline', tone: 'neutral', class: { root: 'border-line-strong text-ink-muted' } },
    {
      variant: 'outline',
      tone: 'accent',
      class: { root: 'border-accent text-[color-mix(in_srgb,var(--cy-accent)_75%,var(--cy-ink))]' },
    },
    {
      variant: 'outline',
      tone: 'affirm',
      class: { root: 'border-affirm text-[color-mix(in_srgb,var(--cy-affirm)_75%,var(--cy-ink))]' },
    },
    {
      variant: 'outline',
      tone: 'warning',
      class: {
        root: 'border-status-proposed text-[color-mix(in_srgb,var(--cy-status-proposed)_75%,var(--cy-ink))]',
      },
    },
    {
      variant: 'outline',
      tone: 'flag',
      class: { root: 'border-flag text-[color-mix(in_srgb,var(--cy-flag)_75%,var(--cy-ink))]' },
    },
  ],
  defaultVariants: { tone: 'neutral', variant: 'soft', interactive: false },
});

export type BadgeVariants = VariantProps<typeof badge>;
/** Semantic statuses accepted by Badge, Text and Alert. */
export type StatusTone = NonNullable<BadgeVariants['tone']>;

// Keep the status recipe (including its neutral default) out of category colors.
// A raw series hue can be too pale for text. Reverse the ink mix for solid
// and leave the dot and outline unmixed so they match the chart exactly.
export const seriesBadge = tv({
  slots: { ...badge.slots, dot: [badge.slots.dot, 'bg-(--badge-series)'] },
  variants: {
    interactive: badge.variants.interactive,
    series: {
      0: { root: '[--badge-series:var(--cy-chart-series-1)]' },
      1: { root: '[--badge-series:var(--cy-chart-series-2)]' },
      2: { root: '[--badge-series:var(--cy-chart-series-3)]' },
      3: { root: '[--badge-series:var(--cy-chart-series-4)]' },
      4: { root: '[--badge-series:var(--cy-chart-series-5)]' },
    },
    variant: {
      soft: {
        root: 'border-transparent bg-[color-mix(in_srgb,var(--badge-series)_15%,transparent)] text-[color-mix(in_srgb,var(--badge-series)_40%,var(--cy-ink))]',
      },
      solid: {
        root: 'border-transparent bg-[color-mix(in_srgb,var(--badge-series)_40%,var(--cy-ink))] text-canvas',
      },
      outline: {
        root: 'border-(--badge-series) bg-transparent text-[color-mix(in_srgb,var(--badge-series)_40%,var(--cy-ink))]',
      },
    },
  },
  defaultVariants: { variant: 'soft', interactive: false },
});
