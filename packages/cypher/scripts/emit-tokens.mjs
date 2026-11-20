/*
 * Cypher token pipeline (Phase 1A): themes/<id>/tokens.json →
 *   src/tokens/themes.gen.css  — one [data-theme='<id>'] block per theme
 *   src/tokens/tailwind-theme.gen.css — Tailwind utility-to-token bridge
 *   src/tokens/tokens.gen.ts   — typed theme registry + font manifest
 *
 * The var-name mapping is explicit so generated CSS stays byte-compatible
 * with the names components already consume. Run: pnpm generate:tokens
 */
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solveSpring } from './lib/spring-core.mjs';

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const THEMES_DIR = join(pkgRoot, 'themes');
const OUT_CSS = join(pkgRoot, 'src/tokens/themes.gen.css');
const OUT_TAILWIND_CSS = join(pkgRoot, 'src/tokens/tailwind-theme.gen.css');
const OUT_TS = join(pkgRoot, 'src/tokens/tokens.gen.ts');

/**
 * path in tokens.json → CSS custom property → Tailwind theme variables
 * (order = emit order). Deprecated shadcn-era aliases stay beside the
 * semantic entry they bridge until their components are rebuilt.
 */
const MAP = [
  ['color.surface.canvas', '--cy-surface-canvas', '--color-canvas', '--color-background'],
  ['color.surface.paper', '--cy-surface-paper', '--color-paper'],
  [
    'color.surface.paperRaised',
    '--cy-surface-paper-raised',
    '--color-paper-raised',
    '--color-secondary',
  ],
  ['color.surface.pressed', '--cy-surface-pressed', '--color-pressed', '--color-muted'],
  [
    'color.ink.default',
    '--cy-ink',
    '--color-ink',
    '--color-foreground',
    '--color-secondary-foreground',
  ],
  ['color.ink.soft', '--cy-ink-soft', '--color-ink-soft'],
  ['color.ink.muted', '--cy-ink-muted', '--color-ink-muted', '--color-muted-foreground'],
  ['color.ink.faint', '--cy-ink-faint', '--color-ink-faint'],
  ['color.line.default', '--cy-line', '--color-line', '--color-border', '--color-input'],
  ['color.line.strong', '--cy-line-strong', '--color-line-strong'],
  ['color.line.grid', '--cy-line-grid'],
  ['color.accent.default', '--cy-accent', '--color-accent', '--color-primary', '--color-ring'],
  ['color.accent.deep', '--cy-accent-deep', '--color-accent-deep'],
  ['color.accent.soft', '--cy-accent-soft', '--color-accent-soft'],
  [
    'color.accent.on',
    '--cy-on-accent',
    '--color-on-accent',
    '--color-primary-foreground',
    '--color-destructive-foreground',
  ],
  ['color.state.flag', '--cy-flag', '--color-flag', '--color-destructive'],
  ['color.state.affirm', '--cy-affirm', '--color-affirm'],
  ['color.status.accepted', '--cy-status-accepted', '--color-status-accepted'],
  ['color.status.proposed', '--cy-status-proposed', '--color-status-proposed'],
  ['color.status.superseded', '--cy-status-superseded', '--color-status-superseded'],
  ['color.status.rejected', '--cy-status-rejected', '--color-status-rejected'],
  ['color.code.bg', '--cy-code-bg'],
  ['color.code.fg', '--cy-code-fg'],
  ['color.code.key', '--cy-code-key'],
  ['color.code.string', '--cy-code-string'],
  ['color.code.comment', '--cy-code-comment'],
  ['color.code.keyword', '--cy-code-keyword'],
  ['color.code.symbol', '--cy-code-symbol'],
  ['color.code.constant', '--cy-code-constant'],
  ['color.code.fn', '--cy-code-fn'],
  ['typography.families.display', '--cy-font-display', '--font-display'],
  ['typography.families.body', '--cy-font-body', '--font-body'],
  ['typography.families.mono', '--cy-font-mono', '--font-mono'],
  ...['display', 'headline', 'title', 'body', 'label', 'annotation', 'meta'].flatMap((role) =>
    ['size', 'leading', 'tracking', 'weight'].map((axis) => [
      `typography.scale.${role}.${axis}`,
      `--cy-type-${role}-${axis}`,
    ]),
  ),
  ['space.pageInline', '--cy-page-inline'],
  ['space.sectionBlock', '--cy-section-block'],
  ['space.pageMax', '--cy-page-max'],
  ['space.measure', '--cy-measure'],
  ['space.measureEssay', '--cy-measure-essay'],
  ['space.stackTight', '--cy-stack-tight'],
  ['space.stack', '--cy-stack'],
  ['space.stackLoose', '--cy-stack-loose'],
  ['radius.surface', '--cy-radius-surface', '--radius-surface', '--radius-lg', '--radius-xl'],
  ['radius.plate', '--cy-radius-plate', '--radius-plate', '--radius-md'],
  ['radius.control', '--cy-radius-control', '--radius-control'],
  ['radius.focus', '--cy-radius-focus', '--radius-focus', '--radius-sm'],
  ['border.hairline', '--cy-border-hairline'],
  ['border.strong', '--cy-border-strong'],
  ['border.heavy', '--cy-border-heavy'],
  ['shadow.card', '--cy-shadow-card', '--shadow-card'],
  ['shadow.cardHover', '--cy-shadow-card-hover', '--shadow-card-hover'],
  // Elevation scale (DESIGN-DNA roadmap): named levels components share.
  ['shadow.rest', '--cy-shadow-rest', '--shadow-rest'],
  ['shadow.raised', '--cy-shadow-raised', '--shadow-raised'],
  ['shadow.overlay', '--cy-shadow-overlay', '--shadow-overlay'],
  ['shadow.popover', '--cy-shadow-popover', '--shadow-popover'],
  ['shadow.toast', '--cy-shadow-toast', '--shadow-toast'],
  ['shadow.focusRing', '--cy-focus-ring'],
  ['shadow.color', '--cy-shadow-color'],
  ['texture.image', '--cy-texture-image'],
  ['texture.size', '--cy-texture-size'],
  ['motion.ease', '--cy-ease', '--ease-cy'],
  ['motion.easeSettle', '--cy-ease-settle', '--ease-settle'],
  ['motion.durFast', '--cy-dur-fast'],
  ['motion.durBase', '--cy-dur-base'],
  ['motion.durSlow', '--cy-dur-slow'],
  ['diagram.nodeStroke', '--cy-diagram-node-stroke'],
  ['diagram.edgeStroke', '--cy-diagram-edge-stroke'],
  ['diagram.labelSize', '--cy-diagram-label-size'],
  ['diagram.labelTracking', '--cy-diagram-label-tracking'],
  ['chart.track', '--cy-chart-track'],
  ['chart.series.0', '--cy-chart-series-1'],
  ['chart.series.1', '--cy-chart-series-2'],
  ['chart.series.2', '--cy-chart-series-3'],
  ['chart.series.3', '--cy-chart-series-4'],
  ['chart.series.4', '--cy-chart-series-5'],
  ['chart.barRadius', '--cy-chart-bar-radius'],
  ['logo.font', '--cy-logo-font'],
  ['diagram.node.borderWidth', '--cy-diagram-node-border-width'],
  ['diagram.node.borderColor', '--cy-diagram-node-border'],
  ['diagram.node.backgroundColor', '--cy-diagram-node-bg'],
  ['diagram.node.fontFamily', '--cy-diagram-node-font'],
  ['diagram.node.fontSize', '--cy-diagram-node-font-size'],
  ['diagram.edge.color', '--cy-diagram-edge'],
  ['diagram.grid.size', '--cy-diagram-grid-size'],
  ['diagram.grid.color', '--cy-diagram-grid'],
  ['diagram.label.fontFamily', '--cy-diagram-label-font'],
  ['diagram.label.backgroundColor', '--cy-diagram-label-bg'],
  ['diagram.label.padding', '--cy-diagram-label-padding'],
  ['interaction.targetMin', '--cy-target-min'],
  ['interaction.stateHover', '--cy-state-hover', '--color-state-hover'],
  ['interaction.statePress', '--cy-state-press', '--color-state-press'],
  ['motion.easeProductive', '--cy-ease-productive', '--ease-productive'],
  ['motion.easeExpressive', '--cy-ease-expressive', '--ease-expressive'],
  ['motion.durProductive', '--cy-dur-productive'],
  ['motion.durExpressive', '--cy-dur-expressive'],
  ['interaction.hoverLift', '--cy-hover-lift'],
  ['interaction.pressShift', '--cy-press-shift'],
];

/*
 * Runtime density (DESIGN-DNA roadmap): rhythm tokens emit through a
 * --cy-density multiplier so [data-density='compact'] re-resolves them at
 * runtime, layered over per-theme defaults. Gutters (pageInline) and the
 * a11y target floor (targetMin) deliberately do not participate.
 */
const DENSITY_SCALED = new Set([
  'space.stackTight',
  'space.stack',
  'space.stackLoose',
  'space.sectionBlock',
]);

const get = (obj, path) => path.split('.').reduce((acc, key) => acc?.[key], obj);

const springCssValues = (options) => {
  const { samples, settleDuration } = solveSpring(options);
  const positions = samples.map(([, position]) => position);
  const overshoot = Math.max(...positions);

  return {
    linear: `linear(${positions.join(', ')})`,
    durationMs: settleDuration,
    fallback:
      overshoot > 1.02 ? 'cubic-bezier(0.34, 1.56, 0.64, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)',
  };
};

const ids = (await readdir(THEMES_DIR, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  // Skip generated skin-output dirs (vscode/, webui/) — only real themes
  // carry a tokens.json.
  .filter((name) => existsSync(join(THEMES_DIR, name, 'tokens.json')))
  .sort((a, b) => (a === 'core' ? -1 : b === 'core' ? 1 : a.localeCompare(b)));

const themes = {};
const blocks = [];
const springBlocks = [];
for (const id of ids) {
  const tokens = JSON.parse(await readFile(join(THEMES_DIR, id, 'tokens.json'), 'utf8'));
  if (tokens.id !== id)
    throw new Error(`theme id mismatch: dir '${id}' vs tokens.id '${tokens.id}'`);
  themes[id] = tokens;

  const lines = [];
  for (const [path, cssVar] of MAP) {
    const value = get(tokens, path);
    if (value === undefined) throw new Error(`[${id}] missing token: ${path}`);
    lines.push(
      DENSITY_SCALED.has(path)
        ? `  ${cssVar}: calc(${value} * var(--cy-density, 1));`
        : `  ${cssVar}: ${value};`,
    );
  }
  // chart series is variable-length
  const series = tokens.chart?.series ?? [];
  series.forEach((color, index) => lines.push(`  --cy-chart-${index + 1}: ${color};`));

  // Springs: character-matched fallback + duration in the theme block; the
  // real linear() curves land in one @supports block below.
  const pop = springCssValues(tokens.motion.springPop);
  const settle = springCssValues(tokens.motion.springSettle);
  lines.push(`  --cy-spring-pop: ${pop.fallback};`);
  lines.push(`  --cy-spring-pop-dur: ${pop.durationMs}ms;`);
  lines.push(`  --cy-spring-settle: ${settle.fallback};`);
  lines.push(`  --cy-spring-settle-dur: ${settle.durationMs}ms;`);
  springBlocks.push(
    `  [data-theme='${id}'] {\n    --cy-spring-pop: ${pop.linear};\n    --cy-spring-settle: ${settle.linear};\n  }`,
  );

  blocks.push(
    `/* ${tokens.name} — ${tokens.physics} */\n[data-theme='${id}'] {\n${lines.join('\n')}\n}`,
  );
}

const css = `/* GENERATED by scripts/emit-tokens.mjs from themes/<id>/tokens.json — do not edit. */

/*
 * Motion intensity gate: prop-for-that writes --live-prefer-reduced-motion
 * (theme-agnostic runtime state); the media query is the no-JS fallback.
 * Every animated distance in the system multiplies by --cy-motion.
 *
 * Idle theatre thresholds (theme contract axis 11): seconds of no input
 * before the first sign / full theatre. Contract defaults; a theme (or a
 * surface) may override them in its own scope.
 *
 * Transparency gate: the see-through counterpart of the motion gate
 * (media-query-driven only — no --live-* runtime term yet). Every
 * backdrop blur radius in THIS PACKAGE multiplies by
 * --cy-transparency, so prefers-reduced-transparency / prefers-contrast
 * users get solid, legible veils instead of frosted glass. Enforced by
 * the transparency-gate test in tokens/a11y-gates.test.ts.
 */
:root {
  --cy-motion: calc(1 - var(--live-prefer-reduced-motion, 0));
  --cy-transparency: 1;
  --cy-idle-first: 45;
  --cy-idle-theatre: 120;
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --cy-motion: 0;
  }
}

/* prefers-reduced-transparency is Chromium 118+ only (Firefox flagged,
 * Safari absent as of 2026-07); macOS/iOS "Increase Contrast" implies
 * reduce-transparency at OS level and fires prefers-contrast: more, which
 * is why both queries gate together. */
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  :root {
    --cy-transparency: 0;
  }
}

${blocks.join('\n\n')}

/* Spring curves: real linear() where supported; the theme blocks above
   carry character-matched cubic fallbacks + the paired durations. */
@supports (animation-timing-function: linear(0, 1)) {
${springBlocks.join('\n')}
}
`;

const tailwindMappings = MAP.flatMap(([, cssVar, ...tailwindVars]) =>
  tailwindVars.map((tailwindVar) => `  ${tailwindVar}: var(${cssVar});`),
);

const tailwindCss = `/* GENERATED by scripts/emit-tokens.mjs from MAP — do not edit. */

/*
 * Tailwind v4 semantic mapping. \`inline\` keeps utilities pointing at the
 * --cy-* vars so a data-theme swap re-resolves everything at runtime.
 * Deprecated compatibility aliases are emitted from their MAP entries too.
 */
@theme inline {
  --color-*: initial;
  --font-*: initial;

${tailwindMappings.join('\n')}
}
`;

const ts = `/* GENERATED by scripts/emit-tokens.mjs from themes/<id>/tokens.json — do not edit. */

export const themes = ${JSON.stringify(themes, null, 2)} as const

export type ThemeId = keyof typeof themes

export const themeIds = Object.keys(themes) as ThemeId[]

/**
 * Themes without an experimental tier flag — the set default theme cyclers
 * and pickers offer. Experimental (Theme Frontier) themes stay reachable by
 * explicit id only until promoted.
 */
export const stableThemeIds = themeIds.filter(
  id => (themes[id] as { tier?: string }).tier !== 'experimental',
)

/** Web fonts each theme needs loaded before a data-theme switch lands. */
export const themeFonts: Record<ThemeId, readonly { family: string; styles: readonly string[] }[]> = {
${ids.map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(themes[id].typography.webFonts)},`).join('\n')}
}
`;

await writeFile(OUT_CSS, css);
await writeFile(OUT_TAILWIND_CSS, tailwindCss);
await writeFile(OUT_TS, ts);
console.log(
  `emitted ${ids.length} themes (${ids.join(', ')}) → themes.gen.css + tailwind-theme.gen.css + tokens.gen.ts`,
);
